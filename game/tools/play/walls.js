const s=W.town.spawn;const o=[];o.push('spawn '+JSON.stringify(s),Object.keys(W.town).join());
const L=lots();o.push(Object.keys(L[0]).join(),JSON.stringify(L[0].l).slice(0,900),JSON.stringify(L[0].hd).slice(0,600));const M={};for(const q of L){const k=q.l.kind+'|'+q.plan+'|'+(q.l.pal?.wall||'')+'|'+(q.l.age??'');(M[k]=M[k]||[]).push([Math.round(q.x),Math.round(q.z),+(q.yaw||0).toFixed(2)]);}
const PP={};for(const q of L){(PP[q.plan]=PP[q.plan]||[q.l.kind,[]])[1].push([Math.round(q.x),Math.round(q.z),+(q.yaw||0).toFixed(1)]);}for(const k in PP)o.push(k+' '+PP[k][0]+' '+PP[k][1].length+' '+JSON.stringify(PP[k][1].slice(0,3)));
const pk={};for(const p of W.stream.props)pk[p.p.kind||p.p.k]=(pk[p.p.kind||p.p.k]||0)+1;o.push(JSON.stringify(pk),JSON.stringify(W.stream.props[0].p).slice(0,500));
const f=W.stream.props.find(p=>/fence/.test(p.p.kind||p.p.k));o.push(JSON.stringify(f&&f.p));o.push(JSON.stringify([...new Set(W.town.under?.map(u=>u.k)||[])]));return o.join('\n');
