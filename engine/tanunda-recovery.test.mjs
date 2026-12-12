import test from 'node:test';
import assert from 'node:assert/strict';
import {recoverTanunda} from './tanunda-recovery.mjs';
function fixture(repaired){
 const riders=Array.from({length:15},(_,i)=>({bib:i+1}));
 const r=riders.map(x=>({...x,pts:0}));
 const results=r.map((_,i)=>({i,time:i}));
 const sprintHistory=[{title:'Traguardo volante',km:68.2,rows:[{i:3,points:5},{i:4,points:3},{i:5,points:1}]},{title:'Traguardo volante',km:99.7,rows:[{i:6,points:5},{i:7,points:3},{i:8,points:1}]}];
 [5,3,1].forEach((p,i)=>r[i].pts+=p);
 for(const h of sprintHistory)for(const x of h.rows)r[x.i].pts+=x.points;
 if(repaired)[25,20,16,13,11,10,9,8,7,6,5,4,3,2,1].forEach((p,i)=>r[i].pts+=p);
 return {riders,results:Object.fromEntries(riders.map(x=>[x.bib,{seconds:100+x.bib}])),road1:{engine:{r,results,sprintHistory,done:true,km:120.6,finishPointsV354:repaired}}};
}
test('legacy and repaired saves yield identical classifications',()=>assert.deepEqual(recoverTanunda(fixture(false)),recoverTanunda(fixture(true))));
test('recovers all bonus seconds without changing save',()=>{const a=fixture(true),before=JSON.stringify(a),out=recoverTanunda(a);assert.equal(out.bonuses.reduce((s,r)=>s+r.bonusCs,0),3800);assert.equal(out.rows.length,15);assert.equal(JSON.stringify(a),before)});
test('rejects inconsistent residual points',()=>{const a=fixture(false);a.road1.engine.r[0].pts++;assert.throws(()=>recoverTanunda(a))});
