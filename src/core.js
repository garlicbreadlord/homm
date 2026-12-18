let RICH=1;
// ===== 3D core =====
const T3=window.THREE;
let R,W3,cam,tCam,mode='orbit',FLY={x:0,y:5,z:20,yaw:0,pitch:0},HAND=null,PTR=null,WXG=null,PART=null,LEAF=[],GRASSM=null,LITTER=null,SNOWC=null,WETM=[],BEAMS=null,lampCount=0,mounted=null,last=0,HOME=null,WORLD=null,sunL,hemi,skyM,sunDisc,ov,bpL=0,sel=-1,timeT=0;
const orb={t:null,r:17,th:.3,ph:1.45};
const PL={x:0,z:6,feet:.16,yaw:0,pitch:0};
let WSOL=[],WSUR=[],MOV=[],NIGHT=[],LAMPS=[];
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)];
const col=h=>new T3.Color(h).convertSRGBToLinear();
const shade=(hex,d)=>{const c=new T3.Color(hex),o={};c.getHSL(o);c.setHSL(o.h,o.s,Math.min(1,Math.max(0,o.l+d)));return '#'+c.getHexString()};
const TX={};
function cnv(n=512){const c=document.createElement('canvas');c.width=c.height=n;return [c,c.getContext('2d')]}
function mkT(c,rep){const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=T3.RepeatWrapping;t.encoding=T3.sRGBEncoding;t.anisotropy=8;if(rep)t.repeat.set(rep,rep);return t}
function tex(kind,hex){
  const k=kind+hex;if(TX[k])return TX[k];
  const [c,g]=cnv();g.fillStyle=hex;g.fillRect(0,0,512,512);
  const ln=(x,y,w,h,a,cl='0,0,0')=>{g.fillStyle=`rgba(${cl},${a})`;g.fillRect(x,y,w,h)},vr=d=>shade(hex,(Math.random()-.5)*d);
  if(kind==='brick'){g.fillStyle='#b9b2a6';g.fillRect(0,0,512,512);for(let r=0;r<32;r++)for(let i=-1;i<9;i++){g.fillStyle=vr(.14);g.fillRect(i*64+(r%2?32:0)+2,r*16+2,60,13)}}
  if(kind==='field'){g.fillStyle='#6f6a62';g.fillRect(0,0,512,512);for(let i=0;i<260;i++){g.fillStyle=vr(.25);g.beginPath();g.ellipse(Math.random()*512,Math.random()*512,14+Math.random()*26,10+Math.random()*16,Math.random()*3,0,7);g.fill()}}
  if(kind==='vinyl')for(let y=0;y<512;y+=40){const gr=g.createLinearGradient(0,y,0,y+40);gr.addColorStop(0,'rgba(0,0,0,.22)');gr.addColorStop(.1,'rgba(255,255,255,.08)');gr.addColorStop(1,'rgba(0,0,0,.03)');g.fillStyle=gr;g.fillRect(0,y,512,40)}
  if(kind==='panel'){for(let x=0;x<512;x+=256)ln(x,0,4,512,.3);for(let y=0;y<512;y+=170)ln(0,y,512,4,.3);for(let x=24;x<512;x+=256)for(let y=20;y<512;y+=170)for(const dx of[0,208])for(const dy of[0,130]){g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.arc(x+dx,y+dy,3,0,7);g.fill()}}
  if(kind==='ashingle')for(let r=0;r<26;r++)for(let i=-1;i<9;i++){g.fillStyle=vr(.14);g.fillRect(i*64+(r%2?32:0),r*20,62,18);ln(i*64+(r%2?32:0),r*20+16,62,4,.35)}
  if(kind==='shake')for(let r=0;r<20;r++){let x=r%2?-10:0;while(x<512){const w=14+Math.random()*24;g.fillStyle=vr(.2);g.fillRect(x,r*25.6,w-2,25);ln(x,r*25.6+21,w,5,.38);x+=w}}
  if(kind==='cobble'){g.fillStyle='#3a3836';g.fillRect(0,0,512,512);for(let r=0;r<16;r++){let x=(r%2)*-16;while(x<512){const w=26+Math.random()*14;const gr=g.createRadialGradient(x+w/2,r*32+12,2,x+w/2,r*32+16,w*.7);const base=shade(hex,(Math.random()-.5)*.35);gr.addColorStop(0,shade(base,.12));gr.addColorStop(1,shade(base,-.12));g.fillStyle=gr;g.beginPath();g.roundRect?g.roundRect(x+2,r*32+3,w-4,27,7):g.rect(x+2,r*32+3,w-4,27);g.fill();x+=w}}}
  if(kind==='bike'){g.fillStyle='#4f9a68';g.fillRect(0,0,512,512);g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=9;g.beginPath();g.arc(170,256,62,0,7);g.arc(342,256,62,0,7);g.stroke();g.beginPath();g.moveTo(170,256);g.lineTo(240,170);g.lineTo(342,256);g.moveTo(240,170);g.lineTo(300,170);g.stroke()}
  if(kind==='stone')for(let r=0;r<4;r++){ln(0,r*128,512,2,.16);for(let i=0;i<2;i++)ln(i*256+(r%2?128:0),r*128,2,128,.16)}
  if(kind==='rough'){g.fillStyle=shade(hex,-.15);g.fillRect(0,0,512,512);for(let r=0;r<8;r++){let x=r%2?-40:0;while(x<512){const w=60+Math.random()*90;g.fillStyle=vr(.12);g.fillRect(x+3,r*64+3,w-6,58);x+=w}}}
  if(kind==='concrete'){ln(0,0,512,2,.12);ln(0,256,512,2,.12);ln(0,0,2,512,.12);ln(256,0,2,512,.12);for(let y=0;y<512;y+=16)ln(0,y,512,1,.035);g.fillStyle='rgba(0,0,0,.35)';for(let x=64;x<512;x+=128)for(let y=64;y<512;y+=128){g.beginPath();g.arc(x,y,4,0,7);g.fill()}}
  if(kind==='wood')for(let y=0;y<512;y+=32){const gr=g.createLinearGradient(0,y,0,y+32);gr.addColorStop(0,'rgba(0,0,0,.3)');gr.addColorStop(.15,'rgba(255,255,255,.1)');gr.addColorStop(1,'rgba(0,0,0,.06)');g.fillStyle=gr;g.fillRect(0,y,512,32)}
  if(kind==='board')for(let x=0;x<512;x+=64){ln(x,0,10,512,.12,'255,255,255');ln(x+10,0,3,512,.25)}
  if(kind==='shingle')for(let r=0;r<21;r++){let x=r%2?-12:0;while(x<512){const w=18+Math.random()*26;g.fillStyle=vr(.14);g.fillRect(x,r*24.4,w-2,24);ln(x,r*24.4+21,w,3,.3);x+=w}}
  if(kind==='log')for(let y=0;y<512;y+=64){const gr=g.createLinearGradient(0,y,0,y+64);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(.3,'rgba(255,255,255,.12)');gr.addColorStop(.75,'rgba(0,0,0,.05)');gr.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=gr;g.fillRect(0,y,512,64)}
  if(kind==='slate')for(let r=0;r<16;r++){for(let i=0;i<8;i++){g.fillStyle=vr(.08);g.fillRect(i*64+(r%2?32:0),r*32,62,30)}ln(0,r*32+29,512,3,.35)}
  if(kind==='tile')for(let r=0;r<8;r++)for(let i=0;i<16;i++){const x=i*32,y=r*64,gr=g.createLinearGradient(x,0,x+32,0);gr.addColorStop(0,'rgba(0,0,0,.35)');gr.addColorStop(.5,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=vr(.1);g.fillRect(x,y,32,64);g.fillStyle=gr;g.fillRect(x,y,32,64);ln(x,y+58,32,6,.3)}
  if(kind==='metal')for(let x=0;x<512;x+=48){ln(x,0,4,512,.15,'255,255,255');ln(x+4,0,3,512,.3)}
  if(kind==='plank')for(let r=0;r<13;r++){let x=-Math.random()*200;while(x<512){const w=150+Math.random()*200;g.fillStyle=vr(.12);g.fillRect(x,r*40,w,40);ln(x,r*40,2,40,.3);x+=w}ln(0,r*40,512,2,.25)}
  if(kind==='plank'&&RICH)for(let r=0;r<13;r++)for(let k=0;k<7;k++){const y0=r*40+4+Math.random()*32,ph=Math.random()*6,am=1+Math.random()*2.5;g.strokeStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},${.05+Math.random()*.07})`;g.lineWidth=.6+Math.random()*1.1;g.beginPath();for(let x=0;x<=512;x+=8){const y=y0+Math.sin(x/60+ph)*am;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  if(kind==='plaster'){for(let i=0;i<900;i++){const x=Math.random()*512,y=Math.random()*512,r=8+Math.random()*40,gr=g.createRadialGradient(x,y,0,x,y,r),l=Math.random()<.5;gr.addColorStop(0,`rgba(${l?'255,255,255':'0,0,0'},${.007+Math.random()*.01})`);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
    for(let i=0;i<60;i++){g.strokeStyle=`rgba(255,255,255,${.012+Math.random()*.012})`;g.lineWidth=3+Math.random()*6;g.beginPath();const x=Math.random()*512,y=Math.random()*512,a=Math.random()*PI;g.arc(x,y,20+Math.random()*40,a,a+.8+Math.random());g.stroke()}}
  if(kind==='weave'){for(let y=0;y<512;y+=2)for(let x=0;x<512;x+=2){const h=((x>>1)+(y>>1))%2;g.fillStyle=shade(hex,(h?.012:-.012)+(Math.random()-.5)*.025);g.fillRect(x,y,2,2)}for(let i=0;i<900;i++){g.fillStyle=shade(hex,(Math.random()-.5)*.07);g.fillRect(Math.random()*512,Math.random()*512,6+Math.random()*22,1)}
    for(let i=0;i<70;i++){const y=Math.random()*512;ln(0,y,512,1,.03+Math.random()*.04,Math.random()<.5?'0,0,0':'255,255,255')}}
  if(kind==='grain'){g.fillStyle=hex;g.fillRect(0,0,512,512);for(let k=0;k<140;k++){const y0=Math.random()*512,ph=Math.random()*6,am=2+Math.random()*6,fq=40+Math.random()*80;g.strokeStyle=`rgba(0,0,0,${.04+Math.random()*.08})`;g.lineWidth=.5+Math.random()*1.6;g.beginPath();for(let x=0;x<=512;x+=6){const y=y0+Math.sin(x/fq+ph)*am;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
    for(let i=0;i<3;i++){const x=Math.random()*512,y=Math.random()*512;g.fillStyle='rgba(40,20,10,.18)';g.beginPath();g.ellipse(x,y,10+Math.random()*8,4+Math.random()*3,0,0,2*PI);g.fill()}}
  if(kind==='garage')for(let y=0;y<512;y+=96){ln(0,y,512,4,.25);ln(0,y+4,512,2,.15,'255,255,255')}
  if(kind==='walk'){for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.fillStyle=vr(.05);g.fillRect(i*256,j*256,256,256)}for(let i=0;i<512;i+=256){ln(i,0,3,512,.22);ln(0,i,512,3,.22)}for(let i=0;i<30;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.05})`;g.beginPath();g.arc(Math.random()*512,Math.random()*512,10+Math.random()*40,0,7);g.fill()}}
  if(kind==='asphalt'){for(let i=0;i<14;i++){g.fillStyle=`rgba(0,0,0,${.05+Math.random()*.08})`;g.fillRect(Math.random()*512,Math.random()*512,40+Math.random()*120,30+Math.random()*80)}g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1.5;for(let i=0;i<6;i++){g.beginPath();let x=Math.random()*512,y=Math.random()*512;g.moveTo(x,y);for(let j=0;j<6;j++){x+=(Math.random()-.5)*60;y+=(Math.random()-.5)*60;g.lineTo(x,y)}g.stroke()}}
  if(kind==='grass'){for(let i=0;i<40;i++){const x=Math.random()*512,y=Math.random()*512,r=40+Math.random()*90,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,Math.random()<.5?'rgba(0,0,0,.10)':'rgba(255,240,180,.10)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
    g.lineCap='round';for(let i=0;i<16000;i++){const x=Math.random()*512,y=Math.random()*512,l=5+Math.random()*9,a=-P2+(Math.random()-.5)*.9;g.strokeStyle=shade(hex,(Math.random()-.55)*.32);g.lineWidth=1+Math.random()*1.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
    for(let i=0;i<60;i++){g.fillStyle=`rgba(40,30,10,${.06+Math.random()*.06})`;g.beginPath();g.arc(Math.random()*512,Math.random()*512,2+Math.random()*5,0,7);g.fill()}}
  for(let i=0;i<(/stucco|concrete|asphalt/.test(kind)?16000:6000);i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},${Math.random()*.09})`;g.fillRect(Math.random()*512,Math.random()*512,2,2)}
  return TX[k]=mkT(c);
}
const MC={};
function fmat(kind,hex){kind=MATK[kind]||kind;const k=kind+hex;if(MC[k])return MC[k];const t=tex(kind,hex);return MC[k]=new T3.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:/brick|rough|slate|tile|shingle|log|field|shake|ashingle|cobble/.test(kind)?.02:kind==='weave'?.003:kind==='plaster'?.005:.004,roughness:kind==='metal'?.45:kind==='grain'?.55:kind==='wood'||kind==='plank'?.65:kind==='weave'?.97:.92,metalness:kind==='metal'?.5:0})}
function pmat(hex,r=.6,m=0){const k='p'+hex+r+m;return MC[k]||(MC[k]=new T3.MeshStandardMaterial({color:col(hex),roughness:r,metalness:m}))}
function emat(hex,glow,base,max){const k='e'+hex+glow+base;if(MC[k])return MC[k];const m=new T3.MeshStandardMaterial({color:col(hex),emissive:col(glow),emissiveIntensity:base,roughness:.7,side:T3.DoubleSide});NIGHT.push([m,base,max]);return MC[k]=m}
function facadeMat(wall,glass,n){const k='f'+wall+glass+n;if(MC[k])return MC[k];const [c,g]=cnv(),[ec,eg]=cnv();g.fillStyle=wall;g.fillRect(0,0,512,512);eg.fillStyle='#000';eg.fillRect(0,0,512,512);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*128+(n?18:34),y=j*128+30,w=n?92:60,h=70;g.fillStyle=glass;g.fillRect(x,y,w,h);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x,y,w,6);if(Math.random()<.4){eg.fillStyle=Math.random()<.7?'#ffd49a':'#cfe3ff';eg.fillRect(x,y,w,h)}}
  for(let i=0;i<5000;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.08})`;g.fillRect(Math.random()*512,Math.random()*512,2,2)}
  const m=new T3.MeshStandardMaterial({map:mkT(c,.25),emissiveMap:mkT(ec,.25),emissive:new T3.Color(1,1,1),emissiveIntensity:0,roughness:.75});NIGHT.push([m,0,1]);return MC[k]=m}
