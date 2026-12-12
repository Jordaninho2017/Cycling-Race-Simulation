import test from 'node:test';
import assert from 'node:assert/strict';
import {scaleTotal} from './scale-totals.mjs';
test('candidate Tanunda finish totals 183',()=>assert.equal(scaleTotal([30,25,22,19,17,15,13,11,9,7,5,4,3,2,1]),183));
test('legacy finish totals 140',()=>assert.equal(scaleTotal([25,20,16,13,11,10,9,8,7,6,5,4,3,2,1]),140));
test('short field only awards available places',()=>assert.equal(scaleTotal([5,3,2],2),8));
test('empty field awards zero',()=>assert.equal(scaleTotal([5,3,2],0),0));
test('rejects invalid scales and counts',()=>{assert.throws(()=>scaleTotal([5,-1]));assert.throws(()=>scaleTotal([5],-1));});
