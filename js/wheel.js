function spin(L,cb,t){
 var P=t?"t":"",strip=$(P+"strip"),n=LETTERS.length;
 if(!strip.firstChild){var h="";for(var r=0;r<10;r++)LETTERS.forEach(function(x){h+="<i>"+x+"</i>"});strip.innerHTML=h}
 strip.style.transition="none";strip.style.transform="translateX("+(-n*64)+"px)";
 void strip.offsetWidth;
 // The strip starts at the middle of the frame (CSS left:50%), so the offset does
 // not depend on the frame width and stays right when the screen is resized.
 var x=-((7*n+LETTERS.indexOf(L))*64+32);
 strip.style.transition="transform 3.6s cubic-bezier(.12,.6,.1,1)";
 strip.style.transform="translateX("+x+"px)";
 clearTimeout(spinT);
 spinT=setTimeout(function(){if($(t?"s-train":"s-game").classList.contains("hide"))return;$(P+"letter").textContent=L;cb()},3700);
}
