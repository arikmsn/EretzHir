// Shop: items bought with trophies and used during a round (AI roulette or a friend).
//   💡 hint  (5)  - shows a word for an empty category, as the box's placeholder
//   🛑 stop  (15) - the opponent cannot write for 5 seconds
//   🗑️ del   (20) - erases every word the opponent wrote so far
//   🐣 easy  (50) - AI roulette only: the opponent changes to a beginner bot
//   👑 win  (100) - ends the round now as a win (the opponent gets 0 for the round)
// The shop is a window over the screen (🛒 at the top, and a small 🛒 in the game corner),
// so a player can buy during a round without leaving it.
// Owned items show in the corner of the game screen with a count. After each use,
// that item waits COOL_MS (a ring fills inside the emoji) before it can be used again.
// Online the attacks go to the friend as "frz" / "del" events; against bots they
// add time to the bot (stop) or make it start writing again (del).
EN["חנות"]="Shop";
var SHOP=[
 {id:"hint",e:"💡",p:5,he:"רמז",en:"Hint",dh:"מראה מילה לקטגוריה ריקה",de:"Shows a word for an empty category"},
 {id:"stop",e:"🛑",p:15,he:"עצירה",en:"Freeze",dh:"היריב לא יכול לכתוב 5 שניות",de:"Your opponent can't write for 5 seconds"},
 {id:"del",e:"🗑️",p:20,he:"מחיקה",en:"Erase",dh:"מוחק את כל המילים שהיריב כתב",de:"Erases every word your opponent wrote"},
 {id:"easy",e:"🐣",p:50,he:"החלפה לבוט מתחיל",en:"Swap to a beginner bot",dh:"ברולטת AI: היריב מתחלף לבוט ברמת מתחיל",de:"AI roulette: your opponent changes to a beginner bot"},
 {id:"win",e:"👑",p:100,he:"ניצחון אוטומטי",en:"Auto win",dh:"הסיבוב נגמר מיד בניצחון שלך",de:"The round ends now and you win it"}
];
var COOL_MS=10000,FRZ_S=5,inv={hint:0,stop:0,del:0,easy:0,win:0},cool={},coolT={},frzT=null,fxT=null;
try{var iv=JSON.parse(localStorage.getItem("ei_inv")||"{}");SHOP.forEach(function(it){inv[it.id]=Math.max(0,parseInt(iv[it.id])||0)})}catch(e){}
function invSave(){try{localStorage.setItem("ei_inv",JSON.stringify(inv))}catch(e){}}
function shopItem(id){return SHOP.filter(function(it){return it.id===id})[0]}

// ---- the shop screen ----
function goShop(){drawShop();$("shopm").classList.remove("hide")}
function shopClose(){$("shopm").classList.add("hide")}
function drawShop(msg){
 var h='<h2>🛒 '+tx("חנות","Shop")+'</h2><p class="mut">'+tx("קונים עם גביעים ומשתמשים במשחק נגד AI או נגד חבר.","Buy with trophies, use them in a game against AI or a friend.")+'</p><div class="shop">';
 SHOP.forEach(function(it){
  h+='<div class="sitem"><div class="se">'+it.e+'</div><div class="sinfo"><b>'+tx(it.he,it.en)+'</b><div class="mut">'+tx(it.dh,it.de)+'</div><div class="mut">'+tx("יש לך: ","You have: ")+inv[it.id]+'</div></div><button class="big" onclick="buy(\''+it.id+'\')"'+(tro<it.p?' disabled':'')+'>'+it.p+' 🏆</button></div>';
 });
 h+='</div><p class="mut" id="shopmsg">'+(msg||"")+'</p><button class="big" style="margin-top:6px;background:var(--mut)" onclick="shopClose()">'+tx("סגור","Close")+'</button>';
 $("shopv").innerHTML=h;
}
function buy(id){
 var it=shopItem(id);if(!it)return;
 if(tro<it.p){drawShop(tx("אין לך מספיק גביעים.","You don't have enough trophies."));return}
 addTro(-it.p);inv[id]++;invSave();
 drawShop(tx("✅ קנית "+it.e+" "+it.he+"!","✅ You bought "+it.e+" "+it.en+"!"));drawItems();
}

