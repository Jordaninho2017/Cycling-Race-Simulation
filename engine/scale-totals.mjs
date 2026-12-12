export function scaleTotal(scale, classified=scale.length){
 if(!Array.isArray(scale)||scale.some(p=>!Number.isSafeInteger(p)||p<0)||!Number.isSafeInteger(classified)||classified<0)throw Error('Scala o classificati non validi');
 return scale.slice(0,classified).reduce((a,b)=>a+b,0);
}
