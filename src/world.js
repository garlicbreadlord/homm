// ===== interior =====
const LAY={
 row:{x:[-2.78,2.78],z:[-11.78,-.24],holes:{1:[-2.78,-1.9,-9,-5],2:[-2.78,-1.9,-9,-5]},st:[{x:[-2.78,-1.9],z0:-5,d:-1,n:16,L:0},{x:[-2.78,-1.9],z0:-5,d:-1,n:16,L:1,open:1}],
  walls:[[0,'z',-1.9,-9,-5,3.1],[0,'x',-9,-2.78,-1.9,3.1],
   [1,'z',-.7,-11.78,-.24,3.1,[[-8.9,-8,0,2.1],[-6.7,-5.8,0,2.1],[-4.5,-3.6,0,2.1]]],[1,'x',-5,-.7,2.78,3.1],[1,'x',-7.5,-.7,2.78,3.1],[1,'z',-1.9,-9,-5,1,[],.05,1],
   [2,'z',-.7,-11.78,-.24,3.1,[[-8.9,-8,0,2.1],[-6.7,-5.8,0,2.1],[-4.5,-3.6,0,2.1]]],[2,'x',-5,-.7,2.78,3.1],[2,'x',-7.5,-.7,2.78,3.1],[2,'z',-1.9,-9,-5,1,[],.05,1],[2,'x',-5,-2.78,-1.9,1,[],.05,1]],
  lights:[[0,.4,-3],[0,.4,-8.5],[1,1,-3],[1,1,-10],[1,-1.3,-7],[2,1,-3],[2,1,-10],[2,-1.3,-8]]},
 sub:{x:[-5.76,5.76],z:[-8.74,-.24],holes:{},st:[],walls:[[0,'z',1.5,-8.74,-.24,3.1,[[-8,-7.1,0,2.1],[-1.6,-.7,0,2.1]]],[0,'x',-4.5,1.5,5.76,3.1],[0,'z',4,-4.5,-2.3,3.1,[[-3.3,-2.5,0,2.1]]],[0,'x',-2.3,4,5.76,3.1]],
  lights:[[0,-2.4,-2.5],[0,-2.4,-6.6],[0,3,-2.4],[0,3.6,-6.6]]},
 sub2:{x:[-5.76,5.76],z:[-8.74,-.24],holes:{1:[1.5,2.4,-5.2,-1.2]},st:[{x:[1.5,2.4],z0:-1.2,d:-1,n:16,L:0}],
  walls:[[0,'z',2.4,-5.2,-1.2,3.1],[0,'x',-5.2,2.4,5.76,3.1,[[3.4,4.8,0,2.4]]],
   [1,'z',-.5,-8.74,-.24,3.1,[[-3.6,-2.7,0,2.1],[-5.5,-4.6,0,2.1],[-7.6,-6.7,0,2.1]]],[1,'x',-4.2,-5.76,-.5,3.1],[1,'x',-6,-5.76,-.5,3.1],[1,'z',2.4,-8.74,-.24,3.1,[[-7.3,-6.4,0,2.1]]],[1,'z',1.5,-5.2,-1.2,1,[],.05,1],[1,'x',-1.2,1.5,2.4,1,[],.05,1]],
  lights:[[0,-2.4,-2.5],[0,-3.3,-6.6],[0,4.1,-7],[0,4.1,-2.4],[1,-3,-2.2],[1,-3,-5],[1,-3,-7.4],[1,4,-4],[1,.9,-6.8]]}
};LAY.cust={x:[-8,8],z:[-8,2],holes:{},st:[],lights:[]};

