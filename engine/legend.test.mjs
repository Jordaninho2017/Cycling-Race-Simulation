import test from 'node:test';
import assert from 'node:assert/strict';
import {legendCatalog,legendTeams,legendPropose,legendField,LEGEND_HEADER} from './legend.mjs';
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
