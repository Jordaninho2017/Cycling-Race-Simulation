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
function legendRosterOpen(){
 if(!crsIsLegend)return;
 try{
  const d=seasonRead();if(d.active)return seasonContinue();
  if(!d.riders.length){$('legendArchiveInput').click();return}
  const teams=legendTeams(d.riders);
  legendDraft??=legendPropose(teams,'tdu');
  const groups=teams.filter(t=>['WorldTour','ProTeam'].includes(t.category));
  const p=$('card');
  p.innerHTML='<h2>Tour Down Under · Startlist LEGEND</h2><p><strong>Selezione per percorso:</strong> '+esc(LEGEND_RACE_PROFILES.tdu.label)+'. Ogni squadra schiera un capitano, un puncheur, uno scalatore, un velocista, un ultimo uomo, un cronoman/passista e un gregario di fondo.</p><p class="muted">20 squadre × 7. Le due ProTeam automatiche sono scelte per idoneità al percorso. Prima vengono scelti il capitano, il velocista e lo scalatore; poi si cerca la migliore combinazione per gli altri ruoli, senza doppioni. L’indice di idoneità riguarda la convocazione e non modifica i valori delle schede né i dadi. Apri una squadra per vedere o modificare la formazione.</p><div style="max-height:53vh;overflow:auto">'+legendDraft.map((slot,j)=>{
   const t=groups.find(t=>t.id===slot.teamId);
   return '<details class="panel"><summary id="legendSlot'+j+'">'+String(j+1).padStart(2,'0')+' · '+esc(t.name)+' · '+esc(t.category)+' · '+slot.riderIds.length+'/7</summary><label>Squadra <select style="max-width:100%" onchange="legendSwapTeam('+j+',this.value)">'+groups.filter(g=>g.id===t.id||!legendDraft.some(x=>x.teamId===g.id)).map(g=>'<option value="'+esc(g.id)+'" '+(g.id===t.id?'selected':'')+'>'+esc(g.name)+' · '+esc(g.category)+'</option>').join('')+'</select></label><div id="legendRoles'+j+'" style="overflow:auto">'+legendRoleTable(slot,t)+'</div><details><summary>Modifica i convocati</summary><div style="margin-top:8px;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px">'+t.eligible.map(r=>'<label style="display:block"><input type="checkbox" '+(slot.riderIds.includes(r.pcmId)?'checked':'')+' onchange="legendToggleRider('+j+',this.value,this.checked,this)" value="'+esc(r.pcmId)+'"> '+esc(r.name)+' · '+r.careerYear+'</label>').join('')+'</div></details></details>';
  }).join('')+'</div><p id="legendDraftCount"></p><div class="toolbar"><button onclick="legendConfirmStart()">Conferma e inizia il prologo</button><button onclick="legendDraft=null;legendRosterOpen()">Rigenera proposta</button><button class="secondary" onclick="document.getElementById(&quot;card&quot;).close()">Chiudi</button></div>';
  if(!p.open)p.showModal();legendDraftStatus();
 }catch(e){alert(e.message)}
}
function legendDraftStatus(changed=null){
 if($('legendDraftCount'))$('legendDraftCount').textContent=legendDraft.reduce((n,x)=>n+x.riderIds.length,0)+' / 140 corridori selezionati';
 for(const [i,x] of legendDraft.entries()){const e=$('legendSlot'+i);if(e)e.textContent=e.textContent.replace(/\d+\/7$/,x.riderIds.length+'/7')}
 if(changed!==null){
  const t=legendTeams(seasonRead().riders).find(t=>t.id===legendDraft[changed].teamId),target=$('legendRoles'+changed);
  if(t&&target)target.innerHTML=legendRoleTable(legendDraft[changed],t);
 }
}
function legendSwapTeam(j,id){
 const teams=legendTeams(seasonRead().riders),t=teams.find(t=>t.id===id);
 if(!t||!['WorldTour','ProTeam'].includes(t.category)||legendDraft.some((x,i)=>i!==j&&x.teamId===id))return;
 legendDraft[j]=legendPlanTeam(t,'tdu');legendRosterOpen();
}
function legendToggleRider(j,id,checked,input){
 const slot=legendDraft[j];
 if(checked){if(slot.riderIds.length>=7){input.checked=false;alert('Prima deseleziona un corridore');return}if(!slot.riderIds.includes(id))slot.riderIds.push(id)}
 else slot.riderIds=slot.riderIds.filter(x=>x!==id);
 legendDraftStatus(j);
}
function legendConfirmStart(){
 try{
  const d=seasonRead();if(d.active)throw Error('Una gara è già in corso');
  const field=legendField(legendTeams(d.riders),legendDraft);
  if(!confirm('Confermare la startlist Legend di 140 ciclisti? Inizia il prologo con le regole originali.'))return;
  d.active={id:'tdu-2026',legend:true,name:'Tour Down Under · Legend',schema:1,stage:0,riders:field,selectionProfile:'tdu',results:{},history:[]};
  seasonWrite(d);legendDraft=null;$('card').close();crsTduOpen()
 }catch(e){alert(e.message)}
}
function legendHomeInit(){
 if(!crsIsLegend)return;
 document.title='Cycling World V3.58.1 · LEGEND';
 $('card').style.width='min(750px, 90vw)';
 $('worldHome').querySelector('.panel h2').textContent='STAGIONE LEGEND · V3.58.1 (sviluppo)';
 $('worldHome').querySelector('.worldHero p').textContent='LEGEND · 1960–2026';
 const panel=$('worldHome').querySelector('.panel');
 panel.insertAdjacentHTML('beforeend','<div class="toolbar"><button id="legendImportButton" onclick="document.getElementById(&quot;legendArchiveInput&quot;).click()">Importa archivio Legend</button><button onclick="legendTeamsOpen()">Squadre e categorie</button><input id="legendArchiveInput" type="file" accept=".json,application/json" hidden onchange="legendImport(this.files[0])"></div><p id="legendOverview" class="muted"></p><p class="muted">Calendario 2026 parziale: prologo e tappe 1–3 del Tour Down Under configurati. Nazioni ed età reali da verificare.</p>');
 const tiles=[...$('worldHome').querySelectorAll('.worldTile')];
 for(const tile of tiles){
  const title=tile.querySelector('strong')?.textContent;
  if(title==='Squadre'){tile.disabled=false;tile.onclick=legendTeamsOpen;tile.querySelector('small').textContent='CATEGORIE PROVVISORIE'}
  if(title==='Carte evento')tile.hidden=true; // the existing separate lab uses the fixed 2026 test roster
  if(title==='Continua stagione')tile.querySelector('small').textContent='SALVATAGGIO LEGEND';
 }
 legendHomeStatus();
}