const fkey=()=>S.type==='row'?'row':S.custom?'cust':((SS[S.style]||{}).fl>1?'sub2':'sub');
const fdata=()=>{const k=fkey();if(k==='cust'){const sg=JSON.stringify(cps().filter(p=>BLDGK(p.k)));if(S.furnSig!==sg||!S.furn.cust){S.furnSig=sg;S.furn.cust=autoFurn()}return S.furn.cust}return S.furn[k]||(S.furn[k]=DEFF[k].map(([k,x,z,L,r,y])=>({k,x,z,L,r:r||0,y:y||0})))};
function interior(Hh,key){
  const L=LAY[key],NL=Hh.NL,T=TH(),b=Hh.b,F=Hh.F,[x0,x1]=L.x,[z0,z1]=L.z,cx=(x0+x1)/2,cz=(z0+z1)/2,dw=x1-x0,dz=z1-z0;
  const TW=S.iw||T.wall,TF=S.ifl||T.floor;IW=RICH?fmat('plaster',TW):pmat(TW,.92);FM=T.fk==='flat'?pmat(TF,.85):T.fk==='concrete'&&!S.ifl?fmat('concrete',TF):fmat('plank',TF);
  for(let l=0;l<NL;l++){const y0=b+l*F,g=Hh.lv[l];
    wallO(g,IW,'x',z1-.01,x0,x1,y0,F-.2,Hh.ops[l],.02,null,Hh.walls);
    const bd=Hh.bdoor,sw=(Hh.sw&&Hh.sw[l])||{L:[],R:[],B:[]},cl=o=>o.map(([p0,p1,y,t])=>[p0,p1,y,Math.min(t,F-.2)]),tag=(n0,sd)=>{for(let j=n0;j<Hh.walls.length;j++){Hh.walls[j].userData.side=sd;Hh.walls[j].userData.lev=l}};
    let n0=Hh.walls.length;wallO(g,IW,'z',x0+.01,z0,z1,y0,F-.2,cl(sw.L),.02,null,Hh.walls);tag(n0,'L');n0=Hh.walls.length;wallO(g,IW,'z',x1-.01,z0,z1,y0,F-.2,cl(sw.R),.02,null,Hh.walls);tag(n0,'R');
    n0=Hh.walls.length;wallO(g,IW,'x',z0+.01,x0,x1,y0,F-.2,cl([...sw.B,...(l===0&&bd?[[bd.x0,bd.x1,0,bd.h]]:[])]),.02,null,Hh.walls);tag(n0,'B');
    }
  const f0=B(dw,.04,dz,FM,cx,b-.019,cz,Hh.lv[0]);f0.userData.fl=0;Hh.floors[0].push(f0);
  for(let l=1;l<NL;l++){const y=b+l*F,[hx0,hx1,hz0,hz1]=L.holes[l];for(const[a,bb,c0,c1]of[[hx1,x1,z0,z1],[x0,hx1,hz1,z1],[x0,hx1,z0,hz0],[x0,hx0,hz0,hz1]]){if(bb-a<.01||c1-c0<.01)continue;const s=B(bb-a,.2,c1-c0,FM,(a+bb)/2,y-.1,(c0+c1)/2,Hh.lv[l]);s.userData.fl=l;Hh.floors[l].push(s);B(bb-a,.01,c1-c0,IW,(a+bb)/2,y-.206,(c0+c1)/2,Hh.lv[l]);Hh.sur.push([a,bb,c0,c1,y])}}
  for(const st0 of L.st){if(st0.L+1>=NL)continue;if(S.stair==='spiral'){spiralStair(Hh,st0,b,F,FM,T);continue}const st=S.stair==='float'?{...st0,open:1}:st0;const run=.25,rise=F/st.n,y0=b+st.L*F,g=Hh.lv[st.L];
    const sw=st.x[1]-st.x[0],sx0=(st.x[0]+st.x[1])/2;if(st.open){const Ls=Math.hypot(st.n*run,F),pl=B(sw,.14,Ls,IW,sx0,y0+F/2-.2,st.z0+st.d*st.n*run/2,g);pl.rotation.x=-st.d*Math.atan2(F,st.n*run)}
    for(let i=0;i<st.n;i++){const hh=rise*(i+1),za=st.z0+st.d*run*i,zb=st.z0+st.d*run*(i+1),zc=(za+zb)/2;B(sw,.05,run+.02,FM,sx0,y0+hh-.025,zc,g);if(st.open){B(sw,rise-.05,.02,IW,sx0,y0+hh-rise/2-.025,za+st.d*.01,g);Hh.sur.push([st.x[0],st.x[1],Math.min(za,zb),Math.max(za,zb),y0+hh]);continue}B(sw,hh-.05,run,IW,sx0,y0+(hh-.05)/2,zc,g);
      Hh.sur.push([st.x[0],st.x[1],Math.min(za,zb),Math.max(za,zb),y0+hh]);if(hh>.9)Hh.sol.push([st.x[0],st.x[1],Math.min(za,zb),Math.max(za,zb),y0,y0+hh-.5])}}
  B(dw,.2,dz,IW,cx,b+NL*F-.1,cz,Hh.ceil);Hh.nPer=Hh.walls.length;
  for(const[l,ax,c,a,bb,h,ops,th,rail]of L.walls){if(l>=NL)continue;if(rail){const m=pmat(T.wood,.5);if(ax==='z')B(.09,.05,bb-a,m,c,b+l*F+h+.025,(a+bb)/2,Hh.lv[l]);else B(bb-a,.05,.09,m,(a+bb)/2,b+l*F+h+.025,c,Hh.lv[l])}wallO(Hh.lv[l],IW,ax,c,a,bb,b+l*F,h>2.5?F-.2:h,(ops||[]).filter(o=>o[1]-o[0]>.01&&o[3]>0),th||.12,Hh.sol,Hh.walls)}
  for(const[l,x,z]of L.lights){if(l>=NL)continue;const pl=new T3.Object3D();pl.position.set(x,b+l*F+F-.75,z);Hh.lv[l].add(pl);LAMPS.push(pl);const d=C(.14,.14,.03,emat('#ffffff','#fff1dc',.2,1.2),x,b+(l+1)*F-.215,z,Hh.lv[l],20)}
  Hh.idoors=[];const DM=pmat(T.wall==='#efeeea'?'#ffffff':shade(T.wall,.04),.5),HM=pmat('#b9a27a',.3,.8);
  for(const[l,ax,c,a,bb,h,ops,th,rail]of L.walls){if(l>=NL||rail||!ops)continue;for(const o of ops){const ow=o[1]-o[0];if(o[2]>.05||o[3]>2.4||ow>1.25||ow<.6)continue;
    const pv=new T3.Group(),dw2=ow-.03,y=b+l*F;if(ax==='z'){pv.position.set(c,y,o[0]+.015);B(.04,2.04,dw2,DM,0,1.02,dw2/2,pv);SP(.03,HM,.05,1,dw2-.08,pv,8,6);SP(.03,HM,-.05,1,dw2-.08,pv,8,6)}
    else{pv.position.set(o[0]+.015,y,c);B(dw2,2.04,.04,DM,dw2/2,1.02,0,pv);SP(.03,HM,dw2-.08,1,.05,pv,8,6);SP(.03,HM,dw2-.08,1,-.05,pv,8,6)}
    Hh.lv[l].add(pv);Hh.idoors.push({pv,L:l,a:0,cx:ax==='z'?c:(o[0]+o[1])/2,cz:ax==='z'?(o[0]+o[1])/2:c})}}
  if(Hh.bdoor){const bd=Hh.bdoor,y=b,zc=-Hh.D+.1,fr=pmat('#2b2b2b',.45,.3),gm=GLT,ww=bd.x1-bd.x0,h=bd.h-.02;
    const leaf=(w)=>{const g=new T3.Group();for(const[a,bb,c2,d2]of[[w,.05,w/2,h-.025],[w,.05,w/2,.025],[.05,h,.025,h/2],[.05,h,w-.025,h/2]])B(a,bb,.05,fr,c2,d2,0,g);const p=new T3.Mesh(new T3.PlaneGeometry(w-.1,h-.1),gm);p.position.set(w/2,h/2,0);g.add(p);return g};
    if(bd.type==='slide'){const hw=ww/2,fx=leaf(hw),mv=leaf(hw+.04);fx.position.set(bd.x0,y,zc-.05);mv.position.set(bd.x0+hw-.04,y,zc+.04);Hh.lv[0].add(fx,mv);Hh.idoors.push({pv:mv,L:0,a:0,cx:(bd.x0+bd.x1)/2,cz:zc,f:a=>mv.position.x=bd.x0+hw-.04-(hw-.1)*a})}
    else{const hw=ww/2,l1=new T3.Group(),l2=new T3.Group(),a1=leaf(hw),a2=leaf(hw);l1.add(a1);a2.position.x=-hw;l2.add(a2);l1.position.set(bd.x0,y,zc-.08);l2.position.set(bd.x1,y,zc-.08);Hh.lv[0].add(l1,l2);
      Hh.idoors.push({pv:l1,L:0,a:0,cx:(bd.x0+bd.x1)/2,cz:zc,f:a=>{l1.rotation.y=1.4*a;l2.rotation.y=-1.4*a}})}}
  for(let l=0;l<NL;l++)shadowAll(Hh.lv[l]);
}
function spiralStair(Hh,st,b,F,FM,T){const run=.25,n=Math.max(13,st.n),rise=F/n,y0=b+st.L*F,g=Hh.lv[st.L],sx0=(st.x[0]+st.x[1])/2,zt=st.z0+st.d*run*st.n,cz=zt-st.d*.95,R=.95,mt=pmat('#2b2b2b',.4,.6);
  C(.07,.07,F+1,mt,sx0,y0+(F+1)/2,cz,g,12);Hh.sol.push([sx0-.12,sx0+.12,cz-.12,cz+.12,y0,y0+F+1]);
  const aEnd=st.d>0?0:PI,span=PI*1.75;
  for(let i=0;i<n;i++){const a=aEnd-span+span*(i+.5)/n,hh=rise*(i+1),tr=B(R-.08,.05,.42,FM,0,0,0,g);tr.position.set(sx0+Math.sin(a)*(R/2+.04),y0+hh-.025,cz+Math.cos(a)*(R/2+.04));tr.rotation.y=a+PI/2;
    const px=sx0+Math.sin(a)*(R-.04),pz=cz+Math.cos(a)*(R-.04);C(.012,.012,.9,mt,px,y0+hh+.45,pz,g,5);
    const sx=sx0+Math.sin(a)*.55,sz=cz+Math.cos(a)*.55;Hh.sur.push([sx-.2,sx+.2,sz-.2,sz+.2,y0+hh])}
  const pts=[];for(let i=0;i<=40;i++){const a=aEnd-span+span*i/40;pts.push(new T3.Vector3(sx0+Math.sin(a)*(R-.04),y0+rise*n*i/40+.92,cz+Math.cos(a)*(R-.04)))}
  const rl=new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts),60,.025,6),pmat(T.wood||'#6b4a2e',.5));g.add(rl)}
function inStair(o){const L=LAY[fkey()],m=.3;const h=L.holes[o.L];if(h&&o.L<HOME.NL&&o.x>h[0]-m&&o.x<h[1]+m&&o.z>h[2]-m&&o.z<h[3]+m)return true;for(const st of L.st){if(st.L!==o.L||st.L+1>=HOME.NL)continue;const z1=st.z0+st.d*st.n*.25;if(o.x>st.x[0]-m&&o.x<st.x[1]+m&&o.z>Math.min(st.z0,z1)-m&&o.z<Math.max(st.z0,z1)+m)return true}return false}
// wall art that would land on a window slides along the wall a little, or stays off
function artClear(o){const Ly=LAY[fkey()],sw=HOME.sw&&HOME.sw[o.L||0];if(!Ly||!sw)return o;const[x0,x1]=Ly.x,[z0]=Ly.z,sd=Math.abs(o.x-x0)<.4?'L':Math.abs(o.x-x1)<.4?'R':Math.abs(o.z-z0)<.4?'B':null;if(!sd||!sw[sd].length)return o;
  const p0=sd==='B'?o.x:o.z,ok=p=>sw[sd].every(([a,b])=>p+.95<a||p-.95>b);if(ok(p0))return o;for(let d=.3;d<=1.51;d+=.3)for(const p of[p0-d,p0+d])if(ok(p))return sd==='B'?{...o,x:p}:{...o,z:p};return null}
