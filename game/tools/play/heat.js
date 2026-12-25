// Everything that holds fuel or gas, lit by a fire beside it instead of by a shot: it burns, goes up, and no frame fails
const o={bad:[],out:[]},F=W.fuel,done=new Set();W.creatures.max=0;W.people.max=0;W.god=true;
for(const L of W.stream.lots){if(done.size>12||performance.now()>150e3)break;if(!/gas|hardware|garage|barn|house|diner|warehouse|motel/.test(L.l.kind+L.l.plan))continue;const i=W.stream.lots.indexOf(L);if(L.l.kind==='house'&&i%9)continue;await GAME.go(L.x,L.z+14,0);step(5);
 for(const B of W.buildings)for(let k=0;k<B.n;k++){if(hyp(B.x-P.p.x,B.z-P.p.z)>60)break;const e=B.e?.[k]||B.ents?.[k];if(!e||e.dead)continue;const s=F.find(e);if(!s||s.st||done.has(s.k)||s.k==='hydrant')continue;done.add(s.k);try{F.heat(s,3);for(let n=0;n<40&&s.st!==3;n++)step(15);if(s.st!==3)o.bad.push(s.k+' never went up, '+s.st);}catch(x){o.bad.push(s.k+' '+x.stack.split('\n').slice(0,3).join(' '));}}}
o.out.push([...done].join(' '));return o;
