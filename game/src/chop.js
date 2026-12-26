// Axes and trees. The first blow swaps the tree for a copy that is really cut: every notch is a wedge taken out of the trunk,
// as deep as it has been chopped, on the side it was chopped from. What is left has to carry the crown. As it gets thin the
// tree groans and leans, then it breaks at the cut and goes over toward the side where most wood is missing. Houses and cars
// in the way are hit as the trunk comes down on them. A stump stays, and the fallen tree is cleared away when nobody looks.
import * as THREE from 'three';
import{patch}from'./shaders.js';
import{ren}from'./scatter.js';
const V3=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4,UP=new V3(0,1,0),ONE=new V3(1,1,1),cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),R=(a,b)=>a+Math.random()*(b-a),v1=new V3(),v2=new V3(),v3=new V3(),q1=new Q(),m1=new M4(),A=p=>[p.x,p.y,p.z];
const FOOT=2.9;   // the part of a trunk that can be cut reaches this high, in the tree's own metres
const HOLD=.2;    // with less than this part of its wood left, a trunk breaks
// A corner of a triangle is a list: place 0-2, normal 3-5, uv 6-7, and for bark its colour 8-11
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// Cuts a flat shape along a plane [a,b,c,d]: the part on its upper side, and the part below
function split(poly,P){const up=[],lo=[],n=poly.length,D=poly.map(v=>v[0]*P[0]+v[1]*P[1]+v[2]*P[2]+P[3]);if(D.every(d=>d>=0))return[poly,lo];if(D.every(d=>d<=0))return[up,poly];
  for(let i=0;i<n;i++){const j=(i+1)%n,a=D[i],b=D[j];if(a>=0)up.push(poly[i]);if(a<=0)lo.push(poly[i]);if(a*b<0){const m=mix(poly[i],poly[j],a/(a-b));m.on=P;up.push(m);lo.push(m);}}return[up.length>2?up:[],lo.length>2?lo:[]];}
const tris=(p,o)=>{for(let i=1;i<p.length-1;i++)o.push([p[0],p[i],p[i+1]]);};
// The edges of a cut-off part that lie on the plane outline the wood that shows there
const rim=(p,P,o)=>{for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],f=v=>Math.abs(v[0]*P[0]+v[1]*P[1]+v[2]*P[2]+P[3])<1e-5;if(f(a)&&f(b))o.push([a,b]);}};

