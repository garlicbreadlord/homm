// Feet that hold the ground. The clips only say when each foot is down; where it stands is worked out here: ahead of the
// body by half a step, then still until the body has passed. Also puts feet on slopes and kerbs. Used by creatures.js.
import * as THREE from 'three';
const {min,max,abs,hypot,sin,cos,PI,floor,sqrt,acos}=Math,V3=THREE.Vector3,Q=THREE.Quaternion,cl=(v,a=0,b=1)=>min(b,max(a,v)),fr=a=>a-floor(a),ease=t=>t*t*(3-2*t);
const pair=(a,b,c,...r)=>['R','L'].map(s=>[a+s,b+s,c+s,...r.map(q=>q+s)]);
// upper bone, lower bone, the joint that is moved, bones on to where it stands
const LEGS={walker:pair('thigh','shin','foot','toe'),zombie:pair('thigh','shin','foot'),stalker:pair('thigh','shin','foot','toe'),brute:pair('thigh','shin','foot','toe'),warden:pair('thigh','shin','hock','foot'),
  hound:[...pair('upper','fore','paw','claw'),...pair('thigh','shin','hock','hpaw')],lurker:[...pair('upperArm','forearm','hand'),...pair('b_upperArm','b_forearm','b_hand')],
  dragger:pair('upperArm','forearm','hand'),weaver:[1,2,3,4].flatMap(i=>pair('leg'+i,'shin'+i,'claw'+i))};
LEGS.deer=LEGS.doe=LEGS.boar=LEGS.horse=LEGS.horse_wild=LEGS.hound;LEGS.turkey=pair('thigh','shin','foot','toe'); // the rabbit's hop is all in its clip
const N=24,a=new V3(),b=new V3(),c=new V3(),d=new V3(),e=new V3(),n=new V3(),q=new Q(),r=new Q(),w=new Q();
const at=(o,v)=>v.setFromMatrixPosition(o.matrixWorld);
// turn a bone by a turn given in the world
function turn(bone,R){bone.parent.getWorldQuaternion(q);bone.quaternion.premultiply(r.copy(q).invert().multiply(R).multiply(q));bone.updateMatrixWorld(true);}

// What each foot does in a clip: when it is down, how high it goes. Found once for a kind by playing the clip on a body
function study(cr,legs){const g=cr.g,out={},P=g.position.clone(),R=g.quaternion.clone(),S=g.scale.x;g.position.set(0,0,0);g.quaternion.identity();g.scale.setScalar(1);
  for(const k of['walk','run','trot','gallop']){const clip=cr.L.clips[k];if(!clip||out[k])continue;const mix=new THREE.AnimationMixer(g),A=mix.clipAction(clip);A.play();const T=legs.map(()=>({x:[],y:[],z:[]}));
    for(let i=0;i<N;i++){mix.setTime(clip.duration*i/N);g.updateMatrixWorld(true);legs.forEach((l,j)=>{l.tip(a);T[j].x.push(a.x);T[j].y.push(a.y);T[j].z.push(a.z);});}
    out[k]=T.map(t=>{const lo=min(...t.y),hi=max(...t.y),i0=t.z.indexOf(min(...t.z)),i1=t.z.indexOf(max(...t.z)),down=fr((i1-i0)/N)||.5,mid=fr(i0/N+down/2),m=o=>{const f=mid*N,i=floor(f);return o[i%N]+(o[(i+1)%N]-o[i%N])*(f-i);};return{down:cl(down,.2,.7),mid,lo,hi,x:m(t.x),z:(t.z[i0]+t.z[i1])/2,y:t.y};});A.stop();mix.uncacheRoot(g);}
  g.position.copy(P);g.quaternion.copy(R);g.scale.setScalar(S);return out;}

// the far end of a bone that has no other after it, from the points that hang on it
function tipOf(cr,o){const m=cr.L.tips||(cr.L.tips={});if(m[o.name])return m[o.name];const g=cr.L.near,i=cr.bs.indexOf(o),P=g.attributes.position,I=g.attributes.skinIndex,S=g.attributes.skinWeight,O=new V3();for(let q=o;q&&q!==cr.g;q=q.parent)O.add(v0.fromArray(cr.L.H.bones.find(b=>b.name===q.name).offset));let best=0,v=new V3();
  for(let k=0;k<P.count;k++)for(let j=0;j<4;j++)if(I.getComponent(k,j)===i&&S.getComponent(k,j)>.6){v0.fromBufferAttribute(P,k).sub(O);const l=v0.lengthSq();if(l>best){best=l;v.copy(v0);}}return m[o.name]=v;}
