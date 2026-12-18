import {parseInfo} from './engine-model.mjs';
// A single sequential UCI session. Cancellation destroys the worker, so stale
// bestmove messages cannot be attributed to another position or game.
export function createEngine(worker,{timeout}={}){
 let pending=null,closed=false;
 function fail(error){if(!pending)return;const p=pending;pending=null;clearTimeout(p.timer);p.reject(error);}
 function finish(value){if(!pending)return;const p=pending;pending=null;clearTimeout(p.timer);p.resolve(value);}
 function close(reason='Engine stopped'){if(closed)return;closed=true;fail(Error(reason));worker.terminate();}
 worker.onerror=e=>close(e.message||'Stockfish worker failed to load.');
 worker.onmessageerror=()=>close('Stockfish worker message error.');
 worker.onmessage=e=>{for(const line of String(e.data).split(/\r?\n/)){if(!pending)continue;try{pending.handle(line.trim());}catch(err){close(err.message||String(err));}}};
 function wait(handle,commands,limit=60000){if(closed)return Promise.reject(Error('Engine is closed.'));if(pending)return Promise.reject(Error('Engine is busy.'));return new Promise((resolve,reject)=>{pending={resolve,reject,handle,timer:setTimeout(()=>close('Engine timed out. Try a lower depth or reload.'),timeout??limit)};try{commands.forEach(c=>worker.postMessage(c));}catch(e){close(e.message||String(e));}});}
 async function ready(){await wait(l=>{if(l==='uciok')finish(null);},['uci']);await wait(l=>{if(l==='readyok')finish(null);},['setoption name Hash value 16','setoption name MultiPV value 1','ucinewgame','isready']);}
 // Give deep searches three minutes per position on slower devices.
 // Explicit timeouts still apply to both setup and evaluation.
 function evaluate(fen,depth,onProgress){const turn=fen.split(' ')[1];let latest=null;return wait(line=>{const info=parseInfo(line,turn);if(info&&(!latest||info.depth>=latest.depth)){latest=info;onProgress?.(info);}if(line.startsWith('bestmove ')){if(!latest){close('No exact evaluation was returned for this position.');return;}finish({...latest,best:line.split(/\s+/)[1]});}},[`position fen ${fen}`,`go depth ${depth}`],depth===19?180000:60000);}
 return {ready,evaluate,close};
}
