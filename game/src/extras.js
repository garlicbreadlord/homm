// Lettering on signs, power lines and the pond.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {LI} from './texlist.js';
import {LIFTW} from './terrain.js';
import {handOver} from './blob.js';
import {NOTES} from './furniture.js';
const V=new THREE.Vector3(),QD=[[-1,-1],[1,-1],[1,1],[-1,1]];
// A board with a heading and lines of 'what|price', by hand in chalk: in two columns when it is wide
// A notice on paper: a heading, then centred lines, each as large as fits. A line that starts with ! is printed bold
function notice(g,p,X,Y,w,h){const[T,...L]=p.txt.split('\n'),m=w*.88,put=(t,z,y,f)=>{g.font=`${f} ${z}px Georgia,"Times New Roman",serif`;const k=Math.min(1,m/g.measureText(t).width);if(k<1)g.font=`${f} ${z*k}px Georgia,"Times New Roman",serif`;g.fillText(t,X+w/2,Y+y);};g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();g.textAlign='center';
  g.fillStyle=p.tc;put(T,h*.15,h*.15,700);g.globalAlpha=.7;g.fillRect(X+w*.12,Y+h*.255,w*.76,h*.008);g.globalAlpha=1;g.fillStyle='#2a2622';const r=h*.66/L.length;L.forEach((t,i)=>{const b=t[0]==='!';put(b?t.slice(1):t,Math.min(r*.72,h*(b?.092:.066)),h*.29+(i+.5)*r,b?700:400);});g.restore();}
function menu(g,p,X,Y,w,h){if(!p.txt.includes('|'))return notice(g,p,X,Y,w,h);const[T,...L]=p.txt.split('\n').map(s=>s.split('|')),n=w/h>1.9?2:1,m=w*.045,top=h*.23,R=Math.ceil(L.length/n),rh=(h-top-h*.05)/R,cw=(w-m*(n+1))/n,z=Math.min(rh*.74,h*.085,cw*.085);g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();
  g.fillStyle='#e8b868';g.font=`700 ${h*.115}px Georgia,"Times New Roman",serif`;g.textAlign='center';g.fillText(T[0],X+w/2,Y+h*.115,w*.9);g.globalAlpha=.6;g.fillRect(X+m,Y+h*.195,w-m*2,Math.max(1.5,h*.005));g.globalAlpha=1;
  L.forEach(([a,b],i)=>{const x=X+m+(i/R|0)*(cw+m),y=Y+top+(i%R+.5)*rh;g.fillStyle=p.tc;g.font=`${z}px Georgia,"Times New Roman",serif`;g.textAlign='left';g.fillText(a,x,y,cw*.74);const e=Math.min(cw*.74,g.measureText(a).width);g.textAlign='right';g.fillStyle='#f4d9a0';g.fillText(b||'',x+cw,y,cw*.3);const l=x+cw-Math.min(cw*.3,g.measureText(b||'').width);g.globalAlpha=.35;for(let d=x+e+z*.4;d<l-z*.3;d+=z*.42)g.fillRect(d,y+z*.24,z*.09,z*.09);g.globalAlpha=1;});g.restore();}
