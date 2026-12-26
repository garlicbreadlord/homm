// Buildings of the medieval map: the castle on its hill (curtain walls with a walk on top, corner towers, gatehouse, keep, great hall)
// and the village below it (timber-framed houses, tavern, smithy, church, stable, barn, mills). Built like those in urban.js and docks.js.
//   CASTLE         [key]: builder       CASTLE_PLANS   what plans.js lists
//   W0             height of the wall walk over the ground; towers, gatehouse and walls share it, so one can go round the castle up there
import {mk} from './buildings.js';
import {F,place,kit} from './furniture.js';
const PI=Math.PI,H2=PI/2,{min,max,hypot,atan2,sin,cos,round,ceil,tan,abs}=Math;
const ST='stone',SC='#b9ad98',SD='#8d8373',OAK='#4b3626',OLD='#6b5038',WW='wood_worn',TR={sup:'trim',nocol:1,hp:40,b:0};
export const FC=3.6,B0=.1,W0=B0+2*FC;
const LITE_ST={steps:[ST,'#a59a87'],sash:'#3b2c20',lintel:'#a3977f',lm:ST,glass:'#8fa09a'},LITE_TB={steps:[WW,'#7a5c40'],sash:'#3b2c20',lintel:0,glass:'#94a59c'};
const base=(s,n,c,lite)=>{const b=mk({...s,pal:null},'store',n,{b:B0,m:ST,c,t:OAK,d:'#5b4028',win:'case'});b.lite=lite;b.tin=OAK;b.floors=1;return b};
const room=(b,n,k,fl,x0,x1,z0,z1,y0,y1,wm,fm)=>{const q={n,k,fl,x0,x1,z0,z1,y0,y1,occ:[],ops:[],e:{x0:1,x1:1,z0:1,z1:1},i:b.R.length,wm:wm||[ST,'#b0a593'],fm:fm||[ST,'#a59a87']};b.R.push(q);return q};
// a straight bar from A to B on the ground plan, between two heights, th thick
const bar=(b,m,c,A,B,y0,y1,th,o={})=>{const L=hypot(B[0]-A[0],B[1]-A[1]),yaw=atan2(A[1]-B[1],B[0]-A[0]);return b.add('box',m,c,L,y1-y0,th,(A[0]+B[0])/2,(y0+y1)/2,(A[1]+B[1])/2,{b:0,...(abs(yaw)>1e-4?{r:[0,yaw,0]}:{}),...o})};
// parapet with merlons from A to B
const battle=(b,A,B,y,c=SC,th=.42,h=.95)=>{const L=hypot(B[0]-A[0],B[1]-A[1]),n=max(1,round(L/1.95)),at=u=>[A[0]+(B[0]-A[0])*u/L,A[1]+(B[1]-A[1])*u/L],k=max(1,round(L/4)),o={sup:'wall',hp:260,snd:'concrete'};
  for(let i=0;i<k;i++)bar(b,ST,c,at(L*i/k),at(L*(i+1)/k),y,y+h,th,o);for(let i=0;i<n;i++){const u=L*(i+.5)/n;bar(b,ST,c,at(u-.56),at(u+.56),y+h,y+h+.92,th,{...o,hp:160});bar(b,ST,'#9d927f',at(u-.61),at(u+.61),y+h+.92,y+h+1.02,th+.12,{...TR,snd:'concrete'})}};
// floor of a rectangle, with a stair hole
const deck=(b,x0,x1,z0,z1,y,hole,m,c,cm,cc,o={})=>b.slab(x0,x1,z0,z1,hole,(a,e,f,g)=>b.flat(m,c,cm||m,cc||c,a,e,f,g,y,.2,{sup:y>.5?'floor':'found',hp:y>.5?220:1e9,...o}));
// four walls. ops: {side:[{c centre, w, v0, v1, type}]}
const walls=(b,q,x0,x1,z0,z1,y0,H,t,ops,mat,o={})=>{const W=x1-x0,D=z1-z0;for(const[s,A,yaw,L,U]of[['z1',[x0,z1-t/2],0,W,x=>x-x0],['x1',[x1-t/2,z1-t],H2,D-2*t,z=>z1-t-z],['z0',[x1,z0+t/2],PI,W,x=>x1-x],['x0',[x0+t/2,z0+t],-H2,D-2*t,z=>z-z0-t]]){if(o.skip?.[s])continue;
    const l=(ops[s]||[]).map(p=>{const u=U(p.c);q.ops.push({s,a:p.c-p.w/2,b:p.c+p.w/2,door:p.type!=='win'&&p.type!=='slit',v0:p.v0||0,v1:p.v1});return{v0:0,r:2,...p,c:p.n||2,u0:u-p.w/2,u1:u+p.w/2}});b.wall(A,yaw,L,y0,H,t,l,mat,()=>q.wm,{hp:o.hp||320,...o.w});o.each?.(s,A,yaw,L,l)}};
const slit=c=>({c,w:.22,v0:.95,v1:2.35,type:'slit'}),door=(c,w=1.1,v1=2.15,o={})=>({c,w,v0:0,v1,type:'door',dc:'#5b4028',dm:WW,...o}),gap=(c,w=1.1,v1=2.2)=>({c,w,v0:0,v1,type:'slit',walk:1}),win=(c,w=.9,v0=.95,v1=2.1,n=2,o={})=>({c,w,v0,v1,type:'win',n,r:2,...o});
const lamp=(b,x,y,z,i=9)=>b.lights.push({p:[x,y,z],c:'#ffc27a',i,r:9});
// a banner hanging flat on a wall that looks along yaw
const banner=(b,x,y,z,yaw,c,w=.9,h=2.2)=>{const n=[sin(yaw),cos(yaw)];b.add('box','fabric',c,w,h,.03,x+n[0]*.06,y-h/2,z+n[1]*.06,{...TR,hp:8,snd:'fabric',r:[0,yaw,0]});b.add('box','fabric','#e0c060',w*.34,h*.24,.034,x+n[0]*.064,y-h*.42,z+n[1]*.064,{...TR,hp:8,snd:'fabric',r:[0,yaw,PI/4]});b.add('box',WW,OAK,w+.2,.06,.06,x+n[0]*.06,y+.02,z+n[1]*.06,{...TR,snd:'wood',r:[0,yaw,0]})};
const RED='#8a2320',BLUE='#27406e';

// ---- an eight-sided tower standing round (cx,cz). doors(i,k) says what is in side k of floor i: 'door', 'gap', 'slit' or nothing
function octagon(b,R,n,FH,o){const e=R*.66,S={x:-e+.75,zb:min(e-.35,2.55),w:1.1,open:1},A=2*R*tan(PI/8)+.03,c=o.c||SC,G=R-.14;
  for(let i=0;i<=n;i++){const y=B0+FH*i,hole=i?b.holeOf(S,FH):null,top=i===n,q=room(b,top?'tower top':o.names?.[i]||'tower room',i?'study':'hall',i,-e,e,-e,e,y,y+FH-.2);
    deck(b,-e,e,-e,e,y,hole,i?WW:ST,i?'#7d6145':'#a59a87',WW,'#6b5038',i?{snd:'wood'}:{});
    // what is left between the square floor and the eight sides
    const h=G*tan(PI/8);for(const s of[-1,1]){const P=[min(s*e,s*G),max(s*e,s*G)],fo={sup:i?'floor':'found',hp:i?240:1e9,snd:i?'wood':'concrete'},m=i?WW:ST,k=i?'#7d6145':'#a59a87';b.flat(m,k,WW,'#6b5038',P[0],P[1],-h-.35,h+.35,y,.2,fo);b.flat(m,k,WW,'#6b5038',-h-.35,h+.35,P[0],P[1],y,.2,fo)}
    if(i<n)b.liteStair(S,y,FH,[q]);if(i)b.liteRail(hole,y,[q],1);b.prep(q);
    if(top)break;lamp(b,e*.5,y+2.7,0,8);
    for(let k=0;k<8;k++){const t=k*PI/4,P=[sin(t)*R-cos(t)*A/2,cos(t)*R+sin(t)*A/2],d=o.doors(i,k),l=d==='door'?[{...door(0,1.15),u0:A/2-.575,u1:A/2+.575}]:d==='gap'?[{...gap(0),u0:A/2-.6,u1:A/2+.6}]:d==='slit'?[{...slit(0),u0:A/2-.11,u1:A/2+.11}]:[];b.wall(P,t,A,y,FH,.34,l,[ST,i?c:'#a79c88'],()=>q.wm,{hp:380,pw:3.4})}
    (o.furnish||(()=>{}))(q,i,e)}
  return{S,e,y:B0+FH*n}}
