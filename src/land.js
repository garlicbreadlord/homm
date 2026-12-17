// ===== your yard as pieces you can click and swap: trees, shrubs, beds, hedges, fences =====
function landSig(){return[S.style,S.hw,S.hd,S.lw,S.fy,S.by].join('|')}
function landDefault(){const W=HOME.W,D=HOME.D,sx=HOME.sx||1,FY=S.fy==null?-5:S.fy,px=-2*sx,out=[],A=(k,x,z,w,d)=>out.push({k,x,z,w:w||PK[k].w,d:d||PK[k].d,fl:1});
  A('tree',-(W/2+3),-D-3,4.4);A('tree',W/2+3.2,-D-6,3.8);A('pine',-(W/2+3.6),-D-8.5,3.2);
  if(W/2+2.5<(S.lw||20)/2)A('tree',-(W/2)-0.4,4.2+Math.max(-2,FY*.25),3.6);
  for(let x=-W/2+.7;x<=W/2-.6;x+=1.25){if(Math.abs(x-px)<1.2)continue;A('shrub',x,.85,1)}
  A('flowers',px-1.9,2.2,2.2,.8);A('flowers',px+1.9,2.2,2.2,.8);
  return out}
function landList(){if(!S.land||(!S.land.ed&&S.land.sig!==landSig())||!Array.isArray(S.land.list))S.land={sig:landSig(),list:landDefault()};return S.land.list}
const LKINDS=['tree','pine','shrub','hedge','flowers','fence','path','patio','pool'];
let LSEL=-1;
function lList(){return S.custom&&S.type!=='row'?cps():landList()}
function lpEl(){let el=$('lpop');if(el)return el;el=document.createElement('div');el.id='lpop';el.className='pop pp lp';$('pop').parentElement.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const L=lList(),p=L[LSEL];
    if(b.dataset.lx!=null){closeLand();return}
    if(b.dataset.fence){S.fence=b.dataset.fence;closeLand();busy(()=>{buildWorld();buildHome()});return}
    if(!p)return;if(S.land&&!S.custom)S.land.ed=1;
    if(b.dataset.lk){const k=b.dataset.lk;if(k===p.k)return;p.k=k;p.w=PK[k].w;p.d=PK[k].d}
    else if(b.dataset.la==='big'){if(/tree|pine|shrub/.test(p.k))p.w=p.d=Math.min(9,p.w*1.2);else{p.w=Math.min(16,p.w+1)}}
    else if(b.dataset.la==='small'){if(/tree|pine|shrub/.test(p.k))p.w=p.d=Math.max(.6,p.w/1.2);else{p.w=Math.max(1,p.w-1)}}
    else if(b.dataset.la==='turn'){[p.w,p.d]=[p.d,p.w]}
    else if(b.dataset.la==='del'){L.splice(LSEL,1);closeLand();busy(()=>buildHome());return}
    lpFill();busy(()=>buildHome())});
  el.addEventListener('pointerdown',e=>e.stopPropagation());return el}
function lpFill(){const el=lpEl(),p=lList()[LSEL];if(!p)return;const rd=/tree|pine|shrub/.test(p.k);
  el.innerHTML=`<div class="pt"><span>${PK[p.k].n}</span><button data-lx="1" aria-label="Close">×</button></div><div class="pl">Swap it for</div>
   <div class="lk">${LKINDS.map(k=>`<button data-lk="${k}" class="${k===p.k?'on':''}">${pIcon(k)}<span>${PK[k].n}</span></button>`).join('')}</div>
   <div class="row" style="margin-top:12px;gap:6px;flex-wrap:wrap"><button class="btn ghost sm" data-la="big">${rd?'Bigger':'Longer'}</button><button class="btn ghost sm" data-la="small">${rd?'Smaller':'Shorter'}</button>${rd?'':'<button class="btn ghost sm" data-la="turn">Turn</button>'}<button class="btn ghost sm" data-la="del" style="color:#b3261e">Remove</button></div>`}
function openLand(i){closePop();closePart&&closePart();LSEL=i;lpFill();lpEl().classList.add('on')}
function closeLand(){const el=$('lpop');if(el)el.classList.remove('on');LSEL=-1}
function openFence(){closePop();closePart&&closePart();const el=lpEl();LSEL=-1;const cur=S.fence||'picket';
  el.innerHTML=`<div class="pt"><span>Your fence</span><button data-lx="1" aria-label="Close">×</button></div><div class="pl">Style</div><div class="lk">${Object.entries(FENCES).map(([k,n])=>`<button data-fence="${k}" class="${k===cur?'on':''}">${pIcon(k==='none'?'path':'fence')}<span>${n}</span></button>`).join('')}</div>`;el.classList.add('on')}
