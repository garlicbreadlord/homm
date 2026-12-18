// ===== renderer, controls =====
let ray,v2,LAMPL=[],BEAMM=null,TR=null,TS=null,TC=null,TQ=[],TCACHE={},drag=null,BLOBM=null;
const SKIPBLOB={rug:1,pendant:1,tablelamp:1};
function kelvin(K){const t=K/100;let r,g,b;if(t<=66){r=255;g=99.47*Math.log(t)-161.12;b=t<=19?0:138.52*Math.log(t-10)-305.04}else{r=329.7*Math.pow(t-60,-.1332);g=288.12*Math.pow(t-60,-.0755);b=255}const c=v=>Math.max(0,Math.min(255,v))/255;return new T3.Color(c(r),c(g),c(b)).convertSRGBToLinear()}
function envFor(r){const [ec,eg]=cnv(256);const gr=eg.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#7fb0e0');gr.addColorStop(.48,'#dfe9f1');gr.addColorStop(.52,'#bdbfbb');gr.addColorStop(1,'#77746e');eg.fillStyle=gr;eg.fillRect(0,0,256,256);
  const es=new T3.Scene();es.add(new T3.Mesh(new T3.SphereGeometry(50,32,16),new T3.MeshBasicMaterial({map:mkT(ec),side:T3.BackSide})));return new T3.PMREMGenerator(r).fromScene(es,.04).texture}