const ringBattle=(b,R,y,c)=>{const a=R*tan(PI/8);for(let k=0;k<8;k++){const t=k*PI/4,A=[sin(t)*R-cos(t)*a,cos(t)*R+sin(t)*a],B=[sin(t)*R+cos(t)*a,cos(t)*R-sin(t)*a];bar(b,ST,'#a3977f',A,B,y-.75,y,.5,{...TR,snd:'concrete'});battle(b,A,B,y,c)}};
const towerStuff=(b)=>(q,i)=>{const r=b.r,l=[['barrel','crate'],['table','stool'],['cot','stool'],['crate','barrel']][i%4];b.along(q,F[l[0]](r,b.P),{corner:1,s:['x1','z1']});b.along(q,F[l[1]](r,b.P),{s:['x1','z0']})};
// corner tower: the way out into the ward is diagonal, two sides open onto the wall walk
function corner(s){const R=4.6,n=4,b=base(s,'Castle tower',SC,LITE_ST);b.w=b.d=9.4;b.floors=n;const t=octagon(b,R,n,FC,{doors:(i,k)=>!i?k===1?'door':'':i===2&&(k===0||k===2)?'gap':(k+i)%2?'slit':'',names:['guard room','store','walk','watch room'],furnish:towerStuff(b)});
  ringBattle(b,R+.18,t.y,SC);const y=t.y;b.add('cyl',WW,OAK,.12,5,.12,2.4,y+2.5,-2.4,{sup:'trim',hp:60,snd:'wood'});b.add('box','fabric',RED,1.9,1,.03,3.38,y+4.4,-2.4,{...TR,hp:8,snd:'fabric'});
  b.h=y+2;b.grow(-R-.4,R+.4,-R-.4,R+.4);b.front=0;return b.done()}

// ---- a length of curtain wall along x; the ward is on the +z side. up: stairs to the walk
function curtain(L,up){return s=>{const b=base(s,'Castle wall',SC,LITE_ST),X=L/2,w=1.5,o={sup:'wall',hp:900,snd:'concrete',b:0};b.w=L;b.d=3;const n=round(L/3.6);
  for(let i=0;i<n;i++){const x0=-X+L*i/n,x1=-X+L*(i+1)/n;for(const s of[-1,1])for(let k=0;k<2;k++)b.bb(ST,k?SC:'#ada18d',x0,x1,k?3.5:-1.2,k?W0-.2:3.5,s<0?-w:w-.5,s<0?-w+.5:w,k?o:{...o,sup:'found'});b.flat(ST,'#a59a87',ST,SC,x0,x1,-w,w,W0,.2,{sup:'floor',hp:500,in:0,snd:'concrete'});
    if(i%2)b.bb(ST,'#9d927f',x0-.45,x0+.45,-1.2,W0-1.6,-w-.55,-w,{...o,sup:'found'})}
  b.bb(ST,'#a3977f',-X,X,W0-.55,W0-.2,-w-.16,-w,{...TR,snd:'concrete'});battle(b,[-X,-w+.21],[X,-w+.21],W0);
  // along the inner edge a wooden rail, open where the stairs arrive
  const N=36,ri=W0/N,run=.27,sx=-min(X-1.2,N*run/2+1),ex=sx+N*run;for(let x=-X+.3;x<X;x+=2.2){const e=min(X-.1,x+2.2);if(up&&x<ex+1.5&&e>ex-1.2)continue;b.bb(WW,OLD,x-.05,x+.05,W0,W0+1,w-.16,w-.06,{...TR,snd:'wood'});b.bb(WW,OLD,x,e,W0+.92,W0+1.02,w-.17,w-.05,{sup:'trim',hp:30,b:0,snd:'wood'});b.bb(WW,OLD,x,e,W0+.45,W0+.53,w-.14,w-.08,{...TR,snd:'wood'})}
  if(up){for(let i=0;i<N;i++)b.bb(ST,i%2?'#a89d89':'#a19581',sx+run*i,sx+run*(i+1),-.4,ri*(i+1),w,w+1.35,{sup:'found',hp:900,snd:'concrete',b:0});b.bb(ST,'#a89d89',ex,ex+1.3,-.4,W0,w,w+1.35,{sup:'found',hp:900,snd:'concrete',b:0});
    const sl=atan2(W0,N*run),l=hypot(W0,N*run)+.2;b.solidRamps.push({p:[(sx+ex)/2-run/2+.05*sin(sl),W0/2-.05*cos(sl),w+.675],s:[1.35,.1,l],r:[sl,-H2,0]});b.stairs.push({min:[sx,0,w],max:[ex,W0,w+1.35],dir:[1,0,0]})}
  const q=room(b,'wall walk','hall',0,-X,X,-w,w,W0,W0+2.4);b.prep(q);b.h=W0+2;b.grow(-X,X,-w-.6,w+(up?1.4:.1));b.front=0;return b.done()}}

