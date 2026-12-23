// Blender models near the player: poles stand in for the plain ones until hit, wagons until driven or hurt.
const S=W.stand,o={};
await GAME.go(-196,-114,0);step(5);o.poles=S.pole.count;const B=W.buildings.filter(b=>b.isProp&&b.rec?.p?.src?.k==='pole').sort((a,b)=>hyp(a.x-P.p.x,a.z-P.p.z)-hyp(b.x-P.p.x,b.z-P.p.z))[0];o.plainHidden=B.blocks.every(b=>!b||b.o<0);
{ // do the wires end at the insulators of this pole?
  const M=S.pole.instanceMatrix.array,i=S.poles.indexOf(B)*16,at=S.M.info.pole.wires.map(w=>[0,1,2].map(a=>M[i+a]*w[0]+M[i+4+a]*w[1]+M[i+8+a]*w[2]+M[i+12+a]));const ends=W.town.wires.flat().filter(e=>hyp(e[0]-B.x,e[2]-B.z)<2);o.wires=ends.length;o.wireGap=+Math.max(...ends.map(e=>Math.min(...at.map(a=>hyp(a[0]-e[0],a[1]-e[1],a[2]-e[2]))))).toFixed(3);}
for(let i=0;i<5&&!B.dead;i++)W.des.hit(B.ent(0),500,B.world([0,1,0]),new (W.cam.position.constructor)(1,0,0),2);step(5);o.brokenShown=S.poles.slice(0,S.pole.count).includes(B)?'model still there':'model gone';o.debris=W.des.live.length;
W.stream.repair();step(5);await GAME.go(-196,-114,0);step(5);o.polesAfterRepair=S.pole.count;
await GAME.go(-161.2,-122.6,2);step(30);o.wagons=S.body.count;const v=W.cars.find(v=>v.rec.bl);o.dy=v&&+(S.body.instanceMatrix.array[13]-W.ter.h(v.pos.x,v.pos.z)).toFixed(3);o.hidden=v&&!v.group.visible;
if(v){GAME.enterCar(v);step(3);o.whenDriven=[v.group.visible,S.body.count];o.paintKept=[v.rec.tint,v.rec.hex,'#'+v.meshes.paint.material.color.getHexString()];let m=0;const x=v.pos.x,z=v.pos.z;for(const d of[1,-1]){input({my:d});for(let i=0;i<30;i++){step(5);m=Math.max(m,Math.abs(v.fs));}}input({my:0});o.topSpeed=+m.toFixed(1);o.moved=+hyp(v.pos.x-x,v.pos.z-z).toFixed(1);GAME.exitCar();}
{const n={};for(const r of W.fleet.recs)if(r.bl)n[r.tint]=(n[r.tint]||0)+1;o.parkedByPaint=n;}
return o;
