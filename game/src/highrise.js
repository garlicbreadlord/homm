// The tall houses of Harrow: apartment houses, office towers, lofts. A ground floor with shops round a lobby, then open floors one above the
// other round a stair and a lift. Every floor and every roof can be reached; three or so are furnished, the rest stand empty, so that thirty floors
// cost about as many pieces as two of the walk-ups in urban.js. The walls are made of long parts: a band of wall and a strip of glass to a floor,
// with piers in front of the glass where the windows end.
//   HR              the kinds: W, D size, n floors, sty how the walls are made, set [floor, metres] where it steps back from the street
//   highrise(s)     builds one
import {mk} from './buildings.js';
import {F,q_,place} from './furniture.js';
import {offices,unfinished} from './foyer.js';
const PI=Math.PI,T=.24,TR={sup:'trim',nocol:1,hp:40,b:0},FH=3.5,B0=.14,{min,max,ceil,round,floor}=Math;

export const HR={
 hr_walk:{W:12,D:17,n:8,sty:'punch',m:'brick',win:1.15,pier:1.15,party:1,shops:['deli'],sign:['CORNER GROCER'],top:'tank',band:'#cfc6b4'},
 hr_narrow:{W:10,D:17,n:11,sty:'punch',m:'brick',win:1.3,pier:.9,party:1,shops:['noodle'],sign:['GOLDEN BOWL'],top:'tank',band:'#d8cfba'},
 hr_sliver:{W:8,D:15,n:13,sty:'punch',m:'stone',win:1.7,pier:.6,party:1,shops:[],sign:[],name:'NO. 9',top:'mech',band:'#e4dccb'},
 hr_loft:{W:14,D:18,n:9,sty:'punch',m:'stone',win:2.5,pier:.42,party:1,shops:['records'],sign:['CANAL RECORDS'],top:'tank',band:'#e8e2d2',proud:1},
 hr_apt:{W:18,D:18,n:15,sty:'punch',m:'brick',win:1.5,pier:1.3,shops:['pizza','tools'],sign:['SLICE HOUSE','HARROW TOOLS'],name:'THE BELVEDERE',top:'tank',band:'#d8cfba',set:[[11,1.7]]},
 hr_pre:{W:20,D:18,n:19,sty:'punch',m:'brick',win:1.35,pier:1.1,shops:['clothes','deli'],sign:['MAISON VERA','DELICATESSEN'],name:'THE LANGLEY',top:'tank',band:'#e0d6c2',set:[[12,1.5],[16,1.5]]},
 hr_proj:{W:24,D:16,n:13,sty:'punch',m:'brick',win:1.6,pier:1.7,shops:['pawn','pizza'],sign:['PAWN AND LOAN','RIVER PIZZA'],name:'HARROW HOUSES',top:'mech'},
 hr_conc:{W:20,D:18,n:17,sty:'ribbon',m:'concrete',win:4.6,pier:.5,shops:['tools','noodle'],sign:['HOUSEWARES','NOODLE BAR'],name:'ALDER PLAZA',top:'mech',glass:'#6d8088'},
 hr_white:{W:20,D:18,n:22,sty:'ribbon',m:'stucco',c:'#dedcd2',win:3,pier:.3,shops:['clothes','records'],sign:['LORRAINE','SOUND SHOP'],name:'MARKET TOWER',top:'mech',glass:'#6f8b98',set:[[5,1.6]]},
 hr_deco:{W:22,D:20,n:29,sty:'punch',m:'stone',win:1.5,pier:.7,shops:['clothes','pawn'],sign:['FINE TAILORING','JEWELERS'],name:'HARROW BUILDING',top:'spire',band:'#e8e2d2',proud:2,set:[[13,1.6],[20,1.5],[25,1.5]]},
 hr_bronze:{W:18,D:18,n:25,sty:'glass',m:'metal_painted',c:'#4a3626',win:1.7,shops:['clothes','deli'],sign:['VERA','ESPRESSO'],name:'FIRST NATIONAL',top:'mech',glass:'#7a6a54',sp:'#3a2c20',roof:'FIRST NATIONAL'},
 hr_glass:{W:22,D:20,n:29,sty:'glass',m:'metal_painted',c:'#7e8a90',win:1.8,shops:['clothes','records'],sign:['ATELIER','GALLERY'],name:'ONE MARKET',top:'mast',glass:'#6f95a8',sp:'#2f4450',roof:'ONE MARKET',set:[[24,1.6]]}
};

