// The wooded hills round the valley, out to where the haze takes them. From the ground they close the view behind the last trees;
// from a parachute or a roof they are what stands between the map and the sky. One height field for the tree tops, no single trees.
import*as THREE from'three';
import{patch}from'./shaders.js';
import{handOver}from'./blob.js';
import{LI}from'./texlist.js';
const D=[38,44,52,66,90,120,160,210,280,370,490,650,870,1180,1600],mix=(a,b,k)=>a+(b-a)*k,step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const h2=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s);};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(h2(i,j),h2(i+1,j),u),mix(h2(i,j+1),h2(i+1,j+1),u),v);};

export function horizon(scene,W,ter){
  const h=ter.half,n=ter.q.low?90:170,sea=W.water?.lake?.sea&&W.water.lake,roads=(W.exits||[]).map(e=>e.pts);
  const road=(x,z)=>{let m=1e9;for(const r of roads)for(let i=0;i<r.length;i+=3)m=Math.min(m,Math.hypot(r[i][0]-x,r[i][1]-z));return m;};
  // the tops of the trees: nothing over water, and room for the real trees along the roads that leave
  const top=(x,z,d)=>{
    const r=d<330?road(x,z):999,wood=step(38,56,d)*Math.max(step(95,140,r),step(165,215,d)*step(12,34,r)),shore=sea?step(12,70,sea.d(x,z)):1;
    const hill=step(90,900,d)*(noise(x/420+3.7,z/420)*95+noise(x/170,z/170+9.1)*26*(1-.6*step(600,1200,d)))+step(700,1600,d)*50,tuft=((noise(x/11,z/11)-.5)*5+(noise(x/27,z/27)-.5)*5)*(1-step(80,240,d));
    return mix(ter.h(x,z)-(shore<1?9:3),ter.h(x,z)+hill+11.5+tuft,Math.min(wood,shore));};
  const m=patch(new THREE.MeshStandardMaterial(),'layer',{},{uLayer:{value:LI.forest_floor},uTint:{value:new THREE.Color(1,1,1)}},{key:'horizon',map:`{ gUv=vQ;
    float far=length(vWP-cameraPosition),k=1.-smoothstep(90.,700.,far); vec2 p=vWP.xz; // crowns: round tops with dark gaps, let go as they get smaller than a pixel
    float a=vn(p*.17),b=vn(p*.37+7.3),c=vn(p*.9+3.1),kind=smoothstep(.42,.62,vn(p*.021+4.)+(vn(p*.11)-.5)*.35);
    float gap=smoothstep(.16,.62,a*.55+b*.45); vec3 leaf=mix(vec3(.060,.092,.030),vec3(.030,.052,.026),kind)*(.72+.56*vn(p*.05+11.));
    leaf*=mix(.80,mix(.30,1.18,gap)*(.8+.4*c),max(k,.28)); diffuseColor.rgb=leaf;
    gNm=vec2(vn(p*.37+vec2(7.9,7.3))-b,vn(p*.37+vec2(7.3,7.9))-b)*1.6*max(k,.2); gRough=.95; gSn=mix(.62,mix(.15,.95,smoothstep(.3,.75,a*.5+c*.5)),max(k,.35))*mix(1.,.8,kind); gAO=mix(.9,mix(.45,1.,gap),k); }`});
  for(let s=0;s<4;s++){const P=[],N=[],U=[],C=[],I=[],w=D.length;
    for(let i=0;i<=n;i++)for(const d of D){const a=(i/n*2-1)*(h+d),b=h+d,x=s===0?a:s===1?-a:s===2?-b:b,z=s===0?-b:s===1?b:s===2?-a:a;P.push(x,top(x,z,d),z);N.push(0,1,0);U.push(x/2.5,z/2.5);C.push(1,0,.5,1);}
    for(let i=0;i<n;i++)for(let j=0;j<w-1;j++){const k=i*w+j;I.push(k,k+1,k+w,k+1,k+w+1,k+w);}
    const g=new THREE.BufferGeometry(),A=(k,a,q)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,q));A('position',P,3);A('normal',N,3);A('uv',U,2);A('color2',C,4);g.setIndex(I);g.computeVertexNormals();
    if(g.attributes.normal.getY(5)<0){const x=g.index.array;for(let i=0;i<x.length;i+=3){const t=x[i];x[i]=x[i+1];x[i+1]=t;}g.computeVertexNormals();}
    const o=new THREE.Mesh(handOver(g),m);o.name='horizon';scene.add(o);}
}
