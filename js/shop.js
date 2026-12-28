// Shop: items bought with trophies and used during a round (AI roulette or a friend).
//   💡 hint  (5)  - writes a word in an empty box (it counts in the score)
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
 {id:"hint",e:"💡",p:5,he:"רמז",en:"Hint",dh:"מילה נכונה בתיבה ריקה",de:"A correct word in an empty box"},
 {id:"stop",e:"🛑",p:15,he:"עצירה",en:"Freeze",dh:"היריב קפוא 5 שניות",de:"Opponent frozen 5 seconds"},
 {id:"del",e:"🗑️",p:20,he:"מחיקה",en:"Erase",dh:"מוחק את מילות היריב",de:"Erases the opponent's words"},
 {id:"mix",e:"🌀",p:15,he:"ערבוב",en:"Scramble",dh:"2 המילים הבאות של היריב מתערבבות",de:"Opponent's next 2 words get mixed"},
 {id:"jump",e:"😱",p:10,he:"ג'מפסקר",en:"Jumpscare",dh:"תמונה מפחידה קופצת ליריב, עם צעקה",de:"A scary picture jumps at the opponent, with a scream"},
 {id:"clown",e:"🤡",p:20,he:"ליצן עוזר",en:"Helper clown",dh:"ליצן כותב לך 3 מילים נכונות",de:"A clown writes you 3 correct words"},
 {id:"rr",e:"🔁",p:50,he:"סבב חדש",en:"New round",dh:"סיבוב מחדש עם אות חדשה",de:"The round restarts with a new letter"},
 {id:"easy",e:"🐣",p:50,he:"החלפה לשחקן מתחיל",en:"Swap to a beginner",dh:"ברולטה: היריב מתחלף למתחיל",de:"Roulette: opponent becomes a beginner"},
 {id:"time",e:"⏰",p:10,he:"עוד 10 שניות",en:"10 more seconds",dh:"בתחרויות: עוד 10 שניות, פעם בסיבוב",de:"Tournaments: 10 more seconds, once a round"},
 {id:"win",e:"👑",p:50,he:"ניצחון אוטומטי",en:"Auto win",dh:"הסיבוב נגמר עכשיו בניצחונך",de:"The round ends now, you win"}
];
var COOL_MS=10000,FRZ_S=5,inv={hint:0,stop:0,del:0,mix:0,jump:0,clown:0,rr:0,easy:0,win:0,time:0},cool={},coolT={},frzT=null,fxT=null;
try{var iv=JSON.parse(localStorage.getItem("ei_inv")||"{}");SHOP.forEach(function(it){inv[it.id]=Math.max(0,parseInt(iv[it.id])||0)})}catch(e){}
function invSave(){try{localStorage.setItem("ei_inv",JSON.stringify(inv))}catch(e){}if(typeof drawHome==="function")drawHome()}
function shopItem(id){return SHOP.filter(function(it){return it.id===id})[0]}

