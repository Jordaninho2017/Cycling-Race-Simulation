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
// Convocations are planning decisions, not new ratings or race calculations.
// Weights are a provisional sporting model and sum to 100 for every role.
const legendRoleSpecs={
 gcShort:{label:'Capitano · generale',priority:135,weights:{HIL:26,MM:20,MTN:12,PRL:14,STA:10,RES:8,REC:10}},
 gcMountain:{label:'Capitano · generale',priority:135,weights:{MTN:34,MM:20,TTR:16,STA:10,RES:10,REC:10}},
 gcHilly:{label:'Capitano · collina',priority:135,weights:{HIL:40,MM:16,ACC:15,ATT:12,RES:9,STA:8}},
 gcCobble:{label:'Capitano · pavé',priority:135,weights:{COB:48,FLA:20,RES:14,STA:10,ACC:8}},
 gcSprint:{label:'Capitano · volata',priority:135,weights:{SPR:50,ACC:28,FLA:10,STA:7,RES:5}},
 climber:{label:'Scalatore',priority:105,weights:{MM:38,MTN:24,HIL:14,STA:10,RES:8,REC:6}},
 puncheur:{label:'Puncheur',priority:105,weights:{HIL:36,ACC:20,MM:15,ATT:12,STA:9,RES:8}},
 sprinter:{label:'Velocista',priority:120,weights:{SPR:50,ACC:28,FLA:10,STA:7,RES:5}},
 leadout:{label:'Ultimo uomo',priority:100,weights:{FLA:32,ACC:28,SPR:20,STA:12,RES:8}},
 prologue:{label:'Cronoman / passista',priority:105,weights:{PRL:38,TTR:25,FLA:20,RES:10,STA:7}},
 rouleur:{label:'Passista',priority:100,weights:{FLA:35,TTR:25,RES:18,STA:14,ATT:8}},
 domestique:{label:'Gregario di fondo',priority:100,weights:{FLA:30,STA:22,RES:20,REC:13,HIL:9,ATT:6}},
 cobble:{label:'Specialista pavé',priority:105,weights:{COB:45,FLA:20,RES:15,STA:12,ACC:8}}
};
export const LEGEND_RACE_PROFILES={
 tdu:{label:'Tour Down Under · colline, media montagna, volate e prologo',leaders:[0,3,2],roles:['gcShort','puncheur','climber','sprinter','leadout','prologue','domestique']},
 grandTour:{label:'Grande giro · montagne e cronometro',leaders:[0,4],roles:['gcMountain','climber','climber','climber','sprinter','rouleur','domestique']},
 hilly:{label:'Giro collinare',leaders:[0,4],roles:['gcHilly','climber','puncheur','puncheur','sprinter','rouleur','domestique']},
 cobbles:{label:'Classica sul pavé',leaders:[0,4],roles:['gcCobble','cobble','cobble','cobble','sprinter','rouleur','domestique']},
 flat:{label:'Corsa pianeggiante',leaders:[0,2],roles:['gcSprint','puncheur','sprinter','leadout','leadout','rouleur','domestique']}
};
export function legendRoleScore(rider,roleKey){
 const role=legendRoleSpecs[roleKey];if(!role)throw Error('Ruolo Legend non riconosciuto');
 return Object.entries(role.weights).reduce((sum,[key,w])=>sum+rider.attributes[key]*w,0)/100;
}
// Reserve the main leaders first; never sacrifice the best captain merely to improve
// the support average. Then optimise the remaining distinct riders jointly.
// Optional calendar inputs are supported without pretending that multiple races exist yet.
export function legendAssignRoles(riders,profileKey='tdu',{unavailableIds=[],starts={}}={}){
 const profile=LEGEND_RACE_PROFILES[profileKey];if(!profile)throw Error('Profilo gara Legend non riconosciuto');
 const unavailable=new Set(unavailableIds),seen=new Set();
 const pool=riders.filter(r=>r.eligible&&!unavailable.has(r.pcmId)).sort((a,b)=>Number(a.pcmId)-Number(b.pcmId));
 for(const r of pool){if(seen.has(r.pcmId))throw Error('Ciclista duplicato nel bacino di convocazione');seen.add(r.pcmId)}
 if(pool.length<profile.roles.length)throw Error('Squadra senza sette corridori disponibili');
 const n=profile.roles.length,full=(1<<n)-1;
 const utilities=new Map(pool.map(r=>{
  const count=Number(starts instanceof Map?starts.get(r.pcmId):starts[r.pcmId])||0;
  const penalty=Math.min(12,Math.max(0,count)*1.5);
  return [r.pcmId,profile.roles.map(key=>Math.round(legendRoleScore(r,key)*100)*legendRoleSpecs[key].priority-Math.round(penalty*10000))];
 }));
 const reserved=new Set(),fixed=Array(n).fill(null);
 let initialMask=0,initialUtility=0;
 for(const j of profile.leaders){
  const best=pool.filter(r=>!reserved.has(r.pcmId)).reduce((a,r)=>!a||utilities.get(r.pcmId)[j]>utilities.get(a.pcmId)[j]?r:a,null);
  fixed[j]=best;reserved.add(best.pcmId);initialMask|=1<<j;initialUtility+=utilities.get(best.pcmId)[j];
 }
 let dp=Array(full+1).fill(null);dp[initialMask]={utility:initialUtility,picks:fixed};
 for(const r of pool){
  if(reserved.has(r.pcmId))continue;
  const values=utilities.get(r.pcmId);
  const next=dp.slice();
  for(let mask=0;mask<=full;mask++){
   const prev=dp[mask];if(!prev)continue;
   for(let j=0;j<n;j++){
    if(mask&(1<<j))continue;
    const target=mask|(1<<j),utility=prev.utility+values[j];
    if(next[target]&&next[target].utility>=utility)continue;
    const picks=prev.picks.slice();picks[j]=r;next[target]={utility,picks};
   }
  }
  dp=next;
 }
 const result=dp[full];if(!result)throw Error('Impossibile assegnare tutti i ruoli');
 return result.picks.map((r,j)=>{
  const key=profile.roles[j],spec=legendRoleSpecs[key];
  return {riderId:r.pcmId,role:key,label:spec.label,score:legendRoleScore(r,key),keyStats:Object.entries(spec.weights).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k])=>[k,r.attributes[k]])};
 });
}
export function legendPlanTeam(team,profileKey='tdu',context={}){
 const roles=legendAssignRoles(team.eligible,profileKey,context);
 const prioritySum=roles.reduce((n,r)=>n+legendRoleSpecs[r.role].priority,0);
 return {teamId:team.id,riderIds:roles.map(r=>r.riderId),roles,fit:roles.reduce((n,r)=>n+r.score*legendRoleSpecs[r.role].priority,0)/prioritySum};
}
export function legendPropose(teams,profileKey='tdu',context={}){
 const available=new Set(context.unavailableIds||[]);
 const ready=teams.filter(t=>['WorldTour','ProTeam'].includes(t.category)&&t.eligible.filter(r=>!available.has(r.pcmId)).length>=7);
 const wt=ready.filter(t=>t.category==='WorldTour').map(t=>legendPlanTeam(t,profileKey,context));
 const pro=ready.filter(t=>t.category==='ProTeam').map(t=>legendPlanTeam(t,profileKey,context)).sort((a,b)=>b.fit-a.fit||Number(a.teamId)-Number(b.teamId));
 const plans=[...wt,...pro];
 if(plans.length<20)throw Error('Servono almeno 20 squadre con 7 ciclisti disponibili');
 return plans.slice(0,20);
}
export function legendField(teams,draft,profileKey='tdu'){
 if(!Array.isArray(draft)||draft.length!==20)throw Error('La startlist TDU prevede 20 squadre');
 const teamIds=new Set(),riderIds=new Set();
 return draft.flatMap(({teamId,riderIds:ids},j)=>{
  const t=teams.find(t=>t.id===teamId);
  if(!legendClubEligible(t)||teamIds.has(teamId)||!Array.isArray(ids)||ids.length!==7)throw Error('Squadra o organico non valido');
  teamIds.add(teamId);
  const chosen=ids.map(id=>{
   const r=t.eligible.find(r=>r.pcmId===id);
   if(!r||riderIds.has(id))throw Error('Corridore non convocabile o duplicato');
   riderIds.add(id);return r;
  });
  const roles=legendAssignRoles(chosen,profileKey);
  return roles.map((slot,i)=>{
   const r=chosen.find(r=>r.pcmId===slot.riderId);
   return {...r,bib:j*10+i+1,officialId:r.firstcycling_id,young:false,legendRole:slot.label,legendRoleKey:slot.role};
  });
 });
}

