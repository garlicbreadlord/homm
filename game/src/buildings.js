// Houses and stores as plain data: panels, frames, floors, stairs, roofs and furniture that can break apart.
// Local origin is the centre of the main footprint at ground level; the front faces +z.
import {F,PALS,place,sndOf,kit} from './furniture.js';
import {LI} from './texlist.js';
const PI=Math.PI,H2=PI/2,T=.2,TI=.12,SL=.22;
const pick=(r,a)=>a[Math.floor(r()*a.length)%a.length];
// newer texture layers fall back to the nearest one that is loaded
const ALT={vinyl_siding:'clapboard',slate:'roof_asphalt',cedar:'shingle_wall',ceiling_tile:'ceiling',marble:'stone',granite:'stone',butcher_block:'wood_grain',steel:'metal_brushed',painted_worn:'painted_wood'};
export const L=m=>LI[m]!=null?m:ALT[m]||'plastic';
const WALLHP={brick:160,stone:180,concrete:200,log:110,stucco:90,corrugated:70,metal_painted:90};

// House styles carried over from the HŌMM site (src/data.js): colours, cladding, storeys, roof and extras.
export const STYLES={
 trad:{n:'Traditional',fl:2,b:.4,m:'clapboard',c:'#c9c4b5',t:'#f4f2ec',d:'#22304a',rc:'#5a5a5e',rk:'roof_asphalt',roof:'gable',p:.6,o:.35,win:'grid',shut:'#22304a',garage:1},
 midcentury:{n:'Mid-century',fl:1,b:.3,m:'board_batten',c:'#7a5236',t:'#f2efe6',d:'#e07a2a',rc:'#4c4c50',rk:'roof_asphalt',roof:'gable',p:.2,o:.9,win:'picture',chim:'field'},
 ranch:{n:'Ranch',fl:1,b:.3,m:'brick',c:'#a65a48',t:'#f4f2ec',d:'#24382c',rc:'#6b6c70',rk:'roof_asphalt',roof:'gable',p:.38,o:.5,win:'grid',shut:'#24382c',garage:1,chim:'brick'},
 craftsman:{n:'Craftsman',fl:1,b:.6,m:'shingle_wall',c:'#6f7d63',t:'#e9dfc5',d:'#8a5a33',rc:'#5f5a55',rk:'roof_asphalt',roof:'gable',p:.5,o:.6,win:'grid',porch:1,taper:1,ridge:'x'},
 cape:{n:'Cape Cod',fl:1,b:.4,m:'clapboard',c:'#e6e4dc',t:'#f4f2ec',d:'#22304a',rc:'#6b6c70',rk:'roof_shake',roof:'gable',p:.95,o:.3,win:'grid',shut:'#22304a',chim:'brick',dorm:2},
 colonial:{n:'Colonial',fl:2,b:.4,m:'clapboard',c:'#e6cf86',t:'#f4f2ec',d:'#1a1a1a',rc:'#5a5a5a',rk:'roof_asphalt',roof:'gable',p:.55,o:.3,win:'grid',shut:'#1e1e1e',chim:'brick'},
 dutchc:{n:'Dutch Colonial',fl:2,b:.4,m:'clapboard',c:'#8d9aa3',t:'#f4f2ec',d:'#9c2a22',rc:'#5a5a5a',rk:'roof_shake',roof:'gambrel',o:.3,win:'grid',shut:'#33424c'},
 victorian:{n:'Victorian',fl:2,b:.6,m:'shingle_wall',c:'#3f6f6a',t:'#f2e6c8',d:'#7a2e24',rc:'#5c5c60',rk:'roof_shake',roof:'gable',p:.95,o:.4,win:'grid',porch:1,ridge:'z'},
 tudor:{n:'Tudor',fl:2,b:.3,m:'stucco',c:'#f1ece0',t:'#4a3426',d:'#5a3520',rc:'#5c5c60',rk:'roof_shake',roof:'gable',p:1.05,o:.3,win:'case',timber:1,chim:'brick',ridge:'z'},
 spanish:{n:'Spanish Colonial',fl:1,b:.3,m:'stucco',c:'#f1e8d8',t:'#5a3520',d:'#5a3520',rc:'#b5653d',rk:'roof_tile',roof:'gable',p:.32,o:.45,win:'case',porch:1},
 medit:{n:'Mediterranean',fl:2,b:.3,m:'stucco',c:'#e8cfa5',t:'#f4f2ec',d:'#5a3520',rc:'#b5653d',rk:'roof_tile',roof:'gable',p:.35,o:.5,win:'case',shut:'#5a6a5a'},
 farm:{n:'Farmhouse',fl:2,b:.5,m:'board_batten',c:'#f0eee8',t:'#2a2a2a',d:'#1a1a1a',rc:'#5c5c5e',rk:'roof_metal',roof:'gable',p:.85,o:.4,win:'grid',porch:1,chim:'brick'},
 prairie:{n:'Prairie',fl:2,b:.3,m:'stucco',c:'#d9c3a0',t:'#5a3520',d:'#5a3520',rc:'#6b6c70',rk:'roof_asphalt',roof:'gable',p:.22,o:1,win:'ribbon'},
 intl:{n:'International',fl:2,b:.3,m:'stucco',c:'#f2f0ea',t:'#1a1a1a',d:'#1a1a1a',rc:'#8a8a88',rk:'roof_metal',roof:'flat',win:'ribbon'},
 contemp:{n:'Contemporary',fl:2,b:.3,m:'board_batten',c:'#a0714a',t:'#1a1a1a',d:'#1a1a1a',rc:'#5c5c5e',rk:'roof_metal',roof:'shed',p:.16,o:.6,win:'picture'},
 log:{n:'Log cabin',fl:1,b:.5,m:'log',c:'#9a6a43',t:'#5a3520',d:'#5a3520',rc:'#6a7060',rk:'roof_metal',roof:'gable',p:.6,o:.6,win:'grid',porch:1,chim:'field'},
 french:{n:'French provincial',fl:2,b:.4,m:'stone',c:'#d8cdb5',t:'#f4f2ec',d:'#3c4d63',rc:'#5c5c60',rk:'roof_shake',roof:'gable',p:.9,o:.3,win:'grid',shut:'#3c4d63'},
 cottage:{n:'Storybook cottage',fl:1,b:.3,m:'stucco',c:'#e6cf86',t:'#5a3520',d:'#9c2a22',rc:'#8a6a4a',rk:'roof_shake',roof:'gable',p:1.15,o:.35,win:'case',chim:'field',ridge:'z',timber:1}
};
export const ROWS={
 brown:{n:'Brownstone',fl:3,b:.9,m:'stone',c:'#8a5f4c',t:'#5a4232',d:'#8a5a33',win:'case'},
 greek:{n:'Greek Revival',fl:3,b:.6,m:'brick',c:'#a0503f',t:'#f4f2ec',d:'#1a1a1a',win:'grid'},
 federal:{n:'Federal',fl:2,b:.6,m:'brick',c:'#a65a48',t:'#f4f2ec',d:'#24382c',win:'grid',shut:'#24382c'},
 italianate:{n:'Italianate',fl:3,b:.9,m:'brick',c:'#b8946a',t:'#f4f2ec',d:'#5a3520',win:'case'}
};
const WIN={grid:{w:.92,h:1.5,s:.75,c:2,r:2},six:{w:.95,h:1.5,s:.75,c:3,r:4},one:{w:.92,h:1.55,s:.72,c:1,r:2},craft:{w:.92,h:1.45,s:.8,c:3,r:2},pair:{w:1.75,h:1.45,s:.8,c:2,r:2,mull:1},case:{w:1.15,h:1.3,s:.9,c:3,r:3},picture:{w:2.1,h:1.75,s:.5,c:2,r:1,mull:1},ribbon:{w:2.3,h:.95,s:1.25,c:3,r:1,mull:1},tall:{w:.85,h:1.85,s:.55,c:1,r:2},shop:{w:2.3,h:2.05,s:.6,c:2,r:1,mull:1}};
const ROOMC={living:['#e9e2d2','#d6dbd0','#dccfb6','#cfd8dc'],hall:['#ece6d8','#dfe0d8'],kitchen:['#f0ead8','#dbe4dc','#efe6c8'],dining:['#c8d2ce','#d9c3ae','#b9c4b4','#e6ddca'],bed:['#cdd9e0','#e4d6cc','#d8dcc8','#e8e2d6'],kid:['#cfe2ea','#f0e2b8','#dfe8d0'],study:['#c4b698','#a9b8ae','#d8d0c0'],bath:['#eef1ee','#e2ebe8'],garage:['#dedad0'],laundry:['#e8e8e0'],
 sales:['#efe8d8'],back:['#d8d4c8'],nave:['#efe8d6'],bar:['#6a4a38'],barn:['#ffffff'],office:['#dcdfd4'],cell:['#c4c8c4'],shop:['#dcd8cc'],sun:['#f0ece0','#e6ece4'],dress:['#e8dfd4','#dde4e6'],class:['#e8e2cc'],lobby:['#e8e0cc']};
const FLOORM={bath:['tile_white','#d8dcd8'],class:['tile_white','#d6cfb8'],lobby:['tile_white','#d8d0c0'],garage:['concrete','#a8a6a0'],laundry:['tile_white','#c4bca8'],back:['concrete','#a09c94'],cell:['concrete','#98989a'],shop:['concrete','#a4a29c'],bed:['carpet',null],kid:['carpet',null],barn:['dirt','#ffffff']};

class B{
  constructor(id,name,kind,r,st){Object.assign(this,{id,name,kind,r,st,w:0,d:0,h:0,floors:1,pieces:[],doors:[],rooms:[],lights:[],extLights:[],use:[],stairs:[],solidRamps:[],ext:{x0:0,x1:0,z0:0,z1:0}});this.P=pick(r,PALS);this.R=[]}
  add(k,m,c,sx,sy,sz,x,y,z,o={}){if(sx<=.0005||sy<=.0005||sz<=.0005)return null;const p={k,p:[x,y,z],s:[sx,sy,sz],m:L(m),c,snd:o.snd||sndOf(m),hp:30,...o};if(p.mi)p.mi=L(p.mi);
    if(p.c[0]==='@'){p.ck=p.c.slice(1);p.c=this.pal[p.ck]}if(p.ci&&p.ci[0]==='@')p.ci=this.pal[p.ci.slice(1)];this.pieces.push(p);return p}
  col(c){return c&&c[0]==='@'?this.pal[c.slice(1)]:c}
  // box from its two corners
  bb(m,c,x0,x1,y0,y1,z0,z1,o){return this.add('box',m,c,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,o)}
  grow(x0,x1,z0,z1){const e=this.ext;e.x0=Math.min(e.x0,x0);e.x1=Math.max(e.x1,x1);e.z0=Math.min(e.z0,z0);e.z1=Math.max(e.z1,z1)}
  roomAt(fl,x,z){let best=null,bd=1e9;for(const q of this.R)if(q.fl===fl){const dx=Math.max(q.x0-x,0,x-q.x1),dz=Math.max(q.z0-z,0,z-q.z1),d=dx+dz;if(d<bd){bd=d;best=q}}return best}

  // A straight wall. A = start [x,z] on the wall centre line, yaw = direction it faces, u runs along local +x.
  wall(A,yaw,L,y0,H,t,ops,mat,inn,o={}){
    const c=Math.cos(yaw),s=Math.sin(yaw),X=(u,n=0)=>[A[0]+u*c+n*s,A[1]-u*s+n*c],W=o.pw||1.25;
    const piece=(u0,u1,v0,v1,ex={})=>{if(u1-u0<.004||v1-v0<.004)return;const[x,z]=X((u0+u1)/2),q=inn?inn(x,z):null;
      const um=(u0+u1)/2,ov=o.over&&o.over.find(w=>um>w.u0&&um<w.u1),M=ov?ov.mat:mat;this.add('box',M[0],M[1],u1-u0,v1-v0,t,x,y0+(v0+v1)/2,z,{...(yaw?{r:[0,yaw,0]}:{}),b:0,sup:'wall',hp:o.hp||WALLHP[mat[0]]||60,...(q?{mi:q[0],ci:q[1]}:{}),...(o.in?{in:1,snd:'plaster'}:{}),...ex})};
    const cuts=[0,L,...(o.over||[]).flatMap(w=>[w.u0,w.u1]).filter(u=>u>.02&&u<L-.02),...(o.cuts||[]).filter(u=>u>.02&&u<L-.02)];for(const w of ops)cuts.push(w.u0,w.u1);
    const cs=[...new Set(cuts.map(v=>+v.toFixed(4)))].sort((a,b)=>a-b);
    for(let i=0;i<cs.length-1;i++){const a=cs[i],b=cs[i+1],m=(a+b)/2,op=ops.find(w=>m>w.u0&&m<w.u1),n=Math.max(1,Math.ceil((b-a)/W-.05));
      if(op){const k=Math.max(1,Math.ceil((b-a)/(W*1.3)));for(let j=0;j<k;j++){const p=a+(b-a)*j/k,q=a+(b-a)*(j+1)/k;piece(p,q,0,op.v0);piece(p,q,op.v1,H)}}
      else for(let j=0;j<n;j++){const p=a+(b-a)*j/n,q=a+(b-a)*(j+1)/n,hs=H>3.6?3:2;for(let h=0;h<hs;h++)piece(p,q,H*h/hs,H*(h+1)/hs)}}
    for(const w of ops)this.opening(w,X,yaw,y0,t,o)}

  opening(w,X,yaw,y0,t,o){
    const st=this.st,tc=o.trim||st.t,tm='painted_wood',{u0,u1,v0,v1}=w,W=u1-u0,H=v1-v0,um=(u0+u1)/2,y=y0+v0,ry=yaw?{r:[0,yaw,0]}:{},f=.075,g=.02;
    const pt=(u,yy,n,su,sv,sn,m,c,ex={})=>{const[x,z]=X(u,n);return this.add(ex.k||'box',m,c,su,sv,sn,x,yy,z,{...ry,sup:'trim',hp:20,nocol:1,b:.004,...ex})};
    const FT=t+.05,io=o.in?{in:1}:{mi:tm,ci:'#e4e0d4'};
    if(w.type==='door'||w.type==='gap'||w.type==='slide'){
      const fr=w.type==='gap'?.06:f;for(const s of[-1,1])pt(s<0?u0-fr/2+g:u1+fr/2-g,y+H/2-.001,0,fr+0,H-.002,FT,tm,tc,io);pt(um,y+H+fr/2-g,0,W+2*(fr-g),fr,FT+.012,tm,tc,io);
      if(w.type==='door'){const[x,z]=X(w.flip?u1-g:u0+g,0),lw=W-2*g;this.doors.push({p:[x,y+.012,z],w:lw,h:H-g-.014,t:o.in?.04:.05,yaw:w.flip?yaw+PI:yaw,swing:w.swing||(w.flip?1:-1),m:w.dm||(o.in?'painted_wood':'wood_grain'),c:this.col(w.dc||(o.in?'#ece8dc':st.d)),...(!w.dc&&!o.in&&st.d&&st.d[0]==='@'?{ck:'door'}:{}),snd:w.glass?'glass':'wood',ext:o.in?0:1,glass:w.glass?1:0})}
      return}
    if(w.type==='garage'){for(const s of[-1,1])pt(s<0?u0-.03:u1+.03,y+H/2,0,.12,H,FT,tm,tc,io);pt(um,y+H+.04,0,W+.18,.12,FT+.01,tm,tc,io);
      if(w.open){for(let i=0;i<4;i++){const[x,z]=X(um,-.75-i*.62);this.add('box','metal_painted',w.dc||'#d8d4c8',W-.06,.6,.05,x,y+H-.05,z,{r:[H2,yaw,0],hp:40,in:1,nocol:1,sup:'trim',snd:'metal'})}}
      else for(let i=0;i<4;i++){const h=H/4;pt(um,y+h*(i+.5),-.02,W-.05,h-.002,.05,'metal_painted',w.dc||'#d8d4c8',{hp:45,nocol:0,snd:'metal',b:.012,mi:'metal_painted',ci:'#a8a69e',grp:this.id+'.gd'+um.toFixed(1)});const nj=Math.max(4,Math.round(W/.62)),gr=this.id+'.gd'+um.toFixed(1);for(let j=0;j<nj;j++)pt(u0+W*(j+.5)/nj,y+h*(i+.5),.008,W/nj-.13,h*.62,.014,i===3?'plastic':'metal_painted',i===3?'#26323a':(w.dc||'#e4e0d6'),{hp:i===3?5:20,snd:i===3?'glass':'metal',grp:gr})}
      return}
    // window: jambs line the opening, flat casing outside, a sash frame round recessed glass
    const cw=w.cw||.1,o2=t/2+.012,sm=[];
    for(const s of[-1,1])pt(s<0?u0-.045+g:u1+.045-g,y+H/2,-.012,.09,H-2*g,t+.024,tm,tc,io);
    pt(um,y+H+.045-g,-.012,W+.14,.09,t+.024,tm,tc,io);pt(um,y-.015,-.03,W+.18,.05,t+.1,tm,tc,io);
    if(!o.in){for(const s of[-1,1])pt(s<0?u0-cw/2+.012:u1+cw/2-.012,y+H/2,o2,cw,H+.02,.034,tm,tc);
      pt(um,y+H+.075,o2+.004,W+2*cw+.03,.15,.042,tm,tc);if(!w.plain)pt(um,y+H+.162,o2+.022,W+2*cw+.09,.026,.09,tm,tc);
      pt(um,y-.03,o2+.02,W+2*cw+.05,.045,.1,tm,tc);if(!w.plain)pt(um,y-.1,o2,W+2*cw-.02,.095,.028,tm,tc)}
    const gw=W-2*g,gh=H-g-.0125,gy=y+.0125+gh/2,sf=.045,sc=w.sash||tc;
    pt(um,gy,-.012,gw-.05,gh-.05,.01,'plastic','#a9bfcf',{g:1,snd:'glass',hp:5,nocol:0,b:0});
    for(const s of[-1,1])pt(um+s*(gw/2-sf/2),gy,-.012,sf,gh,.044,tm,sc,io);for(const s of[-1,1])pt(um,gy+s*(gh/2-sf/2),-.012,gw-2*sf,sf+(s<0?.02:0),.044,tm,sc,io);
    const M=[.02,.026];if(w.c>1)for(let i=1;i<w.c;i++)pt(um-gw/2+gw*i/w.c,gy,-.012,w.mull?.07:M[0],gh-2*sf,w.mull?.05:M[1],tm,sc,io);for(let i=1;i<w.r;i++)pt(um,y+.0125+gh*i/w.r,-.01,gw-2*sf,i*2===w.r?.05:M[0],i*2===w.r?.05:M[1]+.004,tm,sc,io);
    if(w.cur){const cc=w.cur,n=-t/2-.075;for(const s of[-1,1])pt(um+s*(W/2-.05),y+H/2-.12,n,.27,H+.42,.05,'fabric',cc,{in:1,hp:8,b:.022,snd:'fabric'});pt(um,y+H+.12,n,W+.46,.022,.022,'metal_brushed','#8a7a58',{in:1,hp:8})}
    else if(w.blind)pt(um,y+H-H*w.blind/2,-t/2+.045,W-.06,H*w.blind,.014,'fabric','#efeae0',{in:1,hp:6,b:.003,snd:'fabric'});
    if(w.shut)for(const s of[-1,1]){const sw=Math.min(W*.46,.5),x=um+s*(W/2+cw+sw/2+.012);pt(x,y+H/2,o2+.004,sw,H+.06,.036,tm,w.shut);for(const k of[-1,1])pt(x,y+H/2+k*(H*.245),o2+.026,sw-.12,H*.43,.014,tm,w.shut)}
    if(w.box){pt(um,y-.24,o2+.11,W+.1,.18,.2,'painted_wood',tc,{b:.01});for(let i=0;i<5;i++)pt(um-W/2+.12+i*(W-.24)/4,y-.1,o2+.11,.24,.2,.2,'moss',['#9ac070','#e08a9a','#a8c878','#f0d070','#90b868'][i],{k:'sph',snd:'foliage',hp:3,b:.05,leaf:1})}
  }

