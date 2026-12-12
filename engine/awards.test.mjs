import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateAwards as calc} from './awards.mjs';
// Synthetic scales only; not official race rules.
const rules={status:'validated',enabled:true,events:{finish:{sprint:[10,5],uci:[20,10],bonusCs:[1000,600]},climb:{gpm:[5,3]},intermediate:{sprint:[3,2],bonusCs:[300,200]}}};
const events=[{id:'s1-f',type:'finish',order:[1,2]},{id:'s1-g',type:'climb',order:[2,1]},{id:'s1-i',type:'intermediate',order:[1,2]}];
test('separate award categories',()=>assert.deepEqual(calc(events,rules),[{bib:1,gpm:3,sprint:13,uci:20,bonusCs:1300},{bib:2,gpm:5,sprint:7,uci:10,bonusCs:800}]));
test('repeatable without mutation',()=>{const before=JSON.stringify([events,rules]);assert.deepEqual(calc(events,rules),calc(events,rules));assert.equal(JSON.stringify([events,rules]),before)});
test('duplicate event rejected',()=>assert.throws(()=>calc([events[0],events[0]],rules)));
test('duplicate rider rejected',()=>assert.throws(()=>calc([{...events[0],order:[1,1]}],rules)));
test('draft rules rejected',()=>assert.throws(()=>calc(events,{...rules,status:'draft'})));
test('unknown event rejected',()=>assert.throws(()=>calc([{...events[0],type:'unknown'}],rules)));
test('incomplete podium rejected',()=>assert.throws(()=>calc([{...events[0],order:[1]}],rules)));
