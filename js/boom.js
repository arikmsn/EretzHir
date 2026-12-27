// boom(): the screen bursts. A white flash, then hundreds of paper shards fly out from the middle,
// tumble and fall off the bottom; the page under them is hidden at the flash so that what comes
// next (the results) is revealed as the shards clear. Returns a promise that ends with the fall.
var BOOM_C=["#ff5a5a","#ff8a3d","#ffc83d","#39c96b","#38c6e6","#3f8cff","#9b6cff","#ff6fae","#f6efe3","#ffffff"];
function boom(){
 return new Promise(function(done){
  var c=document.createElement("canvas"),x=c.getContext("2d"),W=innerWidth,H=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
  c.width=W*dpr;c.height=H*dpr;c.style.cssText="position:fixed;inset:0;width:100%;height:100%;z-index:900;pointer-events:none";x.scale(dpr,dpr);
  document.body.appendChild(c);boomSound();
  var main=document.querySelector("main"),S=[],cx=W/2,cy=H*.45,g=H*1.5,cell=W<500?34:46;
  for(var gy=0;gy<H;gy+=cell)for(var gx=0;gx<W;gx+=cell){var px=gx+cell/2,py=gy+cell/2,dx=px-cx,dy=py-cy,d=Math.hypot(dx,dy)||1,sp=(.2+Math.random()*.5)*Math.max(W,H)*.9;
   S.push({x:px,y:py,vx:dx/d*sp+(Math.random()-.5)*160,vy:dy/d*sp-H*(.25+Math.random()*.35),r:0,vr:(Math.random()-.5)*12,w:cell*(.6+Math.random()*.5),h:cell*(.6+Math.random()*.5),col:Math.random()<.55?"#f6efe3":BOOM_C[Math.floor(Math.random()*8)],tri:Math.random()<.35})}
  var t0=performance.now(),last=t0,hid=false;
  function frame(now){
   var t=(now-t0)/1000,dt=Math.min(.04,(now-last)/1000);last=now;
   x.clearRect(0,0,W,H);
   if(t<.12){x.fillStyle="#fff";x.globalAlpha=1;x.fillRect(0,0,W,H);requestAnimationFrame(frame);return}
   if(!hid){hid=true;if(main)main.style.visibility="hidden";window.scrollTo(0,0)}
   var alive=0;
   S.forEach(function(s){s.vy+=g*dt;s.vx*=.985;s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=s.vr*dt;if(s.y-s.w>H+40)return;alive++;
    x.save();x.translate(s.x,s.y);x.rotate(s.r);x.fillStyle=s.col;x.strokeStyle="#1f1b3a";x.lineWidth=2.5;x.beginPath();
    if(s.tri){x.moveTo(-s.w/2,s.h/2);x.lineTo(s.w/2,s.h/2);x.lineTo(0,-s.h/2);x.closePath()}else x.rect(-s.w/2,-s.h/2,s.w,s.h);
    x.fill();x.stroke();x.restore()});
   if(t<.5){x.fillStyle="#fff";x.globalAlpha=(.5-t)*2;x.fillRect(0,0,W,H);x.globalAlpha=1}
   if(alive&&t<3.4){requestAnimationFrame(frame);return}
   c.remove();if(main)main.style.visibility="";done()}
  requestAnimationFrame(frame);
 });
}
// a boom: a deep thump, a noise burst and a crackle of falling bits
function boomSound(){
 var a=typeof audio==="function"?audio():null;if(!a)return;var t=a.currentTime+.01;
 var out=a.createGain();out.gain.value=1.2;var comp=a.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=10;out.connect(comp);comp.connect(a.destination);
 var o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(28,t+.9);g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.1);o.connect(g);g.connect(out);o.start(t);o.stop(t+1.2);
 var len=Math.floor(a.sampleRate*1.6),b=a.createBuffer(1,len,a.sampleRate),d=b.getChannelData(0);for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.2);
 var n=a.createBufferSource(),f=a.createBiquadFilter(),ng=a.createGain();n.buffer=b;f.type="lowpass";f.frequency.setValueAtTime(5000,t);f.frequency.exponentialRampToValueAtTime(300,t+1.4);ng.gain.value=.9;n.connect(f);f.connect(ng);ng.connect(out);n.start(t);
 for(var k=0;k<26;k++){var tk=t+.3+Math.random()*2.2,ck=a.createOscillator(),cg=a.createGain();ck.type="triangle";ck.frequency.value=900+Math.random()*2500;cg.gain.setValueAtTime(.0001,tk);cg.gain.exponentialRampToValueAtTime(.12,tk+.004);cg.gain.exponentialRampToValueAtTime(.0001,tk+.07);ck.connect(cg);cg.connect(out);ck.start(tk);ck.stop(tk+.1)}
}
