// AI opponents: Claude writes the bots' words for the round (see /opponent on the
// server), and the AI roulette picks a random agent with its own level and style.
// Without a backend the bots keep their word-bank answers.

var LVP=[{miss:0.55,t0:60,dt:50},{miss:0.3,t0:40,dt:40},{miss:0.12,t0:28,dt:27},{miss:0.02,t0:25,dt:18}];
var LVN=[["מתחיל","Beginner"],["בינוני","Medium"],["קשה","Hard"],["מאסטר","Master"]];
// Placeholder avatars in img/agents/<id>.svg; ids must match PERSONAS in server/core.js.
var AGENTS=[
 {id:"pixel",n:"פיקסל",nEn:"Pixel",lv:0,d:"רובוט תינוק שרק למד לדבר",dEn:"A baby robot who just learned to talk"},
 {id:"glitch",n:"גליץ'",nEn:"Glitch",lv:0,d:"רובוט עם באג שמגמגם",dEn:"A buggy robot that stutters"},
 {id:"savta",n:"סבתא AI",nEn:"Granny AI",lv:1,d:"סבתא חמה שדואגת שתאכל",dEn:"A warm grandma who makes sure you eat"},
 {id:"captain",n:"קפטן קוד",nEn:"Captain Code",lv:1,d:"פיראט ים עם סלנג משלו",dEn:"A sea pirate with his own slang"},
 {id:"chef",n:"שף ביט",nEn:"Chef Byte",lv:2,d:"שף דרמטי שמדבר באוכל",dEn:"A dramatic chef who talks in food"},
 {id:"sergeant",n:"סמל מגה",nEn:"Sergeant Mega",lv:2,d:"סמל קשוח שצועק פקודות",dEn:"A tough sergeant who barks orders"},
 {id:"prof",n:"פרופ' נוירון",nEn:"Prof. Neuron",lv:3,d:"פרופסור יהיר שיודע הכול",dEn:"A pompous professor who knows it all"},
 {id:"nova",n:"נובה",nEn:"Nova",lv:3,d:"בינה רגועה מהעתיד",dEn:"A calm AI from the future"}
];
AGENTS.forEach(function(a){var p=LVP[a.lv];a.miss=p.miss;a.t0=p.t0;a.dt=p.dt;a.img="img/agents/"+a.id+".svg";a.e="🤖"});

// Ask the server for AI words for this round. Late replies (after someone
// finished, or from an earlier round or game) are dropped.
function aiAsk(L){
 var my=++aiSeq;aiDone=false;
 if(!window.EI||!EI.opponent||variant==="last")return;// reverse: the bots use the word bank
 EI.opponent(lang,L,foes.map(function(f){return f.id})).then(function(r){
  if(my!==aiSeq||aiDone||!r||!Array.isArray(r.bots))return;
  r.bots.forEach(function(rb,i){
   var b=i+1;if(!window._bot[b]||!rb||!Array.isArray(rb.a))return;
   CATS.forEach(function(c,k){
    if(window._mask[b][k]||!Array.isArray(rb.a[k]))return;
    var keep=[];
    rb.a[k].slice(0,3).forEach(function(x,j){
     var w=nm2(x),v=rb.ok&&rb.ok[k]&&rb.ok[k][j];
     if(!fitL(w,L)||(v!==true&&v!==false))return;
     var key=c+"|"+w;
     if(vOK[key]===undefined){vOK[key]=v;vWhy[key]={src:"ai",why:String((rb.why&&rb.why[k]&&rb.why[k][j])||"").slice(0,60)}}
     keep.push(w);
    });
    if(keep.length)window._bot[b][k]=keep.join(", ");
   });
   var line=String(rb.line||"").slice(0,90);
   if(line){window._lines[b]=line;var e=$("bl"+b);if(e)e.textContent="💬 "+line}
  });
 });
}
function drawQuips(){
 var q="";
 for(var b=1;b<names.length;b++)if(window._lines&&window._lines[b])q+='<div class="quip">'+foeAv(foes[b-1])+' <b>'+esc(names[b])+':</b> '+esc(window._lines[b])+'</div>';
 $("quips").innerHTML=q;
}

