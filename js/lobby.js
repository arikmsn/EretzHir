// "Play with a friend": the host makes a private game link (and QR code) and
// shares it; when the friend opens it and accepts the bet, both get a 5-second
// countdown and the game starts. There is no public list of players.
//
// Room protocol (game room = the game id):
//   host -> "offer" {to, n, bet, lg}  repeated until answered
//   guest -> "ok" {n} | "no" {n}
//   host -> "nx" {rnd:1} after the countdown (then online.js takes over)
//   either -> "bye" {n} when leaving on purpose (the other side is told at once)
// A friend who drops without "bye" (closed tab, lost network) gets GONE_MS to come back.
var GONE_MS=15000,goneT=null;
var fVar=null,FBETS=[0,5,10,20],fBet=null,fHost=false,fOpp="",fOppAv="",fStarted=false,offerT=null,cdT=null,joinReq=null,fWait=null;

(async function(){
 // Wait until every script has loaded: an invite link calls code from later files (tour.js, online.js).
 if(document.readyState==="loading")await new Promise(function(r){document.addEventListener("DOMContentLoaded",r)});
 try{room=(window.claude&&await claude.use("room"))||null}catch(e){room=null}
 if(room)room.presence({n:myName,av:avShare()}).catch(function(){});
 // An invite link: ?g=<game id>&l=<lang>. Remove it from the address bar once read.
 try{
  var q=new URLSearchParams(location.search),g=q.get("g");
  if(g&&/^g[a-z0-9]{3,12}$/.test(g)){
   joinReq={gid:g,lg:q.get("l")==="en"?"en":"he"};
   q.delete("g");q.delete("l");history.replaceState(null,"",location.pathname+(q.toString()?"?"+q:""));
   if(myName)friendJoin();else show("s-name");
  }
 }catch(e){}
})();

