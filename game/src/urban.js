// City buildings: walk-ups with a shop below and fire escapes behind, office towers, a parking garage, a building site.
// They use the same pieces, rooms and stairs as the houses (buildings.js), in the "lite" mode: bigger panels and plain windows,
// so that a block of six floors costs about as much as two houses. Every floor and every roof can be reached on foot.
import {B,mk} from './buildings.js';
import {F,place,kit,q_} from './furniture.js';
import {foyer,offices,unfinished,guestroom} from './foyer.js';
import {HR,HR_PLANS,makeHighrise} from './highrise.js';
const PI=Math.PI,H2=PI/2,T=.2,TR={sup:'trim',nocol:1,hp:20,b:.004},pick=(r,a)=>a[Math.floor(r()*a.length)%a.length];

// ------------------------------------------------------------------ the plain versions of what buildings.js makes finer
export const LITE={
  // glass in a sash between a stone lintel and a sill; the reveal is the wall's own edge
  liteWin(w,pt,{W,H,um,y,t,o}){const q=this.lite,sc=q.sash||'#3a3f42',lc=q.lintel||'#cfc6b4',lm=q.lm||'stone';
    pt(um,y+H/2,-.03,W-.02,H-.02,.012,'plastic',q.glass||'#8fa6b4',{g:1,snd:'glass',hp:5,nocol:0,b:0});
    if(!q.plain){for(const s of[-1,1])pt(um+s*(W/2-.03),y+H/2,-.03,.06,H,.07,'painted_wood',sc);for(const s of[-1,1])pt(um,y+H/2+s*(H/2-.03),-.03,W-.12,.06,.07,'painted_wood',sc)}
    if(w.r>1)pt(um,y+H*.52,-.025,W-.12,.055,.06,'painted_wood',sc);for(let i=1;i<w.c;i++)pt(um-W/2+W*i/w.c,y+H/2,-.026,.05,H-.12,.05,'painted_wood',sc);
    if(q.lintel!==0){pt(um,y+H+.09,.02,W+.24,.2,t+.05,lm,lc,{b:0});pt(um,y-.05,.045,W+.24,.1,t+.12,lm,lc,{b:0})}
    if(w.blind)pt(um,y+H-H*w.blind/2,-t/2+.045,W-.08,H*w.blind,.014,'fabric','#e6dfcf',{in:1,hp:6,snd:'fabric'});},
  // concrete steps. Up towards -z like the others
  liteStair(s,y0,F,rooms){const n=Math.ceil(F/.2),rise=F/n,run=.255,o={in:1,sup:'floor',hp:140,b:0,snd:'concrete'},Lz=(n-1)*run,sl=Math.atan2(rise,run),L=Math.hypot(F,Lz+run),c=this.lite.steps||['concrete','#a9a69e'];
    for(let i=0;i<n-1;i++){const z=s.zb-run*(i+1),y=y0+rise*(i+1);this.bb(c[0],c[1],s.x,s.x+s.w,Math.max(y0,y-.34),y,z,z+run,o)}
    this.solidRamps.push({p:[s.x+s.w/2,y0+F/2-.05*Math.cos(sl),s.zb-Lz/2+run/2-.05*Math.sin(sl)],s:[s.w,.1,L],r:[sl,0,0]});
    this.stairs.push({min:[s.x,y0,s.zb-Lz],max:[s.x+s.w,y0+F,s.zb],dir:[0,0,-1]});
    const x=s.open<0?s.x+.03:s.x+s.w-.03;for(let i=1;i<n-1;i+=4)this.bb('metal_painted','#2c3032',x-.016,x+.016,y0+rise*(i+1),y0+rise*(i+1)+.9,s.zb-run*(i+.6),s.zb-run*(i+.6)+.032,{in:1,hp:20,nocol:1,sup:'trim'});
    this.add('box','metal_painted','#2c3032',.05,.05,(Lz+.1)/Math.cos(sl),x,y0+F/2+.86,s.zb-Lz/2+.02,{r:[sl,0,0],in:1,hp:25,nocol:1,sup:'trim'});
    const q=rooms.find(q=>q.x0<=s.x+.1&&q.x1>=s.x+s.w-.1&&q.z1>=s.zb-.1&&q.z0<=s.zb-Lz/2);if(q)q.occ.push([s.x-(s.open<0?.85:.1),s.x+s.w+(s.open>0?.85:.1),s.zb-Lz-.3,s.zb+.9,9])},
  liteRail(h,y0,rooms,up){const x=h.open<0?h.x0-.03:h.x1+.03,o={in:1,hp:25,sup:'trim',nocol:1},c=['metal_painted','#2c3032'],z0=h.z0+.05,z1=h.z1+.03;
    for(let z=z0;z<z1;z+=1.1)this.bb(...c,x-.018,x+.018,y0,y0+.92,z,z+.036,o);for(const y of[.45,.92])this.bb(...c,x-.022,x+.022,y0+y,y0+y+.045,z0-.02,z1+.02,{...o,nocol:0,hp:50});
    if(!up)for(const y of[.45,.92])this.bb(...c,h.x0,h.x1,y0+y,y0+y+.045,z1-.02,z1+.025,{...o,nocol:0,hp:50});
    const q=rooms.find(q=>q.x0<=h.x0+.1&&q.x1>=h.x1-.1&&q.z1>=h.z1-.1&&q.z0<=(h.z0+h.z1)/2);if(q)q.occ.push([h.x0-(h.open<0?.85:.1),h.x1+(h.open>0?.85:.1),h.z0-1,h.z1+.7,9])},
  // flat roof with a hole for the stairs, a parapet and a coping
  deck(x0,x1,z0,z1,y,hole,h,o={}){const st=this.st,m=o.m||[st.m,st.c];this.slab(x0+T,x1-T,z0+T,z1-T,hole,(a,c,d,e)=>this.flat('roof_asphalt',o.rc||'#77777a','ceiling','#dcd8ce',a,c,d,e,y+.06,.24,{sup:'roof',in:0,hp:110}));
    if(h)for(const[k,a,c,d,e]of[['z1',x0,x1,z1-T,z1],['z0',x0,x1,z0,z0+T],['x0',x0,x0+T,z0+T,z1-T],['x1',x1-T,x1,z0+T,z1-T]]){const al=k[0]==='z',L=al?c-a:e-d,n=Math.max(1,Math.ceil(L/3.4));for(let i=0;i<n;i++)this.bb(m[0],m[1],al?a+L*i/n:a,al?a+L*(i+1)/n:c,y,y+h,al?d:d+L*i/n,al?e:d+L*(i+1)/n,{sup:'wall',hp:140,b:0});
      this.bb('concrete',o.cop||'#c4c0b4',al?a-.04:a-.04,al?c+.04:c+.04,y+h,y+h+.07,al?d-.04:d+.04,al?e+.04:e-.04,{sup:'trim',hp:40,nocol:1,b:0})}
    this.h=Math.max(this.h,y+h)},
  // the little house over the top of the stairs. The door looks to -z, where the stairs arrive, or to the open side
  hut(s,F,y,side=1){const n=Math.ceil(F/.2),Lz=(n-1)*.255,x0=s.x-.12,x1=s.x+s.w+1.35,z0=s.zb-Lz-1.25,z1=s.zb+.1,h=2.5,m=['stucco','#b9b2a4'],inn=()=>['plaster','#cfcabc'],W=x1-x0,D=z1-z0;
    this.wall([x0,z1-T/2],0,W,y,h,T,[],m,inn);this.wall([x1,z0+T/2],PI,W,y,h,T,[],m,inn);this.wall([x0+T/2,z0+T],-H2,D-2*T,y,h,T,[],m,inn);
    this.wall([x1-T/2,z1-T],H2,D-2*T,y,h,T,[{type:'door',u0:.5,u1:1.45,v0:0,v1:2.1,dc:'#5a6468',dm:'metal_painted'}],m,inn,{trim:'#5a6468'});
    this.flat('roof_metal','#6a6e70','ceiling','#cfcabc',x0-.15,x1+.15,z0-.15,z1+.15,y+h+.14,.14,{sup:'roof',in:0,hp:80});this.porchLight(x1+.02,y+2.25,z1-1.1);this.fixLight(z1-1.1);this.h=Math.max(this.h,y+h+.2);
    this.lights.push({p:[(x0+x1)/2,y+2.2,(z0+z1)/2],c:'#fff0d8',i:9,r:6});
    // floor beside the hole: the deck itself. Rails keep people from the open side
    return{x0,x1,z0,z1}},
  // wooden tank on steel legs
  tank(x,y,z){const k={sup:'roof',hp:150},w='#7a6048';for(const a of[-1,1])for(const c of[-1,1])this.bb('metal_painted','#3a3e40',x+a*.95-.06,x+a*.95+.06,y,y+2.3,z+c*.95-.06,z+c*.95+.06,k);this.bb('metal_painted','#3a3e40',x-1.2,x+1.2,y+2.3,y+2.42,z-1.2,z+1.2,k);
    this.add('cyl','wood_worn',w,2.7,2.8,2.7,x,y+3.82,z,{...k,snd:'wood'});for(const v of[2.9,3.8,4.7])this.add('cyl','metal_painted','#2f3234',2.76,.06,2.76,x,y+v,z,TR);this.add('cone','roof_metal','#5c6264',3,1,3,x,y+5.7,z,{...k,nocol:1});this.h=Math.max(this.h,y+6.2)},
  vents(x0,x1,z0,z1,y,n){const r=this.r;for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+.3+r()*.4)/n,z=z0+(z1-z0)*(.2+r()*.6),k={sup:'roof',hp:60,snd:'metal'};if(i%3===0){this.bb('metal_painted','#b4b8b4',x-.8,x+.8,y,y+1.05,z-.55,z+.55,k);this.add('cyl','metal_painted','#3a3e40',.8,.05,.8,x,y+1.07,z,TR)}else if(i%3===1){this.add('cyl','metal_brushed','#a8acac',.34,1.1,.34,x,y+.55,z,k);this.add('cone','metal_brushed','#a8acac',.6,.24,.6,x,y+1.24,z,TR)}else this.bb('brick','#8a6458',x-.4,x+.4,y,y+1.35,z-.3,z+.3,{...k,snd:'brick'})}},
  // Steel balconies and stairs on the back wall, from the yard to the top floor. x: where the door of each floor is
  escape(x,z,b,F,n){const m='metal_painted',c='#2e2a28',P={sup:'floor',hp:260,snd:'metal',b:0},len=6.6,run=4.5,X=x-.8,sl=Math.atan2(F,run),za=z-.92,zb=z-1.86;
    for(let i=1;i<n;i++){const y=b+F*i;this.bb(m,c,X,X+len/2,y-.07,y,za,z-.005,P);this.bb(m,c,X+len/2,X+len,y-.07,y,za,z-.005,P);this.bb(m,c,X+.7+run,X+len,y-.07,y,zb,za,P);this.bb(m,c,X,X+.7,y-.07,y,zb,za,P);
      for(const u of[.15,len/2,len-.15])this.add('box',m,c,.06,.06,2.35,X+u,y-.85,z-.93,{...TR,r:[-.73,0,0],hp:80});
      for(const h of[.5,1])this.bb(m,c,X,X+len,y+h-.03,y+h+.02,zb-.03,zb+.02,{...P,sup:'trim'});for(const e of[X,X+len])for(const h of[.5,1])this.bb(m,c,e-.025,e+.025,y+h-.03,y+h+.02,zb+.02,z-.02,{...P,sup:'trim'});for(let u=0;u<=len;u+=len/3)this.bb(m,c,X+u-.02,X+u+.02,y,y+1,zb-.02,zb+.01,TR);
      this.grow(X,X+len,zb,z)}
    for(let i=0;i<n-1;i++){const y=b+F*i,x0=X+.7,y0=i?y:0,h=y+F-y0,L=run,k=Math.round(h/.4),s2=Math.atan2(h,L);for(const s of[zb+.03,za-.03])this.add('box',m,c,Math.hypot(L,h),.18,.04,x0+L/2,y0+h/2-.06,s,{...TR,r:[0,0,s2],hp:120});for(let j=1;j<k;j++)this.bb(m,'#3a3634',x0+L*j/k-.15,x0+L*j/k+.13,y0+h*j/k-.05,y0+h*j/k-.01,zb+.05,za-.05,{...TR,hp:60});
      this.add('box',m,c,Math.hypot(L,h),.04,.04,x0+L/2,y0+h/2+.9,zb,{...TR,r:[0,0,s2],hp:60});this.solidRamps.push({p:[x0+L/2+.05*Math.sin(s2),y0+h/2-.05*Math.cos(s2),(za+zb)/2],s:[Math.hypot(L,h),.1,za-zb-.06],r:[0,0,s2]})}}
};

