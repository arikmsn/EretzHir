// vOK[cat|word]: true/false verdicts for words that are not in BANK.
// vWhy[cat|word]: {src:"ai"|"off", why} - who decided and why (for the score table).
var vWhy={};
function okWord(c,a){return BANK[c].toLowerCase().split(",").indexOf(a.toLowerCase())>-1||vOK[c+"|"+a]===true}
async function vcheck(row,L){
 var todo=[];CATS.forEach(function(c,k){var a=row[k];if(a&&a.charAt(0).toUpperCase()===L&&!okWord(c,a)&&vOK[c+"|"+a]===undefined)todo.push({c:c,a:a})});
 if(!todo.length)return;
 var okAll=function(){todo.forEach(function(t){var key=t.c+"|"+t.a;if(vOK[key]===undefined){vOK[key]=true;vWhy[key]={src:"off",why:""}}})};
 if(!window.EI||!EI.judge){okAll();return}
 var box=$("mine");if(box)box.style.opacity=.5;
 try{
  var r=await EI.judge(lang,todo.map(function(t){return[t.c,t.a]}));
  if(r&&Array.isArray(r.ok))todo.forEach(function(t,i){var key=t.c+"|"+t.a,v=r.ok[i];
   if(v===true||v===false){vOK[key]=v;vWhy[key]={src:"ai",why:String((r.why&&r.why[i])||"").slice(0,60)}}
   else{vOK[key]=true;vWhy[key]={src:"off",why:""}}});
  else okAll();
 }catch(e){okAll()}
 if(box)box.style.opacity=1;
}
// Why a word got the score it got: {cls:"bad"|"ai"|"off", txt} or null (word bank / empty).
function whyOf(c,a,L){
 if(!a)return null;
 if(L&&a.charAt(0).toUpperCase()!==L)return{cls:"bad",txt:tx("לא מתחיל ב-"+L,"Doesn't start with "+L)};
 if(BANK[c].toLowerCase().split(",").indexOf(a.toLowerCase())>-1)return null;
 var w=vWhy[c+"|"+a];
 if(vOK[c+"|"+a]===false)return{cls:"bad",txt:(w&&w.why)||tx("השופט פסל","Rejected by the judge")};
 if(!w)return null;
 if(w.src==="ai")return{cls:"ai",txt:tx("אושר ע\"י שופט AI","Approved by the AI judge")};
 return{cls:"off",txt:tx("לא נבדק","Not checked")};
}
function whyHtml(c,a,L){var w=whyOf(c,a,L);return w?'<div class="why '+w.cls+'">'+(w.cls==="ai"?"🤖 ":"")+esc(w.txt)+'</div>':""}
