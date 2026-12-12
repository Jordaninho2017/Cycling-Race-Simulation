import test from 'node:test';
import assert from 'node:assert/strict';
import {uciCalendar} from './uci-calendar.mjs';
const people=['a','b'].map(riderId=>({riderId,teamId:riderId,nationId:riderId}));
const race={id:'r',editionKey:'R',end:'2026-01-25',season:2026,entries:['a','b'].map((riderId,i)=>({riderId,points:10,eventId:'gc',finalPlace:2-i}))};
test('Tuesday cutoff, individual, team and nation tiebreak',()=>{
 const monday=uciCalendar([race],null,people,'2026-01-26');
 assert.equal(monday.published.points.length,0);
 const tuesday=uciCalendar([race],null,people,'2026-01-27');
 assert.deepEqual(tuesday.provisional,tuesday.published);
 assert.equal(tuesday.published.points[0].riderId,'b');
 for(const k of ['teams','nations'])assert.equal(tuesday.published[k][0].id,'b');
});
test('late results, rolling expiry and rescheduled editions',()=>{
 const previous={...race,season:2025,end:'2025-01-01'};
 assert.equal(uciCalendar([previous],null,people,'2026-01-21').provisional.points.length,0);
 const held={...previous,nextEditionEnd:'2026-01-25'};
 const result=uciCalendar([held],null,people,'2026-01-21');
 assert.equal(result.provisional.teams.length,0);
 assert.equal(result.provisional.points.length,2);
 assert.equal(uciCalendar([{...race,received:'2026-01-28'}],null,people,'2026-01-29').published.points.length,0);
});
test('no duplicate editions or silently repeated points',()=>{
 assert.throws(()=>uciCalendar([race,race],null,people,'2026-01-28'));
 const older={...race,id:'old',end:'2025-12-01'};
 assert.equal(uciCalendar([older,race],null,people,'2026-01-28').published.points[0].points,10);
});
