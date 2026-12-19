// Shop: items bought with trophies and used during a round (AI roulette or a friend).
//   💡 hint  (5)  - shows a word for an empty category, as the box's placeholder
//   🛑 stop  (15) - the opponent cannot write for 5 seconds
//   🗑️ del   (20) - erases every word the opponent wrote so far
//   🐣 easy  (50) - AI roulette only: the opponent changes to a beginner bot
//   👑 win   (50) - ends the round now as a win (the opponent gets 0 for the round)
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
 {id:"mix",e:"🌀",p:15,he:"ערבוב",en:"Scramble",dh:"שתי המילים הבאות שהיריב כותב מתערבבות (תפוח ← פתוח)",de:"Your opponent's next two words get their letters mixed"},
 {id:"rr",e:"🔁",p:50,he:"סבב חדש",en:"New round",dh:"הסיבוב מתחיל מחדש עם אות חדשה, מול אותו יריב",de:"The round starts again with a new letter, against the same opponent"},
 {id:"easy",e:"🐣",p:50,he:"החלפה לבוט מתחיל",en:"Swap to a beginner bot",dh:"ברולטת שחקן: היריב מתחלף לבוט ברמת מתחיל",de:"Player Roulette: your opponent changes to a beginner bot"},
 {id:"time",e:"⏰",p:10,he:"עוד 10 שניות",en:"10 more seconds",dh:"בתחרויות: לוחצים על ⏰ ומקבלים עוד 10 שניות. פעם אחת בכל סיבוב",de:"Tournaments: tap ⏰ for 10 more seconds. Once per round"},
 {id:"win",e:"👑",p:50,he:"ניצחון אוטומטי",en:"Auto win",dh:"הסיבוב נגמר מיד בניצחון שלך",de:"The round ends now and you win it"}
];
var COOL_MS=10000,FRZ_S=5,inv={hint:0,stop:0,del:0,mix:0,rr:0,easy:0,win:0,time:0},cool={},coolT={},frzT=null,fxT=null;
try{var iv=JSON.parse(localStorage.getItem("ei_inv")||"{}");SHOP.forEach(function(it){inv[it.id]=Math.max(0,parseInt(iv[it.id])||0)})}catch(e){}
function invSave(){try{localStorage.setItem("ei_inv",JSON.stringify(inv))}catch(e){}}
function shopItem(id){return SHOP.filter(function(it){return it.id===id})[0]}

