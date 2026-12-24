// Axes and trees: each blow with the axe opens a pale notch, and after enough of them the tree goes over away from the
// player. It leaves a stump and a few logs, flattens what it lands on, and is cleared away once nobody looks at it.
import * as THREE from 'three';
const V3=THREE.Vector3,UP=new V3(0,1,0),cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),v1=new V3(),v2=new V3();
export class Chop{
  constructor(W){this.W=W;this.cuts=new Map();this.done=[];this.stumps=[];
    this.mat=new THREE.MeshStandardMaterial({color:0xcfa878,roughness:.9});this.geo=new THREE.SphereGeometry(1,14,8);}
  size(t){const w=this.W.scat.T.list[t.tree],k=this.W.scat.fk.trees[w.k];return{w,h:k.h*w.s,r:(k.r||.2)*w.s};}
  // true when the blow brought it down
  hit(e,p,n,d){const t=e.src,W=this.W;if(t?.tree===undefined||e.gone)return false;const s=this.size(t);let c=this.cuts.get(t);if(!c)this.cuts.set(t,c={n:0,need:Math.round(cl(2+s.h*.28,3,7)),m:null});c.n++;
    if(!c.m){c.m=new THREE.Mesh(this.geo,this.mat);c.m.receiveShadow=true;c.m.position.copy(p);c.m.quaternion.setFromUnitVectors(new V3(0,0,1),v1.set(n.x,0,n.z).normalize());W.scene.add(c.m);}
    const k=c.n/c.need;c.m.scale.set(cl(s.r*.95,.07,.3),.05+.05*k,.02+Math.min(.09,s.r*.5)*k);
    W.fx.chips(p,9,[.62,.47,.3],.05,3.2,n);W.log.push(['chop',c.n,c.need]);
    if(c.n<c.need){if(c.n===c.need-1)W.sfxRaw.play('branch_snap',{p:[p.x,p.y,p.z],v:.7});return false;}
    this.clean(t);this.fell(e,d,s);return true;}
  clean(t){const c=this.cuts.get(t);if(c?.m)this.W.scene.remove(c.m);this.cuts.delete(t);}
  fell(e,d,s){const W=this.W,A=W.army,n=A.felled.length;A.fell(e,v1.set(d.x,0,d.z).normalize().clone(),0);const T=A.felled[n];if(!T)return;T.chop={h:s.h,r:s.r,dir:v1.set(d.x,0,d.z).normalize().clone()};this.done.push(T);
    const S={plant:{under:'stumps',i:0},sc:cl(s.r/.34,.4,1.5),x:T.x,y:T.y,z:T.z,q:new THREE.Quaternion()};W.creative.plants.add(S);this.stumps.push(S);}
  land(T){const W=this.W,C=T.chop,D=W.des;W.sfx.play('crash_tree',{p:[T.x+C.dir.x*C.h*.4,T.y+.4,T.z+C.dir.z*C.h*.4]});
    const near=(q,r)=>{const x=q.x-T.x,z=q.z-T.z,a=x*C.dir.x+z*C.dir.z,b=Math.abs(x*C.dir.z-z*C.dir.x);return a>.4&&a<C.h*.9&&b<r;};
    for(const q of W.people?.list||[])if(q.pos&&near(q.pos,.9))q.hurt(70,null,UP,undefined,{kind:'heavy',fall:1});
    for(const q of W.creatures?.list||[])if(!q.dead&&near(q,1+q.K.r))q.hurt(160,q.pos,UP);
    if(!W.drive&&near(W.player.p,.7))W.hurt(.45);
    for(let i=1;i<5;i++){const u=C.h*.2*i,o=v1.set(T.x+C.dir.x*u,T.y+C.h,T.z+C.dir.z*u),h=W.phys.ray(o,{x:0,y:-1,z:0},C.h+1,null);if(h?.e?.t==='piece')D.hit(h.e,170,h.p,{x:0,y:-1,z:0},2.2);else if(h?.e?.t==='car')W.hurtCar(h.e.v,60,h.p,{x:0,y:-1,z:0});}
    const k=Math.round(cl(C.h/3.2,2,5));for(let i=0;i<k;i++){const u=1.2+i*1.15;W.delay.push([.12*i+.1,()=>W.store.toss('wood',v2.set(T.x+C.dir.x*u,T.y+.7,T.z+C.dir.z*u),.7)]);}}
  update(dt){const W=this.W,c=W.cam.position;for(let i=this.done.length-1;i>=0;i--){const T=this.done[i],C=T.chop;if(!C.hit&&T.a>=1.4){C.hit=1;this.land(T);}if(!T.done)continue;C.t=(C.t||0)+dt;
      const x=T.x+C.dir.x*C.h*.5-c.x,z=T.z+C.dir.z*C.h*.5-c.z,l=Math.hypot(x,z),f=W.cam.getWorldDirection(v1);if(C.t>75||C.t>20&&(l>90||x*f.x+z*f.z<-C.h*.5)){W.creative.plants.drop(T);this.done.splice(i,1);}}}
  reset(){for(const t of[...this.cuts.keys()])this.clean(t);for(const S of this.stumps)this.W.creative.plants.drop(S);this.stumps.length=this.done.length=0;}
}
