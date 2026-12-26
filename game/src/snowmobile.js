// The snowmobile: what the game needs to know of it before wagon.js puts the model's parts on. It has no doors and no cabin; the
// rider sits astride and holds a bar that turns with the skis. v.bars marks it: rider.js and viewmodel.js pose hands and feet by it,
// main.js lets it grip where cars slide and makes it crawl on bare ground, tracks.js draws one broad track.
import * as THREE from 'three';
import {EXTRA,VEHICLE_KINDS} from './vehicles.js';
export function snowmobile(info){const O=info.origin,seat=info.seat,pivot=O.steer;
  EXTRA.snowmobile=hex=>{const g=new THREE.Group(),body=new THREE.Group(),none=()=>{};g.name='snowmobile';g.add(body);
    // the bar turns about an upright axis: z of steerM is up, so views.js can turn it as it turns any steering wheel
    const steerM=new THREE.Matrix4().makeTranslation(...pivot).multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2)),bar=new THREE.Group();bar.name='interior';bar.matrixAutoUpdate=false;bar.matrix.copy(steerM);body.add(bar);
    // four small wheels carry it, set wide enough that it does not tip over; they are not drawn
    const R=info.wheelR,wheelPos=[[-.5,R,-1.02],[.5,R,-1.02],[-.42,R,.95],[.42,R,.95]],wheels=wheelPos.map(p=>{const w=new THREE.Group();w.position.set(...p);body.add(w);return w;}),[W,H,L]=info.size;
    return{kind:'snowmobile',group:g,body,wheels,meshes:{interior:bar},inBuilt:1,steerMesh:bar,steerM,steerR:.31,size:[W,H,L],mass:330,top:30,acc:9.5,awd:1,wheelR:R,wheelRadii:wheelPos.map(()=>R),wheelPos,
      bars:{pivot,grips:info.grips},turnK:.42,seat:[seat[0],seat[1]+.73,seat[2]-.02,.24,seat[1]+.10],exhaust:[.3,.35,-.9],lights:{head:[[-.14,.8,-1.2],[.14,.8,-1.2]],tail:[[-.1,.68,1.36],[.1,.68,1.36]]},glass:[],panes:[],beacons:[],hex0:hex||info.livery,
      setLights:none,setSiren:none,breakGlass(){return false;},nearestPane(){return-1;},fix:none,stats(){return{total:0};},dispose:none};};
  if(!VEHICLE_KINDS.includes('snowmobile'))VEHICLE_KINDS.push('snowmobile');}
// Where a hand holds the bar when it is turned, in the vehicle's own space. s: 1 right, -1 left
export const gripAt=(v,s,turn,o)=>{const{pivot:p,grips:G}=v.bars,g=G[s>0?1:0],x=g[0]-p[0],z=g[2]-p[2],c=Math.cos(turn),n=Math.sin(turn);return o.set(p[0]+x*c+z*n,g[1],p[2]-x*n+z*c);};