const near=(p,q)=>p.txt===q.txt&&Math.abs(p.p[0]-q.p[0])+Math.abs(p.p[1]-q.p[1])+Math.abs(p.p[2]-q.p[2])<.004;
export class Signs{ // one texture, one draw call for every sign in town
  constructor(scene){this.scene=scene;this.l=[];}
  // key: site key + ':' + piece index. m: world matrix of the piece without scale
  add(key,p,m){this.l.push({key,p,wm:m.clone()});}
  build(){
    this.k=new Map();const S=2048,RH=96,K=this.scene.userData.low?.5:1,c=document.createElement('canvas'),g=c.getContext('2d'),slots=new Map(),D=[],B=[]; /* phones: half the sharpness */let x=0,y=0;
    // first where everything goes: names in rows, then boards and notices, the tall ones first
    for(const e of[...this.l,...NOTES.map(n=>({p:{...n,s:[.55,.77]}}))]){const p=e.p,k=p.txt+'|'+p.tc;if(slots.has(k))continue;if(p.txt.includes('\n')){const w=p.s[0]>1.3?896:p.s[0]>.78?560:340;slots.set(k,null);B.push([k,p,w,Math.round(w*p.s[1]/p.s[0])]);continue;}
      const f=/^[\d]+$|^STOP$|LN$|RD$|ST$|WAY$|LOOP$|TRACK$/.test(p.txt)||p.tc==='#f3f5ef'?'700 64px "Arial Narrow", Arial, sans-serif':'600 60px Georgia, "Times New Roman", serif';g.font=f;const w=Math.min(S,Math.ceil(g.measureText(p.txt).width)+24);if(x+w>S){x=0;y+=RH;}slots.set(k,[x,y,w,RH]);D.push(()=>{const[a,b]=slots.get(k);g.font=f;g.fillStyle=p.tc||'#fff';g.fillText(p.txt,a+w/2,b+RH/2+3);});x+=w;}
    y+=RH;const rows=[];B.sort((a,b)=>b[3]-a[3]);for(const[k,p,w,h]of B){let q=rows.find(q=>q.x+w<=S);if(!q){rows.push(q={x:0,y});y+=h;}slots.set(k,[q.x,q.y,w,h]);q.x+=w;D.push(()=>{const[a,b]=slots.get(k);menu(g,p,a,b,w,h);});}
    const HS=Math.min(8192,y);this.lost=0;c.width=S*K;c.height=HS*K;g.scale(K,K);g.textBaseline='middle';g.textAlign='center';for(const f of D)f();for(const[k,s]of slots)if(s[1]+s[3]>HS){slots.delete(k);this.lost++;console.warn('no room for the sign '+k.slice(0,40));}else{const[a,b,w,h]=s;slots.set(k,[a/S,1-(b+h)/HS,(a+w)/S,1-b/HS,w/h]);}this.high=HS;
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.onUpdate=()=>{t.onUpdate=null;c.width=c.height=1;t.image={width:S*K,height:HS*K};};const N=[],I=[],C=[],P=this.p0=[],T=this.uv=[];this.slots=slots;
    this.l=this.l.filter(e=>slots.has(e.p.txt+'|'+e.p.tc));for(const e of this.l){const p=e.p,k=p.e?1.6:0;e.sg=[];for(const f of p.sup||p.txt.includes('\n')?[1]:[1,-1]){const b=P.length/3;e.sg.push(b);p.k==='cyl'?V.set(0,f,0):V.set(0,0,f);V.transformDirection(e.wm);for(let c=0;c<4;c++){P.push(0,0,0);T.push(0,0);N.push(V.x,V.y,V.z);C.push(k,k,k);}I.push(b,b+1,b+2,b,b+2,b+3);}this.lay(e);this.k.set(e.key,e);}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.setIndex(I);this.p0=new Float32Array(P);this.uv=null;
    const m=patch(new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),'plain',{SIGN:1}),o=m.onBeforeCompile;
    m.onBeforeCompile=s=>{o(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 color;varying float vGl;').replace('#include <uv_vertex>','#include <uv_vertex>\nvGl=color.r;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vGl;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vGl;');};
    this.m=new THREE.Mesh(G,m);this.m.renderOrder=2;this.m.frustumCulled=false;this.scene.add(this.m);}
  all(on){for(const k of this.k.keys())this.show(k,on);}
  // the corners of a piece's lettering, and where in the picture it is
  lay(e){const p=e.p,s=this.slots.get(p.txt+'|'+p.tc),cy=p.k==='cyl',M=p.txt.includes('\n'),W=p.tw||p.s[0]*(M?1:.9),H=p.th||p.s[1]*(M?1:.8),nz=(cy?p.s[1]:p.s[2])/2+.004,T=this.uv||this.m.geometry.attributes.uv.array;let h=Math.min(H,W/s[4]*1.1),w=h*s[4];if(w>W){w=W;h=w/s[4];}
    e.sg.forEach((b,n)=>{const f=n?-1:1;QD.forEach(([u,v],c)=>{cy?V.set(u*w/2*f,f*nz,-v*h/2):V.set(u*w/2*f,v*h/2,nz*f);V.applyMatrix4(e.wm);V.toArray(this.p0,(b+c)*3);T[(b+c)*2]=u<0?s[0]:s[2];T[(b+c)*2+1]=v<0?s[1]:s[3];});});}
  // Lot L now stands as B. The plan its lettering was laid out from is made at build time, and now and then a computer that rounds
  // differently puts a piece of furniture elsewhere, or another notice on the wall: the lettering becomes that of the pieces that are
  // really there. at: world matrix of a piece
  fit(L,B,at){if(!this.k||!B.tx?.length)return;const q='L'+L.i+':',E=[],D=[],M=[],A=this.m.geometry.attributes;for(const e of this.l)if(e.key.startsWith(q))E.push(e);const id=p=>p.txt+'|'+p.tc,X=B.tx.filter(i=>B.ps[i]?.txt&&this.slots.has(id(B.ps[i])));
    for(const i of X){const j=E.findIndex(e=>id(e.p)===id(B.ps[i]));if(j>=0)M.push([i,E.splice(j,1)[0]]);else D.push(i);}for(const i of D){const n=i=>/\n/.test(i),j=E.findIndex(e=>n(e.p.txt)===n(B.ps[i].txt)&&!!e.p.sup===!!B.ps[i].sup);if(j>=0)M.push([i,E.splice(j,1)[0]]);}
    if(!E.length&&M.every(([i,e])=>this.k.get(q+i)===e&&near(B.ps[i],e.p)))return;for(const[k]of this.k)if(k.startsWith(q))this.k.delete(k);let uv=0;
    for(const[i,e]of M){const p=B.ps[i];this.k.set(q+i,e);if(near(p,e.p)&&!e.off)continue;uv|=id(p)!==id(e.p);e.p=p;e.off=0;e.wm=at(L,p);this.lay(e);this.show(q+i,!B.dead?.[i]);}for(const e of E){e.off=1;this.draw(e,0);} /* no piece for it */if(uv)A.uv.needsUpdate=true;}
  // the lettering of one lot, put back with it
  lot(L){const q='L'+L.i+':';for(const k of this.k?.keys()||[])if(k.startsWith(q))this.show(k,1);}
  show(key,on){const e=this.k?.get(key);if(e)this.draw(e,on);}
  draw(e,on){const a=this.m.geometry.attributes.position;for(const b of e.sg)for(let i=0;i<4;i++)for(let q=0;q<3;q++)a.array[(b+i)*3+q]=on?this.p0[(b+i)*3+q]:this.p0[b*3+q];for(const b of e.sg)a.addUpdateRange(b*3,12);a.needsUpdate=true;}
}
export function wires(scene,list){if(!list?.length)return;const seg=scene.userData.low?5:9;const P=[],N=[],I=[];for(const[a,b]of list)for(const f of[0,1]){const n=seg,l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,ox=f*(b[2]-a[2])/l*.011,oz=-f*(b[0]-a[0])/l*.011,oy=f?0:.011;/* two bands crossed, so a wire shows from below too */for(let i=0;i<=n;i++){const t=i/n,sag=Math.sin(t*Math.PI)*.75,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t-sag,z=a[2]+(b[2]-a[2])*t,k=P.length/3;P.push(x-ox,y-oy,z-oz,x+ox,y+oy,z+oz);N.push(0,0,1,0,0,1);if(i<n)I.push(k,k+1,k+2,k+1,k+3,k+2);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(P.length/3*2).fill(0),2));g.setIndex(I);const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({color:0x111111,roughness:.6,side:THREE.DoubleSide}),'plain'));scene.add(m);return m;}
// Water. Shallow water shows its bed and gets darker and greener with depth. The surface mirrors the sky and, on the lake,
// the trees of the far shore: the mirrored ray is followed to the shore line, and below the tree tops it finds leaves.
function waterMat(L,ter){const m=patch(new THREE.MeshStandardMaterial({color:0x1b2b24,roughness:.08,metalness:0,transparent:true,depthWrite:false}),'plain',{WATER:1},{tHgt:{value:ter.W.tH},uLk:{value:new THREE.Vector4(L.x,L.z,L.rx,L.rz)},uTn:{value:new THREE.Vector2(ter.SIZE,1-1/ter.W.n)}}),o=m.onBeforeCompile;
  m.onBeforeCompile=q=>{o(q);q.fragmentShader=q.fragmentShader.replace('uniform float uIndoor;','uniform float uIndoor;uniform float uTime;uniform sampler2D tHgt;uniform vec4 uLk;uniform vec2 uTn;')
    .replace('vec3 wN=normalize(',`{vec2 w=vWP.xz;float t=uTime*.35,fd=length(vWP-cameraPosition),k1=1.-smoothstep(12.,60.,fd),k2=1.-.8*smoothstep(40.,220.,fd);vec2 e=vec2(.07,0.);
#define WH(p) (vn((p)*1.1+t)*.5*k2+vn((p)*3.3-t*1.4)*.2*k2+vn((p)*9.+t*2.3)*.05*k1)
float h0=WH(w),calm=.35+.9*smoothstep(.3,.75,vn(w*.035+t*.02));vec3 nw=normalize(vec3((h0-WH(w+e.xy))*.75*calm,1.,(h0-WH(w+e.yx))*.75*calm));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}
vec3 wN=normalize(`)
    .replace('vec3 fv=vWP-cameraPosition;float fd=length(fv);float ff=',`{ vec3 V=normalize(cameraPosition-vWP),r=reflect(-V,wN); r.y=abs(r.y)+.01; r=normalize(r); float bed=texture2D(tHgt,vWP.xz/uTn.x*uTn.y+.5).r,dp=max(0.,vWP.y-bed),F=.02+.98*pow(1.-clamp(dot(V,wN),0.,1.),5.);
  float path=dp*(1.+1./max(V.y,.25)); vec3 day=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.001))+reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.001));
  float turb=1.-exp(-path*.85); vec3 body=mix(vec3(.105,.085,.045),vec3(.016,.030,.022),smoothstep(.1,2.2,dp))*day;
  vec3 sky=skyR(r,.05); vec2 u=(vWP.xz-uLk.xy)/uLk.zw,dv=r.xz/uLk.zw; float A=dot(dv,dv),B=dot(u,dv),C=dot(u,u)-1.25,T=C<0.?(-B+sqrt(max(0.,B*B-A*C)))/max(A,1e-5):9.;
  vec2 hp=vWP.xz+r.xz*T; float top=12.+9.*vn(hp*.07)+6.*vn(hp*.31),y=r.y/max(length(r.xz),.05)*T; float tr=1.-smoothstep(top-2.5,top+1.5,y); vec3 leaf=mix(vec3(.030,.044,.016),vec3(.075,.098,.036),vn(vec2((hp.x+hp.y)*.4,y*.35)))*day*.55;
  sky=mix(sky,leaf,tr*(C<0.?.93:.95)); float fo=smoothstep(.05,.0,dp)*.0; float a=1.-(1.-turb)*(1.-F); a=mix(a,min(1.,a+.12),smoothstep(.0,.03,dp)); vec3 col=body*turb*(1.-F)+sky*F+reflectedLight.directSpecular*.8; if(uRealm.x>0.){ col=mix(col,deep(vec3(r.x,r.y+.25,r.z)),uRealm.x); a=mix(a,1.,uRealm.x*smoothstep(.0,.35,dp)); } a*=smoothstep(.0,.05,dp); gl_FragColor=vec4(col/max(a,.02)*smoothstep(.0,.05,dp),a); }
      vec3 fv=vWP-cameraPosition;float fd=length(fv);float ff=`);};return m;}
