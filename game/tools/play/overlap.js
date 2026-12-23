// The player step while standing inside furniture: ms at each of the pieces nearest the middle of a few houses.
{let k=0;for(const L of lots().filter(L=>L.l.kind==='house').slice(0,40).filter((_,i)=>i%8===0)){const B=await visit(L);solidAll(B);const f=[];for(let i=0;i<B.n&&f.length<14;i+=7)if(B.ps[i].in&&!B.ps[i].sup&&B.ps[i].grp&&B.ps[i].p[1]<1.2&&Math.max(...B.ps[i].s)>.4)f.push(i);
 const v=[];for(const i of f){const w=B.world(B.ps[i].p);GAME.teleport(w.x,w.z,0,B.y+.6);step(12);const t=[];for(let j=0;j<20;j++){W.rec={};step(1);t.push(W.rec.player);W.rec=null;}t.sort((a,b)=>a-b);v.push([t[10],B.ps[i].fk||B.ps[i].m,P.inside?.size||0]);}
 v.sort((a,b)=>b[0]-a[0]);say(L.plan+' '+v.slice(0,6).map(q=>q[0].toFixed(1)+' '+q[1]+' in '+q[2]).join(', '));if(++k>4)break;}}
