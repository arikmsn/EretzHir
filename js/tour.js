EN["תחרויות"]="Tournaments";EN["🎮 בחירת סוג משחק"]="🎮 Game type";
var TB=[["🐌","חילזון","Snail",.65],["🐢","צב","Turtle",.55],["🐻","דובי","Teddy",.45],["🐸","צפרדע","Froggy",.4],["🦊","שועל","Fox",.3],["🐬","דולפין","Dolphin",.25],["🦉","ינשוף","Owl",.18],["🐯","נמר","Tiger",.14],["🦅","נשר","Eagle",.1],["🤖","רובוט","Robo",.06],["🚀","טיל","Rocket",.04],["🧠","מוח","Brain",.02]],TD=[120,80,50,30],TF=[5,10,15,20],TC=["hue-green","hue-blue","hue-orange","hue-red"],ttm=null,T=null;
function goTour(){
 mode="";show("s-tour");
 $("tourh").textContent=tx("🏆 תחרויות","🏆 Tournaments");
 $("tourp").textContent=tx("בחרו תחרות. בכל תחרות 5 סיבובים עם זמן קבוע שאי אפשר לשנות, ואין כפתור סיימתי: הסיבוב נגמר כשהזמן נגמר.","Pick a tournament. Each has 5 rounds with a fixed time that can't be changed, and there's no I'm done button: the round ends when time runs out.");
 $("tlist").innerHTML=TD.map(function(s,i){var f=TF[i],no=tro<f;return'<button class="mode wide '+TC[i]+'" style="width:100%;margin:6px 0"'+(no?' disabled':'')+' onclick="tourStart('+s+')">⏱️ '+s+' '+tx("שניות","seconds")+' · 🏆 '+f+'</button>'}).join("")+'<p class="mut">'+tx("הכניסה עולה גביעים: מקום ראשון מקבל פי 3, שני פי 2, ושלישי מקבל את הכניסה בחזרה. כל שהסיבוב קצר יותר, הבוטים טובים ומהירים יותר.","Entry costs trophies: 1st place gets 3x, 2nd gets 2x, and 3rd gets the entry back. The shorter the round, the better and faster the bots.")+'</p>';
}
function tourStart(dur){variant="first";var fee=TF[TD.indexOf(dur)];if(tro<fee)return;addTro(-fee);audio();// a click: the browser lets sound start now
 var pool=TB.slice().sort(function(){return Math.random()-.5}).slice(0,7);
 T={dur:dur,fee:fee,round:0,rounds:5,P:[{e:"🙂",n:myName||tx("אני","Me"),me:1,tot:0,rt:0,miss:0}].concat(pool.map(function(b){return{e:b[0],n:tx(b[1],b[2]),tot:0,rt:0,miss:Math.min(.9,Math.max(.02,b[3]*(.25+.75*dur/120)))}}))};
 mode="tour";tourNext();
}
function tourNext(){
 if(!T||T.round>=T.rounds)return;
 T.round++;
 var L;do{L=LETTERS[Math.floor(Math.random()*LETTERS.length)]}while(L===lastL);lastL=L;T.L=L;
 T.ans=T.P.map(function(p,i){return i?CATS.map(function(c){if(Math.random()<p.miss)return"";var m=BANK[c].split(",").filter(function(w){return w.charAt(0)===L});return m.length?m[Math.floor(Math.random()*m.length)]:""}):[]});
 $("letter").textContent="?";$("rnd").textContent=T.round+"/"+T.rounds;$("myname").textContent=myName;
 $("mine").innerHTML=ansRows();
 $("bots").innerHTML=T.P.slice(1).map(function(p){return'<div class="card"><b>'+p.e+' '+esc(p.n)+'</b><div class="mut">'+tx("כותב...","Writing...")+'</div></div>'}).join("");
 mode="tour";over=true;clearInterval(tm);clearInterval(ttm);$("clock").style.color="";$("clock").textContent=T.dur;
 show("s-game");window.scrollTo(0,0);
 spin(L,function(){tLeft=T.dur;$("clock").textContent=tLeft;ttm=setInterval(tourTick,1000);drawItems()});
}
async function tourEnd(){
 if(mode!=="tour")return;
 tension(false);tLeft=0;drawItems();
 document.querySelectorAll("#mine input").forEach(function(i){i.disabled=true});
 var L=T.L,mine=CATS.map(function(c,k){return cellStr($("a"+k).value)});
 var burst=typeof boom==="function"?boom():Promise.resolve();// the screen bursts while the judge works
 await vcheck(mine,L);
 await burst;
 if(mode!=="tour")return;
 T.ans[0]=mine;
 // the other players misspell some words, like real people (the round letter stays in place)
 for(var bi=1;bi<T.ans.length;bi++)T.ans[bi]=T.ans[bi].map(function(w,k){if(!w||Math.random()>=.15)return w;var s=misspell(w);return inBank(CATS[k],s)?w:s});
 var sr=scoreAll(T.ans,L),pts=sr.scores,bad=sr.wrong[0];
 T.P.forEach(function(p,i){p.rt=pts[i].reduce(function(a,b){return a+b},0);p.tot+=p.rt});
 $("clock").style.color="";
 tourShow(pts[0],bad);
}
function tourShow(mp,bad){
 var last=T.round>=T.rounds,S=T.P.map(function(p){return{p:p}}).sort(function(a,b){return b.p.tot-a.p.tot||b.p.rt-a.p.rt});
 var h="<tr><th>#</th><th>"+tx("שחקן","Player")+"</th><th>"+tx("בסיבוב","Round")+"</th><th>"+tx("סה״כ","Total")+"</th></tr>";
 S.forEach(function(s,r){h+='<tr'+(s.p.me?' style="font-weight:800;background:rgba(255,214,0,.35)"':'')+'><td>'+(r+1)+'</td><td>'+s.p.e+' '+esc(s.p.n)+'</td><td>'+s.p.rt+'</td><td>'+s.p.tot+'</td></tr>'});
 $("trt").innerHTML=h;
 var rank=0;S.forEach(function(s,r){if(s.p.me)rank=r+1});
 $("trh").textContent=last?tx("🏁 סיום התחרות: מקום "+rank+" מתוך "+T.P.length,"🏁 Tournament over: place "+rank+" of "+T.P.length):tx("סיבוב "+T.round+" מתוך "+T.rounds+" - מקום "+rank,"Round "+T.round+" of "+T.rounds+" - place "+rank);
 var m="";CATS.forEach(function(c,k){var a=T.ans[0][k];m+='<span style="margin-inline-end:12px;white-space:nowrap">'+c+': '+(a?'<span style="'+(bad[k]?'color:#d93025;font-weight:700':'')+'" title="'+esc((whyOf(c,a,T.L)||{}).txt||'')+'">'+esc(a)+'</span>':'-')+' ('+mp[k]+')</span> '});
 if(last){var pay=rank===1?3:rank===2?2:rank===3?1:0,g=pay*T.fee;if(g>0)addTro(g);m+='<div class="win" style="font-size:1.1rem;margin-top:10px'+(pay?'':';color:#d93025')+'">'+(pay?tx("🏆 קיבלת "+g+" גביעים","🏆 You get "+g+" trophies"):tx("🏆 הפסדת את הכניסה ("+T.fee+" גביעים)","🏆 You lost your entry ("+T.fee+" trophies)"))+'</div>'}$("tmine").innerHTML=m;
 $("trnext").textContent=last?tx("תחרות חדשה","New tournament"):tx("הסיבוב הבא","Next round");
 $("trnext").onclick=last?goTour:tourNext;
 $("trmenu").textContent=tx("חזרה לתפריט","Back to menu");
 show("s-tres");window.scrollTo(0,0);
}