const plainMesh=(scene,P,I,m)=>{const g=new THREE.BufferGeometry(),n=P.length/3,N=new Float32Array(P.length);for(let i=0;i<n;i++)N[i*3+1]=1;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));g.setIndex(I);const o=new THREE.Mesh(g,m);o.receiveShadow=true;scene.add(o);return o;};
// The lake is a grid cut to its shore, the creeks are ribbons. Both run a little under the bank, which hides their edge.
export function water(scene,W,ter){
  const out=[];for(const L of[W.lake,...(W.lagoons||[])]){if(L.r)Object.assign(L,{rx:L.r+3,rz:L.r+3});const m=waterMat(L,ter),S=L.r?2:6,P=[],I=[],id=new Map(),v=(i,j)=>{const k=i*4096+j;let n=id.get(k);if(n===undefined){id.set(k,n=P.length/3);P.push(L.x+(i-64)*S,L.y,L.z+(j-64)*S);}return n;};
  for(let i=0;i<128;i++)for(let j=0;j<128;j++)if(L.d(L.x+(i-63.5)*S,L.z+(j-63.5)*S)<(L.r?3:8)){const a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1);I.push(a,c,b,b,c,d);}
  out.push(plainMesh(scene,P,I,m));}const m=out[0].material;
  for(const c of W.creeks){const P=[],I=[],n=c.pts.length;for(let i=0;i<n;i++){const a=c.pts[Math.max(0,i-1)],b=c.pts[Math.min(n-1,i+1)],p=c.pts[i],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,w=c.w[i]/2+3.4,nx=-(b[2]-a[2])/l*w,nz=(b[0]-a[0])/l*w;P.push(p[0]-nx,p[1],p[2]-nz,p[0]+nx,p[1],p[2]+nz);if(i<n-1){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2);}}
    out.push(plainMesh(scene,P,I,m));}
  for(const o of out){o.material.side=THREE.DoubleSide;o.renderOrder=1;}return out;}