// ---- gatehouse: a passage with the portcullis drawn up, chambers on both sides, the winch room over it, and two round turrets towards the road
function gate(s){const w=8,d=4.4,t=.6,p=2.3,PH=5.2,b=base(s,'Gatehouse',SC,LITE_ST),r=b.r,o={sup:'wall',hp:700,snd:'concrete',b:0},S={x:-w+t+.15,zb:2.9,w:1.15,open:1},yT=B0+3*FC;b.w=2*w;b.d=2*d;b.floors=4;
  for(const side of[-1,1]){const x0=side<0?-w:p,x1=side<0?-p:w;for(let i=0;i<2;i++){const y=B0+FC*i,ix0=x0+t,ix1=x1-t,U=side<0?S:{x:w-t-1.3,zb:2.9,w:1.15,open:-1},hole=i?b.holeOf(U,FC):null,q=room(b,i?'upper chamber':side<0?'gate guard':'gate store','hall',i,ix0,ix1,-d+t,d-t,y,y+FC-.2);
      deck(b,ix0,ix1,-d+t,d-t,y,hole,i?WW:ST,i?'#7d6145':'#a59a87',WW,'#6b5038',i?{snd:'wood'}:{});const inn=side<0?'x1':'x0';
      walls(b,q,x0,x1,-d,d,y,FC,t,{z0:[i?win(side*5.2,.8):slit(side*5.2)],z1:[],[inn]:i?[slit(-1.6),slit(1.6)]:[door(-1.9)],[side<0?'x0':'x1']:i?[slit(0)]:[]},[ST,i?SC:'#a79c88']);
      if(side<0||!i)b.liteStair(U,y,FC,[q]);if(i)b.liteRail(hole,y,[q],1);
      lamp(b,(ix0+ix1)/2,y+2.8,0,9);b.prep(q);const l=side<0?['stool','barrel']:i?['crate','boxes','barrel']:['crate','barrel','crate'];for(const k of l)b.along(q,(F[k]||F.crate)(r,b.P),{s:side<0?['x1','z0']:['x0','z0']})}}
  // over the passage: floor of the winch room, arches made of three blocks
  for(const z of[-d,d-t]){for(const x of[-1,1])b.add('wedge',ST,SC,.9,1.1,t,x*(p-.45),PH-.55,z+t/2,{...o,r:[0,x>0?0:PI,PI]});b.bb(ST,SC,-p,p,PH,B0+2*FC,z,z+t,o)}
  b.flat(ST,'#a59a87',WW,'#6b5038',-p,p,-d+t,d-t,B0+2*FC-.2,.2,{sup:'floor',hp:500,snd:'concrete'});for(let i=0;i<3;i++)b.flat(ST,'#8f8575',null,null,-p-t,p+t,-d+i*2*d/3,-d+(i+1)*2*d/3,.12,.5,{sup:'found',hp:1e9,in:0,snd:'concrete'});
  for(let i=0;i<9;i++)b.bb('metal_painted','#26282a',-p+.25+i*.51,-p+.33+i*.51,3.3,PH+1.2,d-t-.35,d-t-.27,{sup:'trim',hp:80,snd:'metal',b:0,nocol:1});for(const y of[3.6,4.3,5])b.bb('metal_painted','#26282a',-p,p,y,y+.08,d-t-.36,d-t-.26,{sup:'trim',hp:80,snd:'metal',b:0,nocol:1});
  for(const x of[-1,1])b.add('box',WW,OLD,2.1,3.9,.14,x*(p-.1),2.05,d+.95,{sup:'wall',hp:160,snd:'wood',b:0,r:[0,x*(H2-.12),0]}); // the two leaves of the gate stand open
  {const y=B0+2*FC,hole=b.holeOf(S,FC),q=room(b,'winch room','hall',2,-w+t,w-t,-d+t,d-t,y,y+FC-.2);deck(b,-w+t,w-t,-d+t,d-t,y,hole,WW,'#7d6145',WW,'#6b5038',{snd:'wood'});walls(b,q,-w,w,-d,d,y,FC,t,{z1:[slit(-1.5),slit(1.5)],z0:[win(-3,.8),win(0,.8),win(3,.8)],x0:[gap(0)],x1:[gap(0)]},[ST,SC]);
    b.liteStair(S,y,FC,[q]);b.liteRail(hole,y,[q],1);b.prep(q);lamp(b,2,y+2.8,0,10);b.add('cyl',WW,OLD,.42,3,.42,0,y+1,2.6,{sup:'trim',hp:90,snd:'wood',r:[0,0,H2]});for(const x of[-1.6,1.6])b.bb(WW,OAK,x-.1,x+.1,y,y+1.3,2.3,2.9,{sup:'trim',hp:90,snd:'wood',b:0});b.along(q,F.table(r,b.P),{s:['x1','z0']});b.along(q,F.barrel(r,b.P),{s:['x1','z0'],corner:1})}
  {const y=yT,hole=b.holeOf(S,FC),q=room(b,'gate roof','hall',3,-w+t,w-t,-d+t,d-t,y,y+2.4);deck(b,-w,w,-d,d,y,hole,ST,'#a59a87',WW,'#6b5038',{in:0,snd:'concrete'});b.liteRail(hole,y,[q],1);b.bb(ST,'#a3977f',-w-.2,w+.2,y-.7,y,d,d+.25,{...TR,snd:'concrete'});for(const[A,B]of[[[-w,-d+.2],[w,-d+.2]],[[-w,d-.1],[w,d-.1]],[[-w+.2,-d+.4],[-w+.2,d-.3]],[[w-.2,-d+.4],[w-.2,d-.3]]])battle(b,A,B,y)}
  for(const x of[-1,1]){const R=2.1,cx=x*5.6,cz=d+.35,A=2*R*tan(PI/8)+.03;for(const k of[0,1,2,6,7]){const a=k*PI/4;for(let i=0;i<4;i++)b.add('box',ST,i?SC:'#a79c88',A,i?3.6:4.4,.4,cx+sin(a)*R,i?3.6*i+2+.0:1.6,cz+cos(a)*R,{...o,r:[0,a,0],sup:i?'wall':'found'});b.add('box',ST,'#a3977f',A+.25,.5,.5,cx+sin(a)*(R+.12),14.1,cz+cos(a)*(R+.12),{...TR,snd:'concrete',r:[0,a,0]})}
    b.add('cone','slate','#5b6066',5.6,4.2,5.6,cx,16.4,cz,{sup:'roof',hp:200,snd:'ceramic',b:0});b.add('cyl',WW,OAK,.08,1.6,.08,cx,19.1,cz,{...TR,snd:'wood'});b.add('box','fabric',x<0?RED:BLUE,1.1,.55,.02,cx+.58,19.5,cz,{...TR,hp:8,snd:'fabric'});banner(b,cx,10.5,cz+R+.2,0,x<0?RED:BLUE,1.1,3.2)}
  b.h=20;b.grow(-w-.2,w+.2,-d-.1,d+3.1);b.front=0;return b.done()}

// ---- the keep: three floors in walls a metre thick, a roof with battlements and a turret at each corner
function keep(s){const w=9,d=7.6,t=.9,FH=4.4,n=3,b=base(s,'The keep',SC,LITE_ST),r=b.r,S={x:-w+t+.2,zb:4.4,w:1.3,open:1},P=b.P;b.w=2*w;b.d=2*d;b.floors=n+1;const x0=-w+t,x1=w-t,z0=-d+t,z1=d-t;
  for(let i=0;i<=n;i++){const y=B0+FH*i,hole=i?b.holeOf(S,FH):null,q=room(b,['guard hall','great chamber','lord’s chamber','keep roof'][i],['hall','living','bed','hall'][i],i,x0,x1,z0,z1,y,y+FH-.2);
    if(i<n)deck(b,x0,x1,z0,z1,y,hole,i?'floor_wood':ST,i?'#8a6a4a':'#a59a87',WW,'#5f4732',i?{snd:'wood'}:{});else deck(b,-w+.02,w-.02,-d+.02,d-.02,y,hole,ST,'#a59a87',WW,'#5f4732',{in:0,snd:'concrete'});if(i)b.liteRail(hole,y,[q],1);if(i<n)b.liteStair(S,y,FH,[q]);b.prep(q);if(i===n)break;
    const W2=(c,l=1.1)=>i?win(c,l,1.05,2.85,2):slit(c);walls(b,q,-w,w,-d,d,y,FH,t,{z1:i?[W2(-4.6),W2(0),W2(4.6)]:[door(0,1.6,2.6),slit(-5),slit(5)],z0:[W2(-4.6),W2(0),W2(4.6)],x0:[],x1:i===1?[W2(-3.6)]:[W2(-2.8),W2(2.8)]},[ST,i?SC:'#a99e8a'],{hp:700});
    // beams under the ceiling
    for(let k=0;k<6;k++){const x=-6.4+k*2.56;b.bb(WW,OAK,x-.13,x+.13,y+FH-.5,y+FH-.2,z0,hole&&0||z1,{...TR,in:1,snd:'wood'})}lamp(b,3,y+3.2,0,14);lamp(b,-3,y+3.2,-3,9);
    if(i===0){for(const[k,ss]of[['barrel','z0'],['barrel','z0'],['crate','z0'],['workbench','x1'],['crate','x1'],['barrel','z1']])b.along(q,F[k](r,P),{s:ss});weapons(b,q,x1-.03,1.4,-H2);b.center(q,longTable(3.2),2.2,-1,0);for(const z of[-2.1,.1])b.center(q,F.bench(r,P,2.8),2.2,z,0)}
    if(i===1){b.along(q,F.fireplace(r,P),{s:'x1',mid:1});b.center(q,rug(5.5,3.4,'#6e2420'),2,0,0);b.center(q,longTable(4),2.2,-3.6,0);for(let k=0;k<4;k++){b.center(q,F.chair(r,P,OLD),.7+k*1,-4.6,0);b.center(q,F.chair(r,P,OLD),.7+k*1,-2.6,PI)}b.along(q,F.bookshelf(r,P),{s:'z0'});for(const x of[-2.3,2.3])banner(b,x,y+3.7,z1-.02,PI,x<0?RED:BLUE);b.center(q,F.candles(r,P),4.6,3.6,0)}
    if(i===2){b.center(q,bigBed(),3.6,z0+1.35,0);b.center(q,rug(3.4,2.6,'#2e4468'),3.6,-1.6,0);b.along(q,F.wardrobe(r,P),{s:'x1'});b.along(q,F.fireplace(r,P),{s:'x1',mid:1});b.along(q,F.dresser(r,P),{s:'z1'});b.along(q,chest(),{s:'z1'});b.center(q,F.desk?F.table(r,P):0,-2,-4.4,0);banner(b,1,y+3.7,z1-.02,PI,BLUE)}}
  const y=B0+FH*n;b.bb(ST,'#a3977f',-w-.15,w+.15,y-.6,y,d,d+.2,{...TR,snd:'concrete'});b.bb(ST,'#a3977f',-w-.15,w+.15,y-.6,y,-d-.2,-d,{...TR,snd:'concrete'});for(const[A,B]of[[[-w+1.6,-d+.21],[w-1.6,-d+.21]],[[-w+1.6,d-.21],[w-1.6,d-.21]],[[-w+.21,-d+1.6],[-w+.21,d-1.6]],[[w-.21,-d+1.6],[w-.21,d-1.6]]])battle(b,A,B,y);
  for(const x of[-1,1])for(const z of[-1,1]){const cx=x*(w-.55),cz=z*(d-.55),h=1.55,o={sup:'found',hp:900,snd:'concrete',b:0};b.bb(ST,'#a99e8a',x>0?w:-w-.9,x>0?w+.9:-w,-1.2,y+2.6,cz-h,cz+h,o);b.bb(ST,'#a99e8a',min(x*w,x*(w-2.2)),max(x*w,x*(w-2.2)),-1.2,y+2.6,z>0?d:-d-.9,z>0?d+.9:-d,o);b.bb(ST,'#a99e8a',cx-h+.13,cx+h-.13,y,y+2.6,cz-h+.1,cz+h-.1,{...o,sup:'wall'});
    b.bb(ST,'#a3977f',cx-h-.2,cx+h+.2,y+2.6,y+2.9,cz-h-.2,cz+h+.2,{sup:'wall',hp:300,snd:'concrete',b:0});for(const u of[-1,0,1])for(const v of[-1,0,1])if(u||v)b.bb(ST,SC,cx+u*1.35-.38,cx+u*1.35+.38,y+2.9,y+3.8,cz+v*1.35-.38,cz+v*1.35+.38,{sup:'wall',hp:160,snd:'concrete',b:0})}
  b.add('cyl',WW,OAK,.14,7,.14,0,y+3.5,-3,{sup:'trim',hp:80,snd:'wood'});b.add('box','fabric',RED,2.8,1.5,.03,1.45,y+6.1,-3,{...TR,hp:8,snd:'fabric'});b.add('box','fabric','#e0c060',.7,.7,.036,1.3,y+6.1,-3,{...TR,hp:8,snd:'fabric',r:[0,0,PI/4]});
  banner(b,-3,y-1.5,d+.02,0,RED,1.3,4.4);banner(b,3,y-1.5,d+.02,0,BLUE,1.3,4.4);
  b.h=y+7;b.grow(-w-1,w+1,-d-1,d+1);b.front=0;return b.done()}

