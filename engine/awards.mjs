export function calculateAwards(events, rules) {
 if(rules?.status!=='validated'||rules.enabled!==true) throw Error('Regolamento non validato');
 const totals=new Map(), seen=new Set();
 for(const event of events){
  if(typeof event.id!=='string'||!event.id||seen.has(event.id)) throw Error('Evento duplicato o senza ID');
  seen.add(event.id);
  if(!Object.hasOwn(rules.events,event.type)) throw Error('Tipo evento senza regolamento');
  const scales=rules.events[event.type], riders=new Set();
  if(!Array.isArray(event.order)||!event.order.length) throw Error('Ordine mancante');
  for(const [key,scale] of Object.entries(scales)){
   if(!['gpm','sprint','uci','bonusCs'].includes(key)||!Array.isArray(scale)||scale.some(v=>!Number.isSafeInteger(v)||v<0)) throw Error('Scala non valida');
   if(event.order.length<scale.length) throw Error('Piazzamenti insufficienti');
  }
  for(const [i,bib] of event.order.entries()){
   if(!Number.isSafeInteger(bib)||bib<=0||riders.has(bib)) throw Error('Dorsale non valido o duplicato');
   riders.add(bib);
   const row=totals.get(bib)??{bib,gpm:0,sprint:0,uci:0,bonusCs:0};
   for(const [key,scale] of Object.entries(scales)) row[key]+=scale[i]??0;
   totals.set(bib,row);
  }
 }
 return [...totals.values()];
}