// ---- the shop screen ----
function goShop(){shopSel=null;drawShop();$("shopm").classList.remove("hide")}
function shopClose(){$("shopm").classList.add("hide")}
// Buying and returning: pick an item, choose how many, then confirm.
// A player holds at most MAXQ of each item. A return gives back the full price, whenever it was bought.
var MAXQ=10,shopSel=null;// {id, n, sell}
function maxQty(it,sell){return sell?inv[it.id]:Math.max(0,Math.min(MAXQ-inv[it.id],Math.floor(Math.max(0,tro)/it.p)))}
function drawShop(msg){
 var h='<h2>🛒 '+tx("חנות","Shop")+'</h2><p class="mut">'+tx("קונים עם גביעים ומשתמשים במשחק נגד שחקן או נגד חבר. אפשר להחזיק עד "+MAXQ+" מכל פריט, ולהחזיר פריט בכל זמן ולקבל את כל הגביעים בחזרה.","Buy with trophies and use them in a game. You can hold up to "+MAXQ+" of each item, and return an item at any time for all its trophies back.")+'</p><div class="shop">';
 SHOP.forEach(function(it){
  var full=inv[it.id]>=MAXQ,mq=maxQty(it);
  h+='<div class="sitem"><div class="se">'+it.e+'</div><div class="sinfo"><b>'+tx(it.he,it.en)+'</b><div class="mut">'+tx(it.dh,it.de)+'</div><div class="mut">'+tx("יש לך: ","You have: ")+inv[it.id]+(full?tx(" (מקסימום)"," (max)"):"")+'</div></div><div class="sbtns"><button class="big" onclick="shopPick(\''+it.id+'\',false)"'+(mq<1?' disabled':'')+'>'+it.p+' 🏆</button>'+(inv[it.id]>0?'<button class="sec ret" onclick="shopPick(\''+it.id+'\',true)">↩️ '+tx("החזרה","Return")+'</button>':'')+'</div></div>';
  if(shopSel&&shopSel.id===it.id){
   var n=shopSel.n,sell=shopSel.sell,top=maxQty(it,sell);
   h+='<div class="sconf'+(sell?' sell':'')+'"><div>'+(sell?tx("כמה "+it.he+" להחזיר?","How many "+it.en+" to return?"):tx("כמה "+it.he+" לקנות?","How many "+it.en+"?"))+'</div><div class="qty"><button class="sec" onclick="shopQty(-1)"'+(n<=1?' disabled':'')+'>−</button><b>'+n+'</b><button class="sec" onclick="shopQty(1)"'+(n>=top?' disabled':'')+'>+</button></div><div>'+(sell?tx("תקבל בחזרה: ","You get back: "):tx("סה\"כ: ","Total: "))+'<b>'+(n*it.p)+' 🏆</b></div><div class="row"><button class="big" onclick="buy()">'+(sell?tx("↩️ אישור החזרה","↩️ Confirm return"):tx("✅ אישור קנייה","✅ Confirm"))+'</button><button class="big sec" onclick="shopPick(null)">'+tx("ביטול","Cancel")+'</button></div></div>';
  }
 });
 h+='</div><p class="mut" id="shopmsg">'+(msg||"")+'</p><button class="big" style="margin-top:6px;background:var(--mut)" onclick="shopClose()">'+tx("סגור","Close")+'</button>';
 $("shopv").innerHTML=h;
 var cf=document.querySelector("#shopv .sconf");if(cf)cf.scrollIntoView({block:"nearest",behavior:"smooth"});
}
function shopPick(id,sell){var it=id&&shopItem(id);shopSel=it&&maxQty(it,sell)>0?{id:id,n:1,sell:!!sell}:null;drawShop()}
function shopQty(d){if(!shopSel)return;var it=shopItem(shopSel.id);shopSel.n=Math.max(1,Math.min(maxQty(it,shopSel.sell),shopSel.n+d));drawShop()}
function buy(){
 if(!shopSel)return;var it=shopItem(shopSel.id),n=shopSel.n,sell=shopSel.sell;shopSel=null;
 if(!it||n<1||n>maxQty(it,sell)){drawShop(sell?tx("אין לך מספיק מהפריט הזה.","You don't have that many."):tx("אין לך מספיק גביעים או שכבר יש לך "+MAXQ+".","Not enough trophies, or you already hold "+MAXQ+"."));return}
 if(sell){inv[it.id]-=n;invSave();addTro(it.p*n);drawShop(tx("↩️ החזרת "+n+" × "+it.e+" "+it.he+" וקיבלת "+(n*it.p)+" גביעים.","↩️ You returned "+n+" × "+it.e+" "+it.en+" and got "+(n*it.p)+" trophies."));drawItems();return}
 addTro(-it.p*n);inv[it.id]+=n;invSave();
 drawShop(tx("✅ קנית "+n+" × "+it.e+" "+it.he+"!","✅ You bought "+n+" × "+it.e+" "+it.en+"!"));drawItems();
}

