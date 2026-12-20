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
 {id:"jump",e:"😱",p:10,he:"ג'מפסקר",en:"Jumpscare",dh:"תמונה מפחידה שבחרת קופצת ליריב על כל המסך, עם צעקה",de:"A scary picture you chose jumps onto your opponent's whole screen, with a scream"},
 {id:"clown",e:"🤡",p:20,he:"ליצן עוזר",en:"Helper clown",dh:"ליצן מופיע וכותב לך 3 מילים נכונות בתיבות ריקות",de:"A clown pops up and writes 3 correct words in your empty boxes"},
 {id:"rr",e:"🔁",p:50,he:"סבב חדש",en:"New round",dh:"הסיבוב מתחיל מחדש עם אות חדשה, מול אותו יריב",de:"The round starts again with a new letter, against the same opponent"},
 {id:"easy",e:"🐣",p:50,he:"החלפה לבוט מתחיל",en:"Swap to a beginner bot",dh:"ברולטת שחקן: היריב מתחלף לבוט ברמת מתחיל",de:"Player Roulette: your opponent changes to a beginner bot"},
 {id:"time",e:"⏰",p:10,he:"עוד 10 שניות",en:"10 more seconds",dh:"בתחרויות: לוחצים על ⏰ ומקבלים עוד 10 שניות. פעם אחת בכל סיבוב",de:"Tournaments: tap ⏰ for 10 more seconds. Once per round"},
 {id:"win",e:"👑",p:50,he:"ניצחון אוטומטי",en:"Auto win",dh:"הסיבוב נגמר מיד בניצחון שלך",de:"The round ends now and you win it"}
];
var COOL_MS=10000,FRZ_S=5,inv={hint:0,stop:0,del:0,mix:0,jump:0,clown:0,rr:0,easy:0,win:0,time:0},cool={},coolT={},frzT=null,fxT=null;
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
 var conf="";// the confirm box opens under the pair of items (two in a row), not between them
 SHOP.forEach(function(it,idx){
  var full=inv[it.id]>=MAXQ,mq=maxQty(it);
  h+='<div class="sitem"><div class="se">'+it.e+'</div><div class="sinfo"><b>'+tx(it.he,it.en)+'</b><div class="mut">'+tx(it.dh,it.de)+'</div><div class="mut">'+tx("יש לך: ","You have: ")+inv[it.id]+(full?tx(" (מקסימום)"," (max)"):"")+'</div></div><div class="sbtns"><button class="big" onclick="shopPick(\''+it.id+'\',false)"'+(mq<1?' disabled':'')+'>'+it.p+' 🏆</button>'+(inv[it.id]>0?'<button class="sec ret" onclick="shopPick(\''+it.id+'\',true)">↩️ '+tx("החזרה","Return")+'</button>':'')+'</div></div>';
  if(shopSel&&shopSel.id===it.id){
   var n=shopSel.n,sell=shopSel.sell,top=maxQty(it,sell);
   conf='<div class="sconf'+(sell?' sell':'')+'"><div>'+(sell?tx("כמה "+it.he+" להחזיר?","How many "+it.en+" to return?"):tx("כמה "+it.he+" לקנות?","How many "+it.en+"?"))+'</div><div class="qty"><button class="sec" onclick="shopQty(-1)"'+(n<=1?' disabled':'')+'>−</button><b>'+n+'</b><button class="sec" onclick="shopQty(1)"'+(n>=top?' disabled':'')+'>+</button></div><div>'+(sell?tx("תקבל בחזרה: ","You get back: "):tx("סה\"כ: ","Total: "))+'<b>'+(n*it.p)+' 🏆</b></div><div class="row"><button class="big" onclick="buy()">'+(sell?tx("↩️ אישור החזרה","↩️ Confirm return"):tx("✅ אישור קנייה","✅ Confirm"))+'</button><button class="big sec" onclick="shopPick(null)">'+tx("ביטול","Cancel")+'</button></div></div>';
  }
  if(conf&&(idx%2===1||idx===SHOP.length-1)){h+=conf;conf=""}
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
 if(it.id==="jump"){shopClose();jumpOpen()}// right after buying: choose the jumpscare picture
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
 var ok=id==="time"?true:id==="hint"?useHint():id==="stop"?useStop():id==="del"?useDel():id==="mix"?useMix():id==="jump"?useJump():id==="clown"?useClown():id==="rr"?useRr():id==="easy"?useEasy():useWin();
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
function onMix(m){var d=m.data||{};if(m.isMe||d.rnd!==round||over)return;mixMe(nm(d.n)||names[1])}
function mixMe(who){
 document.querySelectorAll("#mine input").forEach(function(i){i.dataset.seen=JSON.stringify(words(i.value).map(nrm))});
 mixLeft+=MIX_N;
 fxShow(tx("🌀 "+who+" ערבב לך את "+MIX_N+" המילים הבאות!","🌀 "+who+" will scramble your next "+MIX_N+" words!"),3500,"bad");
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
function onFrz(m){var d=m.data||{};if(m.isMe||d.rnd!==round||over)return;frzMe(nm(d.n)||names[1])}
function frzMe(who){
 var t=FRZ_S;
 var setOff=function(off){document.querySelectorAll("#mine input").forEach(function(i){i.disabled=off});$("fbtn").disabled=off};
 setOff(true);clearInterval(frzT);
 var draw=function(){fxShow(tx("🛑 "+who+" עצר אותך! עוד "+t+" שניות","🛑 "+who+" froze you! "+t+" more seconds"),0,"bad")};
 draw();
 frzT=setInterval(function(){t--;if(t>0){draw();return}clearInterval(frzT);frzT=null;fxHide();if(!over)setOff(false)},1000);
}
function onDel(m){var d=m.data||{};if(m.isMe||d.rnd!==round||over)return;delMe(nm(d.n)||names[1])}
function delMe(who){
 document.querySelectorAll("#mine input").forEach(function(i){i.value=""});
 fxShow(tx("🗑️ "+who+" מחק לך את כל המילים!","🗑️ "+who+" erased all your words!"),3000,"bad");
}

// ---- bots use shop items against the player too (never 👑 auto win) ----
// In about one round of three, one bot uses one item at a random moment while both still write.
var BOT_ATK_P=.35,BOT_ATK=[["stop",.3],["mix",.25],["jump",.2],["rr",.13],["del",.12]],botAtk=null;
function botAtkPlan(){
 botAtk=null;if(mode!=="bot"||Math.random()>=BOT_ATK_P)return;
 var b=1+Math.floor(Math.random()*(names.length-1)),end=tfin[b]||30;if(end<12)return;
 var r=Math.random(),type="stop";for(var i=0,acc=0;i<BOT_ATK.length;i++){acc+=BOT_ATK[i][1];if(r<acc){type=BOT_ATK[i][0];break}}
 botAtk={b:b,type:type,t:6+Math.floor(Math.random()*(end-10))};
}
function botAtkTick(){
 if(!botAtk||over||graceP>0||sec<botAtk.t)return;
 var a=botAtk,who=names[a.b];botAtk=null;
 if(!(tfin[a.b]>sec))return;
 var card=document.querySelectorAll("#bots .mut")[a.b-1];
 var said={stop:"🛑 השתמש בעצירה!",mix:"🌀 השתמש בערבוב!",jump:"😱 הפחיד אותך!",rr:"🔁 התחיל סיבוב חדש!",del:"🗑️ השתמש במחיקה!"},saidEn={stop:"🛑 used Freeze!",mix:"🌀 used Scramble!",jump:"😱 scared you!",rr:"🔁 started a new round!",del:"🗑️ used Erase!"};
 if(card)card.textContent=tx(said[a.type],saidEn[a.type]);
 if(a.type==="stop")frzMe(who);
 else if(a.type==="mix")mixMe(who);
 else if(a.type==="del")delMe(who);
 else if(a.type==="jump")jumpShow("",false);
 else if(a.type==="rr"){aiSeq++;stop();clearTimeout(spinT);round--;nextRound();setTimeout(function(){fxShow(tx("🔁 "+who+" התחיל את הסיבוב מחדש עם אות חדשה!","🔁 "+who+" restarted the round with a new letter!"),3000,"bad")},50);return true}
 return false;
}

// ---- the red/blue message above the answer boxes ----
function fxShow(text,ms,kind){var e=$("fx");if(!e)return;e.textContent=text;e.className="fx "+(kind||"info");clearTimeout(fxT);if(ms)fxT=setTimeout(fxHide,ms)}
function fxHide(){var e=$("fx");if(e)e.className="fx hide"}
function fxEnd(){clearInterval(frzT);frzT=null;clearTimeout(fxT);fxHide();var f=$("fbtn");if(f)f.disabled=false}

// ---- 😱 jumpscare ----
// After buying, the player chooses the picture (paste, file or link). A file or pasted picture
// is made very small (it travels to the friend inside one game message, under 8 KB); a link is
// kept as a link. No picture: a scary face 👹. Friend game: the picture jumps onto the friend's
// whole screen for 1.4 s, shaking, with a scream. Bots: the bot gets scared and loses 4 seconds.
var JUMP_S=4,jumpNew="";
function jumpImg(){try{return localStorage.getItem("ei_jump")||""}catch(e){return""}}
function jumpOpen(msg){
 var cur=jumpNew||jumpImg();
 $("jumpv").innerHTML='<h2>😱 '+tx("בחר את התמונה של הג'מפסקר שלך","Choose your jumpscare picture")+'</h2>'+
  '<p class="mut">'+tx("התמונה הזו תקפוץ ליריב על כל המסך. העתיקו תמונה מפחידה והדביקו, או בחרו מהמכשיר.","This picture jumps onto your opponent's whole screen. Copy a scary picture and paste it, or pick one from your device.")+'</p>'+
  '<div class="row" style="flex-wrap:wrap"><button class="big" onclick="jumpPaste()">📋 '+tx("הדבקת התמונה שהעתקתי","Paste the copied picture")+'</button><button class="big sec" onclick="$(\'jumpfile\').click()">📁 '+tx("בחירה מהמכשיר","Pick from device")+'</button></div>'+
  '<input id="jumplink" placeholder="'+tx("או הדביקו כאן קישור לתמונה (https://...)","Or paste a picture link (https://...)")+'" onchange="jumpLink(this.value)" style="margin-top:8px">'+
  '<input type="file" id="jumpfile" accept="image/*" class="hide" onchange="if(this.files[0])jumpFile(this.files[0])">'+
  '<div class="jprev" id="jprev">'+(cur?'':'👹')+'</div>'+
  '<p class="mut" id="jumpmsg">'+(msg||(cur?"":tx("בלי תמונה, היריב יקבל פרצוף מפחיד 👹","With no picture, your opponent gets a scary face 👹")))+'</p>'+
  '<button class="big" onclick="jumpSave()">✅ '+tx("שמירה","Save")+'</button>'+
  '<button class="big" style="margin-top:8px;background:var(--mut)" onclick="$(\'jumpm\').classList.add(\'hide\');jumpNew=\'\'">'+tx("סגור","Close")+'</button>';
 if(cur)$("jprev").style.backgroundImage=bgCss(cur);
 $("jumpm").classList.remove("hide");
}
function jumpSave(){if(jumpNew){try{localStorage.setItem("ei_jump",jumpNew)}catch(e){}}jumpNew="";$("jumpm").classList.add("hide");fxShow(tx("😱 הג'מפסקר מוכן!","😱 Your jumpscare is ready!"),2000,"info")}
async function jumpPaste(){
 try{var items=await navigator.clipboard.read();
  for(var i=0;i<items.length;i++){var t=items[i].types.filter(function(x){return x.indexOf("image/")===0})[0];if(t){jumpFile(await items[i].getType(t));return}
   if(items[i].types.indexOf("text/plain")>-1){var s=(await(await items[i].getType("text/plain")).text()).trim();if(/^https?:/i.test(s)){jumpLink(s);return}}}
  jumpOpen(tx("❗ לא מצאתי תמונה בהעתקה.","❗ No picture in the clipboard."));
 }catch(e){jumpOpen(tx("❗ הדפדפן לא נתן לקרוא את ההעתקה. נסו Ctrl+V או בחירה מהמכשיר.","❗ The browser did not allow reading the clipboard. Try Ctrl+V or pick from device."))}
}
document.addEventListener("paste",function(e){
 if($("jumpm").classList.contains("hide"))return;var d=e.clipboardData;if(!d)return;
 var f=Array.prototype.filter.call(d.files||[],function(x){return/^image\//.test(x.type)})[0];if(f){e.preventDefault();jumpFile(f)}
});
function jumpFile(blob){
 var url=URL.createObjectURL(blob),im=new Image();
 im.onload=function(){
  var size=240,d="";
  for(var tries=0;tries<6;tries++){
   var k=Math.min(1,size/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");
   c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
   c.getContext("2d").drawImage(im,0,0,c.width,c.height);d=c.toDataURL("image/jpeg",.6);
   if(d.length<6500)break;size=Math.round(size*.8);
  }
  URL.revokeObjectURL(url);jumpNew=d;jumpOpen(tx("✅ התמונה מוכנה. לחצו שמירה.","✅ Picture ready. Press Save."));
 };
 im.onerror=function(){URL.revokeObjectURL(url);jumpOpen(tx("❗ זה לא קובץ תמונה.","❗ That is not a picture file."))};
 im.src=url;
}
function jumpLink(u){
 u=String(u||"").trim();if(!/^https?:\/\//i.test(u)||u.length>1500){jumpOpen(tx("❗ קישור לתמונה צריך להתחיל ב-https://","❗ A picture link must start with https://"));return}
 var im=new Image();im.onload=function(){jumpNew=u;jumpOpen(tx("✅ התמונה מוכנה. לחצו שמירה.","✅ Picture ready. Press Save."))};
 im.onerror=function(){jumpOpen(tx("❗ לא הצלחתי לפתוח את התמונה מהקישור.","❗ Could not open the picture from that link."))};im.src=u;
}
function useJump(){
 if(!oppWriting()){fxShow(tx("היריב כבר סיים.","Your opponent already finished."),2000,"info");return false}
 if(mode==="on"){if(!gr)return false;gr.emit("jump",{rnd:round,n:myName,img:jumpImg()}).catch(function(){});fxShow(tx("😱 הפחדת את "+names[1]+"!","😱 You scared "+names[1]+"!"),2500,"info");return true}
 var cards=document.querySelectorAll("#bots .mut");
 for(var b=1;b<names.length;b++)if(tfin[b]>sec){tfin[b]+=JUMP_S;if(cards[b-1])cards[b-1].textContent=tx("😱 נבהל! מאבד "+JUMP_S+" שניות","😱 Scared! Loses "+JUMP_S+" seconds")}
 fxShow(tx("😱 הפחדת את "+names[1]+"!","😱 You scared "+names[1]+"!"),2500,"info");// the one who uses it does not see or hear the scare
 return true;
}
// The friend scared me
function onJump(m){var d=m.data||{};if(m.isMe||d.rnd!==round||over)return;var u=String(d.img||"");if(!/^(https?:\/\/|data:image\/)/i.test(u))u="";jumpShow(u,false)}
// small=true: a short preview for the player who used it on a bot
function jumpShow(u,small){
 var o=$("jumpo");o.className="jumpo"+(small?" small":"");o.textContent="";
 if(u){o.style.backgroundImage=bgCss(u);o.classList.add("pic")}else{o.style.backgroundImage="";o.textContent="👹"}
 if(typeof musicPause==="function")musicPause("jump");scream();// only the one who is scared hears it
 clearTimeout(o._t);o._t=setTimeout(function(){o.className="jumpo hide";if(typeof musicResume==="function")musicResume("jump")},small?900:1400);
}
// A loud, scary scream (1.4 s), made with Web Audio, no sound file. Four layers through one
// compressor (very loud, without breaking up): a screech of three clashing tones that shakes,
// a rising noise burst, a low hit at the start, and a short sharp sting.
// ctx: an AudioContext (or an OfflineAudioContext, to check the sound); the game's by default.
function scream(ctx){
 var a=ctx||audio();if(!a)return;var t=a.currentTime+.01,END=1.4;
 var comp=a.createDynamicsCompressor();comp.threshold.value=-20;comp.knee.value=6;comp.ratio.value=12;comp.attack.value=.002;comp.release.value=.2;
 var out=a.createGain();out.gain.value=1.6;comp.connect(out);out.connect(a.destination);
 var env=function(g,peak,hold){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.012);g.gain.setValueAtTime(peak,t+hold);g.gain.exponentialRampToValueAtTime(.0001,t+END)};
 // 1. screech: three clashing saw tones, up fast, then shaking down; a little distortion
 var shp=a.createWaveShaper(),curve=new Float32Array(1024);for(var i=0;i<1024;i++){var x=i/512-1;curve[i]=Math.tanh(x*3)}shp.curve=curve;
 var sg=a.createGain();env(sg,.55,.9);shp.connect(sg);sg.connect(comp);
 var lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=11;lg.gain.value=60;lfo.connect(lg);lfo.start(t);lfo.stop(t+END);
 [620,659,931].forEach(function(f){var o=a.createOscillator();o.type="sawtooth";
  o.frequency.setValueAtTime(f*.7,t);o.frequency.exponentialRampToValueAtTime(f*2.1,t+.28);o.frequency.exponentialRampToValueAtTime(f*1.5,t+END);
  lg.connect(o.frequency);o.connect(shp);o.start(t);o.stop(t+END)});
 // 2. noise burst, rising
 var len=Math.ceil(a.sampleRate*END),buf=a.createBuffer(1,len,a.sampleRate),ch=buf.getChannelData(0);for(var j=0;j<len;j++)ch[j]=Math.random()*2-1;
 var n=a.createBufferSource(),bp=a.createBiquadFilter(),ng=a.createGain();n.buffer=buf;bp.type="bandpass";bp.Q.value=1.4;
 bp.frequency.setValueAtTime(700,t);bp.frequency.exponentialRampToValueAtTime(3200,t+.45);env(ng,.9,.6);
 n.connect(bp);bp.connect(ng);ng.connect(comp);n.start(t);n.stop(t+END);
 // 3. low hit
 var b=a.createOscillator(),bg=a.createGain();b.type="sine";b.frequency.setValueAtTime(110,t);b.frequency.exponentialRampToValueAtTime(34,t+.45);
 bg.gain.setValueAtTime(.0001,t);bg.gain.exponentialRampToValueAtTime(1,t+.01);bg.gain.exponentialRampToValueAtTime(.0001,t+.6);
 b.connect(bg);bg.connect(comp);b.start(t);b.stop(t+.65);
 // 4. sharp sting
 var st=a.createOscillator(),stg=a.createGain();st.type="square";st.frequency.setValueAtTime(1900,t);st.frequency.exponentialRampToValueAtTime(1400,t+.25);
 stg.gain.setValueAtTime(.0001,t);stg.gain.exponentialRampToValueAtTime(.35,t+.005);stg.gain.exponentialRampToValueAtTime(.0001,t+.3);
 st.connect(stg);stg.connect(comp);st.start(t);st.stop(t+.32);
}

// ---- 🤡 helper clown: pops up next to an empty box and types a correct word in it, letter by
// letter, then goes to the next one: 3 boxes. Words come from the word bank for the round's
// letter (first or last letter, by the mode) and are not words the player already wrote.
var CLOWN_N=3;
function useClown(){
 var L=$("letter").textContent,used=[],plan=[];
 document.querySelectorAll("#mine input").forEach(function(i){words(i.value).forEach(function(w){used.push(nrm(w))})});
 CATS.forEach(function(c,k){
  var inp=$("a"+k);if(plan.length>=CLOWN_N||!inp||inp.value.trim()||inp.disabled||inp===document.activeElement)return;
  var m=BANK[c].split(",").filter(function(w){return fitL(w,L)&&used.indexOf(nrm(w))<0});
  if(!m.length)return;var w=m[Math.floor(Math.random()*m.length)];used.push(nrm(w));plan.push([inp,w]);
 });
 if(!plan.length){fxShow(tx("🤡 הליצן לא מצא תיבה ריקה שהוא יודע מה לכתוב בה.","🤡 The clown found no empty box he knows a word for."),2500,"info");return false}
 var o=$("clowno");o.className="clowno pop";o.innerHTML='🤡<span class="say">'+tx("אני אעזור!","I'll help!")+'</span>';
 var place=function(inp){var r=inp.getBoundingClientRect();o.style.left=Math.max(4,Math.min(innerWidth-70,r.left-30))+"px";o.style.top=Math.max(4,r.top-62)+"px"};
 place(plan[0][0]);
 var step=function(i){
  if(i>=plan.length||over||curScreen!=="s-game"){o.className="clowno pop";o.innerHTML='🤡<span class="say">'+tx("הנה, עזרתי לך!","There, I helped!")+'</span>';setTimeout(function(){o.className="clowno hide"},1100);return}
  var inp=plan[i][0],w=plan[i][1],j=0;inp.scrollIntoView({block:"center",behavior:"smooth"});
  setTimeout(function(){
   place(inp);o.className="clowno typing";inp.classList.add("clowned");
   (function type(){
    if(over||inp.disabled){step(plan.length);return}
    if(inp.value.length>j&&j===0){step(i+1);return}// the player started writing here: leave it
    inp.value=w.slice(0,++j);
    if(j<w.length)setTimeout(type,90);else{setTimeout(function(){inp.classList.remove("clowned");step(i+1)},350)}
   })();
  },i?250:450);
 };
 step(0);
 return true;
}
