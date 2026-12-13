import {roadStarters} from './dns.mjs';
import {calculateAwards} from './awards.mjs';

export function uraidlaRoute(stage){
 const marks=stage.events.map(({km:k,kind,category})=>({k,...(kind==='gpm'?{g:Number(category)}:kind==='sprint'?{sprint:1}:{finish:1})}));
 // CRS game turns and light feeds, independent of the organiser's classifications.
 return [...Array.from({length:14},(_,j)=>({k:(j+1)*10,event:1})),
  ...[25,45,65,85,105,125].map(k=>({k,feed:1})),...marks].sort((a,b)=>a.k-b.k);
}
export function uraidlaResults(e,stage,riders,bonuses){
 const fail=()=>{throw Error('Tappa '+stage.stage+': ordine o storico della tappa incoerente')};
 if(!e.done||e.km!==stage.distance||e.r.length!==riders.length||!e.results.length||
   e.r.some((r,i)=>r.bib!==riders[i].bib)||e.sprintHistory?.length!==stage.events.length)fail();
 const finish=e.results.map(r=>r.i);
 const ids=finish.concat(e.out);
 if(ids.length!==riders.length||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!e.r[i]))fail();
 const scales={},events=[],passages=[];
 stage.events.forEach(({km,points,category,kind},j)=>{
  const h=e.sprintHistory[j],id='u'+j;
  const title=kind==='gpm'?'GPM · categoria '+category:kind==='finish'?'Arrivo finale':'Traguardo volante';
  if(h.title!==title||h.km!==km||!h.rows.length||h.rows.some((x,k)=>!Number.isInteger(x.i)||!e.r[x.i]||x.points!==(points[k]??0)))fail();
  if(kind==='finish'&&(h.rows.length!==finish.length||h.rows.some((x,k)=>x.i!==finish[k])))fail();
  if(kind!=='finish'&&h.rows.length!==points.length)fail();
  const order=h.rows.map(x=>e.r[x.i].bib);
  scales[id]=kind==='gpm'?{gpm:points}:{sprint:points.slice(0,order.length),bonusCs:bonuses[kind==='finish'?'finish':'intermediate'].slice(0,order.length).map(n=>n*100)};
  events.push({id,type:id,order});
  passages.push({kind,category,km,order});
 });
 const totals=calculateAwards(events,{...stage,events:scales});
 const results=e.results.map(({time,i},j)=>{
  if(!Number.isFinite(time)||time<0||(!j&&time!==0)||(j&&time<e.results[j-1].time))fail();
  const bib=e.r[i].bib;
  return {bib,gapCs:Math.round(time*100),bonusCs:totals.find(x=>x.bib===bib)?.bonusCs??0};
 });
 return {id:stage.stage===3?'nairne':'uraidla',results,totals,passages};
}

export function uraidlaStarters(a){return roadStarters(a,2)}

export function validateUraidlaSave(a,stage){
 const n=stage.stage,starters=roadStarters(a,n);
 const b=a['road'+n],e=b.engine;
 const fail=()=>{throw Error('Backup tappa '+n+' incompleto o incoerente')};
 if(a.id!=='tdu-2026'||!a['road'+(n-1)]?.engine?.done||b.stage!==n||b.rule!==33||!Array.isArray(b.deck)||
    b.deck.length!==40||new Set(b.deck).size!==40||b.deck.some(bib=>!starters.some(x=>x.bib===bib))||
    !Array.isArray(b.decisions)||b.decisions.length>40||b.decisions.some((x,i)=>x.bib!==b.deck[i])||
    (b.pending&&(b.pending.bib!==b.deck[b.decisions.length]||!Number.isInteger(b.pending.die)||b.pending.die<1||b.pending.die>10)))fail();
 if(!e)return;
 const route=uraidlaRoute(stage);
 if(b.decisions.length!==40||!e.officialRoad||e.stage!==n||!e.startDeck||b.deck.some((v,i)=>v!==e.startDeck[i])||
    e.r.length!==starters.length||e.r.some((r,i)=>r.bib!==starters[i].bib)||
    !Number.isInteger(e.index)||e.index<0||e.index>route.length||e.km!==(e.index?route[e.index-1].k:0))fail();
 const ids=e.groups.flat().concat(e.out);
 if(ids.length!==e.r.length||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!e.r[i]))fail();
}
