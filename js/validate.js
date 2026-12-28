// vOK[cat|word]: true/false verdicts for words that are not in BANK.
// vWhy[cat|word]: {src:"ai"|"off", why} - who decided and why (for the score table).
var vWhy={};
// Game variant: "first" = the letter starts every word (normal), "last" = the letter ends it (reverse, 🔄).
// In reverse, Hebrew final forms count as their letter (ם = מ, ן = נ, ץ = צ, ך = כ, ף = פ).
var variant="first",FIN={"ך":"כ","ם":"מ","ן":"נ","ף":"פ","ץ":"צ"};
function edgeOf(w){w=String(w||"");if(variant!=="last")return w.charAt(0).toUpperCase();w=w.replace(/[^\u05D0-\u05EAA-Za-z]+$/,"");var c=w.slice(-1);return(FIN[c]||c).toUpperCase()}
function fitL(w,L){return!!w&&edgeOf(w)===(FIN[L]||L)}
// How a letter is shown: in reverse mode as its final form (מ → ם), since the word ends with it.
var FINOF={"כ":"ך","מ":"ם","נ":"ן","פ":"ף","צ":"ץ"};
function dispL(L){return variant==="last"&&FINOF[L]||L}
// A cell may hold many answers separated by commas ("דני, דקלה, דורית"); each valid one scores.
// MAXW is only a technical ceiling (size of the online message, judge calls); no one reaches it in a real round.
var MAXW=15;
function words(s){var out=[],seen={};String(s||"").split(/[,،]/).forEach(function(x){var w=nm2(x),n=nrm(w);if(w&&!seen[n]&&out.length<MAXW){seen[n]=1;out.push(w)}});return out}
function cellStr(s){return words(s).join(", ")}
// Scores one round: every valid word gets 10, or 5 when another row has the same word in that category.
function scoreAll(rows,L){var sc=[],wr=[];rows.forEach(function(row,i){sc[i]=[];wr[i]=[];CATS.forEach(function(c,k){var s=0,bad=false;words(row[k]).forEach(function(a){if(!(fitL(a,L)&&okWord(c,a))){bad=true;return}var same=rows.some(function(r2,j){return j!==i&&words(r2[k]).some(function(b){return nrm(b)===nrm(a)})});s+=same?5:10});sc[i][k]=s;wr[i][k]=bad})});return{scores:sc,wrong:wr}}
function cellHtml(c,s,L){var ws=words(s);if(!ws.length)return'<span class="mut">-</span>';return ws.map(function(a){return'<div class="w1">'+esc(a)+whyHtml(c,a,L)+'</div>'}).join("")}
function ansRows(){var h='<p class="mut hint">'+tx("💡 בונוס: אפשר לכתוב כמה תשובות שרוצים בקטגוריה, מופרדות בפסיק. כל תשובה נכונה = 10 נקודות","💡 Bonus: write as many answers as you want, separated by commas. Each correct answer = 10 points")+'</p>';CATS.forEach(function(c,k){h+='<div class="row"><label>'+c+'</label><input id="a'+k+'" autocomplete="off" enterkeyhint="'+(k<CATS.length-1?"next":"done")+'" onkeydown="ansKey(event,'+k+')"></div>'});return h}
function okWord(c,a){return BANK[c].toLowerCase().split(",").indexOf(a.toLowerCase())>-1||vOK[c+"|"+a]===true}
async function vcheck(row,L){
 // words the judge could not check before ("off") are asked again
 var todo=[];CATS.forEach(function(c,k){words(row[k]).forEach(function(a){var key=c+"|"+a;if(fitL(a,L)&&!okWord(c,a)&&(vOK[key]===undefined||(vWhy[key]&&vWhy[key].src==="off")))todo.push({c:c,a:a})})});
 if(!todo.length)return;
 // no verdict (judge down, rate limit, timeout): the word scores 0 and says so
 var unchecked=function(t){var key=t.c+"|"+t.a;vOK[key]=false;vWhy[key]={src:"off",why:""}};
 var okAll=function(){todo.forEach(unchecked)};
 if(!window.EI||!EI.judge){okAll();return}
 var box=$("mine");if(box)box.style.opacity=.5;
 try{
  var items=todo.map(function(t){return[t.c,t.a]});
  // The server takes at most 30 items per call: ask in parts, at the same time.
  var one=async function(part){var x=await EI.judge(lang,part);if(!x||!Array.isArray(x.ok)||x.ok.indexOf(null)>-1){await new Promise(function(res){setTimeout(res,1500)});var x2=await EI.judge(lang,part);if(x2&&Array.isArray(x2.ok))x=x2}
   return x&&Array.isArray(x.ok)?x:{ok:part.map(function(){return null}),why:[]}};
  var parts=[];for(var i=0;i<items.length;i+=30)parts.push(items.slice(i,i+30));
  var rs=await Promise.all(parts.map(one)),r={ok:[],why:[]};
  rs.forEach(function(x,j){parts[j].forEach(function(it,q){r.ok.push(x.ok[q]);r.why.push((x.why&&x.why[q])||"")})});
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
 if(L&&!fitL(a,L))return{cls:"bad",txt:variant==="last"?tx("לא נגמר ב-"+L,"Doesn't end with "+L):tx("לא מתחיל ב-"+L,"Doesn't start with "+L)};
 if(BANK[c].toLowerCase().split(",").indexOf(a.toLowerCase())>-1)return null;
 var w=vWhy[c+"|"+a];
 if(w&&w.src==="off")return{cls:"off",txt:tx("לא נבדק, השופט לא זמין (0 נק')","Not checked, judge unavailable (0 pts)")};
 if(vOK[c+"|"+a]===false)return{cls:"bad",txt:(w&&w.why)||tx("השופט פסל","Rejected by the judge")};
 if(!w)return null;
 if(w.src==="ai")return{cls:"ai",txt:tx("אושר ע\"י שופט AI","Approved by the AI judge")};
 return{cls:"off",txt:tx("לא נבדק","Not checked")};
}
function whyHtml(c,a,L){var w=whyOf(c,a,L);return w?'<div class="why '+w.cls+'">'+(w.cls==="ai"?"🤖 ":"")+esc(w.txt)+'</div>':""}

// Enter (or the keyboard's Next) in an answer box moves to the next box; in the last one it closes the keyboard.
function ansKey(ev,k){if(ev.key!=="Enter")return;ev.preventDefault();var n=$("a"+(k+1));if(n&&!n.disabled){n.focus();try{n.setSelectionRange(n.value.length,n.value.length)}catch(e){}}else ev.target.blur()}
