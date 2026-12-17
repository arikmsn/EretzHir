(async function(){
 try{room=(window.claude&&await claude.use("room"))||null}catch(e){room=null}
 if(room){
  room.presence({n:myName}).catch(function(){});
  room.onPeers(drawOn,function(){});
  room.on("inv",onInv,function(){});
  room.on("acc",function(m){var d=m.data||{};if(m.isMe||!pend0||d.gid!==pend0.gid||d.to!==myName)return;var o=pend0;pend0=null;begin(o.gid,nm(d.from)||o.to,true,o.bet)},function(){});
  room.on("dec",function(m){var d=m.data||{};if(m.isMe||!pend0||d.gid!==pend0.gid||d.to!==myName)return;$("ost").textContent=(nm(d.from)||pend0.to)+" דחה את ההזמנה.";pend0=null},function(){});
 }
 drawOn();
})();
function drawOn(){
 if(!$("oconn"))return;
 if(!room){$("oconn").textContent="אונליין לא זמין בדף הזה כרגע. הוא עובד רק לשחקנים שהוזמנו לדף כתורמים ופתחו אותו עכשיו.";return}
 var box=$("ochips");box.textContent="";var c=0;
 room.peers().forEach(function(p){var n=p.presence&&p.presence.n;if(!n||p.isMe)return;c++;var b=document.createElement("button");b.className="pick";b.textContent=String(n).slice(0,16);b.onclick=function(){$("oname").value=this.textContent};box.appendChild(b)});
 $("oconn").textContent=c?"מחוברים עכשיו (לחצו על שם כדי לבחור):":"אין עכשיו שחקנים אחרים מחוברים. בקשו מחבר לפתוח את הדף ולהיכנס לאונליין.";
}
function goOnline(){show("s-online");$("obet").value=0;$("omy").textContent=myName;$("ost").textContent="";drawOn()}
function sendInv(){
 var t=nm($("oname").value).toLowerCase(),st=$("ost");
 if(!room){st.textContent="אונליין לא זמין כרגע.";return}
 if(!t){st.textContent="כתבו את שם החבר.";return}
 var f=null;room.peers().forEach(function(p){var n=p.presence&&p.presence.n;if(!p.isMe&&n&&String(n).toLowerCase()===t)f=String(n)});
 if(!f){st.textContent="לא מצאתי שחקן מחובר בשם הזה.";return}
 var gid="g"+Math.random().toString(36).slice(2,9);
 var bet=Math.max(0,Math.min(tro+50,parseInt($("obet").value)||0));pend0={gid:gid,to:f,bet:bet};
 room.emit("inv",{gid:gid,from:myName,to:f,bet:bet,lg:lang}).catch(function(){st.textContent="לא הצלחתי לשלוח הזמנה."});
 st.textContent="נשלחה הזמנה ל"+f+". ממתין לאישור...";
}
function onInv(m){var d=m.data||{};if(m.isMe||d.to!==myName||typeof d.gid!=="string"||!/^g[a-z0-9]{3,12}$/.test(d.gid))return;var bt=Math.max(0,Math.min(1e6,parseInt(d.bet)||0)),sh=tro+50<bt;if((d.lg||"he")!==lang){if(room)room.emit("dec",{gid:d.gid,from:myName,to:nm(d.from)}).catch(function(){});return}inv0={gid:d.gid,from:nm(d.from)||tx("שחקן","Player"),bet:bt};$("invt").textContent=tx(inv0.from+" מזמין אותך למשחק ארץ עיר. הימור: "+bt+" 🏆"+(sh?" (אין לך מספיק גביעים)":""),inv0.from+" invites you to play Categories. Bet: "+bt+" 🏆"+(sh?" (not enough trophies)":""));$("invy").disabled=sh;$("invm").classList.remove("hide")}
function invYes(){var d=inv0;$("invm").classList.add("hide");if(!d||!room)return;room.emit("acc",{gid:d.gid,from:myName,to:d.from}).catch(function(){});begin(d.gid,d.from,false,d.bet)}
function invNo(){$("invm").classList.add("hide");if(inv0&&room)room.emit("dec",{gid:inv0.gid,from:myName,to:inv0.from}).catch(function(){});inv0=null}
