import test from 'node:test';
import assert from 'node:assert/strict';
import {legendCatalog,legendTeams,legendPropose,legendField,legendAssignRoles,legendPlanTeam,legendRoleScore,LEGEND_RACE_PROFILES,LEGEND_HEADER,legendCalendarRaces,legendSeasonObjectives,legendPrestigePlan,legendPrestigePropose,legendDraftValid} from './legend.mjs';
function bundle(){
 const rows=[],evidence=[];
 for(let t=1;t<=37;t++)for(let j=1;j<=8;j++){
  const id=String(t*100+j),name='Nome'+t+' Corridore'+j;
  rows.push([id,'Nome'+t,'Corridore'+j,'Club '+t,String(t),'201','20020101','photo'+id,...Array(14).fill(60+t%15)].join(';'));
  evidence.push([id,name,1970,'Test']);
 }
 return {schema:1,kind:'crs-legend-catalog',csv:[LEGEND_HEADER.join(';'),...rows].join('\n'),evidence};
}
test('import preserves ratings, uses actual year evidence, and maps BA to ATT',()=>{
 const b=bundle(),c=legendCatalog(b);
 assert.equal(c.length,296);assert.equal(c[0].attributes.ATT,c[0].BA_PCM);
 assert.equal(c[0].pcmBirth,'20020101');assert.equal(c[0].careerYear,1970);assert.equal(c[0].age,null);
 assert.equal(c[0].eligible,true);assert.equal(c[0].firstcycling_id,'legend:101');
 b.evidence=b.evidence.slice(1);assert.equal(legendCatalog(b)[0].eligible,false);
});
test('pre-1960, malformed stats and duplicate ID do not silently enter',()=>{
 const b=bundle();b.evidence[0][2]=1959;assert.throws(()=>legendCatalog(b),/Evidenza/);
 const x=bundle();x.csv+='\n'+x.csv.split('\n')[1];assert.throws(()=>legendCatalog(x),/Anagrafica/);
 const y=bundle();y.csv=y.csv.replace(/;61;61;61;61;/,';61;61;0;61;');assert.equal(legendCatalog(y)[0].eligible,false);
});
test('ambiguous name and absent evidence stay in the archive',()=>{
 const b=bundle();b.csv=b.csv.replace('102;Nome1;Corridore2;','102;Nome1;Corridore1;');
 const c=legendCatalog(b);assert.equal(c.length,296);assert.equal(c[0].eligible,false);assert.equal(c[1].eligible,false);
});
test('18 WorldTour, 16 ProTeam, editable 20x7 startlist without duplicates',()=>{
 const t=legendTeams(legendCatalog(bundle()));
 assert.equal(t.filter(t=>t.category==='WorldTour').length,18);
 assert.equal(t.filter(t=>t.category==='ProTeam').length,16);
 assert.equal(t.filter(t=>t.category==='Continental').length,3);
 const draft=legendPropose(t),f=legendField(t,draft);
 assert.equal(f.length,140);assert.equal(new Set(f.map(r=>r.pcmId)).size,140);
 assert.equal(new Set(f.map(r=>r.bib)).size,140);
 assert.equal(f[0].officialId,f[0].firstcycling_id);assert.equal(f[0].young,false);
 draft[0].riderIds[1]=draft[0].riderIds[0];assert.throws(()=>legendField(t,draft),/duplicato/);
});

function specialist(id,ratings={}){
 return {pcmId:String(id),eligible:true,attributes:{...Object.fromEntries(['MTN','MM','HIL','DHI','ATT','TTR','PRL','FLA','COB','SPR','ACC','STA','RES','REC'].map(k=>[k,65])),...ratings}};
}
test('route-specific leader, specialist coverage, and distinct riders',()=>{
 const roster=[
  specialist(1,{HIL:90,MM:90,MTN:82,PRL:82,STA:80,RES:80,REC:80}),
  specialist(2,{MTN:99,MM:90,HIL:75}),
  specialist(3,{SPR:94,ACC:94,FLA:83}),
  specialist(4,{FLA:93,ACC:81,SPR:80}),
  specialist(5,{PRL:96,TTR:96,FLA:85}),
  specialist(6,{HIL:87,ACC:90,ATT:89}),
  specialist(7,{FLA:83,STA:92,RES:90,REC:86}),
  specialist(8,{COB:99,FLA:80,RES:70}),
  specialist(9,{COB:98,FLA:81,RES:69}),
  specialist(10,{COB:97,FLA:82,RES:68}),
  specialist(11,{COB:96,FLA:83,RES:67}),
 ];
 const plan=legendPlanTeam({id:'x',eligible:roster});
 assert.equal(plan.roles.length,7);
 assert.deepEqual(plan.roles.map(x=>x.role),LEGEND_RACE_PROFILES.tdu.roles);
 assert.equal(new Set(plan.riderIds).size,7);
 assert.equal(plan.roles[0].riderId,'1');
 assert.equal(plan.roles[2].riderId,'2');
 assert.equal(plan.roles[3].riderId,'3');
 assert.equal(plan.roles[5].riderId,'5');
 const pave=legendPlanTeam({id:'x',eligible:roster},'cobbles');
 assert.ok(pave.riderIds.filter(id=>['8','9','10','11'].includes(id)).length>=3);
 assert.notDeepEqual(pave.riderIds,plan.riderIds);
 assert.deepEqual(legendPlanTeam({id:'x',eligible:roster.slice().reverse()}),plan);
 const available=legendAssignRoles(roster,'tdu',{unavailableIds:['1','2']});
 assert.ok(available.every(x=>!['1','2'].includes(x.riderId)));
 assert.throws(()=>legendAssignRoles(roster.slice(0,6)),/sette/);
 const manuallyChosen=roster.slice(4);
 assert.deepEqual(legendAssignRoles(manuallyChosen).map(x=>x.riderId).sort(),manuallyChosen.map(x=>x.pcmId).sort());
});
test('rotation parameter can avoid overusing a tied captain without altering scores',()=>{
 const roster=Array.from({length:8},(_,i)=>specialist(i+1));
 assert.equal(legendAssignRoles(roster)[0].riderId,'1');
 const rotated=legendAssignRoles(roster,'tdu',{starts:{1:20}});
 assert.equal(rotated[0].riderId,'2');
 assert.ok(rotated.every(x=>x.score===65));
 assert.equal(legendRoleScore(roster[0],'gcShort'),65);
});

