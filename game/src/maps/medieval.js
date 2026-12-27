// Aldermoor: a castle on its hill and the market village at its foot. One dirt road through the village, a square with stalls round the
// well, timber houses shoulder to shoulder, a river with a mill, fields and paddocks outside, wood on the hills. No engines, no wires,
// no paint: old:1 takes the street furniture of the other maps away (town.js) and this file sets its own.
import {FC,W0,B0,STALL} from '../castle.js';
const {min,max,abs,hypot,sin,cos,floor,PI,atan2,exp}=Math,H2=PI/2;
export const CAS={x:40,z:-190,h:21}; // the middle of the ward and its height over the village
const LK={x:-262,z:222,rx:96,rz:64},SQ={x:-6,z:46,w:58,d:40};
const cd=(x,z)=>hypot(max(0,abs(x-CAS.x)-40),max(0,abs(z-CAS.z)-35)); // metres from the edge of the level hilltop
const wob=(x,z,vn)=>(vn(x/40+3,z/40+8)-.5)*16;
const flat=(x,z,vn)=>exp(-(((x+10)/230)**2+((z-60)/130)**2)*1.2);
const homeOf=[];let horses=[];
export const medieval={
  id:'medieval',name:'Aldermoor',about:'A castle you can walk all round on its walls, a market village, farms and a river',size:900,start:'main',spawn:{x:-2,z:66,yaw:-.16},
  old:1,exact:1,noJetties:1,swap:{vinyl:'thatch'},crowd:1,
  match:{x:0,z:-20,r:385,high:270},
  era:'medieval',folk:(x,z,r)=>cd(x,z)<30?r()<.7?'guard':'tunic':r()<.1?'guard':'tunic', // who wears what (COSTUME in body.js)
  rifts:[['Hill arch',150,-236],['Mill arch',-196,96],['Wood arch',-300,-250],['Field arch',300,190],['River arch',-150,320]],
  homes:[[/^mcot\//,120,'The thatched cottage'],[/^mhouse\/th_two/,260,'The timber house'],[/^mhouse\/th_wide/,420,'The merchant’s house']],
  todo:['favor','home','hunt','realm','dinner','six','thief','company','fish'],
  kinds:{main:{w:6.6,walk:null,mark:'none',kerb:0,dirt:1},lane:{w:4.6,mark:'none',dirt:1},track:{w:3.2,mark:'none',dirt:1}},
  lampEvery:{lane:0,main:0,road:0},
  // the watch: at the gate, before the keep and the hall, up on the walls and in the winch room's doorways
  posts:()=>[[-3.6,33.4,PI],[3.6,33.4,PI],[10.6,-3.6,PI],[14.4,-3.6,PI],[-14.6,-9.6,PI],[-17,26.9,PI,W0],[17,26.9,PI,W0],[-31.9,4,H2,W0],[31.9,-6,-H2,W0],[8,-26.9,0,W0]].map(([x,z,yaw,y])=>({x:CAS.x+x,z:CAS.z+z,yaw,y:y==null?undefined:CAS.h+y,costume:'guard'})).concat([[33,-172,2.4],[-318,-122,1],[20,31,.8]].map(([x,z,yaw])=>({x,z,yaw,wizard:1}))), // and three wizards: in the ward, at a camp in the wood, on the square
  roads(road,byId){
    road('main','KING’S ROAD','main',[[-450,34],[-360,52],[-260,38],[-170,44],[-90,58],[-6,62],[70,56],[150,66],[240,48],[340,66],[450,40]]);
    road('castle','CASTLE LANE','lane',[[8,60],[12,20],[34,-20],[74,-52],[72,-88],[44,-112],[40,-152]],{a:'main'});
    road('church','CHURCH LANE','lane',[[-86,58],[-92,12],[-70,-34],[-14,-48],[36,-20]],{a:'main',b:'castle'});
    road('south','MILL LANE','lane',[[62,56],[66,110],[58,176],[84,250],[130,330],[150,450]],{a:'main'});
    road('back','TANNERS ROW','lane',[[-104,58],[-96,104],[-40,122],[20,118],[65,112]],{a:'main',b:'south'});
    road('farm','LONG ACRE','track',[[148,64],[166,130],[226,176],[300,170],[340,110],[326,62]],{a:'main',b:'main'});
    road('mill','RIVERSIDE','track',[[-262,38],[-272,90],[-240,140],[-160,150],[-96,104]],{a:'main',b:'back'});
    road('wood','FORESTERS WAY','track',[[-268,38],[-288,-60],[-250,-160],[-160,-220],[-70,-250],[0,-262]],{a:'main'});
    road('hill','SHEPHERDS WAY','track',[[74,-60],[150,-84],[230,-130],[270,-230],[240,-330],[150,-450]],{a:'castle'})},
  lake:{...LK,name:'Mill Pond'},
  creeks:[[[-430,-450],[-392,-350],[-340,-270],[-330,-180],[-226,-120],[-196,-40],[-200,40],[-206,100],[-236,170],[-256,204]]],
  creekW:(x,z,vn)=>3.4+1.6*vn(x/31+5,z/31+8),
  // a wide valley, the castle hill with a dry ditch cut round its top, higher ground to the north and at the rim
  land(x,z,vn,sm){let h=(vn(x/190+4.2,z/190+9.1)-.5)*9+(vn(x/90+31,z/90+3)-.5)*3+9*exp(-(((x-300)/150)**2+((z+300)/150)**2))+7*sm(-120,-420,z);const f=flat(x,z,vn);h=h*(1-.8*f);
    const d=cd(x,z),n=70+36*sm(-60,40,z-CAS.z),k=1-sm(0,n,d+wob(x,z,vn)*sm(14,40,d));h=h*(1-k)+CAS.h*k;if(d===0)return CAS.h;
    const way=z<CAS.z?1:sm(3.6,7,abs(x-CAS.x));if(d<22)h=h*(1-sm(22,14,d))+CAS.h*sm(22,14,d)*1-3.6*sm(1.5,5.5,d)*sm(15,9,d)*way;return h},
  rough:(x,z,{noise,a,roadD,sm})=>cd(x,z)<1?0:(noise(x/34+40,z/34+2)-.5)*1.4*sm(0,30,cd(x,z))+(a>0?a*36*(.35+noise(x/90+8,z/90+21))*(.05+.95*sm(8,90,roadD(x,z))):0),
  areas(area){area('ward',CAS.x,CAS.z,80,70);area('square',SQ.x,SQ.z-14,SQ.w,SQ.d-10,0);area('paddock',196,20,54,40,.05);area('paddock',-150,98,46,34,-.1);area('yard',-96,-66,40,30,.2)},
  fields:[['wheat',250,112,92,60,.1],['wheat',118,196,60,86,-.1],['wheat',-10,190,88,84,.05],['wheat',-10,286,96,70,-.06],['pasture',210,232,90,70,.1],['wheat',236,-24,100,64,-.12],['pasture',-120,220,86,80,.1],['wheat',-300,-6,50,60,.05]],
  mx:x=>x,
  busy:(x,z)=>abs(x-SQ.x)<28&&z>SQ.z-27&&z<SQ.z+12||abs(x-CAS.x)<34&&abs(z-CAS.z)<29,
  lots({fill,one,byId,sAt,putLot,land,lots}){
    const X=CAS.x,Z=CAS.z,y=CAS.h,P=(k,x,z,yaw)=>putLot(k,X+x,Z+z,yaw,{y,tag:k}),a=31.65,b=26.65;
    // the castle: towers, the walls between them, gatehouse; keep, hall, stable and barracks round the ward
    P('cas_corner',-a,-b,0);P('cas_corner',a,-b,-H2);P('cas_corner',a,b,PI);P('cas_corner',-a,b,H2);P('cas_wall_n',0,-b,0);P('cas_wall_e',a,0,-H2);P('cas_wall_e',-a,0,H2);P('cas_wall_s',-17.5,b,PI);P('cas_wall_s',17.5,b,PI);P('cas_gate',0,b,0);
    P('cas_keep',12.5,-13.5,0);P('cas_hall',-14.6,-16.6,0);const st=P('stable_m',24.2,9,-H2);P('barracks',-24.6,8,H2);
    const L=id=>byId[id].len,M=x=>sAt('main',x,55),S={set:1.5,gap:.45,back:5,reach:9};
    // round the square
    one('main',M(-6),1,'tavern_m',{set:2.4,gap:1,back:4});one('church',sAt('church',-90,8),1,'church_m',{set:5,gap:2,back:3});one('main',M(98),-1,'smithy_m',{set:2.2,gap:1.5,back:3});one('main',M(98),1,'stable_m',{set:4.5,gap:2,back:3});
    fill('main',1,M(-96),M(-18),'mhouse',S);fill('main',1,M(8),M(56),'mhouse',S);fill('main',1,M(110),M(146),['mhouse','mcot'],S);fill('main',-1,M(-84),M(-38),'mhouse',S);fill('main',-1,M(18),M(88),'mhouse',S);fill('main',-1,M(108),M(150),['mhouse','mcot'],{...S,gap:1.5});fill('main',-1,M(-150),M(-100),['mcot','mhouse'],{...S,gap:2,set:2.5});fill('main',1,M(-168),M(-112),['mcot','mhouse'],{...S,gap:2,set:2.5});
    for(const s of[1,-1]){fill('castle',s,s>0?12:84,92,'mhouse',{...S,set:1.2});fill('church',s,14,-8,['mhouse','mcot','mhouse'],{...S,set:1.4,gap:1});fill('back',s,10,-10,['mcot','mhouse','mcot'],{...S,set:2,gap:1.6});fill('south',s,12,60,['mhouse','mcot'],{...S,set:2,gap:1.4})}
    for(const[k,x,z,w]of[['th_two',-30,5.5,0],['th_wide',-21.4,5.6,0],['th_tall',-13.2,5,0],['th_bake',-5.9,5.4,0],['th_tall',30.6,23,-H2],['th_two',30.4,30.4,-H2],['th_wide',-42.6,27,H2]])putLot(k,x,z,w,{tag:'mhouse'});
    // farms, the mills, cottages in the wood
    for(const[id,s,sd]of[['farm',40,1],['farm',150,-1],['farm',250,1],['south',150,-1],['south',262,1],['mill',150,-1],['hill',120,1],['main',M(268),-1],['main',M(-330),1]]){if(one(id,s,sd,'mcot',{set:7,gap:4,back:8}))one(id,s+24,sd,'barn_m',{set:9,gap:2,back:3})}
    one('south',118,1,'windmill_m',{set:9,gap:3,back:3});one('hill',210,-1,'windmill_m',{set:9,gap:3,back:3});one('farm',92,1,'stable_m',{set:6,gap:2,back:3});one('mill',70,1,'th_wide',{set:5,gap:2,back:2});
    for(const[id,s,sd]of[['wood',90,1],['wood',180,-1],['wood',300,1],['hill',300,1],['hill',380,-1]])one(id,s,sd,'mcot',{set:9,gap:4,back:6});
    // horses to ride: one before the tavern, three in every stable, some in the paddocks
    horses=[[1.5,65.4,1.57,{coat:'bay'}],...lots.filter(l=>l.plan==='stable_m').flatMap(l=>[0,2,4].map(i=>{const[u,v]=STALL(i),c=cos(l.yaw),n=sin(l.yaw);return[+(l.x+u*c+v*n).toFixed(2),+(l.z-u*n+v*c).toFixed(2),l.yaw]})),...[[196,20],[206,14],[-150,98],[-158,92],[210,232],[226,240]].map(([x,z],i)=>[x,z,i*1.3])]},
  get horses(){return horses}, // [x, z, yaw, {coat}], see horses.js
  light:()=>false,
  poles:()=>false,
  ground(x,z,o,a,vn){if(a?.k==='ward')return abs(x-CAS.x)<33&&abs(z-CAS.z)<28?vn(x/3.1,z/3.1)<.36?'grass_ground':'dirt':'grass_ground';if(a?.k==='square')return'dirt';if(a?.k==='paddock')return vn(x/6+2,z/6)<.4?'dirt':'grass_ground';const d=cd(x,z);if(d>4&&d<11&&vn(x/4,z/4)<.55)return'dirt';return null},
  // the square is paved with stone, and so is the way from the gate to the hall and the keep
  paved:()=>[{m:'stone',x:SQ.x,z:SQ.z-12,yaw:0,x0:-26,x1:26,z0:-13,z1:22},{m:'stone',x:CAS.x,z:CAS.z,yaw:0,x0:-2.6,x1:2.6,z0:-3,z1:36},{m:'stone',x:CAS.x,z:CAS.z,yaw:0,x0:-19,x1:19,z0:-9.6,z1:-1.6}],
  open:(x,z)=>{const w=14*sin(x/23+z/41)+9*sin(z/17-x/29+1);return cd(x,z)<56+w||abs(x-40)<95+w&&z>-135&&z<-60||x>-165+w&&x<165+w&&z>-78+w&&z<150+w||x>150&&x<330+w&&z>-62+w&&z<270+w||x>-60+w&&x<150&&z>140&&z<330+w},
  tree:(k,c)=>c<.42?3:c<.6?4:c<.74?2:c<.9?5:6,
  trees:()=>[[2,-66],[-52,-6],[-118,30],[92,96],[-26,140],[36,150],[-60,-78],[170,-20],[-176,70],[58,-168],[23,-168]].map(([x,z],i)=>({k:i<9?3:4,x,z})),
  parks:()=>[],
  exits:[['main',0],['main',1]],
  cars(){},
  streets({roads,byId,lots,areas,prop,props,sideAt,toW,other,mul,okAt,lotAt,roadsAt,waterD,heightAt,f3,LY,fence,hold}){
    const r=mul(4711),any=a=>a[floor(r()*a.length)],P=(k,x,z,yaw,o={},m=.9)=>prop(k,x,z,yaw,{force:1,...o},m),W=(k,x,z,yaw,o,m)=>P(k,CAS.x+x,CAS.z+z,yaw,o,m);
    // the ward
    W('well',-3.5,6,0,{},1.5);for(const[x,z,v]of[[-4.2,-2.2,0],[4.2,-2.2,1],[-4.2,18,0],[4.2,18,1]])W('standard',x,z,0,{v},.4);for(const[x,z]of[[-3.6,22.6],[3.6,22.6],[-9,-7.6],[5.2,2],[-19,-7.8]])W('brazier',x,z,0,{},.5);
    for(const x of[8,11,14])W('archery',x,20.5,PI,{},.8);W('oldcart',-9,14,.5,{v:1},1.8);W('oldcart',17,2.5,1.9,{v:0},1.8);W('haystack',19.4,20,0,{},2);W('woodtrough',17.6,9,H2,{},1);W('hitchrail',17.6,13.4,H2,{},1.4);W('woodpile',-12,-7.4,0,{},.9);W('crates',-17.6,16.5,1,{},.9);W('barrel',-16.6,18.2,0,{},.4);W('barrel',-17.3,18.7,0,{},.4);
    // the causeway
    for(const s of[-1,1])for(const z of[41,48])W('brazier',s*4.6,z,0,{},.5);for(const s of[-1,1])W('standard',s*4.4,37,0,{v:s<0?0:1},.4);
    // the market
    const Q=(k,x,z,yaw,o,m)=>P(k,SQ.x+x,SQ.z+z,yaw,o,m);Q('well',0,-11,0,{},1.5);[[-17,-19,0],[-11,-20,0],[-5,-20.5,0],[5,-20,0],[-21,-12,H2],[-21,-6,H2],[21,-13,-H2]].forEach(([x,z,y],i)=>Q('marketstall',x,z,y,{v:i},1.7));Q('pillory',9,-9,.4,{},1.5);Q('oldcart',-10,-4,1.1,{v:1},1.8);Q('oldcart',17,-4,-.6,{v:0},1.8);Q('fingerpost',5,3.5,0,{txt:'CASTLE|MILL'},.4);for(const x of[-24,24])Q('standard',x,-1,0,{v:x<0?0:1},.4);for(const[x,z]of[[-15,-10],[-14,-11.5],[9.5,-17],[8.6,-18]])Q(any(['barrel','woodcrates']),x,z,r()*3,{},.5);
    // along the streets: what stands before a house
    for(const l of lots){if(l.setback>=20)continue;const w=l.e.x1-l.e.x0,F=(k,x,off,yaw=0,o={},m=.5)=>{const[u,v]=toW(l,x,l.e.z1-.35+off);return prop(k,u,v,l.yaw+yaw,o,m)},B=(k,x,off,yaw=0,o={},m=.7)=>{const[u,v]=toW(l,x,l.e.z0-off);return prop(k,u,v,l.yaw+yaw,o,m)};
      if(/^th_|tavern/.test(l.plan)){const sd=l.front>0?-1:1;if(r()<.6)F(any(['barrel','barrel','bench','woodcrates']),sd*(w/2-1.4),.35,0,{},.5);if(r()<.3)F('oldlantern',-sd*(w/2-.4),.7,0,{},.25);if(r()<.7)B('woodpile',(r()-.5)*w*.6,.9,0,{},.9);if(r()<.35)B('beanrow',(r()-.5)*w*.6,3,0,{v:floor(r()*4)},1.3);if(r()<.3)B('basket',(r()-.5)*w*.6,.9)}
      if(l.plan==='tavern_m'){F('hitchrail',4.4,1.5,0,{},1.4);F('bench',-3.6,.5,PI,{},.9);F('barrel',2.2,.4,0,{},.4)}
      if(l.plan==='stable_m'){F('woodtrough',-3,1.4,0,{},1);F('hitchrail',3,1.7,0,{},1.4)}if(l.plan==='smithy_m'){F('stocks_logs',w/2+1.2,-3,0,{},1.6);F('woodtrough',-w/2-.9,-2,H2,{},.9)}
      if(l.plan==='barn_m'){F('oldcart',4.6,2.4,.3,{v:0},1.8);F('haystack',-w/2-2.6,-1,0,{},1.9)}
      if(l.plan==='church_m')for(let i=0;i<14;i++){const[u,v]=toW(l,(i%2?1:-1)*(7+(i%3)*1.9),-8+floor(i/2)*2.3);if(okAt(u,v,.4))prop('woodcross',u,v,l.yaw,{},.4)}}
    // paddocks and pastures behind rails, hay in the fields
    for(const a of areas){if(a.k!=='paddock'&&!(a.k==='field'&&a.crop==='pasture'))continue;const e=a.e,g=5;for(const[p,q]of[[[e.x0,e.z0],[e.x1,e.z0]],[[e.x1,e.z0],[e.x1,e.z1]],[[e.x1,e.z1],[g/2,e.z1]],[[-g/2,e.z1],[e.x0,e.z1]],[[e.x0,e.z1],[e.x0,e.z0]]])fence([p,q],a,'rail');const[u,v]=toW(a,e.x0+3,e.z0+3);P('woodtrough',u,v,a.yaw,{},1);const[c,d]=toW(a,e.x1-5,e.z0+5);P('haystack',c,d,0,{},1.9)}
    for(const a of areas)if(a.k==='field'&&a.crop==='wheat')for(let i=0;i<2;i++){const[u,v]=toW(a,(i?1:-1)*(a.w/2-1),(r()-.5)*a.d);prop('haystack',u,v,0,{},2)}
    // the mill wheel stands where the river passes the house nearest to it; camps and wood piles in the forest
    for(const[x,z]of[[-296,-30],[-262,-168],[-120,-246],[252,-262],[226,-330]]){if(!okAt(x,z,2))continue;prop('stocks_logs',x,z,r()*3,{},1.7);prop('oldcart',x+5,z+2,r()*6,{v:2},1.8)}for(const[x,z]of[[-330,-130],[300,-190],[110,300]]){prop('tent',x,z,r()*6,{},1.8);prop('campfire',x+3.2,z+.8,0,{},.8);prop('logseat',x+3.4,z+2.5,.2,{},.8)}
    for(const x of[-150,-128,128,170,214,-214,-250])for(const s of[-1,1]){const q=sideAt(byId.main,byId.main.len*(x+450)/900,s,1.1);if(!other(byId.main,q,3)&&r()<.75)prop(any(['oldlantern','woodtrough','oldcart']),q.x,q.z,q.yaw+(r()<.5?H2:0),{v:floor(r()*3)},.9)}
    // something to duck behind on the open ways and slopes: a laden cart, hay, a pile of logs, casks
    for(const[id,a,b,g]of[['main',14,900,34],['castle',100,190,26],['south',70,520,36],['farm',20,900,46],['mill',14,600,48],['wood',30,900,60],['hill',16,900,60]]){const R=byId[id];let i=0,sd=1;for(let s=a+r()*6;s<min(b,R.len-16);s+=g*(.8+r()*.4)){sd=-sd;const q=sideAt(R,s,sd,1.5);if(other(R,q,3)||lotAt(q.x,q.z,2.5)||!okAt(q.x,q.z,1.2))continue;prop(['oldcart','haystack','stocks_logs','woodcrates'][i++%4],q.x,q.z,q.yaw+(r()-.5)*.8,{v:i%3},1.7)}}
    for(let i=0,n=0;i<300&&n<26;i++){const a=r()*PI*2,d=62+r()*66,x=CAS.x+cos(a)*d,z=CAS.z+sin(a)*d;if(!okAt(x,z,2.4)||lotAt(x,z,4))continue;if(prop(['haystack','stocks_logs','haystack','oldcart'][n%4],x,z,r()*6,{v:n%3},2)!==0)n++}
    let d=30;const an=-.4;while(waterD(LK.x+cos(an)*d,LK.z+sin(an)*d)<2.5&&d<200)d+=1;prop('rowboat',LK.x+cos(an)*d,LK.z+sin(an)*d,.4,{force:1,dry:1},1.6)}
};
