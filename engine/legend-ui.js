// The URL chooses the edition for the lifetime of the page. A mode change reloads,
// so a race in memory can never be saved into the other season by changing a selector.
const crsIsLegend=new URLSearchParams(location.search).get('season')==='legend';
const crsEdition=crsIsLegend?'LEGEND':'2026';
const crsSeasonKey=crsIsLegend?'crs-official-legend':'crs-official-2026';
const legendCatalogKey='crs-legend-catalog-v1';
function crsScopedKey(key){return crsIsLegend?'crs-legend/'+key:key}
let legendCacheRaw=null,legendCacheRiders=[],legendDraft=null;
function legendGetBundle(){const raw=localStorage.getItem(legendCatalogKey);return raw?JSON.parse(raw):null}
function legendGetRiders(){
 const raw=localStorage.getItem(legendCatalogKey);
 if(!raw)return [];
 if(raw!==legendCacheRaw){legendCacheRiders=legendCatalog(JSON.parse(raw));legendCacheRaw=raw}
 return legendCacheRiders;
}
function legendCatalogId(){
 const raw=localStorage.getItem(legendCatalogKey);if(!raw)return null;
 let h=2166136261;for(let i=0;i<raw.length;i++)h=Math.imul(h^raw.charCodeAt(i),16777619);
 return (h>>>0).toString(16);
}
function legendHydrate(d){
 if(!d||d.mode!=='legend')throw Error('Salvataggio non appartenente a Legend');
 if(d.catalogId&&d.catalogId!==legendCatalogId())throw Error('Archivio Legend diverso da quello del salvataggio');
 if(d.active&&!d.catalogId)throw Error('Gara Legend priva di archivio');
 return {...d,riders:legendGetRiders()};
}
function legendStorage(d){
 const {riders,legendCatalog:bundle,...snapshot}=d;
 return JSON.stringify({...snapshot,catalogId:legendCatalogId()});
}
function legendBackupData(d){const {riders,...rest}=d;return {...rest,legendCatalog:legendGetBundle()}}
function legendValid(d){
 if(d.mode!=='legend'||!Array.isArray(d.riders)||!d.riders.every(r=>typeof r.pcmId==='string'&&r.firstcycling_id==='legend:'+r.pcmId))return false;
 if(!d.active)return true;
 const a=d.active,ids=new Map(d.riders.map(r=>[r.pcmId,r]));
 const groups=new Map();
 if(!Array.isArray(a.riders))return false;
 for(const r of a.riders){if(!Number.isInteger(r.bib)||r.bib<1||r.bib>197||r.bib%10<1||r.bib%10>7)return false;const block=Math.floor(r.bib/10);if(groups.has(block)&&groups.get(block)!==r.pcmTeamId)return false;groups.set(block,r.pcmTeamId)}
 if(groups.size!==20||new Set(groups.values()).size!==20)return false;
 return a.legend===true&&a.id==='tdu-2026'&&Array.isArray(a.riders)&&a.riders.length===140&&new Set(a.riders.map(r=>r.pcmId)).size===140&&new Set(a.riders.map(r=>r.bib)).size===140&&a.riders.every(r=>{
  const c=ids.get(r.pcmId);
  return c?.eligible&&r.firstcycling_id===c.firstcycling_id&&r.officialId===c.firstcycling_id&&r.name===c.name&&r.team===c.team&&r.pcmTeamId===c.pcmTeamId&&JSON.stringify(r.attributes)===JSON.stringify(c.attributes);
 });
}
async function legendImport(file){
 if(!file||!crsIsLegend)return;
 try{
  const bundle=JSON.parse(await file.text()),riders=legendCatalog(bundle);
  const old=seasonRead();
  if(old.active||old.archive.length)throw Error('La stagione ha già risultati: conserva l’archivio associato e usa il backup Legend');
  if(!confirm('Importare '+riders.length+' schede nell’archivio privato LEGEND? La stagione 2026 non verrà modificata.'))return;
  const previous=localStorage.getItem(legendCatalogKey);
  if(previous&&previous!==JSON.stringify(bundle))throw Error('Un altro archivio Legend è già associato al browser: conserva la sua copia prima di sostituirlo');
  try{
   localStorage.setItem(legendCatalogKey,JSON.stringify(bundle));legendCacheRaw=null;
   // An empty session has no historical data to migrate; associate the imported archive.
   const empty={schema:1,year:2026,mode:'legend',riders,archive:[],active:null};
   localStorage.setItem(crsSeasonKey,legendStorage(empty));
  }catch(e){if(previous!==null)localStorage.setItem(legendCatalogKey,previous);else localStorage.removeItem(legendCatalogKey);throw e}
  legendDraft=null;seasonSummary();legendHomeStatus();alert('Archivio Legend importato: '+riders.length+' ciclisti');
 }catch(e){alert('Importazione Legend non riuscita: '+e.message)}finally{if($('legendArchiveInput'))$('legendArchiveInput').value=''}
}
function legendHomeStatus(){
 if(!crsIsLegend||!$('legendOverview'))return;
 try{
  const d=seasonRead(),n=d.riders.filter(r=>r.eligible).length,teams=legendTeams(d.riders);
  $('legendOverview').textContent=d.riders.length?d.riders.length+' schede · '+n+' ammessi con evidenza di carriera · '+teams.length+' gruppi squadra. I non verificati restano nell’archivio.':'Importa CRS_Legend_Archivio_V358.json per preparare la stagione.';
  $('legendImportButton').disabled=!!d.active||d.archive.length>0;
 }catch(e){$('legendOverview').textContent='Archivio non leggibile: '+e.message}
}
function legendTeamsOpen(){
 const teams=legendTeams(seasonRead().riders),p=$('card');
 p.innerHTML='<h2>Squadre Legend · categorie provvisorie</h2><p>18 WorldTour e 16 ProTeam in base alla forza dei migliori sette ammessi. Le selezioni aggregate e i gruppi con meno di sette ammessi restano nell’archivio.</p><div style="max-height:58vh;overflow:auto"><table><tr><th>Squadra</th><th>Categoria</th><th>Ammessi / totale</th></tr>'+teams.map(t=>'<tr><td>'+esc(t.name)+'</td><td>'+esc(t.category)+'</td><td>'+t.eligible.length+' / '+t.total+'</td></tr>').join('')+'</table></div><button onclick="document.getElementById(&quot;card&quot;).close()">Chiudi</button>';
 if(!p.open)p.showModal();
}
function legendRoleTable(slot,t){
 const selected=slot.riderIds.map(id=>t.eligible.find(r=>r.pcmId===id)).filter(Boolean);
 if(selected.length!==7)return '<p class="muted">Completa i sette convocati per vedere l’assegnazione dei ruoli.</p><ul>'+selected.map(r=>'<li>'+esc(r.name)+'</li>').join('')+'</ul>';
 const roles=legendAssignRoles(selected,'tdu');
 return '<table style="font-size:13px;width:100%;margin:12px 0"><thead><tr><th>Ruolo nella gara</th><th>Ciclista</th><th>Valori decisivi</th><th>Idoneità</th></tr></thead><tbody>'+roles.map(r=>{
  const rider=selected.find(x=>x.pcmId===r.riderId);
  return '<tr data-role="'+esc(r.role)+'"><td>'+esc(r.label)+'</td><td><strong>'+esc(rider.name)+'</strong></td><td>'+r.keyStats.map(([k,v])=>esc(k)+' '+v).join(' · ')+'</td><td>'+r.score.toFixed(1).replace('.',',')+'</td></tr>';
 }).join('')+'</tbody></table>';
}
// Direct photo access for Legend; existing isolated storage and importer are reused.
function legendPrologueCalculation(v){
 return ['PRL '+v.prl+' + '+v.d1+' + '+v.d2+' = '+v.total,
  '330 − '+v.total+' = '+v.seconds+' s',
  'Tempo: '+Math.floor(v.seconds/60)+' min '+String(v.seconds%60).padStart(2,'0')+' s'];
}
function legendPhotoStatusText(){
 const d=seasonRead(),ids=new Set(d.riders.map(r=>String(r.firstcycling_id)));
 const count=[...privatePhotos.keys()].filter(k=>ids.has(k)).length;
 const field=d.active?.riders?.map(r=>String(r.firstcycling_id))??d.legendRosterDraft?.flatMap(t=>t.riderIds.map(id=>'legend:'+id));
 return count+' / '+ids.size+' foto archivio'+(field?' · '+field.filter(id=>privatePhotos.has(id)).length+' / '+field.length+' partenti con foto':'');
}
function legendPhotoButton(){
 if(!crsIsLegend)return '';
 return '<button type="button" onclick="document.getElementById(&quot;photoFolder&quot;).click()">Carica foto Legend</button><small class="legendPhotoStatus" aria-live="polite">'+esc(legendPhotoStatusText())+'</small>';
}
function legendProloguePhotoTools(r){
 if(!crsIsLegend)return '';
 return legendPhotoButton()+(r?'<button type="button" class="secondary" onclick="document.getElementById(&quot;legendRiderPhotoInput&quot;).click()">Foto del ciclista</button><input id="legendRiderPhotoInput" type="file" accept="image/png,image/jpeg,image/webp" data-card="'+esc(String(r.card_id))+'" hidden onchange="crsAssignPhoto(this.dataset.card,this)">':'');
}
function legendPhotoViewRefresh(){
 if(!crsIsLegend)return;
 const status=legendPhotoStatusText();
 document.querySelectorAll('.legendPhotoStatus').forEach(el=>el.textContent=status);
 // Update just the picture, not the prologue/dice controls or the confirmed field.
 document.querySelectorAll('[data-legend-photo]').forEach(el=>{
  const url=privatePhotos.get(el.dataset.legendPhoto);
  if(!url)return;
  if(el.tagName==='IMG'){if(el.getAttribute('src')!==url||el.hidden){el.src=url;el.hidden=false}document.querySelectorAll('[data-legend-placeholder]').forEach(p=>{if(p.dataset.legendPlaceholder===el.dataset.legendPhoto)p.hidden=true});return}
  let img=el.querySelector('img');
  if(!img){img=document.createElement('img');img.alt='Foto ciclista';img.style.cssText='width:76px;height:95px;object-fit:contain';el.replaceChildren(img)}
  if(img.getAttribute('src')!==url)img.src=url;
 });
}
function legendProloguePortrait(r,photo){
 if(!crsIsLegend)return photo?'<img src="'+esc(photo)+'" alt="Foto ciclista" onerror="this.hidden=true">':'<div class="tduAvatar">Foto non disponibile</div>';
 return '<img data-legend-photo="'+esc(String(r.firstcycling_id))+'" src="'+esc(photo||'')+'" alt="Foto ciclista" '+(photo?'':'hidden')+' onerror="this.hidden=true"><div class="tduAvatar" data-legend-placeholder="'+esc(String(r.firstcycling_id))+'" '+(photo?'hidden':'')+'>Foto non disponibile</div>';
}
function legendTduPlanning(){
 const races=legendCalendarRaces(calendar2026),race=races.find(r=>r.name==='Santos Tour Down Under');
 if(!race)throw Error('Tour Down Under non presente nel calendario');
 return {races,race};
}
function legendCompactDraft(draft){return draft.map(({teamId,riderIds})=>({teamId,riderIds:[...riderIds]}))}
function legendSaveDraft(next){
 const d=seasonRead(),teams=legendTeams(d.riders),draft=legendCompactDraft(next);
 if(d.active||!legendDraftValid(teams,draft))throw Error('Bozza non valida o gara già iniziata');
 d.legendRosterDraft=draft;seasonWrite(d);legendDraft=draft;
}
function legendAutomaticTeam(t){
 const {race,races}=legendTduPlanning();return legendPrestigePlan(t,race,races);
}
function legendObjectives(slot,t){
 const p=legendAutomaticTeam(t);
 return '<p style="font-size:13px;margin:6px 0"><strong>Riposo consigliato:</strong> '+(p.restIds.length?p.restIds.map(id=>esc(t.eligible.find(r=>r.pcmId===id).name)+(slot.riderIds.includes(id)?' (convocato da te)':'')).join(', '):'nessuno, organico ristretto')+'.</p><details><summary>Obiettivi stagionali indicativi dei leader</summary><ul>'+p.protectedLeaders.map(l=>'<li><strong>'+esc(l.name)+'</strong> · '+l.days+' giorni di obiettivi: '+esc(l.objectives.map(o=>o.name).join(', ')||'da definire')+'</li>').join('')+'</ul><p class="muted">Solo obiettivi principali, non giornate di gara già svolte o startlist confermate.</p></details>';
}
function legendRosterOpen(openSlot=null){
 if(!crsIsLegend)return;
 try{
  const d=seasonRead();if(d.active)return seasonContinue();
  if(!d.riders.length){$('legendArchiveInput').click();return}
  const teams=legendTeams(d.riders),{race,races}=legendTduPlanning();
  if(d.legendRosterDraft){
   if(!legendDraftValid(teams,d.legendRosterDraft))throw Error('Bozza salvata non valida: conserva il backup prima di procedere');
   legendDraft=legendCompactDraft(d.legendRosterDraft);
  }else legendSaveDraft(legendPrestigePropose(teams,race,races));
  const groups=teams.filter(legendClubEligible);
  const p=$('card');
  p.innerHTML='<h2>Tour Down Under · Startlist LEGEND</h2><p><strong>Priorità B · '+race.days+' giorni di gara.</strong> Proposta automatica: i due leader principali riposano se l’organico lo consente. I sette ruoli sono scelti in base al percorso. 18 WorldTour e 2 ProTeam proposte; puoi sostituire anche le WorldTour con una qualsiasi squadra reale completa del database, incluse le Continental.</p><p class="muted">Modifica liberamente squadre e corridori, anche i leader a riposo. La bozza viene conservata automaticamente. La scelta non modifica le schede o il regolamento.</p><div style="max-height:53vh;overflow:auto" id="legendRosterList">'+legendDraft.map((slot,j)=>{
   const t=groups.find(t=>t.id===slot.teamId),plan=legendAutomaticTeam(t);
   return '<details class="panel" '+(openSlot===j?'open':'')+'><summary id="legendSlot'+j+'">'+String(j+1).padStart(2,'0')+' · '+esc(t.name)+' · '+esc(t.category)+' · '+slot.riderIds.length+'/7</summary><label>Squadra <select aria-label="Sostituisci squadra '+(j+1)+'" style="max-width:100%" onchange="legendSwapTeam('+j+',this.value)">'+groups.filter(g=>g.id===t.id||!legendDraft.some(x=>x.teamId===g.id)).map(g=>'<option value="'+esc(g.id)+'" '+(g.id===t.id?'selected':'')+'>'+esc(g.name)+' · '+esc(g.category)+'</option>').join('')+'</select></label><div id="legendObjectives'+j+'">'+legendObjectives(slot,t)+'</div><div id="legendRoles'+j+'" style="overflow:auto">'+legendRoleTable(slot,t)+'</div><details><summary>Modifica i convocati</summary><div style="margin-top:8px;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px">'+t.eligible.map(r=>'<label style="display:block"><input type="checkbox" '+(slot.riderIds.includes(r.pcmId)?'checked':'')+' onchange="legendToggleRider('+j+',this.value,this.checked,this)" value="'+esc(r.pcmId)+'"> '+esc(r.name)+' · '+r.careerYear+(plan.restIds.includes(r.pcmId)?' · <strong>riposo consigliato</strong>':'')+'</label>').join('')+'</div></details><button class="secondary" onclick="legendResetTeam('+j+')">Ripristina proposta di questa squadra</button></details>';
  }).join('')+'</div><p id="legendDraftCount"></p><div class="toolbar"><button id="legendConfirmButton" onclick="legendConfirmStart()">Conferma e inizia il prologo</button><button onclick="legendRegenerate()">Rigenera proposta</button>'+legendPhotoButton()+'<button class="secondary" onclick="document.getElementById(&quot;card&quot;).close()">Chiudi (bozza salvata)</button></div>';
  if(!p.open)p.showModal();legendDraftStatus();
  if(Number.isInteger(openSlot))$('legendSlot'+openSlot)?.scrollIntoView({block:'nearest'});
 }catch(e){alert(e.message)}
}
function legendDraftStatus(changed=null){
 if($('legendDraftCount'))$('legendDraftCount').textContent=legendDraft.reduce((n,x)=>n+x.riderIds.length,0)+' / 140 corridori selezionati · bozza salvata';
 if($('legendConfirmButton'))$('legendConfirmButton').disabled=legendDraft.some(x=>x.riderIds.length!==7);
 legendPhotoViewRefresh();
 for(const [i,x] of legendDraft.entries()){const e=$('legendSlot'+i);if(e)e.textContent=e.textContent.replace(/\d+\/7$/,x.riderIds.length+'/7')}
 if(changed!==null){
  const t=legendTeams(seasonRead().riders).find(t=>t.id===legendDraft[changed].teamId),target=$('legendRoles'+changed);
  if(t&&target){target.innerHTML=legendRoleTable(legendDraft[changed],t);$('legendObjectives'+changed).innerHTML=legendObjectives(legendDraft[changed],t)}
 }
}
function legendSwapTeam(j,id){
 try{
  const teams=legendTeams(seasonRead().riders),t=teams.find(t=>t.id===id);
  if(!legendClubEligible(t)||legendDraft.some((x,i)=>i!==j&&x.teamId===id))throw Error('Squadra non disponibile');
  const next=legendCompactDraft(legendDraft);next[j]=legendAutomaticTeam(t);
  legendSaveDraft(next);legendRosterOpen(j);
 }catch(e){alert(e.message);legendRosterOpen(j)}
}
function legendResetTeam(j){
 try{
  if(!confirm('Ripristinare la proposta automatica solo per questa squadra?'))return;
  const t=legendTeams(seasonRead().riders).find(t=>t.id===legendDraft[j].teamId),next=legendCompactDraft(legendDraft);
  next[j]=legendAutomaticTeam(t);legendSaveDraft(next);legendRosterOpen(j);
 }catch(e){alert(e.message)}
}
function legendRegenerate(){
 try{
  if(!confirm('Sostituire tutte le convocazioni manuali con la proposta automatica?'))return;
  const {race,races}=legendTduPlanning();legendSaveDraft(legendPrestigePropose(legendTeams(seasonRead().riders),race,races));legendRosterOpen();
 }catch(e){alert(e.message)}
}
function legendToggleRider(j,id,checked,input){
 try{
  const next=legendCompactDraft(legendDraft),slot=next[j];
  if(checked){if(slot.riderIds.length>=7)throw Error('Prima deseleziona un corridore');if(!slot.riderIds.includes(id))slot.riderIds.push(id)}
  else slot.riderIds=slot.riderIds.filter(x=>x!==id);
  legendSaveDraft(next);legendDraftStatus(j);
 }catch(e){input.checked=!checked;alert(e.message)}
}
function legendConfirmStart(){
 try{
  const d=seasonRead();if(d.active)throw Error('Una gara è già in corso');
  const field=legendField(legendTeams(d.riders),d.legendRosterDraft);
  if(!confirm('Confermare la startlist Legend di 140 ciclisti? Inizia il prologo con le regole originali. Dopo la conferma la composizione resta fissa per tutta la gara.'))return;
  d.active={id:'tdu-2026',legend:true,name:'Tour Down Under · Legend',schema:1,stage:0,riders:field,selectionProfile:'tdu',selectionPriority:'B',results:{},history:[]};
  delete d.legendRosterDraft;
  seasonWrite(d);legendDraft=null;$('card').close();crsTduOpen()
 }catch(e){alert(e.message)}
}
function legendHomeInit(){
 if(!crsIsLegend)return;
 document.title='Cycling World V3.59.1 · LEGEND';
 $('card').style.width='min(750px, 90vw)';
 $('worldHome').querySelector('.panel h2').textContent='STAGIONE LEGEND · V3.59.1';
 $('worldHome').querySelector('.worldHero p').textContent='LEGEND · 1960–2026';
 const panel=$('worldHome').querySelector('.panel');
 panel.insertAdjacentHTML('beforeend','<div class="toolbar"><button id="legendImportButton" onclick="document.getElementById(&quot;legendArchiveInput&quot;).click()">Importa archivio Legend</button><button onclick="legendTeamsOpen()">Squadre e categorie</button>'+legendPhotoButton()+'<input id="legendArchiveInput" type="file" accept=".json,application/json" hidden onchange="legendImport(this.files[0])"></div><p id="legendOverview" class="muted"></p><p class="muted">Calendario 2026 parziale: prologo e tappe 1–3 del Tour Down Under configurati. Nazioni ed età reali da verificare.</p>');
 const tiles=[...$('worldHome').querySelectorAll('.worldTile')];
 for(const tile of tiles){
  const title=tile.querySelector('strong')?.textContent;
  if(title==='Calendario 2026')tile.querySelector('strong').textContent='Calendario Legend';
  if(title==='Ranking UCI e classifiche')tile.querySelector('strong').textContent='Ranking Legend e classifiche';
  if(title==='Squadre'){tile.disabled=false;tile.onclick=legendTeamsOpen;tile.querySelector('small').textContent='CATEGORIE PROVVISORIE'}
  if(title==='Carte evento')tile.hidden=true; // the existing separate lab uses the fixed 2026 test roster
  if(title==='Continua stagione')tile.querySelector('small').textContent='SALVATAGGIO LEGEND';
 }
 legendHomeStatus();
}