// ---- the clock: suspense music in the last 10 seconds, ⏰ extra time from the shop ----
// ⏰ is used only when the player taps it, at most once in a round (timeRound = the round it was used in).
var tLeft=0,TENSE_S=10,EXTRA_S=10,timeRound=-1;
function tourTick(){
 tLeft--;
 if(tLeft<=0){
  $("clock").textContent=0;clearInterval(ttm);tourEnd();return}
 $("clock").textContent=tLeft;$("clock").style.color=tLeft<=TENSE_S?"#d93025":"";
 tension(tLeft<=TENSE_S);
}
function addTime(msg){tLeft+=EXTRA_S;$("clock").textContent=tLeft;$("clock").style.color=tLeft<=TENSE_S?"#d93025":"";if(tLeft>TENSE_S)tension(false);fxShow(msg,2500,"info");drawItems()}

// Suspense music with Web Audio (no sound files): a low drone that opens up, a heartbeat
// and a tick, higher and stronger each second.
var actx=null,drone=null;
function audio(){try{if(!actx)actx=new(window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume()}catch(e){actx=null}return actx}
function tension(on){
 var a=actx;
 if(!on){if(drone&&typeof musicResume==="function")musicResume("tense");if(drone&&a){var d=drone;drone=null;try{d.g.gain.setTargetAtTime(0,a.currentTime,.08);setTimeout(function(){try{d.o1.stop();d.o2.stop()}catch(e){}},500)}catch(e){}}return}
 a=audio();if(!a)return;
 var t=a.currentTime,k=Math.max(0,TENSE_S-tLeft);
 if(!drone){
  if(typeof musicPause==="function")musicPause("tense");// the calm music stops for the suspense music
  var g=a.createGain(),f=a.createBiquadFilter(),o1=a.createOscillator(),o2=a.createOscillator();
  g.gain.value=0;g.gain.setTargetAtTime(.05,t,.4);f.type="lowpass";f.frequency.value=300;
  o1.type=o2.type="sawtooth";o1.frequency.value=55;o2.frequency.value=55.7;
  o1.connect(f);o2.connect(f);f.connect(g);g.connect(a.destination);o1.start();o2.start();
  drone={g:g,f:f,o1:o1,o2:o2};
 }
 drone.f.frequency.setTargetAtTime(300+k*110,t,.3);
 drone.g.gain.setTargetAtTime(.05+k*.006,t,.3);
 tone(a,t,"sine",95+k*8,58+k*5,.45,.22);tone(a,t+.24,"sine",85+k*8,52+k*5,.35,.2);// heartbeat
 tone(a,t+.55,"square",880+k*70,880+k*70,.05,.05);// tick
}
function tone(a,t,type,f0,f1,vol,len){
 var o=a.createOscillator(),g=a.createGain();o.type=type;
 o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len*.6);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+len+.05);
}