// ---- the shop screen ----
function goShop(){shopSel=null;drawShop();$("shopm").classList.remove("hide")}
function shopClose(){$("shopm").classList.add("hide")}
// Buying and returning: pick an item, choose how many, then confirm.
// A player holds at most MAXQ of each item. A return gives back the full price, whenever it was bought.
var MAXQ=10,shopSel=null;// {id, n, sell}
function maxQty(it,sell){return sell?inv[it.id]:Math.max(0,Math.min(MAXQ-inv[it.id],Math.floor(Math.max(0,tro)/it.p)))}
var SHOP_HUE={"hint": "hue-yellow", "stop": "hue-red", "del": "hue-slate", "mix": "hue-purple", "jump": "hue-purple", "clown": "hue-pink", "rr": "hue-cyan", "easy": "hue-green", "time": "hue-blue", "win": "hue-gold"};
function drawShop(msg){
 var h='<div class="bs"><div class="bshead"><button class="bsx" onclick="shopClose()"><img src="img/icons/close.svg" alt=""></button><span class="bstitle">'+tx("חנות","Shop")+'</span><span class="bswallet"><img class="ic" src="img/icons/trophy.svg" alt=""><b>'+tro+'</b></span></div>';
 h+='<div class="bsnote">'+tx("קונים עם גביעים ומשתמשים במשחק. עד "+MAXQ+" מכל פריט; החזרה מקבלת את כל הגביעים בחזרה.","Buy with trophies and use them in a game. Up to "+MAXQ+" of each item; a return gives all the trophies back.")+'</div>';
 // the daily wheel: a free deal
 var dd=typeof dailyDone==="function"&&dailyDone();
 h+='<div class="bspanel"><div class="bsph">'+tx("מבצע יומי","Daily deal")+'<span class="bstag '+(dd?"wait":"free")+'">'+(dd?tx("מחר","Tomorrow"):tx("חינם","Free"))+'</span></div><div class="bsrow"><div class="bcard" onclick="shopClose();dailyOpen()"><div class="bimg hue-pink"><img src="img/icons/roulette.svg" alt=""></div><div class="bname">'+tx("הגלגל היומי","Daily wheel")+'</div><div class="bdesc">'+tx("סיבוב אחד ביום: גביעים או פריטים","One spin a day: trophies or items")+'</div><div class="bprice '+(dd?"wait":"free")+'">'+(dd?tx("סובבת היום","Spun today"):tx("חינם","FREE"))+'</div></div>'+
  (typeof DAILY!=="undefined"?'<div class="bprizes"><div class="bpzh">'+tx("מה אפשר לזכות בסיבוב","What a spin can give")+'</div><div class="bptiles">'+DAILY.map(function(p){var it=p.it?SHOP.filter(function(s){return s.id===p.it})[0]:null;return'<div class="bpt'+(p.t>=100?" rare":"")+'"><img src="img/icons/'+(p.it?({hint:"hint",stop:"freeze",time:"extratime",clown:"clown",jump:"jumpscare",win:"crown"}[p.it]):"trophy")+'.svg" alt=""><b>'+(p.it?tx(p.s,p.se):p.t)+'</b><small>'+pct(p)+'</small></div>'}).join("")+'</div><div class="bpzn">'+tx("ככל שהפרס גדול יותר, הסיכוי קטן יותר. גביעים נכנסים מיד; פריט נכנס למלאי.","The bigger the prize, the smaller the chance. Trophies land at once; an item goes to your stock.")+'</div></div>':'')+'</div></div>';
 h+='<div class="bspanel"><div class="bsph">'+tx("פריטים","Items")+'</div><div class="shop">';
 var conf="";
 SHOP.forEach(function(it,idx){
  var full=inv[it.id]>=MAXQ,mq=maxQty(it),on=shopSel&&shopSel.id===it.id;
  h+='<div class="bcard'+(on?" on":"")+'">'+(inv[it.id]>0?'<span class="bqty">×'+inv[it.id]+'</span>':'')+(full?'<span class="bstag max">'+tx("מקס׳","MAX")+'</span>':'')+
   '<div class="bimg '+(SHOP_HUE[it.id]||"hue-blue")+'"><div class="se">'+it.e+'</div></div><div class="bname">'+tx(it.he,it.en)+'</div><div class="bdesc">'+tx(it.dh,it.de)+'</div>'+
   '<button class="bprice" onclick="shopPick(\''+it.id+'\',false)"'+(mq<1?' disabled':'')+'><img class="ic" src="img/icons/trophy.svg" alt=""><b>'+it.p+'</b></button>'+
   (inv[it.id]>0?'<button class="bret" onclick="shopPick(\''+it.id+'\',true)">'+tx("החזרה","Return")+'</button>':'')+'</div>';
  if(on){
   var n=shopSel.n,sell=shopSel.sell,top=maxQty(it,sell);
   conf='<div class="sconf'+(sell?' sell':'')+'"><div>'+(sell?tx("כמה "+it.he+" להחזיר?","How many "+it.en+" to return?"):tx("כמה "+it.he+" לקנות?","How many "+it.en+"?"))+'</div><div class="qty"><button class="sec" onclick="shopQty(-1)"'+(n<=1?' disabled':'')+'>−</button><b>'+n+'</b><button class="sec" onclick="shopQty(1)"'+(n>=top?' disabled':'')+'>+</button></div><div>'+(sell?tx("תקבל בחזרה: ","You get back: "):tx("סה\"כ: ","Total: "))+'<b>'+(n*it.p)+' 🏆</b></div><div class="row"><button class="big" onclick="buy()">'+(sell?tx("↩️ אישור החזרה","↩️ Confirm return"):tx("✅ אישור קנייה","✅ Confirm"))+'</button><button class="big sec" onclick="shopPick(null)">'+tx("ביטול","Cancel")+'</button></div></div>';
  }
 });
 var have=SHOP.filter(function(it){return inv[it.id]>0});
 h+='</div>'+conf+'<div class="bstock">'+(have.length?'<span>'+tx("במלאי שלך:","In your stock:")+'</span>'+have.map(function(it){return'<span class="bsk"><span class="se">'+it.e+'</span>'+tx(it.he,it.en)+' <b>×'+inv[it.id]+'</b></span>'}).join(""):'<span>'+tx("המלאי שלך ריק. פריט שקונים מופיע בפינת המשחק ומחזיק עד שמשתמשים בו.","Your stock is empty. An item you buy shows in the game's corner until you use it.")+'</span>')+'</div></div><p class="bsmsg" id="shopmsg">'+(msg||"")+'</p></div>';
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
  return '<button class="item'+(left||spent?' cool':'')+'" title="'+tx(it.he,it.en)+'" onclick="useItem(\''+it.id+'\')"'+(left||spent||!inv[it.id]?' disabled':'')+'>'+ring+'<span class="ie">'+it.e+'</span>'+(inv[it.id]>1?'<span class="cnt">'+inv[it.id]+'</span>':'')+'</button>';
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
  // the hint writes the word into the box, so it counts in the score table like any word
  inp.value=w;inp.dataset.hint=w;inp.classList.remove("hintfill");void inp.offsetWidth;inp.classList.add("hintfill");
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
  if(card)card.innerHTML='<b>'+foeAv(f)+' '+esc(names[b])+'</b><div class="mut">'+tx("🐣 שחקן מתחיל, מתחיל לכתוב...","🐣 Beginner bot, starting to write...")+'</div><div class="line" id="bl'+b+'"></div>';
 }
 if(!did){fxShow(tx("🐣 היריב כבר שחקן מתחיל.","🐣 Your opponent is already a beginner bot."),2500,"info");return false}
 fxShow(tx("🐣 היריב התחלף לשחקן מתחיל!","🐣 Your opponent is now a beginner bot!"),2500,"info");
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
 aiSeq++;stop();clearTimeout(spinT);round--;unstakeRound();nextRound();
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
 else if(a.type==="rr"){aiSeq++;stop();clearTimeout(spinT);round--;unstakeRound();nextRound();setTimeout(function(){fxShow(tx("🔁 "+who+" התחיל את הסיבוב מחדש עם אות חדשה!","🔁 "+who+" restarted the round with a new letter!"),3000,"bad")},50);return true}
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