function blobM(){if(BLOBM)return BLOBM;const [c,g]=cnv(128);const gr=g.createRadialGradient(64,64,10,64,64,64);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return BLOBM=new T3.MeshBasicMaterial({map:new T3.CanvasTexture(c),transparent:true,depthWrite:false,color:0x000000,opacity:.6})}
const _mk0=mkFurn;mkFurn=function(o){const g=_mk0(o);if(!SKIPBLOB[o.k]){const bx=new T3.Box3().setFromObject(g),sx=bx.max.x-bx.min.x,sz=bx.max.z-bx.min.z;if(sx>.05&&sz>.05){const p=new T3.Mesh(new T3.PlaneGeometry(sx*1.25+.2,sz*1.25+.2),blobM());p.rotation.x=-P2;p.position.set((bx.max.x+bx.min.x)/2,.008,(bx.max.z+bx.min.z)/2);p.renderOrder=1;g.add(p)}}return g};
function init3d(){
  if(R)return true;if(!T3){for(const v of['v3'])$(v).innerHTML='<p class="hint">3D failed to load. Check your connection and reload.</p>';return false}
  R=new T3.WebGLRenderer({antialias:true});R.setPixelRatio(S.lowq?1:Math.min(devicePixelRatio,1.5));R.outputEncoding=T3.sRGBEncoding;R.toneMapping=T3.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T3.PCFSoftShadowMap;
  initMats();ray=new T3.Raycaster();v2=new T3.Vector2();
  W3=new T3.Scene();cam=new T3.PerspectiveCamera(50,1,.1,1200);cam.rotation.order='YXZ';tCam=new T3.OrthographicCamera(-8,8,8,-8,.1,200);tCam.up.set(0,0,-1);orb.t=new T3.Vector3(0,6,0);
  W3.environment=envFor(R);
  hemi=new T3.HemisphereLight(col('#cfe3f7'),col('#6d6559'),.4);W3.add(hemi);
  sunL=new T3.DirectionalLight(0xffffff,2.4);sunL.castShadow=true;sunL.shadow.mapSize.set(S.lowq?1024:4096,S.lowq?1024:4096);Object.assign(sunL.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:300});sunL.shadow.bias=-.0003;sunL.shadow.normalBias=.035;W3.add(sunL,sunL.target);
  ov=document.createElement('div');ov.className='ov';
  ov.innerHTML='<span class="hint" id="hint"></span><span class="xh"></span><button class="fs" id="fsBtn">Full screen</button><div class="hand" id="hand"><span id="handT"></span><button id="handR">Rotate</button><button id="handX">Cancel</button></div><div class="pad"><button data-k="w" aria-label="Forward">↑</button><button data-k="arrowleft" aria-label="Turn left">←</button><button data-k="s" aria-label="Back">↓</button><button data-k="arrowright" aria-label="Turn right">→</button></div>'+
   '<div class="pop" id="pop"><div class="pt"><span id="popT"></span><button id="popX" aria-label="Close">×</button></div><div class="pl" id="popVL">Model</div><div class="cards" id="popV"></div><div class="pl">Color</div><div class="chips" id="popC"></div><div id="popFB"><div class="pl">Wood and metal finish</div><div class="chips" id="popF"></div></div><div class="row" style="margin-top:14px"><button class="btn sm" id="popS">Sit here</button><button class="btn ghost sm" id="popR">Rotate</button><button class="btn ghost sm" id="popM">Move</button><button class="btn ghost sm" id="popD">Remove</button></div></div>'+
   '<div class="shop" id="shop"><div class="sh"><span>Furniture shop</span><button id="shopX" aria-label="Close">×</button></div><p class="note" style="margin:0 16px 6px">Sample prices. Pick a color, then Take it and point at the floor where it goes.</p><div class="cats" id="cats"></div><div class="items" id="items"></div></div>';
  for(const b of ov.querySelectorAll('.pad button')){const k=b.dataset.k;b.onpointerdown=e=>{e.stopPropagation();keys.add(k)};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>keys.delete(k)}
  ov.querySelector('#popX').onclick=closePop;
  ov.querySelector('#popV').onclick=e=>{const b=e.target.closest('button');if(b)changeF({v:+b.dataset.v})};
  ov.querySelector('#popC').onclick=e=>{const b=e.target.closest('button');if(b)changeF({c:b.dataset.c})};
  ov.querySelector('#popF').onclick=e=>{const b=e.target.closest('button');if(b)changeF({f:b.dataset.c})};
  ov.querySelector('#popR').onclick=()=>{const o=fdata()[sel],g=HOME.fobj[sel];if(o&&g){o.r=(o.r||0)+PI/4;g.rotation.y=o.r;fsolOf(sel)}};
  ov.querySelector('#popM').onclick=()=>{const i=sel,o=fdata()[i];if(!o)return;closePop();const g=HOME.fobj[i];if(g)g.parent.remove(g);HOME.fobj[i]=null;HOME.fsol[i]=null;takeItem({...o},i);lampLights()};
  ov.querySelector('#popD').onclick=()=>{const g=HOME.fobj[sel];if(g)g.parent.remove(g);fdata()[sel]=null;HOME.fobj[sel]=null;HOME.fsol[sel]=null;$('pop').classList.remove('on');sel=-1;lampLights()};
  ov.querySelector('#fsBtn').onclick=()=>toggleMax();
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&MAXED)toggleMax(false);setTimeout(size,60)});
  ov.querySelector('#handR').onclick=()=>{if(HAND)HAND.r+=PI/4};ov.querySelector('#handX').onclick=cancelHand;
  ov.querySelector('#shopX').onclick=()=>$('shop').classList.remove('on');
  ov.querySelector('#cats').onclick=e=>{const b=e.target.closest('button');if(b)shopCat(b.dataset.c)};
  ov.querySelector('#items').onclick=e=>{const it=e.target.closest('.item');if(!it)return;const d=e.target.closest('.dots button');if(d){it.dataset.c=d.dataset.c;for(const x of it.querySelectorAll('.dots button'))x.classList.toggle('on',x===d);const im=it.querySelector('img');furnThumb(it.dataset.k,+it.dataset.v,d.dataset.c,u=>im.src=u);return}
    if(e.target.closest('.take')||e.target.tagName==='IMG'){$('shop').classList.remove('on');takeItem({k:it.dataset.k,v:+it.dataset.v,c:it.dataset.c,r:0,y:0},-1)}};
  ov.addEventListener('pointerdown',e=>e.stopPropagation());ov.addEventListener('wheel',e=>{if(e.target.closest('.shop,.pop'))e.stopPropagation()},{passive:true});
  if(!LAZY){buildWorld();buildHome()}
  const cv=R.domElement;
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();PTR=[(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1];if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
    if(mode==='tour'){TOUR.dy=Math.max(-1.6,Math.min(1.6,TOUR.dy+dx*.004));TOUR.dp=Math.max(-.7,Math.min(.7,TOUR.dp+dy*.003))}else if(mode==='orbit'){orb.th-=dx*.006;orb.ph=Math.min(1.56,Math.max(.05,orb.ph-dy*.005))}else if(mode==='plan'){if(S.bp2d){const k=PLN.r*.00042;PLN.t.x-=dx*k;PLN.t.z-=dy*k}else{PLN.th-=dx*.006;PLN.ph=Math.min(1.45,Math.max(.001,PLN.ph-dy*.005))}}else if(mode==='walk'){const k=(PL.fov||72)/72;PL.yaw+=dx*.005*k;PL.pitch=Math.min(1.3,Math.max(-1.3,PL.pitch+dy*.004*k))}else if(mode==='fly'){FLY.yaw+=dx*.005;FLY.pitch=Math.min(1.5,Math.max(-1.5,FLY.pitch+dy*.004))}});
  cv.addEventListener('pointerleave',()=>{PTR=null});
  cv.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6){if(e.pointerType!=='mouse')TAPSW=performance.now()+450;pickAt(e)}drag=null});
  cv.addEventListener('wheel',e=>{e.preventDefault();const d=e.deltaY;if(HAND){HAND.r+=d>0?PI/12:-PI/12;return}
    if(mode==='orbit')orb.r=Math.min(150,Math.max(2,orb.r*(1+d*.001)));else if(mode==='plan')PLN.r=Math.min(S.bp2d?200:60,Math.max(S.bp2d?15:5,PLN.r*(1+d*.001)));
    else if(mode==='fly'){const s=-d*.02;FLY.x+=-Math.sin(FLY.yaw)*Math.cos(FLY.pitch)*s;FLY.z+=-Math.cos(FLY.yaw)*Math.cos(FLY.pitch)*s;FLY.y=Math.max(.4,FLY.y+Math.sin(FLY.pitch)*s)}
    else if(mode==='tour'){TOUR.fov=Math.min(75,Math.max(28,(TOUR.fov||62)+d*.04));cam.fov=TOUR.fov;cam.updateProjectionMatrix()}
    else if(mode==='walk'){PL.fov=Math.min(80,Math.max(18,(PL.fov||72)+d*.04));cam.fov=PL.fov;cam.updateProjectionMatrix()}},{passive:false});
  for(const v of['v3'])new ResizeObserver(size).observe($(v));
  addEventListener('keydown',e=>{if(S.step!==3||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.key===' '?'space':e.key.toLowerCase();
    if(k==='escape'){if(MAXED&&!HAND&&sel<0)toggleMax(false);if(HAND)cancelHand();else closePop();$('shop')&&$('shop').classList.remove('on');return}
    if(k==='r'&&HAND){HAND.r+=PI/4;e.preventDefault();return}
    if(/^(w|a|s|d|q|e|c|space|shift|arrow(up|down|left|right))$/.test(k)){keys.add(k);e.preventDefault()}});
  addEventListener('keyup',e=>keys.delete(e.key===' '?'space':e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
  requestAnimationFrame(loop);return true;
}
function dFov(b){const a=cam&&cam.aspect||1.6;if(a>=1)return b;return Math.min(84,2*Math.atan(Math.tan(b*Math.PI/360)*1.15/Math.sqrt(a))*180/Math.PI)}
function size(){if(!mounted||!R)return;const w=mounted.clientWidth,h=mounted.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;if(mode==='tour'&&!TOUR.fov)cam.fov=dFov(62);else if(mode==='walk'&&!PL.fov)cam.fov=dFov(72);cam.updateProjectionMatrix();if(!HOME)return;
  const a=w/h,hh=Math.max(HOME.D/2+1,(HOME.W/2+1)/a);Object.assign(tCam,{left:-hh*a,right:hh*a,top:hh,bottom:-hh});tCam.position.set(0,60,-HOME.D/2);tCam.lookAt(0,0,-HOME.D/2);tCam.updateProjectionMatrix()}
function mount(id){if(!init3d())return false;const v=$(id);if(R.domElement.parentNode!==v){v.prepend(R.domElement);v.appendChild(ov)}mounted=v;size();return true}
function view(p){const row=S.type==='row';const V=p==='style'?(row?[1.8,5.5,0,12.5,.12,1.42]:[3.5,3.5,-3,24,.3,1.36]):(row?[0,4,4,24,.75,1.25]:[0,3,6,36,.8,1.2]);orb.t.set(V[0],V[1],V[2]);Object.assign(orb,{r:V[3],th:V[4],ph:V[5]});
  if(p==='street'){const x=V[0]+V[3]*Math.sin(V[5])*Math.sin(V[4]),y=V[1]+V[3]*Math.cos(V[5]),z=Math.min(BND[3]-1,V[2]+V[3]*Math.sin(V[5])*Math.cos(V[4]));Object.assign(FLY,{x,y,z,yaw:Math.atan2(x-V[0],z-V[2]),pitch:-Math.atan2(y-V[1],Math.hypot(x-V[0],z-V[2]))})}}
function startStreet(){Object.assign(PL,S.type==='row'?{x:2.2,z:5.6,feet:.16,yaw:.12,pitch:-.05}:{x:-2*(S.hw||1),z:13+(S.fy||0),feet:.1,yaw:0,pitch:-.05})}
function doorSpot(){const d=HOME.door,x=(d?d.position.x:-1.8)*HOME.sx;let z=.85;for(const zz of[2.2,1.8,1.4,.85]){const g=groundAt(x,zz,HOME.b+.1);if(Math.abs(g-HOME.b)<.05){z=zz;break}}return[x,z]}
function startInside(L=0){const b=HOME.b,F=HOME.F;HOME.dt=0;
  if(!L){const[x,z]=doorSpot();Object.assign(PL,{x,z,feet:b,yaw:0,pitch:-.04});return}
  const k=fkey();if(k==='row')Object.assign(PL,L===1?{x:-1.3,z:-10.4,feet:b+F,yaw:-P2,pitch:0}:{x:-1.3,z:-1.6,feet:b+2*F,yaw:0,pitch:0});
  else Object.assign(PL,{x:1,z:-6.6,feet:b+F,yaw:PI,pitch:0});PL.x*=HOME.sx;PL.z*=HOME.sz}
function vis(o){while(o){if(!o.visible)return false;o=o.parent}return true}
let TAPSW=0;document.addEventListener('click',e=>{if(performance.now()<TAPSW&&e.target.closest&&!e.target.closest('canvas')){e.stopPropagation();e.preventDefault()}},true);
function setRay(px,py){v2.set(px,py);ray.setFromCamera(v2,cam)}
function pickAt(e){
  if(!HOME)return;const r=R.domElement.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*2-1,py=-(e.clientY-r.top)/r.height*2+1;setRay(px,py);
  if(HAND){PTR=[px,py];placeHand();return}
  if(BLD&&bldPick(e))return;
  if(OVER){ovPick();return}
  {const hh=ray.intersectObject(HOME.root,true).find(x=>vis(x.object)),fw=WORLD&&ray.intersectObject(WORLD,true).find(x=>x.object.userData.fence);if(fw&&(!hh||fw.distance<hh.distance)&&S.type!=='row'&&Math.abs(fw.point.x)<12*(S.hw||1)+2){openFence();return}}
  for(const h of ray.intersectObject(HOME.root,true)){let o=h.object;if(!vis(o)||(o.material&&o.material.transparent&&!o.material.opacity))continue;if(o.material&&o.material.transparent&&o.material.opacity<.5&&o.userData.wi==null)continue;
    {let q=h.object;while(q&&q!==HOME.root&&q.userData.land==null)q=q.parent;if(q&&q!==HOME.root&&q.userData.land!=null){if(mode!=='walk'||h.distance<20)openLand(q.userData.land);return}}
    const role=h.object.userData.wi!=null?'iw':partRole(h.object.material);if(role==='iw'){const ud=h.object.userData;let n=null;if(ud.wi!=null&&h.face){n=h.face.normal.clone().transformDirection(h.object.matrixWorld);n.y=0;if(n.length()<.5)n=null;else{n.normalize();if(n.dot(ray.ray.direction)>0)n.negate()}}PPW=ud.wi!=null?{wi:ud.wi,per:ud.per,p:h.point.clone(),n,side:ud.side,lev:ud.lev}:null}
    while(o&&o!==HOME.root&&o.userData.fi==null&&o.userData.fl==null&&!o.userData.door)o=o.parent;
    if(!o||o===HOME.root){if(role&&(mode!=='walk'||h.distance<14))openPart(role);else if(S.type!=='row'&&(h.point.z>.6||h.point.z<-HOME.D-.3||Math.abs(h.point.x)>HOME.W/2+.4)&&h.point.y<3.2)openDockTab('yard');return}
    if(o.userData.door){if(h.distance<9||mode==='orbit'||mode==='fly')HOME.dt=HOME.dt?0:1;return}
    if(o.userData.fi!=null){if(mode==='walk'&&!SIT&&h.point.y<PL.feet+.12){walkTo(h.point);return}if(mode==='walk'&&h.distance>14)return;openPop(o.userData.fi);return}
    if(o.userData.fl!=null){floorClick(h.point,o.userData.fl);return}}
  if(mode==='walk'&&!SIT&&WORLD){const g=ray.intersectObject(WORLD,true).find(x=>vis(x.object)&&x.distance<40&&Math.abs(x.point.y-PL.feet)<.8);if(g)walkTo(g.point)}
}
function walkTo(p){PL.go={x:p.x,z:p.z,t:0}}
function floorClick(p,L){closePop();if(mode==='walk'&&!SIT){walkTo(p);return}if(mode==='plan'&&!blocked(p.x,p.z,HOME.b+L*HOME.F)){Object.assign(PL,{x:p.x,z:p.z,feet:HOME.b+L*HOME.F})}}
let MAXED=false;const PLN={t:new T3.Vector3(),th:0,ph:.001,r:20};
// post-processing: ambient occlusion, soft glow, color grade, antialias
let PRT=null,PQ=null,PC=null,PM=null;const _pv=new T3.Vector2();
function initPost(){PRT=new T3.WebGLRenderTarget(2,2,{minFilter:T3.LinearFilter,magFilter:T3.LinearFilter});PRT.texture.encoding=T3.sRGBEncoding;PRT.depthTexture=new T3.DepthTexture();PRT.depthTexture.type=R.capabilities.isWebGL2?T3.FloatType:T3.UnsignedShortType;
  if(!R.capabilities.isWebGL2&&!R.extensions.get('WEBGL_depth_texture')){PRT=null;return}
  PM=new T3.ShaderMaterial({uniforms:{tC:{value:PRT.texture},tD:{value:PRT.depthTexture},res:{value:new T3.Vector2(1,1)},proj:{value:new T3.Matrix4()},iproj:{value:new T3.Matrix4()},ao:{value:1},vig:{value:1}},depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 vUv;uniform sampler2D tC,tD;uniform vec2 res;uniform mat4 proj,iproj;uniform float ao,vig;
vec3 vp(vec2 uv){float d=texture2D(tD,uv).x;vec4 c=iproj*vec4(uv*2.-1.,d*2.-1.,1.);return c.xyz/c.w;}
float h1(float n){return fract(sin(n)*43758.5453);}
vec3 fxaa(vec2 uv){vec2 px=1./res;vec3 nw=texture2D(tC,uv+vec2(-1.,-1.)*px).rgb,ne=texture2D(tC,uv+vec2(1.,-1.)*px).rgb,sw=texture2D(tC,uv+vec2(-1.,1.)*px).rgb,se=texture2D(tC,uv+vec2(1.,1.)*px).rgb,m=texture2D(tC,uv).rgb;vec3 L=vec3(.299,.587,.114);
 float a=dot(nw,L),b=dot(ne,L),c=dot(sw,L),d=dot(se,L),e=dot(m,L),mn=min(e,min(min(a,b),min(c,d))),mx=max(e,max(max(a,b),max(c,d)));vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));
 float red=max((a+b+c+d)*.03125,1./128.);float rc=1./(min(abs(dir.x),abs(dir.y))+red);dir=clamp(dir*rc,vec2(-8.),vec2(8.))*px;
 vec3 A=.5*(texture2D(tC,uv+dir*(1./3.-.5)).rgb+texture2D(tC,uv+dir*(2./3.-.5)).rgb);vec3 B=A*.5+.25*(texture2D(tC,uv-dir*.5).rgb+texture2D(tC,uv+dir*.5).rgb);float lb=dot(B,L);return(lb<mn||lb>mx)?A:B;}
void main(){vec3 col=fxaa(vUv);float d=texture2D(tD,vUv).x;
 vec3 P0=vp(vUv);if(d<1.&&ao>0.&&P0.z>-70.){vec3 P=P0;vec3 N=normalize(cross(dFdx(P),dFdy(P)));float rad=clamp(-P.z*.06,.18,.7),occ=0.;vec2 ip=mod(floor(vUv*res),4.);float rn=(ip.x*4.+ip.y)/16.*6.2831+.4;float bias=.03+.012*-P.z;
  for(int i=0;i<14;i++){float fi=float(i);vec3 k=normalize(vec3(h1(fi*3.1+1.)*2.-1.,h1(fi*5.7+2.)*2.-1.,h1(fi*7.3+3.)*2.-1.));float cr=cos(rn),sr=sin(rn);k.xy=mat2(cr,-sr,sr,cr)*k.xy;if(dot(k,N)<0.)k=-k;k*=mix(.15,1.,h1(fi*9.1+rn));
   vec3 S=P+k*rad;vec4 o=proj*vec4(S,1.);vec2 su=o.xy/o.w*.5+.5;if(su.x<0.||su.y<0.||su.x>1.||su.y>1.)continue;float sz=vp(su).z;occ+=step(S.z+bias,sz)*smoothstep(0.,1.,rad/abs(P.z-sz));}
  occ=occ/14.;occ=smoothstep(.12,.85,occ);col*=1.-ao*.5*occ;}
 vec3 gl=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.785;vec3 s=texture2D(tC,vUv+vec2(cos(a),sin(a))*14./res).rgb;gl+=max(s-.93,0.);}col+=gl*.12;
 col=mix(vec3(dot(col,vec3(.299,.587,.114))),col,1.06);col=col*col*(3.-2.*col)*.18+col*.82;
 vec2 q=vUv-.5;col*=1.-vig*.32*dot(q,q)*1.6;gl_FragColor=vec4(col,1.);}`});
  PM.extensions={derivatives:true};PQ=new T3.Mesh(new T3.PlaneGeometry(2,2),PM);PQ.frustumCulled=false;PC=new T3.OrthographicCamera(-1,1,1,-1,0,1);PQ.scene=new T3.Scene();PQ.scene.add(PQ)}
function renderPost(){if(S.lowq){R.render(W3,cam);return}if(PRT===null&&PM===null&&!renderPost.tried){renderPost.tried=1;try{initPost()}catch(e){PRT=null}}
  if(!PRT){R.render(W3,cam);return}R.getDrawingBufferSize(_pv);if(PRT.width!==_pv.x||PRT.height!==_pv.y)PRT.setSize(_pv.x,_pv.y);
  R.setRenderTarget(PRT);R.render(W3,cam);R.setRenderTarget(null);PM.uniforms.res.value.copy(_pv);PM.uniforms.proj.value.copy(cam.projectionMatrix);PM.uniforms.iproj.value.copy(cam.projectionMatrixInverse);PM.uniforms.ao.value=mode==='plan'?.6:1;PM.uniforms.vig.value=mode==='plan'?0:1;R.render(PQ.scene,PC)}
function toggleMax(on){const st=mounted&&mounted.parentElement;if(!st)return;MAXED=on==null?!MAXED:on;try{if(MAXED&&document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{});else if(!MAXED&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}for(const s of document.querySelectorAll('.stage.max'))s.classList.remove('max');if(MAXED)st.classList.add('max');document.body.style.overflow=MAXED?'hidden':'';
  const b=$('fsBtn');if(b)b.textContent=MAXED?'Exit full screen':'Full screen';
  try{if(MAXED&&st.requestFullscreen){const p=st.requestFullscreen();if(p&&p.catch)p.catch(()=>{})}else if(!MAXED&&document.fullscreenElement){const p=document.exitFullscreen();if(p&&p.catch)p.catch(()=>{})}}catch(e){}
  setTimeout(size,60)}
let hintT=0;function showHint(t){const h=$('hint');if(!h)return;h.textContent=t;h.classList.remove('off');clearTimeout(hintT);hintT=setTimeout(()=>h.classList.add('off'),6000)}
// thumbnails
function initThumb(){if(TR)return;TR=new T3.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});TR.setPixelRatio(1);TR.setSize(240,180,false);TR.outputEncoding=T3.sRGBEncoding;TR.toneMapping=T3.ACESFilmicToneMapping;TR.setClearColor(col('#eef2f5'),1);
  TS=new T3.Scene();TS.environment=envFor(TR);TS.add(new T3.HemisphereLight(col('#eaf2fa'),col('#8a8378'),.7));const d=new T3.DirectionalLight(0xffffff,1.6);d.position.set(4,8,6);TS.add(d);TC=new T3.PerspectiveCamera(30,4/3,.05,500)}
function thumb(key,build,dir,cb,o){if(TCACHE[key]){cb(TCACHE[key]);return}TQ.push({key,build,dir,cb,...(o||{})});THN++}
function pumpThumbs(){runThumbs();thBar();if(TQ.length)requestAnimationFrame(pumpThumbs)}
function runThumbs(){if(!TQ.length||!T3)return;initThumb();const t0=performance.now();while(TQ.length&&performance.now()-t0<24){const j=TQ.shift();if(TCACHE[j.key]){j.cb(TCACHE[j.key]);continue}
  let g;try{g=j.build()}catch(e){console.warn('thumb',j.key,e.message);continue}const jw=j.w||240,jh=j.h||180;TR.setSize(jw,jh,false);TC.aspect=jw/jh;TR.setClearColor(col(j.post?'#f7f4ee':'#eef2f5'),1);TS.add(g);const bx=g.userData.frame||new T3.Box3().setFromObject(g),c=bx.getCenter(new T3.Vector3()),sz=bx.getSize(new T3.Vector3()),dist=sz.length()/2/Math.tan(15*PI/180)*.92,dv=new T3.Vector3(...j.dir).normalize();
  TC.position.copy(c).addScaledVector(dv,dist);TC.lookAt(c);TC.near=dist/50;TC.far=dist*4;TC.updateProjectionMatrix();TR.render(TS,TC);const u=j.post?j.post(TR.domElement):TR.domElement.toDataURL('image/jpeg',.82);TCACHE[j.key]=u;TS.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose()});j.cb(u);
  for(const q of TQ)if(q.key===j.key)q.cb(u);TQ=TQ.filter(q=>q.key!==j.key)}}
function furnThumb(k,v,c,cb,f){thumb('f'+k+v+c+(f||''),()=>mkFurn({k,v,c,f}),[.75,.65,1],cb)}
function houseThumb(t,k,cb){thumb('h'+t+k,()=>{seed=5;const D=t==='row'?RS:SS,c=D[k],h=(t==='row'?rowHome:subHome)({style:k,mat:c.mat,fc:c.fc,tc:c.tc,dc:c.dc,rc:c.rc||'#4b4c50',rm:c.rk||'slate',sh:c.shut?1:0},{simple:1});return h.g},t==='row'?[.45,.25,1]:[.55,.3,1],cb)}
// pop menu
function openPop(i){closePart();sel=i;const o=fdata()[i],{v,c}=fspec(o),role=ROLE[o.k];$('popT').textContent=NAMES[o.k];
  $('popV').innerHTML=VAR[o.k].map(([n],j)=>`<button data-v="${j}" class="card2 sm${j===v?' on':''}"><img alt=""><span>${n}</span></button>`).join('');$('popVL').style.display=$('popV').style.display=VAR[o.k].length>1?'':'none';
  [...$('popV').querySelectorAll('img')].forEach((im,j)=>furnThumb(o.k,j,c,u=>im.src=u,o.f));
  $('popC').innerHTML=PAL[role].map(([n,h])=>`<button class="chip${h===c?' on':''}" style="background:${h}" data-c="${h}" aria-label="${n}" title="${n}"></button>`).join('')+`<label class="chip pick" title="Pick any color"><input type="color" id="popAny" value="${/^#[0-9a-f]{6}$/i.test(c)?c:'#888888'}" aria-label="Pick any color"></label>`;$('popAny').onchange=e=>changeF({c:e.target.value});
  const fin=!/^(rug|plant|tub)$/.test(o.k);$('popFB').style.display=fin?'':'none';if(fin)$('popF').innerHTML=FIN.map(([n,h])=>`<button class="chip${h===o.f?' on':''}" style="background:${h}" data-c="${h}" aria-label="${n}" title="${n}"></button>`).join('');
  $('popS').style.display=SEAT[o.k]?'':'none';$('popS').textContent=/bed/.test(o.k)?'Lie down':'Sit here';
  for(const g of HOME.fobj)if(g)g.userData.lift=0;const g=HOME.fobj[i];if(g)g.userData.lift=.35;$('pop').classList.add('on')}
function closePop(){$('pop')&&$('pop').classList.remove('on');if(typeof closeLand==='function'&&LSEL!==-2)closeLand();if(HOME&&sel>=0&&HOME.fobj[sel])HOME.fobj[sel].userData.lift=0;sel=-1}
function changeF(p){const i=sel,o=fdata()[i];if(!o)return;Object.assign(o,p);const old=HOME.fobj[i];if(old)old.parent.remove(old);const g=addF(i);g.position.y=g.userData.y0+.35;g.scale.setScalar(.55);g.userData.grow=1;g.userData.lift=0;$('pop').classList.remove('on');sel=-1;lampLights()}
function fsolOf(i){const g=HOME.fobj[i];if(!g){HOME.fsol[i]=null;return}g.updateMatrixWorld(true);const s=g.scale.x;g.scale.setScalar(1);g.updateMatrixWorld(true);const b=new T3.Box3();g.traverse(o=>{if(o.isMesh&&o.material!==BLOBM)b.expandByObject(o)});g.scale.setScalar(s);HOME.fsol[i]=b.isEmpty()?null:[b.min.x+.06,b.max.x-.06,b.min.z+.06,b.max.z-.06,g.userData.y0+(b.min.y-g.position.y),g.userData.y0+(b.max.y-g.position.y)]}
// shop and hand
const CATS=[['Seating',['sofa','armchair','chair']],['Tables',['dining','coffee','side','desk']],['Lighting',['floorlamp','tablelamp','pendant']],['Bedroom',['bed','night']],['Storage',['credenza','shelf']],['Media',['tv','record']],['Kitchen and bath',['counter','island','vanity','tub','toilet']],['Decor',['art','plant','rug']],['Stairs and lifts',['elevator']]];
const PRICE={elevator:28500,tv:900,record:650,art:180,sofa:1890,armchair:790,chair:240,dining:1250,coffee:480,side:190,desk:640,floorlamp:290,tablelamp:140,pendant:220,bed:1490,night:260,credenza:1150,shelf:420,counter:2400,island:1900,vanity:880,tub:1600,toilet:380,plant:85,rug:390};
let shopC=0;
function openShop(){if(!mount('v3'))return;closePop();$('shop').classList.add('on');shopCat(shopC)}
function shopCat(i){shopC=+i;$('cats').innerHTML=CATS.map(([n],j)=>`<button data-c="${j}" class="${j===shopC?'on':''}">${n}</button>`).join('');const T=TH();
  const it=[];for(const k of CATS[shopC][1])VAR[k].forEach(([n],v)=>{const role=ROLE[k],c=role==='white'?'#f4f2ee':T[TROLE[k]||role]||T.wood,p=Math.round(PRICE[k]*(.8+((v*37+k.length*11)%9)/10)/10)*10;
    it.push(`<div class="item" data-k="${k}" data-v="${v}" data-c="${c}"><img alt="${n} ${NAMES[k].toLowerCase()}"><b>${n} ${NAMES[k].toLowerCase()}</b><span class="pr">$${p.toLocaleString()}</span><div class="dots">${PAL[role].slice(0,7).map(([cn,h])=>`<button class="${h===c?'on':''}" style="background:${h}" data-c="${h}" aria-label="${cn}" title="${cn}"></button>`).join('')}</div><button class="take">Take it</button></div>`)});
  $('items').innerHTML=it.join('');for(const el of $('items').children){const im=el.querySelector('img');furnThumb(el.dataset.k,+el.dataset.v,el.dataset.c,u=>im.src=u)}}
function takeItem(o,idx){cancelHand();if(mode==='plan'){}const g=mkFurn(o);g.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;m.material.opacity=Math.min(m.material.opacity,.6);m.castShadow=false}});W3.add(g);g.visible=false;
  HAND={o,g,idx,r:o.r||0,hit:null};$('handT').textContent='Placing '+NAMES[o.k].toLowerCase()+(matchMedia('(pointer:coarse)').matches?'. Tap the floor to place it.':'. Click to place, R or scroll to rotate.');$('hand').classList.add('on')}
function cancelHand(){if(!HAND)return;W3.remove(HAND.g);if(HAND.idx>=0){addF(HAND.idx);fsolOf(HAND.idx);lampLights()}HAND=null;$('hand').classList.remove('on')}
function handHit(){const p=PTR||[0,0];setRay(p[0],p[1]);const fl=[];for(let l=0;l<HOME.NL;l++)if(HOME.lv[l].visible)fl.push(...HOME.floors[l]);const h=ray.intersectObjects(fl,false)[0];return h&&h.distance<30?{p:h.point,L:h.object.userData.fl}:null}
function placeHand(){const h=handHit();if(!h)return;const o={...HAND.o,x:h.p.x/HOME.sx,z:h.p.z/HOME.sz,L:h.L,r:HAND.r,y:0,placed:1};W3.remove(HAND.g);let i=HAND.idx;const d=fdata();if(i>=0)d[i]=o;else{d.push(o);i=d.length-1}HAND=null;$('hand').classList.remove('on');
  const g=addF(i);if(g){g.scale.setScalar(.4);g.userData.grow=1}lampLights()}
// lights
function lampLights(){if(!HOME)return;for(const l of LAMPL){l.pl.parent&&l.pl.parent.remove(l.pl)}LAMPL=[];let n=0;
  HOME.fobj.forEach(g=>{if(!g)return;const k=fdata()[g.userData.fi].k;if(!/lamp|pendant/.test(k))return;const v=new T3.Vector3();let c=0;g.traverse(o=>{if(o.isMesh&&o.material.userData&&o.material.userData.glow){o.geometry.computeBoundingBox();const bc=o.geometry.boundingBox.getCenter(new T3.Vector3());v.add(o.position.clone().add(bc.multiply(o.scale)));c++}});if(!c)return;v.divideScalar(c);
    if(k==='pendant')v.y-=.12;const pl=new T3.Object3D();pl.position.copy(v);g.add(pl);LAMPL.push({pl,sp:null,k,L:fdata()[g.userData.fi].L})});
  updLights()}
function updLights(){const on=+S.lampOn,b=+S.bright,c=kelvin(S.warm);
  POOLC.copy(c);POOLON=on*b;POOLT=0
  for(const k in MC){const m=MC[k];if(m.userData&&m.userData.glow){m.emissiveIntensity=on?.25+.55*b:.02;m.emissive.copy(c)}}
  const wl=$('warmL');if(wl)wl.textContent=S.warm+' K'+(S.warm<2800?', candle warm':S.warm<3600?', warm white':S.warm<4800?', neutral':', daylight')}
function beams(sI,el){if(!HOME)return;if(BEAMS){BEAMS.parent&&BEAMS.parent.remove(BEAMS);BEAMS.geometry.dispose();BEAMS=null}if(1||S.step!==5||mode==='plan'||el<=.03||sI<.05||/rain|snow/.test(S.wx))return;
  const d=new T3.Vector3(-fv.x,-fv.y,-fv.z),L=7,pos=[],cl=[],k=Math.min(.018,.03*sI);
  for(let l=0;l<HOME.NL;l++){const y0=HOME.b+l*HOME.F;for(const[x0,x1,yb,yt]of HOME.ops[l]){if(yt-yb<.5||yb<.05)continue;const c=[[x0+.05,y0+yb+.05],[x1-.05,y0+yb+.05],[x1-.05,y0+yt-.05],[x0+.05,y0+yt-.05]].map(([x,y])=>new T3.Vector3(x,y,-.22));const f=c.map(p=>p.clone().addScaledVector(d,L));
    for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4],a2=f[i],b2=f[(i+1)%4];for(const p of[a,b,b2,a,b2,a2])pos.push(p.x,p.y,p.z);for(const q of[1,1,0,1,0,0])cl.push(k*q,k*.93*q,k*.8*q)}}}
  if(!pos.length)return;const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(pos,3));g.setAttribute('color',new T3.Float32BufferAttribute(cl,3));
  BEAMM=BEAMM||new T3.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false,side:T3.DoubleSide,fog:false});BEAMS=new T3.Mesh(g,BEAMM);BEAMS.frustumCulled=false;HOME.g.add(BEAMS)}
// movement
const keys=new Set();
function groundAt(x,z,feet){let g=0;for(const L of[WSUR,HOME.sur])for(const s of L)if(x>=s[0]&&x<=s[1]&&z>=s[2]&&z<=s[3]&&s[4]<=feet+.5&&s[4]>g)g=s[4];return g}
function blocked(x,z,feet){if(x<BND[0]||x>BND[1]||z<BND[2]||z>BND[3])return true;const r=.16,y0=feet+.35,y1=feet+1.7;
  for(const L of[WSOL,HOME.sol,HOME.fsol||[]])for(const s of L)if(s&&x>s[0]-r&&x<s[1]+r&&z>s[2]-r&&z<s[3]+r&&s[4]<y1&&s[5]>y0)return true;
  const d=HOME.door;if(d&&HOME.da<.55){const dx=d.position.x*HOME.sx;if(x>dx-.6*HOME.sx-r&&x<dx+.6*HOME.sx+r&&z>-.3*HOME.sz-r&&z<.02+r&&HOME.b<y1&&HOME.b+2.4>y0)return true}return false}
function walkStep(dt){
  if(SIT){const mv=['w','a','s','d','arrowup','arrowdown'].some(k=>keys.has(k));if(!mv){if(keys.has('arrowleft'))PL.yaw+=dt*1.8;if(keys.has('arrowright'))PL.yaw-=dt*1.8;cam.position.set(SIT.x,SIT.y,SIT.z);cam.rotation.set(PL.pitch,PL.yaw,0);return}standUp()}
  let f=0,s=0;if(keys.has('w')||keys.has('arrowup'))f++;if(keys.has('s')||keys.has('arrowdown'))f--;if(keys.has('a'))s--;if(keys.has('d'))s++;
  if(f||s)PL.go=null;else if(PL.go){const g=PL.go,dx=g.x-PL.x,dz=g.z-PL.z,dd=Math.hypot(dx,dz);if(dd<.12||g.t>6)PL.go=null;else{g.t+=dt;const want=Math.atan2(-dx,-dz);let dy=want-PL.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));PL.yaw+=dy*Math.min(1,dt*5);const sp=Math.min(dd,2.6*dt),mx=dx/dd*sp,mz=dz/dd*sp;let mv=0;if(!blocked(PL.x+mx,PL.z+mz,PL.feet)){PL.x+=mx;PL.z+=mz;mv=1}else for(const a of[.5,-.5,1,-1,1.5,-1.5]){const c=Math.cos(a),sn=Math.sin(a),ax=mx*c-mz*sn,az=mx*sn+mz*c;if(!blocked(PL.x+ax,PL.z+az,PL.feet)){PL.x+=ax;PL.z+=az;mv=1;break}}if(!mv)PL.go=null}}
  if(keys.has('arrowleft'))PL.yaw+=dt*1.8;if(keys.has('arrowright'))PL.yaw-=dt*1.8;
  const d=HOME.door;if(d&&(f||s)&&Math.hypot(PL.x-d.position.x*HOME.sx,PL.z+.1)<1.7&&Math.abs(PL.feet-HOME.b)<.7)HOME.dt=1;
  if(f||s){const sp=(keys.has('shift')?5.5:2.8)*dt,dx=(-Math.sin(PL.yaw)*f+Math.cos(PL.yaw)*s)*sp,dz=(-Math.cos(PL.yaw)*f-Math.sin(PL.yaw)*s)*sp;if(!blocked(PL.x+dx,PL.z,PL.feet))PL.x+=dx;if(!blocked(PL.x,PL.z+dz,PL.feet))PL.z+=dz}
  const gy=groundAt(PL.x,PL.z,PL.feet);PL.feet+=(gy-PL.feet)*Math.min(1,dt*(gy<PL.feet?9:14));
  cam.position.set(PL.x,PL.feet+1.62,PL.z);cam.rotation.set(PL.pitch,PL.yaw,0);
  if(S.where==='in')setLvl(curL());
}
function curL(){return Math.max(0,Math.min(HOME.NL-1,Math.floor((PL.feet-HOME.b+1)/HOME.F)))}
function flyStep(dt){let f=0,s=0,u=0;if(keys.has('w')||keys.has('arrowup'))f++;if(keys.has('s')||keys.has('arrowdown'))f--;if(keys.has('a'))s--;if(keys.has('d'))s++;if(keys.has('e')||keys.has('space'))u++;if(keys.has('q')||keys.has('c'))u--;
  if(keys.has('arrowleft'))FLY.yaw+=dt*1.6;if(keys.has('arrowright'))FLY.yaw-=dt*1.6;
  const sp=(keys.has('shift')?24:9)*dt,cp=Math.cos(FLY.pitch);FLY.x+=(-Math.sin(FLY.yaw)*cp*f+Math.cos(FLY.yaw)*s)*sp;FLY.z+=(-Math.cos(FLY.yaw)*cp*f-Math.sin(FLY.yaw)*s)*sp;FLY.y+=(Math.sin(FLY.pitch)*f+u)*sp;
  FLY.y=Math.min(160,Math.max(.4,FLY.y));FLY.x=Math.max(-300,Math.min(300,FLY.x));FLY.z=Math.max(-300,Math.min(300,FLY.z));cam.position.set(FLY.x,FLY.y,FLY.z);cam.rotation.set(FLY.pitch,FLY.yaw,0)}
function orbitStep(dt){let f=0,s=0,u=0;if(keys.has('w')||keys.has('arrowup'))f++;if(keys.has('s')||keys.has('arrowdown'))f--;if(keys.has('a')||keys.has('arrowleft'))s--;if(keys.has('d')||keys.has('arrowright'))s++;if(keys.has('e')||keys.has('space'))u++;if(keys.has('q')||keys.has('c'))u--;
  const sp=(keys.has('shift')?20:8)*dt;orb.t.x+=(-Math.sin(orb.th)*f+Math.cos(orb.th)*s)*sp;orb.t.z+=(-Math.cos(orb.th)*f-Math.sin(orb.th)*s)*sp;orb.t.y=Math.max(0,orb.t.y+u*sp);
  const o=orb;cam.position.set(o.t.x+o.r*Math.sin(o.ph)*Math.sin(o.th),Math.max(.4,o.t.y+o.r*Math.cos(o.ph)),o.t.z+o.r*Math.sin(o.ph)*Math.cos(o.th));cam.lookAt(o.t)}
function setLvl(L){for(const b of $('lvl').children)b.classList.toggle('on',+b.dataset.l===L)}
function applyMode(){if(!HOME||!R)return;const plan=mode==='plan';
  WORLD.visible=!plan;if(RAIN){RAIN.visible=!plan&&S.wx==='rain';SNOWP.visible=!plan&&S.wx==='snow'}HOME.ext.visible=!plan;HOME.ceil.visible=!plan;for(let l=0;l<3;l++)HOME.lv[l].visible=HOME.flv[l].visible=l<HOME.NL&&(!plan||l===bpL);if(plan){PLN.t.set(0,HOME.b+bpL*HOME.F,-HOME.D/2)}
  HOME.walls.forEach(w=>{w.material=plan?BPW:w.userData.m0;if(w.userData.hdr)w.visible=!plan});
  W3.background=plan?new T3.Color(1,1,1):null;if(plan){PLN.r=Math.max(HOME.D,HOME.W*1.6,cam.aspect<1?Math.max(HOME.D*1.6,HOME.W*1.3/cam.aspect):0)*1.25*(S.bp2d?3.4:1);PLN.th=0;PLN.ph=.001}if(BEAMS)BEAMS.visible=!plan;W3.fog=plan?null:FOG;cam.fov=mode==='tour'?(TOUR.fov||dFov(62)):mode==='walk'?(PL.fov||dFov(72)):mode==='fly'?60:mode==='plan'?(S.bp2d?12:40):dFov(50);cam.updateProjectionMatrix();
  if(mounted){mounted.classList.toggle('walk',mode==='walk');mounted.classList.toggle('tour',mode==='tour')}stripUI();size();
  showHint(mode==='tour'?'Drag to look around. Pick a view below, or choose Walk to explore on your own.':mode==='orbit'?(matchMedia('(pointer:coarse)').matches?'Drag to turn, pinch to zoom.':'Drag to orbit, scroll to zoom. W A S D to move around, Q and E for down and up.'):mode==='fly'?'Fly mode. Drag to look, W A S D to fly, E or Space up, Q down, Shift for speed, scroll to dash.':mode==='walk'?(matchMedia('(pointer:coarse)').matches?'Tap the floor to walk there. Drag to look. Tap furniture to change it.':'Click the floor to walk there, or use W A S D. Drag to look. Click furniture to change it.'):(matchMedia('(pointer:coarse)').matches?(S.bp2d?'Flat plan. Drag to move, pinch to zoom. Tap a wall or furniture to change it.':'Blueprint. Drag to turn it, pinch to zoom. Tap a wall or furniture to change it.'):S.bp2d?'Flat plan. Drag to move around, scroll to zoom. Click a wall or furniture to change it.':'Blueprint. Drag to turn it in 3D, scroll to zoom. Click a wall or furniture to change it.'));if(HOME.landG)HOME.landG.visible=!plan;
  if(plan)setLvl(bpL);if(OVER)ovApply()}
const fv=new T3.Vector3();
function setSun(){
  const h=S.sun,t=(h-6)/14,el=Math.sin(t*PI),day=Math.min(1,Math.max(0,(el+.04)/.3)),dark=1-day,wx=WXL[S.wx]||WXL.summer;
  if(R){const sI=Math.max(0,Math.min(1,el*2.5))*wx.s;sunL.intensity=2.6*sI;sunL.color.copy(col('#ffae6a')).lerp(col('#fff7ea'),Math.min(1,el*1.6));
    hemi.intensity=(.1+.34*day)*wx.h;hemi.color.copy(col('#3a4a70')).lerp(col(S.wx==='rain'||S.wx==='snow'?'#c9d0d6':'#cfe3f7'),day);
    const sc=col('#1b2440').lerp(col('#f2b48c'),day).lerp(col('#ffffff'),Math.min(1,Math.max(0,el*1.8))).multiply(col(wx.sky));skyM.color.copy(sc);
    if(FOG){FOG.color.copy(col('#2a3350').lerp(col(S.wx==='rain'?'#9aa3ab':S.wx==='snow'?'#d5dbe0':'#dfe6ea'),day));const fr=S.type==='row'?[160,760]:[120,420];FOG.near=fr[0]*wx.fog*.6;FOG.far=fr[1]*wx.fog}
    R.toneMappingExposure=(.75+.3*day+.25*dark)*wx.ex;for(const[m,b,mx]of NIGHT)if(!m.userData.glow)m.emissiveIntensity=b+mx*dark;for(const[m,b,mx]of GLOWS)m.opacity=b+mx*dark;
    fv.set(Math.cos(t*PI)*.8,Math.max(.05,el)*.9+.04,.55).normalize();sunDisc.visible=el>0&&wx.s>.5;updLights();beams(sI,el)}
  for(const id of['sunL'])if($(id))$(id).textContent=(Math.floor(h)%12||12)+':'+String(Math.round(h%1*60)).padStart(2,'0')+(h<12?' AM':' PM');if($('sun'))$('sun').value=h;if($('sun2'))$('sun2').value=h;
}
function particles(dt){const c=cam.position,inH=HOME&&Math.abs(c.x)<HOME.W/2+.1&&c.z<.05&&c.z>-HOME.D-.1&&c.y<HOME.b+HOME.NL*HOME.F+.5;if(RAIN)RAIN.visible=!inH&&mode!=='plan'&&S.wx==='rain';if(SNOWP)SNOWP.visible=!inH&&mode!=='plan'&&S.wx==='snow';if(RAIN&&RAIN.visible){const a=RAIN.geometry.attributes.position,p=a.array;for(let i=0;i<p.length;i+=6){p[i+1]-=dt*16;p[i+4]-=dt*16;if(p[i+4]<c.y-12){const x=c.x+(Math.random()-.5)*60,y=c.y+12+Math.random()*6,z=c.z+(Math.random()-.5)*60;p[i]=x;p[i+1]=y;p[i+2]=z;p[i+3]=x+.03;p[i+4]=y-.55;p[i+5]=z}}a.needsUpdate=true}
  if(SNOWP&&SNOWP.visible){const a=SNOWP.geometry.attributes.position,p=a.array;for(let i=0;i<p.length;i+=3){p[i+1]-=dt*1.1;p[i]+=Math.sin(timeT+i)*dt*.3;if(p[i+1]<Math.max(0,c.y-10)||Math.abs(p[i]-c.x)>32||Math.abs(p[i+2]-c.z)>32){p[i]=c.x+(Math.random()-.5)*60;p[i+1]=c.y+8+Math.random()*10;p[i+2]=c.z+(Math.random()-.5)*60}}a.needsUpdate=true}}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000);last=t;timeT+=dt;runThumbs();if(!mounted||!mounted.offsetParent||!HOME)return;roomTags();
  for(const m of MOV){if(m.follow){m.o.position.set(m.follow.position.x-Math.sign(m.v)*.6,0,m.follow.position.z+m.dz);m.o.rotation.y=m.follow.rotation.y;continue}
    m.o.position.x+=m.v*dt;if(m.o.position.x>m.b)m.o.position.x=m.a;if(m.o.position.x<m.a)m.o.position.x=m.b;
    if(m.walk){const L=m.o.userData.legs,A=m.o.userData.arms,a=Math.sin(timeT*Math.abs(m.v)*4.2)*.45;L[0].rotation.z=a;L[1].rotation.z=-a;A[0].rotation.z=-a*.7;A[1].rotation.z=a*.7}
    else if(m.bike){const r=m.o.userData.rider,a=timeT*Math.abs(m.v)*2.2;r.userData.legs[0].rotation.z=.7+Math.sin(a)*.4;r.userData.legs[1].rotation.z=.7-Math.sin(a)*.4}}
  for(const g of HOME.fobj){if(!g)continue;const tgt=g.userData.y0+(g.userData.lift||0);g.position.y+=(tgt-g.position.y)*Math.min(1,dt*9);if(g.userData.grow){const s=g.scale.x+(1-g.scale.x)*Math.min(1,dt*7);g.scale.setScalar(s);if(s>.995){g.scale.setScalar(1);g.userData.grow=0;fsolOf(g.userData.fi)}}}
  if(HOME.door){HOME.da+=(HOME.dt-HOME.da)*Math.min(1,dt*4);HOME.door.userData.lf.rotation.y=1.45*HOME.da}
  let fx,fz;
  if(mode==='tour'){tourStep(dt);fx=cam.position.x;fz=cam.position.z}
  else if(mode==='orbit'){orbitStep(dt);fx=orb.t.x;fz=orb.t.z}
  else if(mode==='fly'){flyStep(dt);fx=cam.position.x;fz=cam.position.z}
  else if(mode==='walk'){walkStep(dt);fx=PL.x;fz=PL.z}else{const o=PLN;cam.position.set(o.t.x+o.r*Math.sin(o.ph)*Math.sin(o.th),o.t.y+o.r*Math.cos(o.ph),o.t.z+o.r*Math.sin(o.ph)*Math.cos(o.th));cam.up.set(0,1,0);if(o.ph<.01){cam.up.set(-Math.sin(o.th),0,-Math.cos(o.th))}cam.lookAt(o.t);cam.up.set(0,1,0);fx=0;fz=-HOME.D/2}
  if(HAND){const h=handHit();HAND.g.visible=!!h;if(h){HAND.g.position.set(h.p.x,HOME.b+h.L*HOME.F,h.p.z);HAND.g.rotation.y=HAND.r}}
  particles(dt);for(let i=0;i<GASG.length;i++){const s=GASG[i],f=.88+.08*Math.sin(timeT*13+i*7)+.05*Math.sin(timeT*29+i*3);s.scale.setScalar(1.6*(1+(f-1)*.3));s.material.opacity=Math.max(.18,s.material.opacity)}
  if(mode!=='plan'){const inside=camIn();hemi.intensity+=((inside?.4:1)*(HEMI0||hemi.intensity)-hemi.intensity)*Math.min(1,dt*3)}else if(HEMI0)hemi.intensity=HEMI0;
  const sr=mode==='walk'||mode==='tour'?(S.where==='in'?20:30):mode==='fly'?Math.min(70,30+cam.position.y*.8):45;if(sunL.shadow.camera.right!==sr){Object.assign(sunL.shadow.camera,{left:-sr,right:sr,top:sr,bottom:-sr});sunL.shadow.camera.updateProjectionMatrix()}
  if(mode==='fly'){const dx=-Math.sin(FLY.yaw)*sr*.6,dz=-Math.cos(FLY.yaw)*sr*.6;fx+=dx;fz+=dz}
  {const sn=sr/8;fx=Math.round(fx/sn)*sn;fz=Math.round(fz/sn)*sn}
  sunL.target.position.set(fx,0,fz);sunL.position.set(fx+fv.x*120,fv.y*120,fz+fv.z*120);sunDisc.position.set(cam.position.x+fv.x*400,fv.y*400,cam.position.z+fv.z*400);
  poolStep(dt);R.render(W3,cam);perf(dt)}
let HEMI0=0;
const _ss=setSun;setSun=function(){_ss();if(R)HEMI0=hemi.intensity};

// ===== guided views =====
const TOUR={i:0,list:[],c:null,t:null,dy:0,dp:0};
function tourViews(){if(!HOME)return[];const sx=HOME.sx,sz=HOME.sz,b=HOME.b,F=HOME.F,NL=HOME.NL,k=fkey(),FY=S.fy||0;
  if(HOME.cviews&&S.where!=='out'&&HOME.cviews.length)return HOME.cviews.map(([n,x,L,z,yaw,p])=>[n,x,b+L*F+1.52,z,yaw,p,L]);
  if(S.where==='out'){if(S.type==='row')return[['Front of the house',.6,1.75,6.3,.02,.12],['Across the street',-1,1.7,18.2,-.05,.16],['Down the block',13,1.7,5.8,1.15,.08],['From the stoop',-1.8*sx,b+1.6,1.6,-.25,-.05],['Back garden',.3,1.65,-12*sz-8.2,PI-.12,-.02],['Bird’s-eye',14,22,26,.5,-.55]];
    return[['From the curb',-2*sx,1.65,13.2+FY,0,.06],['Front lawn',9*sx,1.65,9+FY,.6,.05],['Up the driveway',(S.dw==='left'?-9:9)*sx,1.65,12+FY,(S.dw==='left'?-1:1)*.25,.05],['Backyard',(S.lw||20)/2-1.2,2.3,-9*sz-Math.max(4.5,(S.by==null?8:S.by)-.8),PI-.42,-.1],['Bird’s-eye',22,18,30+FY,.62,-.5]]}
  const E=(L)=>b+L*F+1.52,V={
   row:[['Entry',-1.8,0,-.8,0,-.08],['Living room',1.25,0,-.5,.45,-.14],['Dining room',-1.4,0,-5.4,-.55,-.12],['Kitchen',2.6,0,-6.2,.2,-.15],['Looking to the front',.3,0,-11.2,PI,-.1],['Front bedroom',2.4,1,-.6,.55,-.15],['Bathroom',-1.15,1,-6.25,-1.62,-.22],['Back bedroom',2.4,1,-7.7,.25,-.15],['Top floor study',2.2,2,-4.55,PI-.5,-.13],['Top floor lounge',-.45,2,-5.2,-.93,-.18]],
   sub:[['Entry',-1.3,0,-1.8,.18,-.08],['Living room',.3,0,-.9,.8,-.14],['Kitchen',-.6,0,-4.7,.8,-.16],['Dining',.3,0,-8.35,2.75,-.14],['Bedroom',2,0,-.7,-.64,-.15],['Second bedroom',2,0,-4.9,-.64,-.15],['Bathroom',4.3,0,-2.68,-.62,-.45]],
   sub2:[['Entry',-1.3,0,-1.8,.18,-.08],['Living room',.35,0,-.85,.8,-.14],['Kitchen',-.6,0,-4.8,.8,-.16],['Dining room',5.3,0,-5.6,.53,-.14],['Den',5.3,0,-.6,.5,-.14],['Bedroom',-.9,1,-.6,.8,-.15],['Primary suite',2.8,1,-.6,-.64,-.15],['Back bedroom',-.9,1,-6.4,.8,-.15],['Bathroom',-3.6,1,-5.2,-1.9,-.25]]}[k];
  return V.filter(v=>v[2]<NL).map(([n,x,L,z,yaw,p])=>[n,x*sx,E(L),z*sz,yaw,p,L])}
function setTour(i,jump){TOUR.list=tourViews();const n=TOUR.list.length;if(!n)return;TOUR.i=((i%n)+n)%n;const v=TOUR.list[TOUR.i];TOUR.t={x:v[1],y:v[2],z:v[3],yaw:v[4],pitch:v[5]};TOUR.dy=TOUR.dp=0;
  if(S.where==='in'&&HOME){const f=v[2]-1.52;if(blocked(v[1],v[3],f)){out:for(let r=.25;r<=1.75;r+=.25)for(let a=0;a<12;a++){const an=v[4]+a*PI/6,x=v[1]+Math.sin(an)*r,z=v[3]+Math.cos(an)*r;if(!blocked(x,z,f)){TOUR.t.x=x;TOUR.t.z=z;break out}}}}
  if(jump||!TOUR.c)TOUR.c={...TOUR.t};if(S.where==='in'){HOME.dt=1;setLvl(v[6]||0)}stripUI()}
function stripUI(){for(const id of['vs']){const el=$(id);if(!el)continue;const on=mode==='tour';if(window.studioUI)studioUI();el.classList.toggle('on',on);if(!on)continue;
  el.innerHTML='<button class="ar" data-va="-1" aria-label="Previous view">‹</button>'+TOUR.list.map((v,i)=>`<button data-vi="${i}" class="${i===TOUR.i?'on':''}">${v[0]}</button>`).join('')+'<button class="ar" data-va="1" aria-label="Next view">›</button>';const o=el.querySelector('.on');if(o)el.scrollLeft=Math.max(0,o.offsetLeft-el.clientWidth/2+o.offsetWidth/2)}}
function tourStep(dt){if(!TOUR.t)setTour(0,1);const c=TOUR.c,t=TOUR.t,k=Math.min(1,dt*3.2);for(const q of['x','y','z','pitch'])c[q]+=(t[q]-c[q])*k;let dy=t.yaw-c.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));c.yaw+=dy*k;
  TOUR.dy*=1;cam.position.set(c.x,c.y,c.z);cam.rotation.set(Math.max(-1.3,Math.min(1.3,c.pitch+TOUR.dp)),c.yaw+TOUR.dy,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-vi],[data-va]');if(!b)return;if(b.dataset.vi!=null)setTour(+b.dataset.vi);else setTour(TOUR.i+ +b.dataset.va)});

// ===== lamp light pool: a fixed set of real lights moved to the lamps nearest you (no shader recompiles) =====
const POOL=[],POOLC=new T3.Color(1,.85,.65);let POOLON=1,POOLT=0,POOLN=8,_pv3=new T3.Vector3();
function poolInit(){if(POOL.length)return;for(let i=0;i<POOLN;i++){const l=new T3.PointLight(0xffd6a0,0,7,2);W3.add(l);POOL.push(l)}
  const s=new T3.SpotLight(0xffd6a0,0,9,1.05,.65,2);s.castShadow=true;s.shadow.mapSize.set(512,512);s.shadow.bias=-.002;s.shadow.camera.near=.1;W3.add(s);W3.add(s.target);POOL.key=s}
function doorStep(dt){if(!HOME||!HOME.idoors)return;const c=cam.position,k=Math.min(1,dt*3.5);for(const d of HOME.idoors){const x=d.cx*HOME.sx,z=d.cz*HOME.sz,y=HOME.b+d.L*HOME.F;
  const t=mode==='tour'||mode==='plan'?1:(Math.hypot(c.x-x,c.z-z)<2.2&&c.y>y-.5&&c.y<y+HOME.F)?1:0;d.a+=(t-d.a)*k;if(d.f)d.f(d.a);else d.pv.rotation.y=-1.5*d.a}}
function poolStep(dt){if(!HOME)return;poolInit();doorStep(dt);const k=Math.min(1,dt*2.5);
  for(const l of POOL){l.intensity+=((l.userData.t||0)-l.intensity)*k;if(l.userData.free&&l.intensity<.02){l.intensity=0;l.userData.src=null}}
  const key=POOL.key;if(key){key.intensity+=((key.userData.t||0)-key.intensity)*k;key.castShadow=QUAL.lvl>0;if(key.userData.next&&key.intensity<.03){const s=key.userData.next;key.userData.src=s.o;key.position.copy(s.p);key.position.y+=.05;key.target.position.set(s.p.x,s.p.y-3,s.p.z);key.angle=s.k==='pendant'?.9:1.2;key.userData.next=null}}
  POOLT-=dt;if(POOLT>0)return;POOLT=.35;ENVT-=.35;if(ENVT<=0){ENVT=2;ENVK=1}applyEnv();
  const c=cam.position,camL=Math.max(0,Math.min(HOME.NL-1,Math.floor((c.y-HOME.b+.3)/HOME.F))),Lsel=mode==='plan'?bpL:camL,src=[];
  for(const l of LAMPL){if(!l.pl.parent)continue;l.pl.getWorldPosition(_pv3);src.push({o:l.pl,p:_pv3.clone(),k:l.k,L:l.L})}
  for(const l of LAMPS){if(!l.parent||!l.parent.visible)continue;l.getWorldPosition(_pv3);src.push({o:l,p:_pv3.clone(),k:'ceil',L:Math.round((_pv3.y-HOME.b-2.6)/HOME.F)})}
  const vis=L=>L<HOME.NL&&HOME.lv[L]&&HOME.lv[L].visible;
  for(const s of src)s.d=s.p.distanceTo(c)+(s.L===Lsel?0:12)+(s.k==='ceil'?2:0)+(vis(s.L)?0:99)-(POOL.some(l=>l.userData.src===s.o&&!l.userData.free)?4:0)-(key&&key.userData.src===s.o?3:0);src.sort((a,b)=>a.d-b.d);
  const night=1-Math.min(1,Math.max(0,(Math.sin((S.sun-6)/14*PI)+.04)/.3)),boost=.75+.6*night,want=src.filter(s=>s.d<90).slice(0,POOL.length),val=s=>POOLON*boost*(s.k==='ceil'?.45:s.k==='pendant'?1.5:s.k==='floorlamp'?1.4:1.1);
  const has=new Set(want.map(s=>s.o));for(const l of POOL){if(l.userData.src&&!has.has(l.userData.src)){l.userData.t=0;l.userData.free=1}}
  for(const s of want){let l=POOL.find(l=>l.userData.src===s.o);if(!l){l=POOL.find(l=>!l.userData.src);if(!l)continue;l.userData.src=s.o;l.intensity=0;l.position.copy(s.p);l.distance=s.k==='ceil'?9:7}l.userData.free=0;l.userData.t=val(s);l.color.copy(POOLC)}
  if(key){const ks=src.find(s=>s.k!=='ceil'&&s.d<40),cur=src.find(s=>s.o===key.userData.src);key.color.copy(POOLC);
    if(!ks){key.userData.t=0}else if(!cur||cur.d>40||(ks.o!==cur.o&&ks.d<cur.d-2)){if(ks.o!==key.userData.src){key.userData.t=0;key.userData.next=ks}else key.userData.t=val(ks)}else key.userData.t=val(cur)}}
// ===== image-based light follows the time of day and is dimmer indoors, so lamps matter at night =====
let ENVF=-1,ENVT=0,ENVK=0;
function camIn(){const c=cam.position;if(HOME&&HOME.cviews)return insideHouse();return!!HOME&&Math.abs(c.x)<HOME.W/2+.05&&c.z<.05&&c.z>-HOME.D-.05&&c.y>HOME.b-.3&&c.y<HOME.b+HOME.NL*HOME.F+.3}
function applyEnv(){if(!R||!W3||!HOME)return;const el=Math.sin((S.sun-6)/14*PI),day=Math.min(1,Math.max(0,(el+.04)/.3)),f=mode==='plan'?1:(.06+.94*day)*(camIn()?.42:1)*((WXL[S.wx]||{}).h||1);
  if(Math.abs(f-ENVF)<.01&&!ENVK)return;ENVK=0;ENVF=ENVF<0?f:ENVF+Math.max(-.07,Math.min(.07,f-ENVF));W3.traverse(o=>{if(!o.material)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m||m.envMapIntensity===undefined)continue;if(m.userData.envB===undefined)m.userData.envB=m.envMapIntensity;m.envMapIntensity=m.userData.envB*ENVF}})}
// ===== adaptive quality: lower the render resolution if frames are slow, raise it when there is headroom =====
const QUAL={acc:0,n:0,pr:Math.min(devicePixelRatio||1,1.5),lvl:1,t:0};
function perf(dt){QUAL.acc+=dt;QUAL.n++;QUAL.t+=dt;if(QUAL.t<2)return;const avg=QUAL.acc/QUAL.n;QUAL.acc=QUAL.n=QUAL.t=0;const mx=Math.min(devicePixelRatio||1,1.5);let pr=QUAL.pr;
  if(avg>1/34&&pr>.75){QUAL.slow=(QUAL.slow||0)+1;if(QUAL.slow>=2){pr=Math.max(.75,pr-.25);QUAL.slow=0}}else QUAL.slow=0;
  if(avg>1/24&&pr<=.61&&QUAL.lvl>0){QUAL.lvl=0;sunL.shadow.mapSize.set(2048,2048);if(sunL.shadow.map){sunL.shadow.map.dispose();sunL.shadow.map=null}}
  if(pr!==QUAL.pr){QUAL.pr=pr;R.setPixelRatio(pr);size()}}

// ===== hand-drawn look for the home picker: ink outlines from edges, soft watercolor wash on paper =====
function sketchify(src){const w=src.width,h=src.height,[c,g]=cnv(w);c.height=h;g.drawImage(src,0,0);const d=g.getImageData(0,0,w,h),p=d.data,n=w*h,Lm=new Float32Array(n),bg=new Uint8Array(n);
  for(let i=0;i<n;i++){const r=p[i*4],gg=p[i*4+1],b=p[i*4+2];Lm[i]=(.299*r+.587*gg+.114*b)/255;bg[i]=Math.abs(r-247)+Math.abs(gg-244)+Math.abs(b-238)<10?1:0}
  const b0=p[0],b1=p[1],b2=p[2];for(let i=0;i<n;i++)bg[i]=Math.abs(p[i*4]-b0)+Math.abs(p[i*4+1]-b1)+Math.abs(p[i*4+2]-b2)<8?1:0;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,o=i*4,pr=.965+rnd()*.035;
    if(bg[i]){let e=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<w&&yy<h&&!bg[yy*w+xx])e=1}const pv=[250,247,240].map(v=>v*pr);if(e){p[o]=70;p[o+1]=60;p[o+2]=54}else{p[o]=pv[0];p[o+1]=pv[1];p[o+2]=pv[2]}continue}
    const X=k=>Lm[Math.min(h-1,Math.max(0,y+(k>>2)-1))*w+Math.min(w-1,Math.max(0,x+(k&3)-1))];
    const gx=-X(0)-2*X(4)-X(8)+X(2)+2*X(6)+X(10),gy=-X(0)-2*X(1)-X(2)+X(8)+2*X(9)+X(10),e=Math.min(1,Math.max(0,(Math.hypot(gx,gy)-.16)*2.6));
    for(let k=0;k<3;k++){let v=p[o+k]/255;v=Math.round(v*7)/7;v=v*.72+.28*[.98,.97,.94][k];v=v*pr;v=v*(1-e*.78)+e*.78*[.27,.23,.21][k];p[o+k]=v*255}}
  g.putImageData(d,0,0);return c.toDataURL('image/jpeg',.86)}
function houseSketch(t,k,cb,o,pf){thumb('s'+(pf?pf.name:'')+t+k+(o?JSON.stringify(o):''),()=>{seed=5;const D=t==='row'?RS:SS,c=D[k],h=(t==='row'?rowHome:subHome)({style:k,mat:c.mat,fc:c.fc,tc:c.tc,dc:c.dc,rc:c.rc||'#4b4c50',rm:c.rk||'slate',sh:c.shut?1:0,gr:1,...(o||{})},{simple:pf===lineArtHD?0:1});if(pf===lineArtHD)sketchProps(h.g,t);return h.g},t==='row'?[.45,.25,1]:[.55,.3,1],cb,{w:pf===lineArtHD?760:440,h:pf===lineArtHD?570:330,post:pf||sketchify});if(T3)pumpThumbs()}

document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&MAXED)toggleMax(false)});

function sketchProps(g,t){const gm=pmat('#f4f4f2',.9),tm=pmat('#9aa79a',.9),bm=pmat('#6d5f52',.9),bb=new T3.Box3().setFromObject(g);g.userData.frame=bb.clone().expandByVector(new T3.Vector3(t==='row'?.3:1.2,0,.6));const cx=(bb.min.x+bb.max.x)/2,w=bb.max.x-bb.min.x;
  B(w+14,.04,18,gm,cx,-.02,bb.max.z-6,g);B(1.3,.02,6,pmat('#e2e0da',.9),cx-(t==='row'?1.8:1.2),.01,bb.max.z+3,g);
  if(t!=='row'){for(const[x,z,s]of[[bb.min.x-2.6,bb.max.z-1.5,1],[bb.max.x+2.4,bb.min.z+2,1.25]]){C(.12,.16,2.4*s,bm,x,1.2*s,z,g,6);SP(1.5*s,tm,x,3.1*s,z,g,10,8);SP(1.1*s,tm,x+.6*s,3.9*s,z-.3,g,9,7)}}
  else{C(.08,.11,3,bm,cx+2.2,1.5,bb.max.z+2.2,g,6);SP(1.2,tm,cx+2.2,3.6,bb.max.z+2.2,g,10,8)}}

// ===== sitting: pick a seat, the camera drops to seated eye height facing the way the seat faces =====
const SEAT={sofa:.45,armchair:.45,chair:.47,stool:.68,bench:.46,bed:.62,loveseat:.45,sectional:.45,ottoman:.42,dchair:.47,lounger:.4};
let SIT=null;
function sitOn(i){const o=fdata()[i],g=HOME.fobj[i];if(!o||!g||!SEAT[o.k])return;closePop();g.userData.lift=0;const bb=new T3.Box3().setFromObject(g),c=bb.getCenter(new T3.Vector3()),lie=/bed/.test(o.k),fy=bb.min.y;
  const yaw=(g.rotation.y||0)+PI,back=lie?0:.12,sx=c.x+Math.sin(yaw)*back,sz=c.z+Math.cos(yaw)*back;
  if(mode!=='walk'){mode='walk';applyMode()}S.where='in';Object.assign(PL,{x:sx-Math.sin(yaw)*.45,z:sz-Math.cos(yaw)*.45,feet:fy,yaw,pitch:lie?.25:-.06});
  SIT={x:sx,z:sz,y:fy+(lie?SEAT[o.k]+.35:SEAT[o.k]+.72),i};showHint(lie?'Lying down. Press W or any arrow to get up.':'Sitting. Look around with the mouse. Press W to stand up.');studioUI()}
function standUp(){if(!SIT)return;SIT=null;if(blocked(PL.x,PL.z,PL.feet)){for(let a=0;a<8;a++){const x=PL.x+Math.cos(a*PI/4)*.7,z=PL.z+Math.sin(a*PI/4)*.7;if(!blocked(x,z,PL.feet)){PL.x=x;PL.z=z;break}}}}
document.addEventListener('click',e=>{if(e.target.closest('#popS')&&sel>=0)sitOn(sel)});
// pressing a move key on a guided view starts walking (on the ground) or flying (up high)
addEventListener('keydown',e=>{if(S.step!==3||!HOME||!R||BLD||HAND||mode!=='tour'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(!/^(w|a|s|d)$/.test(k))return;
  const c=cam.position,low=camIn()||c.y-groundAt(c.x,c.z,c.y-.5)<3.2,b=document.querySelector('#move [data-m="'+(low?'walk':'fly')+'"]');if(b)b.click();showHint(low?'Walking. Use W A S D, and drag to look.':'Flying. W A S D to move, Space and Shift for up and down.')},{capture:true});
