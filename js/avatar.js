// Your character (Settings > change name): one of the bots, one of six more characters, or
// your own picture (camera / file, paste, link), kept in this browser as ei_av:
// "char:<id>" or a picture address. Shown on the VS card, in the game header, and to a friend.
var CHARS=[["fox","שועל","Fox"],["panda","פנדה","Panda"],["unicorn","חד-קרן","Unicorn"],["cat","חתול","Cat"],["astro","אסטרונאוט","Astronaut"],["wizard","קוסם","Wizard"]];
var AV_PX=160,avVal="";try{avVal=localStorage.getItem("ei_av")||""}catch(e){}
function avSave(v){avVal=v||"";try{if(avVal)localStorage.setItem("ei_av",avVal);else localStorage.removeItem("ei_av")}catch(e){}drawAv();if(typeof room!=="undefined"&&room)room.presence({n:myName,av:avShare()}).catch(function(){});if(typeof gr!=="undefined"&&gr)gr.presence({n:myName,av:avShare()}).catch(function(){})}
// the picture to show for a stored value (mine or a friend's)
function avImgOf(v){if(!v)return"";if(v.indexOf("char:")===0){var id=v.slice(5);if(CHARS.some(function(c){return c[0]===id}))return"img/chars/"+id+".svg";if(typeof AGENTS!=="undefined"&&AGENTS.some(function(a){return a.id===id}))return"img/agents/"+id+".svg";return""}return v}
function avImg(){return avImgOf(avVal)}
// what goes to a friend: a character id, or a small picture (never more than ~30 KB)
function avShare(){return avVal&&(avVal.indexOf("char:")===0||avVal.length<30000)?avVal:""}
function drawAv(){
 var e=$("avbox");if(!e)return;var cur=avImg();
 var tile=function(id,img,label){return'<button class="avt'+(avVal==="char:"+id?' on':'')+'" onclick="avSave(\'char:'+id+'\')" title="'+esc(label)+'"><img src="'+img+'" alt=""></button>'};
 e.innerHTML='<p class="mut avh"><b>'+tx("הדמות שלך","Your character")+'</b> · '+tx("מופיעה מול היריב ובמשחק","shown against the opponent and in the game")+'</p>'+
  '<div class="avcur">'+(cur?'<img src="'+cur+'" alt="">':'<b>'+esc((myName||"?").charAt(0))+'</b>')+'<div class="avbtns"><button class="sec" onclick="$(\'avfile\').click()">📷 '+tx("צלם / בחר תמונה","Camera / pick a picture")+'</button><button class="sec" onclick="avPaste()">📋 '+tx("הדבק תמונה","Paste a picture")+'</button><input id="avlink" placeholder="'+tx("או קישור לתמונה (https://...)","Or a picture link (https://...)")+'" onchange="avLink(this.value)">'+(avVal?'<button class="sec" onclick="avSave(\'\')">✕ '+tx("בלי דמות","No character")+'</button>':'')+'</div></div>'+
  '<input type="file" id="avfile" accept="image/*" capture="user" class="hide" onchange="if(this.files[0])avFile(this.files[0])">'+
  '<div class="avgrid">'+CHARS.map(function(c){return tile(c[0],"img/chars/"+c[0]+".svg",tx(c[1],c[2]))}).join("")+(typeof AGENTS!=="undefined"?AGENTS.map(function(a){return tile(a.id,a.img,tx(a.n,a.nEn))}).join(""):"")+'</div><p class="mut" id="avmsg"></p>';
}
function avMsg(t){var m=$("avmsg");if(m)m.textContent=t}
// a picture: square crop in the middle, AV_PX wide, JPEG
function avFile(blob){
 avMsg(tx("⏳ מכין את התמונה...","⏳ Preparing the picture..."));
 var url=URL.createObjectURL(blob),im=new Image();
 im.onload=function(){var s=Math.min(im.naturalWidth,im.naturalHeight),c=document.createElement("canvas");c.width=c.height=AV_PX;
  c.getContext("2d").drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,AV_PX,AV_PX);URL.revokeObjectURL(url);
  var q=.85,d=c.toDataURL("image/jpeg",q);while(d.length>28000&&q>.3){q-=.1;d=c.toDataURL("image/jpeg",q)}avSave(d);avMsg(tx("✅ התמונה נשמרה.","✅ The picture is saved."))};
 im.onerror=function(){URL.revokeObjectURL(url);avMsg(tx("❗ זה לא קובץ תמונה שאפשר לפתוח.","❗ That is not a picture file that can be opened."))};
 im.src=url;
}
function avLink(u){u=String(u||"").trim();if(!u)return;if(!/^(https?:\/\/|data:image\/)/i.test(u)){avMsg(tx("❗ קישור לתמונה צריך להתחיל ב-https://","❗ A picture link must start with https://"));return}
 // a link is fetched and shrunk like a file, so that it works offline and can go to a friend
 var im=new Image();im.crossOrigin="anonymous";im.onload=function(){var s=Math.min(im.naturalWidth,im.naturalHeight),c=document.createElement("canvas");c.width=c.height=AV_PX;try{c.getContext("2d").drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,AV_PX,AV_PX);var d=c.toDataURL("image/jpeg",.85);avSave(d)}catch(e){avSave(u)}avMsg(tx("✅ התמונה נשמרה.","✅ The picture is saved."))};
 im.onerror=function(){avMsg(tx("❗ לא הצלחתי לפתוח את התמונה מהקישור.","❗ Could not open the picture from the link."))};im.src=u}
async function avPaste(){
 try{if(!navigator.clipboard||!navigator.clipboard.read)throw new Error("no read");var items=await navigator.clipboard.read();
  for(var i=0;i<items.length;i++){var img=items[i].types.filter(function(t){return t.indexOf("image/")===0})[0];if(img){avFile(await items[i].getType(img));return}
   if(items[i].types.indexOf("text/plain")>-1){var t=await(await items[i].getType("text/plain")).text();if(/^(https?:|data:image\/)/i.test(t.trim())){avLink(t.trim());return}}}
  avMsg(tx("❗ לא מצאתי תמונה בהעתקה.","❗ No picture in the clipboard."))
 }catch(e){avMsg(tx("❗ הדפדפן לא נתן לקרוא את ההעתקה. נסו Ctrl+V, או צלמו / בחרו מהמכשיר.","❗ The browser did not allow reading the clipboard. Try Ctrl+V, or the camera / device."))}
}
document.addEventListener("paste",function(ev){if(curScreen!=="s-name")return;var it=ev.clipboardData&&ev.clipboardData.items;if(!it)return;for(var i=0;i<it.length;i++){if(it[i].type.indexOf("image/")===0){ev.preventDefault();avFile(it[i].getAsFile());return}}});
// the game header: your character beside your name
function drawMyAv(){var e=$("myav");if(!e)return;var u=avImg();e.innerHTML=u?'<img src="'+u+'" alt="">':"";e.classList.toggle("hide",!u)}