// Concrete kerbs along the streets, in 120 m tiles so only nearby ones are drawn, let down where a drive or a crossing meets
// them. The ground right behind is flat in the height map, so a strip of the same ground is laid from the kerb's top down to it.
export function kerbs(scene,list,ter){
  const W=.15,T=120,tiles=new Map(),get=(p,k)=>{const q=Math.floor(p[0]/T)+','+Math.floor(p[2]/T)+k;let t=tiles.get(q);if(!t)tiles.set(q,t={k,P:[],N:[],U:[],C:[],I:[]});return t;};ter.setKerbs(list);
  for(const{pts}of list){const n=pts.length,loop=Math.hypot(pts[0][0]-pts[n-1][0],pts[0][2]-pts[n-1][2])<1.7,at=i=>loop?pts[(i+n)%n]:pts[Math.max(0,Math.min(n-1,i))];let run=0;
    const cr=pts.map((p,i)=>{const a=at(i-1),b=at(i+1),l=Math.hypot(b[0]-a[0],b[2]-a[2])||1;return{p,nx:(b[2]-a[2])/l,nz:-(b[0]-a[0])/l,h:p[4]}});
    for(let i=0;i<n-1+(loop?1:0);i++){const a=cr[i],b=cr[(i+1)%n],L=Math.hypot(b.p[0]-a.p[0],b.p[2]-a.p[2]);if(L>3)continue;
      // face, rounded edge, top; then the ground behind. [across, height as a share, normal across, normal up, light]
      const put=(t,S,E)=>{for(let q=0;q<S.length-1;q++){const o=t.P.length/3;for(const[c,e]of[[a,0],[b,1]])for(const r of[S[q],S[q+1]]){const x=c.p[0]+c.nx*r[0],z=c.p[2]+c.nz*r[0];t.P.push(x,(E?ter.h(x,z):ter.h(c.p[0],c.p[2]))+c.h*Math.max(0,r[1])+(r[1]<0?-.1:E&&r[1]===0?-.006:.002),z);const l=Math.hypot(r[2],r[3])||1;t.N.push(c.nx*r[2]/l,r[3]/l,c.nz*r[2]/l);t.U.push(run+e*L,r[0]+Math.max(0,r[1])*.1);t.C.push(r[4],0,0,1);}t.I.push(o,o+2,o+1,o+1,o+2,o+3);}};
      put(get(a.p,''),[[-.012,-1,-1,.1,.45],[-.004,.0,-1,.1,.5],[.004,.72,-1,.15,.95],[.022,.95,-.7,.7,1],[.045,1,0,1,1],[W,1,0,1,1]],0);put(get(a.p,'g'),[[W-.004,1,0,1,1],[W+.2,.78,0,1,1],[LIFTW*.62,.48,0,1,1],[LIFTW,0,0,1,1]],1);run+=L;}}
  const m=patch(new THREE.MeshStandardMaterial(),'layer',{},{uLayer:{value:LI.concrete},uTint:{value:new THREE.Color(1,1,1)}},{key:'kerb',map:`{ gUv=vQ; vec4 c=texture(tC,vec3(gUv,uLayer)),n=texture(tN,vec3(gUv,uLayer)); float l=dot(c.rgb,vec3(.2126,.7152,.0722))/.48,px=fwidth(vQ.x),j=abs(fract(vQ.x/3.)*3.-1.5); j=1.5-j;
    diffuseColor.rgb=vec3(.300,.288,.262)*mix(.75,l,.8)*(.84+.32*vn(vWP.xz*1.7)); diffuseColor.rgb*=1.-.6*clamp((.007-j)/px+.5,0.,1.)*min(1.,.014/px); diffuseColor.rgb*=mix(.62,1.,smoothstep(.45,.95,vCol.r)); gAO=mix(.7,1.,vCol.r); gNm=(n.xy*2.-1.)*.8; gRough=n.b; }`}),out=[];
  for(const t of tiles.values()){const g=new THREE.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));A('position',t.P,3);A('normal',t.N,3);if(!t.k){A('uv',t.U,2);A('color2',t.C,4);}g.setIndex(t.I);const o=new THREE.Mesh(handOver(g),t.k?ter.mat:m);o.receiveShadow=true;scene.add(o);out.push(o);}
  tiles.clear();return{tiles:out,update(c,far=170){for(const o of out){const s=o.geometry.boundingSphere;o.visible=Math.hypot(s.center.x-c.x,s.center.z-c.z)<far+s.radius;}for(const o of ter.sl||[]){const s=o.geometry.boundingSphere;o.visible=Math.hypot(s.center.x-c.x,s.center.z-c.z)<80+s.radius;}}};}
