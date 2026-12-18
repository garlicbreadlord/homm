// ===== Overview: the whole house plus every floor laid out in front of it, on white =====
let OVER=0,OVG=null,OVH=null,OVF=-1,OVT=null,OVP=[];
function ovClear(){if(OVG){W3.remove(OVG);OVG=null}OVP=[]}
function ovBuild(){ovClear();const g=new T3.Group(),NL=HOME.NL,W=HOME.W,D=HOME.D,b=HOME.b,F=HOME.F,cx=HOME.cx||0,sx=HOME.sx||1,sz=HOME.sz||1;
  const gp=new T3.Mesh(new T3.PlaneGeometry(600,600),new T3.ShadowMaterial({opacity:.16}));gp.rotation.x=-P2;gp.position.y=.002;gp.receiveShadow=true;g.add(gp);
  const gap=Math.max(3.5,W*.35),tot=NL*W+(NL-1)*gap,oz=D+5.5;
  for(let l=0;l<NL;l++){const p=new T3.Group(),lc=HOME.lv[l].clone();lc.scale.set(sx,1,sz);lc.visible=true;p.add(lc);const fc=HOME.flv[l].clone();fc.visible=true;p.add(fc);
    const x=-tot/2+W/2+l*(W+gap);p.position.set(x-cx,-(b+l*F)+.02,oz);p.userData.ovl=l;g.add(p);
    const slab=new T3.Mesh(new T3.BoxGeometry(W+.6,.08,D+.6),pmat('#ffffff',.9));slab.position.set(x,.0,oz-D/2);slab.receiveShadow=true;g.add(slab);
    OVP.push({l,c:new T3.Vector3(x,1.2,oz-D/2),W,D})}
  OVP.push({l:-1,c:new T3.Vector3(cx,b+NL*F*.6,-D/2),W,D});
  W3.add(g);OVG=g;OVH=HOME;ovLabels()}
function ovHome(){const NL=HOME.NL,W=HOME.W,D=HOME.D,gap=Math.max(3.5,W*.35),tot=NL*W+(NL-1)*gap;return{t:new T3.Vector3(0,1.5,D/2+1),r:Math.max(tot*1.05,D*2.4+8,22),th:.32,ph:1.02}}
function ovEnter(){if(!HOME||!R)return;closePop();if(HAND)cancelHand();OVER=1;OVF=-1;mode='orbit';S.where='out';applyMode();OVT=ovHome();Object.assign(orb,{r:OVT.r*1.25,th:OVT.th+.5,ph:OVT.ph});orb.t.copy(OVT.t);ovPanel();studioUI();
  if(!ovEnter.loop){ovEnter.loop=1;const step=()=>{if(!OVER){ovEnter.loop=0;return}requestAnimationFrame(step);if(OVT){orb.t.lerp(OVT.t,.08);orb.r+=(OVT.r-orb.r)*.08;if(OVT.th!=null){orb.th+=(OVT.th-orb.th)*.06;orb.ph+=(OVT.ph-orb.ph)*.06;if(Math.abs(OVT.th-orb.th)<.003)OVT.th=null}}ovLabels()};step()}}
function ovExit(){if(!OVER)return;OVER=0;OVF=-1;ovClear();const L=$('ovl');if(L)L.innerHTML='';const P=$('ovp');if(P)P.classList.remove('on')}
function ovApply(){if(!OVER||!HOME)return;if(OVH!==HOME||!OVG)ovBuild();WORLD.visible=false;if(RAIN){RAIN.visible=SNOWP.visible=false}if(BEAMS)BEAMS.visible=false;W3.background=new T3.Color('#f6f6f4');W3.fog=null;HOME.ceil.visible=false;for(let l=0;l<3;l++)HOME.lv[l].visible=HOME.flv[l].visible=l<HOME.NL;HOME.ext.visible=true;
  showHint(OVF<0?'Your home and each floor. '+(matchMedia('(pointer:coarse)').matches?'Tap':'Click')+' a floor to look closer, or drag to turn.':'Floor '+(OVF+1)+'. Go inside to walk it, or drag to turn.')}
