function drawTro(){$("tn").textContent=tro}
function addTro(d){tro=Math.max(-50,tro+d);try{localStorage.setItem("ei_tro",tro)}catch(e){}drawTro()}
// force: "win" / "lose" (👑 auto win from the shop) instead of comparing the points
function settle(bets,force){
 var rt=roundTotals(),w=0,l=0,s=$("trores");
 for(var i=1;i<names.length;i++){var bt=bets[i]||0;if(force==="win"||(!force&&rt[0]>rt[i]))w+=bt;else if(force==="lose"||(!force&&rt[0]<rt[i]))l+=bt}
 if(!bets.some(function(x){return x>0})){s.textContent="";return}
 var t=[];
 if(w>0)t.push(tx("🏆 ניצחת! קיבלת "+2*w+" גביעים ("+w+" שלך + "+w+" של היריב)","🏆 You won! You get "+2*w+" trophies ("+w+" yours + "+w+" from your opponent)"));
 if(l>0)t.push(tx("🏆 הפסדת "+l+" גביעים","🏆 You lost "+l+" trophies"));
 if(!t.length)t.push(tx("🏆 תיקו, אין שינוי בגביעים","🏆 Tie, no change in trophies"));
 s.textContent=t.join(" · ");
 if(w!==l)addTro(w-l);
}
