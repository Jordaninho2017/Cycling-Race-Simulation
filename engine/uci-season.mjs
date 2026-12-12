import {individualRanking} from './uci-ranking.mjs';
export function seasonRanking(entries,races){
 const states=new Map();
 for(const race of races){
  if(typeof race.id!=='string'||!race.id||states.has(race.id)||!['active','completed'].includes(race.status))throw Error('Stato corsa non valido');
  states.set(race.id,race.status);
 }
 for(const entry of entries)if(!states.has(entry.raceId))throw Error('Corsa non registrata');
 const provisional=individualRanking(entries);
 const consolidated=individualRanking(entries.filter(e=>states.get(e.raceId)==='completed'));
 return {provisional,consolidated};
}
