// What the metro under Harrow is built of: the shapes of stations and tunnels, their tiles, signs and light. metro.js runs it.
//   stationParts(st)   everything of one station in its own axes: {geo, boxes, lamps, bake(), arms}. Trains go to -z, the platform is at -x, y 0 is
//                      the top of the rail. geo is one mesh; boxes are what one stands on and runs into
//   tunnelPiece(track,s0,s1,o,inside,near)   one mesh of tunnel, rails and sleepers, in the world's axes less o; inside: in a station, only the rails.
//                      near(s): how far it is to a station's mouth, 0 in it
//   placeMat(rows)     their material. There is no sun or sky down there, and nothing the lamps do changes (unless one is shot): the light is worked out
//                      once for every corner (bake) and carried by the geometry, so a pixel costs one look at a texture. The tubes are mirrored in tiles
//                      and floor by a line or two in the shader.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {LI} from './texlist.js';
import {SPEC} from './maps/index.js';
const {hypot,sin,cos,PI,min,max,abs,floor,ceil,sqrt}=Math,V3=THREE.Vector3;
export const PL=1.08,BED=-.3,HALF=27.5,BOX=31,EDGE=-1.47,WALL=-7.2,FAR_W=6.6,HALL=-15.5,TOPY=4.75,OPEN=2.8,BAY=6.2; // platform height, track bed, half the platform, half the hall, platform edge, walls, ceiling
const COLX=-2.42,MIDX=2.36,EXP=4.45,COLZ=[2.32,6.3,10.6,14.6,19.24,23.9]; // columns: on the platform, between the tracks; the middle of the second track; how far from the station's middle they stand, clear of the doors of a train
export const RISE=.17,TREAD=.3,STEPS=14,FLIGHT=STEPS*TREAD;
const TILE=100,SIGN=101,STUD=102,RING=103,PAINT=104,CLAY=105,lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b];},C=(h,k=1)=>lin(h).map(v=>v*k);
const WHITE=C('#e9e6da'),DARK=C('#3a3e40'),GROUT=C('#8c8a82'),FLOOR=C('#b9b3a6'),CONC=C('#a8a49a'),SOOT=C('#6a6660'),BLACK=C('#17191a'),STEEL=C('#c4c8cb',1.75),TUBE=C('#f6fbff');

// ---- shapes: flat pieces cut fine enough to carry the light
export class Bag{
  constructor(cell=1.5){this.P=[];this.N=[];this.U=[];this.T=[];this.L=[];this.I=[];this.cell=cell;}
  // a corner, looking along n. ao: how much of the light gets there; em: shines by itself; id: the lamp it belongs to
  v(x,y,z,nx,ny,nz,u,v,lay,c,ao=1,em=0,id=-1){this.P.push(x,y,z);this.N.push(nx,ny,nz);this.U.push(u,v);this.T.push(c[0],c[1],c[2],lay);this.L.push(ao,id,0,em);return this.P.length/3-1;}
  // from the corner o along u and v; one sees it from the side of u x v. uv: a part of the signs' picture instead of metres
  quad(o,u,v,lay,c,{ao=1,ao2,em=0,id=-1,uv,at=[0,0],cell=this.cell}={}){const lu=hypot(...u),lv=hypot(...v),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n)||1,a=max(1,ceil(lu/cell)),b=max(1,ceil(lv/cell)),i0=this.P.length/3;
    for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const p=i/a,q=j/b;this.v(o[0]+u[0]*p+v[0]*q,o[1]+u[1]*p+v[1]*q,o[2]+u[2]*p+v[2]*q,n[0]/l,n[1]/l,n[2]/l,uv?uv[0]+(uv[2]-uv[0])*p:at[0]+lu*p,uv?uv[1]+(uv[3]-uv[1])*q:at[1]+lv*q,lay,c,ao2==null?ao:ao+(ao2-ao)*q,em,id);}
    for(let j=0;j<b;j++)for(let i=0;i<a;i++){const k=i0+j*(a+1)+i;this.I.push(k,k+1,k+a+2,k,k+a+2,k+a+1);}}
  // walls and floors: dir says which way they look
  wx(x,dir,z0,z1,y0,y1,lay,c,o){dir>0?this.quad([x,y0,z1],[0,0,z0-z1],[0,y1-y0,0],lay,c,{at:[-z1,y0],...o}):this.quad([x,y0,z0],[0,0,z1-z0],[0,y1-y0,0],lay,c,{at:[z0,y0],...o});}
  wz(z,dir,x0,x1,y0,y1,lay,c,o){dir>0?this.quad([x0,y0,z],[x1-x0,0,0],[0,y1-y0,0],lay,c,{at:[x0,y0],...o}):this.quad([x1,y0,z],[x0-x1,0,0],[0,y1-y0,0],lay,c,{at:[-x1,y0],...o});}
  up(y,x0,x1,z0,z1,lay,c,o){this.quad([x0,y,z1],[x1-x0,0,0],[0,0,z0-z1],lay,c,{at:[x0,-z1],...o});}
  down(y,x0,x1,z0,z1,lay,c,o){this.quad([x0,y,z0],[x1-x0,0,0],[0,0,z1-z0],lay,c,{at:[x0,z0],...o});}
  // no: faces that nobody sees, of 'x-','x+','y-','y+','z-','z+'
  box(x0,y0,z0,x1,y1,z1,lay,c,{no='',...o}={}){if(!no.includes('x-'))this.wx(x0,-1,z0,z1,y0,y1,lay,c,o);if(!no.includes('x+'))this.wx(x1,1,z0,z1,y0,y1,lay,c,o);if(!no.includes('z-'))this.wz(z0,-1,x0,x1,y0,y1,lay,c,o);if(!no.includes('z+'))this.wz(z1,1,x0,x1,y0,y1,lay,c,o);if(!no.includes('y+'))this.up(y1,x0,x1,z0,z1,lay,c,o);if(!no.includes('y-'))this.down(y0,x0,x1,z0,z1,lay,c,o);}
  // a round post or rail from a to b
  rod(a,b,r,lay,c,{n=8,...o}={}){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d),t=d.map(v=>v/l),h=abs(t[1])>.9?[1,0,0]:[0,1,0];let e=[t[1]*h[2]-t[2]*h[1],t[2]*h[0]-t[0]*h[2],t[0]*h[1]-t[1]*h[0]];const m=hypot(...e);e=e.map(v=>v/m);const f=[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],i0=this.P.length/3,k=max(1,ceil(l/2));
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){const w=i/n*2*PI,p=e.map((v,q)=>v*cos(w)+f[q]*sin(w));this.v(...a.map((v,q)=>v+d[q]*j/k+p[q]*r),...p,i/n*r*6.3,l*j/k,lay,c,o.ao??1,o.em||0,o.id??-1);}
    for(let j=0;j<k;j++)for(let i=0;i<n;i++){const q=i0+j*(n+1)+i;this.I.push(q,q+1,q+n+2,q,q+n+2,q+n+1);}}
  // a line of points [x,y,nx,ny] pulled along z
  pull(pts,z0,z1,lay,c,o={}){const k=max(1,ceil((z1-z0)/this.cell)),m=pts.length,i0=this.P.length/3;for(let j=0;j<=k;j++){let u=0;for(let i=0;i<m;i++){const p=pts[i];if(i)u+=hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]);const z=z0+(z1-z0)*j/k;this.v(p[0],p[1],z,p[2],p[3],0,z,u,lay,c,o.ao??1);}}
    for(let j=0;j<k;j++)for(let i=0;i<m-1;i++){const a=i0+j*m+i;this.I.push(a,a+m+1,a+1,a,a+m,a+m+1);}}
  // four corners in a row round the edge, seen from the side n points to
  four(p,n,lay,c,{ao=1,em=0}={}){const i=this.P.length/3,[a,b,d]=p,u=b.map((v,q)=>v-a[q]),w=d.map((v,q)=>v-a[q]),k=(u[1]*w[2]-u[2]*w[1])*n[0]+(u[2]*w[0]-u[0]*w[2])*n[1]+(u[0]*w[1]-u[1]*w[0])*n[2];for(const v of p)this.v(...v,...n,abs(n[0])>.7?v[2]:v[0],abs(n[1])>.7?v[2]:v[1],lay,c,ao,em);k>0?this.I.push(i,i+1,i+2,i,i+2,i+3):this.I.push(i,i+2,i+1,i,i+3,i+2);}
  geo(){const g=new THREE.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));f('position',this.P,3);f('normal',this.N,3);f('uv',this.U,2);f('aT',this.T,4);f('aL',this.L,4);g.setIndex(this.I);g.computeBoundingSphere();return g;}
}
// The light at every corner: L comes in as [reach of light, lamp, -, own shine] and goes out as [r, g, b, own shine]
function light(bag,lamps,base){const{P,N,L}=bag,n=P.length/3,ao=new Float32Array(n),id=new Int16Array(n),em=new Float32Array(n);for(let i=0;i<n;i++){ao[i]=L[i*4];id[i]=L[i*4+1];em[i]=L[i*4+3];}
  return out=>{for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],a=N[i*3],b=N[i*3+1],c=N[i*3+2];let r=base[0],g=base[1],B=base[2];
      for(const l of lamps){if(l.off)continue;const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>l.r*l.r)continue;const d=sqrt(d2)+1e-4,w=max(0,(a*dx+b*dy+c*dz)/d*.8+.2),f=1-d2/(l.r*l.r),k=l.i*w*f*f/(d2+1.1);r+=k*l.c[0];g+=k*l.c[1];B+=k*l.c[2];}
      const k=ao[i];out[i*4]=r*k;out[i*4+1]=g*k;out[i*4+2]=B*k;out[i*4+3]=id[i]>=0&&lamps[id[i]]?.off?.02:em[i];}};}

