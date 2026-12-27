// Something to duck behind where a match would catch people in the open: concrete barriers, stacks of pallets, dumpsters and a few
// burnt-out cars. Runs last, when everything else stands, with dice of its own. It fills the map's list of stands (scenery.js draws them).
//   along: [road, from, to, step]: every step metres something on one side of the road; the other half stays free to drive
//   fields: [x, z, width, depth, count]: that many small nests of cover, spread over open ground
//   spots: [kind, x, z, yaw]: put by hand; left out where something is in the way
const {sin,cos,abs,floor,PI,atan2,max}=Math;
const SIZE={cov_barrier:1.5,cov_pallets:.75,cov_dumpster:1.1,cov_wreck:2.3};
export function cover(spec,{along,fields=[],spots=[],wrecks=4,seed=1},T){const{byId,along:at,sideAt,crossAt,busy,hold,heightAt,lotAt,driveAt,bridgeAt,waterD,mul,cars}=T,r=mul(seed*7919+13),out=[],n={};
  // the long side of each piece lies along its z, but for the pallets and the dumpster
  const pts=(k,x,z,yaw)=>{const l=k==='cov_barrier'?1.2:k==='cov_wreck'?1.7:0,s=sin(yaw),c=cos(yaw);return l?[[x,z],[x+s*l,z+c*l],[x-s*l,z-c*l]]:[[x,z]]};
  const put=(k,x,z,yaw,flat=.14)=>{const P=pts(k,x,z,yaw),m=k==='cov_wreck'?1.3:k==='cov_dumpster'?1.2:.75,y=heightAt(x,z);for(const[u,v]of P)if(busy(u,v,m)||lotAt(u,v,1.6)||waterD(u,v)<1.5||abs(heightAt(u,v)-y)>flat)return 0;
    if(out.some(o=>Math.hypot(o.x-x,o.z-z)<SIZE[k]+SIZE[o.k]))return 0;for(const[u,v]of P)hold(u,v,m*.8);out.push({k,x,z,yaw});n[k]=(n[k]||0)+1;return 1};
  for(const[,x,z]of spec.rifts||[])hold(x,z,5); // the black arches stay free on both sides
  if(spec.spawn)hold(spec.spawn.x,spec.spawn.z,12); // nothing in the way where one begins
  for(const[k,x,z,yaw]of spots)put(k,x,z,yaw);
  for(const[x,z,w,d,c]of fields)for(let i=0,g=0,l=[];i<400&&g<c;i++){const u=x+(r()-.5)*w,v=z+(r()-.5)*d,a=floor(r()*4)*PI/2+(r()-.5)*.3;if(l.some(o=>Math.hypot(o[0]-u,o[1]-v)<max(9,Math.sqrt(w*d/c)*.6)))continue;
    if(!put(g%3===2?'cov_pallets':'cov_barrier',u,v,a))continue;l.push([u,v]);g++;const t=a+PI/2,e=g%2?[2.1,1.5]:[1.5,-2.1],X=u+sin(a)*e[0]+cos(a)*e[1],Z=v+cos(a)*e[0]-sin(a)*e[1];put(g%2?'cov_pallets':'cov_barrier',X,Z,t+(r()-.5)*.3)}
  let side=1,i=0;for(const[id,a,b,step]of along){const R=byId[id];if(!R)continue;for(let s=max(a,14)+r()*6;s<Math.min(b,R.len-14);s+=step*(.8+r()*.4)){side=-side;const p=at(R,s),yaw=atan2(p.dx,p.dz),q=o=>sideAt(R,s,side,-o);if(crossAt(R,s,18)||bridgeAt(p.x,p.z,6)||driveAt(q(1).x,q(1).z,2.4)&&!driveAt(q(1).x,q(1).z,2.4).path)continue;
    if(R.kind==='st'){let full=0;for(const d of[-9,-6,-3,0,3,6,9]){const o=sideAt(R,s+d,-side,-1.12);if(busy(o.x,o.z,.6)||cars?.some(k=>Math.hypot(k.p[0]-o.x,k.p[2]-o.z)<3))full=1}if(full)continue} // a car must still get by between this and what is parked across
    const j=i++%6,c=q(1.85);if(R.kind==='walkst'){const e=q(-.6);put('cov_pallets',e.x,e.z,yaw+(r()-.5)*.3,.25);continue}
    if(R.w<8){const e=q(-1);if(j===2&&(n.cov_wreck||0)<wrecks&&put('cov_wreck',q(-1.6).x,q(-1.6).z,yaw+(r()-.5)*.5,.22))continue;put(j%3?'cov_barrier':'cov_pallets',e.x,e.z,yaw+(r()-.5)*.2,.25);continue}
if(j===2&&(n.cov_wreck||0)<wrecks&&put('cov_wreck',c.x,c.z,yaw+.5*side+(r()<.5?PI:0)+(r()-.5)*.3))continue;
    if(j===4&&put('cov_dumpster',q(1.2).x,q(1.2).z,yaw-PI/2*side))continue;
    if(j===1||j===5){const w=q(1.1),e=sideAt(R,s+1.5,side,-1.3);if(put('cov_pallets',w.x,w.z,yaw+r()*.4)){put('cov_pallets',e.x,e.z,yaw+PI/2+r()*.3);continue}}
    // two barriers, one behind the other, so there is a way through on foot
    if(put('cov_barrier',c.x,c.z,yaw+PI/2+(r()-.5)*.25)){const e=sideAt(R,s+3.6,side,-2.5);put('cov_barrier',e.x,e.z,yaw+PI/2+(r()-.5)*.5)}}}
  spec.stands=[...(spec.stands||[]).filter(s=>!SIZE[s.k]),...out];return n}
