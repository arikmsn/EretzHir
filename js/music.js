// Sound: calm background music, and the letter wheel's roulette clicks.
// Everything is made with Web Audio (no sound files). audio() is in tour.js.
//
// Calm music: soft pad chords that change every 4 s, with a few quiet bell notes on top.
// It starts at the first tap (browsers allow sound only after one), can be turned off in
// Settings (saved), and stops while the page is hidden. Other sounds can pause it for a time:
// musicPause("tense") in the tournament's last 10 seconds, musicPause("jump") for a jumpscare;
// musicResume() with the same name brings it back when nothing else holds it.
EN["🎵 מוזיקה: פועלת"]="🎵 Music: on";EN["🎵 מוזיקה: כבויה"]="🎵 Music: off";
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
 var lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.value=4200;
 // a limiter: loud, but never breaks up at full volume
 var lim=a.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=4;lim.ratio.value=20;lim.attack.value=.003;lim.release.value=.25;
 mGain.connect(lp);lp.connect(lim);lim.connect(a.destination);mGain._lp=lp;lp._lim=lim;
 mNext=a.currentTime+.05;mStep=0;
 mTimer=setInterval(musicTick,250);musicTick();
}
// Schedule the next chord a little before it is due. Each chord (4 s) has: a soft pad, a bass
// note on beats 1 and 3, and a clear plucked melody that walks up and down the chord in eighths.
var M_ARP=[0,1,2,3,2,1,2,3];
function musicTick(){
 var a=actx;if(!a||!mGain)return;
 var note=function(type,f,t,peak,len,attack){var o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+(attack||.01));g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g);g.connect(mGain);o.start(t);o.stop(t+len+.05)};
 while(mNext<a.currentTime+.6){
  var t=mNext,ch=M_CHORDS[mStep%M_CHORDS.length],beat=M_CHORD_S/4;
  // pad
  ch.forEach(function(f,i){var o=a.createOscillator(),g=a.createGain();o.type=i?"sine":"triangle";o.frequency.value=f;o.detune.value=(i-1.5)*4;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.03,t+.9);g.gain.setValueAtTime(.03,t+M_CHORD_S-.6);g.gain.exponentialRampToValueAtTime(.0001,t+M_CHORD_S+.5);
   o.connect(g);g.connect(mGain);o.start(t);o.stop(t+M_CHORD_S+.6)});
  // bass: the chord's root, an octave lower, on beats 1 and 3
  note("sine",ch[0]/2,t,.13,beat*1.8,.02);note("sine",ch[0]/2,t+beat*2,.1,beat*1.8,.02);
  // melody: the chord's notes two octaves up, plucked, eight notes per chord
  for(var k=0;k<8;k++)note("triangle",ch[M_ARP[k]]*4,t+k*beat/2,k%4?.045:.06,.7,.005);
  // now and then a soft bell on top
  if(Math.random()<.5)note("sine",M_BELL[Math.floor(Math.random()*M_BELL.length)]*2,t+beat*3,.025,1.6,.01);
  mNext+=M_CHORD_S;mStep++;
 }
}
function musicStop(){
 if(!mGain)return;clearInterval(mTimer);mTimer=null;
 var g=mGain,a=actx;mGain=null;
 try{g.gain.cancelScheduledValues(a.currentTime);g.gain.setValueAtTime(Math.max(.0001,g.gain.value),a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.35);setTimeout(function(){try{g.disconnect();g._lp.disconnect();g._lp._lim.disconnect()}catch(e){}},600)}catch(e){}
}
function musicPause(why){mHold[why]=1;musicStop()}
function musicResume(why){delete mHold[why];if(!Object.keys(mHold).length)setTimeout(musicStart,300)}
function musicToggle(){musicOn=!musicOn;try{localStorage.setItem("ei_music",musicOn?"1":"0")}catch(e){}if(musicOn)musicStart();else musicStop();musicBtn()}
function musicBtn(){var b=$("musicb");if(b)b.textContent=musicOn?tx("🎵 מוזיקה: פועלת","🎵 Music: on"):tx("🎵 מוזיקה: כבויה","🎵 Music: off");var r=$("musicvol");if(r){r.value=Math.round(mVol*100);$("musicvl").textContent=tx("🔊 ווליום: ","🔊 Volume: ")+Math.round(mVol*100)+"%"}}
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