// ---- 🤡 helper clown ----
// A big drawn clown (SVG) rises slowly from the bottom and hides the board; while he writes
// with his pencil, the page is covered with a white "chaos" full of ! and ? marks. He fills 3
// empty boxes with correct words (word bank, the round's letter, normal or reverse, not words
// already written), then goes down in under a second.
var CLOWN_N=3,CLOWN_UP=1400,CLOWN_DOWN=800;
var CLOWN_SVG='<svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg">'+
 // body: purple suit with yellow dots, white collar
 '<path d="M60 380 L80 250 Q150 225 220 250 L240 380 Z" fill="#9b6cff" stroke="#1f1b3a" stroke-width="6"/>'+
 '<g fill="#ffc83d"><circle cx="110" cy="300" r="9"/><circle cx="160" cy="280" r="9"/><circle cx="190" cy="330" r="9"/><circle cx="125" cy="350" r="9"/><circle cx="205" cy="280" r="7"/></g>'+
 '<path d="M70 250 l20 18 l20 -16 l20 18 l20 -16 l20 18 l20 -16 l20 18 l20 -16 l20 16 l-4 -22 q-80 -25 -160 0 z" fill="#fff" stroke="#1f1b3a" stroke-width="4"/>'+
 // hair: orange and red curls
 '<g fill="#ff8a3d" stroke="#1f1b3a" stroke-width="4"><circle cx="62" cy="140" r="30"/><circle cx="50" cy="180" r="26"/><circle cx="238" cy="140" r="30"/><circle cx="250" cy="180" r="26"/></g>'+
 '<g fill="#ff5a5a"><circle cx="75" cy="112" r="20"/><circle cx="225" cy="112" r="20"/></g>'+
 // face
 '<ellipse cx="150" cy="160" rx="78" ry="86" fill="#fff6ea" stroke="#1f1b3a" stroke-width="6"/>'+
 // hat with stripes and a pompom
 '<path d="M95 92 L150 8 L205 92 Z" fill="#3f8cff" stroke="#1f1b3a" stroke-width="6"/>'+
 '<path d="M110 70 L190 70 M124 48 L176 48 M137 28 L163 28" stroke="#1f1b3a" stroke-width="8"/>'+
 '<circle cx="150" cy="10" r="13" fill="#ff6fae" stroke="#1f1b3a" stroke-width="4"/>'+
 // eyes with blue make-up
 '<path d="M100 118 L120 100 L140 118 Z M160 118 L180 100 L200 118 Z" fill="#3f8cff"/>'+
 '<ellipse cx="120" cy="140" rx="17" ry="21" fill="#fff" stroke="#1f1b3a" stroke-width="4"/><ellipse cx="180" cy="140" rx="17" ry="21" fill="#fff" stroke="#1f1b3a" stroke-width="4"/>'+
 '<circle cx="124" cy="146" r="8" fill="#1f1b3a"/><circle cx="176" cy="146" r="8" fill="#1f1b3a"/><circle cx="127" cy="142" r="2.5" fill="#fff"/><circle cx="179" cy="142" r="2.5" fill="#fff"/>'+
 // red nose and big smile
 '<circle cx="150" cy="178" r="20" fill="#ff5a5a" stroke="#1f1b3a" stroke-width="4"/><circle cx="143" cy="171" r="6" fill="#ffffff"/>'+
 '<path d="M95 200 Q150 260 205 200 Q150 232 95 200 Z" fill="#ff5a5a" stroke="#1f1b3a" stroke-width="4"/>'+
 '<path d="M118 214 Q150 236 182 214" fill="none" stroke="#1f1b3a" stroke-width="6"/>'+
 '<circle cx="98" cy="195" r="11" fill="#ffb3c7" opacity=".7"/><circle cx="202" cy="195" r="11" fill="#ffb3c7" opacity=".7"/>'+
 // arm with a pencil (it moves while he writes)
 '<g class="carm"><path d="M215 300 Q258 270 262 225" stroke="#1f1b3a" stroke-width="26" stroke-linecap="round" fill="none"/>'+
 '<circle cx="262" cy="222" r="17" fill="#fff6ea" stroke="#1f1b3a" stroke-width="4"/>'+
 '<g transform="rotate(-35 262 222)"><rect x="252" y="140" width="20" height="78" fill="#ffc83d" stroke="#1f1b3a" stroke-width="4"/>'+
 '<rect x="252" y="132" width="20" height="12" fill="#ffb3c7" stroke="#1f1b3a" stroke-width="4"/><path d="M252 218 L262 242 L272 218 Z" fill="#ffd9a8" stroke="#1f1b3a" stroke-width="4"/><path d="M258 232 L262 242 L266 232 Z" fill="#1f1b3a"/></g></g>'+
 '</svg>';
