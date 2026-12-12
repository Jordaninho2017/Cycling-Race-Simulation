// Pure classification engine: relative times in integer centiseconds.
export function generalClassification(stages) {
 if (!Array.isArray(stages) || !stages.length) throw Error('Nessuna tappa');
 const ties=new Map();
 const ids=new Set(), totals=new Map();
 for (const [index,stage] of stages.entries()) {
  if (!stage.id || ids.has(stage.id)) throw Error('Tappa duplicata o senza ID');
  ids.add(stage.id);
  const seen=new Set();
  for(const [place,r] of stage.results.entries()) {
   if(r.bib==null || seen.has(r.bib)) throw Error('Corridore duplicato o senza dorsale');
   seen.add(r.bib);
   const t=ties.get(r.bib)??{fraction:0,sum:0};
   t.fraction+=r.fraction??0;
   t.sum+=place+1;
   t.last=place+1;
   ties.set(r.bib,t);
   const gap=r.gapCs, bonus=r.bonusCs??0;
   if(!Number.isSafeInteger(gap)||gap<0||!Number.isSafeInteger(bonus)||bonus<0) throw Error('Tempo non valido');
   if(index===0) totals.set(r.bib,gap-bonus);
   else if(totals.has(r.bib)) totals.set(r.bib,totals.get(r.bib)+gap-bonus);
   else throw Error('Corridore non presente nella generale precedente');
  }
  for(const bib of totals.keys()) if(!seen.has(bib)) totals.delete(bib);
 }
 const rows=[...totals].map(([bib,totalCs])=>({bib,totalCs})).sort((a,b)=>{
  const x=ties.get(a.bib),y=ties.get(b.bib);
  return a.totalCs-b.totalCs||x.fraction-y.fraction||x.sum-y.sum||x.last-y.last;
 });
 return rows.map(r=>({...r,gapCs:r.totalCs-rows[0].totalCs}));
}
