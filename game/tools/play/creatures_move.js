// How well creatures move: sliding feet (cm for each time a foot stands), clipping, how near a blow is when it lands, how bodies lie on slopes.
const M=W.creatures,out={},r1=v=>+v.toFixed(1);await M.preload();M.max=0;W.god=0;W.hurt=()=>{};const V=W.cam.position.constructor,v=new V();
const FEET={walker:/^(foot|toe)[RL]/,hound:/claw[RL]/,lurker:/hand[RL]/,weaver:/^claw/,warden:/^foot/,dragger:/^hand[RL]/,brute:/^(foot|toe)[RL]/},TIP=.0;
const pose=c=>{M.draw(1,1/60);c.dn=5;};
for(const k of ARG.kinds||['walker','hound','lurker','weaver','warden','dragger','brute']){const o=out[k]={};
  for(const run of[0,1]){M.clear();GAME.teleport(-80,-8,0);step(5);const c=M.spawn(k,-60,-8,{one:1,still:1});await sleep(3);step(3);const H=c.L.H,v0=(run?H.runSpeed||4:H.speed||1);
    // led along the street at one speed by its own legs
    const e={};for(const b of c.bs)if(FEET[k].test(b.name))e[b.name]={y:[],x:[],z:[]};c.idle_=1;const x0=c.x,z0=c.z;c.yaw=-Math.PI/2;
    c.update=function(dt){this.px=this.x;this.py=this.y;this.pz=this.z;this.pyaw=this.yaw;this.dn=6;this.vx=v0;this.vz=0;this.move(dt);this.gait(dt);};
    step(60);for(let i=0;i<150;i++){step(1);c.pose(1/60,1);for(const n in e){const tip=c.L.tips?.[n];tip?v.copy(tip).applyMatrix4(c.B[n].matrixWorld):c.B[n].getWorldPosition(v);e[n].x.push(v.x);e[n].z.push(v.z);e[n].y.push(v.y-M.floor(v.x,v.z));}}
    let S=0,N=0,T=0,big=0;for(const n in e){const q=e[n],lo=Math.min(...q.y),hi=Math.max(...q.y),lim=lo+Math.max(.012,(hi-lo)*.12);let s=null;for(let i=1;i<q.y.length;i++){if(q.y[i]<lim){if(!s)s={x:q.x[i],z:q.z[i],n:0,d:0};s.n++;s.d=Math.max(s.d,hyp(q.x[i]-s.x,q.z[i]-s.z));}else if(s){if(s.n>1){S+=s.d;N++;T+=s.n;big=Math.max(big,s.d);}s=null;}}}
    const per=v0*(T/N)/60;o[run?'run':'walk']={slideCm:r1(S/N*100),bodyCm:r1(per*100),maxCm:r1(big*100),stands:N,lowest:r1(Math.min(...Object.values(e).flatMap(q=>q.y))*100),clip:c.an,rate:+c.anim.timeScale.toFixed(2)};}
  // attack: how near the closest part comes to the player when the blow lands
  M.clear();GAME.teleport(-80,-8,-Math.PI/2);step(5);const c=M.spawn(k,-71,-8,{one:1});await sleep(3);c.angry=1;const D=[];let was=0;for(let i=0;i<60*20&&D.length<4;i++){step(1);const h=c.hitAt;if(c.state==='attack'&&was&&!h){c.pose(0,1);let b=9;for(const q of c.caps){for(const p of[q.A,q.Z])b=Math.min(b,Math.max(0,hyp(p.x-P.p.x,p.z-P.p.z)-q.r-.28));}D.push(r1(b*100));}was=c.state==='attack'?h:0;}o.blowGapCm=D;
  // death on a slope
  let sl=null;for(let i=0;i<4000&&!sl;i++){const x=-600+Math.random()*1100,z=-420+Math.random()*840;if(GAMEQ.waterD(x,z)<6||GAMEQ.lotAt(x,z,4))continue;const g=Math.abs(M.floor(x+2,z)-M.floor(x-2,z))/4;if(g>.28&&g<.45)sl=[x,z];}
  for(const[nm,sl_]of[['deadFlat',[-60,-8]],['dead',sl]])if(sl_){const sl=sl_;M.clear();await GAME.go(sl[0]+6,sl[1],0);const d=M.spawn(k,sl[0],sl[1],{one:1,still:1,yaw:0});await sleep(3);step(10);d.hurt(9999,d.pos.clone(),new V(1,0,0),{});let under=0,over=0;step(60*4);d.pose(0,1);const G=d.caps.map(q=>[q.A,q.Z].map(p=>p.y-q.r*.6-M.floor(p.x,p.z))).flat();o[nm]={low:d.caps[G.indexOf(Math.min(...G))>>1].bone,deepestCm:r1(Math.min(...G)*100),highestCm:r1(Math.max(...G)*100),mean:r1(G.reduce((a,b)=>a+b)/G.length*100)};}
}
// into a wall: run at a house, how far do limbs go through
M.clear();return out;