function addF(i){let o=fdata()[i];if(!o||o.L>=HOME.NL||(o.k!=='pendant'&&!o.placed&&inStair(o)))return null;if(o.k==='art'&&!o.placed){o=artClear(o);if(!o)return null}const g=mkFurn(o);try{lived(g,o,i)}catch(e){console.warn('lived',o.k,e.message)}g.position.set(o.x*HOME.sx,HOME.b+o.L*HOME.F+(o.y||0),o.z*HOME.sz);g.rotation.y=o.r||0;g.userData.fi=i;g.userData.y0=g.position.y;HOME.flv[o.L].add(g);HOME.fobj[i]=g;fsolOf(i);return g}
function buildHome(){
  if(HOME){W3.remove(HOME.root);HOME.root.traverse(o=>{if(o.geometry)o.geometry.dispose()})}LAMPS=[];
  seed=5;const _ch=S['ch'+S.type];const st={F:_ch?_ch+.2:0,style:S.style,mat:S.mat,fc:S.fc,tc:S.tc,dc:S.dc,rc:S.rc,rm:S.rm,gr:S.gr,sh:S.sh,yard:yd()};
  if(HAND)cancelHand();LAMPL=[];const CU=S.custom&&S.type!=='row';HOME=(CU?customHome:S.type==='row'?rowHome:subHome)(st,{shell:1});HOME.fobj=[];HOME.fsol=[];HOME.da=HOME.dt=0;if(!CU)interior(HOME,fkey());
  const sx=HOME.sx=CU?1:S.hw||1,sz=HOME.sz=CU?1:S.hd||1;for(const L of[HOME.sol,HOME.sur])for(const s of L){s[0]*=sx;s[1]*=sx;s[2]*=sz;s[3]*=sz}HOME.g.scale.set(sx,1,sz);HOME.W*=sx;HOME.D*=sz;
  HOME.root=new T3.Group();HOME.root.add(HOME.g);if(S.type!=='row'&&!CU){subYard();HOME.landG=new T3.Group();landList().forEach((p,i)=>{if(!p)return;const pg=new T3.Group();pg.userData.land=i;landOn(HOME,p,HOME.M,pg);HOME.landG.add(pg)});shadowAll(HOME.landG);HOME.root.add(HOME.landG)}HOME.flv=[0,1,2].map(()=>new T3.Group());HOME.root.add(...HOME.flv);
  fdata().forEach((o,i)=>o&&addF(i));try{applyWallF()}catch(e){console.warn(e)}W3.add(HOME.root);lampLights();applyMode();setSun();
}
// ===== world =====
let BND=[-52,52,-11.9,27.2],FOG,TREES=[],LEAFMS=[],RAIN=null,SNOWP=null;
const LEAFC={summer:['#4d7a33','#5c8a3a','#44702f'],spring:['#8cc063','#a5cf74','#f3c4d4'],fall:['#c8531f','#e0a030','#a8401c'],winter:0,snow:0,rain:['#3f6b2c','#4d7a33','#3a6428']};
const GRASSC={summer:'#6f8f4a',spring:'#7fa552',fall:'#8a8a4e',winter:'#8d8a6c',snow:'#e9edf1',rain:'#56733c'};
const WXL={summer:{s:1,h:1,sky:'#ffffff',fog:1,ex:1},spring:{s:.95,h:1.05,sky:'#f4f8ff',fog:.95,ex:1},fall:{s:.85,h:.95,sky:'#fff1e0',fog:.85,ex:1},winter:{s:.7,h:1.05,sky:'#e8eef4',fog:.8,ex:1.02},snow:{s:.18,h:1.5,sky:'#c9d0d6',fog:.32,ex:1.12},rain:{s:.08,h:1.25,sky:'#9aa2aa',fog:.38,ex:1.05}};
let LEAFIN=[];function leafM(i){if(LEAFMS[i])return LEAFMS[i];const m=new T3.MeshStandardMaterial({map:leafTex('#e6e6e6'),alphaTest:.45,side:T3.DoubleSide,roughness:.8,color:col('#4d7a33')});m.userData.leaf=1;LEAFIN[i]=new T3.MeshStandardMaterial({color:col('#2c4a20'),roughness:1});return LEAFMS[i]=m}
function car(hex,van){const g=new T3.Group(),m=pmat(hex,.28,.45),k=pmat('#151515',.8),tr=pmat('#2a2a2a',.7),L=van?5:4.4,Wd=1.8;
  const pr=van?[[-L/2,.32],[L/2,.32],[L/2+.02,.9],[L/2-.35,1.25],[L/2-.9,2.05],[-L/2,2.1]]:[[-L/2,.32],[L/2,.32],[L/2+.04,.74],[L/2-.75,.92],[.6,1.38],[-.95,1.42],[-1.75,.98],[-L/2-.02,.9]];
  const body=EX(shp(pr),Wd,m);body.position.z=-Wd/2;g.add(body);
  const gh=van?[[L/2-.42,1.3],[L/2-.92,2],[L/2-1.3,2],[L/2-1.3,1.3]]:[[1.05,.97],[.55,1.33],[-.88,1.36],[-1.6,1]];const gw=EX(shp(gh),Wd+.02,GLD);gw.position.z=-Wd/2-.01;g.add(gw);
  if(van){B(L-1.6,.5,Wd+.02,GLD,-.6,1.55,0,g).visible=false}
  B(L+.04,.14,Wd+.04,tr,0,.38,0,g);
  for(const sx of[-L/2+.82,L/2-.85])for(const sz of[-.82,.82]){const w=C(.34,.34,.24,k,sx,.34,sz,g,16);w.rotation.x=P2;const hc=C(.2,.2,.25,pmat('#a9adb1',.3,.8),sx,.34,sz,g,12);hc.rotation.x=P2}
  for(const s of[-1,1]){B(.05,.12,.32,emat('#fff','#fff7dd',.2,1.5),L/2+.03,.72,s*.6,g);B(.05,.12,.28,emat('#7a1010','#ff2a1a',.3,1.2),-L/2-.03,.75,s*.66,g)}
  return g}
function person(){const g=new T3.Group(),cl=pmat(pick(['#9c2a22','#22304a','#e9e1cf','#2f6f6a','#d39a2c','#3a3a3a','#8a9a7b','#d8a7a0','#6b4a2f','#f4f2ec']),.85),pn=pmat(pick(['#1f2a3a','#2c2c2c','#5a4632','#6b6b6b','#c4b8a0']),.85),sk=pmat(pick(['#e0b48a','#c68b5d','#8d5a3b','#f1c9a5','#6b4430']),.65),sh=pmat('#1a1a1a',.6),hr=pmat(pick(['#1a1a1a','#5a3520','#c49a64','#3b2a1e','#9a9894']),.9);
  const tor=C(.17,.14,.58,cl,0,1.18,0,g,12);tor.scale.z=.72;C(.05,.05,.1,sk,0,1.5,0,g,8);const hd=SP(.105,sk,0,1.63,0,g,14,10);hd.scale.set(.9,1.08,.95);const hh=SP(.11,hr,-.015,1.68,0,g,14,8);hh.scale.set(.95,.8,1);
  if(rnd()<.3)B(.12,.36,.3,pmat(pick(['#5a3520','#1a1a1a','#c49a64']),.6),0,1.2,-.24,g);
  g.userData.legs=[];g.userData.arms=[];
  for(const s of[-1,1]){const p=new T3.Group();p.position.set(0,.9,s*.085);C(.068,.055,.86,pn,0,-.43,0,p,8);B(.26,.08,.11,sh,.05,-.86,0,p);g.add(p);g.userData.legs.push(p);
    const a=new T3.Group();a.position.set(0,1.43,s*.2);C(.045,.04,.6,cl,0,-.3,0,a,8);SP(.045,sk,0,-.62,0,a,8,6);g.add(a);g.userData.arms.push(a)}
  if(rnd()<.15){const um=new T3.Group();C(.6,.02,.3,pmat(pick(['#1a1a1a','#22304a','#9c2a22']),.6),0,2.1,0,um,12);C(.01,.01,.7,IK,0,1.75,0,um,4);g.add(um);g.userData.umb=um;um.visible=false}
  return g}
function dog(){const g=new T3.Group(),m=pmat(pick(['#c49a64','#1a1a1a','#8a5a33','#f1efe9']),.9);B(.55,.22,.2,m,0,.4,0,g);B(.22,.18,.16,m,.32,.55,0,g);for(const x of[-.2,.2])for(const z of[-.07,.07])C(.03,.03,.3,m,x,.15,z,g,6);return g}
function bike(){const g=new T3.Group(),fm=pmat(pick(['#2f6f6a','#9c2a22','#1a1a1a','#d9d6cf','#c99a2e']),.4,.5),k=pmat('#151515',.7);
  for(const x of[-.52,.52]){const t=new T3.Mesh(new T3.TorusGeometry(.33,.025,6,24),k);t.position.set(x,.35,0);g.add(t)}
  const bar=(x0,y0,x1,y1)=>{const L=Math.hypot(x1-x0,y1-y0),b=B(L,.035,.035,fm,(x0+x1)/2,(y0+y1)/2,0,g);b.rotation.z=Math.atan2(y1-y0,x1-x0)};
  bar(-.52,.35,-.05,.35);bar(-.05,.35,-.15,.85);bar(-.15,.85,.42,.82);bar(.42,.82,.52,.35);bar(-.05,.35,.42,.82);bar(-.52,.35,-.15,.85);B(.22,.05,.1,k,-.17,.9,0,g);B(.04,.04,.48,k,.44,1,0,g);
  const p=person();p.position.set(-.12,-.05,0);p.scale.setScalar(.98);for(const L of p.userData.legs){L.rotation.z=.7;L.position.y=.95}for(const a of p.userData.arms)a.rotation.z=1.05;p.children[0].rotation.z=-.35;g.add(p);g.userData.rider=p;return g}
function tree(x,z,p,s=1,con,far){const g=new T3.Group(),bk=pmat('#4a3b30',.9);
  if(con){C(.15,.22,1.4,bk,0,.7,0,g,8);const lm=pmat(pick(['#2f4a30','#35553a','#2b4430']),.9);for(let i=0;i<4;i++){const cn=new T3.Mesh(new T3.ConeGeometry(2.1-i*.42,2.4,10),lm);cn.position.y=2.1+i*1.25;g.add(cn)}}
  else{const li=Math.floor(rnd()*3),lm=leafM(li),inn=LEAFIN[li],th=2.6+rnd()*.8;C(.11,.19,th+.6,bk,0,(th+.6)/2,0,g,8);
    const br=[];for(let k=0;k<5;k++){const a=k*1.26+rnd()*.5,el=.5+rnd()*.5,L=1.3+rnd()*.9;br.push([Math.cos(a)*L*Math.cos(el),th+Math.sin(el)*L,Math.sin(a)*L*Math.cos(el)])}
    for(const[bx,by,bz]of br){const L=Math.hypot(bx,by-th,bz),b=C(.03,.07,L,bk,bx/2,th+(by-th)/2,bz/2,g,5);b.lookAt(new T3.Vector3(bx,by,bz).add(g.position));b.rotateX(P2)}
    const cl=[[0,th+2.3,0,1.7],...br.map(([bx,by,bz])=>[bx*1.1,by+.5,bz*1.1,1.05+rnd()*.35]),[0,th+3.4,0,1.15]];
    for(const[cx,cy,cz,cr]of cl){const o=new T3.Mesh(new T3.IcosahedronGeometry(cr,1),lm);o.position.set(cx,cy,cz);o.rotation.set(rnd()*3,rnd()*3,0);g.add(o);const n=new T3.Mesh(new T3.IcosahedronGeometry(cr*.72,0),inn);n.position.set(cx,cy,cz);g.add(n)}}
  g.scale.setScalar(s);g.position.set(x,0,z);p.add(g);if(!far){TREES.push([x,z,s]);WSOL.push([x-.25,x+.25,z-.25,z+.25,0,5])}}