// ---- furniture of the time
const longTable=L=>{const f=kit(L,.95,.78);f.b(WW,OLD,L,.08,.95,0,.7,0,{b:.01});for(const s of[-1,1]){f.b(WW,OAK,.12,.7,.7,s*(L/2-.4),0,0);f.b(WW,OAK,.5,.08,.78,s*(L/2-.4),0,0,{nocol:1})}f.b(WW,OAK,L-1,.1,.06,0,.22,0,{nocol:1});for(let i=0;i<L*1.3;i++){const x=-L/2+.35+i/1.3*.95,z=i%2?.26:-.26;f.y(i%3?WW:'metal_brushed',i%3?'#8a6a48':'#a8a294',.24,.025,x,.78,z,{nocol:1});if(i%2)f.y(WW,'#7a5a3c',.09,.13,x+.22,.78,z*.6,{nocol:1})}return f};
const rug=(w,d,c)=>{const f=kit(w,d,.02);f.b('fabric',c,w,.02,d,0,0,0,{nocol:1,b:0});f.b('fabric','#c9a65a',w-.3,.022,d-.3,0,0,0,{nocol:1,b:0});f.b('fabric',c,w-.45,.024,d-.45,0,0,0,{nocol:1,b:0});f.flat=1;return f};
const chest=()=>{const f=kit(1.1,.55,.62);f.b(WW,OLD,1.1,.42,.55,0,0,0);f.b(WW,OAK,1.12,.18,.57,0,.43,0,{b:.05});for(const x of[-.35,.35])f.b('metal_painted','#2b2d2e',.06,.63,.585,x,0,0,{nocol:1});f.b('metal_brushed','#a88f4c',.12,.14,.02,0,.34,.285,{nocol:1});return f};
const bigBed=()=>{const f=kit(2,2.3,2.2);f.b(WW,OAK,1.9,.4,2.2,0,.05,0);f.b('linen','#e6dfcc',1.8,.18,2.1,0,.45,0,{b:.06});f.b('fabric','#7a2420',1.86,.1,1.4,0,.58,.36,{b:.04,nocol:1});for(const x of[-.45,.45])f.b('linen','#efe8d6',.7,.16,.42,x,.62,-.78,{b:.07,nocol:1});for(const x of[-.94,.94])for(const z of[-1.08,1.08])f.b(WW,OAK,.1,2.2,.1,x,0,z);f.b('fabric','#7a2420',1.98,.07,2.26,0,2.18,0,{nocol:1});for(const x of[-.99,.99])f.b('fabric','#7a2420',.03,1.75,.5,x,.45,-.82,{nocol:1});f.b('fabric','#7a2420',1.9,1.75,.03,0,.45,-1.11,{nocol:1});return f};
const throne=()=>{const f=kit(1.1,.9,2.1);f.b(WW,OAK,1,.5,.8,0,0,0);f.b('fabric','#7a2420',.74,.1,.66,0,.5,.03,{b:.04});f.b(WW,OAK,1,1.6,.12,0,.5,-.36);f.b('fabric','#7a2420',.66,1,.03,0,.72,-.285,{nocol:1});for(const x of[-.46,.46]){f.b(WW,OAK,.1,.34,.74,x,.5,0);f.s('metal_brushed','#c9a24a',.16,.16,.16,x,2.06,-.36,{nocol:1})}f.b('metal_brushed','#c9a24a',.3,.3,.03,0,1.75,-.29,{nocol:1,r:[0,0,PI/4]});return f};
const anvil=()=>{const f=kit(.8,.5,.9);f.y('bark_pine','#8a7a66',.5,.5,0,0,0);f.b('metal_brushed','#4c5052',.26,.16,.24,0,.5,0);f.b('metal_brushed','#565b5d',.62,.17,.2,0,.66,0);f.n('metal_brushed','#565b5d',.16,.3,.42,.67,0,{r:[0,0,-H2],nocol:1});return f};
// spears, shields and swords on a wall that looks along yaw
const weapons=(b,q,x,z,yaw)=>{const n=[sin(yaw),cos(yaw)],u=[cos(yaw),-sin(yaw)],P=(a,h,o,k,m,c,sx,sy,sz,r)=>b.add(k,m,c,sx,sy,sz,x+u[0]*a+n[0]*o,q.y0+h,z+u[1]*a+n[1]*o,{...TR,in:1,hp:30,r:[0,yaw,r||0]});
  P(0,1.2,.05,'box',WW,OLD,3,.08,.08);P(0,1.9,.05,'box',WW,OLD,3,.08,.08);for(let i=0;i<5;i++){P(-1.2+i*.3,1.2,.14,'cyl',WW,'#8a6a48',.04,2.3,.04);P(-1.2+i*.3,2.45,.14,'cone','metal_brushed','#9da2a4',.08,.3,.08)}
  for(const[a,c]of[[.55,RED],[1.2,BLUE]]){P(a,1.62,.12,'box',WW,c,.52,.62,.05);P(a,1.26,.12,'box',WW,c,.37,.37,.05,PI/4);P(a,1.55,.15,'sph','metal_brushed','#9da2a4',.16,.16,.08)}};

