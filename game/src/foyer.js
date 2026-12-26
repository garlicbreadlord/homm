// What fills the towers of a city. Kept apart from urban.js so that rooms can change without touching how the buildings stand.
//   foyer(b,q,hotel)  the ground floor: columns, a long front desk before the lifts, and two places to sit
//   offices(b,q)      an open floor of desks in groups of four, with a table to meet at
//   unfinished(b,q)   a floor between tenants: stud walls, plasterboard, paint
//   guestroom(b,q)    a hotel room
import {F,kit,q_} from './furniture.js';

const LOOK={office:{stone:'#a9a59a',wood:'#4a3020',seat:['#2f4a5c','#5c6468'],rug:[3.6,2.6]},hotel:{stone:'#8c5a44',wood:'#5a2c20',seat:['#6a2430','#7a5a34'],rug:[3.6,2.6]}};

const column=(H,L)=>{const k=kit(.72,.72,H);k.b('marble',L.stone,.6,H,.6,0,0,0,{hp:900,sup:'wall'});k.b('marble','#4c4844',.72,.18,.72,0,0,0,{hp:200});k.b('plaster','#d8d2c4',.74,.16,.74,0,H-.16,0,{hp:60,nocol:1});return k};

// Faces +z: a stone top over panels, a lower working side behind, two screens, a bell and a sign
function frontDesk(L,hotel){const w=4.6,k=kit(w,1.15,1.15);
  k.b('wood_grain',L.wood,w,1.02,.12,0,0,.42,{hp:120});k.b('marble','#3c3936',w+.1,.05,.36,0,1.02,.36,{hp:80});k.b('metal_brushed','#a98c54',w,.05,.02,0,.1,.49,{nocol:1});
  for(let i=-2;i<=2;i++)k.b('wood_grain','#6a4630',.8,.72,.02,i*.9,.2,.485,{nocol:1});
  for(const s of[-1,1]){k.b('wood_grain',L.wood,.1,1.02,1,s*(w/2-.05),0,-.05,{hp:90});k.b('plastic','#22262a',.46,.3,.03,s*1.2,.9,-.1,{hp:8,snd:'plastic'});k.b('plastic','#30363a',.1,.15,.1,s*1.2,.76,-.1,{nocol:1,hp:4});k.b('plastic','#3a3e42',.4,.02,.14,s*1.2,.76,-.3,{nocol:1,hp:4})}
  k.b('wood_grain','#7a5a40',w-.2,.04,.62,0,.72,-.12,{hp:60});
  k.y('metal_brushed','#c8a860',.09,.05,.5,1.07,.36,{nocol:1,hp:5});k.b('paper','#e8e2d2',.22,.02,.3,-.5,1.07,.36,{nocol:1,hp:2});
  if(hotel)for(let i=0;i<3;i++)k.b('leather',['#5a3422','#2e3a44','#6a5030'][i],.5-.06*i,.34,.2,-w/2-.4,.34*i,.1,{hp:20});
  return k}

const planter=(r,P)=>{const k=kit(1.7,.5,1.3);k.b('granite','#6c6a66',1.7,.46,.46,0,0,0,{hp:80,b:.012});k.b('dirt','#fff',1.58,.02,.36,0,.45,0,{nocol:1});
  for(const x of[-.55,0,.55])for(const p of F.plant(r,P).ps){if(p.p[1]<.3)continue;p.p[0]+=x;p.p[1]+=.16;k.ps.push(p)} // the leaves of three house plants, without their pots
  return k};

const mat=()=>{const k=kit(2.6,3,.02);k.b('carpet','#2b2d2f',2.6,.012,3,0,0,0,{nocol:1,hp:12});k.b('rubber','#17181a',2.72,.008,3.12,0,0,0,{nocol:1,hp:12});k.flat=1;return k};