// Prestige is a sporting-planning setting, NOT a change to the UCI category or points.
export function legendCalendarRaces(rows){
 const majors=/^(Giro d'Italia|Tour de France|Vuelta a España|Milano-Sanremo|Ronde van Vlaanderen|Paris-Roubaix|Liège-Bastogne-Liège|Il Lombardia)$/;
 const important=/^(Paris-Nice|Tirreno-Adriatico|Volta a Catalunya|Itzulia Basque Country|Tour de Romandie|Tour Auvergne Rhône-Alpes|Tour de Suisse|Strade Bianche|Amstel Gold Race|Flèche Wallonne|Omloop Nieuwsblad|E3 Saxo Classic|In Flanders Fields|Dwars door Vlaanderen|Clásica San Sebastián|GP Québec|GP Montréal)$/;
 return rows.filter(r=>/^[12]\./.test(r[4])).map(([from,to,name,country,category])=>{
  const start='2026-'+from,end='2026-'+(to||from);
  const grandTour=/^(Giro d'Italia|Tour de France|Vuelta a España)$/.test(name);
  const profile=grandTour?'grandTour':/Ronde van Vlaanderen|Paris-Roubaix|Omloop|E3 Saxo|In Flanders|Dwars door|Strade Bianche|Renewi|Kuurne|Samyn/.test(name)?'cobbles':
   /Milano-Sanremo|Copenhagen Sprint|Tour of Bruges|Hamburg|Münsterland|Palma|Almería/i.test(name)?'flat':category.startsWith('2.')?'tdu':'hilly';
  const priority=majors.test(name)?'A+':important.test(name)?'A':category.endsWith('.UWT')?'B':category.endsWith('.Pro')?'C':'D';
  return {id:name,name,start,end,country,category,priority,profile,grandTour,days:Math.round((Date.parse(end)-Date.parse(start))/86400000)+1};
 });
}
export function legendClubEligible(team){return !!team&&['WorldTour','ProTeam','Continental'].includes(team.category)&&team.eligible.length>=7}
export function legendSeasonObjectives(team,races){
 // Plan major objectives first for every rider who is a protected team leader.
 // The rest of the race program remains a flexible proposal, not a finished calendar.
 const leaders=team.eligible.slice().sort((a,b)=>legendStrength(b)-legendStrength(a)||Number(a.pcmId)-Number(b.pcmId)).slice(0,3);
 const grandCandidates=leaders.filter(r=>r.attributes.MTN>=75&&legendRoleScore(r,'gcMountain')>=Math.max(...['gcHilly','gcCobble','gcSprint'].map(k=>legendRoleScore(r,k)))-3).sort((a,b)=>legendRoleScore(b,'gcMountain')-legendRoleScore(a,'gcMountain')||Number(a.pcmId)-Number(b.pcmId));
 const gtNames=['Tour de France',"Giro d'Italia",'Vuelta a España'];
 return leaders.map(rider=>{
  const keyFor=p=>LEGEND_RACE_PROFILES[p].roles[0];
  const major=races.filter(r=>r.priority==='A+'||r.priority==='A').map(r=>{
   const fit=legendRoleScore(rider,keyFor(r.profile));
   return {...r,fit};
  }).sort((a,b)=>(b.fit+(b.priority==='A+'?5:0))-(a.fit+(a.priority==='A+'?5:0))||a.start.localeCompare(b.start)||a.name.localeCompare(b.name));
  const objectives=[];let days=0,grand=0;
  const gcRank=grandCandidates.indexOf(rider),primary=major.find(x=>x.name===gtNames[gcRank]);
  // Split primary GC goals across the team; only the strongest all-round
  // GC leader can target two grand tours, never all three.
  const gtLimit=gcRank<0?0:gcRank===0&&rider.attributes.MTN>=79&&rider.attributes.TTR>=75?2:1;
  for(const race of primary?[primary,...major.filter(x=>x!==primary)]:major){
   if(objectives.length===5||days+race.days>50||race.grandTour&&grand>=gtLimit)continue;
   if(objectives.some(x=>{
    const gap=x.grandTour||race.grandTour?5:1;
    return Date.parse(race.start)<=Date.parse(x.end)+gap*86400000&&Date.parse(x.start)<=Date.parse(race.end)+gap*86400000;
   }))continue;
   objectives.push(race);days+=race.days;if(race.grandTour)grand++;
  }
  return {riderId:rider.pcmId,name:rider.name,objectives:objectives.sort((a,b)=>a.start.localeCompare(b.start)),days};
 });
}
export function legendPrestigePlan(team,race,races,context={}){
 const protectedLeaders=legendSeasonObjectives(team,races);
 const unavailable=new Set(context.unavailableIds||[]);
 const available=team.eligible.filter(r=>!unavailable.has(r.pcmId));
 if(available.length<7)throw Error('Squadra senza sette corridori disponibili');
 // For B races protect the two strongest leaders; C/D protect all three.
 // Allow only as many restrictions as roster depth permits, and leave the third
 // leader available for a B race. Manual selection bypasses policy, never identity.
 const protection=race.priority==='B'?2:['C','D'].includes(race.priority)?3:0;
 const rest=protectedLeaders.slice(0,protection).filter(l=>l.objectives.length&&!unavailable.has(l.riderId)).slice(0,available.length-7);
 const restIds=rest.map(l=>l.riderId);
 const plan=legendPlanTeam(team,race.profile,{...context,unavailableIds:[...unavailable,...restIds]});
 return {...plan,restIds,protectedLeaders};
}
export function legendPrestigePropose(teams,race,races,context={}){
 const available=new Set(context.unavailableIds||[]);
 const ready=teams.filter(t=>['WorldTour','ProTeam'].includes(t.category)&&t.eligible.filter(r=>!available.has(r.pcmId)).length>=7);
 const wt=ready.filter(t=>t.category==='WorldTour').map(t=>legendPrestigePlan(t,race,races,context));
 const pro=ready.filter(t=>t.category==='ProTeam').map(t=>legendPrestigePlan(t,race,races,context)).sort((a,b)=>b.fit-a.fit||Number(a.teamId)-Number(b.teamId));
 const plans=[...wt,...pro];
 if(plans.length<20)throw Error('Servono almeno 20 squadre con 7 ciclisti disponibili');
 return plans.slice(0,20);
}
// Only the confirmed valid field becomes a race. A draft can have incomplete slots.
export function legendDraftValid(teams,draft){
 if(!Array.isArray(draft)||draft.length!==20)return false;
 const seen=new Set(),riderIds=new Set();
 return draft.every(slot=>{
  const t=teams.find(t=>t.id===slot?.teamId);
  if(!legendClubEligible(t)||seen.has(t.id)||!Array.isArray(slot.riderIds)||slot.riderIds.length>7)return false;
  seen.add(t.id);
  return slot.riderIds.every(id=>{
   if(riderIds.has(id)||!t.eligible.some(r=>r.pcmId===id))return false;
   riderIds.add(id);return true;
  });
 });
}
