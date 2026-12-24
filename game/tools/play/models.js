// Blender models near the player: poles stand in for the plain ones until hit, parked cars until driven or hurt.
const S=W.stand,o={};
await GAME.go(-196,-114,0);step(5);o.poles=S.pole.count;const B=W.buildings.filter(b=>b.isProp&&b.rec?.p?.src?.k==='pole').sort((a,b)=>hyp(a.x-P.p.x,a.z-P.p.z)-hyp(b.x-P.p.x,b.z-P.p.z))[0];o.plainHidden=B.blocks.every(b=>!b||b.o<0);
{ // do the wires end at the insulators of this pole?
  const M=S.pole.instanceMatrix.array,i=S.poles.indexOf(B)*16,at=S.M.info.pole.wires.map(w=>[0,1,2].map(a=>M[i+a]*w[0]+M[i+4+a]*w[1]+M[i+8+a]*w[2]+M[i+12+a]));const ends=W.town.wires.flat().filter(e=>hyp(e[0]-B.x,e[2]-B.z)<2);o.wires=ends.length;o.wireGap=+Math.max(...ends.map(e=>Math.min(...at.map(a=>hyp(a[0]-e[0],a[1]-e[1],a[2]-e[2]))))).toFixed(3);}
for(let i=0;i<5&&!B.dead;i++)W.des.hit(B.ent(0),500,B.world([0,1,0]),new (W.cam.position.constructor)(1,0,0),2);step(5);o.brokenShown=S.poles.slice(0,S.pole.count).includes(B)?'model still there':'model gone';o.debris=W.des.live.length;
W.stream.repair();step(5);await GAME.go(-196,-114,0);step(5);o.polesAfterRepair=S.pole.count;
// every parked car with a model: drawn whole and hidden, then opened, driven, bent, burnt and made new again
const V=W.cam.position.constructor;o.cars={};
for(const k in S.sets){const Z=S.sets[k],r=W.fleet.recs.find(r=>r.kind===k&&r.bl),e=o.cars[k]={n:W.fleet.recs.filter(r=>r.kind===k).length};if(!r)continue;await GAME.go(r.x+3,r.z+3,.8);step(40);const v=r.v;if(!v){e.missing=1;continue;}
  e.drawn=[Z.body.count,v.group.visible];e.dy=+(Z.body.instanceMatrix.array[13]-W.ter.h(v.pos.x,v.pos.z)).toFixed(3);e.doors=v.doors.length;v.group.updateMatrixWorld();const at=(x,y,z)=>v.group.localToWorld(new V(x,y,z));const w=v.size[0]/2;e.at=[[-w,.8,-.2],[w,.8,-.2],[-w,.8,.8],[w,.8,.8],[0,.8,-2.3]].map(p=>v.doorAt(at(...p)));
  v.doors.forEach((D,i)=>v.useDoor(i));step(60);e.open=v.doors.map(D=>+D.g.rotation.y.toFixed(2));v.doors.forEach((D,i)=>v.useDoor(i));step(70);e.shut=v.doors.every(D=>D.ang===0);e.wheels=v.wheels.map(q=>q.children.length);
  GAME.enterCar(v);step(3);e.driven=[v.group.visible,v.rec.tint===v.tint];let m=0;const x=v.pos.x,z=v.pos.z;for(const d of[1,-1]){input({my:d});for(let i=0;i<24;i++){step(5);m=Math.max(m,Math.abs(v.fs));}}input({my:0});e.top=+m.toFixed(1);e.moved=+hyp(v.pos.x-x,v.pos.z-z).toFixed(1);GAME.exitCar();step(20);
  v.group.updateMatrixWorld();for(let i=0;i<4;i++){W.hurtCar(v,120,at(i%2?w:-w,.8,(i-1.5)*1.1),new V(i%2?-1:1,0,0));step(20);}e.bent=v.bent;e.crack=v.panes.filter(p=>p.crack||p.broken).length+'/'+v.panes.length;W.hurtCar(v,4000,v.pos,null);for(let i=0;i<900&&!v.burnt;i++)step(1);e.burnt=!!v.burnt;step(60);W.fleet.repair();step(20);const u=r.v||r.v0;e.after=[r.hp,u?.burnt?1:0,r.bl];}
{const v=GAME.addCar('sedan',null,-40,2.5,-1.57);await GAME.go(-37,2.5,0);step(30);v.useDoor(0,true);v.useDoor(1,true);step(60);v.group.updateMatrixWorld(true);o.outward=v.doors.slice(0,2).every(D=>{D.m.geometry.computeBoundingBox();const p=D.m.geometry.boundingBox.max.clone();p.x=0;return Math.abs(v.group.worldToLocal(D.m.localToWorld(p)).x)>1.3;});}
return o;
