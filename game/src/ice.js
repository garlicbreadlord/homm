// A lake frozen over (maps/snow.js): level ground in the height map, its look drawn here. One sheet, one draw call. Blown snow lies on it in drifts;
// between them the bare ice shows, dark, with white cracks that go down into it.
import * as THREE from 'three';
import {patch} from './shaders.js';
const LOOK=`{ vec2 q=vWP.xz; vec3 V=normalize(cameraPosition-vWP); float far=smoothstep(30.,140.,length(cameraPosition-vWP));
  float big=vn(q*.045)*.6+vn(q*.16+9.)*.4; vec3 c=mix(vec3(.018,.05,.062),vec3(.055,.115,.135),big);
  // the same crack seen at two depths: the lower one slides under the upper as the eye moves
  float cr=0.; for(int i=0;i<2;i++){ vec2 u=q-V.xz/max(V.y,.22)*(.02+.22*float(i)); u+=(vec2(vn(u*1.3),vn(u*1.3+31.))-.5)*.35;
    cr+=(plate(u*.16,.0035)*1.1+plate(u*.55+7.,.007)*.55*smoothstep(.40,.55,vn(u*.09+3.)))*(i==0?.75:.3); }
  float bub=smoothstep(.80,.92,vn(q*3.1))*smoothstep(.55,.7,vn(q*.3+5.));
  c=mix(c,vec3(.55,.64,.68),clamp(cr,0.,1.)*(1.-far*.7)+bub*.3*(1.-far));
  diffuseColor.rgb=c; gRough=mix(.10,.34,clamp(cr+vn(q*2.3)*.35,0.,1.)); gRough=mix(gRough,.28,far); }
`;
// how near the edge between two plates of ice is: straight cracks that meet at corners, not winding ones
const PLATE=`vec2 h2i(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float plate(vec2 p,float k){ vec2 n=floor(p),f=p-n,mg=vec2(0.),mr=vec2(0.); float m=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),r=g+h2i(n+g)-f; float d=dot(r,r); if(d<m){m=d;mr=r;mg=g;} }
  m=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=mg+vec2(i,j),r=g+h2i(n+g)-f; if(dot(mr-r,mr-r)>1e-5)m=min(m,dot(.5*(mr+r),normalize(r-mr))); }
  float w=fwidth(p.x)+fwidth(p.y); return smoothstep(k+w,.0,m)*min(1.,1.6*k/(w+k*.6)); }
`;
export class Ice{
  constructor(scene,L,ter){this.L=L;const S=4,n=96,P=[],N=[],I=[],id=new Map(),v=(i,j)=>{const k=i*4096+j;let q=id.get(k);if(q===undefined){id.set(k,q=P.length/3);P.push(L.x+(i-n/2)*S,L.y+.02,L.z+(j-n/2)*S);N.push(0,1,0);}return q;};
    // its edge runs in under the snow of the bank
    for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(L.d(L.x+(i-n/2+.5)*S,L.z+(j-n/2+.5)*S)<3){const a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1);I.push(a,c,b,b,c,d);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);g.computeBoundingSphere();
    const m=patch(new THREE.MeshStandardMaterial({color:'#fff',roughness:.12,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),'plain',{ICE:1},{},{key:'ice',fp:PLATE,nrm:LOOK});
    this.m=new THREE.Mesh(g,m);this.m.receiveShadow=true;this.m.castShadow=false;this.m.matrixAutoUpdate=false;scene.add(this.m);}
  at(x,z){return this.L.d(x,z)<0;}
}
