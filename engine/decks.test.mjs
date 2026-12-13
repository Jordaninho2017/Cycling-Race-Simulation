import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../Cycling_Race_Simulation_V1.html',import.meta.url),'utf8');
const block=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const {decks,keys,calc,deck}=runInNewContext(
 block('const labNames=', 'const labRules=')+
 block('function crsOfficialEventCalc(', 'function crsOfficialEventRender(')+
 '({decks:labDecks,keys:labReviewKeys,calc:crsOfficialEventCalc,deck:officialDeck})');
test('800 D100 slots resolve on a sample peloton without losing or duplicating riders',()=>{
 assert.equal(decks.length,8);
 const r=Array.from({length:30},(_,i)=>({name:'R'+i,attributes:Object.fromEntries(['HIL','FLA','ATT','RES','MM','MTN','COB'].map(k=>[k,i%2?80:63]))}));
 for(const [index,cards] of decks.entries()){
  assert.equal(cards.length,100);
  for(const [i,c] of cards.entries()){
   assert.equal(c.id,i+1);
   const result=calc(c,r,[[0,1],r.slice(2).map((_,j)=>j+2)],r.map(()=>70),['FLA','HIL','HIL','MM','MM','MTN','MTN','COB'][index],50,n=>Math.ceil(n/2),()=>0.33);
   const ids=result.groups.flat().concat(result.out);
   assert.equal(ids.length,30);
   assert.equal(new Set(ids).size,30);
   assert.ok(result.energy.every(v=>Number.isFinite(v)&&v>=0));
  }
 }
});
test('MM selection and crisis frequencies fall between HIL and MTN for each finish',()=>{
 for(const i of [3,4]){
  for(const types of [['split','strong'],['crisis','front']]){
   const count=k=>decks[k].filter(c=>types.includes(c.type)).length;
   assert.ok(count(i-2)<count(i)&&count(i)<count(i+2));
  }
  assert.ok(decks[i].some(c=>c.attr==='MM'));
  assert.ok(!decks[i].some(c=>c.attr==='COB'));
 }
});
test('preserve reviews and previous draws while routing new draws to MM/MM',()=>{
 assert.equal(keys.join(','),'0,1,2,mm-flat,mm-up,3,4,5');
 assert.equal(deck({}, {roll:null}),1);
 assert.equal(deck({stage:2},{roll:null}),4);
 assert.equal(deck({stage:2},{roll:44,official:{deck:1}}),1);
 assert.equal(deck({stage:2},{roll:44,drawnDeck:4}),4);
});
test('selection, attack and mechanical events affect the drawn group only',()=>{
 const base=Array.from({length:6},(_,i)=>({name:'R'+i,attributes:{ATT:85,MM:85,FLA:i===0?60:80,RES:70}}));
 for(const type of ['split','strong','attack','mechanical']){
  const result=calc({type,attr:'MM'},base,[[0,1],[2,3,4,5]],base.map(()=>70),'FLA',10,n=>n,()=>0.5,0);
  assert.equal(result.groups[0].length,1);
  assert.ok(result.groups.some(g=>g.slice(0,4).join()==='2,3,4,5'));
  assert.ok(result.energy.slice(2).every(v=>v===70));
 }
});
test('new road draws increase retirements without changing saved rolls',()=>{
 const simulate=(type,v,retirementRule=2)=>calc({type,retirementRule},[{name:'A'},{name:'B'}],[[0,1]],[70,70],'HIL',10,()=>v,()=>0);
 for(const type of ['single','crash','front','crisis']){
  const v=['single','crash'].includes(type)?2:6;
  assert.equal(simulate(type,v,1).out.length,0);
  const x=simulate(type,v);
  assert.equal(x.out.length,type==='crash'?2:1);
  assert.equal(x.groups.flat().length+x.out.length,2);
  assert.equal(simulate(type,v===2?3:5).out.length,0);
 }
});
