// AI opponents: Claude writes the bots' words for the round (see /opponent on the
// server), and the AI roulette picks a random agent with its own level and style.
// Without a backend the bots keep their word-bank answers.

var LVP=[{miss:0.55,t0:60,dt:50},{miss:0.3,t0:40,dt:40},{miss:0.12,t0:28,dt:27},{miss:0.02,t0:18,dt:20}];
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
 if(!window.EI||!EI.opponent)return;
 EI.opponent(lang,L,foes.map(function(f){return f.id})).then(function(r){
  if(my!==aiSeq||aiDone||!r||!Array.isArray(r.bots))return;
  r.bots.forEach(function(rb,i){
   var b=i+1;if(!window._bot[b]||!rb||!Array.isArray(rb.a))return;
   CATS.forEach(function(c,k){
    var w=String(rb.a[k]||"").slice(0,30),v=rb.ok&&rb.ok[k];
    if(window._mask[b][k]||!w||w.charAt(0).toUpperCase()!==L||(v!==true&&v!==false))return;
    var key=c+"|"+w;
    if(vOK[key]===undefined){vOK[key]=v;vWhy[key]={src:"ai",why:String((rb.why&&rb.why[k])||"").slice(0,60)}}
    window._bot[b][k]=w;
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
var RW=132,roulPick=null,roulLast=-1,roulBusy=false,roulT=null;
function goRoul(){
 stop();clearTimeout(spinT);clearTimeout(roulT);roulPick=null;roulBusy=false;show("s-roul");
 var h="";for(var r=0;r<8;r++)AGENTS.forEach(function(a){h+='<div class="rcard"><img src="'+a.img+'" alt=""><b>'+esc(tx(a.n,a.nEn))+'</b><small>'+tx(LVN[a.lv][0],LVN[a.lv][1])+'</small></div>'});
 var s=$("rstrip");s.innerHTML=h;s.style.transition="none";s.style.transform="translateX("+(-AGENTS.length*RW-RW/2)+"px)";
 $("rres").innerHTML="";$("rspin").disabled=false;$("rspin").classList.remove("hide");
 var bi=$("rbet");bi.max=cap();bi.value=Math.min(parseInt(bi.value)||0,cap());bi.disabled=!cap();
}
function roulSpin(){
 if(roulBusy)return;roulBusy=true;$("rspin").disabled=true;$("rres").innerHTML="";
 // a different agent and a different level from the last spin
 var n=AGENTS.length,i,lastLv=roulLast>-1?AGENTS[roulLast].lv:-1;do{i=Math.floor(Math.random()*n)}while(AGENTS[i].lv===lastLv);roulLast=i;
 var s=$("rstrip");
 s.style.transition="none";s.style.transform="translateX("+(-n*RW-RW/2)+"px)";void s.offsetWidth;
 var x=-((5*n+i)*RW+RW/2); // strip starts at the middle of the frame (CSS), so resizing keeps the pick centred
 s.style.transition="transform 4.2s cubic-bezier(.12,.6,.1,1)";s.style.transform="translateX("+x+"px)";
 roulT=setTimeout(function(){
  if($("s-roul").classList.contains("hide"))return;
  var a=AGENTS[i];roulPick=a;roulBusy=false;
  $("rspin").classList.add("hide");
  $("rres").innerHTML='<div class="rwin"><img src="'+a.img+'" alt=""><div><h2>'+esc(tx(a.n,a.nEn))+'</h2><div class="lvl l'+a.lv+'">'+tx("רמה: ","Level: ")+tx(LVN[a.lv][0],LVN[a.lv][1])+'</div><p>'+esc(tx(a.d,a.dEn))+'</p></div></div><button class="big" onclick="roulGo()">⚔️ '+tx("שחק נגד ","Play ")+esc(tx(a.n,a.nEn))+'</button>';
 },4300);
}
function roulGo(){if(!roulPick)return;var b=Math.max(0,Math.min(cap(),parseInt($("rbet").value)||0));startVs([roulPick],[b])}