// ------------------------------------------------------------------ what fills the rooms, lightly
const some=(b,q,L)=>{b.prep(q);for(const[n,o,...a]of L)b.along(q,F[n](b.r,b.P,...a),o||{})};
const tubes=(b,q)=>{const W=q.x1-q.x0,D=q.z1-q.z0;if(W*D<70)return b.lightOf(q,1);b.prep(q); // a big floor: a few long lamps, two of which light it
  for(let i=0;i<3;i++)for(const k of[-.24,.24]){const x=q.x0+W*(i+.5)/3,z=(q.z0+q.z1)/2+D*k;b.add('box','plastic','#f2f0e6',2.4,.05,.2,x,q.y1-.03,z,{in:1,nocol:1,sup:'trim',hp:6,e:2.4,snd:'glass'})}for(const k of[-.25,.25])b.lights.push({p:[(q.x0+q.x1)/2+W*k,q.y1-.4,(q.z0+q.z1)/2],c:'#f4f4ec',i:13,r:12})};
// desks in rows, each a top on two sides with a screen and a chair
function desks(b,q,n){b.prep(q);const r=b.r,W=q.i1-q.i0,D=q.k1-q.k0,nx=Math.max(1,Math.floor((W-1.2)/2.4)),nz=Math.max(1,Math.floor((D-1.4)/2.5));let c=0;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){if(c>=n||r()<.12)continue;const x=q.i0+W*(i+.5)/nx,z=q.k0+D*(j+.5)/nz,k=kit(1.5,1.6,1.2);
    k.b('wood_grain','#a58a68',1.5,.04,.72,0,.72,-.4);for(const s of[-1,1])k.b('metal_painted','#54595c',.04,.72,.6,s*.7,0,-.4);k.b('plastic','#d0ccc0',.42,.36,.36,-.2,.76,-.52,{snd:'plastic',hp:8});k.b('plastic','#1f2a30',.34,.27,.01,-.2,.81,-.335,{nocol:1,hp:5,snd:'glass'});if(r()<.6)k.b('paper','#e8e4d8',.22,.05,.3,.42,.76,-.35,{nocol:1,hp:3});
    k.b('fabric','#34383c',.46,.08,.46,0,.42,.3,{hp:14});k.b('fabric','#34383c',.44,.46,.07,0,.55,.53,{hp:14});k.y('metal_brushed','#8a8e90',.07,.42,0,0,.3,{nocol:1});if(b.center(q,k,x,z,0,{m:.05}))c++}}