function fReset(){clearInterval(offerT);clearInterval(cdT);clearTimeout(fWait);offerT=cdT=fWait=null;fHost=false;fOpp="";fStarted=false}
// The invite link is made at once (bet 0). The bet can change until the friend joins:
// the bet goes in the "offer" event, not in the link.
function goOnline(){if(parked){unpark();return}leaveOnline();fReset();fBet=0;fVar=null;show("s-online");drawFriend();friendCreate()}
function drawFriend(){
 $("oview").innerHTML='<div class="fgrid"><div><p><b>'+tx("על כמה גביעים משחקים?","How many trophies are you playing for?")+'</b> <span class="mut">'+tx("(החבר יתבקש לאשר)","(your friend will be asked to agree)")+'</span></p><div class="chips" id="obets"></div><p><b>'+tx("איך משחקים?","How do you play?")+'</b></p><div class="chips" id="ovars"></div><p id="ost" class="mut"></p><div id="ocd" class="countdown"></div></div><aside class="fside"><h3>🔗 '+tx("קישור למשחק","Game link")+'</h3><div id="olink"><p class="mut">'+tx("מכין קישור...","Making a link...")+'</p></div></aside></div>';
 drawBets();
 if(!room){$("olink").textContent="";$("ost").textContent=tx("אין חיבור לשרת המשחק. נסו לרענן את הדף בעוד רגע.","No connection to the game server. Try reloading in a moment.")}
}
function drawBets(){
 var e=$("obets");if(!e)return;var c=cap(),locked=!!fOpp||fStarted;
 if(fBet>c)fBet=c;e.innerHTML=betBox(fBet||0,c,locked,"fSetBet");
 var v=$("ovars");if(v)v.innerHTML=varChips(fVar,fStarted||(!!fOpp&&fVar!==null),"fSetVar");
}
// Normal or reverse: chosen by the host and sent in the offer. A friend who joins
// before the host chooses gets the offer right after the choice.
function fSetVar(v){if(fStarted||(fOpp&&fVar!==null))return;fVar=v;drawBets();if(fOpp&&!parked)sendOffer()}
function fSetBet(b){if(fOpp||fStarted)return;fBet=Math.max(0,Math.min(cap(),Math.round(b/5)*5));var v=$("betv-fSetBet");if(v)v.textContent=betText(fBet)}
function inviteUrl(gid){
 var q=new URLSearchParams(location.search);q.set("g",gid);q.set("l",lang);
 return location.origin+location.pathname+"?"+q.toString();
}
async function friendCreate(){
 if(!room||gr)return;
 var gid="g"+Math.random().toString(36).slice(2,10);
 fReset();
 if(!(await joinGame(gid)))return;
 fHost=true;
 var url=inviteUrl(gid),qr="";
 try{var q=qrcode(0,"M");q.addData(url);q.make();qr=q.createSvgTag({cellSize:5,margin:2,scalable:true})}catch(e){}
 $("olink").innerHTML='<p class="mut">'+tx("שלחו לחבר את הקישור או תנו לו לסרוק:","Send your friend the link, or let them scan:")+'</p><div class="qr">'+qr+'</div><div class="row"><input id="ourl" readonly value="'+esc(url)+'" onclick="this.select()"></div><div class="row" style="margin-top:8px"><button class="big" onclick="copyInvite()">📋 '+tx("העתק קישור","Copy link")+'</button>'+(navigator.share?'<button class="big sec" onclick="shareInvite()">📤 '+tx("שתף","Share")+'</button>':'')+'</div>';
 $("ost").textContent=tx("⏳ ממתין שהחבר יתחבר...","⏳ Waiting for your friend to join...");
 gr.onPeers(function(){
  if(!fHost||!gr)return;
  var others=gr.peers().filter(function(p){return !p.isMe});
  if(!fStarted&&!fOpp&&others.length){fOpp=nm(others[0].presence&&others[0].presence.n)||tx("חבר","Friend");fOppAv=(others[0].presence&&others[0].presence.av)||"";drawBets();if(parked)parkAsk(false);else sendOffer()}
  if(fOpp&&!others.length)friendLeft();else if(others.length)friendBack();
 });
 gr.on("ok",function(m){var d=m.data||{};if(m.isMe||!fHost||fStarted||nm(d.n)!==fOpp)return;clearInterval(offerT);if(parked)parkAsk(true);else startCountdown(true)});
 gr.on("no",function(m){var d=m.data||{};if(m.isMe||!fHost||fStarted||nm(d.n)!==fOpp)return;clearInterval(offerT);$("ost").textContent=tx(fOpp+" לא רצה לשחק הפעם.",fOpp+" doesn't want to play this time.");fOpp="";drawBets()});
}
function sendOffer(){
 if(fVar===null){clearInterval(offerT);$("ost").textContent=tx("✅ "+fOpp+" התחבר. בחרו רגיל או הפוך כדי לשלוח לו הזמנה ⬆","✅ "+fOpp+" joined. Pick normal or reverse to send the invite ⬆");return}
 $("ost").textContent=tx("✅ "+fOpp+" התחבר. ממתין שיאשר...","✅ "+fOpp+" joined. Waiting for them to accept...");
 clearInterval(offerT);
 var send=function(){if(gr)gr.emit("offer",{to:fOpp,n:myName,av:avShare(),bet:fBet,lg:lang,v:fVar}).catch(function(){})};
 send();offerT=setInterval(send,2000);
}
function copyInvite(){var i=$("ourl");if(!i)return;(navigator.clipboard?navigator.clipboard.writeText(i.value):Promise.reject()).then(function(){$("ost").textContent=tx("📋 הקישור הועתק","📋 Link copied")},function(){i.select();document.execCommand("copy")})}
function shareInvite(){var i=$("ourl");if(i&&navigator.share)navigator.share({title:tx("ארץ עיר","Categories"),text:tx(myName+" מזמין אותך לשחק ארץ עיר","Play Categories with "+myName),url:i.value}).catch(function(){})}

