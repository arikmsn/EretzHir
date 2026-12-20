// UI helpers for the design system.
// ic(name): an <img> of one of the icons in img/icons (the cubes that replace emojis).
// Emojis anywhere in the page's text turn into those icons on their own (or go away when there is
// no icon for them), so every message, button and card shows the same picture on every device.
function ic(name,cls){return '<img class="ic '+(cls||'')+'" src="img/icons/'+name+'.svg" alt="">'}
var EMO_ICON={"🏆":"trophy","👑":"crown","💡":"hint","🛑":"freeze","🗑️":"erase","🗑":"erase","🌀":"scramble","😱":"jumpscare","🤡":"clown","🔁":"newround",
 "🐣":"beginner","⏰":"extratime","⏱️":"timer","⏱":"timer","🛒":"shop","⚙️":"settings","⚙":"settings","🎵":"music","🎶":"music","🔊":"sound","🖼️":"picture","🖼":"picture",
 "✅":"check","✓":"check","❌":"close","✗":"close","▶️":"play","▶":"play","🎓":"training","👫":"friend","🎰":"roulette","✏️":"name","✏":"name","🛠️":"settings","🛠":"settings",
 "❔":"help","❓":"help","🔄":"swap","↩️":"back","↩":"back","→":"back","🔗":"friend","🎮":"play","📜":"help","🌍":"friend","🤖":"roulette","🏁":"tournament","🌐":"language"};
var EMO_RE=/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{2B06}\u{2194}-\u{21FF}\u{2713}\u{2717}\u{203C}\u{2049}\u{2139}]\u{FE0F}?/gu;
var EMO_SKIP="#clowno,#clownx,#jumpo,.strip,#bgwheel,#nmsug,script,style,input,textarea";
function emoFix(root){
 var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),list=[],n;
 while(n=walker.nextNode()){if(EMO_RE.test(n.nodeValue)){EMO_RE.lastIndex=0;if(!(n.parentNode.closest&&n.parentNode.closest(EMO_SKIP)))list.push(n)}EMO_RE.lastIndex=0}
 list.forEach(function(t){
  var s=t.nodeValue,frag=document.createDocumentFragment(),last=0,m;EMO_RE.lastIndex=0;
  while(m=EMO_RE.exec(s)){
   var before=s.slice(last,m.index);if(before)frag.appendChild(document.createTextNode(before));
   var key=m[0],name=EMO_ICON[key]||EMO_ICON[key.replace(/\uFE0F/g,"")];
   if(name){var img=document.createElement("img");img.className="ic";img.alt="";img.src="img/icons/"+name+".svg";frag.appendChild(img)}
   last=m.index+key.length;
  }
  var rest=s.slice(last);if(rest)frag.appendChild(document.createTextNode(rest));
  // two spaces around a removed emoji become one
  t.parentNode.replaceChild(frag,t);
 });
}
(function(){
 var pending=false,queue=new Set();
 function flush(){pending=false;queue.forEach(function(r){if(r&&r.isConnected)emoFix(r)});queue.clear()}
 function run(){if(document.body)emoFix(document.body);
  new MutationObserver(function(ms){ms.forEach(function(m){
   if(m.type==="characterData"){if(m.target.parentNode)queue.add(m.target.parentNode)}
   else m.addedNodes.forEach(function(n){var r=n.nodeType===1?n:n.parentNode;if(r)queue.add(r)})});
   if(!pending){pending=true;requestAnimationFrame(flush)}
  }).observe(document.body,{childList:true,subtree:true,characterData:true})}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
})();
