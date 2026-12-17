// Legend catalog and start-list planning only. No race rules are defined here.
export const LEGEND_SCHEMA=1;
export const LEGEND_ATTRIBUTES=['MTN','MM','HIL','DHI','ATT','TTR','PRL','FLA','COB','SPR','ACC','STA','RES','REC'];
export const LEGEND_HEADER=['ID','Nome','Cognome','Squadra','ID_squadra','ID_regione','Data_nascita_PCM','Foto','MTN','MM','HIL','DHI','BA_PCM','TTR','PRL','FLA','COB','SPR','ACC','STA','RES','REC'];
export function legendNormalize(s){return String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
export function legendCsv(text){
 if(typeof text!=='string')throw Error('CSV Legend mancante');
 const lines=[];let row=[],value='',quote=false;
 text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){if(quote&&text[i+1]==='"'){value+='"';i++}else quote=!quote}
  else if(!quote&&c===';'){row.push(value);value=''}
  else if(!quote&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(value);if(row.some(Boolean))lines.push(row);row=[];value=''}
  else value+=c;
 }
 if(quote)throw Error('Virgolette CSV non chiuse');
 row.push(value);if(row.some(Boolean))lines.push(row);
 const header=lines.shift();
 if(JSON.stringify(header)!==JSON.stringify(LEGEND_HEADER))throw Error('Intestazione AllTimeDB non riconosciuta');
 const ids=new Set(),teams=new Map(),names=new Map();
 const raw=lines.map((r,j)=>{
  if(r.length!==header.length||!/^\d+$/.test(r[0])||ids.has(r[0])||!r[1]||!r[2]||!r[3]||!/^\d+$/.test(r[4]))throw Error('Anagrafica non valida alla riga '+(j+2));
  ids.add(r[0]);if(teams.has(r[4])&&teams.get(r[4])!==r[3])throw Error('ID squadra ambiguo');teams.set(r[4],r[3]);
  const key=legendNormalize(r[1]+' '+r[2]);names.set(key,(names.get(key)||0)+1);
  const values=r.slice(8).map(x=>/^\d+$/.test(x)?Number(x):NaN);
  if(values.some(x=>!Number.isInteger(x)||x<0||x>100))throw Error('Valore PCM non valido alla riga '+(j+2));
  return {r,key,values};
 });
 if(!raw.length)throw Error('Database Legend vuoto');
 return {raw,names};
}
// Evidence is a real race participation year, not the modified PCM birth year.
// Unknown names and ambiguous name matches remain in the archive and cannot start.
export function legendCatalog(bundle){
 if(!bundle||bundle.schema!==LEGEND_SCHEMA||bundle.kind!=='crs-legend-catalog'||!Array.isArray(bundle.evidence))throw Error('Archivio Legend non riconosciuto');
 const {raw,names}=legendCsv(bundle.csv), evidence=new Map();
 for(const e of bundle.evidence){
  if(!Array.isArray(e)||e.length!==4||typeof e[0]!=='string'||typeof e[1]!=='string'||!Number.isInteger(e[2])||e[2]<1960||e[2]>2026||typeof e[3]!=='string'||!e[3].trim()||evidence.has(e[0]))throw Error('Evidenza carriera Legend non valida');
  evidence.set(e[0],e);
 }
 return raw.map(({r,key,values})=>{
  const e=evidence.get(r[0]),verified=e&&legendNormalize(e[1])===key&&names.get(key)===1;
  const duplicate=names.get(key)>1;
  const missing=LEGEND_ATTRIBUTES.filter((k,i)=>values[i]===0);
  // Preserve all rows and every statistic; do not silently repair absent ratings.
  const excluded=key==='lancearmstrong';
  const status=duplicate?'Identità da verificare':excluded?'Esclusione richiesta in precedenza':missing.length?'Valori mancanti':verified?'Ammesso':'Carriera da verificare';
  return {card_id:'L'+r[0],firstcycling_id:'legend:'+r[0],pcmId:r[0],name:r[1]+' '+r[2],team:r[3],pcmTeamId:r[4],pcmRegion:r[5],pcmBirth:r[6],photoKey:r[7],photo_url:'',country:'Non verificata',age:null,
   attributes:Object.fromEntries(LEGEND_ATTRIBUTES.map((k,i)=>[k,values[i]])),BA_PCM:values[4],
   careerYear:verified?e[2]:null,careerSource:verified?e[3]:null,legendStatus:status,eligible:status==='Ammesso'};
 });
}
export function legendStrength(r){
 const a=r.attributes;
 return .7*Math.max(a.MTN,a.MM,a.HIL,a.FLA,a.COB,a.SPR,a.TTR)+.3*(a.STA+a.RES+a.REC)/3;
}
export function legendTeams(riders){
 const groups=new Map();
 const composites=/^(Asian Team|Belgique (?:'50-'80|Actuelle)|Classic Benelux|España (?:'60-'70|Clásica|Contemporánea)|France (?:'50 '60|'80 '90|Actuelle|Classique)|Gemengd Netherlands|Gemischt Germany|Italia (?:'50|Attuale|Classica)|Oceania|Sudamérica|Suisse Classique|UK|Young Stars)$/i;
 for(const r of riders){
  if(!groups.has(r.pcmTeamId))groups.set(r.pcmTeamId,{id:r.pcmTeamId,name:r.team,total:0,eligible:[],category:'Continental'});
  const g=groups.get(r.pcmTeamId);g.total++;if(r.eligible)g.eligible.push(r);
 }
 const rosterOrder=(a,b)=>legendStrength(b)-legendStrength(a)||Number(a.pcmId)-Number(b.pcmId);
 const teams=[...groups.values()];
 for(const t of teams){
  t.eligible.sort(rosterOrder);
  t.score=t.eligible.length>=7?t.eligible.slice(0,7).reduce((sum,r)=>sum+legendStrength(r),0)/7:0;
  if(composites.test(t.name))t.category='Selezione aggregata';
  else if(t.eligible.length<7)t.category='Da completare';
 }
 const ranked=teams.filter(t=>t.category==='Continental').sort((a,b)=>b.score-a.score||Number(a.id)-Number(b.id));
 ranked.forEach((t,i)=>{if(i<18)t.category='WorldTour';else if(i<34)t.category='ProTeam'});
 return [...ranked,...teams.filter(t=>t.category==='Da completare'||t.category==='Selezione aggregata').sort((a,b)=>a.name.localeCompare(b.name,'it'))];
}
export function legendPropose(teams){
 const ready=teams.filter(t=>t.category==='WorldTour'||t.category==='ProTeam');
 if(ready.length<20)throw Error('Servono almeno 20 squadre con 7 ciclisti ammessi');
 return ready.slice(0,20).map(t=>({teamId:t.id,riderIds:t.eligible.slice(0,7).map(r=>r.pcmId)}));
}
export function legendField(teams,draft){
 if(!Array.isArray(draft)||draft.length!==20)throw Error('La startlist TDU prevede 20 squadre');
 const teamIds=new Set(),riderIds=new Set();
 return draft.flatMap(({teamId,riderIds:ids},j)=>{
  const t=teams.find(t=>t.id===teamId);
  if(!t||!['WorldTour','ProTeam'].includes(t.category)||teamIds.has(teamId)||!Array.isArray(ids)||ids.length!==7)throw Error('Squadra o organico non valido');
  teamIds.add(teamId);
  return ids.map((id,i)=>{
   const r=t.eligible.find(r=>r.pcmId===id);
   if(!r||riderIds.has(id))throw Error('Corridore non convocabile o duplicato');
   riderIds.add(id);
   return {...r,bib:j*10+i+1,officialId:r.firstcycling_id,young:false};
  });
 });
}
