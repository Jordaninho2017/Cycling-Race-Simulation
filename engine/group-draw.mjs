// Allocate D100 intervals by largest remainder, preserving the race order.
export function groupDraw(type,groups){
 const minimum=['attack','split','strong','protect','wind'].includes(type)?2:1;
 if(!['attack','split','strong','protect','wind','crash','single','mechanical','crisis','chase'].includes(type))return null;
 const rows=groups.flatMap((g,index)=>g.length>=minimum&&(type!=='chase'||index>0)?[{index,size:g.length}]:[]);
 const n=rows.length,total=rows.reduce((v,r)=>v+r.size,0);
 const scale=n>100?10000:100;
 const denom=10*n*total;
 let spare=scale;
 for(const r of rows){
  const numerator=scale*(9*total+n*r.size);
  r.slots=Math.floor(numerator/denom);
  r.remainder=numerator%denom;
  spare-=r.slots;
 }
 for(const r of [...rows].sort((a,b)=>b.remainder-a.remainder).slice(0,spare))r.slots++;
 let end=0;
 for(const r of rows){r.from=end+1;end+=r.slots;r.to=end}
 return {rows,scale};
}
export function drawnGroup(table,dice){
 if(!dice.every(x=>Number.isInteger(x)&&x>=1&&x<=100))throw Error('D100 non valido');
 if(dice.length!==(table.scale===100?1:2))return null;
 const value=table.scale===100?dice[0]:(dice[0]-1)*100+dice[1];
 return table.rows.find(r=>value>=r.from&&value<=r.to)??null;
}
