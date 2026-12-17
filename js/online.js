function letterFor(r){var h=0,s=curGid+r;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return LETTERS[h%LETTERS.length]}
async function begin(gid,opp,host,bet){curBet=bet||0;
 leaveOnline();curGid=gid;
 try{gr=await room.join(gid)}catch(e){$("ost").textContent="לא הצלחתי להתחבר למשחק.";return}
 mode="on";names=[myName,opp];total=[0,0];round=0;pend=false;hostGo=false;
 gr.on("nx",onNx);gr.on("fin",onFin);gr.on("ans",onAns);
 $("ost").textContent="המשחק מתחיל...";
 if(host)gr.onPeers(function(c){if(hostGo||c.peers.length<2)return;hostGo=true;var t=setInterval(function(){if(round>=1||!gr){clearInterval(t);return}gr.emit("nx",{rnd:1}).catch(function(){})},2000);gr.emit("nx",{rnd:1}).catch(function(){})});
}
function onNx(m){var d=m.data||{};if(d.rnd!==round+1)return;onRound(letterFor(d.rnd))}
function onNext(){if(gr)gr.emit("nx",{rnd:round+1}).catch(function(){})}
function onRound(L){
 if(pend){var rs=roundTotals();total=total.map(function(t,i){return t+rs[i]});pend=false}
 round++;lastL=L;myAns=null;oppAns=null;shown=false;first="";
 $("letter").textContent="?";$("rnd").textContent=round;$("myname").textContent=myName;
 var h="";CATS.forEach(function(c,k){h+='<div class="row"><label>'+c+'</label><input id="a'+k+'" autocomplete="off"></div>'});
 $("mine").innerHTML=h;
 $("bots").innerHTML='<div class="card"><b>🌍 '+esc(names[1])+'</b><div class="mut">כותב...</div></div>';
 sec=0;$("clock").textContent=0;over=true;clearInterval(tm);show("s-game");window.scrollTo(0,0);spin(L,function(){over=false;sec=0;tm=setInterval(tick,1000)});
}
async function lockSend(){if(over||!gr)return;stop();var mine=CATS.map(function(c,k){return nm2($("a"+k).value)});document.querySelectorAll("#mine input").forEach(function(i){i.disabled=true});await vcheck(mine,$("letter").textContent);myAns=mine;var v=CATS.map(function(c,k){return !!mine[k]&&okWord(c,mine[k])});var w=CATS.map(function(c,k){var x=mine[k]&&vWhy[c+"|"+mine[k]];return x?[x.src==="ai"?1:0,String(x.why||"").slice(0,40)]:0});if(gr)gr.emit("ans",{rnd:round,a:mine,v:v,w:w}).catch(function(){});tryShow()}
function onFinish(){if(over||!gr)return;first=myName;gr.emit("fin",{rnd:round,n:myName}).catch(function(){});lockSend()}
function onFin(m){var d=m.data||{};if(m.isMe||d.rnd!==round||over)return;first=nm(d.n)||names[1];lockSend()}
function onAns(m){var d=m.data||{};if(m.isMe||d.rnd!==round||!Array.isArray(d.a))return;oppAns=CATS.map(function(c,k){return nm2(d.a[k])});if(Array.isArray(d.v))CATS.forEach(function(c,k){if(d.v[k]===true&&oppAns[k])vOK[c+"|"+oppAns[k]]=true});if(Array.isArray(d.w))CATS.forEach(function(c,k){var x=d.w[k],a=oppAns[k];if(!a||!Array.isArray(x))return;var key=c+"|"+a;if(vWhy[key])return;if(d.v&&d.v[k]===false&&vOK[key]===undefined)vOK[key]=false;vWhy[key]={src:x[0]===1?"ai":"off",why:String(x[1]||"").slice(0,40)}});if(!first)first=names[1];if(!over)lockSend();else tryShow()}
function tryShow(){
 if(shown||!myAns||!oppAns)return;shown=true;
 answers=[myAns,oppAns];var L=$("letter").textContent;
 scores=names.map(function(){return CATS.map(function(){return 0})});
 wrong=names.map(function(){return CATS.map(function(){return false})});
 CATS.forEach(function(c,k){answers.forEach(function(row,i){var a=row[k];if(!a)return;if(!(a.charAt(0).toUpperCase()===L&&okWord(c,a))){wrong[i][k]=true;return}scores[i][k]=answers.some(function(r2,j){return j!==i&&nrm(r2[k])===nrm(a)})?5:10})});
 $("who").textContent=first||names[1];pend=true;settle([0,curBet]);drawScore();$("quips").innerHTML="";show("s-score");window.scrollTo(0,0);
}
function onSc(m){var d=m.data||{};if(d.rnd!==round||!shown)return;var p=names.indexOf(d.n),k=d.k;if(p<0||!(k===(k|0)&&k>=0&&k<CATS.length)||[0,5,10].indexOf(d.v)<0)return;scores[p][k]=d.v;wrong[p][k]=false;drawScore()}
