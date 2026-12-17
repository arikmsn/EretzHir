function okWord(c,a){return BANK[c].toLowerCase().split(",").indexOf(a.toLowerCase())>-1||vOK[c+"|"+a]===true}
async function vcheck(row,L){
 var todo=[];CATS.forEach(function(c,k){var a=row[k];if(a&&a.charAt(0).toUpperCase()===L&&!okWord(c,a)&&vOK[c+"|"+a]===undefined)todo.push({c:c,a:a})});
 if(!todo.length)return;
 var okAll=function(){todo.forEach(function(t){vOK[t.c+"|"+t.a]=true})};
 var smp=null;try{smp=window.claude&&await claude.use("sample")}catch(e){smp=null}
 if(!smp){okAll();return}
 var box=$("mine");if(box)box.style.opacity=.5;
 try{
  var r=await smp.json(lang==="en"?EN_PROMPT+JSON.stringify(todo.map(function(t){return[t.c,t.a]})):"אתה שופט במשחק ארץ עיר בעברית. לכל פריט ברשימה (זוג של קטגוריה ומילה) קבע אם המילה היא תשובה אמיתית וסבירה בקטגוריה. קבל גם מילים ושמות נדירים או לא מוכרים, שמות פרטיים (גם לועזיים), ערים ויישובים קטנים, צורות רבים וכתיב חלופי. דחה רק מילים בדויות או מילים שלא שייכות לקטגוריה. הקטגוריות: ארץ=מדינה, עיר=עיר או יישוב, חי=בעל חיים, צומח=צמח או פרי או ירק או עץ או פרח, דומם=חפץ או דבר דומם, שם=שם פרטי, מקצוע=מקצוע. החזר JSON בלבד: מערך של true/false באותו אורך ובאותו סדר. הפריטים: "+JSON.stringify(todo.map(function(t){return[t.c,t.a]})));
  if(Array.isArray(r))todo.forEach(function(t,i){vOK[t.c+"|"+t.a]=r[i]!==false});else okAll();
 }catch(e){okAll()}
 if(box)box.style.opacity=1;
}