  // tiles a rectangle minus one hole
  slab(x0,x1,z0,z1,hole,fn){let R=[[x0,x1,z0,z1]];if(hole){const h=[Math.max(x0,hole.x0),Math.min(x1,hole.x1),Math.max(z0,hole.z0),Math.min(z1,hole.z1)];if(h[1]-h[0]>.01&&h[3]-h[2]>.01)R=[[x0,x1,z0,h[2]],[x0,x1,h[3],z1],[x0,h[0],h[2],h[3]],[h[1],x1,h[2],h[3]]]}
    for(const[a,b,c,d]of R){if(b-a<.01||d-c<.01)continue;const nx=Math.max(1,Math.ceil((b-a)/2.2)),nz=Math.max(1,Math.ceil((d-c)/2.2));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)fn(a+(b-a)*i/nx,a+(b-a)*(i+1)/nx,c+(d-c)*j/nz,c+(d-c)*(j+1)/nz)}}
  flat(m,c,mi,ci,x0,x1,z0,z1,top,th,o={}){return this.add('box',m,c,x1-x0,z1-z0,th,(x0+x1)/2,top-th/2,(z0+z1)/2,{r:[-H2,0,0],b:0,sup:'floor',hp:90,snd:sndOf(m),in:1,...(mi?{mi,ci}:{}),...o})}

  // One rectangular part of the building with rooms, all its walls and floors.
  // v:{x0,x1,z0,z1,b,F,floors:[{rooms,doors,ext}],skip:{side:1},shared}
  volume(v){
    const r=this.r,st=this.st,{x0,x1,z0,z1,b,F}=v,D=z1-z0,W=x1-x0,ix0=x0+T,ix1=x1-T,iz0=z0+T,iz1=z1-T,fl0=v.fl0||0,wx=v.skip&&v.skip.x0?x0+.1:x0,wX=v.skip&&v.skip.x1?x1-.1:x1,m0=v.m?[v.m,v.c||st.c]:[st.m,st.c];
    this.grow(x0,x1,z0,z1);this.h=Math.max(this.h,b+F*v.floors.length);this.floors=Math.max(this.floors,v.floors.length);
    // foundation
    if(!v.noFound){const c='#a8a49a',o={sup:'found',hp:1e9,b:0,snd:'concrete'};const lo=-.6;for(const[a,q,e,g]of[[wx,wX,z1-T,z1],[wx,wX,z0,z0+T],[wx,x0+T,z0+T,z1-T],[x1-T,wX,z0+T,z1-T]].filter((_,i)=>!(v.skip&&v.skip[['z1','z0','x0','x1'][i]])))this.bb(st.m==='brick'||st.m==='stone'?'stone':'concrete',c,a,q,lo,b,e,g,o)}
    v.floors.forEach((fp,i)=>{
      const fl=fl0+i,y0=b+i*F,yc=y0+F,below=i?v.floors[i-1]:null,hole=below&&below.stair?this.holeOf(below.stair,F):null;fp.hole=hole;
      const rooms=fp.rooms.map(q=>{const[x,X,z,Z]=q.r,cl=ROOMC[q.k]||ROOMC.living,wm=q.k==='bath'?['tile_white','#e4e8e4']:v.barn?['barnwood','#a89078']:((q.k==='living'||q.k==='bed'||q.k==='dining')&&r()<.35)?['wallpaper',pick(r,cl)]:['plaster',pick(r,cl)];
        const kf=v.kf||(v.kf=pick(r,[['tile_checker','#ffffff'],['floor_wood','#c0a078'],['tile_white','#c8b8a0'],['tile_white','#b8c0bc']])),fm=q.k==='kitchen'?kf:FLOORM[q.k],fc=fm?[fm[0],fm[1]||pick(r,['#d0c6b4','#b8c0b4','#c4b4a4','#a8b0b8'])]:['floor_wood',this.fw||(this.fw=pick(r,['#c09a6c','#a87c50','#cdae84','#8a6444']))];
        const o={n:q.n,k:q.k,fl,x0:Math.max(x,ix0),x1:Math.min(X,ix1),z0:Math.max(z,iz0),z1:Math.min(Z,iz1),y0,y1:yc-(i<v.floors.length-1||!v.noCeil?SL:0),wm:q.wm||wm,fm:q.fm||fc,occ:[],ops:[],e:{},i:this.R.length};
        o.e={x0:x<=x0+T,x1:X>=x1-T,z0:z<=z0+T,z1:Z>=z1-T};this.R.push(o);return o});
      // floor
      for(const q of rooms)this.slab(q.x0,q.x1,q.z0,q.z1,hole,(a,c,d,e)=>this.flat(q.fm[0],q.fm[1],i?'ceiling':'concrete',i?'#e8e4da':'#888',a,c,d,e,y0,SL,i?{}:{sup:v.slabOnGround?'found':'floor'}));
      // top ceiling
      if(i===v.floors.length-1&&!v.noCeil)this.slab(ix0,ix1,iz0,iz1,null,(a,c,d,e)=>this.flat('wood_worn','#8a7a60','ceiling','#e8e4da',a,c,d,e,yc,SL,{sup:'roof',hp:60}));
      // interior walls
      const segs=[];for(let a=0;a<rooms.length;a++)for(let c=0;c<rooms.length;c++){if(a===c)continue;const p=rooms[a],q=rooms[c];
        if(Math.abs(p.z1-q.z0)<.001){const s0=Math.max(p.x0,q.x0),s1=Math.min(p.x1,q.x1);if(s1-s0>.05)segs.push({ax:'x',at:p.z1,s0,s1,lo:p,hi:q})}
        if(Math.abs(p.x1-q.x0)<.001){const s0=Math.max(p.z0,q.z0),s1=Math.min(p.z1,q.z1);if(s1-s0>.05)segs.push({ax:'z',at:p.x1,s0,s1,lo:p,hi:q})}}
      const wh=(i<v.floors.length-1||!v.noCeil?F-SL:F);
      for(const g of segs){const dd=(fp.doors||[]).filter(d=>(d.a===g.lo.n&&d.b===g.hi.n)||(d.b===g.lo.n&&d.a===g.hi.n));
        let e0=g.s0,e1=g.s1;if(g.ax==='x'){const cont=(e,k)=>segs.some(h=>h!==g&&h.ax==='x'&&Math.abs(h.at-g.at)<.001&&Math.abs(h[k]-e)<.001);if(e0>ix0+.01&&!cont(e0,'s1'))e0-=TI/2-.003;if(e1<ix1-.01&&!cont(e1,'s0'))e1+=TI/2-.003}
        const L=e1-e0,ops=[];if(dd.some(d=>d.none))continue;
        for(const d of dd){const w=d.w||.86,m=d.at!=null?d.at:(g.s0+g.s1)/2,c=Math.min(Math.max(m,g.s0+w/2+.14),g.s1-w/2-.14),h=d.h||(d.gap?2.15:2.04);const u0=g.ax==='x'?c-w/2-e0:e1-c-w/2;
          ops.push({type:d.gap?'gap':'door',u0,u1:u0+w,v0:0,v1:h,flip:d.flip,swing:d.swing,dc:d.dc,glass:d.glass});for(const q of[g.lo,g.hi]){q.ops.push({s:g.ax==='x'?(q===g.lo?'z1':'z0'):(q===g.lo?'x1':'x0'),a:c-w/2,b:c+w/2,door:1})}}
        const mh=g.hi.wm,ml=g.lo.wm;if(g.ax==='x')this.wall([e0,g.at],0,L,y0,wh,TI,ops,mh,()=>ml,{in:1,pw:1.7,hp:45,trim:'#e4e0d4'});else this.wall([g.at,e1],H2,L,y0,wh,TI,ops,mh,()=>ml,{in:1,pw:1.7,hp:45,trim:'#e4e0d4'})}
      // exterior walls
      const inn=(x,z)=>this.roomAt(fl,x,z)?.wm,cx=[...new Set(rooms.flatMap(q=>[q.x0,q.x1]))],cz=[...new Set(rooms.flatMap(q=>[q.z0,q.z1]))];
      for(const[side,A,yaw,L,toU,cu]of[['z1',[wx,z1-T/2],0,wX-wx,x=>x-wx,cx],['x1',[x1-T/2,z1-T],H2,D-2*T,z=>z1-T-z,cz],['z0',[wX,z0+T/2],PI,wX-wx,x=>wX-x,cx],['x0',[x0+T/2,z0+T],-H2,D-2*T,z=>z-z0-T,cz]]){
        if(v.skip&&v.skip[side])continue;
        const ops=[];
        const put=(q,c,w,op)=>{const u=toU(c);ops.push({...op,u0:u-w/2,u1:u+w/2});q.ops.push({s:side,a:c-w/2,b:c+w/2,door:op.type!=='win',v0:op.v0,v1:op.v1,big:op.type==='garage'})};
        for(const e of(fp.ext||[]))if(e.s===side){const q=rooms.find(q=>q.n===e.n);const w=e.w||.95;put(q,e.at,w,{type:e.type||'door',v0:0,v1:e.h||2.1,flip:e.flip,glass:e.glass,dc:e.dc,dm:e.dm,open:e.open,swing:e.swing})}
        for(const q of rooms)if(q.e[side]&&!(q.k==='garage'&&side!=='z0')&&q.k!=='cell'){const along=side[0]==='z',s0=along?q.x0:q.z0,s1=along?q.x1:q.z1,spec=(v.win||WIN[st.win]||WIN.grid),front=side==='z1',shop=v.shopWin&&front&&i===0;
          let ws=shop?WIN.shop:spec;if(q.k==='bath'||q.k==='laundry')ws={w:.6,h:.8,s:1.3,c:1,r:2};else if(q.k==='kitchen')ws={...spec,w:Math.min(spec.w,1.5),h:Math.min(spec.h,1.05),s:1.2};else if(front&&/living|dining/.test(q.k)&&st.fwin)ws=WIN[st.fwin];else if(q.k==='back'||q.k==='garage')ws={w:.8,h:.6,s:1.6,c:2,r:1};
          if(v.shopWin&&!front&&(q.k!=='office'&&q.k!=='back'))continue;if(v.shopWin&&i===0&&side!=='z0'&&!front)continue;
          let free=[[s0+.3,s1-.3]];for(const o of q.ops)if(o.s===side)free=free.flatMap(([a,c])=>o.b+.22<=a||o.a-.22>=c?[[a,c]]:[[a,o.a-.22],[o.b+.22,c]]);
          if(this.block)for(const o of this.block)if(o.s===side&&o.fl===fl)free=free.flatMap(([a,c])=>o.b<=a||o.a>=c?[[a,c]]:[[a,o.a],[o.b,c]]);
          for(const[a,c]of free){let ww=ws.w;const len=c-a;if(len<Math.min(ww,1)+.05){if(len<.75)continue;ww=len-.1}ww=Math.min(ww,len);const gap=shop?.3:front?(st.wgap||1.35):2.2,n=Math.max(1,Math.min(3,Math.floor((len+gap)/(ww+gap))));
            for(let k=0;k<n;k++){const cc=a+len*(k+.5)/n,vh=Math.min(ws.s+ws.h,wh-.12),sh=front&&st.shut&&!v.shopWin&&ww<1.3&&len/n>ww*2+.25?st.shut:null;
              const rm=/living|bed|kid|dining|study|dress/.test(q.k)&&!v.shopWin&&!v.barn,cu=rm&&r()<.62;put(q,cc,ww,{type:'win',v0:ws.s,v1:vh,c:ww<.8?1:ws.c,r:ws.r,mull:ws.mull,plain:st.plain||(side!=='z1'&&!v.shopWin),sash:st.sash,shut:sh,box:front&&st.wbox&&i===0&&ww<1.3,cur:cu?q.cc||(q.cc=pick(r,['#f2eee4','#d8cdb8','#a8b4bc','#c8b49c','#e8e2d2','#9aa68c','#c89a86'])):null,blind:!cu&&!v.shopWin&&!v.barn&&!/garage|back|hall/.test(q.k)&&r()<.6?.2+r()*.3:0})}}}
        const over=(this.over||[]).filter(w=>w.s===side&&w.fl===fl).map(w=>{const a=toU(w.a),e=toU(w.b);return{u0:Math.min(a,e),u1:Math.max(a,e),mat:w.mat}});
        this.wall(A,yaw,L,y0,F,T,ops,i&&st.m2?[st.m2,st.c2||st.c]:m0,inn,{cuts:cu.map(toU),over});
      }
      // corner boards, storey band
      if(!v.noCorner&&!/brick|stone|log|stucco/.test(m0[0])){for(const[x,z,a,c]of[[x0,z1,-1,1],[x1,z1,1,1],[x0,z0,-1,-1],[x1,z0,1,-1]]){if(v.skip&&(v.skip[a<0?'x0':'x1']||v.skip[c<0?'z0':'z1']))continue;this.bb('painted_wood',st.t,Math.min(x+a*.022,x-a*.11),Math.max(x+a*.022,x-a*.11),y0,yc,Math.min(z+c*.022,z-c*.11),Math.max(z+c*.022,z-c*.11),{sup:'trim',hp:20,nocol:1})}}
      // baseboards
      if(!v.barn)for(const q of rooms){if(/garage|back|bath|cell|shop/.test(q.k))continue;this.inner(q);for(const s of['x0','x1','z0','z1']){const al=s[0]==='z',a=al?q.i0:q.k0,c=al?q.i1:q.k1;let fr=[[a,c]];if(fp.doors?.some(d=>d.none&&(d.a===q.n||d.b===q.n)))continue;for(const o of q.ops)if(o.s===s&&o.door)fr=fr.flatMap(([p,e])=>o.b+.06<=p||o.a-.06>=e?[[p,e]]:[[p,o.a-.06],[o.b+.06,e]]);
          for(const[p,e]of fr){if(e-p<.08)continue;const o={in:1,sup:'trim',nocol:1,hp:12,b:.004},t=.014,h=.1;if(al){const z=s==='z0'?q.k0:q.k1-t;this.bb('painted_wood','#e0dccf',p,e,y0,y0+h,z,z+t,o)}else{const x=s==='x0'?q.i0:q.i1-t;this.bb('painted_wood','#e0dccf',x,x+t,y0,y0+h,p+t,e-t,o)}}}}
      if(fp.stair)this.stair(fp.stair,y0,F,rooms);
      if(hole)this.rail(hole,y0,rooms);
    });
    return this}
  // inside faces of a room
  inner(q){q.i0=q.x0+(q.e.x0?0:TI/2);q.i1=q.x1-(q.e.x1?0:TI/2);q.k0=q.z0+(q.e.z0?0:TI/2);q.k1=q.z1-(q.e.z1?0:TI/2);return q}
  // stairs climb towards -z from zb
  holeOf(s,F){const n=Math.ceil(F/.2),run=(n-1)*.255;return{x0:s.x,x1:s.x+s.w,z0:s.zb-run,z1:s.zb-.255,open:s.open}}
  stair(s,y0,F,rooms){const n=Math.ceil(F/.2),rise=F/n,run=.255,o={in:1,sup:'floor',hp:60,b:.004},Lz=(n-1)*run;
    for(let i=0;i<n-1;i++){const z=s.zb-run*(i+1),y=y0+rise*(i+1);this.bb('floor_wood','#9a7048',s.x-.0,s.x+s.w,y-.035,y,z,z+run+.025,o);this.bb('painted_wood','#d8d4c6',s.x+.012,s.x+s.w-.012,Math.max(y0,y-rise*(i>5?6:i+1)),y-.036,z+.001,z+run,o)}
    const sl=Math.atan2(rise,run),L=Math.hypot(F,Lz+run);this.solidRamps.push({p:[s.x+s.w/2,y0+F/2-.05*Math.cos(sl)+.0,s.zb-(Lz)/2+run/2-.05*Math.sin(sl)],s:[s.w,.1,L],r:[sl,0,0]});
    this.stairs.push({min:[s.x,y0,s.zb-Lz],max:[s.x+s.w,y0+F,s.zb],dir:[0,0,-1]});
    // handrail on the open side
    const x=s.open<0?s.x+.03:s.x+s.w-.03;for(let i=0;i<n-1;i+=2)this.bb('painted_wood','#d8d4c6',x-.016,x+.016,y0+rise*(i+1),y0+rise*(i+1)+.86,s.zb-run*(i+.6),s.zb-run*(i+.6)+.032,{in:1,hp:12,nocol:1,sup:'trim'});
    const rl=Math.hypot((n-3)*run,(n-3)*rise);this.add('box','wood_grain','#6a4028',.06,.05,rl+.25,x,y0+rise*(n/2)+.9-rise*.4,s.zb-run*(n-1)/2-.05,{r:[sl,0,0],in:1,hp:25,nocol:1,sup:'trim'});
    this.bb('wood_grain','#6a4028',x-.045,x+.045,y0,y0+1.1,s.zb+.01,s.zb+.1,{in:1,hp:40,sup:'trim'});
    const q=rooms.find(q=>q.x0<=s.x+.1&&q.x1>=s.x+s.w-.1&&q.z1>=s.zb-.1&&q.z0<=s.zb-Lz/2);if(q)q.occ.push([s.x-(s.open<0?.85:.1),s.x+s.w+(s.open>0?.85:.1),s.zb-Lz-.3,s.zb+.9,9])}
  rail(h,y0,rooms){const x=h.open<0?h.x0-.03:h.x1+.03,o={in:1,hp:14,sup:'trim',nocol:1},z0=h.z0+.05,z1=h.z1+.03;
    for(let z=z0;z<z1;z+=.32)this.bb('painted_wood','#d8d4c6',x-.016,x+.016,y0,y0+.9,z,z+.032,o);this.bb('wood_grain','#6a4028',x-.03,x+.03,y0+.9,y0+.95,z0-.04,z1+.03,{...o,nocol:0,hp:30});
    const a=h.x0,b=h.x1;for(let xx=a+.05;xx<b;xx+=.32)this.bb('painted_wood','#d8d4c6',xx,xx+.032,y0,y0+.9,z1-.016,z1+.016,o);if(h.open>0)this.bb('wood_grain','#6a4028',a,x-.03,y0+.9,y0+.95,z1-.03,z1+.03,{...o,nocol:0,hp:30});else this.bb('wood_grain','#6a4028',x+.03,b,y0+.9,y0+.95,z1-.03,z1+.03,{...o,nocol:0,hp:30});
    const q=rooms.find(q=>q.x0<=h.x0+.1&&q.x1>=h.x1-.1&&q.z1>=h.z1-.1&&q.z0<=(h.z0+h.z1)/2);if(q)q.occ.push([h.x0-(h.open<0?.85:.1),h.x1+(h.open>0?.85:.1),h.z0-1,h.z1+.7,9])}

  // Roof from a profile. axis 'x': ridge along x, profile runs over z (u = z). axis 'z': profile runs over x.
  // pts: [[u,h]...] from one eave to the other; [a0,a1] is the length range. noGable:[lo,hi]
  roof(axis,pts,a0,a1,y,oE,oR,rm,rc,o={}){
    const th=.14,st=this.st,wm=o.wall||[st.m,st.c],N=pts.length-1,ang=[];for(let i=0;i<N;i++)ang.push(Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]));
    const at=(u,a)=>axis==='x'?[a,u]:[u,a],inn=o.inner?{mi:o.inner[0],ci:o.inner[1]}:{};
    const A0=a0-(o.r0??oR),A1=a1+(o.r1??oR);
    for(let i=0;i<N;i++){const[u0,h0]=pts[i],[u1,h1]=pts[i+1],t=ang[i],len=Math.hypot(u1-u0,h1-h0),e0=i?th*Math.tan((ang[i-1]-t)/2):(o.e0??oE)/Math.cos(t),e1=i<N-1?th*Math.tan((t-ang[i+1])/2):(o.e1??oE)/Math.cos(t),
      n=Math.max(1,Math.round((len+e0+e1)/1.6)),k=Math.max(1,Math.round((A1-A0)/1.7)),ct=Math.cos(t),sn=Math.sin(t);
      for(let j=0;j<n;j++){const s0=-e0+(len+e0+e1)*j/n,s1=-e0+(len+e0+e1)*(j+1)/n,sm=(s0+s1)/2,cu=u0+ct*sm-sn*th/2,ch=h0+sn*sm+ct*th/2;
        for(let q=0;q<k;q++){const p0=A0+(A1-A0)*q/k,p1=A0+(A1-A0)*(q+1)/k,[X,Z]=at(cu,(p0+p1)/2);
          // local +z is the outer face; local y runs up the slope
          if(axis==='x')this.add('box',rm,rc,p1-p0,s1-s0,th,X,y+ch,Z,{r:t>=0?[-H2-t,0,0]:[-H2-t,0,0],b:0,sup:'roof',hp:55,...inn});
          else this.add('box',rm,rc,p1-p0,s1-s0,th,X,y+ch,Z,{r:[-H2-t,H2,0],b:0,sup:'roof',hp:55,...inn})}}
      // rake boards at both ends
      if(!o.noTrim)for(const[a,sd]of[[A0,-1],[A1,1]]){const cu=u0+ct*(len+e1-e0)/2-sn*(th/2-.045),ch=h0+sn*(len+e1-e0)/2+ct*(th/2-.045),[X,Z]=at(cu,a+sd*.02);if((sd<0&&o.r0===0)||(sd>0&&o.r1===0))continue;this.add('box','painted_wood',st.t,.038,len+e0+e1-.004,th+.09,X,y+ch,Z,{r:axis==='x'?[-H2-t,0,0]:[-H2-t,H2,0],sup:'trim',hp:20,nocol:1})}
    }
    // fascia and gutters at the eaves
    if(!o.noTrim)for(const[i,sd]of[[0,-1],[N-1,1]]){const t=ang[i],e=(sd<0?(o.e0??oE):(o.e1??oE)),u=pts[sd<0?0:N][0]+sd*e,h=pts[sd<0?0:N][1]-sd*-1*0+(sd<0?-1:1)*Math.tan(t)*e;const[X,Z]=at(u+sd*(.02-Math.sin(t)*sd*.0),(A0+A1)/2),L=A1-A0-.004;if(e<.05)continue;
      const out=u+sd*(Math.abs(Math.sin(t))*th+.02),[fx,fz]=at(out,(A0+A1)/2);this.add('box','painted_wood',st.t,axis==='x'?L:.03,.16,axis==='x'?.03:L,fx,y+h+.05,fz,{sup:'trim',hp:20,nocol:1});
      if(o.gutter){const[gx,gz]=at(out+sd*.065,(A0+A1)/2);this.add('box','metal_painted','#d8d6d0',axis==='x'?L-.1:.09,.08,axis==='x'?.09:L-.1,gx,y+h+.07,gz,{sup:'trim',hp:15,nocol:1,b:.015})}}
    // gable walls
    if(!o.noGable)for(const[a,yaw]of[[a1-T/2,axis==='x'?H2:0],[a0+T/2,axis==='x'?-H2:PI]]){if((a>0&&o.skip1)||(a<0&&o.skip0))continue;
      for(let i=0;i<N;i++){const[u0,h0]=pts[i],[u1,h1]=pts[i+1],n=Math.max(1,Math.ceil((u1-u0)/1.75));for(let j=0;j<n;j++){const p0=u0+(u1-u0)*j/n,p1=u0+(u1-u0)*(j+1)/n,q0=h0+(h1-h0)*j/n,q1=h0+(h1-h0)*(j+1)/n,lo=Math.min(q0,q1),hi=Math.max(q0,q1),um=(p0+p1)/2,[X,Z]=at(um,a),w=p1-p0,ex={sup:'wall',hp:WALLHP[wm[0]]||60,b:0};
        if(lo>.01){const nh=Math.max(1,Math.ceil(lo/2.1));for(let k=0;k<nh;k++)this.add('box',wm[0],wm[1],w,lo/nh,T,X,y+lo*(k+.5)/nh,Z,{r:[0,yaw,0],...ex,...inn})}
        if(hi-lo>.01){// local x direction of this yaw in u terms
          const dir=axis==='x'?-Math.sin(yaw):Math.cos(yaw),tallAt=q1>q0?1:-1,right=dir*tallAt; // right angle must be at the tall side
          if(right<0)this.add('wedge',wm[0],wm[1],w,hi-lo,T,X,y+(lo+hi)/2,Z,{r:[0,yaw,0],...ex,...inn});else if(o.inner)this.add('wedge',wm[0],wm[1],hi-lo,w,T,X,y+(lo+hi)/2,Z,{r:[0,yaw,H2],...ex,...inn});else this.add('wedge',wm[0],wm[1],w,hi-lo,T,X,y+(lo+hi)/2,Z,{r:[0,yaw+PI,0],...ex})}}}}
    let mx=0;for(const p of pts)mx=Math.max(mx,p[1]);this.h=Math.max(this.h,y+mx+.2)}

  parapet(x0,x1,z0,z1,y,h=.6){const st=this.st,o={sup:'wall',hp:WALLHP[st.m]||60,b:0};const run=(A,yaw,L)=>{const n=Math.ceil(L/2),c=Math.cos(yaw),s=Math.sin(yaw);for(let i=0;i<n;i++){const u=L*(i+.5)/n;this.add('box',st.m,st.c,L/n,h,T,A[0]+u*c,y+h/2,A[1]-u*s,{...o,...(yaw?{r:[0,yaw,0]}:{})})}this.add('box','concrete',st.cop||'#c4c0b4',L+.06,.07,T+.08,A[0]+L/2*c,y+h+.035,A[1]-L/2*s,{...(yaw?{r:[0,yaw,0]}:{}),sup:'trim',hp:40,nocol:1})};
    run([x0,z1-T/2],0,x1-x0);run([x1,z0+T/2],PI,x1-x0);run([x1-T/2,z1-T-.045],H2,z1-z0-2*T-.09);run([x0+T/2,z0+T+.045],-H2,z1-z0-2*T-.09);
    this.slab(x0+T,x1-T,z0+T,z1-T,null,(a,c,d,e)=>this.flat(st.rk||'roof_asphalt',st.rc||'#6a6a6c',null,null,a,c,d,e,y+.1,.1,{sup:'roof',in:0,hp:60}));this.h=Math.max(this.h,y+h)}

  steps(x,z,w,b,m='concrete',c='#b0aca2'){const n=Math.max(1,Math.round(b/.18)),rise=b/n,run=.3;for(let i=1;i<n;i++)this.bb(m,c,x-w/2,x+w/2,-.3,b-i*rise,z+(i-1)*run,z+i*run,{sup:'found',hp:1e9,b:.01,snd:'concrete'});
    const L=(n-1)*run+.3,sl=Math.atan2(b,L);this.solidRamps.push({p:[x,b/2-.05*Math.cos(sl),z+L/2-.05*Math.sin(sl)],s:[w,.1,Math.hypot(b,L)],r:[sl,0,0]});this.grow(x-w/2,x+w/2,z,z+L)}
  stoop(x,z,b,dp=1.1,w=1.6){this.bb('concrete','#b0aca2',x-w/2,x+w/2,-.5,b-.02,z,z+dp,{sup:'found',hp:1e9,b:.012,snd:'concrete'});this.steps(x,z+dp,w-.1,b-.02);
    // small hood over the door
    const t=this.st.t,rk=this.st.rk||'roof_asphalt';this.add('box',rk,this.st.rc||'#666',w+.2,.07,.95,x,b+2.62,z+.44,{r:[.3,0,0],sup:'trim',hp:25,nocol:1});for(const s of[-1,1]){this.add('box','painted_wood',t,.07,.07,.8,x+s*w*.42,b+2.28,z+.36,{r:[-.62,0,0],sup:'trim',hp:15,nocol:1});this.bb('painted_wood',t,x+s*w*.42-.035,x+s*w*.42+.035,b+1.95,b+2.62,z+.003,z+.06,{sup:'trim',hp:15,nocol:1})}
    this.porchLight(x+w*.42+.12,b+1.95,z)}
  porchLight(x,y,z){this.add('box','metal_painted','#1e1e1e',.12,.22,.12,x,y,z+.1,{hp:8,nocol:1,sup:'trim'});this.add('box','plastic','#ffe6bc',.09,.13,.135,x,y-.01,z+.1,{e:4,hp:5,nocol:1,snd:'glass',sup:'trim',b:.004});this.extLights.push({p:[x,y,z+.3],c:'#ffd9a4',i:9,r:9})}
  porch(x0,x1,z,b,dp,dx){const st=this.st,t=st.t,n=Math.max(2,Math.round((x1-x0)/2.4)),o={sup:'floor',hp:70};
    this.slab(x0,x1,z,z+dp,null,(a,c,d,e)=>this.flat('floor_wood','#8c8478',null,null,a,c,d,e,b-.02,.12,{in:0}));
    const N=Math.ceil((x1-x0)/2.4);for(let i=0;i<N;i++)this.bb('board_batten',t,x0+(x1-x0)*i/N,x0+(x1-x0)*(i+1)/N,-.5,b-.14,z+dp-.08,z+dp-.03,{sup:'found',hp:1e9,b:0});for(const x of[x0+.03,x1-.08])this.bb('board_batten',t,x,x+.05,-.5,b-.14,z,z+dp-.08,{sup:'found',hp:1e9,b:0});
    const zp=z+dp-.12,ph=2.42,xs=[];for(let i=0;i<=n;i++)xs.push(x0+.12+(x1-x0-.24)*i/n);
    // keep posts away from the steps
    for(let i=0;i<xs.length;i++)if(Math.abs(xs[i]-dx)<.8)xs[i]=dx+(xs[i]<dx?-.85:.85);
    for(const x of xs){if(st.taper){this.bb('stone','#8a8378',x-.22,x+.22,b-.02,b+.85,zp-.22,zp+.1,{sup:'wall',hp:150});this.add('cone','painted_wood',t,.32,ph-.85+.02,.32,x,b+.85+(ph-.87)/2,zp-.06,{sup:'wall',hp:50})}else if(st.m==='stucco')this.add('cyl','stucco',st.c,.3,ph,.3,x,b-.02+ph/2,zp-.04,{sup:'wall',hp:90});else if(st.m==='log')this.add('cyl','log',st.c,.22,ph,.22,x,b-.02+ph/2,zp-.04,{sup:'wall',hp:80});else this.bb('painted_wood',t,x-.07,x+.07,b-.02,b-.02+ph,zp-.07,zp+.07,{sup:'wall',hp:45})}
    this.bb('painted_wood',t,x0,x1,b+ph-.02,b+ph+.2,zp-.1,zp+.1,{sup:'wall',hp:60});
    // rails
    for(let i=0;i<xs.length-1;i++){const a=xs[i]+.07,c=xs[i+1]-.07;if((a+c)/2>dx-.9&&(a+c)/2<dx+.9)continue;this.bb('painted_wood',t,a,c,b+.86,b+.92,zp-.04,zp+.04,{sup:'trim',hp:20});this.bb('painted_wood',t,a,c,b+.08,b+.12,zp-.025,zp+.025,{sup:'trim',hp:15,nocol:1});const k=Math.floor((c-a)/.26);for(let j=1;j<k;j++){const x=a+(c-a)*j/k;this.bb('painted_wood',t,x-.018,x+.018,b+.12,b+.86,zp-.018,zp+.018,{sup:'trim',hp:8,nocol:1})}}
    for(const x of[x0+.12,x1-.12]){this.bb('painted_wood',t,x-.035,x+.035,b+.86,b+.92,z+.01,zp-.07,{sup:'trim',hp:20});for(let zz=z+.25;zz<zp-.15;zz+=.28)this.bb('painted_wood',t,x-.018,x+.018,b-.02,b+.86,zz-.018,zz+.018,{sup:'trim',hp:8,nocol:1})}
    // shed roof leaning on the wall
    this.roof('x',[[z-.0,.62],[z+dp,0]],x0,x1,b+ph+.2,.0,.25,st.rk,st.rc,{e0:-.005,e1:.3,noGable:1,noTrim:1});this.bb('painted_wood',t,x0-.25,x1+.25,b+ph+.06,b+ph+.2,z+dp+.3,z+dp+.33,{sup:'trim',hp:20,nocol:1});
    this.steps(dx,z+dp,1.5,b-.02);this.porchLight(dx+.85,b+1.95,z);this.grow(x0,x1,z,z+dp);
    if(this.r()<.7)place(this,F.bench(this.r,this.P,1.3),x0+1.1,b-.02,z+.3,0);if(this.r()<.8)place(this,F.plant(this.r,this.P),x1-.45,b-.02,z+.4,0);for(const p of this.pieces.slice(-14))if(p.grp)p.in=0}
  chimney(x,z,y0,y1,m,c){const w=.9,d=.6,n=Math.ceil((y1-y0)/1.2);for(let i=0;i<n;i++)this.bb(m,c,x-w/2,x+w/2,y0+(y1-y0)*i/n,y0+(y1-y0)*(i+1)/n,z-d/2,z+d/2,{sup:i||y0>0?'wall':'found',hp:y0<1&&!i?1e9:160,b:0});this.bb('concrete','#8a867c',x-w/2-.06,x+w/2+.06,y1,y1+.1,z-d/2-.06,z+d/2+.06,{sup:'trim',hp:60});this.add('cyl','roof_tile','#b06a4a',.22,.35,.22,x,y1+.27,z,{sup:'trim',hp:20});this.h=Math.max(this.h,y1+.4)}
  sign(txt,x,y,z,w,h,o={}){this.add('box','metal_painted',o.c||'#1e2a28',w,h,.16,x,y,z,{r:o.yaw?[0,o.yaw,0]:undefined,txt,tc:o.tc||'#ffe9c0',e:o.e??2.2,hp:40,sup:'trim',nocol:1,snd:'plastic'});this.extLights.push({p:[x+Math.sin(o.yaw||0)*.8,y-.2,z+Math.cos(o.yaw||0)*.8],c:o.lc||'#ffe2b8',i:o.i||10,r:9})}

  // ---- furnishing
  free(q,a,b,c,d,h){if(a<q.i0-.001||b>q.i1+.001||c<q.k0-.001||d>q.k1+.001)return false;for(const o of q.occ)if(a<o[1]-.004&&b>o[0]+.004&&c<o[3]-.004&&d>o[2]+.004)return false;return true}
  prep(q){if(q.pr)return q;q.pr=1;this.inner(q);for(const o of q.ops)if(o.door){const k=o.big?.3:.85,a=o.a-.06,b=o.b+.06;q.occ.push(o.s==='x0'?[q.i0,q.i0+k,a,b]:o.s==='x1'?[q.i1-k,q.i1,a,b]:o.s==='z0'?[a,b,q.k0,q.k0+k]:[a,b,q.k1-k,q.k1])}return q}
  winHit(q,s,a,b,lo,hi){return q.ops.some(o=>o.s===s&&!o.door&&o.v0!=null&&a<o.b+.05&&b>o.a-.05&&lo<o.v1&&hi>o.v0)}
  // put f with its back on a wall; returns true if it fitted
  along(q,f,o={}){this.prep(q);const r=this.r,sides=o.s?[].concat(o.s):['x0','x1','z0','z1'].sort(()=>r()-.5),gap=o.gap??.025,lo=f.wall?1.05:0,hi=f.wall?2.2:f.h;
    for(const s of sides){const al=s[0]==='z',a=al?q.i0:q.k0,b=al?q.i1:q.k1,len=b-a,w=f.w+.04;if(len<w)continue;const n=Math.max(1,Math.floor((len-w)/.12)),st=o.corner?0:o.mid?Math.floor(n/2):Math.floor(r()*n);
      for(let k=0;k<=n;k++){const j=o.mid?st+(k%2?1:-1)*Math.ceil(k/2):(st+k)%(n+1);if(j<0||j>n)continue;const p0=a+(len-w)*j/n,p1=p0+w,pm=(p0+p1)/2;
        if((hi>.95||f.wall)&&this.winHit(q,s,p0,p1,lo,hi))continue;
        const dd=f.wall?.05:f.d+gap,box=s==='x0'?[q.i0,q.i0+dd,p0,p1]:s==='x1'?[q.i1-dd,q.i1,p0,p1]:s==='z0'?[p0,p1,q.k0,q.k0+dd]:[p0,p1,q.k1-dd,q.k1];
        if(f.wall){if(q.ops.some(x=>x.s===s&&x.door&&p0<x.b+.12&&p1>x.a-.12)||(q.wl||[]).some(x=>x[0]===s&&p0<x[2]&&p1>x[1]))continue;if(q.occ.some(x=>x[4]===9&&box[0]<x[1]&&box[1]>x[0]&&box[2]<x[3]&&box[3]>x[2]))continue;if((q.tall||[]).some(x=>x[0]===s&&p0<x[2]&&p1>x[1]))continue}
        else{if(!this.free(q,...box))continue;if(o.clr){const c=o.clr,z=s==='x0'?[q.i0,q.i0+dd+c,p0,p1]:s==='x1'?[q.i1-dd-c,q.i1,p0,p1]:s==='z0'?[p0,p1,q.k0,q.k0+dd+c]:[p0,p1,q.k1-dd-c,q.k1];if(z[0]<q.i0||z[1]>q.i1||z[2]<q.k0||z[3]>q.k1||q.occ.some(x=>x[4]!==5&&z[0]<x[1]-.01&&z[1]>x[0]+.01&&z[2]<x[3]-.01&&z[3]>x[2]+.01&&x[5]!==1))continue;q.nz=z}}
        const off=(f.wall?f.d/2+.004:f.d/2+gap),yaw=s==='x0'?H2:s==='x1'?-H2:s==='z0'?0:PI,x=s==='x0'?q.i0+off:s==='x1'?q.i1-off:pm,z=s==='z0'?q.k0+off:s==='z1'?q.k1-off:pm;
        place(this,f,x,q.y0,z,yaw,q.i);if(f.wall)(q.wl=q.wl||[]).push([s,p0,p1]);else{(q.items=q.items||[]).push(box);q.occ.push([...box,0]);if(o.clr)q.occ.push([...q.nz,5]);if(f.h>1.2)(q.tall=q.tall||[]).push([s,p0,p1])}
        return{s,x,z,yaw,p0,p1}}}
    return null}
  center(q,f,x,z,yaw=0,o={}){this.prep(q);const sw=Math.abs(Math.sin(yaw))>.7,w=(sw?f.d:f.w)/2,d=(sw?f.w:f.d)/2,m=o.m??.02;if(!o.force&&!this.free(q,x-w-m,x+w+m,z-d-m,z+d+m))return null;place(this,f,x,q.y0,z,yaw,q.i);if(!f.flat){const box=[x-w,x+w,z-d,z+d];(q.items=q.items||[]).push(box);q.occ.push([...box,0])}return{x,z}}
  seek(q,f,yaw=0,o={}){this.prep(q);const cx=(q.i0+q.i1)/2,cz=(q.k0+q.k1)/2;let best=null,bd=1e9;const sw=Math.abs(Math.sin(yaw))>.7,w=(sw?f.d:f.w)/2+(o.m??.35),d=(sw?f.w:f.d)/2+(o.m??.35);for(let x=q.i0+w;x<=q.i1-w+.001;x+=.15)for(let z=q.k0+d;z<=q.k1-d+.001;z+=.15){const e=Math.hypot(x-cx,z-cz);if(e<bd&&this.free(q,x-w,x+w,z-d,z+d)){bd=e;best=[x,z]}}return best?this.center(q,f,best[0],best[1],yaw,{force:1}):null}
  lightOf(q,tube){const r=this.r,H=q.y1-q.y0,W=q.x1-q.x0,D=q.z1-q.z0;this.inner(q);const f=(tube?F.tube:F.ceil)(r,this.P,H);let n=1,m=1;if(tube){n=Math.max(1,Math.round(W/4.5));m=Math.max(1,Math.round(D/4.5))}
    const d=q.ops.find(o=>o.door&&!o.big)||{s:'z1',a:q.x0,b:q.x0+1};const al=d.s[0]==='z',e=d.b+.28<(al?q.i1:q.k1)-.1?d.b+.28:d.a-.28,sx=al?e:(d.s==='x0'?q.i0+.008:q.i1-.008),sz=al?(d.s==='z0'?q.k0+.008:q.k1-.008):e,sw=[sx,q.y0+1.2,sz];
    this.add('box','plastic','#e8e4d8',al?.075:.014,.115,al?.014:.075,...sw,{in:1,nocol:1,hp:5,b:.003,sup:'trim'});
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){let x=q.i0+(q.i1-q.i0)*(i+.5)/n,z=q.k0+(q.k1-q.k0)*(j+.5)/m;const h=q.occ.find(o=>o[4]===9&&x>o[0]-.3&&x<o[1]+.3&&z>o[2]-.2&&z<o[3]+.2);if(h){if(h[0]-q.i0>q.i1-h[1])x=(q.i0+h[0])/2;else x=(h[1]+q.i1)/2}const g=(tube?F.tube:F.ceil)(r,this.P,H);for(const l of g.lights)l.sw=undefined;place(this,g,x,q.y0,z,0,q.i);this.lights[this.lights.length-1].sw=sw}}

  // share of the free floor you can walk to from the doors; 0 when some door is cut off
  walkable(q,skip){const st=.1,R=.26,nx=Math.floor((q.i1-q.i0)/st)+1,nz=Math.floor((q.k1-q.k0)/st)+1,g=new Uint8Array(nx*nz);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=q.i0+i*st,z=q.k0+j*st;if(x<q.i0+R||x>q.i1-R||z<q.k0+R||z>q.k1-R)g[i+j*nx]=1}
    for(const o of q.occ){if(o[4]!==0&&!(o[4]===undefined&&o.solid)||o===skip)continue;for(let j=Math.max(0,Math.ceil((o[2]-R-q.k0)/st));j<=Math.min(nz-1,(o[3]+R-q.k0)/st);j++)for(let i=Math.max(0,Math.ceil((o[0]-R-q.i0)/st));i<=Math.min(nx-1,(o[1]+R-q.i0)/st);i++)g[i+j*nx]=1}
    let free=0;for(const v of g)if(!v)free++;const at=o=>{const m=(o.a+o.b)/2,x=o.s==='x0'?q.i0+R+.06:o.s==='x1'?q.i1-R-.06:m,z=o.s==='z0'?q.k0+R+.06:o.s==='z1'?q.k1-R-.06:m;return Math.round((x-q.i0)/st)+Math.round((z-q.k0)/st)*nx},ds=q.ops.filter(o=>o.door).map(at);if(!ds.length)return 1;if(g[ds[0]])return 0;
    const S=[ds[0]];g[ds[0]]=2;let n=0;while(S.length){const k=S.pop();n++;const i=k%nx;for(const[d,ok]of[[1,i<nx-1],[-1,i>0],[nx,1],[-nx,1]]){const c=k+d;if(ok&&c>=0&&c<g.length&&!g[c]){g[c]=2;S.push(c)}}}
    return ds.every(d=>g[d]===2)?n/free:0}
  // take furniture out until every door and most of the floor can be reached
  untangle(q){for(let t=0;t<6;t++){const w=this.walkable(q);if(w>.72)return;let best=null,bw=w+.02;for(const it of q.items||[]){const o=q.occ.find(o=>o[4]===0&&o[0]===it[0]&&o[2]===it[2]&&o[1]===it[1]);if(!o)continue;const v=this.walkable(q,o)-(it[1]-it[0])*(it[3]-it[2])*.04;if(v>bw){bw=v;best=[it,o]}}
      if(!best)for(const it of q.items||[]){const o=q.occ.find(o=>o[4]===0&&o[0]===it[0]&&o[2]===it[2]);if(o&&(!best||(it[1]-it[0])*(it[3]-it[2])<(best[0][1]-best[0][0])*(best[0][3]-best[0][2])))best=[it,o]}
      if(!best)return;const[b,o]=best;q.occ=q.occ.filter(x=>x!==o);q.items=q.items.filter(x=>x!==b);const gone=new Set(),seen=new Set();for(const p of this.pieces)if(p.grp&&!seen.has(p.grp)){seen.add(p.grp);if(p.p[1]>q.y0-.01&&p.p[1]<q.y0+1.3&&p.m!=='rug'&&p.m!=='carpet'&&p.p[0]>b[0]-.01&&p.p[0]<b[1]+.01&&p.p[2]>b[2]-.01&&p.p[2]<b[3]+.01)gone.add(p.grp)}
      this.pieces=this.pieces.filter(p=>!gone.has(p.grp));this.use=this.use.filter(p=>!gone.has(p.grp));this.lights=this.lights.filter(p=>!gone.has(p.grp))}}
  furnish(q){this.furnish1(q);this.untangle(q);this.lightOf(q,/garage|back|shop|cell|office/.test(q.k))}
  furnish1(q){const r=this.r,P=this.P,big=(q.x1-q.x0)*(q.z1-q.z0);this.prep(q);const A=(n,o,...a)=>this.along(q,F[n](r,P,...a),/bed|kid|study|dining/.test(q.k)&&!/lamp|plant|boxes|frame|clock/.test(n)?{clr:.52,...o}:o);
    const wallbits=n=>{for(let i=0;i<n;i++)A('frame')};
    switch(q.k){
      case'living':{const t=A('tv',{mid:1})||A('tv');if(t){const op={x0:'x1',x1:'x0',z0:'z1',z1:'z0'}[t.s];const al=t.s[0]==='z',dist=al?q.k1-q.k0:q.i1-q.i0;const f=F.sofa(r,P,big>18?2.1:1.7);let so=null;if(dist>4.6){const D=2.7,x=al?t.x:t.s==='x0'?q.i0+D+.4:q.i1-D-.4,z=al?(t.s==='z0'?q.k0+D+.4:q.k1-D-.4):t.z;so=this.center(q,f,x,z,t.yaw+PI)}if(!so)so=this.along(q,f,{s:op,mid:1})||this.along(q,f);
          if(so){const mx=(so.x+t.x)/2+(al?0:(so.x-t.x)*.08),mz=(so.z+t.z)/2+(al?(so.z-t.z)*.08:0);this.center(q,F.rug(r,P,2.3,1.6),mx,mz,al?0:H2,{force:1});this.center(q,F.coffee(r,P),mx,mz,al?0:H2,{m:0})}}
        else{this.along(q,F.sofa(r,P,1.7))}
        if(r()<.55&&!this.fp){this.fp=1;if(!A('fireplace'))this.fp=0}A('armchair');A('floorlamp',{corner:1});A('bookshelf');if(big>24&&r()<.4)A('piano');{const g=F.side(r,P);g.h=.8;const k=F.radio(r,P);for(const p of k.ps)p.p[1]+=.56;g.ps.push(...k.ps);g.use.push(...k.use.map(u=>({...u,p:[u.p[0],u.p[1]+.56,u.p[2]]})));this.along(q,g)}A('plant',{corner:1});wallbits(3);A('clock');break}
      case'kitchen':{// run of units along the best wall
        let best=null;for(const s of['z0','x0','x1','z1']){const al=s[0]==='z',a=al?q.i0:q.k0,b=al?q.i1:q.k1;let run=[[a,b]];for(const o of q.ops)if(o.s===s&&o.door)run=run.flatMap(([p,e])=>o.b+.1<=p||o.a-.1>=e?[[p,e]]:[[p,o.a-.1],[o.b+.1,e]]);for(const o of q.ops)if(o.door&&o.s!==s&&(al?o.s[0]==='x':o.s[0]==='z')){const near=(s[1]==='0')?((al?o.a:o.a)-(al?q.k0:q.i0)):((al?q.k1:q.i1)-o.b);if(near<.7){run=run.map(([p,e])=>o.s[1]==='0'?[Math.max(p,a+.95),e]:[p,Math.min(e,b-.95)])}}
          for(const[p,e]of run)if(!best||e-p>best.e-best.p+.3)best={s,p,e}}
        if(best){let u=best.p+.01;const L=best.e-best.p-.02,seq=['fridge','counter','sink','counter','stove','counter','counter','counter'],W={fridge:.74,counter:.6,sink:.8,stove:.63};let left=L;
          for(const n of seq){if(left<W[n]-.02)continue;const f=F[n](r,P);const al=best.s[0]==='z',c=u+W[n]/2,off=f.d/2+.012,yaw=best.s==='x0'?H2:best.s==='x1'?-H2:best.s==='z0'?0:PI,x=best.s==='x0'?q.i0+off:best.s==='x1'?q.i1-off:c,z=best.s==='z0'?q.k0+off:best.s==='z1'?q.k1-off:c;
            place(this,f,x,q.y0,z,yaw,q.i);q.occ.push(al?[u,u+W[n],best.s==='z0'?q.k0:q.k1-.7,best.s==='z0'?q.k0+.7:q.k1]:[best.s==='x0'?q.i0:q.i1-.7,best.s==='x0'?q.i0+.7:q.i1,u,u+W[n]]);q.occ[q.occ.length-1][4]=0;
            if(n==='fridge')(q.tall=q.tall||[]).push([best.s,u,u+W[n]]);else if(!this.winHit(q,best.s,u-.05,u+W[n]+.05,1.4,2.2)&&n!=='sink'){const up=F.upper(r,P,W[n]-.01),o2=up.d/2+.004;place(this,up,best.s==='x0'?q.i0+o2:best.s==='x1'?q.i1-o2:c,q.y0,best.s==='z0'?q.k0+o2:best.s==='z1'?q.k1-o2:c,yaw,q.i);(q.wl=q.wl||[]).push([best.s,u,u+W[n]])}
            u+=W[n]+.004;left-=W[n]+.004}}
        const f=big>11?F.table(r,P,1.2,.8):F.round(r,P,.85);let c=this.seek(q,f,0,{m:.62})||this.seek(q,f,0,{m:.4});if(c)this.chairs(q,c,f,big>13?4:2,'#ffffff');A('bin',{corner:1});A('clock');wallbits(1);break}
      case'dining':{const f=F.table(r,P,big>13?1.9:1.5,.95);const yaw=(q.x1-q.x0)>(q.z1-q.z0)?0:H2;const c=this.seek(q,f,yaw,{m:.6})||this.seek(q,f,yaw,{m:.35});if(c)this.chairs(q,c,f,4,0,yaw);A('hutch');A('cabinet');A('plant',{corner:1});wallbits(3);break}
      case'bed':{const f=F.bed(r,P,big>13?1.6:1.4),b=this.along(q,f,{mid:1,clr:.62})||this.along(q,f,{clr:.5})||this.along(q,f);if(b){const al=b.s[0]==='z';for(const s of[-1,1]){const g=F.night(r,P),o=f.w/2+.28,x=al?b.x+s*o:(b.s==='x0'?q.i0+.24:q.i1-.24),z=al?(b.s==='z0'?q.k0+.24:q.k1-.24):b.z+s*o;this.center(q,g,x,z,b.yaw,{m:0})}}
        A('wardrobe');A('dresser');this.along(q,F.mirror(r,P));if(big>14)A('armchair');A('floorlamp',{corner:1});wallbits(2);if(r()<.5)A('boxes',{corner:1});break}
      case'kid':{A('cot',{corner:1});A('toybox');A('night');A('bookshelf',{},.8,1.4);A('dresser');const c=F.rug(r,P,1.6,1.2);this.center(q,c,(q.i0+q.i1)/2,(q.k0+q.k1)/2,0,{force:1});A('desk');wallbits(2);break}
      case'bath':{if(q.n!=='washroom')A('bath',{corner:1});A('toilet');const v=A('vanity');if(v){const m=F.mirror(r,P,.55,.7),al=v.s[0]==='z',o=.024;if(!this.winHit(q,v.s,v.p0,v.p1,1.1,2)){place(this,m,v.s==='x0'?q.i0+o:v.s==='x1'?q.i1-o:v.x,q.y0,v.s==='z0'?q.k0+o:v.s==='z1'?q.k1-o:v.z,v.yaw,q.i);(q.wl=q.wl||[]).push([v.s,v.p0,v.p1])}}A('towel');this.seek(q,F.mat(r,P,.7,.45,'#8a9a9c'),0,{m:0});break}
      case'hall':{if(Math.min(q.x1-q.x0,q.z1-q.z0)>1.7){A('coatrack',{corner:1});A('cabinet');A('shoerack');A('mat',{corner:1})}wallbits(3);A('mirror');break}
      case'study':{const d=A('desk');if(d){const o=.72,x=d.x+Math.sin(d.yaw)*o,z=d.z+Math.cos(d.yaw)*o;this.center(q,F.officechair(r,P),x,z,d.yaw+PI+.3,{m:-.05})}A('bookshelf');A('armchair');A('filecab');A('floorlamp',{corner:1});wallbits(3);A('clock');break}
      case'sun':{A('armchair',{corner:1});A('armchair');A('side');A('plant',{corner:1});A('plant');this.center(q,F.rug(r,P,1.8,1.3),(q.i0+q.i1)/2,(q.k0+q.k1)/2,0,{force:1});wallbits(2);break}
      case'dress':{A('dresser');A('mirror');A('armchair',{corner:1});A('plant',{corner:1});wallbits(1);break}
      case'laundry':{A('washer',{corner:1});A('washer');A('metalshelf',{},1,1.7);A('bin');break}
      case'garage':{A('workbench',{s:['z0','x1','x0']});A('metalshelf',{s:['z0','x1','x0']});A('tyres',{corner:1});A('toolchest');A('mower');A('gascan',{corner:1});A('boxes');A('barrel',{corner:1});break}
      case'back':case'shop':{A('metalshelf');A('metalshelf');A('boxes');A('boxes',{corner:1});A('crate');A('bin');if(q.k==='shop'){A('workbench');A('toolchest');A('tyres',{corner:1});A('barrel',{corner:1})}if(q.k==='back'){A('desk');A('filecab')}break}
      case'office':{const d=A('desk');if(d){const o=.72;this.center(q,F.officechair(r,P),d.x+Math.sin(d.yaw)*o,d.z+Math.cos(d.yaw)*o,d.yaw+PI,{m:-.05})}A('filecab');A('filecab');A('board');A('chair');A('plant',{corner:1});A('clock');break}
      case'cell':{A('cot2',{corner:1});A('toilet');break}
    }}
  chairs(q,c,f,n,_,yaw=0){const r=this.r,P=this.P,w=f.w/2,d=f.d/2,L=n>=4?(f.w>1.3?[[-w*.48,d+.16,PI],[w*.48,d+.16,PI],[-w*.48,-d-.16,0],[w*.48,-d-.16,0]]:[[0,d+.16,PI],[0,-d-.16,0],[w+.16,0,-H2],[-w-.16,0,H2]]):[[0,d+.16,PI],[0,-d-.16,0]];const s=Math.sin(yaw),k=Math.cos(yaw);for(const[x,z,a]of L)this.center(q,F.chair(r,P),c.x+x*k+z*s,c.z-x*s+z*k,a+yaw+r()*.24-.12,{m:-.2});
    // things on the table
    const T=kit(1,1,.1);T.h=.1;const g=F.candles(r,P);if(r()<.6)place(this,g,c.x,q.y0+f.h,c.z,0,q.i);else{const b=kit(.3,.3,.2);b.n('tile_white','#c4ccd0',.26,.08,0,0,0,{r:[PI,0,0]});b.s('plastic','#c8402c',.08,.08,.08,.03,.05,.02,{nocol:1});b.s('plastic','#d8a02c',.08,.08,.08,-.04,.05,-.02,{nocol:1});place(this,b,c.x,q.y0+f.h,c.z,0,q.i)}
    for(const[x,z]of L.slice(0,2)){const p=kit(.25,.25,.05);p.y('tile_white','#e4e0d4',.23,.014,0,0,0,{nocol:1});p.b('metal_brushed','#ccc',.014,.005,.17,.15,0,0,{nocol:1});const m=f.w>1?.62:.5;place(this,p,c.x+(x*k+z*s)*m,q.y0+f.h,c.z+(-x*s+z*k)*m,yaw,q.i)}}

  done(){if(this.mir)mirrorB(this);for(const p of this.pieces){if(Math.max(...p.s)<.34)p.sm=1;
      // panels that are turned take texture coordinates along their own axes, so boards run on from one to the next
      if(p.r&&p.b===0&&(p.k==='box'||p.k==='wedge')){const[a,b,c]=p.r,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c),[x,y,z]=p.p,flat=Math.abs(sa)>.2,
        X=(cb*cc+sb*sa*sc)*x+ca*sc*y+(-sb*cc+cb*sa*sc)*z,Y=(-cb*sc+sb*sa*cc)*x+ca*cc*y+(sb*sc+cb*sa*cc)*z;p.uo=[+(X-x).toFixed(3),+(Y-y+(flat?60:0)).toFixed(3),0]}}this.w=this.w||this.ext.x1-this.ext.x0;const E=.02;this.rooms=this.R.map(q=>({n:q.n,k:q.k,min:[q.x0-E,q.y0-E,q.z0-E],max:[q.x1+E,q.y1+E,q.z1+E]}));
    // a third of the rooms are lit
    const by={};for(const l of this.lights)(by[l.room]=by[l.room]||[]).push(l);let any=0;for(const k in by){const ce=by[k].filter(l=>l.i>=16),la=by[k].filter(l=>l.i<16);const q=this.r();if(ce.length&&(this.openLate||q<.2)){ce.forEach(l=>l.on=1);any=1}else if(la.length&&q<.5){la[0].on=1;any=1}for(const l of la)if(l.fire||l.keep)l.on=q<.6||l.keep?1:0}
    for(const l of this.lights){for(const k in l)if(l[k]===undefined)delete l[k];l.sw=l.sw||l.p}
    const{r,P,R,st,_g,block,fp,...out}=this;delete out.pr;delete out.over;delete out.pal;delete out.mir;delete out.fw;return out}
}

