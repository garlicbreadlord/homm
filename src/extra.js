// ===== survey round (12-18): money, trust, saving, waitlist, lot check, beds/baths/budget, ADUs, faster mode =====
// Optional: paste a free form endpoint (for example Formspree) here and the waitlist and reserve forms will send to it.
const FORM_URL='';
const ADU_ST=['cottage','craftsman','midcentury','ranch','cape','spanish','dutchc','log'];
// bedrooms and bathrooms come from the furnished floor plans
function bedBath(type,k,adu){if(type==='row')return[3,2];if(adu)return[2,1];return(SS[k]||{}).fl>1?[3,2]:[2,1]}
// lot questions: each answer can add typical site costs (rough national ranges; a site survey confirms)
const LOTQ=[
 ['slope','Is the lot mostly flat?',[['y','Yes',0],['n','No, it slopes',25000],['u','Not sure',0]],'Sloped lots need grading or a stepped foundation.'],
 ['water','Where does water come from?',[['y','City water',0],['n','Needs a well',15000],['u','Not sure',0]],''],
 ['sewer','Where does waste go?',[['y','City sewer',0],['n','Needs a septic system',18000],['u','Not sure',0]],''],
 ['power','Is there power at the street?',[['y','Yes',0],['n','No',12000],['u','Not sure',0]],''],
 ['flood','Is it in a flood zone?',[['y','No',0],['n','Yes',20000],['u','Not sure',0]],'flood'],
 ['tear','Is there an old house to remove?',[['y','No',0],['n','Yes',0],['u','Not sure',0]],'tear'],
 ['hoa','Is there an HOA or design review?',[['y','No',0],['n','Yes',0],['u','Not sure',0]],'We send your design to the HOA for approval before ordering.']];
const LOTQR=[['tear','Is there a building on the lot now?',[['y','No, it is empty',0],['n','Yes',0],['u','Not sure',0]],'tear'],['flood','Is it in a flood zone?',[['y','No',0],['n','Yes',20000],['u','Not sure',0]],'flood'],['hoa','Is it in a landmark district?',[['y','No',0],['n','Yes',0],['u','Not sure',0]],'']];
const LQ=()=>S.type==='row'?LOTQR:LOTQ;
function lotAdd(){const q=S.lq||{};let t=0;for(const[k,,opts]of LQ()){const a=q[k];const o=opts.find(x=>x[0]===a);if(o)t+=o[2];if(k==='tear'&&a==='n')t+=S.type==='row'?45000:25000}return t}
function lotUI(){const el=$('lotQ');if(!el)return;const q=S.lq||(S.lq={});
  el.innerHTML=LQ().map(([k,t,opts])=>`<div class="lq"><span>${t}</span><div class="opts">${opts.map(([v,n])=>`<button type="button" data-lq="${k}" data-v="${v}" class="${q[k]===v?'on':''}">${n}</button>`).join('')}</div></div>`).join('');
  const add=lotAdd(),uns=LQ().filter(([k])=>q[k]==='u').length,ans=LQ().filter(([k])=>q[k]).length,notes=[];
  if(q.flood==='n'||q.flood==='u')notes.push('Check your flood zone on the <a href="https://msc.fema.gov/portal/search" target="_blank" rel="noopener">FEMA flood map</a>. Homes in a flood zone sit on a raised foundation.');
  if(q.hoa==='n')notes.push(S.type==='row'?'In a landmark district the front of the house needs approval from the city\u2019s Landmarks Preservation Commission first. That can add a few months.':'We send your design to your HOA for approval before anything is ordered.');
  if(q.tear==='n')notes.push('Removing an old house usually takes 1 to 2 weeks and its own permit.');
  $('lotR').innerHTML=(ans?(add?`<b>Adds about ${usd(add)}</b> to site work, now included in your estimate.`:'<b>Your lot looks ready.</b> No extra site work so far.'):'Answer what you know. Each answer updates your estimate.')+(uns?` ${uns} unsure answer${uns>1?'s':''} will be checked at the site survey.`:'')+(notes.length?'<br>'+notes.join('<br>'):'')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lq]');if(!b)return;(S.lq||(S.lq={}))[b.dataset.lq]=b.dataset.v;lotUI();if(S.step===4)summary();estChip()});