export function foyer(b,q,hotel){b.prep(q);const r=b.r,P=b.P,L=LOOK[hotel?'hotel':'office'],W=q.i1-q.i0,D=q.k1-q.k0,cx=(q.i0+q.i1)/2,H=q.y1-q.y0,z=u=>q.k0+D*u,C=W*.25;
  for(const s of[-1,1])for(const u of[.3,.74])b.center(q,column(H,L),cx+s*C,z(u),0,{m:0});
  b.center(q,frontDesk(L,hotel),cx,z(.36),0);b.center(q,F.stool(r,P,.62),cx-1.2,z(.36)-1,0);b.center(q,F.stool(r,P,.62),cx+1.2,z(.36)-1,0);
  b.center(q,mat(),cx,q.k1-1.9,0,{force:1});
  for(const s of[-1,1]){const x=cx+s*W*.375,m=z(.54);b.center(q,F.rug(r,P,...L.rug),x,m,0,{force:1});
    b.center(q,F.sofa(r,P,2.1),x,m-1.35,0);b.center(q,F.sofa(r,P,2.1),x,m+1.35,Math.PI);b.center(q,F.coffee(r,P),x,m,0);
    b.center(q,planter(r,P),cx+s*C,z(.52),Math.PI/2);b.center(q,planter(r,P),cx+s*2.7,q.k1-.5,0)}
  for(const[n,o,...a]of[['picture',{s:'x0'},1.3,.85],['picture',{s:'x1'},1.3,.85],['picture',{s:'z0'},1.1,.75],['picture',{s:'z0'},1.1,.75],['clock',{s:'z0'}],['watercooler',{s:'x0'}],['plant',{corner:1}],['plant',{corner:1}]])b.along(q,F[n](r,P,...a),o);
  // stone round the walls, the house's name in brass over the desk, a beam between the columns
  b.panels(q,1.3,'marble',hotel?'#b08a74':'#8e9490','#a98c54');const y=q.y0+H,t={in:1,sup:'trim',nocol:1,hp:40,b:.004};
  b.bb('wood_grain',L.wood,cx-2.6,cx+2.6,y-.92,y-.3,q.k0,q.k0+.05,t);b.add('box','metal_brushed','#d0ac64',5,.46,.02,cx,y-.61,q.k0+.065,{...t,txt:b.name,tc:'#241810',snd:'metal'});
  for(const s of[-1,1])b.bb('plaster','#d8d2c4',cx+s*C-.2,cx+s*C+.2,y-.2,y-.01,q.k0,q.k1,t);
  for(const s of[-1,1])b.along(q,F.wallsign(q_,P,hotel?(s<0?'BAR':'DINING ROOM'):(s<0?'MAIL ROOM':'DIRECTORY'),1.3,.24,'#2a2622','#e8d8a8',2.45),{s:s<0?'x0':'x1'})}

const some=(b,q,L)=>{b.prep(q);for(const[n,o,...a]of L)b.along(q,F[n](b.r,b.P,...a),o||{})};
const columns=(b,q)=>{const W=q.i1-q.i0,D=q.k1-q.k0,cx=(q.i0+q.i1)/2,H=q.y1-q.y0;for(const s of[-1,1])for(const u of[.3,.74]){const k=kit(.6,.6,H);k.b('plaster','#cfcbc0',.56,H,.56,0,0,0,{hp:900,sup:'wall'});k.b('rubber','#3a3c3e',.6,.12,.6,0,0,0,{nocol:1,hp:60});b.center(q,k,cx+s*W*.25,q.k0+D*u,0,{m:0})}};

// Four desks round a cross of cloth screens, each with a computer and a chair: something to work at, and to hide behind
function pod(r){const k=kit(3.7,3.9,1.35),C=r()<.5?'#5c7480':'#7c7466';
  k.b('fabric',C,3.2,1.3,.06,0,0,0,{hp:40});for(const s of[-1,1])k.b('fabric',C,.06,1.3,1.5,0,0,s*.78,{hp:30});k.b('metal_brushed','#a4a8a8',3.24,.03,.08,0,1.3,0,{nocol:1});
  for(const a of[-1,1])for(const c of[-1,1]){const x=a*.82,z=c*.4;
    k.b('wood_grain','#a58a68',1.5,.04,.7,x,.72,z,{hp:40});k.b('metal_painted','#54595c',.04,.72,.6,x+a*.7,0,z,{hp:30});k.b('metal_painted','#8c9094',.4,.6,.5,x-a*.5,0,z,{hp:30});
    k.b('plastic','#d0ccc0',.42,.36,.34,x-.1,.76,z-c*.12,{snd:'plastic',hp:8});k.b('plastic','#1f2a30',.34,.27,.012,x-.1,.81,z+c*.056,{nocol:1,hp:5,snd:'glass'});k.b('plastic','#c4c0b4',.42,.025,.15,x-.1,.76,z+c*.2,{nocol:1,hp:3});
    if(r()<.7)k.b('paper','#e8e4d8',.22,.02+r()*.06,.3,x+.38,.76,z+c*.05,{nocol:1,hp:3});if(r()<.4)k.y('plastic',['#a8443a','#e8e2d2','#3f6a78'][r()*3|0],.08,.1,x+.2,.76,z+c*.22,{nocol:1,snd:'ceramic',hp:4});
    const X=x+(r()-.5)*.3,Z=c*(1.35+r()*.25);k.b('fabric','#34383c',.46,.08,.46,X,.42,Z,{hp:14});k.b('fabric','#34383c',.44,.48,.07,X,.55,Z+c*.23,{hp:14});k.y('metal_brushed','#8a8e90',.07,.42,X,0,Z,{nocol:1});k.b('metal_painted','#2c2e30',.5,.04,.07,X,.02,Z,{nocol:1});k.b('metal_painted','#2c2e30',.07,.04,.5,X,.02,Z,{nocol:1})}
  return k}

function meeting(){const k=kit(3.8,2.6,1.05);k.b('wood_grain','#6a4a32',2.8,.05,1.1,0,.71,0,{hp:80});for(const s of[-1,1])k.b('metal_painted','#3c4042',.1,.71,.8,s*1,0,0,{hp:40});
  for(const c of[-1,1])for(const x of[-.95,0,.95]){k.b('fabric','#6a3a34',.46,.08,.46,x,.42,c*.85,{hp:14});k.b('fabric','#6a3a34',.44,.46,.06,x,.55,c*1.08,{hp:14});for(const s of[-1,1])k.b('metal_brushed','#8a8e90',.03,.42,.4,x+s*.2,0,c*.85,{nocol:1})}
  k.b('paper','#e8e4d8',.22,.012,.3,-.7,.76,.2,{nocol:1,hp:2});k.b('paper','#e8e4d8',.22,.012,.3,.5,.76,-.25,{nocol:1,hp:2});return k}