// ---- house plans. Rooms are rectangles that tile the footprint; ext openings name the room and position.
const mir=(pl,on)=>{if(!on)return pl;const m=v=>-v;for(const f of pl.floors){for(const q of f.rooms)q.r=[m(q.r[1]),m(q.r[0]),q.r[2],q.r[3]];for(const d of f.doors)if(d.at!=null&&d.ax==='x')d.at=-d.at;for(const e of f.ext||[]){if(e.s[0]==='z')e.at=-e.at;else e.s=e.s==='x0'?'x1':'x0'}if(f.stair){f.stair.x=-(f.stair.x+f.stair.w);f.stair.open=-f.stair.open}}pl.front=-pl.front;return pl};
function planOne(W,D,r,v){const w=W/2,d=D/2,a=v?-.4:.5,h1=.55,h0=-.6;
  const rooms=[{n:'living',k:'living',r:[-w,a,h0,d]},{n:'kitchen',k:'kitchen',r:[-w,a,-d,h0]},{n:'hall',k:'hall',r:[a,w,h0,h1]},{n:'bedroom',k:'bed',r:[a,w,h1,d]},{n:'bath',k:'bath',r:[a,a+2.3,-d,h0]},{n:'bedroom 2',k:r()<.5?'kid':'bed',r:[a+2.3,w,-d,h0]}];
  const doors=[{a:'living',b:'kitchen',at:-w*.45,ax:'x',w:1.5,gap:1},{a:'living',b:'hall',at:.02,w:.95,gap:1},{a:'hall',b:'bedroom',at:a+1.6,ax:'x'},{a:'hall',b:'bath',at:a+1.1,ax:'x',w:.76},{a:'hall',b:'bedroom 2',at:w-1.1,ax:'x'}];
  return{front:a-1.2,floors:[{rooms,doors,ext:[{s:'z1',n:'living',at:a-1.2},{s:'z0',n:'kitchen',at:a-.8,glass:1}]}]}}
