// ===== yard extras: pool, fire pit, hot tub, garden beds, lounge chairs =====
const YDEF={row:{deck:1,patio:1,garden:1,pool:0,firepit:0,tub:0,porch:0},sub:{deck:1,patio:1,garden:1,pool:0,firepit:0,tub:0,porch:1}};
const YOPT=[['deck','Deck','A wood deck off the back door.'],['patio','Patio','Pavers with a table and umbrella.'],['garden','Garden','Flower beds and raised vegetable beds.'],['pool','Pool','An in-ground pool with loungers.'],['firepit','Fire pit','A stone fire pit with Adirondack chairs.'],['tub','Hot tub','A sunken hot tub by the patio.'],['porch','Porch chairs','Rocking chairs on the front porch.']];
const yd=()=>{const k=S.type;if(!S.yard||!S.yard[k]){S.yard=S.yard||{};S.yard[k]={...YDEF[k]}}return S.yard[k]};
let WATM=null;function waterM(){return WATM||(WATM=new T3.MeshStandardMaterial({color:col('#2c95bd'),roughness:.04,metalness:.15,transparent:true,opacity:.9,envMapIntensity:1.6}))}
function poolG(g,L,cx,cz,w,l,small){const cp=fmat('stone','#d9d3c6'),tile=pmat('#7cc7dc',.3);
  B(w+.8,.08,l+.8,cp,cx,.04,cz,g);B(w,.02,l,tile,cx,.085,cz,g);const wt=B(w-.05,.02,l-.05,waterM(),cx,.1,cz,g);wt.receiveShadow=true;wt.userData.water=1;
  for(const s of[-1,1])C(.02,.02,.9,pmat('#c8ccd0',.2,.9),cx-w/2+.35+s*.25,.5,cz-l/2+.15,g,8);
  L.push([cx-w/2-.4,cx+w/2+.4,cz-l/2-.4,cz+l/2+.4,0,.6]);
  if(small)return;const lm=pmat('#f2efe8',.8),fr=pmat('#3a3a3a',.4,.4);for(const k of[-1,1]){const x=cx+w/2+1.3,z=cz+k*1;B(.7,.1,1.9,lm,x,.38,z,g);const bk=B(.7,.08,.7,lm,x,.62,z-.95,g);bk.rotation.x=-.9;for(const a of[-.3,.3])for(const b of[-.8,.8])C(.02,.02,.34,fr,x+a,.17,z+b,g,6);L.push([x-.4,x+.4,z-1.2,z+1,0,.7])}
  const um=new T3.Mesh(new T3.ConeGeometry(1.3,.4,8,1,true),pmat('#f1e6c8',.8));um.material.side=T3.DoubleSide;um.position.set(cx+w/2+1.3,2.4,cz);g.add(um);C(.025,.025,2.3,pmat('#d8d2c4',.6),cx+w/2+1.3,1.15,cz,g,6)}
function firepitG(g,L,cx,cz,rad=1.8){const st=fmat('stone','#8f877b');C(.75,.8,.4,st,cx,.2,cz,g,18);C(.55,.55,.05,pmat('#1a1612',.95),cx,.41,cz,g,16);
  for(let i=0;i<7;i++){const a=i*.9;const lg=C(.06,.06,.7,pmat('#5a3c26',.9),cx+Math.cos(a)*.15,.48,cz+Math.sin(a)*.15,g,6);lg.rotation.set(PI/2,0,a)}
  SP(.28,emat('#ff8a3c','#ff6a1a',1.4,2.2),cx,.5,cz,g,10,6).scale.y=.45;L.push([cx-.85,cx+.85,cz-.85,cz+.85,0,.5]);
  const ad=pmat('#e9e2d4',.7);for(let i=0;i<3;i++){const a=PI*.25+i*PI*.5,x=cx+Math.cos(a)*rad,z=cz+Math.sin(a)*rad,ch=new T3.Group();ch.position.set(x,0,z);ch.rotation.y=-a-PI/2;g.add(ch);
    B(.7,.06,.6,ad,0,.36,0,ch);const bk=B(.7,.85,.05,ad,0,.75,-.38,ch);bk.rotation.x=-.35;for(const s of[-1,1]){B(.08,.05,.75,ad,s*.4,.6,.02,ch);B(.06,.6,.06,ad,s*.33,.3,.25,ch);B(.06,.5,.06,ad,s*.33,.25,-.25,ch)}L.push([x-.45,x+.45,z-.45,z+.45,0,.9])}}
