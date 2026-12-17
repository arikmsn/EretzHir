var mode="",gr=null,room=null,myName="",pend0=null,inv0=null,curGid="",first="",myAns=null,oppAns=null,shown=false,hostGo=false;
try{myName=localStorage.getItem("ei_name")||""}catch(e){}
function nm(s){return String(s||"").replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e]/g,"").trim().slice(0,16)}
function nm2(s){return String(s||"").replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e]/g,"").trim().slice(0,30)}
function setName(n){myName=n;try{localStorage.setItem("ei_name",n)}catch(e){}if(room)room.presence({n:n}).catch(function(){})}
function nameTaken(n){if(!room)return false;var t=n.toLowerCase(),r=false;room.peers().forEach(function(p){var q=p.presence&&p.presence.n;if(!p.isMe&&q&&String(q).toLowerCase()===t)r=true});return r}
function saveName(){
 var n=nm($("nm").value);if(!n){$("nm").style.borderColor="#d93025";return}
 if(n!==myName&&nameTaken(n)){
  $("nmmsg").textContent=tx("השם "+n+" כבר תפוס. אולי תנסה:","The name "+n+" is already taken. Maybe try:");
  var box=$("nmsug");box.textContent="";
  [n.slice(0,14)+"!",n.slice(0,14)+"1",n.slice(0,13)+"22",n.slice(0,14)+"★"].filter(function(s){return !nameTaken(s)}).slice(0,3).forEach(function(s){var b=document.createElement("button");b.className="pick";b.textContent=s;b.onclick=function(){$("nm").value=s;$("nmmsg").textContent="";box.textContent=""};box.appendChild(b)});
  return}
 setName(n);show(seenIntro()?"s-mode":"s-intro")}
// "How to play" is shown once, the first time; after that the ❔ button opens the rules.
function seenIntro(){try{return localStorage.getItem("ei_intro")==="1"}catch(e){return false}}
function goStart(){show(!myName?"s-name":seenIntro()?"s-mode":"s-intro")}
function rulesOpen(){$("rulesl").innerHTML=RULES[lang].map(function(s){return"<li>"+esc(s)+"</li>"}).join("");$("rulesm").classList.remove("hide")}
function saveSet(){var n=nm($("sn").value);if(n)setName(n);$("gearm").classList.add("hide")}
function gearOpen(){$("sn").textContent=myName;$("gearm").classList.remove("hide")}
function gearGo(id){$("gearm").classList.add("hide");show(id)}
function leaveOnline(){clearInterval(ttm);if(gr){try{gr.leave()}catch(e){}gr=null}mode="";stop()}