function leafTex(c){const k='leaf'+c;if(TX[k])return TX[k];const [cv,g]=cnv(256);for(let i=0;i<1300;i++){const x=Math.random()*256,y=Math.random()*256,r=4+Math.random()*5,a=Math.random()*6.3;g.save();g.translate(x,y);g.rotate(a);g.fillStyle=shade(c,(Math.random()-.5)*.38);g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.62,r,0);g.quadraticCurveTo(0,r*.62,-r,0);g.fill();g.restore()}const t=new T3.CanvasTexture(cv);t.encoding=T3.sRGBEncoding;t.wrapS=t.wrapT=T3.RepeatWrapping;return TX[k]=t}
function glowTex(){if(TX.glow)return TX.glow;const [c,g]=cnv(128);const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,240,210,1)');gr.addColorStop(.25,'rgba(255,220,170,.45)');gr.addColorStop(1,'rgba(255,200,140,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return TX.glow=new T3.CanvasTexture(c)}
function litterTex(kind){if(TX['lt'+kind])return TX['lt'+kind];const [c,g]=cnv(512);if(kind==='snow'){g.fillStyle='#f4f7fa';g.fillRect(0,0,512,512);for(let i=0;i<4000;i++){g.fillStyle=`rgba(${Math.random()<.5?'200,210,225':'255,255,255'},${Math.random()*.5})`;g.fillRect(Math.random()*512,Math.random()*512,3,3)}}else{for(let i=0;i<110;i++){const _a=Math.random()*6.283,_d=Math.pow(Math.random(),.75)*215,x=256+Math.cos(_a)*_d,y=256+Math.sin(_a)*_d,r=9+Math.random()*12,a=Math.random()*6.3,cl=pick(['#b8481c','#d07a26','#c99a2e','#8f3a1c','#7a5230','#a86a2a']);g.save();g.translate(x,y);g.rotate(a);g.fillStyle=cl;g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.7,r,0);g.quadraticCurveTo(0,r*.7,-r,0);g.fill();g.strokeStyle='rgba(60,30,10,.5)';g.lineWidth=1;g.beginPath();g.moveTo(-r,0);g.lineTo(r*1.25,0);g.stroke();g.restore()}}const t=mkT(c);t.encoding=T3.sRGBEncoding;return TX['lt'+kind]=t}
function glowSprite(p,x,y,z,s=.6,base=0,max=1){const m=new T3.SpriteMaterial({map:glowTex(),color:0xffd9a8,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,opacity:base});const sp=new T3.Sprite(m);sp.scale.set(s,s,s);sp.position.set(x,y,z);p.add(sp);GLOWS.push([m,base,max]);return sp}
let GLOWS=[],WG=1;
let GLT,GLD,GLC,GLW,GLN,IK,BPW,FM,IW;
function initMats(){
  GLT=new T3.MeshStandardMaterial({color:col('#a9bfcf'),roughness:.04,metalness:.2,transparent:true,opacity:.22,envMapIntensity:1.6,depthWrite:false});
  GLD=pmat('#1c2631',.06,.85);GLC=pmat('#5c564c',.4,.3);
  GLW=new T3.MeshStandardMaterial({color:col('#2e3238'),roughness:.1,metalness:.6,emissive:col('#ffc98a'),emissiveIntensity:0});NIGHT.push([GLW,0,1.1]);
  GLN=[GLD,GLD,GLC,GLW,GLD,GLD];IK=pmat('#1d1d1d',.5);BPW=pmat('#000000',1);
}
function B(w,h,d,m,x,y,z,p){const g=new T3.BoxGeometry(w,h,d),uv=g.attributes.uv,s=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const f=s[i>>2];uv.setXY(i,uv.getX(i)*f[0]/2,uv.getY(i)*f[1]/2)}const me=new T3.Mesh(g,m);me.position.set(x,y,z);if(p)p.add(me);return me}
function C(rt,rb,h,m,x,y,z,p,seg=16,open=false){const me=new T3.Mesh(new T3.CylinderGeometry(rt,rb,h,seg,1,open),m);me.position.set(x,y,z);if(p)p.add(me);return me}
function SP(r,m,x,y,z,p,a=16,b=12){const me=new T3.Mesh(new T3.SphereGeometry(r,a,b),m);me.position.set(x,y,z);if(p)p.add(me);return me}
function EX(shape,depth,m){const g=new T3.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:20}),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2,uv.getY(i)/2);return new T3.Mesh(g,m)}
function at(o,x,y,z,p){o.position.set(x,y,z);if(p)p.add(o);return o}
function shp(pts){const s=new T3.Shape();pts.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));return s}
function prismX(pts,x0,x1,m,p){const me=EX(shp(pts.map(([z,y])=>[-z,y])),x1-x0,m);me.rotation.y=P2;me.position.x=x0;if(p)p.add(me);return me}
function prismZ(pts,z0,z1,m,p){const me=EX(shp(pts),z1-z0,m);me.position.z=z0;if(p)p.add(me);return me}
function frustum(w0,d0,w1,d1,h,m){const b=[[-w0/2,0,d0/2],[w0/2,0,d0/2],[w0/2,0,-d0/2],[-w0/2,0,-d0/2]],t=[[-w1/2,h,d1/2],[w1/2,h,d1/2],[w1/2,h,-d1/2],[-w1/2,h,-d1/2]],P=[];
  const tri=(a,b2,c)=>{const ab=[b2[0]-a[0],b2[1]-a[1],b2[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],cx=(a[0]+b2[0]+c[0])/3,cy=(a[1]+b2[1]+c[1])/3-h/3,cz=(a[2]+b2[2]+c[2])/3;if(n[0]*cx+n[1]*cy+n[2]*cz<0)P.push(...a,...c,...b2);else P.push(...a,...b2,...c)};
  for(let i=0;i<4;i++){const j=(i+1)%4;tri(b[i],b[j],t[j]);tri(b[i],t[j],t[i])}
  if(w1>.01&&d1>.01){tri(t[0],t[1],t[2]);tri(t[0],t[2],t[3])}
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.computeVertexNormals();const uv=[];for(let i=0;i<P.length;i+=3)uv.push((P[i]+P[i+2])/2,P[i+1]/1.3);g.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));return new T3.Mesh(g,m)}
function arch(w,h,y0=0){const s=new T3.Shape();s.moveTo(-w/2,y0);s.lineTo(w/2,y0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,PI,false);s.lineTo(-w/2,y0);return s}
function pointA(w,h,y0=0){const s=new T3.Shape();s.moveTo(-w/2,y0);s.lineTo(w/2,y0);s.lineTo(w/2,h-w*.6);s.quadraticCurveTo(w/2,h-w*.12,0,h);s.quadraticCurveTo(-w/2,h-w*.12,-w/2,h-w*.6);s.lineTo(-w/2,y0);return s}
function windowG(w,h,o,M){
  const G=new T3.Group(),g=new T3.Group(),f=.09,sh=o.shape==='arch'?arch:o.shape==='point'?pointA:null,hr=o.shape==='arch'?h-w/2:o.shape==='point'?h-w*.6:h,gl=o.glass||GLD;G.add(g);g.position.z=-(o.rz||0);G.userData.win={w,h,shape:o.shape||'rect'};
  if(sh){const out=sh(w+2*f,h+f,-f);out.holes.push(sh(w,h,0));g.add(EX(out,.1,M.trim));const gm=new T3.Mesh(new T3.ShapeGeometry(sh(w,h),20),gl);gm.position.z=.03;g.add(gm)}
  else{B(w+2*f,f,.1,M.trim,0,h+f/2,.05,g);B(w+2*f,f,.1,M.trim,0,-f/2,.05,g);B(f,h,.1,M.trim,-w/2-f/2,h/2,.05,g);B(f,h,.1,M.trim,w/2+f/2,h/2,.05,g);B(w,h,.02,gl,0,h/2,.02,g)}
  if(!o.simple&&(o.gr!=null?o.gr:WG)){for(let i=1;i<o.c;i++)B(.035,hr,.05,M.trim,-w/2+i*w/o.c,hr/2,.05,g);for(let i=1;i<o.r;i++)B(w,i===o.r/2?.06:.035,.05,M.trim,0,i*hr/o.r,.05,g)}
  else if(o.r>1)B(w,.06,.05,M.trim,0,hr/2,.05,g);
  if(o.rz)B(w+2*f,.04,o.rz,M.trim,0,-f-.02,-o.rz/2,G);
  if(o.shut){const sm=pmat(o.shut,.6);for(const s of[-1,1]){B(w/2,h,.05,sm,s*(w*.75+f+.03),h/2,.04,G);if(!o.simple)for(let i=1;i<6;i++)B(w/2-.08,.025,.02,pmat(shade(o.shut,-.1),.6),s*(w*.75+f+.03),i*h/6,.075,G)}}
  return G;
}
function spandrel(kind,w,hr,top,th,m){const s=new T3.Shape();s.moveTo(-w/2,top);s.lineTo(w/2,top);s.lineTo(w/2,hr);if(kind==='point'){s.quadraticCurveTo(w/2,hr+w*.48,0,hr+w*.6);s.quadraticCurveTo(-w/2,hr+w*.48,-w/2,hr)}else s.absarc(0,hr,w/2,0,PI,false);s.lineTo(-w/2,top);const me=EX(s,th,m);me.position.z=-th;return me}
function doorG(o,M){
  const g=new T3.Group(),w=1.1,h=2.4,lf=new T3.Group(),lp=new T3.Group();
  if(o.arch||o.point){lp.add(EX((o.point?pointA:arch)(w,h),.08,M.door));for(const c of[-.24,.24])B(.34,.8,.04,M.door,c,.6,.1,lp);B(.08,h+.05,.12,M.trim,-w/2-.04,h/2,.06,g);B(.08,h+.05,.12,M.trim,w/2+.04,h/2,.06,g)}
  else if(o.glass){B(w,h,.06,M.door,0,h/2,.03,lp);B(w-.24,h-.3,.08,GLD,0,h/2+.05,.03,lp);B(.1,h+.1,.14,M.trim,-w/2-.05,h/2,.07,g);B(.1,h+.1,.14,M.trim,w/2+.05,h/2,.07,g)}
  else{B(w,h,.08,M.door,0,h/2,.04,lp);for(const y of[.6,1.65])for(const c of[-.24,.24])B(.34,.8,.04,M.door,c,y,.1,lp);B(.12,h+.1,.14,M.trim,-w/2-.06,h/2,.07,g);B(.12,h+.1,.14,M.trim,w/2+.06,h/2,.07,g)}
  if(o.tran){B(w,.45,.02,GLD,0,h+.3,.02,g);B(w+.24,.1,.14,M.trim,0,h+.05,.07,g);B(w+.24,.1,.14,M.trim,0,h+.58,.07,g)}
  if(o.ped){B(w+.8,.4,.3,M.trim,0,h+.85,.15,g);B(w+1,.1,.38,M.trim,0,h+1.1,.19,g);for(const s of[-1,1])B(.24,h+.65,.2,M.trim,s*(w/2+.26),(h+.65)/2,.1,g)}
  if(o.fan){const fan=new T3.Mesh(new T3.CircleGeometry(w/2,24,0,PI),GLD);fan.position.set(0,h+.04,.03);g.add(fan);const ring=new T3.Mesh(new T3.TorusGeometry(w/2+.05,.06,8,24,PI),M.trim);ring.position.set(0,h+.04,.05);g.add(ring);B(w+.3,.1,.14,M.trim,0,h,.07,g)}
  SP(.04,pmat('#b08d57',.3,.9),w/2-.14,1.05,.14,lp,12,8);
  lp.position.x=w/2;lf.add(lp);lf.position.set(-w/2,0,0);g.add(lf);lf.userData.door=1;g.userData.lf=lf;
  const wo=w+.12;g.userData.op=o.fan?{w:wo,top:h+w/2+.12,sp:['arch',w+.14,h]}:o.arch?{w:wo,top:h+.08,sp:['arch',wo,h-w/2]}:o.point?{w:wo,top:h+.1,sp:['point',wo,h-wo*.6]}:{w:wo,top:o.tran?h+.58:h+.02};
  return g;
}
let WOID=0;function wallO(p,m,ax,c,a,b,y0,h,ops,th,sol,list){const wg=++WOID;
  ops=[...ops].sort((u,v)=>u[0]-v[0]);let cur=a;
  const pc=(p0,p1,yb,yt,hdr)=>{if(p1-p0<.01||yt-yb<.01)return;const len=p1-p0,mid=(p0+p1)/2,hh=yt-yb,me=ax==='x'?B(len,hh,th,m,mid,y0+yb+hh/2,c,p):B(th,hh,len,m,c,y0+yb+hh/2,mid,p);
    if(typeof IW!=='undefined'&&m===IW&&yb===0&&hh>.5){const bm=pmat('#f4f2ed',.45),bh=.11;ax==='x'?B(len,bh,th+.03,bm,mid,y0+bh/2,c,p):B(th+.03,bh,len,bm,c,y0+bh/2,mid,p)}
    if(list){list.push(me);me.userData.m0=m;me.userData.wg=wg;if(hdr)me.userData.hdr=1}if(sol)sol.push(ax==='x'?[p0,p1,c-th/2-.02,c+th/2+.02,y0+yb,y0+yt]:[c-th/2-.02,c+th/2+.02,p0,p1,y0+yb,y0+yt])};
  for(const[p0,p1,bt,tp]of ops){pc(cur,p0,0,h);pc(p0,p1,0,bt);pc(p0,p1,tp,h,1);cur=Math.max(cur,p1)}
  pc(cur,b,0,h);
}
function merge(root){
  root.updateMatrixWorld(true);const by=new Map();
  const add=(m,g)=>{let a=by.get(m);if(!a)by.set(m,a=[]);a.push(g)};
  root.traverse(o=>{if(!o.isMesh)return;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);
    if(Array.isArray(o.material)){for(const gr of g.groups){const s=new T3.BufferGeometry();for(const n of['position','normal','uv']){const at2=g.attributes[n];if(at2)s.setAttribute(n,new T3.BufferAttribute(at2.array.slice(gr.start*at2.itemSize,(gr.start+gr.count)*at2.itemSize),at2.itemSize))}add(o.material[gr.materialIndex],s)}}else add(o.material,g)});
  const out=new T3.Group();
  for(const[m,gs]of by){let n=0;for(const g of gs)n+=g.attributes.position.count;const Pa=new Float32Array(n*3),Na=new Float32Array(n*3),U=new Float32Array(n*2);let i=0;
    for(const g of gs){const c=g.attributes.position.count;Pa.set(g.attributes.position.array,i*3);if(g.attributes.normal)Na.set(g.attributes.normal.array,i*3);if(g.attributes.uv)U.set(g.attributes.uv.array,i*2);i+=c}
    const bg=new T3.BufferGeometry();bg.setAttribute('position',new T3.BufferAttribute(Pa,3));bg.setAttribute('normal',new T3.BufferAttribute(Na,3));bg.setAttribute('uv',new T3.BufferAttribute(U,2));
    const me=new T3.Mesh(bg,m);me.castShadow=!m.transparent;me.receiveShadow=true;out.add(me)}
  return out;
}
function place(list,x0,z0,rot,out){for(const s of list){const r=rot?[x0-s[1],x0-s[0],z0-s[3],z0-s[2]]:[x0+s[0],x0+s[1],z0+s[2],z0+s[3]];out.push([...r,...s.slice(4)])}}
function shadowAll(g){g.traverse(o=>{if(o.isMesh){o.castShadow=!(o.material&&o.material.transparent);o.receiveShadow=true}})}