// What sets one shop apart from the next: its walls (paint of the room, then the lower part), and what hangs on them and from the ceiling.
// Few pieces, because these shops stand in rows. Drawn with dice of their own, so that the flats above stay as they were.
const WALLS={deli:['plaster','#dfe0cc'],pizza:['plaster','#e8cfa4'],records:['plaster','#3f5564'],clothes:['plaster','#dcc4bc'],pawn:['plaster','#b4b088'],noodle:['plaster','#d8b888'],tools:['plaster','#c4c0ae']};
const LOW={deli:[1.25,'tile_white','#e6ebe4','#2f6f4a'],pizza:[1.1,'tile_white','#f0ece0','#a8302a'],records:[.5,'wood_grain','#4a3020','#2c1c12'],clothes:[.95,'plaster','#f0e8e0','#c8a870',.9],pawn:[1.1,'wood_grain','#6a4c32','#3c2a1a'],noodle:[1.05,'wood_grain','#7a2a1c','#3c1410',.8],tools:[1.1,'plaster','#4a6470','#c8a030']};
function dressShop(b,q,k){const R0=b.r;b.r=q_;const P=b.P,H=q.y1-q.y0,cx=(q.i0+q.i1)/2,cz=(q.k0+q.k1)/2,W=q.i1-q.i0,A=(n,s,...a)=>b.along(q,F[n](q_,P,...a),s?{s}:{}),up=(f,x,z,yw=0)=>place(b,f,x,q.y0,z,yw,q.i),row=(n,z,f)=>{for(let i=0;i<n;i++)up(f(i),q.i0+W*(i+.5)/n,z)},S=['x0','x1'],hs=(t,c,w=1.6)=>F.hangsign(q_,P,H,t,c,w);
  switch(k){
    case'deli':row(2,q.k1-3,i=>hs(['SANDWICHES','GROCERIES'][i],'#2f5a46',1.8));A('menuboard',['x1','z0'],1.8,.8,'cafe');A('wallsign',S,'FRESH BREAD DAILY',2.2,.34,'#2f5a46');A('wallsign',S,'COLD DRINKS',1.6,.34,'#8a2a24');for(let i=0;i<4;i++)A('poster',S,.6,.8);A('magazines',S,1);A('baskets',S);b.center(q,F.island(q_,P,1),q.i0+2.2,q.k1-2.6,0);break;
    case'pizza':row(3,cz+.4,()=>F.pendant(q_,P,H,1,'#a8302a'));A('wallsign',['x0','z0'],'BY THE SLICE',1.9,.4,'#2f5a3a');for(let i=0;i<4;i++)A('picture',S,.6+q_()*.3,.5);A('poster',S,.6,.8);for(const s of[-1,1])for(const e of[-1,1])b.center(q,F.chair(q_,P,'#7a2a1c'),cx-1+e*.72,cz+s*1.3,e<0?H2:-H2,{m:-.12});{const t=b.pieces.find(p=>p.fk==='till'&&p.m==='granite');if(t&&t.p[1]<q.y1)place(b,F.pizzaboxes(q_,P,9),t.p[0]-.12,t.p[1]+.02,t.p[2]-.02,.1,q.i)}A('cooler',S,1.6);break;
    case'records':row(3,cz+.6,i=>hs(['ROCK','JAZZ','SOUL'][i],'#c8782a',1.1));for(const s of['x0','x1','z0'])A('sleevewall',[s],5,2);A('sleevewall',S,5,2);for(let i=0;i<4;i++)A('poster',0,.6,.85);A('guitars',0,2);A('recordbin',S,1.7);break;
    case'clothes':row(3,cz+1.2,()=>F.pendant(q_,P,H,.8,'#d8c8b0'));A('rack',['x0','z0'],1.8);A('rack',['x1','z0'],1.8);b.center(q,F.runner(q_,P,2,3.4,'#7a4a50'),cx,q.k1-2.4,0,{force:1});b.center(q,F.mannequin(q_,P),cx+1.7,cz-1.9,0);for(let i=0;i<3;i++)A('picture',0,.7,.9);A('mirror',S,.7,1.2);A('armchair',S);A('wallsign',['z0'],'NEW ARRIVALS',2,.34,'#c8a870','#2a1c14');break;
    case'pawn':A('wallsign',['z0','x0'],'WE BUY GOLD',2,.4,'#c8a030','#2a1c10');A('wallsign',S,'LOANS',1.4,.4,'#8a2a24');A('guitars',S,3);A('guitars',S,2);for(let i=0;i<3;i++)A('clock');for(let i=0;i<4;i++)A('picture',0,.5+q_()*.4,.5);A('bookshelf',S);A('tv',S);b.center(q,F.display(q_,P,1.8,'pawn'),cx,cz+.3,0);A('poster',0,.5,.7,1);break;
    case'noodle':row(5,cz+.5,()=>F.lantern(q_,P,H,.55));row(3,q.k0+1.3,()=>F.lantern(q_,P,H,.5,'#d8842a'));A('wallsign',['z0'],'HAND PULLED',1.9,.36,'#a8241c','#f8d878');for(let i=0;i<4;i++)A('picture',S,.5,.8);for(const s of S){const f=F.table(q_,P,1,.7,'wood_grain'),e=b.along(q,f,{s});if(e)for(const z of[-.62,.62])b.center(q,F.stool(q_,P,.46,'#7a2a1c'),e.x,e.z+z,0,{m:-.05})}A('cooler',S,1.6);A('plant');break;
    case'tools':row(2,q.k1-3,i=>hs(['HAND TOOLS','PAINT'][i],'#8a3a2a',1.7));A('wallshelf',['x0','z0'],2.4,2.1,'tools');A('wallshelf',['x1','z0'],2.4,2.1,'tools');A('oils',0,1.2);A('mower',['x0','x1']);A('rail',S,1.8);A('rail',S,1.8);for(let i=0;i<3;i++)A('poster',0,.6,.8);A('wallsign',['z0'],'KEYS CUT HERE',1.9,.34,'#c8a030','#1c1a18');break}
  b.panels(q,...LOW[k]);b.r=R0}
const shop={
 deli(b,q){const r=b.r,P=b.P;some(b,q,[['till',{s:'x1'},2],['cooler',{s:'x1'},2.4],['cooler',{s:'z0'},2.4],['wallshelf',{s:'z0'},2.4]]);b.center(q,F.gondola(r,P,2.4,1.5,'food'),(q.i0+q.i1)/2-.6,(q.k0+q.k1)/2,0);b.center(q,F.gondola(r,P,2.4,1.5,'drink'),(q.i0+q.i1)/2-.6,(q.k0+q.k1)/2-2.3,0);some(b,q,[['crate',{s:'z1'},4],['clock']])},
 pizza(b,q){some(b,q,[['till',{s:'z0'},2],['stove',{s:'z0'}],['fridge',{s:'z0'}],['booth',{s:'x1'}],['booth',{s:'x1'}],['booth',{s:'x1'}],['menuboard',{s:'z0'},1.8,.8,'diner']]);for(const s of[-1,1])b.center(q,F.round(b.r,b.P,.8),(q.i0+q.i1)/2-1,(q.k0+q.k1)/2+s*1.3)},
 records(b,q){some(b,q,[['till',{s:'x1'},1.8],['bookshelf'],['bookshelf'],['bookshelf'],['jukebox'],['poster'],['poster'],['poster']]);for(const s of[-1,1])b.center(q,F.recordbin(q_,b.P,2.1),(q.i0+q.i1)/2-.4,(q.k0+q.k1)/2+s*1.5)},
 clothes(b,q){some(b,q,[['till',{s:'z0'},1.8],['mannequin',{s:'z1'}],['mannequin',{s:'z1'}],['rack',{s:'x0'},1.6],['rack',{s:'x1'},1.6],['mirror']]);b.center(q,F.rack(b.r,b.P,1.6),(q.i0+q.i1)/2,(q.k0+q.k1)/2);b.center(q,F.clothtable(b.r,b.P),(q.i0+q.i1)/2,(q.k0+q.k1)/2-2)},
 pawn(b,q){some(b,q,[['display',{s:'z0'},1.6,'pawn'],['till',{s:'z0'},1.8],['metalshelf'],['metalshelf'],['tv'],['radio'],['bars',{s:'z1'}],['cabinet'],['vault',{s:'x1'}]])},
 noodle(b,q){some(b,q,[['counter',{s:'z0'},1.4],['stove',{s:'z0'}],['sink',{s:'z0'}],['till',{s:'x1'},1.6],['menuboard',{s:'z0'},1.4,.7,'cafe']]);const k=kit(4,.5,1);k.b('wood_grain','#6a462c',4,.06,.5,0,.98,0);k.b('wood_grain','#5a3a24',3.9,.98,.1,0,0,0);b.center(q,k,(q.i0+q.i1)/2-.4,(q.k0+q.k1)/2);for(let i=0;i<5;i++)b.center(q,F.stool(b.r,b.P,.72),(q.i0+q.i1)/2-2+i*.8,(q.k0+q.k1)/2+.55,0,{m:-.05})},
 tools(b,q){some(b,q,[['till',{s:'x1'},1.8],['toolchest'],['workbench'],['metalshelf'],['metalshelf'],['wallshelf',0,2.4,2,'tools'],['ladder']].filter(e=>F[e[0]]));b.center(q,F.gondola(b.r,b.P,2.4,1.5,'tools'),(q.i0+q.i1)/2-.5,(q.k0+q.k1)/2,0)},
 lobby(b,q){some(b,q,[['sofa',0,1.7],['armchair'],['plant',{corner:1}],['plant',{corner:1}],['picture',0,.95,.65],['picture',0,.95,.65],['watercooler'],['clock']]);const k=kit(2.6,.8,1.1);k.b('marble','#5a5650',2.6,.06,.8,0,1.04,0);k.b('wood_grain','#4a3020',2.5,1.04,.7,0,0,0);b.center(q,k,(q.i0+q.i1)/2+3,(q.k0+q.k1)/2-.5)}
};
// a home, an office or an empty floor
function live(b,q,mode){const r=b.r;b.prep(q);
  if(mode==='empty'){if(r()<.8)some(b,q,[['boxes'],['bin']]);if(r()<.4)some(b,q,[['crate'],['chair']]);return tubes(b,q)}
  switch(q.k){
    case'living':some(b,q,[['tv',{mid:1}],['sofa',0,1.7],['armchair'],['bookshelf'],['floorlamp',{corner:1}],['frame']]);b.center(q,F.rug(r,b.P,2.2,1.5),(q.i0+q.i1)/2,(q.k0+q.k1)/2,0,{force:1});break;
    case'bed':some(b,q,[['bed',0,1.4],['night'],['dresser'],['frame']]);break;
    case'kitchen':some(b,q,[['fridge',{s:['x0','z0']}],['counter',{s:'z0'},1.2],['sink',{s:'z0'}],['stove',{s:'z0'}]]);b.seek(q,F.round(r,b.P,.8),0,{m:.6});break;
    case'bath':some(b,q,[['toilet'],['vanity'],['bath'],['medcab']]);break;
    case'office':desks(b,q,q.many||6);some(b,q,[['filecab'],['filecab'],['watercooler'],['plant',{corner:1}],['board']]);return tubes(b,q);
    case'back':some(b,q,[['metalshelf',0,1.6],['boxes'],['crate'],['lockers',0,3],['boxes']]);return tubes(b,q);
    case'lobby':shop.lobby(b,q);return tubes(b,q)}
  b.untangle(q);b.lightOf(q)}