// ---- the great hall in the ward: open up to the rafters, long tables, a hearth, a throne at the end
function hall(s){const w=11,d=5,t=.6,H=4.6,b=base(s,'Great hall',SC,LITE_ST),r=b.r,P=b.P;b.w=2*w;b.d=2*d;const q=room(b,'great hall','hall',0,-w+t,w-t,-d+t,d-t,B0,B0+H,[ST,'#b9ae9b'],[ST,'#a19683']);deck(b,-w+t,w-t,-d+t,d-t,B0,null,ST,'#a19683');
  const N=[-7.4,-3.7,0,3.7,7.4],o={hp:420};walls(b,q,-w,w,-d,d,B0,H,t,{z1:[win(-7.4,1.1,1.4,3.8,2),win(-3.7,1.1,1.4,3.8,2),door(0,1.7,2.7),win(3.7,1.1,1.4,3.8,2),win(7.4,1.1,1.4,3.8,2)],z0:[win(-7.4,1.1,1.4,3.8,2),win(-3.7,1.1,1.4,3.8,2),win(3.7,1.1,1.4,3.8,2),win(7.4,1.1,1.4,3.8,2)],x1:[door(2.6,1)]},[ST,SC],o);
  b.st.m=ST;b.st.c=SC;const RH=5.2;b.roof('x',[[-d,0],[0,RH],[d,0]],-w,w,B0+H,.55,.3,'slate','#62666a',{inner:[WW,'#6b5038'],wall:[ST,SC]});
  for(let i=0;i<5;i++){const x=-7.4+i*3.7;b.bb(WW,OAK,x-.14,x+.14,B0+H-.1,B0+H+.24,-d+t,d-t,{...TR,in:1,snd:'wood'});b.bb(WW,OAK,x-.12,x+.12,B0+H+.24,B0+H+RH-.5,-.12,.12,{...TR,in:1,snd:'wood'});for(const s of[-1,1]){const l=hypot(d-t,RH-.6);b.add('box',WW,OAK,.2,l,.2,x,B0+H+(RH-.6)/2,s*(d-t)/2,{...TR,in:1,snd:'wood',r:[-s*atan2(d-t,RH-.6),0,0]})}
    b.bb(ST,'#a3977f',x+1.6,x+2.1,-1,B0+3.6,d,d+.55,{sup:'found',hp:700,snd:'concrete',b:0});b.bb(ST,'#a3977f',x+1.6,x+2.1,-1,B0+3.6,-d-.55,-d,{sup:'found',hp:700,snd:'concrete',b:0})}
  b.flat(WW,'#7a5c40',null,null,-w+t,-w+t+3.2,-d+t,d-t,B0+.22,.22,{sup:'floor',hp:200,snd:'wood'});place(b,throne(),-w+t+1.1,B0+.22,0,H2);q.occ.push([-w,-w+4.2,-d,d,0]);
  for(const z of[-1.9,1.9])for(const x of[-3,2.6]){if(z>0&&x>0)continue;b.center(q,longTable(4.6),x,z,0,{force:1});for(const v of[-.85,.85])b.center(q,F.bench(r,P,4.2),x,z+v,0,{force:1})}b.along(q,F.fireplace(r,P),{s:'z0',mid:1});b.along(q,F.barrel(r,P),{s:'x1'});b.along(q,F.barrel(r,P),{s:'x1'});
  for(const x of[-5.55,-1.85,1.85,5.55])banner(b,x,B0+4.2,-d+t+.02,0,x%2>0?BLUE:RED,1,2.6);for(const z of[-2.4,2.4])banner(b,-w+t+.02,B0+4.6,z,H2,z<0?RED:BLUE,1.1,3);for(const x of[-5,0,5]){lamp(b,x,B0+4,0,16);b.add('cyl',WW,OAK,1.5,.1,1.5,x+1.85,B0+3.9,0,{...TR,in:1});b.bb('metal_painted','#26282a',x+1.84,x+1.87,B0+3.9,B0+H+.1,-.015,.015,{...TR,in:1});for(let k=0;k<6;k++)b.add('cyl','paper','#ece4cc',.07,.2,.07,x+1.85+cos(k*PI/3)*.62,B0+4.05,sin(k*PI/3)*.62,{...TR,in:1,e:1.2})}
  b.grow(-w-.35,w+.35,-d-.6,d+.6);b.front=0;return b.done()}

// ---- timber-framed walls: posts, rails and braces on the outside of a wall. A start, yaw the way it looks, L long
const frameWall=(b,A,yaw,L,y0,H,ops,c,t,ex=0)=>{const cs=cos(yaw),sn=sin(yaw),n=t/2+.036+ex,X=u=>[A[0]+u*cs+n*sn,A[1]-u*sn+n*cs],put=(u,y,w,h,rz=0)=>{const[x,z]=X(u);b.add('box',WW,c,w,h,.07,x,y,z,{...TR,snd:'wood',r:[0,yaw,rz]})},P=.17;
  let us=[P/2,L-P/2];for(const o of ops)us.push(o.u0-P/2+.02,o.u1+P/2-.02);us=us.filter(u=>u>=P/2-.01&&u<=L-P/2+.01).sort((a,b)=>a-b).filter((u,i,a)=>!i||u-a[i-1]>.12);const all=[];us.forEach((u,i)=>{all.push(u);const e=us[i+1];if(e==null)return;if(ops.some(o=>o.u0<(u+e)/2&&o.u1>(u+e)/2))return;const k=ceil((e-u)/1.35);for(let j=1;j<k;j++)all.push(u+(e-u)*j/k)});
  for(const u of all)put(u,y0+H/2,P,H);put(L/2,y0+H-.1,L,.2);const drs=ops.filter(o=>o.type!=='win').sort((a,b)=>a.u0-b.u0);let p=0;for(const o of[...drs,{u0:L,u1:L}]){if(o.u0-p>.1)put((p+o.u0)/2,y0+.1,o.u0-p,.2);p=o.u1}
  for(let i=0;i<all.length-1;i++){const u=all[i],e=all[i+1],m=(u+e)/2,o=ops.find(o=>o.u0<m&&o.u1>m);if(o){if(o.type==='win')put(m,y0+(o.v0||0)-.08,e-u,.15);put(m,y0+o.v1+.07,e-u,.15);continue}const w=e-u-P;if((i===0||i===all.length-2)&&w>.45){const h=H-.4,l=hypot(w,h);put(m,y0+H/2,.14,l,(i?1:-1)*atan2(w,h))}else put(m,y0+H*.5,e-u,.14)}};
const PL=['#e6dcc4','#dccba6','#efe9da','#d8c0a0','#e2d2b4','#cfc3aa'];
// A house of the village. W along the street, D deep, fl floors, jet how far the upper floor stands out, ax the way the ridge runs, rm its cover
const TH={th_cot:{n:'Cottage',W:7.4,D:5.6,fl:1,ax:'x',rm:'thatch',p:1.15,use:'home',low:'stone'},th_long:{n:'Longhouse',W:10.6,D:5.8,fl:1,ax:'x',rm:'thatch',p:1.2,use:'home'},th_two:{n:'Timber house',W:7,D:7.4,fl:2,jet:.5,ax:'z',rm:'roof_tile',p:1.25,use:'home'},th_wide:{n:'Merchant’s house',W:9.4,D:7,fl:2,jet:.45,ax:'x',rm:'roof_tile',p:1.1,use:'shop',low:'stone'},
  th_tall:{n:'Town house',W:5.8,D:8.2,fl:3,jet:.35,ax:'z',rm:'slate',p:1.4,use:'home'},th_bake:{n:'Bakehouse',W:7.6,D:7.2,fl:2,jet:.45,ax:'z',rm:'roof_shake',p:1.2,use:'bake',low:'stone'},tavern_m:{n:'The Crooked Crown',W:12.6,D:8.4,fl:2,jet:.55,ax:'x',rm:'roof_tile',p:1.1,use:'tavern',low:'stone'},barracks:{n:'Barracks',W:13,D:6,fl:1,ax:'x',rm:'slate',p:.9,use:'troop',low:'stone',H:3}};