function planLong(W,D,r){const w=W/2,d=D/2,a=-w*.3,b=w*.32;
  const rooms=[{n:'kitchen',k:'kitchen',r:[-w,a,-d,.2]},{n:'dining',k:'dining',r:[-w,a,.2,d]},{n:'living',k:'living',r:[a,b,-d*.2,d]},{n:'study',k:'study',r:[a,b-1.2,-d,-d*.2]},{n:'hall',k:'hall',r:[b-1.2,b,-d,-d*.2]},{n:'bedroom',k:'bed',r:[b,w,.55,d]},{n:'bath',k:'bath',r:[b,w,-1.5,.55]},{n:'bedroom 2',k:'bed',r:[b,w,-d,-1.5]}];
  const doors=[{a:'kitchen',b:'dining',at:-w*.6,ax:'x',w:1.3,gap:1},{a:'dining',b:'living',at:d*.45,w:1.4,gap:1},{a:'living',b:'study',at:(a+b)/2-.7,ax:'x'},{a:'living',b:'hall',at:b-.6,ax:'x',w:.9,gap:1},{a:'living',b:'bedroom',at:1.3},{a:'living',b:'bath',at:-.2,w:.76},{a:'hall',b:'bedroom 2',at:-2.4}];
  return{front:a+1.3,floors:[{rooms,doors,ext:[{s:'z1',n:'living',at:a+1.3},{s:'z0',n:'kitchen',at:a-1.1,glass:1}]}]}}
function planTwo(W,D,r){const w=W/2,d=D/2,h0=-1.15,h1=1.25,sw=1,zb=d-T-1.5,zt=zb-3.6,zk=Math.min(zt-.1,-.4);
  const rs=n=>n===0?[{n:'living',k:'living',r:[-w,h0,-.3,d]},{n:'dining',k:'dining',r:[-w,h0,-d,-.3]},{n:'hall',k:'hall',r:[h0,h1,-d,d]},{n:'kitchen',k:'kitchen',r:[h1,w,-d,.6]},{n:'study',k:'study',r:[h1,w,.6,d]}]
    :[{n:'bedroom',k:'bed',r:[-w,h0,-.3,d]},{n:'bedroom 2',k:'kid',r:[-w,h0,-d,-.3]},{n:'landing',k:'hall',r:[h0,h1,-d,d]},{n:'bedroom 3',k:'bed',r:[h1,w,-d,.6]},{n:'bathroom',k:'bath',r:[h1,w,.6,d]}];
  return{front:.05,floors:[{rooms:rs(0),doors:[{a:'living',b:'hall',at:d*.62,w:1.3,gap:1},{a:'dining',b:'hall',at:-d*.6,w:.95,gap:1},{a:'living',b:'dining',at:-w*.62,ax:'x',w:1.3,gap:1},{a:'hall',b:'kitchen',at:-d+1.35},{a:'hall',b:'study',at:d-.95}],ext:[{s:'z1',n:'hall',at:-.05},{s:'z0',n:'kitchen',at:h1+.85,glass:1}],stair:{x:h1-TI/2-sw,w:sw,zb,open:-1}},
    {rooms:rs(1),doors:[{a:'bedroom',b:'landing',at:d*.5},{a:'bedroom 2',b:'landing',at:-d*.5},{a:'landing',b:'bedroom 3',at:-d+1},{a:'landing',b:'bathroom',at:d-.95,w:.8}],ext:[]}]}}
function planRow(W,D,r,fl){const w=W/2,d=D/2,x1=w-T,sw=1,zb=d-3.9,zm1=zb+.95,zm0=zb-4.35;
  const rs=n=>[{n:'front'+n,k:n?'bed':'living',r:[-w,w,zm1,d]},{n:'hall'+n,k:'hall',r:[-.55,w,zm0,zm1]},{n:'bath'+n,k:n?'bath':'study',r:[-w,-.55,zm0,zm1]},{n:'back'+n,k:n===0?'kitchen':n===1?'dining':'kid',r:[-w,w,-d,zm0]}];
  const floors=[];for(let i=0;i<fl;i++)floors.push({rooms:rs(i),doors:[{a:'front'+i,b:'hall'+i,at:.5,ax:'x',w:i?.86:1.1,gap:i?0:1},{a:'hall'+i,b:'bath'+i,at:zm0+.9},{a:'hall'+i,b:'back'+i,at:.5,ax:'x',w:i?.86:1,gap:i?0:1}],ext:i?[]:[{s:'z1',n:'front0',at:1.75},{s:'z0',n:'back0',at:-1.6,glass:1}],stair:i<fl-1?{x:x1-sw,w:sw,zb,open:-1}:null});
  return{front:1.75,floors}}

const mk=(spec,kind,name,st)=>{if(spec.pal){st.c='@wall';st.t='@trim';st.rc='@roof';if(st.d)st.d='@door';if(st.shut)st.shut='@accent'}const b=new B(spec.id||kind,name,kind,spec.rng||Math.random,st);b.mir=spec.mirror;b.pal=spec.pal||{wall:'#fff',trim:'#fff',door:'#fff',roof:'#fff',accent:'#fff'};return b};
// Turns a finished building into its mirror image across x = 0.
function mirrorB(b){const X=p=>{p[0]=-p[0]},R=r=>[r[0],-r[1],-r[2]];
  for(const p of b.pieces){p.p=[-p.p[0],p.p[1],p.p[2]];const r=p.r||[0,0,0];if(p.k==='wedge'){if(p.mi){p.s=[p.s[1],p.s[0],p.s[2]];p.r=[r[0],-r[1],H2-r[2]]}else p.r=[-r[0],PI-r[1],r[2]]}else if(p.r)p.r=R(r)}
  for(const d of b.doors){d.p=[-d.p[0],d.p[1],d.p[2]];d.yaw=PI-d.yaw;d.swing=-d.swing}
  for(const l of b.lights){l.p=[-l.p[0],l.p[1],l.p[2]];if(l.sw)l.sw=[-l.sw[0],l.sw[1],l.sw[2]]}for(const k of['use','extLights'])for(const u of b[k])u.p=[-u.p[0],u.p[1],u.p[2]];
  for(const s of b.solidRamps){s.p=[-s.p[0],s.p[1],s.p[2]];if(s.r)s.r=R(s.r)}for(const q of b.stairs){const a=q.min[0];q.min=[-q.max[0],q.min[1],q.min[2]];q.max=[-a,q.max[1],q.max[2]]}
  for(const q of b.R){const a=q.x0;q.x0=-q.x1;q.x1=-a}const e=b.ext,a=e.x0;e.x0=-e.x1;e.x1=-a;b.front=-b.front;if(b.gar){b.gar.x=-b.gar.x;b.gar.side={x0:'x1',x1:'x0'}[b.gar.side]||b.gar.side}return b}

