// Stillwater Pass: a mountain village under snow. A frozen lake in the middle of a bowl of hills, a short main street on its north
// shore, cabins up the slopes, a lodge at the foot of a cleared piste, farms to the east. Few houses, long views, and everybody who
// walks leaves tracks. 1000 m across. town.js calls these functions in the order they stand here.
const {min,max,abs,hypot,sin,cos,floor,PI,atan2,exp}=Math;
const LK={x:-30,z:140,rx:150,rz:92},PEAK={x:300,z:-330},hill=(x,z,a,b,w,h)=>h*exp(-((x-a)**2+(z-b)**2)/(w*w));
// the piste: from the peak down to the lodge, a strip without trees
const PISTE=[[292,-318],[232,-262],[196,-200],[178,-142]],pisteD=(x,z)=>{let b=1e9;for(let i=1;i<PISTE.length;i++){const a=PISTE[i-1],c=PISTE[i],vx=c[0]-a[0],vz=c[1]-a[1],t=max(0,min(1,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz)));b=min(b,hypot(x-a[0]-vx*t,z-a[1]-vz*t))}return b};
const TOWN_=(x,z)=>x>-205&&x<205&&z>-70&&z<28||x>-120&&x<95&&z<70&&z>0; // the village itself: no wood between the houses
export const snow={
  id:'snow',name:'Stillwater Pass',about:'A mountain village under snow: a frozen lake, cabins, long views and tracks to follow',size:1000,start:'main',spawn:{x:14,z:33.5,yaw:2.95},
  snow:1,ice:1,exact:1,piste:PISTE, // exact: a tag may name one plan
  noJetties:1,noReeds:1,
  match:{x:0,z:10,r:400,high:270},
  cover:{seed:9,along:[['main',60,960,40],['shore',20,920,48],['farm',20,420,55],['mill',20,320,55],['lodge',20,400,60]]},
  rifts:[['Church arch',-103,-49],['Lodge arch',150,-128],['Lake arch',150,196],['Farm arch',330,150],['Ridge arch',-251,-242]],
  homes:[[/log_cabin|cab_loft/,180,'The log cabin'],[/farm_classic/,260,'The old farmhouse'],[/farm_gable/,420,'The new farmhouse']],
  wild:1, // horses in the open, see horses.js
  todo:['favor','home','hunt','horse','sled','paper','realm','dinner','six','thief','company','cell','wall','fish','walter'],
  kinds:{main:{w:10.5,walk:[0,2.6],mark:'double',kerb:1},lane:{w:5.8,mark:'none'},road:{w:7.2,mark:'none'}},
  lampEvery:{main:34,lane:92,road:92},
  roads(road,byId){
    road('main','MAIN ST','main',[[-500,-66],[-400,-60],[-300,-34],[-210,-22],[-100,-16],[0,-14],[110,-17],[215,-26],[310,-50],[400,-86],[500,-104]]);byId.main.built=[-196,206];
    road('lodge','LODGE RD','lane',[[128,-18],[140,-60],[132,-104],[152,-140],[118,-184],[128,-236],[196,-276],[250,-306],[284,-330]],{a:'main'});
    road('ridge','RIDGE RD','lane',[[-128,-17],[-146,-66],[-196,-108],[-272,-140],[-318,-200],[-292,-270],[-216,-296],[-138,-272],[-76,-218],[-44,-156],[-22,-92],[-12,-14]],{a:'main',b:'main'});
    road('larch','LARCH LN','lane',[[-44,-156],[14,-170],[60,-206],[118,-184]],{a:'ridge',b:'lodge'});
    road('shore','SHORE RD','lane',[[-236,-25],[-262,40],[-262,130],[-228,216],[-150,272],[-40,290],[70,270],[152,222],[190,150],[186,80],[172,28],[176,-21]],{a:'main',b:'main'});
    road('farm','FARM RD','road',[[190,150],[262,158],[330,196],[360,280],[330,360],[230,392],[90,380],[-20,346],[-40,290]],{a:'shore',b:'shore'});
    road('mill','SAWMILL RD','road',[[-262,130],[-332,150],[-392,120],[-420,40],[-400,-60]],{a:'shore',b:'main'})},
  lake:{...LK,name:'Stillwater Lake'},
  creeks:[],
  // a bowl: the lake lies lowest, the land climbs away from it, with a high peak in the north-east and lower ones round it
  land:(x,z,vn,sm)=>{const d=hypot((x-LK.x)/1.25,z-LK.z);return 15*sm(120,440,d)+hill(x,z,PEAK.x,PEAK.z,190,34)+hill(x,z,-300,-330,170,17)+hill(x,z,-420,300,170,20)+hill(x,z,250,470,150,12)+(vn(x/120+7,z/120+2)-.5)*5*sm(100,260,d)},
  rough:(x,z,{noise,a,roadD,sm})=>(noise(x/34+40,z/34+2)-.5)*1.5+(a>0?a*40*(.35+noise(x/90+8,z/90+21))*(.05+.95*sm(8,90,roadD(x,z))):0),
  areas(area){area('green',-52,8,58,24)},
  mx:x=>-500+(x+500)/1000*1024,
  busy:x=>x>-190&&x<200,
  lots({fill,one,byId,sAt,len}){
    const L=id=>byId[id].len,M=x=>sAt('main',x,-18),S={set:2.7,gap:1.6,back:3,reach:9};
    one('main',M(-86),-1,'church',{set:9,gap:3});one('lodge',150,-1,'lodge',{set:7,gap:4,back:4});one('lodge',46,1,'townhall',{set:8,gap:3,back:4});one('main',M(-150),1,'police',{set:4,gap:2});one('main',M(-168),-1,'firestation',{set:6,gap:2});
    one('main',M(186),1,'gas',{set:5,gap:3});one('main',M(168),-1,'workshop',{set:6,gap:2});one('main',M(-322),-1,'motel',{set:12,gap:4});one('ridge',L('ridge')-60,1,'school',{set:9,gap:3,back:3});
    fill('main',-1,M(-64),M(-24),['bakery','hardware','postoffice'],S);fill('main',-1,M(2),M(112),['grocery','bar','books','pharmacy','cafe','clinic','thrift'],S);
    fill('main',1,M(-10),M(104),['diner','florist','bar','cafe','laundry','hardware','barber'],S);fill('main',1,M(-134),M(-90),['cafe','clothes'],S);fill('main',-1,M(-148),M(-112),['thrift','library'],S);
    // cabins and houses along the lanes, each with room round it
    const CAB=['cabin','log_cabin','cabin','cottage','cabin','farm'],K={set:9,vary:6,gap:9,back:12,reach:20},t=a=>a;
    for(const[id,n]of[['ridge',26],['shore',26],['larch',7]])for(const sd of[1,-1])fill(id,sd,24,-20,t(CAB),{...K,count:Math.ceil(n/2)});
    for(const sd of[1,-1])fill('lodge',sd,110,-70,t(['cabin','cabin','cottage']),{...K,count:5});
    for(const[id,s,sd]of[['farm',90,1],['farm',250,-1],['farm',420,1],['farm',560,-1],['farm',700,1],['mill',90,-1],['mill',240,1]]){if(one(id,s,sd,'farm',{set:16,gap:6,back:8}))one(id,s+32,sd,'barn',{set:22,gap:4,back:6})}
    one('mill',170,1,'workshop',{set:12,gap:5});one('lodge',-4,-1,'lookout',{set:7,gap:2,back:2});one('mill',250,-1,'lookout',{set:12,gap:2,back:2});one('farm',330,1,'lookout',{set:16,gap:2,back:2});fill('main',1,M(-300),M(-250),t(['cabin']),K);fill('main',-1,M(230),M(330),t(['cabin','cottage']),K)},
  light:()=>false,
  poles:r=>r.kind!=='main',
  ground(x,z,o,a,vn){return null},
  open:(x,z)=>pisteD(x,z)<24||TOWN_(x,z)||x>205&&x<430&&z>150&&z<400,
  // spruce and pine; here and there a bare or a dead tree
  tree:(k,c)=>c<.62?2:c<.88?0:c<.96?5:6,
  parks:areas=>areas.filter(a=>a.k==='green').map(a=>[a,5,0]),
  exits:[['main',0],['main',1]],
  // snowmobiles where people live far out and by the lake, plows at the fire station, the gas station and on the pass
  cars({car,lots,toW,roads,sideAt,atan2,along}){const by=Object.fromEntries(roads.map(r=>[r.id,r])),RED=['#9c1f1a','#24415e','#2f4a35','#1e1f22','#b8741c'];let n=0;
    const sled=(x,z,yaw)=>car('snowmobile',RED[n++%5],x,z,yaw,{own:1});for(const l of lots){const P=/^lodge/.test(l.plan)?[[0,0],[1.9,.2],[3.8,-.1]]:/^lookout/.test(l.plan)?[[0,0]]:/^cab_loft|^farm_/.test(l.plan)&&l.seed%2?[[0,0]]:[];for(const[a,b]of P){const[x,z]=toW(l,l.e.x1+2.2+a,l.e.z1-1.5+b);sled(x,z,l.yaw+PI+.1*b)}}
    for(const[a,k]of[[1.45,0],[1.49,1],[3.05,0],[5.5,0]]){const x=LK.x+cos(a)*(LK.rx+7),z=LK.z+sin(a)*(LK.rz+7);sled(x,z,a+k*.2)}
    for(const[id,s,side]of[['main',330,1],['main',by.main.len-300,-1],['lodge',95,1],['farm',150,1]]){const p=along(by[id],s),q=sideAt(by[id],s,side,-1.5);car('plow','#c8641c',q.x,q.z,atan2(-p.dx*side,-p.dz*side),{own:1})}},
  streets({roads,byId,lots,areas,prop,sideAt,toW,other,crossAt,mul,waterD,f3}){
    const r=mul(7719),any=a=>a[floor(r()*a.length)];
    for(const side of[-1,1]){let n=0;for(let s=byId.main.len*.31;s<byId.main.len*.7;s+=9+r()*7){const p=sideAt(byId.main,s,side,.7);if(other(byId.main,p,3))continue;const k=n++%6===2?'hydrant':any(['bin','bench','newsbox','planter','postbox','aframe']);prop(k,p.x,p.z,p.yaw+(/newsbox|postbox|bench/.test(k)?PI:0),k==='aframe'?{txt:any(['HOT SOUP','COCOA 1.50','SKI WAX','COME ON IN'])}:{},k==='bench'?.95:.45)}}
    const g=areas.find(a=>a.k==='green'),P=(k,x,z,yaw,o={},m=.9)=>{const[u,v]=toW(g,x,z);prop(k,u,v,yaw,{force:1,...o},m)};
    P('statue',0,0,0,{},1.3);P('flagpole',-6,-6,0,{},.4);for(const x of[-20,-12,12,20]){P('bench',x,6,PI,{});P('bench',x,-7,0,{})}P('campfire',22,0,0,{},.8);P('logseat',22,2.2,0,{},.8);P('logseat',19.8,0,PI/2,{},.8);P('gazebo',-23,0,0,{},4);P('townsign',0,10,0,{txt:'STILLWATER PASS'},1.8);
    // firewood by the cabins, boats pulled up on the shore, camps in the woods
    for(const l of lots)if(/^(cab_|log_cabin)/.test(l.plan)){const[u,v]=toW(l,l.e.x1+1.3,-1.5);prop('woodpile',u,v,l.yaw+PI/2,{},.9)}
    for(const a of[.4,1.1,2.2,3.3,4.6,5.6]){let d=40;while(waterD(LK.x+cos(a)*d,LK.z+sin(a)*d)<3.5&&d<220)d+=1;prop('rowboat',LK.x+cos(a)*d,LK.z+sin(a)*d,a+.4,{force:1,dry:1},1.6)}
    for(const[x,z]of[[-352,-60],[-120,-330],[410,60],[60,330],[-330,280]]){prop('tent',x,z,r()*6,{},1.8);prop('campfire',x+3.2,z+.8,0,{},.8);prop('logseat',x+3.4,z+2.5,.2,{},.8)}
    for(const[id,s]of[['main',250],['main',byId.main.len-250]]){const q=sideAt(byId[id],s,1,3);prop('townsign',q.x,q.z,q.yaw+PI/2,{txt:'STILLWATER PASS',force:1},1.8)}}
};
