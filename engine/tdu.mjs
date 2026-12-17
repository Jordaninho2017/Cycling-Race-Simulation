import {roadStarters} from './dns.mjs';
import {generalClassification} from './classifications.mjs';
import {uraidlaResults,uraidlaStarters} from './uraidla.mjs';
import {calculateAwards} from './awards.mjs';
import {recoverTanunda} from './tanunda-recovery.mjs';
import {uciCalendar} from './uci-calendar.mjs';


export function teamTimes(stages,gc){
 const teams=new Map();
 for(const stage of stages){
  const day=new Map();
  stage.forEach(({team,time},i)=>{
   if(!day.has(team))day.set(team,{team,time:0,places:0,best:i,n:0});
   const t=day.get(team);
   if(t.n++<3){t.time+=time;t.places+=i+1}
  });
  [...day.values()].filter(t=>t.n>=3).sort((a,b)=>a.time-b.time||a.places-b.places||a.best-b.best)
   .forEach(({team,time},i)=>{
    const t=teams.get(team)??{team,time:0,places:[],best:gc.findIndex(r=>r.team===team)};
    t.time+=time;t.places.push(i);teams.set(team,t);
   });
 }
 return [...teams.values()].filter(t=>t.places.length===stages.length&&t.best>=0).map(t=>{
  t.sorted=[...t.places].sort((a,b)=>a-b);return t;
 }).sort((a,b)=>{
  if(a.time!==b.time)return a.time-b.time;
  for(const [i,p] of a.sorted.entries())if(p!==b.sorted[i])return p-b.sorted[i];
  return a.best-b.best;
 });
}
export function tduTables(a,rules,season={}){
 const pro=a?.id==='tdu-2026'?a.riders.filter(r=>Number.isFinite(a.results?.[r.bib]?.seconds))
  .map(r=>({...r,seconds:a.results[r.bib].seconds})).sort((x,y)=>x.seconds-y.seconds||x.bib-y.bib):[];
 const complete=!!pro.length&&pro.length===a.riders.length;
 const road=a?.id==='tdu-2026'&&!!a.road1?.engine?.done;
 const rec=road?recoverTanunda(a):null;
 const byBib=new Map(pro.map(r=>[r.bib,r]));
 // Only the 2026 TDU start list uses these bib blocks. Keep contract teams for UCI.
 const originalField=!a?.legend&&pro.length===140&&pro.every(r=>Number.isInteger(r.bib)&&r.bib>0&&r.bib<=197&&r.bib%10>=1&&r.bib%10<=7)&&byBib.size===140;
 if(originalField)for(const r of pro){
  r.club=r.team;
  r.team=rules.teamsByBibBlock[Math.floor(r.bib/10)];
  r.young=rules.youngBibs.includes(r.bib);
 }
 const second=road&&a.road2?.engine?.done?uraidlaResults(a.road2.engine,rules.stages[2],uraidlaStarters(a),rules.bonuses):null;
 const third=second&&a.road3?.engine?.done?uraidlaResults(a.road3.engine,rules.stages[3],roadStarters(a,3),rules.bonuses):null;
 const later=[second,third].filter(Boolean),marks=later.flatMap(stage=>stage.passages);
 const leaders=[pro[0]?.bib,rec?.rows[0].bib];
 for(const stage of later){
  rec.stages.push(stage);
  rec.rows=generalClassification(rec.stages);
  leaders.push(rec.rows[0].bib);
  for(const {bib,bonusCs} of stage.totals)if(bonusCs){
   const prev=rec.bonuses.find(r=>r.bib===bib);
   if(prev)prev.bonusCs+=bonusCs;
   else rec.bonuses.push({bib,bonusCs});
  }
 }
 const rows=road?rec.rows.map(r=>({...byBib.get(r.bib),seconds:r.gapCs/100,bonus:(rec.bonuses.find(x=>x.bib===r.bib)?.bonusCs??0)/100})):pro;
 const stages=[pro.map(r=>({...r,time:Math.floor(r.seconds)*100}))];
 if(road)for(const stage of rec.stages.slice(1))stages.push(stage.results.map(r=>({...byBib.get(r.bib),time:r.gapCs})));
 const riderId=r=>String(r.officialId??r.firstcycling_id??('bib-'+r.bib));
 const people=new Map();
 for(const r of [...(season.riders??[]),...pro]){
  if(!r.firstcycling_id&&!r.bib)continue;
  people.set(riderId(r),{riderId:riderId(r),name:r.name,team:r.club??r.team,country:r.country,teamId:r.club??r.team,nationId:r.country});
 }
 const entries=[];
 const credit=(eventId,bib,points)=>entries.push({raceId:a.id,eventId,riderId:riderId(byBib.get(bib)),points});
 if(complete)stages.forEach((stage,i)=>{
  stage.slice(0,rules.uciStage.length).forEach(({bib},j)=>credit('stage'+i,bib,rules.uciStage[j]));
  credit('leader'+i,leaders[i],rules.uciLeaderPerStage);
 });
 const archive=(season.archive??[]).filter(r=>r.uci).map(r=>({...r.uci,id:r.id}));
 const active=complete?{id:a.id,editionKey:'tdu',season:2026,entries}:null;
 const asOf=a?.id==='tdu-2026'?(third?'2026-01-23':second?'2026-01-22':road?'2026-01-21':'2026-01-20'):season.rankingDate??'2026-01-01';
 const calendar=uciCalendar(archive,active,[...people.values()],asOf);
 if(a?.legend||season.mode==='legend'){calendar.provisional.nations=[];calendar.published.nations=[];}
 const tanunda=rules.stages[1];
 const scales=Object.fromEntries(tanunda.events.map(e=>[e.kind,e.points]));
 const events=[];
 if(road){
  rec.podiums.forEach((order,i)=>events.push({id:'s'+i,type:'sprint',order}));
  rec.climbs?.forEach((order,i)=>events.push({id:'g'+i,type:'gpm',order}));
  events.push({id:'a',type:'finish',order:stages[1].map(r=>r.bib)});
 }
 const totals=calculateAwards(events,{...tanunda,events:{
  sprint:{sprint:scales.sprint},gpm:{gpm:scales.gpm},finish:{sprint:scales.finish.slice(0,stages[1]?.length??0)}
 }});
 function jersey(passages,key){
  if(!passages)return [];
  const scores=rows.map(({bib,name,team},gc)=>({
   bib,name,team,gc,points:(totals.find(t=>t.bib===bib)?.[key]??0)+later.reduce((n,stage)=>n+(stage.totals.find(t=>t.bib===bib)?.[key]??0),0),
   first:key==='gpm'?marks.filter(p=>p.category==='1'&&p.order[0]===bib).length??0:0,
   next:key==='gpm'?marks.filter(p=>p.category==='2'&&p.order[0]===bib).length??0:0,
   wins:passages.filter(order=>order[0]===bib).length+(marks.filter(p=>p.kind===key&&p.order[0]===bib).length??0),
   stageWins:key==='sprint'?stages.filter(stage=>stage[0].bib===bib).length:0
  }));
  return scores.filter(r=>r.points).sort((x,y)=>y.points-x.points||y.stageWins-x.stageWins||y.first-x.first||y.next-x.next||y.wins-x.wins||x.gc-y.gc);
 }
 return {third,second,field:pro,started:!!a?.road2,originalField,scales,rows,road,complete,rec,...calendar.provisional,
  published:calendar.published,cutoff:calendar.cutoff,consolidated:calendar.published.points,
  raceTeams:complete?teamTimes(stages,rows):[],sprint:jersey(rec?.podiums,'sprint'),gpm:jersey(rec?.climbs,'gpm')};
}
