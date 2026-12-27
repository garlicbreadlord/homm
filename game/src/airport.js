// The airport of Harrow: the terminal under its long curved roof, the control tower one can climb, and hangars that stand open to the apron.
// Built with the kit of castle.js, like oldtown.js. Local +z is the front: the street side of the terminal, the open side of a hangar.
import {KIT,B0} from './castle.js';
import {F} from './furniture.js';
const PI=Math.PI,H2=PI/2,{min,max,hypot,atan2,sin,cos,abs}=Math;
const CO='concrete',MP='metal_painted',CR='corrugated',DARK='#23282b',WHITE='#dcdcd4',FLOOR='#b9b6ae',TR={sup:'trim',nocol:1,hp:60,b:0,snd:'metal'},WL={sup:'wall',hp:420,b:0,snd:'concrete'},ST={sup:'wall',hp:600,b:0,snd:'metal'};
const start=(s,n,W,D,fl,m)=>{const b=KIT.base(s,n,'@wall',{steps:[CO,'#9a968e'],sash:DARK,lintel:0,glass:'#86a3ad'},s.pal);b.old=0;b.st.m=m;b.w=W;b.d=D;b.floors=fl;b.st.d='#3a4448';b.tin=DARK;return b};
const end=(b,h,x0,x1,z0,z1,fr=0)=>{b.h=h;b.grow(x0,x1,z0,z1);b.front=fr;return b.done()};
const tube=(b,m,c,A,B,w,o={})=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=hypot(...d);return b.add('box',m,c,w,w,l,(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,{...TR,r:[-Math.asin(d[1]/l),atan2(d[0],d[2]),0],...o})};
const slab=(b,x0,x1,z0,z1)=>b.bb(CO,'#8f8b83',x0,x1,-.9,B0-.21,z0,z1,{sup:'found',hp:1e9,snd:'concrete',b:0});
const arc=(w,h,n=6)=>Array.from({length:n+1},(_,i)=>{const u=-1+2*i/n;return[u*w,h*(1-u*u)]});

