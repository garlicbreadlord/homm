// The Shadow Realm: the town as its own shadow sees it, bleached under a black sun, every shadow a window full of stars. Rifts lead
// there and back. What the shadows do is in shade.js.
//   W.realm = new Realm(W, scene, hooks); .on, .k (0..1, how far the growth has come), enter(), leave(), toggle(), rifts, nearest(x,z)
// Light, fog and sky of the realm are the time of day called 'realm' (sky.js); what the surfaces look like is in shaders.js (realm, deep)
// behind NUM_SPOT_LIGHTS, so daylight programs do not even contain it. 
import {SPEC} from './maps/index.js';
import * as THREE from 'three';
import {soon} from './late.js';
import {Haunt} from './haunt.js';
import {U} from './shaders.js';
import {waterD,lotAt,roadsAt} from './town.js';

const V3=THREE.Vector3,hash=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);},cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const RIFT_H=5,RIFT_W=5;const DOOR=1.95; // half the way between the feet of the arch
const HEX=n=>'#'+n.toString(16).padStart(6,'0');
const VS=`attribute vec4 aP; varying vec2 vP; varying vec3 vV; varying float vS; varying float vA; varying float vD; uniform float uTime; uniform float uOpen; uniform float uSeed;
void main(){ vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 rt=normalize(modelMatrix[0].xyz); vec3 w;
  if(aP.w<.5){ vP=vec2(position.x*${(RIFT_W/2).toFixed(2)},(position.y*.5+.5)*${RIFT_H.toFixed(2)}); vP.y-=.15; w=o+rt*vP.x+vec3(0.,vP.y,0.); vS=0.; vA=1.; }
  else { // flakes that are drawn in: they circle, come closer and go out at the edge
    float a=fract(uTime*(.05+.07*aP.x)+aP.y),r=mix(3.6,.15,a*a),an=aP.z*6.283+a*5.+uTime*.1; vec3 c=o+vec3(cos(an)*r,mix(.1+aP.x*4.2,1.7+(aP.x-.5)*1.6,a),sin(an)*r*.8); vec3 f=normalize(cameraPosition-c),s=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,s);
    float sz=(.007+.015*aP.x)*uOpen; w=c+(s*position.x+u*position.y)*sz; vS=1.; vP=position.xy; vA=smoothstep(0.,.15,a)*smoothstep(1.,.75,a); }
  vV=w-cameraPosition; vD=length(vV); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const FS=`precision highp float; varying vec2 vP; varying vec3 vV; varying float vS; varying float vA; varying float vD; uniform float uTime; uniform float uOpen; uniform float uSeed; uniform float uB; uniform float uSide; uniform vec3 uFogC; uniform float uFogD; uniform sampler2D tPan;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.3+vn(p*4.7+3.)*.2;}
