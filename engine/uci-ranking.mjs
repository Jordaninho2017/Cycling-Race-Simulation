export function individualRanking(entries){
 const seen=new Set(), totals=new Map();
 for(const e of entries){
  if(typeof e.eventId!=='string'||!e.eventId||typeof e.riderId!=='string'||!e.riderId||!Number.isSafeInteger(e.points)||e.points<0)throw Error('Assegnazione UCI non valida');
  const key=JSON.stringify([e.eventId,e.riderId]);
  if(seen.has(key))throw Error('Assegnazione UCI duplicata');
  seen.add(key);
  totals.set(e.riderId,(totals.get(e.riderId)??0)+e.points);
 }
 return [...totals].map(([riderId,points])=>({riderId,points})).sort((a,b)=>b.points-a.points||a.riderId.localeCompare(b.riderId));
}
