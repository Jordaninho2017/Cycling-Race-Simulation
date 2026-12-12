import test from 'node:test';
import assert from 'node:assert/strict';
import {gpmSteps} from './gpm-steps.mjs';

const play=(g,s)=>[...gpmSteps(g,s,[8,15,22],4)];
test('exact boundaries and all four bands retain original ordering',()=>{
 const steps=play([[0,1,2,3,4,5,6]],[90,82,81.9,75,74.9,68,67.9]);
 assert.deepEqual(steps[0].parts.map(p=>p.ids),[[0,1],[2,3],[4,5],[6]]);
 assert.deepEqual(steps.at(-1).groups,[[0,1],[2,3],[4,5],[6]]);
});
test('catch threshold distinguishes 3.9 from 4 and records both leaders',()=>{
 const steps=play([[0],[1],[2]],[80,83.9,87.9]);
 assert.deepEqual(steps.filter(s=>s.kind==='compare').map(s=>[s.a,s.b,s.delta,s.caught]),[[0,1,3.9,false],[1,2,4,true],[0,2,7.9,true]]);
 assert.deepEqual(steps.at(-1).groups,[[0,1,2]]);
});
test('caught riders may lose contact again on the same rolls',()=>{
 const groups=[[0,1,2],[3]],scores=[82.8,73.5,68.2,80.3];
 const steps=play(groups,scores);
 assert.deepEqual(steps.find(s=>s.kind==='regroup').parts.map(p=>p.ids),[[1,3],[2]]);
 assert.deepEqual(steps.at(-1).groups,[[0],[1,3],[2]]);
 assert.deepEqual(groups,[[0,1,2],[3]]);
 assert.deepEqual(play(groups,scores),steps);
});
test('category four never splits or catches',()=>{
 const groups=[[0,1],[2]];
 assert.deepEqual([...gpmSteps(groups,[20,10,90],[Infinity,Infinity,Infinity],Infinity)].at(-1).groups,groups);
});