// ---- the picture with everything that is written or printed down there. All of it is made up
// a map gives its own in SPEC.metro={names:[four],exits:[one for each entrance]}; the names on the trains' line map are printed: STOPS in tools/craft/rail.py
export const NAMES=SPEC?.metro?.names||['14 St','72 St','River Av','Canal St'],HUES=['#1f6b4f','#7d3327','#2a4f8f','#8a5a1c'],LINE='H',LINEC='#e8641b'; // the line's letter and colour are those on the trains (tools/craft/rail.py)
export const EXITS=SPEC?.metro?.exits?.flat()||['14 St, east side','14 St, west side','72 St','River Av','Canal St']; // over the stairs, in the order of the entrances on the map
const SW=2048,SH=2048,R=(x,y,w,h)=>[x/SW,1-(y+h)/SH,(x+w)/SW,1-y/SH];
export const AT={name:i=>R(0,i*160,1024,160),poster:i=>R((i%7)*256+2,1282+(i>6?384:0),252,380),map:R(1024,0,768,512),way:i=>R(1024,512+i*96,1024,96),danger:R(0,640,512,256),ticket:R(512,640,256,512),col:i=>R(768,896+i*64,256,64),cap:i=>R(i*256,1152,256,128),fare:R(1792,0,256,512)};
let PIC=null;
function picture(){if(PIC)return PIC;const e=document.createElement('canvas');e.width=SW;e.height=SH;const g=e.getContext('2d'),F='"Helvetica Neue",Arial,sans-serif',box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);},txt=(t,x,y,s,c,al='center',w='700',mw)=>{g.fillStyle=c;g.font=`${w} ${s}px ${F}`;g.textAlign=al;g.textBaseline='middle';mw?g.fillText(t,x,y,mw):g.fillText(t,x,y);};
  const bullet=(x,y,q)=>{g.fillStyle=LINEC;g.beginPath();g.arc(x,y,q,0,7);g.fill();txt(LINE,x,y+q*.08,q*1.42,'#fff');},grid=(x,y,w,h,d,c)=>{g.fillStyle=c;for(let i=0;i<w;i+=d)g.fillRect(x+i,y,1.5,h);for(let v=0;v<h;v+=d)g.fillRect(x,y+v,w,1.5);};
  // names of the stations, laid in small tiles: the older ones in a wide border of many colours, the others plain
  NAMES.forEach((n,i)=>{const y=i*160;if(i%2){box('#17191a',0,y,1024,160);box(HUES[i],12,y+12,1000,136);txt(n.toUpperCase(),512,y+84,104,'#f6f2e6','center','700',900);}
    else{const D=['#efe6cc',HUES[i],'#c99a3a','#efe6cc'];D.forEach((c,k)=>box(c,k*10,y+k*10,1024-k*20,160-k*20));for(let x=0;x<1024;x+=40)for(const v of[10,140]){box(x%80?'#8c2f22':'#e7dcc0',x+10,y+v,20,10);}box('#16324a',40,y+36,944,88);g.fillStyle='#f6f0dc';g.font='700 80px Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n.toUpperCase(),512,y+84,880);for(const x of[96,928]){g.fillStyle='#c99a3a';g.beginPath();g.moveTo(x,y+54);g.lineTo(x+26,y+80);g.lineTo(x,y+106);g.lineTo(x-26,y+80);g.fill();}}
    grid(0,y,1024,160,10,'rgba(20,22,24,.34)');
    // the short name in the band along the wall, and on the columns
    {const x=i*256,v=1152,m=n.replace(/ (St|Av|Sq)$/,'').toUpperCase();box('#17191a',x,v,256,128);box(HUES[i],x+8,v+8,240,112);txt(m,x+128,v+68,m.length>3?62:92,'#f6f2e6','center','700',220);grid(x,v,256,128,16,'rgba(20,22,24,.34)');}
    box('#111315',768,896+i*64,256,64);box('#fff',768,902+i*64,256,2);txt(n,896,932+i*64,42,'#fff','center','700',236);});
  // the line, as a ring with four stops
  {const x=1024;box('#eef0ea',x,0,768,512);g.fillStyle='#cfe0c4';g.fillRect(x+330,230,120,90);g.strokeStyle='#a9cbe0';g.lineWidth=44;g.beginPath();g.moveTo(x+90,70);g.quadraticCurveTo(x+40,280,x+110,512);g.stroke();g.strokeStyle='#d9dbd3';g.lineWidth=5;for(let i=0;i<11;i++){g.beginPath();g.moveTo(x+150+i*58,70);g.lineTo(x+150+i*58,512);g.stroke();}for(let i=0;i<8;i++){g.beginPath();g.moveTo(x+130,96+i*52);g.lineTo(x+768,96+i*52);g.stroke();}
    box('#111315',x,0,768,66);txt('Harrow Subway',x+24,36,40,'#fff','left');bullet(x+724,33,24);g.strokeStyle=LINEC;g.lineWidth=18;g.beginPath();g.roundRect?.(x+190,130,390,300,60);g.stroke();
    [[580,250,'left'],[330,130,'center'],[190,280,'left'],[330,430,'center']].forEach(([a,b,al],i)=>{g.beginPath();g.arc(x+a,b,13,0,7);g.fillStyle='#111315';g.fill();txt(NAMES[i],x+a+(al==='left'?28:0),b+(al==='left'?0:i===1?38:-36),34,'#111315',al);bullet(x+a+(al==='left'?40:0),b+(al==='left'?34:i===1?72:-72),13);});txt('The H runs one way round the loop. All stops, all times.',x+384,490,20,'#33383c','center','500');}
  // which way out, and to the trains. An arrow stands at the left
  const arrow=(x,y,a,c)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(0,-28);g.lineTo(26,2);g.lineTo(9,2);g.lineTo(9,28);g.lineTo(-9,28);g.lineTo(-9,2);g.lineTo(-26,2);g.fill();g.restore();};
  [...EXITS,'Exit','Loop Local'].forEach((t,i)=>{const y=512+i*96;box('#111315',1024,y,1024,96);box('#fff',1024,y+9,1024,3);if(i<6){box('#c4281c',1042,y+24,118,60);txt('Exit',1101,y+56,44,'#fff');}else bullet(1080,y+54,32);if(i<5){arrow(1200,y+54,0,'#fff');txt(t,1244,y+56,50,'#fff','left','700',790);}else if(i===6)txt(t,1130,y+56,50,'#fff','left','700',890);else{arrow(1204,y+54,-PI/2,'#fff');txt('To the street',1250,y+56,50,'#fff','left','700',760);}});
  {box('#f2c230',0,640,512,256);g.fillStyle='#15181a';for(let i=-2;i<14;i++){g.beginPath();g.moveTo(i*48,640);g.lineTo(i*48+24,640);g.lineTo(i*48,680);g.lineTo(i*48-24,680);g.fill();g.beginPath();g.moveTo(i*48,856);g.lineTo(i*48+24,856);g.lineTo(i*48,896);g.lineTo(i*48-24,896);g.fill();}box('#f2c230',0,684,512,168);txt('DANGER',256,728,66,'#15181a');txt('Do not go beyond this point',256,786,32,'#15181a','center','600');txt('Trains run without warning',256,826,30,'#15181a','center','500');}
  {const x=512,y=640;box('#d9dcdd',x,y,256,512);box('#f2c230',x,y,256,64);txt('Fare Cards',x+128,y+36,40,'#111315');box('#1a1d1f',x+22,y+84,212,150);box('#2458a8',x+30,y+92,196,134);txt('Touch to start',x+128,y+132,25,'#fff');txt('One ride  $2.75',x+128,y+176,24,'#ffe07a','center','600');box('#2f8a4a',x+22,y+254,96,76);txt('Cards',x+70,y+294,24,'#fff');box('#2458a8',x+138,y+254,96,76);txt('Bills',x+186,y+294,24,'#fff');box('#111315',x+40,y+300,60,7);box('#111315',x+156,y+308,60,7);box('#c4281c',x+22,y+350,212,46);txt('Take card and change',x+128,y+374,19,'#fff');box('#2a2e31',x+50,y+414,156,60);}
  {box('#f7f6f1',1792,0,256,512);box('#111315',1792,0,256,60);txt('Fares',1920,32,34,'#fff');['One ride','Day ticket','Ten rides','Dogs in bags'].forEach((t,i)=>{txt(t,1810,110+i*62,24,'#1c2226','left','600');if(i<3)txt(['2.75','13.00','26.00'][i],2030,110+i*62,24,'#c8362b','right');});['Swipe again at this','turnstile if it says so.','Trains run all night.','No spitting, no smoking.'].forEach((t,i)=>txt(t,1810,380+i*30,18,'#4a5258','left','500'));}
  // posters
  const P=[(x,y)=>{const k=g.createLinearGradient(0,y,0,y+380);k.addColorStop?.(0,'#f0a24a');k.addColorStop?.(1,'#7a2c4e');box(k,x,y,252,380);g.fillStyle='#ffe9b0';g.beginPath();g.arc(x+126,y+170,54,0,7);g.fill();g.fillStyle='#2b1428';for(let i=0;i<9;i++)g.fillRect(x+i*28,y+230+(i*37%50),29,150);txt('NIGHT TRAIN',x+126,y+44,34,'#fff4dc','center','700',236);txt('a film by nobody you know',x+126,y+356,17,'#f3d9b8','center','500');},
    (x,y)=>{box('#234a3a',x,y,252,380);g.fillStyle='#e9e2cc';g.beginPath();g.moveTo(x+70,y+150);g.lineTo(x+182,y+150);g.lineTo(x+168,y+262);g.lineTo(x+84,y+262);g.fill();g.fillStyle='#4a2c1a';g.beginPath();g.ellipse?.(x+126,y+152,54,12,0,0,7);g.fill();g.strokeStyle='#e9e2cc';g.lineWidth=11;g.beginPath();g.arc(x+184,y+196,24,-1.4,1.6);g.stroke();txt('Still warm.',x+126,y+66,42,'#f3ecd8');txt('Coffee, regular, on every corner',x+126,y+322,20,'#d8cfae','center','500');},
    (x,y)=>{const k=g.createLinearGradient(0,y,0,y+380);k.addColorStop?.(0,'#9cc6e0');k.addColorStop?.(1,'#e8e4cc');box(k,x,y,252,380);g.fillStyle='#5f7f9a';g.beginPath();g.moveTo(x,y+230);g.lineTo(x+80,y+110);g.lineTo(x+140,y+190);g.lineTo(x+190,y+130);g.lineTo(x+252,y+230);g.fill();box('#3f6b43',x,y+228,252,152);g.fillStyle='#2c4d30';for(let i=0;i<11;i++){const a=x+12+i*23,b=y+300-(i*53%40);g.beginPath();g.moveTo(a,b-54);g.lineTo(a+15,b);g.lineTo(a-15,b);g.fill();}txt('HOLLOW PINE',x+126,y+46,34,'#1f3a4a','center','700',236);txt('Three hours. Another world.',x+126,y+352,18,'#f2efdf','center','500');},
    (x,y)=>{box('#efe6d2',x,y,252,380);const c=['#c8362b','#1f5fa8','#e8b52c','#1c2226'];for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=c[(i*3+j*5)%4];g.beginPath();g.moveTo(x+18+i*54,y+70+j*54);g.arc(x+18+i*54+((i+j)%2?54:0),y+70+j*54,54,(i+j)%2?PI/2:0,(i+j)%2?PI:PI/2);g.fill();}txt('JAZZ BY THE RIVER',x+126,y+36,25,'#1c2226','center','700',230);txt('Fridays at the bandstand',x+126,y+326,19,'#1c2226','center','600');txt('Free. Bring a chair.',x+126,y+352,17,'#5a5248','center','500');},
    (x,y)=>{box('#1c2226',x,y,252,380);g.fillStyle='#f2c230';g.beginPath();g.arc(x+126,y+168,86,0,7);g.fill();g.fillStyle='#1c2226';for(const s of[-1,1]){g.beginPath();g.arc(x+126+s*32,y+146,11,0,7);g.fill();}g.strokeStyle='#1c2226';g.lineWidth=9;g.beginPath();g.arc(x+126,y+178,42,.3,2.84);g.stroke();txt('Say hello to someone.',x+126,y+296,22,'#fff','center','600',236);txt('They may be bored too.',x+126,y+328,18,'#c8c2b0','center','500');},
    (x,y)=>{box('#6e2438',x,y,252,380);g.strokeStyle='#e8c98a';g.lineWidth=4;g.strokeRect(x+14,y+14,224,352);txt('THE LONG',x+126,y+110,44,'#f3e2bd');txt('RAIN',x+126,y+164,72,'#f3e2bd');g.strokeStyle='#f3e2bd';g.lineWidth=3;for(let i=0;i<22;i++){const a=x+30+(i*47%190),b=y+210+(i*31%70);g.beginPath();g.moveTo(a,b);g.lineTo(a-7,b+24);g.stroke();}txt('A novel',x+126,y+334,22,'#e8c98a','center','500');},
    (x,y)=>{box('#dfe7ea',x,y,252,380);box('#1f5fa8',x,y,252,84);txt('LOST A GLOVE?',x+126,y+44,30,'#fff','center','700',236);g.fillStyle='#8a4a2a';g.beginPath();g.roundRect?.(x+92,y+180,72,96,20);g.fill();for(let i=0;i<4;i++){g.beginPath();g.roundRect?.(x+92+i*18.5,y+126+(i===0||i===3?14:0),16,80,8);g.fill();}g.save();g.translate(x+166,y+226);g.rotate(.7);g.beginPath();g.roundRect?.(-10,-40,18,56,9);g.fill();g.restore();txt('We have four hundred.',x+126,y+316,20,'#22282c','center','600');txt('Lost Property, '+NAMES[0],x+126,y+346,17,'#4a5258','center','500');}];
  P.forEach((f,i)=>{const x=i*256+2,y=1282;g.save();g.beginPath();g.rect?.(x,y,252,380);g.clip?.();f(x,y);g.restore();});
  const t=PIC=new THREE.CanvasTexture(e);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}

