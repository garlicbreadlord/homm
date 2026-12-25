// Buildings of the harbor map: a cargo ship at the quay, the crane over it, big warehouses, a lighthouse. Built like those in urban.js.
import {mk} from './buildings.js';
import {F} from './furniture.js';
const PI=Math.PI,{min,max,hypot,atan2,sin,cos,floor}=Math,TR={sup:'trim',nocol:1,b:.004},MT='metal_painted',CON=['#8c3a2c','#2f5878','#3f6b4e','#b07a2c','#7a7f82','#5b3b52','#a8a49a','#1f3f5c'];
const room=(b,n,fl,x0,x1,z0,z1,y0,y1,o={})=>{const q={n,k:'shop',fl,x0,x1,z0,z1,y0,y1,occ:[],ops:[],e:{x0:1,x1:1,z0:1,z1:1},i:b.R.length,wm:['concrete','#a6a39b'],fm:['concrete','#a6a39b'],...o};b.R.push(q);return q};
// a shipping container with its middle at x, y (floor), z, lying along x. open: hollow, one end wide open
export function box20(put,x,y,z,c,open,o={}){const L=6.06,W=2.44,H=2.59,K={sup:'wall',hp:420,snd:'metal',b:0,...o};if(!open){put('corrugated',c,L,H-.02,W,x,y+H/2,z,K);put(MT,'#3a3d3f',.05,H-.3,.08,x+L/2+.02,y+H/2,z,{...K,nocol:1});return}
  put('corrugated',c,L,.1,W,x,y+H-.05,z,K);put('wood_worn','#7a6248',L-.14,.12,W-.14,x,y+.06,z,K);for(const s of[-1,1])put('corrugated',c,L,H-.2,.06,x,y+H/2,z+s*(W/2-.03),K);put('corrugated',c,.06,H-.2,W-.12,x-open*(L/2-.03),y+H/2,z,K)}

