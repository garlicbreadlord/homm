// The cars from Blender (station wagon, sedan, pickup) with their parts: doors on hinges, wheels on hubs, panes that crack and break, bodywork that bends.
// They wear the skin over the coded car of vehicles.js, which still gives the seats, the steering wheel and the measures, so the
// rest of the game sees an ordinary vehicle. Untouched parked ones are drawn instanced in one piece (Stand in models.js), same shape.
//   v.doors[i]            fl fr rl rr (the pickup has two): {ang,to,free,off}     v.useDoor(i,open)   v.doorAt(point) -> i or -1
//   v.tick(dt)            doors swing; free ones by the car's own movement
import * as THREE from 'three';
import {patch} from './shaders.js';
import {SKIN} from './vehicles.js';
import {snowmobile} from './snowmobile.js';
import {dentGeo,undent,ownGeo} from './dent.js';
import {KNOWN} from './known.js';
const V3=THREE.Vector3,OPEN=1.13,WH=['fl','fr','rl','rr'],clamp=(v,a,b)=>v<a?a:v>b?b:v,A=p=>({x:p.x,y:p.y,z:p.z}),v1=new V3(),v2=new V3(),q1=new THREE.Quaternion(),C0=new THREE.Color();
export const HUES={p964:['#a3160f','#c4a212','#17181a','#4a1238','#16343a'],countach:['#a3130d','#c4c3bd','#141416','#bd970f','#16306a']},PAINT=['#34493d','#a89468','#2d4a6e','#7a2620','#8b8f8d','#5a3b28','#3d6066','#cfc6b0','#2a2d31'],TONE=1.8;
// Where the lamps sit: x, y, z of the right one, width, height; head, then tail
const LAMPS={wagon:[[.625,.627,-2.462,.2,.105],[.772,.76,2.462,.09,.15]],sedan:[[.625,.627,-2.462,.2,.105],[.772,.76,2.462,.09,.15]],taxi:[[.625,.627,-2.462,.2,.105],[.772,.76,2.462,.09,.15]],pickup:[[.66,.80,-2.63,.2,.13],[.80,.90,2.63,.09,.2]],hatchback:[[.59,.64,-2.03,.19,.105],[.73,.77,2.03,.09,.15]],sport:[[.64,.55,-2.27,.2,.08],[.72,.66,2.29,.2,.08]],van:[[.68,.7,-2.61,.18,.13],[.85,.85,2.6,.09,.2]],offroader:[[.62,.78,-2.03,.16,.14],[.78,.9,2.0,.09,.18]],boxtruck:[[.74,.82,-2.96,.19,.14],[.92,.92,2.95,.09,.18]],plow:[[.74,.82,-2.96,.19,.14],[.92,.92,3.44,.09,.18]],snowmobile:[[.13,.80,-1.33,.14,.08],[.12,.68,1.41,.12,.05]],p964:[[.603,.624,-1.911,.17,.17,.5],[.44,.522,2.052,.40,.05]],countach:[[.468,.303,-2.060,.10,.062],[.60,.72,2.062,.20,.15]],bus:[[.82,.865,-5.53,.42,.17],[1.0,.80,5.52,.13,.13]]};
const LID={plow:[1.0,1.28,-1.5,.95,.98],wagon:[.8,1.02,-.75,2.05,.8],van:[.92,1.18,-1.5,1.4,.9],boxtruck:[1.0,1.28,-1.5,.95,.98],pickup:[.8,1.55,-.45,.38,.82,1]};
let made=0;
export function carSkins(W,M,tex,AO){if(M.info.snowmobile)snowmobile(M.info.snowmobile);for(const k of M.info.cars)skin(k,W,M,tex,AO);}
function skin(kind,W,M,tex,AO){
  const O=M.info[kind].origin,SC=M.info[kind].scissor,DL=M.info[kind].doorL||1,KN=KNOWN[kind],HUE=KN?.hues||HUES[kind]||PAINT, /* SC: the doors swing up */
    hang=D=>{if(SC)D.g.rotation.x=-D.ang;else D.g.rotation.y=D.ang*D.sg;},unhang=D=>SC?q1.setFromAxisAngle(v2.set(1,0,0),D.ang):q1.setFromAxisAngle(v2.set(0,1,0),-D.ang*D.sg),NM=WH.filter(n=>O['door_'+n]),LP=LAMPS[kind]||KNOWN[kind]?.lamps,geo=k=>M.geo(kind+'.p.'+k,'color2'),t={c:tex(kind+'_c',1),n:tex(kind+'_n'),r:tex(kind+'_r')};
  // some bodies come with a lid at the height of the windows; it would lie on the driver's lap. The pickup's own bench goes too: the coded one is there
  if(LID[kind]){const g=geo('body'),P=g.attributes.position,I=g.index.array,[y0,y1,z0,z1,hw,all]=LID[kind],out=[];for(let i=0;i<I.length;i+=3){let n=0;for(let j=0;j<3;j++){const k=I[i+j],y=P.getY(k),z=P.getZ(k);if(y>y0&&y<y1&&z>z0&&z<z1&&Math.abs(P.getX(k))<hw)n++;}const ys=[0,1,2].map(j=>P.getY(I[i+j]));if(n===3&&(all||Math.max(...ys)-Math.min(...ys)<.09))continue;out.push(I[i],I[i+1],I[i+2]);}if(out.length<I.length)g.setIndex(out);}
  const PX={key:'wagon1',vp:AO.vp.replace('vAo;','vAo;varying float vSc;'),vert:AO.vert+'vSc=1.-color2.a;\n',fp:AO.fp+'varying float vSc;uniform vec3 uTone;\n',
    nrm:AO.nrm+`{float pt=texture2D(roughnessMap,vRoughnessMapUv).r,sc=smoothstep(.12,.42,vSc*(.55+.9*vn(vRoughnessMapUv*260.)));diffuseColor.rgb*=mix(vec3(1.),uTone*${TONE.toFixed(2)},pt);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.195,.19),sc*.75);gRough=mix(gRough,.55,sc);gMetal=mix(gMetal,.6,sc);}\n`};
  // aCk: where a pane was struck and how badly; cracks run out from there and rings join them
  const GX={key:'wagonglass',vp:AO.vp+'attribute vec4 aCk;varying vec4 vCk;varying vec3 vLp;\n',vert:AO.vert+'vCk=aCk;vLp=position;\n',fp:AO.fp+'varying vec4 vCk;varying vec3 vLp;\n',
    nrm:AO.nrm+`if(vCk.w>.01){vec3 d=vLp-vCk.xyz;vec2 q=abs(d.x)>abs(d.z)?vec2(d.x,d.y*1.25):vec2(d.z,d.y*1.25);if(vCk.w>1.5)q=vec2(d.x,length(d.yz)*sign(d.y));float r=length(q),a=atan(q.y,q.x)*2.55+(vn(q*9.)-.5)*.55,px=max(fwidth(r),.0008);
      float n=floor(a),k=abs(fract(a)-.5)*r/2.55,arm=step(fract(sin(n*91.7+vCk.x*37.)*4375.5)*.9+.12,1e9)*smoothstep(px*1.2+.0012,0.,k)*step(r,.18+.75*fract(sin(n*12.9+vCk.z*7.)*437.5)); float rr=r*(13.+3.*vn(vec2(a*1.3,3.)))+(vn(vec2(a*2.,r*4.))-.5)*.7,ring=smoothstep((px*1.2+.0012)*14.,0.,abs(fract(rr)-.5))*step(.42,fract(sin(floor(rr)*7.7+n*3.1)*917.3))*step(r,.36);
      float c=max(max(arm,ring*.8),smoothstep(.028,.012,r));diffuseColor=mix(diffuseColor,vec4(.62,.66,.67,.92),c);gRough=mix(gRough,.5,c);}\n`};
  const glassM=patch(new THREE.MeshStandardMaterial({color:0x0b1013,roughness:.06,metalness:0,transparent:true,opacity:.74,depthWrite:false}),'plain',{},{},GX);glassM.userData.keep=1;if(kind==='bus')glassM.opacity=.36; /* its seats show */
  const inM=patch(glassM.clone(),'plain',{},{},GX);inM.opacity=.2;inM.userData.keep=1;const outM=patch(glassM.clone(),'plain',{},{},GX);outM.opacity=.42;outM.userData.keep=1;/* somebody sits behind it */const paints=new Map();
  const paint=hex=>{let m=paints.get(hex);if(!m){m=patch(new THREE.MeshStandardMaterial({map:t.c,normalMap:t.n,roughnessMap:t.r,metalnessMap:t.r,roughness:1,metalness:1}),'plain',{},{uTone:{value:new THREE.Color(hex)}},PX);m.userData.keep=1;paints.set(hex,m);}return m;};
  const pane0=k=>{const g=geo(k);if(!g.attributes.aCk)g.setAttribute('aCk',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*4),4));return g;};
  // the fixed panes of the body are islands of one mesh
  let isl=null;const islands=()=>{if(isl)return isl;const g=pane0('glass'),P=g.attributes.position,ix=g.index.array,U=Array.from({length:P.count},(_,i)=>i),f=i=>{while(U[i]!==i)i=U[i];return i;},m=new Map();for(let i=0;i<P.count;i++){const k=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v*500)).join();if(m.has(k))U[f(i)]=f(m.get(k));else m.set(k,i);}for(let i=0;i<ix.length;i+=3){U[f(ix[i+1])]=f(ix[i]);U[f(ix[i+2])]=f(ix[i]);}
    const o=new Map();for(let i=0;i<P.count;i++){const r=f(i);(o.get(r)||o.set(r,[]).get(r)).push(i);}return isl=[...o.values()].map(vs=>{const b=new THREE.Box3();for(const i of vs)b.expandByPoint(v1.fromBufferAttribute(P,i));return{vs,center:b.getCenter(new V3()),size:b.getSize(new V3())};}).sort((a,b)=>a.center.z-b.center.z);};
  const lampM=(c,k)=>new THREE.MeshStandardMaterial({color:0x111111,emissive:c,emissiveIntensity:k,roughness:.4});const headM=lampM('#fff1d6',9),tailM=lampM('#ff0a06',.7),stopM=lampM('#ff0a06',2.4);

  const NF=islands().length;
  SKIN[kind]=raw=>{const v=raw();if(KN){v.top=KN.top;v.acc=KN.acc;}if(kind==='boxtruck')v.size=M.info[kind].size.slice();if(kind==='plow')v.size=[2.3,2.32,8.3]; /* the blade is out in front */const body=v.body,inner=v.inBuilt?v.steerMesh:v.meshes.interior,mesh=(k,m,p)=>{const o=new THREE.Mesh(k.startsWith('glass')?pane0(k):geo(k),m);o.name=k==='body'?'paint':k;o.userData.k=k;o.castShadow=o.receiveShadow=true;p.add(o);return o;};
    for(const k of['paint','trim','glass','head','tail'])if(v.meshes[k]){body.remove(v.meshes[k]);v.meshes[k].geometry.dispose();}
    let tint=HUE[made++%HUE.length];const pm=()=>paint(tint),B=mesh('body',pm(),body),G=mesh('glass',glassM,body);G.renderOrder=2;
    const doors=NM.map((n,i)=>{const g=new THREE.Group();g.position.fromArray(O['door_'+n]);body.add(g);const m=mesh('door_'+n,pm(),g),p=mesh('glass_'+n,glassM,g);p.renderOrder=2;return{n,i,g,m,p,sg:n[1]==='r'?1:-1,ang:0,to:0,av:0,free:0,off:null,hold:0};});
    if(v.bars){const s=mesh('steer',pm(),v.steerMesh);s.rotation.x=Math.PI/2;v.skis=['ski_l','ski_r'].map(k=>{const s=mesh(k,pm(),body);s.position.fromArray(O[k]);return s;});}
    else WH.forEach((n,i)=>{const w=v.wheels[i];w.clear();mesh('wheel_'+n,pm(),w);});
    const lamp=(x,y,z,w,h,tilt,m)=>{const o=new THREE.Mesh(tilt?new THREE.CircleGeometry(w/2,20):new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);if(z<0)o.rotation.y=Math.PI;if(tilt)o.rotation.x=tilt;/* round, leaning back */o.visible=false;o.name='lamp';o.userData.cs=false;body.add(o);return o;};
    const heads=[LP[0],...LP.slice(2)].flatMap(q=>[-1,1].map(s=>lamp(s*q[0],...q.slice(1,5),q[5]||0,headM))),tails=[-1,1].map(s=>lamp(s*LP[1][0],...LP[1].slice(1,5),0,tailM));
    const panes=[...islands().map(q=>({m:G,vs:q.vs,center:q.center,size:q.size})),...doors.map(D=>{const g=pane0('glass_'+D.n);g.computeBoundingBox();const c=g.boundingBox.getCenter(new V3());return{m:D.p,D,at:c,vs:[...Array(g.attributes.position.count).keys()],center:c.clone().add(D.g.position),size:g.boundingBox.getSize(new V3())};})].map(p=>({...p,broken:false,crack:0}));
    const own=o=>{if(!o.geometry.userData.tpl)o.geometry=ownGeo(o.geometry);return o.geometry;},world=p=>v.group.localToWorld(v1.copy(p)).clone();
    const crack=(i,at)=>{const p=panes[i];if(!p||p.broken)return;p.crack=1;const g=own(p.m),a=g.attributes.aCk,c=v2.copy(at||p.center);if(p.D)c.sub(p.D.g.position);const lo=p.D?p.at:p.center;for(const k of['x','y','z'])c[k]=clamp(c[k],lo[k]-p.size[k]*.4,lo[k]+p.size[k]*.4);const kind=p.size.x>p.size.z*1.3||p.size.x>.8?2:1;if(kind===2)c.z=lo.z-(c.y-lo.y);for(const j of p.vs)a.setXYZW(j,c.x,c.y,c.z,kind);a.needsUpdate=true;};
    let last=null,jolt=-9;const lamps=[0,0];
    Object.assign(v,{wagon:1,doors,panes,glass:[G,...doors.map(D=>D.p)],parts:2+doors.length,bent:0,
      // its own copy of the shape, made part by part before the first blow
      ownPart(i){if(i===0)own(B);else if(i===1)own(G);else if(doors[i-2]&&!doors[i-2].off){own(doors[i-2].m);own(doors[i-2].p);}},
      meshes:{paint:B,interior:inner},
      plain:raw,
      setPaint(hex){if(hex&&hex!=='#ffffff')tint=hex;v.tint=tint;const m=pm();for(const o of[B,...doors.map(D=>D.m),...(v.bars?[v.steerMesh.children[0],...v.skis]:v.wheels.map(w=>w.children[0]))])o.material=m;},
      setLights(on,brake){if(lamps[0]!==on){lamps[0]=on;for(const o of heads)o.visible=!!on;}const b=brake?2:on?1:0;if(lamps[1]!==b){lamps[1]=b;for(const o of tails){o.visible=b>0;o.material=b>1?stopM:tailM;}}},
      nearestPane(pt){let b=-1,d=1e9;panes.forEach((p,i)=>{const q=p.center.distanceTo(pt);if(!p.broken&&!p.D?.off&&q<d){d=q;b=i;}});return b;},
      // the first blow mostly cracks a pane; the next takes it out
      breakGlass(i,sure){const p=panes[i];if(!p||p.broken||p.D?.off)return false;if(!sure&&!p.crack&&Math.random()<.7){crack(i);W.sfx.touch('glass',{p:A(world(p.center)),v:1.4});W.sfx.impact('glass',.5,{p:A(world(p.center))});return false;}
        p.broken=true;const g=own(p.m),ix=g.index,s=new Set(p.vs);for(let j=0;j<ix.count;j+=3)if(s.has(ix.getX(j))){ix.setX(j,0);ix.setX(j+1,0);ix.setX(j+2,0);}ix.needsUpdate=true;return true;},
      // part 0 body, 1 fixed glass, 2..5 the doors with their panes
      dent(point,dir,amount,radius=.3+amount*1.6,part=-1){const c=new V3().copy(point),d=new V3().copy(dir).normalize();let n=0;v.bent=1;for(let k=0;k<v.parts;k++){if(part>=0&&k!==part)continue;
          if(k===0){n+=dentGeo(own(B),c,d,amount,radius,{scuff:.9});if(W.t-jolt>.25){jolt=W.t;v.shock(c,amount);}}else if(k===1){for(const p of panes)if(!p.D&&!p.broken&&!p.crack&&p.center.distanceTo(c)<radius*.8+.25&&amount>.06)crack(panes.indexOf(p),c);n+=dentGeo(own(G),c,d,amount*.5,radius);}
          else{const D=doors[k-2];if(D.off)continue;unhang(D);const e=c.clone().sub(D.g.position).applyQuaternion(q1),f=d.clone().applyQuaternion(q1),m=dentGeo(own(D.m),e,f,amount,radius,{scuff:.9,lim:.3});if(m){n+=m;dentGeo(own(D.p),e,f,amount,radius,{lim:.3});const p=panes[NF+D.i];if(!p.broken&&!p.crack&&amount>.07)crack(NF+D.i,c);}}}
        return n;},
      // a hard blow springs latches; a very hard one near a hinge takes the door away
      shock(c,amount){if(amount<.13)return;for(const D of doors){if(D.off)continue;const near=v2.copy(D.g.position).setZ(D.g.position.z+.45).setY(v.size[1]*.48).distanceTo(c)<1.3;if(D.free?near&&amount>.2&&Math.random()<.5:near&&amount>.26&&Math.random()<.4)v.shed(D);else if(!D.free&&Math.random()<(amount-.1)*(near?4:1.8)){D.free=1;D.av=2+Math.random()*3;D.ang=Math.max(D.ang,.05);if(v.body3)W.sfx.play('cardoor_open',{p:A(world(D.g.position)),v:.7});}}},
      shed(D){if(D.off||!v.body3||!v.group.parent)return;v.group.updateMatrixWorld(true);const e=new THREE.Matrix4().copy(D.g.matrixWorld),pos=new V3(),q=new THREE.Quaternion();e.decompose(pos,q,v2);const sz=[.1,.98,.92],p={k:'box',m:'metal_painted',c:tint,s:sz,p:[0,0,0],snd:'metal',b:.01,hp:90,kind:'car'},h=W.prims.one(p);W.prims.show(h.b,0);
        const off=SC?new V3(0,-.1,.5):new V3(0,.8,.45),lv=v.body3.linvel(),out=new V3(-D.sg*2.2,1.6,0).applyQuaternion(v.group.quaternion),d={t:'debris',p,parts:[{h,s:sz,o:new THREE.Matrix4().makeTranslation(...off)}],mass:24,snd:'metal',age:0,quiet:0,size:1.4,hold:D};
        d.body=W.phys.dynamic(pos.addScaledVector(out,.08),q,[{k:'box',s:sz,p:off.toArray()}],24,d,{vel:{x:lv.x*.8+out.x,y:lv.y+out.y,z:lv.z*.8+out.z},ang:{x:Math.random()*4-2,y:D.sg*3,z:Math.random()*4-2}});W.des.live.push(d);body.remove(D.g);W.scene.add(D.g);D.g.matrixAutoUpdate=false;D.off=d;D.lost=0;W.sfx.breakSnd('metal',1,{p:A(pos)});W.fx.sparks(pos,8,4);},
      fix(){for(const o of[B,G,...doors.flatMap(D=>[D.m,D.p])]){const g=o.geometry;if(g.userData.tpl){undent(g);g.index.array.set(g.userData.tpl.index.array);g.index.needsUpdate=true;}}for(const p of panes){p.broken=false;p.crack=0;}
        for(const D of doors){if(D.off){const i=W.des.live.indexOf(D.off);if(i>=0)W.des.drop(i);W.scene.remove(D.g);D.g.matrixAutoUpdate=true;D.g.visible=true;D.g.scale.set(1,1,1);D.g.position.fromArray(O['door_'+D.n]);body.add(D.g);D.off=null;}D.ang=D.to=D.av=D.free=D.hold=0;D.g.rotation.set(0,0,0);}v.bent=0;v.ajar=0;},
      useDoor(i,open=!doors[i].to){const D=doors[i];if(!D||D.off)return;D.free=0;D.to=open?OPEN:0;D.hold=0;if(open||D.ang>.02)v.ajar=1;W.sfx.play(open?'cardoor_open':'cardoor_close',{p:A(world(D.g.position)),v:open?1:.35});},
      // the driver getting in or out: opens, then shuts by itself (main.js makes the sounds)
      swing(i,t){const D=doors[i];if(!D||D.off)return;D.free=0;D.to=OPEN;D.ang=Math.max(D.ang,.35);D.hold=t;D.still=1;v.ajar=1;},
      doorAt(p){const l=v.group.worldToLocal(v1.copy(p));if(!O.door_fl){for(const D of doors){const o=D.g.position;if(!D.off&&l.y>.2&&l.y<v.size[1]-.4&&Math.abs(l.x-o.x)<.8&&l.z>o.z-.06&&l.z<o.z+1.2)return D.i;}return-1;} /* the bus has its doors on one side */const z0=O.door_fl[2];if(l.y<.2||l.y>v.size[1]-.02||l.z<z0-.06||l.z>(NM[2]?O.door_rl[2]+.91:z0+DL)||Math.abs(l.x)<.45)return-1;const i=(NM[2]&&l.z>=O.door_rl[2]?2:0)+(l.x>0?1:0);return doors[i].off?-1:i;},
      tick(dt){if(v.skis)for(const s of v.skis)s.rotation.y=v.steer||0;const inside=v===W.drive&&W.camMode,gm=inside?inM:v===W.drive||v.remote||v.who?outM:glassM;if(G.material!==gm)for(const o of v.glass)if(!v.burnt)o.material=gm;
        for(const D of doors)if(D.off){const b=D.off.body;if(!b||!W.des.live.includes(D.off)){if(!D.lost){D.lost=1;W.scene.remove(D.g);}continue;}const t=b.translation(),r=b.rotation();D.g.matrix.compose(v1.set(t.x,t.y,t.z),q1.set(r.x,r.y,r.z,r.w),v2.set(1,1,1));D.g.matrixWorldNeedsUpdate=true;}
        if(!v.ajar&&!doors.some(D=>D.free))return;const lv=v.body3?.linvel();let ax=0,az=0;if(lv&&dt>0){if(last){v1.set((lv.x-last.x)/dt,0,(lv.z-last.z)/dt).applyQuaternion(q1.copy(v.group.quaternion).invert());ax=clamp(-v1.x,-30,30);az=clamp(v1.z,-30,30);}last={x:lv.x,z:lv.z};}
        let open=0;for(const D of doors){if(D.off)continue;if(D.free){D.av+=SC?(Math.abs(az)*.25-6*Math.cos(D.ang)-D.av*1.1)*dt:(Math.cos(D.ang)*ax*-D.sg*1.2+Math.sin(D.ang)*az*1.2-Math.sin(D.ang)*Math.abs(v.fs||0)*.35-D.av*1.1)*dt;D.ang+=D.av*dt;if(D.ang>OPEN){D.ang=OPEN;if(D.av>1.5)W.sfx.impact('metal',.25,{p:A(world(D.g.position))});D.av*=-.3;}else if(D.ang<.03){D.ang=.03;if(D.av<-1.2)W.sfx.play('cardoor_close',{p:A(world(D.g.position)),v:.5});D.av*=-.35;}}
          else{if(D.hold>0&&(D.hold-=dt)<=0)D.to=0;else if(D.to&&!D.hold&&Math.abs(v.fs||0)>2.5)D.to=0;const o=D.ang,s=(D.to?3.4:4.6)*dt;D.ang+=clamp(D.to-D.ang,-s,s);if(!D.to&&o>0&&D.ang<.001){D.ang=0;if(!D.still)W.sfx.play('cardoor_close',{p:A(world(D.g.position))});D.still=0;}}
          hang(D);if(D.ang>.001||D.free)open=1;}v.ajar=open;if(!open)last=null;},
      stats(){let n=0;v.group.traverse(o=>{if(o.isMesh)n+=o.geometry.index.count/3;});return{total:n};},
      anims:{'Open all doors':()=>{for(const D of doors)v.useDoor(D.i,true);},'Close all doors':()=>{for(const D of doors)v.useDoor(D.i,false);}},
      dispose(){}});
    v.setPaint(tint);v.setLights(false,false);return v;};
}
