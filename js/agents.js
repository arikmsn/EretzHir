// AI opponents: Claude writes the bots' words for the round (see /opponent on the
// server), and the AI roulette picks a random agent with its own level and style.
// Without a backend the bots keep their word-bank answers.

// finish time: t0 + up to dt seconds (beginner 80-140 s, medium 60-105, hard 45-80, master 38-62)
var LVP=[{miss:0.55,t0:80,dt:60},{miss:0.3,t0:60,dt:45},{miss:0.12,t0:45,dt:35},{miss:0.02,t0:38,dt:24}];
var LVN=[["מתחיל","Beginner"],["בינוני","Medium"],["קשה","Hard"],["מאסטר","Master"]];
// Placeholder avatars in img/agents/<id>.svg; ids must match PERSONAS in server/core.js.
var AGENTS=[
 {id:"pixel",w:14,n:"פיקסל",nEn:"Pixel",lv:0,d:"רובוט תינוק שרק למד לדבר",dEn:"A baby robot who just learned to talk"},
 {id:"glitch",w:12,n:"גליץ'",nEn:"Glitch",lv:0,d:"רובוט עם באג שמגמגם",dEn:"A buggy robot that stutters"},
 {id:"savta",w:10,n:"סבתא AI",nEn:"Granny AI",lv:1,d:"סבתא חמה שדואגת שתאכל",dEn:"A warm grandma who makes sure you eat"},
 {id:"captain",w:9,n:"קפטן קוד",nEn:"Captain Code",lv:1,d:"פיראט ים עם סלנג משלו",dEn:"A sea pirate with his own slang"},
 {id:"chef",w:7,n:"שף ביט",nEn:"Chef Byte",lv:2,d:"שף דרמטי שמדבר באוכל",dEn:"A dramatic chef who talks in food"},
 {id:"sergeant",w:6,n:"סמל מגה",nEn:"Sergeant Mega",lv:2,d:"סמל קשוח שצועק פקודות",dEn:"A tough sergeant who barks orders"},
 {id:"prof",w:4.5,n:"פרופ' נוירון",nEn:"Prof. Neuron",lv:3,d:"פרופסור יהיר שיודע הכול",dEn:"A pompous professor who knows it all"},
 {id:"nova",w:3.5,n:"נובה",nEn:"Nova",lv:3,d:"בינה רגועה מהעתיד",dEn:"A calm mind from the future"},
 {id:"dino",w:11,n:"דינו",nEn:"Dino",lv:0,d:"דינוזאור קטן שאוהב לשאוג",dEn:"A little dinosaur who loves to roar"},
 {id:"queen",w:8,n:"מלכת הדבורים",nEn:"Queen Bee",lv:1,d:"מלכה מפונקת שמצפה לכבוד",dEn:"A spoiled queen who expects respect"},
 {id:"ninja",w:5,n:"נינג'ה",nEn:"Ninja",lv:2,d:"נינג'ה שקט שמופיע מאחוריך",dEn:"A silent ninja who appears behind you"},
 {id:"zorg",w:2,n:"זורג",nEn:"Zorg",lv:3,d:"חייזר שחוקר את כדור הארץ",dEn:"An alien studying planet Earth"}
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
   if(line&&wrongLang(line))line="";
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
// Pick a bet and normal/reverse, press Play: the game opens at once, and the opponent's box
// "searches" (agents flash by, slower and slower, like chess.com) and stops on a random agent.
// Then the letter wheel turns. The agent's level differs from the last game's.
function goRoul(){
 stop();clearTimeout(spinT);clearTimeout(roulT);roulSeq++;roulPick=null;roulBusy=false;roulBet=null;roulVar=null;show("s-roul");drawRChips();
}
function drawRChips(){
 var c=cap();
 if(roulBet===null)roulBet=0;if(roulBet>c)roulBet=c;
 $("rchips").innerHTML=betBox(roulBet,c,roulBusy,"roulSetBet");
 $("rnote").textContent=c<500?tx("יש לך מספיק גביעים להימור של עד "+c+".","You have enough trophies to bet up to "+c+"."):"";
 $("rvh").textContent=tx("2. איך משחקים?","2. How do you play?");
 $("rvars").innerHTML=varChips(roulVar,roulBusy,"roulSetVar");
 var sp=$("rspin");sp.disabled=roulBet===null||roulVar===null||roulBusy;
 sp.textContent=roulVar===null?tx("בחרו רגיל או הפוך ⬆","Pick normal or reverse ⬆"):(roulBet?tx("▶️ שחק ("+roulBet+" 🏆)","▶️ Play ("+roulBet+" 🏆)"):tx("▶️ שחק","▶️ Play"));
}
function roulSetVar(v){if(roulBusy)return;roulVar=v;drawRChips()}
function roulSetBet(b){if(roulBusy)return;roulBet=Math.max(0,Math.min(cap(),Math.round(b/5)*5));var v=$("betv-roulSetBet");if(v)v.textContent=betText(roulBet);var sp=$("rspin");if(sp&&roulVar!==null)sp.textContent=roulBet?tx("▶️ שחק ("+roulBet+" 🏆)","▶️ Play ("+roulBet+" 🏆)"):tx("▶️ שחק","▶️ Play")}
// The bet slider: 0 to the player's cap (at most 500), in steps of 5, with the value and the cap.
function betText(v){return v?v+" 🏆":tx("בלי גביעים","No trophies")}
function betBox(v,c,locked,fn){return '<div class="betbox"><div class="betv" id="betv-'+fn+'">'+betText(v)+'</div><input type="range" class="betr" min="0" max="'+c+'" step="5" value="'+v+'"'+(locked||c===0?' disabled':'')+' oninput="'+fn+'(+this.value)"><div class="betends"><span>0</span><span>'+tx("מקסימום ","max ")+c+'</span></div></div>'}
var roulSeq=0;
function roulSpin(){
 if(roulBusy||roulBet===null||roulVar===null)return;
 var n=AGENTS.length,i=agentPick();roulLast=i;
 var pick=AGENTS[i],bet=Math.min(roulBet||0,cap()),my=++roulSeq;
 // the game screen, before the opponent is known
 variant=roulVar;mode="bot";bb=[0];names=[myName||tx("אני","Me")];over=true;clearInterval(tm);
 $("letter").textContent="?";$("letter").classList.remove("reveal");$("rnd").textContent=1;$("myname").textContent=names[0];$("clock").textContent=0;
 $("mine").innerHTML=ansRows();document.querySelectorAll("#mine input").forEach(function(e){e.disabled=true});
 $("bots").innerHTML='<div class="card rsearch"><img id="rsimg" alt=""><div class="rsinfo"><b id="rsname"></b><div id="rslvl" class="lvl"></div><div id="rsmsg" class="mut">'+tx("🔍 מחפש יריב...","🔍 Finding an opponent...")+'</div></div></div>';
 show("s-game");window.scrollTo(0,0);
 // the VS card opens at once; the roulette turns on the opponent's side, slower and slower, and stops on the pick
 var first=AGENTS[Math.floor(Math.random()*n)],vs=vsShow({search:true,me:{n:names[0],tro:tro,bet:bet,img:avImg()},foe:{n:tx(first.n,first.nEn),img:first.img,lvl:first.lv,bet:bet},ms:2100},function(){if(my!==roulSeq||curScreen!=="s-game")return;startVs([pick],[bet])});
 var prev=-1,d=70,put=function(a){$("rsimg").src=a.img;$("rsname").textContent=tx(a.n,a.nEn);var l=$("rslvl");l.className="lvl l"+a.lv;l.textContent=tx(LVN[a.lv][0],LVN[a.lv][1])};
 (function flick(){
  if(my!==roulSeq||curScreen!=="s-game"){vsHide();return}
  if(d<420){var k;do{k=Math.floor(Math.random()*n)}while(k===prev);prev=k;put(AGENTS[k]);vs.tick(AGENTS[k]);d*=1.18;roulT=setTimeout(flick,d);return}
  put(pick);$("bots").firstChild.classList.add("found");
  $("rsmsg").textContent=tx("⚔️ נמצא יריב! ","⚔️ Opponent found! ")+tx(pick.d,pick.dEn);
  roulPick=pick;vs.found(pick);
 })();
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



// ---- Bots make mistakes ----
// A bot that pressed "סיימתי" first must fill every box: where it has no word it writes a
// mistake (a word of another category, or a misspelled word). Every bot can also misspell a
// word it knew, more at low levels. Mistakes keep the round's letter in its place (first
// letter, or last in reverse), so they look like real answers.
var TYPO=[.3,.2,.12,.06];// chance to misspell a word, by level (beginner → master)
function bankFit(c,L){return BANK[c].split(",").filter(function(w){return fitL(w,L)})}
function inBank(c,w){return BANK[c].split(",").map(nrm).indexOf(nrm(w))>-1}
// Mistakes real players make (the letter at the round's end of the word never changes):
//  - letters that sound the same: כ/ח, ט/ת, א/ע, ק/כ, ס/ש, ב/ו
//  - full / short spelling: an extra or a missing ו or י
//  - a regular letter at the end instead of a final one (ם → מ)
// English (or when nothing fits): two letters swapped, or one written twice.
var SOUND={"כ":"ח","ח":"כ","ט":"ת","ת":"ט","א":"ע","ע":"א","ק":"כ","ס":"ש","ש":"ס","ב":"ו"};
function misspell(w){
 var a=w.split(""),n=a.length,edge=variant==="last"?n-1:0,opts=[];
 var ok=function(i){return i!==edge&&/[\u05D0-\u05EA]/.test(a[i])};
 a.forEach(function(ch,i){
  if(!ok(i))return;var base=FIN[ch]||ch,to=SOUND[base];
  if(to)opts.push(function(){var b=a.slice();b[i]=(i===n-1||b[i+1]===" ")&&FINOF[to]?FINOF[to]:to;return b.join("")});
  if((base==="ו"||base==="י")&&i>0&&i<n-1)opts.push(function(){var b=a.slice();b.splice(i,1);return b.join("")});// short spelling
  if(i>0&&i<n-1&&!/[ויא ]/.test(base)&&!/[ויא ]/.test(a[i+1]||" "))opts.push(function(){var b=a.slice();b.splice(i+1,0,Math.random()<.5?"ו":"י");return b.join("")});// full spelling
 });
 var last=a[n-1];
 if(variant!=="last"&&FIN[last])opts.push(function(){var b=a.slice();b[n-1]=FIN[last];return b.join("")});// ם written as מ
 if(opts.length){for(var t=0;t<4;t++){var s=opts[Math.floor(Math.random()*opts.length)]();if(s!==w)return s}}
 if(n<3)return w+w.charAt(n-1);
 var lo=variant==="last"?0:1,hi=variant==="last"?n-2:n-1,i=lo+Math.floor(Math.random()*Math.max(1,hi-lo));
 var c=a.slice();if(Math.random()<.5&&i+1<=hi){var tt=c[i];c[i]=c[i+1];c[i+1]=tt}else c.splice(i,0,c[i]);
 var r=c.join("");return r===w?w+a[n-1]:r;
}
// Categories a real player can mix up (by position in CATS): country/city, animal/plant/food...
var NEAR={0:[1],1:[0],2:[3,7],3:[7,2],4:[7,3],5:[9,6],6:[8,5],7:[3,4],8:[6,9],9:[5,8]};
function wrongWord(c,L,used){
 used=used||[];var fresh=function(w){return used.indexOf(nrm(w))<0};
 // first the categories that are easy to mix up with this one, then the rest
 var near=(NEAR[CATS.indexOf(c)]||[]).map(function(k){return CATS[k]}).sort(function(){return Math.random()-.5});
 var others=near.concat(CATS.filter(function(x){return x!==c&&near.indexOf(x)<0}).sort(function(){return Math.random()-.5}));
 if(Math.random()<.5)for(var i=0;i<others.length;i++){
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

// Each agent has a few lines of its own, in both languages: shown when the server gives none.
var BOT_LINES={
 pixel:[["ביפ בופ! אני מוכן!","Beep boop! I'm ready!"],["איזו אות יפה!","What a nice letter!"],["אני לומד מהר!","I learn fast!"]],
 glitch:[["א-א-אות טובה... נראה לי","G-g-good letter... I think"],["המערכת ש-שלי קופאת","My s-system is freezing"],["ב-ב-באג קטן, לא נורא","A t-tiny bug, no worries"]],
 savta:[["אכלת משהו לפני המשחק?","Did you eat before the game?"],["אני אכתוב לאט, אל תדאג","I'll write slowly, don't worry"],["בזמני האותיות היו יותר קלות","In my day the letters were easier"]],
 captain:[["ארר! אוצר של מילים מחכה!","Arr! A treasure of words awaits!"],["כולם על הסיפון!","All hands on deck!"],["האות הזאת שלי, מלח!","This letter is mine, sailor!"]],
 chef:[["מתכון מושלם לאות הזאת","A perfect recipe for this letter"],["מוסיף קצת מלח למילים","Adding a pinch of salt to my words"],["הטיימר שלי כבר רץ","My timer is already running"]],
 sergeant:[["עשר מילים, עכשיו!","Ten words, now!"],["אין תירוצים בסיבוב הזה","No excuses this round"],["משמעת זה הכול, חייל","Discipline is everything, soldier"]],
 prof:[["מרתק. אות עם פוטנציאל","Fascinating. A letter with potential"],["לפי המחקר שלי, זה קל","According to my research, this is easy"],["ההשערה שלי: אני מנצח","My hypothesis: I win"]],
 nova:[["מחשבת את כל האפשרויות","Computing every option"],["העתיד כבר כתוב","The future is already written"],["סורקת את המילון... הושלם","Scanning the dictionary... done"]],
 dino:[["רואוור! אות!","Roaaar! A letter!"],["אני גדול, המילים קטנות","I'm big, the words are small"],["דינו אוהב לשחק!","Dino loves to play!"]],
 queen:[["המלכה דורשת שקט","The queen demands silence"],["תביאו לי מילים ראויות","Bring me worthy words"],["זמזום... אני חושבת","Buzz... I'm thinking"]],
 ninja:[["...","..."],["לא שמעת אותי מגיע","You did not hear me coming"],["מילה אחת. חדה.","One word. Sharp."]],
 zorg:[["בני אדם ומילים, מרתק","Humans and words, fascinating"],["בכוכב שלי אין אות כזאת","My planet has no such letter"],["מתעד את המשחק לדוח","Logging this game for my report"]]
};
function wrongLang(t){return lang==="en"?/[\u05d0-\u05ea]/.test(t):!/[\u05d0-\u05ea]/.test(t)&&/[a-z]/i.test(t)}
function botLine(f){var ls=BOT_LINES[f&&f.id]||BOT_LINES.pixel,l=ls[Math.floor(Math.random()*ls.length)];return tx(l[0],l[1])}

// Every agent has its own chance (w): beginners come up most, masters least.
var AG_SUM=AGENTS.reduce(function(a,x){return a+x.w},0);
function agentPick(){var r=Math.random()*AG_SUM;for(var i=0;i<AGENTS.length;i++){r-=AGENTS[i].w;if(r<0)return i}return 0}
function agentPct(a){var v=100*a.w/AG_SUM;return(v<10?v.toFixed(1):Math.round(v))+"%"}