function tubG(g,L,cx,cz){const wd=fmat('plank','#a57a52'),cp=pmat('#cfc7b8',.6);B(2.2,.6,2.2,wd,cx,.3,cz,g);for(const[a,b,w,d]of[[0,1,2.3,.15],[0,-1,2.3,.15],[1,0,.15,2.3],[-1,0,.15,2.3]])B(w,.06,d,cp,cx+a*1.075,.65,cz+b*1.075,g);B(2,.02,2,waterM(),cx,.64,cz,g);B(.5,.25,.5,wd,cx-1.45,.12,cz+.6,g);L.push([cx-1.15,cx+1.15,cz-1.15,cz+1.15,0,.6])}
function bedG(g,L,x0,x1,z0,z1,veg){const wd=pmat('#7a5a3c',.8),soil=pmat('#3b2c20',.95);const w=x1-x0,d=z1-z0;B(w,.35,d,wd,(x0+x1)/2,.175,(z0+z1)/2,g);B(w-.1,.02,d-.1,soil,(x0+x1)/2,.35,(z0+z1)/2,g);
  const n=Math.max(2,Math.round(Math.max(w,d)/.45));for(let i=0;i<n;i++){const t=(i+.5)/n,x=w>d?x0+t*w:(x0+x1)/2,z=w>d?(z0+z1)/2:z0+t*d;const b=SP(veg?.16:.2+rnd()*.08,pmat(pick(veg?['#5e8a44','#6f9a4c','#4f7a3a']:['#4f7a3a','#3f6b35','#5e8a44']),.9),x,.48,z,g,7,5);b.scale.y=.8;
    if(!veg&&rnd()<.7)SP(.06,pmat(pick(['#e0566b','#f2c14e','#f7f3ea','#9b6bd1','#e86fa4','#ff9f5a']),.7),x+(rnd()-.5)*.2,.66,z+(rnd()-.5)*.2,g,5,3);if(veg&&rnd()<.4)SP(.05,pmat('#d9442f',.6),x+.08,.5,z,g,5,3)}
  L.push([x0,x1,z0,z1,0,.4])}
// standalone yard, in world space, after the house is scaled
function subYard(){const Y=yd(),g=new T3.Group(),L=HOME.sol,sz=HOME.sz,lw=S.lw||20,by=S.by==null?8:S.by,zr=-9*sz,ze=-(9*sz+by)+.7,hx=lw/2-.6;
  const b=HOME.b||0,steps=Math.max(0,Math.round(b/.18))*.28,deck=Y.deck?3:(b>.25?1.6:0),zp=zr-(deck+steps)*sz-(Y.patio?4.4*sz:.4);
  if(Y.garden){bedG(g,L,-hx,-hx+.9,ze,Math.min(zp,zr-1),0);bedG(g,L,hx-.9,hx,ze,Math.min(zp,zr-1),0);bedG(g,L,-hx+1.6,-hx+3.4,ze+.1,ze+1.1,1);bedG(g,L,-hx+4,-hx+5.8,ze+.1,ze+1.1,1)}
  const room=zp-ze-(Y.garden?1.4:0);
  if(Y.pool&&room>3){const l=Math.min(8,room-1.2),w=Math.min(4,lw-7.5);poolG(g,L,-1,zp-.6-l/2,w,l)}
  if(Y.firepit){const fz=Y.pool?ze+(Y.garden?2.9:1.9):(zp+ze)/2;firepitG(g,L,Y.pool?hx-3:-hx+3.4,Math.max(ze+1.9,Math.min(zp-1.9,fz)))}
  if(Y.tub)tubG(g,L,hx-2.1,zp-1.4);
  for(const o of g.children)if(o.isMesh){o.castShadow=!(o.material&&o.material.transparent);o.receiveShadow=true}
  HOME.root.add(g)}
