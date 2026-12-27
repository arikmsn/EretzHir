// Sound: background music in four styles (calm, tension, pressure, bouncy), and the letter
// wheel's roulette clicks.
// Everything is made with Web Audio (no sound files). audio() is in tour.js.
//
// Calm music: soft pad chords that change every 4 s, with a few quiet bell notes on top.
// It starts at the first tap (browsers allow sound only after one), can be turned off in
// Settings (saved), and stops while the page is hidden. Other sounds can pause it for a time:
// musicPause("tense") in the tournament's last 10 seconds, musicPause("jump") for a jumpscare;
// musicResume() with the same name brings it back when nothing else holds it.
EN["🛠️ כל ההגדרות"]="🛠️ All settings";EN["→ חזרה"]="→ Back";EN["🎵 מוזיקה: פועלת"]="🎵 Music: on";EN["🎵 מוזיקה: כבויה"]="🎵 Music: off";
var musicOn=true,mVol=.7,mGain=null,mTimer=null,mNext=0,mStep=0,mHold={};
try{musicOn=localStorage.getItem("ei_music")!=="0";var mv=parseFloat(localStorage.getItem("ei_mvol"));if(mv>=0&&mv<=1)mVol=mv}catch(e){}
// the ear hears volume on a curve: the slider's value is squared
function mLevel(){return Math.max(.0001,mVol*mVol*4.5)}
// C major 7, A minor 7, F major 7, G 6 (Hz), soft and open
var M_CHORDS=[[130.8,164.8,196,246.9],[110,130.8,164.8,196],[87.3,130.8,164.8,220],[98,146.8,196,246.9]];
var M_BELL=[523.3,587.3,659.3,784,880,1046.5];
var M_CHORD_S=4;
function musicPlaying(){return!!mGain}
function musicStart(){
 if(!musicOn||mGain||document.hidden||Object.keys(mHold).length)return;
 var a=audio();if(!a)return;
 mGain=a.createGain();mGain.gain.setValueAtTime(.0001,a.currentTime);mGain.gain.exponentialRampToValueAtTime(mLevel(),a.currentTime+1.2);
 // master chain: a gentle low-pass, a compressor (loud, never breaking up) and a short reverb send
 var lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=7000;
 var lim=a.createDynamicsCompressor();lim.threshold.value=-10;lim.knee.value=6;lim.ratio.value=8;lim.attack.value=.004;lim.release.value=.2;
 var rv=a.createConvolver();rv.buffer=mImpulse(a);var rg=a.createGain();rg.gain.value=.22;
 mGain.connect(lp);lp.connect(lim);lim.connect(a.destination);lp.connect(rg);rg.connect(rv);rv.connect(lim);
 mGain._lp=lp;lp._lim=lim;lp._rv=rv;lp._rg=rg;
 mNext=a.currentTime+.05;mStep=0;
 mTimer=setInterval(musicTick,250);musicTick();
}
// ---- music styles (Settings > 🎶): calm, tension, pressure, bouncy ----
// Each style has chords (Hz), the length of one chord in seconds, and play(t,ch,len,h), which
// schedules one chord's notes from time t. h has the small sound makers below.
EN["🎶 סוג מוזיקה"]="🎶 Music style";
var mStyle="upbeat";try{mStyle=localStorage.getItem("ei_mstyle")||"upbeat"}catch(e){}
var M_ARP=[0,1,2,3,2,1,2,3];
// upbeat: 120 a minute, C major, an 8-chord loop (16 s), a written 2-bar melody per chord pair,
// kick/snare/hats with a light swing, an octave-bouncing bass and a soft pad. The default.
var UP_CH=[[130.8,164.8,196,261.6],[98,123.5,146.8,196],[110,130.8,164.8,220],[87.3,110,130.8,174.6],[130.8,164.8,196,261.6],[98,123.5,146.8,196],[87.3,110,130.8,174.6],[98,123.5,146.8,196]];
var UP_MEL=[[0,2,4,7,4,2,0,null],[-3,-1,0,2,0,-1,-3,null],[-2,0,2,4,2,0,-2,null],[-4,-2,0,2,0,-2,-4,null],[4,4,7,4,2,0,2,4],[-1,-1,2,-1,0,-3,0,null],[3,3,5,3,2,0,2,null],[-1,0,2,4,7,4,2,0]];
var UP_BASS=[0,0,12,0,7,0,12,10];
var MAJ=[0,2,4,5,7,9,11];
function degHz(base,deg){var o=Math.floor(deg/7),i=((deg%7)+7)%7;return base*Math.pow(2,o+MAJ[i]/12)}
var M_STYLES={
 upbeat:{he:"🎉 קצבית",en:"🎉 Upbeat",len:2,
  chords:UP_CH,
  play:function(t,ch,len,h,step){var b=len/4,sw=b*.06,k=step%8;
   for(var i=0;i<8;i++){var tt=t+i*b/2+(i%2?sw:0);h.hat(tt,i%2?.035:.055);if(i===0||i===4||(k%2&&i===7))h.kick(tt,.75);if(i===2||i===6)h.snare(tt,.3)}
   for(var j=0;j<8;j++){var tb=t+j*b/2+(j%2?sw:0);h.note("triangle",ch[0]/2*Math.pow(2,UP_BASS[j]/12),tb,.16,b*.45,.004)}
   UP_MEL[k].forEach(function(d,j){if(d===null)return;var tm=t+j*b/2+(j%2?sw:0);h.note("square",degHz(523.25,d),tm,.035,b*.42,.004);h.note("triangle",degHz(523.25,d),tm,.06,b*.5,.004)});
   ch.forEach(function(f,i){h.pad("sawtooth",f,t,len,.012,(i-1.5)*5)});
   if(k===3||k===7)h.note("sine",ch[2]*4,t+b*3,.03,b*1.2,.01)}},
 calm:{he:"🌙 רגועה",en:"🌙 Calm",len:4,
  chords:M_CHORDS,
  play:function(t,ch,len,h){var beat=len/4;
   ch.forEach(function(f,i){h.pad(i?"sine":"triangle",f,t,len,.03,(i-1.5)*4)});
   h.note("sine",ch[0]/2,t,.13,beat*1.8,.02);h.note("sine",ch[0]/2,t+beat*2,.1,beat*1.8,.02);
   for(var k=0;k<8;k++)h.note("triangle",ch[M_ARP[k]]*4,t+k*beat/2,k%4?.045:.06,.7,.005);
   if(Math.random()<.5)h.note("sine",M_BELL[Math.floor(Math.random()*M_BELL.length)]*2,t+beat*3,.025,1.6,.01)}},
 // tension: A minor, F, D minor, E (with G#); slow heartbeat, a low pulse, high notes that rub
 tense:{he:"😰 מתח",en:"😰 Tension",len:4,
  chords:[[110,130.8,164.8],[87.3,110,130.8],[73.4,87.3,110],[82.4,103.8,123.5]],
  play:function(t,ch,len,h){var beat=len/4;
   ch.forEach(function(f,i){h.pad("triangle",f,t,len,.035,i*6)});
   for(var b=0;b<4;b+=2){h.note("sine",55,t+b*beat,.22,.22,.005);h.note("sine",50,t+b*beat+.24,.16,.22,.005)}// heartbeat
   for(var k=0;k<8;k++)h.note("triangle",ch[0],t+k*beat/2,.05,.18,.005);// low pulse
   h.note("sine",ch[2]*4,t+beat,.03,1.4,.02);h.note("sine",ch[2]*4*1.0595,t+beat*3,.03,1.4,.02)}},// a half step apart
 // pressure: fast (150 a minute), E minor, C, D, B; a ticking clock, a beat, short sharp notes
 press:{he:"⏱️ לחץ",en:"⏱️ Pressure",len:3.2,
  chords:[[82.4,98,123.5],[65.4,82.4,98],[73.4,92.5,110],[61.7,77.8,92.5]],
  play:function(t,ch,len,h){var beat=len/8;
   for(var k=0;k<32;k++)h.hat(t+k*beat/4,k%4?.02:.045);// the clock: 16ths
   for(var b=0;b<8;b++)h.kick(t+b*beat,.5);
   for(var j=0;j<16;j++)h.note("sawtooth",(j%2?ch[2]:ch[0])*2,t+j*beat/2,.035,.09,.003);
   h.pad("sawtooth",ch[1]*2,t,len,.012,0)}},
 // bouncy: 120 a minute, C, G, A minor, F; kick and snare, a jumping bass, a skipping melody
 bouncy:{he:"🎉 מקפיצה",en:"🎉 Bouncy",len:4,
  chords:[[130.8,164.8,196],[98,123.5,146.8],[110,130.8,164.8],[87.3,110,130.8]],
  play:function(t,ch,len,h){var beat=len/8;
   for(var b=0;b<8;b++){if(b%2===0)h.kick(t+b*beat,.6);else h.snare(t+b*beat,.22);h.hat(t+b*beat+beat/2,.03)}
   for(var j=0;j<16;j++)h.note("triangle",j%2?ch[0]:ch[0]/2,t+j*beat/2,.09,.2,.005);// bass jumps an octave
   var mel=[0,2,-1,1,2,-1,0,2,1,-1,2,1,0,-1,2,1];
   mel.forEach(function(m,j){if(m>=0)h.note("square",ch[m]*4,t+j*beat/2,.025,.16,.003)});
   ch.forEach(function(f){h.pad("sine",f*2,t,len,.018,0)})}}
};
// A 1.1 s reverb impulse: noise that dies away (made once per sample rate).
var mImp=null;
function mImpulse(a){if(mImp&&mImp.sampleRate===a.sampleRate)return mImp;var len=Math.floor(a.sampleRate*1.1),b=a.createBuffer(2,len,a.sampleRate);
 for(var ch=0;ch<2;ch++){var d=b.getChannelData(ch);for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}mImp=b;return b}