const testRaces=legendCalendarRaces([
 ['01-20','01-25','Santos Tour Down Under','AUS','2.UWT'],
 ['03-08','03-15','Paris-Nice','FRA','2.UWT'],
 ['03-09','03-15','Tirreno-Adriatico','ITA','2.UWT'],
 ['04-05','','Ronde van Vlaanderen','BEL','1.UWT'],
 ['04-12','','Paris-Roubaix','FRA','1.UWT'],
 ['04-26','','Liège-Bastogne-Liège','BEL','1.UWT'],
 ['05-08','05-31',"Giro d'Italia",'ITA','2.UWT'],
 ['07-04','07-26','Tour de France','FRA','2.UWT'],
 ['08-22','09-13','Vuelta a España','ESP','2.UWT'],
 ['10-10','','Il Lombardia','ITA','1.UWT'],
 ['02-07','02-11','Tour of Oman','OMA','2.Pro'],
 ['02-04','02-08','Étoile de Bessèges','FRA','2.1'],
 ['09-20','09-27','Campionati mondiali su strada','CAN','CM'],
]);
test('prestige is separate from UCI category; objective days and overlaps are bounded',()=>{
 assert.equal(testRaces.length,12);assert.equal(testRaces[0].priority,'B');
 assert.equal(testRaces[0].category,'2.UWT');assert.equal(testRaces[0].days,6);
 assert.equal(testRaces.find(r=>r.name==='Tour de France').priority,'A+');
 assert.equal(testRaces.find(r=>r.name==='Paris-Nice').priority,'A');
 assert.equal(testRaces.at(-2).priority,'C');assert.equal(testRaces.at(-1).priority,'D');
 const riders=Array.from({length:12},(_,i)=>specialist(i+1,i<3?Object.fromEntries(['MTN','MM','HIL','TTR','PRL','STA','RES','REC'].map(k=>[k,90-i])):{}));
 const team={id:'a',category:'WorldTour',eligible:riders};
 const ls=legendSeasonObjectives(team,testRaces);
 assert.equal(ls[0].objectives.some(r=>r.name==='Tour de France'),true);
 for(const l of ls){
  assert.ok(l.days<=50);assert.ok(l.objectives.filter(r=>r.grandTour).length<=2);
  assert.ok(l.objectives.every((r,i)=>!i||r.start>l.objectives[i-1].end));
 }
 const plan=legendPrestigePlan(team,testRaces[0],testRaces);
 assert.deepEqual(plan.restIds,['1','2']);
 assert.ok(!plan.riderIds.includes('1')&&!plan.riderIds.includes('2'));
 const major=legendPrestigePlan(team,testRaces.find(r=>r.name==='Tour de France'),testRaces);
 assert.ok(major.riderIds.includes('1'));
 const short=legendPrestigePlan({...team,eligible:riders.slice(0,7)},testRaces[0],testRaces);
 assert.deepEqual(short.restIds,[]);assert.equal(short.riderIds.length,7);
});
test('manual draft can invite a Continental and recall a protected champion, but not duplicate riders or teams',()=>{
 const t=legendTeams(legendCatalog(bundle()));
 const proposal=legendPrestigePropose(t,testRaces[0],testRaces);
 const continental=t.find(x=>x.category==='Continental');
 const manual=legendPrestigePlan(continental,testRaces[0],testRaces);
 assert.ok(manual.restIds.length);
 manual.riderIds[0]=manual.restIds[0];
 proposal[0]=manual;
 assert.equal(legendDraftValid(t,proposal),true);
 assert.equal(legendField(t,proposal).length,140);
 assert.ok(legendField(t,proposal).some(r=>r.pcmId===manual.restIds[0]));
 const incomplete=structuredClone(proposal);incomplete[0].riderIds.pop();
 assert.equal(legendDraftValid(t,incomplete),true);
 assert.throws(()=>legendField(t,incomplete),/organico/);
 const dup=structuredClone(proposal);dup[0].riderIds[1]=dup[0].riderIds[0];
 assert.equal(legendDraftValid(t,dup),false);
 const dupTeam=structuredClone(proposal);dupTeam[1]=dupTeam[0];
 assert.equal(legendDraftValid(t,dupTeam),false);
});