// monthly payment: 30-year loan on the total after the down payment, plus taxes and insurance
function monthly(total){const dp=S.dp==null?10:S.dp,rate=S.rate==null?7.2:S.rate,L=total*(1-dp/100),r=rate/1200,pi=r?L*r/(1-Math.pow(1+r,-360)):L/360,ti=total*.016/12;return{pi,ti,m:pi+ti,dp,rate,down:total*dp/100}}
function moveIn(){const d=new Date();d.setMonth(d.getMonth()+6+((S.lq||{}).tear==='n'?1:0));return d.toLocaleDateString('en-US',{month:'long',year:'numeric'})}
function payUI(){const el=$('payBox');if(!el)return;const E=estimate(),M=monthly(E.total);
  const pt=$('ptop');if(pt)pt.innerHTML=`<div><span>All in</span><b>${usd(E.total)}</b><small>Land not included</small></div><div><span>Monthly</span><b>${usd(M.m)}</b><small>${M.dp}% down, ${M.rate}% rate</small></div><div><span>Move in around</span><b>${moveIn()}</b><small>If you start this month</small></div>`;
  el.innerHTML=`<div class="paybig">${usd(M.m)}<small>/month</small></div><div class="cart"><div><span>Loan payment (${M.rate}%, 30 years)</span><span>${usd(M.pi)}</span></div><div><span>Property taxes and insurance (rough)</span><span>${usd(M.ti)}</span></div><div><span>Down payment</span><span>${usd(M.down)}</span></div><div><span>Plus energy, all-electric (rough)</span><span>about ${usd(E.sq*((S.addon||{}).solar?.2:.9)/12)}/mo</span></div></div>
  <div class="lr"><label class="dl" for="dpR"><span>Down payment</span><b>${M.dp}%</b></label><input type="range" id="dpR" min="3.5" max="40" step=".5" value="${M.dp}"></div>
  <div class="lr"><label class="dl" for="rtR"><span>Interest rate</span><b>${M.rate}%</b></label><input type="range" id="rtR" min="4" max="9.5" step=".05" value="${M.rate}"></div>
  ${S.adu?aduRent(E,M):''}`}
document.addEventListener('input',e=>{if(e.target.id==='dpR'){S.dp=+e.target.value;payUI();estChip()}else if(e.target.id==='rtR'){S.rate=Math.round(+e.target.value*100)/100;payUI();estChip()}});
// add-ons that change the price (rough installed costs)
const ADDONS=[['solar','Solar panels','Cuts the energy bill by about 75%',sq=>Math.round(Math.min(32000,9000+sq*7)/500)*500],['acc','Easy-access design','No-step entry, 36-inch doors, a roll-in shower',()=>9500],['ev','EV charger','A 240-volt charger by the driveway',()=>2200],['smart','Smart home','Thermostat, locks, lights and leak sensors',()=>4500]];
function addonCost(sq){const a=S.addon||{},w=S.type==='row'||!S.custom?((S.addWin||{})[fkey()]||[]).length:0;return ADDONS.reduce((t,[k,,,c])=>t+(a[k]?c(sq):0),0)+w*1400}
function addonUI(){const el=$('addBox');if(!el)return;const a=S.addon||{},sq=estimate().sq;el.innerHTML=ADDONS.map(([k,n,d,c])=>`<button type="button" data-add="${k}" class="${a[k]?'on':''}">${n}<small>${d}. +${usd(c(sq))}</small></button>`).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;const a=S.addon||(S.addon={});a[b.dataset.add]=a[b.dataset.add]?0:1;summary();estChip()});
// backyard cottage: rough rent from local building costs (higher-cost areas rent higher)
function aduRent(E,M){const mid=(E.R0.r[0]+E.R0.r[1])/2,rent=Math.round(E.sq*Math.max(1.2,1.6+(mid-150)/100)/25)*25,net=rent*.75,yrs=E.total/(net*12);
  return`<div class="rent"><b>Rent it out: about ${usd(rent)}/month</b><span>After taxes, insurance and upkeep you keep about ${usd(net)} a month${M?`, ${net>M.m?'more than':'covering '+Math.round(net/M.m*100)+'% of'} the payment above`:''}. Paid for in about ${Math.round(yrs)} years if you pay cash. A rough guess from local costs; check rents near you.</span></div>`}
