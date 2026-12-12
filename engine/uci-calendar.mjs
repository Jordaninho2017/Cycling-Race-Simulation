import {individualRanking} from './uci-ranking.mjs';
import {collectiveRanking} from './uci-collective.mjs';

function uciDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d$/.test(value)||!Number.isFinite(Date.parse(value))||
    new Date(value).toISOString().slice(0,10)!==value)throw Error('Data UCI non valida');
 return Date.parse(value);
}
// Calendar dates are local CET dates after the 02:00 publication, never the PC clock.
export function uciCalendar(archive,active,people,asOf){
 const now=uciDate(asOf),day=86400000;
 const cutoff=now-((new Date(now).getUTCDay()+5)%7)*day;
 const ids=new Set(),latest=new Map(),published=new Map();
 for(const race of archive){
  if(!race.id||ids.has(race.id)||race.id===active?.id||!race.editionKey||!Array.isArray(race.entries))throw Error('Archivio UCI non valido o duplicato');
  ids.add(race.id);
  const end=uciDate(race.end),receipt=uciDate(race.received??race.end);
  if(receipt<end)throw Error('Data ricezione UCI incoerente');
  if(end>now)continue;
  const keep=map=>{
   if(!map.has(race.editionKey)||map.get(race.editionKey).end<race.end)map.set(race.editionKey,race);
  };
  keep(latest);
  if(receipt<cutoff)keep(published);
 }
 if(active)latest.set(active.editionKey,active);
 const roster=new Map(people.map(r=>[r.riderId,r]));
 function calculate(map,at){
  const entries=[],teamEntries=[];
  for(const race of map.values()){
   const rolling=race===active||at-uciDate(race.end)<364*day||
    (race.nextEditionEnd&&uciDate(race.nextEditionEnd)>at);
   const season=race.season===Number(asOf.slice(0,4));
   for(const e of race.entries){
    if(!roster.has(e.riderId)||typeof e.eventId!=='string'||!e.eventId)throw Error('Voce UCI non riconosciuta');
    const row={...e,eventId:JSON.stringify([race.id,e.eventId]),date:race.end};
    if(e.finalPlace!=null&&(!Number.isSafeInteger(e.finalPlace)||e.finalPlace<1||race===active))throw Error('Piazzamento finale non valido');
    if(rolling)entries.push(row);
    if(season)teamEntries.push(row);
   }
  }
  function places(list,ids){
   return list.filter(e=>ids.has(e.riderId)&&e.finalPlace&&e.points>0).sort((a,b)=>b.date.localeCompare(a.date)).map(e=>e.finalPlace);
  }
  function compare(a,b){
   const x=[...a].sort((a,b)=>a-b),y=[...b].sort((a,b)=>a-b);
   for(let i=0;i<Math.max(x.length,y.length);i++)if(x[i]!==y[i])return (x[i]??Infinity)-(y[i]??Infinity);
   return 0;
  }
  function rank(rows,cmp){
   rows.sort(cmp);
   rows.forEach((r,i)=>r.rank=i&&!cmp(rows[i-1],r)?rows[i-1].rank:i+1);
   return rows;
  }
  const points=individualRanking(entries).map(r=>({...roster.get(r.riderId),...r,places:places(entries,new Set([r.riderId]))}));
  rank(points,(a,b)=>{
   const diff=b.points-a.points||compare(a.places,b.places);
   if(diff)return diff;
   for(let i=0;i<a.places.length;i++)if(a.places[i]!==b.places[i])return a.places[i]-b.places[i];
   return 0;
  });
  const position=new Map(points.map(r=>[r.riderId,r.rank]));
  const nations=collectiveRanking(entries,people,{field:'nationId',limit:8});
  for(const n of nations)n.best=Math.min(...n.contributors.map(r=>position.get(r.riderId)));
  rank(nations,(a,b)=>b.points-a.points||a.best-b.best);
  const teams=collectiveRanking(teamEntries,people,{field:'teamId',limit:20});
  for(const t of teams)t.places=places(teamEntries,new Set(t.contributors.slice(0,10).map(r=>r.riderId)));
  rank(teams,(a,b)=>b.points-a.points||compare(a.places,b.places));
  return {points,teams,nations};
 }
 return {provisional:calculate(latest,now),published:calculate(published,cutoff),cutoff:new Date(cutoff).toISOString().slice(0,10)};
}