// ---- massing: roofs with real hips, valleys and dormers, wings, bays, porches
const TH=.14,sub=(R,cuts)=>{for(const[a,b]of cuts||[])R=R.flatMap(([p,q])=>b<=p||a>=q?[[p,q]]:[[p,a],[b,q]].filter(r=>r[1]-r[0]>.02));return R};
Object.assign(B.prototype,{
  // One roof plane. It faces `yaw`; (ox,oz) is the middle of its wall line, a runs along local x and u inward up the slope.
  // l and r are [at u=0, change per metre of u]; e is the overhang; cuts are ranges of a without overhang.
  plane(yaw,ox,oz,y,tan,l,r,u1,e,rm,rc,o={}){
    const c=Math.cos(yaw),s=Math.sin(yaw),t=Math.atan(tan),ct=Math.cos(t),st=Math.sin(t),lift=(o.th||TH)/ct,th=o.th||TH,al=-(H2-t),sup=o.sup||'roof',
      put=(k,a,ua,ub,w,rot)=>{const u=(ua+ub)/2,d=th/2;this.add(k,rm,rc,w,(ub-ua)/ct,th,ox+a*c-u*s+d*-st*s,y+u*tan+lift-d*ct,oz-a*s-u*c+d*-st*c,{r:rot,b:0,sup,hp:55,...(o.in?{mi:o.in[0],ci:o.in[1]}:{})})},
      A=u=>l[0]+l[1]*u,Z=u=>r[0]+r[1]*u;
    const strip=(ua,ub,segs)=>{const la=A(ua),lb=A(ub),ra=Z(ua),rb=Z(ub),x0=Math.max(la,lb),x1=Math.min(ra,rb);
      for(const[p,q]of sub([[x0,x1]],segs)){const n=Math.max(1,Math.round((q-p)/2.05));for(let i=0;i<n;i++)put('box',p+(q-p)*(i+.5)/n,ua,ub,(q-p)/n,[al,yaw,0])}
      if(lb-la>.01)put('wedge',(la+lb)/2,ua,ub,lb-la,[al+PI,yaw,PI]);else if(la-lb>.01)put('wedge',(la+lb)/2,ua,ub,la-lb,[al,yaw,PI]);
      if(ra-rb>.01)put('wedge',(ra+rb)/2,ua,ub,ra-rb,[al,yaw,0]);else if(rb-ra>.01)put('wedge',(ra+rb)/2,ua,ub,rb-ra,[al+PI,yaw,0])};
    if(e>.01)strip(-e,0,o.cuts);const n=Math.max(1,Math.round(u1/ct/1.75));for(let i=0;i<n;i++)strip(u1*i/n,u1*(i+1)/n);
    if(e>.01&&!o.bare){ // fascia, soffit, frieze, gutter, downspouts
      const yE=y-e*tan+lift,tc='@trim',P=(a,u)=>[ox+a*c-u*s,oz-a*s-u*c],ry=yaw?{r:[0,yaw,0]}:{},bd=(m,cc,w,h,d,a,yy,u,ex)=>{const[X,Z2]=P(a,u);return this.add('box',m,cc,w,h,d,X,yy,Z2,{...ry,sup:'trim',hp:20,nocol:1,...ex})};
      for(const[p,q]of sub([[A(-e),Z(-e)]],o.cuts)){const m=(p+q)/2,w=q-p,fh=o.fh||.2;
        bd('painted_wood',tc,w+.03,fh,.03,m,yE-.012-fh/2,-e-.015);if(!o.open){bd('painted_wood',tc,w,.018,e-.002,m,yE-fh-.004,-e/2)}
        else{const k=Math.round(w/.62);for(let i=0;i<=k;i++){const[X,Z2]=P(p+.05+(w-.1)*i/k,-e/2),L2=e/ct;this.add('box','painted_wood',tc,.05,L2,.12,X,yE+e/2*tan-lift-.05,Z2,{r:[al,yaw,0],sup:'trim',hp:12,nocol:1,b:.004})}}
        const f0=Math.max(p,A(0)),f1=Math.min(q,Z(0));if(!o.noFrieze&&f1-f0>.1)bd('painted_wood',tc,f1-f0,.22,.03,(f0+f1)/2,yE-fh-.125,-.0165);
        if(o.gutter&&w>1){const gy=yE-.075;bd('metal_painted',o.gc||'#eeece6',w+.02,.1,.1,m,gy,-e-.083,{b:.03,snd:'metal'});
          if(o.ds)for(const k of o.ds){const a=k<0?p+.16:q-.16;if(k<0&&Math.abs(p-A(-e))>.02||k>0&&Math.abs(q-Z(-e))>.02)continue;const aw=k<0?Math.max(a,A(0)+.17):Math.min(a,Z(0)-.17),gh=gy-.05;
            const[X,Z2]=P(aw,-(e+.083+.06)/2),L2=Math.hypot(e+.02,.32);this.add('box','metal_painted',o.gc||'#eeece6',.07,.05,L2,X,gh-.18,Z2,{r:[Math.atan2(.32,e+.02),yaw,0],sup:'trim',hp:10,nocol:1,b:.012,snd:'metal'});
            const y0=o.dy??.12;bd('metal_painted',o.gc||'#eeece6',.075,gh-.32-y0,.055,aw,(gh-.32+y0)/2,-.062,{b:.012,snd:'metal'});bd('metal_painted',o.gc||'#eeece6',.075,.05,.3,aw,y0,-.18,{b:.012,snd:'metal'})}}}}
  },
  // Triangular or stepped wall under a roof. pts [[a,h]...] across the wall; yaw is the way it faces; (ox,oz) its middle on the outer face.
  gableWall(yaw,ox,oz,y,pts,m,c,o={}){const cs=Math.cos(yaw),s=Math.sin(yaw),ex={sup:o.sup||'wall',hp:WALLHP[m]||60,b:0},put=(k,a,w,h,yy,rot)=>this.add(k,m,c,w,h,T,ox+a*cs-T/2*s,yy,oz-a*s-T/2*cs,{r:[0,yaw+rot,0],...ex,...(o.in&&!rot?{mi:o.in[0],ci:o.in[1]}:{})});
    for(let i=0;i<pts.length-1;i++){const[a0,h0]=pts[i],[a1,h1]=pts[i+1],n=Math.max(1,Math.ceil((a1-a0)/1.8-.05));for(let j=0;j<n;j++){const p=a0+(a1-a0)*j/n,q=a0+(a1-a0)*(j+1)/n,g=h0+(h1-h0)*j/n,k=h0+(h1-h0)*(j+1)/n,lo=Math.min(g,k),hi=Math.max(g,k);
      if(lo>.01){const nh=Math.max(1,Math.ceil(lo/2.2));for(let b=0;b<nh;b++)put('box',(p+q)/2,q-p,lo/nh,y+lo*(b+.5)/nh,0)}if(hi-lo>.01)put('wedge',(p+q)/2,q-p,hi-lo,y+(lo+hi)/2,k>g?PI:0)}}},
  // Whole roof over a rectangle. o:{type,ax,p,e,ro,x0..z1,y,cuts:{side:[[a,b]]},into:{side:metres},gm,gc,vent}
  roofOf(o){const{x0,x1,z0,z1,y}=o,W=x1-x0,D=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,rm=o.rk||this.st.rk,rc='@roof',e=o.e??.4,p=o.p,into=o.into||{},cuts=o.cuts||{},gm=o.gm||[this.st.m,this.st.c],
      sd={z1:[0,cx,z1,W],z0:[PI,cx,z0,W],x1:[H2,x1,cz,D],x0:[-H2,x0,cz,D]},cu=k=>(cuts[k]||[]).map(([a,b])=>{const[yw,ox,oz]=sd[k],f=v=>k[0]==='z'?(v-ox)*Math.cos(yw):-(v-oz)*Math.sin(yw),A=f(a),C=f(b);return[Math.min(A,C),Math.max(A,C)]}),
      G={gutter:o.gutter??1,ds:o.ds||[1],open:o.open,bare:o.bare,fh:o.fh,noFrieze:o.noFrieze,dy:o.dy,in:o.in,th:o.th},lift=(o.th||TH)*Math.sqrt(1+p*p);let top=0;
    const cap=(a,b,w=.26)=>{const d=[0,1,2].map(i=>b[i]-a[i]),Ln=Math.hypot(...d);this.add('box',rm,rc,w,.045,Ln+.03,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,{r:[-Math.asin(d[1]/Ln),Math.atan2(d[0],d[2]),0],sup:'trim',hp:25,nocol:1,b:.02})};
    if(o.type==='hip'){const h=Math.min(W,D)/2;for(const k in sd){const[yw,ox,oz,len]=sd[k];this.plane(yw,ox,oz,y,p,[-len/2,1],[len/2,-1],h,e,rm,rc,{...G,cuts:cu(k),ds:k==='z1'?[1]:k==='z0'?[1]:[]})}
      const yr=y+h*p+lift-.004,rx=W/2-h,rz=D/2-h;top=h*p;if(rx+rz>.05)cap([cx-rx,yr,cz-rz],[cx+rx,yr,cz+rz],.3);for(const a of[-1,1])for(const b of[-1,1])cap([cx+a*(W/2+e),y-e*p+lift+.002,cz+b*(D/2+e)],[cx+a*rx,yr,cz+b*rz],.2);
      this.h=Math.max(this.h,yr);return{top:y+top}}
    if(o.type==='shed'){const hi=o.hi||'z1',lo={z1:'z0',z0:'z1',x1:'x0',x0:'x1'}[hi],[yw,ox,oz,len]=sd[lo],dp=hi[0]==='z'?D:W,ro=o.ro??.35,sL=lo[0]==='z'?['x0','x1']:['z0','z1'];
      this.plane(yw,ox,oz,y,p,[-len/2-ro,0],[len/2+ro,0],dp+(o.over??.7),e,rm,rc,{...G,cuts:cu(lo)});const[hy,hx,hz]=sd[hi];
      if(!o.noWall){const n=Math.ceil(len/1.9),win=o.cler&&dp*p>.9,tw=y+dp*p,cs=Math.cos(hy),s=Math.sin(hy);for(let i=0;i<n;i++){const a=-len/2+len*(i+.5)/n,X=hx+a*cs-T/2*s,Z=hz-a*s-T/2*cs,r=[0,hy,0],w=len/n,hh=dp*p;if(win&&i>0&&i<n-1){this.add('box',gm[0],gm[1],w,.2,T,X,y+.1,Z,{r,b:0,sup:'wall',hp:60});this.add('box',gm[0],gm[1],w,.16,T,X,tw-.08,Z,{r,b:0,sup:'wall',hp:60});const q=this.add('box','plastic','#26323a',w,hh-.36,.04,X+s*.02,y+.2+(hh-.36)/2,Z+cs*.02,{r,b:0,sup:'wall',hp:6,snd:'glass'});this.add('box','painted_wood','@trim',.07,hh-.36,.08,X-w/2*cs+s*.04,y+.2+(hh-.36)/2,Z+w/2*s+cs*.04,{r,sup:'trim',nocol:1,hp:15})}
        else this.add('box',gm[0],gm[1],w,hh,T,X,y+hh/2,Z,{r,b:0,sup:'wall',hp:60})}
        this.add('box','painted_wood','@trim',len+2*ro+.03,.22,.03,hx+s*((o.over??.7)+.015),tw+(o.over??.7)*p+lift-.12,hz+cs*((o.over??.7)+.015),{r:[0,hy,0],sup:'trim',hp:20,nocol:1});this.add('box','painted_wood','@trim',len+2*ro,(o.over??.7)*Math.sqrt(1+p*p),.02,hx+s*(o.over??.7)/2,tw+(o.over??.7)/2*p-.013,hz+cs*(o.over??.7)/2,{r:[-(H2-Math.atan(p)),yw,0],sup:'trim',hp:15,nocol:1})}
      for(const k of sL){const[gy,gx,gz,gl]=sd[k],hiR=(k==='x1'&&hi==='z0')||(k==='x0'&&hi==='z1')||(k==='z1'&&hi==='x1')||(k==='z0'&&hi==='x0');if(!o.noWall)this.gableWall(gy,gx,gz,y,hiR?[[-gl/2,0],[gl/2,gl*p]]:[[-gl/2,gl*p],[gl/2,0]],gm[0],gm[1],{in:o.in});this.rake(k,sd,ro,lo,p,dp,e,o.over??.7,y,lift,o)}
      top=dp*p;this.h=Math.max(this.h,y+top+.3);return{top:y+top}}
    // gable and gambrel
    const ax=o.ax||'x',ends=ax==='x'?['x0','x1']:['z0','z1'],sides=ax==='x'?['z1','z0']:['x1','x0'],half=(ax==='x'?D:W)/2,ro=o.ro??.35,len=ax==='x'?W:D,gb=o.type==='gambrel',a1=half*.38,t1=o.t1||1.7,h1=a1*t1,t2=o.t2||.45;
    const E=k=>into[k]!=null?into[k]:ro;
    for(const k of sides){const[yw,ox,oz]=sd[k],lo=k==='z1'?-E('x0'):k==='z0'?-E('x1'):k==='x1'?-E('z1'):-E('z0'),hi=k==='z1'?E('x1'):k==='z0'?E('x0'):k==='x1'?E('z0'):E('z1'),L0=-len/2+lo,L1=len/2+hi,cc=cu(k);
      // no overhang or gutter on the part that runs inside the main roof
      const f=k==='z1'?['x0','x1']:k==='z0'?['x1','x0']:k==='x1'?['z1','z0']:['z0','z1'];if(into[f[0]]!=null)cc.push([L0-.1,-len/2-(o.lap||0)]);if(into[f[1]]!=null)cc.push([len/2+(o.lap||0),L1+.1]);
      if(gb){this.plane(yw,ox,oz,y,t1,[L0,0],[L1,0],a1,Math.min(e,.28),rm,rc,{...G,cuts:cc});this.plane(yw,ox-a1*Math.sin(yw),oz-a1*Math.cos(yw),y+h1,t2,[L0,0],[L1,0],half-a1,.06,rm,rc,{bare:1,in:o.in})}
      else this.plane(yw,ox,oz,y,p,[L0,0],[L1,0],half,e,rm,rc,{...G,cuts:cc,ds:o.ds||(k===sides[0]?[1]:[1])})}
    const H=gb?h1+(half-a1)*t2:half*p,lf=gb?TH*Math.sqrt(1+t2*t2):lift;top=H;const yr=y+H+lf-.004;
    {const a=ax==='x'?[x0-E('x0'),yr,cz]:[cx,yr,z0-E('z0')],b=ax==='x'?[x1+E('x1'),yr,cz]:[cx,yr,z1+E('z1')];if(!o.noCap)cap(a,b,.3)}
    for(const k of ends){if(into[k]!=null)continue;const[gy,gx,gz]=sd[k];if(!o.noWall)this.gableWall(gy,gx,gz,y,gb?[[-half,0],[-half+a1,h1],[0,H],[half-a1,h1],[half,0]]:[[-half,0],[0,H],[half,0]],gm[0],gm[1],{sup:o.gsup,in:o.in});
      if(gb){for(const s2 of sides){this.rake(k,sd,ro,s2,t1,a1,Math.min(e,.28),0,y,TH*Math.sqrt(1+t1*t1),o);this.rake(k,sd,ro,s2,t2,half-a1,.06,0,y+h1,TH*Math.sqrt(1+t2*t2),o,a1)}}else for(const s2 of sides)this.rake(k,sd,ro,s2,p,half,e,0,y,lift,o);
      const cs=Math.cos(gy),s=Math.sin(gy),T2=(a,yy,w,h,d,m,c,n,ex={})=>this.add(ex.k||'box',m,c,w,h,d,gx+a*cs+n*s,yy,gz-a*s+n*cs,{r:[0,gy,0],sup:'trim',hp:15,nocol:1,b:.004,...ex}),q=o.vent;
      if(q==='win'&&H>1.9){const w=.8,h=Math.min(1.15,H*.36),yy=y+H*.36;T2(0,yy,w,h,.02,'plastic','#2a3840',.012,{snd:'glass',hp:5});for(const j of[-1,1])T2(j*(w/2+.045),yy,.1,h+.04,.05,'painted_wood','@trim',.018);T2(0,yy+h/2+.06,w+.24,.12,.055,'painted_wood','@trim',.02);T2(0,yy-h/2-.03,w+.26,.05,.09,'painted_wood','@trim',.03);T2(0,yy,.03,h,.04,'painted_wood','@trim',.018);T2(0,yy,w,.045,.044,'painted_wood','@trim',.018)}
      else if(q==='louver'&&H>1.3){const w=.6,h=.55,yy=y+H*.55;for(const j of[-1,1])T2(j*(w/2+.03),yy,.07,h+.12,.05,'painted_wood','@trim',.02);for(const j of[-1,1])T2(0,yy+j*(h/2+.03),w,.07,.05,'painted_wood','@trim',.02);for(let i=0;i<6;i++)T2(0,yy-h/2+.05+i*h/6,w,.012,.09,'painted_wood','@trim',.012,{r:[.7,gy,0]});T2(0,yy,w,h,.01,'plastic','#1c1e20',.004)}
      else if(q==='round'&&H>1.7){const yy=y+H*.5;T2(0,yy,.8,.05,.8,'painted_wood','@trim',.02,{k:'cyl',r:[H2,gy,0]});T2(0,yy,.6,.06,.6,'plastic','#2a3840',.022,{k:'cyl',r:[H2,gy,0],snd:'glass',hp:5});T2(0,yy,.03,.6,.02,'painted_wood','@trim',.05);T2(0,yy,.6,.03,.02,'painted_wood','@trim',.05)}
      if(o.ret&&!gb)for(const j of[-1,1])T2(j*(half+e/2-.32),y-e*p+lift-.13,e+.62,.2,ro+.03,'painted_wood','@trim',(ro+.03)/2);
      if(o.brk)for(const f of[0,-1,1]){const a=f*(half+e-.25),yy=y+(f?-(e-.25)*p:H)-.1;T2(a,yy-.03,.1,.13,ro+.02,'painted_wood','@trim',ro/2+.02);T2(a,yy-.32,.09,.55,.09,'painted_wood','@trim',.045);T2(a,yy-.3,.08,.08,.62,'painted_wood','@trim',ro*.42+.03,{r:[-.8,gy,0]})}
      if(o.timber){const m='wood_worn',c='@accent';T2(0,y+.02,2*half,.2,.05,m,c,.03);const n=Math.round(half/1.1);for(let i=-n+1;i<n;i++){const a=i*half/n,h=(half-Math.abs(a))*p-.1;if(h>.4)T2(a,y+.1+h/2,.15,h,.045,m,c,.026)}if(H>2.4)T2(0,y+H*.45,half*1.02,.15,.047,m,c,.027)}}
    this.h=Math.max(this.h,yr+.05);return{top:y+top}},
  // boards along the sloping edge of a gable end k, on the side of plane s2
  rake(k,sd,ro,s2,p,run,e,over,y,lift,o,inn=0){if(ro<.02)return;const[yw,ox,oz,len]=sd[s2],t=Math.atan(p),ct=Math.cos(t),st=Math.sin(t),c=Math.cos(yw),s=Math.sin(yw),[gy]=sd[k],sg=Math.sign(Math.sin(gy)*c-Math.cos(gy)*s),L2=(run+e+over)/ct,um=(run+over-e)/2+inn*1;
    const put=(a,dn,w,d,m)=>{const u=um,yy=y+(u-inn)*p+lift;this.add('box',m,'@trim',w,L2,d,ox+a*c-u*s+dn*st*s,yy+dn*ct,oz-a*s-u*c+dn*st*c,{r:[-(H2-t),yw,0],sup:'trim',hp:20,nocol:1})};
    put(sg*(len/2+ro+.015),-.105,.032,.23,'painted_wood');if(ro>.1)put(sg*(len/2+ro/2),-TH-.012,ro-.004,.02,'painted_wood')},
  // gabled or shed dormer standing on a roof plane that faces yaw; a = place along it
  dormer(yaw,ox,oz,y,tan,a,o={}){const w=o.w||1.5,sb=o.sb??.5,lift=TH*Math.sqrt(1+tan*tan),hs=sb*tan+lift,hw=o.h||1.3,hd=hs+hw,c=Math.cos(yaw),s=Math.sin(yaw),m=o.m||[this.st.m,this.st.c],
      P=(q,u)=>[ox+(a+q)*c-u*s,oz-(a+q)*s-u*c],ad=(k,mm,cc,sx,sy,sz,q,yy,u,ex={})=>{const[X,Z]=P(q,u);return this.add(k,mm,cc,sx,sy,sz,X,y+yy,Z,{r:[0,yaw,0],b:0,sup:'roof',hp:45,...ex})},tr={sup:'trim',hp:12,nocol:1,b:.004};
    const back=hd/tan,ww=o.ww||Math.min(.9,w-.5),wh=hw-.32;ad('box',m[0],m[1],w,hs+.3,T,0,hs/2-.1,sb+T/2);ad('box',m[0],m[1],w,.14,T,0,hd-.07,sb+T/2);ad('box',m[0],m[1],w,.04,T,0,hs+.07+.0,sb+T/2);for(const k of[-1,1])ad('box',m[0],m[1],(w-ww)/2,hw-.14,T,k*(w+ww)/4,hs+(hw-.14)/2,sb+T/2);
    for(const k of[-1,1]){const L2=back-sb-T;ad('box',m[0],m[1],.12,hw+.3,L2,k*(w/2-.06),hd-(hw+.3)/2,sb+T+L2/2)}
    const wy=hs+.09+(wh)/2;ad('box','plastic','#26343c',ww,wh+.04,.03,0,wy,sb+.09,{snd:'glass',hp:5,sup:'trim',nocol:1});const n=o.n||1;for(let i=1;i<n;i++)ad('box','painted_wood','@trim',.08,wh,.09,-ww/2+ww*i/n,wy,sb+.03,tr);if(!o.plain)for(let i=0;i<n;i++)ad('box','painted_wood','@trim',.022,wh,.03,-ww/2+ww*(i+.5)/n,wy,sb+.065,tr);
    ad('box','painted_wood','@trim',ww,.045,.04,0,wy,sb+.06,tr);for(const k of[-1,1])ad('box','painted_wood','@trim',.1,wh+.08,.06,k*(ww/2+.04),wy,sb-.005,tr);ad('box','painted_wood','@trim',ww+.2,.1,.065,0,wy+wh/2+.07,sb-.006,tr);ad('box','painted_wood','@trim',ww+.24,.05,.1,0,wy-wh/2-.02,sb-.02,tr);
    for(const k of[-1,1])ad('box','painted_wood','@trim',.09,hw,.03,k*(w/2-.03),hs+hw/2,sb-.014,tr);
    const V={0:'z1'}[0];const[X,Z]=P(0,sb),rise=o.shed?0:(w/2)*(o.p||Math.min(1,tan*1.15)),g=o.p||Math.min(1,tan*1.15);
    if(o.shed){const ps=o.p||.22,d2=(hd)/(tan-ps)-sb;this.plane(yaw,X,Z,y+hd,ps,[-w/2-.15,0],[w/2+.15,0],d2,.28,o.rk||this.st.rk,'@roof',{fh:.14,noFrieze:1,th:.1})}
    else{const inn=(rise+.12)/tan+hd/tan-sb-(-0),sw=Math.abs(s)>.5;const L2=hd/tan-sb;const box=sw?{x0:s>0?X-L2:X,x1:s>0?X:X+L2,z0:Z-w/2,z1:Z+w/2}:{x0:X-w/2,x1:X+w/2,z0:c>0?Z-L2:Z,z1:c>0?Z:Z+L2},bk=sw?(s>0?'x0':'x1'):(c>0?'z0':'z1');
      this.roofOf({...box,y:y+hd,type:'gable',ax:sw?'x':'z',p:g,e:.14,ro:.16,into:{[bk]:rise/tan},gm:m,gutter:0,noFrieze:1,fh:.12,gsup:'roof',th:.09,lap:0,noCap:1,rk:o.rk})}},
  // square or canted bay on a wall facing yaw, open to the room behind it
  bay(v,side,at,w,dp,fls,o={}){const st=this.st,yaw=side==='z1'?0:side==='x1'?H2:side==='x0'?-H2:PI,W0=side==='z1'?v.z1:side==='x1'?v.x1:side==='x0'?v.x0:v.z0,c=Math.cos(yaw),s=Math.sin(yaw),O=side[0]==='z'?[at,W0]:[W0,at],P=(a,n)=>[O[0]+a*c+n*s,O[1]-a*s+n*c],k=o.canted?dp*.85:0,m=o.m||[st.m,st.c],b=v.b,F0=v.F,tw=.14;
    const win=(L2,n)=>{const ws=WIN[o.win||st.win]||WIN.grid,ww=Math.min(ws.w,L2-.42),out=[];for(let i=0;i<n;i++){const u=L2*(i+.5)/n;out.push({type:'win',u0:u-ww/2,u1:u+ww/2,v0:.62,v1:Math.min(2.25,.62+ws.h),c:ww<.6?1:ws.c,r:ws.r,sash:st.sash})}return ww>.3?out:[]};
    for(let f=0;f<fls;f++){const y0=b+f*F0,q=this.R.find(q=>q.fl===f&&this.sideAt(q,side,at)),wm=q?q.wm:['plaster','#e8e2d4'],inn=()=>wm,Hh=F0;
      const seg=(a0,n0,a1,n1,n)=>{const L2=Math.hypot(a1-a0,n1-n0),yw=yaw-Math.atan2(n1-n0,a1-a0),nx=Math.sin(yw),nz=Math.cos(yw),[X,Z]=P(a0,n0);this.wall([X-nx*tw/2,Z-nz*tw/2],yw,L2,y0,Hh,tw,win(L2,n),m,inn,{pw:1.3})};
      seg(-w/2,0,-w/2+k,dp,o.canted?1:0);seg(-w/2+k,dp,w/2-k,dp,o.n||(w-2*k>1.9?2:1));seg(w/2-k,dp,w/2,0,o.canted?1:0);
      for(const[a,n]of[[-w/2+k,dp],[w/2-k,dp]]){const[X,Z]=P(a,n);this.add('cyl','painted_wood','@trim',.17,Hh,.17,X-(s*.05),y0+Hh/2,Z-c*.05,{sup:'trim',hp:20,nocol:1})}
      const fm=q?q.fm:['floor_wood','#c09a6c'],y1=y0+Hh,wk=k*(1-tw/dp),d2=dp-tw,flr=(m1,c1,m2,c2,top,th,ex)=>{const[X,Z]=P(0,d2/2-.05);this.add('box',m1,c1,w-2*k-2*(k?0:tw)-.0,d2+.1,th,X,top-th/2,Z,{r:[-H2,yaw,0],b:0,sup:'floor',hp:90,in:1,...(m2?{mi:m2,ci:c2}:{}),...ex});if(k)for(const e of[-1,1]){const[A,C]=P(e*(w/2-k+(k-.12)/2),d2/2);this.add('wedge',m1,c1,k-.12,d2,th,A,top-th/2,C,{r:e>0?[H2,yaw,0]:[H2-PI,yaw,PI],b:0,sup:'floor',hp:70,in:1})}};
      flr(fm[0],fm[1],f?'ceiling':'concrete',f?'#f0ece2':'#888',y0,SL-.02,{});if(f===fls-1)flr('ceiling','#f0ece2','ceiling','#f0ece2',y1,.12,{sup:'roof'});
      if(f===0){const[X,Z]=P(0,dp/2-.04);this.add('box',/brick|stone/.test(m[0])?m[0]:'concrete',/brick|stone/.test(m[0])?m[1]:'#b4b0a6',w-2*k,b+.55,dp-.1,X,b/2-.28,Z,{r:[0,yaw,0],sup:'found',hp:1e9,b:0,snd:'concrete'});if(k)for(const e of[-1,1]){const[A,C]=P(e*(w/2-k/2-.03),dp/2-.05);this.add('wedge','concrete','#b4b0a6',k-.06,dp-.1,b+.55,A,b/2-.28,C,{r:e>0?[H2,yaw,0]:[H2-PI,yaw,PI],sup:'found',hp:1e9,b:0,snd:'concrete'})}}
      else{for(const[a0,n0,a1,n1]of[[-w/2,0,-w/2+k,dp],[-w/2+k,dp,w/2-k,dp],[w/2-k,dp,w/2,0]]){const L2=Math.hypot(a1-a0,n1-n0),yw=yaw-Math.atan2(n1-n0,a1-a0),[X,Z]=P((a0+a1)/2,(n0+n1)/2);this.add('box','painted_wood','@trim',L2+.04,.24,.05,X+Math.sin(yw)*.02,y0-.02,Z+Math.cos(yw)*.02,{r:[0,yw,0],sup:'trim',hp:20,nocol:1})}}}
    // roof of the bay: three planes leaning on the wall, or a tall spire
    const y=b+F0*fls,p=o.p||.5,e=.18,cu=[],R2=(yw,a,n,len,l,r,u1)=>{const[X,Z]=P(a,n);this.plane(yw,X,Z,y,p,[-len/2,l],[len/2,r],u1,e,o.rk||st.rk,'@roof',{fh:.14,noFrieze:0,cuts:cu,th:.1,sup:'roof'})};
    if(o.flat){const[X,Z]=P(0,dp/2+.04);this.add('box','painted_wood','@trim',w+.3,.16,dp+.22,X,y+.08,Z,{r:[0,yaw,0],sup:'roof',hp:50})}
    else if(!k){R2(yaw,0,dp,w,1,-1,Math.min(dp,w/2));R2(yaw+H2,w/2,dp/2,dp,1,0,Math.min(dp,w/2));R2(yaw-H2,-w/2,dp/2,dp,0,-1,Math.min(dp,w/2))}
    else{const L2=Math.hypot(k,dp),ang=Math.atan2(dp,k),g=Math.tan(ang/2),un=Math.min(dp,(w-2*k)/2/g);R2(yaw,0,dp,w-2*k,g,-g,un);const cot=k/dp; // the side planes end on the house wall
      R2(yaw+ang,w/2-k/2,dp/2,L2,g,-cot<0?-cot:0,Math.min(un,L2/(g+cot)));R2(yaw-ang,-w/2+k/2,dp/2,L2,cot,-g,Math.min(un,L2/(g+cot)))}
    this.grow(...(side[0]==='z'?[at-w/2,at+w/2,Math.min(W0,W0+c*dp),Math.max(W0,W0+c*dp)]:[Math.min(W0,W0+s*dp),Math.max(W0,W0+s*dp),at-w/2,at+w/2]))},
  sideAt(q,side,at){return q.e[side]&&(side[0]==='z'?at>q.x0&&at<q.x1:at>q.z0&&at<q.z1)},
  // steps with cheek rails; ends at z
  rails(x,z,w,b,c='@trim',m='painted_wood'){if(b<.5)return;const n=Math.round(b/.18),L2=(n-1)*.3+.1,sl=Math.atan2(b-.12,L2);for(const s of[-1,1]){const X=x+s*(w/2-.05);for(const[zz,h0]of[[z+.08,b],[z+L2-.05,.16]])this.bb(m,c,X-.04,X+.04,h0-.1,h0+.92,zz-.04,zz+.04,{sup:'trim',hp:20});this.add('box',m,c,.06,.05,Math.hypot(L2-.12,b-.16),X,(b+.16)/2+.88,z+L2/2+.01,{r:[Math.atan2(b-.16,L2-.12),0,0],sup:'trim',hp:15,nocol:1});for(let i=1;i<n;i++){const zz=z+L2*i/n;this.bb(m,c,X-.014,X+.014,b*(1-i/n)+.0,b*(1-i/n)+.9,zz-.014,zz+.014,{sup:'trim',hp:8,nocol:1})}}},
  // porch along the front. o:{style:'square'|'round'|'taper'|'timber', top: height where it meets the wall, hip, dx}
  porch2(x0,x1,z,b,dp,dx,o={}){const t='@trim',zp=z+dp-.15,W=x1-x0,cx=(x0+x1)/2,yb=o.yb??b+2.5,p=o.p??.26,sty=o.style||'square';
    this.slab(x0,x1,z,z+dp,null,(a,c,d,e)=>this.flat('floor_wood',o.fc||'#a8a49c',null,null,a,c,d,e,b-.02,.12,{in:0}));
    this.bb('painted_wood',t,x0-.02,x1+.02,b-.17,b-.012,z+dp-.0,z+dp+.03,{sup:'trim',hp:20,nocol:1});for(const x of[x0-.02,x1-.01])this.bb('painted_wood',t,x,x+.03,b-.17,b-.012,z,z+dp,{sup:'trim',hp:20,nocol:1});
    const fm=o.fm||['board_batten','@trim'],N=Math.ceil(W/2.4);if(b>.25){for(let i=0;i<N;i++)this.bb(fm[0],fm[1],x0+W*i/N,x0+W*(i+1)/N,-.5,b-.14,z+dp-.12,z+dp-.05,{sup:'found',hp:1e9,b:0});for(const x of[x0+.05,x1-.12])this.bb(fm[0],fm[1],x,x+.07,-.5,b-.14,z,z+dp-.12,{sup:'found',hp:1e9,b:0})}
    const n=o.np||Math.max(1,Math.round(W/2.7)),xs=[];for(let i=0;i<=n;i++)xs.push(x0+.16+(W-.32)*i/n);const gate=.85;for(let i=1;i<xs.length-1;i++)if(Math.abs(xs[i]-dx)<gate+.1)xs[i]=dx+(xs[i]<dx?-1:1)*(gate+.1);
    const ph=yb-.26-(b-.02),yd=b-.02;for(const x of xs){const h={sup:'wall',hp:60};
      if(sty==='taper'){const m=o.pm||['stone','#a8a094'];this.bb(m[0],m[1],x-.24,x+.24,yd-(b-.02+.4),yd+.82,zp-.24,zp+.24,{sup:'wall',hp:150,b:0});this.bb('concrete','#cfcac0',x-.28,x+.28,yd+.82,yd+.89,zp-.28,zp+.28,{sup:'trim',hp:60,nocol:1});this.add('cone','painted_wood',t,.36,ph-.89-.08,.36,x,yd+.89+(ph-.97)/2,zp,h);this.bb('painted_wood',t,x-.15,x+.15,yd+ph-.08,yd+ph,zp-.15,zp+.15,{sup:'trim',hp:20,nocol:1})}
      else if(sty==='round'){this.add('cyl','painted_wood',t,.24,ph-.2,.24,x,yd+ph/2,zp,h);for(const yy of[0,ph-.1])this.bb('painted_wood',t,x-.17,x+.17,yd+yy,yd+yy+.1,zp-.17,zp+.17,{sup:'trim',hp:20,nocol:1})}
      else if(sty==='turned'){this.bb('painted_wood',t,x-.06,x+.06,yd,yd+.95,zp-.06,zp+.06,h);this.add('cyl','painted_wood',t,.1,ph-1.35,.1,x,yd+.95+(ph-1.35)/2,zp,h);this.add('sph','painted_wood',t,.16,.12,.16,x,yd+1.05,zp,{sup:'trim',hp:10,nocol:1,b:.02});this.bb('painted_wood',t,x-.06,x+.06,yd+ph-.4,yd+ph,zp-.06,zp+.06,h);
        for(const s of[-1,1]){if(s<0&&x<x0+.3||s>0&&x>x1-.3)continue;this.add('box','painted_wood',t,.05,.42,.035,x+s*.17,yd+ph-.18,zp,{r:[0,0,s*.85],sup:'trim',hp:8,nocol:1});this.add('box','painted_wood',t,.035,.3,.03,x+s*.1,yd+ph-.12,zp,{r:[0,0,s*.3],sup:'trim',hp:8,nocol:1})}}
      else if(sty==='timber'){this.bb('wood_worn',o.tc||'@accent',x-.1,x+.1,yd,yd+ph,zp-.1,zp+.1,{sup:'wall',hp:90});for(const s of[-1,1]){if(s<0&&x<x0+.3||s>0&&x>x1-.3)continue;this.add('box','wood_worn',o.tc||'@accent',.1,.75,.09,x+s*.3,yd+ph-.26,zp,{r:[0,0,s*.8],sup:'trim',hp:15,nocol:1})}}
      else{this.bb('painted_wood',t,x-.09,x+.09,yd,yd+ph,zp-.09,zp+.09,h);this.bb('painted_wood',t,x-.12,x+.12,yd,yd+.2,zp-.12,zp+.12,{sup:'trim',hp:20,nocol:1});this.bb('painted_wood',t,x-.12,x+.12,yd+ph-.12,yd+ph,zp-.12,zp+.12,{sup:'trim',hp:20,nocol:1})}}
    const bm=sty==='timber'?['wood_worn',o.tc||'@accent']:['painted_wood',t];for(let i=0;i<n;i++)this.bb(bm[0],bm[1],xs[i]-(i?0:.1),xs[i+1]+(i===n-1?.1:0),yb-.26,yb,zp-.1,zp+.1,{sup:'wall',hp:60,b:0});for(const x of[xs[0],xs[n]])this.bb(bm[0],bm[1],x-.09,x+.09,yb-.26,yb,z+.03,zp-.1,{sup:'wall',hp:60});
    this.slab(x0+.08,x1-.08,z+.02,z+dp-.27,null,(a,c,d,e)=>this.flat('painted_wood',t,'painted_wood',o.cc||'#c4d8dc',a,c,d,e,yb,.03,{sup:'trim',hp:20,nocol:1,in:0}));
    const rl=o.rail??(b>.35);if(rl){const seg=(a,c,ax,at)=>{const Lh=c-a;if(Lh<.3)return;const B2=(u0,u1,y0,y1,w,ex)=>ax==='x'?this.bb('painted_wood',t,u0,u1,y0,y1,at-w,at+w,{sup:'trim',...ex}):this.bb('painted_wood',t,at-w,at+w,y0,y1,u0,u1,{sup:'trim',...ex});B2(a,c,b+.84,b+.9,.045,{hp:20});B2(a,c,b+.07,b+.12,.025,{hp:15,nocol:1});const k=Math.max(2,Math.round(Lh/.17));for(let j=1;j<k;j++){const u=a+Lh*j/k;B2(u-.016,u+.016,b+.12,b+.84,.016,{hp:8,nocol:1,b:.003})}};
      const pw=sty==='taper'?.24:.09;for(let i=0;i<n;i++){const a=xs[i]+pw,c=xs[i+1]-pw;if(a<dx+gate&&c>dx-gate){seg(a,dx-gate,'x',zp);seg(dx+gate,c,'x',zp);continue}seg(a,c,'x',zp)}for(const x of[xs[0],xs[n]])seg(z+.03,zp-pw,'z',x)}
    // roof
    if(o.gable){const g=o.gable,into=g.into??0;this.roofOf({x0,x1,z0:z,z1:z+dp,y:yb,type:'gable',ax:'z',p:g.p,e:.3,ro:.3,into:{z0:into},gm:g.gm||['shingle_wall','@wall'],gutter:0,vent:g.vent,brk:g.brk,noFrieze:1,open:g.open})}
    else{const e=.3,X=[0,cx,z+dp,W];const u1=dp-.0,h=!o.noHip;this.plane(0,cx,z+dp,yb,p,h?[-W/2,1]:[-W/2-.25,0],h?[W/2,-1]:[W/2+.25,0],Math.min(u1,h?W/2:99),e,this.st.rk,'@roof',{fh:.16,gutter:1,ds:[1],noFrieze:1,th:.1,cuts:o.cuts});
      if(h){this.plane(H2,x1,z+dp/2,yb,p,[-dp/2,1],[dp/2,0],Math.min(dp,W/2),e,this.st.rk,'@roof',{fh:.16,noFrieze:1,th:.1});this.plane(-H2,x0,z+dp/2,yb,p,[-dp/2,0],[dp/2,-1],Math.min(dp,W/2),e,this.st.rk,'@roof',{fh:.16,noFrieze:1,th:.1})}
      else for(const s of[-1,1]){this.add('wedge',this.st.m,'@wall',dp,dp*p,.1,x0+(s>0?W-.06:.06),yb+dp*p/2,z+dp/2,{r:[0,s>0?-H2:-H2,0],b:0,sup:'trim',hp:30,nocol:1});const t2=Math.atan(p),L2=(dp+e)/Math.cos(t2);this.add('box','painted_wood',t,.03,L2,.18,cx+s*(W/2+.265),yb+(dp-e)/2*p+.03,z+(dp+e)/2,{r:[-(H2-t2),0,0],sup:'trim',hp:15,nocol:1})}}
    const sw=Math.min(1.5,2*gate-.2);this.steps(dx,z+dp+.03,sw,b-.02,'concrete','#bdb9b0');if(o.srail)this.rails(dx,z+dp+.03,sw,b-.02);this.porchLight(dx+.78,b+1.85,z+.03);this.grow(x0,x1,z,z+dp+.3)},
  // stone landing with a door surround: o.style plain | hood | pediment | portico | arch
  entry(x,z,b,o={}){const w=o.w||1.7,dp=o.dp||1.2,m=o.m||['concrete','#bdb9b0'],t='@trim',D=.95,tr={sup:'trim',hp:20,nocol:1};this.bb(m[0],m[1],x-w/2,x+w/2,-.5,b-.02,z,z+dp,{sup:'found',hp:1e9,b:.012,snd:'concrete'});this.steps(x,z+dp,w-.1,b-.02,m[0],m[1]);if(b>.5&&o.style!=='portico'){for(const s of[-1,1]){const X=x+s*(w/2-.06);for(const zz of[z+.1,z+dp-.08])this.bb('metal_painted','#1e1e1e',X-.018,X+.018,b-.02,b+.9,zz-.018,zz+.018,{sup:'trim',hp:25});this.bb('metal_painted','#1e1e1e',X-.022,X+.022,b+.88,b+.92,z+.05,z+dp-.05,{sup:'trim',hp:25})}}
    const S=o.style,H=2.1;
    if(S==='pediment'||S==='portico'){for(const s of[-1,1])this.bb('painted_wood',t,x+s*(D/2+.2)-.1,x+s*(D/2+.2)+.1,b,b+H+.12,z+.0,z+.075,tr);this.bb('painted_wood',t,x-D/2-.36,x+D/2+.36,b+H+.12,b+H+.4,z,z+.1,tr);
      if(S==='pediment'){for(const s of[-1,1]){this.add('wedge','painted_wood',t,D/2+.4,.42,.1,x+s*(D/4+.2),b+H+.61,z+.05,{r:[0,s<0?PI:0,0],...tr});this.add('box','painted_wood',t,Math.hypot(D/2+.45,.47),.06,.18,x+s*(D/4+.21),b+H+.655,z+.09,{r:[0,0,-s*Math.atan2(.42,D/2+.4)],...tr})}this.bb('painted_wood',t,x-D/2-.45,x+D/2+.45,b+H+.38,b+H+.44,z,z+.17,tr)}
      else{const y=b+2.55;for(const s of[-1,1]){this.add('cyl','painted_wood',t,.2,y-b-.24,.2,x+s*(w/2-.16),b+(y-b)/2-.02,z+dp-.18,{sup:'wall',hp:60});for(const yy of[b-.02,y-.13])this.bb('painted_wood',t,x+s*(w/2-.16)-.14,x+s*(w/2-.16)+.14,yy,yy+.12,z+dp-.32,z+dp-.04,tr)}for(const s of[-1,1])this.bb('painted_wood',t,x+s*(w/2-.16)-.1,x+s*(w/2-.16)+.1,y,y+.24,z+.03,z+dp-.05,{sup:'wall',hp:50});this.bb('painted_wood',t,x-w/2+.26,x+w/2-.26,y,y+.24,z+dp-.27,z+dp-.05,{sup:'wall',hp:50});this.bb('painted_wood',t,x-w/2+.26,x+w/2-.26,y+.2,y+.235,z+.03,z+dp-.27,tr);
        this.roofOf({x0:x-w/2+.04,x1:x+w/2-.04,z0:z,z1:z+dp-.04,y:y+.24,type:'gable',ax:'z',p:.6,e:.14,ro:.14,into:{z0:0},gm:['painted_wood',t],gutter:0,noFrieze:1,fh:.12,th:.08,noCap:1})}}
    else if(S==='hood'){const y=b+2.45;for(const s of[-1,1]){this.bb('painted_wood',t,x+s*.72-.045,x+s*.72+.045,y-.62,y,z,z+.09,tr);this.bb('painted_wood',t,x+s*.72-.04,x+s*.72+.04,y-.09,y,z+.09,z+.78,tr);this.add('box','painted_wood',t,.07,.07,.86,x+s*.72,y-.31,z+.4,{r:[-.72,0,0],...tr})}this.roofOf({x0:x-.92,x1:x+.92,z0:z,z1:z+.85,y,type:'gable',ax:'z',p:.62,e:.1,ro:.1,into:{z0:0},gm:['painted_wood',t],gutter:0,noFrieze:1,fh:.1,th:.07,noCap:1})}
    else if(S==='slab'){this.bb('painted_wood','@accent',x-1.3,x+1.3,b+2.45,b+2.6,z,z+1.3,{...tr,hp:40});this.bb('metal_painted','#26282a',x+1.12,x+1.2,b-.02,b+2.45,z+1.1,z+1.18,{sup:'wall',hp:60})}
    if(o.side)for(const s of o.side===2?[-1,1]:[o.side])0;this.porchLight(x+D/2+.42,b+1.85,z+.02);this.grow(x-w/2,x+w/2,z,z+dp+.4)},
  number(x,y,z,n){this.add('box','metal_painted','#22262a',.42,.17,.015,x,y,z+.03,{txt:String(n),tc:'#f2eee2',hp:8,nocol:1,sup:'trim',b:.003,th:.12,snd:'metal'})},
  chim2(x,z,y0,y1,o={}){const m=o.m||['brick','#9a5a48'],w=o.w||.95,d=o.d||.62,ex=(k,y)=>({sup:k&&y>.5?'wall':'found',hp:k?170:1e9,b:0});let a=y0;if(o.base){const hb=o.base;this.bb(m[0],m[1],x-(o.bw||w*1.7)/2,x+(o.bw||w*1.7)/2,y0,hb,z-d/2-.06,z+d/2+.06,ex(0));for(const s of[-1,1])this.add('wedge',m[0],m[1],w*.35,.5,d+.12,x+s*(w/2+w*.175),hb+.25,z,{r:[0,s<0?PI:0,0],...ex(1,9)});a=hb}
    const n=Math.max(1,Math.ceil((y1-a)/1.3));for(let i=0;i<n;i++)this.bb(m[0],m[1],x-w/2,x+w/2,a+(y1-a)*i/n,a+(y1-a)*(i+1)/n,z-d/2,z+d/2,ex(1,a<.5&&!i?0:9));this.bb(m[0],m[1],x-w/2-.05,x+w/2+.05,y1-.3,y1-.12,z-d/2-.05,z+d/2+.05,{sup:'trim',hp:80,b:0});this.bb(m[0],m[1],x-w/2-.09,x+w/2+.09,y1-.12,y1+.02,z-d/2-.09,z+d/2+.09,{sup:'trim',hp:80,b:0});this.bb('concrete','#b8b2a6',x-w/2-.11,x+w/2+.11,y1+.02,y1+.09,z-d/2-.11,z+d/2+.11,{sup:'trim',hp:60});for(const s of w>.8?[-.22,.22]:[0])this.add('cyl','rust','#b5653d',.2,.3,.2,x+s,y1+.24,z,{sup:'trim',hp:20,m:'stucco',c:'#b0694a',snd:'ceramic'});this.h=Math.max(this.h,y1+.4)},
  // back door landing: a deck with railing and furniture, or a patio
  rear(x,z,b,x0,x1,o={}){const kd=o.kind||'deck',r=this.r,c='#a08460',tr={sup:'trim',hp:15};
    if(kd==='step'||b<.2){this.bb('concrete','#bdb9b0',x-.8,x+.8,-.5,b-.02,z-1,z,{sup:'found',hp:1e9,snd:'concrete',b:.012});this.backRamp(x,z-1,b,1.5);this.porchLight(x+.75,b+1.85,z-.2);this.fixLight(z);return}
    const D=o.dp||2.8;this.slab(x0,x1,z-D,z,null,(a,e,d,f)=>this.flat('floor_wood',c,null,null,a,e,d,f,b-.02,.06,{in:0}));for(const zz of[z-D+.02,z-.04])this.bb('wood_worn',c,x0,x1,b-.28,b-.08,zz-.02,zz+.02,{...tr,nocol:1});for(const xx of[x0+.02,x1-.02])this.bb('wood_worn',c,xx-.02,xx+.02,b-.28,b-.08,z-D+.04,z-.06,{...tr,nocol:1});
    const nx=Math.max(1,Math.round((x1-x0)/2));for(let i=0;i<=nx;i++)this.bb('wood_worn',c,x0+.06+(x1-x0-.12)*i/nx-.05,x0+.06+(x1-x0-.12)*i/nx+.05,-.4,b+.92,z-D+.05,z-D+.15,{sup:'found',hp:1e9});
    const sx=x0+1.1,rail=(a0,a1,ax,at)=>{if(a1-a0<.2)return;const bx=(u0,u1,y0,y1,w,e)=>ax?this.bb('wood_worn',c,u0,u1,y0,y1,at-w,at+w,{...tr,...e}):this.bb('wood_worn',c,at-w,at+w,y0,y1,u0,u1,{...tr,...e});bx(a0,a1,b+.92,b+.96,.06,{});bx(a0,a1,b+.06,b+.1,.02,{nocol:1});const n=Math.round((a1-a0)/.19);for(let j=1;j<n;j++){const u=a0+(a1-a0)*j/n;bx(u-.016,u+.016,b+.1,b+.92,.016,{hp:6,nocol:1})}};
    rail(sx+.75,x1-.05,1,z-D+.1);rail(x0+.05,sx-.75,1,z-D+.1);rail(z-D+.1,z-.02,0,x1-.06);rail(z-D+.1,z-.02,0,x0+.06);this.backRamp(sx,z-D,b,1.4,'wood_worn',c);
    const mx=(x0+x1)/2+.5;if(x1-x0>3.6){const q=r();place(this,F.patioset(r,this.P,q<.6),Math.min(mx+.5,x1-1.25),b-.02,z-D/2-.1,.2,-1);if(q>.35)place(this,F.grill(r,this.P),x1-.55,b-.02,z-.5,-.5,-1)}for(const p of this.pieces)if(p.out){p.in=0;delete p.out}this.porchLight(x+.75,b+1.85,z-.2);this.fixLight(z);this.grow(x0,x1,z-D-.5,z)},
  fixLight(z){this.pieces.slice(-2).forEach(p=>p.p[2]=z-.08);this.extLights[this.extLights.length-1].p[2]=z-.4},
  backRamp(x,z,b,w,m='concrete',c='#bdb9b0'){const n=Math.max(1,Math.round(b/.18)),rise=b/n,run=.28,L2=n*run;for(let i=1;i<n;i++)if(m==='concrete')this.bb(m,c,x-w/2,x+w/2,-.3,b-i*rise-.02,z-i*run,z-(i-1)*run,{sup:'found',hp:1e9,b:.01,snd:'concrete'});else this.bb(m,c,x-w/2,x+w/2,b-i*rise-.06,b-i*rise-.02,z-i*run,z-(i-1)*run+.02,{sup:'found',hp:1e9,b:.004});
    if(m!=='concrete')for(const s of[-1,1])this.add('box',m,c,.05,.22,Math.hypot(L2,b),x+s*w/2,b/2-.14,z-L2/2,{r:[-Math.atan2(b,L2),0,0],sup:'trim',hp:20,nocol:1});const sl=Math.atan2(b,L2);this.solidRamps.push({p:[x,b/2-.05*Math.cos(sl),z-L2/2+.05*Math.sin(sl)],s:[w,.1,Math.hypot(b,L2)],r:[-sl,0,0]});this.grow(x-w/2,x+w/2,z-L2,z)}
});