const ROOFC={thatch:['#c2a468','#b0945c','#cbb07a'],roof_tile:['#a8583c','#9a5038','#b0654a'],slate:['#666a6e','#5a5f64'],roof_shake:['#7d6a54','#8a775e']};
function timber(s){const p=TH[s.plan],b=base(s,p.n,SC,LITE_TB),r=b.r,rn=s.no||0,t=.24,F0=p.H||2.75,w=p.W/2,d=p.D/2,plc=s.pal?.wall||PL[0],oak=['#4b3626','#3e2c20','#5a4230'][rn%3],rc=ROOFC[p.rm][rn%ROOFC[p.rm].length],P=b.P;b.w=p.W;b.d=p.D;b.floors=p.fl;
  const S={x:-w+t+.12,zb:p.D>7?1.9:1.7,w:.95,open:1},pre=[];let ext=[w,d];
  for(let i=0;i<p.fl;i++){const j=(p.jet||0)*i,X=w+(p.ax==='x'?0:j*.0),x0=-X,x1=X,z0=-d,z1=d+j,y=B0+.12+F0*i,hole=i?b.holeOf(S,F0):null,wood=i||p.low!=='stone';ext=[X,z1];
    const q=room(b,i?i>1?'attic room':'bedroom':{home:'main room',shop:'shop',bake:'bakery',tavern:'taproom',troop:'barracks'}[p.use],i?'bed':'living',i,x0+t,x1-t,z0+t,z1-t,y,y+F0-.18,i||p.low!=='stone'?['plaster','#e4dac4']:[ST,'#b7ab97'],i?['floor_wood','#8a6a4a']:[ST,'#a29783']);
    deck(b,x0+t,x1-t,z0+t,z1-t,y,hole,i?'floor_wood':ST,i?'#8a6a4a':'#a29783',WW,'#6b5038',i?{snd:'wood'}:{});if(!i)b.bb(ST,'#978c79',x0-.06,x1+.06,-.7,y+.02,z0-.06,z1+.06,{sup:'found',hp:1e9,snd:'concrete',b:0}),b.pieces.at(-1).s[1]-=.24,b.pieces.at(-1).p[1]-=.12;
    const fx=p.use==='shop'||p.use==='tavern'?0:p.W>8?-.6:w*.36,ops={z1:[],z0:[],x0:[],x1:[]};if(!i){ops.z1.push(door(fx,1.05,2.02));for(const c of[-w+1.5,w-1.5])if(abs(c-fx)>1.35)ops.z1.push(win(c,p.use==='shop'||p.use==='bake'?1.3:.85,.95,1.9,3));if(p.W>11)for(const c of[-2.4,2.4])ops.z1.push(win(c,.85,.95,1.9,3));ops.z0.push(win(w*.4,.7,1.05,1.85),door(-w*.1,.9,1.95));ops.x1.push(win(0,.7,1.05,1.85))}
    else{const k=max(2,round(p.W/2.6));for(let m=0;m<k;m++)ops.z1.push(win(-w+p.W*(m+.5)/k,.8,.8,1.85,2));ops.z0.push(win(w*.45,.7,.9,1.8));ops.x1.push(win(0,.7,.9,1.8))}
    const mat=wood?['stucco',plc]:[ST,SC];walls(b,q,x0,x1,z0,z1,y,F0,t,ops,mat,{hp:wood?70:220,each:(sd,A,yaw,L,l)=>{if(wood)frameWall(b,A,yaw,L,y,F0,l,oak,t);for(const o of l)if(o.type==='win'&&(sd==='z1'||r()<.5))for(const k of[-1,1]){const u=k<0?o.u0-.24:o.u1+.24,n=t/2+.075,cs=cos(yaw),sn=sin(yaw);b.add('box',WW,['#5f6b4a','#6a3a2c','#3f5566','#6b5038'][rn%4],.4,o.v1-o.v0,.05,A[0]+u*cs+n*sn,y+(o.v0+o.v1)/2,A[1]-u*sn+n*cs,{...TR,hp:20,snd:'wood',r:[0,yaw,0]})}}});
    if(i&&p.jet){b.bb(WW,oak,x0,x1,y-.2,y,z1-.16,z1+.03,{sup:'floor',hp:90,snd:'wood',b:0});const k=round(p.W/1.5);for(let m=0;m<=k;m++){const x=x0+.12+(p.W-.24)*m/k;b.bb(WW,oak,x-.08,x+.08,y-.19,y-.03,z1-p.jet-.1,z1+.14,{...TR,snd:'wood'})}b.flat(WW,'#6b5038',WW,'#6b5038',x0+t,x1-t,z1-p.jet-t,z1-t,y-.02,.1,{sup:'trim',nocol:1})}
    if(i<p.fl-1)b.liteStair(S,y,F0,[q]);if(i)b.liteRail(hole,y,[q],1);if(i===p.fl-1)b.slab(x0+t,x1-t,z0+t,z1-t,null,(a,e,f,g)=>b.flat(WW,'#6b5038',WW,'#6b5038',a,e,f,g,y+F0,.12,{sup:'roof',hp:60,snd:'wood'}));lamp(b,.6,y+2.2,0,9);b.prep(q);pre.push(q)}
  furnish(b,p.use,pre,r,P);
  const y=B0+.12+F0*p.fl,[X,Z]=ext,pit=p.p,a=p.ax==='x'?(d+Z)/2:X,mid=(Z-d)/2,h=a*pit;b.st.m='stucco';b.st.c=plc;const pts=p.ax==='x'?[[-d,0],[mid,h],[Z,0]]:[[-X,0],[0,h],[X,0]],[g0,g1]=p.ax==='x'?[-X,X]:[-d,Z],th=p.rm==='thatch';
  b.roof(p.ax,pts,g0,g1,y,th?.6:.45,.35,p.rm,rc,{inner:[WW,'#6b5038'],wall:['stucco',plc],noTrim:1});
  // bargeboards and the timbers in the gables
  for(const g of[g0-.33,g1+.33])for(const k of[-1,1]){const l=hypot(a,h)+.5,cu=(p.ax==='x'?mid:0)+k*(a/2+.12),T2=atan2(h,a);if(p.ax==='x')b.add('box',WW,oak,.07,.24,l,g,y+h/2-.02,cu,{...TR,snd:'wood',r:[k*T2,0,0]});else b.add('box',WW,oak,l,.24,.07,cu,y+h/2-.02,g,{...TR,snd:'wood',r:[0,0,-k*T2]})}
  for(const[g,e]of[[g0,-1],[g1,1]])for(const u of[-.45,0,.45]){const hh=h*(1-abs(u))-.15,v=(p.ax==='x'?mid:0)+u*a;if(p.ax==='x')b.bb(WW,oak,min(g,g+e*.05),max(g,g+e*.05),y,y+hh,v-.08,v+.08,{...TR,snd:'wood'});else b.bb(WW,oak,v-.08,v+.08,y,y+hh,min(g,g+e*.05),max(g,g+e*.05),{...TR,snd:'wood'})}
  if(th)p.ax==='x'?b.add('box','thatch','#a88c54',2*X+.75,.2,.8,0,y+h+.16,mid,{sup:'roof',hp:40,b:.05}):0;
  // chimney over the hearth
  {const cx=w-.5,cz=-d+.2;b.bb(ST,'#a0947f',cx-.45,cx+.45,-.6,y+h+.7,cz-.75,cz-.12,{sup:'found',hp:260,snd:'concrete',b:0});b.bb(ST,'#8d8272',cx-.52,cx+.52,y+h+.7,y+h+.85,cz-.82,cz-.05,{...TR,snd:'concrete'})}
  // a sign on an iron arm for those who sell something
  if(p.use!=='home'&&p.use!=='troop'){const z=d+.02,sy=B0+2.5;b.bb('metal_painted','#26282a',1.5,1.56,sy+.62,sy+.68,z,z+1.1,{...TR,snd:'metal'});b.add('box',WW,{tavern:'#7a2a22',bake:'#c9a04a',shop:'#2f4a6a'}[p.use],.07,.6,.8,1.53,sy+.25,z+.62,{...TR,snd:'wood'});b.add('cyl','metal_brushed','#d8b45a',.36,.09,.36,1.53,sy+.25,z+.62,{...TR,snd:'metal',r:[0,0,H2]})}
  b.h=y+h+.8;b.grow(-w-.35,w+.35,-d-1,Z+.5);b.front=p.use==='shop'||p.use==='tavern'?0:p.W>8?-.6:w*.36;return b.done()}