// ------------------------------------------------------------------ walk-up: a shop below, flats above
const WU={
 // W, D, floors, wall material, window, name on the shop, what it sells
 wu_deli:{W:13,D:15,n:5,m:'brick',shop:'deli',sign:'CORNER DELI',win:{w:1.05,h:1.7,s:.8,c:1,r:2},g:1.25,tank:1},
 wu_pizza:{W:11,D:14,n:4,m:'brick',shop:'pizza',sign:"SAL'S PIZZA",win:{w:1.1,h:1.65,s:.8,c:1,r:2},g:1.1,band:1},
 wu_records:{W:12,D:15,n:6,m:'brick',shop:'records',sign:'SPIN CITY RECORDS',win:{w:1.5,h:1.7,s:.75,c:2,r:2},g:.9,tank:1,pier:1},
 wu_clothes:{W:14,D:15,n:5,m:'stone',shop:'clothes',sign:'LORRAINE',win:{w:1.1,h:1.8,s:.7,c:1,r:2},g:1.2,band:1,pier:1},
 wu_pawn:{W:10.5,D:14,n:4,m:'stucco',shop:'pawn',sign:'CASH PAWN',win:{w:1.1,h:1.5,s:.85,c:1,r:2},g:1.2},
 wu_noodle:{W:11,D:14,n:5,m:'brick',shop:'noodle',sign:'LUCKY NOODLE',win:{w:1,h:1.65,s:.8,c:1,r:2},g:1.0,band:1},
 wu_tools:{W:13,D:15,n:3,m:'brick',shop:'tools',sign:'HARROW TOOL SUPPLY',win:{w:2.2,h:1.75,s:.75,c:3,r:2},g:.8,loft:1,tank:1},
 wu_flats:{W:14,D:15,n:6,m:'brick',shop:null,sign:'THE ALDEN',win:{w:1.1,h:1.7,s:.8,c:1,r:2},g:1.15,band:1,pier:1}
};
function walkup(s){const o=WU[s.id0||s.plan]||s.o,r=s.rng,w=o.W/2,d=o.D/2,F0=3.35,n=o.n,H=2.9,a=-w+H,b0=.14,st={b:b0,m:o.m,t:'#cfc6b4',d:'#2a3432',win:'case',wgap:o.g,plain:1},b=mk({...s,type:'urban'},'shop',o.sign,st);
  b.lite={sash:pick(r,['#2e3a36','#3a3f42','#4a3a30','#d8d2c2']),lintel:o.m==='stone'?'#bdb29c':'#cfc6b4'};b.w=o.W;b.d=o.D;b.floors=n;
  b.block=[];for(let f=0;f<n;f++)for(const k of['x0','x1'])b.block.push({s:k,fl:f,a:-99,b:99});
  const sx=-w+T,zb=1.9,S={x:sx,zb,w:1.15,open:1},hall={n:'stairs',k:'hall',r:[-w,a,-d,d],wm:['plaster','#c9c4b2'],fm:['tile_checker','#fff']},fl=[],mode=[],mid=a+(w-a)*(.5+(r()-.5)*.06),B1=1.2,zk=-d+3.6;
  for(let i=0;i<n;i++){const ext=[{s:'z0',n:'stairs',at:-w+1.75,h:2.1,dc:'#5a4438',dm:'metal_painted'}];if(!i)ext.push({s:'z1',n:'stairs',at:-w+1.55,w:1,h:2.2,dc:'@accent'});
    if(!i&&o.shop){ext.push({s:'z1',n:'shop',at:(a+w)/2,w:1.5,h:2.25,glass:1,dc:'#2a3432'},{s:'z0',n:'back room',at:w-1.2,h:2.1,dc:'#5a6468',dm:'metal_painted'});fl.push({rooms:[hall,{n:'shop',k:'sales',r:[a,w,zk,d],wm:WALLS[o.shop],fm:pick(r,[['floor_wood','#a07850'],['tile_white','#d0ccc0'],['tile_checker','#fff']])},{n:'back room',k:'back',r:[a,w,-d,zk]}],doors:[{a:'shop',b:'back room',at:w-2},{a:'stairs',b:'back room',at:-d+1.4}],ext,stair:S});mode.push('shop');continue}
    if(o.loft){fl.push({rooms:[hall,{n:'loft '+i,k:'office',r:[a,w,-d+3.2,d]},{n:'store '+i,k:'back',r:[a,w,-d,-d+3.2]}],doors:[{a:'stairs',b:'loft '+i,at:4.2},{a:'loft '+i,b:'store '+i,at:w-2}],ext,stair:S});mode.push('home');continue}
    const N=k=>k+' '+(i+1);fl.push({rooms:[hall,{n:N('living room'),k:'living',r:[a,mid,B1,d]},{n:N('bedroom'),k:'bed',r:[mid,w,B1,d]},{n:N('kitchen'),k:'kitchen',r:[a,mid,-d,B1]},{n:N('bathroom'),k:'bath',r:[mid,w,-1.6,B1]},{n:N('back room'),k:'bed',r:[mid,w,-d,-1.6]}],
      doors:[{a:'stairs',b:N('living room'),at:4.4},{a:N('living room'),b:N('bedroom'),at:d-2.2},{a:N('living room'),b:N('kitchen'),at:(a+mid)/2,w:1.3,gap:1},{a:N('kitchen'),b:N('bathroom'),at:0,w:.8},{a:N('kitchen'),b:N('back room'),at:-d+2.4}],ext,stair:S});mode.push(r()<(n>4?.55:.7)?'home':'empty')}
  b.volume({x0:-w,x1:w,z0:-d,z1:d,b:b0,F:F0,floors:fl,win:o.win,noCorner:1,noCeil:1,cm:'ceiling_tile',cn:1});
  const top=b0+F0*n,hole=b.holeOf(S,F0);b.deck(-w,w,-d,d,top,hole,.95);const hut=b.hut(S,F0,top+.06);
  for(let i=0;i<n;i++)for(const q of b.R)if(q.fl===i&&q.k!=='hall'){if(q.k==='sales'){shop[o.shop](b,q);dressShop(b,q,o.shop);tubes(b,q)}else live(b,q,mode[i]==='shop'?'home':mode[i])}else if(q.fl===i){b.prep(q);if(!i){some(b,q,[['bike'],['bin']].filter(e=>F[e[0]]));const R0=b.r;b.r=q_;b.along(q,F.mailboxes(q_,b.P),{s:'x1'});b.along(q,F.board(q_,b.P),{s:'x1'});b.along(q,F.poster(q_,b.P,.45,.6,1),{s:'x1'});b.center(q,F.runner(q_,b.P,1.2,2.4,'#3a4440'),q.i0+1.9,q.k1-1.8,0,{force:1});b.panels(q,1.2,'plaster','#5a7068','#2c3834');b.r=R0}b.lights.push({p:[-w+2.2,q.y0+2.7,0],c:'#ffe8c8',i:9,r:7});b.add('cyl','plastic','#f4ead0',.3,.08,.3,-w+2.2,q.y0+3.05,0,{in:1,nocol:1,sup:'trim',hp:6,e:2.5,snd:'glass'})}
  // the front: a shop front of iron and glass, a stone course, a heavy cornice
  const c=b.lite.lintel,P=(m,k,x0,x1,y0,y1,dp,e={})=>b.bb(m,k,x0,x1,y0,y1,d+.001,d+dp,{...TR,b:0,...e});
  if(o.shop){const y=b0+2.75;P('metal_painted','@accent',a-.1,w,y,y+.62,.16);const A=a+.05,gate=(a+w)/2;for(const x of[A,gate-.95,gate+.95,w-.14])P('metal_painted','@accent',x-.1,x+.1,b0,y,.12);
    b.sign(o.sign,(a+w)/2,y+.31,d+.2,Math.min(w-a-.6,o.sign.length*.42+.7),.5,{c:'@accent',tc:'#fdf6e4',e:.35});b.awning(a+.1,w-.2,b0+2.28,d+.14,r()<.5?['@accent','#f0e8d6']:['@accent','@accent']);b.steps((a+w)/2,d,2.4,b0)}
  else{b.sign(o.sign,0,b0+3.05,d+.12,3.6,.44,{c:'#2a2622',tc:'#e8d8a8',e:.3});b.canopy(-w+1.55,b0+2.5,d,2,1.5)}
  P('stone',c,-w,w,b0+F0-.02,b0+F0+.24,.1);if(o.band)for(let i=2;i<n;i++)P('stone',c,-w,w,b0+F0*i-.02,b0+F0*i+.14,.06);
  if(o.pier)for(const x of[-w+.22,w-.22])for(let i=1;i<n;i++)P(o.m,'@wall',x-.22,x+.22,b0+F0*i+.24,b0+F0*(i+1)-.03,.12);
  P('stone',c,-w-.02,w+.02,top-.42,top-.1,.18);P('stone',c,-w-.06,w+.06,top-.1,top+.3,.5,{hp:80});const nb=Math.round(o.W/1.5);for(let i=0;i<=nb;i++){const x=-w+.2+(o.W-.4)*i/nb;P('stone',c,x-.09,x+.09,top-.4,top-.1,.42)}
  b.bb('stone','#9a9488',-w,w,-.4,b0-.02,d,d+.06,{sup:'found',hp:1e9});b.porchLight(-w+2.35,b0+2.2,d);b.steps(-w+1.55,d,1.2,b0);
  b.bb('concrete','#a8a49a',-w+.9,-w+2.6,-.4,b0-.02,-d-.8,-d,{sup:'found',hp:1e9,snd:'concrete'});if(o.shop)b.bb('concrete','#a8a49a',w-2,w-.4,-.4,b0-.02,-d-.8,-d,{sup:'found',hp:1e9,snd:'concrete'});
  b.escape(-w+1.75,-d,b0,F0,n);b.porchLight(-w+2.8,b0+2.2,-d-.2);b.fixLight(-d);
  if(o.tank)b.tank(w-2.4,top+.06,-d+2.6);b.vents(a+1,w-3.6,-1,d-1.5,top+.06,3);b.grow(-w,w,-d-1.95,d+1.35);b.front=o.shop?(a+w)/2:-w+1.55;b.solid=top;return b.done()}

