// The airfield south of Harrow: where runway, apron, buildings and aircraft lie, and what is painted on the ground. city.js puts it in.
// 4th Avenue runs on out of the city and ends at the terminal. The runway lies east to west; to the west one climbs out over the lake.
const PI=Math.PI,{abs,min,max}=Math;
const Y0=1.9,X0=-124,X1=346,RZ=386,RH=16,AP=[52,262,297,346],LINKS=[[60,90],[314,346]],TAXI=[262,346,322,346],WAY=268;
export const inAir=(x,z,m=0)=>x>X0-34-m&&x<X1+34+m&&z>254-m&&z<RZ+30+m;
const clearWay=(x,z)=>x>-235&&x<470&&abs(z-RZ)<26; // nothing tall where they climb out
export const airOpen=(x,z)=>inAir(x,z)||clearWay(x,z);
// level ground, joined softly to the land about it
export const airLevel=(x,z,h,sm)=>{const w=sm(X0-62,X0-22,x)*sm(X1+66,X1+22,x)*sm(250,264,z)*sm(RZ+60,RZ+27,z);return h+(Y0-h)*w};
export const airFlat=(x,z,sm)=>1-sm(X0-62,X0-22,x)*sm(X1+66,X1+22,x)*sm(250,264,z)*sm(RZ+60,RZ+27,z);
export function airRoads(road){road('apt','AIRPORT WAY','st',[[42,WAY],[135,WAY],[250,WAY]]);road('air','4TH AVE','st',[[135,220],[135,244],[135,WAY]],{a:'st6',b:'apt'})}
export function airLots(putLot){const o={y:Y0};putLot('ap_terminal',135,289,PI,o);putLot('ap_tower',88,284.5,PI,o);putLot('ap_hangar',184,290.5,0,o);putLot('ap_hangar2',219,290.5,0,o)}
export const airGround=(x,z)=>!inAir(x,z,-2)?null:abs(z-RZ)<RH&&x>X0&&x<X1?'asphalt':x>AP[0]&&x<AP[1]&&z>262&&z<AP[3]?'asphalt':LINKS.some(([a,b])=>x>a&&x<b)&&z>=AP[3]&&z<RZ||x>=TAXI[0]&&x<TAXI[1]&&z>TAXI[2]&&z<=TAXI[3]?'asphalt':'grass_ground';
export function airPaved(){const L=[],R=(m,x0,x1,z0,z1)=>L.push({m,x:(x0+x1)/2,z:(z0+z1)/2,yaw:0,x0:(x0-x1)/2,x1:(x1-x0)/2,z0:(z0-z1)/2,z1:(z1-z0)/2});
  R('asphalt',X0,X1,RZ-RH,RZ+RH);R('concrete',AP[0],AP[1],AP[2],AP[3]);for(const[a,b]of LINKS)R('asphalt',a,b,AP[3]-.5,RZ-RH+.5);R('asphalt',TAXI[0]-.2,TAXI[1],TAXI[2],TAXI[3]);R('concrete',108,262,WAY+6,AP[2]+.2);R('concrete',78,108.2,WAY+6,AP[2]+.2);
  for(const[x,w]of[[LINKS[0][0],-1],[LINKS[0][1],1],[LINKS[1][0],-1]])for(let i=0;i<12;i++){const v=15-(i+.5)*1.25,k=15-Math.sqrt(225-v*v);if(k>.25)R('asphalt',w<0?x-k:x,w<0?x:x+k,RZ-RH-(i+1)*1.25,RZ-RH-i*1.25+.1)} // wide mouths, so that a big one can turn
  L.push({m:'concrete',x:6,z:322,r:13,yaw:0});R('concrete',4,52.4,320,324);return L}
