// Bends a shape of any kind and lights it again. Corners that share a place move together, and hard edges stay hard:
// each corner's normal turns by as much as the surface round it did.
//   dentGeo(g,point,dir,amount,radius,{lim,scuff})   g must be this object's own copy; point and dir in its space, metres
//   undent(g)                                        as it was
import * as THREE from 'three';
const WELD=new WeakMap(),hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;};
function faces(p,ix,w,n,only){const S=new Float32Array(n*3);for(let i=0;i<ix.length;i+=3){const a=w[ix[i]],b=w[ix[i+1]],c=w[ix[i+2]];if(only&&!(only[a]|only[b]|only[c]))continue;const A=ix[i]*3,B=ix[i+1]*3,C=ix[i+2]*3,ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of[a*3,b*3,c*3]){S[k]+=x;S[k+1]+=y;S[k+2]+=z;}}
  for(let i=0;i<n;i++){const o=i*3,l=Math.hypot(S[o],S[o+1],S[o+2]);if(l>1e-9){S[o]/=l;S[o+1]/=l;S[o+2]/=l;}}return S;}
// What only depends on the shape is worked out once and shared by all copies
export function ownGeo(tpl){const g=tpl.clone();g.userData={tpl};return g;}
function weld(tpl){let W=WELD.get(tpl);if(W)return W;const P=tpl.attributes.position,n=P.count,id=new Int32Array(n),m=new Map();for(let i=0;i<n;i++){const k=Math.round(P.getX(i)*2e3)+','+Math.round(P.getY(i)*2e3)+','+Math.round(P.getZ(i)*2e3);let j=m.get(k);if(j===undefined)m.set(k,j=m.size);id[i]=j;}
  W={id,n:m.size,N:faces(P.array,tpl.index.array,id,m.size)};WELD.set(tpl,W);return W;}
export function dentGeo(g,c,d,amount,radius,{lim=.42,scuff=0}={}){
  const tpl=g.userData.tpl,W=weld(tpl),P=g.attributes.position,p=P.array,rest=tpl.attributes.position.array,hit=new Uint8Array(W.n);let any=0;const C=scuff&&g.attributes.color2;
  for(let i=0,j=0;i<P.count;i++,j+=3){const ex=p[j]-c.x,ey=p[j+1]-c.y,ez=p[j+2]-c.z,q=(ex*ex+ey*ey+ez*ez)/(radius*radius);if(q>=1)continue;const X=rest[j],Y=rest[j+1],Z=rest[j+2],f=(1-q)*(1-q),n=.6+.8*noise(X*11+Z*7,Y*13),m=f*(amount*n+(noise(Z*21+5,Y*21+X*9)-.5)*.10*Math.min(1,amount*4));
    let x=p[j]+d.x*m-X,y=p[j+1]+d.y*m-Y,z=p[j+2]+d.z*m-Z;const l=Math.hypot(x,y,z);if(l>lim){x*=lim/l;y*=lim/l;z*=lim/l;}p[j]=X+x;p[j+1]=Y+y;p[j+2]=Z+z;hit[W.id[i]]=1;any++;if(C&&f>.35&&n>.95){C.array[i*4+3]=Math.max(.25,C.array[i*4+3]-scuff*f*Math.min(1,amount*4));}}
  if(!any)return 0;const N=g.attributes.normal,a=N.array,n0=tpl.attributes.normal.array,S=faces(p,g.index.array,W.id,W.n,hit);
  for(let i=0,j=0;i<P.count;i++,j+=3){const k=W.id[i];if(!hit[k])continue;const o=k*3;let x=n0[j]+S[o]-W.N[o],y=n0[j+1]+S[o+1]-W.N[o+1],z=n0[j+2]+S[o+2]-W.N[o+2];const l=Math.hypot(x,y,z)||1;a[j]=x/l;a[j+1]=y/l;a[j+2]=z/l;}
  P.needsUpdate=N.needsUpdate=true;if(C)C.needsUpdate=true;return any;}
export function undent(g){const t=g.userData.tpl;for(const k in t.attributes){const a=g.attributes[k];if(a&&a.array.length===t.attributes[k].array.length){a.array.set(t.attributes[k].array);a.needsUpdate=true;}}}