function lamp(x,z,p,rot){const m=pmat('#1d1f22',.5,.5);C(.07,.1,5.2,m,x,2.6,z,p,8);const a=B(1.3,.07,.07,m,x,5.1,z+(rot?.6:-.6),p);a.rotation.y=P2;B(.35,.14,.6,emat('#f3efe4','#ffe3ad',0,2.2),x,5.02,z+(rot?1.1:-1.1),p);WSOL.push([x-.15,x+.15,z-.15,z+.15,0,5]);LPOS.push([x,4.85,z+(rot?1.1:-1.1)])}
let LPOS=[],GAS=[],GASG=[];
function gaslamp(x,z,p){const m=pmat('#14181a',.45,.6);C(.2,.24,.35,m,x,.175,z,p,12);C(.16,.2,.25,m,x,.45,z,p,12);C(.06,.08,2.6,m,x,1.85,z,p,10);for(let i=0;i<3;i++)C(.09,.09,.05,m,x,.7+i*.9,z,p,12);
  B(.55,.04,.04,m,x,3.05,z,p);C(.07,.04,.18,m,x,3.2,z,p,8);C(.18,.12,.08,m,x,3.25,z,p,4);
  const gl=emat('#fff1d0','#ffb560',.9,1.4);gl.transparent=true;gl.opacity=.85;C(.2,.14,.5,gl,x,3.55,z,p,4,true);for(let i=0;i<4;i++){const a=i*P2+PI/4;B(.025,.5,.025,m,x+Math.cos(a)*.17,3.55,z+Math.sin(a)*.17,p)}
  const cap=new T3.Mesh(new T3.ConeGeometry(.28,.3,4),m);cap.position.set(x,3.95,z);cap.rotation.y=PI/4;p.add(cap);SP(.05,m,x,4.12,z,p,8,6);
  if(rnd()<.6){const bk=SP(.3,pmat('#4d6a39',.9),x+.28,2.72,z,p,10,8);bk.scale.y=.7;for(let f=0;f<6;f++)SP(.05,pmat(pick(['#e8a3b5','#c8531f','#f4f2ec','#9c2a22']),.7),x+.28+(rnd()-.5)*.5,2.75+rnd()*.15,z+(rnd()-.5)*.5,p,6,4);C(.2,.12,.18,pmat('#5a3520',.8),x+.28,2.6,z,p,10)}
  WSOL.push([x-.25,x+.25,z-.25,z+.25,0,4]);GAS.push([x,3.55,z])}
function sky(g){const [sc,sg]=cnv(256);const gr=sg.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#5d95d0');gr.addColorStop(.42,'#bcd6ec');gr.addColorStop(.5,'#e6ebee');gr.addColorStop(1,'#a9aaa6');sg.fillStyle=gr;sg.fillRect(0,0,256,256);
  skyM=new T3.MeshBasicMaterial({map:mkT(sc),side:T3.BackSide,fog:false});g.add(new T3.Mesh(new T3.SphereGeometry(480,32,16),skyM));
  sunDisc=new T3.Mesh(new T3.SphereGeometry(9,16,12),new T3.MeshBasicMaterial({color:0xfff3d6,fog:false}));g.add(sunDisc);
  const cl=new T3.Group(),cm=new T3.MeshStandardMaterial({color:0xffffff,roughness:1,emissive:col('#ffffff'),emissiveIntensity:.25,fog:false,transparent:true,opacity:.95});CLOUDM=cm;
  for(let i=0;i<26;i++){const x=(rnd()-.5)*700,z=(rnd()-.5)*700,y=90+rnd()*60;for(let j=0;j<6;j++){const s=SP(8+rnd()*10,cm,x+(rnd()-.5)*34,y+rnd()*6,z+(rnd()-.5)*18,cl,10,8);s.scale.y=.42}}
  const cg=merge(cl);cg.traverse(o=>{if(o.isMesh)o.castShadow=false});g.add(cg);CLOUDS=cg}
let CLOUDM,CLOUDS;
function mover(o,z,v,a=-130,b=130,walk){o.position.z=z;o.position.x=a+rnd()*(b-a);o.rotation.y=v>0?0:PI;MOV.push({o,v,a,b,walk});return o}
function walker(g,z,v,a,b){const p=person();shadowAll(p);g.add(p);mover(p,z,v,a,b,1);if(rnd()<.2){const d=dog();shadowAll(d);g.add(d);MOV.push({o:d,v,a,b,follow:p,dz:.45})}return p}
function props(st,z,side){// side 1 = our side (+z toward road)
  const k=pmat('#1d1f22',.6,.3),bag=pmat('#151515',.35),can=pmat('#3a4a3e',.6,.2);
  for(let x=-50;x<50;x+=rnd()*10+6){const r=rnd();
    if(r<.18){for(let i=0;i<3+rnd()*3;i++){const s=SP(.32,bag,x+rnd()*.9,.32,z+side*(rnd()*.5),st,8,6);s.scale.set(1,.9+rnd()*.3,1)}}
    else if(r<.3){C(.28,.25,.9,can,x,.6,z,st,14);C(.3,.3,.06,can,x,1.06,z,st,14);WSOL.push([x-.3,x+.3,z-.3,z+.3,0,1])}
    else if(r<.38){for(let i=0;i<3;i++){const t=new T3.Mesh(new T3.TorusGeometry(.38,.03,6,14,PI),k);t.position.set(x+i*.7,.16,z);g0(t,st)}WSOL.push([x-.4,x+1.8,z-.1,z+.1,0,1])}
    else if(r<.44){B(1.6,.06,.45,pmat('#6b4a2f',.7),x,.46,z,st);B(1.6,.4,.06,pmat('#6b4a2f',.7),x,.75,z+side*.2,st);for(const s of[-.7,.7])B(.05,.46,.45,k,x+s,.23,z,st);WSOL.push([x-.8,x+.8,z-.3,z+.3,0,1])}
    else if(r<.5){C(.035,.035,3,k,x,1.5,z,st,6);const sg=B(.8,.18,.02,pmat('#1f6b3a',.5),x,2.9,z,st);B(.02,.18,.8,pmat('#1f6b3a',.5),x,2.7,z,st);B(.35,.45,.02,pmat('#f4f2ec',.5),x,2.3,z,st);WSOL.push([x-.1,x+.1,z-.1,z+.1,0,3])}
  }}
