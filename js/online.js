// rrN: how many times this round was restarted with 🔁 (both sides count the same),
// so a restarted round gets a new letter and late answers from the old one are ignored.
var rrN=0,curStake=[0,0];
function letterFor(r,salt){var h=0,s=curGid+r+(rrN?"#"+rrN:"")+(salt?"~"+salt:"");for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return LETTERS[h%LETTERS.length]}
// Joins the game room and wires the round events (used by both host and guest).
async function joinGame(gid){
 leaveOnline();curGid=gid;
 try{gr=await room.join(gid)}catch(e){gr=null;var st=$("ost");if(st)st.textContent=tx("לא הצלחתי להתחבר למשחק.","Couldn't connect to the game.");return false}
 mode="on";gr.on("nx",onNx);gr.on("fin",onFin);gr.on("ans",onAns);gr.on("bye",onBye);gr.on("frz",onFrz);gr.on("del",onDel);gr.on("aw",onAw);gr.on("mix",onMix);gr.on("rr",onRr);gr.on("jump",onJump);
 return true;
}
function onNx(m){var d=m.data||{};if(d.rnd!==round+1)return;onRound(letterFor(d.rnd))}
function onNext(){if(gr)gr.emit("nx",{rnd:round+1}).catch(function(){})}
function onRound(L){
 if(pend){var rs=roundTotals();total=total.map(function(t,i){return t+rs[i]});pend=false}
 round++;lastL=L;myAns=null;oppAns=null;shown=false;first="";autoWin=false;mixLeft=0;curStake=[0,curBet];stakeRound(curStake);
 $("letter").textContent="?";$("rnd").textContent=round;$("myname").textContent=myName;
 var h=ansRows();
 $("mine").innerHTML=h;
 $("bots").innerHTML='<div class="card"><b>🌍 '+esc(names[1])+'</b><div class="mut">כותב...</div></div>';
 sec=0;$("clock").textContent=0;over=true;clearInterval(tm);show("s-game");window.scrollTo(0,0);spin(L,function(){over=false;sec=0;tm=setInterval(tick,1000)});
}
async function lockSend(){if(over||!gr)return;mixAll();stop();var mine=CATS.map(function(c,k){return cellStr($("a"+k).value)});document.querySelectorAll("#mine input").forEach(function(i){i.disabled=true});await vcheck(mine,$("letter").textContent);myAns=mine;// per cell, per word: v = valid?, w = [judged by AI?, reason] (reasons only for rejected words, to keep the event small)
var v=CATS.map(function(c,k){return words(mine[k]).map(function(a){return okWord(c,a)})});var w=CATS.map(function(c,k){return words(mine[k]).map(function(a){var x=vWhy[c+"|"+a];return x?[x.src==="ai"?1:0,vOK[c+"|"+a]===false?String(x.why||"").slice(0,30):""]:0})});// The relay drops events over 8 KB: with very many words, send them without the reasons.
var ev={rnd:round,rr:rrN,a:mine,v:v,w:w};if(JSON.stringify(ev).length>7500)ev.w=CATS.map(function(){return[]});if(gr)gr.emit("ans",ev).catch(function(){});tryShow()}
function onFinish(){if(over||!gr)return;if(graceT){lockSend();return}first=myName;gr.emit("fin",{rnd:round,n:myName,rr:rrN}).catch(function(){});lockSend();
 // show the friend's 3 seconds here too
 graceStart(graceMine(names[1]),function(){if(!shown){var b=document.querySelector("#bots .mut");if(b)b.textContent=tx("ממתין לתשובות...","Waiting for answers...")}})}
function onFin(m){var d=m.data||{};if(m.isMe||d.rnd!==round||(d.rr||0)!==rrN||over||graceT)return;first=nm(d.n)||names[1];var bc=document.querySelector("#bots .mut");if(bc)bc.textContent=tx("סיים ✓","Done ✓");graceStart(graceThey(first),lockSend)}
function onAns(m){var d=m.data||{};if(m.isMe||d.rnd!==round||(d.rr||0)!==rrN||!Array.isArray(d.a))return;oppAns=CATS.map(function(c,k){return cellStr(d.a[k])});CATS.forEach(function(c,k){words(oppAns[k]).forEach(function(a,i){var key=c+"|"+a,v=Array.isArray(d.v)&&Array.isArray(d.v[k])?d.v[k][i]:undefined,x=Array.isArray(d.w)&&Array.isArray(d.w[k])?d.w[k][i]:0;if(v===true)vOK[key]=true;if(vWhy[key])return;if(v===false&&vOK[key]===undefined)vOK[key]=false;if(Array.isArray(x))vWhy[key]={src:x[0]===1?"ai":"off",why:String(x[1]||"").slice(0,40)}})});if(!first)first=names[1];if(over)tryShow();else if(!graceT)graceStart(graceThey(first),lockSend)}
function tryShow(){
 if(shown||!myAns||!oppAns)return;shown=true;
 answers=[myAns,oppAns];var L=$("letter").textContent;
 var sr=scoreAll(answers,L);scores=sr.scores;wrong=sr.wrong;
 // 👑 auto win: the loser's points for this round are 0 and the bet goes to the winner
 var lose=autoWin==="me"?1:autoWin==="them"?0:-1;if(lose>=0){scores[lose]=CATS.map(function(){return 0});wrong[lose]=CATS.map(function(){return false});first=names[1-lose]}
 $("who").textContent=(lose>=0?"👑 ":"")+(first||names[1]);pend=true;settle(curStake,autoWin==="me"?"win":autoWin==="them"?"lose":"");autoWin=false;drawScore();$("quips").innerHTML="";
 // the screen bursts, then the score (unless the player left the game meanwhile)
 var burst=typeof boom==="function"&&curScreen==="s-game"?boom():Promise.resolve();
 burst.then(function(){if(mode==="on"&&curScreen==="s-game"){show("s-score");window.scrollTo(0,0)}});
}
// 👑 the friend bought an auto win: my round ends now, without the 3 seconds.
function onAw(m){var d=m.data||{};if(m.isMe||d.rnd!==round||shown)return;autoWin="them";graceEnd();fxShow(tx("👑 "+(nm(d.n)||names[1])+" קנה ניצחון אוטומטי!","👑 "+(nm(d.n)||names[1])+" bought an auto win!"),4000,"bad");if(!over)lockSend();else tryShow()}

// 🔁 new round (shop): the round starts again with a new letter for both players.
function onRr(m){var d=m.data||{};if(m.isMe||d.rnd!==round)return;rrRestart(parseInt(d.k)||0,nm(d.n)||names[1])}
function rrRestart(k,who){
 if(k<=rrN)return;rrN=k;
 stop();graceEnd();mixLeft=0;round--;unstakeRound();
 var L,s=0;do{L=letterFor(round+1,s++)}while(L===lastL&&s<12);
 onRound(L);
 fxShow(who?tx("🔁 "+who+" התחיל את הסיבוב מחדש עם אות חדשה!","🔁 "+who+" restarted the round with a new letter!"):tx("🔁 סיבוב חדש עם אות חדשה!","🔁 New round with a new letter!"),3000,who?"bad":"info");
}
