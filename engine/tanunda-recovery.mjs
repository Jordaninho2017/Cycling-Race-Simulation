import {generalClassification} from './classifications.mjs';
export function recoverTanunda(a){
 const e=a.road1.engine;
 if(!e.done||e.km!==120.6||e.results.length!==a.riders.length)throw Error('Tappa incompleta');
 const known=e.sprintHistory.filter(h=>h.title==='Traguardo volante');
 const residual=e.r.map(r=>r.pts);
 if(e.finishPointsV354)e.results.slice(0,15).forEach((r,j)=>residual[r.i]-=[25,20,16,13,11,10,9,8,7,6,5,4,3,2,1][j]);
 for(const h of known)for(const r of h.rows)residual[r.i]-=r.points;
 if(known.length!==2||known.map(h=>h.km).sort((a,b)=>a-b).join(',')!=='68.2,99.7'||residual.filter(x=>x!==0).sort((a,b)=>b-a).join(',')!=='5,3,1')throw Error('Storico sprint non riconciliato');
 const podiums=[[5,3,1].map(p=>residual.indexOf(p)),...known.map(h=>h.rows.slice(0,3).map(r=>r.i))];
 const bonus=e.r.map(()=>0);
 for(const p of podiums)p.forEach((i,j)=>bonus[i]+=[300,200,100][j]);
 e.results.slice(0,3).forEach((r,j)=>bonus[r.i]+=[1000,600,400][j]);
 if(bonus.reduce((a,b)=>a+b,0)!==3800)throw Error('Abbuoni non riconciliati');
 const first=a.riders.map(r=>({bib:r.bib,seconds:a.results[r.bib]?.seconds}));
 if(first.some(r=>!Number.isFinite(r.seconds)))throw Error('Prologo incompleto');
 const min=Math.min(...first.map(r=>r.seconds));
 const rows=generalClassification([{id:'prologue',results:first.map(r=>({bib:r.bib,gapCs:Math.round((r.seconds-min)*100)}))},{id:'tanunda',results:e.results.map(r=>({bib:e.r[r.i].bib,gapCs:Math.round(r.time*100),bonusCs:bonus[r.i]}))}]);
 return {provisional:true,rows,bonuses:e.r.map((r,i)=>({bib:r.bib,bonusCs:bonus[i]})).filter(r=>r.bonusCs),podiums:podiums.map(p=>p.map(i=>e.r[i].bib))};
}
