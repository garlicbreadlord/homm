// ===== click a part of the house to change it right there =====
let PPR=null,PPT=0;
const PPN={wall:'Walls outside',roof:'Roof',trim:'Trim',door:'Front door and shutters',iw:'Walls and floors inside'};
function partRole(m){const M=HOME&&HOME.M;if(!M||!m)return null;if(m===M.roof)return'roof';if(m===M.wall||m===M.stone)return'wall';if(m===M.trim)return'trim';if(m===M.door)return'door';if(typeof IW!=='undefined'&&m===IW)return'iw';return null}
function ppEl(){let p=$('ppop');if(p)return p;const host=$('pop')&&$('pop').parentElement;if(!host)return null;p=document.createElement('div');p.className='pop pp';p.id='ppop';
  p.innerHTML='<div class="pt"><span id="ppT"></span><button id="ppX" aria-label="Close">×</button></div><div id="ppB"></div><button class="more" id="ppMore" style="margin-top:12px">All options</button>';host.appendChild(p);
  p.addEventListener('click',e=>{const t=e.target;if(t.closest('#ppX')){closePart();return}if(t.closest('#ppMore')){const r=PPR;closePart();openDockTab(r==='iw'?'int':r==='wall'||r==='roof'?'ext':'colors');return}
    const mo=t.closest('[data-more]');if(mo){OPENC[mo.dataset.more]=1;ppFill(PPR);return}
    const b=t.closest('[data-mat],[data-rm],.chip');if(!b||b.classList.contains('pick'))return;if(b.dataset.mat)S.mat=b.dataset.mat;else if(b.dataset.rm)S.rm=b.dataset.rm;else if(b.dataset.k){S[b.dataset.k]=b.dataset.c;if(b.dataset.k==='wallC'){wallSetC(b.dataset.c);ppFill(PPR);return}}else return;ppApply()});
  p.addEventListener('input',e=>{const ck=e.target.dataset.ck;if(!ck)return;S[ck]=e.target.value;if(ck==='wallC'){wallSetC(e.target.value);return}clearTimeout(PPT);PPT=setTimeout(()=>{if(HOME)buildHome();estChip()},140)});
  p.addEventListener('change',e=>{if(e.target.dataset.ck){controls();ppFill(PPR)}const t=e.target.dataset.t;if(t){S[t]=e.target.checked?1:0;ppApply()}});return p}
function ppApply(){controls();if(HOME)buildHome();estChip();ppFill(PPR)}
function ppFill(role){const c=SD()[S.style],r=rec(S.type,S.style),B_=$('ppB');if(!B_)return;if(role==='iw'&&PPW&&HOME){wallFill(B_);return}$('ppT').textContent=PPN[role];let h='';
  if(role==='wall')h='<div class="pl">Material</div><div class="cards" id="ppM"></div><div class="pl">Color</div><div id="ppC1"></div>';
  else if(role==='roof')h='<div class="pl">Material</div><div class="cards" id="ppM"></div><div class="pl">Color</div><div id="ppC1"></div>';
  else if(role==='trim')h='<div class="pl">Color</div><div id="ppC1"></div><div class="pl">Windows</div><div class="tg" id="ppTg"></div>';
  else if(role==='door')h='<div class="pl">Color</div><div id="ppC1"></div>';
  else h='<div class="pl">Wall paint</div><div id="ppC1"></div><div class="pl">Floors</div><div id="ppC2"></div>';
  B_.innerHTML=h;
  if(role==='wall'){$('ppM').innerHTML=$('matCards').innerHTML;colorBox('ppC1','fc',[c.fc,...r[2]],FCOL)}
  if(role==='roof'){$('ppM').innerHTML=$('rmCards').innerHTML;colorBox('ppC1','rc',[c.rc||'#4b4c50'],RCOL)}
  if(role==='trim'){colorBox('ppC1','tc',[c.tc,...r[3]],TCOL);$('ppTg').innerHTML=$('tgBox').innerHTML}
  if(role==='door')colorBox('ppC1','dc',[c.dc,...r[4]],DCOL);
  if(role==='iw'){const T=THEMES[S.ist]||THEMES.mcm;colorBox('ppC1','iw',[T.wall,'#f4efe6','#e9e4da','#dfe6dd','#e6dccb'],IWCOL);colorBox('ppC2','ifl',[T.floor,'#8a5a36','#c49a64','#5a3a24','#d8c3a0'],IFCOL)}}
function openPart(role){const p=ppEl();if(!p)return;closePop();PPR=role;ppFill(role);p.classList.add('on')}
function closePart(){const p=$('ppop');if(p)p.classList.remove('on');PPR=null}
function openDockTab(t){const d=$('dock3');if(d&&!d.classList.contains('on')){const b=document.querySelector('[data-dock="dock3"]');b&&b.click()}setTab(t)}
