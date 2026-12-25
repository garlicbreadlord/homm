// The ground floor of a tower: columns, a long front desk before the lifts, and two places to sit.
// Kept apart from urban.js so that the lobby can change without touching how the buildings stand.
import {F,kit} from './furniture.js';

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
  for(const[n,o,...a]of[['picture',{s:'x0'},1.3,.85],['picture',{s:'x1'},1.3,.85],['picture',{s:'z0'},1.1,.75],['picture',{s:'z0'},1.1,.75],['clock',{s:'z0'}],['watercooler',{s:'x0'}],['plant',{corner:1}],['plant',{corner:1}]])b.along(q,F[n](r,P,...a),o)}