// Sound makers for one style: note, pad (a held chord note), kick, snare, hat (short noise).
var mNoise=null;
function mHelpers(a){
 if(!mNoise||mNoise.sampleRate!==a.sampleRate){mNoise=a.createBuffer(1,a.sampleRate,a.sampleRate);var d=mNoise.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 var env=function(g,t,peak,len,attack){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+(attack||.01));g.gain.exponentialRampToValueAtTime(.0001,t+len)};
 var noise=function(t,peak,len,type,freq){var n=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();n.buffer=mNoise;f.type=type;f.frequency.value=freq;env(g,t,peak,len,.002);n.connect(f);f.connect(g);g.connect(mGain);n.start(t,Math.random()*.5);n.stop(t+len+.02)};
 return{
  note:function(type,f,t,peak,len,attack){var o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;env(g,t,peak,len,attack);o.connect(g);g.connect(mGain);o.start(t);o.stop(t+len+.05)},
  pad:function(type,f,t,len,peak,det){var o=a.createOscillator(),g=a.createGain(),lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1400;o.type=type;o.frequency.value=f;o.detune.value=det||0;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+Math.min(.9,len/3));g.gain.setValueAtTime(peak,t+len-.4);g.gain.exponentialRampToValueAtTime(.0001,t+len+.4);
   o.connect(lp);lp.connect(g);g.connect(mGain);o.start(t);o.stop(t+len+.5)},
  kick:function(t,peak){var o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);env(g,t,peak,.2,.003);o.connect(g);g.connect(mGain);o.start(t);o.stop(t+.25)},
  snare:function(t,peak){noise(t,peak,.15,"bandpass",1800)},
  hat:function(t,peak){noise(t,peak,.04,"highpass",7000)}
 };
}
function musicTick(){
 var a=actx;if(!a||!mGain)return;
 var st=M_STYLES[mStyle]||M_STYLES.calm,h=mHelpers(a);
 while(mNext<a.currentTime+.6){
  var ch=st.chords[mStep%st.chords.length];st.play(mNext,ch,st.len,h,mStep);
  mNext+=st.len;mStep++;
 }
}
// change the style: saved, and heard at once if music is playing
function musicSetStyle(k){if(!M_STYLES[k])return;mStyle=k;try{localStorage.setItem("ei_mstyle",k)}catch(e){}if(mGain){musicStop();setTimeout(musicStart,450)}musicBtn()}
function musicStop(){
 if(!mGain)return;clearInterval(mTimer);mTimer=null;
 var g=mGain,a=actx;mGain=null;
 try{g.gain.cancelScheduledValues(a.currentTime);g.gain.setValueAtTime(Math.max(.0001,g.gain.value),a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.35);setTimeout(function(){try{g.disconnect();g._lp.disconnect();g._lp._lim.disconnect();g._lp._rv.disconnect();g._lp._rg.disconnect()}catch(e){}},600)}catch(e){}
}
function musicPause(why){mHold[why]=1;musicStop()}
function musicResume(why){delete mHold[why];if(!Object.keys(mHold).length)setTimeout(musicStart,300)}
function musicToggle(){musicOn=!musicOn;try{localStorage.setItem("ei_music",musicOn?"1":"0")}catch(e){}if(musicOn)musicStart();else musicStop();musicBtn()}
function musicBtn(){var sc=$("mstyles");if(sc)sc.innerHTML=Object.keys(M_STYLES).map(function(k){var x=M_STYLES[k];return'<button class="chip'+(mStyle===k?' on':'')+'" onclick="musicSetStyle(\''+k+'\')">'+tx(x.he,x.en)+'</button>'}).join("");var b=$("musicb");if(b)b.textContent=musicOn?tx("🎵 מוזיקה: פועלת","🎵 Music: on"):tx("🎵 מוזיקה: כבויה","🎵 Music: off");var r=$("musicvol");if(r){r.value=Math.round(mVol*100);$("musicvl").textContent=tx("🔊 ווליום: ","🔊 Volume: ")+Math.round(mVol*100)+"%"}}
// the volume slider in Settings (0-100); changes are heard at once, and saved
function musicSetVol(v){mVol=Math.max(0,Math.min(1,v/100));try{localStorage.setItem("ei_mvol",String(mVol))}catch(e){}
 if(mGain&&actx)mGain.gain.setTargetAtTime(mLevel(),actx.currentTime,.05);
 if(mVol>0&&!musicOn){musicOn=true;try{localStorage.setItem("ei_music","1")}catch(e){}musicStart()}
 musicBtn()}
