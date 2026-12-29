var foes=[],aiSeq=0,aiDone=true,wrong=[],names=[],total=[],round=0,answers=[],scores=[],lastL="",tm=null,sec=0,tfin=[],tfin0=[],over=true,pend=false,autoWin=false;
function $(i){return document.getElementById(i)}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
// show(id): the screens switch first, so that a fault in anything after it never leaves two screens on the page.
function show(id){["s-name","s-intro","s-mode","s-roul","s-game","s-score","s-online","s-train","s-tour","s-tres"].forEach(function(s){$(s).classList.toggle("hide",s!==id)});try{document.body.className=id==="s-intro"?"blue":"sea";document.body.classList.toggle("home",id==="s-mode");if(id==="s-mode"&&typeof drawHome==="function")drawHome();$("gear").classList.toggle("hide",id==="s-open");$("topbar").classList.toggle("hide",id==="s-open");$("tbadge").classList.toggle("hide",id==="s-open");$("help").classList.toggle("hide",id==="s-open"||id==="s-intro");$("back").classList.toggle("hide",id==="s-open"||id==="s-mode");$("menub").classList.toggle("hide",id==="s-mode");$("shopb").classList.toggle("hide",id==="s-open");curScreen=id;if(id==="s-intro"){try{localStorage.setItem("ei_intro","1")}catch(e){}}if(id==="s-name"){$("nm").value=myName||"";$("nmmsg").textContent="";$("nmsug").textContent="";if(typeof drawAv==="function")drawAv()}if(id==="s-game"&&typeof drawMyAv==="function")drawMyAv();if(id==="s-game"){$("fbtn").classList.toggle("hide",mode==="tour");var vn=$("vnote");vn.textContent=variant==="last"?tx("🔄 הפוך: המילים צריכות להיגמר באות הזו","🔄 Reverse: your words must end with this letter"):"";vn.classList.toggle("hide",variant!=="last")}if(mode==="on"&&["s-game","s-score","s-online"].indexOf(id)<0){if(typeof canPark==="function"&&canPark())park();else leaveOnline()}if(mode==="tour"&&["s-game","s-tres","s-tour"].indexOf(id)<0){clearInterval(ttm);mode=""}if(id!=="s-game"&&typeof tension==="function")tension(false);if(id!=="s-game"&&typeof vsHide==="function")vsHide();if(id!=="s-game"&&id!=="s-train"&&typeof wheelSoundStop==="function")wheelSoundStop();if(typeof drawItems==="function")drawItems();if(typeof bgApply==="function")bgApply(id);}catch(e){console.error("show",e)}}
function stop(){clearInterval(tm);over=true;graceEnd();graceP=-1;if(typeof fxEnd==="function")fxEnd()}
// When someone presses "סיימתי", the others get GRACE_S seconds to finish writing.
var GRACE_S=3,graceT=null,graceP=-1;
// fmt(t) gives the banner text for t seconds left.
function graceStart(fmt,done){
 if(graceT)return;var t=GRACE_S,e=$("grace");
 var draw=function(){e.textContent=fmt(t)};
 draw();e.classList.remove("hide");
 graceT=setInterval(function(){t--;if(t>0){draw();return}graceEnd();done()},1000);
}
// "X finished, you have t seconds" / "You finished, X has t seconds"
function graceThey(who){return function(t){return t>1?tx("⏱️ "+who+" סיים! נשארו לך "+t+" שניות","⏱️ "+who+" finished! You have "+t+" seconds left"):tx("⏱️ "+who+" סיים! נשארה לך שנייה אחת","⏱️ "+who+" finished! You have 1 second left")}}
function graceMine(who,many){var h=many?"ליריבים":"ל-"+who,e=many?"Your opponents have":who+" has";return function(t){return t>1?tx("⏱️ סיימת! "+h+" נשארו "+t+" שניות","⏱️ You finished! "+e+" "+t+" seconds left"):tx("⏱️ סיימת! "+h+" נשארה שנייה אחת","⏱️ You finished! "+e+" 1 second left")}}
function graceEnd(){if(graceT){clearInterval(graceT);graceT=null}var e=$("grace");if(e)e.classList.add("hide")}
// the most a player can bet: the trophies they have, at most 500
function cap(){return Math.min(500,Math.max(0,tro))}
// Starts a game against a list of opponents (classic bots or AI roulette agents).
function startVs(list,betList){
  var n=myName||"אני";mode="bot";foes=list;
  names=[n].concat(list.map(foeName));bb=[0].concat(betList.map(function(b){return Math.max(0,Math.min(b||0,cap()))}));
  total=names.map(function(){return 0});round=0;pend=false;nextRound();
}
function foeName(f){return tx(f.n,f.nEn)}
function foeAv(f){return f.img?'<img class="av" src="'+f.img+'" alt="">':f.e}
function nextRound(){
  if(pend){var rs=roundTotals();total=total.map(function(t,i){return t+rs[i]});pend=false}
  round++;autoWin=false;botMix=[];stakeRound(bb);if(typeof mixLeft!=="undefined")mixLeft=0;// a scramble does not pass to the next round
  var L;do{L=LETTERS[Math.floor(Math.random()*LETTERS.length)]}while(L===lastL);lastL=L;
  $("letter").textContent="?";$("rnd").textContent=round;$("myname").textContent=names[0];
  var h="";h=ansRows();
  $("mine").innerHTML=h;
  // bots decide answers privately; the user never sees them until scoring
  // bots decide answers privately (word bank first); AI words replace them if they arrive in time
  window._bot=[];window._mask=[];window._lines=[];tfin=[];
  var bh="";
  for(var b=1;b<names.length;b++){
    var f=foes[b-1];
    window._mask[b]=CATS.map(function(){return Math.random()<f.miss});
    window._bot[b]=CATS.map(function(c,k){
      if(window._mask[b][k])return"";
      var m=BANK[c].split(",").filter(function(w){return fitL(w,L)});
      return m.length?m[Math.floor(Math.random()*m.length)]:"";
    });
    tfin[b]=f.t0+Math.floor(Math.random()*f.dt);
    window._lines=window._lines||[];window._lines[b]=botLine(f);
    bh+='<div class="card"><b>'+foeAv(f)+' '+esc(names[b])+'</b><div class="mut">'+tx("כותב...","Writing...")+'</div><div class="line" id="bl'+b+'">💬 '+esc(window._lines[b])+'</div></div>';
  }
  $("bots").innerHTML=bh;tfin0=tfin.slice();if(typeof botAtkPlan==="function")botAtkPlan();
  aiAsk(L);
  sec=0;$("clock").textContent=0;over=true;clearInterval(tm);show("s-game");window.scrollTo(0,0);spin(L,function(){over=false;sec=0;tm=setInterval(tick,1000)});
}
function tick(){
  if(over)return;
  sec++;$("clock").textContent=sec;
  var first=-1,best=1e9;
  for(var b=1;b<names.length;b++){
    
    if(sec>=tfin[b]&&tfin[b]<best){best=tfin[b];first=b}
  }
  if(typeof botAtkTick==="function"&&botAtkTick())return;// a bot restarted the round
  if(first>0&&graceP<0){graceP=first;var bc=document.querySelectorAll("#bots .mut")[first-1];if(bc)bc.textContent=tx("סיים ✓","Done ✓");graceStart(graceThey(names[first]),function(){finish(graceP)})}
}
async function finish(p){
  if(over)return;
  if(autoWin)p=0;else if(graceP>0)p=graceP;// a bot already finished first; the player only ended the grace time early
  graceP=-1;
  stop();aiDone=true;
  answers=[CATS.map(function(c,k){return cellStr($("a"+k).value)})];
  botsErr(p);mixBots();
  // a bot that had not finished has written only the part its time allows (top to bottom);
  // the 3 grace seconds count when the player finished first
  var end=sec+(p===0?GRACE_S:0);
  for(var b=1;b<names.length;b++){var row=window._bot[b].slice();
   if(b!==p&&tfin[b]>end){var have=row.filter(Boolean).length,keep=Math.round(have*Math.min(1,end/tfin[b])),n=0;row=row.map(function(w){if(!w)return w;n++;return n<=keep?w:""})}
   answers[b]=row}
  document.querySelectorAll("#mine input").forEach(function(i){i.disabled=true});
  var L=$("letter").textContent,judged=vcheck(answers[0],L);// the judge works while the grace seconds run
  // The player finished first: the bots get GRACE_S seconds, with a countdown on screen.
  if(p===0&&!autoWin&&tfin.some(function(t,b){return b>0&&t>sec})){
   document.querySelectorAll("#bots .mut").forEach(function(e){e.textContent=tx("מסיים לכתוב...","Finishing up...")});
   await new Promise(function(r){graceStart(graceMine(names[1],names.length>2),r)});
   if($("s-game").classList.contains("hide"))return}
  $("who").textContent=names[p];
  scores=names.map(function(){return CATS.map(function(){return 0})});
  wrong=names.map(function(){return CATS.map(function(){return false})});
  var burst=typeof boom==="function"?boom():Promise.resolve();// the screen bursts while the judge finishes
  await judged;await burst;
  if($("s-game").classList.contains("hide"))return;
  var r=scoreAll(answers,L);scores=r.scores;wrong=r.wrong;
  // 👑 auto win (shop): the bots get 0 for this round and the bets go to the player
  if(autoWin)for(var b3=1;b3<names.length;b3++){scores[b3]=CATS.map(function(){return 0});wrong[b3]=CATS.map(function(){return false})}
  pend=true;settle(bb,autoWin?"win":"");if(autoWin)$("who").textContent=tx("👑 "+names[0]+" (ניצחון אוטומטי)","👑 "+names[0]+" (auto win)");autoWin=false;drawScore();drawQuips();show("s-score");window.scrollTo(0,0);
}
function drawScore(){
  var h="<tr><th></th>"+names.map(function(n){return"<th>"+esc(n)+"</th>"}).join("")+"</tr>";
  CATS.forEach(function(c,k){
    h+="<tr><th>"+c+"</th>";
    var L=$("letter").textContent;names.forEach(function(n,p){h+="<td>"+cellHtml(c,answers[p][k],L)+"</td>"});
    h+='</tr><tr><td class="mut">ניקוד</td>';
    names.forEach(function(n,p){var v=scores[p][k];h+='<td class="sc"><button class="s'+(v>10?10:v)+(wrong[p][k]?' bad':'')+'" disabled>'+v+'</button></td>'});
    h+="</tr>";
  });
  $("tbl").innerHTML=h;summ();
}
function roundTotals(){return scores.map(function(r){return r.reduce(function(a,b){return a+b},0)})}
function summ(){
  var rs=roundTotals(),best=Math.max.apply(null,rs),ws=[];
  rs.forEach(function(v,i){if(v===best)ws.push(names[i])});
  $("roundwin").textContent=(ws.length>1?"תיקו בסיבוב: ":"מנצח הסיבוב: ")+ws.join(", ")+" ("+best+" נקודות)";
  $("totals").innerHTML="<p><b>סיכום</b></p>"+names.map(function(n,i){return"<div>"+esc(n)+": "+rs[i]+" בסיבוב, "+(total[i]+rs[i])+" בסך הכול</div>"}).join("");
}