// ---- AI roulette ----
// The bet is chosen first (0 = no trophies) and locks when the wheel spins;
// when it stops, the game starts on its own after a short countdown.
var RW=132,roulPick=null,roulLast=-1,roulBusy=false,roulT=null,roulBet=null,roulVar=null,RBETS=[0,5,10,20];
function goRoul(){
 stop();clearTimeout(spinT);clearTimeout(roulT);roulPick=null;roulBusy=false;roulBet=null;roulVar=null;show("s-roul");
 // the strip of 64 agent cards is built once per language and used again (building it took ~0.3s on slow phones)
 var s=rStripBuild();s.style.transition="none";s.style.transform="translateX("+(-AGENTS.length*RW-RW/2)+"px)";
 $("rres").innerHTML="";$("rspin").classList.remove("hide");drawRChips();
}
function drawRChips(){
 var c=cap();
 $("rchips").innerHTML=RBETS.map(function(b){var dis=roulBusy||roulPick||b>c;return '<button class="chip'+(roulBet===b?' on':'')+'"'+(dis?' disabled':'')+' onclick="roulSetBet('+b+')">'+(b?b+' 🏆':'0')+'</button>'}).join("");
 $("rnote").textContent=c<RBETS[RBETS.length-1]?tx("❗ יש לך מספיק גביעים רק להימור של עד "+c+".","❗ You only have enough trophies to bet up to "+c+"."):"";
 $("rvh").textContent=tx("2. איך משחקים?","2. How do you play?");
 $("rvars").innerHTML=varChips(roulVar,roulBusy||!!roulPick,"roulSetVar");
 var sp=$("rspin");sp.disabled=roulBet===null||roulVar===null||roulBusy;
 sp.textContent=roulBet===null?tx("בחרו קודם כמה גביעים ⬆","Pick a bet first ⬆"):roulVar===null?tx("בחרו רגיל או הפוך ⬆","Pick normal or reverse ⬆"):(roulBet?tx("🎰 סובבו את הרולטה ("+roulBet+" 🏆)","🎰 Spin the roulette ("+roulBet+" 🏆)"):tx("🎰 סובבו את הרולטה","🎰 Spin the roulette"));
}
function roulSetVar(v){if(roulBusy||roulPick)return;roulVar=v;drawRChips()}
function roulSetBet(b){if(roulBusy||roulPick||b>cap())return;roulBet=b;drawRChips()}
function roulSpin(){
 if(roulBusy||roulBet===null||roulVar===null)return;roulBusy=true;drawRChips();$("rres").innerHTML="";
 var n=AGENTS.length,i,lastLv=roulLast>-1?AGENTS[roulLast].lv:-1;do{i=Math.floor(Math.random()*n)}while(AGENTS[i].lv===lastLv);roulLast=i;
 var s=$("rstrip");
 s.style.transition="none";s.style.transform="translateX("+(-n*RW-RW/2)+"px)";void s.offsetWidth;
 var x=-((5*n+i)*RW+RW/2); // strip starts at the middle of the frame (CSS), so resizing keeps the pick centred
 s.style.transition="transform 4.2s cubic-bezier(.12,.6,.1,1)";s.style.transform="translateX("+x+"px)";
 roulT=setTimeout(function(){
  if($("s-roul").classList.contains("hide"))return;
  var a=AGENTS[i];roulPick=a;roulBusy=false;$("rspin").classList.add("hide");drawRChips();
  $("rres").innerHTML='<div class="rwin"><img src="'+a.img+'" alt=""><div><h2>'+esc(tx(a.n,a.nEn))+'</h2><div class="lvl l'+a.lv+'">'+tx("רמה: ","Level: ")+tx(LVN[a.lv][0],LVN[a.lv][1])+'</div><p>'+esc(tx(a.d,a.dEn))+'</p></div></div><p class="win" id="rcount"></p>';
  var t=3;(function cd(){if($("s-roul").classList.contains("hide"))return;if(t<=0){roulGo();return}$("rcount").textContent=tx("⚔️ המשחק מתחיל בעוד "+t+"...","⚔️ Starting in "+t+"...");t--;roulT=setTimeout(cd,1000)})();
 },4300);
}
function roulGo(){if(!roulPick)return;variant=roulVar;startVs([roulPick],[Math.min(roulBet||0,cap())])}