const vec3 HOT=vec3(1.,.93,.80),RIM=vec3(.62,.50,.34);
// the far side, photographed there (tools/rift_view.mjs): the realm above, the town in the sun below. One look round each
vec3 far(vec3 d,float half_){ float e=clamp(atan(d.y,length(d.xz))/1.31+.445,.004,.996); vec2 u=vec2(atan(d.x,-d.z)*.15915494+uSeed*.137,(e+half_)*.5); vec2 gx=dFdx(u),gy=dFdy(u); gx.x-=floor(gx.x+.5); gy.x-=floor(gy.x+.5); return textureGrad(tPan,u,gx*.75,gy*.75).rgb; }
void main(){
  if(vS>.5){ float r=dot(vP,vP); if(r>1.)discard; float k=(1.-r)*vA; vec3 c=mix(RIM,HOT,.4)*uB*k*1.6; gl_FragColor=vec4(c,k*.35); return; }
  // A hole torn in the day as if it were paper, as wide as the arch and with no thickness at all: from the side there is nothing there.
  // It does not flicker; only its edge smoulders, slowly
  float t=uTime,top=4.45,a=clamp((vP.y-2.3)/(top-2.3),0.,1.),hw=2.32*sqrt(max(0.,1.-a*a))*uOpen;
  vec2 q0=vP*vec2(1.7,1.9)+uSeed; float jag=(fb(q0+t*.02)-.5)*.34+(vn(vP*13.+uSeed)-.5)*.07+(vn(vP*47.)-.5)*.02;
  float d=max(abs(vP.x)-hw,(vP.y-top*(.3+.7*uOpen))*.8)+jag*smoothstep(.0,.6,vP.y+.2); if(uOpen<.02)d=1.;
  float px=fwidth(d)+.002,in_=1.-smoothstep(-px,px,d);
  float fib=.018+.055*vn(vP*7.+3.),pap=(1.-smoothstep(fib-.008,fib,d))*(1.-in_); // the torn rim: bare paper
  float em=smoothstep(.35,.75,vn(vP*5.+vec2(t*.13,-t*.09)+uSeed)); vec3 e=mix(vec3(.62,.56,.47),vec3(1.5,.42,.08),em*smoothstep(fib*.25,fib,d))*pap;
  float gl=exp(-max(d,0.)*4.)*step(0.,d)*.10*uOpen; e+=HOT*gl;
  vec3 rd=normalize(vV); vec3 o=vec3(0.); if(in_>0.){ o=uSide<.5?far(rd,1.)*1.02:far(rd,0.)*.85; o*=1.-.45*exp(d*14.); }
  float al=max(in_,max(pap,gl)); float f=exp(-uFogD*vD*vD/(vD+40.)); float ed=smoothstep(${(RIFT_W/2).toFixed(2)},${(RIFT_W/2-.5).toFixed(2)},abs(vP.x));
  gl_FragColor=vec4(mix(uFogC*al,o*in_*uB+e*min(uB,2.6),f)*ed,al*ed); }`;

// Where the rifts stand: [name, x, z] near a place; each moves to the first free spot around it
const SPOTS=SPEC?.rifts||[['Maple arch',-176,-138],['Main Street arch',38,-19],['Forest arch',300,-330],['Lake arch',-186,262],['Farm arch',-600,130]];

export class Realm{
  constructor(W,scene,h){this.W=W;this.h=h;this.on=false;this.k=0;this.tr=null;this.rifts=[];this.t=0;this.cool=0;this.sp=new V3();
    const n=64,P=[-1,-1,0,1,-1,0,1,1,0,-1,1,0],A=new Array(16).fill(0),I=[0,1,2,0,2,3];for(let i=0;i<n;i++){const a=hash(i,3)*.999,b=hash(i,7),c=hash(i,11);for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(x,y,0);A.push(a,b,c,1);}const o=4+i*4;I.push(o,o+1,o+2,o,o+2,o+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aP',new THREE.Float32BufferAttribute(A,4));g.setIndex(I);g.boundingSphere=new THREE.Sphere(new V3(0,2,0),5);
    this.pan=soon('tex/rift_view.webp',1);this.pan.wrapS=THREE.RepeatWrapping;this.pan.anisotropy=4;
    this.uB={value:1};this.uSide={value:0};this.haunt=new Haunt(W,scene);
    for(const[name,x,z]of SPOTS){const p=this.free(x,z),y=W.ter.h(p.x,p.z);
      const m=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,toneMapped:false,uniforms:{uTime:U.uTime,uFogC:U.uFogC,uFogD:U.uFogD,uB:this.uB,tPan:{value:this.pan},uSide:this.uSide,uOpen:{value:1},uSeed:{value:hash(x,z)*40}}}));
      m.position.set(p.x,y,p.z);m.renderOrder=7;m.visible=false;scene.add(m);const l=h.light({x:p.x,y:y+1.5,z:p.z,r:15,i:1,kind:0,c:'#ffe9c4',prio:0,on:0});this.rifts.push({name,x:p.x,y,z:p.z,m,l});}
  }
  free(x,z){const W=this.W,ok=(x,z)=>{if(waterD(x,z)<4||lotAt(x,z,3.6))return false;for(const o of roadsAt(x,z))if(o.e<2)return false;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of W.solidGrid.get(((x>>4)+a)+','+((z>>4)+b))||[])if(Math.hypot(t.x-x,t.z-z)<3.2)return false;return Math.abs(W.ter.h(x+1.5,z)-W.ter.h(x-1.5,z))<1.2;};
    for(let r=0;r<40;r+=1.5)for(let i=0;i<14;i++){const a=i/14*6.283+r,q={x:x+Math.cos(a)*r,z:z+Math.sin(a)*r};if(ok(q.x,q.z))return q;}return{x,z};}
  nearest(x,z){let b=null,d=1e9;for(const r of this.rifts){if(r.shut)continue;const q=Math.hypot(r.x-x,r.z-z);if(q<d){d=q;b=r;}}return b&&{r:b,d};}
  enter(){return this.go(true);}
  leave(){return this.go(false);}
  toggle(){return this.go(!this.on);}
  // The change takes a second: the view is drawn in, goes white, and comes out on the other side at the same place
  async go(to){if(this.tr||to===this.on)return false;const tr=this.tr={t:0,to,ready:0};this.play('rift_open');try{if(to)await this.h.night(true);}catch(e){console.warn('realm',e);}tr.ready=1;return true;}
  play(n,o){const s=this.W.sfxRaw;return s?.meta?.has?.(n)?s.play(n,o||{}):null;}
  swap(to){const W=this.W;this.on=to;
    if(to){this.back={time:W.time,weather:W.weather,fog:W.fog,snow:W.snow};W.want=null;W.time='realm';W.weather='clear';W.fog=0;this.k=0;}
    else{const b=this.back||{time:'day',weather:'clear',fog:0};W.time=b.time;W.weather=b.weather;W.fog=b.fog;this.k=0;for(const L of W.lights)this.untone(L);}
    W.scenery?.realm(to);this.uSide.value=to?1:0;U.uRealm.value.x=this.k;
    if(W.people){W.people.clear();W.people.first=null;} // the town's people are there too, but only their shadows (people.js)
    this.h.mood();this.h.relight();if(to){for(const L of W.lights)this.tone(L);W.scape?.stop();if(W.shade)W.shade.heard=null;}
    const v=W.post.volU;v.uHaze.value=to?.002:.02;v.uHazeIn.value=to?.002:.004;this.amb?.stop?.(.6);this.amb=null;W.creatures?.realm?.(to);if(!to){this.haunt.clear();if(!W.story?.on&&this.tr)W.home?.first('realm');}W.log.push(['realm',to]);this.cool=2.5;W.ui?.root?.classList?.toggle('in-realm',to);}
  // A setting of the world menu changed while here: keep it for the way back
  keep(k,v){if(!this.on||!/^(time|weather|fog)$/.test(k))return false;this.back[k]=v;return true;}
  // No lamp burns there: the black sun and what the player brings are the only light
  tone(L){if(L._c||L.rift||L.life||L.kind===3||!L.lamp&&!L.B||L.B?.spawned)return;L._c=L.col.clone();L._f=L.flick;L._o=L.on;L.on=0;this.h.glow(L);}
  untone(L){if(!L._c)return;L.col.copy(L._c);L.flick=L._f;L.on=L._o;L._c=null;this.h.glow(L);}
  update(dt){this.haunt.update(dt);const W=this.W,d=W.drive,P=d?d.pos:W.player.p,cam=W.cam.position,F=W.post.fu;this.t+=dt;this.cool-=dt;
    if(this.on){this.k=Math.min(1,this.k+dt/3.5);const u=U.uRealm.value;u.w=this.t;u.x=.35+.65*this.k*(2-this.k);if(!this.amb&&W.sfxRaw?.meta?.has?.('realm_amb'))this.amb=W.sfxRaw.loop('realm_amb',{v:.8});}
    // the rift in front of us: light, sound, bent picture
    const n=this.nearest(P.x,P.z);this.uB.value=this.on?1.3:4.2;let bent=0;
    for(const r of this.rifts){const q=Math.hypot(r.x-cam.x,r.z-cam.z);r.m.visible=!r.shut&&q<(this.on?110:230);r.m.rotation.y=r.yaw||0;r.l.on=!r.shut&&q<60?1:0;r.l.i=(this.on?11:240)*(.9+.1*Math.sin(this.t*7+r.x));if(this.on)r.l.col.setRGB(1,.80,.55);else r.l.col.setRGB(1,.92,.76);
      if(r===n?.r){if(q<38&&!this.lp&&W.sfxRaw?.meta?.has?.('rift_loop')){this.lp=W.sfxRaw.loop('rift_loop',{p:[r.x,r.y+1.6,r.z],v:.8});this.lr=r;}if(q<40){const s=this.sp.set(r.x,r.y+1.75,r.z).project(W.cam);if(s.z<1&&Math.abs(s.x)<1.6){F.uRif.value.set(s.x*.5+.5,s.y*.5+.5,1.9/(Math.max(.6,q)*Math.tan(W.cam.fov*Math.PI/360)*2),.007*cl((40-q)/10));bent=1;}}}}
    if(!bent)F.uRif.value.w=0;if(this.lp&&(this.lr!==n?.r||n.d>42)){this.lp.stop(.4);this.lp=null;}
    if(n&&n.d<45&&!this.on&&!this.pre&&W.ready){this.pre=1;this.h.night(true).then(()=>W.creatures?.lay?.()).catch(()=>{this.pre=0;});W.sfxRaw?.preload?.(['rift_open','realm_amb'].filter(k=>W.sfxRaw.meta?.has(k)));}
    if(n&&!this.tr&&this.cool<0&&this.through(n.r,P,d?Math.max(2.2,(d.L||d.size?.[2]||4.6)/2+.7):.55)&&Math.abs(P.y-n.r.y)<4&&W.play)this.toggle();
    // stay clear of the tear for a moment after coming through, or it would take us straight back
    if(this.cool>0&&n&&n.d<1.8&&!this.tr)this.cool=Math.max(this.cool,.4);
    const T=this.tr;if(T){T.t+=T.ready||T.t<.42?dt:0;if(!T.done&&T.t>=.5&&T.ready){T.done=1;this.swap(T.to);}if(T.t>=1.15)this.tr=null;const a=T.t<.5?T.t/.5:cl(1-(T.t-.5)/.65);F.uTr.value=this.tr?a:0;}else F.uTr.value=0;}
  // Is somebody at P in the doorway of an arch, no further than `deep` from its plane?
  through(r,P,deep){const c=Math.cos(r.yaw||0),s=Math.sin(r.yaw||0),x=P.x-r.x,z=P.z-r.z;return Math.abs(x*c-z*s)<DOOR&&Math.abs(x*s+z*c)<deep;}
  // Knocked out over there: wake up in daylight
  die(){if(!this.on)return false;this.tr=null;this.swap(false);this.W.post.fu.uTr.value=0;return true;}
}
