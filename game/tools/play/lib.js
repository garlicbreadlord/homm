// Shared helpers for the scripted play tests. Prepended to each test by tools/play.mjs.
const W=W_,P=W.player,sleep=ms=>new Promise(r=>setTimeout(r,ms)),hyp=Math.hypot,near0=(a,b)=>Math.abs(a-b)<1e-6;
const step=n=>GAME.step(1/60,n);
const capsule=(h,r)=>Object.assign(Object.create(Object.getPrototypeOf(P.col.shape)),{halfHeight:h,radius:r,type:P.col.shape.type});
let LEG;
// Who is in the way of a standing person at x,y,z?  legs under the step height are ignored
function blocked(x,y,z,r=.27){let e=null;const lo=y+(LEG??.36),hi=y+1.62;W.phys.w.intersectionsWithShape({x,y:(lo+hi)/2,z},{x:0,y:0,z:0,w:1},capsule((hi-lo)/2-r,r),c=>{const q=W.phys.map.get(c.handle);if(!q||q.t==='player'||q.t==='ground'||q.t==='debris'||q.t==='door'&&!DOORS)return true;e=q;return false;});return e;}
const down=(x,y,z,m=1.2)=>{const h=W.phys.ray({x,y,z},{x:0,y:-1,z:0},m,null);return h?h.p.y:null;};
// Breadth-first walk over what a person can stand on, from the player's place
let FR=.27,DOORS=1;function flood(B,G=.12,pad=5,max=90000,r=.27){FR=r;const S0=W.phys.stream;W.phys.stream=null;try{return flood_(B,G,pad,max);}finally{W.phys.stream=S0;}}
function flood_(B,G,pad,max){const seen=new Map(),q=[],K=(i,j,y)=>i+','+j+','+Math.round(y/.7),bx=B.box[0]+pad,bz=B.box[2]+pad,ox=P.p.x,oz=P.p.z;q.push({i:0,j:0,x:ox,y:P.p.y,z:oz,from:null});seen.set(K(0,0,P.p.y),q[0]);
  for(let n=0;n<q.length&&n<max;n++){const a=q[n];for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const i=a.i+di,j=a.j+dj,x=ox+i*G,z=oz+j*G,l=B.local({x,y:a.y,z});if(Math.abs(l[0])>bx-pad+1||l[2]>bz||l[2]<-bz+pad-1)continue;
    const y=down(x,a.y+.55,z,1.3);if(y==null||y-a.y>.33||a.y-y>.6)continue;const k=K(i,j,y);if(seen.has(k))continue;if(blocked(x,y,z,Math.abs(i)+Math.abs(j)<5?.18:FR)){continue;}const c={i,j,x,y,z,from:a};seen.set(k,c);q.push(c);}}
  return q;}
const lots=()=>W.stream.lots;
async function visit(L,dx=0,dz=0){const c=Math.cos(L.yaw),s=Math.sin(L.yaw);const x=L.x+dx*c+dz*s,z=L.z-dx*s+dz*c;await GAME.go(x,z,L.yaw);for(let i=0;i<400&&!(L.B&&L.B.inner===2);i++){W.stream.update(W.cam,P.p,W.fx_,W.fz_,W.hf,.02,[]);W.stream.work(30);await sleep(1);}return L.B;}
function solidAll(B){W.stream.solid([{x:B.x,y:B.y+2,z:B.z,r:B.r+6}],1e6);W.phys.w.step();}
const input=o=>Object.assign(W.in,o);
// Everything a player standing here touches, for messages
function touching(p,r=.29){const o=[];W.phys.w.intersectionsWithShape({x:p.x,y:p.y+.86,z:p.z},{x:0,y:0,z:0,w:1},capsule(.82-r,r),c=>{const e=W.phys.map.get(c.handle);if(e&&e.t!=='player'&&e.t!=='ground')o.push(e.t+(e.p?' '+(e.p.fk||e.p.kind||e.p.sup||'')+' '+e.p.m+' '+e.p.s.map(v=>v.toFixed(2))+' top '+(e.wp.y+e.p.s[1]/2-p.y).toFixed(2):e.t==='door'?' ang '+e.ang.toFixed(2)+' gh '+!!e.gh:''));return true;});return o;}
const ccHits=()=>{const cc=W.phys.cc,o=[],m=cc.computedMovement();for(let k=0;k<cc.numComputedCollisions();k++){const q=cc.computedCollision(k),e=q&&W.phys.map.get(q.collider?.handle);o.push((e?.t||'?')+' '+(e?.p?(e.p.fk||e.p.sup)+' '+e.p.m+' '+e.p.k+' '+e.p.s.map(v=>v.toFixed(2)):'')+' n '+[q.normal1.x,q.normal1.y,q.normal1.z].map(v=>v.toFixed(2)));}return 'moved '+[m.x,m.y,m.z].map(v=>v.toFixed(4))+' hits '+o.join(' ; ');};
function probe(yaw){const cc=W.phys.cc,mv={x:-Math.sin(yaw)*.03,y:-.012,z:-Math.cos(yaw)*.03},go=(n,fl)=>{cc.computeColliderMovement(P.col,mv,undefined,((2<<16)|fl)>>>0);const m=cc.computedMovement();return n+' '+hyp(m.x,m.z).toFixed(4)+'/'+m.y.toFixed(4);},A=0xffff&~2,o=[go('all',A)];for(const[n,b]of[['static',1],['debris',4],['car',8],['door',16],['low',32]])o.push(go('-'+n,A&~b));cc.disableAutostep();o.push(go('nostep',A));cc.enableAutostep(.44,.18,true);cc.disableSnapToGround();o.push(go('nosnap',A));cc.enableSnapToGround(.32);mv.y=0;o.push(go('flat',A));mv.y=.02;o.push(go('up',A));return o.join(' | ');}
function doorProbe(yaw){const cc=W.phys.cc,mv={x:-Math.sin(yaw)*.03,y:-.012,z:-Math.cos(yaw)*.03},go=f=>{cc.computeColliderMovement(P.col,mv,undefined,((2<<16)|(0xffff&~2))>>>0,f);const m=cc.computedMovement();return hyp(m.x,m.z).toFixed(4);};const o=['base '+go()];for(const D of W.doors){if(!D.col)continue;const v=go(c=>c.handle!==D.col.handle);if(v!==o[0].slice(5)){const w=D.wc();const t=D.col.translation(),g=D.col.collisionGroups();o.push('door '+v+' wc '+[w.x-P.p.x,w.y-P.p.y,w.z-P.p.z].map(q=>q.toFixed(2))+' col '+[t.x-P.p.x,t.y-P.p.y,t.z-P.p.z].map(q=>q.toFixed(2))+' yaw '+(Math.atan2(D.q().y,D.q().w)*2).toFixed(2)+' size '+[D.d.w,D.d.h,D.d.t]+' ang '+D.ang+'->'+D.to+' gh '+D.gh+' lv '+JSON.stringify(D.body?.linvel?.()));}}return o.join(' || ');}