document.addEventListener("pointerdown",function(){musicStart()},{passive:true});
document.addEventListener("keydown",function(){musicStart()});
document.addEventListener("visibilitychange",function(){if(document.hidden)musicStop();else musicStart()});

// ---- letter wheel: a click each time a letter passes the arrow, slower and slower, then a ding ----
// The strip moves with the CSS curve cubic-bezier(.12,.6,.1,1) for 3.6 s; the click times are
// found on that curve, so the sound follows the strip.
var wGain=null;
function bez(p1,p2,s){var u=1-s;return 3*u*u*s*p1+3*u*s*s*p2+s*s*s}
function wheelSound(dist,cell){
 var a=audio();if(!a)return;
 if(wGain){try{wGain.disconnect()}catch(e){}}
 wGain=a.createGain();wGain.gain.value=1;wGain.connect(a.destination);
 var t0=a.currentTime+.02,DUR=3.6,last=-1,S=400,xs=[],ys=[];
 for(var i=0;i<=S;i++){var s=i/S;xs.push(bez(.12,.1,s));ys.push(bez(.6,1,s))}
 var j=0;
 for(var k=1;k*cell<=dist;k++){
  var p=k*cell/dist;while(j<S&&ys[j]<p)j++;
  var tt=xs[j]*DUR;if(tt-last<.035)continue;last=tt;// very fast at the start: not every letter clicks
  var o=a.createOscillator(),g=a.createGain(),at=t0+tt;o.type="square";o.frequency.value=1500+Math.random()*200;
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.07,at+.003);g.gain.exponentialRampToValueAtTime(.0001,at+.03);
  o.connect(g);g.connect(wGain);o.start(at);o.stop(at+.04);
 }
 // the ding when the letter comes out (gold)
 [1046.5,1318.5,1568].forEach(function(f,i){var at=t0+DUR+.05+i*.07,o=a.createOscillator(),g=a.createGain();o.type="triangle";o.frequency.value=f;
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.12,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+.9);o.connect(g);g.connect(wGain);o.start(at);o.stop(at+1)});
}
function wheelSoundStop(){if(wGain){try{wGain.disconnect()}catch(e){}wGain=null}}