export class Chop{
  constructor(W){this.W=W;this.cuts=new Map();this.done=[];this.kinds=new Map();
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const u=(x-128)/128,v=(y-128)/128,a=Math.atan2(v,u),r=Math.hypot(u,v)*(1+.035*Math.sin(a*3+1)+.02*Math.sin(a*7)),ring=.5+.5*Math.sin(r*92+2*Math.sin(r*9)),core=cl((.42-r)*6),fib=Math.sin(a*61+r*7)*Math.sin(a*37)*.05,k=(.80+.13*ring+fib+R(-.05,.05))*(1-.2*core)*(r>.93?.62:1),i=(y*256+x)*4;im.data[i]=240*k;im.data[i+1]=(210-14*core)*k;im.data[i+2]=(164-20*core)*k;im.data[i+3]=255;}
    g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;this.mat=patch(new THREE.MeshStandardMaterial({map:t,roughness:.86,side:THREE.DoubleSide}),'plain');}
  // What every tree of a kind shares: the trunk above the reach of an axe, and its foot as loose triangles
  kind(i){let K=this.kinds.get(i);if(K)return K;const S=this.W.scat,t=S.fk.trees[i],low=this.W.q.low,g=ren(low?t.trunkMid||t.trunkLod:t.trunk),I=g.index?.array||[...Array(g.attributes.position.count).keys()],P=g.attributes.position,B=['position','normal','uv','color2'].map(k=>g.attributes[k]),foot=[],rest=[],at=j=>B.flatMap(b=>[...b.array.slice(j*b.itemSize,(j+1)*b.itemSize)]);
    // which triangles hang together: a branch is a tube of its own, and goes with the half of the trunk that it grows from
    const up=Int32Array.from({length:P.count},(_,j)=>j),top=j=>{while(up[j]!==j)j=up[j]=up[up[j]];return j;},seen=new Map(),near=new Map();for(let j=0;j<P.count;j++){const k=[P.getX(j),P.getY(j),P.getZ(j)].map(v=>Math.round(v*2e3)).join(),o=seen.get(k);if(o===undefined)seen.set(k,j);else up[top(j)]=top(o);}
    for(let j=0;j<I.length;j+=3){up[top(I[j+1])]=top(I[j]);up[top(I[j+2])]=top(I[j]);}let stem=0,y0=1e9;for(let j=0;j<P.count;j++){const y=P.getY(j),d=Math.hypot(P.getX(j),P.getZ(j)),k=top(j),n=near.get(k);if(!n||d<n.d)near.set(k,{d,y});if(d<(t.r||.2)*1.6&&y<y0){y0=y;stem=j;}}stem=top(stem);
    for(let j=0;j<I.length;j+=3){const a=I[j],b=I[j+1],c=I[j+2];if(Math.min(P.getY(a),P.getY(b),P.getY(c))<FOOT){const f=[at(a),at(b),at(c)],k=top(a);if(k!==stem)f.from=near.get(k).y;foot.push(f);}else rest.push(a,b,c);}g.setIndex(rest);
    const ld=this.ld||(this.ld=S.lod(null,[1e6,1e6+1])),lg=t.leaves&&(low?t.leavesMid||t.leavesLod:t.leaves),fl=low?S.farLeaf(t):t.leaf;this.kinds.set(i,K={t,g,foot,bark:S.bark(t.layer,null,.8,ld,'cut'),lg:lg&&ren(lg),leaf:lg&&S.leaf(fl,null,ld,'cut',.5),fl});return K;}
  mesh(g,mat,leaf){const m=this.W.scat.mesh(g,mat,1,{cast:true,layers:15,leaf});m.count=1;m.visible=true;return m;}
  // Swaps a standing tree for one that can be cut. t is the tree of the town's list, or the solid of one from the toolbox.
  start(t){const W=this.W,S=W.scat,T=t.thing,k=T?T.plant.tree:S.T.list[t.tree].k,K=this.kind(k),M=new M4();if(T)M.compose(v1.set(T.x,T.y,T.z),T.q,v2.set(T.sc,T.sc,T.sc));else M.fromArray(S.T.M,t.tree*16);
    const s=v1.setFromMatrixScale(M).x,C={t,T,K,M,I:M.clone().invert(),s,h:K.t.h*s,notches:[],lean:0,to:0,n:0,left:1,dir:new V3(0,0,1),base:new V3().setFromMatrixPosition(M)};
    C.top=[this.mesh(K.g,K.bark)];if(K.lg)C.top.push(this.mesh(K.lg,K.leaf,K.fl));C.low=[];if(T){const i=T.S.l.indexOf(T);if(i>=0)T.S.l.splice(i,1);W.creative.plants.t=0;}else S.remove(t.tree);
    this.cuts.set(t,C);this.section(C,C.base.y+1);return C;}
  // The trunk's middle and thickness where it is about to be cut
  section(C,y){const P=this.plane(C,0,1,0,-y),o=[];for(const f of C.K.foot)if(f.from===undefined)rim(split(f,P)[0],P,o);C.mid=C.base.clone().setY(y);C.r=(C.K.t.r||.2)*C.s;if(o.length<3)return;const l=o.map(([a])=>new V3(a[0],a[1],a[2]).applyMatrix4(C.M)).filter(p=>Math.hypot(p.x-C.base.x,p.z-C.base.z)<C.r*2.5+.1);if(l.length<3)return;const m=l.reduce((a,p)=>a.add(p),new V3()).multiplyScalar(1/l.length);C.mid.copy(m);C.r=l.reduce((a,p)=>a+Math.hypot(p.x-m.x,p.z-m.z),0)/l.length;}
  // A plane of the world as the tree's own model sees it
  plane(C,a,b,c,d){const e=C.M.elements;return[a*e[0]+b*e[1]+c*e[2],a*e[4]+b*e[5]+c*e[6],a*e[8]+b*e[9]+c*e[10],a*e[12]+b*e[13]+c*e[14]+d];}
  // true when the blow brought it down
  // clean: a blade that takes the whole trunk in one stroke
  hit(e,p,n,d,clean){const t=e.src,W=this.W;if(e.gone||!t||t.tree===undefined&&t.thing?.plant?.tree==null)return false;let C=this.cuts.get(t);if(!C)C=this.start(t);C.n++;
    const y=cl(p.y,C.base.y+.3,C.base.y+Math.min(1.9,FOOT*C.s-.6)),f=v1.set(n.x,0,n.z);if(f.lengthSq()<.01)f.set(-d.x,0,-d.z);f.normalize();
    let c=C.notches.find(c=>c.f.dot(f)>.6&&Math.abs(c.y-y)<.3);if(!c){if(!C.notches.length)this.section(C,y);c={f:f.clone(),y,d:0};if(C.notches.length<5)C.notches.push(c);else c=C.notches.reduce((a,b)=>b.f.dot(f)>a.f.dot(f)?b:a);}
    c.d=Math.min(C.r*1.72,c.d+cl(C.r*.165,.038,.08)*R(.85,1.15));if(clean)c.d=C.r*1.72;this.weigh(C);this.shape(C);
    const at=v2.copy(C.mid).setY(c.y).addScaledVector(c.f,C.r);W.fx.chips(at,14,[.72,.55,.35],.028,3.4,c.f);W.fx.chips(at,4,[.2,.15,.1],.022,2.6,c.f);W.log.push(['chop',C.n,+C.left.toFixed(2)]);
    if(C.left<HOLD){this.fell(C,e);W.home?.first('tree');return true;}
    if(C.left<.62){C.to=.055*((.62-C.left)/.42)**1.5;W.sfxRaw.play(C.left<.36?'branch_snap':'house_creak',{p:A(at),v:1.1-C.left,rate:C.left<.36?.8:R(.62,.8)});if(!this.told){this.told=1;W.ui.toast('It will fall toward the cut. Mind where you stand',3200);}}
    return false;}
  // How much wood is left at the weakest place, and which way the crown wants to go
  weigh(C){const N=C.notches,r=C.r;let b=2,B=null;for(const w of N){let n=0,k=0,x=0,z=0;for(let i=-9;i<10;i++)for(let j=-9;j<10;j++){const u=i/9*r,v=j/9*r;if(u*u+v*v>r*r)continue;n++;if(N.some(c=>Math.abs(c.y-w.y)<.4&&u*c.f.x+v*c.f.z>r-c.d))continue;k++;x+=u;z+=v;}const l=k/n;if(l<b){b=l;B=w;v3.set(k?-x/k:0,0,k?-z/k:0);}}
    C.left=b;C.at=B;if(v3.length()<r*.06)v3.copy(B.f);C.dir.copy(v3).normalize();}
  // Builds the foot of the trunk anew: the notches, and the two halves that part where it will break
  shape(C){const bark=[],wood=[],K=C.K,mid=v3.copy(C.mid).applyMatrix4(C.I),rr=C.r/C.s,skin=(l,o,y)=>{ // closes a cut with wood
      if(l.length<2)return;const c=[0,0,0];for(const[a,b]of l)for(let i=0;i<3;i++)c[i]+=(a[i]+b[i])/2/l.length;const uv=p=>[.5+(p[0]-mid.x)/rr*.47,.5+(p[2]-mid.z)/rr*.47],v=p=>[p[0],p[1],p[2],...y,...uv(p)];
      const e=l.flat().map(p=>[Math.atan2(p[2]-c[2],p[0]-c[0]),p]).sort((a,b)=>a[0]-b[0]).filter((q,i,L)=>!i||q[0]-L[i-1][0]>1e-4);for(let i=0;i<e.length;i++)o.push([v(c),v(e[i][1]),v(e[(i+1)%e.length][1])]);};
    let b=K.foot.filter(f=>f.from===undefined),w=[];const far=f=>f.every(v=>Math.hypot(v[0]-mid.x,v[2]-mid.z)>rr*2);
    for(const c of C.notches){const s0=C.r-c.d,q=C.mid.x*c.f.x+C.mid.z*c.f.z+s0,ku=.62,kl=.30,U=this.plane(C,-c.f.x*ku,1,-c.f.z*ku,q*ku-c.y),L=this.plane(C,c.f.x*kl,1,c.f.z*kl,-q*kl-c.y),nb=[],nw=[],ru=[],rl=[];
      for(const[src,dst]of[[b,nb],[w,nw]])for(const f of src){if(far(f)){dst.push(f);continue;}const[a,m]=split(f,U);if(a.length)tris(a,dst);if(!m.length)continue;const[i,z]=split(m,L);if(z.length)tris(z,dst);if(i.length&&src===b){rim(i,U,ru);rim(i,L,rl);}}
      const N=P=>v1.set(P[0],P[1],P[2]).normalize().toArray();skin(ru,nw,N(U).map(v=>-v));skin(rl,nw,N(L));b=nb;w=nw;}
    const B=this.plane(C,0,1,0,-C.at.y),up=[[],[]],lo=[[],[]],r=[];[b,w].forEach((l,k)=>{for(const f of l){const[a,z]=split(f,B);if(a.length)tris(a,up[k]);if(z.length)tris(z,lo[k]);if(!k&&a.length&&z.length&&!far(f))rim(a,B,r);}});{const y=v1.copy(C.mid).setY(C.at.y).applyMatrix4(C.I).y;for(const f of K.foot)if(f.from!==undefined)(f.from>=y?up:lo)[0].push(f);}
    skin(r,up[1],[0,-1,0]);skin(r,lo[1],[0,1,0]);C.rim=r;this.parts(C,up,lo);}
  parts(C,up,lo){const W=this.W,put=(old,l,wood)=>{if(old){W.scene.remove(old);old.geometry.dispose();old.dispose();}if(!l.length)return null;const g=new THREE.BufferGeometry(),n=l.length*3;[['position',3,0],['normal',3,3],['uv',2,6],...(wood?[]:[['color2',4,8]])].forEach(([k,s,o])=>{const a=new Float32Array(n*s);let i=0;for(const f of l)for(const v of f)for(let j=0;j<s;j++)a[i++]=v[o+j];g.setAttribute(k,new THREE.BufferAttribute(a,s));});return this.mesh(g,wood?this.mat:C.K.bark);};
    C.f=C.f||{};C.raw=[up,lo];C.f.ub=put(C.f.ub,up[0]);C.f.uw=put(C.f.uw,up[1],1);C.f.lb=put(C.f.lb,lo[0]);C.f.lw=put(C.f.lw,lo[1],1);this.place(C);}
  // Where the two halves stand: the upper one turns about the edge it leans over
  place(C){const M=C.now||(C.now=new M4()),pv=v1.copy(C.mid).setY(C.at?.y??C.mid.y);q1.setFromAxisAngle(v2.set(C.dir.z,0,-C.dir.x),C.lean);M.makeTranslation(-pv.x,-pv.y,-pv.z).premultiply(m1.compose(pv.add(C.off||v3.set(0,0,0)),q1,ONE)).multiply(C.M);
    const f=C.f||{};for(const m of[...C.top,f.ub,f.uw])if(m){m.setMatrixAt(0,M);m.instanceMatrix.needsUpdate=true;}for(const m of[f.lb,f.lw])if(m){m.setMatrixAt(0,C.M);m.instanceMatrix.needsUpdate=true;}}
  // Torn fibres that stand up from the break
  tear(C){const[up,lo]=C.raw,r=C.rim;if(!r?.length)return;const c=[0,1,2].map(i=>r.reduce((a,[p])=>a+p[i],0)/r.length),k=1/C.s;for(const[o,s]of[[lo[1],1],[up[1],-1]])for(let i=0;i<26;i++){const e=r[Math.random()*r.length|0][0],t=Math.sqrt(Math.random())*.94,p=c.map((v,j)=>v+(e[j]-v)*t),h=R(.03,.05+C.r*.6)*k*s,w=R(.006,.02)*k,l=[R(-.2,.2)*h,R(-.2,.2)*h],V=(x,y,z,n)=>[p[0]+x,p[1]+y,p[2]+z,...n,.5+x*3+t*.3,.5+y*.6];
      const b=[0,1,2].map(q=>[Math.cos(q*2.09)*w,Math.sin(q*2.09)*w]);for(let q=0;q<3;q++){const a=b[q],z=b[(q+1)%3],n=v1.set(a[0]+z[0],0,a[1]+z[1]).normalize().toArray();o.push([V(a[0],0,a[1],n),V(z[0],0,z[1],n),V(l[0],h,l[1],n)]);}}
    this.parts(C,up,lo);}
  // It lets go. dir: pushed over from outside, by a tank
  fell(C,e,dir){const W=this.W,t=C.t;if(dir)C.dir.set(dir.x,0,dir.z).normalize();if(e)e.gone=1;for(const a of W.solidGrid.values()){const i=a.indexOf(t);if(i>=0)a.splice(i,1);}
    this.cuts.delete(t);this.done.push(C);this.tear(C);C.falls=1;C.va=dir?.5:.07;C.lean=Math.max(C.lean,.03);C.K0=cl(14.7/C.h,1,3.2);
    const y=C.at.y,k=(C.base.x>>4)+','+(C.base.z>>4);C.stump={x:C.mid.x,y:C.base.y,z:C.mid.z,sz:[C.r*2,y-C.base.y,C.r*2],k:'stump',snd:'wood'};(W.solidGrid.get(k)||W.solidGrid.set(k,[]).get(k)).push(C.stump);W.creative.recol(C.base.x,C.base.z);
    const p={x:C.mid.x,y,z:C.mid.z};W.sfxRaw.play('branch_snap',{p:A(p),v:1.4,rate:.8});W.sfxRaw.play('tree_fall',{p:A(p),rate:1.1});W.fx.splinters(p,14,[.62,.46,.28],.5,3,C.dir);W.log.push(['fell',C.K.t.name]);}
  // A tank ran into a tree with a notch in it. True when this file has seen to it.
  push(t,e,dir){const C=this.cuts.get(t);if(!C)return false;this.fell(C,e,dir);return true;}
  // A place on the falling trunk, u metres from the break
  along(C,u,o){return o.set(0,Math.cos(C.lean)*u,0).addScaledVector(C.dir,Math.sin(C.lean)*u).add(C.mid).setY(C.at.y+Math.cos(C.lean)*u+(C.off?.y||0));}
  drop(C,dt){const W=this.W,a0=C.lean;C.va+=Math.sin(C.lean)*C.K0*dt;C.lean+=C.va*dt;
    if(!C.broke&&C.lean>.45){C.broke=1;const p=v1.copy(C.mid).setY(C.at.y);W.sfxRaw.play('branch_snap',{p:A(p),v:1.6,rate:.65});W.fx.splinters(p,12,[.62,.46,.28],.5,3.5,C.dir);}
    // whatever is in the way takes the blow, and slows the trunk; if it holds, the tree stays leaning on it
    if(C.lean>.35)for(const u of[.35,.55,.75,.92]){const s=C.lean;C.lean=a0;const a=this.along(C,u*C.h,v2).clone();C.lean=s;const b=this.along(C,u*C.h,v3),d=b.sub(a),l=d.length();if(l<1e-4)continue;d.multiplyScalar(1/l);const h=W.phys.ray(a,d,l+C.r*.6,null),q=h?.e;if(!q||q.t!=='piece'&&q.t!=='car')continue;const f=C.va*C.h*u;
      if((C.next||0)>W.t){C.lean=a0;C.va=Math.min(C.va,.25);break;}C.next=W.t+.12;C.blows=(C.blows||0)+1;if(q.t==='piece'&&!q.B.isProp)C.wall=1;if(f>1.2){if(q.t==='piece')W.des.hit(q,60+f*18,h.p,{x:d.x,y:d.y,z:d.z},2.2);else W.hurtCar(q.v,30+f*6,h.p,{x:d.x,y:d.y,z:d.z});W.sfx.play('crash_tree',{p:A(h.p),v:.7});W.fx.splinters(h.p,8,[.42,.3,.18],.6,3,C.dir);}
      C.lean=a0;C.va*=.55;if(C.blows>6&&C.va<.3){this.rest(C);return;}break;}
    const g=this.along(C,C.h*.8,v2),y=W.ter.h(g.x,g.z)+C.r*.6+.12;if(C.lean>1&&g.y<=y||C.lean>1.9)this.land(C);}
  land(C){const W=this.W;C.falls=0;C.slide=0;C.end=C.lean;const at=(u,o)=>{const p=this.along(C,u,o);return p.setY(W.ter.h(p.x,p.z)+.2);};W.sfx.play('crash_tree',{p:A(at(C.h*.4,v1)),v:1.2});W.shake(cl(C.h*.035,.1,.6),at(C.h*.4,v1));
    for(let i=1;i<6;i++){const p=at(C.h*i*.18,v1);W.fx.dust(p,5,1.4);W.fx.chips(p,7,W.snow>.4?[.8,.85,.9]:[.14,.22,.07],.06,2.6,UP);}
    const x0=C.mid.x,z0=C.mid.z,near=(q,r)=>{const x=q.x-x0,z=q.z-z0,a=x*C.dir.x+z*C.dir.z,b=Math.abs(x*C.dir.z-z*C.dir.x);return a>.4&&a<C.h*.9&&b<r+C.r;};
    for(const q of W.people?.list||[])if(q.pos&&near(q.pos,.7))q.hurt(70,null,UP,undefined,{kind:'heavy',fall:1});
    for(const q of W.creatures?.list||[])if(!q.dead&&near(q,.8+q.K.r))q.hurt(160,q.pos,UP);
    if(!W.drive&&near(W.player.p,.5))W.hurt(.45);
    const k=Math.round(cl(C.h/3.2,1,5));for(let i=0;i<k;i++){const u=1.2+i*1.15;W.delay.push([.12*i+.1,()=>W.store.toss('wood',at(u,v2).setY(v2.y+.6),.7)]);}}
  // The butt slides off the stump and comes to lie on the ground
  settle(C,dt){const W=this.W,g=C.mid,bx=g.x+C.dir.x*(C.r*2.2+.15),bz=g.z+C.dir.z*(C.r*2.2+.15),y=W.ter.h(bx,bz)+C.r*.9,L=C.h*.8,ty=W.ter.h(bx+C.dir.x*L,bz+C.dir.z*L)+C.r*.6+.12;C.slide=Math.min(1,C.slide+dt/.55);const k=C.slide**2;C.off=C.off||new V3();C.off.set(C.dir.x*(C.r*2.2+.15),0,C.dir.z*(C.r*2.2+.15)).multiplyScalar(Math.min(1,C.slide*1.6));C.off.y=(y-C.at.y)*k;C.lean=C.end+(Math.PI/2+Math.atan((y-ty)/L)-C.end)*k;
    if(C.slide>=1){const p=v1.copy(g).add(C.off).setY(y);W.sfx.play('crash_wood_l',{p:A(p)});W.fx.dust(p,6,1.1);this.rest(C);}}
  // It lies still, and is in the way
  rest(C){const W=this.W;C.falls=0;C.slide=null;C.still=1;C.age=0;if(C.lean<1.2)return;const L=C.h*.62,p=this.along(C,L/2,new V3()).add(v1.set(C.off?.x||0,0,C.off?.z||0)),e=new THREE.Euler().setFromQuaternion(new Q().setFromAxisAngle(new V3(C.dir.z,0,-C.dir.x),C.lean),'YXZ');C.col=W.phys.fixed('box',[C.r*1.5,L,C.r*1.5],A(p),[e.x,e.y,e.z],{t:'tree',src:{},k:'log',snd:'wood',wp:p});}
  update(dt){const W=this.W,c=W.cam.position;
    for(const C of this.cuts.values()){const w=C.to?Math.sin(W.t*1.7)*.004*C.to/.055:0,l=C.lean+(C.to+w-C.lean)*(1-Math.exp(-dt*2.2));if(Math.abs(l-C.lean)>1e-5){C.lean=l;this.place(C);}if(C.to>.02&&(C.moan=(C.moan??3)-dt)<0){C.moan=R(2.5,6);W.sfxRaw.play('house_creak',{p:[C.mid.x,C.at.y+1,C.mid.z],v:.6,rate:R(.55,.8)});}}
    for(let i=this.done.length-1;i>=0;i--){const C=this.done[i];if(C.still){C.age+=dt;if(C.lying===0)continue;const x=C.mid.x+C.dir.x*C.h*.5-c.x,z=C.mid.z+C.dir.z*C.h*.5-c.z,l=Math.hypot(x,z),f=W.cam.getWorldDirection(v1);if(C.age>150&&l>12||C.age>25&&(l>90||x*f.x+z*f.z<-C.h*.6)){C.lying=0;this.unlie(C);}continue;}
      if(C.falls)this.drop(C,dt);else if(C.slide!=null)this.settle(C,dt);this.place(C);}}
  // Takes the fallen part away, the stump stays
  unlie(C){const f=C.f||{};if(C.col){this.W.phys.drop(C.col);C.col=null;}for(const m of C.top){this.W.scene.remove(m);m.dispose();}for(const k of['ub','uw'])if(f[k]){this.W.scene.remove(f[k]);f[k].geometry.dispose();f[k].dispose();f[k]=null;}C.top=[];}
  clear(C){this.unlie(C);const f=C.f||{};for(const k of['lb','lw'])if(f[k]){this.W.scene.remove(f[k]);f[k].geometry.dispose();f[k].dispose();}C.f=null;if(C.stump){for(const a of this.W.solidGrid.values()){const i=a.indexOf(C.stump);if(i>=0)a.splice(i,1);}this.W.creative.recol(C.base.x,C.base.z);}}
  // A tree that was deleted by hand while it had notches in it
  forget(t){const C=this.cuts.get(t);if(!C)return;this.cuts.delete(t);this.clear(C);}
  // The town is put back as it was: every tree stands whole again
  reset(){const W=this.W;for(const C of[...this.cuts.values(),...this.done]){const t=C.t,fell=!this.cuts.has(t);this.clear(C);if(C.T)continue;W.scat.gone.delete(t.tree);W.scat.back?.(t.tree);if(fell){const k=(t.x>>4)+','+(t.z>>4);(W.solidGrid.get(k)||W.solidGrid.set(k,[]).get(k)).push(t);W.creative.recol(t.x,t.z);}}this.cuts.clear();this.done.length=0;}
}