// ---- the item bar in the game ----
function itemsOn(){return curScreen==="s-game"&&(mode==="bot"||mode==="on")}
function drawItems(){
 var e=$("items");if(!e)return;
 var list=SHOP.filter(function(it){return inv[it.id]>0||cool[it.id]});
 if(!itemsOn()){e.classList.add("hide");e.innerHTML="";return}
 e.classList.remove("hide");
 e.innerHTML='<button class="item mini" title="'+tx("חנות","Shop")+'" onclick="goShop()">🛒</button>'+list.map(function(it){
  var left=cool[it.id]?Math.max(0,COOL_MS-(Date.now()-cool[it.id])):0;
  var ring=left?'<svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" style="animation-duration:'+COOL_MS+'ms;animation-delay:-'+(COOL_MS-left)+'ms"/></svg>':'';
  return '<button class="item'+(left?' cool':'')+'" title="'+tx(it.he,it.en)+'" onclick="useItem(\''+it.id+'\')"'+(left||!inv[it.id]?' disabled':'')+'>'+ring+'<span class="ie">'+it.e+'</span>'+(inv[it.id]>1?'<span class="ic">'+inv[it.id]+'</span>':'')+'</button>';
 }).join("");
}
function useItem(id){
 if(!itemsOn()||over||!inv[id]||cool[id])return;
 var ok=id==="hint"?useHint():id==="stop"?useStop():id==="del"?useDel():id==="easy"?useEasy():useWin();
 if(!ok)return;
 inv[id]--;invSave();cool[id]=Date.now();drawItems();
 clearTimeout(coolT[id]);coolT[id]=setTimeout(function(){delete cool[id];drawItems()},COOL_MS);
}
// Can the opponent still be attacked? Not after they finished.
function oppWriting(){
 if(mode==="on")return !graceT&&!oppAns;
 return graceP<0&&tfin.some(function(t,b){return b>0&&t>sec});
}

function useHint(){
 var L=$("letter").textContent,k0=-1,a=document.activeElement;
 if(a&&/^a\d+$/.test(a.id)&&!a.value.trim())k0=parseInt(a.id.slice(1));
 var order=CATS.map(function(c,k){return k});if(k0>=0)order=[k0].concat(order.filter(function(k){return k!==k0}));
 for(var i=0;i<order.length;i++){
  var k=order[i],inp=$("a"+k);if(!inp||inp.value.trim()||inp.disabled||inp.dataset.hint)continue;
  var m=BANK[CATS[k]].split(",").filter(function(w){return w.charAt(0)===L});
  if(!m.length)continue;
  var w=m[Math.floor(Math.random()*m.length)];
  inp.placeholder="💡 "+w;inp.dataset.hint=w;inp.classList.add("hinted");inp.focus();
  return true;
 }
 fxShow(tx("💡 אין רמז לאות הזו בקטגוריות הריקות.","💡 No hint for this letter in the empty categories."),2500,"info");
 return false;
}
function useStop(){
 if(!oppWriting()){fxShow(tx("היריב כבר סיים.","Your opponent already finished."),2000,"info");return false}
 if(mode==="on"){if(!gr)return false;gr.emit("frz",{rnd:round,n:myName}).catch(function(){});fxShow(tx("🛑 עצרת את "+names[1]+" ל-"+FRZ_S+" שניות!","🛑 You froze "+names[1]+" for "+FRZ_S+" seconds!"),2500,"info");return true}
 var cards=document.querySelectorAll("#bots .mut");
 for(var b=1;b<names.length;b++)if(tfin[b]>sec){tfin[b]+=FRZ_S;if(cards[b-1])cards[b-1].textContent=tx("🛑 עצור ל-"+FRZ_S+" שניות","🛑 Frozen for "+FRZ_S+" seconds")}
 setTimeout(function(){if(over)return;var c=document.querySelectorAll("#bots .mut");for(var b=1;b<names.length;b++)if(c[b-1]&&tfin[b]>sec)c[b-1].textContent=tx("כותב...","Writing...")},FRZ_S*1000);
 return true;
}
function useDel(){
 if(!oppWriting()){fxShow(tx("היריב כבר סיים.","Your opponent already finished."),2000,"info");return false}
 if(mode==="on"){if(!gr)return false;gr.emit("del",{rnd:round,n:myName}).catch(function(){});fxShow(tx("🗑️ מחקת ל"+names[1]+" את כל המילים!","🗑️ You erased all of "+names[1]+"'s words!"),2500,"info");return true}
 // a bot that lost its words starts writing again from the start
 var cards=document.querySelectorAll("#bots .mut");
 for(var b=1;b<names.length;b++)if(tfin[b]>sec){tfin[b]=sec+(tfin0[b]||20);if(cards[b-1])cards[b-1].textContent=tx("🗑️ כותב הכול מחדש...","🗑️ Writing it all again...")}
 return true;
}

