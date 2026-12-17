EN["תחרויות"]="Tournaments";EN["🎮 בחירת סוג משחק"]="🎮 Game type";
var TB=[["🐌","חילזון","Snail",.65],["🐢","צב","Turtle",.55],["🐻","דובי","Teddy",.45],["🐸","צפרדע","Froggy",.4],["🦊","שועל","Fox",.3],["🐬","דולפין","Dolphin",.25],["🦉","ינשוף","Owl",.18],["🐯","נמר","Tiger",.14],["🦅","נשר","Eagle",.1],["🤖","רובוט","Robo",.06],["🚀","טיל","Rocket",.04],["🧠","מוח","Brain",.02]],TD=[120,80,50,30],TF=[5,10,15,20],TC=["#2e9e5b","#2b7de0","#e0662b","#d93025"],ttm=null,T=null;
function goTour(){
 mode="";show("s-tour");
 $("tourh").textContent=tx("🏆 תחרויות","🏆 Tournaments");
 $("tourp").textContent=tx("בחרו תחרות. בכל תחרות 5 סיבובים עם זמן קבוע שאי אפשר לשנות, ואין כפתור סיימתי: הסיבוב נגמר כשהזמן נגמר.","Pick a tournament. Each has 5 rounds with a fixed time that can't be changed, and there's no I'm done button: the round ends when time runs out.");
 $("tlist").innerHTML=TD.map(function(s,i){var f=TF[i],no=tro+50<f;return'<button class="mode" style="width:100%;margin:6px 0;background:'+TC[i]+'"'+(no?' disabled':'')+' onclick="tourStart('+s+')">⏱️ '+s+' '+tx("שניות","seconds")+' · 🏆 '+f+'</button>'}).join("")+'<p class="mut">'+tx("הכניסה עולה גביעים: מקום ראשון מקבל פי 3, שני פי 2, ושלישי מקבל את הכניסה בחזרה. כל שהסיבוב קצר יותר, הבוטים טובים ומהירים יותר.","Entry costs trophies: 1st place gets 3x, 2nd gets 2x, and 3rd gets the entry back. The shorter the round, the better and faster the bots.")+'</p>';
}
function tourStart(dur){var fee=TF[TD.indexOf(dur)];if(tro+50<fee)return;addTro(-fee);
 var pool=TB.slice().sort(function(){return Math.random()-.5}).slice(0,7);
 T={dur:dur,fee:fee,round:0,rounds:5,P:[{e:"🙂",n:myName||tx("אני","Me"),me:1,tot:0,rt:0,miss:0}].concat(pool.map(function(b){return{e:b[0],n:tx(b[1],b[2]),tot:0,rt:0,miss:Math.min(.9,Math.max(.02,b[3]*(.25+.75*dur/120)))}}))};
 mode="tour";tourNext();
}
function tourNext(){
 if(!T||T.round>=T.rounds)return;
 T.round++;
 var L;do{L=LETTERS[Math.floor(Math.random()*LETTERS.length)]}while(L===lastL);lastL=L;T.L=L;
 T.ans=T.P.map(function(p,i){return i?CATS.map(function(c){if(Math.random()<p.miss)return"";var m=BANK[c].split(",").filter(function(w){return w.charAt(0)===L});return m.length?m[Math.floor(Math.random()*m.length)]:""}):[]});
 $("letter").textContent="?";$("rnd").textContent=T.round+"/"+T.rounds;$("myname").textContent=myName;
 var h="";CATS.forEach(function(c,k){h+='<div class="row"><label>'+c+'</label><input id="a'+k+'" autocomplete="off"></div>'});$("mine").innerHTML=h;
 $("bots").innerHTML=T.P.slice(1).map(function(p){return'<div class="card"><b>'+p.e+' '+esc(p.n)+'</b><div class="mut">'+tx("כותב...","Writing...")+'</div></div>'}).join("");
 mode="tour";over=true;clearInterval(tm);clearInterval(ttm);$("clock").style.color="";$("clock").textContent=T.dur;
 show("s-game");window.scrollTo(0,0);
 spin(L,function(){var left=T.dur;$("clock").textContent=left;ttm=setInterval(function(){left--;$("clock").textContent=left;$("clock").style.color=left<=10?"#d93025":"";if(left<=0){clearInterval(ttm);tourEnd()}},1000)});
}
async function tourEnd(){
 if(mode!=="tour")return;
 document.querySelectorAll("#mine input").forEach(function(i){i.disabled=true});
 var L=T.L,mine=CATS.map(function(c,k){return nm2($("a"+k).value)});
 await vcheck(mine,L);
 if(mode!=="tour")return;
 T.ans[0]=mine;
 var pts=T.P.map(function(){return CATS.map(function(){return 0})}),bad=CATS.map(function(){return false});
 CATS.forEach(function(c,k){T.P.forEach(function(p,i){var a=T.ans[i][k];if(!a)return;if(!(a.charAt(0).toUpperCase()===L&&okWord(c,a))){if(i===0)bad[k]=true;return}pts[i][k]=T.P.some(function(q,j){return j!==i&&nrm(T.ans[j][k])===nrm(a)})?5:10})});
 T.P.forEach(function(p,i){p.rt=pts[i].reduce(function(a,b){return a+b},0);p.tot+=p.rt});
 $("clock").style.color="";
 tourShow(pts[0],bad);
}
function tourShow(mp,bad){
 var last=T.round>=T.rounds,S=T.P.map(function(p){return{p:p}}).sort(function(a,b){return b.p.tot-a.p.tot||b.p.rt-a.p.rt});
 var h="<tr><th>#</th><th>"+tx("שחקן","Player")+"</th><th>"+tx("בסיבוב","Round")+"</th><th>"+tx("סה״כ","Total")+"</th></tr>";
 S.forEach(function(s,r){h+='<tr'+(s.p.me?' style="font-weight:800;background:rgba(255,214,0,.35)"':'')+'><td>'+(r+1)+'</td><td>'+s.p.e+' '+esc(s.p.n)+'</td><td>'+s.p.rt+'</td><td>'+s.p.tot+'</td></tr>'});
 $("trt").innerHTML=h;
 var rank=0;S.forEach(function(s,r){if(s.p.me)rank=r+1});
 $("trh").textContent=last?tx("🏁 סיום התחרות: מקום "+rank+" מתוך "+T.P.length,"🏁 Tournament over: place "+rank+" of "+T.P.length):tx("סיבוב "+T.round+" מתוך "+T.rounds+" - מקום "+rank,"Round "+T.round+" of "+T.rounds+" - place "+rank);
 var m="";CATS.forEach(function(c,k){var a=T.ans[0][k];m+='<span style="margin-inline-end:12px;white-space:nowrap">'+c+': '+(a?'<span style="'+(bad[k]?'color:#d93025;font-weight:700':'')+'" title="'+esc((whyOf(c,a,T.L)||{}).txt||'')+'">'+esc(a)+'</span>':'-')+' ('+mp[k]+')</span> '});
 if(last){var pay=rank===1?3:rank===2?2:rank===3?1:0,g=pay*T.fee;if(g>0)addTro(g);m+='<div class="win" style="font-size:1.1rem;margin-top:10px'+(pay?'':';color:#d93025')+'">'+(pay?tx("🏆 קיבלת "+g+" גביעים","🏆 You get "+g+" trophies"):tx("🏆 הפסדת את הכניסה ("+T.fee+" גביעים)","🏆 You lost your entry ("+T.fee+" trophies)"))+'</div>'}$("tmine").innerHTML=m;
 $("trnext").textContent=last?tx("תחרות חדשה","New tournament"):tx("הסיבוב הבא","Next round");
 $("trnext").onclick=last?goTour:tourNext;
 $("trmenu").textContent=tx("חזרה לתפריט","Back to menu");
 show("s-tres");window.scrollTo(0,0);
}
