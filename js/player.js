var mode="",gr=null,room=null,myName="",pend0=null,inv0=null,curGid="",first="",myAns=null,oppAns=null,shown=false,hostGo=false;
try{myName=localStorage.getItem("ei_name")||""}catch(e){}
function nm(s){return String(s||"").replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e]/g,"").trim().slice(0,16)}
function nm2(s){return String(s||"").replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e]/g,"").trim().slice(0,30)}
function setName(n){myName=n;try{localStorage.setItem("ei_name",n)}catch(e){}if(room)room.presence({n:n,av:typeof avShare==="function"?avShare():""}).catch(function(){})}
function nameTaken(n){if(!room)return false;var t=n.toLowerCase(),r=false;room.peers().forEach(function(p){var q=p.presence&&p.presence.n;if(!p.isMe&&q&&String(q).toLowerCase()===t)r=true});return r}
function saveName(){
 var n=nm($("nm").value);if(!n){$("nm").style.borderColor="#d93025";return}
 if(n!==myName&&nameTaken(n)){
  $("nmmsg").textContent=tx("השם "+n+" כבר תפוס. אולי תנסה:","The name "+n+" is already taken. Maybe try:");
  var box=$("nmsug");box.textContent="";
  [n.slice(0,14)+"!",n.slice(0,14)+"1",n.slice(0,13)+"22",n.slice(0,14)+"★"].filter(function(s){return !nameTaken(s)}).slice(0,3).forEach(function(s){var b=document.createElement("button");b.className="pick";b.textContent=s;b.onclick=function(){$("nm").value=s;$("nmmsg").textContent="";box.textContent=""};box.appendChild(b)});
  return}
 setName(n);if(joinReq){friendJoin();return}show(seenIntro()?"s-mode":"s-intro")}
// "How to play" is shown once, the first time; after that the ❔ button opens the rules.
// Back button: each screen goes to its parent. Leaving a running round asks first,
// and a round with trophies on it counts as lost (the bet is locked).
var curScreen="s-mode",PARENT={"s-name":"s-mode","s-intro":"s-mode","s-mode":"s-mode","s-roul":"s-mode","s-online":"s-mode","s-train":"s-mode","s-tour":"s-mode","s-score":"s-mode","s-tres":"s-tour","s-game":"s-mode","s-shop":"s-mode"};
function menuGo(){if(curScreen==="s-game"){goBack();return}show("s-mode")}
function goBack(){
 var to=PARENT[curScreen]||"s-mode";
 if(curScreen==="s-game"){
  var stake=mode==="bot"?bb.slice(1).reduce(function(a,b){return a+(b||0)},0):0;
  var msg=mode==="tour"?tx("לצאת מהתחרות? דמי הכניסה לא יוחזרו.","Leave the tournament? The entry fee is not refunded."):stake?tx("לצאת מהמשחק? הסיבוב ייחשב כהפסד של "+stake+" גביעים.","Leave the game? The round counts as a loss of "+stake+" trophies."):tx("לצאת מהמשחק?","Leave the game?");
  if(!confirm(msg))return;
  clearTimeout(spinT);aiDone=true;stop();
  if(mode==="tour"){clearInterval(ttm);mode="";goTour();return}
 }
 if(curScreen==="s-roul"){clearTimeout(roulT);roulBusy=false}
 show(to);
}
function seenIntro(){try{return localStorage.getItem("ei_intro")==="1"}catch(e){return false}}
function goStart(){if(myName&&joinReq){friendJoin();return}show(!myName?"s-name":seenIntro()?"s-mode":"s-intro")}
function rulesOpen(){$("rulesl").innerHTML=RULES[lang].map(function(s){return"<li>"+esc(s)+"</li>"}).join("");$("rulesm").classList.remove("hide")}
function saveSet(){var n=nm($("sn").value);if(n)setName(n);gearClose()}
function gearOpen(){if(typeof musicBtn==="function")musicBtn();$("sn").textContent=myName;$("gearm").classList.remove("hide")}
function gearGo(id){gearClose();show(id)}
// Settings: a short first window (game choice, all settings); "🛠️ All settings" opens a second
// page with everything else. Back returns to the first window.
function gearClose(){$("gearm").classList.add("hide");$("gear2m").classList.add("hide")}
function gear2Open(){if(typeof musicBtn==="function")musicBtn();if(typeof fontChips==="function")fontChips();if(typeof welChips==="function")welChips();$("sn").textContent=myName;$("gearm").classList.add("hide");$("gear2m").classList.remove("hide")}
function gear2Back(){$("gear2m").classList.add("hide");$("gearm").classList.remove("hide")}
// Tell the friend before leaving the room. emit and leave go out on the same
// socket in this order, so "bye" arrives before the presence goes away.
function leaveOnline(){if(typeof unstakeRound==="function"&&mode==="on")unstakeRound();if(typeof parkClear==="function")parkClear();clearInterval(ttm);clearTimeout(goneT);goneT=null;if(gr&&fOpp)gr.emit("bye",{n:myName}).catch(function(){});if(typeof fReset==="function"&&!fStarted)fReset();if(gr){try{gr.leave()}catch(e){}gr=null}mode="";stop()}
