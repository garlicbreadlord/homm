// The big buildings of Harrow's old town: the cathedral with its two towers, the guild hall over an open market, the houses that span a lane.
// Built with the kit of castle.js; oldtown.js lists them.
import {KIT,B0} from './castle.js';
import {F} from './furniture.js';
const PI=Math.PI,H2=PI/2,{min,max,hypot,atan2,sin,cos,round,abs}=Math;
const ST='stone',WA='@wall',TI='@trim',SL='slate',RF='@roof',IRON='#1b1d1f',MP='metal_painted',WW='wood_worn',TR={sup:'trim',nocol:1,hp:60,b:0,snd:'concrete'},WL={sup:'wall',hp:420,b:0,snd:'concrete'};
const GLASS=['#3a5fa8','#a8323a','#d9a832','#2f7a56','#6a3f8a','#3a86b0'];
// parts of oldtown.js that these buildings share: handed over when it lists them
export function makeMinster({start,end,lancet,wallKit,pinnacle,pier,course,cresting,iron,house}){
const bar=(b,m,c,A,B,w,h,o={})=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=hypot(...d);return b.add('box',m,c,w,h,l,(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,{...TR,r:[-Math.asin(d[1]/l),atan2(d[0],d[2]),0],...o})};
// a tall window: stained glass between stone bars, a pointed head. P draws on the outside, the opening is w wide and h high, its foot at y
function stained(P,u,y,w,h,seed){const n=max(3,round(h/1.1)),k=w>1.7?3:2;for(let i=0;i<n;i++)for(let j=0;j<k;j++)P('plastic',GLASS[(i*5+j*3+seed)%6],u-w/2+w*(j+.5)/k,y+h*(i+.5)/n,-.18,w/k-.05,h/n-.06,.03,{g:1,snd:'glass',hp:8,nocol:0,e:.35});
  for(let j=1;j<k;j++)P(ST,TI,u-w/2+w*j/k,y+h/2,-.12,.09,h,.14);for(let i=1;i<n;i+=2)P(MP,IRON,u,y+h*i/n,-.15,w,.04,.05,{snd:'metal'});lancet(P,u,y+h,w,h,{rise:w*.9,t:.2,d:.26,rose:1})}
const rose=(P,u,y,r)=>{P('plastic','#12171a',u,y,-.02,2*r,.08,2*r,{k:'cyl',lay:1,snd:'glass'});for(let i=0;i<12;i++){const a=i*PI/6;P('plastic',GLASS[i%6],u+sin(a)*r*.62,y+cos(a)*r*.62,.04,r*.42,.05,r*.42,{k:'cyl',lay:1,snd:'glass',e:.35});P(ST,TI,u+sin(a+PI/12)*r*.56,y+cos(a+PI/12)*r*.56,.07,.12,r*.82,.12,{rz:-(a+PI/12)})}
  P(ST,TI,u,y,.1,r*.5,.12,r*.5,{k:'cyl',lay:1});P('plastic',GLASS[2],u,y,.17,r*.32,.04,r*.32,{k:'cyl',lay:1,snd:'glass',e:.4});for(let i=0;i<20;i++){const a=(i+.5)*PI/10;P(ST,TI,u+sin(a)*r*1.05,y+cos(a)*r*1.05,.08,r*.35,.36,.3,{rz:-a})}};
// a pointed arch between two piers in the open: A, B feet on the plan, y where it springs, h its rise
const ogive=(b,A,B,y,h,th=.5,o={})=>{const M=[(A[0]+B[0])/2,(A[1]+B[1])/2];for(const Q of[A,B]){const m=[Q[0]+(M[0]-Q[0])*.42,y+h*.62,Q[1]+(M[1]-Q[1])*.42];bar(b,ST,o.c||TI,[Q[0],y-.1,Q[1]],m,th,.34,o);bar(b,ST,o.c||TI,m,[M[0],y+h+.05,M[1]],th,.34,o)}};

function cathedral(s){const {deck,walls,win,gap,door,lamp}=KIT,room=KIT.room,W=11.5,n=6,z0=-30,z1=22,HA=8.4,HN=18.5,N=7,L=(z1-z0)/N,b=start(s,'Saint Alder’s Cathedral',2*W,62,2,ST),r=b.r,P=b.P,t=.7,wl=[ST,WA],zc=i=>z0+L*(i+.5),FM=['tile_checker','#ffffff'];
  const q=room(b,'nave','nave',0,-W+t,W-t,z0+t,z1-t,B0,B0+HA,[ST,'#b9b1a2'],FM);deck(b,-W+t,W-t,z0+t,z1,B0,null,FM[0],FM[1],ST,'#8a8478');b.bb(ST,'#5c574e',-W-.2,W+.2,-1.2,B0-.21,z0-.2,z1,{sup:'found',hp:1e9,snd:'concrete',b:0});
  const sw=[...Array(N).keys()].map(i=>({c:zc(i),w:2.1,v0:1.8,v1:5.8,type:'slit'}));
  walls(b,q,-W,W,z0,z1,B0,HA,t,{x0:sw,x1:sw,z0:[],z1:[]},wl,{hp:600,skip:{z1:1,z0:1}});
  const apse=[{c:0,w:3,v0:3.4,v1:12.5,type:'slit'},{c:-3.9,w:1.7,v0:3.4,v1:10.5,type:'slit'},{c:3.9,w:1.7,v0:3.4,v1:10.5,type:'slit'}];
  walls(b,{...q,ops:[]},-n,n,z0,z0+4,B0,HN,t,{z0:apse},wl,{hp:600,skip:{z1:1,x0:1,x1:1}});for(const e of[-1,1])walls(b,{...q,ops:[]},e<0?-W:n,e<0?-n:W,z0,z0+4,B0,HA,t,{z0:[{c:e*(W+n)/2,w:1.7,v0:2,v1:5.8,type:'slit'}]},wl,{hp:600,skip:{z1:1,x0:1,x1:1}});
  // the west front between the towers
  walls(b,q,-n,n,z1-t,z1+4,B0,HN,t,{z0:[]},wl,{hp:600,skip:{z1:1,x0:1,x1:1,z0:1}});const front=[{...gap(0,3.4,5)},{...gap(-4.3,1.5,3)},{...gap(4.3,1.5,3)}];b.wall([-n,z1-t/2],0,2*n,B0,HN,t,front.map(o=>({v0:0,...o,u0:o.c+n-o.w/2,u1:o.c+n+o.w/2})),wl,()=>[ST,'#b9b1a2'],{hp:600});for(const o of front)q.ops.push({s:'z1',a:o.c-o.w/2,b:o.c+o.w/2,door:1,big:1,v0:0,v1:o.v1});
  const Z=wallKit(b,0,z1,0);for(let k=0;k<4;k++)lancet((m,c,u,y,a,...e)=>Z(m,c,u,y,a+k*.32,...e),0,B0+5+k*.05,3.4+k*.5,5,{rise:3.1+k*.3,t:.26,d:.36,sill:0,c:k%2?'#7a7467':TI,...(k?{}:{rose:1})});for(const e of[-1,1])lancet(Z,e*4.3,B0+3,1.5,3,{rise:1.4,t:.24,d:.4,sill:0,rose:1});
  rose(Z,0,B0+12.6,2.5);course(b,-n,n,B0+9.2,z1,.35,.3);for(let i=0;i<9;i++)lancet(Z,-4.8+i*1.2,B0+15.9,.7,1.5,{rise:.6,t:.1,d:.16});course(b,-n,n,B0+HN-.3,z1,.45,.4);
  for(const e of[-1,1])for(const u of[2.35])b.add('box',WW,'#4a3222',1.7,4.8,.12,e*u*1.05,B0+2.4,z1-1.5,{...TR,in:1,snd:'wood',r:[0,e*1.25,0]});
  // side walls: glass, buttresses, flying arches
  for(const e of[-1,1]){const Q=wallKit(b,e*W,0,e*H2);for(let i=0;i<N;i++)stained(Q,-e*zc(i),B0+1.8,2.1,4,i+(e>0?3:0));
    const C=wallKit(b,e*n,0,e*H2);
    for(let i=0;i<N;i++){const a=z0+L*i,o=[{u0:L/2-.9,u1:L/2+.9,v0:3.4,v1:6.8,type:'slit'}];b.wall(e>0?[n-t/2,a+L]:[-n+t/2,a],e*H2,L,B0+HA,HN-HA,t,o,wl,()=>[ST,'#b9b1a2'],{hp:500});stained(C,-e*zc(i),B0+HA+3.4,1.8,3.4,i);
      // roof over the aisle
      const h=2.6,l=hypot(W-n,h)+.5;b.add('box',SL,RF,l,.16,L+.02,e*(W+n+.3)/2,B0+HA+h/2+.12,zc(i),{sup:'roof',hp:120,b:0,snd:'ceramic',mi:'plaster',ci:'#cfc8b8',r:[0,0,-e*atan2(h,W-n)]})}
    for(let i=0;i<=N;i++){const z=z0+L*i,x=e*(W+.1);if(i<N||1){b.bb(ST,'#5c574e',min(x,x+e*1.9),max(x,x+e*1.9),-1.2,B0+2.6,z-.6,z+.6,{...WL,sup:'found',hp:900});b.bb(ST,WA,min(x,x+e*1.5),max(x,x+e*1.5),B0+2.6,B0+HA+1.6,z-.5,z+.5,WL);b.bb(ST,TI,min(x,x+e*1.1),max(x,x+e*1.1),B0+HA+1.6,B0+HA+4,z-.42,z+.42,WL);pinnacle(b,x+e*.55,B0+HA+4,z,.7,4.2);
      bar(b,ST,TI,[x+e*.4,B0+HA+2.6,z],[e*(n+2.6),B0+HN-3.6,z],.4,.5);bar(b,ST,TI,[e*(n+2.6),B0+HN-3.6,z],[e*n,B0+HN-2.3,z],.4,.5)}}
    // columns, arches and shafts in the nave
    for(let i=1;i<N;i++){const z=z0+L*i,x=e*(n-.35);b.add('cyl',ST,'#a59d8d',1.5,.7,1.5,x,B0+.35,z,{...WL,hp:900,in:1});b.add('cyl',ST,'#b9b1a2',1,4.6,1,x,B0+3,z,{...WL,hp:900,in:1});b.add('cyl',ST,'#a59d8d',1.5,.5,1.5,x,B0+5.5,z,{...WL,in:1});b.add('cyl',ST,'#b9b1a2',.34,HN-6,.34,x-e*.45,B0+5.7+(HN-6)/2,z,{...TR,in:1})}
    for(let i=0;i<N;i++)ogive(b,[e*(n-.35),z0+L*i+.4],[e*(n-.35),z0+L*(i+1)-.4],B0+5.6,2.4,.7,{in:1,c:'#aaa293'});
    b.bb(ST,'#aaa293',min(e*(n-.75),e*n),max(e*(n-.75),e*n),B0+HA-.1,B0+HA+.3,z0+t,z1-t,{...TR,in:1});
    b.bb(ST,TI,min(e*W,e*(W+.3)),max(e*W,e*(W+.3)),B0+HA-.2,B0+HA+.25,z0,z1,TR);b.bb(ST,TI,min(e*n,e*(n+.35)),max(e*n,e*(n+.35)),B0+HN-.35,B0+HN+.15,z0,z1,TR)}
  // ribs of the vault
  for(let i=0;i<=N;i++){const z=min(z1-1,max(z0+1,z0+L*i));for(const e of[-1,1]){bar(b,ST,'#b9b1a2',[e*(n-.8),B0+HN-4.6,z],[e*(n*.52),B0+HN-.9,z],.36,.36,{in:1});bar(b,ST,'#b9b1a2',[e*(n*.52),B0+HN-.9,z],[0,B0+HN+.4,z],.36,.36,{in:1});if(i<N){bar(b,ST,'#b9b1a2',[e*(n-.8),B0+HN-4.6,z],[0,B0+HN+.3,z+L/2],.2,.2,{in:1});bar(b,ST,'#b9b1a2',[e*(n-.8),B0+HN-4.6,z0+L*(i+1)],[0,B0+HN+.3,z+L/2],.2,.2,{in:1})}}}
  b.roof('z',[[-n,0],[0,9.4],[n,0]],z0,z1,B0+HN,.5,.15,SL,RF,{inner:['plaster','#d8d1c0'],wall:wl,noTrim:1});for(let z=z0+1;z<z1;z+=1.3)b.bb(MP,'#2b3234',-.04,.04,B0+HN+9.5,B0+HN+10,z-.25,z+.25,{...TR,snd:'metal'});
  const A=wallKit(b,0,z0,PI);stained(A,0,B0+3.4,3,9.1,2);for(const u of[-3.9,3.9])stained(A,u,B0+3.4,1.7,7.1,4);for(const u of[-8.75,8.75])stained(A,u,B0+2,1.7,3.8,1);for(const x of[-n,n])pinnacle(b,x,B0+HN-.2,z0+.4,.8,5);
  // a needle over the crossing
  {const z=z0+L*2.5,y=B0+HN+7;b.add('cyl',ST,TI,2.4,4.6,2.4,0,y+2.3,z,{sup:'roof',hp:400,b:0,snd:'concrete'});KIT.spire(b,SL,RF,3,13,0,y+4.6,z,'ceramic');b.bb(MP,'#c8a24a',-.05,.05,y+17,y+19.4,z-.05,z+.05,{...TR,snd:'metal'});b.bb(MP,'#c8a24a',-.55,.55,y+18.3,y+18.42,z-.05,z+.05,{...TR,snd:'metal'})}
  // the two towers. The left one has stairs up to the bells
  const FH=3.5,FL=9,X=n+3.55,R=3.6,cz=z1+3.2;for(const e of[-1,1]){const x0=e*X-R,x1=e*X+R,a=z1-t,c=a+2*R+.6,top=B0+FH*FL,S={x:x0+.75,zb:c-1.05,w:1,open:1};
    if(e<0){for(let i=0;i<FL;i++){const y=B0+FH*i,hole=i?b.holeOf(S,FH):null,u=room(b,i===FL-1?'bells':'tower','hall',i,x0+.6,x1-.6,a+.6,c-.6,y,y+FH-.2,[ST,'#aaa293'],i?[WW,'#7d6145']:[ST,'#a19683']);deck(b,x0+.6,x1-.6,a+.6,c-.6,y,hole,i?WW:ST,i?'#7d6145':'#a19683',WW,'#6b5038',i?{snd:'wood'}:{});if(i<FL-1)b.liteStair(S,y,FH,[u]);if(i)b.liteRail(hole,y,[u],i===FL-1);if(i%2===0)lamp(b,e*X+1.4,y+2.6,cz,8);b.prep(u)}
      for(let i=0;i<FL;i++){const y=B0+FH*i,u=b.R.find(q=>q.n===(i===FL-1?'bells':'tower')&&q.fl===i),bl=i>=FL-2;walls(b,u,x0,x1,a,c,y,FH,.6,{z1:i?[{c:e*X,w:bl?1.9:.5,v0:.6,v1:3,type:'slit'}]:[door(e*X,1.3,2.4,{dc:undefined})],x0:[{c:cz,w:bl?1.9:.5,v0:.6,v1:3,type:'slit'}],x1:bl?[{c:cz,w:1.9,v0:.6,v1:3,type:'slit'}]:[],z0:bl?[{c:e*X,w:1.9,v0:.6,v1:3,type:'slit'}]:[]},wl,{hp:700})}
      b.add('cone','metal_brushed','#a8854a',1.7,1.7,1.7,e*X+.4,B0+FH*(FL-1)+2.6,cz,{sup:'trim',hp:260,snd:'metal'})}
    else for(let i=0;i<3;i++){const y=B0+top/3*i-(i?0:.0),h=(top-B0)/3;for(const[A2,yw,l]of[[[x0,c-.3],0,2*R],[[x1-.3,c],H2,c-a],[[x1,a+.3],PI,2*R],[[x0+.3,a],-H2,c-a]])b.wall(A2,yw,l,B0+h*i,h,.6,i===2?[{u0:l/2-.95,u1:l/2+.95,v0:h-6,v1:h-1,type:'slit'}]:[],wl,()=>[ST,'#aaa293'],{hp:700,pw:3.7})}
    deck(b,x0,x1,a,c,top,null,ST,'#8a8478',WW,'#6b5038',{sup:'roof'});
    for(const[px,pz,yw]of[[e*X,c,0],[e<0?x0:x1,cz,e*H2]]){const Q=wallKit(b,px,pz,yw);for(let i=1;i<FL;i+=2)Q(ST,TI,0,B0+FH*i-.1,.12,2*R+.3,.3,.3);if(yw===0||1){lancet(Q,0,B0+FH*3-.9,1.5,4.2,{rise:1.4,t:.18,d:.22});lancet(Q,0,B0+FH*6-.9,1.5,5.2,{rise:1.4,t:.18,d:.22})}for(const u of[-1,1])lancet(Q,u*1.35,top-1.3,1.5,4.6,{rise:1.5,t:.2,d:.26})}
    for(const px of[x0,x1])for(const pz of[c-.2,a+.4]){const ox=px===x0?-1:1;for(const[y0,y1,w]of[[-1,12,.95],[12,23,.75],[23,top+.6,.55]])b.bb(ST,y0<0?'#7a7467':WA,px-w,px+w,y0,y1,pz-w,pz+w,y0<0?{...WL,sup:'found',hp:1200}:WL);pinnacle(b,px,top+.6,pz,1,6)}
    cresting(b,x0,x1,top+.1,c);for(let k=0;k<3;k++){const w=2*R*(.92-k*.12);b.add('cyl',ST,TI,w,.4,w,e*X,top+.4+k*.4,cz-.1,{...TR,sup:'roof'})}KIT.spire(b,SL,RF,2*R*.98,17,e*X,top+1.5,cz-.1,'ceramic');b.bb(MP,'#c8a24a',e*X-.05,e*X+.05,top+17.5,top+20,cz-.15,cz-.05,{...TR,snd:'metal'})}
  // inside: pews, altar, candles, chandeliers
  b.prep(q);for(let i=0;i<13;i++)for(const x of[-2.7,2.7])b.center(q,F.pew(r,P,3.3),x,z0+L*2.4+i*1.75,PI,{force:1});b.center(q,F.altar(r,P),0,z0+5,0,{force:1});b.center(q,F.runner(r,P,1.7,30,'#7a1f22'),0,-3,0,{force:1});for(const x of[-2.6,2.6])b.center(q,F.candles(r,P),x,z0+5,0,{force:1});b.center(q,F.pulpit(r,P),4.4,z0+L*1.9,0,{force:1});b.center(q,F.cross(r,P),0,z0+2.4,0,{force:1});
  for(let i=0;i<4;i++){const z=z0+L*(1.5+i*1.5);lamp(b,0,B0+7,z,26);b.add('cyl',MP,IRON,2.2,.1,2.2,0,B0+7.4,z,{...TR,in:1,snd:'metal'});b.bb(MP,IRON,-.02,.02,B0+7.4,B0+HN,z-.02,z+.02,{...TR,in:1,snd:'metal'});for(let k=0;k<8;k++)b.add('cyl','paper','#f4e6c0',.08,.26,.08,sin(k*PI/4),B0+7.6,z+cos(k*PI/4),{...TR,in:1,e:2,snd:'paper'})}
  b.steps(0,z1,7,B0,ST,'#8d8677');b.fr=0;return end(b,B0+FH*FL+20,-W-2.2,W+2.2,z0-.4,z1+8,0)}

// ---- the guild hall: a market under arches, the hall above it, a clock tower over the middle
function guild(s){const{deck,walls,win,gap,lamp,room}=KIT,w=9.6,d=6,F1=4.6,F2=5.6,b=start(s,'Guild hall',2*w,2*d,2,ST),r=b.r,P=b.P,t=.5,wl=[ST,WA],Z=wallKit(b,0,d,0),S={x:-w+.7,zb:d-1.6,w:1.2,open:1};
  const m=room(b,'market','sales',0,-w+t,w-t,-d+t,d-t,B0,B0+F1-.2,[ST,'#aaa293'],[ST,'#8f897c']);deck(b,-w+t,w-t,-d+t,d-t,B0,null,ST,'#8f897c',WW,'#5b4028');b.bb(ST,'#5c574e',-w,w,-.9,B0-.21,-d,d,{sup:'found',hp:1e9,snd:'concrete',b:0});
  const N=5,U=i=>-w+2*w*(i+.5)/N,ar=[...Array(N).keys()].map(i=>gap(U(i),2.7,3.1));walls(b,m,-w,w,-d,d,B0,F1,t,{z1:ar,z0:[ar[1],ar[3]],x1:[gap(0,2.7,3.1)],x0:[]},wl,{hp:500});for(let i=0;i<N;i++)lancet(Z,U(i),B0+3.1,2.7,3.1,{rise:1.2,t:.26,d:.3,sill:0});
  const y=B0+F1,hole=b.holeOf(S,F1),h=room(b,'guild hall','hall',1,-w+t,w-t,-d+t,d-t,y,y+F2-.2,['wood_grain','#5a3c28'],['floor_wood','#6a4830']);deck(b,-w+t,w-t,-d+t,d-t,y,hole,'floor_wood','#6a4830',WW,'#5b4028',{snd:'wood'});b.liteStair(S,B0,F1,[m]);b.liteRail(hole,y,[h],1);
  walls(b,h,-w,w,-d,d,y,F2,t,{z1:[0,1,2,3,4].map(i=>win(U(i),1.9,1,3.7,3)),z0:[1,2,3,4].map(i=>win(U(i),1.6,1,3.4,3)),x1:[win(0,1.9,1,3.7,3)],x0:[win(0,1.9,1,3.7,3)]},wl,{hp:420});for(let i=0;i<N;i++){lancet(Z,U(i),y+3.7,1.9,2.7,{rise:1.35,t:.18,d:.2,mull:1,rose:1})}for(let i=0;i<=N;i++)pier(b,-w+.25+(2*w-.5)*i/N,d,y+F2-.3,{w:.55});course(b,-w,w,y-.15,d,.3,.24);
  const top=y+F2;b.roof('x',[[-d,0],[0,6.4],[d-.3,0]],-w,w,top,.2,.1,SL,RF,{inner:[WW,'#5b4028'],wall:wl,noTrim:1});cresting(b,-w,w,top+.1,d);for(const x of[-w+.25,w-.25])pinnacle(b,x,top+.5,d,.5,3);for(const i of[0,1,3,4]){const u=U(i);b.bb(SL,RF,u-.8,u+.8,top+.3,top+2.5,d-2.6,d-1.1,{sup:'roof',hp:80,b:0});lancet(wallKit(b,0,d-1.1,0),u,top+2,.9,1,{rise:.6,sill:0});for(const e of[-1,1])b.add('box',SL,RF,1.4,.1,1.9,u+e*.46,top+2.95,d-1.9,{...TR,r:[0,0,-e*.85]})}
  // clock tower
  const T=2.3,tz=d-T+.35,ty=top+13;for(const[A,yw]of[[[-T,tz+T-.25],0],[[T-.25,tz+T],H2],[[T,tz-T+.25],PI],[[-T+.25,tz-T],-H2]])b.wall(A,yw,2*T,top-.5,ty-top+.5,.5,[{u0:T-.6,u1:T+.6,v0:9.6,v1:12.2,type:'slit'}],wl,()=>[ST,'#aaa293'],{hp:420,pw:4.7});for(const x of[-T,T])for(const z of[tz-T,tz+T]){b.bb(ST,TI,x-.32,x+.32,top-.4,ty+.4,z-.32,z+.32,WL);pinnacle(b,x,ty+.4,z,.6,3)}
  for(const yw of[0,H2,PI,-H2]){const Q=wallKit(b,sin(yw)*T,tz+cos(yw)*T,yw),c=top+6.9;Q(ST,TI,0,c,.08,3.5,.18,3.5,{k:'cyl',lay:1});Q('plastic','#f1e8d0',0,c,.19,3,.06,3,{k:'cyl',lay:1,e:.5,snd:'glass'});for(let k=0;k<12;k++)Q(MP,IRON,sin(k*PI/6)*1.28,c+cos(k*PI/6)*1.28,.25,.09,.3,.03,{rz:-k*PI/6,snd:'metal'});Q(MP,IRON,.32,c+.28,.27,.12,.95,.03,{rz:-.85,snd:'metal'});Q(MP,IRON,-.5,c+.35,.29,.08,1.35,.03,{rz:.96,snd:'metal'});Q(ST,TI,0,top+9,.12,2*T+.3,.25,.3);lancet(Q,0,top-.5+12.2,1.2,2.6,{rise:1,t:.16,d:.22})}
  b.add('cyl',ST,TI,2*T,.4,2*T,0,ty+.2,tz,{...TR,sup:'roof'});KIT.spire(b,SL,RF,2*T+.5,10,0,ty+.4,tz,'ceramic');b.bb(MP,'#c8a24a',-.05,.05,ty+9.8,ty+12,tz-.05,tz+.05,{...TR,snd:'metal'});
  b.prep(m);b.prep(h);for(const[x,z]of[[-2.6,-1.8],[2.2,-1.8],[2.2,1.6],[6.4,-1.8],[6.4,1.6]])b.center(m,x>5?F.flowers(r,P):F.table(r,P),x,z,0,{m:0});for(const k of['baskets','crate','barrel','boxes','flowers','till','crate','baskets'])b.along(m,F[k](r,P),{});for(const x of[-4,4])lamp(b,x,B0+3.8,0,14);
  b.center(h,F.table(r,P,5,1.2),1.6,.6,0);for(let i=0;i<4;i++)for(const e of[-1,1])b.center(h,F.chair(r,P),-.3+i*1.25,.6+e*1.05,e<0?0:PI,{m:-.1});for(const k of['fireplace','bookshelf','bookshelf','picture','picture','picture','flagstand','cabinet','plant','clock'])b.along(h,F[k](r,P),k==='fireplace'?{s:'x1'}:{});for(const x of[-3,1.6,6])lamp(b,x,y+4.4,0,16);
  return end(b,ty+12,-w-.3,w+.3,-d-.2,d+1,0)}

// ---- a house over the lane: two feet with rooms in them and three floors across. The lane runs through along z
function spanning(s){const{deck,walls,win,door,lamp,room}=KIT,g=3.1,w=6.6,d=4.4,F0=4.3,F1=3.2,n=2,b=start(s,'Gate house',2*w,2*d,3,ST),r=b.r,P=b.P,t=.4,wl=[ST,WA],S={x:-w+t+.12,zb:d-t-.2,w:1,open:1};
  for(const e of[-1,1]){const x0=e<0?-w:g,x1=e<0?-g:w,q=room(b,e<0?'stairs':'watch room',e<0?'hall':'study',0,x0+t,x1-t,-d+t,d-t,B0,B0+F0-.2,[ST,'#aaa293'],[ST,'#8f897c']);deck(b,x0+t,x1-t,-d+t,d-t,B0,null,ST,'#8f897c',WW,'#5b4028');b.bb(ST,'#5c574e',x0,x1,-.9,B0-.21,-d,d,{sup:'found',hp:1e9,snd:'concrete',b:0});walls(b,q,x0,x1,-d,d,B0,F0,t,{[e<0?'x1':'x0']:[door(e<0?-2.6:0,1,2.1,{dc:undefined})],z1:[win(e*(w+g)/2,.8,1.3,2.5)],z0:[win(e*(w+g)/2,.8,1.3,2.5)]},wl,{hp:420});if(e<0)b.liteStair(S,B0,F0,[q]);b.prep(q);if(e>0)for(const k of['desk','chair','cabinet','picture'])b.along(q,F[k](r,P),{});b.lightOf(q)}
  for(let i=0;i<n;i++){const y=B0+F0+F1*i,S2={x:-w+t+.12,zb:d-t-.2,w:1,open:1},hole=b.holeOf(S2,i?F1:F0),q=room(b,i?'library':'long room',i?'study':'living',i+1,-w+t,w-t,-d+t,d-t,y,y+F1-.2,['wood_grain','#6a4a34'],['floor_wood','#7a5438']);deck(b,-w+t,w-t,-d+t,d-t,y,hole,'floor_wood','#7a5438',WW,'#5b4028',{snd:'wood'});const o=[-4.6,-1.6,1.6,4.6].map(u=>win(u,1.1,.8,2.1,2));walls(b,q,-w,w,-d,d,y,F1,t,{z1:o,z0:o.slice(1),x0:[],x1:[]},wl,{hp:360});if(i<n-1)b.liteStair(S2,y,F1,[q]);b.liteRail(hole,y,[q],i===n-1);b.prep(q);for(const k of i?['bookshelf','bookshelf','bookshelf','armchair','bookshelf','desk','chair']:['sofa','fireplace','bookshelf','armchair','picture','picture'])b.along(q,F[k](r,P),{});b.center(q,F.rug(r,P,2.6,1.8),1.6,0,0,{force:1});b.lightOf(q);
    for(const f of[0,PI]){const Q=wallKit(b,0,f?-d:d,f);for(const u of(f?[-1.6,1.6,4.6]:[-4.6,-1.6,1.6,4.6]))lancet(Q,f?-u:u,y+2.1,1.1,1.3,{rise:.8,mull:1});Q(ST,TI,0,y-.02,.08,2*w+.1,.22,.2)}}
  const top=B0+F0+F1*n;for(const f of[0,PI]){const Q=wallKit(b,0,f?-d:d,f);for(let k=0;k<2;k++)lancet((m,c,u,y,a,...e)=>Q(m,c,u,y,a+k*.2,...e),0,B0+2.5,2*g-.1+k*.4,2.5,{rise:1.75,t:.3,d:.3,sill:0});}
  for(const z of[-d+.6,0,d-.6])ogive(b,[-g,z],[g,z],B0+2.6,1.5,.3,{c:'#8a8478'});
  for(const x of[-w+.2,w-.2,-g-.1,g+.1])for(const f of[1,-1])pier(b,x,f*d,x*x>30?top-.2:B0+F0+.4,{w:.5,s:f});
  b.roof('x',[[-d,0],[0,5],[d,0]],-w,w,top,.2,.1,SL,RF,{inner:['plaster','#cfc8b8'],wall:wl,noTrim:1});for(const f of[1,-1]){b.bb(ST,TI,-w,w,top-.1,top+.2,f>0?d-.05:-d-.25,f>0?d+.25:-d+.05,TR);for(const x of[-w+.2,w-.2])pinnacle(b,x,top,f*d,.4,2.4)}
  for(const x of[-2,2]){b.add('cyl',ST,TI,1.5,.6,1.5,x,top+4.6,0,{...TR,sup:'roof'})}b.add('cyl',ST,TI,1.7,2.4,1.7,0,top+5.6,0,{sup:'roof',hp:200,b:0,snd:'concrete'});KIT.spire(b,SL,RF,2.1,4,0,top+6.8,0,'ceramic');lamp(b,0,B0+3.4,0,12);
  return end(b,top+11,-w-.1,w+.1,-d-.6,d+.6,-w+1)}
return{ot_minster:cathedral,ot_guild:guild,ot_span:spanning}}