function furnish(b,use,R,r,P){const q=R[0],al=(k,o)=>b.along(q,typeof k==='string'?F[k](r,P):k,o);al('fireplace',{s:'z0',corner:0});
  if(use==='tavern'){for(let i=0;i<4;i++)al('barrel',{s:'x1'});for(const[x,z]of[[-1.6,1.4],[2,1.6],[1.4,-1.2]]){if(b.center(q,F.table(r,P),x,z,0))for(const v of[-.75,.75])b.center(q,F.bench(r,P,1.4),x,z+v,0,{m:0})}al('shelfwall',{s:'x1'});for(let i=0;i<2;i++)al('crate',{s:'z0'})}
  else if(use==='shop'){b.center(q,F.table(r,P),1.8,.6,0);for(const k of['shelfwall','baskets','barrel','crate','baskets','boxes','barrel'])al(k)}
  else if(use==='bake'){b.center(q,F.table(r,P),.6,.6,0);for(const k of['baskets','barrel','barrel','shelfwall','workbench'])al(k)}
  else if(use==='troop'){for(let i=0;i<6;i++)al('cot',{s:i%2?'z0':'z1'});for(let i=0;i<3;i++)al(chest());weapons(b,q,q.x0+.03,0,H2);b.center(q,F.table(r,P),0,0,0)}
  else{if(b.center(q,F.table(r,P),.8,.7,0))for(const v of[-.7,.7])b.center(q,F.stool(r,P,.46,'#6b5038'),.8,.7+v,0);if(R.length<2){al('cot',{corner:1});al('cot',{corner:1})}for(const k of['shelfwall','barrel','pot','baskets','workbench'])al(k)}
  for(const u of R.slice(1)){b.along(u,F.bed(r,P),{corner:1});b.along(u,chest());b.along(u,F.cot(r,P),{corner:1});b.along(u,F.wardrobe(r,P));b.along(u,F.stool(r,P,.46,'#6b5038'))}}

// ---- smithy: open to the street under its roof, forge, anvil and tools
function smithy(s){const w=5,d=3.6,H=3,b=base(s,'Smithy',SC,LITE_TB),r=b.r,P=b.P,q=room(b,'forge','shop',0,-w+.3,w-.3,-d+.3,d,B0,B0+H);b.w=2*w;b.d=2*d;deck(b,-w+.3,w-.3,-d+.3,d,B0,null,'dirt','#8f7f6a');walls(b,q,-w,w,-d,d,B0,H,.3,{x1:[win(0,.9)],z0:[door(2.6,.95)]},[ST,SC],{skip:{z1:1}});
  for(const x of[-w+.15,-1.7,1.7,w-.15])b.bb(WW,OAK,x-.13,x+.13,B0+.01,B0+H,d-.26,d+.01,{sup:'wall',hp:140,snd:'wood',b:0});b.bb(WW,OAK,-w,w,B0+H-.25,B0+H,d-.28,d+.02,{sup:'wall',hp:140,snd:'wood',b:0});for(const x of[-1.7,1.7])for(const k of[-1,1])b.add('box',WW,OAK,.12,1.1,.12,x+k*.45,B0+H-.6,d-.13,{...TR,snd:'wood',r:[0,0,-k*.8]});
  b.roof('x',[[-d,0],[0,2.7],[d,0]],-w,w,B0+H,.7,.35,'slate','#5f6468',{inner:[WW,'#6b5038'],wall:['stucco',PL[1]],noTrim:1});b.bb(ST,'#9a8e7a',-3.7,-2.1,B0,B0+.95,-d+.3,-d+1.6,{sup:'found',hp:400,snd:'concrete',b:0});b.bb('dirt','#2a2624',-3.55,-2.25,B0+.95,B0+1,-d+.45,-d+1.45,{...TR,in:1});b.bb('plastic','#ff7a2a',-3.3,-2.5,B0+1,B0+1.06,-d+.6,-d+1.25,{...TR,in:1,e:3.5});b.bb(ST,'#8d8272',-3.6,-2.2,B0+2,B0+6.9,-d+.3,-d+1.05,{sup:'wall',hp:300,snd:'concrete',b:0});
  b.lights.push({p:[-2.9,B0+1.7,-d+1.6],c:'#ff8a3a',i:16,r:7,fire:1,keep:1});b.prep(q);q.occ.push([-4.2,-1.6,-d,-d+2.4,0]);b.center(q,anvil(),-1.2,.2,.3);b.center(q,F.barrel(r,P),-3.9,-.2,0);b.along(q,F.workbench(r,P),{s:'x1'});b.along(q,F.crate(r,P),{s:'x0'});weapons(b,q,1,-d+.33,0);b.h=B0+7;b.grow(-w-.4,w+.4,-d-.1,d+.8);b.front=0;return b.done()}

// ---- village church: nave, square tower with a spire
function church(s){const w=4.6,z0=-10,z1=6,H=5,t=.6,b=base(s,'Saint Aldric’s',SC,LITE_ST),r=b.r,P=b.P,q=room(b,'nave','nave',0,-w+t,w-t,z0+t,z1-t,B0,B0+H,['plaster','#e2d9c6']);b.w=2*w;b.d=20;deck(b,-w+t,w-t,z0+t,z1-t,B0,null,ST,'#a19683');
  const sw=[-7.4,-4,-.6,2.8].map(c=>win(c,1,1.5,3.9,2)),mid=(z0+z1)/2;walls(b,q,-w,w,z0,z1,B0,H,t,{x0:sw,x1:sw,z0:[win(0,1.8,1.7,4.2,3)],z1:[gap(0,1.8,3)]},[ST,SC]);b.roof('z',[[-w,0],[0,5.4],[w,0]],z0,z1,B0+H,.4,.2,'slate','#5f6468',{inner:[WW,'#6b5038'],wall:[ST,SC]});
  for(const z of[-9.2,-5.7,-2.3,1.1,4.5])for(const x of[-1,1])b.bb(ST,'#a3977f',min(x*w,x*(w+.7)),max(x*w,x*(w+.7)),-1,B0+3.7,z-.3,z+.3,{sup:'found',hp:700,snd:'concrete',b:0});for(let i=0;i<4;i++)b.bb(WW,OAK,-w+t,w-t,B0+H-.15,B0+H+.1,-7.4+i*3.4-.12,-7.4+i*3.4+.12,{...TR,in:1,snd:'wood'});
  // tower
  const T=3.2,Z0=z1,Z1=z1+6.4,FH=3.2,cz=(Z0+Z1)/2,S={x:-T+.65,zb:Z1-1.16,w:.95,open:1};for(let i=0;i<4;i++){const y=B0+FH*i,hole=i?b.holeOf(S,FH):null,u=room(b,['porch','ringers','loft','bells'][i],'hall',i,-T+.55,T-.55,Z0,Z1-.55,y,y+FH-.2);deck(b,-T+.55,T-.55,Z0+(i?.55:0),Z1-.55,y,hole,i?WW:ST,i?'#7d6145':'#a19683',WW,'#6b5038',i?{snd:'wood'}:{});if(i<3)b.liteStair(S,y,FH,[u]);if(i)b.liteRail(hole,y,[u],1);
    const bell=i===3,g=c=>({c,w:1.2,v0:.9,v1:3,type:'slit'});walls(b,u,-T,T,Z0,Z1,y,FH,.55,{z1:i?[bell?g(0):slit(0)]:[door(0,1.5,2.6)],x0:[bell?g(cz):slit(cz)],x1:[bell?g(cz):slit(cz)],z0:bell?[g(0)]:i?[]:[gap(0,1.8,3)]},[ST,SC],{hp:500});b.prep(u)}
  const y=B0+FH*4;deck(b,-T,T,Z0,Z1,y,null,WW,'#6b5038',WW,'#6b5038',{sup:'roof'});b.bb(ST,'#a3977f',-T-.15,T+.15,y-.3,y-.03,Z0-.15,Z1+.15,{...TR,snd:'concrete'});b.add('cone','slate','#5a5f64',2*T*1.38,11,2*T*1.38,0,y+5.5,cz,{sup:'roof',hp:260,snd:'ceramic',b:0,r:[0,PI/8,0]});b.bb('metal_painted','#26282a',-.05,.05,y+11,y+12.7,cz-.05,cz+.05,{...TR,snd:'metal'});b.bb('metal_painted','#26282a',-.45,.45,y+12,y+12.1,cz-.05,cz+.05,{...TR,snd:'metal'});
  b.add('cone','metal_brushed','#a8854a',1.3,1.3,1.3,0,B0+FH*3+2.5,cz,{sup:'trim',hp:200,snd:'metal'});for(const z of[-3.6,-1.6,.4,2.4])for(const x of[-2.1,2.1])b.center(q,F.pew(r,P,2.7),x,z,PI,{force:1});b.center(q,F.altar(r,P),0,z0+1.7,0,{force:1});b.along(q,F.pulpit(r,P),{s:'x1'});for(const x of[-1.7,1.7])b.center(q,F.candles(r,P),x,z0+1.7,0,{force:1});lamp(b,0,4.4,-2,14);lamp(b,0,4.4,-7,14);
  b.h=y+12.7;b.grow(-w-.8,w+.8,z0-.3,Z1+.3);b.front=0;return b.done()}

