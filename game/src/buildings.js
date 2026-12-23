// Houses and stores as plain data: panels, frames, floors, stairs, roofs and furniture that can break apart.
// Local origin is the centre of the main footprint at ground level; the front faces +z.
import {F,PALS,place,sndOf,kit} from './furniture.js';
const PI=Math.PI,H2=PI/2,T=.2,TI=.12,SL=.22;
const pick=(r,a)=>a[Math.floor(r()*a.length)%a.length];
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
const WIN={grid:{w:1.05,h:1.45,s:.85,c:2,r:2},case:{w:1.15,h:1.35,s:.9,c:3,r:2},picture:{w:2.1,h:1.75,s:.55,c:2,r:1},ribbon:{w:2.3,h:.95,s:1.25,c:3,r:1},shop:{w:2.3,h:2.05,s:.6,c:2,r:1}};
const ROOMC={living:['#c4b89c','#a8b0a0','#b8a488'],hall:['#cfc6b0','#c2b8a0'],kitchen:['#d8d0b4','#b8c4b4'],dining:['#a87860','#8c9c94'],bed:['#a8b4bc','#c8b4a4','#b4b89c'],kid:['#b8c8d0','#d4c49c'],study:['#8a7a60','#7a8878'],bath:['#dfe4e0','#d4dcd8'],garage:['#c4c0b8'],laundry:['#d4d4cc'],
 sales:['#d4ccb8'],back:['#b8b4a8'],nave:['#d8d0bc'],bar:['#6a4a38'],barn:['#ffffff'],office:['#b8bcae'],cell:['#a8aca8'],shop:['#c0bcb0']};
const FLOORM={kitchen:['tile_checker','#ffffff'],bath:['tile_white','#c8ccc8'],garage:['concrete','#a8a6a0'],laundry:['tile_white','#c4bca8'],back:['concrete','#a09c94'],cell:['concrete','#98989a'],shop:['concrete','#a4a29c'],bed:['carpet',null],kid:['carpet',null],barn:['dirt','#ffffff']};

class B{
  constructor(id,name,kind,r,st){Object.assign(this,{id,name,kind,r,st,w:0,d:0,h:0,floors:1,pieces:[],doors:[],rooms:[],lights:[],extLights:[],use:[],stairs:[],solidRamps:[],ext:{x0:0,x1:0,z0:0,z1:0}});this.P=pick(r,PALS);this.R=[]}
  add(k,m,c,sx,sy,sz,x,y,z,o={}){if(sx<=.0005||sy<=.0005||sz<=.0005)return null;const p={k,p:[x,y,z],s:[sx,sy,sz],m,c,snd:o.snd||sndOf(m),hp:30,...o};this.pieces.push(p);return p}
  // box from its two corners
  bb(m,c,x0,x1,y0,y1,z0,z1,o){return this.add('box',m,c,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,o)}
  grow(x0,x1,z0,z1){const e=this.ext;e.x0=Math.min(e.x0,x0);e.x1=Math.max(e.x1,x1);e.z0=Math.min(e.z0,z0);e.z1=Math.max(e.z1,z1)}
  roomAt(fl,x,z){let best=null,bd=1e9;for(const q of this.R)if(q.fl===fl){const dx=Math.max(q.x0-x,0,x-q.x1),dz=Math.max(q.z0-z,0,z-q.z1),d=dx+dz;if(d<bd){bd=d;best=q}}return best}

