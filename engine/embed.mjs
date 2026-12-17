import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const rules=JSON.parse(read('../rules/tdu-2026-verified.json')).verified;
rules.stages=rules.stages.slice(0,4);
const modules=['dns','gpm-steps','group-draw','awards','classifications','tanunda-recovery','uci-ranking','uci-collective','uci-calendar','uraidla','tdu'];
const code=modules.map(m=>read(m+'.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
const file=new URL('../Cycling_Race_Simulation_V1.html',import.meta.url);
const html=readFileSync(file,'utf8');
const pattern=/\/\/ BEGIN CRS ENGINE[^]*?\/\/ END CRS ENGINE/g;
if(html.match(pattern)?.length!==1)throw Error('Marcatori motore mancanti o duplicati');
let next=html.replace(pattern,()=>`// BEGIN CRS ENGINE
${code}
const tduRules=${JSON.stringify(rules)};
function crsRankData(d){return tduTables(d.active,tduRules,d)}
// END CRS ENGINE`);
const legendPattern=/\/\/ BEGIN CRS LEGEND[^]*?\/\/ END CRS LEGEND/g;
if(html.match(legendPattern)?.length!==1)throw Error('Marcatori Legend mancanti o duplicati');
const legendCode=read('legend.mjs').replace(/^export /gm,'')+'\n'+read('legend-ui.js');
next=next.replace(legendPattern,()=>`// BEGIN CRS LEGEND\n${legendCode}\n// END CRS LEGEND`);
if(process.argv.includes('--write'))writeFileSync(file,next);
else if(html!==next)throw Error('Motore HTML diverso dai moduli: node engine/embed.mjs --write');