// save and share: the design lives in the link, and on this device
function designData(){const{step,nm,em,wl,flt,aduView,lowq,autoMax,bldGo,...d}=S;return d}
function b64u(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function unb64u(s){s=s.replace(/-/g,'+').replace(/_/g,'/');return decodeURIComponent(escape(atob(s)))}
function shareLink(){return location.href.split('#')[0]+'#d='+b64u(JSON.stringify(designData()))}
const u8b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
async function shareLinkZ(){try{const cs=new Blob([JSON.stringify(designData())]).stream().pipeThrough(new CompressionStream('deflate-raw'));const a=new Uint8Array(await new Response(cs).arrayBuffer());return location.href.split('#')[0]+'#z='+u8b64(a)}catch(e){return shareLink()}}
async function readLinkZ(){const m=location.hash.match(/[#&]z=([^&]+)/);if(!m)return null;try{const s=atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),a=Uint8Array.from(s,c=>c.charCodeAt(0));const t=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();return JSON.parse(t)}catch(e){return null}}
function readLink(){try{const m=location.hash.match(/[#&]d=([^&]+)/);if(m)return JSON.parse(unb64u(m[1]))}catch(e){}return null}
function saveLocal(){try{const d=designData();localStorage.setItem('homm.design',JSON.stringify(d));const E=estimate(),M=monthly(E.total),bb=bedBath(S.type,S.style,S.adu),cu=S.custom&&S.type!=='row',
  rec={sig:JSON.stringify(d).length+'|'+Math.round(E.total),name:cu?'Your own design':SD()[S.style].n+(S.adu?' (backyard)':''),beds:(cu?custBB():bb)[0],baths:(cu?custBB():bb)[1],sq:E.sq,total:E.total,m:M.m,addr:(fmtAddr(S.addr)||'').split(',')[0],at:Date.now(),d};
  const L=savedList().filter(x=>x.sig!==rec.sig);L.unshift(rec);localStorage.setItem('homm.saved',JSON.stringify(L.slice(0,4)));return true}catch(e){return false}}
function savedList(){try{return JSON.parse(localStorage.getItem('homm.saved')||'[]')}catch(e){return[]}}
function cmpUI(){const el=$('cmpBox');if(!el)return;const L=savedList();if(L.length<2){el.style.display='none';return}el.style.display='';
  const low=Math.min(...L.map(x=>x.total));
  el.innerHTML='<h3>Compare your saved designs</h3><div class="cmp">'+L.map((x,i)=>`<div class="ci"><b>${esc(x.name)}</b><span>${x.beds?x.beds+' bed · '+x.baths+' bath · ':''}${Math.round(x.sq).toLocaleString()} sq ft</span><span class="cp">${usd(x.total)}${x.total===low?' <em>lowest</em>':''}</span><span>${usd(x.m)}/month</span><small>${esc(x.addr||'')}</small><div><button type="button" class="lnk" data-cmpo="${i}">Open</button> <button type="button" class="lnk" data-cmpx="${i}">Remove</button></div></div>`).join('')+'</div>'}
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
document.addEventListener('click',e=>{const o=e.target.closest('[data-cmpo],[data-cmpx]');if(!o)return;const L=savedList();if(o.dataset.cmpo!=null){const x=L[+o.dataset.cmpo];if(x)applyDesign(x.d);return}L.splice(+o.dataset.cmpx,1);try{localStorage.setItem('homm.saved',JSON.stringify(L))}catch(x){}cmpUI()});
function loadLocal(){try{const s=localStorage.getItem('homm.design');return s?JSON.parse(s):null}catch(e){return null}}
async function openSave(){const m=$('saveM');if(!m)return;const ok=saveLocal(),link=await shareLinkZ(),E=estimate(),what=(S.custom&&S.type!=='row'?'My own design':(S.adu?'Backyard cottage, ':'')+SD()[S.style].n)+', about '+usd(E.total);
  $('saveL').value=link;$('saveD').textContent=what+(ok?'. Saved on this device too.':'.');if(window.claude&&!/github\.io/.test(location.hostname))$('saveD').textContent+=' Share links start working once the site is live on its own web address.';
  const body='Here is my HŌMM design: '+what+'.\n\n'+link;$('saveE').href='mailto:'+encodeURIComponent(S.em||'')+'?subject='+encodeURIComponent('My HŌMM design')+'&body='+encodeURIComponent(body);
  (document.fullscreenElement||document.body).appendChild(m);m.classList.add('on');$('heroSaved')&&($('heroSaved').style.display='')}
document.addEventListener('click',e=>{const t=e.target;
  if(t.closest('#saveBtn,#saveBtn2,#saveBtn3')){openSave();return}
  if(t.closest('#saveX')||t.id==='saveM'){$('saveM').classList.remove('on');return}
  if(t.closest('#saveC')){const i=$('saveL');i.select();let ok=false;try{navigator.clipboard.writeText(i.value).then(()=>{$('saveC').textContent='Copied'},()=>{});ok=true}catch(x){}try{ok=document.execCommand('copy')||ok}catch(x){}$('saveC').textContent=ok?'Copied':'Select and copy';setTimeout(()=>$('saveC').textContent='Copy link',2200);return}
  if(t.closest('#heroSaved')){const d=loadLocal();if(d){applyDesign(d)}return}
  if(t.closest('[data-more2]')){$('move').classList.toggle('x');return}});
function applyDesign(d){if(!d||!d.type||!(d.type==='row'?RS:SS)[d.style])return false;S={...S,...d,step:0};$('addr').value=S.addr||'';BUILT='';go(S.addr?3:1);return true}
// waitlist and reserve: stored on this device, and sent to FORM_URL once one is set
async function sendForm(kind,data){const rec={kind,at:new Date().toISOString(),...data};try{const a=JSON.parse(localStorage.getItem('homm.forms')||'[]');a.push(rec);localStorage.setItem('homm.forms',JSON.stringify(a))}catch(e){}
  if(!FORM_URL)return false;try{const r=await fetch(FORM_URL,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(rec)});return r.ok}catch(e){return false}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-wl]');if(!b)return;const k=b.dataset.wl;for(const x of b.parentElement.children)x.classList.toggle('on',x===b);(S.wl||(S.wl={}))[k]=b.dataset.v});
// beds, baths and budget filter on the homes page
const BUDG=[250e3,300e3,350e3,400e3,450e3,500e3,600e3,700e3,800e3,1e6,1.25e6,1.5e6,2e6,3e6,0];
const SZ={ranch:[1.2,1.05],midcentury:[1.1,1.1],craftsman:[.95,1.1],cape:[.9,1],cottage:[.85,.95],log:[.95,1],spanish:[1.1,1.15],medit:[1.1,1.2],farm:[1.05,1.2],prairie:[1.15,1.1],contemp:[1.05,1.2],french:[1.1,1.2],victorian:[.95,1.25],colonial:[1.05,1.2],brutal:[1.05,1.1],intl:[1,1.1]};
function sizeFor(k){return SZ[k]||[1,1.15]}
function estFor(k,adu){const keep={...S,furn:S.furn};const c=SD()[k];if(!c)return null;setStyle(k);S.adu=adu?1:0;S.custom=0;if(adu){S.hw=.8;S.hd=.8}else if(S.type!=='row'){[S.hw,S.hd]=sizeFor(k)}const E=estimate();S=keep;return E}
function fltUI(){const el=$('flt');if(!el)return;if(PICK){el.innerHTML='';return}const row=S.type==='row',f=S.flt||(S.flt={beds:0,b:14});
  el.innerHTML=(row?'':`<div class="seg sm"><button data-kind="home" class="${S.aduView?'':'on'}">Homes</button><button data-kind="adu" class="${S.aduView?'on':''}">Backyard cottages</button></div>`)+
   `<div class="seg sm bd" aria-label="Bedrooms"><span>Beds</span>${[[0,'Any'],[2,'2+'],[3,'3+'],[4,'4+']].map(([v,n])=>`<button data-beds="${v}" class="${f.beds===v?'on':''}">${n}</button>`).join('')}</div>`+
   `<label class="bud"><span>Budget <b>${BUDG[f.b]?'up to '+usdK(BUDG[f.b]):'any'}</b></span><input type="range" id="budR" min="0" max="${BUDG.length-1}" value="${f.b}"></label>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-beds],[data-kind]');if(!b||!b.closest('#flt'))return;if(b.dataset.kind){S.aduView=b.dataset.kind==='adu'?1:0}else S.flt.beds=+b.dataset.beds;picks()});
document.addEventListener('input',e=>{if(e.target.id!=='budR')return;S.flt.b=+e.target.value;clearTimeout(fltUI.t);const lb=e.target.previousElementSibling.querySelector('b');lb.textContent=BUDG[S.flt.b]?'up to '+usdK(BUDG[S.flt.b]):'any';fltUI.t=setTimeout(picks,120)});
// faster mode for phones and older computers: lower resolution, smaller shadows, no post effects, plain textures
function autoLow(){try{return matchMedia('(pointer:coarse)').matches||innerWidth<760||(navigator.deviceMemory&&navigator.deviceMemory<=4)}catch(e){return false}}
function setLowQ(on){S.lowq=on?1:0;RICH=on?0:1;if(!R)return;const pr=on?1:Math.min(devicePixelRatio||1,1.5);QUAL.pr=pr;R.setPixelRatio(pr);if(sunL){sunL.shadow.mapSize.set(on?1024:4096,on?1024:4096);if(sunL.shadow.map){sunL.shadow.map.dispose();sunL.shadow.map=null}}size();for(const C of[TX,MC])for(const k in C)if(/^plank/.test(k))delete C[k];if(HOME)busy(()=>{buildWorld();buildHome();if(mode==='tour')setTour(TOUR.i,1)})}
document.addEventListener('change',e=>{if(e.target.id==='lowQ')setLowQ(e.target.checked)});
// test hook for automated checks
window.HX={shareLinkZ:()=>shareLinkZ(),openSave,get S(){return S},get mode(){return mode},get PL(){return PL},setWhere,set(o){Object.assign(S,o)},estimate,monthly,lotAdd,get HOME(){return HOME},get FD(){return fdata()},get TOUR(){return TOUR},get K(){return {THEMES,VAR,mkFurn,lived,T3}},setTour};
HX.hits=(x,y)=>{setRay(x,y);return ray.intersectObject(HOME.root,true).slice(0,5).map(h=>{let o=h.object,u=[];while(o&&o!==HOME.root){const k=Object.keys(o.userData);if(k.length)u.push(k.join('/'));o=o.parent}return h.distance.toFixed(2)+' vis:'+vis(h.object)+' '+u.join('<')})};
// room names and sizes on the blueprint (layout coordinates, before the house is scaled)
const ROOMS={
 sub:[[0,'Living, kitchen and dining',-5.76,1.5,-8.74,-.24],[0,'Bedroom',1.5,5.76,-4.5,-.24,2.8,-1.5],[0,'Bath',4,5.76,-4.5,-2.3],[0,'Bedroom',1.5,5.76,-8.74,-4.5]],
 sub2:[[0,'Living and kitchen',-5.76,1.5,-8.74,-.24],[0,'Sitting room',2.4,5.76,-5.2,-.24],[0,'Dining',2.4,5.76,-8.74,-5.2],[1,'Bedroom',-5.76,-.5,-4.2,-.24],[1,'Bath',-5.76,-.5,-6,-4.2],[1,'Bedroom',-5.76,-.5,-8.74,-6],[1,'Main bedroom',2.4,5.76,-8.74,-.24]],
 row:[[0,'Living',-1.9,2.78,-5,-.24],[0,'Dining',-1.9,2.78,-8.2,-5],[0,'Kitchen',-2.78,2.78,-11.78,-8.2],[1,'Bedroom',-.7,2.78,-5,-.24],[1,'Bath',-.7,2.78,-7.5,-5],[1,'Bedroom',-.7,2.78,-11.78,-7.5],[2,'Office',-.7,2.78,-5,-.24],[2,'Den',-.7,2.78,-7.5,-5],[2,'Main bedroom',-.7,2.78,-11.78,-7.5]]};
let RTV=null;
function roomTags(){const st=$('st3');if(!st)return;let el=$('rtags');if(!el){el=document.createElement('div');el.id='rtags';el.className='rtags';st.appendChild(el)}
  const L=ROOMS[fkey()];if(mode!=='plan'||!L||!HOME){if(el.innerHTML)el.innerHTML='';RTV=null;return}
  if(!RTV||RTV.k!==fkey()+bpL+HOME.sx+HOME.sz){const ft=m=>Math.round(m*3.281);RTV={k:fkey()+bpL+HOME.sx+HOME.sz,list:L.filter(r=>r[0]===bpL)};el.innerHTML=RTV.list.map(r=>`<span><b>${r[1]}</b>${ft((r[3]-r[2])*HOME.sx)} × ${ft((r[5]-r[4])*HOME.sz)} ft</span>`).join('')}
  const r=R.domElement.getBoundingClientRect(),sr=st.getBoundingClientRect(),v=new T3.Vector3();
  RTV.list.forEach((q,i)=>{const s=el.children[i];if(!s)return;v.set((q[6]!=null?q[6]:(q[2]+q[3])/2)*HOME.sx,HOME.b+q[0]*HOME.F+.1,(q[7]!=null?q[7]:(q[4]+q[5])/2)*HOME.sz).project(cam);s.style.transform=`translate(${(v.x+1)/2*r.width+r.left-sr.left}px,${(1-v.y)/2*r.height+r.top-sr.top}px) translate(-50%,-50%)`})}