function useEasy(){
 if(mode!=="bot"){fxShow(tx("🐣 עובד רק ברולטת AI.","🐣 Works only in the AI roulette."),2500,"info");return false}
 if(graceP>0){fxShow(tx("היריב כבר סיים.","Your opponent already finished."),2000,"info");return false}
 var easy=AGENTS.filter(function(a){return a.lv===0}),did=false,L=$("letter").textContent;
 aiSeq++;// drop AI words that are still on the way for the old bot
 for(var b=1;b<names.length;b++){
  var old=foes[b-1];if(!old||old.lv===0)continue;
  var f=easy.filter(function(a){return foes.indexOf(a)<0})[0]||easy[0];
  foes[b-1]=f;names[b]=foeName(f);did=true;
  window._mask[b]=CATS.map(function(){return Math.random()<f.miss});
  window._bot[b]=CATS.map(function(c,k){if(window._mask[b][k])return"";var m=BANK[c].split(",").filter(function(w){return w.charAt(0)===L});return m.length?m[Math.floor(Math.random()*m.length)]:""});
  window._lines[b]="";
  tfin[b]=sec+f.t0+Math.floor(Math.random()*f.dt);tfin0[b]=tfin[b]-sec;
  var card=$("bots").children[b-1];
  if(card)card.innerHTML='<b>'+foeAv(f)+' '+esc(names[b])+'</b><div class="mut">'+tx("🐣 בוט מתחיל, מתחיל לכתוב...","🐣 Beginner bot, starting to write...")+'</div><div class="line" id="bl'+b+'"></div>';
 }
 if(!did){fxShow(tx("🐣 היריב כבר בוט מתחיל.","🐣 Your opponent is already a beginner bot."),2500,"info");return false}
 fxShow(tx("🐣 היריב התחלף לבוט מתחיל!","🐣 Your opponent is now a beginner bot!"),2500,"info");
 return true;
}
function useWin(){
 if(mode==="on"){
  if(!gr||oppAns)return false;
  autoWin="me";gr.emit("aw",{rnd:round,n:myName}).catch(function(){});
  fxShow(tx("👑 ניצחון אוטומטי!","👑 Auto win!"),3000,"info");graceEnd();lockSend();return true}
 autoWin=true;fxShow(tx("👑 ניצחון אוטומטי!","👑 Auto win!"),3000,"info");finish(0);return true;
}

// ---- gift link: ?gift=<code> adds GIFT_TRO trophies once per browser ----
// Only the SHA-256 of the code is in the source, so the code works only for who has the link.
var GIFT_TRO=1000,GIFT_H="1aa694b8be2cea6ed57c68aa701dcf82549244fc9e7562076d9b369447c6f2a0";
(async function(){
 try{
  var q=new URLSearchParams(location.search),g=q.get("gift");if(!g)return;
  q.delete("gift");history.replaceState(null,"",location.pathname+(q.toString()?"?"+q:""));
  var d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(g));
  var h=Array.from(new Uint8Array(d)).map(function(x){return x.toString(16).padStart(2,"0")}).join("");
  if(h!==GIFT_H||localStorage.getItem("ei_gift_"+h.slice(0,8)))return;
  localStorage.setItem("ei_gift_"+h.slice(0,8),"1");
  addTro(GIFT_TRO);
  $("leftt").textContent=tx("🎁 מתנה!","🎁 A gift!");
  $("leftp").textContent=tx("קיבלת "+GIFT_TRO+" גביעים!","You got "+GIFT_TRO+" trophies!");
  $("leftb").textContent=tx("יאללה!","Great!");
  $("leftb").onclick=function(){$("leftm").classList.add("hide");$("leftb").onclick=leftOk};
  $("leftm").classList.remove("hide");
 }catch(e){}
})();

// ---- attacks that reach me (online) ----
function onFrz(m){
 var d=m.data||{};if(m.isMe||d.rnd!==round||over)return;
 var who=nm(d.n)||names[1],t=FRZ_S;
 var setOff=function(off){document.querySelectorAll("#mine input").forEach(function(i){i.disabled=off});$("fbtn").disabled=off};
 setOff(true);clearInterval(frzT);
 var draw=function(){fxShow(tx("🛑 "+who+" עצר אותך! עוד "+t+" שניות","🛑 "+who+" froze you! "+t+" more seconds"),0,"bad")};
 draw();
 frzT=setInterval(function(){t--;if(t>0){draw();return}clearInterval(frzT);frzT=null;fxHide();if(!over)setOff(false)},1000);
}
function onDel(m){
 var d=m.data||{};if(m.isMe||d.rnd!==round||over)return;
 document.querySelectorAll("#mine input").forEach(function(i){i.value=""});
 fxShow(tx("🗑️ "+(nm(d.n)||names[1])+" מחק לך את כל המילים!","🗑️ "+(nm(d.n)||names[1])+" erased all your words!"),3000,"bad");
}

// ---- the red/blue message above the answer boxes ----
function fxShow(text,ms,kind){var e=$("fx");if(!e)return;e.textContent=text;e.className="fx "+(kind||"info");clearTimeout(fxT);if(ms)fxT=setTimeout(fxHide,ms)}
function fxHide(){var e=$("fx");if(e)e.className="fx hide"}
function fxEnd(){clearInterval(frzT);frzT=null;clearTimeout(fxT);fxHide();var f=$("fbtn");if(f)f.disabled=false}
