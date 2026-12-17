var BOTS=[{id:"danny",n:"דני",lv:"מתחיל",e:"🐣",miss:0.55,t0:60,dt:50},{id:"noa",n:"נועה",lv:"בינוני",e:"🙂",miss:0.3,t0:40,dt:40},{id:"itay",n:"איתי",lv:"קשה",e:"😎",miss:0.12,t0:28,dt:27},{id:"robotx",n:"רובוט-אקס",lv:"מאסטר",e:"🤖",miss:0.02,t0:18,dt:20}],foes=[],aiSeq=0,aiDone=true,sel=[0,1],bi=[],wrong=[],names=[],total=[],round=0,answers=[],scores=[],lastL="",tm=null,sec=0,tfin=[],over=true,pend=false;
function $(i){return document.getElementById(i)}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function show(id){document.body.className=id==="s-intro"?"blue":"sea";$("gear").classList.toggle("hide",id==="s-open");$("tbadge").classList.toggle("hide",id==="s-open");$("help").classList.toggle("hide",id==="s-open"||id==="s-intro");if(id==="s-intro"){try{localStorage.setItem("ei_intro","1")}catch(e){}}if(id==="s-name"){$("nm").value=myName||"";$("nmmsg").textContent="";$("nmsug").textContent=""}if(id==="s-game")$("fbtn").classList.toggle("hide",mode==="tour");if(mode==="on"&&["s-game","s-score","s-online"].indexOf(id)<0)leaveOnline();if(mode==="tour"&&["s-game","s-tres","s-tour"].indexOf(id)<0){clearInterval(ttm);mode=""}["s-open","s-name","s-intro","s-mode","s-setup","s-roul","s-game","s-score","s-online","s-train","s-tour","s-tres"].forEach(function(s){$(s).classList.toggle("hide",s!==id)});if(id==="s-setup"){bets=[0,0,0,0];drawNb();stop()}}
function stop(){clearInterval(tm);over=true}
function drawNb(){$("nb").innerHTML=BOTS.map(function(b,i){var on=sel.indexOf(i)>-1;return '<div class="rb"><button class="pick'+(on?' on':'')+'" onclick="tgl('+i+')">'+b.e+' '+bn(i)+'<br><small>'+blv(i)+'</small></button><label class="bet"><small>כמה גביעים לשים?</small><input type="number" min="0" max="'+cap()+'" value="'+bets[i]+'"'+(cap()?'':' disabled')+' oninput="setBet('+i+',this.value,this)" onchange="this.value=bets['+i+']"></label></div>'}).join("");$("nobet").textContent=cap()?"":tx("❗ ירדת למינוס 50, אי אפשר לשחק על גביעים.","❗ You're at -50 trophies, so you can't bet right now.");$("nobet").classList.toggle("hide",!!cap())}
function cap(){return Math.min(20,Math.max(0,tro+50))}
function setBet(i,v,el){var n=Math.max(0,Math.min(cap(),parseInt(v)||0));bets[i]=n;if(el&&v!==""&&String(n)!==String(v))el.value=n}
function tgl(i){var k=sel.indexOf(i);if(k>-1){if(sel.length>1)sel.splice(k,1)}else if(sel.length<3)sel.push(i);sel.sort();drawNb()}
function startGame(){
  bi=sel.slice().sort();
  startVs(bi.map(function(i){return BOTS[i]}),bi.map(function(i){return bets[i]}));
}
// Starts a game against a list of opponents (classic bots or AI roulette agents).
function startVs(list,betList){
  var n=myName||"אני";mode="bot";foes=list;
  names=[n].concat(list.map(foeName));bb=[0].concat(betList.map(function(b){return Math.max(0,Math.min(b||0,20,tro+50))}));
  total=names.map(function(){return 0});round=0;pend=false;nextRound();
}
function foeName(f){var i=BOTS.indexOf(f);return i>-1?bn(i):tx(f.n,f.nEn)}
function foeAv(f){return f.img?'<img class="av" src="'+f.img+'" alt="">':f.e}
function nextRound(){
  if(pend){var rs=roundTotals();total=total.map(function(t,i){return t+rs[i]});pend=false}
  round++;
  var L;do{L=LETTERS[Math.floor(Math.random()*LETTERS.length)]}while(L===lastL);lastL=L;
  $("letter").textContent="?";$("rnd").textContent=round;$("myname").textContent=names[0];
  var h="";CATS.forEach(function(c,k){h+='<div class="row"><label>'+c+'</label><input id="a'+k+'" autocomplete="off"></div>'});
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
      var m=BANK[c].split(",").filter(function(w){return w.charAt(0)===L});
      return m.length?m[Math.floor(Math.random()*m.length)]:"";
    });
    tfin[b]=f.t0+Math.floor(Math.random()*f.dt);
    bh+='<div class="card"><b>'+foeAv(f)+' '+esc(names[b])+'</b><div class="mut">'+tx("כותב...","Writing...")+'</div><div class="line" id="bl'+b+'"></div></div>';
  }
  $("bots").innerHTML=bh;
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
  if(first>0)finish(first);
}
async function finish(p){
  if(over)return;
  stop();aiDone=true;
  answers=[CATS.map(function(c,k){return $("a"+k).value.trim()})];
  for(var b=1;b<names.length;b++)answers[b]=window._bot[b];
  document.querySelectorAll("#mine input").forEach(function(i){i.disabled=true});
  if(p===0){var rem=0;for(var b2=1;b2<names.length;b2++)rem=Math.max(rem,(tfin[b2]||0)-sec);if(rem>0){document.querySelectorAll("#bots .mut").forEach(function(e){e.textContent=tx("מסיים לכתוב...","Finishing up...")});await new Promise(function(r){setTimeout(r,Math.min(rem,4)*1000)});if($("s-game").classList.contains("hide"))return}}
  $("who").textContent=names[p];
  var L=$("letter").textContent;
  scores=names.map(function(){return CATS.map(function(){return 0})});
  wrong=names.map(function(){return CATS.map(function(){return false})});
  await vcheck(answers[0],L);
  function okw(c,a){return !!a&&a.charAt(0).toUpperCase()===L&&okWord(c,a)}
  CATS.forEach(function(c,k){
    answers.forEach(function(row,i){
      var a=row[k];
      if(!a)return;
      if(!okw(c,a)){wrong[i][k]=true;return}
      var same=answers.some(function(r2,j){return j!==i&&nrm(r2[k])===nrm(a)});
      scores[i][k]=same?5:10;
    });
  });
  pend=true;settle(bb);drawScore();drawQuips();show("s-score");window.scrollTo(0,0);
}
function drawScore(){
  var h="<tr><th></th>"+names.map(function(n){return"<th>"+esc(n)+"</th>"}).join("")+"</tr>";
  CATS.forEach(function(c,k){
    h+="<tr><th>"+c+"</th>";
    var L=$("letter").textContent;names.forEach(function(n,p){var a=answers[p][k];h+="<td>"+(a?esc(a)+whyHtml(c,a,L):'<span class="mut">-</span>')+"</td>"});
    h+='</tr><tr><td class="mut">ניקוד</td>';
    names.forEach(function(n,p){h+='<td class="sc"><button class="s'+scores[p][k]+(wrong[p][k]?' bad':'')+'" disabled>'+scores[p][k]+'</button></td>'});
    h+="</tr>";
  });
  $("tbl").innerHTML=h;summ();
}
function cyc(p,k){var v=scores[p][k],nv=v===0?5:v===5?10:0;if(mode==="on"){if(gr)gr.emit("sc",{rnd:round,n:names[p],k:k,v:nv}).catch(function(){});return}wrong[p][k]=false;scores[p][k]=nv;drawScore()}
function roundTotals(){return scores.map(function(r){return r.reduce(function(a,b){return a+b},0)})}
function summ(){
  var rs=roundTotals(),best=Math.max.apply(null,rs),ws=[];
  rs.forEach(function(v,i){if(v===best)ws.push(names[i])});
  $("roundwin").textContent=(ws.length>1?"תיקו בסיבוב: ":"מנצח הסיבוב: ")+ws.join(", ")+" ("+best+" נקודות)";
  $("totals").innerHTML="<p><b>סיכום</b></p>"+names.map(function(n,i){return"<div>"+esc(n)+": "+rs[i]+" בסיבוב, "+(total[i]+rs[i])+" בסך הכול</div>"}).join("");
}