function clownChaos(){
 var c=$("clownx"),h="",marks="!?!?‼⁉?!";
 for(var i=0;i<46;i++){var m=marks[Math.floor(Math.random()*marks.length)],sz=24+Math.floor(Math.random()*70),col=["#e32d3d","#3a7bf5","#ff7a10","#8e44ad","#24b84a","#1b1b1b","#ff4fa3"][i%7];
  h+='<b style="left:'+Math.floor(Math.random()*96)+'%;top:'+Math.floor(Math.random()*92)+'%;font-size:'+sz+'px;color:'+col+';transform:rotate('+(Math.floor(Math.random()*70)-35)+'deg);animation-delay:'+(Math.random()*.6).toFixed(2)+'s">'+m+'</b>'}
 c.innerHTML=h;c.className="clownx";
}
function useClown(){
 var L=$("letter").textContent,used=[],plan=[];
 document.querySelectorAll("#mine input").forEach(function(i){words(i.value).forEach(function(w){used.push(nrm(w))})});
 CATS.forEach(function(c,k){
  var inp=$("a"+k);if(plan.length>=CLOWN_N||!inp||inp.value.trim()||inp.disabled)return;
  var m=BANK[c].split(",").filter(function(w){return fitL(w,L)&&used.indexOf(nrm(w))<0});
  if(!m.length)return;var w=m[Math.floor(Math.random()*m.length)];used.push(nrm(w));plan.push([inp,w]);
 });
 if(!plan.length){fxShow(tx("🤡 הליצן לא מצא תיבה ריקה שהוא יודע מה לכתוב בה.","🤡 The clown found no empty box he knows a word for."),2500,"info");return false}
 if(document.activeElement)document.activeElement.blur();
 var o=$("clowno");o.innerHTML=CLOWN_SVG+'<div class="say">'+tx("אני אעזור לך!","I'll help you!")+'</div>';
 o.className="clowno";void o.offsetWidth;o.classList.add("up");// rises slowly
 setTimeout(function(){
  if(curScreen!=="s-game"){clownDown();return}
  clownChaos();o.classList.add("writing");
  var i=0;
  (function next(){
   if(i>=plan.length||over){setTimeout(clownDone,250);return}
   var inp=plan[i][0],w=plan[i][1],j=0;
   if(inp.value.trim()){i++;next();return}// the player wrote here meanwhile
   (function type(){inp.value=w.slice(0,++j);if(j<w.length)setTimeout(type,45);else{i++;setTimeout(next,160)}})();
  })();
 },CLOWN_UP);
 return true;
}
function clownDone(){var o=$("clowno");o.classList.remove("writing");var s=o.querySelector(".say");if(s)s.textContent=tx("הנה, עזרתי לך!","There, I helped!");setTimeout(clownDown,350)}
// goes down in under a second, and the chaos goes away
function clownDown(){var o=$("clowno"),c=$("clownx");o.classList.remove("up","writing");o.classList.add("down");c.className="clownx out";
 setTimeout(function(){o.className="clowno hide";o.innerHTML="";c.className="clownx hide";c.innerHTML=""},CLOWN_DOWN)}
