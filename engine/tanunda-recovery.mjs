import {roadStarters} from './dns.mjs';
import {generalClassification} from './classifications.mjs';

// The saved scales are evidence for reconciliation, not official jersey rules.
export const legacyFinish=[25,20,16,13,11,10,9,8,7,6,5,4,3,2,1];
function reconcile(e,key,kms,scale,finish){
 const residual=e.r.map(r=>r[key]), found=new Map();
 const fail=()=>{throw Error('Storico non riconciliato: '+key)};
 if(residual.some(n=>!Number.isSafeInteger(n)||n<0))fail();
 e.results.slice(0,finish.length).forEach(({i},j)=>residual[i]-=finish[j]);
 const accept=(km,ids)=>{
  if(!kms.includes(km)||ids.length!==scale.length||new Set(ids).size!==ids.length||
     ids.some(i=>!Number.isInteger(i)||!e.r[i]))fail();
  if(found.has(km)){
   if(found.get(km).join()!==ids.join())fail();
   return;
  }
  found.set(km,ids);
  ids.forEach((i,j)=>residual[i]-=scale[j]);
 };
 for(const h of e.sprintHistory??[]){
  if(key==='pts'?h.title!=='Traguardo volante':!h.title.startsWith('GPM ·'))continue;
  if(found.has(h.km)||h.rows.some((r,j)=>r.points!==scale[j]))fail();
  accept(h.km,h.rows.map(x=>x.i));
 }
 // The application prepends log lines. Sprint summaries have no km.
 const logs=e.logs??[];
 const summaries=logs.filter(l=>/^Traguardo volante · .* [0-9]+ pt \| /.test(l)).reverse();
 const index=name=>{
  const matches=e.r.flatMap((r,i)=>r.name===name?[i]:[]);
  return matches.length===1?matches[0]:-1;
 };
 if(key==='pts'&&summaries.length===kms.length)summaries.forEach((line,j)=>{
  const ids=line.slice('Traguardo volante · '.length).split(' | ').map((part,k)=>{
   const suffix=' '+scale[k]+' pt';
   return part.endsWith(suffix)?index(part.slice(0,-suffix.length)):-1;
  });
  if(!ids.includes(-1))accept(kms[j],ids);
 });
 if(key==='gpm')for(const line of logs){
  const m=line.match(/^Regola 29 · GPM km ([\d.]+) · .*? · (1\. .*)$/);
  if(!m)continue;
  const ids=m[2].split(' | ').map(part=>index(part.split(' · ')[0].slice(3)));
  if(!ids.includes(-1))accept(Number(m[1]),ids);
 }
 const missing=kms.filter(k=>!found.has(k));
 if(missing.length===1)accept(missing[0],scale.map(p=>residual.indexOf(p)));
 if(found.size!==kms.length||residual.some(n=>n!==0))fail();
 return kms.map(k=>found.get(k).map(i=>e.r[i].bib));
}
export function recoverTanunda(a){
 const e=a.road1.engine;
 const roster=new Set(roadStarters(a,1).map(r=>r.bib));
 const ids=e.results.map(r=>r.i).concat(e.out??[]);
 if(!e.done||e.km!==120.6||!e.results.length||e.r.length!==roster.size||
    ids.length!==e.r.length||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!e.r[i]||!roster.has(e.r[i].bib))||
    new Set(e.r.map(r=>r.bib)).size!==e.r.length||
    e.results.some(({i,time},j)=>!Number.isInteger(i)||!roster.has(e.r[i]?.bib)||!Number.isFinite(time)||time<0||(j&&time<e.results[j-1].time)))throw Error('Arrivo non valido');
 const finals=(e.sprintHistory??[]).filter(h=>h.title==='Arrivo finale');
 if(finals.length>1||finals.some(h=>h.rows.length!==e.results.length||h.rows.some((r,j)=>r.i!==e.results[j].i)))throw Error('Ordine di arrivo incoerente');
 const podiums=reconcile(e,'pts',[10.8,68.2,99.7],[5,3,1],e.finishPointsV354?legacyFinish:[]);
 const climbs=e.r.every(r=>r.gpm===undefined)?null:reconcile(e,'gpm',[44.3,75.8,107.3],[5,3,2,1],e.finishPointsV354?[]:[20,15,12,10,8,6,4,2]);
 const bonus=new Map();
 const add=(bib,n)=>bonus.set(bib,(bonus.get(bib)||0)+n);
 for(const p of podiums)p.forEach((bib,j)=>add(bib,[300,200,100][j]));
 e.results.slice(0,3).forEach(({i},j)=>add(e.r[i].bib,[1000,600,400][j]));
 const first=a.riders.map(r=>({bib:r.bib,seconds:a.results[r.bib]?.seconds}));
 if(first.some(r=>!Number.isFinite(r.seconds)||r.seconds<0))throw Error('Prologo incompleto');
 first.sort((x,y)=>x.seconds-y.seconds||x.bib-y.bib);
 const stages=[{id:'prologue',results:first.map(r=>({bib:r.bib,gapCs:Math.floor(r.seconds)*100,fraction:Math.round(r.seconds*100)%100}))},
 {id:'tanunda',results:e.results.map(({i,time})=>({bib:e.r[i].bib,gapCs:Math.round(time*100),bonusCs:bonus.get(e.r[i].bib)||0}))}];
 return {provisional:true,rows:generalClassification(stages),bonuses:[...bonus].map(([bib,bonusCs])=>({bib,bonusCs})),podiums,climbs,stages};
}