// ---- the material
const FP=`varying vec4 vT; varying vec4 vL; varying vec2 vUm; varying vec3 vLp; varying vec3 vLn; varying vec3 vLv; uniform sampler2D tSg; uniform vec4 uRow; float mh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
`;
const FRAG=`{ float lay=floor(vT.w+.5); vec3 c=vT.rgb,jit=vec3(0.); float R=.7,mt=0.,sh=1.; vec2 nm=vec2(0.),fw=fwidth(vUm); float far=length(vLv);
  if(lay<99.5){ vec2 u=vUm/mTile(lay); vec4 a=texture(tC,vec3(u,lay),uBias),b=texture(tN,vec3(u,lay),uBias); c*=a.rgb*1.2; nm=b.xy*2.-1.; R=b.b; mt=lay==float(${LI.stainless})||lay==float(${LI.metal_brushed})?1.:0.; if(lay==float(${LI.granite}))R=.30; c*=.86+.28*vn(vUm*.7)*vn(vUm*2.9+7.)+.10*vn(vUm*.23); }
  else if(lay<100.5||lay>104.5){ bool sq=lay>104.5; vec2 T=sq?vec2(.20,.20):vec2(.152,.076),p=vUm/T; if(!sq)p.x+=.5*mod(floor(p.y),2.); vec2 id=floor(p),f=fract(p),w=fw/T; float h=mh(id+3.),k=1.-smoothstep(.35,1.1,max(w.x,w.y)); // glazed tiles, no two quite alike or quite level
    vec2 e=min(f,1.-f)*T; float g=smoothstep(.0012,.0034+max(fw.x,fw.y),min(e.x,e.y)); g=mix(.93,g,k); c=mix(c*vec3(.60,.585,.55),c*(1.+(.17*h-.085)*k),g); float dirt=vn(vUm*vec2(1.3,.6))*vn(vUm*vec2(5.,1.7)+9.); c*=1.-.34*dirt; R=mix(.8,sq?.38:.12,g); jit=(vec3(mh(id+11.),mh(id+23.),mh(id+37.))-.5)*.035*k; if(!sq&&h>.992&&k>.5){c*=.55;R=.7;} }
  else if(lay<101.5){ c=texture2D(tSg,vUm).rgb; R=.28; }
  else if(lay<102.5){ vec2 f=fract(vUm/.0667)-.5; float d=length(f),k=1.-smoothstep(.02,.06,max(fw.x,fw.y)); c*=mix(.93,.80+.32*smoothstep(.36,.26,d),k); nm=k*f*smoothstep(.22,.32,d)*smoothstep(.42,.34,d)*2.6; c*=.80+.30*vn(vUm*2.1)*vn(vUm*11.)+.05; R=.55; } // yellow strip with studs one feels underfoot
  else if(lay<103.5){ vec2 u=vUm/mTile(float(${LI.concrete})); vec4 a=texture(tC,vec3(u,float(${LI.concrete})),uBias); c*=a.rgb*1.2; float j=abs(fract(vUm.x/3.+.5)-.5)*3.,w=fw.x; c*=1.-.62*(1.-smoothstep(.018,.03+w,j))*(1.-smoothstep(.1,.5,w)); // the joints of a concrete wall, with water stains
    float st=vn(vec2(vUm.x*1.9,vUm.y*.35))*vn(vec2(vUm.x*.45+5.,vUm.y*.2)); c*=1.-.75*smoothstep(.28,.62,st); c+=vec3(.05,.045,.035)*smoothstep(.62,.8,vn(vec2(vUm.x*2.7+31.,vUm.y*.5))); R=.62; }
  else { c*=.90+.16*vn(vUm*3.); R=.36; }
  if(nm.x!=0.||nm.y!=0.){ mat3 tb=tbnOf(-vViewPosition,normal,vUm); normal=normalize(tb*vec3(nm*.8,sqrt(max(.10,1.-dot(nm,nm))))); }
  diffuseColor.rgb=c*(1.-.7*mt); gRough=R; gMetal=0.; gSpec=0.;
  totalEmissiveRadiance+=c*vL.rgb*(1.-.45*mt)*(1.+(nm.x+nm.y)*.22)+vT.rgb*vL.w;
  if(uRow.w>0.&&R<.6){ vec3 v=vLv/max(far,.001),n=normalize(normalize(vLn)+jit+vec3(nm.x,0.,nm.y)*.10*step(lay,99.5)),r=reflect(v,n); float F=mix(.045+.95*pow(1.-clamp(-dot(v,n),0.,1.),5.),.75,mt)*(1.-R)*(1.-R)*1.6; // the rows of tubes, mirrored
    if(r.y>.03){ float t=(uRow.z-vLp.y)/r.y; vec3 h=vLp+r*t; float w=.07+t*R*.55; float z=abs(fract(h.z/2.6+.5)-.5)*2.6,cv=smoothstep(.75+w,.75-w,z)*step(abs(h.z),28.5)*step(-7.25,vLp.x);
      float a=exp(-(h.x-uRow.x)*(h.x-uRow.x)/(w*w))+exp(-(h.x-uRow.y)*(h.x-uRow.y)/(w*w)); totalEmissiveRadiance+=vec3(.95,1.,1.)*a*cv*F*uRow.w*min(1.,.10/w)*step(0.,t); } }
}
`;
let TEX=null;
export function placeMat(rows){const m=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0}),'plain',{NOSUN:1},{tSg:TEX||={value:picture()},uRow:{value:new THREE.Vector4(...rows)}},{key:'metro',vp:'attribute vec4 aT;attribute vec4 aL;varying vec4 vT;varying vec4 vL;varying vec2 vUm;varying vec3 vLp;varying vec3 vLn;varying vec3 vLv;\n',
  vert:'vT=aT;vL=aL;vUm=uv;vLp=position;vLn=normal;vLv=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;\n',fp:FP,nrm:FRAG,fin:'reflectedLight.indirectDiffuse=vec3(0.);reflectedLight.indirectSpecular=vec3(0.);'});m.userData.keep=1;return m;}
