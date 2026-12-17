function spin(L,cb,t){
 var P=t?"t":"",strip=$(P+"strip"),n=LETTERS.length,W=$(P+"wheel").clientWidth||360;
 if(!strip.firstChild){var h="";for(var r=0;r<10;r++)LETTERS.forEach(function(x){h+="<i>"+x+"</i>"});strip.innerHTML=h}
 strip.style.transition="none";strip.style.transform="translateX(0px)";
 void strip.offsetWidth;
 var x=-((7*n+LETTERS.indexOf(L))*64+32-W/2);
 strip.style.transition="transform 3.6s cubic-bezier(.12,.6,.1,1)";
 strip.style.transform="translateX("+x+"px)";
 clearTimeout(spinT);
 spinT=setTimeout(function(){if($(t?"s-train":"s-game").classList.contains("hide"))return;$(P+"letter").textContent=L;cb()},3700);
}