export function makeHighrise({shop,dressShop,tubes,WALLS}){return function highrise(s){
  const o=HR[s.plan],r=s.rng,w=o.W/2,d=o.D/2,n=o.n,small=o.W<16,wc=o.c||'@wall',cap=o.band||'#c4c0b4',st={b:B0,m:o.m==='metal_painted'?'granite':o.m,c:o.m==='metal_painted'?'#4c5052':wc,t:'#cfc6b4',d:'#23282a',win:'case',wgap:.55,plain:1};
  const b=mk({...s,type:'urban'},'store',o.name||o.sign[0],st);b.lite={sash:'#2a2f32',glass:o.glass||'#8fa6b4',lintel:0,plain:1};b.w=o.W;b.d=o.D;b.floors=n;b.block=[];
  // the way up: stairs on one side of the lobby, the lift on the other, both at the back
  const LW=small?4.5:6.4,lx=small?-w:-LW/2,sx=lx+(small?T+.04:.12),S={x:sx,zb:-d+5.6,w:1.2,open:1},l0=lx+LW-2.15,l1=lx+LW-.08,lz=-d+2.5,top=B0+FH*n;
  const solo=!o.shops.length,rooms=[{n:'lobby',k:'lobby',r:solo?[-w,w,-d,d]:[lx,lx+LW,-d,d],fm:['marble','#d8d0c0'],wm:['plaster','#d2cbb8']}],doors=[],ext=[{s:'z1',n:'lobby',at:lx+LW/2,w:1.9,h:2.4,glass:1,dc:'#23282a'},{s:'z0',n:'lobby',at:(sx+1.2+l0)/2,w:.84,h:2.1,dc:'#5a6468',dm:'metal_painted'}],SH=[];
  if(!solo)o.shops.forEach((k,i)=>{const a=small?lx+LW:i?LW/2:-w,c=small||i?w:-LW/2,z=-d+4.6,N='shop'+(i||''),K='back room'+(i||'');SH.push([k,N,a,c,o.sign[i]]);rooms.push({n:N,k:'sales',r:[a,c,z,d],wm:WALLS[k],fm:[['floor_wood','#a07850'],['tile_white','#d0ccc0'],['tile_checker','#fff']][floor(r()*3)]},{n:K,k:small?'back':'office',r:[a,c,-d,z],wm:['plaster','#cfcabc'],fm:['concrete','#a4a29a']});
    doors.push({a:N,b:K,at:i||small?c-1.6:a+1.6},{a:'lobby',b:N,at:d-3.2});ext.push({s:'z1',n:N,at:(a+c)/2,w:1.5,h:2.3,glass:1,dc:'#23282a'})});
  if(o.party)for(const k of['x0','x1'])b.block.push({s:k,fl:0,a:-99,b:99});if(o.party)b.block.push({s:'z0',fl:0,a:-99,b:99});
  b.volume({x0:-w,x1:w,z0:-d,z1:d,b:B0,F:FH,floors:[{rooms,doors,ext,stair:S}],win:{w:2.4,h:2.3,s:.5,c:1,r:1},noCorner:1,noCeil:1});b.floors=n;
  for(const q of b.R){if(q.k==='sales'){const h=SH.find(e=>e[1]===q.n);shop[h[0]](b,q);dressShop(b,q,h[0]);tubes(b,q)}else if(q.k==='back'||q.k==='office'){b.prep(q);for(const f of['metalshelf','boxes','crate','boxes'])b.along(q,F[f](r,b.P),{});tubes(b,q)}
    else{b.prep(q);q.occ.push([l0-.1,l1+.1,-d,lz+1.3,9],[sx,sx+1.3,-d,S.zb+1,9]);for(const[f,e,...a]of[['mailboxes',{s:'x0'}],['picture',{s:'x1'},1.1,.75],['sofa',{s:'x1'},1.7],['armchair',{s:'x1'}],['plant',{corner:1}],['plant',{corner:1}],['board',{s:'x0'}]])b.along(q,F[f](f==='mailboxes'||f==='board'?q_:r,b.P,...a),e);b.center(q,F.runner(q_,b.P,1.6,3.2,'#5a2a26'),lx+LW/2,d-2.4,0,{force:1});b.panels(q,1.2,'marble','#8e9490','#a98c54');for(const z of[-2.5,2.6])b.lightOf(q)}}

  // ---- the walls. A side: what runs along it, where it stands, which way it looks
  const sides=([x0,x1,z0,z1])=>[['z1',x0,x1,z1,1],['z0',x0,x1,z0,-1],['x1',z0+T,z1-T,x1,1],['x0',z0+T,z1-T,x0,-1]];
  const box=(sd,m,c,a0,a1,y0,y1,n0,n1,e)=>{const[k,,,at,g]=sd,p=g>0?at+n0:at-n1,q=g>0?at+n1:at-n0;return k[0]==='z'?b.bb(m,c,a0,a1,y0,y1,p,q,e):b.bb(m,c,p,q,y0,y1,a0,a1,e)}; // n0..n1: outwards from the face
  const WL={sup:'wall',hp:170,b:0},GL={g:1,snd:'glass',hp:9,b:0,sup:'trim'},cuts=(a0,a1,L)=>{const k=max(1,ceil((a1-a0)/L-.05));return Array.from({length:k},(_,i)=>[a0+(a1-a0)*i/k,a0+(a1-a0)*(i+1)/k])};
  const glass=o.glass||'#8fa6b4',wallSide=(sd,y,R,top)=>{const[k,a0,a1]=sd;
    if(o.party&&k[0]==='x'){for(const[a,c]of cuts(a0,a1,6))box(sd,o.m,wc,a,c,y,y+FH,-T,0,WL);return}
    if(o.sty==='glass'){for(const[a,c]of cuts(a0,a1,7.4)){box(sd,'metal_painted',o.sp,a,c,y-.32,y+.42,-.16,-.04,{...WL,hp:90,snd:'metal'});box(sd,'plastic',glass,a,c,y+.42,y+FH-.32,-.13,-.09,GL)}return}
    const lo=o.sty==='ribbon'?1.05:.82,hi=o.sty==='ribbon'?.35:.62;
    for(const[a,c]of cuts(a0,a1,7.4)){box(sd,o.m,wc,a,c,y,y+lo,-T,0,WL);box(sd,o.m,wc,a,c,y+FH-hi,y+FH,-T,0,WL);box(sd,'plastic',glass,a,c,y+lo,y+FH-hi,-.17,-.14,GL);if(o.sty==='punch')box(sd,'metal_painted','#3a3f42',a,c,y+(lo+FH-hi)/2-.03,y+(lo+FH-hi)/2+.03,-.15,-.11,{...TR,hp:12})}
    const k2=max(1,round((a1-a0-o.pier)/(o.win+o.pier))),step=(a1-a0-o.pier)/k2;for(let i=0;i<=k2;i++){const a=a0+step*i;box(sd,o.m,wc,a,a+o.pier,y+lo,y+FH-hi,-T,0,{...WL,hp:130})}};
  // long upright lines over several floors: ribs on stone, bars on glass
  const ribs=(R,y0,y1)=>{if(!o.proud&&o.sty!=='glass')return;for(const sd of sides(R)){const[k,a0,a1]=sd;if(o.party&&k[0]==='x')continue;const g=o.sty==='glass',pw=g?.1:o.pier,k2=max(1,round((a1-a0-(g?0:o.pier))/(o.win+(g?0:o.pier)))),step=(a1-a0-pw)/k2,E=o.proud>1?2:1;for(let y=y0;y<y1-.1;y+=FH*4)for(let i=0;i<=k2;i+=E){const a=a0+step*i+(g?0:pw*.2);box(sd,g?o.m:o.m,g?wc:wc,a,a+(g?pw:pw*.6),y,min(y1,y+FH*4),0,g?.13:.16,{...TR,hp:70})}}};
  const course=(R,y,h,p,e={})=>{for(const sd of sides(R)){if(o.party&&sd[0][0]==='x')continue;const x=sd[0][0]==='z'?p:-T;for(const[a,c]of cuts(sd[1]-x,sd[2]+x,9))box(sd,'stone',cap,a,c,y,y+h,-.01,p,{...TR,hp:70,...e})}};

  // ---- floor upon floor
  let R=[-w,w,-d,d],y1=B0+FH;const hole=b.holeOf(S,FH),starts=[y1];
  for(let i=1;i<n;i++){const y=B0+FH*i,cut=(o.set||[]).find(e=>e[0]===i);
    if(cut){const I=cut[1],Q=[R[0]+I,R[1]-I,R[2],R[3]-I],yy=y+.03,K={sup:'roof',in:0,hp:120},t=(a,c,e,f)=>b.flat('roof_asphalt','#8a8880','ceiling','#dcd8ce',a,c,e,f,yy,.2,K);ribs(R,y1,y);
      t(R[0]+T,R[1]-T,Q[3],R[3]-T);t(R[0]+T,Q[0],R[2]+T,Q[3]);t(Q[1],R[1]-T,R[2]+T,Q[3]);
      for(const sd of sides(R)){for(const[a,c]of cuts(sd[1],sd[2],7.4))box(sd,o.m,wc,a,c,y,y+.95,-T,0,WL);}course(R,y+.95,.1,.06);course(R,y-.35,.35,.16);R=Q;y1=y}
    const big=(R[1]-R[0])*(d*2),q={n:'floor '+(i+1),k:'office',fl:i,x0:R[0]+T,x1:R[1]-T,z0:-d+T,z1:R[3]-T,y0:y,y1:y+FH-.24,occ:[],ops:[],e:{x0:1,x1:1,z0:1,z1:1},i:b.R.length,wm:['plaster','#d8d6cc'],fm:['carpet','#8a8f94']};b.R.push(q);
    const full=i===1||i===2&&!small||i===n-1,home=o.m==='brick'||o.party,fm=full?home?['floor_wood','#b08a60']:['carpet','#8a8f94']:['concrete','#a4a29a'];
    b.slab(q.x0,q.x1,q.z0,q.z1,hole,(a,c,e,f)=>b.flat(...fm,'ceiling_tile','#e8e4da',a,c,e,f,y,.24,{in:0})); // seen from the street through the panes: without floors one would look at the sky
    for(const sd of sides(R)){
      if(cut&&sd[0]==='z1'){const m=0,e=.8;wallSide(['z1',R[0],m-e,R[3],1],y,R);wallSide(['z1',m+e,R[1],R[3],1],y,R);b.wall([m-e,R[3]-T/2],0,2*e,y,FH,T,[{type:'door',u0:.32,u1:1.28,v0:0,v1:2.1,dc:'#3a4448',dm:'metal_painted',glass:1}],[st.m,st.c],()=>['plaster','#d8d6cc']);continue}
      wallSide(sd,y,R)}
    b.liteStair(S,y-0,FH,[q]);b.liteRail(hole,y,[q],1);
    b.bb('plaster','#c4c2b8',l0,l1,y,y+FH-.24,-d+T,lz,{in:0,sup:'wall',hp:400,b:0});
    for(const u of small?[]:[-1,1])b.bb('plaster','#cfcbc0',u*w*.42-.28,u*w*.42+.28,y,y+FH-.24,.2,.76,{in:1,sup:'wall',hp:700,b:0});
    q.occ.push([l0-.1,l1+.1,-d,lz+1.4,9]);
    if(full){b.prep(q);if(home){for(const[f,e,...a]of[['bed',{s:'x1'},1.5],['night',{}],['wardrobe',{s:'x1'}],['tv',{s:'x0'}],['fridge',{s:'z0'}],['bookshelf',{}],['sofa',{s:'x0'},1.8],['armchair',{}],['picture',{},.9,.6],['floorlamp',{corner:1}],['plant',{corner:1}]])if(F[f])b.along(q,F[f](r,b.P,...a),e);b.seek(q,F.round(r,b.P,.9),0,{m:.5});b.center(q,F.rug(r,b.P,2.6,1.8),0,d*.45,0,{force:1})}else offices(b,q);b.lightOf(q,home?0:1)}
    else if(i%4===3){unfinished(b,q);b.lightOf(q,1)}else b.lights.push({p:[sx+2,y+2.7,S.zb+.4],c:'#f0f0e8',i:9,r:8});
    if(o.sty!=='glass'&&(i===1||i%6===0&&!o.proud))course(R,y-.12,.24,i===1?.2:.07)}
  ribs(R,y1,top);
  // the lift: doors on every floor. Pressing the button takes one from the street to the roof, and from anywhere else down
  const lift=(y,to,label,z=lz,x=(l0+l1)/2)=>{for(const k of[0,1])b.bb('stainless','#b4b8ba',x-.62+k*.63,x-.01+k*.63,y+.01,y+2.12,z,z+.03,{in:z===lz?1:0,nocol:1,sup:'trim',hp:80,snd:'metal'});b.bb('plastic','#e8d8a0',x+.76,x+.84,y+1.1,y+1.24,z,z+.03,{in:z===lz?1:0,nocol:1,sup:'trim',hp:8,e:1.6});b.use.push({p:[x,y+1.15,z+.12],r:.9,t:'lift',label,to})};
  b.bb('plaster','#c4c2b8',l0,l1,B0,B0+FH-.24,-d+T,lz,{in:1,sup:'wall',hp:400,b:0});
  const street=[(l0+l1)/2,B0+.02,lz+.9],hx=S.x+S.w+1.35+.9,hz=S.zb-.6,roof=[hx,top+.1,hz];lift(B0,roof,'Elevator to the roof');for(let i=1;i<n;i++)lift(B0+FH*i,street,'Elevator down');

  // ---- the roof
  b.deck(R[0],R[1],R[2],R[3],top,hole,1.05,{m:[o.m==='metal_painted'?'metal_painted':o.m,wc],cop:cap});b.hut(S,FH,top+.06);
  {const x=S.x+S.w/2+.5,z=S.zb+.1;for(const k of[0,1])b.bb('stainless','#b4b8ba',x-.62+k*.63,x-.01+k*.63,top+.07,top+2.15,z,z+.03,{nocol:1,sup:'trim',hp:80,snd:'metal'});b.use.push({p:[x,top+1.2,z+.14],r:.9,t:'lift',label:'Elevator down',to:street})}
  if(o.sty!=='glass'){course(R,top-.5,.5,.3);course(R,top+1.05,.12,.12)}
  const Y=top+.06,RF={sup:'roof',hp:220},rw=(R[1]-R[0])/2;
  if(o.top==='tank'){b.tank(R[1]-2.2,Y,R[2]+3.4);b.vents(R[0]+1.2,R[1]-1.5,1.5,R[3]-1.6,Y,small?2:4)}
  else{const X0=small?0:2.6,X1=rw-1,Z0=-1.5,Z1=min(4.2,R[3]-2.2),h=o.top==='mast'?4.6:3.1;for(const[a,c]of[[X0,X1]]){b.bb('metal_painted','#8b9092',a,c,Y,Y+h,Z0,Z1,RF);for(let i=1;i<5;i++)b.bb('metal_painted','#5c6264',a-.04,c+.04,Y+h*i/5,Y+h*i/5+.12,Z0-.04,Z1+.04,TR)}b.vents(R[0]+1.2,small?R[1]-1.2:1.8,1.5,R[3]-1.6,Y,small?2:3);b.h=max(b.h,Y+h);
    if(o.top==='mast'){for(let i=0;i<5;i++)b.add('cyl','metal_painted',i%2?'#e8e4da':'#b8342a',.4-i*.06,3.4,.4-i*.06,(X0+X1)/2,Y+h+1.7+i*3.4,1,{sup:'roof',hp:200,snd:'metal',nocol:1});b.add('sph','plastic','#ff3a2a',.4,.4,.4,(X0+X1)/2,Y+h+17.2,1,{...TR,e:3,snd:'glass'});b.h=Y+h+17.4}}
  if(o.top==='spire'){const x=2.2+(rw-3)/2,z=1.2;let y=Y,a=(rw-2.4)/2+.6;for(const[k,h]of[[1,4.6],[.78,3.6],[.55,3]]){const e=a*k;b.bb('stone',wc,x-e,x+e,y,y+h,z-e,z+e,{...RF,hp:500});b.bb('stone',cap,x-e-.12,x+e+.12,y+h-.3,y+h,z-e-.12,z+e+.12,TR);for(const u of[-.45,0,.45])for(const g of[-1,1]){b.bb('metal_painted','#33404a',x+u*e-.18,x+u*e+.18,y+.5,y+h-.6,g>0?z+e:z-e-.03,g>0?z+e+.03:z-e,TR);b.bb('metal_painted','#33404a',g>0?x+e:x-e-.03,g>0?x+e+.03:x-e,y+.5,y+h-.6,z+u*e-.18,z+u*e+.18,TR)}y+=h}
    b.add('cone','metal_brushed','#9aa8a4',1.9,5,1.9,x,y+2.5,z,{...RF,nocol:1});b.add('cyl','metal_brushed','#b4b8b4',.16,7,.16,x,y+7.6,z,{...RF,nocol:1});b.h=y+11.2}
  if(o.roof){const L=min(2*rw-2,o.roof.length*1.05),y=top+1.1;for(let x=-L/2;x<=L/2+.01;x+=L/4)b.bb('metal_painted','#3a3e40',x-.06,x+.06,y,y+2.3,R[3]-.35,R[3]-.23,{sup:'roof',hp:80});b.sign(o.roof,0,y+1.45,R[3]-.12,L,1.5,{c:'#20262a',tc:'#ffe2a0',e:.9})}

  // ---- what one sees from the pavement
  const P=(m,k,x0,x1,y0,y1,dp,e={})=>b.bb(m,k,x0,x1,y0,y1,d+.001,d+dp,{...TR,...e});
  for(const[k,,a,c,t]of SH){const A=a<-w+.1?a+.1:a+.15,C=c>w-.1?c-.1:c-.15;P('metal_painted','@accent',A,C,B0+2.86,B0+3.42,.14);b.sign(t,(a+c)/2,B0+3.14,d+.18,min(C-A-.4,t.length*.36+.6),.44,{c:'@accent',tc:'#fdf6e4',e:.35});if(r()<.75)b.awning(A,C,B0+2.36,d+.14,['@accent',r()<.5?'#f0e8d6':'@accent']);b.steps((a+c)/2,d,2.4,B0)}
  {const x=lx+LW/2;b.canopy(x,B0+2.62,d,small?2.4:3.6,1.35,o.sty==='punch'?'#24382c':'#2a2f32');if(o.name)b.sign(o.name,x,B0+2.98,d+1.38,min(small?2.3:3.5,o.name.length*.26+.3),.28,{c:'#2a2622',tc:'#f0dca8',e:.5});b.steps(x,d,2.4,B0);b.porchLight(x-1.3,B0+2.1,d)}
  b.bb('stone','#9a9488',-w,w,-.4,B0-.02,d,d+.05,{sup:'found',hp:1e9});b.bb('concrete','#a8a49a',lx+1,lx+LW-1,-.4,B0-.02,-d-.8,-d,{sup:'found',hp:1e9,snd:'concrete'});
  b.grow(-w-.05,w+.05,-d-.95,d+1.4);b.front=lx+LW/2;for(const p of b.pieces)if(p.in&&p.p[1]-p.s[1]/2>B0+FH*1.5)p.hi=1;b.solid=o.set?B0+FH*o.set[0][0]:top;return b.done()}}

export const HR_PLANS=Object.keys(HR).map(k=>[k,['highrise',k],HR[k].m==='brick'?'brickc':HR[k].m==='stucco'?'stuccoc':'limestone']);
