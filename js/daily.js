// The daily wheel: once a day, when the game opens, a wheel of prizes pops up. One spin picks a
// prize the way the letter wheel picks a letter: the strip slides and stops under the marker.
// Trophies and shop items; the bigger the trophy prize, the smaller its chance (weight w).
var DAILY=[
 {t:5,w:30},{t:10,w:22},{t:20,w:14},{t:50,w:6},{t:100,w:2.5},{t:250,w:.8},{t:500,w:.2},
 {it:"hint",w:12,s:"רמז",se:"Hint"},{it:"stop",w:7,s:"עצירה",se:"Freeze"},{it:"time",w:6,s:"+10 שנ׳",se:"+10 s"},{it:"clown",w:4,s:"ליצן",se:"Clown"},{it:"jump",w:3,s:"בהלה",se:"Scare"},{it:"win",w:1.09,s:"ניצחון",se:"Auto win"}
];
var dailySeq=0,dailyBusy=false;
function dailyKey(){var d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function dailyDone(){try{return localStorage.getItem("ei_daily")===dailyKey()}catch(e){return false}}
function dailyPick(){var sum=DAILY.reduce(function(a,p){return a+p.w},0),r=Math.random()*sum;for(var i=0;i<DAILY.length;i++){r-=DAILY[i].w;if(r<0)return i}return 0}
var DAILY_SUM=DAILY.reduce(function(a,p){return a+p.w},0);
function pct(p){var v=100*p.w/DAILY_SUM;return(v<1?v.toFixed(1):Math.round(v))+"%"}
function dailyTile(p){var it=p.it?SHOP.filter(function(s){return s.id===p.it})[0]:null;
 return it?'<i class="dt"><img class="ic" src="img/icons/'+({hint:"hint",stop:"freeze",time:"extratime",clown:"clown",jump:"jumpscare",win:"crown"}[p.it])+'.svg" alt=""><b>'+tx(p.s,p.se)+'</b><small>'+pct(p)+'</small></i>':'<i class="dt tro"><img class="ic" src="img/icons/trophy.svg" alt=""><b>'+p.t+'</b><small>'+pct(p)+'</small></i>'}
function dailyName(p){if(p.it){var it=SHOP.filter(function(s){return s.id===p.it})[0];return tx(it.he,it.en)}return tx(p.t+" גביעים",p.t+" trophies")}
function dailyOpen(){
 var m=$("dailym");if(!m)return;dailyBusy=false;
 var h="";for(var r=0;r<10;r++)DAILY.forEach(function(p){h+=dailyTile(p)});
 $("dstrip").innerHTML=h;$("dstrip").style.transition="none";$("dstrip").style.transform="translateX("+(-DAILY.length*64)+"px)";
 clearInterval(dailyT);if(dailyDone()){dailyLeft();dailyT=setInterval(dailyLeft,1000)}else $("dmsg").textContent=tx("סיבוב אחד ביום. מה תקבל היום?","One spin a day. What will you get today?");
 $("dspin").classList.remove("hide");$("dspin").disabled=dailyDone();$("dspin").textContent=tx("🎡 לסובב","🎡 Spin");$("dclose").classList.toggle("hide",!dailyDone());
 m.classList.remove("hide");
}
function dailyClose(){$("dailym").classList.add("hide");clearInterval(dailyT)}
var dailyT=null;
// "the next wheel in 05:12:33": until the next local midnight
function dailyLeft(){var n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),s=Math.max(0,Math.floor((m-n)/1000)),h=Math.floor(s/3600),mi=Math.floor(s%3600/60),se=s%60,p=function(x){return(x<10?"0":"")+x};
 var e=$("dmsg");if(!e)return;if(s===0){clearInterval(dailyT);dailyOpen();return}
 e.innerHTML=tx("כבר סובבת היום. הגלגל הבא בעוד ","You already spun today. The next wheel in ")+'<b class="dleft">'+p(h)+":"+p(mi)+":"+p(se)+'</b>'}
