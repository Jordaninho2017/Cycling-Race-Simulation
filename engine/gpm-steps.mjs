// Pure replay. No new rolls and no writes to the race until the final confirmation.
export function* gpmSteps(groups,scores,bands,threshold){
 const best=g=>g.reduce((a,b)=>scores[b]>scores[a]?b:a);
 const diff=(a,b)=>Math.round((scores[a]-scores[b])*10)/10;
 function split(group){
  const leader=best(group),parts=[[],[],[],[]];
  for(const i of group){
   const gap=diff(leader,i);
   parts[gap<=bands[0]?0:gap<=bands[1]?1:gap<=bands[2]?2:3].push(i);
  }
  return parts.flatMap((ids,band)=>ids.length?[{ids,band}]:[]);
 }
 const queue=[],out=[];
 for(const [index,g] of groups.entries()){
  const parts=split(g);
  queue.push(...parts.map(p=>p.ids));
  yield {kind:'split',index,leader:best(g),parts};
 }
 yield {kind:'overview',groups:queue};
 for(const group of queue){
  let combined=group;
  while(out.length){
   const ahead=out.at(-1),a=best(ahead),b=best(combined),delta=diff(b,a);
   const caught=delta>=threshold;
   yield {kind:'compare',ahead,behind:combined,a,b,delta,caught};
   if(!caught)break;
   out.pop();
   combined=[...ahead,...combined];
  }
  const parts=split(combined);
  if(combined!==group)yield {kind:'regroup',parts,leader:best(combined)};
  out.push(...parts.map(p=>p.ids));
 }
 yield {kind:'final',groups:out};
}