// ------------------------------------------------------------------ office tower: open floors round a core with stairs
const TW={
 tw_glass:{W:22,D:20,n:12,F:3.4,m:'granite',c:'#5c6468',sign:'HARROW TRUST',win:{w:2.6,h:2.35,s:.6,c:2,r:1},g:.42,glass:'#6f95a8',sash:'#23282b',lintel:0,plain:1,fin:'#3c4448',mast:1},
 tw_deco:{W:20,D:18,n:9,F:3.4,m:'stone',c:'@wall',sign:'THE MERIDIAN',win:{w:2.1,h:2.15,s:.7,c:3,r:2},g:.8,glass:'#7f97a2',sash:'#2f3a36',lintel:0,plain:1,fin:'@wall',crown:1},
 tw_conc:{W:21,D:18,n:8,F:3.35,m:'concrete',c:'@wall',sign:'CITY WORKS',win:{w:2.7,h:1.6,s:.95,c:3,r:1},g:.4,glass:'#7a929c',sash:'#4a5054',lintel:0,plain:1,slabs:1},
 tw_hotel:{W:18,D:18,n:10,F:3.25,m:'brick',c:'@wall',sign:'HOTEL HARROW',win:{w:1.7,h:1.75,s:.75,c:2,r:2},g:1.3,glass:'#8fa6b4',sash:'#e0dccf',lintel:'#d8cfba',plain:1,hotel:1,band:1}
};
function tower(s){const o=TW[s.id0||s.plan],r=s.rng,w=o.W/2,d=o.D/2,F0=o.F,n=o.n,b0=.16,cz=-d+6.7,st={b:b0,m:o.m,c:o.c,t:'#cfc6b4',d:'#23282a',win:'case',wgap:o.g,plain:1},b=mk({...s,type:'urban'},'store',o.sign,st);if(o.c[0]==='#')st.c=o.c;
  b.lite={sash:o.sash,glass:o.glass,lintel:o.lintel,lm:o.lm,plain:o.plain};b.w=o.W;b.d=o.D;b.floors=n;const c0=-4.4,c1=-1.7,c2=1.7,c3=4.4,S={x:c1+.12,zb:-d+5.5,w:1.2,open:1},fl=[],mode=[],core={wm:['plaster','#c4c2b8']};
  b.block=[];for(let f=0;f<n;f++)b.block.push({s:'z0',fl:f,a:c0-.1,b:c3+.1});
  for(let i=0;i<n;i++){const N=k=>k+' '+(i+1),A=N(i?'floor':'lobby'),L=N('west room'),E=N('east room'),ext=i?[]:[{s:'z1',n:A,at:0,w:2.2,h:2.4,glass:1,dc:'#23282a'},{s:'z0',n:N('stairs'),at:c2-.75,h:2.1,dc:'#5a6468',dm:'metal_painted'}],m=!i?'lobby':o.hotel?i%3===1||i===n-1?'home':'empty':i%3===1||i===n-1?'office':'empty';
    const rooms=[{n:N('stairs'),k:'hall',r:[c1,c2,-d,cz],...core,fm:['concrete','#a4a29a']},{n:N('lifts'),k:'closet',r:[c0,c1,-d,cz],...core,fm:['concrete','#8a8882']},{n:N('washroom'),k:'bath',r:[c2,c3,-d,cz]}],doors=[{a:A,b:N('stairs'),at:.9,w:1.0,dc:'#6a5a4a'},{a:A,b:N('washroom'),at:(c2+c3)/2,w:.85},{a:A,b:N('lifts'),at:(c0+c1)/2,w:.8,dc:'#8a8e90'}];
    if(o.hotel&&i){const y=cz+1.9,M=[-w,-w/3,w/3,w];rooms.push({n:A,k:'hall',r:[-w,w,cz,y],fm:['carpet','#7a3a34'],wm:['wallpaper','#d8c8a0']},{n:L,k:'bed',r:[-w,c0,-d,cz]},{n:E,k:'bed',r:[c3,w,-d,cz]});doors.push({a:A,b:L,at:c0-1},{a:A,b:E,at:c3+1});for(let k=0;k<3;k++){rooms.push({n:N('room '+(k+1)),k:'bed',r:[M[k],M[k+1],y,d]});doors.push({a:A,b:N('room '+(k+1)),at:(M[k]+M[k+1])/2+1})}}
    else{rooms.push({n:A,k:i?'office':'lobby',r:[-w,w,cz,d],fm:i?['carpet','#8a8f94']:['marble','#d8d0c0'],wm:['plaster','#d8d6cc'],many:9},{n:L,k:i?'office':'back',r:[-w,c0,-d,cz],fm:i?['carpet','#8a8f94']:undefined,many:3},{n:E,k:i?'office':'back',r:[c3,w,-d,cz],fm:i?['carpet','#7c8a86']:undefined,many:3});doors.push({a:A,b:L,at:-w+2.4},{a:A,b:E,at:w-2.4})}
    fl.push({rooms,doors,ext,stair:S});mode.push(m)}
  b.volume({x0:-w,x1:w,z0:-d,z1:d,b:b0,F:F0,floors:fl,win:o.win,noCorner:1,noCeil:1,cm:'ceiling_tile',cn:o.hotel?0:99});const top=b0+F0*n;b.deck(-w,w,-d,d,top,b.holeOf(S,F0),1.05);b.hut(S,F0,top+.06);
  for(const q of b.R){const m=mode[q.fl];if(q.k==='hall'||q.k==='closet'){b.prep(q);if(q.k==='hall'&&/stairs/.test(q.n)){b.lights.push({p:[1.1,q.y0+2.7,(q.z0+q.z1)/2],c:'#f0f0e8',i:9,r:7});b.add('box','plastic','#f0efe4',1.2,.06,.14,1.1,q.y0+3.05,(q.z0+q.z1)/2,{in:1,nocol:1,sup:'trim',hp:6,e:2.5,snd:'glass'})}else if(q.k==='hall')b.lightOf(q);continue}
    if(q.k==='lobby'){foyer(b,q,o.hotel);tubes(b,q)}else if(m==='empty'){unfinished(b,q);tubes(b,q)}else if(q.k==='office'&&(q.x1-q.x0)*(q.z1-q.z0)>70){offices(b,q);tubes(b,q)}else if(o.hotel&&q.k==='bed'){guestroom(b,q);b.lightOf(q)}else live(b,q,m==='lobby'?'home':m==='office'?'home':m)}
  // lift doors by the core
  for(let i=0;i<n;i++){const y=b0+F0*i,x=c0+.62;for(const k of[0,1])b.bb('stainless','#b4b8ba',c0+.12+k*.42,c0+.52+k*.42,y+.01,y+2.1,cz+.062,cz+.085,{in:1,nocol:1,sup:'trim',hp:60,snd:'metal'})}
  const P=(m,k,x0,x1,y0,y1,z0,z1,e={})=>b.bb(m,k,x0,x1,y0,y1,z0,z1,{...TR,b:0,hp:60,...e});
  if(o.fin)for(const sd of[-1,1]){const nx=Math.round(o.W/(o.win.w+o.g)),nz=Math.round(o.D/(o.win.w+o.g)),step=o.crown?1:1;for(let j=0;j<n;j+=3){const y0=j?b0+F0*j:b0,y1=Math.min(top+1.1,b0+F0*(j+3))+(j+3>=n?(o.crown?1.4:0):0);for(let i=0;i<=nx;i+=step){const x=-w+.12+(o.W-.24)*i/nx;P(o.crown?'stone':'metal_painted',o.fin,x-.12,x+.12,y0,y1,sd>0?d:-d-.2,sd>0?d+.2:-d)}for(let i=0;i<=nz;i+=step){const z=-d+.12+(o.D-.24)*i/nz;P(o.crown?'stone':'metal_painted',o.fin,sd>0?w:-w-.2,sd>0?w+.2:-w,y0,y1,z-.12,z+.12)}}}
  if(o.slabs||o.band)for(let i=1;i<=n;i++){const y=b0+F0*i,h=o.slabs?.34:.16,p=o.slabs?.3:.07,m=[o.slabs?'concrete':'stone',o.slabs?'#c8c4b8':'#d8cfba'];P(...m,-w-p,w+p,y-h/2,y+h/2,d,d+p);P(...m,-w-p,w+p,y-h/2,y+h/2,-d-p,-d);P(...m,w,w+p,y-h/2,y+h/2,-d,d);P(...m,-w-p,-w,y-h/2,y+h/2,-d,d)}
  b.canopy(0,b0+2.75,d+.2,4.4,2,o.hotel?'#7a2a24':'#2a2f32');b.sign(o.sign,0,b0+3.12,d+2.28,Math.min(4.3,o.sign.length*.34+.4),.34,{c:o.hotel?'#7a2a24':'#2a2f32',tc:'#f6e8c0',e:.6});b.steps(0,d,3,b0);b.bb('concrete','#a8a49a',c2-1.6,c2+.1,-.4,b0-.02,-d-.8,-d,{sup:'found',hp:1e9,snd:'concrete'});b.porchLight(c2-1.6,b0+2.2,-d-.2);b.fixLight(-d);
  // the name on the roof, big enough to read from the river
  {const y=top+1.1,L=Math.min(o.W-2,o.sign.length*1.05);for(let x=-L/2;x<=L/2+.01;x+=L/4)b.bb('metal_painted','#3a3e40',x-.06,x+.06,y,y+2.3,d-.35,d-.23,{sup:'roof',hp:80});b.sign(o.sign,0,y+1.45,d-.12,L,1.5,{c:'#20262a',tc:'#ffe2a0',e:.9})}
  b.vents(c3,w-1.5,-d+1.5,d-3,top+.06,4);b.vents(-w+1.5,c0,-2,d-3,top+.06,2);b.solid=top;if(o.crown)b.tank(-w+3,top+.06,-d+3);
  if(o.mast){const x=w-4,z=-d+4;for(let i=0;i<5;i++)b.add('cyl','metal_painted',i%2?'#e8e4da':'#b8342a',.34-i*.05,3.2,.34-i*.05,x,top+1.7+i*3.2,z,{sup:'roof',hp:200,snd:'metal'});b.add('sph','plastic','#ff3a2a',.4,.4,.4,x,top+16.4,z,{...TR,e:3,snd:'glass'});b.h=top+16.6}
  b.grow(-w-.3,w+.3,-d-1,d+2.4);b.front=0;return b.done()}