function g0(o,p){p.add(o);return o}
function cityWorld(g){
  const HW=S.hw||1,DB=12*(S.hd||1),ZR=-DB-9;BND=[-52,52,ZR+.3,22.7];
  const st=new T3.Group(),asph=fmat('cobble','#6d655c'),walk=fmat('walk','#a7a49d'),pav=fmat('walk','#8c8e90'),cb=pmat('#96938b',.85);WETM=[asph,walk,pav];
  B(800,.1,800,asph,0,-.05,10,g).receiveShadow=true;
  B(300,.1,3.7,pav,0,.05,1.85,st);B(300,.16,3.14,walk,0,.08,5.27,st);B(300,.18,.22,cb,0,.09,6.73,st);
  B(300,.16,3.1,walk,0,.08,17.65,st);B(300,.18,.22,cb,0,.09,16.21,st);B(300,.1,3.7,pav,0,.05,21.05,st);
  const bl=pmat('#4f9a68',.8);B(300,.012,1.46,bl,0,.006,7.57,st);for(let x=-140;x<=140;x+=24)B(1.4,.014,1.4,fmat('bike','#4f9a68'),x,.008,7.57,st);
  const wl=pmat('#e8e4d8',.8);for(const z of[8.32,8.68])B(300,.013,.08,wl,0,.007,z,st);for(let x=-150;x<=150;x+=3){const h=B(.5,.013,.07,wl,x,.007,8.5,st);h.rotation.y=.8}
  for(let x=-150;x<=150;x+=6){B(.1,.012,.5,wl,x,.006,10.6,st);B(.1,.012,.5,wl,x,.006,14.2,st)}
  for(const x of[-54,54])for(let z=7.1;z<16;z+=.9)B(3.6,.012,.45,wl,x,.008,z,st);
  WSUR.push([-160,160,0,3.7,.1],[-160,160,3.7,6.84,.16],[-160,160,16.1,19.2,.16],[-160,160,19.2,23.1,.1]);
  const nb=Object.keys(RS).filter(k=>!['fairy','brut','tudor'].includes(k)),NC=['#6b4636','#8b3a2b','#5d3f30','#a65a48','#6f4a38','#7a3426','#94523f','#5a3a2c','#8e4632','#b8946a','#c9b79c','#7d3527'];
  const hs=new T3.Group();
  const mk=(x,z,rot)=>{const s=pick(nb),c=RS[s],h=rowHome({style:s,mat:c.mat,fc:/brick|stone|rough/.test(c.mat)?pick(NC):c.fc,tc:rnd()<.5?c.tc:pick(['#1a1a1a','#f4f2ec','#3b2a1e','#24382c']),dc:pick(['#1a1a1a','#3b2a1e','#24382c','#5e1f1c','#22304a','#9c2a22']),rc:'#4b4c50',sh:c.shut?1:0},{simple:1});h.g.position.set(x,0,z);h.g.rotation.y=rot?PI:0;hs.add(h.g);place(h.sol,x,z,rot,WSOL);place(h.sur,x,z,rot,WSUR);
    if(rnd()<.35){const ay=(c.base||0)+3.6+.9+(rnd()<.5?3.6:0);B(.7,.45,.5,pmat('#d9d6cf',.5,.2),x+(rnd()<.5?-1.8:0)*(rot?-1:1),ay,z+(rot?-.25:.25),hs)}
    for(let k=0;k<(rnd()<.5?2:1);k++)if(rnd()<.55){const px=x+(rot?1:-1)*(k?.3:2.6),pz=z+(rot?-1:1)*(1.8+rnd()*1.4);C(.25,.2,.45,pmat(pick(['#b5653d','#2b2b2b','#9a9894']),.7),px,.33,pz,hs,12);const b=SP(.32,pmat(pick(['#3f5f32','#4d6a39','#56703c']),.9),px,.78,pz,hs,10,8);b.scale.y=.9;if(rnd()<.5)for(let f=0;f<5;f++)SP(.05,pmat(pick(['#e8a3b5','#f4f2ec','#e0b43a','#c8531f']),.7),px+(rnd()-.5)*.45,.85+rnd()*.2,pz+(rnd()-.5)*.45,hs,6,4)}
    if(rnd()<.4){const bx=x+(rot?-1:1)*(1.3+rnd()*.8),bz=z+(rot?-1:1)*3.4;C(.24,.22,.9,pmat(pick(['#2b3a2e','#1f2a3a','#3a3a3a']),.55,.2),bx,.55,bz,hs,12)}};
  for(let i=1;i<=8;i++)for(const s of[-1,1])mk(s*(6*i+3*((S.hw||1)-1)),0,0);
  for(let i=-8;i<=8;i++)mk(i*6,22.9,1);
  st.add(merge(hs));
  const cards=new T3.Group(),fms=[facadeMat('#7a3426','#2b3440',0),facadeMat('#6b4636','#2b3440',0),facadeMat('#b8946a','#2b3440',0),facadeMat('#8d8f8f','#2b3440',1),facadeMat('#d8cdb5','#2b3440',0)];
  for(const z0 of[0,22.9])for(let x=54;x<170;x+=6)for(const s of[-1,1]){const h=10+Math.floor(rnd()*4)*3.3,m=pick(fms),zc=z0?z0+6:-6;B(6,h,12,m,s*x,h/2,zc,cards);B(6,.5,.7,pmat('#3a3a3a',.6),s*x,h+.25,z0?z0-.2:.2,cards)}
  for(const z0 of[-40,62])for(let x=-170;x<170;x+=6){const h=10+Math.floor(rnd()*3)*3.3;B(6,h,12,pick(fms),x,h/2,z0,cards)}
  const tms=[facadeMat('#9aa7b3','#1f2b38',1),facadeMat('#cdbfa6','#2b3440',0),facadeMat('#6f7780','#1c242c',1),facadeMat('#b05a3c','#2b3440',0),facadeMat('#e2d6bd','#26303a',1)];
  for(let i=0;i<50;i++){const side=i%2,x=(rnd()-.5)*480,z=side?90+rnd()*170:-70-rnd()*170,w=14+rnd()*22,d=14+rnd()*22,h=18+rnd()*rnd()*90;B(w,h,d,pick(tms),x,h/2,z,cards);if(rnd()<.4)C(1.2,1.2,2.4,pmat('#6b4a2f',.8),x+w*.2,h+1.2,z,cards,10)}
  // denser city beyond the block: mid-rises close in, a downtown of towers in the distance
  for(const z0 of[-62,-84,84,106])for(let x=-200;x<200;x+=8+rnd()*10){const w2=8+rnd()*10,h=14+rnd()*rnd()*40;B(w2,h,10+rnd()*8,pick(rnd()<.6?fms:tms),x,h/2,z0+(rnd()-.5)*6,cards);if(rnd()<.3)C(1,1,2.2,pmat('#6b4a2f',.8),x,h+1.1,z0,cards,8)}
  for(let i=0;i<170;i++){const far=rnd(),side=rnd()<.62?-1:1,x=(rnd()-.5)*(500+far*500),z=side*(130+far*330),w2=16+rnd()*26,d2=16+rnd()*26,tall=rnd()<.28,h=tall?90+rnd()*rnd()*230:28+rnd()*60,m=pick(tms);
    B(w2,h,d2,m,x,h/2,z,cards);if(tall){const h2=h*(.12+rnd()*.15);B(w2*.7,h2,d2*.7,m,x,h+h2/2,z,cards);if(rnd()<.5){const h3=h2*.6;B(w2*.4,h3,d2*.4,m,x,h+h2+h3/2,z,cards);if(rnd()<.6)C(.4,.6,14+rnd()*20,pmat('#c9ccd0',.4,.7),x,h+h2+h3+10,z,cards,6)}}}
  st.add(merge(cards));
  // back gardens: lawn behind the block, tall board fences between lots, and a furnished garden behind our house
  {const gg=new T3.Group(),fw=pmat('#7b5b3f',.85),fp=pmat('#5e452f',.85),lawn=GRASSM,pv=fmat('cobble','#8e8a82'),bed=pmat('#4a3626',.95);
   {const ox=3*HW,zb=-Math.max(12,DB);for(const s of[-1,1]){const L=150-ox;B(L,.04,40,lawn,s*(ox+L/2),.02,-12-20,gg);B(L,.05,.6,pv,s*(ox+L/2),.025,-12.3,gg)}B(2*ox,.04,52+zb,lawn,0,.02,(zb-52)/2,gg);B(2*ox,.05,.6,pv,0,.025,zb-.3,gg)}
   const fence=(x,z0,z1)=>{B(.05,1.8,z1-z0,fw,x,.9,(z0+z1)/2,gg);for(let z=z0;z<=z1;z+=2.4)B(.1,1.9,.1,fp,x,.95,z,gg);WSOL.push([x-.1,x+.1,z0,z1,0,2])};
   const bx=[3*HW];for(let i=1;i<=8;i++)bx.push(3*HW+6*i);for(const x of bx)for(const s of[-1,1])fence(s*x,ZR,s*x===3*HW||s*x===-3*HW?-DB:-12);
   B(102,1.8,.05,fw,0,.9,ZR,gg);for(let x=-51;x<=51;x+=2.4)B(.1,1.9,.1,fp,x,.95,ZR,gg);WSOL.push([-52,52,ZR-.1,ZR+.1,0,2]);
   for(let i=1;i<=8;i++)for(const s of[-1,1]){const cx=s*(3*HW+6*i-3);if(rnd()<.7)tree(cx+(rnd()-.5)*3,ZR+2+rnd()*3,gg,.6+rnd()*.4,rnd()<.2);if(rnd()<.6)B(5,.05,1.2,pv,cx,.04,-13,gg)}
   const Y=yd(),z0=-DB-5,x0=-3*HW+.1,x1=3*HW-.1;if(Y.patio&&!Y.pool)B(x1-x0-.6,.05,z0-ZR>3?2.6:1.6,pv,0,.045,z0-1.3,gg);
   const zE=Math.min(z0,-DB-(Y.deck?5:2.4)*(S.hd||1)-.3);if(Y.garden)for(const s of[-1,1]){const x=s*(3*HW-.5);B(.8,.3,zE-ZR-.4,bed,x,.15,(zE+ZR)/2,gg);for(let z=ZR+.4;z<zE-.2;z+=.45){const b=SP(.22+rnd()*.12,pmat(pick(['#4f7a3a','#3f6b35','#5e8a44']),.9),x+(rnd()-.5)*.3,.42,z,gg,7,5);b.scale.y=.85;if(rnd()<.6)SP(.06,pmat(pick(['#e0566b','#f2c14e','#f7f3ea','#9b6bd1','#e86fa4']),.7),x+(rnd()-.5)*.3,.62,z,gg,5,3)}WSOL.push([x-.4,x+.4,ZR,zE,0,.35])}
   if(!Y.pool&&!Y.firepit)tree(-3*HW+1.2,ZR+1.3,gg,.7,0);if(Y.pool)poolG(gg,WSOL,.9,ZR+2.6,2,3.4,1);if(Y.firepit)firepitG(gg,WSOL,Y.pool?-1.3:-1.1,Y.pool?ZR+1.3:ZR+1.8,1.15);
   const wm=pmat('#6b4f36',.7),cm=pmat('#2b2b2b',.5,.3),tz=Y.pool?ZR+3.5:z0-1.3,qx=Y.pool?-1.3:Y.firepit?1:.4;if(Y.patio){C(.38,.38,.04,cm,qx,.74,tz,gg,20);C(.04,.04,.72,cm,qx,.37,tz,gg,8);for(const s of[-1,1]){B(.42,.05,.42,cm,qx+s*.62,.46,tz,gg);B(.42,.42,.04,cm,qx+s*.62,.69,tz-.2,gg)}WSOL.push([qx-.5,qx+.5,tz-.5,tz+.5,0,.8])}
   if(!Y.pool&&!Y.firepit){B(1.4,.08,.4,wm,0,.45,ZR+.45,gg);for(const s of[-.6,.6])B(.08,.45,.35,wm,s,.22,ZR+.45,gg)}
   const bm=emat('#fff3dc','#ffd9a0',.3,1.6),zA=-DB-2.8,zB=ZR+.35,P=[];for(let k=0;k<=4;k++)P.push([k%2?x1-.2:x0+.2,zA+(zB-zA)*k/4]);for(let k=0;k<4;k++){const[a,b]=[P[k],P[k+1]];{const wm2=pmat('#1d1d1d',.6);let pv=null;for(let t=0;t<=1.0001;t+=.1){const q=new T3.Vector3(a[0]+(b[0]-a[0])*t,2.5-Math.sin(t*PI)*.3,a[1]+(b[1]-a[1])*t);if(t<1)SP(.022,bm,q.x,q.y-.04,q.z,gg,6,4);if(pv){const d=q.clone().sub(pv),m=C(.006,.006,d.length(),wm2,(q.x+pv.x)/2,(q.y+pv.y)/2,(q.z+pv.z)/2,gg,4);m.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),d.normalize())}pv=q}}if(k%2===0)C(.03,.03,2.5,cm,b[0],1.25,b[1],gg,6)}
   for(const s of[-1,1])C(.04,.04,2.5,cm,s*(3*HW-.3),1.25,ZR+.3,gg,6);
   st.add(merge(gg))}
  const tr=new T3.Group(),ig=pmat('#1d1f22',.5,.4);
  for(let x=-51;x<=51;x+=6){if(Math.abs(x)<5)continue;const tx=x+rnd()*1.5;tree(tx,6.05,tr,1+rnd()*.3);B(1.2,.03,1,fmat('grass','#5a4a38'),tx,.165,6.05,tr);for(const[a,b,c,d]of[[1.2,.04,0,-.5],[1.2,.04,0,.5],[.04,1,-.6,0],[.04,1,.6,0]])B(a,.04,b,ig,tx+c,.45,6.05+d,tr)}
  for(let x=-50;x<=50;x+=6)tree(x+rnd()*1.5,16.85,tr,1+rnd()*.3);
  for(let x=-48;x<=48;x+=12){gaslamp(x+3,6.4,tr);gaslamp(x+9,16.5,tr)}
  for(let i=0;i<5;i++){const x=(rnd()-.5)*90;C(.13,.15,.55,pmat('#b3261e',.5),x,.42,6.4,tr,10);SP(.12,pmat('#b3261e',.5),x,.72,6.4,tr,10,8);WSOL.push([x-.2,x+.2,6.2,6.6,0,1])}
  for(const x of[-30,22]){B(.5,1.1,.45,pmat('#25344f',.5),x,.6,4.1,tr);C(.25,.25,.45,pmat('#25344f',.5),x,1.15,4.1,tr,12).rotation.z=P2;WSOL.push([x-.3,x+.3,3.8,4.4,0,1.3])}
  for(const x of[-53,53]){C(.08,.08,4.2,ig,x,2.1,6.45,tr,8);B(.35,1,.3,pmat('#1d1f22',.5),x,3.9,6.7,tr);for(const[y,c]of[[4.25,'#5a1010'],[3.95,'#5a4a10'],[3.65,'#105a2a']])SP(.1,emat(c,c==='#105a2a'?'#30ff80':'#300000',.2,1.2),x,y,6.87,tr,8,6)}
  props(tr,6.35,-1);props(tr,16.55,1);
  const CC=['#9c2a22','#22304a','#e9e6df','#1a1a1a','#8d8f8f','#2f6f6a','#c99a2e','#5d7386','#f4f2ec','#3a3a3a','#6b6b3a'];
  st.add(merge(tr));g.add(st);
}
// front gardens, hedges, picket fences, swings and beds so each lot feels lived in
const FENCES={picket:'White picket',board:'Wood privacy',iron:'Black iron',rail:'Split rail',none:'No fence'};
function fenceRun(g,ax,c,a,b,sty){if(sty==='none')return;const L=b-a,m=(a+b)/2,P=(w,h,d,mt,u,y)=>ax==='z'?B(w,h,d,mt,c,y,u,g):B(d,h,w,mt,u,y,c,g);
  if(sty==='board'){const mt=fmat('plank','#8a6a4a');P(.05,1.75,L,mt,m,.9);for(let u=a;u<=b;u+=2.4)P(.11,1.85,.11,pmat('#6d5238',.85),u,.92);WSOL.push(ax==='z'?[c-.1,c+.1,a,b,0,2]:[a,b,c-.1,c+.1,0,2]);return}
  if(sty==='iron'){const mt=pmat('#1e2124',.45,.6);for(const y of[.12,1.25])P(.04,.04,L,mt,m,y);for(let u=a;u<b;u+=.14)P(.022,1.25,.022,mt,u,.66);for(let u=a;u<=b;u+=2.4)P(.07,1.4,.07,mt,u,.7);WSOL.push(ax==='z'?[c-.08,c+.08,a,b,0,1.4]:[a,b,c-.08,c+.08,0,1.4]);return}
  if(sty==='rail'){const mt=pmat('#9a7b58',.9);for(const y of[.45,.85])P(.08,.09,L,mt,m,y);for(let u=a;u<=b;u+=2.2)P(.13,1.05,.13,mt,u,.52);WSOL.push(ax==='z'?[c-.1,c+.1,a,b,0,1.1]:[a,b,c-.1,c+.1,0,1.1]);return}
  const fm=pmat('#f4f2ec',.6);P(.06,.08,L,fm,m,.9);P(.06,.08,L,fm,m,.35);for(let u=a;u<b;u+=.25)P(.08,1.05,.03,fm,u,.52);WSOL.push(ax==='z'?[c-.1,c+.1,a,b,0,1.2]:[a,b,c-.1,c+.1,0,1.2])}