// ---- the ship. y 0 is the water; the quay is 2 m higher, on the +z side
function ship(s){const b=mk({...s,pal:null},'store','Cargo ship',{b:0,m:MT,c:'#20303c',t:'#e8e6de',d:'#e8e6de',win:'case'}),r=s.rng||(()=>.5),X0=-42,X1=28,W=7,D=3.6,H={sup:'found',hp:1400,snd:'metal'},put=(m,c,w,h,d,x,y,z,o)=>b.add('box',m,c,w,h,d,x,y,z,o),RED='#7d2f26',NAVY='#22384a',DECK='#6b4438',gx=-21;b.lite={steps:[MT,'#8b9094']};b.w=84;b.d=14;b.floors=5;
  room(b,'main deck',0,X0,X1,-W,W,D,D+2.6);
  for(const z of[-1,1]){for(let x=X0;x<X1;x+=7){b.bb(MT,RED,x,x+7,-3.2,.8,z*W-.15,z*W+.15,H);const cut=z>0&&x<=gx&&x+7>gx;if(!cut)b.bb(MT,NAVY,x,x+7,.8,D+1,z*W-.15,z*W+.15,H);else{b.bb(MT,NAVY,x,x+7,.8,D-.02,z*W-.15,z*W+.15,H);b.bb(MT,NAVY,x+3,x+7,D-.02,D+1,z*W-.15,z*W+.15,H)}}
    const L=hypot(14,W),a=atan2(W,14);for(let k=0;k<2;k++){const t=(k+.5)/2,x=X1+14*t,v=z*W*(1-t);b.add('box',MT,RED,L/2+.1,4,.3,x,-1.2,v,{...H,r:[0,z*a,0]});b.add('box',MT,NAVY,L/2+.1,D+.8+k*.5,.3,x,.8+(D+.8+k*.5)/2,v,{...H,r:[0,z*a,0]})}
    b.bb(MT,'#e8e6de',X0,X1,D+1,D+1.08,z*W-.2,z*W+.2,{...TR,snd:'metal'})}
  b.bb(MT,RED,X0-.15,X0+.15,-3.2,.8,-W,W,H);b.bb(MT,NAVY,X0-.15,X0+.15,.8,D+1,-W,W,H);
  for(let x=X0;x<X1;x+=7)for(const z of[-1,1])b.flat(MT,DECK,MT,DECK,x,x+7,z>0?0:-W,z>0?W:0,D,.2,{...H,in:0});for(let k=0;k<5;k++){const w=W*(1-(k+.55)/5);b.flat(MT,DECK,MT,DECK,X1+k*2.8,X1+(k+1)*2.8,-w,w,D,.2,{...H,in:0})}
  // gangway from the quay
  {const z0=6.9,z1=12,y0=D,y1=2.02,L=hypot(z1-z0,y0-y1),a=atan2(y0-y1,z1-z0),p=[gx+1.5,(y0+y1)/2,(z0+z1)/2];b.add('box',MT,'#9aa0a2',1.5,.1,L,...p,{sup:'floor',hp:200,snd:'metal',r:[a,0,0],nocol:1});b.solidRamps.push({p:[p[0],p[1]-.05,p[2]],s:[1.5,.2,L],r:[a,0,0]});for(const x of[-.75,.75])for(const h of[.5,1])b.add('box',MT,'#e0b030',.05,.05,L,p[0]+x,p[1]+h,p[2],{...TR,r:[a,0,0],snd:'metal'})}
  // cargo on the deck, stacked two to three high with a way through on both sides
  for(let i=0;i<7;i++)for(const z of[-3.75,-1.25,1.25,3.75]){const x=-15.5+i*6.35,n=(i===0&&z>0)?1:1+floor(r()*2.99),op=r()<.22&&n<3?(r()<.5?1:-1):0;for(let k=0;k<n;k++)box20(put,x,D+k*2.6,z,CON[floor(r()*CON.length)],k===0?op:0,{sup:k?'wall':'found'})}
  // the deckhouse: four decks and a bridge with windows all round
  const x0=X0+2,x1=-26.5,w=5.4,F0=2.8,S={x:x0+.5,zb:1.9,w:1.15,open:1},CR='#e8e6de';for(let i=0;i<5;i++){const y=D+F0*i,hole=i?b.holeOf(S,F0):null,top=i===4,q=room(b,['mess','cabins','crew room','officers','bridge'][i],i+1,x0,x1,-w,w,y,y+F0-.12,{wm:[MT,CR],fm:['floor_wood','#7f8488']});
    if(i)b.slab(x0,x1,-w,w,hole,(a,c,e,f)=>b.flat('concrete','#7f868a',MT,CR,a,c,e,f,y,.12,{sup:'floor',hp:260,in:0,snd:'metal'}));
    const wl=(a,c,e,f,y0,y1,o={})=>b.bb(MT,CR,a,c,y0,y1,e,f,{sup:'wall',hp:240,snd:'metal',b:.004,...o}),sill=top?.95:1,hd=top?2.15:1.85;
    for(const side of['x0','x1','z0','z1']){const ax=side[0]==='x',A=ax?-w:x0,B=ax?w:x1,P=side==='x0'?x0:side==='x1'?x1:side==='z0'?-w:w,W4=(a,c,y0,y1,o)=>ax?wl(P-.07,P+.07,a,c,y0,y1,o):wl(a,c,P-.07,P+.07,y0,y1,o),n=Math.round((B-A)/2.7),d=(B-A)/n;
      for(let k=0;k<n;k++){const a=A+k*d,c=a+d,door=i===0&&(side==='x1'&&k===1||side[0]==='z'&&k===2);if(door){W4(a,a+.8,y,y+F0);W4(c-.8,c,y,y+F0);W4(a+.8,c-.8,y+2.05,y+F0);continue}
        W4(a,c,y,y+sill);W4(a,c,y+hd,y+F0);W4(a,a+.32,y+sill,y+hd);W4(c-.32,c,y+sill,y+hd);if(!top)W4(a+.32,c-.32,y+sill,y+hd,{nocol:1,hp:4,snd:'glass'});b.pieces.at(-1).c=top?CR:'#3c4c55'}}
    b.liteStair&&i<4&&b.liteStair(S,y,F0,[q]);if(i)b.liteRail(hole,y,[q],1);b.lights.push({p:[-31,y+2.4,0],c:'#fff0d4',i:11,r:9});b.prep(q);
    for(const[f,x,z,a]of[[['table','crate'][i%2],-30,3,0],['stool',-30,1.6,0],[i===4?'workbench':'boxes',-28,-3.6,PI/2],['crate',-35,-4,.2]])if(F[f])b.center(q,F[f](r,b.P),x,z,a)}
  const T=D+F0*5;b.flat(MT,'#8b9094',MT,CR,x0-.4,x1+.6,-w-1.4,w+1.4,T,.12,{sup:'roof',hp:240,snd:'metal'});b.bb(MT,'#c23a2a',x0+.6,x0+3.4,T,T+3.4,-1.5,1.5,{sup:'wall',hp:300,snd:'metal'});b.bb(MT,'#1d2022',x0+.6,x0+3.4,T+3.4,T+4,-1.5,1.5,TR);b.bb(MT,CR,x1-3,x1-2.8,T,T+6,-.1,.1,{...TR,snd:'metal'});b.bb(MT,CR,x1-3,x1-2.8,T+4,T+4.15,-1.6,1.6,TR);
  b.bb(MT,'#d8d4c8',X1+5,X1+5.25,D,D+7,-.12,.12,{sup:'wall',hp:120,snd:'metal'});for(const z of[-1.2,1.2])b.center(b.R[0],F.barrel?F.barrel(r,b.P):F.crate(r,b.P),X1+2.5,z,0);
  b.sign('MERIDIAN STAR',X1-9,2.6,W+.18,9,1.1,{c:NAVY,tc:'#eceae2',e:0});b.h=T+6;b.grow(X0-.3,X1+14.2,-W-.4,12.2);b.front=gx;return b.done()}