// what is painted: strokes [w, c, points]
const DIG={0:[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]],2:[[-1,1],[1,1],[1,0],[-1,0],[-1,-1],[1,-1]],7:[[-1,1],[1,1],[-.2,-1]],9:[[1,-1],[1,1],[-1,1],[-1,0],[1,0]]};
export function airPaint(){const L=[],S=(w,c,...p)=>{p.w=w;p.c=c;L.push(p)},seg=(w,c,a,b)=>{const n=max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8)),P=[];for(let i=0;i<=n;i++)P.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);S(w,c,...P)},W='white',Y='yellow';
  for(const s of[-1,1])seg(.45,W,[X0+2,RZ+s*(RH-1)],[X1-2,RZ+s*(RH-1)]);for(let x=X0+44;x<X1-52;x+=17)seg(.5,W,[x,RZ],[x+10,RZ]);
  for(const e of[1,-1]){const x=e>0?X0:X1,at=d=>x+e*d;for(let i=0;i<10;i++){const z=RZ+(i<5?-13+i*2.45:3.2+(i-5)*2.45);seg(1.25,W,[at(5),z],[at(19),z])}
    // read by who comes in: up is the way one lands
    (e>0?'09':'27').split('').forEach((d,i)=>S(.95,W,...DIG[d].map(([u,v])=>[at(29+v*4.2),RZ+e*((i?1:-1)*3.1+u*1.7)])));for(const s of[-1,1])seg(3,W,[at(62),RZ+s*6],[at(82),RZ+s*6])}
  seg(.18,Y,[AP[0]+6,337],[330,337]);for(const[a,b]of LINKS){const x=(a+b)/2;seg(.18,Y,[x,337],[x,RZ-2]);for(const d of[0,.7])seg(.3,Y,[a+1,RZ-RH-9+d],[b-1,RZ-RH-9+d])}for(const x of[135,184,219])seg(.18,Y,[x,305],[x,337]);
  for(const x of[112,158])seg(.14,'red',[x,299],[x,333]);S(.3,Y,...Array.from({length:25},(_,i)=>[6+Math.sin(i*PI/12)*9,322+Math.cos(i*PI/12)*9]));return L}
export const AIR=[{kind:'airliner',x:135,z:322,yaw:-PI/2},{kind:'jet',x:82,z:318,yaw:PI},{kind:'plane',x:184,z:311,yaw:PI},{kind:'plane',x:219,z:311,yaw:PI},{kind:'blimp',x:6,z:322,yaw:-PI/2}],SOCK=[290,360,-PI/2];
export function airStreets({prop}){const f={force:1};
  for(let x=X0;x<=X1;x+=23.5)for(const s of[-1,1])prop('runlight',x,RZ+s*(RH+1),0,{...f,c:x<X0+2||x>X1-2?'#59ff8a':'#fff2c8'},.2);for(let i=0;i<6;i++)for(const x of[X0-1.5,X1+1.5])prop('runlight',x,RZ-12.5+i*5,0,{...f,c:'#59ff8a'},.2);
  for(const[a,b]of LINKS)for(const x of[a-1,b+1])for(const z of[350,358])prop('runlight',x,z,0,{...f,c:'#5a86ff'},.2);
  prop('airstairs',151,303.6,PI/2,f,1.6);prop('bagcart',137,303.4,PI/2,{...f,v:0},1);prop('bagcart',140.2,303.4,PI/2,{...f,v:1},1);prop('bagcart',118,303,.2,{...f,v:2},1);prop('bagcart',165,302,PI/2,{...f,v:1},1);
  for(const[x,z]of[[113,300],[157,300],[128,336],[142,336],[204,304]])prop('cone',x,z,0,f,.3);for(const x of[172,196,207])prop('barrel',x,302.6,0,f,.5);prop('pallets',233.5,303,.1,f,.8);prop('woodcrates',236,300,.4,f,.8);
  // before the terminal: benches, trees in a row whose crowns meet, racks for those who cycle here, flags
  for(const x of[116,121,151,156])prop('bench',x,WAY+8.6,PI,f,.9);for(const x of[125,127.6,130.2])prop('bikerack',x-1,WAY-8.2,PI/2,f,.9);for(const x of[159.5,162,164.5])prop('flagpole',x,WAY+9,0,f,.4);prop('phonebox',113.2,WAY+8.4,PI,f,.7);prop('busstop',172,WAY+6.2,PI,f,.9);prop('newsbox',119,WAY+8.6,PI,f,.4)}
export const airTrees=()=>{const T=[];for(let x=48;x<248;x+=9.5)if(abs(x-135)>9)T.push({x,z:WAY-6.2,k:4,s:.62});return T};