// ---- the item bar in the game ----
function itemsOn(){return curScreen==="s-game"&&(mode==="bot"||mode==="on"||mode==="tour")}
// ⏰ works only in tournaments; the other items only against a player or a friend
function itemHere(id){return mode==="tour"?id==="time":id!=="time"}
function drawItems(){
 var e=$("items");if(!e)return;
 var list=SHOP.filter(function(it){return(inv[it.id]>0||cool[it.id])&&itemHere(it.id)});
 if(!itemsOn()){e.classList.add("hide");e.innerHTML="";return}
 e.classList.remove("hide");
 e.innerHTML='<button class="item mini" title="'+tx("חנות","Shop")+'" onclick="goShop()">🛒</button>'+list.map(function(it){
  var left=cool[it.id]?Math.max(0,COOL_MS-(Date.now()-cool[it.id])):0;
  var ring=left?'<svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" style="animation-duration:'+COOL_MS+'ms;animation-delay:-'+(COOL_MS-left)+'ms"/></svg>':'';
  var spent=it.id==="time"&&mode==="tour"&&T&&timeRound===T.round;
  return '<button class="item'+(left||spent?' cool':'')+'" title="'+tx(it.he,it.en)+'" onclick="useItem(\''+it.id+'\')"'+(left||spent||!inv[it.id]?' disabled':'')+'>'+ring+'<span class="ie">'+it.e+'</span>'+(inv[it.id]>1?'<span class="ic">'+inv[it.id]+'</span>':'')+'</button>';
 }).join("");
}
function useItem(id){
 if(!itemsOn()||!itemHere(id)||!inv[id]||cool[id])return;
 if(id==="time"){if(!(tLeft>0))return;if(timeRound===T.round){fxShow(tx("⏰ כבר השתמשת ב-⏰ בסיבוב הזה.","⏰ You already used ⏰ this round."),2500,"info");return}timeRound=T.round;addTime(tx("⏰ עוד "+EXTRA_S+" שניות!","⏰ "+EXTRA_S+" more seconds!"))}
 else if(over)return;
 var ok=id==="time"?true:id==="hint"?useHint():id==="stop"?useStop():id==="del"?useDel():id==="mix"?useMix():id==="rr"?useRr():id==="easy"?useEasy():useWin();
 if(!ok)return;
 inv[id]--;invSave();if(id==="time"){drawItems();return}// ⏰: once per round, no waiting ring
 cool[id]=Date.now();drawItems();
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
  var m=BANK[CATS[k]].split(",").filter(function(w){return fitL(w,L)});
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
 if(mode!=="bot"){fxShow(tx("🐣 עובד רק ברולטת שחקן.","🐣 Works only in the Player Roulette."),2500,"info");return false}
 if(graceP>0){fxShow(tx("היריב כבר סיים.","Your opponent already finished."),2000,"info");return false}
 var easy=AGENTS.filter(function(a){return a.lv===0}),did=false,L=$("letter").textContent;
 aiSeq++;// drop AI words that are still on the way for the old bot
 for(var b=1;b<names.length;b++){
  var old=foes[b-1];if(!old||old.lv===0)continue;
  var f=easy.filter(function(a){return foes.indexOf(a)<0})[0]||easy[0];
  foes[b-1]=f;names[b]=foeName(f);did=true;
  window._mask[b]=CATS.map(function(){return Math.random()<f.miss});
  window._bot[b]=CATS.map(function(c,k){if(window._mask[b][k])return"";var m=BANK[c].split(",").filter(function(w){return fitL(w,L)});return m.length?m[Math.floor(Math.random()*m.length)]:""});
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


// ---- 🔁 new round: same opponent, new letter; the current round does not count ----
function useRr(){
 if(!oppWriting()){fxShow(tx("היריב כבר סיים.","Your opponent already finished."),2000,"info");return false}
 if(mode==="on"){if(!gr)return false;var k=rrN+1;gr.emit("rr",{rnd:round,k:k,n:myName}).catch(function(){});rrRestart(k,"");return true}
 aiSeq++;stop();clearTimeout(spinT);round--;nextRound();
 setTimeout(function(){fxShow(tx("🔁 סיבוב חדש עם אות חדשה!","🔁 New round with a new letter!"),3000,"info")},50);
 return true;
}

// ---- 🌀 scramble: the opponent's next MIX_N words get their letters mixed ----
var MIX_N=2,mixLeft=0,botMix=[];
// Mix the letters of each part of the word; spaces and marks stay in place. Hebrew final
// forms are fixed after the mix (a final letter inside the word becomes regular, and the
// last letter becomes final). Words that can't change (one letter, "אאא") stay the same.
var TOFIN={"כ":"ך","מ":"ם","נ":"ן","פ":"ף","צ":"ץ"};
function scramble(w){
 return String(w).split(" ").map(function(part){
  var pos=[],ch=[];
  for(var i=0;i<part.length;i++)if(/[\u05D0-\u05EAA-Za-z]/.test(part[i])){pos.push(i);ch.push(FIN[part[i]]||part[i])}
  if(ch.length<2)return part;
  var orig=ch.join(""),out=ch.slice(),n=0;
  do{for(var j=out.length-1;j>0;j--){var r=Math.floor(Math.random()*(j+1)),t=out[j];out[j]=out[r];out[r]=t}n++}while(out.join("")===orig&&n<20);
  var a=part.split("");pos.forEach(function(p,k){a[p]=out[k]});
  var lastPos=pos[pos.length-1];if(TOFIN[a[lastPos]]&&/[\u05D0-\u05EA]/.test(a[lastPos]))a[lastPos]=TOFIN[a[lastPos]];
  return a.join("");
 }).join(" ");
}
function useMix(){
 if(!oppWriting()){fxShow(tx("היריב כבר סיים.","Your opponent already finished."),2000,"info");return false}
 if(mode==="on"){if(!gr)return false;gr.emit("mix",{rnd:round,n:myName}).catch(function(){});fxShow(tx("🌀 שתי המילים הבאות של "+names[1]+" יתערבבו!","🌀 "+names[1]+"'s next two words will be scrambled!"),2500,"info");return true}
 var cards=document.querySelectorAll("#bots .mut");
 for(var b=1;b<names.length;b++)if(tfin[b]>sec){botMix[b]=(botMix[b]||0)+MIX_N;if(cards[b-1])cards[b-1].textContent=tx("🌀 מבולבל, כותב...","🌀 Mixed up, writing...")}
 return true;
}
// Bots: at the end of the round, their next MIX_N answers (in category order) are mixed.
function mixBots(){
 for(var b=1;b<names.length;b++){var left=botMix[b]||0;if(!left||!window._bot[b])continue;
  window._bot[b]=window._bot[b].map(function(cell){return cell?words(cell).map(function(w){if(left>0){left--;return scramble(w)}return w}).join(", "):cell});
 }
 botMix=[];
}
// Online: the friend scrambled me. Each word I finish next (leave the box, or type a comma) is mixed.
function onMix(m){
 var d=m.data||{};if(m.isMe||d.rnd!==round||over)return;
 document.querySelectorAll("#mine input").forEach(function(i){i.dataset.seen=JSON.stringify(words(i.value).map(nrm))});
 mixLeft+=MIX_N;
 fxShow(tx("🌀 "+(nm(d.n)||names[1])+" ערבב לך את "+MIX_N+" המילים הבאות!","🌀 "+(nm(d.n)||names[1])+" will scramble your next "+MIX_N+" words!"),3500,"bad");
}
function mixInput(inp,all){
 if(mixLeft<=0||!inp)return;
 var raw=inp.value,ends=/[,،]\s*$/.test(raw),ws=words(raw);if(!ws.length)return;
 var seen=[];try{seen=JSON.parse(inp.dataset.seen||"[]")}catch(e){}
 var lastOpen=!all&&!ends?ws.length-1:-1,changed=false;
 ws=ws.map(function(w,i){if(i===lastOpen||seen.indexOf(nrm(w))>-1||mixLeft<=0)return w;var s=scramble(w);mixLeft--;changed=true;seen.push(nrm(s));return s});
 seen=seen.concat(ws.map(nrm));inp.dataset.seen=JSON.stringify(seen);
 if(changed){inp.value=ws.join(", ")+(ends?", ":"");inp.classList.add("mixed");setTimeout(function(){inp.classList.remove("mixed")},900)}
}
function mixAll(){document.querySelectorAll("#mine input").forEach(function(i){mixInput(i,true)})}
document.addEventListener("input",function(e){var t=e.target;if(mixLeft>0&&t&&/^a\d+$/.test(t.id)&&/[,،]\s*$/.test(t.value))mixInput(t,false)});
document.addEventListener("change",function(e){var t=e.target;if(mixLeft>0&&t&&/^a\d+$/.test(t.id))mixInput(t,true)});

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