// ------------------------------------------------------------------ parking garage: three decks and a roof deck, joined by ramps
function garage(s){const w=15,d=16,F0=3.1,n=4,b0=.06,st={b:b0,m:'concrete',c:'#b8b4aa',t:'#c8c4b8',d:'#5a6468',win:'case'},b=mk({...s,pal:null},'store','City Parking',st),r=s.rng,K={sup:'floor',hp:420,snd:'concrete',in:0};b.lite={};b.w=30;b.d=32;b.floors=n;
  const rw=5.6,z0r=-9,z1r=9,lane=i=>i%2?[-w+.3,-w+.3+rw]:[w-.3-rw,w-.3],holeAt=i=>{const[a,c]=lane(i);return{x0:a,x1:c,z0:z0r,z1:z1r}};
  for(let i=0;i<n;i++){const y=b0+F0*i,hole=i?holeAt(i-1):null;b.slab(-w,w,-d,d,hole,(a,c,e,f)=>b.flat('concrete',i?'#a6a39b':'#8f8d86','concrete','#a29f96',a,c,e,f,y,i?.3:.2,i?K:{...K,sup:'found',hp:1e9}));
    b.R.push({n:'deck '+(i+1),k:'shop',fl:i,x0:-w+6.2,x1:w-6.2,z0:-d+.3,z1:d-.3,y0:y,y1:y+F0-.3,occ:[],ops:[],e:{x0:1,x1:1,z0:1,z1:1},i:b.R.length,wm:['concrete','#a6a39b'],fm:['concrete','#a6a39b']});
    // guard walls, open where the cars come in
    const g=1,G=(a,c,e,f)=>b.bb('concrete','#bdb9ae',a,c,y,y+g,e,f,{sup:'wall',hp:220,b:0});for(let k=0;k<6;k++){const a=-w+k*5,c=a+5;G(a,c,-d,-d+.22);if(i||k<2||k===3)G(a,c,d-.22,d)}for(let k=0;k<6;k++)for(const x of[-w,w-.22])G(x,x+.22,-d+.22+k*(2*d-.44)/6,-d+.22+(k+1)*(2*d-.44)/6);
    if(i<n-1){for(const x of[-w+.35,-w+6.1,0,w-6.1,w-.35])for(const z of[-d+.35,-5.4,5.4,d-.35])b.bb('concrete','#b4b0a6',x-.26,x+.26,y,y+F0-.3,z-.26,z+.26,{sup:'wall',hp:500,b:.02});
      for(const x of[-3.6,3.6]){for(const z of[-8,1,10]){b.add('box','plastic','#f2f0e4',1.4,.07,.2,x,y+F0-.36,z,{...TR,e:2.2,snd:'glass'})}b.lights.push({p:[x,y+F0-.6,0],c:'#f4f2e4',i:11,r:11})}
      // the ramp
      const[a,c]=lane(i),up=i%2?1:-1,L=z1r-z0r,sl=Math.atan2(F0,L);for(let k=0;k<5;k++){const t=(k+.5)/5,z=up<0?z1r-L*t:z0r+L*t;b.add('box','concrete','#9a978e',c-a,.24,L/5/Math.cos(sl),(a+c)/2,y+F0*t-.12,z,{...K,sup:'floor',r:[up<0?sl:-sl,0,0],nocol:1,b:0})}
      b.solidRamps.push({p:[(a+c)/2,y+F0/2-.1*Math.cos(sl),0],s:[c-a,.2,L/Math.cos(sl)],r:[up<0?sl:-sl,0,0]});
      const X=i%2?c+.05:a-.05;for(const h of[.5,1])b.bb('metal_painted','#d8b030',X-.05,X+.05,y+F0+h-.06,y+F0+h+.04,z0r+(up<0?0:.2),z1r,{sup:'trim',hp:80,snd:'metal'});for(let z=z0r;z<=z1r;z+=3)b.bb('metal_painted','#d8b030',X-.05,X+.05,y+F0,y+F0+1,z-.05,z+.05,TR)}
    b.add('box','metal_painted','#d8a020',.9,.9,.03,0,y+2,-5.4+.3,{...TR,txt:String(i+1),tc:'#1c1e20',th:.7});
    // painted bays
    for(const z of[-d+5.2,d-5.2])for(let k=-3;k<=3;k++)b.bb('road_paint','#eeeae0',k*2.6-.05,k*2.6+.05,y+.001,y+.006,z>0?z:z-4.8+.02,z>0?z+4.8:z,{...TR,hp:1e6,b:0})}
  const q=b.R;for(let i=0;i<n-1;i++){b.prep(q[i]);for(const[f,x,z]of[['boxes',7,-13],['bin',-7,12],['barrel',6,3],['tyres',-6,-3]])if(r()<.7)b.center(q[i],F[f](r,b.P),x,z,r()*3)}
  b.sign('CITY PARKING',0,b0+F0*2+.5,d+.1,8,1.1,{c:'#1f4a7a',tc:'#ffffff',e:.5});b.bb('metal_painted','#d8b030',-4.8,4.8,b0+2.65,b0+2.8,d-.1,d+.02,{...TR,txt:'CLEARANCE 2.6 M',tc:'#1c1e20',th:.13});b.h=b0+F0*n;b.grow(-w,w,-d,d+.3);b.front=0;return b.done()}