// ---- more house plans
function planSide(W,D,r){const w=W/2,d=D/2,h0=w-2.35,zk=-d+Math.max(3.1,D*.31),zm=zk+(d-zk)*.46,sw=1,zb=d-T-1.55,xb=h0+1.05;
  return{front:h0+.75,floors:[{rooms:[{n:'living',k:'living',r:[-w,h0,zm,d]},{n:'dining',k:'dining',r:[-w,h0,zk,zm]},{n:'hall',k:'hall',r:[h0,w,zk,d]},{n:'kitchen',k:'kitchen',r:[-w,w,-d,zk]}],doors:[{a:'living',b:'hall',at:d-1.25,w:1.3,gap:1},{a:'living',b:'dining',at:-w*.3,ax:'x',w:1.7,gap:1},{a:'dining',b:'kitchen',at:-w*.2,ax:'x'},{a:'hall',b:'kitchen',at:h0+.62,ax:'x',w:.9,gap:1}],ext:[{s:'z1',n:'hall',at:h0+.75},{s:'z0',n:'kitchen',at:w-1.3,glass:1}],stair:{x:w-T-sw,w:sw,zb,open:-1}},
   {rooms:[{n:'bedroom',k:'bed',r:[-w,h0,zm,d]},{n:'bedroom 2',k:'kid',r:[-w,h0,zk,zm]},{n:'landing',k:'hall',r:[h0,w,zk,d]},{n:'bedroom 3',k:'bed',r:[-w,xb,-d,zk]},{n:'bathroom',k:'bath',r:[xb,w,-d,zk]}],doors:[{a:'bedroom',b:'landing',at:zm+.75},{a:'bedroom 2',b:'landing',at:zk+.75},{a:'landing',b:'bedroom 3',at:h0+.55,ax:'x',w:.78},{a:'landing',b:'bathroom',at:w-.8,ax:'x',w:.76}],ext:[]}]}}
function planBung(W,D,r){const w=W/2,d=D/2,a=.35,z1=1.5,z2=-d+Math.max(3.4,D*.31);
  return{front:-.75,floors:[{rooms:[{n:'living',k:'living',r:[-w,a,z1,d]},{n:'dining',k:'dining',r:[-w,a,z2,z1]},{n:'kitchen',k:'kitchen',r:[-w,a,-d,z2]},{n:'bedroom',k:'bed',r:[a,w,2.4,d]},{n:'hall',k:'hall',r:[a,a+1.25,-2.3,2.4]},{n:'study',k:'study',r:[a+1.25,w,-.1,2.4]},{n:'bath',k:'bath',r:[a+1.25,w,-2.3,-.1]},{n:'bedroom 2',k:'kid',r:[a,w,-d,-2.3]}],
   doors:[{a:'living',b:'dining',at:-w*.45,ax:'x',w:1.9,gap:1},{a:'dining',b:'kitchen',at:-w*.45,ax:'x',w:1,gap:1},{a:'dining',b:'hall',at:0,w:.95,gap:1},{a:'hall',b:'bedroom',at:a+.62,ax:'x',w:.78},{a:'hall',b:'study',at:.9,w:.78},{a:'hall',b:'bath',at:-1.2,w:.76},{a:'hall',b:'bedroom 2',at:a+.62,ax:'x',w:.78}],ext:[{s:'z1',n:'living',at:-.75},{s:'z0',n:'kitchen',at:-.8,glass:1}]}]}}
function planTiny(W,D,r){const w=W/2,d=D/2,a=.7,zk=-.35;
  return{front:-.25,floors:[{rooms:[{n:'living',k:'living',r:[-w,a,zk,d]},{n:'kitchen',k:'kitchen',r:[-w,a,-d,zk]},{n:'bedroom',k:'bed',r:[a,w,-d+2.2,d]},{n:'bath',k:'bath',r:[a,w,-d,-d+2.2]}],doors:[{a:'living',b:'kitchen',at:-w*.4,ax:'x',w:1.4,gap:1},{a:'living',b:'bedroom',at:.55},{a:'kitchen',b:'bath',at:-d+1.15,w:.76}],ext:[{s:'z1',n:'living',at:-.25},{s:'z0',n:'kitchen',at:-.35,glass:1}]}]}}
// open plan: one big living space with the bedrooms in a row
function planOpen(W,D,r){const w=W/2,d=D/2,a=.9,zh=-.55;
  return{front:a-.85,floors:[{rooms:[{n:'living',k:'living',r:[-w,a,-.2,d]},{n:'kitchen',k:'kitchen',r:[-w,-1.6,-d,-.2]},{n:'dining',k:'dining',r:[-1.6,a,-d,-.2]},{n:'hall',k:'hall',r:[a,w,zh,zh+1.25]},{n:'bedroom',k:'bed',r:[a,w,zh+1.25,d]},{n:'bath',k:'bath',r:[a,a+2.1,-d,zh]},{n:'bedroom 2',k:'bed',r:[a+2.1,w,-d,zh]}],
   doors:[{a:'living',b:'kitchen',at:-w*.62,ax:'x',w:2.2,gap:1},{a:'living',b:'dining',at:-.35,ax:'x',w:1.9,gap:1},{a:'kitchen',b:'dining',at:-1.9,w:1.4,gap:1},{a:'living',b:'hall',at:.25,w:.95,gap:1},{a:'hall',b:'bedroom',at:a+1.6,ax:'x'},{a:'hall',b:'bath',at:a+1.05,ax:'x',w:.76},{a:'hall',b:'bedroom 2',at:w-1.1,ax:'x'}],ext:[{s:'z1',n:'living',at:a-.85},{s:'z0',n:'dining',at:-.35,glass:1,w:1.05}]}]}}
const HP={one:(w,d,r)=>planOne(w,d,r,0),one2:(w,d,r)=>planOne(w,d,r,1),long:planLong,two:planTwo,side:planSide,bung:planBung,tiny:planTiny,open:planOpen};

// A house from a description. See plans.js for the fields.
function home(spec){const h=spec.h,r=spec.rng,st={t:'@trim',c:'@wall',d:'@door',rc:'@roof',rk:'roof_asphalt',m:'clapboard',win:'grid',...h.st},W=h.W,D=h.D,b=new B(spec.id||'house',h.n,'house',r,st);b.pal=spec.pal;b.mir=h.mirror;b.w=W;b.d=D;if(st.shut===1)st.shut='@accent';
  const x0=-W/2,x1=W/2,z0=-D/2,z1=D/2,pl=HP[h.plan](W,D,r),fl=pl.floors.length,F0=h.F||(fl>1?2.8:2.75),base=st.b??.45;b.block=[];b.over=[];const cuts={},rf=h.roof,E=rf.e??.42;
  if(h.shutters===0)st.shut=0;const dx=pl.front,SD={z1:[z1,x0,x1],z0:[z0,x0,x1],x1:[x1,z0,z1],x0:[x0,z0,z1]},opp={x0:'x1',x1:'x0',z0:'z1',z1:'z0'},WV=[];
  // wings: find the room they open into and make way for them
  for(const g of h.wings||[]){const al=g.s[0]==='z',a=g.at-g.w/2,c=g.at+g.w/2,nf=g.fl||1,gar=g.k==='garage';g.d1=[];for(let f=0;f<nf;f++){b.block.push({s:g.s,fl:f,a:a-.3,b:c+.3});
      let best=null,bs=0;for(const q of pl.floors[f].rooms){const e=g.s==='x0'?q.r[0]<=x0+.01:g.s==='x1'?q.r[1]>=x1-.01:g.s==='z0'?q.r[2]<=z0+.01:q.r[3]>=z1-.01;if(!e||/bath/.test(q.k))continue;const p0=Math.max(a+.3,al?q.r[0]+.1:q.r[2]+.1),p1=Math.min(c-.3,al?q.r[1]-.1:q.r[3]-.1),ov=p1-p0;if(ov<1.2)continue;let sc=Math.min(ov,3)+(/hall/.test(q.k)?3:/kitchen|living|dining/.test(q.k)?2:/study/.test(q.k)?1.2:0);if(gar&&/hall|kitchen|study/.test(q.k))sc+=2;if(sc>bs){bs=sc;best=[q,p0,p1]}}
      if(!best)throw new Error(h.n+': no room for the wing at '+g.s);const[q,p0,p1]=best;let at=g.da??(p0+p1)/2;if(pl.floors[f].stair&&al===false){const s=pl.floors[f].stair,s0=s.zb-3.6,wall=g.s==='x1'?s.x+s.w>x1-T-.1:s.x<x0+T+.1;if(wall&&q.k==='hall')at=Math.max(at,0)}
      const open=!gar&&f===0&&/living|dining|study/.test(g.k)&&/living|dining|kitchen/.test(q.k),w=open?Math.min(1.7,p1-p0-.35):.86;at=Math.min(Math.max(at,p0+w/2+.12),p1-w/2-.12);g.d1.push([at,w,q]);pl.floors[f].ext.push({s:g.s,n:q.n,at,w,h:open?2.2:2.06,type:open?'gap':'door',dc:'#ece8dc',dm:'painted_wood'});
      if(!gar)b.over.push({s:g.s,fl:f,a:a+.0,b:c-.0,mat:null,g})}
    if((nf>=fl))(cuts[g.s]=cuts[g.s]||[]).push([a,c]);else if(gar&&fl===1)(cuts[g.s]=cuts[g.s]||[]).push([a,c])}
  for(const y of h.bays||[])for(let f=0;f<(y.fl||1);f++){const q=pl.floors[f].rooms.find(q=>{const e=y.s==='z1'?q.r[3]>=z1-.01:y.s==='x0'?q.r[0]<=x0+.01:q.r[1]>=x1-.01;return e&&(y.s==='z1'?y.at>q.r[0]&&y.at<q.r[1]:y.at>q.r[2]&&y.at<q.r[3])});y.q=q;pl.floors[f].ext.push({s:y.s,n:q.n,at:y.at,w:y.w-.34,h:2.35,type:'gap'});b.block.push({s:y.s,fl:f,a:y.at-y.w/2-.15,b:y.at+y.w/2+.15})}
  if(h.chim&&h.chim.s){const s=h.chim.s,a=h.chim.at||0;for(let f=0;f<fl;f++)b.block.push({s,fl:f,a:a-.95,b:a+.95})}
  // colour of the wall face inside a wing: decided now so both sides of the opening agree
  const RC=k=>['plaster',pick(r,ROOMC[k]||ROOMC.living)];for(const g of h.wings||[])if(g.k!=='garage'){g.wm=RC(g.k);for(const o of b.over)if(o.g===g)o.mat=g.wm}
  const main={x0,x1,z0,z1,b:base,F:F0,floors:pl.floors};b.volume(main);b.over=[];b.block=[];
  for(const g of h.wings||[]){const gar=g.k==='garage',a=g.at-g.w/2,c=g.at+g.w/2,s=g.s,V=s==='x1'?[x1-T,x1+g.d,a,c]:s==='x0'?[x0-g.d,x0+T,a,c]:s==='z1'?[a,c,z1-T,z1+g.d]:[a,c,z0-g.d,z0+T],[X0,X1,Z0,Z1]=V,R0=s==='x1'?[x1,X1,a,c]:s==='x0'?[X0,x0,a,c]:s==='z1'?[a,c,z1,Z1]:[a,c,Z0,z0],wb=gar?.06:base,wF=gar?2.72:F0,fls=[],j=opp[s];
    for(let f=0;f<(g.fl||1);f++){let rooms,doors=[];let k=f?(g.k2||'bed'):g.k;const n=(f?'upper ':'')+(g.n||k)+' wing',al=s[0]==='z';if(k==='suite'){const m=al?(s==='z1'?z1+g.d-2.1:z0-g.d+2.1):(s==='x1'?x1+g.d-2.1:x0-g.d+2.1);
          if(al){const A=s==='z1'?[a,c,z1,m]:[a,c,m,z0],Bh=s==='z1'?[a,c,m,Z1]:[a,c,Z0,m];rooms=[{n:n+' bed',k:'bed',r:A,wm:g.wm},{n:n+' bath',k:'bath',r:Bh}];doors=[{a:n+' bed',b:n+' bath',at:g.at+.6,ax:'x',w:.76}]}else{const A=s==='x1'?[x1,m,a,c]:[m,x0,a,c],Bh=s==='x1'?[m,X1,a,c]:[X0,m,a,c];rooms=[{n:n+' bed',k:'bed',r:A,wm:g.wm},{n:n+' bath',k:'bath',r:Bh}];doors=[{a:n+' bed',b:n+' bath',at:g.at+.5,w:.76}]}}
      else rooms=[{n,k,r:R0,wm:gar?undefined:g.wm}];
      const ext=[];if(gar){const gs=g.face||'z1',L2=gs[0]==='z'?X1-X0:Z1-Z0,m=gs[0]==='z'?(R0[0]+R0[1])/2:(R0[2]+R0[3])/2,ow=g.w2||(gs[0]==='z'?R0[1]-R0[0]:R0[3]-R0[2])>5?4.88:2.6;for(const q of(g.w2?[-1.45,1.45]:[0]))ext.push({s:gs,n,at:m+q,w:g.w2?2.44:ow,h:2.15,type:'garage',open:0,dc:g.dc||'#ece8de'});b.gar={x:gs==='z1'?m:s==='x1'?X1:X0,z:gs==='z1'?Z1:m,w:ow,side:gs}}
      if(g.back&&!f)ext.push({s:g.back,n:rooms[0].n,at:g.back[0]==='z'?(R0[0]+R0[1])/2:(R0[2]+R0[3])/2,w:.95,glass:1});
      fls.push({rooms,doors,ext})}
    const i0=b.R.length;b.volume({x0:X0,x1:X1,z0:Z0,z1:Z1,b:wb,F:wF,skip:{[j]:1},slabOnGround:gar,floors:fls,m:g.m,c:g.c,win:g.win?WIN[g.win]:undefined});
    for(const[f,[at,w,hq]]of g.d1.entries()){const q=b.R.slice(i0).find(q=>q.fl===f&&(s==='x1'?Math.abs(q.x0-x1)<.01:s==='x0'?Math.abs(q.x1-x0)<.01:s==='z1'?Math.abs(q.z0-z1)<.01:Math.abs(q.z1-z0)<.01));q.e[j]=true;b.inner(q);q.ops.push({s:j,a:at-w/2,b:at+w/2,door:1});
      // the first part of the wing touches the ground wall of the house: a step up from the garage
      if(gar){const y1=wb+(base-wb)/2,al=s[0]==='z',S=s==='x1'?[x1+.01,x1+.45,at-.55,at+.55]:s==='x0'?[x0-.45,x0-.01,at-.55,at+.55]:s==='z1'?[at-.55,at+.55,z1+.01,z1+.45]:[at-.55,at+.55,z0-.45,z0-.01];if(base-wb>.22)b.bb('concrete','#b8b4aa',S[0],S[1],wb,y1,S[2],S[3],{sup:'found',hp:1e9,snd:'concrete',in:1});q.occ.push([S[0]-.4,S[1]+.4,S[2]-.05,S[3]+.05])}}
    WV.push({g,V,wb,wF,j,a,c,gar})}
  // roofs
  const top=base+F0*fl,ax=rf.ax||'x',half=rf.type==='shed'?0:(ax==='x'?D:W)/2,porchHi=h.porch&&!h.porch.gable&&fl===1&&(rf.type==='hip'||ax==='x')&&h.porch.tuck!==0;
  if(porchHi)(cuts.z1=cuts.z1||[]).push([h.porch.x0-.3,h.porch.x1+.3]);if(h.porch&&h.porch.gable&&fl===1&&ax==='x')(cuts.z1=cuts.z1||[]).push([h.porch.x0,h.porch.x1]);
  const gm=st.gm?[st.gm,st.gc||'@wall']:st.m2?[st.m2,st.c2||'@wall']:[st.m,'@wall'];
  let tp;if(rf.type==='flat'){tp=top;b.flatRoof(x0,x1,z0,z1,top,rf)}else tp=b.roofOf({...rf,x0,x1,z0,z1,y:top,cuts,gm,e:E}).top;b.ridgeH=tp;
  for(const w of WV){const{g,V,wb,wF,j,gar}=w,[X0,X1,Z0,Z1]=V,s=g.s,al=s[0]==='z',f=g.roof||{},y=wb+wF*(g.fl||1),same=Math.abs(y-top)<.05||(gar&&fl===1),gx=f.ax||(al?'z':'x'),out={x0:s==='x1'?x1:X0,x1:s==='x0'?x0:X1,z0:s==='z1'?z1:Z0,z1:s==='z0'?z0:Z1},p=f.p??rf.p??.5,sp=(gx==='x'?out.z1-out.z0:out.x1-out.x0)/2,ty=f.type||(rf.type==='flat'?'flat':rf.type==='gambrel'?'gable':'gable');
    let into=0;const slope=rf.type==='hip'||(rf.type==='gable'&&(ax==='x'?al:!al));if((y>=top-.35)&&slope)into=Math.max(0,(sp*p+y-top)/(rf.p||.5))+.25;
    const wc={};if(ty==='flat')b.flatRoof(out.x0,out.x1,out.z0,out.z1,y,{...rf,h:.35},j);
    else if(ty==='shed')b.roofOf({...rf,type:'shed',...out,y,p:f.p||.2,hi:j,over:.0,noWall:0,gm,e:.35,cler:0});
    else if(ty==='hip'&&into)b.wingHip(out,s,y,p,E,into,rf);else b.roofOf({...rf,type:'gable',...out,y,ax:gx,p,into:{[j]:into},gm:g.gm||gm,e:Math.min(E,.4),ds:[al?1:-1],vent:f.vent??rf.vent,brk:f.brk??rf.brk,timber:f.timber??rf.timber,lap:into?0:0})}
  for(const d of h.dorm||[]){const s=d.s||'z1',yw=s==='z1'?0:s==='z0'?PI:s==='x1'?H2:-H2,gb=rf.type==='gambrel';if(gb){const a1=D/2*.38,t1=rf.t1||1.7;b.dormer(yw,0,s==='z1'?z1:z0,top,t1,d.at,{sb:.12,h:1.45,...d,p:d.p||(d.shed?.16:.6)})}else b.dormer(yw,s==='x1'?x1:s==='x0'?x0:0,s==='z1'?z1:s==='z0'?z0:0,top,rf.p,d.at,d)}
  for(const y of h.bays||[])b.bay(main,y.s,y.at,y.w,y.d||.75,y.fl||1,y);
  if(h.chim){const c=h.chim;if(c.s){const o=.3,X=c.s==='x1'?x1+o+.02:c.s==='x0'?x0-o-.02:c.at,Z=c.s[0]==='x'?(c.at||0):0;const m=c.m||['brick','#a0604c'];b.chimSide(c.s,X,Z,tp+(ax==='z'?-.2:.65),m,top)}else b.chim2(c.x,c.z||0,tp-1.6+(c.dy||0),tp+.85,{m:c.m,w:c.w})}
  // way in
  const po=h.porch;if(po){const yb=porchHi?top-.02-po.dp*(po.p??.13):po.yb??base+(po.gable?2.5:2.48),o={...po,p:po.p??(porchHi?.13:.28),yb,noHip:porchHi||po.noHip};if(po.gable){const g=po.gable,q=(po.x1-po.x0)/2*g.p+yb-top;g.into=fl===1&&ax==='x'&&yb>top-.6?Math.max(0,q/(rf.p||.5)+(0))+.2:0;if(fl===1&&ax==='x'&&yb<=top-.6)g.into=0}b.porch2(po.x0,po.x1,z1,base,po.dp,dx,o);
      const ap=(f,x,y=0)=>{if(x>po.x0+.6&&x<po.x1-.6&&Math.abs(x-dx)>1.25)place(b,f,x,base-.02,z1+.55,y,-1)};const n0=b.pieces.length;for(const x of[dx-1.9,dx+1.9])if(r()<.75)ap(F.rocker(r,b.P,h.pc),x,(r()-.5)*.3);if(po.x1-po.x0>7)ap(F.bench(r,b.P,1.3),dx+(dx<0?3.6:-3.6));ap(F.pot(r,b.P),dx+1.3);for(const p of b.pieces.slice(n0))p.in=0}
  else b.entry(dx,z1,base,h.entry||{});
  {const n0=b.pieces.length;place(b,F.mat(r,b.P,.75,.45,'#8a7458'),dx,base-.02+(po?0:0),z1+.42,0,-1);for(const p of b.pieces.slice(n0))p.in=0}
  b.number(dx-.85-(h.nx||0),base+1.75,z1+(/log|brick|stone/.test(st.m)?.0:.0),spec.no||214);
  const be=pl.floors[0].ext.find(e=>e.s==='z0'&&e.glass),bk=h.back||'deck';let bx0=be.at-1.9,bx1=be.at+3;for(const w of WV)if(w.g.s==='z0'){if(w.a>be.at)bx1=Math.min(bx1,w.a-.15);else bx0=Math.max(bx0,w.c+.15)}if(bx1-bx0<3)b.rear(be.at,z0,base,0,0,{kind:'step'});else b.rear(be.at,z0,base,Math.max(bx0,x0+.1),Math.min(bx1,x1-.05),{kind:bk,dp:h.deck});
  // meter, hose, air conditioner on a side wall without a wing
  {const s=WV.some(w=>w.g.s==='x0')||h.chim?.s==='x0'||(h.bays||[]).some(y=>y.s==='x0')?1:-1,X=s*W/2,Z=z0+1.1;if(!WV.some(w=>w.g.s===(s<0?'x0':'x1'))){const n0=b.pieces.length;place(b,F.acunit(r,b.P),X+s*.65,0,Z+.2,s*H2,-1);for(const p of b.pieces.slice(n0))p.in=0;b.add('box','metal_painted','#a8aca8',.14,.42,.26,X+s*.075,1.35,Z+1.5,{sup:'trim',hp:25,nocol:1});b.add('cyl','plastic','#a9bfcf',.17,.09,.17,X+s*.17,1.42,Z+1.5,{r:[0,0,H2],sup:'trim',hp:8,nocol:1,snd:'glass'})}}
  for(const q of b.R)b.furnish(q);
  b.front=dx;return b.done()}
