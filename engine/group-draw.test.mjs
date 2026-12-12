import test from 'node:test';
import assert from 'node:assert/strict';
import {groupDraw,drawnGroup} from './group-draw.mjs';
const groups=[5,12,98,20,5].map(length=>Array(length));
test('90/10 D100 allocation and all interval boundaries',()=>{
 const t=groupDraw('attack',groups);
 assert.deepEqual(t.rows.map(r=>r.slots),[18,19,25,20,18]);
 for(const r of t.rows)for(let i=r.from;i<=r.to;i++)assert.equal(drawnGroup(t,[i]).index,r.index);
 assert.throws(()=>drawnGroup(t,[0]));
 assert.throws(()=>drawnGroup(t,[101]));
});
test('isolated riders and preserved group numbering',()=>{
 const g=[[1],[2,3],[4]];
 for(const type of ['crash','single','mechanical','crisis'])assert.equal(groupDraw(type,g).rows.length,3);
 for(const type of ['attack','strong','split','protect','wind']){
  assert.equal(drawnGroup(groupDraw(type,g),[100]).index,1);
  assert.equal(groupDraw(type,[[0],[1]]).rows.length,0);
 }
 assert.equal(groupDraw('chase',g).rows[0].index,1);
 assert.equal(groupDraw('front',g),null);
});
test('each eligible group remains reachable even above 100 groups',()=>{
 for(let n=1;n<=140;n++){
  const t=groupDraw('crisis',Array.from({length:n},()=>[1]));
  assert.ok(t.rows.every(r=>r.slots>0));
  assert.equal(t.rows.at(-1).to,t.scale);
  assert.equal(drawnGroup(t,n>100?[100,100]:[100]).index,n-1);
 }
});