// ------------------------------------------------------------------ building site: a bare frame with stairs, planks and a tower crane
function site(s){const w=9,d=9,F0=3.4,n=6,b0=.05,st={b:b0,m:'concrete',c:'#b0aca0',t:'#c8c4b8',d:'#5a6468',win:'case'},b=mk({...s,pal:null},'store','Building site',st),r=s.rng,K={sup:'floor',hp:420,snd:'concrete',in:0},S={x:-w+.6,zb:3.4,w:1.3,open:1};b.lite={};b.w=18;b.d=18;b.floors=n;
  for(let i=0;i<=n;i++){const y=b0+F0*i,hole=i?b.holeOf(S,F0):null,q={n:'level '+(i+1),k:'shop',fl:i,x0:-w,x1:w,z0:-d,z1:d,y0:y,y1:y+F0-.25,occ:[],ops:[],e:{x0:1,x1:1,z0:1,z1:1},i:b.R.length,wm:['concrete','#a6a39b'],fm:['concrete','#a6a39b']};if(i<n)b.R.push(q);
    b.slab(-w,w,-d,d,hole,(a,c,e,f)=>{if(i>3&&a>w-5&&e>0||i===n&&a>-1)return;b.flat('concrete','#aaa79e','concrete','#a29f96',a,c,e,f,y,i?.26:.2,i?K:{...K,sup:'found',hp:1e9})});
    if(i<n){for(const x of[-w+.3,-w+6,w-6,w-.3])for(const z of[-d+.3,0,d-.3]){if(i>3&&x>w-5&&z>=0)continue;b.bb('concrete','#b0ada4',x-.25,x+.25,y,y+F0-.26,z-.25,z+.25,{sup:'wall',hp:520,b:.02})}
      b.liteStair(S,y,F0,[q]);if(i){b.liteRail(hole,y,[q],1);for(const[a,c,e,f]of[[-w,w,-d,-d+.05],[-w,w,d-.05,d],[-w,-w+.05,-d,d],[w-.05,w,-d,d]]){if(i>3&&(f===d||c===w))continue;for(const h of[.5,1])b.bb('wood_worn','#c09a5c',a,c,y+h-.07,y+h+.05,e,f,{sup:'trim',hp:26,snd:'wood'})}}
      for(const[f,x,z]of[['pallets'],['boxes',3,-5],['barrel',5,4],['workbench',1,2],['gascan',-2,-6],['crate',6,-2]])if(F[f]&&r()<.7)b.center(q,F[f](r,b.P),x+r(),z+r(),r()*3)
      if(i%2)b.bb('fabric','#3f7a58',-w+6.2,w-6.2,y+.1,y+F0-.3,d+.02,d+.04,{...TR,hp:8,snd:'fabric'});b.lights.push({p:[0,y+2.7,0],c:'#ffe8c0',i:10,r:9})}
    else for(const x of[-w+.3,-w+6])for(const z of[-d+.3,0,d-.3])for(const[a,c]of[[-.12,-.12],[.12,.12]])b.bb('rust','#fff',x+a-.02,x+a+.02,y,y+1.1,z+c-.02,z+c+.02,TR)}
  // the crane: a square mast and a long arm, seen from everywhere
  {const X=w+3.2,Z=-2,H=40,Y='#d8a52a',m='metal_painted',L={sup:'found',hp:900,snd:'metal'};b.bb('concrete','#a8a49a',X-2,X+2,-.4,.5,Z-2,Z+2,{sup:'found',hp:1e9});for(let y=.5;y<H;y+=4){for(const a of[-.7,.7])for(const c of[-.7,.7])b.bb(m,Y,X+a-.09,X+a+.09,y,y+4,Z+c-.09,Z+c+.09,{...L,nocol:0});for(const a of[-.7,.7]){b.add('box',m,Y,.07,4.2,.07,X+a,y+2,Z,{...L,nocol:1,r:[a>0?.33:-.33,0,0]});b.add('box',m,Y,.07,4.2,.07,X,y+2,Z+a,{...L,nocol:1,r:[0,0,a>0?.33:-.33]})}}
    b.bb(m,'#e8e4da',X-1.1,X+1.1,H+.5,H+2.7,Z+.9,Z+2.6,L);b.bb('plastic','#4a6270',X-1.02,X+1.02,H+1.3,H+2.5,Z+2.6,Z+2.64,{...L,nocol:1,snd:'glass',hp:6});const y=H+1.2,A=-30,C=11;for(const c of[-.55,.55])for(let x=A;x<C;x+=8.2)b.bb(m,Y,X+x,X+Math.min(C,x+8.2),y,y+.16,Z+c-.08,Z+c+.08,{...L,nocol:0});for(let x=A;x<C;x+=8.2)b.bb(m,Y,X+x,X+Math.min(C,x+8.2),y+1.15,y+1.29,Z-.07,Z+.07,{...L,nocol:1});for(let x=A+1;x<C;x+=2.05)b.add('box',m,Y,.06,1.65,.06,X+x,y+.65,Z,{...L,nocol:1,r:[0,0,(Math.round((x-A-1)/2.05)%2?1:-1)*.72]});
    b.bb(m,Y,X-.5,X+.5,y,y+5.4,Z-.4,Z+.4,{...L,nocol:1});for(const[x,l]of[[A+8,1],[C-1.5,1]]){const D=Math.hypot(x,4.2);b.add('box',m,'#2c2e30',D,.05,.05,X+x/2,y+3.3,Z,{...L,nocol:1,r:[0,0,Math.atan2(4.2,-x)+(x<0?0:PI)]})}b.bb('concrete','#8f8c84',X+C-3,X+C-.6,y-1.7,y,Z-.7,Z+.7,L);
    b.bb('metal_painted','#2c2e30',X-20.03,X-19.97,y-12,y,Z-.03,Z+.03,{...L,nocol:1});b.bb(m,'#c83a2c',X-20.3,X-19.7,y-12.8,y-12,Z-.3,Z+.3,{...L,nocol:1});b.h=H+7}
  b.sign('HARROW HEIGHTS  COMING SOON',0,b0+F0+1.4,d+.12,9,1.3,{c:'#e8e4d8',tc:'#23404e',e:.1});b.grow(-w,w+5.4,-d,d+.3);b.front=0;return b.done()}

