import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tduTables,teamTimes} from './tdu.mjs';
import {generalClassification} from './classifications.mjs';
import {collectiveRanking} from './uci-collective.mjs';
import {legacyFinish} from './tanunda-recovery.mjs';
import './embed.mjs';
const rules=JSON.parse(readFileSync(new URL('../rules/tdu-2026-verified.json',import.meta.url))).verified;
function fixture(repaired=true){
 const riders=Array.from({length:15},(_,i)=>({bib:i+1,name:'R'+i,team:'T'+(i%3),country:'N'+(i%2)}));
 const r=riders.map((x,i)=>({...x,energy:65,pts:repaired?legacyFinish[i]:0,gpm:repaired?0:([20,15,12,10,8,6,4,2][i]??0)}));
 const e={done:true,km:120.6,r,finishPointsV354:repaired,results:r.map((_,i)=>({i,time:i})),sprintHistory:[],logs:[]};
 for(const [key,kms,scale,title] of [['pts',[10.8,68.2,99.7],[5,3,1],'Traguardo volante'],['gpm',[44.3,75.8,107.3],[5,3,2,1],'GPM · categoria 3']]){
  kms.forEach((km,j)=>{
   const rows=scale.map((points,k)=>{const i=j*4+k;r[i][key]+=points;return {i,points}});
   e.sprintHistory.push({km,rows,title});
   if(key==='pts')e.logs.unshift(title+' · '+rows.map(x=>r[x.i].name+' '+x.points+' pt').join(' | '));
   else e.logs.unshift('Regola 29 · GPM km '+km+' · stesso D10 · '+rows.map((x,k)=>(k+1)+'. '+r[x.i].name+' · formula · '+x.points+' punti GPM').join(' | '));
  });
 }
 return {id:'tdu-2026',riders,results:Object.fromEntries(riders.map(r=>[r.bib,{seconds:200+r.bib}])),road1:{engine:e}};
}
const run=a=>tduTables(a,rules);
test('same projection before and after repair, full history, partial history and log only',()=>{
 const expected=run(fixture());
 for(const repaired of [true,false]){
  const a=fixture(repaired),e=a.road1.engine;
  for(const n of [6,4,0]){
   e.sprintHistory=e.sprintHistory.filter(h=>n===6||n===4&&h.km>45);
   const before=JSON.stringify(a);
   assert.deepEqual(run(a),expected);assert.deepEqual(run(a),expected);
   assert.equal(JSON.stringify(a),before);
  }
 }
});
test('totals from both stages and three passages',()=>{
 const x=run(fixture());
 for(const [k,n] of Object.entries({sprint:201,gpm:30,points:450,teams:450,nations:450}))
  assert.equal(x[k].reduce((s,r)=>s+r.points,0),n);
 assert.equal(x.rec.bonuses.reduce((s,r)=>s+r.bonusCs,0),3800);
 assert.deepEqual(x.consolidated,[]);
});
test('ambiguous climbs, contradictory logs, duplicate finish fail closed',()=>{
 for(const change of [e=>{e.logs=[];e.sprintHistory=e.sprintHistory.slice(0,3)},e=>e.logs[0]=e.logs[0].replace('R8','R0'),e=>e.results[1].i=0]){
  const a=fixture();change(a.road1.engine);assert.throws(()=>run(a));
 }
});
test('GC fractions precede places, then last stage',()=>{
 const results=[{bib:1,gapCs:0},{bib:2,gapCs:0}];
 const stages=[{id:'p',results},{id:'s',results:[...results].reverse()}];
 assert.equal(generalClassification(stages)[0].bib,2);
 results[1].fraction=1;assert.equal(generalClassification(stages)[0].bib,1);
});
test('daily podiums accumulated without sorting away chronology',()=>{
 const day='ABBBAAC'.split('').map(team=>({team,time:0}));
 const x=teamTimes([day,day],day);
 assert.deepEqual(x.map(r=>r.team),['B','A']);
});
test('nation tie uses best contributor',()=>{
 const entries=[5,5,10].map((points,i)=>({riderId:String(i),eventId:'p',points}));
 const roster=entries.map(({riderId},i)=>({riderId,nationId:i<2?'A':'B'}));
 assert.equal(collectiveRanking(entries,roster,{field:'nationId',limit:8})[0].id,'B');
});
test('incomplete prologue does not earn points',()=>{
 const a=fixture();delete a.road1;delete a.results[1];assert.deepEqual(run(a).points,[]);
});
test('verified scales are required and archive contributes without promoting active results',()=>{
 const a=fixture();
 const draft=structuredClone(rules);
 draft.stages[1].enabled=false;
 assert.throws(()=>tduTables(a,draft),/validato/);
 a.riders[0].officialId=123;
 const season={archive:[{id:'early',uci:{editionKey:'early',season:2026,end:'2026-01-18',entries:[{eventId:'final',riderId:'123',points:30,finalPlace:1}]}}]};
 const x=tduTables(a,rules,season);
 assert.equal(x.published.points[0].points,30);
 assert.equal(x.points[0].points,170);
 assert.equal(x.cutoff,'2026-01-20');
});

