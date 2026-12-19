// Your own background picture (Settings > 🖼️). Get a picture by pasting one you copied
// (📋 button or Ctrl+V), by picking a file, or by pasting its link; then choose where it shows:
// the opening screen, the game choice screen, or the game (game, score and tournament results).
// Pictures are kept in this browser (localStorage) as a smaller JPEG; links are kept as links.
EN["🖼️ החלפת תמונת רקע"]="🖼️ Change background picture";
var BG_PLACES=[["open","מסך פתיחה","Opening screen"],["mode","בחירת משחק","Game choice"],["game","משחק","Game"]];
var bgNew="",bgNewAr=0,bgSel={},BG_MAX=1600,bgArs={};
function bgGet(p){try{return localStorage.getItem("ei_bg_"+p)||""}catch(e){return""}}
function bgPlace(id){return id==="s-open"?"open":id==="s-mode"?"mode":["s-game","s-score","s-tres"].indexOf(id)>-1?"game":""}
function bgCss(u){return'url("'+String(u).replace(/["\\\n\r]/g,encodeURIComponent)+'")'}
// Called on every screen change (see show() in game.js).
function bgApply(id){
 var p=bgPlace(id),u=p&&p!=="open"?bgGet(p):"";
 document.body.classList.toggle("ubg",!!u);
 if(u)document.body.style.setProperty("--ubg",bgCss(u));
 var w=$("bgwheel");if(w)w.classList.toggle("rot",!!u&&bgTurn(p,u,id));
 var o=$("s-open"),uo=bgGet("open");
 if(o){o.classList.toggle("ubg",!!uo);if(uo)o.style.setProperty("--obg",bgCss(uo));o.classList.toggle("rot",!!uo&&bgTurn("open",uo,id))}
}
// Turn the picture when its shape (wide / tall) is not the screen's shape.
// The shape is saved with the picture; for a picture saved before that, it is read once.
function bgTurn(p,u,id){
 var ar=parseFloat(localStorage.getItem("ei_bg_"+p+"_ar"))||bgArs[u];
 if(!ar){if(bgArs[u]!==0){bgArs[u]=0;var im=new Image();im.onload=function(){bgArs[u]=im.naturalWidth/im.naturalHeight;bgApply(curScreen)};im.src=u}return false}
 return(ar>1)!==(innerWidth>innerHeight);
}
addEventListener("resize",function(){bgApply(curScreen)});

// ---- the window ----
function bgOpen(){bgNew="";bgSel={};$("bgm").classList.remove("hide");drawBg()}
function bgClose(){$("bgm").classList.add("hide")}
function drawBg(msg){
 var has=BG_PLACES.filter(function(p){return bgGet(p[0])}).map(function(p){return tx(p[1],p[2])});
 var any=BG_PLACES.some(function(p){return bgSel[p[0]]});
 $("bgv").innerHTML='<h2>🖼️ '+tx("החלפת תמונת רקע","Change background picture")+'</h2>'+
  '<p class="mut">'+tx("1. העתיקו תמונה מהאינטרנט (לחיצה ארוכה או קליק ימני על התמונה, ואז \"העתקת תמונה\") והדביקו כאן. אפשר גם לבחור תמונה מהמכשיר או להדביק קישור.","1. Copy a picture from the web (long-press or right-click it, then \"Copy image\") and paste it here. You can also pick a file or paste a link.")+'</p>'+
  '<div class="row" style="flex-wrap:wrap"><button class="big" onclick="bgPaste()">📋 '+tx("הדבקת התמונה שהעתקתי","Paste the copied picture")+'</button><button class="big sec" onclick="$(\'bgfile\').click()">📁 '+tx("בחירה מהמכשיר","Pick from device")+'</button></div>'+
  '<input id="bglink" placeholder="'+tx("או הדביקו כאן קישור לתמונה (https://...)","Or paste a picture link here (https://...)")+'" onchange="bgLink(this.value)" style="margin-top:8px">'+
  '<input type="file" id="bgfile" accept="image/*" class="hide" onchange="if(this.files[0])bgFile(this.files[0])">'+
  (bgNew?'<div class="bgprev" id="bgprev"></div>':'')+
  '<p style="margin-top:12px"><b>'+tx("2. איפה לשים את התמונה?","2. Where should it show?")+'</b></p><div class="chips">'+
  (function(){var all=BG_PLACES.every(function(p){return bgSel[p[0]]});return'<button class="chip'+(all?' on':'')+'" onclick="bgAll()">'+(all?'✓ ':'')+'✨ '+tx("הכל","All")+'</button>'})()+
  BG_PLACES.map(function(p){return'<button class="chip'+(bgSel[p[0]]?' on':'')+'" onclick="bgToggle(\''+p[0]+'\')">'+(bgSel[p[0]]?'✓ ':'')+tx(p[1],p[2])+'</button>'}).join("")+'</div>'+
  '<p class="mut" id="bgmsg">'+(msg||"")+'</p>'+
  '<button class="big" onclick="bgSave()"'+(bgNew&&any?'':' disabled')+'>✅ '+tx("שמירה","Save")+'</button>'+
  '<div class="row" style="margin-top:8px"><button class="big sec" onclick="bgReset()"'+(any?'':' disabled')+'>↩️ '+tx("רקע רגיל במקומות שבחרתי","Normal background in the chosen places")+'</button></div>'+
  (has.length?'<p class="mut" style="margin-top:8px">'+tx("יש תמונה שלך ב: ","Your picture is on: ")+has.join(", ")+'</p>':'')+
  '<button class="big" style="margin-top:8px;background:var(--mut)" onclick="bgClose()">'+tx("סגור","Close")+'</button>';
 var pv=$("bgprev");if(pv)pv.style.backgroundImage=bgCss(bgNew);// set here: the picture's address may hold quotes
}
function bgToggle(p){bgSel[p]=!bgSel[p];drawBg()}
// "All": choose the three places at once (or none, if all three are already chosen)
function bgAll(){var all=BG_PLACES.every(function(p){return bgSel[p[0]]});BG_PLACES.forEach(function(p){bgSel[p[0]]=!all});drawBg()}

// ---- getting the picture ----
async function bgPaste(){
 try{
  if(!navigator.clipboard||!navigator.clipboard.read)throw new Error("no read");
  var items=await navigator.clipboard.read();
  for(var i=0;i<items.length;i++){
   var img=items[i].types.filter(function(t){return t.indexOf("image/")===0})[0];
   if(img){bgFile(await items[i].getType(img));return}
   if(items[i].types.indexOf("text/plain")>-1){var t=await(await items[i].getType("text/plain")).text();if(/^(https?:|data:image\/)/i.test(t.trim())){bgLink(t.trim());return}}
  }
  drawBg(tx("❗ לא מצאתי תמונה בהעתקה. העתיקו תמונה ונסו שוב.","❗ No picture in the clipboard. Copy a picture and try again."));
 }catch(e){drawBg(tx("❗ הדפדפן לא נתן לקרוא את ההעתקה. נסו Ctrl+V (במחשב), או שמרו את התמונה ובחרו אותה מהמכשיר.","❗ The browser did not allow reading the clipboard. Try Ctrl+V (computer), or save the picture and pick it from the device."))}
}
// Ctrl+V while the window is open
document.addEventListener("paste",function(e){
 if($("bgm").classList.contains("hide"))return;
 var d=e.clipboardData;if(!d)return;
 var f=Array.prototype.filter.call(d.files||[],function(x){return/^image\//.test(x.type)})[0];
 if(f){e.preventDefault();bgFile(f);return}
 var t=(d.getData("text")||"").trim();
 if(/^(https?:|data:image\/)/i.test(t)&&document.activeElement!==$("bglink")){e.preventDefault();bgLink(t)}
});
// A file or a pasted picture: made smaller (longest side BG_MAX) and kept as JPEG.
function bgFile(blob){
 drawBg(tx("⏳ מכין את התמונה...","⏳ Preparing the picture..."));
 var url=URL.createObjectURL(blob),im=new Image();
 im.onload=function(){
  var k=Math.min(1,BG_MAX/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");
  c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
  c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
  var q=.82,d=c.toDataURL("image/jpeg",q);while(d.length>900000&&q>.4){q-=.12;d=c.toDataURL("image/jpeg",q)}
  bgNew=d;bgNewAr=c.width/c.height;drawBg(tx("✅ התמונה מוכנה. עכשיו בחרו איפה לשים אותה.","✅ The picture is ready. Now choose where it shows."));
 };
 im.onerror=function(){URL.revokeObjectURL(url);drawBg(tx("❗ זה לא קובץ תמונה שאפשר לפתוח.","❗ That is not a picture file that can be opened."))};
 im.src=url;
}
// A link: kept as a link, after checking that the picture loads.
function bgLink(u){
 u=String(u||"").trim();if(!u)return;
 if(!/^(https?:\/\/|data:image\/)/i.test(u)){drawBg(tx("❗ קישור לתמונה צריך להתחיל ב-https://","❗ A picture link must start with https://"));return}
 var im=new Image();
 im.onload=function(){bgNew=u;bgNewAr=im.naturalWidth/im.naturalHeight;drawBg(tx("✅ התמונה מוכנה. עכשיו בחרו איפה לשים אותה.","✅ The picture is ready. Now choose where it shows."))};
 im.onerror=function(){drawBg(tx("❗ לא הצלחתי לפתוח את התמונה מהקישור. נסו להעתיק את התמונה עצמה.","❗ Could not open the picture from that link. Try copying the picture itself."))};
 im.src=u;
}

// ---- saving ----
function bgSave(){
 if(!bgNew)return;var done=[];
 try{BG_PLACES.forEach(function(p){if(bgSel[p[0]]){localStorage.setItem("ei_bg_"+p[0],bgNew);localStorage.setItem("ei_bg_"+p[0]+"_ar",String(bgNewAr||""));done.push(tx(p[1],p[2]))}})}
 catch(e){drawBg(tx("❗ אין מספיק מקום לשמור את התמונה. נסו תמונה קטנה יותר.","❗ Not enough space to save the picture. Try a smaller one."));return}
 bgApply(curScreen);bgNew="";bgSel={};
 drawBg(tx("✅ נשמר: ","✅ Saved: ")+done.join(", "));
}
function bgReset(){
 var done=[];BG_PLACES.forEach(function(p){if(bgSel[p[0]]){try{localStorage.removeItem("ei_bg_"+p[0]);localStorage.removeItem("ei_bg_"+p[0]+"_ar")}catch(e){}done.push(tx(p[1],p[2]))}});
 bgApply(curScreen);bgSel={};drawBg(tx("↩️ רקע רגיל ב: ","↩️ Normal background on: ")+done.join(", "));
}
bgApply("s-open");