// ---- the crane on the quay: four legs, a stair tower inside, a boom over the ship (-z) that can be walked
function crane(s){const b=mk({...s,pal:null},'store','Dock crane',{b:.05,m:MT,c:'#c8542c',t:'#c8542c',d:'#5a6468',win:'case'}),C='#c8542c',G='#8b9094',n=6,F0=4.1,Y=.05+n*F0,w=8,d=4.6,L={sup:'wall',hp:900,snd:'metal'};b.lite={steps:[MT,G]};b.w=17;b.d=10;b.floors=n;
  for(const x of[-w,w])for(const z of[-d,d]){for(let i=0;i<n;i++)b.bb(MT,C,x-.4,x+.4,.05+i*F0,.05+(i+1)*F0,z-.4,z+.4,{...L,sup:i?'wall':'found'});b.bb('rubber','#222',x-1.3,x+1.3,0,.5,z-.5,z+.5,{sup:'found',hp:1e9,snd:'metal'})}
  for(const z of[-d,d])for(const y of[8.4,Y-.6])b.bb(MT,C,-w,w,y,y+.8,z-.35,z+.35,L);for(const x of[-w,w]){for(const y of[8.4,Y-.6])b.bb(MT,C,x-.35,x+.35,y,y+.8,-d,d,L);for(const k of[1,-1])b.add('box',MT,C,.3,hypot(9.2,14),.3,x,16.3,0,{...L,nocol:1,r:[k*atan2(9.2,14),0,0]})}
  // stairs up to the boom, between two of the legs
  const S={x:-w+1,zb:3.2,w:1.15,open:1},A=-w+.7,B=-w+4;for(let i=0;i<=n;i++){const y=.05+i*F0,hole=i?b.holeOf(S,F0):null,q=room(b,i===n?'boom':'landing '+(i+1),i,A,B,-4.2,4.2,y,y+3);if(i)b.slab(A,B,-4.2,4.2,hole,(a,c,e,f)=>b.flat(MT,G,MT,G,a,c,e,f,y,.1,{sup:'floor',hp:260,snd:'metal'}));else b.slab(A,B,-4.2,4.2,null,(a,c,e,f)=>b.flat('concrete','#a29f96','concrete','#a29f96',a,c,e,f,y,.1,{sup:'found',hp:1e9}));
    if(i<n)b.liteStair(S,y,F0,[q]);if(i){b.liteRail(hole,y,[q],1);for(const[a,c,e,f]of[[A,B,-4.2,-4.14],[A,B,4.14,4.2],[A,A+.06,-4.2,4.2],...(i<n?[[B-.06,B,-4.2,4.2]]:[])])for(const h of[.5,1])b.bb(MT,'#e0b030',a,c,y+h-.04,y+h+.02,e,f,{sup:'trim',hp:40,snd:'metal'})}}
  // the walk across to the boom and out along it
  const y=Y,FL={sup:'floor',hp:500,snd:'metal'};b.flat(MT,G,MT,G,B,1.6,-1.2,1.2,y,.12,FL);for(let z=-40;z<14;z+=9){b.flat(MT,G,MT,G,-1.6,1.6,z,z+9,y,.14,FL);for(const x of[-1.6,1.6]){b.bb(MT,C,x-.18,x+.18,y-1.2,y-.14,z,z+9,{...L,nocol:0});for(const h of[.5,1.05]){if(x<0&&z===-4)continue;b.bb(MT,'#e0b030',x-.03,x+.03,y+h-.04,y+h+.02,z,z+9,{sup:'trim',hp:40,snd:'metal'})}}}
  for(const h of[.5,1.05])for(const z of[-40,14])b.bb(MT,'#e0b030',-1.6,1.6,y+h-.04,y+h+.02,z-.03,z+.03,{sup:'trim',hp:40,snd:'metal'});
  for(const x of[-2.2,2.2])b.bb(MT,C,x-.25,x+.25,y-.6,y+11,-4.85,-4.35,L);b.bb(MT,C,-2.4,2.4,y+10.4,y+11,-4.9,-4.3,L);for(const z of[-34,-18,12]){const D=hypot(z+4.6,10.6);b.add('box',MT,'#2c2e30',.09,.09,D,1.9,y+5.3,(z-4.6)/2,{...L,nocol:1,r:[atan2(10.6,z+4.6)*(z<0?-1:-1)+(z<0?PI:0),0,0]})}
  b.bb('corrugated','#d9d5c9',-1.5,1.5,y+.02,y+2.9,8.2,13.4,{...L,hp:200});b.bb(MT,'#e8e4da',1.75,3.6,y-3.2,y-1.2,-14,-11.6,{...L,hp:160});b.bb('plastic','#40525c',1.8,3.55,y-2.4,y-1.4,-14.04,-14,{...TR,snd:'glass'});
  for(const x of[-.9,.9])b.bb(MT,'#1f2224',x-.03,x+.03,y-13,y-1.3,-20.03,-19.97,{...L,nocol:1});b.bb(MT,'#e0b030',-3,3,y-13.4,y-13,-21.2,-18.8,{...L,nocol:1});
  b.lights.push({p:[0,y-1.6,-8],c:'#fff2d8',i:14,r:14});b.h=y+11;b.grow(-w-1.3,w+1.3,-d-.6,d+.6);b.front=0;return b.done()}

