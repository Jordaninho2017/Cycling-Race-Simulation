export const dnsLimits=[40,70,90,97,99,100];
export function dnsCount(roll){
 if(!Number.isInteger(roll)||roll<1||roll>100)throw Error('Inserisci un D100 da 1 a 100');
 return dnsLimits.findIndex(max=>roll<=max);
}
export function dnsWeight(sta){
 if(!Number.isFinite(sta))return 1;
 return sta>=65?1:sta>=55?2:sta>=45?3:sta>=35?4:sta>=25?5:sta>=15?6:8;
}
export function dnsPool(a,stage){
 const prev=a['road'+(stage-1)]?.engine;
 if(stage===1)return a.riders.map(({bib})=>({bib,weight:1}));
 if(!prev?.done)throw Error('Tappa precedente incompleta');
 return prev.results.map(({i})=>{
  const {bib,energy}=prev.r[i];
  return {bib,sta:energy,weight:dnsWeight(energy)};
 });
}
export function drawDns(a,stage,roll,random=Math.random){
 const count=dnsCount(roll),pool=dnsPool(a,stage),bibs=[];
 if(pool.length-count<40)throw Error('Partenti insufficienti per il mazzo fuga da 40');
 while(bibs.length<count){
  let x=random()*pool.reduce((sum,r)=>sum+r.weight,0);
  const index=pool.findIndex(r=>(x-=r.weight)<0);
  bibs.push(pool.splice(index,1)[0].bib);
 }
 return {roll,bibs};
}
export function roadStarters(a,stage){
 const eligible=new Set(dnsPool(a,stage).map(r=>r.bib)),dns=a.dns?.[stage];
 if(dns){
  if(!Array.isArray(dns.bibs)||dns.bibs.length!==dnsCount(dns.roll)||dns.bibs.some(bib=>!eligible.delete(bib)))throw Error('Elenco DNS non valido');
 }
 return a.riders.filter(r=>eligible.has(r.bib));
}
