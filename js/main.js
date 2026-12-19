applyLang();

// Decoration only: two big rings of letters turn slowly behind the game (no clicks, no effect on play).
(function(){
 var box=document.createElement("div");box.id="bgwheel";box.setAttribute("aria-hidden","true");
 var ring=function(cls,letters,r){var h='<div class="ring '+cls+'">';letters.forEach(function(x,i){h+='<span style="transform:rotate('+(i*360/letters.length)+'deg) translateY(-'+r+'vmax)">'+x+'</span>'});return h+'</div>'};
 var he="אבגדהוזחטיכלמנסעפצקרשת".split("");
 box.innerHTML=ring("r1",he.concat(he),46)+ring("r2",he,30);
 document.body.insertBefore(box,document.body.firstChild);
})();
// iOS shows :active (the pressed look) only when the page listens to touches.
document.addEventListener("touchstart",function(){},{passive:true});