// ---- a warehouse: one tall hall with two gates, racks, an office loft up a stair
function warehouse(s){const w=13,d=9,H=6.4,b0=.1,b=mk({...s,pal:null},'store','Warehouse',{b:b0,m:'corrugated',c:s.plan==='wh_blue'?'#5f7f92':s.plan==='wh_red'?'#8a4a3a':'#9a9c94',t:'#4a4f52',d:'#4a4f52',win:'case'}),r=s.rng||(()=>.5),c=b.st.c,WL={sup:'wall',hp:110,snd:'metal',b:0},P={sup:'wall',hp:500,snd:'metal'};b.lite={};b.w=2*w;b.d=2*d;b.floors=2;
  const q=room(b,'hall',0,-w,w,-d,d,b0,b0+H-.2);b.slab(-w,w,-d,d,null,(a,e,f,g)=>b.flat('concrete','#a19d92','concrete','#a19d92',a,e,f,g,b0,.3,{sup:'found',hp:1e9,snd:'concrete'}));
  const wall=(a,e,f,g,y0,y1)=>{b.bb('corrugated',c,a,e,y0,y1,f,g,WL)},gate=[[-9,-4.4],[4.4,9]];
  for(let i=0;i<10;i++){const a=-w+i*2.6,e=a+2.6;for(const y of[[b0,3.3],[3.3,H]])if(!(i===4&&y[0]<1))wall(a,e,-d-.05,-d+.05,...y);else wall(a,e,-d-.05,-d+.05,b0+2.3,3.3)}
  {let xs=[-w,-9,-4.4,0,4.4,9,w];for(let i=0;i<6;i++){const a=xs[i],e=xs[i+1],g=gate.some(k=>k[0]===a);if(!g)wall(a,e,d-.05,d+.05,b0,4.4);else{const up=r()<.6?4.3-.6:4.3-2.2;b.bb('corrugated','#c9b26a',a+.1,e-.1,up,4.4,d-.16,d-.1,{...WL,hp:80});for(const x of[a,e])b.bb(MT,'#d8b030',x-.12,x+.12,b0,1.2,d+.05,d+.3,{...P,hp:200})}wall(a,e,d-.05,d+.05,4.4,H)}}
  for(const x of[-w,w])for(let i=0;i<6;i++)for(const y of[[b0,2.6],[3.6,H]])wall(x-.05,x+.05,-d+i*3,-d+i*3+3,...y);for(const x of[-w,w])for(let i=0;i<6;i++)b.bb('plastic','#93a7ac',x-.04,x+.04,2.6,3.6,-d+i*3+.05,-d+i*3+2.95,{sup:'trim',hp:8,snd:'glass'});
  for(const x of[-w+.25,-4.4,4.4,w-.25])for(const z of[-d+.25,d-.4])b.bb(MT,'#6a7074',x-.15,x+.15,b0,H,z-.15,z+.15,P);
  // the roof, in sheets, with skylights
  const p=.24,L=d+.5,sl=atan2(p*L,L);for(const k of[-1,1])for(let i=0;i<5;i++)for(let j=0;j<2;j++){const t=(j+.5)/2*L,sky=i%2&&!j;b.add('box',sky?'plastic':'corrugated',sky?'#a9b8ba':'#8d9294',5.3,.07,L/2/cos(sl)+.05,-w+2.6+i*5.2,H+p*(L-t)+.05,k*t,{sup:'roof',hp:sky?14:90,snd:sky?'plastic':'metal',b:0,r:[k*sl,0,0]})}
  for(const x of[-w,w])for(const k of[-1,1])b.pieces.push&&b.add('wedge','corrugated',c,d,p*L-.1,.1,x,H+(p*L-.1)/2,k*d/2,{...WL,r:[0,k*PI/2,0]});
  for(const x of[-4.4,4.4])b.bb(MT,'#6a7074',x-.12,x+.12,H-.35,H,-d,d,{...TR,snd:'metal'});for(const x of[-8.6,0,8.6])b.lights.push({p:[x,H-.9,0],c:'#fff3dc',i:22,r:14});
  // racks along the back, an office loft in one corner
  for(const x of[-10.8,-7.4,3.2,6.6]){for(const y of[1.5,3])b.bb('wood_worn','#a08058',x,x+3,b0+y,b0+y+.08,-d+.5,-d+1.8,{in:1,sup:'floor',hp:60,snd:'wood'});for(const a of[0,3])for(const z of[.5,1.8])b.bb(MT,'#c86a2a',x+a-.05,x+a+.05,b0,b0+4,-d+z-.05,-d+z+.05,{in:1,hp:90,sup:'wall',snd:'metal'});for(let k=0;k<4;k++)if(r()<.8)b.bb(k%2?'cardboard':'wood_worn',k%2?'#b08a58':'#96744c',x+.2+(k%2)*1.4,x+1.4+(k%2)*1.4,b0+(k<2?1.58:3.08),b0+(k<2?2.4:3.8),-d+.6,-d+1.6,{in:1,hp:12,sup:'trim',snd:k%2?'cardboard':'wood'})}
  {const S={x:w-1.4,zb:d-3.6,w:1.1,open:-1},y=b0+3.1,hole=b.holeOf(S,3.1),q2=room(b,'office',1,w-5.6,w,-1.2-3.4,d-.1,y,H-.2);b.liteStair(S,b0,3.1,[q]);b.slab(w-5.6,w-.05,-4.6,2.2,hole,(a,e,f,g)=>b.flat('floor_wood','#8a7458','floor_wood','#8a7458',a,e,f,g,y,.12,{sup:'floor',hp:110,snd:'wood'}));for(const z of[-4.5,2.1])b.bb(MT,'#6a7074',w-5.5,w-5.3,b0,y-.121,z-.1,z+.1,P);for(const h of[.5,1])b.bb(MT,'#e0b030',w-5.62,w-5.56,y+h-.04,y+h+.02,-4.6,2.2,{sup:'trim',hp:30,snd:'metal'});b.liteRail(hole,y,[q2],1);b.prep(q2);for(const[f,x,z,a]of[['workbench',w-4.4,-3.6,0],['boxes',w-4.6,1.2,.4]])if(F[f])b.center(q2,F[f](r,b.P),x,z,a)}
  b.prep(q);for(const[f,x,z,a]of[['pallets',-9,2],['crate',-3,-3,.3],['crate',-1.6,-3.2,0],['barrel',-11.6,6],['barrel',-11.6,5],['workbench',0,-7.6,0],['pallets',-2,5,.1],['crate',2.6,2,.8],['gascan',-11.6,0]])if(F[f])b.center(q,F[f](r,b.P),x,z,a||0);
  b.sign({wh_red:'NORTHERN COLD STORE',wh_blue:'MERIDIAN LINE',wh_grey:'PORT MERROW FREIGHT'}[s.plan],0,5.4,d+.1,9,1,{c:'#e8e4d8',tc:'#23404e',e:.1});b.h=H+p*L;b.grow(-w-.1,w+.1,-d-.5,d+.5);b.front=-6.7;return b.done()}