function garden(x,z,rot,ours,st,FY,OFY){if(ours&&S.type!=='row')return;const dz=rot?-1:1,fx=v=>x+(rot?-v:v),fz=v=>z+dz*v,mul=pmat('#4a3626',.95),fl=['#e0566b','#f2c14e','#f7f3ea','#9b6bd1','#ef8a3c','#e86fa4','#6fa8dc'];
  const flowers=(x0,x1,zz,dep)=>{B(Math.abs(x1-x0),.06,dep,mul,(x0+x1)/2,.03,zz,st);const n=Math.round(Math.abs(x1-x0)*5);for(let i=0;i<n;i++){const px=Math.min(x0,x1)+rnd()*Math.abs(x1-x0),pz=zz+(rnd()-.5)*dep*.8;
    const b=SP(.11+rnd()*.07,pmat(pick(['#4f7a3a','#3f6b35','#5e8a44']),.9),px,.14,pz,st,6,4);b.scale.y=.8;if(rnd()<.75)SP(.05+rnd()*.03,pmat(pick(fl),.7),px+(rnd()-.5)*.08,.26+rnd()*.06,pz,st,5,3)}};
  flowers(fx(-5.6),fx(-3.2),fz(.95),.8);flowers(fx(-.8),fx(4.2),fz(.95),.8);
  if(rnd()<.6)for(let v=-5.5;v<=-3.2;v+=.55){const s=SP(.32,pmat('#4b6a37',.9),fx(v),.28,fz(rnd()<.5?2.2:2.4),st,7,5);s.scale.set(1,.85,1)}
  const fy=rot?OFY:12+FY;if(!ours&&rnd()<.45){const zz=fz(fy-.6),pm=pmat('#f6f4ee',.6);for(const[a,b]of[[-9.6,-2.8],[-1.2,6.3]]){const x0=fx(a),x1=fx(b);B(Math.abs(x1-x0),.06,.04,pm,(x0+x1)/2,.75,zz,st);B(Math.abs(x1-x0),.06,.04,pm,(x0+x1)/2,.35,zz,st);for(let v=a;v<=b;v+=.16)B(.07,.95,.03,pm,fx(v),.47,zz,st)}}
  if(!ours&&rnd()<.35){const hx=fx(-9.5),hz=fz(2),hb=pmat('#3f5f30',.95);for(let v=2;v<fy-1;v+=.7){const s=SP(.55+rnd()*.12,hb,hx+(rnd()-.5)*.1,.6,fz(v),st,8,6);s.scale.set(.85,1.15,1)}}
  if(!ours&&rnd()<.4){const bx=fx(3.5),bz=fz(-12);C(.04,.06,.8,pmat('#9a958c',.8),bx,.4,bz,st,8);C(.35,.28,.1,pmat('#9a958c',.8),bx,.85,bz,st,12);C(.3,.3,.02,pmat('#7fa3b8',.2),bx,.91,bz,st,12)}
  if(!ours&&rnd()<.35){const gx=fx(-4),gz=fz(-13);for(const o of[0,1.4]){B(1.1,.3,2.4,pmat('#8a6a4a',.8),gx+o*(rot?-1:1),.15,gz,st);for(let i=0;i<6;i++)SP(.14,pmat(pick(['#4f7a3a','#6a9a48','#3f6b35']),.9),gx+o*(rot?-1:1)+(rnd()-.5)*.8,.38,gz+(rnd()-.5)*2,st,6,4)}}
  if(!ours&&rnd()<.25){const px=fx(5),pz=fz(-14.5),wm=pmat('#8a6a4a',.8);for(const s of[-1,1]){const l=C(.05,.05,2.3,wm,px+s*1,1.1,pz,st,6);l.rotation.z=s*.12}B(2.4,.09,.09,wm,px,2.25,pz,st);for(const s of[-.45,.45]){C(.008,.008,1.5,pmat('#d6d0c4',.7),px+s,1.45,pz,st,4);B(.45,.04,.18,pmat('#c84a3a',.6),px+s,.7,pz,st)}}
  for(const s of[-1,1]){const lx=fx(-2+s*.95),lz=fz(6);C(.03,.03,.55,pmat('#1d1f22',.5,.5),lx,.28,lz,st,6);SP(.07,emat('#fff3dc','#ffd9a0',.15,1.2),lx,.6,lz,st,8,6)}}