export const ROWS=[-1.95,-5.35,4.3,2.6]; // the two rows of tubes: across, height, how bright they are in the tiles

// ---- a station
const TUBE_C=[1,.985,.94],WARM=[1,.86,.66];
export function stationParts(st){
  const b=new Bag(1.35),boxes=[],lamps=[],hue=C(HUES[st.i]),hz=st.hz,H0=hz-4,H1=hz+4,O0=hz-OPEN,O1=hz+OPEN,HT=PL+2.75;
  // what one stands on and runs into: s size, p middle, m what it sounds like
  const solid=(x0,y0,z0,x1,y1,z1,m='tile',o={})=>boxes.push({s:[x1-x0,y1-y0,z1-z0],p:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],m,...o});
  const lamp=(x,y,z,i,r,c=TUBE_C)=>lamps.push({x,y,z,i,r,c})-1;
  // track bed and platform
  b.quad([EDGE-.35,BED,BOX],[FAR_W-EDGE+.35,0,0],[0,0,-2*BOX],LI.concrete,SOOT,{ao:.55});solid(WALL,BED-.6,-BOX,FAR_W+.3,BED,BOX,'concrete');
  b.wx(EDGE-.3,1,-HALF,HALF,BED,PL-.16,LI.concrete,SOOT,{ao:.35,ao2:.5});b.wx(EDGE,1,-HALF,HALF,PL-.18,PL,LI.concrete,CONC,{ao:.8});b.down(PL-.18,EDGE-.3,EDGE,-HALF,HALF,LI.concrete,SOOT,{ao:.2});
  b.up(PL,EDGE-.12,EDGE,-HALF,HALF,LI.concrete,C('#d8d4c8'));b.up(PL,EDGE-.66,EDGE-.12,-HALF,HALF,STUD,C('#d99a10'));b.up(PL,WALL,EDGE-.66,-HALF,HALF,LI.granite,FLOOR);solid(WALL,PL-1,-HALF,EDGE,PL,HALF,'tile');
  // the platform's ends: a few steps down beside the track, and a wall with a warning
  for(const s of[-1,1]){const z=s*HALF,n=7,h=(PL-BED)/n,x1=EDGE,x0=-2.75;for(let i=1;i<n;i++){const y=PL-h*i,a=z+s*.28*(i-1),q=z+s*.28*i;b.up(y,x0,x1,min(a,q),max(a,q),LI.concrete,CONC,{ao:.8});b.wx(x1,1,min(a,q),max(a,q),BED,y,LI.concrete,SOOT,{ao:.6});b.wz(q,s,x0,x1,y-h,y,LI.concrete,CONC,{ao:.6});}{const len=n*.28,a=Math.atan2(PL-BED,len),L=hypot(PL-BED,len);boxes.push({s:[x1-x0,.4,L],p:[(x0+x1)/2,(PL+BED)/2-.2*cos(a),z+s*(len/2-.2*sin(a))],r:[s*a,0,0],m:'concrete'});} // one walks on a slope: steps this narrow stop a walker
    b.wz(z,s,x0,x1,PL-h,PL,LI.concrete,CONC,{ao:.6});
    b.up(BED,x0,EDGE-.3,min(z+s*1.68,s*BOX),max(z+s*1.68,s*BOX),LI.concrete,SOOT,{ao:.5});const top=TOPY;b.wz(z,-s,WALL,x0,PL,PL+.45,TILE,DARK);b.wz(z,-s,WALL,x0,PL+.45,2.95+PL,TILE,WHITE);b.wz(z,-s,WALL,x0,PL+2.95,top,LI.plaster,WHITE);b.wx(x0,1,min(z,s*BOX),max(z,s*BOX),BED,top,LI.concrete,CONC,{ao:.6});solid(WALL-.3,BED,min(z,s*BOX),x0,top,max(z,s*BOX));
    b.box(x0-1.75,PL+1.2,z-s*.03-.015,x0-.35,PL+1.9,z-s*.03+.015,PAINT,BLACK,{});b.wz(z-s*.05,-s,x0-1.75,x0-.35,PL+1.2,PL+1.9,SIGN,WHITE,{uv:AT.danger});
    // a low gate one can step round, so that nobody goes on by mistake
    b.rod([x0+.02,PL+.95,z],[x0+.62,PL+.95,z],.022,PAINT,C('#d99a10'));b.rod([x0+.02,PL+.5,z],[x0+.62,PL+.5,z],.022,PAINT,C('#d99a10'));b.rod([x0+.62,PL,z],[x0+.62,PL+.97,z],.026,PAINT,C('#d99a10'));
    // the mouth of the tunnel
    const M=mouth(),T2=top+.02,zz=s*BOX;for(let i=0;i<M.length-1;i++){const p=M[i],q=M[i+1];if(abs(p[0]-q[0])>.001)b.four([[p[0],p[1],zz],[q[0],q[1],zz],[q[0],T2,zz],[p[0],T2,zz]],[0,0,-s],LI.concrete,CONC,{ao:.55});}
    b.wz(zz,-s,x0,-2.19,BED,T2,LI.concrete,CONC,{ao:.55});b.wz(zz,-s,2.19,EXP-1.75,BED,T2,LI.concrete,CONC,{ao:.55});b.wz(zz,-s,EXP-1.75,FAR_W+.01,4.4,T2,LI.concrete,CONC,{ao:.55});
    // the second track goes on into the dark behind a gate of bars
    {const xa=EXP-1.75,xb=FAR_W,D=14,n=7;for(let i=0;i<n;i++){const p=zz+s*D*i/n,q=zz+s*D*(i+1)/n,o={ao:.42*(1-i/n)**2+.004};b.four([[xa,BED,p],[xb,BED,p],[xb,BED,q],[xa,BED,q]],[0,1,0],LI.concrete,SOOT,o);b.four([[xa,4.4,p],[xb,4.4,p],[xb,4.4,q],[xa,4.4,q]],[0,-1,0],LI.concrete,SOOT,o);b.four([[xa,BED,p],[xa,BED,q],[xa,4.4,q],[xa,4.4,p]],[1,0,0],RING,CONC,o);b.four([[xb,BED,p],[xb,BED,q],[xb,4.4,q],[xb,4.4,p]],[-1,0,0],RING,CONC,o);}b.wz(zz+s*D,-s,xa,xb,BED,4.4,PAINT,[0,0,0],{ao:0});
      const z=zz+s*.35;for(let x=xa+.12;x<xb;x+=.17)b.rod([x,BED,z],[x,2.5,z],.013,LI.stainless,STEEL,{n:4,ao:.6});for(const y of[.1,1.2,2.5])b.box(xa,y-.03,z-.03,xb,y+.03,z+.03,PAINT,DARK,{ao:.7});solid(2.2,BED,min(zz,zz+s*.3),FAR_W+.3,TOPY,max(zz,zz+s*.3),'metal');}
    solid(x0-.1,BED,min(zz,zz+s*.3),-2.2,top,max(zz,zz+s*.3),'concrete');
    for(let i=0;i<M.length-1;i++){const p=M[i],q=M[i+1];if(p[1]<.4&&q[1]<.4)continue;const e=.16,o=[p[0]*(1+e/2.2),p[1]+(p[1]>4.3?e:0)],r=[q[0]*(1+e/2.2),q[1]+(q[1]>4.3?e:0)],z2=zz-s*.05;b.four([[p[0],p[1],z2],[q[0],q[1],z2],[...r,z2],[...o,z2]],[0,0,-s],PAINT,hue,{ao:.8});}}
  // walls. A dark foot, white tiles, the station's colour and its name
  const wall=(x,dir,z0,z1,y0,top)=>{for(let z=ceil((z0+.4)/3.1)*3.1;z<z1-.3;z+=3.1)b.wx(x+dir*.012,dir,z-.38,z+.38,PL+2.22,PL+2.60,SIGN,WHITE,{uv:AT.cap(st.i)});b.wx(x,dir,z0,z1,y0,y0+.45,TILE,DARK,{ao:.7,ao2:.95});b.wx(x,dir,z0,z1,y0+.45,PL+2.15,TILE,WHITE);b.wx(x,dir,z0,z1,PL+2.15,PL+2.21,PAINT,DARK);b.wx(x,dir,z0,z1,PL+2.21,PL+2.61,TILE,hue);b.wx(x,dir,z0,z1,PL+2.61,PL+2.67,PAINT,DARK);if(top>PL+2.67)b.wx(x,dir,z0,z1,PL+2.67,top,TILE,WHITE,{ao:.92});};
  const T=TOPY;b.wx(FAR_W,-1,-BOX,BOX,BED,.75,LI.concrete,SOOT,{ao:.45,ao2:.7});wall(FAR_W,-1,-BOX,BOX,.75,T);solid(FAR_W,BED,-BOX,FAR_W+.3,6.4,BOX);
  wall(WALL,1,-HALF,O0,PL,T);wall(WALL,1,O1,HALF,PL,T);b.wx(WALL,1,O0,O1,HT,T,TILE,WHITE);b.wx(WALL+.02,1,O0+.3,O1-.3,HT+.04,HT+.04+(5*96/1024),SIGN,WHITE,{uv:AT.way(5)});
  solid(WALL-.3,PL,-HALF,WALL,6.4,O0);solid(WALL-.3,PL,O1,WALL,6.4,HALF);solid(WALL-.3,HT,O0,WALL,6.4,O1);
  // names in tile and posters, both sides; benches, bins and a map stand clear of them
  const name=(x,d,z)=>{const w=d>0?1.5:1.9,h=w*2*160/1024,y=PL+1.62;b.wx(x+d*.02,d,z-w,z+w,y-h/2,y+h/2,SIGN,WHITE,{uv:AT.name(st.i)});};
  const frame=(x,d,z,w,h,y,uv)=>{b.box(min(x,x+d*.05),y-h/2-.05,z-w/2-.05,max(x,x+d*.05),y+h/2+.05,z+w/2+.05,LI.metal_brushed,STEEL,{no:d>0?'x-':'x+'});b.wx(x+d*.055,d,z-w/2,z+w/2,y-h/2,y+h/2,SIGN,WHITE,{uv});};
  let k=st.i*3;const benchZ=[];for(let j=0;j<8;j++){const z=-21.7+j*BAY;name(FAR_W,-1,z);
    if(abs(z-hz)<1)continue;if(abs(abs(z-hz)-BAY)<1){frame(WALL,1,z+.8,1.8,1.2,PL+1.55,AT.map);frame(WALL,1,z-1.3,1.2,1.81,PL+1.32,AT.poster(k++%7));}else if(j%2){for(const e of[-1.5,0,1.5])frame(WALL,1,z+e,1.2,1.81,PL+1.32,AT.poster(k++%7));}else{name(WALL,1,z);benchZ.push(z);}}
  for(const z of benchZ){for(let i=0;i<4;i++)b.box(WALL+.16+i*.115,PL+.42,z-1.1,WALL+.26+i*.115,PL+.455,z+1.1,LI.wood_grain,C('#a5713e'));for(let i=0;i<3;i++)b.box(WALL+.09,PL+.56+i*.13,z-1.1,WALL+.125,PL+.65+i*.13,z+1.1,LI.wood_grain,C('#a5713e'));for(const e of[-.9,0,.9]){b.box(WALL+.02,PL,z+e-.03,WALL+.09,PL+.92,z+e+.03,PAINT,BLACK,{no:'x-y-'});b.box(WALL+.09,PL+.36,z+e-.03,WALL+.6,PL+.42,z+e+.03,PAINT,BLACK);b.box(WALL+.54,PL,z+e-.03,WALL+.6,PL+.36,z+e+.03,PAINT,BLACK,{no:'y-'});}solid(WALL,PL,z-1.1,WALL+.62,PL+.45,z+1.1,'wood');solid(WALL,PL+.45,z-1.1,WALL+.14,PL+.92,z+1.1,'wood');}
  const bin=(x,z)=>{b.rod([x,PL+.04,z],[x,PL+.82,z],.21,LI.stainless,STEEL,{n:14});b.rod([x,PL+.8,z],[x,PL+.9,z],.225,PAINT,DARK,{n:14});b.up(PL+.901,x-.15,x+.15,z-.15,z+.15,PAINT,BLACK);solid(x-.2,PL,z-.2,x+.2,PL+.9,z+.2,'metal');};bin(WALL+.42,benchZ[0]+1.7);bin(WALL+.42,benchZ[benchZ.length-1]-1.7);
  // ceiling: flat and low, on beams and riveted steel columns, at the edge of the platform and between the tracks
  b.down(TOPY,WALL,FAR_W,-BOX,BOX,LI.concrete,C('#d9d6ca'),{ao:.85});const post=(x,z,y0,q)=>{const o={no:'y-y+',ao:.92,cell:1.1};for(const e of[-1,1]){b.box(x-.14,y0,z+e*.125-.012,x+.14,TOPY-.4,z+e*.125+.012,PAINT,hue,o);for(const g of[-.1,.1])for(let y=y0+.35;y<TOPY-.6;y+=.55)b.box(x+g-.014,y-.014,z+e*.137-.006,x+g+.014,y+.014,z+e*.137+.006,PAINT,hue,{no:e>0?'z-':'z+',cell:9});}b.box(x-.012,y0,z-.115,x+.012,TOPY-.4,z+.115,PAINT,hue,{...o,no:'y-y+z-z+',ao:.7});
      b.box(x-.2,y0,z-.19,x+.2,y0+.05,z+.19,PAINT,DARK,{no:'y-',ao:.7});solid(x-.15,y0,z-.14,x+.15,TOPY,z+.14,'metal');if(q)for(const e of[-1,1]){b.box(x-.31,PL+1.70,z+e*.15-.008,x+.31,PL+1.86,z+e*.15+.008,PAINT,BLACK,{cell:9});b.wz(z+e*.16,e,x-.3,x+.3,PL+1.705,PL+1.855,SIGN,WHITE,{uv:AT.col(st.i),cell:9});}};
  COLZ.forEach((a,i)=>{for(const z of[-a,a]){post(COLX,z,PL,i%2===0);post(MIDX,z,BED,0);b.box(WALL,TOPY-.26,z-.1,FAR_W,TOPY,z+.1,PAINT,C('#c9c6b8'),{no:'x-x+y+',ao:.8});}});
  for(const x of[COLX,MIDX])b.box(x-.13,TOPY-.4,-BOX,x+.13,TOPY,BOX,PAINT,hue,{no:'y+z-z+',ao:.8});
  for(let z=-BOX+.35;z<BOX;z+=.7)b.box(EXP-1.15,BED,z-.12,EXP+1.15,BED+.13,z+.12,LI.wood_worn,C('#6a5a4a'),{no:'y-x-',ao:.45,cell:9});for(const e of[-.7525,.7525]){b.box(EXP+e-.012,BED+.13,-BOX,EXP+e+.012,-.03,BOX,PAINT,C('#5a4636'),{no:'y-y+z-z+',ao:.5});b.box(EXP+e-.034,-.035,-BOX,EXP+e+.034,0,BOX,PAINT,C('#8d8f90'),{no:'y-z-z+',ao:.8});}
  b.box(EXP-1.45,-.02,-BOX,EXP-1.25,.04,BOX,PAINT,C('#b08a30'),{no:'y-z-z+',ao:.6}); // the cover of the third rail
  // two rows of tubes. The light of three goes out from one point
  const Y=ROWS[2];for(const x of[ROWS[0],ROWS[1]])for(let i=-10;i<=10;i++){const z=i*2.6,id=lamp(x,Y-.12,z,3.0,11);lamps[id].tube=1;b.box(x-.13,Y+.02,z-.8,x+.13,Y+.09,z+.8,PAINT,C('#dfe2e2'),{no:'y-',ao:.6});b.down(Y+.02,x-.13,x+.13,z-.8,z+.8,PAINT,C('#f2f4f4'),{em:.8,id});for(const e of[-.055,.055])b.rod([x+e,Y-.01,z-.75],[x+e,Y-.01,z+.75],.019,PAINT,TUBE,{n:6,em:4.6,id});for(const e of[-.6,.6]){b.rod([x,Y+.09,z+e],[x,TOPY,z+e],.009,PAINT,BLACK,{n:4});}}
  for(let i=-5;i<=5;i++){const z=i*5.2,id=lamp(EXP,Y-.12,z,2.6,11);lamps[id].flat=1;b.box(EXP-.09,Y,z-.8,EXP+.09,Y+.06,z+.8,PAINT,C('#dfe2e2'),{no:'y-',ao:.6});b.down(Y,EXP-.09,EXP+.09,z-.8,z+.8,PAINT,TUBE,{em:2.6,id});for(const e of[-.6,.6])b.rod([EXP,Y+.06,z+e],[EXP,TOPY,z+e],.009,PAINT,BLACK,{n:4});} // fewer over the second track
  // the board that says when the next train comes hangs in two places, its frame is ours, the writing metro.js's
  for(const z of st.boards){b.box(-4.9,PL+2.32,z-.09,-2.5,PL+2.86,z+.09,PAINT,BLACK);for(const x of[-4.6,-2.8])b.rod([x,PL+2.86,z],[x,TOPY,z],.014,PAINT,BLACK,{n:5});}
  // ---- the hall behind the platform: gates, tickets, stairs up
  const DX=HALL,fl=st.stairs;b.up(PL,DX,WALL,H0,H1,LI.granite,FLOOR);solid(DX-.2,PL-.6,H0,WALL,PL,H1);b.down(HT,DX,WALL,H0,H1,LI.ceiling_tile,C('#dedbd0'));solid(DX-.3,HT,H0,WALL,HT+.3,H1);
  const side=(z,d,x0,x1)=>{b.wz(z,d,x0,x1,PL,PL+.45,TILE,DARK,{ao:.75,ao2:1});b.wz(z,d,x0,x1,PL+.45,PL+2.1,TILE,WHITE);b.wz(z,d,x0,x1,PL+2.1,PL+2.4,TILE,hue);b.wz(z,d,x0,x1,PL+2.4,HT,TILE,WHITE,{ao:.9});};
  side(H0,1,DX,WALL);side(H1,-1,DX,WALL);solid(DX,PL,H0-.3,WALL-.3,HT,H0);solid(DX,PL,H1,WALL-.3,HT,H1+.3);
  for(const[z0,z1]of[[H0,O0],[O1,H1]]){b.wx(WALL-.3,-1,z0,z1,PL,HT,TILE,WHITE,{ao:.8});}b.wz(O0,1,WALL-.3,WALL,PL,HT,TILE,hue,{ao:.9});b.wz(O1,-1,WALL-.3,WALL,PL,HT,TILE,hue,{ao:.9});b.down(HT,WALL-.3,WALL,O0,O1,TILE,hue,{ao:.7});
  // gates: a box, an arm (metro.js turns it), a box; a fence closes the rest
  const gx=-10.4,arms=[],g0=hz-2.16;for(let i=0;i<5;i++){const z=g0+i*1.08;b.box(gx-.62,PL,z-.15,gx+.62,PL+.92,z+.15,LI.stainless,STEEL,{no:'y-'});b.box(gx-.65,PL+.92,z-.17,gx+.65,PL+1.0,z+.17,PAINT,BLACK);b.up(PL+1.002,gx-.5,gx-.22,z-.1,z+.1,PAINT,BLACK);b.up(PL+1.004,gx+.3,gx+.5,z-.08,z+.08,PAINT,C('#46d07a'),{em:.5});solid(gx-.62,PL,z-.15,gx+.62,PL+1,z+.15,'metal');if(i<4)arms.push([gx,PL+.82,z+.15,z+.93]);}
  for(const[z0,z1]of[[H0,g0-.15],[g0+4*1.08+.15,H1]]){for(let z=z0+.1;z<z1;z+=.16)b.rod([gx,PL,z],[gx,PL+1.15,z],.012,LI.stainless,STEEL,{n:5});b.rod([gx,PL+1.15,z0],[gx,PL+1.15,z1],.025,LI.stainless,STEEL);b.rod([gx,PL+.12,z0],[gx,PL+.12,z1],.02,LI.stainless,STEEL,{n:5});solid(gx-.04,PL,z0,gx+.04,PL+1.2,z1,'metal');}
  // tickets, fares, a map
  for(const e of[0,1]){const x=-14.2+e*1.0;b.box(x-.38,PL,H0,x+.38,PL+1.75,H0+.55,LI.stainless,STEEL,{no:'y-z-'});b.wz(H0+.552,1,x-.36,x+.36,PL+.3,PL+1.73,SIGN,WHITE,{uv:AT.ticket});solid(x-.38,PL,H0,x+.38,PL+1.75,H0+.55,'metal');}
  const fz=(z,d,x,w,h,y,uv)=>{b.box(x-w/2-.05,y-h/2-.05,min(z,z+d*.05),x+w/2+.05,y+h/2+.05,max(z,z+d*.05),LI.metal_brushed,STEEL,{no:d>0?'z-':'z+'});b.wz(z+d*.055,d,x-w/2,x+w/2,y-h/2,y+h/2,SIGN,WHITE,{uv});};fz(H1,-1,-13.6,1.8,1.2,PL+1.5,AT.map);fz(H1,-1,-12,.6,1.2,PL+1.5,AT.fare);fz(H1,-1,-8.7,1.2,1.81,PL+1.3,AT.poster(k++%7));fz(H0,1,-8.7,1.2,1.81,PL+1.3,AT.poster(k++%7));
  // over the gates, to both sides
  for(const d of[-1,1]){const w=AT.way(d<0?6:5);b.wx(gx+d*.05,d,hz-2.2,hz+2.2,HT-.55,HT-.14,SIGN,WHITE,{uv:w});}b.box(gx-.045,HT-.57,hz-2.22,gx+.045,HT-.1,hz+2.22,PAINT,BLACK);
  // stairs: up into grey daylight
  let z=H0;const cols=[...fl].sort((a,q)=>a.z-q.z);for(const f of cols){back(z,f.z-f.w/2);z=f.z+f.w/2;flight(f);}back(z,H1);
  function back(z0,z1){if(z1-z0<.02)return;b.wx(DX,1,z0,z1,PL,PL+.45,TILE,DARK,{ao:.75,ao2:1});b.wx(DX,1,z0,z1,PL+.45,PL+2.1,TILE,WHITE);b.wx(DX,1,z0,z1,PL+2.1,PL+2.4,TILE,hue);b.wx(DX,1,z0,z1,PL+2.4,HT,TILE,WHITE,{ao:.9});solid(DX-.3,PL,z0,DX,HT,z1);}
  function flight(f){const z0=f.z-f.w/2,z1=f.z+f.w/2,x1=DX-FLIGHT,h=STEPS*RISE,x2=x1-1.6,ty=PL+h+2.5;for(let i=0;i<STEPS;i++){const x=DX-i*TREAD,y=PL+i*RISE;b.wx(x,1,z0,z1,y,y+RISE,LI.concrete,CONC,{ao:.75});b.up(y+RISE,x-TREAD,x-.05,z0,z1,LI.concrete,CONC,{ao:.95});b.up(y+RISE,x-.05,x,z0,z1,PAINT,C('#c9971c'));}
    b.up(PL+h,x2,x1,z0,z1,LI.concrete,CONC);const a=Math.atan2(h,FLIGHT),l=hypot(h,FLIGHT);boxes.push({s:[l+.1,.3,f.w],p:[DX-FLIGHT/2-.15*sin(a),PL+h/2-.15*cos(a),f.z],r:[0,0,-a],m:'concrete'});solid(x2,PL+h-.3,z0,x1+.02,PL+h,z1,'concrete');
    // walls and a ceiling that climb with the stairs. The sides are cut along the slope
    for(const[z,d]of[[z0,1],[z1,-1]]){const n=6;for(let i=0;i<n;i++){const xa=DX-FLIGHT*i/n,xb=DX-FLIGHT*(i+1)/n,ya=PL+h*i/n,yb=PL+h*(i+1)/n,ta=HT+(ty-HT)*i/n,tb=HT+(ty-HT)*(i+1)/n;for(const[lo,hi,c]of[[0,.45,DARK],[.45,2.1,WHITE],[2.1,2.4,hue],[2.4,9,WHITE]]){const A0=ya+lo,B0=yb+lo,A1=hi>8?ta:ya+hi,B1=hi>8?tb:yb+hi;b.four([[xa,A0,z],[xb,B0,z],[xb,B1,z],[xa,A1,z]],[0,0,d],TILE,c,{ao:.95});}}
      b.wz(z,d,x2,x1,PL+h,PL+h+.45,TILE,DARK);b.wz(z,d,x2,x1,PL+h+.45,ty,TILE,WHITE);solid(x2,PL,min(z,z-d*.3),DX-.3,ty,max(z,z-d*.3));b.rod([DX+.1,PL+.92,z+d*.09],[x1,PL+h+.92,z+d*.09],.024,LI.stainless,STEEL);b.rod([x1,PL+h+.92,z+d*.09],[x2+.1,PL+h+.92,z+d*.09],.024,LI.stainless,STEEL);}
    b.quad([x1,ty,z0],[DX-x1,HT-ty,0],[0,0,f.w],LI.plaster,C('#dedbd0'),{ao:.9});solid(x2-.3,PL,z0-.3,x2,ty,z1+.3);b.wx(x2,1,z0,z1,PL+h,PL+h+2.1,TILE,WHITE);b.wx(x2,1,z0,z1,PL+h+2.1,ty,PAINT,C('#dfe9f2'),{em:1.5});b.down(ty,x2,x1,z0,z1,PAINT,C('#dfe9f2'),{em:1.7}); // the light well of the street
    lamp(x1-.5,ty-.35,f.z,3.6,9,[.92,.97,1.05]);const sg=AT.way(f.way);b.box(DX,HT-.52,f.z-1.24,DX+.05,HT-.18,f.z+1.24,PAINT,BLACK,{no:'x-'});b.wx(DX+.055,1,f.z-1.22,f.z+1.22,HT-.5,HT-.2,SIGN,WHITE,{uv:sg});}
  for(const x of[-8.9,-11.6,-14.2])for(const e of[-2.1,2.1]){const id=lamp(x,HT-.2,hz+e,2.5,8);b.down(HT-.01,x-.55,x+.55,hz+e-.28,hz+e+.28,PAINT,TUBE,{em:2.4,id});lamps[id].flat=1;}
  const geo=b.geo(),run=light(b,lamps,[.085,.087,.09]),bake=()=>{const a=geo.attributes.aL;run(a.array);a.needsUpdate=true;};bake();return{geo,boxes,lamps,bake,arms,tris:b.I.length/3};}