Object.assign(B.prototype,{
  flatRoof(x0,x1,z0,z1,y,o,join){const st=this.st,h=o.h||.4,ov=o.e||0;if(ov>.15){this.slab(x0-(join==='x0'?0:ov),x1+(join==='x1'?0:ov),z0-ov,z1+ov,null,(a,c,d,e)=>this.flat(st.rk,'@roof','painted_wood','@trim',a,c,d,e,y+.26,.24,{sup:'roof',in:0,hp:70}));for(const[a,c,d,e]of[[x0-ov,x1+ov,z1+ov,z1+ov+.03],[x0-ov,x1+ov,z0-ov-.03,z0-ov],[x0-ov-.03,x0-ov,z0-ov,z1+ov],[x1+ov,x1+ov+.03,z0-ov,z1+ov]]){if(join==='x0'&&c<x0-ov+.01||join==='x1'&&a>x1+ov-.01)continue;this.bb('metal_painted','@trim',a,c,y-.0,y+.31,d,e,{sup:'trim',hp:30,nocol:1})}this.h=Math.max(this.h,y+.3);return}
    this.slab(x0+T,x1-T,z0+T,z1-T,null,(a,c,d,e)=>this.flat(st.rk,'@roof',null,null,a,c,d,e,y+.1,.1,{sup:'roof',in:0,hp:60}));
    for(const[k,a,c,d,e]of[['z1',x0,x1,z1-T,z1],['z0',x0,x1,z0,z0+T],['x0',x0,x0+T,z0+T,z1-T],['x1',x1-T,x1,z0+T,z1-T]]){if(join===k)continue;const L2=Math.max(c-a,e-d),n=Math.ceil(L2/2.4),al=k[0]==='z';for(let i=0;i<n;i++)this.bb(st.m,'@wall',al?a+L2*i/n:a,al?a+L2*(i+1)/n:c,y,y+h,al?d:d+L2*i/n,al?e:d+L2*(i+1)/n,{sup:'wall',hp:80,b:0});this.bb('metal_painted','@trim',a-.03,c+.03,y+h,y+h+.05,d-.03,e+.03,{sup:'trim',hp:30,nocol:1})}this.h=Math.max(this.h,y+h)},
  // front or side wing with a hipped outer end that runs into the main roof
  wingHip(q,s,y,p,e,into,o){const{x0,x1,z0,z1}=q,W=x1-x0,D=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,G={gutter:1,ds:[1]},rm=this.st.rk,al=s[0]==='z',half=(al?W:D)/2,len=al?D:W,yo={z1:0,z0:PI,x1:H2,x0:-H2}[s],c=Math.cos(yo),n=Math.sin(yo),out=al?[cx,s==='z1'?z1:z0]:[s==='x1'?x1:x0,cz];
    this.plane(yo,out[0],out[1],y,p,[-half,1],[half,-1],half,e,rm,'@roof',G);const mx=[out[0]-n*len/2,out[1]-c*len/2];
    for(const k of[-1,1]){const yw=yo+k*H2,X=mx[0]+k*half*c,Z=mx[1]-k*half*n;this.plane(yw,X,Z,y,p,k>0?[-len/2,1]:[-len/2-into,0],k>0?[len/2+into,0]:[len/2,-1],half,e,rm,'@roof',{...G,ds:[],cuts:[k>0?[len/2,len/2+into+1]:[-len/2-into-1,-len/2]]})}},
  chimSide(s,x,z,y1,m,top){const al=s[0]==='x',sg=s==='x1'?1:-1,w=.62,ex=k=>({sup:k?'wall':'found',hp:k?170:1e9,b:0}),bx=(W2,y0,yy,k,d=w)=>this.bb(m[0],m[1],x-sg*0-d/2,x+d/2,y0,yy,z-W2/2,z+W2/2,ex(k));const hb=Math.min(2.4,top-.6);bx(1.7,-.5,hb/2,0);bx(1.7,hb/2,hb,1);for(const k of[-1,1])this.add('wedge',m[0],m[1],.4,.55,w,x,hb+.275,z+k*.65,{r:[0,k>0?-H2:H2,0],...ex(1)});const n=Math.ceil((y1-hb)/1.4);for(let i=0;i<n;i++)bx(.9,hb+(y1-hb)*i/n,hb+(y1-hb)*(i+1)/n,1);
    this.bb(m[0],m[1],x-w/2-.05,x+w/2+.05,y1-.32,y1-.14,z-.5,z+.5,{sup:'trim',hp:80,b:0});this.bb('concrete','#b8b2a6',x-w/2-.08,x+w/2+.08,y1,y1+.08,z-.53,z+.53,{sup:'trim',hp:60});for(const k of[-.2,.2])this.add('cyl','stucco','#b0694a',.2,.32,.2,x,y1+.24,z+k,{sup:'trim',hp:20,snd:'ceramic'});this.h=Math.max(this.h,y1+.4);this.grow(Math.min(0,x-w/2),Math.max(0,x+w/2),z-1,z+1)}
});

function row(spec){const r=spec.rng,st={rk:'roof_asphalt',rc:'#5a5a5c',...ROWS[spec.style]},W=6.2,D=12.6,b=mk(spec,'row',st.n+' row house',st),F0=3;b.w=W;b.d=D;const pl=planRow(W,D,r,st.fl),x=W/2,z=D/2;
  // no side windows: neighbours share those walls
  b.block=[];for(let f=0;f<3;f++)for(const s of['x0','x1'])b.block.push({s,fl:f,a:-9,b:9});
  b.volume({x0:-x,x1:x,z0:-z,z1:z,b:st.b,F:F0,floors:pl.floors,noCorner:1});const top=st.b+F0*st.fl;b.parapet(-x,x,-z,z,top,.55);
  b.bb('painted_wood',st.t,-x,x,top-.28,top-.02,z+.001,z+.22,{sup:'trim',hp:40,nocol:1});b.bb('painted_wood',st.t,-x-.03,x+.03,top,top+.12,z+.001,z+.42,{sup:'trim',hp:40,nocol:1});for(let i=0;i<7;i++){const xx=-x+.3+i*(W-.6)/6;b.bb('painted_wood',st.t,xx-.06,xx+.06,top-.42,top-.02,z+.002,z+.34,{sup:'trim',hp:15,nocol:1})}
  b.bb('stone',st.m==='stone'?st.c:'#b8b0a0',1.1,2.4,-.5,st.b-.02,z,z+1,{sup:'found',hp:1e9,snd:'concrete'});b.steps(1.75,z+1,1.3,st.b-.02,'stone',st.m==='stone'?st.c:'#b8b0a0');b.porchLight(.95,st.b+1.95,z);
  for(const k of[1.08,2.42])b.bb('metal_painted','#1c1c1c',k-.02,k+.02,st.b-.02,st.b+.9,z+.06,z+.1,{hp:30,sup:'trim'}),b.bb('metal_painted','#1c1c1c',k-.02,k+.02,st.b-.02,st.b+.9,z+.9,z+.94,{hp:30,sup:'trim'}),b.bb('metal_painted','#1c1c1c',k-.025,k+.025,st.b+.88,st.b+.93,z+.02,z+.98,{hp:30,sup:'trim'});
  const L=.8,sl=Math.atan2(st.b,L);b.bb('concrete','#b0aca2',-2.3,-.9,-.5,st.b-.02,-z-.9,-z,{sup:'found',hp:1e9,snd:'concrete'});b.solidRamps.push({p:[-1.6,st.b/2-.05,-z-.9-L/2],s:[1.3,.1,Math.hypot(st.b,L)],r:[-sl,0,0]});for(let i=1;i<=3;i++)b.bb('concrete','#b0aca2',-2.3,-.9,-.5,st.b*(1-i/4),-z-.9-i*.28,-z-.9-(i-1)*.28,{sup:'found',hp:1e9,snd:'concrete'});b.grow(-2,0,-z-1.8,-z);
  for(const q of b.R)b.furnish(q);b.front=1.75;return b.done()}

// ---- stores: a sales floor, a back room and a washroom behind a glazed front
function shell(spec,kind,name,o){const st={b:.16,t:'#d8d2c2',rk:'roof_asphalt',rc:'#5c5c5e',win:'case',...o},b=mk(spec,kind,name,st),W=o.w,D=o.d,F0=o.F||3.7,w=W/2,d=D/2,bd=o.back||3.2,zk=-d+bd,dx=o.dx||0;b.w=W;b.d=D;b.openLate=o.late?1:0;
  const dbl=o.dbl?1.7:1.05,rooms=o.rooms||[{n:'shop',k:'sales',r:[-w,w,zk,d],fm:o.fm,wm:o.wm},{n:'back room',k:'back',r:[-w,w-2.2,-d,zk]},{n:'washroom',k:'bath',r:[w-2.2,w,-d,zk]}];
  b.volume({x0:-w,x1:w,z0:-d,z1:d,b:st.b,F:F0,shopWin:!o.noShop,floors:[{rooms,doors:o.doors||[{a:'shop',b:'back room',at:o.bdx??0,ax:'x'},{a:'back room',b:'washroom',at:-d+1.2,w:.8}],ext:[{s:'z1',n:rooms[0].n,at:dx,w:dbl,h:2.2,glass:1,dc:o.d2||'#2a3432'},{s:'z0',n:(rooms.find(q=>q.k==='back')||rooms[1]).n,at:-w+1.2,h:2.1,dc:'#5a6468',dm:'metal_painted'}]}],noCorner:o.noCorner});
  const top=st.b+F0;if(o.roof!=='own')b.parapet(-w,w,-d,d,top,.75);
  b.steps(dx,d,2.4,st.b);b.bb('concrete','#a8a49a',dx-1.3,dx+1.3,-.4,st.b-.02,d+.0,d+.9,{sup:'found',hp:1e9,snd:'concrete'});{const e=-w+1.2;b.bb('concrete','#a8a49a',e-.8,e+.8,-.4,st.b-.03,-d-.9,-d,{sup:'found',hp:1e9,snd:'concrete'});b.grow(e,e,-d-1.2,-d)}
  if(o.awn){const a=o.awn;for(let i=0,n=Math.ceil((W-.6)/1.6);i<n;i++){const ww=(W-.6)/n;b.add('box','fabric',i%2?a[0]:a[1],ww-.002,.03,1.35,-w+.3+ww*(i+.5),st.b+2.84,d+.63,{r:[.42,0,0],sup:'trim',hp:12,nocol:1,snd:'fabric'})}}
  b.sign(o.sign,0,top+.12,d+.1,Math.min(W-1,o.sign.length*.62+1),.72,o.sg||{});for(const x of[-w+.5,w-.5])b.porchLight(x,st.b+2.4,d);
  const back=b.R.find(q=>q.k==='back');for(const q of b.R)b.prep(q);b.S=b.R[0];b.fin=()=>{for(const q of b.R)if(q!==b.S)b.furnish(q);if(!o.noTube)b.lightOf(b.S,1);delete b.S;delete b.fin;b.front=dx;return b.done()};return b}
