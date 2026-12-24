// Data files that travel as pictures. Any static host serves a .png, and a visitor's browser may load it, while unknown
// file types are often offered as a download. The picture is plain: grey, 8 bits, no filter, 4 bytes of length and then
// the data (tools/build.mjs writes it). It is read as bytes, not through a canvas, so no colour setting can change it.
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p;

// Small inflate for browsers without DecompressionStream (iOS before 16.4)
const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],
  DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DX=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],CO=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
export function inflate(b,size){ // b: zlib stream
  const out=new Uint8Array(size);let i=2,hold=0,n=0,o=0,last=0;const bits=k=>{while(n<k){hold|=b[i++]<<n;n+=8;}const v=hold&((1<<k)-1);hold>>>=k;n-=k;return v;};
  const tree=L=>{const c=new Uint16Array(16),at=new Uint16Array(16),s=new Uint16Array(L.length);for(const l of L)c[l]++;c[0]=0;for(let k=1;k<16;k++)at[k]=at[k-1]+c[k-1];L.forEach((l,k)=>{if(l)s[at[l]++]=k;});return{c,s};};
  const sym=t=>{let code=0,first=0,ix=0;for(let l=1;l<16;l++){if(!n){hold=b[i++];n=8;}code|=hold&1;hold>>>=1;n--;const c=t.c[l];if(code-c<first)return t.s[ix+code-first];ix+=c;first=first+c<<1;code<<=1;}throw new Error('bad data');};
  while(!last){last=bits(1);const t=bits(2);if(t===0){hold=n=0;const l=b[i]|b[i+1]<<8;i+=4;out.set(b.subarray(i,i+l),o);o+=l;i+=l;continue;}if(t===3)throw new Error('bad data');let A,B;
    if(t===1){A=tree(Array.from({length:288},(_,k)=>k<144?8:k<256?9:k<280?7:8));B=tree(Array(30).fill(5));}
    else{const a=bits(5)+257,d=bits(5)+1,c=bits(4)+4,L=Array(19).fill(0);for(let k=0;k<c;k++)L[CO[k]]=bits(3);const T=tree(L),q=[];while(q.length<a+d){const s=sym(T);if(s<16)q.push(s);else{const v=s===16?q[q.length-1]:0;for(let r=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);r--;)q.push(v);}}A=tree(q.slice(0,a));B=tree(q.slice(a));}
    for(;;){const s=sym(A);if(s<256)out[o++]=s;else if(s===256)break;else{const l=LB[s-257]+bits(LX[s-257]),e=sym(B),d=DB[e]+bits(DX[e]);for(let k=0;k<l;k++,o++)out[o]=out[o-d];}}}
  return out;}
async function unzip(z,size){
  if(typeof DecompressionStream==='function')try{const r=new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(),out=new Uint8Array(size);let o=0;for(;;){const{done,value}=await r.read();if(done)break;out.set(value,o);o+=value.length;}if(o===size)return out;}catch{/* try the slow way */}
  return inflate(z,size);}
async function parse(b){
  const D=new DataView(b.buffer,b.byteOffset,b.byteLength);if(D.getUint32(0)!==0x89504e47)throw new Error('not a png');let o=8,w=0,h=0;const id=[];
  while(o<b.length){const l=D.getUint32(o),t=D.getUint32(o+4),d=b.subarray(o+8,o+8+l);if(t===0x49484452){w=D.getUint32(o+8);h=D.getUint32(o+12);if(d[8]!==8||d[9]!==0||d[12])throw new Error('repacked');}else if(t===0x49444154)id.push(d);o+=12+l;}
  let z=id[0];if(id.length>1){z=new Uint8Array(id.reduce((a,d)=>a+d.length,0));let k=0;for(const d of id){z.set(d,k);k+=d.length;}}
  const raw=await unzip(z,(w+1)*h);for(let y=0;y<h;y++){if(raw[y*(w+1)])throw new Error('repacked');raw.copyWithin(y*w,y*(w+1)+1,(y+1)*(w+1));}return raw.subarray(0,w*h);}
// If a host packed the picture anew, the browser still knows how to read it
async function draw(b){const im=await createImageBitmap(new Blob([b],{type:'image/png'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),c=document.createElement('canvas'),w=c.width=im.width,h=c.height=im.height,g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);im.close();const o=new Uint8Array(w*h);for(let y=0;y<h;y+=512){const n=Math.min(512,h-y),d=g.getImageData(0,y,w,n).data;for(let i=0;i<w*n;i++)o[y*w+i]=d[i*4];}c.width=c.height=0;return o;}
// early([...]) starts downloads while other work goes on; loadBytes picks them up
export const got=new Map();
export const raw=async path=>{const r=await fetch(url(path));if(!r.ok)throw new Error(`could not load ${path} (${r.status})`);return new Uint8Array(await r.arrayBuffer());};
export function early(L){for(const f of L){const p=raw(f);p.catch(()=>{});got.set(f,p);}}
export async function loadBytes(path){const b=await(got.get(path)?.catch(()=>raw(path))||raw(path));got.delete(path);let d;try{d=await parse(b);}catch(e){console.warn(path,e.message);d=await draw(b);}
  const n=(d[0]|d[1]<<8|d[2]<<16|d[3]<<24)>>>0;if(n>d.length-4)throw new Error(path+' is damaged');return d.subarray(4,4+n);}

// Geometry that never changes again: let go of the page's copy once the graphics card has its own
export function handOver(g,keep=''){if(g.isBufferGeometry){if(!g.boundingSphere&&g.attributes.position)g.computeBoundingSphere();for(const k in g.attributes)if(k!==keep)g.attributes[k].onUpload(drop);if(g.index&&keep!=='index')g.index.onUpload(drop);}return g;}
function drop(){this.array=null;}

// ---- records of `size` bytes kept column by column, each byte as the step from the one before: packs far better
export function unstep(d,size){const n=d.length/size,o=new Uint8Array(d.length);for(let c=0;c<size;c++){let v=0,k=c*n;for(let i=c;i<o.length;i+=size)o[i]=v=v+d[k++]&255;}return o;}
// ---- the town's height and ground maps (see tools/build.mjs)
export function heights(d){const n=new DataView(d.buffer,d.byteOffset).getUint32(0,true),N=n*n,lo=d.subarray(4,4+N),hi=d.subarray(4+N),V=new Int32Array(N),H=new Float32Array(N),K=__HR__/32767;for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const q=lo[i]|hi[i]<<8,r=q&1?-(q+1>>1):q>>1,p=x&&y?V[i-1]+V[i-n]-V[i-n-1]:x?V[i-1]:y?V[i-n]:0;V[i]=p+r;H[i]=V[i]*K-__HR__/2;}return{n,H};}
export function ground(d){const n=new DataView(d.buffer,d.byteOffset).getUint32(0,true),N=n*n,o=new Uint8Array(N*4);for(let c=0;c<4;c++){const s=d.subarray(4+c*N,4+c*N+N),st=d[4+4*N+c],w=n*4;for(let i=0,k=c;i<N;i++,k+=4)o[k]=i<n?s[i]:o[k-w]+s[i];for(let k=c;k<o.length;k+=4)o[k]=Math.min(255,o[k]*st);}return{n,d:o};}
