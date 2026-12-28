// "נמצא יריב!": a VS card shown when the opponent is known (roulette, friend), on the paper
// background: the pot, the two sides with rings, a lightning bolt between them, VS, and a bar
// that fills while the game starts. vsShow(opts, done): opts = {me:{n,tro,bet,img?}, foe:{n,img,lvl?,bet}, ms}.
function vsShow(o,done){
 var old=$("vs");if(old)old.remove();
 var ms=o.ms||2800,pot=(o.me.bet||0)+(o.foe.bet||0);
 var side=function(p,cls){return'<div class="vside '+cls+'"><div class="vav">'+(p.img?'<img src="'+p.img+'" alt="">':'<b>'+esc((p.n||"?").charAt(0))+'</b>')+'</div><div class="vname">'+esc(p.n||"")+'</div>'+
  (p.lvl!==undefined?'<div class="vlvl lvl l'+p.lvl+'">'+tx(LVN[p.lvl][0],LVN[p.lvl][1])+'</div>':'<div class="vtro"><img src="img/icons/trophy.svg" alt="">'+(p.tro!==undefined?p.tro:"")+'</div>')+
  '<div class="vbet"><img src="img/icons/trophy.svg" alt="">'+(p.bet||0)+'</div></div>'};
 var w=document.createElement("div");w.id="vs";
 w.innerHTML='<svg class="vbolt" viewBox="0 0 390 844" preserveAspectRatio="none"><path d="M60 844 L150 560 L120 555 L230 300 L200 300 L330 0" fill="none" stroke="#1f1b3a" stroke-width="16" stroke-linejoin="round"/><path d="M60 844 L150 560 L120 555 L230 300 L200 300 L330 0" fill="none" stroke="#ffc83d" stroke-width="8" stroke-linejoin="round"/><path d="M60 844 L150 560 L120 555 L230 300 L200 300 L330 0" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" opacity=".8"/></svg>'+
  '<div class="vtitle">'+tx("נמצא יריב!","Opponent found!")+'</div>'+
  '<div class="vpot"><img src="img/icons/trophy.svg" alt=""><b>'+pot+'</b><small>'+(pot?tx("בקופה","in the pot"):tx("משחק ידידות","friendly game"))+'</small></div>'+
  '<div class="varena">'+side(o.foe,"foe")+'<div class="vvs">VS</div>'+side(o.me,"me")+'</div>'+
  '<div class="vgo">'+tx("המשחק מתחיל!","The game starts!")+'</div><div class="vbar"><i style="animation-duration:'+ms+'ms"></i></div>';
 document.body.appendChild(w);vsSound();
 setTimeout(function(){w.classList.add("out");setTimeout(function(){w.remove();if(done)done()},350)},ms);
}
function vsHide(){var w=$("vs");if(w)w.remove()}
// a whoosh, then a crack
function vsSound(){var a=typeof audio==="function"?audio():null;if(!a)return;var t=a.currentTime+.01,g=a.createGain();g.gain.value=.9;g.connect(a.destination);
 var o=a.createOscillator(),og=a.createGain();o.type="sawtooth";o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(900,t+.35);og.gain.setValueAtTime(.0001,t);og.gain.exponentialRampToValueAtTime(.25,t+.05);og.gain.exponentialRampToValueAtTime(.0001,t+.4);o.connect(og);og.connect(g);o.start(t);o.stop(t+.45);
 var len=Math.floor(a.sampleRate*.5),b=a.createBuffer(1,len,a.sampleRate),d=b.getChannelData(0);for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);
 var n=a.createBufferSource(),f=a.createBiquadFilter(),ng=a.createGain();n.buffer=b;f.type="highpass";f.frequency.value=1200;ng.gain.value=.6;n.connect(f);f.connect(ng);ng.connect(g);n.start(t+.38);
 var k=a.createOscillator(),kg=a.createGain();k.type="sine";k.frequency.setValueAtTime(180,t+.38);k.frequency.exponentialRampToValueAtTime(40,t+.8);kg.gain.setValueAtTime(.9,t+.38);kg.gain.exponentialRampToValueAtTime(.0001,t+.9);k.connect(kg);kg.connect(g);k.start(t+.38);k.stop(t+.95)}