// ---- the terminal: one tall hall with glass on both sides, and a block at its end with a cafe below and a lounge above that looks over the runway
function terminal(s){const{deck,walls,win,door,lamp,room}=KIT,w=23,d=8.5,X=9,H=7.6,F0=3.9,t=.35,b=start(s,'Harrow Airport',2*w,2*d,2,CO),r=b.r,P=b.P,wl=[MP,'#e9e8e1'],FM=['tile_checker','#e9e6de'],S={x:w-t-1.5,zb:3.4,w:1.4,open:-1};
  const hall=room(b,'departures','hall',0,-w+t,X-t/2,-d+t,d-t,B0,B0+H-.1,['plaster','#e4e1d8'],[CO,FLOOR]);deck(b,-w+t,X,-d+t,d-t,B0,null,CO,FLOOR,CO,'#8a8680');slab(b,-w,w,-d,d);
  const gl=(c,W=2.9,v1=6.3)=>win(c,W,.25,v1,3,{r:3}),dr=c=>door(c,1.5,2.5,{dc:undefined,dm:MP,glass:1});
  walls(b,hall,-w,X,-d,d,B0,H,t,{z1:[gl(-20.6),gl(-17),gl(-13.4),dr(-10.2),dr(-7.8),gl(-4.6),gl(-1),gl(2.6),gl(6.2)],z0:[gl(-20.6),dr(-17.6),gl(-14.6),gl(-11),dr(-8),gl(-5),gl(-1.4),dr(1.6),gl(4.8)],x0:[gl(-4.6),gl(-.6),gl(3.4)]},wl,{hp:420,skip:{x1:1}});
  const cafe=room(b,'cafe','sales',0,X+t/2,w-t,-d+t,d-t,B0,B0+F0-.2,['plaster','#d8cdb8'],FM),up=room(b,'lounge','hall',1,X+t/2,w-t,-d+t,d-t,B0+F0,B0+H-.1,['plaster','#d9dcd8'],['floor_wood','#8a6a48']),hole=b.holeOf(S,F0);
  deck(b,X,w-t,-d+t,d-t,B0,null,...FM,CO,'#8a8680');deck(b,X,w-t,-d+t,d-t,B0+F0,hole,'floor_wood','#8a6a48','plaster','#e6e2d8',{snd:'wood'});
  walls(b,cafe,X-t/2,w,-d,d,B0,F0,t,{x0:[{c:-3.6,w:3,v0:0,v1:2.7,type:'slit',walk:1},{c:3.4,w:3,v0:0,v1:2.7,type:'slit',walk:1}],z1:[win(12.6,3,.6,2.9,2,{r:1}),dr(16.6),win(20,2.4,.6,2.9,2,{r:1})],z0:[win(12.6,3,.6,2.9,2,{r:1}),win(17,3,.6,2.9,2,{r:1})],x1:[]},wl,{hp:420});
  walls(b,up,X-t/2,w,-d,d,B0+F0,H-F0,t,{x0:[{c:-3.8,w:6.6,v0:1,v1:3.1,type:'slit'},{c:4,w:6,v0:1,v1:3.1,type:'slit'}],z1:[win(12.6,3,.5,2.9,2,{r:1}),win(17,3,.5,2.9,2,{r:1})],z0:[win(11.6,3.2,.4,3,2,{r:1}),win(15.4,3.2,.4,3,2,{r:1}),win(19.4,3.2,.4,3,2,{r:1})],x1:[win(-5,3,.5,2.9,2,{r:1})]},wl,{hp:420});
  b.liteStair(S,B0,F0,[cafe]);b.liteRail(hole,B0+F0,[up],1);
  // the roof: one long shallow vault that reaches out on both sides, on slanted struts
  const top=B0+H,A=arc(d+.3,1.9,8);b.roof('x',A,-w,w,top,1.5,1.3,CR,'#c4cac9',{inner:['wood_grain','#b08a5c'],wall:wl,noTrim:1});for(const z of[-d-1.5,d+1.5])b.bb(MP,'#eceae4',-w-1.3,w+1.3,top-.62,top-.36,min(z,z-.12*Math.sign(z)),max(z,z-.12*Math.sign(z)),TR);
  for(const e of[-1,1])for(let i=0;i<=8;i++){const x=-w+.4+(2*w-.8)*i/8;b.add('cyl',MP,'#eceae4',.26,H-1.4,.26,x,B0+(H-1.4)/2,e*(d+.32),{...TR});tube(b,MP,'#eceae4',[x,B0+H-1.6,e*(d+.3)],[x,top-.45,e*(d+1.35)],.14)}
  // inside, ribs of wood under the vault
  for(let i=0;i<8;i++){const x=-w+2.2+i*3.9;if(x<X-1)for(let k=0;k<A.length-1;k++)tube(b,'wood_grain','#8a6238',[x,top+A[k][1]-.25,A[k][0]*.96],[x,top+A[k+1][1]-.25,A[k+1][0]*.96],.2,{in:1,snd:'wood'})}
  // a canopy over the kerb
  b.bb(CO,'#d6d4cc',-13.6,-4.4,3.25,3.5,d+.1,d+4.2,{sup:'roof',hp:300,b:0,snd:'concrete'});for(const x of[-13,-5])b.add('cyl',MP,'#eceae4',.24,3.2,.24,x,1.6,d+3.7,ST);b.bb('wood_grain','#a67a4a',-13.5,-4.5,3.2,3.26,d+.2,d+4.1,{...TR,snd:'wood'});
  b.sign('HARROW AIRPORT',-9,4.15,d+4.05,8.4,.95,{c:'#1c2f3c',tc:'#f3efe2',e:.7});b.sign('DEPARTURES',-9,3.02,d+.2,3,.4,{c:'#d9b62e',tc:'#1b1b1b',e:.5});b.sign('CAFE',16.6,3.15,d+.14,1.7,.42,{c:'@accent',tc:'#f3efe2',e:.4});b.sign('HARROW',-2,6.95,-d-.42,7,.85,{c:'#1c2f3c',tc:'#f3efe2',e:.6,yaw:PI});[-17.6,-8,1.6].forEach((x,i)=>b.sign('GATE '+(i+1),x,3.05,-d-.16,1.7,.42,{c:'#d9b62e',tc:'#1b1b1b',e:.5,yaw:PI}));
  b.steps(-9,d,8,B0,CO,'#a9a59c');b.steps(16.6,d,2.4,B0,CO,'#a9a59c');
  // the hall: a row of counters with the belt behind them, seats in rows towards the glass, the board with the flights
  b.prep(hall);const ce=(q,f,x,z,y=0)=>b.center(q,f,x,z,y,{force:1});
  for(let i=0;i<4;i++){const x=-20+i*2.6;ce(hall,F.counter(r,P,1.7),x,3.9,PI);P;b.bb(MP,['#1c2f3c','#7c2622'][i>>1],x-.9,x+.9,B0+2.35,B0+2.8,5.05,5.13,{...TR,in:1});b.bb('plastic','#e9e6de',x-.62,x+.62,B0+2.5,B0+2.65,5.02,5.05,{...TR,in:1,e:1,lay:1})}
  b.bb(MP,'#5c6265',-21.6,-11,B0,B0+.42,5.35,6.15,{...ST,in:1,hp:200});b.bb('fabric','#1c1c1d',-21.6,-11,B0+.42,B0+.46,5.42,6.08,{...TR,in:1,snd:'fabric'});for(const x of[-19.6,-16.2,-13])ce(hall,F.luggage(r,P),x,2.5,r()*3);
  for(const z of[-5.6,-3.6,-1.6])for(const x of[-19.2,-13,-4.4,3.6])ce(hall,F.seats(r,P),x,z,z===-3.6?0:PI);for(const[x,z]of[[-16.2,-4],[-1.2,-1.8],[5.8,-5]])ce(hall,F.luggage(r,P),x,z,r()*3);
  for(const[x,z]of[[-21.8,-7.2],[-21.8,7.2],[7.6,7],[-2.2,6.9],[-6.4,-7.2]])ce(hall,F.plant(r,P),x,z,0);ce(hall,F.watercooler(r,P),-22.1,1.2,H2);
  {const x=-1.4,y=B0+3.5;b.bb(MP,DARK,x-3.2,x+3.2,y,y+1.7,1.2,1.38,{...TR,in:1});for(const e of[-1,1]){for(let i=0;i<6;i++)for(const[u,l]of[[-2.6,.8],[-1,1.9],[1.2,.7],[2.4,.9]])b.bb('plastic',i%4===2&&u>2?'#e0762c':'#f0c64a',x+u*e-l/2*(1),x+u*e+l/2,y+1.42-i*.25,y+1.52-i*.25,e>0?1.38:1.185,e>0?1.395:1.2,{...TR,in:1,e:1.2,lay:1});for(const u of[-2.8,2.8])b.bb(MP,DARK,x+u-.03,x+u+.03,y+1.7,top+1.2,1.26,1.32,{...TR,in:1})}}
  for(const x of[-19,-13,-7,-1,5])for(const z of[-3.4,3.4])lamp(b,x,B0+5.6,z,15);
  b.prep(cafe);b.prep(up);for(const[k,o,...a]of[['coffeebar',{s:'x1'}],['cooler',{s:'x1'}],['menuboard',{s:'z1'}],['magazines',{s:'z0'}],['bin'],['picture']])F[k]&&b.along(cafe,F[k](r,P,...a),o||{});for(const[x,z]of[[12,-5.6],[15,-6],[12,-2.6],[15.6,-2.8],[12.2,5.4]]){ce(cafe,F.round(r,P,.8),x,z);for(const e of[-1,1])ce(cafe,F.chair(r,P),x+e*.8,z,e*H2+PI)}lamp(b,13,B0+3,-3.5,12);lamp(b,16,B0+3,4,12);
  for(const[x,z,y]of[[12,-5.4,PI],[15,-5.4,PI],[18,-5.4,PI]]){ce(up,F.armchair(r,P),x-.55,z,y);ce(up,F.armchair(r,P),x+.6,z,y)}ce(up,F.coffee(r,P),13.5,-6.6);ce(up,F.sofa(r,P,1.8),12.4,5,0);ce(up,F.rug(r,P,4,2.6),13.6,-4.6);for(const k of['bookshelf','plant','clock','picture','picture'])b.along(up,F[k](r,P),{});for(const z of[-4,4])lamp(b,14,B0+F0+2.9,z,12);
  return end(b,top+2.3,-w-1.4,w+1.4,-d-1.7,d+4.4,-9)}

