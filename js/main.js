applyLang();

// Decoration only: rows of letters across the whole page, each row sliding sideways like a
// roulette strip (rows go in opposite directions, at different speeds). No clicks, no effect on play.
(function(){
 var box=document.createElement("div");box.id="bgwheel";box.setAttribute("aria-hidden","true");
 var he="אבגדהוזחטיכלמנסעפצקרשת".split(""),h="";
 for(var r=0;r<12;r++){
  var row=he.slice(r%he.length).concat(he.slice(0,r%he.length)),cells=row.concat(row).map(function(x){return"<i>"+x+"</i>"}).join("");
  // the row holds the letters twice, and moves by half its width: the loop has no jump
  h+='<div class="brow" style="animation-duration:'+(38+(r*7)%23)+'s;animation-direction:'+(r%2?"reverse":"normal")+'">'+cells+'</div>';
 }
 box.innerHTML=h;document.body.insertBefore(box,document.body.firstChild);
})();
// iOS shows :active (the pressed look) only when the page listens to touches.
document.addEventListener("touchstart",function(){},{passive:true});

// no opening screen: the page starts on the home, the name screen, or a friend's invitation
drawStreak();goStart();if(myName&&!joinReq)welcome(function(){if(typeof dailyMaybe==="function")dailyMaybe()});