const gridShelves=(b,q,kind,o={})=>{const r=b.r,W=q.i1-q.i0,L=o.L||2.4,ro=Math.floor((q.k1-q.k0-(o.front||3)-(o.back||1.3)+1.2)/2.1),co=Math.max(1,Math.floor((W-2.2)/(L+.0)));for(let i=0;i<ro;i++)for(let j=0;j<co;j++){const x=q.i0+W/2+(j-(co-1)/2)*(L+.07),z=q.k0+(o.back||1.3)+.45+i*2.1;b.center(q,F.gondola(r,b.P,L,o.h||1.5,[].concat(kind)[i%[].concat(kind).length]),x,z,0)}};
const S={
 grocery(s){const b=shell(s,'store','Grocery',{w:15,d:14,m:'brick',c:'#a86a54',sign:s.txt||'HOLLOW MARKET',awn:['#2f6f4a','#e8e2d0'],dbl:1,late:1,sg:{c:'#1c4630'}}),q=b.S,r=b.r,P=b.P;for(let i=0;i<2;i++)b.along(q,F.till(r,P,1.9),{s:i?'x1':'x1'});b.along(q,F.cooler(r,P,2.4),{s:'x0'});b.along(q,F.cooler(r,P,2.4),{s:'x0'});gridShelves(b,q,['food','drink','food'],{front:3.4});for(let i=0;i<2;i++)b.along(q,F.wallshelf(r,P,2.4),{s:['z0','x0']});b.along(q,F.crate(r,P),{s:'z1'});b.along(q,F.crate(r,P),{s:'z1'});b.along(q,F.clock(r,P));return b.fin()},
 diner(s){const b=shell(s,'store','Diner',{w:15,d:9.5,m:'metal_painted',c:'#b8c4c4',t:'#b03028',sign:s.txt||"RUBY'S DINER",late:1,F:3.4,dx:0,back:2.9,fm:['tile_checker','#ffffff'],wm:['plaster','#d8c8a8'],bdx:5.4,sg:{c:'#7a1c1a',lc:'#ff9a80'}}),q=b.S,r=b.r,P=b.P,y=q.y0;
   // counter with stools
   const L=6.6,cz=q.k0+2.0,cx=-1.6;const k=kit(L,.62,1.06);k.b('metal_painted','#b03028',L,.95,.4,0,0,-.05);k.b('metal_brushed','#c8c8c6',L+.02,.12,.42,0,.35,-.05,{nocol:1});k.b('stone','#d8d4c8',L+.1,.05,.62,0,.95,0);for(let i=0;i<4;i++){k.y('plastic',i%2?'#b8322a':'#e0b43a',.055,.17,-2.4+i*1.6,1,.1,{nocol:1});k.y('metal_brushed','#ccc',.07,.09,-2.25+i*1.6,1,.12,{nocol:1})}b.center(q,k,cx,cz,0);for(let i=0;i<7;i++)b.center(q,F.stool(r,P,.72,'#a02a24'),cx-L/2+.5+i*.94,cz+.62,0,{m:-.08});
   b.center(q,F.till(r,P,1.1,'#8a3a30'),cx+L/2+.75,cz,0,{m:-.05});for(const[n,x]of[['fridge',-6.2],['stove',-5.2],['counter',-4.5],['sink',-3.7],['counter',-2.9],['counter',-2.2]]){const f=F[n](r,{...P,cab:'#b8bcb8',top:'#8a8c8a'});b.center(q,f,x,q.k0+f.d/2+.012,0,{m:-.02})}
   for(let i=0;i<4;i++){const x=q.i0+1.0+i*3.55;if(Math.abs(x)<1.2)continue;for(const e of[0,1]){}}
   for(const x of[-5.9,-2.85,2.85,5.9]){const z=q.k1-.75;b.center(q,F.table(r,{...P,wood:'#c8c0b0'},.72,1.15,'plastic'),x,z,0);b.center(q,F.booth(r,P),x-.78,z,H2,{m:-.03});b.center(q,F.booth(r,P),x+.78,z,-H2,{m:-.03})}
   b.along(q,F.jukebox(r,P),{s:['x1','x0']});b.along(q,F.clock(r,P),{s:'z0'});b.along(q,F.frame(r,P));b.along(q,F.frame(r,P));return b.fin()},
 gas(s){const b=shell(s,'gas','Gas station',{w:10,d:8,m:'stucco',c:'#dcd6c6',sign:s.txt||'PINE GAS',late:1,F:3.3,back:2.6,sg:{c:'#a8281e'}}),q=b.S,r=b.r,P=b.P;b.along(q,F.till(r,P,1.8),{s:'x1'});b.along(q,F.cooler(r,P,2.4),{s:'x0'});b.center(q,F.gondola(r,P,2.4,1.4,'food'),0,q.k0+1.7,0);b.along(q,F.wallshelf(r,P,2.4,1.9,'tools'),{s:'z0'});b.along(q,F.crate(r,P));
   // canopy
   const z=8+3.2,Hc=4.6,o={hp:120,sup:'wall',snd:'metal'};for(const x of[-3.4,3.4]){b.add('box','metal_painted','#d8d4c8',.32,Hc+.4,.32,x,(Hc-.4)/2,z,o);b.bb('concrete','#a8a49a',x-1.4,x+1.4,-.4,.16,z-.6,z+.6,{sup:'found',hp:1e9,snd:'concrete',b:.02});for(const k of[-.95,.95])place(b,F.pump(r,P),x+k,.16,z,0);b.extLights.push({p:[x,Hc-.4,z],c:'#e8f0ff',i:26,r:13});b.add('box','plastic','#f0f6ff',1.5,.05,.7,x,Hc-.02,z,{e:5,hp:5,snd:'glass',sup:'trim',nocol:1})}
   for(let i=0;i<5;i++)for(let j=0;j<3;j++)b.bb('metal_painted','#e4e0d4',-5+i*2,-3+i*2,Hc+.005,Hc+.3,z-3+j*2,z-1+j*2,{hp:60,sup:'roof',b:0,snd:'metal'});for(const k of[-1,1])b.bb('metal_painted','#a8281e',-5.05,5.05,Hc-.02,Hc+.42,z+k*3.03-.03,z+k*3.03+.03,{hp:40,sup:'trim',nocol:1,snd:'metal'}),b.bb('metal_painted','#a8281e',k*5.03-.03,k*5.03+.03,Hc-.02,Hc+.42,z-3,z+3,{hp:40,sup:'trim',nocol:1,snd:'metal'});b.grow(-5.1,5.1,4,z+3.1);
   place(b,F.gascan(r,P),4.2,.0,4.4,.4);place(b,F.tyres(r,P),-4.4,0,4.5,0);return b.fin()},
 hardware(s){const b=shell(s,'store','Hardware store',{w:12,d:12,m:'clapboard',c:'#7c8a7a',sign:s.txt||'HARDWARE',awn:['#8a3a2a','#8a3a2a'],sg:{c:'#5a2a1c'}}),q=b.S,r=b.r,P=b.P;b.along(q,F.till(r,P,2.2),{s:'x1'});gridShelves(b,q,'tools',{front:3.3,h:1.7});b.along(q,F.wallshelf(r,P,2.4,2.1,'tools'),{s:'x0'});b.along(q,F.wallshelf(r,P,2.4,2.1,'tools'),{s:'x0'});b.along(q,F.workbench(r,P),{s:['x1','z0']});b.along(q,F.mower(r,P),{s:['z1','x1']});b.along(q,F.barrel(r,P),{corner:1});return b.fin()},
 bar(s){const b=shell(s,'store','Bar',{w:11,d:12,m:'brick',c:'#7d3f32',sign:s.txt||'THE LANTERN',F:3.5,fm:['floor_wood','#6a4a34'],wm:['wood_worn','#7a5640'],noTube:1,sg:{c:'#1c1410',tc:'#ff9a4a',lc:'#ff9a50',e:3}}),q=b.S,r=b.r,P=b.P;const x=q.i0+1.55,z=(q.k0+q.k1)/2-.5,L=5;const k=kit(L,.65,1.1);k.b('wood_grain','#4a2a1a',L,1.02,.45,0,0,-.05);for(let i=0;i<5;i++)k.b('wood_grain','#5a3422',.85,.7,.016,-2+i,.15,.185,{nocol:1});k.b('wood_worn','#6a4028',L+.1,.06,.65,0,1.02,0);k.y('metal_brushed','#c8a850',.04,L,0,.2,.3,{r:[0,0,H2],nocol:1});k.ps[k.ps.length-1].p[1]=.2;for(let i=0;i<3;i++)k.y('metal_brushed','#d0b060',.05,.28,-.3+i*.3,1.08,-.1,{nocol:1});for(let i=0;i<4;i++)k.y('plastic','#c8d4d8',.07,.13,-2+i*1.2+.2,1.08,.12,{nocol:1,snd:'glass',hp:4});b.center(q,k,x,z,H2);
   for(let i=0;i<5;i++)b.center(q,F.stool(r,P,.78,'#5a2420'),x+.68,z-2+i,0,{m:-.05});b.along(q,F.bottleshelf(r,P,2.4),{s:'x0',mid:1});b.along(q,F.bottleshelf(r,P,1.8),{s:'x0'});for(const l of b.lights)l.keep=1;const pt=b.center(q,F.pool(r,P),2.4,q.k0+2.4,0);if(pt){const g=F.ceil(r,P,q.y1-q.y0-.4);g.lights[0].keep=1;g.lights[0].i=14;place(b,g,pt.x,q.y0+.4,pt.z,0,q.i)}for(const[a,c]of[[1.2,1.6],[3.6,1.2],[3.4,3.6]]){const f=F.round(r,P,.8,'#5a3826'),e=b.center(q,f,a,c,0);if(e)b.chairs(q,e,f,2)}b.along(q,F.jukebox(r,P),{s:['x1','z1']});b.along(q,F.piano(r,P),{s:['x1','z1']});for(let i=0;i<4;i++)b.along(q,F.frame(r,P));b.along(q,F.clock(r,P));{const g=F.ceil(r,P,q.y1-q.y0);g.lights[0].keep=1;g.lights[0].i=12;place(b,g,-1.2,q.y0,2.6,0,q.i)}return b.fin()},
 books(s){const b=shell(s,'store','Bookshop',{w:9,d:11,m:'board_batten',c:'#3f5a54',t:'#d8c48a',sign:s.txt||'BOOKS',fm:['floor_wood','#a07850'],wm:['plaster','#b8a888'],noTube:1,sg:{c:'#26443e'}}),q=b.S,r=b.r,P=b.P;b.along(q,F.till(r,P,1.7),{s:'x1'});gridShelves(b,q,'books',{front:3.6,L:2,h:1.7});for(let i=0;i<9;i++)b.along(q,F.bookshelf(r,P,1,2.1),{s:i%2?'x0':['x1','z0']});b.along(q,F.armchair(r,P),{s:['z1','x0']});b.along(q,F.floorlamp(r,P),{s:['z1','x0']});b.along(q,F.armchair(r,P),{s:['z1','x1']});b.lightOf(q);b.along(q,F.radio(r,P).h?F.night(r,P):F.night(r,P));return b.fin()},
 laundry(s){const b=shell(s,'store','Laundromat',{w:9.5,d:11,m:'stucco',c:'#a8c0c4',sign:s.txt||'COIN LAUNDRY',late:1,fm:['tile_white','#c4ccc8'],sg:{c:'#1c4a66',lc:'#a8d8ff'}}),q=b.S,r=b.r,P=b.P;for(let i=0;i<7;i++)b.along(q,F.washer(r,P),{s:'x0',corner:1});for(let i=0;i<4;i++)b.along(q,F.dryers(r,P,1.4),{s:'x1',corner:1});const z=(q.k0+q.k1)/2;for(const k of[-1.2,1.1]){b.center(q,F.table(r,{...P,wood:'#d0d4d0'},1.8,.8,'plastic'),0,z+k,0)}b.along(q,F.bench(r,P,1.6),{s:'z1'});b.along(q,F.wallshelf(r,P,1.2,1.7,'pharm'),{s:'z0'});b.along(q,F.clock(r,P));b.along(q,F.board(r,P));b.along(q,F.bin(r,P));return b.fin()},
 thrift(s){const b=shell(s,'store','Thrift store',{w:10,d:12,m:'clapboard',c:'#b8946a',t:'#3a2c22',sign:s.txt||'SECOND CHANCE',awn:['#6a3f7a','#d8d0c0'],fm:['carpet','#8a7c6c'],sg:{c:'#4a2c58'}}),q=b.S,r=b.r,P=b.P;b.along(q,F.till(r,P,1.7),{s:'x1'});for(const[x,z]of[[-2,q.k0+1.7],[1.2,q.k0+1.7],[-2,q.k0+3.5]])b.center(q,F.rack(r,P,1.8),x,z,0);b.center(q,F.clothtable(r,P),1.2,q.k0+3.6,0);for(const x of[-3.2,3])b.center(q,F.mannequin(r,P),x,q.k1-.6,.3);b.along(q,F.rack(r,P,1.6),{s:'x0'});b.along(q,F.sofa(r,P,1.7),{s:'x0'});b.along(q,F.wardrobe(r,P));b.along(q,F.dresser(r,P));b.along(q,F.mirror(r,P,.6,.9));b.along(q,F.floorlamp(r,P));b.along(q,F.tv(r,P));b.along(q,F.boxes(r,P));b.along(q,F.frame(r,P));b.along(q,F.frame(r,P));return b.fin()},
 pharmacy(s){const b=shell(s,'store','Pharmacy',{w:10.5,d:11.5,m:'brick',c:'#c4bcae',sign:s.txt||'PHARMACY',late:1,awn:['#2f7a5a','#2f7a5a'],fm:['tile_white','#ccd0cc'],sg:{c:'#14523a',lc:'#b0ffd8'}}),q=b.S,r=b.r,P=b.P;b.center(q,F.till(r,P,4.4,'#c8c4b8'),-1.4,q.k0+1.5,0);for(let i=0;i<2;i++)b.along(q,F.wallshelf(r,P,2,2.1,'pharm'),{s:'z0'});gridShelves(b,q,'pharm',{back:3.1,front:2.6,L:2.2});b.along(q,F.wallshelf(r,P,2.4,2,'pharm'),{s:'x0'});b.along(q,F.wallshelf(r,P,2.4,2,'pharm'),{s:'x1'});b.along(q,F.cooler(r,P,1.6),{s:'x1'});b.along(q,F.clock(r,P));b.along(q,F.chair(r,P),{s:'z1'});b.along(q,F.chair(r,P),{s:'z1'});return b.fin()},
 police(s){const w=7,d=5.5,b=shell(s,'store','Police station',{w:14,d:11,m:'brick',c:'#9a8a78',sign:s.txt||'POLICE',late:1,dx:-3,F:3.5,noShop:0,sg:{c:'#16294a',tc:'#dfe8ff',lc:'#a8c4ff'},
   rooms:[{n:'front desk',k:'sales',r:[-w,1,-1,d],fm:['tile_white','#a8aca8']},{n:'office',k:'office',r:[1,w,-1,d]},{n:'back room',k:'back',r:[-w,-2.2,-d,-1]},{n:'corridor',k:'hall',r:[-2.2,1,-d,-1]},{n:'cell',k:'cell',r:[1,4,-d,-1]},{n:'cell 2',k:'cell',r:[4,w,-d,-1]}],
   doors:[{a:'front desk',b:'office',at:0},{a:'front desk',b:'corridor',at:-.6,ax:'x'},{a:'corridor',b:'back room',at:-2.2},{a:'corridor',b:'cell',at:-3.2,dc:'#4a5258'},{a:'office',b:'cell 2',at:5.4,ax:'x',dc:'#4a5258'}]}),q=b.S,r=b.r,P=b.P;b.center(q,F.till(r,P,3.4,'#5a4430'),-2.6,1.2,0);b.center(q,F.officechair(r,P),-2.4,.45,.2);for(let i=0;i<3;i++)b.along(q,F.chair(r,P),{s:'x0'});b.along(q,F.board(r,P));b.along(q,F.filecab(r,P),{s:'z0'});b.along(q,F.plant(r,P),{corner:1});b.along(q,F.clock(r,P));b.along(q,F.frame(r,P));return b.fin()},
 workshop(s){const b=shell(s,'store','Auto workshop',{w:12,d:11,m:'corrugated',c:'#8a9498',t:'#b03a2a',sign:s.txt||'TOWN GARAGE',F:4,noShop:1,noCorner:1,dx:-4.4,back:2.9,sg:{c:'#7a2418'},rooms:[{n:'shop',k:'shop',r:[-6,6,-2.6,5.5]},{n:'back room',k:'back',r:[-6,2.6,-5.5,-2.6]},{n:'washroom',k:'bath',r:[2.6,6,-5.5,-2.6]}],doors:[{a:'shop',b:'back room',at:-1,ax:'x'},{a:'back room',b:'washroom',at:-4,w:.8}]});return b},
};
// the workshop needs its big doors before the walls go up
S.workshop=s=>{const st={b:.1,t:'#b03a2a',m:'corrugated',c:'#8a9498',rk:'roof_metal',rc:'#6a6e72',win:'ribbon'},b=mk(s,'store','Auto workshop',st),w=6,d=5.5;b.w=12;b.d=11;b.openLate=1;const r=b.r,P=b.P;b.volume({x0:-w,x1:w,z0:-d,z1:d,b:st.b,F:4,slabOnGround:1,noCorner:1,floors:[{rooms:[{n:'workshop',k:'shop',r:[-w,w,-2.4,d]},{n:'back room',k:'back',r:[-w,2.8,-d,-2.4]},{n:'washroom',k:'bath',r:[2.8,w,-d,-2.4]}],doors:[{a:'workshop',b:'back room',at:-1,ax:'x'},{a:'workshop',b:'washroom',at:4.4,ax:'x',w:.8}],ext:[{s:'z1',n:'workshop',at:-1.9,w:3.2,h:3,type:'garage',open:1,dc:'#b8b4a8'},{s:'z1',n:'workshop',at:1.9,w:3.2,h:3,type:'garage',dc:'#b8b4a8'},{s:'z1',n:'workshop',at:-5.1,w:.95,h:2.1,dc:'#7a2418'},{s:'z0',n:'back room',at:-4.6,h:2.1,dc:'#5a6468',dm:'metal_painted'}]}]});
  b.roof('x',[[-d,0],[0,d*.22],[d,0]],-w,w,4.1,.4,.3,'roof_metal','#7a7e82',{});b.sign(s.txt||'TOWN GARAGE',0,3.68,d+.1,6,.62,{c:'#7a2418'});b.porchLight(-4.3,2.4,d);const q=b.R[0];b.prep(q);q.occ.push([-3.4,-.4,-.9,d]);
  // two-post lift
  for(const x of[.5,3.4]){b.bb('metal_painted','#c8a024',x-.12,x+.12,.1,3.1,.9,1.15,{in:1,hp:150,snd:'metal'})}b.bb('metal_painted','#c8a024',.38,3.52,3.1,3.25,.9,1.15,{in:1,hp:120,snd:'metal'});q.occ.push([.2,3.7,.5,1.5]);
  b.steps(-5.1,d,1.2,st.b);for(const q of b.R)b.furnish(q);b.front=-1.9;return b.done()};
S.church=s=>{const st={b:.5,t:'#f0ece0',d:'#6a2a22',m:'clapboard',c:'#ece8dc',rk:'roof_shake',rc:'#5a5c60',win:'grid',p:1},b=mk(s,'church','Church',st),r=b.r,P=b.P,w=5,d=9;b.w=10;b.d=18;b.openLate=0;
  b.volume({x0:-w,x1:w,z0:-d,z1:d,b:st.b,F:5.2,win:{w:.95,h:2.9,s:1.1,c:2,r:4},floors:[{rooms:[{n:'nave',k:'nave',r:[-w,w,-5.6,6.2]},{n:'vestibule',k:'hall',r:[-w,w,6.2,d]},{n:'vestry',k:'back',r:[-w,w,-d,-5.6]}],doors:[{a:'nave',b:'vestibule',at:0,ax:'x',w:1.7,h:2.5,gap:1},{a:'nave',b:'vestry',at:3.4,ax:'x'}],ext:[{s:'z1',n:'vestibule',at:-.46,w:.92,h:2.4},{s:'z1',n:'vestibule',at:.46,w:.92,h:2.4,flip:1,swing:1},{s:'z0',n:'vestry',at:-3.4}]}]});
  const top=5.7;b.roof('z',[[-w,0],[0,w*1.05],[w,0]],-d,d,top,.4,.35,st.rk,st.rc,{});
  // steeple over the front
  const tw=1.45,tz=d-1.9,y0=top+2.6,yh=6.4;for(let k=0;k<3;k++){const a=y0+yh*k/3,c=y0+yh*(k+1)/3;b.bb('clapboard',st.c,-tw,0,a,c,tz+tw-T,tz+tw,{b:0,sup:'roof',hp:60});b.bb('clapboard',st.c,0,tw,a,c,tz+tw-T,tz+tw,{b:0,sup:'roof',hp:60});b.bb('clapboard',st.c,-tw,tw,a,c,tz-tw,tz-tw+T,{b:0,sup:'roof',hp:60});for(const x of[-tw,tw-T])b.add('box','clapboard',st.c,2*tw-2*T,c-a,T,x+T/2,(a+c)/2,tz,{r:[0,x<0?-H2:H2,0],b:0,sup:'roof',hp:60})}
  const yt=y0+yh;b.bb('painted_wood',st.t,-tw-.14,tw+.14,yt,yt+.16,tz-tw-.14,tz+tw+.14,{sup:'roof',hp:50});let dia=2.9,yy=yt+.16;for(let i=0;i<5;i++){const h=1.35-.1*i;b.add('cone','roof_shake',st.rc,dia,h,dia,0,yy+h/2,tz,{sup:'roof',hp:40});dia*=.6;yy+=h}b.bb('metal_brushed','#c8b070',-.03,.03,yy,yy+1.1,tz-.03,tz+.03,{sup:'trim',hp:20,nocol:1});b.bb('metal_brushed','#c8b070',-.3,.3,yy+.65,yy+.72,tz-.028,tz+.028,{sup:'trim',hp:20,nocol:1});for(let i=0;i<6;i++)b.add('box','painted_wood','#3a3c3e',1.1,.03,.16,0,yt-1.9+i*.24,tz+tw+.02,{r:[.6,0,0],sup:'trim',hp:8,nocol:1});b.h=yy+1.1;
  b.use.push({p:[1.8,1.7,d-.4],r:1,t:'bell',label:'Bell rope'});b.add('cyl','fabric','#c4b48c',.03,2.6,.03,1.8,3.2,d-.6,{in:1,nocol:1,hp:6});b.use[b.use.length-1].p=[1.8,2,d-.6];
  b.steps(0,d,3,st.b);b.bb('concrete','#b0aca2',-1.6,1.6,-.5,st.b-.02,d,d+.01,{sup:'found',hp:1e9});b.porchLight(1.5,2.9,d);b.porchLight(-1.5,2.9,d);b.bb('concrete','#b0aca2',-4.1,-2.7,-.5,st.b-.02,-d-.9,-d,{sup:'found',hp:1e9,snd:'concrete'});b.solidRamps.push({p:[-3.4,.2,-d-1.3],s:[1.3,.1,.95],r:[-.6,0,0]});b.grow(-4,0,-d-1.7,-d);
  const q=b.R[0];b.prep(q);for(let i=0;i<7;i++)for(const x of[-2.75,2.75])b.center(q,F.pew(r,P,3.1),x,4.6-i*1.15,PI,{force:1});b.center(q,F.altar(r,P),0,-4.6,0,{force:1});b.center(q,F.pulpit(r,P),-2.7,-3.9,.3,{force:1});b.center(q,F.rug(r,P,1.3,9),0,1,0,{force:1});b.center(q,F.piano(r,P),3.6,-4.4,-.5,{force:1});for(const p of b.pieces.slice(-40))if(p.m==='rug'){p.m='carpet';p.c='#7a2226'}
  for(const z of[-3,1,4.6]){const g=F.ceil(r,P,3.6);g.lights[0].i=22;g.lights[0].r=10;g.ps[1]&&0;place(b,g,0,q.y0+0,z,0,q.i);b.add('cyl','metal_painted','#222',.02,1.4,.02,0,q.y0+4.29,z,{in:1,nocol:1,hp:10});b.lights[b.lights.length-1].sw=[1.2,q.y0+1.2,q.k1-.01]}
  for(let i=0;i<4;i++)b.along(q,F.candles(r,P).h?F.frame(r,P):0);b.furnish(b.R[1]);b.furnish(b.R[2]);b.front=0;return b.done()};
S.barn=s=>{const st={b:.08,t:'#e4dcc8',d:'#6a2a22',m:'barnwood',c:'#a8483a',rk:'roof_metal',rc:'#7a7672',win:'grid'},b=mk(s,'barn','Barn',st),r=b.r,P=b.P,w=6,d=8,F0=4;b.w=12;b.d=16;const inner=['barnwood','#a89078'];
  b.volume({x0:-w,x1:w,z0:-d,z1:d,b:st.b,F:F0,noCeil:1,barn:1,slabOnGround:1,win:{w:.8,h:.8,s:1.9,c:2,r:2},floors:[{rooms:[{n:'barn',k:'barn',r:[-w,w,-d,d]}],doors:[],ext:[{s:'z1',n:'barn',at:0,w:3.6,h:3.2,type:'gap'},{s:'z0',n:'barn',at:0,w:3,h:3,type:'gap'},{s:'x1',n:'barn',at:4.8,w:.95,dc:'#7a3a2a'}]}]});
  const a=2.4,y=st.b+F0;b.roof('z',[[-w,0],[-w+a,a*1.25],[0,a*1.25+(w-a)*.5],[w-a,a*1.25],[w,0]],-d,d,y,.35,.5,st.rk,st.rc,{inner});
  const q=b.R[0];b.prep(q);q.y1=y+4.8;
  // sliding doors parked open, posts, beams and the loft
  for(const[z,k]of[[d+.09,1]])for(const x of[-2.85,2.85]){b.add('box','barnwood',st.c,1.85,3.25,.07,x,st.b+1.65,z,{hp:70,sup:'wall'});for(const e of[-.85,.85])b.add('box','painted_wood',st.t,.14,3.25,.03,x+e,st.b+1.65,z+.05,{hp:15,nocol:1,sup:'trim'});b.add('box','painted_wood',st.t,.13,3.5,.026,x,st.b+1.65,z+.048,{r:[0,0,x<0?.5:-.5],hp:15,nocol:1,sup:'trim'})}b.bb('metal_painted','#2a2a2a',-3.9,3.9,3.4,3.46,d+.06,d+.16,{hp:60,sup:'trim',nocol:1});
  const ly=2.75;for(const x of[-2.6,2.6])for(const z of[-7.2,-3.6,0,3.6,7.2]){b.bb('wood_worn','#7a6048',x-.1,x+.1,st.b,z<=0?ly-.22:y+2.9,z-.1,z+.1,{in:1,hp:90,sup:'wall'});q.occ.push([x-.15,x+.15,z-.15,z+.15])}
  for(const z of[3.6,7.2])b.bb('wood_worn','#7a6048',-2.5,2.5,y+2.2,y+2.4,z-.09,z+.09,{in:1,hp:80,sup:'roof'});
  const sx=q.i1-1.05,zb=1.2+3.7;const hole=b.holeOf({x:sx,w:1,zb:.0+3.9,open:-1},ly-st.b);const Lf=(x0,x1,z0,z1)=>b.slab(x0,x1,z0,z1,null,(m,n,o,p)=>b.flat('floor_wood','#a08058','barnwood','#8a7058',m,n,o,p,ly,.14));Lf(q.i0,q.i1,q.k0,.15);for(const z of[-3.6,0])b.bb('wood_worn','#6a5038',q.i0,q.i1,ly-.34,ly-.14,z-.1,z+.1,{in:1,hp:80,sup:'floor'});
  const n=Math.ceil((ly-st.b)/.2);b.stair({x:sx,w:1,zb:.15+(n-1)*.255,open:-1},st.b,ly-st.b,[q]);const rx=sx-.06;b.bb('wood_worn','#7a6048',q.i0,rx,ly+.9,ly+.97,.02,.1,{in:1,hp:25,sup:'trim'});for(let x=q.i0+.1;x<rx;x+=.8)b.bb('wood_worn','#7a6048',x,x+.07,ly,ly+.9,.025,.095,{in:1,hp:20,sup:'trim',nocol:1});b.bb('wood_worn','#7a6048',q.i0,rx,ly+.45,ly+.51,.03,.09,{in:1,hp:20,sup:'trim',nocol:1});
  for(let i=0;i<16;i++){const x=-4.8+(i%5)*1.2,z=-7.2+Math.floor(i/5)*.62;place(b,F.hay(r,P),x,ly,z,0,0)}for(let i=0;i<5;i++)place(b,F.hay(r,P),-4.2+i*1.2,ly+.425,-7.2,0,0);for(const[x,z,l]of[[-4.9,5.6,0],[-4.9,6.2,0],[-4.9,5.9,1],[-4.9,4.9,0]])place(b,F.hay(r,P),x,st.b+l*.425,z,0,0);q.occ.push([-5.6,-4.2,4.5,6.6]);
  // stalls
  for(const z of[-5.4,-1.8])for(let i=0;i<4;i++)b.bb('wood_worn','#8a6a4c',q.i0,-2.7,st.b+.15+i*.3,st.b+.38+i*.3,z-.03,z+.03,{in:1,hp:30,sup:'trim'});q.occ.push([-6,-2.6,-5.5,-5.3],[-6,-2.6,-1.9,-1.7]);
  b.along(q,F.workbench(r,P),{s:'x1'});b.along(q,F.barrel(r,P),{corner:1});b.along(q,F.barrel(r,P));b.along(q,F.crate(r,P));b.along(q,F.crate(r,P));b.along(q,F.tyres(r,P));b.along(q,F.gascan(r,P));b.along(q,F.toolchest(r,P),{s:'x1'});
  for(const z of[4.6,-1.2]){const g=F.ceil(r,P,ly-st.b-.2);g.lights[0].i=16;g.lights[0].keep=1;place(b,g,0,q.y0,z,0,0);b.lights[b.lights.length-1].sw=[2.75,1.3,d-.6]}b.bb('wood_worn','#7a6048',-2.5,2.5,ly-.2,ly-.02,4.52,4.68,{in:1,hp:60,sup:'floor'});b.add('box','plastic','#ff3020',.22,.22,.22,0,b.h+.1,d+.2,{e:6,hp:5,nocol:1,snd:'glass'});b.extLights.push({p:[0,b.h-.1,d+.6],c:'#ff5038',i:14,r:14});b.porchLight(2.3,3.7,d+.12);b.front=0;return b.done()};
delete S.shell;

// a house asked for by style name only
function oldHouse(s){const q=STYLES[s.style],two=q.fl>1,W=two?9.6:q.garage?13.5:10,D=two?8.8:8.6;return{...s,pal:{wall:q.c,trim:q.t,door:q.d,roof:q.rc,accent:q.shut||q.d},h:{n:q.n,W,D,mirror:s.mirror,plan:two?'two':q.garage?'long':'one',st:{b:q.b,m:q.m,rk:q.rk,win:q.win,shut:q.shut?1:0},roof:{type:q.roof,p:q.p||.4,e:Math.min(q.o||.4,.7),ax:'x',vent:'louver'},...(q.porch?{porch:{x0:-W/2+.3,x1:W/2-.3,dp:2}}:{}),...(q.chim?{chim:{x:-1.5,z:-1}}:{}),wings:q.garage&&s.garage?[{s:two?'x1':'x0',at:-.6,w:6.2,d:4,k:'garage'}]:[]}}}
export const KINDS=['house','row',...Object.keys(S)];
// spec:{id,type:'house'|'row'|store kind,style,rng,garage,mirror,txt,w,d}
export function makeBuilding(spec){spec={...spec,rng:spec.rng||(()=>.5)};if(spec.type==='house'&&!spec.h)spec=oldHouse(spec);if(spec.h)return home(spec);if(spec.type==='row')return row(spec);if(!S[spec.type])throw new Error('unknown building '+spec.type);return S[spec.type](spec)}