import {uraidlaRoute,validateUraidlaSave} from './uraidla.mjs';
function finishedSecond(){
 const a=fixture(),r=a.riders;
 const results=r.map((_,i)=>({i,time:i}));
 const sprintHistory=rules.stages[2].events.map(({kind,category,km,points})=>({
  km,title:kind==='finish'?'Arrivo finale':kind==='sprint'?'Traguardo volante':'GPM · categoria '+category,
  rows:points.map((points,i)=>({i,points}))
 }));
 a.road2={engine:{r,results,out:[],done:true,km:148.1,sprintHistory}};
 return a;
}
test('Uraidla route preserves both km 10 actions in order',()=>{
 const route=uraidlaRoute(rules.stages[2]);
 assert.deepEqual(route.slice(0,2),[{k:10,event:1},{k:10,g:2}]);
 assert.deepEqual(route.filter(x=>x.g).map(x=>[x.k,x.g]),[[10,2],[74.5,1],[135.2,1]]);
 assert.deepEqual(route.filter(x=>x.sprint).map(x=>x.k),[49.4,87.4]);
 assert.deepEqual(route.at(-1),{k:148.1,finish:1});
});
test('Uraidla cumulatives, bonuses and idempotence',()=>{
 const a=finishedSecond(),before=JSON.stringify(a),x=run(a);
 assert.deepEqual(run(a),x);assert.equal(JSON.stringify(a),before);
 assert.equal(x.rec.bonuses.reduce((n,r)=>n+r.bonusCs,0),7000);
 assert.equal(x.points.reduce((n,r)=>n+r.points,0),675);
 assert.equal(x.gpm.reduce((n,r)=>n+r.points,0),30+16+46);
 assert.equal(x.sprint.reduce((n,r)=>n+r.points,0),201+12+rules.stages[2].events.at(-1).points.reduce((a,b)=>a+b));
 assert.equal(x.raceTeams[0].places.length,3);
});
test('unfinished stage leaves Tanunda intact and inconsistent saves fail closed',()=>{
 const a=finishedSecond(),e=a.road2.engine;
 e.done=false;
 assert.deepEqual(run(a).rows,run(fixture()).rows);
 assert.throws(()=>validateUraidlaSave(a,rules.stages[2]));
 e.done=true;e.sprintHistory[0].rows[0].points++;
 assert.throws(()=>run(a));
});
test('withdrawals are excluded from GC but retained in prior results',()=>{
 const a=finishedSecond(),e=a.road2.engine;
 e.out.push(e.results.pop().i);e.sprintHistory.at(-1).rows.pop();
 const x=run(a);
 assert.equal(x.rows.length,14);
 assert.equal(x.rec.stages[1].results.length,15);
});
import {uraidlaStarters} from './uraidla.mjs';
test('Tanunda DNF stays in prologue but cannot restart in Uraidla',()=>{
 const a=finishedSecond(),e=a.road1.engine,b=a.road2.engine;
 e.out=[e.results.pop().i];
 e.r[14].pts-=legacyFinish[14];
 b.r=uraidlaStarters(a);
 b.results.pop();
 b.sprintHistory.at(-1).rows.pop();
 const x=run(a);
 assert.deepEqual(x.rec.stages.map(s=>s.results.length),[15,14,14]);
 assert.ok(!x.rows.some(r=>r.bib===15));
 e.out=[0];
 assert.throws(()=>run(a));
});
test('DNS and DNF across two stages preserve historical placings',()=>{
 const a=finishedSecond(),e=a.road1.engine,b=a.road2.engine;
 a.dns={1:{roll:41,bibs:[15]},2:{roll:70,bibs:[13]}};
 e.results.pop();e.r.pop();
 e.out=[e.results.pop().i];e.r[13].pts-=legacyFinish[13];
 b.r=uraidlaStarters(a);
 b.results.length=12;b.sprintHistory.at(-1).rows.length=12;
 assert.deepEqual(run(a).rec.stages.map(s=>s.results.length),[15,13,12]);
});
test('Legend 140 bibs keep historical clubs and never create guessed nations or youth',()=>{
 const riders=Array.from({length:140},(_,i)=>({bib:Math.floor(i/7)*10+i%7+1,name:'Legend '+i,team:'Club Legend '+Math.floor(i/7),country:'Non verificata',firstcycling_id:'legend:'+i,young:false}));
 const a={id:'tdu-2026',legend:true,riders,results:Object.fromEntries(riders.map(r=>[r.bib,{seconds:200+r.bib}]))};
 const x=tduTables(a,rules,{mode:'legend',riders});
 assert.equal(x.originalField,false);
 assert.equal(x.field[0].team,riders[0].team);
 assert.ok(x.field.every(r=>!r.young));
 assert.ok(x.teams.every(t=>t.id.startsWith('Club Legend')));
 assert.deepEqual(x.nations,[]);
});