// The land past the edge of the map: the edge drawn on outwards, rising into wooded hills, with the roads that leave town.
export function beyond(scene,W,ter){
  const h=ter.half,D=[-.4,.6,14,45,75,100,130,175],P=[],N=[],U=[],C=[],I=[],n=ter.q.low?300:600,sea=W.water?.lake?.sea&&W.water.lake,hy=(x,z)=>{const y=ter.h(x,z);if(!sea)return y;const d=sea.d(x,z);return d<30?Math.min(y,sea.y+Math.max(-5,.4+d*.16)):y;},put=(x,z)=>{P.push(x,hy(x,z)-.03,z);U.push(x/2.5,z/2.5);C.push(1,0,.5,1);N.push(0,1,0);};
  const mesh=(P,N,U,C,I,m)=>{const g=new THREE.BufferGeometry(),A=(k,a,q)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,q));A('position',P,3);A('normal',N,3);A('uv',U,2);A('color2',C,4);g.setIndex(I);g.computeVertexNormals();const o=new THREE.Mesh(handOver(g),m);o.receiveShadow=true;scene.add(o);return o;};
  // one mesh for each side, so that only the sides in view are drawn
  const mo=patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide}),'layer',{},{uLayer:{value:LI.forest_floor},uTint:{value:new THREE.Color(1.9,1.95,1.45)}},{key:'out'});
  for(let s=0;s<4;s++){const o=P.length/3;for(let i=0;i<=n;i++)for(const d of D){const a=(i/n*2-1)*(h+Math.max(0,d)),b=h+d,p=s===0?[a,-b]:s===1?[-a,b]:s===2?[-b,-a]:[b,a];put(p[0],p[1]);}const w=D.length;for(let i=0;i<n;i++)for(let j=0;j<w-1;j++){const k=o+i*w+j;I.push(k,k+w,k+1,k+1,k+w,k+w+1);}mesh(P,N,U,C,I,mo);for(const a of[P,N,U,C,I])a.length=0;}
  const p=[],q=[],u=[],c=[],ix=[];for(const e of W.exits||[]){const L=e.pts,w=e.w/2+1.2;for(let i=0;i<L.length;i++){const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,o=p.length/3;for(let j=0;j<=4;j++){const k=(j/2-1)*w,x=L[i][0]-dz*k,z=L[i][1]+dx*k;p.push(x,ter.h(x,z)+.03+(Math.abs(k)<w?.03:0),z);q.push(0,1,0);u.push(k,i*4.5);c.push(e.w/2,0,0,1);}if(i<L.length-1)for(let j=0;j<4;j++)ix.push(o+j,o+j+5,o+j+1,o+j+1,o+j+5,o+j+6);}}
  mesh(p,q,u,c,ix,patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),'layer',{},{uLayer:{value:LI.asphalt},uTint:{value:new THREE.Color(1,1,1)}},{key:'outroad',map:`{ gUv=vWP.xz/3.; vec4 k=texture(tC,vec3(gUv,uLayer)),n=texture(tN,vec3(gUv,uLayer)); float x=abs(vQ.x),px=fwidth(vQ.x); vec3 a=vec3(.105,.103,.099)*clamp(.5+.5*dot(k.rgb,vec3(.33))/.036,.5,1.4); vec3 g=vec3(.30,.26,.20)*(.7+.6*vn(vWP.xz*5.));
    float ln=clamp((.055-abs(x-.13))/px+.5,0.,1.); a=mix(a,vec3(.55,.37,.07),ln*.8); a=mix(a,vec3(.55),clamp((.055-abs(x-vCol.r+.45))/px+.5,0.,1.)*.8); diffuseColor.rgb=mix(a,g,smoothstep(vCol.r-.05,vCol.r+.15,x+(vn(vWP.xz*3.)-.5)*.3)); gNm=n.xy*2.-1.; gRough=n.b; }`}));
}
