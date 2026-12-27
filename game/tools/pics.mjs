// node tools/pics.mjs out-dir tab [id...]   Photographs what the toolbox holds, each thing by itself and see-through round it, out of the
// built game (dist/) with the game's own light and materials. MAP=city for another map, S=2 how many times finer it is drawn first.
// tools/pack_pics.py lays the pictures side by side into assets/icons and writes src/piclist.js.
import{open}from'./shot.mjs';import fs from'node:fs';import path from'node:path';
const[out,tab,...only]=process.argv.slice(2),S=+process.env.S||2,big=/weapons|vehicles/.test(tab),w=(big?384:256)*S,h=(big?288:192)*S;fs.mkdirSync(out,{recursive:true});
const g=await open({w:640,h:360});
await g.p.evaluate(async({w,h,tab})=>{const W=W_,C=W.cam,R=W.R,V3=C.position.constructor,L=[];GAME.setTime('day');GAME.setWeather('clear');W.flat.enter();W.flat.job=null;W.flat.group.visible=false;GAME.step(1/60,3);W.play=false;
  const F=W.flat,A=F.api,P=globalThis.PIC={exp:tab==='weapons'?1.55:1};let bg=0;const cc=R.setClearColor.bind(R);R.setClearColor=(c,a)=>cc(bg?0xffffff:0,1);
  const Grp=F.group.constructor,cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d',{willReadFrequently:true});
  const shoot=(b)=>{bg=b;const e=W.post.ex;e.snap=1;W.post.render(W.scene,C);cx.drawImage(R.domElement,0,0,w,h);return cx.getImageData(0,0,w,h).data;};
  const boxOf=o=>{o.updateMatrixWorld(true);const lo=new V3(1e9,1e9,1e9),hi=new V3(-1e9,-1e9,-1e9),v=new V3(),pts=[];o.traverse(m=>{if(!m.isMesh||!m.visible)return;const p=m.geometry.attributes.position,st=Math.max(1,p.count/4000|0);for(let i=0;i<p.count;i+=st){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);lo.min(v);hi.max(v);pts.push(v.clone());}});return{lo,hi,pts};};
  // dir: where the eye stands from the middle; roll: turns the picture
  P.take=(pts,dir,roll=0,o={})=>{const lo=new V3(1e9,1e9,1e9),hi=new V3(-1e9,-1e9,-1e9);for(const p of pts){lo.min(p);hi.max(p);}const mid=lo.clone().add(hi).multiplyScalar(.5),r=hi.distanceTo(lo)/2||.1;
    W.arms.rig.visible=false;if(W.arms.body)W.arms.body.visible=false;C.fov=o.fov||16;C.aspect=w/h;let d=r/Math.tan(C.fov*Math.PI/360)*1.2,at=mid.clone();
    for(let k=0;k<5;k++){C.position.copy(dir).normalize().multiplyScalar(d).add(at);C.up.set(0,1,0);C.lookAt(at);C.rotateZ(roll);C.near=Math.max(.02,d-r*3);C.far=d+r*4;C.updateProjectionMatrix();C.updateMatrixWorld(true);
      let x0=9,x1=-9,y0=9,y1=-9;const v=new V3();for(const p of pts){v.copy(p).project(C);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}
      const t=Math.tan(C.fov*Math.PI/360),ox=(x0+x1)/2*t*C.aspect*d,oy=(y0+y1)/2*t*d;at.add(new V3(ox,oy,0).applyQuaternion(C.quaternion));d*=Math.max((x1-x0)/2,(y1-y0)/2)/(o.fill||.93);}
    C.position.copy(dir).normalize().multiplyScalar(d).add(at);C.lookAt(at);C.rotateZ(roll);C.near=Math.max(.02,d-r*3);C.far=d+r*4;C.updateProjectionMatrix();C.updateMatrixWorld(true);
    const e=W.post.ex,fu=W.post.fu;e.key=o.key||.2;e.lo=e.hi=o.exp||P.exp||1;e.ad=0;e.at=1;fu.uVig.value=0;fu.uGrain.value=0;
    const a=shoot(0).slice(),b=shoot(1),im=cx.createImageData(w,h),D=im.data,wh=P.white;for(let i=0;i<D.length;i+=4){let al=0;for(let k=0;k<3;k++)al=Math.max(al,1-(b[i+k]-a[i+k])/wh[k]);al=Math.min(1,Math.max(0,al));if(al<.05)continue;D[i+3]=al*255;for(let k=0;k<3;k++)D[i+k]=Math.min(255,a[i+k]/al);}cx.putImageData(im,0,0);return cv.toDataURL('image/png');};
  W.post.samples=4;R.setPixelRatio(1);R.setSize(w,h,false);W.post.size(w,h);
  P.hideAll=k=>{for(const c of W.scene.children)if(!c.isLight&&c!==C&&c!==k)c.visible=false;};
  P.prep=()=>{C.position.set(4000,300,0);C.near=.1;C.far=2;C.updateProjectionMatrix();C.updateMatrixWorld(true);W.post.ex.lo=W.post.ex.hi=P.exp||1;const fu=W.post.fu;fu.uVig.value=0;fu.uGrain.value=0;P.white=[0,0,0];const a=shoot(0).slice(0,4),b=shoot(1).slice(0,4);P.white=[b[0]-a[0]||1,b[1]-a[1]||1,b[2]-a[2]||1];return[...a,...b];};
  P.gun=(id,o={})=>{o={...{bow:{dir:[1,.12,.2],roll:.35},star:{dir:[.25,1,.35],roll:.3}}[id],...o};const g=A.makeWeapon(id).group;A.adopt(g);const s=new Grp();s.add(g);g.position.set(0,0,0);g.rotation.set(0,0,0);s.position.set(4000,75,0);W.scene.add(s);P.hideAll(s);if(!P.white)P.info=P.prep();const b=boxOf(s),z=b.hi.clone().sub(b.lo);
    const lie=z.z>z.y*1.05,dir=o.dir?new V3(...o.dir):lie?new V3(1,.32,.42):new V3(.55,.25,1),r=P.take(b.pts,dir,o.roll??(lie?-(z.z>z.y*2.4?.46:z.z>z.y*1.5?.42:.22):-.75),o);W.scene.remove(s);return r;};
},{w,h,tab});
const save=(n,d)=>fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(d.split(',')[1],'base64'));
const ids=only.length?only:await g.p.evaluate(t=>W_.items.filter(i=>i.tab===t&&i.id!=='hands').map(i=>i.id),tab);
for(const id of ids){const t=Date.now();try{const d=await g.p.evaluate(({id,tab,o})=>PIC.gun(id,o),{id,tab,o:JSON.parse(process.env.O||'{}')});save(id,d);}catch(e){console.log('ERR',id,(e.stack||e).slice(0,700));}console.log(id,Date.now()-t);}
console.log(JSON.stringify(await g.p.evaluate(()=>PIC.info)));console.log([...new Set(g.log)].slice(0,12).join('\n'));await g.close();