// Normal / reverse chips, used by the roulette and the friend screen.
function varChips(cur,locked,fn){
 return [["first",tx("🔤 רגיל","🔤 Normal"),tx("המילה מתחילה באות","The word starts with the letter")],["last",tx("🔄 הפוך","🔄 Reverse"),tx("המילה נגמרת באות","The word ends with the letter")]].map(function(v){
  return '<button class="chip vchip'+(cur===v[0]?' on':'')+'"'+(locked?' disabled':'')+' onclick="'+fn+'(\''+v[0]+'\')">'+v[1]+'<small>'+v[2]+'</small></button>'}).join("");
}
function varName(v){return v==="last"?tx("🔄 הפוך: המילים נגמרות באות","🔄 Reverse: words end with the letter"):tx("🔤 רגיל: המילים מתחילות באות","🔤 Normal: words start with the letter")}
RULES.he.splice(2,0,"🔄 מצב הפוך (ברולטת שחקן ובמשחק עם חבר): המילים צריכות להיגמר באות שיצאה, ולא להתחיל בה. למשל באות מ: שלום, ירושלים. אותיות סופיות נחשבות (ם = מ).");
RULES.en.splice(2,0,"🔄 Reverse mode (Player Roulette and friend games): your words must end with the letter, not start with it.");

function rStripBuild(){
 var s=$("rstrip");
 if(s.dataset.k!==lang){var h="";for(var r=0;r<8;r++)AGENTS.forEach(function(a){h+='<div class="rcard"><img src="'+a.img+'" alt="" decoding="async"><b>'+esc(tx(a.n,a.nEn))+'</b><small>'+tx(LVN[a.lv][0],LVN[a.lv][1])+'</small></div>'});s.innerHTML=h;s.dataset.k=lang}
 return s;
}
// build it while the page is idle after loading, so the first visit to the roulette is fast too
(window.requestIdleCallback||function(f){setTimeout(f,1500)})(function(){try{rStripBuild()}catch(e){}});

// ---- Bots make mistakes ----
// A bot that pressed "סיימתי" first must fill every box: where it has no word it writes a
// mistake (a word of another category, or a misspelled word). Every bot can also misspell a
// word it knew, more at low levels. Mistakes keep the round's letter in its place (first
// letter, or last in reverse), so they look like real answers.
var TYPO=[.18,.1,.05,.02];// chance to misspell a word, by level (beginner → master)
function bankFit(c,L){return BANK[c].split(",").filter(function(w){return fitL(w,L)})}
function inBank(c,w){return BANK[c].split(",").map(nrm).indexOf(nrm(w))>-1}
// Change one letter inside the word: swap two neighbours, drop one, or write one twice.
// The letter at the round's end of the word stays.
function misspell(w){
 var a=w.split(""),n=a.length;if(n<3)return w+w.charAt(n-1);
 var lo=variant==="last"?0:1,hi=variant==="last"?n-2:n-1,i=lo+Math.floor(Math.random()*Math.max(1,hi-lo)),k=Math.floor(Math.random()*3);
 if(a[i]===" "||a[i+1]===" ")i=lo;
 if(k===0&&i+1<=hi){var t=a[i];a[i]=a[i+1];a[i+1]=t}
 else if(k===1&&n>3)a.splice(i,1);
 else a.splice(i,0,a[i]);
 var s=a.join("");return s===w?w+a[n-1]:s;
}
function wrongWord(c,L,used){
 used=used||[];var fresh=function(w){return used.indexOf(nrm(w))<0};
 var others=CATS.filter(function(x){return x!==c}).sort(function(){return Math.random()-.5});
 if(Math.random()<.55)for(var i=0;i<others.length;i++){
  var m=bankFit(others[i],L).filter(function(w){return!inBank(c,w)&&fresh(w)});
  if(m.length)return m[Math.floor(Math.random()*m.length)];
 }
 var own=bankFit(c,L);
 if(own.length){for(var t=0;t<8;t++){var s=misspell(own[Math.floor(Math.random()*own.length)]);if(!inBank(c,s)&&fresh(s))return s}}
 for(var j=0;j<others.length;j++){var m2=bankFit(others[j],L).filter(fresh);if(m2.length)return m2[Math.floor(Math.random()*m2.length)]}
 return variant==="last"?"אבו"+L:L+"ולבו";// nothing in the bank for this letter: a made-up word
}
function botsErr(fin){
 var L=lastL;
 for(var b=1;b<names.length;b++){
  var row=window._bot[b],f=foes[b-1]||{},rate=TYPO[f.lv||0];if(!row)continue;
  var used=[];row.forEach(function(cell){words(cell).forEach(function(w){used.push(nrm(w))})});// no word twice in one round
  window._bot[b]=row.map(function(cell,k){
   var c=CATS[k];
   if(!cell){if(b!==fin)return"";var x=wrongWord(c,L,used);used.push(nrm(x));return x}// the bot that finished leaves no box empty
   return words(cell).map(function(w){if(Math.random()<rate){var s=misspell(w);return inBank(c,s)?w:s}return w}).join(", ");
  });
 }
}