// ---- the control tower: a slender shaft with stairs, and a glass room on top that leans out over it
function tower(s){const{deck,walls,win,door,lamp,room}=KIT,w=2.9,n=7,FH=3.4,t=.3,b=start(s,'Control tower',2*w,2*w,n+1,CO),r=b.r,P=b.P,wl=[MP,'#e9e8e1'],S={x:-w+t+.15,zb:w-t-.35,w:1.1,open:1},R=4.4,yc=B0+FH*n;slab(b,-w,w,-w,w);
  for(let i=0;i<n;i++){const y=B0+FH*i,hole=i?b.holeOf(S,FH):null,q=room(b,'tower stairs','hall',i,-w+t,w-t,-w+t,w-t,y,y+FH-.2,['plaster','#d5d3cb'],[CO,FLOOR]);deck(b,-w+t,w-t,-w+t,w-t,y,hole,CO,FLOOR,CO,'#c9c6be');walls(b,q,-w,w,-w,w,y,FH,t,{z1:i?[win(.9,.7,.6,2.7,2)]:[door(1,1.1,2.2,{dc:'#1c2f3c',dm:MP})],x1:[win(0,.7,.6,2.7,2)],z0:i%2?[win(1.2,.7,.6,2.7,2)]:[]},wl,{hp:520});b.liteStair(S,y,FH,[q]);if(i)b.liteRail(hole,y,[q],0);b.prep(q);if(!i)for(const k of['lockers','coatrack'])b.along(q,F[k](r,P),{s:'x1'});if(i%2===0)lamp(b,1,y+2.8,0,8);
    for(const e of[-1,1])b.bb(CO,'#c2c0b8',e<0?-w-.12:w,e<0?-w:w+.12,y,y+FH,-.22,.22,{...WL,sup:'trim',nocol:1})}
  for(let k=0;k<4;k++){const e=w+(R-w)*(k+1)/4;b.bb(CO,'#cfcdc5',-e,e,yc-1.35+k*.3,yc-1.05+k*.3,-e,-w+.02,WL);b.bb(CO,'#cfcdc5',-e,e,yc-1.35+k*.3,yc-1.05+k*.3,w-.02,e,WL);for(const s2 of[-1,1])b.bb(CO,'#cfcdc5',s2<0?-e:w-.02,s2<0?-w+.02:e,yc-1.35+k*.3,yc-1.05+k*.3,-w,w,WL)}
  const hole=b.holeOf(S,FH),q=room(b,'control room','study',n,-R+.15,R-.15,-R+.15,R-.15,yc,yc+3,['plaster','#cfd3d2'],['carpet','#4a5257']);deck(b,-R+.1,R-.1,-R+.1,R-.1,yc,hole,'fabric','#4a5257',CO,'#c9c6be');b.liteRail(hole,yc,[q],1);
  const g=[-2.9,-.97,.97,2.9].map(c=>win(c,1.75,.85,2.75,1,{r:1}));walls(b,q,-R,R,-R,R,yc,3.1,.16,{z1:g,z0:g,x0:g,x1:g},[MP,'#e6e5de'],{hp:240});
  b.bb(MP,'#e6e5de',-R-.7,R+.7,yc+3.1,yc+3.45,-R-.7,R+.7,{sup:'roof',hp:320,b:0,snd:'metal'});b.bb(MP,'#a33a2c',-R-.72,R+.72,yc+3.2,yc+3.32,-R-.72,R+.72,TR);b.bb(CO,'#bdbab2',-1.3,1.3,yc+3.45,yc+4.4,-1.3,1.3,{sup:'roof',hp:220,b:0,snd:'concrete'});
  b.add('cyl',MP,'#a33a2c',.12,4.4,.12,0,yc+6.6,0,TR);for(const[x,z,h]of[[2.9,2.4,2.4],[-3,-2.6,3],[2.6,-3,1.8]])b.add('cyl',MP,'#d8d8d2',.05,h,.05,x,yc+3.45+h/2,z,TR);b.add('sph','plastic','#ff3b22',.26,.26,.26,0,yc+8.9,0,{...TR,e:2.4,snd:'glass'});b.add('cyl',MP,'#e6e5de',1.5,.5,.5,0,yc+4.95,0,TR);
  b.prep(q);const ce=(f,x,z,y)=>b.center(q,f,x,z,y,{force:1});for(const[x,z,y]of[[1.2,-3.5,PI],[3.4,-1.2,H2],[3.4,1.6,H2]]){const c=ce(F.desk(r,P),x,z,y);ce(F.officechair(r,P),x-sin(y)*.95,z-cos(y)*.95,y+PI);b.bb(MP,DARK,x+sin(y)*.12-(abs(sin(y))>.5?.05:.42),x+sin(y)*.12+(abs(sin(y))>.5?.05:.42),yc+.86,yc+1.28,z+cos(y)*.12-(abs(sin(y))>.5?.42:.05),z+cos(y)*.12+(abs(sin(y))>.5?.42:.05),{...TR,in:1});b.bb('plastic','#3f7a58',x+sin(y)*.06-(abs(sin(y))>.5?.012:.38),x+sin(y)*.06+(abs(sin(y))>.5?.012:.38),yc+.9,yc+1.24,z+cos(y)*.06-(abs(sin(y))>.5?.38:.012),z+cos(y)*.06+(abs(sin(y))>.5?.38:.012),{...TR,in:1,e:1,snd:'glass'})}
  for(const[k,x,z]of[['plant',-3.6,-3.6],['bin',3.7,3.7]])ce(F[k](r,P),x,z,0);ce(F.filecab(r,P),.4,3.7,PI);lamp(b,0,yc+2.7,0,10);b.steps(1,w,1.8,B0,CO,'#a9a59c');return end(b,yc+9,-R-.7,R+.7,-R-.7,R+.7,1)}