export function offices(b,q){b.prep(q);columns(b,q);const r=b.r,W=q.i1-q.i0,D=q.k1-q.k0,cx=(q.i0+q.i1)/2,nx=Math.max(1,Math.floor((W-1)/4.9)),nz=Math.max(1,Math.floor((D-2.4)/4.6)),m=Math.floor(r()*nx*nz);let i=0;
  for(let z=0;z<nz;z++)for(let x=0;x<nx;x++,i++){const X=q.i0+W*(x+.5)/nx,Z=q.k0+1.7+(D-2)*(z+.5)/nz;if(i!==m&&r()<.1)continue;for(const e of[0,.5,-.5,.95,-.95])if(b.center(q,i===m?meeting():pod(r),X+e,Z,0,{m:.12}))break}
  some(b,q,[['filecab',{s:'z0'}],['filecab',{s:'z0'}],['board',{s:'z0'}],['watercooler',{s:'z0'}],['picture',{s:'z0'},.95,.65],['clock',{s:'z0'}],['plant',{corner:1}],['plant',{corner:1}],['filecab',{s:['x0','x1']}]])}

// Steel studs, some already closed with board: light, but nobody sees through the closed part
function studs(r,H){const w=3.6,k=kit(w,.16,H),n=Math.floor(r()*3);for(const y of[0,H-.05])k.b('metal_brushed','#a8acac',w,.05,.1,0,y,0,{hp:30});for(let i=0;i<=6;i++)k.b('metal_brushed','#a8acac',.05,H-.1,.09,-w/2+.03+i*(w-.06)/6,.05,0,{hp:18,nocol:i%6?1:0});
  for(let i=0;i<3;i++)if(i!==n)k.b('plaster','#d9d6cc',1.18,i===(n+1)%3?H-.1:1.3,.03,-1.2+i*1.2,.05,.065,{hp:22});return k}
function sheets(){const k=kit(2.5,1.3,.5);for(const s of[-.8,.8])k.b('wood_worn','#a08458',.1,.1,1.2,s,0,0,{hp:20});for(let i=0;i<5;i++)k.b('plaster','#dcd9d0',2.4,.07,1.2,(i%2)*.03,.1+i*.07,(i%3)*.02,{hp:40});return k}
function paint(r){const k=kit(1,.8,.4);k.b('paper','#cfc8b4',1,.006,.8,0,0,0,{nocol:1,hp:3});for(let i=0;i<4;i++)k.y('metal_brushed','#b0b2b0',.19,.2,-.3+i*.2,.006,(r()-.5)*.4,{hp:10});k.y('plastic','#e8e4d8',.17,.01,-.1,.2,0,{nocol:1,hp:3});return k}

export function unfinished(b,q){b.prep(q);const r=b.r,P=b.P,W=q.i1-q.i0,D=q.k1-q.k0,H=q.y1-q.y0,cx=(q.i0+q.i1)/2,cz=(q.k0+q.k1)/2;if(W*D>70)columns(b,q);
  const at=(f,x,z,y=0)=>b.center(q,f,cx+x*W,cz+z*D,y,{m:.1});
  if(W*D>70)for(const[x,z,y]of[[-.36,.02,0],[-.12,.3,Math.PI/2],[.12,-.1,Math.PI/2],[.36,.2,0],[.1,.36,0],[-.38,-.3,Math.PI/2]])if(r()<.78)at(studs(r,H-.02),x,z,y);
  if(r()<.8)at(sheets(),-.18,-.08);if(r()<.7)at(sheets(),.3,-.14,Math.PI/2);for(const[x,z]of[[.02,.12],[-.3,.2],[.4,.38]])if(r()<.7)at(paint(r),x,z);
  if(r()<.6)at(F.workbench(r,P),.22,.02);some(b,q,[['boxes'],['bin'],['crate']]);if(r()<.6)some(b,q,[['boxes'],['chair']])}

export function guestroom(b,q){b.prep(q);const r=b.r,P=b.P,big=(q.i1-q.i0)*(q.k1-q.k0)>26;
  some(b,q,[['bed',0,1.5],['night'],...(big?[['bed',0,1.5],['night']]:[]),['dresser'],['tv',{mid:1}],['wardrobe'],['desk'],['armchair'],['floorlamp',{corner:1}],['picture',0,.9,.6],['picture',0,.7,.5],['mirror']].filter(e=>F[e[0]]));
  if(big){b.center(q,F.rug(r,P,2.6,1.8),(q.i0+q.i1)/2,(q.k0+q.k1)/2,0,{force:1});b.seek(q,F.round(r,P,.8),0,{m:.5})}
  b.untangle(q)} // nothing may stand in the way of the door
