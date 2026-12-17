function okWord(c,a){return BANK[c].toLowerCase().split(",").indexOf(a.toLowerCase())>-1||vOK[c+"|"+a]===true}
async function vcheck(row,L){
 var todo=[];CATS.forEach(function(c,k){var a=row[k];if(a&&a.charAt(0).toUpperCase()===L&&!okWord(c,a)&&vOK[c+"|"+a]===undefined)todo.push({c:c,a:a})});
 if(!todo.length)return;
 var okAll=function(){todo.forEach(function(t){vOK[t.c+"|"+t.a]=true})};
 if(!window.EI||!EI.judge){okAll();return}
 var box=$("mine");if(box)box.style.opacity=.5;
 try{
  var r=await EI.judge(lang,todo.map(function(t){return[t.c,t.a]}));
  if(Array.isArray(r))todo.forEach(function(t,i){vOK[t.c+"|"+t.a]=r[i]!==false});else okAll();
 }catch(e){okAll()}
 if(box)box.style.opacity=1;
}
