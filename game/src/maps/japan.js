// Sakuradani, the valley of the cherry trees: a white castle on its hill, a town of wood and paper below it, a river lined with cherries
// in full bloom, a temple with a five-storeyed pagoda in the west, a shrine at the end of a row of red gates in the east, thatched farms
// in the south and, in a hollow of the northern woods, the tomb where the clay army stands. No engines, no wires: old:1 (town.js).
const {min,max,abs,hypot,sin,cos,floor,PI,atan2,exp}=Math,H2=PI/2;
export const CAS={x:30,z:-226,h:18}; // the middle of the ward and its height over the town
const LK={x:-286,z:236,rx:92,rz:62},TEM={x:-214,z:-70,h:11},SHR={x:292,z:44,h:13},TOMB={x:-262,z:-306};
const HX=35.95,HZ=31.45,cd=(x,z)=>hypot(max(0,abs(x-CAS.x)-HX-5),max(0,abs(z-CAS.z)-HZ-5)); // metres from the edge of the level hilltop
const wob=(x,z,vn)=>(vn(x/40+3,z/40+8)-.5)*16;
const mound=(x,z,M,rx,rz,out,sm)=>1-sm(0,out,hypot(max(0,abs(x-M.x)-rx),max(0,abs(z-M.z)-rz)));
const nearTomb=(x,z)=>hypot(x-TOMB.x,z-TOMB.z);
let horses=[];
const CLAY=[];for(let i=0;i<3;i++)for(let k=0;k<5;k++)CLAY.push([-8+k*4,-5.2+i*4.4]); // where the clay soldiers stand in their hall
const CLOTH=['#2f3f5e','#4a3a30','#5a5c60','#3c4f3c','#5b3a4c','#7a4a3a','#6a6248','#8a3a34','#3f6a72'];
export const japan={
  id:'japan',name:'Sakuradani',about:'A white castle over a valley of cherry trees, samurai, ninjas and an army of clay',size:900,start:'main',spawn:{x:9,z:176,yaw:0},
  old:1,exact:1,noJetties:1,swap:{vinyl:'thatch',cedar:'tatami'},crowd:1,cherry:1,
  match:{x:0,z:-10,r:385,high:270},
  era:'japan',folk:(x,z,r)=>cd(x,z)<30&&r()<.75||r()<.14?'samurai':{costume:'ninja',hat:false,top:CLOTH[floor(r()*CLOTH.length)],bottom:['#2a2c33','#3a3029','#40434a'][floor(r()*3)]}, // who wears what (COSTUME in body.js)
  rifts:[['Castle arch',140,-250],['Pagoda arch',-296,-40],['Tomb arch',-330,-250],['Shrine arch',330,-30],['River arch',-140,330]],
  homes:[[/^machi\/ma_narrow/,160,'The weaver’s house'],[/^machi\/ma_house/,280,'The town house'],[/^jp_farm/,140,'The thatched farmhouse']],
  todo:['favor','home','hunt','realm','dinner','six','thief','company','fish'],
  kinds:{main:{w:7,walk:null,mark:'none',kerb:0,dirt:1},lane:{w:4.8,mark:'none',dirt:1},track:{w:3.2,mark:'none',dirt:1}},
  lampEvery:{lane:0,main:0,road:0},
  // samurai at the gates, before the keep and the temple; the clay army in its hall stands still until somebody comes too near (warriors.js)
  posts:()=>[[-3.4,HZ+4.6,PI],[3.4,HZ+4.6,PI],[-16.4,-2,PI],[-11.6,-2,PI],[13,-2.4,PI],[-24,-12,H2]].map(([x,z,yaw])=>({x:CAS.x+x,z:CAS.z+z,yaw,costume:'samurai',arm:'katana'}))
    .concat([[TEM.x-3,TEM.z+12.6,PI],[TEM.x+3,TEM.z+12.6,PI]].map(([x,z,yaw])=>({x,z,yaw,costume:'samurai',arm:'katana'})),CLAY.map(([u,v])=>({x:TOMB.x+u,z:TOMB.z+v,yaw:PI,costume:'terracotta',clay:1}))),
  postsMost:16,
  roads(road,byId){
    road('main','CHERRY ROAD','main',[[36,450],[22,350],[6,262],[8,176],[8,96],[10,10],[16,-70],[30,-132],[30,-186]]);
    road('market','MARKET STREET','lane',[[-190,52],[-110,60],[-50,58],[8,60],[80,54],[150,60],[206,52],[262,50]],{});
    road('north','LANTERN LANE','lane',[[-116,58],[-120,0],[-96,-46],[-40,-62],[15,-58],[72,-60],[116,-30],[122,20],[112,56]],{a:'market',b:'market'});
    road('temple','TEMPLE WAY','lane',[[-188,52],[-206,16],[-213,-22],[-214,-50]],{a:'market'});
    road('south','WEAVERS ROW','lane',[[-60,58],[-64,104],[8,112],[78,106],[80,54]],{a:'market',b:'market'});
    road('river','WILLOW BANK','track',[[-190,54],[-196,120],[-150,176],[-60,196],[7,198],[100,184],[180,140],[214,90],[214,54]],{a:'market',b:'market'});
    road('farm','RICE FIELD WAY','track',[[14,300],[90,310],[170,290],[240,240],[300,180],[330,110],[296,70],[262,52]],{a:'main',b:'market'});
    road('farm2','OLD FERRY WAY','track',[[14,304],[-70,318],[-150,306],[-190,330],[-250,450]],{a:'main'});
    road('tomb','TOMB PATH','track',[[-118,-10],[-150,-110],[-170,-190],[-216,-246],[-262,-272],[-262,-288]],{a:'north'});
    road('wood','PINE RIDGE WAY','track',[[120,-20],[190,-70],[236,-150],[230,-250],[150,-330],[20,-344],[-90,-330],[-190,-250]],{a:'north',b:'tomb'})},
  lake:{...LK,name:'Moon Pond'},
  creeks:[[[450,-330],[380,-250],[322,-170],[262,-70],[236,40],[238,100],[190,166],[104,212],[8,226],[-80,224],[-170,212],[-226,216]]],
  creekW:(x,z,vn)=>4.2+1.8*vn(x/31+5,z/31+8),
  // a broad valley; the castle hill, the temple's terrace, the shrine's knoll, and the long barrow behind the tomb
  land(x,z,vn,sm){const f=exp(-(((x-10)/240)**2+((z-60)/150)**2)*1.2);let h=((vn(x/190+7.2,z/190+2.1)-.5)*10+(vn(x/90+11,z/90+23)-.5)*3.5+9*sm(-150,-430,z)+8*sm(300,440,abs(x)))*(1-.82*f);
    const T=mound(x,z,TEM,30,26,46,sm),S=mound(x,z,SHR,13,12,50,sm),B=mound(x,z,TOMB,26,20,40,sm);h=h*(1-T)+TEM.h*T;h=h*(1-S)+SHR.h*S;h=h*(1-B)+4*B;h+=13*exp(-(((x-TOMB.x)/34)**2+((z-TOMB.z+52)/17)**2));
    const d=cd(x,z),k=1-sm(0,76,d+wob(x,z,vn)*sm(14,40,d));h=h*(1-k)+CAS.h*k;return d===0?CAS.h:h},
  rough:(x,z,{noise,a,roadD,sm})=>cd(x,z)<1?0:(noise(x/34+40,z/34+2)-.5)*1.4*sm(0,30,cd(x,z))*sm(20,60,nearTomb(x,z))+(a>0?a*38*(.35+noise(x/90+8,z/90+21))*(.05+.95*sm(8,90,roadD(x,z))):0),
  areas(area){area('ward',CAS.x,CAS.z,HX*2+8,HZ*2+8);area('square',30,78,34,24,0);area('grove',TEM.x,TEM.z+2,70,60);area('paddock',150,-14,44,34,.1)},
  fields:[['wheat',92,268,96,54,.05],['wheat',206,196,66,60,-.5],['wheat',-70,270,96,58,.04],['pasture',-110,364,80,56,.1],['wheat',120,366,110,70,-.08],['wheat',290,300,80,80,.2],['pasture',-300,86,60,70,.05]],
  mx:x=>x,
  busy:(x,z)=>abs(x-30)<18&&abs(z-78)<13||abs(x-CAS.x)<HX&&abs(z-CAS.z)<HZ||nearTomb(x,z)<17,
  lots({fill,one,byId,sAt,putLot,land,lots}){
    const X=CAS.x,Z=CAS.z,y=CAS.h,P=(k,x,z,yaw,o)=>putLot(k,X+x,Z+z,yaw,{y,tag:k,...o});
    // the castle: turrets on the corners, white walls between, the gate towards the town; keep, palace, stable, garden
    for(const sx of[-1,1])for(const sz of[-1,1])P('jp_turret',sx*HX,sz*HZ,sz>0?0:PI);
    const run=(ax,at,from,to,yaw)=>{let u=from;const n9=floor((to-from+.6)/9);let rest=to-from-n9*9;for(let i=0;i<n9;i++){P('jp_wall',ax==='x'?u+4.5:at,ax==='x'?at:u+4.5,yaw);u+=9}if(rest>2.2)P('jp_walls',ax==='x'?to-2.25:at,ax==='x'?at:to-2.25,yaw)};
    run('x',-HZ,-31.5,31.5,PI);run('z',-HX,-27,27,-H2);run('z',HX,-27,27,H2);run('x',HZ,-31.5,-9.1,0);run('x',HZ,9.1,31.5,0);P('jp_gate',0,HZ,0);
    P('jp_keep',-14,-14.4,0);P('jp_palace',17.2,-15,0);P('stable_m',-26,11.5,H2);P('jp_garden',26,8,0);
    // temple, pagoda and bell on their terrace; the shrine on the knoll; the tomb; the dojo
    putLot('jp_temple',TEM.x,TEM.z,0,{tag:'jp_temple'});putLot('jp_pagoda',TEM.x+22,TEM.z+10,0,{tag:'jp_pagoda'});putLot('jp_bell',TEM.x-20,TEM.z+14,0,{tag:'jp_bell'});putLot('jp_shrine',SHR.x+4,SHR.z,-H2,{tag:'jp_shrine'});putLot('jp_tomb',TOMB.x,TOMB.z,0,{tag:'jp_tomb'});
    const S={set:1.3,gap:.35,back:4,reach:9},Mz=z=>sAt('main',9,z),K=x=>sAt('market',x,56);
    one('north',sAt('north',-118,-10),1,'jp_dojo',{set:4,gap:2,back:3});
    // the shops round the crossing, then houses shoulder to shoulder
    const side=(id,s,a)=>{for(const k of a)if(one(id,s,k[1],k[0],{set:1.4,gap:.4,back:3}))continue};
    one('market',K(-10),1,'ma_inn',S);one('market',K(-10),-1,'ma_tea',S);one('market',K(-28),-1,'ma_smith',S);one('market',K(52),-1,'ma_sake',S);one('main',Mz(36),1,'ma_silk',S);one('main',Mz(36),-1,'ma_tea',S);one('market',K(-26),1,'ma_silk',S);one('main',Mz(130),1,'ma_inn',S);one('market',K(100),1,'ma_smith',S);one('market',K(100),-1,'ma_tea',S);
    for(const s of[1,-1]){fill('main',s,Mz(184),Mz(-50),'machi',S);fill('market',s,K(-172),K(-30),'machi',S);fill('market',s,K(60),K(196),'machi',S);fill('north',s,14,-14,'machi',{...S,gap:.8});fill('south',s,12,-12,'machi',{...S,gap:.8})}
    // farms, a stable by the paddock
    one('market',K(150),-1,'stable_m',{set:5,gap:2,back:3});one('main',sAt('main',24,370),1,'stable_m',{set:5,gap:2,back:3});
    for(const[id,s,sd]of[['farm',46,-1],['farm',150,1],['farm',240,-1],['farm',330,1],['farm2',50,1],['farm2',130,-1],['farm2',220,1],['main',sAt('main',30,410),-1],['river',70,1],['river',400,-1],['wood',90,1],['wood',330,-1],['wood',520,1],['tomb',120,-1]])one(id,s,sd,'jp_farm',{set:7,gap:4,back:6});
    for(const[id,s,sd]of[['river',160,-1],['farm',420,-1],['wood',240,-1]])one(id,s,sd,'jp_garden',{set:4,gap:2,back:3});
    horses=[[4.4,70,1.57,{coat:'bay'}],...lots.filter(l=>l.plan==='stable_m').flatMap(l=>[0,2,4].map(i=>{const u=-6.4+i*3.2,v=-.6,c=cos(l.yaw),n=sin(l.yaw);return[+(l.x+u*c+v*n).toFixed(2),+(l.z-u*n+v*c).toFixed(2),l.yaw]})),...[[150,-14],[158,-8],[-110,364],[-300,86]].map(([x,z],i)=>[x,z,i*1.3])]},
  get horses(){return horses},
  light:()=>false,
  poles:()=>false,
  ground(x,z,o,a,vn){if(a?.k==='ward')return abs(x-CAS.x)<HX+1&&abs(z-CAS.z)<HZ+1?vn(x/5,z/5)<.62?'gravel':'grass_ground':'grass_ground';if(a?.k==='square')return'dirt';if(a?.k==='grove')return vn(x/7,z/7)<.6?'gravel':'grass_ground';if(a?.k==='paddock')return vn(x/6+2,z/6)<.4?'dirt':'grass_ground';if(nearTomb(x,z+0)<23&&z>TOMB.z)return vn(x/4,z/4)<.75?'dirt':'grass_ground';return null},
  paved:()=>[{m:'stone',x:CAS.x,z:CAS.z,yaw:0,x0:-2.6,x1:2.6,z0:-2,z1:36},{m:'stone',x:CAS.x,z:CAS.z,yaw:0,x0:-20,x1:22,z0:-4.4,z1:1},{m:'stone',x:TEM.x,z:TEM.z,yaw:0,x0:-2.6,x1:2.6,z0:10.6,z1:26},{m:'stone',x:TEM.x,z:TEM.z,yaw:0,x0:-18,x1:20,z0:16.6,z1:19.6}],
  open:(x,z)=>{const w=14*sin(x/23+z/41)+9*sin(z/17-x/29+1);return cd(x,z)<34+w||abs(x-26)<80+w&&z>-170&&z<-60||x>-176+w&&x<200+w&&z>-90+w&&z<232+w||x>-180+w&&x<340+w&&z>220&&z<420+w||x>180&&x<330&&z>-20+w&&z<240||hypot(x-TEM.x,z-TEM.z)<44+w*.4||hypot(x-TOMB.x,z-TOMB.z-8)<30||x<-240&&x>-345&&z>40+w&&z<140+w},
  tree:(k,c)=>c<.24?'sakura':c<.44?'bamboo':c<.62?0:c<.78?1:c<.9?4:2,
  // the cherries: along the road to the castle, on both banks of the river, round the temple and in the ward
  trees(){const L=[],r=(s=>()=>(s=s*16807%2147483647)/2147483647)(8713),add=(x,z,k='sakura',s=1)=>L.push({k,x:+x.toFixed(2),z:+z.toFixed(2),s:+(s*(.86+r()*.3)).toFixed(3)});
    for(let z=430;z>196;z-=11.5)for(const s of[-1,1]){const c=z>350?22+(z-350)*.14:z>262?6+(z-262)*.182:7;add(c+s*(7.6+r()*1.4),z+r()*2)}for(let z=-66;z>-176;z-=11)for(const s of[-1,1])add(16+(min(-70,z)+70)*-.226+s*(8.4+r()*1.4)-(z<-132?0:0),z+r()*2);
    const C=japan.creeks[0];for(let i=2;i<C.length-1;i++){const[a,b]=[C[i],C[i+1]],l=hypot(b[0]-a[0],b[1]-a[1]),n=floor(l/12.5);for(let k=0;k<n;k++)for(const s of[-1,1]){const t=(k+.5+r()*.3)/n,q=s*(10.5+r()*3);add(a[0]+(b[0]-a[0])*t-(b[1]-a[1])/l*q,a[1]+(b[1]-a[1])*t+(b[0]-a[0])/l*q)}}
    for(const[x,z,s]of[[-27,-1,1.1],[29,-4,1],[30,20,1.15],[10,22,1],[-10,22,1.05],[-30,24,1],[14,6,.9]])add(CAS.x+x,CAS.z+z,'sakura',s);for(const[x,z,s]of[[-26,2,1.2],[27,-6,1.1],[-10,20.5,1.1],[10,20.5,1.15],[30,22,1],[-30,24,1],[-22,-12,1],[17,-14,1],[0,-18,1]])add(TEM.x+x,TEM.z+z,'sakura',s);
    for(const[x,z]of[[22,72],[38,86],[-20,140],[40,150],[-60,20],[60,10],[-60,-20],[70,-20],[100,24],[-90,90],[120,96],[-140,90],[160,100],[-60,150],[60,158],[-110,130],[SHR.x-6,SHR.z-12],[SHR.x-6,SHR.z+12],[SHR.x+12,SHR.z-9],[SHR.x+12,SHR.z+10]])add(x,z);for(const[x,z]of[[TOMB.x-19,TOMB.z+14],[TOMB.x+19,TOMB.z+14],[TOMB.x-22,TOMB.z-6],[TOMB.x+22,TOMB.z-6]])add(x,z,'spruce');
    for(let i=0;i<46;i++){const a=r()*6.28,d=16+r()*15;add(TEM.x-38+cos(a)*d*.7,TEM.z-24+sin(a)*d,'bamboo')}for(let i=0;i<30;i++){const a=r()*6.28;add(-142+cos(a)*r()*17,-32+sin(a)*r()*20,'bamboo')}return L},
  parks:()=>[],
  exits:[['main',0],['farm2',1]],
  cars(){},
  streets({roads,byId,lots,areas,prop,sideAt,along,toW,other,mul,okAt,lotAt,roadsAt,waterD,fence}){
    const r=mul(6151),any=a=>a[floor(r()*a.length)],P=(k,x,z,yaw,o={},m=.9)=>prop(k,x,z,yaw,{force:1,...o},m),W=(k,x,z,yaw,o,m)=>P(k,CAS.x+x,CAS.z+z,yaw,o,m),T=(k,x,z,yaw,o,m)=>P(k,TEM.x+x,TEM.z+z,yaw,o,m),B=(k,x,z,yaw,o,m)=>P(k,TOMB.x+x,TOMB.z+z,yaw,o,m);
    // the ward: banners along the way, braziers, posts to cut at, archery
    for(const s of[-1,1])for(const[z,v]of[[8,0],[16,1],[24,0]])W('nobori',s*4.6,z,0,{v:v+(s>0?2:0)},.4);for(const[x,z]of[[-3.8,2.6],[3.8,2.6],[-19,-2.6],[-9,-2.6],[-5,37],[5,37]])W('brazier',x,z,0,{},.5);for(const x of[8.5,11,13.5])W('cutpost',x,15,PI,{},.6);for(const x of[17,20])W('archery',x,25,PI,{},.8);W('toro',22,3,0,{},.6);W('toro',30,12,0,{},.6);W('stocks_logs',-19,21,1.57,{},1.7);W('ricebales',-20,2.4,0,{},1.1);W('oldcart',-15,26,.4,{v:1},1.8);W('woodtrough',-19.4,11.5,H2,{},1);
    // the temple: a gate of its own, lanterns of stone, guardians in a row; raked gravel is left alone
    T('torii',0,26.5,0,{s:1.15},2.4);for(const s of[-1,1]){for(const z of[13.4,22])T('toro',s*3.9,z,0,{},.6);T('incense',s*0,0,0,{},0)}T('incense',0,18,0,{},.9);for(let i=0;i<6;i++)T('jizo',-14+i*1.1,-13.2,0,{},.4);T('bench',14,18.6,PI,{},.9);
    // the shrine: fifteen red gates up the hill
    const M=byId.market;for(let i=0;i<9;i++){const x=258+i*2.7;P('torii',x,SHR.z+(i<4?(4-i)*1.2:0)+.6,H2,{s:.74},.9)}for(const s of[-1,1])P('toro',SHR.x-4.4,SHR.z+s*3,0,{},.6);
    // the tomb: braziers and jars before it, broken wheels of old carts
    for(const s of[-1,1]){B('brazier',s*6,15,0,{},.5);B('brazier',s*13,15,0,{},.5);B('nobori',s*3.4,16.4,0,{v:4},.4);B('stonebeast',s*3.2,13.6,0,{},.9)}B('oldcart',-10,20,2.2,{v:2},1.8);B('crates',9,19,.4,{},.9);
    // the square: tea in the open under red parasols, a well, stalls
    for(const[x,z,w]of[[22,82,.2],[29,85,-.1],[36,81,.3]])P('teaseat',x,z,w,{},1.4);P('well',30,74,0,{},1.5);[[20,70,0],[26,68.8,0],[36,69,0],[42,73,-H2],[43,79,-H2]].forEach(([x,z,y],i)=>P('marketstall',x,z,y,{v:i},1.7));P('fingerpost',15.6,66.8,0,{txt:'CASTLE|TEMPLE'},.4);
    // torii over the main road where the town begins, and one before the castle hill
    {const p=along(byId.main,byId.main.len*0+ (450-196));P('torii',p.x,p.z,atan2(p.dx,p.dz),{s:1.5},3.4)}
    // before the houses
    for(const l of lots){if(!/^ma_|jp_farm|jp_dojo|stable/.test(l.plan))continue;const w=l.e.x1-l.e.x0,F=(k,x,off,yaw=0,o={},m=.5)=>{const[u,v]=toW(l,x,l.e.z1-.3+off);return prop(k,u,v,l.yaw+yaw,o,m)},Q=(k,x,off,yaw=0,o={},m=.7)=>{const[u,v]=toW(l,x,l.e.z0-off);return prop(k,u,v,l.yaw+yaw,o,m)},sd=r()<.5?-1:1;
      if(/^ma_/.test(l.plan)){if(r()<.5)F(any(['barrel','bucket','bonsai','bonsai','ricebales']),-(w/2-1.1),.15,0,{v:floor(r()*3)},.45);if(/tea|inn/.test(l.plan))F('teaseat',w/2+.2,1.1,0,{},1.2);if(/sake/.test(l.plan))F('ricebales',w/2-.8,.5,0,{},.8);if(/smith/.test(l.plan))F('woodtrough',-w/2+1.2,.4,0,{},.8);if(r()<.6)Q(any(['woodpile','bamboofence','ricebales']),(r()-.5)*w*.5,1.2,0,{},.9);if(r()<.35)Q('toro',(r()-.5)*w,2.6,0,{},.5);if(r()<.4)Q('bonsai',(r()-.5)*w,1,0,{v:floor(r()*3)},.5)}
      if(l.plan==='jp_farm'){F('oldcart',-w/2+1.6,1.8,.4,{v:floor(r()*3)},1.7);F('ricebales',w/2+.4,.4,0,{},.9);Q('woodpile',1,.9,0,{},.9);Q('beanrow',-3,3,0,{v:1},1.3);F('well',w/2+3,3,0,{},1.5)}
      if(l.plan==='jp_dojo'){for(const x of[-5,-2.5,2.5,5])F('cutpost',x,2.6,0,{},.6);F('nobori',-8.6,2.6,0,{v:0},.4);F('nobori',8.6,2.6,0,{v:2},.4)}if(l.plan==='stable_m'){F('hitchrail',3,1.7,0,{},1.4);F('woodtrough',-3,1.4,0,{},1)}}
    // paper lanterns along the streets, stone ones along the river and up to the temple
    for(const[id,g]of[['main',13],['market',14],['north',22],['south',22],['temple',15]]){const R=byId[id];let s=6,k=1;const e=id==='main'?along(R,0)&&sAtZ(R,along,190):6;for(s=max(6,e);s<R.len-5;s+=g){k=-k;const q=sideAt(R,s,k,.55);if(!other(R,q,2)&&!lotAt(q.x,q.z,.3))prop(id==='temple'?'toro':'lanternpost',q.x,q.z,q.yaw,{},.4)}}
    {const R=byId.river;for(let s=10;s<R.len-8;s+=24){const q=sideAt(R,s,(s/24|0)%2?1:-1,.8);if(!other(R,q,3)&&okAt(q.x,q.z,.8))prop((s/24|0)%4===3?'bench':'toro',q.x,q.z,q.yaw,{},.6)}}
    for(const a of areas){if(a.k!=='paddock'&&!(a.k==='field'&&a.crop==='pasture'))continue;const e=a.e,g=5;for(const[p,q]of[[[e.x0,e.z0],[e.x1,e.z0]],[[e.x1,e.z0],[e.x1,e.z1]],[[e.x1,e.z1],[g/2,e.z1]],[[-g/2,e.z1],[e.x0,e.z1]],[[e.x0,e.z1],[e.x0,e.z0]]])fence([p,q],a,'rail');const[u,v]=toW(a,e.x0+3,e.z0+3);P('woodtrough',u,v,a.yaw,{},1)}
    // something to duck behind on the open ways and slopes
    for(const[id,a,b,g]of[['main',12,236,34],['main',400,640,26],['farm',20,900,44],['farm2',20,900,48],['tomb',14,900,44],['wood',14,1400,58],['river',14,900,46]]){const R=byId[id];let i=0,sd=1;for(let s=a+r()*6;s<min(b,R.len-16);s+=g*(.8+r()*.4)){sd=-sd;const q=sideAt(R,s,sd,1.6);if(other(R,q,3)||lotAt(q.x,q.z,2.5)||!okAt(q.x,q.z,1.2))continue;prop(['oldcart','ricebales','stocks_logs','haystack','stonebeast'][i++%5],q.x,q.z,q.yaw+(r()-.5)*.8,{v:i%3},1.7)}}
    for(let i=0,n=0;i<300&&n<24;i++){const a=r()*PI*2,d=66+r()*60,x=CAS.x+cos(a)*d,z=CAS.z+sin(a)*d;if(!okAt(x,z,2.4)||lotAt(x,z,4))continue;if(prop(['haystack','stocks_logs','ricebales','oldcart'][n%4],x,z,r()*6,{v:n%3},2)!==0)n++}
    let d=30;const an=-.5;while(waterD(LK.x+cos(an)*d,LK.z+sin(an)*d)<2.5&&d<200)d+=1;prop('rowboat',LK.x+cos(an)*d,LK.z+sin(an)*d,.4,{force:1,dry:1},1.6)}
};
const sAtZ=(R,along,z)=>{for(let s=0;s<R.len;s+=2)if(along(R,s).z<z)return s;return 6};