// The friend's side: opened an invite link.
async function friendJoin(){
 var r=joinReq;joinReq=null;if(!r)return;
 if(r.lg!==lang){lang=r.lg;try{localStorage.setItem("ei_lang",lang)}catch(e){}applyLang()}
 leaveOnline();fReset();show("s-online");
 $("oview").innerHTML='<div id="olink"></div><p id="ost" class="mut">'+tx("מתחבר למשחק...","Connecting to the game...")+'</p><div id="ocd" class="countdown"></div>';
 if(!room){$("ost").textContent=tx("אין חיבור לשרת המשחק. נסו לרענן את הדף.","No connection to the game server. Try reloading.");return}
 if(!(await joinGame(r.gid)))return;
 fWait=setTimeout(function(){if(!fStarted&&!fOpp)$("ost").textContent=tx("לא מצאתי את המשחק. אולי הקישור ישן או שהמשחק כבר התחיל.","Couldn't find the game. The link may be old, or the game already started.")},10000);
 gr.on("offer",function(m){
  var d=m.data||{};if(m.isMe||fStarted||nm(d.to)!==myName)return;
  var host=nm(d.n)||tx("חבר","Friend"),bet=Math.max(0,parseInt(d.bet)||0);
  if(fOpp===host)return;fOpp=host;fOppAv=typeof d.av==="string"?d.av:"";fBet=bet;fVar=d.v==="last"?"last":"first";clearTimeout(fWait);
  var short=bet>cap();
  $("olink").innerHTML='<div class="offer"><h2>'+esc(tx(host+" מזמין אותך לשחק!",host+" invites you to play!"))+'</h2><p>'+(bet?tx("הימור: "+bet+" 🏆","Bet: "+bet+" 🏆"):tx("בלי גביעים","No trophies"))+'</p><p><b>'+varName(fVar)+'</b></p>'+(short?'<p class="rnote">'+tx("❗ אין לך מספיק גביעים להימור הזה.","❗ You don't have enough trophies for this bet.")+'</p>':'')+'<div class="row">'+(short?'':'<button class="big" onclick="friendAnswer(true)">'+tx("יאללה, משחקים!","Let's play!")+'</button>')+'<button class="big sec" onclick="friendAnswer(false)">'+tx("לא עכשיו","Not now")+'</button></div></div>';
  $("ost").textContent="";
 });
 gr.onPeers(function(){if(!gr||!fOpp)return;if(gr.peers().some(function(p){return !p.isMe}))friendBack();else friendLeft()});
}
function friendAnswer(yes){
 if(!gr||fStarted)return;
 gr.emit(yes?"ok":"no",{n:myName}).catch(function(){});
 if(!yes){leaveOnline();show("s-mode");return}
 $("olink").innerHTML="";startCountdown(false);
}
function startCountdown(host){
 fStarted=true;rrN=0;variant=fVar==="last"?"last":"first";curBet=fBet||0;names=[myName,fOpp];total=[0,0];round=0;pend=false;
 var t=5;$("ost").textContent=tx("המשחק נגד "+fOpp+" מתחיל בעוד:","Your game against "+fOpp+" starts in:");
 $("ocd").textContent=t;
 cdT=setInterval(function(){
  t--;if(t>0){$("ocd").textContent=t;return}
  clearInterval(cdT);$("ocd").textContent="🚀";
  if(typeof vsShow==="function")vsShow({me:{n:myName,tro:tro,bet:curBet,img:avImg()},foe:{n:fOpp,bet:curBet,img:avImgOf(fOppAv)},ms:2800});
  if(host){var go=function(){if(round>=1||!gr){clearInterval(offerT);return}gr.emit("nx",{rnd:1}).catch(function(){})};go();offerT=setInterval(go,2000)}
 },1000);
}
function friendLeft(){
 if(fStarted){
  // Game is on: wait a short time, the friend may only have lost the connection.
  var b=document.querySelector("#bots .mut");if(b)b.textContent=tx("החבר התנתק. ממתין שיחזור...","Your friend disconnected. Waiting for them...");
  if(!goneT)goneT=setTimeout(function(){goneT=null;friendGone()},GONE_MS);
  return}
 clearInterval(cdT);clearInterval(offerT);if(parked)parkModal(null);
 $("ost").textContent=tx("החבר התנתק.","Your friend left.");$("ocd").textContent="";
 if(fHost){fOpp="";$("ost").textContent=tx("החבר התנתק. ⏳ ממתין שיתחבר שוב...","Your friend left. ⏳ Waiting for them to join again...");drawBets()}
}
function friendBack(){if(!goneT)return;clearTimeout(goneT);goneT=null;var b=document.querySelector("#bots .mut");if(b)b.textContent=tx("כותב...","Writing...")}
// The friend is gone for good ("bye", or no return in GONE_MS): end the game here and tell the player.
// No trophies move for the round that was not finished.
function friendGone(){
 clearTimeout(goneT);goneT=null;
 if(mode!=="on"||!fStarted)return;
 var who=fOpp||names[1]||tx("החבר","Your friend"),mid=curScreen==="s-game"||curScreen==="s-online";
 fOpp="";leaveOnline();fReset();
 $("leftt").textContent=tx("👋 "+who+" עזב את המשחק","👋 "+who+" left the game");
 $("leftp").textContent=mid?tx("הסיבוב הזה לא נספר. אף אחד לא קיבל ולא הפסיד גביעים בסיבוב הזה.","This round does not count. Nobody won or lost trophies in this round."):tx("הסיבובים שכבר נגמרו נשארים כמו שהם.","The rounds that already ended stay as they are.");
 $("leftb").textContent=tx("חזרה לתפריט","Back to the menu");
 $("leftm").classList.remove("hide");
}
function leftOk(){$("leftm").classList.add("hide");show("s-mode")}
function onBye(m){if(m.isMe)return;var d=m.data||{};if(fOpp&&nm(d.n)&&nm(d.n)!==fOpp)return;if(fStarted)friendGone();else friendLeft()}
// Closing or reloading the tab is also a leave on purpose.
window.addEventListener("pagehide",function(){if(gr&&fOpp)gr.emit("bye",{n:myName}).catch(function(){})});