  // A straight wall. A = start [x,z] on the wall centre line, yaw = direction it faces, u runs along local +x.
  wall(A,yaw,L,y0,H,t,ops,mat,inn,o={}){
    const c=Math.cos(yaw),s=Math.sin(yaw),X=(u,n=0)=>[A[0]+u*c+n*s,A[1]-u*s+n*c],W=o.pw||1.25;
    const piece=(u0,u1,v0,v1,ex={})=>{if(u1-u0<.004||v1-v0<.004)return;const[x,z]=X((u0+u1)/2),q=inn?inn(x,z):null;
      this.add('box',mat[0],mat[1],u1-u0,v1-v0,t,x,y0+(v0+v1)/2,z,{...(yaw?{r:[0,yaw,0]}:{}),b:0,sup:'wall',hp:o.hp||WALLHP[mat[0]]||60,...(q?{mi:q[0],ci:q[1]}:{}),...(o.in?{in:1,snd:'plaster'}:{}),...ex})};
    const cuts=[0,L,...(o.cuts||[]).filter(u=>u>.02&&u<L-.02)];for(const w of ops)cuts.push(w.u0,w.u1);
    const cs=[...new Set(cuts.map(v=>+v.toFixed(4)))].sort((a,b)=>a-b);
    for(let i=0;i<cs.length-1;i++){const a=cs[i],b=cs[i+1],m=(a+b)/2,op=ops.find(w=>m>w.u0&&m<w.u1),n=Math.max(1,Math.ceil((b-a)/W-.05));
      if(op){const k=Math.max(1,Math.ceil((b-a)/(W*1.3)));for(let j=0;j<k;j++){const p=a+(b-a)*j/k,q=a+(b-a)*(j+1)/k;piece(p,q,0,op.v0);piece(p,q,op.v1,H)}}
      else for(let j=0;j<n;j++){const p=a+(b-a)*j/n,q=a+(b-a)*(j+1)/n,hs=H>3.6?3:2;for(let h=0;h<hs;h++)piece(p,q,H*h/hs,H*(h+1)/hs)}}
    for(const w of ops)this.opening(w,X,yaw,y0,t,o)}

  opening(w,X,yaw,y0,t,o){
    const st=this.st,tc=o.trim||st.t,tm='painted_wood',{u0,u1,v0,v1}=w,W=u1-u0,H=v1-v0,um=(u0+u1)/2,y=y0+v0,ry=yaw?{r:[0,yaw,0]}:{},f=.075,g=.02;
    const pt=(u,yy,n,su,sv,sn,m,c,ex={})=>{const[x,z]=X(u,n);return this.add('box',m,c,su,sv,sn,x,yy,z,{...ry,sup:'trim',hp:20,nocol:1,b:.004,...ex})};
    const FT=t+.05,io=o.in?{in:1}:{mi:tm,ci:'#e4e0d4'};
    if(w.type==='door'||w.type==='gap'||w.type==='slide'){
      const fr=w.type==='gap'?.06:f;for(const s of[-1,1])pt(s<0?u0-fr/2+g:u1+fr/2-g,y+H/2-.001,0,fr+0,H-.002,FT,tm,tc,io);pt(um,y+H+fr/2-g,0,W+2*(fr-g),fr,FT+.012,tm,tc,io);
      if(w.type==='door'){const[x,z]=X(w.flip?u1-g:u0+g,0),lw=W-2*g;this.doors.push({p:[x,y+.012,z],w:lw,h:H-g-.014,t:o.in?.04:.05,yaw:w.flip?yaw+PI:yaw,swing:w.swing||(w.flip?1:-1),m:w.dm||(o.in?'painted_wood':'wood_grain'),c:w.dc||(o.in?'#ddd8ca':st.d),snd:w.glass?'glass':'wood',ext:o.in?0:1,glass:w.glass?1:0})}
      return}
    if(w.type==='garage'){for(const s of[-1,1])pt(s<0?u0-.03:u1+.03,y+H/2,0,.12,H,FT,tm,tc,io);pt(um,y+H+.04,0,W+.18,.12,FT+.01,tm,tc,io);
      if(w.open){for(let i=0;i<4;i++){const[x,z]=X(um,-.75-i*.62);this.add('box','metal_painted',w.dc||'#d8d4c8',W-.06,.6,.05,x,y+H-.05,z,{r:[H2,yaw,0],hp:40,in:1,nocol:1,sup:'trim',snd:'metal'})}}
      else for(let i=0;i<4;i++){const h=H/4;pt(um,y+h*(i+.5),-.02,W-.05,h-.002,.05,'metal_painted',w.dc||'#d8d4c8',{hp:45,nocol:0,snd:'metal',b:.012,mi:'metal_painted',ci:'#a8a69e',grp:this.id+'.gd'+um.toFixed(1)});if(i===2)for(let j=0;j<4;j++)pt(u0+W*(j+.5)/4,y+h*2.5,.008,W/4-.2,h*.55,.012,'plastic','#1c242a',{hp:5,snd:'glass'})}
      return}
    // window: boards run through the wall so they trim both sides and line the opening
    for(const s of[-1,1])pt(s<0?u0-f/2+g:u1+f/2-g,y+H/2,0,f,H-2*g,FT,tm,tc,io);
    pt(um,y+H+f/2-g,0,W+2*(f-g),f,FT+.02,tm,tc,io);pt(um,y-.015,.02,W+2*(f-g)+.06,.055,FT+.09,tm,tc,io);
    const gw=W-2*g,gh=H-g-.0125,gy=y+.0125+gh/2;
    pt(um,gy,0,gw,gh,.012,'plastic',w.lit||'#a9bfcf',{g:1,snd:'glass',hp:5,nocol:0,b:0});
    const M=[.032,.034];if(w.c>1)for(let i=1;i<w.c;i++)pt(um-gw/2+gw*i/w.c,gy,0,M[0],gh,M[1],tm,tc,io);for(let i=1;i<w.r;i++)pt(um,y+.0125+gh*i/w.r,0,gw,i*2===w.r?.05:.028,M[1]+.008,tm,tc,io);
    if(w.cur){const cc=w.cur;for(const s of[-1,1])pt(um+s*(W/2-.08),y+H/2-.1,-t/2-.07,.3,H+.35,.05,'fabric',cc,{in:1,hp:8,b:.02,snd:'fabric'});pt(um,y+H+.1,-t/2-.07,W+.4,.022,.022,'metal_brushed','#6a5a40',{in:1,hp:8})}
    if(w.shut)for(const s of[-1,1])pt(um+s*(W/2+f+W*.22),y+H/2,t/2+.021,W*.42,H+.04,.04,tm,w.shut,{});}

