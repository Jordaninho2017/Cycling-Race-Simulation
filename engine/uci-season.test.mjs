import test from 'node:test';
import assert from 'node:assert/strict';
import {seasonRanking} from './uci-season.mjs';
const entries=[{raceId:'a',eventId:'a:1',riderId:'x',points:60},{raceId:'b',eventId:'b:1',riderId:'x',points:40}];
const races=[{id:'a',status:'completed'},{id:'b',status:'active'}];
test('active points only in provisional ranking',()=>{const r=seasonRanking(entries,races);assert.equal(r.provisional[0].points,100);assert.equal(r.consolidated[0].points,60)});
test('completion consolidates without adding points twice',()=>{const r=seasonRanking(entries,races.map(x=>({...x,status:'completed'})));assert.deepEqual(r.provisional,r.consolidated);assert.equal(r.consolidated[0].points,100)});
test('rejects unknown races',()=>assert.throws(()=>seasonRanking(entries,races.slice(0,1))));
test('rejects duplicates across active and completed races',()=>assert.throws(()=>seasonRanking([...entries,entries[0]],races)));