function dailySpin(){
 if(dailyBusy||dailyDone())return;dailyBusy=true;audio();
 try{localStorage.setItem("ei_daily",dailyKey())}catch(e){}// claimed now: a refresh does not give a second spin
 var k=dailyPick(),p=DAILY[k],n=DAILY.length,strip=$("dstrip"),seq=++dailySeq;
 $("dspin").disabled=true;$("dmsg").textContent=tx("מסתובב...","Spinning...");
 strip.style.transition="none";strip.style.transform="translateX("+(-n*64)+"px)";void strip.offsetWidth;
 var x=-((7*n+k)*64+32);
 strip.style.transition="transform 3.6s cubic-bezier(.12,.6,.1,1)";
 if(typeof wheelSound==="function")wheelSound(Math.abs(x+n*64),64);
 strip.style.transform="translateX("+x+"px)";
 setTimeout(function(){
  if(seq!==dailySeq)return;
  if(p.it){inv[p.it]=Math.min(MAXQ,(inv[p.it]||0)+1);invSave();if(typeof drawItems==="function")drawItems()}else addTro(p.t);
  var big=p.t>=100;
  $("dmsg").innerHTML='<b class="dwin'+(big?' big':'')+'">'+tx("🎉 קיבלת "+dailyName(p)+"!","🎉 You got "+dailyName(p)+"!")+'</b>';
  $("dspin").classList.add("hide");$("dclose").classList.remove("hide");dailyBusy=false;
  setTimeout(function(){if(!$("dailym").classList.contains("hide")&&!dailyBusy){clearInterval(dailyT);dailyLeft();dailyT=setInterval(dailyLeft,1000)}},3500);
 },3700);
}
// on the home, once a day, a moment after the page opens
function dailyMaybe(){if(dailyDone()||!myName||curScreen!=="s-mode")return;dailyOpen()}

