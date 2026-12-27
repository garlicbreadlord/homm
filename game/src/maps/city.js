// Harrow: a dense river city. Blocks of walk-ups with alleys and fire escapes behind them, a square with towers round it, a
// river with bridges through the middle, a poorer west bank with a parking garage and a building site. 800 m across; the
// streets take up about 500 m of that, hills close it off. town.js calls these functions in the order they stand here.
import {yards,newYards,inRects,cut} from './yards.js';
import {OLD,westOf,SQUARE,COBBLE,GREENS,inOld,lanes,oldLots,oldStreets,OLDT} from './oldtown_plan.js';
import {AIR,SOCK,inAir,airOpen,airLevel,airFlat,airRoads,airLots,airGround,airPaved,airPaint,airStreets,airTrees} from './airfield.js';
const YD=newYards(),STOPS=[],WALKT=[],BIKES=['#8a2a24','#2c4a6e','#3a5a3c','#1f2124','#b08a3a'];
const {min,max,abs,hypot,sin,cos,floor,PI,atan2}=Math;
const AV=[-85,25,135,245],ST=[-220,-147,-73,0,73,147,220],WEST=-240; // centre lines
const SQ={x:80,z:36.5,w:92,d:56},PK={x:-113,z:0,w:32,d:250},GAR={x:190,z:-110};
const APRON=[[-85.5,-75.2,-238,-225],[-85.5,-74.4,225,238]]; // pavement round the two entrances of the metro at the city's edge
const WALKS=i=>i===2||i===4; // 5th and 3rd Street: nobody drives there
const inCity=(x,z)=>x>-98&&x<286&&abs(z)<248||x>-249&&x<-196&&abs(z)<166||inOld(x,z)||x>PK.x-16&&x<-90&&abs(z)<140;
const AVN=['2ND AVE','3RD AVE','4TH AVE','5TH AVE'],STN=['7TH ST','6TH ST','5TH ST','4TH ST','3RD ST','2ND ST','1ST ST'];
export const city={
  id:'city',name:'Harrow',about:'A river city of many quarters: Gothic lanes, canal houses, skyscrapers, bike lanes and an airport',size:1200,metro:{names:['4 St','7 St','2 Av','1 St']},swap:{log:'cobble'},cobble:COBBLE,gas:r=>/^cobb|^walk/.test(r.kind),start:'st2',spawn:{x:77.4,z:61.4,yaw:.02},
  air:AIR,sock:SOCK,
  rifts:[['5th Street arch',43,-39],['Square arch',118,54],['Riverside arch',-113,64],['5th Avenue arch',236,86],['1st Avenue arch',-214,92]],
  homes:[[/row_brown/,150,'The brownstone'],[/row_greek/,240,'The house with the columns'],[/wu_flats/,420,'The walk-up']],
  todo:['favor','home','paper','realm','dinner','six','thief','company','cell','film','fish'],
  horses:[[PK.x+9,-46,1.2,{coat:'bay'}],[PK.x+9,-42,1.7,{coat:'black'}],[PK.x+9,52,1.4,{coat:'grey'}]], // for hire in the park, once
  fewer:.4, // of the trees along the streets this part is left out
  crowd:1.5, // how many more are out on foot than elsewhere
  match:{x:20,z:0,r:345,high:290},
  // 3rd Avenue and three of the cross streets are for walking; the other avenues and 4th Street have a red bicycle lane on either side
  kinds:{main:{w:11.5,walk:[0,3],mark:'bike',kerb:1},walkst:{w:8.8,walk:[0,3],mark:'none',pave:1},av:{w:12,walk:[0,3.4],mark:'bike',kerb:1},st:{w:8.8,walk:[0,3],mark:'none',kerb:1},backlane:{w:4.6,mark:'none'},cobb:{w:4.4,mark:'none',pave:1},cobbn:{w:3.2,mark:'none',pave:1}},
  lampEvery:{av:31,st:29,walkst:19,backlane:34,cobb:15,cobbn:17},
  roads(road,byId){
    road('main','4TH ST','main',[[WEST-6,1],[-150,0],[-85,1],[25,-1],[135,0],[245,1],[320,10],[420,34],[600,52]]);byId.main.built=[-250,264];
    ST.forEach((z,i)=>{if(i===3)return;const far=i===1||i===5?WEST:AV[0],b=i%2?1.5:-1.2;road('st'+i,STN[i],WALKS(i)?'walkst':'st',[[far-6,z],...(far===WEST?[[-150,z]]:[]),[AV[0]+20,z],[AV[1],z+b],[AV[2],z],[AV[3]-20,z+b*.5],[AV[3]+6,z]])});
    // avenues come in pieces from street to street, so that every crossing has its corners, stop lines and lights
    AV.forEach((x,k)=>{for(let i=0;i<6;i++)road('av'+k+'_'+i,AVN[k],k===1?'walkst':'av',[[x,ST[i]],[x+(k===1?1.4:0),(ST[i]+ST[i+1])/2],[x,ST[i+1]]],{a:i===3?'main':'st'+i,b:i===2?'main':'st'+(i+1)})});
    for(const[i,a,b]of[[0,'st1','main'],[1,'main','st5']])road('dock'+i,'1ST AVE','av',[[WEST,i?0:-147],[WEST-4,i?73:-73],[WEST,i?147:0]],{a,b});
    road('north','3RD AVE','avenue',[[25,-220],[27,-270],[40,-330],[44,-420],[30,-600]],{a:'st0'});
    // alleys through the middle of the blocks
    for(let k=0;k<3;k++)for(let i=0;i<6;i++){if(k===1&&(i===3||i===4))continue;const z=(ST[i]+ST[i+1])/2-(k===1&&i===2?2.5:0); // the glass tower and the cinema are deep
      road('al'+k+'_'+i,'ALLEY','backlane',[[AV[k],z],[(AV[k]+AV[k+1])/2,z+(i%2?1:-1)],[AV[k+1],z]],{a:'av'+k+'_'+i,b:'av'+(k+1)+'_'+i})}
    airRoads(road);lanes(road)},
  lake:{x:-262,z:318,rx:78,rz:52,name:'The Basin'},
  creeks:[[[-138,-640],[-146,-420],[-152,-330],[-158,-230],[-148,-147],[-153,-60],[-150,20],[-155,147],[-172,220],[-215,290],[-255,318]]],
  creekW:(x,z,vn)=>8.6+1.2*vn(x/40+5,z/40+8),
  land:(x,z,vn,sm)=>airLevel(x,z,2.6*sm(-120,260,x)+1.2*sm(-190,-270,x)+(vn(x/170+4,z/170+9)-.5)*1.5+sm(330,560,max(abs(x+70),abs(z)))*7+5*Math.exp(-(((x-OLD.cx)/85)**2)-(((z-OLD.cz)/110)**2)),sm),
  rough:(x,z,{noise,a,roadD,sm})=>inCity(x,z)?0:airFlat(x,z,sm)*(noise(x/38+40,z/38+2)-.5)*.9+(a>0?a*42*(.4+noise(x/90+8,z/90+21))*(.05+.95*sm(8,90,roadD(x,z))):0),
  // drawn by scenery.js. They look at -z when yaw is 0
  cover:{seed:3,spots:[[60,-108],[-30,-182],[190,36],[-20,184],[190,184]].map(([x,z])=>['cov_dumpster',x,z+3.4,0]).concat([[60,-33],[135,110],[80,-184],[190,-110],[-30,110]].map(([x,z])=>['cov_wreck',x,z+1.6,1.4])),along:[...['st0','st1','st5','st6'].map(i=>[i,0,400,31]),...[0,1,2,3,4,5].map(i=>['av1_'+i,0,99,25]),['st2',0,400,30],['st4',0,400,30]],fields:[[SQ.x,SQ.z,72,40,5]]},
  // where people cycle: [road, from, to] legs of closed rounds, made from corners [avenue, street]; avenue -1 is 1st Avenue. A round of two corners goes there and back
  rounds:[],
  tour(sAt){const X=k=>k<0?WEST:AV[k],N=9,go=L=>{const out=[];L.forEach(([k,i],n)=>{const[a,b]=L[(n+1)%L.length];if(i===b){const id=i===3?'main':'st'+i,z=ST[i],e=a>k?1:-1;out.push([id,sAt(id,X(k),z)+e*N,sAt(id,X(a),z)-e*N])}else{const e=b>i?1:-1,m=Math.abs(b-i);for(let j=0;j<m;j++){const r=e>0?i+j:i-1-j,id='av'+k+'_'+r,s0=sAt(id,X(k),ST[r]),s1=sAt(id,X(k),ST[r+1]),A=j?0:N,B=j===m-1?N:0;out.push(e>0?[id,s0+A,s1-B]:[id,s1-A,s0+B])}}});return out};
    this.rounds.push(...[[[0,3],[2,3],[2,4],[0,4]],[[0,2],[0,3],[2,3],[2,2]],[[2,3],[3,3],[3,4],[2,4]],[[3,2],[2,2],[2,3],[3,3]],[[-1,3],[3,3]],[[0,1],[0,5]],[[1,0],[1,3]],[[1,3],[1,6]],[[2,0],[2,6]],[[3,0],[3,6]]].map(go),[['q0',6,136],['q0',136,6]],[['q1',6,134],['q1',134,6]])},
  stands:[{k:'subway',x:122.2,z:24,yaw:0,st:0},{k:'subway',x:37.8,z:50,yaw:PI,st:0},{k:'subway',x:-80,z:-232,yaw:PI,st:1},{k:'subway',x:-102.5,z:11,yaw:-PI/2,st:2},{k:'subway',x:-80,z:232,yaw:0,st:3},{k:'newsstand',x:58,z:62.2,yaw:0},{k:'newsstand',x:101,z:10.8,yaw:PI}],
  areas(area){area('plaza',SQ.x,SQ.z,SQ.w,SQ.d);area('park',PK.x,-73,PK.w,122);area('park',PK.x,73,PK.w,122);area('court',190,-183.5,58,13);area('minster',SQUARE.x,SQUARE.z,SQUARE.w,SQUARE.d);area('minster',-385,0,66,28);for(const[x,z,w,d]of GREENS)area('park',x,z,w,d)},
  mx:x=>-236+(x+215)/520*478,
  busy:x=>x>-228&&x<252,
  lots({fill,one,back,byId,sAt,area,lots,tryLot,putLot,along}){
    const W={set:2.06,gap:.03,back:.4,reach:9},len=id=>byId[id].len;
    // towers first: round the square and up the hill, so that one of them closes every long view
    one('main',sAt('main',80,0),-1,'tw_glass',{set:2.2,gap:.1,back:0});one('st4',sAt('st4',108,73),1,'tw_deco',{set:2.2,gap:.1,back:.4});one('st4',sAt('st4',54,73),1,'tw_hotel',{set:2.2,gap:.1,back:.4});
    one('st2',sAt('st2',190,-73),-1,'tw_conc',{set:2.4,gap:.4,back:.4});one('main',sAt('main',-24,0),1,'tw_deco',{set:2.6,gap:.1,back:.4});one('st5',sAt('st5',190,147),1,'tw_hotel',{set:2.2,gap:.1,back:.4});
    // public buildings and the big plots
    one('dock0',sAt('dock0',WEST,-24),-1,'barber',W);one('main',sAt('main',60,0),-1,'barber',W);one('st2',sAt('st2',60,-73),1,'thrift',W);one('dock1',sAt('dock1',WEST,24),-1,'thrift',W);one('st4',sAt('st4',-40,73),1,'barber',W);one('dock0',sAt('dock0',WEST,-46),-1,'clothes',W);one('st5',sAt('st5',40,147),-1,'clothes',W);one('st1',sAt('st1',160,-147),-1,'clothes',W);
    airLots(putLot);oldLots({byId,tryLot,putLot,along});one('dock1',sAt('dock1',WEST,40),1,'site',{set:4.5,gap:1.5,back:1});
    one('st1',sAt('st1',188,-147),1,'garage',{set:3.4,gap:.5,back:.4});one('st1',sAt('st1',78,-147),1,'site',{set:3.6,gap:1,back:.4});
    one('st5',sAt('st5',84,147),-1,'cinema',{set:3.2,gap:.1,back:.4});one('st1',sAt('st1',-24,-147),-1,'library',{set:3.4,gap:1,back:.5});one('st4',sAt('st4',-28,73),-1,'police',{set:3.3,gap:.3,back:.4});one('main',sAt('main',190,0),1,'bank',{set:3.2,gap:.1,back:.4});
    one('dock1',sAt('dock1',WEST,112),1,'workshop',{set:5,gap:1,back:1});one('dock1',sAt('dock1',WEST,80),-1,'gas',{set:4,gap:1,back:.6});one('dock0',sAt('dock0',WEST,-70),1,'church',{set:4,gap:1,back:.6});
    one('st0',sAt('st0',190,-220),-1,'school',{set:6,gap:2,back:2});one('st6',sAt('st6',-20,220),1,'church',{set:5,gap:2,back:2});one('st6',sAt('st6',190,220),1,'townhall',{set:6,gap:2,back:2});
    // Tall houses on every corner of every block, lit from two sides, the highest round the square; then the walk-ups and lofts between them.
    // Nowhere may a low shop break the row but for the few of each kind the town needs.
    const hash=(a,b,c)=>{const v=sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return v-floor(v)},near=(x,z)=>hypot((x-80)/1.15,z-10);let last='';
    const TALL=['hr_glass','hr_deco','hr_bronze','hr_white'],MID=['hr_pre','hr_white','hr_conc','hr_bronze','hr_apt','hr_deco'],EDGE=['hr_apt','hr_pre','hr_conc','hr_apt','hr_proj'];
    const kind=(x,z,n)=>{const q=near(x,z),L=q<115?TALL:q<205?MID:EDGE;let k=floor(hash(x,z,n)*L.length);if(L[k]===last)k=(k+1)%L.length;return last=L[k]};
    const at=(id,x,z,side,step,plans)=>{for(const p of plans)for(let j=0;j<16;j++){const l=tryLot(byId[id],sAt(id,x+step*j*.6,z),side,p,{...W,set:2.06,gap:.03,back:.4,tag:'highrise'});if(l)return l}return null};
    const small=['hr_loft','hr_narrow','hr_walk','hr_sliver'];
    // The quarters, by block (column between two avenues, row between two streets): towers in the middle, iron-front lofts northwest, painted houses
    // southwest, modern blocks northeast, brownstones southeast. Every street keeps one family of houses.
    const POOL={loft:['lf_mid','lf_wide','lf_slim','lf_corner','hr_loft'],paint:['pt_step','pt_shop','pt_bell','pt_step','pt_cafe','pt_bell','pt_shop'],modern:['md_white','md_slab','md_wood','md_tall'],brown:['bs_bay','bs_flat','bs_two','bs_bay','bs_shop','bs_flat']},THIN={loft:['lf_slim'],paint:['pt_bell'],modern:['md_slab'],brown:['bs_flat']};
    const quarter=(k,i)=>k<=0?i<3?'loft':'paint':k>=2?i<2?'modern':i>3?'brown':'tower':'tower',rowOf=(i,sd,id)=>{return max(0,min(5,sd*along(byId[id],20).dx>0?i:i-1))};
    ST.forEach((z,i)=>{const id=i===3?'main':'st'+i;for(let k=0;k<3;k++)for(const e of[0,1]){const x=e?AV[k+1]-19.6:AV[k]+19.6;for(const sd of[1,-1]){if(quarter(k,rowOf(i,sd,id))!=='tower')continue;const p=kind(x,z,sd);at(id,x,z,sd,e?-1:1,[p,'hr_bronze','hr_apt',...small])}}});
    const row=[['walkup','hr_loft','walkup','hr_walk','cafe','hr_narrow','walkup','hr_loft','hr_apt','walkup','pharmacy','hr_sliver','walkup','bakery'],['hr_narrow','walkup','hr_loft','bar','walkup','hr_pre','walkup','hr_walk','hr_sliver'],['walkup','hr_walk','walkup','books','hr_loft','walkup','hr_narrow','grocery','walkup','hr_apt'],['walkup','hr_sliver','walkup','laundry','hr_loft','walkup','hr_walk','hardware','walkup','hr_narrow']];
    const plug=(id,sd,a,b)=>{for(const t of['hr_walk','hr_narrow','hr_sliver','wu_pawn'])fill(id,sd,a,b,t,{...W,reach:1.2})}; // what is left between two of them is closed with the widest that goes in
    const wall=(id,sd,a,b,L)=>{fill(id,sd,a,b,L,W);plug(id,sd,a,b)};
    const Q=(id,sd,a,b,q,n)=>{if(q==='tower')return wall(id,sd,a,b,row[n%4]);const P=POOL[q];fill(id,sd,a,b,P.map((_,j)=>P[(j+n)%P.length]),W);for(const t of THIN[q])fill(id,sd,a,b,t,{...W,reach:1.2});plug(id,sd,a,b)};
    ST.forEach((z,i)=>{const id=i===3?'main':'st'+i;for(const sd of[1,-1])for(let k=0;k<3;k++){const edge=k===0&&(i===0||i===6)&&(sd*along(byId[id],20).dx>0)===(i===6);Q(id,sd,sAt(id,AV[k]+(edge?12.5:4),z),sAt(id,AV[k+1]-4,z),quarter(k,rowOf(i,sd,id)),i+k+(sd>0))}});
    for(let i=0;i<6;i++){const id='av3_'+i;for(const sd of[-1,1])Q(id,sd,-8,byId[id].len+8,quarter(2,i),i)}
    // gaps along the avenues, where the alleys come out
    for(let k=0;k<4;k++)for(let i=0;i<6;i++)for(const sd of[1,-1]){const q=quarter(sd*along(byId['av'+k+'_'+i],20).dz>0?k-1:k,i);fill('av'+k+'_'+i,sd,0,0,q==='tower'?['florist','barber']:THIN[q],{...W,reach:3,count:1})}
    // the west bank: housing blocks and warehouses
    for(const id of['dock0','dock1'])for(const sd of[1,-1]){fill(id,sd,0,0,['ot_corner','thrift','ch_corn','ch_step','ot_wide','ch_shop','ch_bell','ch_neck','ot_crest2','ch_slim','bar'],{...W,gap:.3});plug(id,sd,0,0)}if(0)fill('main',1,sAt('main',-232,0),sAt('main',-196,0),['walkup','hr_loft'],W);fill('main',-1,sAt('main',-232,0),sAt('main',-196,0),['hr_loft','walkup'],W)},
  light:(r,t)=>t.kind==='main'&&r.kind==='av'||r.kind==='av'&&/st[15]/.test(t.id),
  // paved everywhere between the houses; a little green in the park and on the square
  ground(x,z,o,a,vn){if(a?.k==='plaza'){const u=abs(x-SQ.x),v=abs(z-SQ.z);return u>8&&v>9&&u<38&&v<21?'grass_ground':'sidewalk'}if(a?.k==='park'&&x<-300)return abs(z-a.z-2*sin(x/9))<1.1?'gravel':'grass_ground';if(a?.k==='park')return abs(x-PK.x-3*sin(z/17))<1.7?'gravel':'grass_ground';if(a?.k==='court')return'asphalt';
    if(inOld(x,z))return'sidewalk';if(!inCity(x,z))return airGround(x,z);if(inRects(APRON,x,z))return'sidewalk';if(inRects(YD.green,x,z))return'grass_ground';if(o&&o.r.kind==='backlane'&&o.e<1)return'asphalt';if(x<PK.x+16&&x>-200)return null;return vn(x/9+3,z/9)>.68?'gravel':vn(x/14,z/14+7)>.45?'asphalt':'sidewalk'},
  // the same as shapes for the ground's picture: concrete up to the kerbs, asphalt yards inside, walks across the square
  paved(){const L=[],R=(m,a,b,c,d)=>{for(const[x0,x1,z0,z1]of cut([a,b,c,d],YD.green.filter(g=>g[0]<b&&g[1]>a&&g[2]<d&&g[3]>c)))L.push({m,x:(x0+x1)/2,z:(z0+z1)/2,yaw:0,x0:(x0-x1)/2,x1:(x1-x0)/2,z0:(z0-z1)/2,z1:(z1-z0)/2})};
    for(let k=0;k<3;k++)for(let i=0;i<6;i++){if(k===1&&i===3)continue;const a=[AV[k]+6,AV[k+1]-6,ST[i]+4.6,ST[i+1]-4.6];R('concrete',a[0],a[1],a[2],a[3]);R('asphalt',a[0]+9,a[1]-9,a[2]+9,a[3]-9)}
    for(const a of APRON)R('concrete',...a);
    const{x,z,w,d}=SQ;R('concrete',x-8,x+8,z-d/2,z+d/2);R('concrete',x-w/2,x+w/2,z-9,z+9);for(const s of[-1,1]){R('concrete',x-w/2,x+w/2,z+s*24.5-3.5,z+s*24.5+3.5);R('concrete',x+s*42-4,x+s*42+4,z-d/2,z+d/2)}
    for(const[x0,x1,z0,z1]of Array.from({length:43},(_,i)=>OLD.z0+i*8).flatMap(z=>cut([westOf(z+4),OLD.x1,z,z+8.02],GREENS.map(([x,z,w,d])=>[x-w/2,x+w/2,z-d/2,z+d/2]))))R('concrete',x0,x1,z0,z1);R('concrete',-187,-160,-140,140);for(const s of[1]){R('concrete',WEST+s*6,WEST+s*14,-166,160);R('asphalt',WEST+(s>0?14:-24),WEST+(s>0?42:-14),-164,158)}
    L.push(...airPaved());return L},
  paint:()=>[...YD.lines,...airPaint()],trees:()=>[...YD.trees,...airTrees(),...WALKT,...OLDT],
  open:(x,z)=>inCity(x,z)||airOpen(x,z)||x>-189&&x<-157&&abs(z)<144,
  parks:areas=>areas.filter(a=>a.k==='park').map(a=>[a,13,3]).concat(areas.filter(a=>a.k==='plaza').map(a=>[a,7,3])),
  exits:[['main',1],['north',1]],
  streets({roads,byId,lots,areas,prop,props,sideAt,along,other,toW,hold,busy,okAt,lotAt,sAt,roadsAt,heightAt,f3,mk,mul,crossAt,LY,fence}){
    city.tour(sAt);
    // room for the subway entrances and newsstands, before anything else is put down
    for(const q of city.stands){const w=q.k==='subway'?[3.5,4.8]:[1.4,1];for(const a of[-1,0,1])for(const b of[-1,0,1]){const[u,v]=toW(q,a*w[0]*.66,b*w[1]*.75);hold(u,v,q.k==='subway'?1.5:1)}if(q.k==='newsstand'){const[u,v]=toW(q,0,-2.8);hold(u,v,2.2)}
      else{const[u,v]=toW(q,3.5,0);props.push({k:'subwaypad',p:[q.x,f3(heightAt(u,v)),q.z],yaw:f3(q.yaw)})}}
    const r=mul(5511),any=a=>a[floor(r()*a.length)];
    // pavements: what a city leaves standing at the kerb
    for(const q of roads){if(!q.walk||q.id==='main'||q.id==='north')continue;for(const side of[-1,1]){let n=0;for(let s=13+r()*5;s<q.len-12;s+=8.5+r()*6){const p=sideAt(q,s,side,.75);if(other(q,p,3)||crossAt(q,s,3.4))continue;const k=n++%7===3?'hydrant':any(['bin','newsbox','bench','bin','planter','bikerack','postbox','aframe','bin','phonebox']);
        const turn=/newsbox|postbox|phonebox|bench/.test(k)?PI:k==='bikerack'?PI/2:0;prop(k,p.x,p.z,p.yaw+turn,k==='planter'?{v:floor(r()*3)}:k==='aframe'?{txt:any(['LUNCH 5.95','SALE TODAY','COFFEE','COME ON IN'])}:{},k==='bench'||k==='bikerack'?.95:.45)}}}
    for(const[id,s,side]of[['st1',250,1],['st5',150,-1],['st1',330,-1],['st5',330,1]])for(const j of[0,3,-3,6,-6]){const p=sideAt(byId[id],s+j,side,1.1);if(!other(byId[id],p,4)&&prop('busstop',p.x,p.z,p.yaw,{},.9)){const c=sideAt(byId[id],s+j,side,-1.45),d=along(byId[id],s);if(STOPS.length<3){STOPS.push([c.x,c.z,atan2(-d.dx*side,-d.dz*side)])}break}}
    // rows of trees whose crowns meet: maples along the brownstones, birches among the modern houses
    for(const[id,x0,x1,k]of[['st5',139,241,4],['st6',139,241,4],['st0',139,241,5],['st1',139,241,5],['st1',-80,20,3],['st5',-80,20,3]]){const q=byId[id],z=q.pts[0][1];for(let s=sAt(id,x0,z)+3,n=0;s<sAt(id,x1,z);s+=9.5,n++)for(const side of[-1,1]){const p=sideAt(q,s+side*2,side,.8);if(!other(q,p,4)&&okAt(p.x,p.z,.7)){hold(p.x,p.z,.7);WALKT.push({x:p.x,z:p.z,k,s:.62})}}}
    // the streets without cars: down the middle trees with benches round them, terraces, racks of bicycles, and iron posts where cars must stop
    for(const q of roads)if(q.kind==='walkst'){let n=floor(r()*4);for(let s=12;s<q.len-11;s+=6.4){const p=along(q,s),yaw=atan2(p.dx,p.dz);if(roadsAt(p.x,p.z).some(o=>o.r!==q&&o.e<3.4))continue;const k=n++%6,o=(n%2?1:-1)*1.1,X=p.x-p.dz*o,Z=p.z+p.dx*o;
        if(k===0||k===3){WALKT.push({x:p.x,z:p.z,k:n%4?4:5});hold(p.x,p.z,.8);for(const e of[-1,1])prop('bench',p.x+p.dx*2*e,p.z+p.dz*2*e,yaw+PI/2*e,{},.9)}
        else if(k===1||k===4)prop('terrace',X,Z,yaw+r()*3,{v:floor(r()*4)},1.5);else if(k===2){prop('bikerack',X,Z,yaw+PI/2,{},1.1);for(const e of[-.8,0,.8])if(r()<.8)prop('bike',X+p.dx*e,Z+p.dz*e,yaw+PI,{c:any(BIKES),v:r()<.4?1:0,force:1},.2)}else{prop('planter',X,Z,yaw,{v:floor(r()*3)},.8);prop('planter',X+p.dx*1.7,Z+p.dz*1.7,yaw,{v:floor(r()*3)},.8)}}
      for(const e of[0,1])for(const o of[-3.3,-1.1,1.1,3.3]){const s=e?q.len-10.6:10.6,p=along(q,s),x=p.x-p.dz*o,z=p.z+p.dx*o;if(!roadsAt(x,z).some(t=>t.r!==q&&t.e<1))prop('bollard',x,z,0,{},.25)}}
    oldStreets({prop,byId,along,sideAt,r,any});airStreets({prop});
    // behind the houses
    const B=[];for(let k=0;k<3;k++)for(let i=0;i<6;i++)if(byId['al'+k+'_'+i])B.push({x0:AV[k]+7,x1:AV[k+1]-7,z0:ST[i],z1:ST[i+1],alley:(ST[i]+ST[i+1])/2-(k===1&&i===2?2.5:0)});yards(YD,B,{lots,prop,fence,hold,mul,toW,okAt,corners:1});
    // what is left standing along the alleys, against whatever closes them in
    for(const q of roads)if(q.kind==='backlane')for(const side of[-1,1])for(let s=10+r()*6;s<q.len-9;s+=11+r()*13){const k=any(['dumpster','pallets','bin','woodcrates','boxes','bin','planks']),p=sideAt(q,s,side,k==='bin'?.4:.7);if(!other(q,p,2))prop(k,p.x,p.z,p.yaw+(r()<.2?r()*.5:0),k==='dumpster'?{c:any(['#2f5140','#4a4f56','#5a3a2a'])}:{},k==='dumpster'?1.3:.7)}
    // the square: the bandstand in the middle, benches round the lawns, tables by the towers
    const sq=areas.find(a=>a.k==='plaza'),P=(k,x,z,yaw,o,rad)=>{const[u,v]=toW(sq,x,z);prop(k,u,v,yaw,{force:1,...o},rad??.9)};
    P('statue',0,0,0,{},1.3);for(const x of[-1,1]){P('flagpole',x*5.5,-20,0,{},.4);for(const z of[-1,1]){P('bench',x*6.4,z*13,x*PI/2,{});P('bench',x*6.4,z*17,x*PI/2,{});P('bench',x*22,z*7.6,z>0?PI:0,{});P('bin',x*6.4,z*15,0,{},.35);P('planter',x*3.4,z*4.4,0,{v:1},.6)}for(let i=0;i<3;i++)P('cafetable',x*(12+i*5),24.6,0,{v:i,u:1},1.1);P('newsbox',x*41,-23,0,{},.4)}
    P('gazebo',-24,0,PI/2,{},4);P('picnic',20,0,.3,{},1.4);P('picnic',27,1,1.4,{},1.4);P('townsign',0,-25.5,PI,{txt:'HARROW SQUARE'},1.8);
    // the riverside: benches that look at the water, picnic tables, a playground
    for(const a of areas)if(a.k==='park'&&a.x>-300){for(let z=-a.d/2+9;z<a.d/2-6;z+=17){const[u,v]=toW(a,-11,z);prop('bench',u,v,PI/2,{force:1},1);if(r()<.6){const[x,y]=toW(a,8,z+6);prop(any(['picnic','picnic','bikerack']),x,y,r()*3,{force:1},1.4)}}
      const N=a.z>0,[u,v]=toW(a,7,N?-30:34);prop(N?'playset':'gazebo',u,v,0,{force:1},4);if(N){const[x,y]=toW(a,6,-14);prop('swing',x,y,0,{force:1},1.9);const[c,d]=toW(a,8,-42);prop('seesaw',c,d,.4,{force:1},1.6)}
      for(const e of[-1,1]){const[c,d]=toW(a,13,e*(a.d/2-6));prop('townsign',c,d,PI/2,{txt:'RIVERSIDE PARK',force:1},1.6)}}
    // basketball behind the garage
    const c=areas.find(a=>a.k==='court');for(const s of[-1,1]){const[u,v]=toW(c,s*11,0);prop('hoop',u,v,-s*PI/2,{force:1},.8)}
    // roadworks and cones
    for(const[id,s]of[['av0_4',38],['st1',120]]){const q=byId[id];for(let i=0;i<4;i++){const p=sideAt(q,s+i*2.2,1,-1.6);prop(i%2?'cone':'barrier',p.x,p.z,p.yaw+PI/2,{force:1},.5)}}},
  cars({roads,car,pick,CARC,KD,r0,sideAt,along,crossAt,roadsAt,driveAt,bridgeAt}){
    // city buses wait at the stops
    for(const[x,z,yaw]of STOPS)car('bus',null,x,z,yaw);
    const wide=STOPS.map(([x,z])=>({x,z,w:1})),near=(x,z,w)=>wide.some(o=>(w||o.w)&&hypot(o.x-x,o.z-z)<14.5&&abs(o.z-z)>4); // across from a bus, a truck or a van nobody parks: there cars can pass each other
    for(const r of roads)if(/^(av|st)$/.test(r.kind))for(let s=15;s<r.len-14;s+=6.9)for(const side of[-1,1]){if(r.kind!=='st'||r0()>.5||crossAt(r,s,6))continue;const p=along(r,s),q=sideAt(r,s,side,-1.12);if(STOPS.some(b=>hypot(b[0]-q.x,b[1]-q.z)<9.5)||roadsAt(q.x,q.z).some(o=>o.r!==r&&o.e<6)||bridgeAt(q.x,q.z,4))continue;const t=r0(),k=t<.08?'boxtruck':t<.36?'taxi':pick(KD),col=t>=.08&&t<.36?null:pick(CARC),w=/truck|van/.test(k);if(near(q.x,q.z,w))continue;if(car(k,col,q.x,q.z,atan2(-p.dx*side,-p.dz*side)))wide.push({x:q.x,z:q.z,w})}
    for(const[x,z,yaw,k]of YD.bays)car(k||pick(KD),pick(CARC),x,z,yaw)}
};