function subWorld(g){
  const FY=S.fy==null?-5:S.fy,OFY=7,OZ=23+FY+OFY,P=20,OFF=((S.lw||20)-20)/2,BY=9*(S.hd||1)+(S.by==null?8:S.by),SX=S.hw||1;BND=[-75,75,-BY-6,OZ-1.6];const sh=x=>x+Math.sign(x)*OFF;
  const st=new T3.Group(),grass=GRASSM,asph=fmat('asphalt','#34353a'),walk=fmat('walk','#bdbab2'),conc=fmat('concrete','#b9b6ae');WETM=[asph,walk,conc];
  B(1000,.1,1000,grass,0,-.05,0,g).receiveShadow=true;
  B(500,.03,7,asph,0,.015,17.5+FY,st);B(500,.1,2,walk,0,.05,13+FY,st);B(500,.1,2,walk,0,.05,22+FY,st);for(let x=-240;x<=240;x+=6)B(2.2,.01,.12,pmat('#e8d27a',.8),x,.035,17.5+FY,st);
  B(500,.11,.15,pmat('#a8a49b',.9),0,.055,14.05+FY,st);B(500,.11,.15,pmat('#a8a49b',.9),0,.055,20.95+FY,st);
  WSUR.push([-250,250,12+FY,14+FY,.1],[-250,250,21+FY,23+FY,.1]);
  const keys=Object.keys(SS),hs=new T3.Group(),FC=['#f2f0ea','#e6cf86','#8d9aa3','#a65a48','#3f6f6a','#d8cdb5','#6f7d63','#ece2c6','#5d7386','#8f2f24','#f4f2ec','#b8946a'];
  const lot=(x,z,rot,ours)=>{
    const dz=rot?-1:1,zf=z;if(ours&&S.custom){}else if(ours){const side=SS[S.style]&&SS[S.style].garage?'right':(S.dw||'right'),dm=S.ds==='asphalt'?asph:S.ds==='pavers'?fmat('cobble','#a08a72'):conc;if(side!=='none'){const L=12+FY;B(5,.04,L,dm,x+(side==='left'?-9:9)*SX,.025,L/2,st)}B(1.3,.04,11.7+FY,walk,x-2*SX,.02,(12+FY+.3)/2,st)}
    else{B(5,.04,rot?OFY:12+FY,conc,x+(rot?-9:9),.02,rot?zf+dz*OFY/2:(12+FY)/2,st);B(1.3,.04,rot?OFY:9.4+FY,walk,x+(rot?2:-2),.02,rot?zf+dz*OFY/2:7.3+FY/2,st)}
    if(!ours){const s=pick(keys),c=SS[s],h=subHome({style:s,mat:c.mat,fc:rnd()<.5?c.fc:pick(FC),tc:c.tc,dc:rnd()<.5?c.dc:pick(['#9c2a22','#1a1a1a','#22304a','#24382c','#e0b43a']),rc:c.rc},{simple:1});h.g.position.set(x,0,z);h.g.rotation.y=rot?PI:0;hs.add(h.g);place(h.sol,x,z,rot,WSOL);place(h.sur,x,z,rot,WSUR);
      for(let bx=-5.5;bx<=5.5;bx+=1.1){if(Math.abs(bx+2)<1.2)continue;const bs=SP(.45+rnd()*.25,pmat(pick(['#3f5f32','#4d6a39','#56703c']),.9),x+(rot?-bx:bx),.35,z+dz*.75,st,8,6);bs.scale.y=.8}}
    if(0){const cr=car(pick(['#9c2a22','#22304a','#e9e6df','#1a1a1a','#8d8f8f','#2f6f6a','#5d7386']),rnd()<.2);cr.rotation.y=P2;cr.position.set(x+(rot?-9:9),0,zf+dz*4.5);st.add(cr);WSOL.push([x+(rot?-10:8),x+(rot?-8:10),Math.min(zf+dz*2.1,zf+dz*6.9),Math.max(zf+dz*2.1,zf+dz*6.9),0,1.6])}
    const mx=x+(rot?-6:6),mz=rot?23.3+FY:11.7+FY;C(.04,.04,1.1,pmat('#2b2b2b',.6),mx,.55,mz,st,6);B(.25,.25,.5,pmat(pick(['#1a1a1a','#f4f2ec','#22304a']),.5),mx,1.15,mz,st);
    if(!ours&&rnd()<.35){const hx=x+(rot?-9:9)+(rot?1:-1)*2.2,hz=zf+dz*7.5;C(.05,.05,3,IK,hx,1.5,hz,st,8);B(1.1,.7,.05,pmat('#f4f2ec',.5),hx,3.1,hz-dz*.05,st);WSOL.push([hx-.1,hx+.1,hz-.1,hz+.1,0,3])}
    if(!ours&&rnd()<.3){const sx=x+(rnd()-.5)*8,sz=z-dz*14;const fm=pmat('#2f6f6a',.5,.3);for(const s of[-1.2,1.2])for(const t of[-.7,.7]){const l=C(.04,.04,2.6,fm,sx+s+(s>0?-.15:.15),1.25,sz+t*.6,st,6);l.rotation.x=t*.45}B(2.6,.06,.06,fm,sx,2.45,sz,st);for(const s of[-.5,.5]){C(.008,.008,1.6,IK,sx+s,1.65,sz,st,4);B(.4,.04,.18,pmat('#1a1a1a',.6),sx+s,.85,sz,st)}}
    if(!ours)for(let i=0;i<2;i++){const hw=6*(ours?SX:1),tx=x+(i?1:-1)*(rot?-1:1)*(hw+2.6+rnd()*.9),tz=z-dz*(3+rnd()*Math.max(1,BY-4));tree(tx,tz,st,.75+rnd()*.45,rnd()<.4)}
    if(rnd()<.7){const ty=x+(rot?-1:1)*(rnd()<.5?-7.5:-4),tz2=z+dz*(3.5+rnd()*2);tree(ty,tz2,st,.6+rnd()*.45,rnd()<.25)}
    garden(x,z,rot,ours,GD,FY,OFY)};
  const GD=new T3.Group();
  for(const x of[-60,-40,-20,0,20,40,60])lot(sh(x),0,0,x===0);
  for(const x of[-70,-50,-30,-10,10,30,50,70])lot(x,OZ,1,0);st.add(merge(GD));
  st.add(merge(hs));
  const fn=new T3.Group(),fz=new T3.Group();for(const x0 of[-50,-30,-10,10,30,50]){if(S.custom&&Math.abs(x0)===10)continue;const x=sh(x0),L=BY+5;fenceRun(fz,'z',x,-BY,5,Math.abs(x0)===10?(S.fence||'picket'):'picket')}
  for(const[a,b2]of S.custom?[[sh(-70),sh(-10)],[sh(10),sh(70)]]:[[sh(-70),sh(-10)],[sh(-10),sh(10)],[sh(10),sh(70)]])fenceRun(fz,'x',-BY,a,b2,a===sh(-10)?(S.fence||'picket'):'picket');{const m=merge(fz);m.traverse(o=>o.userData.fence=1);st.add(m)}
  for(let x=-75;x<=75;x+=10){if(Math.abs(x)>4)tree(x+(rnd()-.5)*2,11.3+FY,fn,.75+rnd()*.35,0);tree(x+5+(rnd()-.5)*2,23.7+FY,fn,.75+rnd()*.35,0)}
  for(let x=-60;x<=60;x+=20)lamp(sh(x)+4,11.6+FY,fn,1);
  st.add(merge(fn));
  const fo=new T3.Group();for(let i=0;i<260;i++){const back=i<170,x=(rnd()-.5)*300,z=back?-BY-3-rnd()*90:OZ+14+rnd()*80;const con=rnd()<.45;tree(x,z,fo,con?1.6+rnd()*1.2:1.4+rnd()*.8,con,1)}
  for(let i=0;i<60;i++){const x=(rnd()<.5?-1:1)*(80+rnd()*50),z=-30+rnd()*80;tree(x,z,fo,1.4+rnd(),rnd()<.5,1)}
  const fom=merge(fo);st.add(fom);
  const hl=new T3.Group(),hm=pmat('#5e7a40',.95),hm2=pmat('#3e5a30',.95);
  for(let i=0;i<18;i++){const side=i%2,x=(rnd()-.5)*900,z=side?220+rnd()*180:-180-rnd()*200;const s=SP(1,rnd()<.5?hm:hm2,x,-8,z,hl,24,12);s.scale.set(80+rnd()*120,25+rnd()*45,60+rnd()*60)}
  for(let i=0;i<90;i++){const a=rnd()*2*PI,r=150+rnd()*80;const t=new T3.Mesh(new T3.ConeGeometry(5+rnd()*4,18+rnd()*14,8),hm2);t.position.set(Math.cos(a)*r*1.6,8,Math.sin(a)*r);hl.add(t)}
  const hlm=merge(hl);hlm.traverse(o=>{if(o.isMesh)o.castShadow=false});st.add(hlm);g.add(st);HILLM=[hm,hm2];
}
let HILLM=[];
function wxLayers(g){
  const lt=new T3.MeshStandardMaterial({map:litterTex('leaf'),transparent:true,alphaTest:.45,roughness:.9});
  const sn=new T3.MeshStandardMaterial({map:litterTex('snow'),roughness:.8,color:col('#ffffff')});
  LITTER=new T3.Group();SNOWC=new T3.Group();const row=S.type==='row';
  {const tmp=new T3.Group(),FY=S.fy==null?-5:S.fy,pt=(x,z,s,y)=>{const p=new T3.Mesh(new T3.PlaneGeometry(s*(.7+rnd()*.6),s*(.7+rnd()*.6)),lt);p.rotation.set(-P2,0,rnd()*6.28);p.position.set(x,y,z);tmp.add(p)};
   const ry=z=>z<3.7?.108:z<6.85?.168:z<16.05?.012:z<19.25?.168:.108;
   for(const[x,z,s]of TREES)for(let i=0;i<7;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*3.2*s,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d;pt(xx,zz,1+rnd()*1.4,row?ry(zz):(Math.abs(zz-13-FY)<1||Math.abs(zz-22-FY)<1?.104:.014))}
   if(row){for(let i=0;i<420;i++){const x=(rnd()-.5)*120;let z=rnd()*23;if(z>7.4&&z<15.6&&rnd()<.8)z=rnd()<.5?7+rnd()*.5:15.4+rnd()*.5;pt(x,z,.5+rnd()*1.1,ry(z)+.001)}}
   else{for(let i=0;i<1500;i++){const x=(rnd()-.5)*150,z=-20+rnd()*(60+FY);if(z>14.2+FY&&z<20.8+FY&&rnd()<.75)continue;pt(x,z,.9+rnd()*1.5,Math.abs(z-13-FY)<1||Math.abs(z-22-FY)<1?.104:.015)}}
   LITTER.add(merge(tmp))}
  if(row){
    for(const[z,d,y]of[[1.85,3.7,.105],[5.27,3.14,.165],[17.65,3.1,.165],[21.05,3.7,.105],[7.15,.6,.01],[15.8,.6,.01]])B(300,.02,d,sn,0,y+.01,z,SNOWC);}
  else{B(1000,.02,300,sn,0,.01,-140,SNOWC);B(1000,.02,500,sn,0,.01,280,SNOWC);const FY=S.fy||0;B(1000,.02,8.9+FY,sn,0,.01,7.45+FY/2,SNOWC);B(1000,.02,8,sn,0,.01,27.4+FY,SNOWC);B(500,.02,2,sn,0,.11,13+FY,SNOWC);B(500,.02,2,sn,0,.11,22+FY,SNOWC)}
  for(const m of[LITTER,SNOWC])m.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
  g.add(LITTER,SNOWC);
  const N=2600,rp=new Float32Array(N*6);for(let i=0;i<N;i++){const x=(Math.random()-.5)*60,y=Math.random()*30,z=(Math.random()-.5)*60;rp.set([x,y,z,x+.03,y-.55,z],i*6)}
  const rg=new T3.BufferGeometry();rg.setAttribute('position',new T3.BufferAttribute(rp,3));RAIN=new T3.LineSegments(rg,new T3.LineBasicMaterial({color:0xaab4be,transparent:true,opacity:.45}));RAIN.frustumCulled=false;
  const sp=new Float32Array(N*3);for(let i=0;i<N;i++)sp.set([(Math.random()-.5)*60,Math.random()*30,(Math.random()-.5)*60],i*3);const sg=new T3.BufferGeometry();sg.setAttribute('position',new T3.BufferAttribute(sp,3));
  const [fc,fg]=cnv(32);const fr=fg.createRadialGradient(16,16,0,16,16,16);fr.addColorStop(0,'#fff');fr.addColorStop(1,'rgba(255,255,255,0)');fg.fillStyle=fr;fg.fillRect(0,0,32,32);
  SNOWP=new T3.Points(sg,new T3.PointsMaterial({size:.12,map:new T3.CanvasTexture(fc),transparent:true,depthWrite:false,color:0xffffff}));SNOWP.frustumCulled=false;
  W3.add(RAIN,SNOWP);
}
function setWx(){if(!WORLD)return;const w=S.wx,lc=LEAFC[w];
  LEAFMS.forEach((m,i)=>{m.visible=!!lc;if(lc)m.color.copy(col(lc[i%3]));const n=LEAFIN[i];if(n){n.visible=!!lc;if(lc)n.color.copy(col(lc[i%3])).multiplyScalar(.45)}});
  if(GRASSM)GRASSM.color.copy(col(GRASSC[w]));for(const m of HILLM)m.color.copy(col(w==='snow'?'#e3e8ec':w==='fall'?'#8a7d48':w==='winter'?'#7d7a60':'#5e7a40'));
  if(LITTER)LITTER.visible=w==='fall';if(SNOWC)SNOWC.visible=w==='snow';
  if(RAIN)RAIN.visible=w==='rain';if(SNOWP)SNOWP.visible=w==='snow';
  for(const m of WETM){if(!m.userData.c0){m.userData.c0=m.color.clone();m.userData.r0=m.roughness}m.roughness=w==='rain'?.18:m.userData.r0;m.color.copy(m.userData.c0);if(w==='rain')m.color.multiplyScalar(.7)}
  for(const mv of MOV)if(mv.o.userData.umb)mv.o.userData.umb.visible=w==='rain';
  if(CLOUDM){CLOUDM.color.copy(col(w==='rain'||w==='snow'?'#9aa2aa':'#ffffff'));CLOUDS.scale.set(1,w==='rain'||w==='snow'?.6:1,1)}
  setSun()}