  // tiles a rectangle minus one hole
  slab(x0,x1,z0,z1,hole,fn){let R=[[x0,x1,z0,z1]];if(hole){const h=[Math.max(x0,hole.x0),Math.min(x1,hole.x1),Math.max(z0,hole.z0),Math.min(z1,hole.z1)];if(h[1]-h[0]>.01&&h[3]-h[2]>.01)R=[[x0,x1,z0,h[2]],[x0,x1,h[3],z1],[x0,h[0],h[2],h[3]],[h[1],x1,h[2],h[3]]]}
    for(const[a,b,c,d]of R){if(b-a<.01||d-c<.01)continue;const nx=Math.max(1,Math.ceil((b-a)/2.2)),nz=Math.max(1,Math.ceil((d-c)/2.2));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)fn(a+(b-a)*i/nx,a+(b-a)*(i+1)/nx,c+(d-c)*j/nz,c+(d-c)*(j+1)/nz)}}
  flat(m,c,mi,ci,x0,x1,z0,z1,top,th,o={}){return this.add('box',m,c,x1-x0,z1-z0,th,(x0+x1)/2,top-th/2,(z0+z1)/2,{r:[-H2,0,0],b:0,sup:'floor',hp:90,snd:sndOf(m),in:1,...(mi?{mi,ci}:{}),...o})}

  // One rectangular part of the building with rooms, all its walls and floors.
  // v:{x0,x1,z0,z1,b,F,floors:[{rooms,doors,ext}],skip:{side:1},shared}
  volume(v){
    const r=this.r,st=this.st,{x0,x1,z0,z1,b,F}=v,D=z1-z0,W=x1-x0,ix0=x0+T,ix1=x1-T,iz0=z0+T,iz1=z1-T,fl0=v.fl0||0,wx=v.skip&&v.skip.x0?x0+.1:x0;
    this.grow(x0,x1,z0,z1);this.h=Math.max(this.h,b+F*v.floors.length);this.floors=Math.max(this.floors,v.floors.length);
    // foundation
    if(!v.noFound){const c='#a8a49a',o={sup:'found',hp:1e9,b:0,snd:'concrete'};const lo=-.6;for(const[a,q,e,g]of[[wx,x1,z1-T,z1],[wx,x1,z0,z0+T],[wx,x0+T,z0+T,z1-T],[x1-T,x1,z0+T,z1-T]])this.bb(st.m==='brick'||st.m==='stone'?'stone':'concrete',c,a,q,lo,b-SL+.0,e,g,o)}
    v.floors.forEach((fp,i)=>{
      const fl=fl0+i,y0=b+i*F,yc=y0+F,below=i?v.floors[i-1]:null,hole=below&&below.stair?this.holeOf(below.stair,F):null;fp.hole=hole;
      const rooms=fp.rooms.map(q=>{const[x,X,z,Z]=q.r,cl=ROOMC[q.k]||ROOMC.living,wm=q.k==='bath'?['tile_white','#e4e8e4']:v.barn?['barnwood','#a89078']:((q.k==='living'||q.k==='bed'||q.k==='dining')&&r()<.35)?['wallpaper',pick(r,cl)]:['plaster',pick(r,cl)];
        const fm=FLOORM[q.k],fc=fm?[fm[0],fm[1]||pick(r,['#a89c88','#8c9488','#a08c7c'])]:['floor_wood',this.P.wood==='#5c3e2a'?'#8a6448':pick(r,['#b08a60','#9a7048','#c0a078'])];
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
      for(const[side,A,yaw,L,toU,cu]of[['z1',[wx,z1-T/2],0,x1-wx,x=>x-wx,cx],['x1',[x1-T/2,z1-T],H2,D-2*T,z=>z1-T-z,cz],['z0',[x1,z0+T/2],PI,x1-wx,x=>x1-x,cx],['x0',[x0+T/2,z0+T],-H2,D-2*T,z=>z-z0-T,cz]]){
        if(v.skip&&v.skip[side])continue;
        const ops=[];
        const put=(q,c,w,op)=>{const u=toU(c);ops.push({...op,u0:u-w/2,u1:u+w/2});q.ops.push({s:side,a:c-w/2,b:c+w/2,door:op.type!=='win',v0:op.v0,v1:op.v1,big:op.type==='garage'})};
        for(const e of(fp.ext||[]))if(e.s===side){const q=rooms.find(q=>q.n===e.n);const w=e.w||.95;put(q,e.at,w,{type:e.type||'door',v0:0,v1:e.h||2.1,flip:e.flip,glass:e.glass,dc:e.dc,dm:e.dm,open:e.open,swing:e.swing})}
        for(const q of rooms)if(q.e[side]&&!(q.k==='garage'&&side!=='z0')&&q.k!=='cell'){const along=side[0]==='z',s0=along?q.x0:q.z0,s1=along?q.x1:q.z1,spec=(v.win||WIN[st.win]||WIN.grid),front=side==='z1',shop=v.shopWin&&front&&i===0;
          let ws=shop?WIN.shop:spec;if(q.k==='bath'||q.k==='laundry')ws={w:.6,h:.7,s:1.35,c:1,r:2};else if(q.k==='kitchen')ws={...spec,w:Math.min(spec.w,1.5),h:Math.min(spec.h,1.05),s:1.15};else if(q.k==='back'||q.k==='garage')ws={w:.8,h:.6,s:1.6,c:2,r:1};
          if(v.shopWin&&!front&&(q.k!=='office'&&q.k!=='back'))continue;if(v.shopWin&&i===0&&side!=='z0'&&!front)continue;
          let free=[[s0+.3,s1-.3]];for(const o of q.ops)if(o.s===side)free=free.flatMap(([a,c])=>o.b+.22<=a||o.a-.22>=c?[[a,c]]:[[a,o.a-.22],[o.b+.22,c]]);
          if(this.block)for(const o of this.block)if(o.s===side&&o.fl===fl)free=free.flatMap(([a,c])=>o.b<=a||o.a>=c?[[a,c]]:[[a,o.a],[o.b,c]]);
          for(const[a,c]of free){let ww=ws.w;const len=c-a;if(len<Math.min(ww,1)+.05){if(len<.75)continue;ww=len-.1}ww=Math.min(ww,len);const gap=shop?.3:front?1.5:2.4,n=Math.max(1,Math.min(3,Math.floor((len+gap)/(ww+gap))));
            for(let k=0;k<n;k++){const cc=a+len*(k+.5)/n,vh=Math.min(ws.s+ws.h,wh-.12),sh=front&&st.shut&&!v.shopWin&&ww<1.3&&len/n>ww*2+.25?st.shut:null;
              put(q,cc,ww,{type:'win',v0:ws.s,v1:vh,c:ww<.8?1:ws.c,r:ws.r,shut:sh,cur:!v.shopWin&&!v.barn&&/living|bed|kid|dining|study/.test(q.k)&&r()<.7?pick(r,['#8a4a3c','#b8a888','#5c6a70','#d8d0bc','#6a7450']):null})}}}
        this.wall(A,yaw,L,y0,F,T,ops,[st.m,st.c],inn,{cuts:cu.map(toU)});
      }
      // corner boards, storey band
      if(!v.noCorner&&!/brick|stone|log/.test(st.m)){for(const[x,z,a,c]of[[x0,z1,-1,1],[x1,z1,1,1],[x0,z0,-1,-1],[x1,z0,1,-1]]){if(v.skip&&(v.skip[a<0?'x0':'x1']))continue;this.bb('painted_wood',st.t,Math.min(x+a*.02,x-a*.1),Math.max(x+a*.02,x-a*.1),y0,yc,Math.min(z+c*.02,z-c*.1),Math.max(z+c*.02,z-c*.1),{sup:'trim',hp:20,nocol:1})}}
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

  done(){for(const p of this.pieces)if(Math.max(...p.s)<.34)p.sm=1;this.w=this.w||this.ext.x1-this.ext.x0;const E=.02;this.rooms=this.R.map(q=>({n:q.n,k:q.k,min:[q.x0-E,q.y0-E,q.z0-E],max:[q.x1+E,q.y1+E,q.z1+E]}));
    // a third of the rooms are lit
    const by={};for(const l of this.lights)(by[l.room]=by[l.room]||[]).push(l);let any=0;for(const k in by){const ce=by[k].filter(l=>l.i>=16),la=by[k].filter(l=>l.i<16);const q=this.r();if(ce.length&&(this.openLate||q<.2)){ce.forEach(l=>l.on=1);any=1}else if(la.length&&q<.5){la[0].on=1;any=1}for(const l of la)if(l.fire||l.keep)l.on=q<.6||l.keep?1:0}
    for(const l of this.lights){for(const k in l)if(l[k]===undefined)delete l[k];l.sw=l.sw||l.p}
    const{r,P,R,st,_g,block,fp,...out}=this;delete out.pr;return out}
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

const mk=(spec,kind,name,st)=>new B(spec.id||kind,name,kind,spec.rng||Math.random,st);
function house(spec){const r=spec.rng,st={...STYLES[spec.style]},two=st.fl>1,W=spec.w||(two?10+r()*1.6:spec.garage||r()<.5?11.4+r():13+r()),D=spec.d||(two?9.2+r()*.6:9+r()*.6),b=mk(spec,'house',st.n+' house',st);
  if(spec.c)st.c=spec.c;b.w=W;b.d=D;const x0=-W/2,x1=W/2,z0=-D/2,z1=D/2,F0=two?2.85:2.9,m=!two&&spec.mirror?1:0;
  const pl=mir(two?planTwo(W,D,r):W>12.7?planLong(W,D,r):planOne(W,D,r,r()<.5),m);
  const gar=st.garage||spec.garage,gw=gar?spec.garage===2?6:4:0,gs=1;b.block=[];let shared=null;
  if(gar){const gd=6.2,gz1=z1-.6,gz0=gz1-gd,q=pl.floors[0].rooms.filter(q=>q.r[1]>=x1-.01),host=q.find(q=>/kitchen|hall|study/.test(q.k)&&Math.min(q.r[3],gz1)-Math.max(q.r[2],gz0)>1.3)||q.find(q=>Math.min(q.r[3],gz1)-Math.max(q.r[2],gz0)>1.3);
    const lo=Math.max(host.r[2]+.56+(host.r[2]<=z0+.01?T:0),gz0+.8),hi=host.r[3]-.56-(host.r[3]>=z1-.01?T:0),dz=lo>hi?(lo+hi)/2:Math.min(lo+.1,hi);pl.floors[0].ext.push({s:'x1',n:host.n,at:dz,w:.86,h:2.04,dc:'#c4beb0',dm:'painted_wood'});b.block.push({s:'x1',fl:0,a:gz0-.3,b:gz1+.3});shared={gz0,gz1,dz}}
  let cx=null;if(st.chim){cx=!gar?x1+.31:x0-.31;const s=gar?'x0':'x1';for(let f=0;f<st.fl;f++)b.block.push({s,fl:f,a:-1.1,b:.1})}
  b.volume({x0,x1,z0,z1,b:st.b,F:F0,floors:pl.floors});
  const top=st.b+F0*st.fl;
  // garage wing
  if(gar){const{gz0,gz1,dz}=shared,gx1=x1+gw,op=r()<.35;b.volume({x0:x1-T,x1:gx1,z0:gz0,z1:gz1,b:.06,F:2.75,skip:{x0:1},slabOnGround:1,noCeil:0,floors:[{rooms:[{n:'garage',k:'garage',r:[x1,gx1,gz0,gz1]}],doors:[],ext:[{s:'z1',n:'garage',at:(x1+gx1)/2,w:gw>5?4.9:2.7,h:2.2,type:'garage',open:op,dc:st.t==='#1a1a1a'?'#8a8a86':'#dcd8cc'}]}]});
    const g=b.R[b.R.length-1];b.inner(g);g.x0=x1;g.i0=x1;g.ops.push({s:'x0',a:dz-.45,b:dz+.45,door:1});b.bb('concrete','#a8a49a',x1+.01,x1+.45,.06,.06+(st.b-.06)/2,dz-.5,dz+.5,{sup:'found',hp:1e9,snd:'concrete',in:1});g.occ.push([x1,x1+1,dz-.6,dz+.6]);
    const gh=st.roof==='flat'?0:(gz1-gz0)/2*Math.min(st.p||.5,.42),gm=(gz0+gz1)/2;if(st.roof==='flat')b.parapet(x1-T+.21,gx1,gz0,gz1,2.81,.35);else b.roof('x',[[gz0,0],[gm,gh],[gz1,0]],x1,gx1,2.81,.3,.25,st.rk,st.rc,{r0:0,skip0:1});
    b.gar={x:(x1+gx1)/2,w:gw}}
  // roof
  if(st.roof==='flat')b.parapet(x0,x1,z0,z1,top,.5);
  else if(st.roof==='shed')b.roof('x',[[z0,0],[z1,D*st.p]],x0,x1,top,st.o,.45,st.rk,st.rc,{});
  else if(st.roof==='gambrel'){const q=D/2,a=q*.42;b.roof('x',[[z0,0],[z0+a,a*1.35],[0,a*1.35+(q-a)*.42],[z1-a,a*1.35],[z1,0]],x0,x1,top,.3,.3,st.rk,st.rc,{gutter:1})}
  else{const ax=st.ridge||'x',s=ax==='x'?D/2:W/2,p=Math.min(st.p,ax==='z'?.85:1.05);b.roof(ax,[[-s,0],[0,s*p],[s,0]],ax==='x'?x0:z0,ax==='x'?x1:z1,top,Math.min(st.o,1),Math.min(st.o,.6)+.1,st.rk,st.rc,{gutter:1});b.ridgeH=top+s*p;
    if(st.dorm&&ax==='x')for(let i=0;i<st.dorm;i++){const x=(i-(st.dorm-1)/2)*4,zf=z1-.9,yb=top+(z1-zf)*p;const o={sup:'roof',hp:50,b:0};b.bb(st.m,st.c,x-.75,x+.75,yb-.35,yb+1.25,zf-1.5,zf,o);b.add('box','plastic','#20303a',.8,.95,.02,x,yb+.62,zf+.012,{hp:5,snd:'glass',sup:'trim',nocol:1});for(const k of[-1,1]){b.add('box','painted_wood',st.t,.07,1.02,.05,x+k*.435,yb+.62,zf+.02,{hp:10,sup:'trim',nocol:1});b.add('box',st.rk,st.rc,.98,.08,1.95,x+k*.44,yb+1.52,zf-.75,{r:[0,0,-k*.6],hp:30,sup:'roof',nocol:1})}b.add('box','painted_wood',st.t,.94,.07,.05,x,yb+.09,zf+.02,{hp:10,sup:'trim',nocol:1});b.add('box','painted_wood',st.t,.03,.95,.03,x,yb+.62,zf+.03,{hp:10,sup:'trim',nocol:1});b.add('box','painted_wood',st.t,.8,.03,.03,x,yb+.62,zf+.032,{hp:10,sup:'trim',nocol:1});b.add('wedge',st.m,st.c,.75,.5,.1,x+.375,yb+1.5,zf-.05,{hp:30,sup:'roof',nocol:1});b.add('wedge',st.m,st.c,.75,.5,.1,x-.375,yb+1.5,zf-.05,{r:[0,PI,0],hp:30,sup:'roof',nocol:1})}
    if(st.timber){const tm='wood_worn',tc='#4a3426',o={sup:'trim',hp:20,nocol:1},zz=z1+.012;if(ax==='z'){b.bb(tm,tc,x0,x1,top-.1,top+.1,zz,zz+.04,o);for(const x of[-W*.25,0,W*.25]){const h=(s-Math.abs(x))*p-.12;b.bb(tm,tc,x-.08,x+.08,top+.1,top+h,zz,zz+.035,o)}for(const k of[-1,1])b.add('box',tm,tc,.13,1.7,.032,k*W*.125,top+.9,zz+.016,{r:[0,0,k*.8],...o})}}}
  if(st.chim)b.chimney(cx,-.5,-.5,(b.ridgeH||top)+.7,st.chim==='brick'?'brick':'rock',st.chim==='brick'?'#8a4a3a':'#ffffff'),b.grow(Math.min(x0,cx-.5),Math.max(x1,cx+.5),z0,z1);
  // entrance
  if(st.porch)b.porch(x0+.1,x1-.1,z1,st.b,2.1,two?-.05:pl.front);else b.stoop(two?-.05:pl.front,z1,st.b);
  {const e=pl.floors[0].ext.find(e=>e.s==='z0');const bx=e.at;b.bb('concrete','#b0aca2',bx-.7,bx+.7,-.5,st.b-.02,z0-.9,z0,{sup:'found',hp:1e9,snd:'concrete'});const L=.6,sl=Math.atan2(st.b,L);b.solidRamps.push({p:[bx,st.b/2-.05,z0-.9-L/2],s:[1.3,.1,Math.hypot(st.b,L)],r:[-sl,0,0]});b.bb('concrete','#b0aca2',bx-.7,bx+.7,-.5,st.b/2,z0-1.22,z0-.9,{sup:'found',hp:1e9,snd:'concrete'});b.grow(bx,bx,z0-1.5,z0);b.porchLight(bx+.75,st.b+1.95,z0-.2)}
  b.pieces.slice(-2).forEach(p=>p.p[2]=z0-.07);
  for(const q of b.R)b.furnish(q);
  b.front=two?-.05:pl.front;return b.done()}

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

export const KINDS=['house','row',...Object.keys(S)];
// spec:{id,type:'house'|'row'|store kind,style,rng,garage,mirror,txt,w,d}
export function makeBuilding(spec){spec={...spec,rng:spec.rng||(()=>.5)};if(spec.type==='house')return house(spec);if(spec.type==='row')return row(spec);if(!S[spec.type])throw new Error('unknown building '+spec.type);return S[spec.type](spec)}
