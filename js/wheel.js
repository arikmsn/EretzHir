function spin(L,cb,t){
 var P=t?"t":"",strip=$(P+"strip"),n=LETTERS.length;
 var le0=$(P+"letter");if(le0)le0.classList.remove("reveal");// no gold light while the wheel turns
 // the strip is rebuilt when the mode changes (reverse shows final letters)
 var key=variant+lang;if(!strip.firstChild||strip.dataset.k!==key){var h="";for(var r=0;r<10;r++)LETTERS.forEach(function(x){h+="<i>"+(t?x:dispL(x))+"</i>"});strip.innerHTML=h;strip.dataset.k=key}
 strip.style.transition="none";strip.style.transform="translateX("+(-n*64)+"px)";
 void strip.offsetWidth;
 // The strip starts at the middle of the frame (CSS left:50%), so the offset does
 // not depend on the frame width and stays right when the screen is resized.
 var x=-((7*n+LETTERS.indexOf(L))*64+32);
 strip.style.transition="transform 3.6s cubic-bezier(.12,.6,.1,1)";
 if(typeof wheelSound==="function")wheelSound(Math.abs(x+n*64),64);// roulette clicks that follow the strip
 strip.style.transform="translateX("+x+"px)";
 clearTimeout(spinT);
 spinT=setTimeout(function(){if($(t?"s-train":"s-game").classList.contains("hide"))return;var le=$(P+"letter");le.textContent=t?L:dispL(L);le.classList.remove("reveal");void le.offsetWidth;le.classList.add("reveal");cb()},3700);
}