// the hole the tunnel makes, from the right foot over the top to the left one
export function mouth(){return[[2.2,BED],[2.2,1],[2.2,2.2],[2.2,3.3],[2.2,4.4],[1.1,4.4],[0,4.4],[-1.1,4.4],[-2.2,4.4],[-2.2,3.3],[-2.2,2.2],[-2.2,1],[-2.2,BED]];}

// ---- the tunnel. s0..s1 along the track, in the world's x and z less o
const LAMPS=12;
export function tunnelPiece(track,s0,s1,o,inside,near){
  const b=new Bag(),n=ceil((s1-s0)/1.5),ds=(s1-s0)/n,a=new V3(),f=new V3(),g=new V3(),prof=mouth(),rows=[];
  for(let i=0;i<=n;i++){const s=s0+ds*i;track.at(s,a);track.at(s+.6,f);track.at(s-.6,g);const dx=f.x-g.x,dz=f.z-g.z,l=hypot(dx,dz);rows.push({s,x:a.x-o.x,z:a.z-o.z,rx:-dz/l,rz:dx/l});} // r: to the right of the way
  // a line of points in the cross-section, pulled along the track. lit: takes the light of the tunnel's own lamps
  const pull=(pts,lay,c,{ao=1,em=0,tun=1,uvx=1}={})=>{const m=pts.length;let pre=-1;if(tun&&inside)return;for(const r of rows){const i0=b.P.length/3;let u=0;
      for(let j=0;j<m;j++){const p=pts[j];if(j)u+=hypot(p[0]-pts[j-1][0],p[1]-pts[j-1][1]);const q=pts[min(m-1,j+1)],w=pts[max(0,j-1)],tx=q[0]-w[0],ty=q[1]-w[1],l=hypot(tx,ty)||1,nx=p.length>2?p[2]:-ty/l,ny=p.length>2?p[3]:tx/l;
        b.v(r.x+r.rx*p[0],p[1],r.z+r.rz*p[0],r.rx*nx,ny,r.rz*nx,r.s*uvx,u,lay,c,1,em);const k=b.L.length-4,e=glim(r.s,p[0],p[1],nx,ny,near)*ao;b.L[k]=e;b.L[k+1]=e*.93;b.L[k+2]=e*.80;}
      if(pre>=0)for(let j=0;j<m-1;j++){const q=pre+j,w=i0+j;b.I.push(q,w+1,w,q,q+1,w+1);}pre=i0;}};
  pull(prof,RING,CONC);pull([[-2.2,BED,0,1],[-1,BED,0,1],[0,BED,0,1],[1,BED,0,1],[2.2,BED,0,1]],LI.concrete,SOOT,{ao:.8});
  const bar=(x0,y0,x1,y1,lay,c,q)=>{pull([[x1,y1,1,0],[x1,y0,1,0]],lay,c,q);pull([[x0,y1,0,1],[x1,y1,0,1]],lay,c,q);pull([[x0,y0,-1,0],[x0,y1,-1,0]],lay,c,q);};
  for(const s of[-1,1]){const x=s*.7525;bar(x-.065,BED+.13,x+.065,BED+.16,PAINT,C('#5a4636'),{tun:0,ao:.8});bar(x-.012,BED+.16,x+.012,-.03,PAINT,C('#5a4636'),{tun:0,ao:.7});bar(x-.034,-.035,x+.034,0,PAINT,C('#c9cdd2'),{tun:0,ao:1.7});}
  bar(1.62,-.02,1.80,.03,PAINT,C('#c8a53a'),{tun:0});bar(1.67,-.1,1.75,-.03,PAINT,C('#7a7672'),{tun:0});
  // cables on the wall, and the rail one can hold on to
  for(const[x,y,r,c]of[[2.13,1.75,.035,'#6e7072'],[2.13,1.92,.028,'#7a6a58'],[2.13,2.07,.04,'#4c5052'],[2.12,2.24,.03,'#8a6a42'],[-2.13,1.2,.03,'#9a9c9e'],[-2.11,2.02,.055,'#a8402f'],[-2.12,2.18,.035,'#8f9496']])pull(x>0?[[x+r,y-r,.7,-.7],[x-r,y-r,-.7,-.7],[x-r,y+r,-.7,.7],[x+r,y+r,.7,.7]]:[[x-r,y+r,-.7,.7],[x+r,y+r,.7,.7],[x+r,y-r,.7,-.7],[x-r,y-r,-.7,-.7]],PAINT,C(c));
  const at=(s,x,y,sx,sy,sz,lay,c,ao=1,em=0,no='',cell=9)=>{track.at(s,a);track.at(s+.6,f);track.at(s-.6,g);const l=hypot(f.x-g.x,f.z-g.z),tx=(f.x-g.x)/l,tz=(f.z-g.z)/l,rx=-tz,rz=tx,i0=b.P.length;b.box(-sx/2,-sy/2,-sz/2,sx/2,sy/2,sz/2,lay,c,{em,no,cell});
    for(let i=i0;i<b.P.length;i+=3){const X=b.P[i]+x,Y=b.P[i+1]+y,Z=b.P[i+2],q=b.N[i],w=b.N[i+2],k=i/3*4,e=glim(s-Z,X,Y,q,b.N[i+1],near)*ao;b.P[i]=a.x-o.x+rx*X-tx*Z;b.P[i+1]=Y;b.P[i+2]=a.z-o.z+rz*X-tz*Z;b.N[i]=rx*q-tx*w;b.N[i+2]=rz*q-tz*w;b.L[k]=e;b.L[k+1]=e*.93;b.L[k+2]=e*.8;}};
  for(let s=ceil(s0/.7)*.7;s<s1;s+=.7)at(s,0,BED+.065,2.3,.13,.25,LI.wood_worn,C('#6a5a4a'),.8,0,'y-');
  for(let s=ceil(s0/2.4)*2.4;s<s1;s+=2.4)if(!inside){at(s,2.15,2,.06,.7,.05,PAINT,BLACK,1,0,'x+');at(s,-2.15,2.08,.06,.42,.05,PAINT,BLACK,1,0,'x-');}
  for(let s=ceil(s0/LAMPS)*LAMPS;s<s1;s+=LAMPS)if(!inside&&near(s)>1){at(s,1.93,2.95,.1,.16,.7,PAINT,C('#ffe2b0'),1,5,'');at(s,2.02,2.95,.12,.24,.82,PAINT,BLACK,.6,0,'x-');}
  if(!inside)for(let s=ceil(s0/3)*3;s<s1;s+=3)if(near(s)>.5){for(const e of[-1,1]){at(s,e*2.05,2,.022,4.7,.24,PAINT,C('#7a4a3a'),1,0,'y-y+',1.2);at(s,e*2.12,2,.16,4.7,.02,PAINT,C('#6a4034'),1,0,'y-y+',1.2);}at(s,0,4.27,4.4,.26,.2,PAINT,C('#6a4034'),1,0,'y+x-x+',1.2);}
  // and between them others on the left, as high as one's eyes in a train
  for(let s=ceil(s0/LAMPS-.5)*LAMPS+LAMPS/2;s<s1;s+=LAMPS)if(!inside&&near(s)>1){at(s,-2.02,2.62,.1,.14,.6,PAINT,C('#dfeeff'),1,5,'');at(s,-2.11,2.62,.12,.22,.72,PAINT,BLACK,.6,0,'x+');}
  return b.geo();}
const glim=(s,x,y,nx,ny,near)=>{let e=.018;const s0=Math.round(s/LAMPS)*LAMPS;for(let k=-1;k<2;k++){const q=s0+k*LAMPS;if(near(q)<=1)continue;const dx=1.85-x,dy=2.9-y,d2=dx*dx+dy*dy+(q-s)**2,d=sqrt(d2);e+=2.3*max(0,(nx*dx+ny*dy)/d*.75+.25)/(d2+.7);}const s2=(floor(s/LAMPS)+.5)*LAMPS;for(let k=-1;k<2;k++){const q=s2+k*LAMPS;if(near(q)<=1)continue;const dx=-1.92-x,dy=2.6-y,d2=dx*dx+dy*dy+(q-s)**2,d=sqrt(d2);e+=2*max(0,(nx*dx+ny*dy)/d*.75+.25)/(d2+.7);}const d=near(s);if(d<16)e+=.45*((16-d)/16)**2;return e;};
