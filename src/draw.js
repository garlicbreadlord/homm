// ===== illustration styles: architect line drawing (style list) and watercolor (versions) =====
function boxBlur(a,w,h,r){if(r<1)return a;const t=new Float32Array(a.length),o=new Float32Array(a.length),n=2*r+1;
  for(let y=0;y<h;y++){let s=0;const row=y*w;for(let x=-r;x<=r;x++)s+=a[row+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){t[row+x]=s/n;s+=a[row+Math.min(w-1,x+r+1)]-a[row+Math.max(0,x-r)]}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/n;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}return o}
const blurN=(a,w,h,r,k=2)=>{for(let i=0;i<k;i++)a=boxBlur(a,w,h,r);return a};
function sob(L,w,h){const e=new Float32Array(w*h),X=(x,y)=>L[Math.min(h-1,Math.max(0,y))*w+Math.min(w-1,Math.max(0,x))];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const gx=X(x+1,y-1)+2*X(x+1,y)+X(x+1,y+1)-X(x-1,y-1)-2*X(x-1,y)-X(x-1,y+1),gy=X(x-1,y+1)+2*X(x,y+1)+X(x+1,y+1)-X(x-1,y-1)-2*X(x,y-1)-X(x+1,y-1);e[y*w+x]=Math.hypot(gx,gy)}return e}
function chans(src){const w=src.width,h=src.height,[c,g]=cnv(w);c.height=h;g.drawImage(src,0,0);const d=g.getImageData(0,0,w,h),p=d.data,n=w*h,R=new Float32Array(n),G=new Float32Array(n),B_=new Float32Array(n),bg=new Uint8Array(n);
  for(let i=0;i<n;i++){R[i]=p[i*4]/255;G[i]=p[i*4+1]/255;B_[i]=p[i*4+2]/255;bg[i]=Math.abs(p[i*4]-p[0])+Math.abs(p[i*4+1]-p[1])+Math.abs(p[i*4+2]-p[2])<10?1:0;if(bg[i]){R[i]=G[i]=B_[i]=1}}return{w,h,c,g,d,p,n,R,G,B:B_,bg}}
function edgeMap(R,G,B_,w,h,r,th,k){const n=w*h,L=new Float32Array(n);for(let i=0;i<n;i++)L[i]=.299*R[i]+.587*G[i]+.114*B_[i];
  const e1=sob(blurN(L,w,h,r,1),w,h),eR=sob(blurN(R,w,h,r,1),w,h),eG=sob(blurN(G,w,h,r,1),w,h),eB=sob(blurN(B_,w,h,r,1),w,h),e=new Float32Array(n);
  for(let i=0;i<n;i++)e[i]=Math.min(1,Math.max(0,(Math.max(e1[i],(eR[i]+eG[i]+eB[i])/3)-th)*k));return{e,L}}
let PSEED=11;const prand=()=>(PSEED=(PSEED*16807)%2147483647)/2147483647;
function lineArt(src){const{w,h,c,g,d,p,n,R,G,B:B_,bg}=chans(src),{e,L}=edgeMap(R,G,B_,w,h,1,.22,3.2);PSEED=11;
  for(let i=0;i<n;i++){const pr=.99+prand()*.01,sh=bg[i]?0:(1-L[i])*.13,v=(1-sh)*pr*(1-e[i]*.9)+e[i]*.9*.13;const o=i*4;p[o]=v*255;p[o+1]=v*255;p[o+2]=Math.min(255,v*255+(1-e[i])*1.5)}
  g.putImageData(d,0,0);return c.toDataURL('image/jpeg',.88)}
function watercolor(src){const{w,h,c,g,d,p,n,R,G,B:B_,bg}=chans(src);PSEED=23;
  let m=new Float32Array(n);for(let i=0;i<n;i++)m[i]=bg[i]?0:1;m=blurN(m,w,h,2,2);
  const Rb=blurN(R,w,h,2,3),Gb=blurN(G,w,h,2,3),Bb=blurN(B_,w,h,2,3);const{e:pe}=edgeMap(Rb,Gb,Bb,w,h,1,.1,2);const{e:ln}=edgeMap(R,G,B_,w,h,1,.3,1.5);
  let gr=new Float32Array(n);for(let i=0;i<n;i++)gr[i]=prand();gr=boxBlur(gr,w,h,1);let pn=new Float32Array(n);for(let i=0;i<n;i++)pn[i]=prand();pn=boxBlur(pn,w,h,1);
  const P=[.99,.985,.97];
  for(let i=0;i<n;i++){const L=.299*Rb[i]+.587*Gb[i]+.114*Bb[i];const mm=Math.min(1,Math.max(0,(m[i]-.35)*2.2))*.95;const o=i*4;
    for(let k=0;k<3;k++){let v=[Rb,Gb,Bb][k][i];v=v*.82+.18;v=L+(v-L)*1.15;v*=1-.25*pe[i];v*=.93+.1*gr[i];const pa=P[k]*(.96+.08*pn[i]);let out=pa*(1-mm)+v*mm;out=out*(1-ln[i]*.35)+ln[i]*.35*[.35,.3,.28][k];p[o+k]=Math.max(0,Math.min(255,out*255))}}
  g.putImageData(d,0,0);return c.toDataURL('image/jpeg',.88)}
// detailed architect drawing: finer ink, diagonal hatching in shade, soft paper
function lineArtHD(src){const{w,h,c,g,d,p,n,R,G,B:B_,bg}=chans(src),{e,L}=edgeMap(R,G,B_,w,h,1,.15,3.6);PSEED=11;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,o=i*4;const pr=.985+prand()*.015;let v=pr;
    if(!bg[i]){const s=1-L[i];v*=1-s*.06;if(s>.34&&(x+y)%6===0)v*=.62;if(s>.5&&(x-y+600)%6===0)v*=.66;if(s>.68&&(x+y)%3===0)v*=.8}
    v=v*(1-e[i]*.92)+e[i]*.92*.12;p[o]=v*255;p[o+1]=v*252;p[o+2]=Math.min(255,v*250+(1-e[i])*3)}
  g.putImageData(d,0,0);return c.toDataURL('image/jpeg',.9)}
