import {individualRanking} from './uci-ranking.mjs';
export function collectiveRanking(entries, roster, {field, limit}){
 if(!['teamId','nationId'].includes(field)||!Number.isSafeInteger(limit)||limit<1)throw Error('Regola collettiva non valida');
 const groups=new Map(), people=new Map();
 for(const r of roster){
  if(!r.riderId||people.has(r.riderId))throw Error('Anagrafica duplicata o non valida');
  people.set(r.riderId,r);
 }
 for(const row of individualRanking(entries)){
  const r=people.get(row.riderId);
  if(!r||typeof r[field]!=='string'||!r[field])throw Error('Appartenenza mancante');
  if(!groups.has(r[field]))groups.set(r[field],[]);
  groups.get(r[field]).push(row);
 }
 return [...groups].map(([id,rows])=>{
  const contributors=rows.slice(0,limit);
  return {id,points:contributors.reduce((s,r)=>s+r.points,0),contributors};
 }).sort((a,b)=>b.points-a.points||(field==='nationId'?b.contributors[0].points-a.contributors[0].points:0)||a.id.localeCompare(b.id));
}
