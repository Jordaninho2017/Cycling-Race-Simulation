import test from 'node:test';
import assert from 'node:assert/strict';
import {dnsCount,drawDns,dnsWeight,roadStarters} from './dns.mjs';
test('all DNS table slots and boundaries',()=>{
 const slots=[40,30,20,7,2,1].flatMap((n,i)=>Array(n).fill(i));
 slots.forEach((v,i)=>assert.equal(dnsCount(i+1),v));
 for(const n of [0,101,2.5])assert.throws(()=>dnsCount(n));
});
test('weighted selection without replacement or prior withdrawals',()=>{
 assert.deepEqual([65,64,54,44,34,24,14].map(dnsWeight),[1,2,3,4,5,6,8]);
 const riders=Array.from({length:50},(_,bib)=>({bib,energy:bib===1?10:80}));
 const a={riders,road1:{engine:{done:true,r:riders,results:riders.slice(1).map(r=>({i:r.bib}))}}};
 a.dns={2:drawDns(a,2,100,()=>0.1)};
 assert.equal(a.dns[2].bibs[0],1);
 assert.equal(roadStarters(a,2).length,44);
 assert.ok(roadStarters(a,2).every(r=>r.bib>1));
 a.dns[2].bibs[0]=0;
 assert.throws(()=>roadStarters(a,2));
});