const v0=new V3();
export class Feet{
  constructor(cr){this.c=cr;this.w=0;this.sink=0;const B=cr.B;this.legs=(LEGS[cr.kind]||[]).map(n=>n.map(k=>B[k])).filter(l=>l.every(Boolean)).map(l=>{const last=l[l.length-1],end=cr.kind==='weaver'?tipOf(cr,last):null;
      return{u:l[0],l:l[1],e:l[2],last,end,tip:v=>end?v.copy(end).applyMatrix4(last.matrixWorld):at(last,v),p:new V3(),from:new V3(),set:0,on:0,len:0};});
    if(!this.legs.length)return;cr.g.updateMatrixWorld(true);for(const l of this.legs)l.len=(at(l.u,a).distanceTo(at(l.l,b))+b.distanceTo(at(l.e,c)))/cr.g.scale.x;
    const L=cr.L;if(!L.feet){const pose=cr.bs.map(o=>[o.position.clone(),o.quaternion.clone()]);L.feet=study(cr,this.legs);cr.bs.forEach((o,i)=>{o.position.copy(pose[i][0]);o.quaternion.copy(pose[i][1]);});cr.g.updateMatrixWorld(true);}}
  // after the clip has been played and the body stands where it is drawn. vx,vz: how fast it goes
  update(dt,vx,vz){const C=this.c,F=C.L.feet?.[C.an],s=C.s,g=C.g;if(!this.legs.length)return;const want=F&&!C.air&&!C.climb&&!C.sub&&!C.dead&&/walk|run|trot|gallop/.test(C.an)?1:0;this.w+=cl(want-this.w,-6*dt,5*dt);if(this.w<=.01||!F){this.sink+=(0-this.sink)*min(1,6*dt);if(!want)for(const l of this.legs)l.set=0;if(!F)return;}
    if(this.w<=.01)return;const an=C.anim,T=an.getClip().duration/max(.05,an.timeScale),ph=fr(an.time/an.getClip().duration),sy=sin(C.dy),cy=cos(C.dy),sp=hypot(vx,vz);let low=0;
    for(let i=0;i<this.legs.length;i++){const l=this.legs[i],f=F[i],half=min(f.down/2,sp>.05?l.len*s*(C.K.m>2?.62:.72)/(sp*T):1);let u=fr(ph-f.mid+.5)-.5;
      // the place under the body where this foot belongs
      const nx=g.position.x+(f.x*cy+f.z*sy)*s,nz=g.position.z+(-f.x*sy+f.z*cy)*s;
      if(abs(u)<half){if(!l.on||!l.set){l.on=1;l.p.set(nx-vx*u*T,0,nz-vz*u*T);l.p.y=this.ground(l.p.x,l.p.z);if(l.set)C.tread(l.p.x,l.p.z);l.set=1;}
        else if(hypot(l.p.x-nx,l.p.z-nz)>l.len*s*.95){l.p.x+=(nx-l.p.x)*min(1,10*dt);l.p.z+=(nz-l.p.z)*min(1,10*dt);l.p.y=this.ground(l.p.x,l.p.z);}
        a.copy(l.p);}
      else{if(l.on||!l.set){l.on=0;if(l.set)l.from.copy(l.p);else{l.from.set(nx,this.ground(nx,nz),nz);l.set=1;}}
        const span=1-2*half,go=fr(u-half)/span,left=(1-go)*span*T+half*T,x=nx+vx*left,z=nz+vz*left,k=ease(cl(go)),i0=floor(ph*N)%N,k1=ph*N-floor(ph*N),lift=(f.y[i0]+(f.y[(i0+1)%N]-f.y[i0])*k1-f.lo)*s;
        a.set(l.from.x+(x-l.from.x)*k,0,l.from.z+(z-l.from.z)*k);a.y=l.from.y+(this.ground(x,z)-l.from.y)*k+max(lift,sin(PI*cl(go))*(f.hi-f.lo)*.6*s);l.p.copy(a);}
      low=min(low,l.p.y-C.gy);a.y+=f.lo*s-this.sink*0;(l.t||(l.t=new V3())).copy(a);}
    // on a slope the body goes down until the lower foot reaches
    this.sink+=(max(-.45,low*.7)-this.sink)*min(1,6*dt);g.position.y+=this.sink*this.w;g.updateMatrixWorld(true);
    for(const l of this.legs)this.reach(l);}
  // the dead lie on what is there: the trunk comes to rest, and arms, legs and heads are turned up out of the ground
  settle(k){const C=this.c,g=C.g,fl=(x,z)=>{const f=C.M.floor(x,z);return abs(f-C.gy)>1.6?C.gy:f;};if(!this.trunk){this.trunk=C.caps.filter(q=>/root|spine|chest|abdomen|torso/.test(q.bone));this.limbs=C.caps.filter(q=>!this.trunk.includes(q));}
    let m=9;for(const q of this.trunk)for(const p of[q.a,q.z]){a.copy(p).applyMatrix4(q.b.matrixWorld);m=min(m,a.y-q.r*C.s*.72-fl(a.x,a.z));}if(m<9){g.position.y-=cl(m,-.5,.6)*k;g.updateMatrixWorld(true);}
    for(const q of this.limbs){const z=q.a.lengthSq()>q.z.lengthSq()?q.a:q.z;this.lift(q.b,b.copy(z).applyMatrix4(q.b.matrixWorld),q.r*C.s*.75,k,fl,3);}}
  // turn a bone up about its joint until this point of it is clear of the ground; a joint that is under it as well comes up first
  lift(o,p,r,k,fl,n){let need=fl(p.x,p.z)+r-p.y;if(need<=.01)return;const v=o.worldToLocal(p.clone());if(n&&o.parent&&!/root|spine|chest|torso/.test(o.parent.name)){at(o,a);if(fl(a.x,a.z)+r*.6>a.y){this.lift(o.parent,a.clone(),r*.6,k,fl,n-1);p.copy(v).applyMatrix4(o.matrixWorld);need=fl(p.x,p.z)+r-p.y;if(need<=.01)return;}}
    at(o,a);const L=p.distanceTo(a);if(L<.02)return;d.subVectors(p,a).divideScalar(L);const y=cl(d.y+need*k/L,-.98,.98),h=hypot(d.x,d.z)||1e-3,f=sqrt(1-y*y)/h;e.set(d.x*f,y,d.z*f);turn(o,q0.setFromUnitVectors(d,e));}
  ground(x,z){const C=this.c,f=C.M.floor(x,z);return abs(f-C.gy)>.75?C.gy:f;}
  reach(l){l.tip(e);d.subVectors(l.t,e).multiplyScalar(this.w);if(d.lengthSq()<1e-6)return;const E=at(l.e,c),T=e.copy(E).add(d);at(l.u,a);at(l.l,b);l.e.getWorldQuaternion(w);const A=a.distanceTo(b),B=b.distanceTo(E);
    n.subVectors(T,a);let D=n.length();const m=(A+B)*.995;if(D>m){T.copy(a).addScaledVector(n,m/D);D=m;}D=max(D,abs(A-B)+.02);
    // the knee first, about the axis it bends round already
    const va=a.clone().sub(b),vb=E.clone().sub(b),now=va.angleTo(vb),to=acos(cl((A*A+B*B-D*D)/(2*A*B),-1,1));n.crossVectors(va,vb);if(n.lengthSq()<1e-8)n.set(1,0,0).applyQuaternion(this.c.g.quaternion);n.normalize();turn(l.l,q0.setFromAxisAngle(n,to-now));
    at(l.e,c);turn(l.u,q0.setFromUnitVectors(c.sub(a).normalize(),T.sub(a).normalize()));
    // the foot keeps its own direction
    l.e.parent.getWorldQuaternion(q);l.e.quaternion.copy(q.invert().multiply(w));l.e.updateMatrixWorld(true);}
}
const q0=new Q();
