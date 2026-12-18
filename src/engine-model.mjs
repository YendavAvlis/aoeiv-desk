export const ENGINE='Stockfish 19 lite single (19.0.2)';
export const DEFAULT_DEPTH = 19;
export const ANALYSIS_DEPTHS = Object.freeze([8, 10, 12, 14, 16, 19]);
// UCI reports scores from the side to move. Convert exactly once to White perspective.
export function parseInfo(line,turn){
 if(!line.startsWith('info ')||/\b(?:upperbound|lowerbound)\b/.test(line))return null;
 const score=line.match(/\bscore (cp|mate) (-?\d+)\b/), depth=line.match(/\bdepth (\d+)\b/), pv=line.match(/\bpv (.+)$/), multi=line.match(/\bmultipv (\d+)\b/);
 if(!score||!depth||(multi&&multi[1]!=='1'))return null;
 return {kind:score[1],value:Number(score[2])*(turn==='b'?-1:1),depth:Number(depth[1]),pv:pv?pv[1].trim().split(/\s+/):[]};
}
export const formatEval=e=>!e?'—':e.kind==='mate'?(e.value===0?'Mate':`${e.value>0?'+':'−'}M${Math.abs(e.value)}`):`${e.value>0?'+':''}${(e.value/100).toFixed(2)}`;
export function moveLoss(before,after,side){
 if(before?.kind!=='cp'||after?.kind!=='cp')return null;
 return Math.max(0,(before.value-after.value)*(side==='b'?-1:1));
}
export function severity(cp){return cp==null?'Mate / unavailable':cp>=200?'Large swing':cp>=100?'Mistake candidate':cp>=50?'Inaccuracy candidate':'Small / none';}
export function fingerprint(pgn){let h=2166136261;for(let i=0;i<pgn.length;i++)h=Math.imul(h^pgn.charCodeAt(i),16777619);return `${pgn.length}:${h>>>0}`;}
export function validReport(r){return !!r&&typeof r.signature==='string'&&typeof r.engine==='string'&&Number.isFinite(r.at)&&ANALYSIS_DEPTHS.includes(r.depth)&&Array.isArray(r.positions)&&r.positions.length>0&&r.positions.length<=601&&r.positions.every(e=>e&&['cp','mate'].includes(e.kind)&&Number.isFinite(e.value)&&Number.isInteger(e.depth)&&e.depth>=0&&Array.isArray(e.pv)&&e.pv.every(x=>typeof x==='string'));}
export function reportMatches(r,pgn){return validReport(r)&&r.signature===fingerprint(pgn)&&r.engine===ENGINE;}