// ---- stable: stalls side by side, open to the front, a loft of hay. STALL is where a horse stands in each of them
export const STALLS=5,STALL=i=>[-6.4+i*3.2,-.6];
function stable(s){const w=8,d=3.8,H=3.1,b=base(s,'Stable',SC,LITE_TB),r=b.r,q=room(b,'stalls','barn',0,-w+.2,w-.2,-d+.2,d,B0,B0+H,['barnwood','#8a7058'],['dirt','#a08d72']);b.w=2*w;b.d=2*d;deck(b,-w+.2,w-.2,-d+.2,d,B0,null,'dirt','#a08d72');walls(b,q,-w,w,-d,d,B0,H,.2,{x0:[win(0,.8)],x1:[door(1.6,1)]},['barnwood','#8a6f52'],{skip:{z1:1},hp:60});
  for(let i=0;i<=5;i++){const x=-w+.12+i*(2*w-.24)/5;b.bb(WW,OAK,x-.13,x+.13,B0+.01,B0+H-.02,d-.24,d+.01,{sup:'wall',hp:120,snd:'wood',b:0});if(i&&i<5){b.bb(WW,OLD,x-.05,x+.05,B0,B0+1.4,-d+.2,1.4,{sup:'trim',hp:70,snd:'wood',b:0})}if(i<5){const m=x+1.57;b.bb('fabric','#c4a45c',m-1.35,m+1.35,B0,B0+.07,-d+.25,1.3,{...TR,in:1,snd:'foliage'});b.bb(WW,OLD,m-.7,m+.7,B0+.55,B0+.95,-d+.2,-d+.65,{sup:'trim',hp:40,snd:'wood',b:0});b.bb('fabric','#c4a45c',m-.62,m+.62,B0+.9,B0+1.12,-d+.26,-d+.62,{...TR,in:1,snd:'foliage'})}}
  b.bb(WW,OAK,-w,w,B0+H-.24,B0+H,d-.26,d+.02,{sup:'wall',hp:120,snd:'wood',b:0});b.roof('x',[[-d,0],[0,3.4],[d,0]],-w,w,B0+H,.9,.4,'thatch','#b0945c',{inner:[WW,'#6b5038'],wall:['barnwood','#8a6f52'],noTrim:1});b.prep(q);b.h=B0+H+3.5;b.grow(-w-.4,w+.4,-d-.2,d+.9);b.front=0;return b.done()}

// ---- tithe barn
function barn(s){const w=8.4,d=4.8,H=3.8,b=base(s,'Tithe barn',SC,LITE_TB),r=b.r,P=b.P,q=room(b,'barn','barn',0,-w+.25,w-.25,-d+.25,d-.25,B0,B0+H,['barnwood','#8f765a'],['dirt','#a08d72']);b.w=2*w;b.d=2*d;deck(b,-w+.25,w-.25,-d+.25,d-.25,B0,null,'dirt','#a08d72');walls(b,q,-w,w,-d,d,B0,H,.25,{z1:[gap(0,3.2,3.2)],z0:[gap(0,3.2,3.2)]},['barnwood','#84694e'],{hp:70,each:(sd,A,yaw,L,l)=>frameWall(b,A,yaw,L,B0,H,l,OAK,.25)});
  b.roof('x',[[-d,0],[0,5.6],[d,0]],-w,w,B0+H,.7,.4,'thatch','#b89b60',{inner:[WW,'#6b5038'],wall:['barnwood','#84694e'],noTrim:1});for(const x of[-4.2,4.2])for(const z of[-2.6,2.6])b.bb(WW,OAK,x-.14,x+.14,B0,B0+H+2,z-.14,z+.14,{sup:'wall',hp:160,snd:'wood',b:0});for(const x of[-4.2,4.2])b.bb(WW,OAK,x-.13,x+.13,B0+H+1.8,B0+H+2.1,-2.8,2.8,{...TR,snd:'wood'});
  b.prep(q);for(const[x,z]of[[-6.4,-3],[-6.4,-1.8],[-6.4,-2.4],[6.2,3],[6.2,1.8],[5,3]])b.center(q,F.hay(r,P),x,z,0,{force:1});for(let i=0;i<3;i++)b.along(q,F.barrel(r,P),{s:'x1'});b.along(q,F.crate(r,P),{s:'x0'});b.along(q,F.workbench(r,P),{s:'x1'});b.h=B0+H+5.8;b.grow(-w-.4,w+.4,-d-.7,d+.7);b.front=0;return b.done()}

// ---- windmill: a round stone tower with a timber cap and four sails that look to the front
function windmill(s){const R=3.9,n=3,FH=3.1,b=base(s,'Windmill','#d8cfbc',LITE_ST),r=b.r,P=b.P;b.w=b.d=8.4;b.floors=n;const t=octagon(b,R,n,FH,{c:'#d3c9b4',doors:(i,k)=>!i&&k===2?'door':i&&k%4===2?'slit':'',names:['meal floor','stone floor','bin floor'],furnish:(q,i,e)=>{if(i===1){b.add('cyl',ST,'#8f8778',1.5,.35,1.5,e*.42,q.y0+.6,.3,{sup:'trim',hp:300,snd:'concrete',in:1});b.add('cyl',ST,'#a39a89',1.5,.3,1.5,e*.42,q.y0+.95,.3,{...TR,in:1})}else for(const k of['barrel','crate','boxes'])b.along(q,F[k](r,P),{s:['x1','z1']})}});
  const y=t.y;for(let k=0;k<8;k++){const a=k*PI/4;b.add('box',WW,OLD,2*R*tan(PI/8)+.1,2.2,.16,sin(a)*(R-.1),y+1.1,cos(a)*(R-.1),{sup:'wall',hp:90,snd:'wood',b:0,r:[0,a,0]})}b.add('cone','roof_shake','#6f5d49',9,3.6,9,0,y+4,0,{sup:'roof',hp:160,snd:'wood',b:0});
  const hy=y+1.9,hz=R+.75;b.add('cyl',WW,OAK,.4,1.9,.4,0,hy,R+.1,{sup:'trim',hp:200,snd:'wood',r:[H2,0,0]});for(let k=0;k<4;k++){const a=k*H2+.42,c=cos(a),n=sin(a),L=7.4,at=(u,v)=>[-n*u+c*v,hy+c*u+n*v,hz];b.add('box',WW,OAK,.18,L,.12,...at(L/2,0),{...TR,snd:'wood',r:[0,0,a]});b.add('box','linen','#e6dcc4',1.5,L-1.8,.03,...at(L/2+.8,.86),{...TR,hp:20,snd:'fabric',r:[0,0,a]});for(let i=0;i<7;i++)b.add('box',WW,OLD,1.75,.06,.07,...at(1.8+i*.93,.82),{...TR,snd:'wood',r:[0,0,a]});b.add('box',WW,OLD,.07,L-1.6,.07,...at(L/2+.8,1.64),{...TR,snd:'wood',r:[0,0,a]})}
  b.h=y+6;b.grow(-R-.3,R+.3,-R-.3,R+1.2);b.front=0;return b.done()}

export const CASTLE={cas_corner:corner,cas_wall_n:curtain(54,1),cas_wall_s:curtain(19,0),cas_wall_e:curtain(44,1),cas_gate:gate,cas_keep:keep,cas_hall:hall,smithy_m:smithy,church_m:church,stable_m:stable,barn_m:barn,windmill_m:windmill};
for(const k in TH)CASTLE[k]=s=>timber({...s,plan:k});
export const CASTLE_PLANS=[['cas_corner',['cas'],'limestone'],...Object.keys(CASTLE).filter(k=>k!=='cas_corner').map(k=>[k,k==='th_cot'||k==='th_long'?['mcot',k]:/^th_/.test(k)?['mhouse',k]:[k],'medi'])];