// "ברוך הבא": shown on every visit for 2 seconds, then its letters slide down off the screen.
// The entrance effect (Settings > אפקט כניסה): wind blows the letters away, water sweeps them
// down, or they fall to the floor; "none" skips the welcome.
var WEL=[["wind","רוח","Wind"],["water","מים","Water"],["fall","נפילה","Fall"],["none","בלי","None"]];
var welK="wind";try{welK=localStorage.getItem("ei_wel")||"wind"}catch(e){}
function welSet(k){if(!WEL.some(function(w){return w[0]===k}))return;welK=k;try{localStorage.setItem("ei_wel",k)}catch(e){}welChips()}
function welChips(){var e=$("wstyles");if(!e)return;e.innerHTML=WEL.map(function(w){return'<button class="chip'+(welK===w[0]?' on':'')+'" onclick="welSet(\''+w[0]+'\')">'+tx(w[1],w[2])+'</button>'}).join("")}
function welcome(done){
 if(welK==="none"){if(done)done();return}
 var w=document.createElement("div");w.id="welcome";
 var word=tx("ברוך הבא","Welcome"),h='<div class="wl">';
 word.split("").forEach(function(ch,i){h+=ch===" "?'<span class="sp"> </span>':'<span style="animation-delay:'+(i*70)+'ms">'+ch+'</span>'});
 h+='</div>'+(myName?'<div class="wn">'+esc(myName)+'</div>':'');w.innerHTML=h;document.body.appendChild(w);
 setTimeout(function(){
  if(welK==="water"){welWater(w,done);return}
  if(welK==="fall"){welFall(w,done);return}
  welWind(w,done);
 },2000);
}
function welWater(w,done){

 var water=document.createElement("div");water.className="water";water.innerHTML='<div class="wv back"></div><div class="wv front"></div><div class="wtop back"></div><div class="wtop front"></div><div class="bub"></div>';w.appendChild(water);
 var ls=[].slice.call(w.querySelectorAll(".wl span:not(.sp), .wn")).map(function(el,i){var r=el.getBoundingClientRect();el.style.animation="none";el.style.position="relative";el.style.zIndex=2;return{el:el,cy:r.top+r.height/2,ph:Math.random()*6.3,amp:4+Math.random()*6,dx:(Math.random()-.5)*60,rot:(Math.random()-.5)*40,i:i}});
 var H=innerHeight,t0=performance.now(),FILL=1.6,HOLD=.4,DRAIN=1.6,FULL=H+60;
 // one block of water: it grows down from the top (fill), then the whole block slides down and out (drain)
 function frame(now){var t=(now-t0)/1000,front,shift=0;
  if(t<FILL)front=FULL*(1-Math.pow(1-t/FILL,2));
  else if(t<FILL+HOLD)front=FULL;
  else{front=FULL;shift=FULL*Math.pow((t-FILL-HOLD)/DRAIN,1.6)}
  water.style.height=front+"px";water.style.transform="translateY("+shift+"px)";
  ls.forEach(function(l){if(front>=l.cy){var k=Math.min(1,(front-l.cy)/120),dy=front-l.cy+Math.sin(now/200+l.ph)*l.amp-14;l.el.style.transform="translate("+(l.dx*k)+"px,"+dy+"px) rotate("+(l.rot*k)+"deg)";if(dy+l.cy>H+80)l.el.style.visibility="hidden"}});
  if(t<FILL+HOLD+DRAIN+.1)requestAnimationFrame(frame);else{w.remove();if(done)done()}}
 requestAnimationFrame(frame);

}
function welFall(w,done){
 w.classList.add("drop");
 var ls=w.querySelectorAll(".wl span:not(.sp), .wn");
 ls.forEach(function(el,i){var r=el.getBoundingClientRect(),d=Math.max(0,innerHeight-r.bottom);el.style.setProperty("--d",d+"px");el.style.setProperty("--rot",((i%2?1:-1)*(8+Math.random()*14))+"deg");el.style.animation="wfall 1.5s cubic-bezier(.4,0,1,1) "+(i*90)+"ms both"});
 setTimeout(function(){w.remove();if(done)done()},900+ls.length*90+1500);
}
function welWind(w,done){
  // wind: gusts (white streaks) sweep across, the letters wobble, then fly off sideways, spinning
  var W=innerWidth,dir=lang==="en"?1:-1;
  for(var g=0;g<12;g++){var st=document.createElement("i");st.className="gust";st.style.top=(5+Math.random()*90)+"%";st.style.width=(90+Math.random()*180)+"px";st.style.height=(4+Math.random()*5)+"px";st.style.animationDelay=(Math.random()*1.4)+"s";st.style.animationDuration=(.9+Math.random()*.7)+"s";st.style.setProperty("--dir",dir);w.appendChild(st)}
  var ls=[].slice.call(w.querySelectorAll(".wl span:not(.sp), .wn")).map(function(el,i){el.style.animation="none";el.style.position="relative";el.style.zIndex=2;return{el:el,ph:Math.random()*6.3,spin:(Math.random()<.5?-1:1)*(300+Math.random()*400),lift:40+Math.random()*90,d:.25+i*.09}});
  var t0=performance.now(),FLY=1.5,END=.3+ls.length*.09+FLY;
  function frame(now){var t=(now-t0)/1000;
   ls.forEach(function(l){var u=t-l.d;
    if(u<0){var wob=Math.sin(now/90+l.ph)*3*Math.min(1,t/.3);l.el.style.transform="translate("+wob+"px,0) rotate("+(wob*.8)+"deg)";return}
    var q=Math.min(1,u/FLY),e=q*q*(3-q)*.5+q*q*.5,x=dir*e*(W+260),y=-l.lift*Math.sin(q*Math.PI)+Math.sin(now/120+l.ph)*6;
    l.el.style.transform="translate("+x+"px,"+y+"px) rotate("+(l.spin*q)+"deg)"});
   if(t<END)requestAnimationFrame(frame);else{w.remove();if(done)done()}}
  requestAnimationFrame(frame);
}

