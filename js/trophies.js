function drawTro(){$("tn").textContent=tro}
var streak=0;try{streak=+localStorage.getItem("ei_streak")||0}catch(e){}
function drawStreak(){var e=$("streakn");if(e)e.textContent=streak}
function streakAdd(won){streak=won?streak+1:Math.max(0,streak-1);try{localStorage.setItem("ei_streak",streak)}catch(e){}drawStreak();if(typeof drawHome==="function")drawHome()}
function addTro(d){d=+d||0;tro=Math.max(-50,tro+d);try{localStorage.setItem("ei_tro",tro)}catch(e){}drawTro();if(typeof drawHome==="function")drawHome()}
// force: "win" / "lose" (👑 auto win from the shop) instead of comparing the points
// The bet is taken at the start of every round (stakeRound) and comes back at its end (settle):
// a win returns it twice, a tie returns it once, a loss returns nothing. roundStaked is what was
// taken this round; unstakeRound gives it back when the round is cancelled (new letter, friend left).
var roundStaked=0;
function stakeRound(bets){var sum=0;for(var i=1;i<bets.length;i++){bets[i]=Math.min(bets[i]||0,Math.max(0,tro-sum));sum+=bets[i]}if(sum)addTro(-sum);roundStaked=sum;return sum}
function unstakeRound(){if(roundStaked){addTro(roundStaked);roundStaked=0}}
function settle(bets,force){
 var rt=roundTotals(),w=0,l=0,back=0,s=$("trores");
 for(var i=1;i<names.length;i++){var bt=bets[i]||0;if(!bt)continue;
  var win=force==="win"||(!force&&rt[0]>rt[i]),lose=force==="lose"||(!force&&rt[0]<rt[i]);
  if(win){w+=bt;back+=2*bt}else if(lose)l+=bt;else back+=bt}
 roundStaked=0;
 var rtMe=rt[0],rtBest=Math.max.apply(null,rt.slice(1));if(force==="win"||(!force&&rtMe>rtBest))streakAdd(true);else if(force==="lose"||(!force&&rtMe<rtBest))streakAdd(false);
 if(!bets.some(function(x){return x>0})){s.textContent="";return}
 var t=[];
 if(w>0)t.push(tx("🏆 ניצחת! קיבלת "+2*w+" גביעים ("+w+" שלך חזרו + "+w+" של היריב)","🏆 You won! You get "+2*w+" trophies (your "+w+" back + "+w+" from your opponent)"));
 if(l>0)t.push(tx("🏆 הפסדת "+l+" גביעים","🏆 You lost "+l+" trophies"));
 if(!w&&!l)t.push(tx("🏆 תיקו, ההימור חזר אליך","🏆 Tie, your bet is back"));
 s.textContent=t.join(" · ");
 if(back)addTro(back);
}
