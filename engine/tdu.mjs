import {recoverTanunda,legacyFinish} from './tanunda-recovery.mjs';
import {seasonRanking} from './uci-season.mjs';
import {collectiveRanking} from './uci-collective.mjs';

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
export function tduTables(a,rules){
 const pro=a?.id==='tdu-2026'?a.riders.filter(r=>Number.isFinite(a.results?.[r.bib]?.seconds))
  .map(r=>({...r,seconds:a.results[r.bib].seconds})).sort((x,y)=>x.seconds-y.seconds||x.bib-y.bib):[];
 const complete=!!pro.length&&pro.length===a.riders.length;
 const road=a?.id==='tdu-2026'&&!!a.road1?.engine?.done;
 const rec=road?recoverTanunda(a):null;
 const byBib=new Map(pro.map(r=>[r.bib,r]));
 // Only the 2026 TDU start list uses these bib blocks. Keep contract teams for UCI.
 const originalField=pro.length===140&&pro.every(r=>Number.isInteger(r.bib)&&r.bib>0&&r.bib<=197&&r.bib%10>=1&&r.bib%10<=7)&&byBib.size===140;
 const raceTeam=r=>!originalField?r.team:r.bib===171?byBib.get(172)?.team:r.bib===183?byBib.get(181)?.team:r.bib>=191&&r.bib<=197?'Australia (191–197)':r.team;
 const rows=road?rec.rows.map(r=>({...byBib.get(r.bib),seconds:r.gapCs/100,bonus:(rec.bonuses.find(x=>x.bib===r.bib)?.bonusCs??0)/100})):pro;
 const stages=[pro.map(r=>({...r,time:Math.floor(r.seconds)*100}))];
 if(road)stages.push(rec.stages[1].results.map(r=>({...byBib.get(r.bib),time:r.gapCs})));
 const entries=[],roster=pro.map(r=>({riderId:String(r.bib),teamId:r.team,nationId:r.country}));
 const credit=(eventId,bib,points)=>entries.push({raceId:a.id,eventId,riderId:String(bib),points});
 if(complete)stages.forEach((stage,i)=>{
  stage.slice(0,rules.uciStage.length).forEach(({bib},j)=>credit('stage'+i,bib,rules.uciStage[j]));
  credit('leader'+i,i?rows[0].bib:pro[0].bib,rules.uciLeaderPerStage);
 });
 const rankings=seasonRanking(entries,complete?[{id:a.id,status:'active'}]:[]);
 const collective=(field,limit)=>collectiveRanking(entries,roster,{field,limit});
 function jersey(events,scale,sprint){
  if(!events)return [];
  const scores=rows.map(({bib,name,team},gc)=>({bib,name,team,gc,points:0,wins:0,stageWins:0}));
  const map=new Map(scores.map(r=>[r.bib,r]));
  for(const ids of events)ids.forEach((bib,j)=>{
   const r=map.get(bib);r.points+=scale[j];if(!j)r.wins++;
  });
  if(sprint)stages.forEach((stage,i)=>{
   map.get(stage[0].bib).stageWins++;
   if(i)stage.slice(0,legacyFinish.length).forEach(({bib},j)=>map.get(bib).points+=legacyFinish[j]);
  });
  return scores.filter(r=>r.points).sort((x,y)=>y.points-x.points||y.stageWins-x.stageWins||y.wins-x.wins||x.gc-y.gc);
 }
 return {originalField,rows,road,complete,rec,points:rankings.provisional.map(r=>({...byBib.get(Number(r.riderId)),points:r.points})),
  consolidated:rankings.consolidated,teams:collective('teamId',20),nations:collective('nationId',8),
  raceTeams:complete?teamTimes(stages.map(day=>day.map(r=>({...r,team:raceTeam(r)}))),rows.map(r=>({...r,team:raceTeam(r)}))):[],sprint:jersey(rec?.podiums,[5,3,1],true),gpm:jersey(rec?.climbs,[5,3,2,1],false)};
}
