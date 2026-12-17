// vOK[cat|word]: true/false verdicts for words that are not in BANK.
// vWhy[cat|word]: {src:"ai"|"off", why} - who decided and why (for the score table).
var vWhy={};
// A cell may hold up to 3 answers separated by commas ("דני, דקלה"); each valid one scores.
function words(s){var out=[],seen={};String(s||"").split(/[,،]/).forEach(function(x){var w=nm2(x),n=nrm(w);if(w&&!seen[n]&&out.length<3){seen[n]=1;out.push(w)}});return out}
function cellStr(s){return words(s).join(", ")}
// Scores one round: every valid word gets 10, or 5 when another row has the same word in that category.
function scoreAll(rows,L){var sc=[],wr=[];rows.forEach(function(row,i){sc[i]=[];wr[i]=[];CATS.forEach(function(c,k){var s=0,bad=false;words(row[k]).forEach(function(a){if(!(a.charAt(0).toUpperCase()===L&&okWord(c,a))){bad=true;return}var same=rows.some(function(r2,j){return j!==i&&words(r2[k]).some(function(b){return nrm(b)===nrm(a)})});s+=same?5:10});sc[i][k]=s;wr[i][k]=bad})});return{scores:sc,wrong:wr}}
function cellHtml(c,s,L){var ws=words(s);if(!ws.length)return'<span class="mut">-</span>';return ws.map(function(a){return'<div class="w1">'+esc(a)+whyHtml(c,a,L)+'</div>'}).join("")}
function ansRows(){var h='<p class="mut hint">'+tx("💡 בונוס: אפשר לכתוב עד 3 תשובות בקטגוריה, מופרדות בפסיק","💡 Bonus: up to 3 answers per category, separated by commas")+'</p>';CATS.forEach(function(c,k){h+='<div class="row"><label>'+c+'</label><input id="a'+k+'" autocomplete="off"></div>'});return h}
function okWord(c,a){return BANK[c].toLowerCase().split(",").indexOf(a.toLowerCase())>-1||vOK[c+"|"+a]===true}
async function vcheck(row,L){
 // words the judge could not check before ("off") are asked again
 var todo=[];CATS.forEach(function(c,k){words(row[k]).forEach(function(a){var key=c+"|"+a;if(a.charAt(0).toUpperCase()===L&&!okWord(c,a)&&(vOK[key]===undefined||(vWhy[key]&&vWhy[key].src==="off")))todo.push({c:c,a:a})})});
 if(!todo.length)return;
 // no verdict (judge down, rate limit, timeout): the word scores 0 and says so
 var unchecked=function(t){var key=t.c+"|"+t.a;vOK[key]=false;vWhy[key]={src:"off",why:""}};
 var okAll=function(){todo.forEach(unchecked)};
 if(!window.EI||!EI.judge){okAll();return}
 var box=$("mine");if(box)box.style.opacity=.5;
 try{
  var items=todo.map(function(t){return[t.c,t.a]});
  var r=await EI.judge(lang,items);
  if(!r||!Array.isArray(r.ok)||r.ok.indexOf(null)>-1){await new Promise(function(res){setTimeout(res,1500)});var r2=await EI.judge(lang,items);if(r2&&Array.isArray(r2.ok))r=r2}
  if(r&&Array.isArray(r.ok))todo.forEach(function(t,i){var key=t.c+"|"+t.a,v=r.ok[i];
   if(v===true||v===false){vOK[key]=v;vWhy[key]={src:"ai",why:String((r.why&&r.why[i])||"").slice(0,60)}}
   else unchecked(t)});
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
 if(w&&w.src==="off")return{cls:"off",txt:tx("לא נבדק, השופט לא זמין (0 נק')","Not checked, judge unavailable (0 pts)")};
 if(vOK[c+"|"+a]===false)return{cls:"bad",txt:(w&&w.why)||tx("השופט פסל","Rejected by the judge")};
 if(!w)return null;
 if(w.src==="ai")return{cls:"ai",txt:tx("אושר ע\"י שופט AI","Approved by the AI judge")};
 return{cls:"off",txt:tx("לא נבדק","Not checked")};
}
function whyHtml(c,a,L){var w=whyOf(c,a,L);return w?'<div class="why '+w.cls+'">'+(w.cls==="ai"?"🤖 ":"")+esc(w.txt)+'</div>':""}
