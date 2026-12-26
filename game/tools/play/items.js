// Every thing in the toolbox can be made on this map, and none has a hole where a number should be. MAP=city|snow|harbor
const C=W.creative,bad=[];W.ui.playing=true;for(const it of C.items){if(it.tab==='weapons')continue;try{const T=C.fresh(it);if(!T.bb?.every(Number.isFinite))bad.push(it.id+' has no size '+JSON.stringify(T.bb));for(const p of T.ps||[])if(![...p.p,...p.s,...(p.r||[])].every(Number.isFinite)){bad.push(it.id+' has a broken piece '+JSON.stringify([p.p,p.s]));break;}}catch(e){bad.push(it.id+' '+String(e).slice(0,90));}}
return{n:C.items.length,bad};