// ---- a hangar: a round roof on steel ribs, the doors pushed to the sides, a workshop along the back wall
function hangar(s){const{walls,door,win,lamp,room,deck}=KIT,w=14,d=11,H=5.2,rise=4.6,t=.22,b=start(s,'Hangar',2*w,2*d,1,CR),r=b.r,P=b.P,wl=[CR,'@wall'],o={sup:'wall',hp:130,snd:'metal',b:0},q=room(b,'hangar','hall',0,-w+t,w-t,-d+t,d-t,B0,B0+H,[CR,'#b9bdba'],[CO,'#9b978f']);
  deck(b,-w+t,w-t,-d+t,d,B0,null,CO,'#9b978f',CO,'#8a8680');slab(b,-w,w,-d,d);q.ops.push({s:'z1',a:-10.4,b:10.4,door:1,big:1,v0:0,v1:6});
  walls(b,q,-w,w,-d,d,B0,H,t,{z0:[win(-9,3.2,2.6,3.9,3,{r:1}),win(-3,3.2,2.6,3.9,3,{r:1}),win(3,3.2,2.6,3.9,3,{r:1}),door(9,1,2.1,{dc:'#7c2622',dm:MP})],x0:[-6,0,6].map(c=>win(c,3.4,2.6,3.9,3,{r:1})),x1:[-6,0,6].map(c=>win(c,3.4,2.6,3.9,3,{r:1}))},wl,{...o,skip:{z1:1}});
  const top=B0+H,A=arc(w,rise,10);b.roof('z',A,-d,d,top,.35,.3,CR,'@roof',{inner:[CR,'#a9adaa'],wall:wl,noTrim:1});
  for(const z of[-d+.6,-5.4,0,5.4,d-.25]){for(let k=0;k<A.length-1;k++){tube(b,MP,'#4d5a60',[A[k][0]*.975,top+A[k][1]*.96-.12,z],[A[k+1][0]*.975,top+A[k+1][1]*.96-.12,z],.18,{in:1});if(k&&k<A.length-1)tube(b,MP,'#4d5a60',[A[k][0]*.93,top+A[k][1]*.96-.75,z],[A[k+1][0]*.93,top+A[k+1][1]*.96-.75,z],.1,{in:1})}for(const e of[-1,1])b.bb(MP,'#4d5a60',e*(w-.5)-.14,e*(w-.5)+.14,B0,top+.3,z-.14,z+.14,{...ST,in:1})}
  // the front: a beam at the height of the wall, the doors one behind the other at the sides
  for(const e of[-1,1])for(let k=0;k<2;k++){const x0=e*(w-.1),x1=e*(w-3.7+k*.25);b.bb(CR,'@accent',min(x0,x1),max(x0,x1),B0+.04,top+.55,d-.1+k*.18,d-.02+k*.18,{...o,hp:160});b.bb(MP,WHITE,min(x1,x1+e*.1),max(x1,x1+e*.1),B0+.04,top+.55,d-.12+k*.18,d+.02+k*.18,TR)}
  b.bb(MP,'#4d5a60',-w,w,top+.5,top+.85,d-.2,d+.2,{...ST,hp:900});b.bb(MP,'#4d5a60',-w,w,B0-.02,B0+.03,d-.1,d+.2,TR);b.sign('HANGAR '+(s.plan==='ap_hangar2'?2:1),0,top+1.75,d+.42,6,.9,{c:'#1c2f3c',tc:'#f3efe2',e:.4});
  b.prep(q);for(const[k,sd]of[['workbench','z0'],['toolchest','z0'],['metalshelf','z0'],['workbench','x0'],['compressor','x0'],['oils','x0'],['tyrerack','x0'],['lockers','x1'],['metalshelf','x1'],['gascan','x1'],['barrel','x1'],['barrel','x1'],['crate','z0'],['boxes','z0']])F[k]&&b.along(q,F[k](r,P),{s:sd});
  for(const z of[-6,3])for(const x of[-6,6])lamp(b,x,top+1.6,z,20);
  for(const e of[-1,1])b.bb(MP,'#e8c22f',e*8-.06,e*8+.06,B0+.001,B0+.008,-d+2.4,d-.4,{...TR,lay:1});return end(b,top+rise+.8,-w-.4,w+.4,-d-.4,d+.6,0)}

export const AIRPORT={ap_terminal:terminal,ap_tower:tower,ap_hangar:s=>hangar({...s,plan:'ap_hangar'}),ap_hangar2:s=>hangar({...s,plan:'ap_hangar2'})};
export const AIRPORT_PLANS=Object.keys(AIRPORT).map(k=>[k,[k],/hangar/.test(k)?'hangars':'modernrow']);