// Writing styles: the font of the titles, the letters and the welcome (Settings > סגנון כתב).
var FONTS=[["rubik","רגיל","Regular","Rubik"],["bubbles","בלון","Balloon","'Rubik Bubbles'"],["pixels","פיקסלים","Pixels","'Rubik Pixels'"],["glitch","גליץ׳","Glitch","'Rubik Glitch'"],["spray","ספריי","Spray","'Rubik Spray Paint'"],["gems","אבני חן","Gems","'Rubik Gemstones'"],["doodle","שרבוט","Doodle","'Rubik Doodle Shadow'"]];
var fontK="rubik";try{fontK=localStorage.getItem("ei_font")||"rubik"}catch(e){}
function fontApply(){document.body.setAttribute("data-font",fontK)}
function fontSet(k){if(!FONTS.some(function(f){return f[0]===k}))return;fontK=k;try{localStorage.setItem("ei_font",k)}catch(e){}fontApply();fontChips()}
function fontChips(){var e=$("fstyles");if(!e)return;e.innerHTML=FONTS.map(function(f){return'<button class="chip'+(fontK===f[0]?' on':'')+'" style="--fc:'+f[3]+'" onclick="fontSet(\''+f[0]+'\')">'+tx(f[1],f[2])+'</button>'}).join("")}
fontApply();

// The home's side panels (wide screens): your numbers, and the eight agents.
function drawHome(){
 var pv=$("hpav"),pn=$("hpname");if(pv){var u=typeof avImg==="function"?avImg():"";pv.innerHTML=u?'<img src="'+u+'" alt="">':'<b>'+esc((myName||"?").charAt(0))+'</b>';pn.textContent=myName||""}
 var st=$("hstats"),ag=$("hagents");if(!st||!ag)return;
 var items=0;try{SHOP.forEach(function(it){items+=inv[it.id]||0})}catch(e){}
 st.innerHTML='<div class="hph">'+tx("המספרים שלך","Your numbers")+'</div>'+
  '<div class="hrow"><img src="img/icons/trophy.svg" alt=""><span>'+tx("גביעים","Trophies")+'</span><b>'+tro+'</b></div>'+
  '<div class="hrow"><img src="img/icons/crown.svg" alt=""><span>'+tx("רצף ניצחונות","Win streak")+'</span><b>'+streak+'</b></div>'+
  '<div class="hrow"><img src="img/icons/shop.svg" alt=""><span>'+tx("פריטים במלאי","Items in stock")+'</span><b>'+items+'</b></div>'+
  '<div class="hrow"><img src="img/icons/roulette.svg" alt=""><span>'+tx("הגלגל היומי","Daily wheel")+'</span><b>'+(typeof dailyDone==="function"&&dailyDone()?tx("סובבת","Spun"):tx("מחכה!","Ready!"))+'</b></div>';
 // every agent has its own chance to come up in the roulette (the rarer, the stronger)
 ag.innerHTML='<div class="hph">'+tx("הבוטים והסיכוי לפגוש אותם","The bots and the chance to meet them")+'</div><div class="hag">'+AGENTS.slice().sort(function(a,b){return b.w-a.w}).map(function(a){return'<div class="ha" title="'+esc(tx(a.d,a.dEn))+'"><img src="'+a.img+'" alt=""><b>'+esc(tx(a.n,a.nEn))+'</b><small class="l'+a.lv+'">'+tx(LVN[a.lv][0],LVN[a.lv][1])+'</small><em>'+agentPct(a)+'</em></div>'}).join("")+'</div><div class="hnote">'+tx("ככל שהבוט חזק יותר, נדיר יותר לפגוש אותו.","The stronger the bot, the rarer it is to meet.")+'</div>';
}