// ---- The invite stays open after the host leaves the friend screen ----
// Before the game starts, leaving the screen "parks" the invite: the room, link and QR stay
// for PARK_MS. ASK_MS before the end the host is asked to keep it open longer. If the friend
// joins meanwhile, the host is asked (on any screen) to play now.
var PARK_MS=5*60*1000,ASK_MS=30*1000,parked=false,parkT=null,parkAskT=null,parkAccepted=false;
function canPark(){return fHost&&!!gr&&!fStarted}
function park(){
 parked=true;mode="";clearInterval(offerT);
 if(fOpp){fOpp="";drawBets()}// a friend who joined but did not answer yet: ask again when they do
 parkTimers();
}
function parkTimers(){
 clearTimeout(parkT);clearTimeout(parkAskT);
 parkAskT=setTimeout(parkWarn,PARK_MS-ASK_MS);
 parkT=setTimeout(function(){parkModal(null);closePark()},PARK_MS);
}
function parkClear(){parked=false;clearTimeout(parkT);clearTimeout(parkAskT);parkT=parkAskT=null;parkModal(null)}
// Only the friend room closes: a game the host plays now (AI) goes on.
function closePark(){if(!parked)return;parkClear();if(gr){if(fOpp)gr.emit("bye",{n:myName}).catch(function(){});try{gr.leave()}catch(e){}gr=null}fReset()}
// Back to the friend screen with the same link and QR.
function unpark(){
 clearTimeout(parkT);clearTimeout(parkAskT);parked=false;parkModal(null);
 if(curScreen==="s-game"){clearTimeout(spinT);aiDone=true;stop()}
 mode="on";show("s-online");
 if(fOpp)sendOffer();else $("ost").textContent=tx("⏳ ממתין שהחבר יתחבר...","⏳ Waiting for your friend to join...");
}
function parkWarn(){
 parkModal(tx("⏳ הקישור לחבר נסגר בעוד 30 שניות","⏳ Your friend link closes in 30 seconds"),
  tx("להשאיר אותו פתוח עוד 5 דקות?","Keep it open for 5 more minutes?"),
  [[tx("כן, להשאיר פתוח","Yes, keep it open"),function(){parkModal(null);parkTimers()}],
   [tx("לא, לסגור","No, close it"),function(){parkModal(null);closePark()}]]);
}
// The friend joined (or already accepted) while the host was elsewhere.
function parkAsk(accepted){
 parkAccepted=accepted;
 parkModal(tx("🔔 "+fOpp+" הצטרף לקישור שלך!","🔔 "+fOpp+" opened your link!"),
  tx("לשחק איתו עכשיו?"+(curScreen==="s-game"?" המשחק הנוכחי ייעצר.":""),"Play now?"+(curScreen==="s-game"?" The current game stops.":"")),
  [[tx("יאללה, משחקים!","Let's play!"),function(){var a=parkAccepted;unpark();if(a){clearInterval(offerT);startCountdown(true)}}],
   [tx("לא עכשיו","Not now"),function(){parkModal(null);closePark()}]]);
}
function parkModal(title,text,btns){
 var m=$("parkm");if(!m)return;
 if(!title){m.classList.add("hide");return}
 $("parkt").textContent=title;$("parkp").textContent=text;
 var r=$("parkb");r.textContent="";
 btns.forEach(function(b,i){var e=document.createElement("button");e.className="big"+(i?" sec":"");e.textContent=b[0];e.onclick=b[1];r.appendChild(e)});
 m.classList.remove("hide");
}