function buildWorld(){
  if(WORLD){W3.remove(WORLD);WORLD.traverse(o=>{if(o.geometry)o.geometry.dispose()})}if(RAIN){W3.remove(RAIN,SNOWP)}
  if(!GRASSM){GRASSM=fmat('grass','#d0d0d0').clone();GRASSM.color=col('#ffffff')}
  WSOL=[];WSUR=[];MOV=[];TREES=[];LPOS=[];GAS=[];GASG=[];seed=S.type==='row'?3:9;WORLD=new T3.Group();sky(WORLD);(S.type==='row'?cityWorld:subWorld)(WORLD);
  WORLD.traverse(o=>{if(o.isMesh&&o.material&&o.material.userData&&o.material.userData.leaf){o.castShadow=true;o.customDepthMaterial=new T3.MeshDepthMaterial({depthPacking:T3.RGBADepthPacking,map:o.material.map,alphaTest:.5})}});
  for(const[x,y,z]of LPOS)glowSprite(WORLD,x,y,z,2.2,0,.9);GASG=GAS.map(([x,y,z])=>glowSprite(WORLD,x,y,z,1.6,.18,.85));
  wxLayers(WORLD);W3.add(WORLD);
  FOG=new T3.Fog(col('#dfe6ea'),S.type==='row'?110:120,S.type==='row'?330:420);W3.fog=FOG;setWx();
}
