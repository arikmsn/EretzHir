EN["אימון"]="Training";EN["❗ מי שיורד למינוס 50 גביעים לא יכול יותר לשחק על גביעים!"]="❗ Anyone who drops to -50 trophies can't play for trophies any more!";
var ts=0,tlet="",tans=[];
function goTrain(){ts=0;tlet="";tans=[];$("tletter").textContent="?";show("s-train");trRender()}
function trMenu(){show("s-mode")}
function trSpin(){var b=$("tsp");if(b)b.disabled=true;var prev=tlet,L;tlet="";do{L=LETTERS[Math.floor(Math.random()*LETTERS.length)]}while(L===prev);$("tletter").textContent="?";spin(L,function(){tlet=L;tans=[];trRender()},1)}
function trStep(d){ts=Math.max(0,Math.min(4,ts+d));trRender()}
function trNew(){ts=0;tlet="";tans=[];$("tletter").textContent="?";trRender();trSpin()}
function trHint(k){var m=BANK[CATS[k]].split(",").filter(function(w){return w.charAt(0)===tlet}),e=$("th"+k);if(e)e.textContent=m.length?m[Math.floor(Math.random()*m.length)]:tx("אין רמז לאות הזו","No hint for this letter")}
async function trCheck(){
 var w=CATS.map(function(c,k){return cellStr(tans[k]||"")}),r=$("tres");if(r)r.textContent="...";
 await vcheck(w,tlet);
 var ok=0,all=0;CATS.forEach(function(c,k){var ws=words(w[k]),e=$("tc"+k);if(!e)return;e.textContent="";ws.forEach(function(a){all++;var g=a.charAt(0).toUpperCase()===tlet&&okWord(c,a);var wy=whyOf(c,a,tlet);var sp=document.createElement("span");sp.textContent=(g?"✓":"✗")+(ws.length>1?" "+a:"")+(wy?" "+(wy.cls==="ai"?"🤖":wy.txt):"")+" ";sp.title=wy?wy.txt:"";sp.style.color=g?"#2e9e5b":"#d93025";e.appendChild(sp);if(g)ok++})});
 r=$("tres");if(r)r.textContent=tx(ok+" מתוך "+all+" נכונות",ok+" of "+all+" correct");
}
function trRender(){
 $("thead").textContent=tx("🎓 אימון","🎓 Training");
 if(tlet)$("tletter").textContent=tlet;
 var T=[tx("מגרילים אות","Spin for a letter"),tx("חושבים על מילים","Think of words"),tx("כותבים","Write your words"),tx("איך משחקים מהר","How to play fast"),tx("סיכום","Wrap-up")];
 var h='<p class="mut">'+tx("בלי שעון ובלי גביעים. עוברים שלב אחרי שלב.","No timer and no trophies. Go step by step.")+'</p><h3>'+tx("שלב ","Step ")+(ts+1)+tx(" מתוך 5: "," of 5: ")+T[ts]+'</h3>';
 if(ts===0){h+='<p>'+tx("לחצו על הכפתור והרולטה תבחר אות. כך מתחיל כל סיבוב במשחק האמיתי.","Press the button and the roulette picks a letter. This is how every real round starts.")+'</p><button id="tsp" onclick="trSpin()">🎰 '+tx(tlet?"הגריל שוב":"הגריל אות",tlet?"Spin again":"Spin")+'</button>'}
 else if(ts===1){h+='<p>'+tx("לכל קטגוריה חושבים על מילה שמתחילה באות ","For each category think of a word that starts with the letter ")+'<b>'+tlet+'</b>'+tx(". תקועים? לחצו על 💡 לרמז.",". Stuck? Tap 💡 for a hint.")+'</p>';CATS.forEach(function(c,k){h+='<div class="row"><label>'+c+'</label><button class="sec" onclick="trHint('+k+')">💡</button><span class="mut" id="th'+k+'"></span></div>'})}
 else if(ts===2){h+='<p>'+tx("כותבים מילה לכל קטגוריה ולוחצים על בדיקה.","Write a word for each category, then press Check.")+'</p>';CATS.forEach(function(c,k){h+='<div class="row"><label>'+c+'</label><input id="ta'+k+'" value="'+esc(tans[k]||"")+'" oninput="tans['+k+']=this.value" autocomplete="off"><b id="tc'+k+'"></b></div>'});h+='<button onclick="trCheck()">✅ '+tx("בדיקה","Check")+'</button> <span class="mut" id="tres"></span>'}
 else if(ts===3){var tp=lang==="en"?["Start with the categories that are easiest for you and leave the hard ones for last.","Think of short, simple words. You don't need an impressive one.","Keep one ready word per category for every letter (for example a country, a city and a name), so you never start from zero.","Write the first word that comes to mind. A correct common word is always better than an empty box.","If you get stuck, move on to the next category and come back later. Whoever finishes first stops everyone!"]:["מתחילים מהקטגוריות הכי קלות לכם ומשאירים לסוף את הקשות.","חושבים על מילים קצרות ופשוטות. אין צורך במילה מרשימה.","מכינים מראש מילה אחת בכל קטגוריה לכל אות (למשל ארץ, עיר ושם), כך לא מתחילים מאפס.","כותבים את המילה הראשונה שעולה בראש. מילה נכונה נפוצה תמיד טובה מתיבה ריקה.","אם נתקעתם, עוברים לקטגוריה הבאה וחוזרים אחר כך. מי שמסיים ראשון עוצר את הכולם!"];h+='<ol>'+tp.map(function(s){return'<li>'+s+'</li>'}).join("")+'</ol>'}
 else{h+='<p>'+tx("כל הכבוד! עברתם את כל השלבים עבור האות ","Well done! You finished every step for the letter ")+'<b>'+tlet+'</b>'+tx(". רוצים לנסות אות נוספת?",". Want to try another letter?")+'</p>'}
 h+='<div class="row" style="margin-top:14px">'+(ts>0?'<button class="sec" onclick="trStep(-1)">'+tx("חזרה","Back")+'</button>':'')+(ts<4?'<button onclick="trStep(1)"'+((ts===0&&!tlet)?' disabled':'')+'>'+tx("הבא","Next")+'</button>':'<button onclick="trNew()">🎰 '+tx("אות חדשה","New letter")+'</button><button class="sec" onclick="trMenu()">'+tx("חזרה לתפריט","Back to menu")+'</button>')+'</div>';
 $("tstep").innerHTML=h;
}
