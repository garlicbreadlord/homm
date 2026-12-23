// Ground mesh, road markings and camera-following grass.
import * as THREE from 'three';
import {patch,U} from './shaders.js';

export class Terrain{
  constructor(scene,W,SIZE,town,flora,q){
    this.W=W;this.SIZE=SIZE;const n=W.n,step=q.low?3:2,cells=(n-1)/step,CH=6,per=Math.ceil(cells/CH);this.half=SIZE/2;
    const uni={tSpA:{value:W.tA},tSpB:{value:W.tB},uSize:{value:SIZE}};
    const mat=patch(new THREE.MeshStandardMaterial(),'terrain',{NSCALE:'1.15'},uni),k=SIZE/(n-1);
    for(let cx=0;cx<CH;cx++)for(let cz=0;cz<CH;cz++){
      const x0=cx*per,z0=cz*per,nx=Math.min(per,cells-x0)+1,nz=Math.min(per,cells-z0)+1,P=new Float32Array(nx*nz*3),N=new Float32Array(nx*nz*3),I=[];
      for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const i=z*nx+x,gx=(x0+x)*step,gz=(z0+z)*step,at=(a,b)=>W.H[Math.min(n-1,Math.max(0,b))*n+Math.min(n-1,Math.max(0,a))];
        P.set([gx*k-this.half,at(gx,gz),gz*k-this.half],i*3);const v=new THREE.Vector3(at(gx-1,gz)-at(gx+1,gz),2*k,at(gx,gz-1)-at(gx,gz+1)).normalize();N.set([v.x,v.y,v.z],i*3);
        if(x<nx-1&&z<nz-1)I.push(i,i+nx,i+1,i+1,i+nx,i+nx+1);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(nx*nz*2),2));g.setIndex(I);
      const m=new THREE.Mesh(g,mat);m.receiveShadow=true;scene.add(m);}
    this.lines(scene,town.ROADS||[]);
    this.grass(scene,flora,q);
  }
  h(x,z){const n=this.W.n,H=this.W.H,f=(x/this.SIZE+.5)*(n-1),g=(z/this.SIZE+.5)*(n-1),i=Math.max(0,Math.min(n-2,f|0)),j=Math.max(0,Math.min(n-2,g|0)),u=Math.min(1,Math.max(0,f-i)),v=Math.min(1,Math.max(0,g-j)),o=j*n+i;return(H[o]*(1-u)+H[o+1]*u)*(1-v)+(H[o+n]*(1-u)+H[o+n+1]*u)*v;}
  px(im,x,z){const n=im.width,i=Math.max(0,Math.min(n-1,((x/this.SIZE+.5)*n)|0)),j=Math.max(0,Math.min(n-1,((z/this.SIZE+.5)*n)|0)),o=(j*n+i)*4;return im.data.subarray(o,o+3);}
  // What you are standing on, for footsteps and tyre noise.
  surface(x,z,snow){const b=this.px(this.W.B,x,z),a=this.px(this.W.A||this.W.B,x,z);if(b[0]>120)return'asphalt';if(b[1]>120)return'concrete';if(snow>.4)return'snow';if(a[1]>110)return'gravel';if(a[0]>120)return'dirt';if(a[2]>120)return'leaves';return'grass';}
  lines(scene,roads){ // worn centre dashes and edge lines
    const P=[],I=[],C=[];const quad=(a,b,w,y,v)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*w/2,nz=dx/l*w/2,i=P.length/3;for(const[p,s]of[[a,-1],[a,1],[b,1],[b,-1]]){const x=p[0]+nx*s,z=p[1]+nz*s;P.push(x,this.h(x,z)+y,z);C.push(...v);}I.push(i,i+1,i+2,i,i+2,i+3);};
    for(const r of roads){if(r.kind!=='asphalt')continue;const p=r.pts;let d=0;for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if((d%9)<4.5&&(d+L)%9<=4.6)quad(a,b,.12,.02,[.62,.47,.16]);
      if(r.w>6)for(const s of[-1,1]){const nx=-(b[1]-a[1])/L*(r.w/2-.6)*s,nz=(b[0]-a[0])/L*(r.w/2-.6)*s;quad([a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],.1,.02,[.5,.5,.48]);}d+=L;}}
    if(!P.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
    const m=patch(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.8,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false,side:THREE.DoubleSide}),'plain',{ROADLINE:1});
    const o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.fragmentShader=s.fragmentShader.replace('gIn=INFLAG; gUv=vWP.xz;','gIn=0.; gUv=vWP.xz; diffuseColor.a*=smoothstep(.25,.6,vn(vWP.xz*3.)*.6+vn(vWP.xz*14.)*.5);');};
    const me=new THREE.Mesh(g,m);me.receiveShadow=true;me.renderOrder=1;scene.add(me);
  }
  grass(scene,flora,q){
    const push=[0,1,2,3].map(()=>new THREE.Vector4(0,0,1,0));this.push=push;this.rings=[];
    const ring=(blades,cell,rad,inner,hs,ws)=>{
      const src=flora.grassBlades({blades,segs:q.low?2:3,h:.52,w:.017,spread:cell*.72,seed:7+blades}),g=new THREE.InstancedBufferGeometry();g.index=src.index;const p=src.attributes.position.clone();for(let i=0;i<p.count;i++){p.setX(i,p.getX(i)*ws);p.setZ(i,p.getZ(i)*ws);}
      g.setAttribute('position',p);g.setAttribute('normal',src.attributes.normal);g.setAttribute('uv',src.attributes.uv||new THREE.BufferAttribute(new Float32Array(p.count*2),2));g.setAttribute('color2',src.attributes.color);
      const N=Math.ceil(rad/cell),cap=(2*N+1)**2,a=new THREE.InstancedBufferAttribute(new Float32Array(cap*2),2);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aCell',a);g.instanceCount=0;
      const u={tHgt:{value:this.W.tH},tSpB:{value:this.W.tB},uSize:{value:this.SIZE},uGrid:{value:new THREE.Vector4(0,0,cell,hs)},uFade:{value:new THREE.Vector2(rad,inner)},uPush:{value:push}};
      const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide}),'grass',{TH:this.W.n+'.'},u));m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;scene.add(m);this.rings.push({m,g,a,u,cell,N,rad,inner});
    };
    if(q.low){ring(9,.5,9,0,1,1.25);ring(5,1.05,26,8,1.05,1.9);}else{ring(16,.36,11,0,1,1);ring(8,.85,40,10,1.08,1.7);}
  }
  // Keep only the clumps in front of the camera.
  update(cam,fx,fz,fov){
    for(const r of this.rings){const cx=Math.floor(cam.x/r.cell),cz=Math.floor(cam.z/r.cell);r.u.uGrid.value.x=cx;r.u.uGrid.value.y=cz;const A=r.a.array,N=r.N,c=Math.cos(Math.min(3.1,fov*.5+.12));let j=0;const R2=(r.rad/r.cell+1)**2,I2=Math.max(0,r.inner*.75/r.cell)**2;
      for(let z=-N;z<=N;z++)for(let x=-N;x<=N;x++){const d2=x*x+z*z;if(d2>R2||d2<I2)continue;if(d2>9){const d=Math.sqrt(d2);if((x*fx+z*fz)/d<c-1.6/d)continue;}A[j++]=x;A[j++]=z;}
      r.g.instanceCount=j/2;r.a.clearUpdateRanges();r.a.addUpdateRange(0,j);r.a.needsUpdate=true;}
  }
}