function ovLabels(){const L=$('ovl');if(!L||!OVER||!R)return;if(L.childElementCount!==OVP.length)L.innerHTML=OVP.map(p=>`<button data-ovl="${p.l}">${p.l<0?'Whole house':'Floor '+(p.l+1)}</button>`).join('');
  const r=R.domElement.getBoundingClientRect(),hr=L.getBoundingClientRect();OVP.forEach((p,i)=>{const v=p.c.clone();v.y+=p.l<0?HOME.F*.9+2:2.2;v.project(cam);const el=L.children[i];if(!el)return;el.style.left=((v.x+1)/2*r.width+r.left-hr.left)+'px';el.style.top=((1-v.y)/2*r.height+r.top-hr.top)+'px';el.style.opacity=v.z<1?1:0;el.classList.toggle('on',p.l===OVF)})}
function ovFocus(l){const p=OVP.find(q=>q.l===l);if(!p)return;OVF=l;if(l<0){OVT={t:p.c.clone(),r:Math.max(p.W,p.D)*2.2+8,th:.45,ph:1.12}}else OVT={t:p.c.clone().setY(.6),r:Math.max(p.W,p.D)*1.45+3,th:.15,ph:.78};ovPanel();ovApply()}
function ovPanel(){const P=$('ovp');if(!P)return;P.classList.toggle('on',OVER&&OVF!==-2);
  P.innerHTML=OVF<0&&!(OVF===-1&&OVT&&OVT.r<ovHome().r*.9)?`<b>Your home</b><span>${HOME.NL} floor${HOME.NL>1?'s':''}. ${matchMedia('(pointer:coarse)').matches?'Tap':'Click'} a floor to look closer.</span><button data-ovgo="out">See it on the street</button>`
   :OVF<0?`<b>Whole house</b><button data-ovgo="out">See it on the street</button><button class="gh" data-ovgo="back">Back to overview</button>`
   :`<b>Floor ${OVF+1}</b><button data-ovgo="in">Go inside</button><button class="gh" data-ovgo="plan">Blueprint</button><button class="gh" data-ovgo="back">Back</button>`}
function ovPick(){if(!OVG)return false;const h=ray.intersectObject(OVG,true).find(x=>x.object.visible&&!(x.object.material&&x.object.material.isShadowMaterial));let l=null;
  if(h){let o=h.object;while(o&&o!==OVG&&o.userData.ovl==null)o=o.parent;if(o&&o.userData.ovl!=null)l=o.userData.ovl;else{const pt=h.point,q=OVP.filter(p=>p.l>=0).sort((a,b)=>a.c.distanceTo(pt)-b.c.distanceTo(pt))[0];if(q&&Math.abs(q.c.x-pt.x)<q.W/2+.5&&Math.abs(q.c.z-pt.z)<q.D/2+.5)l=q.l}}
  if(l==null){const hh=ray.intersectObject(HOME.root,true).find(x=>x.object.visible);if(hh)l=-1}
  if(l!=null)ovFocus(l);return true}
function ovGo(a){if(a==='back'){OVF=-1;OVT=ovHome();ovPanel();ovApply();return}const L=OVF;ovExit();
  if(a==='out'){setWhere('out');return}if(a==='plan'){bpL=Math.max(0,L);setWhere('plan');bpL=Math.max(0,L);applyMode();return}
  S.where='in';mode='tour';HOME.dt=1;TOUR.list=tourViews();const i=Math.max(0,TOUR.list.findIndex(v=>(v[6]||0)===Math.max(0,L)));setTour(i,1);applyMode();lvlBtns();studioUI()}
document.addEventListener('click',e=>{const a=e.target.closest('[data-ovl]');if(a){ovFocus(+a.dataset.ovl);return}const g=e.target.closest('[data-ovgo]');if(g)ovGo(g.dataset.ovgo)});