// ---- the lighthouse: an eight-sided tower with stairs inside and a gallery round the lamp
function lighthouse(s){const R=4.4,F0=3.4,n=5,b0=.1,b=mk({...s,pal:null},'store','Lighthouse',{b:b0,m:'brick',c:'#eceae2',t:'#b8322a',d:'#b8322a',win:'case'}),S={x:-1.9,zb:2.5,w:1.15,open:1},r=s.rng||(()=>.5);b.lite={steps:['concrete','#a9a69e']};b.w=9;b.d=9;b.floors=n;
  const ring=(rad,y0,y1,m,c,o,skip)=>{const a=2*rad*Math.tan(PI/8)+.03;for(let k=0;k<8;k++){if(skip?.(k))continue;const t=k*PI/4;b.add('box',m,c,a,y1-y0,.28,sin(t)*rad,(y0+y1)/2,cos(t)*rad,{sup:'wall',hp:320,snd:'brick',b:0,r:[0,t,0],...o})}};
  const e=2.9;for(let i=0;i<=n;i++){const y=b0+F0*i,hole=i?b.holeOf(S,F0):null,q=room(b,i===n?'lamp room':'level '+(i+1),i,-e,e,-e,e,y,y+F0-.2);
    b.slab(-e,e,-e,e,hole,(a,c,f,g)=>b.flat('concrete','#a5a198','concrete','#c8c4ba',a,c,f,g,y,.18,{sup:i?'floor':'found',hp:i?300:1e9,snd:'concrete'}));for(const[d,D,h]of[[e,3.58,2.75],[3.58,4.27,2.1]])for(const s of[-1,1]){const o={sup:i?'floor':'found',hp:i?300:1e9,snd:'concrete'},p=min(s*d,s*D),q=max(s*d,s*D);b.flat('concrete','#a5a198','concrete','#c8c4ba',p,q,-h,h,y,.18,o);b.flat('concrete','#a5a198','concrete','#c8c4ba',-h,h,p,q,y,.18,o)}if(i<n)b.liteStair(S,y,F0,[q]);if(i)b.liteRail(hole,y,[q],1);b.lights.push({p:[1.4,y+2.6,0],c:'#ffe6bc',i:9,r:7});b.prep(q);if(i&&i<n)for(const[f,x,z]of[[['crate','boxes','barrel','stool'][i%4],1.8,1.6]])if(F[f])b.center(q,F[f](r,b.P),x,z,0);
    if(i===n)break;const c=i%2?'#b8322a':'#eceae2',win=k=>k%4===(i%2?1:2)&&i>0;ring(R,y,y+F0,'brick',c,{},k=>k===0&&i===0||win(k));
    if(!i){for(const x of[-1,1])b.bb('brick',c,x*1.2-.36,x*1.2+.36,y,y+F0,R-.14,R+.14,{sup:'wall',hp:320,snd:'brick'});b.bb('brick',c,-.84,.84,y+2.15,y+F0,R-.14,R+.14,{sup:'wall',hp:320,snd:'brick'})}
    else for(let k=0;k<8;k++)if(win(k)){const t=k*PI/4,a=2*R*Math.tan(PI/8)+.03;for(const[u,v,h0,h1]of[[0,a,0,1.1],[0,a,2.1,F0],[-a/2+.5,1,1.1,2.1],[a/2-.5,1,1.1,2.1]])b.add('box','brick',c,v,h1-h0,.28,sin(t)*R+cos(t)*u,y+(h0+h1)/2,cos(t)*R-sin(t)*u,{sup:'wall',hp:320,snd:'brick',b:0,r:[0,t,0]})}}
  const y=b0+F0*n,G=5.9;for(let k=0;k<8;k++){const t=k*PI/4,a=2*G*Math.tan(PI/8)+.05;b.add('box','concrete','#c8c4ba',a,.17,G-4.1,sin(t)*(G+4.1)/2,y-.1,cos(t)*(G+4.1)/2,{sup:'floor',hp:300,snd:'concrete',r:[0,t,0]});for(const h of[.5,1.05])b.add('box',MT,'#2c3032',a,.05,.05,sin(t)*(G-.05),y+h,cos(t)*(G-.05),{sup:'trim',hp:40,snd:'metal',r:[0,t,0]})}
  for(let k=0;k<8;k++){const t=(k+.5)*PI/4;b.add('box',MT,'#b8322a',.14,2.6,.14,sin(t)*3.3,y+1.3,cos(t)*3.3,{sup:'wall',hp:120,snd:'metal',r:[0,t,0]})}for(let k=0;k<3;k++)b.add('cyl',MT,'#b8322a',7.6-k*2.4,.55,7.6-k*2.4,0,y+2.85+k*.5,0,{sup:'roof',hp:160,snd:'metal'});
  b.add('cyl','plastic','#fff6d8',.9,1.2,.9,1.5,y+1.3,-1.5,{sup:'trim',hp:20,snd:'glass',e:2.4});b.add('cyl',MT,'#5a6064',1.1,.7,1.1,1.5,y+.35,-1.5,{sup:'trim',hp:60,snd:'metal'});b.h=y+4.6;b.grow(-4.6,4.6,-4.6,4.7);b.front=0;return b.done()}
export const DOCKS={ship_star:ship,quay_crane:crane,wh_grey:s=>warehouse({...s,plan:'wh_grey'}),wh_blue:s=>warehouse({...s,plan:'wh_blue'}),wh_red:s=>warehouse({...s,plan:'wh_red'}),light_tower:lighthouse};
export const DOCK_PLANS=[['ship_star',['ship'],'limestone'],['quay_crane',['quaycrane'],'limestone'],['wh_grey',['warehouse'],'limestone'],['wh_blue',['warehouse'],'limestone'],['wh_red',['warehouse'],'limestone'],['light_tower',['lighthouse'],'limestone']];