// ------------------------------------------------------------------ fire lookout: a cabin with glass all round on top of an open timber tower
function lookout(s){const w=2.9,d=3.1,F0=3.2,n=4,b0=.05,b=mk({...s,pal:null},'store','Fire lookout',{b:b0,m:'log',c:'#8a5f3c',t:'#5a3a24',d:'#5a3a24',win:'grid'}),S={x:-w+.35,zb:2.5,w:1.15,open:1},P={sup:'wall',hp:220,snd:'wood'},W='wood_worn',T0='#8a6a48';b.lite={steps:['wood_worn','#9a7a54']};b.w=2*w;b.d=2*d;b.floors=n;
  for(let i=0;i<=n;i++){const y=b0+F0*i,hole=i?b.holeOf(S,F0):null,q={n:i===n?'watch room':'landing '+(i+1),k:'shop',fl:i,x0:-w,x1:w,z0:-d,z1:d,y0:y,y1:y+2.5,occ:[],ops:[],e:{x0:1,x1:1,z0:1,z1:1},i:b.R.length,wm:['log','#b98a5c'],fm:['floor_wood','#a08058']};b.R.push(q);
    b.slab(-w,w,-d,d,hole,(a,c,e,f)=>b.flat(i?'barnwood':'concrete',i?'#8a7058':'#a29f96','barnwood','#7a6248',a,c,e,f,y,i?.16:.2,{sup:i?'floor':'found',hp:i?160:1e9,in:0,snd:i?'wood':'concrete'}));
    if(i<n){for(const x of[-w,w])for(const z of[-d,d])b.bb(W,'#7a5638',x-.15,x+.15,y,y+F0-.16,z-.15,z+.15,P);
      for(const x of[-w,w])for(const k of[1,-1])b.add('box',W,T0,.09,Math.hypot(F0,2*d)-.3,.16,x,y+F0/2,0,{...TR,hp:40,snd:'wood',nocol:1,r:[k*Math.atan2(2*d,F0),0,0]});for(const k of[1,-1])b.add('box',W,T0,.16,Math.hypot(F0,2*w)-.3,.09,0,y+F0/2,-d,{...TR,hp:40,snd:'wood',nocol:1,r:[0,0,k*Math.atan2(2*w,F0)]});
      b.liteStair(S,y,F0,[q])}
    if(i){b.liteRail(hole,y,[q],1);const top=i===n;for(const[a,c,e,f]of[[-w,w,-d,-d+.08],[-w,w,d-.08,d],[-w,-w+.08,-d,d],[w-.08,w,-d,d]]){for(const h of top?[.95]:[.5,1])b.bb(W,T0,a,c,y+h-.06,y+h+.05,e,f,{sup:'trim',hp:30,snd:'wood'});
      if(top)b.bb('board_batten','#6f7f62',a,c,y,y+.88,e,f,{sup:'wall',hp:60,snd:'wood'})}}}
  // the watch room: posts, open above the sill, a wide roof, a map table and a stove
  const y=b0+F0*n;for(const x of[-w+.06,0,w-.06])for(const z of[-d+.06,d-.06])b.bb(W,'#7a5638',x-.07,x+.07,y+.9,y+2.5,z-.07,z+.07,{sup:'wall',hp:60,snd:'wood'});
  const e=.9;for(const[sx,sz]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=w+e,Z=d+e,L=sx?Z*2:X*2,run=sx?X:Z,H=1.25,sl=Math.atan2(H,run);for(let k=0;k<4;k++){const t=(k+.5)/4;b.add('box','roof_shake','#6a5a48',sx?run/4/Math.cos(sl)+.05:L*(1-t)+.35,.09,sx?L*(1-t)+.35:run/4/Math.cos(sl)+.05,sx*run*(1-t),y+2.5+H*t,sz*run*(1-t),{sup:'roof',hp:60,snd:'wood',b:.01,r:[sz*sl,0,-sx*sl]})}}
  const q=b.R[n];b.prep(q);for(const[f,x,z,a]of[['table',1.4,-1.6,0],['crate',2,1.4,.3],['stool',1.4,-.6,0]])if(F[f])b.center(q,F[f](s.rng||b.r,b.P),x,z,a);
  b.lights.push({p:[0,y+2.3,0],c:'#ffd9a0',i:9,r:8});b.h=y+4;b.grow(-w-.2,w+.2,-d-.2,d+.2);b.front=0;return b.done()}

export const SHOPKIT={shop,dressShop,tubes,WALLS,live}; // for oldtown.js
export const URBAN={};for(const k in WU)URBAN[k]=s=>walkup({...s,plan:k});for(const k in TW)URBAN[k]=s=>tower({...s,plan:k});URBAN.parking_garage=garage;URBAN.site_frame=site;URBAN.lookout=lookout;{const f=makeHighrise({shop,dressShop,tubes,WALLS});for(const k in HR)URBAN[k]=s=>f({...s,plan:k})}
export const URBAN_PLANS=[...Object.keys(WU).map(k=>[k,['walkup',k],WU[k].m==='brick'?'brickc':WU[k].m==='stone'?'limestone':'stuccoc']),...Object.keys(TW).map(k=>[k,['tower',k],TW[k].m==='brick'?'brickc':'limestone']),['parking_garage',['garage'],'limestone'],['site_frame',['site'],'limestone'],['lookout',['lookout'],'limestone'],...HR_PLANS];
