// Port Merrow: a harbor town on the open sea. In the east a container port with a cargo ship under its cranes, warehouses and lanes between
// stacked containers; in the west a fishing town that climbs a hill, piers with boats, a headland with a lighthouse. 900 m across.
// Two ways to fight: long shots over the water and from the cranes, corners everywhere between the containers.
const {min,max,abs,hypot,sin,cos,floor,PI,exp}=Math;
const TOP=2.02,TZ=140,PZ=200; // the quay above the water, the town's quay and the port's
// the shore from west to east, land to the north. 1: a wall, 0: beach or rocks
const SHORE=[[-3000,172,0],[-460,172,0],[-396,176,0],[-344,196,0],[-326,238,0],[-300,268,0],[-262,276,0],[-250,290,1],[-120,290,1],[-120,278,1],[-236,278,0],[-240,232,0],[-216,176,0],[-196,TZ,1],[24,TZ,1],[24,PZ,1],[344,PZ,1],[344,176,0],[392,166,0],[460,176,0],[3000,176,0]];
const inBox=(x,z,a,b,c,d)=>x>a&&x<b&&z>c&&z<d;
const PORT=(x,z,m=0)=>inBox(x,z,72-m,346+m,56-m,PZ+m)||inBox(x,z,24-m,73+m,122-m,PZ+m),QUAY=(x,z)=>inBox(x,z,-200,26,TZ-24,TZ+1),HEAD=(x,z)=>x<-206&&z>150; // concrete ground, the promenade, the headland
const near=(x,z)=>{let b=1e9,h=1e9,c=0;for(let i=1;i<SHORE.length;i++){const a=SHORE[i-1],q=SHORE[i],vx=q[0]-a[0],vz=q[1]-a[1],t=max(0,min(1,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz))),d=hypot(x-a[0]-vx*t,z-a[1]-vz*t);b=min(b,d);if(a[2]&&q[2])h=min(h,d);if((a[0]>x)!==(q[0]>x)&&z>a[1]+(x-a[0])*(q[1]-a[1])/(q[0]-a[0]))c^=1}return[c?-b:b,h]};
let hardAt=null; // how far the next quay wall is; filled together with the shore
export const harbor={
  id:'harbor',name:'Port Merrow',about:'A container port and a fishing town: cranes to climb, a cargo ship, piers, open sea',size:900,start:'main',spawn:{x:-70,z:123,yaw:PI-.5},
  exact:1,noJetties:1,noReeds:1,sea:1, // sea: what bites here is not from a lake
  match:{x:10,z:20,r:360,high:260},
  rifts:[['Church arch',-118,16],['Crane arch',305,158],['Moor arch',-250,-250],['Lighthouse arch',-262,210],['Farm arch',230,-190]],
  homes:[[/^row\//,170,'The narrow house'],[/farm_classic/,260,'The old farmhouse'],[/cottage|cot_|cape/,300,'The cottage on the hill']],
  wild:1, // horses on the moor, see horses.js
  todo:['favor','home','hunt','horse','paper','realm','dinner','six','thief','company','cell','wall','fish','walter'],
  kinds:{main:{w:10,walk:[0,3],mark:'double',kerb:1},dock:{w:9,mark:'edge'},hill:{w:6.6,walk:[.1,1.9],mark:'none',kerb:1},lane:{w:5.6,mark:'none'},road:{w:7.2,mark:'dash'}},
  lampEvery:{main:30,dock:42,hill:44,lane:95,road:90},
  roads(road,byId){
    road('main','FRONT ST','main',[[-450,66],[-370,84],[-290,100],[-210,110],[-110,111],[0,110],[52,98],[92,66],[140,40],[230,30],[330,26],[450,10]]);byId.main.built=[-215,70];
    road('hill','CHAPEL HILL','hill',[[34,102],[28,60],[22,10],[4,-36],[-40,-74],[-84,-52],[-120,-14],[-148,30],[-154,70],[-150,111]],{a:'main',b:'main'});
    road('rope','ROPEWALK','hill',[[-154,66],[-100,62],[-36,58],[28,56]],{a:'hill',b:'hill'});
    road('gull','GULL LN','hill',[[-128,-4],[-76,8],[-24,10],[21,4]],{a:'hill',b:'hill'});
    road('moor','MOOR RD','road',[[-40,-74],[-44,-130],[-30,-200],[24,-262],[70,-340],[84,-450]],{a:'hill'});
    road('west','WEST MOOR','lane',[[-30,-200],[-120,-214],[-220,-186],[-300,-110],[-330,-20],[-318,94]],{a:'moor',b:'main'});
    road('east','ORCHARD LN','lane',[[24,-262],[120,-232],[214,-170],[262,-80],[270,28]],{a:'moor',b:'main'});
    road('light','LIGHTHOUSE RD','lane',[[-262,104],[-272,150],[-294,190],[-286,226]],{a:'main'});
    road('quay','QUAY RD','dock',[[92,66],[88,110],[92,150],[120,172],[210,172],[306,172],[332,150],[336,100],[330,26]],{a:'main',b:'main'});
    road('freight','FREIGHT RD','dock',[[88,106],[150,104],[240,104],[336,104]],{a:'quay',b:'quay'})},
  lake:{x:20,z:420,rx:900,rz:240,y:0,name:'Merrow Sound',at:[-86,TZ-6,0],sea:{z:0,half:460,far:2600,shore:172},ring:[[-450,172],...SHORE.slice(2,-2).map(p=>[p[0],p[1]]),[450,176],[450,450],[-450,450]]},
  // models drawn by scenery.js, their bows and the crane's jib at -z when yaw is 0. r: from how near they can be stood on and hit
  cover:{seed:5,along:[['main',60,900,40],['quay',20,460,30],['freight',20,240,34],['moor',20,240,45]],fields:[[60,160,64,70,7],[215,186,220,18,7],[215,136,210,46,6],[-90,128,200,14,7]]},
  stands:[{k:'fishboat',x:-103.9,z:184,y:0,yaw:PI,r:90},{k:'fishboat',x:-32.2,z:158,y:0,yaw:0,r:90},{k:'fishboat',x:-154.2,z:166,y:0,yaw:PI,r:90},{k:'fishboat',x:-60,z:214,y:0,yaw:.5,r:90},{k:'tug',x:44,z:204.6,y:0,yaw:-PI/2,r:110},{k:'dockcrane',x:44,z:190,yaw:PI,r:120}],
  // distance to the shore, negative in the sea, from a table; close to the shore it is worked out exactly
  coast(vn,HALF){const n=HALF+1,D=new Float32Array(n*n),H=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const[d,h]=near(i*2-HALF,j*2-HALF);D[j*n+i]=d;H[j*n+i]=h}
    const tab=(A,x,z)=>{const f=max(0,min(n-1.001,(x+HALF)/2)),g=max(0,min(n-1.001,(z+HALF)/2)),i=floor(f),j=floor(g),u=f-i,v=g-j,o=j*n+i;return(A[o]*(1-u)+A[o+1]*u)*(1-v)+(A[o+n]*(1-u)+A[o+n+1]*u)*v};
    hardAt=(x,z)=>tab(H,x,z);
    return(x,z)=>{if(max(abs(x),abs(z))>HALF)return near(x,z)[0];let d=tab(D,x,z);if(abs(d)>40)return d;const h=tab(H,x,z);if(abs(d)<4&&h<5)return near(x,z)[0];const k=max(0,min(1,(h-6)/18));return d+k*((vn(x/19+3,z/19)-.5)*9+(vn(x/6,z/6+5)-.5)*2.4)}},
  land:(x,z,vn,sm)=>TOP+.02+21*sm(94,-190,z)*(1-.55*sm(60,190,x))+9*sm(-230,-420,x)*sm(150,20,z)+(vn(x/120+7,z/120+2)-.5)*6*sm(60,-60,z)+8.5*exp(-((x+288)**2+(z-222)**2)/2600),
  rough:(x,z,{noise,a,roadD,sm})=>PORT(x,z,14)||z>78&&x>-206?0:(noise(x/36+40,z/36+2)-.5)*1.3*sm(100,40,z)+(HEAD(x,z)?(noise(x/9,z/9)-.5)*1.5:0)+(a>0?a*30*sm(120,-40,z)*(.35+noise(x/90+8,z/90+21))*(.05+.95*sm(8,90,roadD(x,z))):0),
  // walls drop straight down; the headland is steep rock; everything else keeps the soft shore
  shore(x,z,d,h,raw,LY,sm){const far=1-sm(24,34,abs(d));if(HEAD(x,z)&&hardAt(x,z)>4&&d>0)h=min(raw,LY+.5+d*(1+.5*sin(x*.31+z*.23)));
    const k=(1-sm(.6,7,hardAt(x,z)-abs(d)))*far;if(d<-5)h-=4*sm(-5,-60,d);if(k<=0)return h;const wall=d>-.05?LY+TOP:LY+TOP+(-4.6-TOP)*min(1,(-.05-d)/.7);return h+(wall-h)*k},
  creeks:[],
  areas(){},
  mx:x=>-450+(x+450)/900*930,
  busy:x=>x>-212&&x<48,
  lots({fill,one,byId,sAt,lots}){
    const S={set:3.05,gap:.3,back:3,reach:9},M=x=>sAt('main',x,110),L=id=>byId[id].len;
    // the port: cranes on the quay, the ship behind them, warehouses along Freight Road
    const Q=x=>sAt('quay',x,172);for(const x of[190,212,290])one('quay',Q(x),1,'quaycrane',{set:5.6,gap:2,back:1,wd:-99});
    one('quay',Q(212),1,'ship',{sea:1,set:196-172-4.5,front:0,gap:1,back:1,wd:-999});
    fill('freight',-1,18,-14,['wh_grey','wh_blue','wh_red','wh_blue'],{set:9,gap:5,back:3,reach:6});one('main',sAt('main',372,20),1,'workshop',{set:8,gap:4});
    one('main',sAt('main',392,20),-1,'gas',{set:6,gap:4});one('main',sAt('main',176,34),-1,'police',{set:6,gap:3,back:3});one('main',sAt('main',212,34),-1,'firestation',{set:7,gap:3,back:3});one('main',sAt('main',300,30),-1,'motel',{set:12,gap:4});
    one('light',L('light')+1,1,'lighthouse',{set:5,gap:2,back:2,wd:3});one('light',L('light')-34,-1,'cot_shingle',{set:8,gap:4,wd:4});
    // the harbor office, on the water side
    one('main',M(-182),1,'cot_shingle',{set:7,gap:2,back:2,wd:-99});
    // the front: shops look at the harbor over the road, nothing stands on the water side
    one('hill',sAt('hill',-150,40),-1,'church',{set:7,gap:3,back:3});one('main',M(-60),-1,'townhall',{set:7,gap:2,back:3});
    fill('main',-1,M(-206),M(-158),['bar','cafe','hardware','row'],S);fill('main',-1,M(-142),M(-84),['diner','row','clothes','grocery','row','bakery'],S);fill('main',-1,M(-36),M(26),['bar','row','cafe','laundry','postoffice','row','barber'],S);
    fill('main',-1,M(-300),M(-222),['cottage','old'],{set:7,gap:4,back:6});
    // narrow houses climb the hill, wall to wall, with a cottage or an older house here and there
    const R={set:3.1,gap:.08,back:4,reach:8},O={set:5,vary:1.5,gap:3.2,back:6,reach:12};
    for(const sd of[1,-1]){fill('rope',sd,12,-12,['row','row','row','old','row'],R);fill('gull',sd,10,-12,['row','cottage','row','row'],R);fill('hill',sd,20,-12,['row','old','row','cottage','row','row'],{...R,gap:.6})}
    // farms and cottages on the moor
    for(const[id,n]of[['west',14],['east',12],['moor',8]])for(const sd of[1,-1])fill(id,sd,26,-34,['cottage','old','farm','cottage'],{set:9,vary:7,gap:12,back:12,reach:20,count:floor(n/2)});
    for(const[id,s,sd]of[['west',150,-1],['west',330,1],['east',150,1],['moor',150,1]])if(one(id,s,sd,'farm',{set:14,gap:6,back:8}))one(id,s+34,sd,'barn',{set:20,gap:4,back:6});
    fill('main',-1,sAt('main',-420,70),sAt('main',-330,90),['cottage'],O);fill('main',1,sAt('main',-420,70),sAt('main',-340,90),['cottage','old'],O);
    // the narrow houses are painted, every one unlike its neighbors, as in a town where a skipper wants to find his own from the water
    const PAINT=['#f0ece0','#c98a7a','#9fb8c4','#e6cf96','#a9bda0','#f0ece0','#d8a48a','#7f9fb0','#e9dcc4','#b86a58','#c4cfc0'];let i=0;for(const l of lots)if(l.plan.startsWith('row_')){const c=PAINT[i=(i+1+l.seed%3)%PAINT.length];l.pal={...l.pal,wall:c,trim:'#f4f0e6'}}},
  light:()=>false,
  poles:r=>/road|lane|hill/.test(r.kind),
  ground(x,z,o,a,vn){if(PORT(x,z))return vn(x/13,z/13+7)>.62?'asphalt':'sidewalk';if(QUAY(x,z)||hardAt(x,z)<9&&(x<-110||x>0))return'sidewalk';return null},
  paved(){const R=(m,a,b,c,d)=>({m,x:(a+b)/2,z:(c+d)/2,yaw:0,x0:(a-b)/2,x1:(b-a)/2,z0:(c-d)/2,z1:(d-c)/2});return[R('concrete',72,345,56,PZ+1),R('concrete',24,72,120,PZ+1),R('asphalt',130,322,112,165),R('concrete',-197,26,115,TZ+1),R('concrete',-250,-119,277,291)]},
  // the moor is open; wood stands in the folds of the hills behind it
  open:(x,z)=>PORT(x,z,20)||z>-60&&x>-215&&x<70||HEAD(x,z)||z>40||x>40&&x<250&&z>-150&&z<30||hypot(x+190,z+110)<78,
  tree:(k,c)=>c<.42?0:c<.62?1:c<.8?3:c<.95?5:6,
  parks:()=>[],
  exits:[['main',0],['main',1],['moor',1]],
  streets({byId,lots,prop,props,sideAt,toW,other,mul,waterD,f3,LY,hold,okAt}){
    const r=mul(5521),any=a=>a[floor(r()*a.length)],put=(k,x,z,yaw,o={},y=LY)=>props.push({k,p:[f3(x),f3(y),f3(z)],yaw:f3(yaw),...o}),P=(k,x,z,yaw,o={},m=.6)=>prop(k,x,z,yaw,{force:1,...o},m);
    // quay walls, in lengths of about ten metres, with steps down here and there
    for(let i=1;i<SHORE.length;i++){const a=SHORE[i-1],b=SHORE[i];if(!a[2]||!b[2])continue;const dx=b[0]-a[0],dz=b[1]-a[1],L=hypot(dx,dz),n=max(1,Math.round(L/10)),yaw=Math.atan2(-dz,dx),nx=-dz/L,nz=dx/L; // the sea is to the right of the way from west to east
      for(let k=0;k<n;k++){const t=(k+.5)/n;put('quaywall',a[0]+dx*t+nx*.1,a[1]+dz*t+nz*.1,yaw,{w:f3(L/n),v:L<14?2:k%3===1?1:0})}}
    for(const[x,z]of[[-176,TZ],[-64,TZ],[8,TZ],[60,PZ],[330,PZ],[-200,290]])put('quaysteps',x,z+1.8,0);for(const z of[164,186])put('quaysteps',24-1.8,z,PI*1.5);
    // piers of the fishing harbor and the boats at them
    let v=0;for(const[x,l]of[[-150,44],[-108,52],[-28,36]]){for(let k=0;k<l/12;k++)put('pier',x,TZ+1+(k+.5)*12,0,{l:12,w:3.2});const n=floor(l/12);for(let k=0;k<n;k++)for(const s of[-1,1]){const X=x+s*3.7,Z=TZ+9+k*12+r()*2;if(r()<.72&&!harbor.stands.some(q=>abs(q.x-X)<5&&abs(q.z-Z)<11.8))put('trawler',X,Z,r()<.5?0:PI,{v:v++%4})}
      for(let k=0;k<3;k++)put(any(['lobsterpots','woodcrates']),x+(k%2?1:-1)*.8,TZ+6+k*13,PI/2,{v:k},LY+1.53)}
    for(const[x,z,y]of[[-180,226,-.7],[70,262,1.9]])put('trawler',x,z,y,{v:v++%4});
    for(const x of[-172,-60,12])put('jetty',x+4.6,TZ+5.6,0,{w:1.8,l:8},LY+.38),put('rowboat',x+6.8,TZ+6,.1,{},LY-.05);
    // the promenade
    for(let x=-190;x<18;x+=8+r()*4){const k=any(['bench','lobsterpots','bench','planter','bin','lobsterpots','woodcrates']);P(k,x,TZ-(k==='bench'?4.5:k==='lobsterpots'?3.2:6),k==='bench'?0:r()*.4,{v:floor(r()*9)},1.1)}
    // the fish market, tables outside, nets of pots by the piers, a row of planters that keeps the cars off
    for(let x=-186;x<20;x+=7.5)if(r()<.8)prop('planter',x,118.4,0,{v:floor(r()*3),force:1},.7);
    for(let i=0;i<7;i++){const x=-48+i*5.2;P('fishstall',x,TZ-12.5,i%2?PI:0,{v:i},1.7)}for(const x of[-166,-160,-154,-100,-94])P('cafetable',x,TZ-14+r()*2,r()*6,{},1.1);
    for(const x of[-142,-139.5,-100,-97.5,-36,-20])P(r()<.5?'woodcrates':'lobsterpots',x,TZ-2.6,r(),{v:floor(r()*9)},1);for(const x of[-134,2])P('hydrant',x,TZ-20,0,{},.3);
    {const h=[-128,127.4];P('markethall',...h,0,{},4);for(const u of[-8,-4,0,4,8])for(const w of[-3.6,3.6])hold(h[0]+u,h[1]+w,1.6);for(let i=0;i<6;i++)P('fishstall',h[0]-7.8+(i%3)*5.2*1.5,h[1]+(i<3?-1.9:1.9),i<3?0:PI,{v:i},1.3)}
    for(const[x,z,y,v]of[[-176,131,.1,0],[-168,133.5,0,1],[-108,133,.05,2],[-98,134,-.1,0],[-14,134,0,1],[-4,131.5,.15,2],[8,134,0,0]])P('netrack',x,z,y,{v},2.2);
    for(const[x,z]of[[-114,134.6],[-116.4,134.4],[-146,133.5],[-171.5,136],[-89,134.5],[-8.6,135.6],[14,135],[16.3,134.6]])P('lobsterpots',x,z,r()*.3,{v:floor(r()*9)},1);for(const x of[-184,-150,-104,-72,-12,18])P('floodmast',x,TZ-2.2,0,{},.5);
    P('townsign',-92,TZ-6,PI,{txt:'PORT MERROW'},1.8);P('flagpole',-84,TZ-6,0,{},.4);P('statue',-60,TZ-7,PI,{},1.3);
    // container blocks: three double rows, lanes between them, a gap every few stacks to slip through
    for(const[z0,n0]of[[119,0],[135,1],[151,2]])for(const dz of[-1.28,1.28])for(let x=136,i=0;x<318;i++){if((i+n0*2)%6===5){x+=4.2+r()*2;continue}const n=r()<.16?1:r()<.55?2:3,op=n<3&&r()<.32?(r()<.5?1:-1):0;if(r()<.09){x+=6.4;continue}
      P('container',x+3,z0+dz,0,{n,v:floor(r()*8),...(op?{open:op}:{})},2.6);for(const u of[-2,2])hold(x+3+u,z0+dz,1.7);x+=6.35}
    for(const[x,z,y,n]of[[52,182,.1,2],[52,176,.1,1],[56,150,PI/2,2],[62,150,PI/2,1],[29,160,PI/2,2],[29,167,PI/2,1],[340,124,PI/2,2],[106,140,PI/2,1],[106,133,PI/2,2],[325,191,0,1],[180,191,0,1]]){P('container',x,z,y,{n,v:floor(r()*8),...(n===1?{open:1}:{})},2.6)}
    // between the warehouses and on the apron
    for(const l of lots)if(l.plan.startsWith('wh_')){for(const s of[-1,1]){const[u,w]=toW(l,s*11.4,l.e.z1+2);P(any(['pallets','woodcrates']),u,w,l.yaw+r()*.3,{},.9)}const[u,w]=toW(l,l.e.x1+2.4,-3);if(okAt(u,w,1))P('dumpster',u,w,l.yaw+PI/2,{c:'#4a4f56'},1.2)}
    for(let i=0;i<26;i++){const x=110+r()*220,z=any([110.5,127,143,160.5,192])+r()*.8;if(okAt(x,z,1))P(any(['pallets','woodcrates','barrier','cone','pallets','dumpster']),x,z,r()*6,{c:'#4a4f56'},1)}
    // the yard by the old crane: trailers, the stacker, blocks along the lane
    for(const[x,z,y,v]of[[36,132,0,0],[41,132,0,2],[46,132,0,-1],[56,132,0,1],[66,172,PI/2,3],[160,196.5,PI/2,-1]])P('boxtrailer',x,z,y,{v},3.4);for(const[x,z,y]of[[40,168,-.6],[120,150,PI/2]])P('reachstacker',x,z,y,{},4);
    for(const[x,z,y]of[[32,149,0],[44,149,0],[66,160,PI/2],[34,181,.1],[58,183,PI/2],[128,180,0],[152,181,0],[250,181,0],[276,180,0]])P('blocks',x,z,y,{},2.4);for(const[x,z]of[[28,176],[50,164],[52,160],[62,140],[30,140],[68,192],[28,194]])P(any(['pallets','woodcrates']),x,z,r()*6,{},.9);
    for(const[x,z]of[[26,146],[70,146],[30,198]])P('floodmast',x,z,0,{},.5);
    for(const x of[122,178,234,290,322])P('floodmast',x,163.6,0,{},.5);
    // furniture along the shops, camps, hay and boats pulled ashore
    let n=0;for(let s=byId.main.len*.27;s<byId.main.len*.54;s+=9+r()*6)for(const side of[-1]){const p=sideAt(byId.main,s,side,.7);if(other(byId.main,p,3))continue;const k=any(['bin','planter','newsbox','aframe','postbox','bench']);prop(k,p.x,p.z,p.yaw+(/news|post|bench/.test(k)?PI:0),k==='aframe'?{txt:any(['FISH AND CHIPS','OYSTERS 2.00','BAIT','CRAB ROLLS'])}:{v:n++%3},k==='bench'?.95:.45)}
    for(const x of[-430,-408,-372])prop('rowboat',x,166+r()*3,r()*3,{force:1,dry:1},1.6);
    for(const[x,z]of[[-352,150],[-180,-330],[200,-330],[400,-60]]){prop('tent',x,z,r()*6,{},1.8);prop('campfire',x+3.2,z+.8,0,{},.8);prop('logseat',x+3.4,z+2.5,.2,{},.8)}
    for(const[id,s]of[['main',60],['main',byId.main.len-60],['moor',byId.moor.len-60]]){const q=sideAt(byId[id],s,1,3);prop('townsign',q.x,q.z,q.yaw+PI/2,{txt:'PORT MERROW',force:1},1.8)}},
  cars({car,roads,lots,toW,pick,CARC,KD,r0,sideAt,crossAt,along,atan2}){
    const byId=Object.fromEntries(roads.map(r=>[r.id,r]));
    for(const l of lots)if(l.plan.startsWith('wh_')&&r0()<.75){const[u,v]=toW(l,(r0()<.5?-1:1)*6.7,l.e.z1+5.2);car('boxtruck',pick(['#e8e4d8','#5f7f92','#8a4a3a']),u,v,l.yaw+(r0()<.5?0:PI),{})}
    for(let i=0;i<6;i++)if(i!==2)car(pick(KD),pick(CARC),-82.6+i*2.9,121.6,i%3?0:PI,{});
    for(const id of['rope','gull','hill'])for(let s=16;s<byId[id].len-14;s+=11){if(r0()>.3||crossAt(byId[id],s,6))continue;const p=along(byId[id],s),q=sideAt(byId[id],s,1,-1.1);car(pick(KD),pick(CARC),q.x,q.z,atan2(-p.dx,-p.dz),{})}},
  // parking bays and the lanes of the crane rails, in white
  paint:()=>{const L=[];for(const z of[178.6,193.4])L.push([[118,z],[326,z]]);for(let x=100;x<=124;x+=2.8)L.push([[x,118],[x,123]]);for(let i=0;i<=6;i++)L.push([[-84+i*2.9,119],[-84+i*2.9,124.2]]);for(let x=33.5;x<62;x+=5)L.push([[x,127],[x,137]]);for(const z of[143,155])L.push([[27,z],[70,z]]);for(const x of[40.6,47.4])L.push([[x,176],[x,199]]);return L}
};
