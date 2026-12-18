// ===== pages =====
const hash=a=>[...a].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
const SWC={};
function matSwatch(k,hex){const key=k+hex;if(SWC[key])return SWC[key];const t=tex(MATK[k]||k,hex),[c,g]=cnv(128);c.height=96;g.drawImage(t.image,0,0,256,192,0,0,128,96);return SWC[key]=c.toDataURL('image/jpeg',.8)}
function wxPic(k){const key='wx'+k;if(SWC[key])return SWC[key];const [c,g]=cnv(160);c.height=120;const[n,sk,gr]=WX[k];const lg=g.createLinearGradient(0,0,0,120);lg.addColorStop(0,sk);lg.addColorStop(1,'#ffffff');g.fillStyle=lg;g.fillRect(0,0,160,120);
  if(!/rain|snow/.test(k)){g.fillStyle='#ffe9a8';g.beginPath();g.arc(122,30,15,0,7);g.fill()}else{g.fillStyle='#ffffffcc';for(const[x,y,r]of[[50,32,20],[78,26,24],[104,34,18]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}}
  g.fillStyle=k==='snow'?'#ffffff':gr;g.fillRect(0,92,160,28);g.fillStyle='#6b4a2f';g.fillRect(36,58,6,36);
  if(!/winter|snow/.test(k)){g.fillStyle=k==='fall'?'#d9822b':k==='spring'?'#f3c4d4':'#4d7a33';g.beginPath();g.arc(39,52,20,0,7);g.fill()}else{g.strokeStyle='#6b4a2f';g.lineWidth=3;for(const a of[-.7,.7,-.3,.4]){g.beginPath();g.moveTo(39,66);g.lineTo(39+Math.sin(a)*22,44-Math.cos(a)*6);g.stroke()}}
  if(k==='rain'){g.strokeStyle='#5d7386';g.lineWidth=1.5;for(let i=0;i<40;i++){const x=Math.random()*160,y=Math.random()*110;g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y+9);g.stroke()}}
  if(k==='snow'){g.fillStyle='#fff';for(let i=0;i<70;i++){g.beginPath();g.arc(Math.random()*160,Math.random()*110,1.8,0,7);g.fill()}}
  if(k==='fall'){for(let i=0;i<30;i++){g.fillStyle=pick(['#c8531f','#e0a030','#a8401c']);g.fillRect(Math.random()*160,92+Math.random()*26,4,3)}}
  return SWC[key]=c.toDataURL('image/jpeg',.85)}
function themePic(k){const key='th'+k;if(SWC[key])return SWC[key];const T=THEMES[k],[c,g]=cnv(160);c.height=120;g.fillStyle=T.wall;g.fillRect(0,0,160,120);g.fillStyle=T.floor;g.fillRect(0,84,160,36);
  g.fillStyle=T.fabric;g.fillRect(22,58,76,22);g.fillRect(22,46,76,14);g.fillStyle=T.wood;g.fillRect(26,80,4,6);g.fillRect(90,80,4,6);g.fillStyle=T.accent;g.fillRect(108,50,26,30);g.fillStyle=T.wood;g.fillRect(40,90,50,5);
  g.fillStyle=T.shade;g.beginPath();g.arc(128,24,10,PI,0);g.fill();g.fillStyle=T.metal;g.fillRect(127,0,2,16);g.fillStyle=T.pot;g.fillRect(140,70,12,14);g.fillStyle='#4d7a33';g.beginPath();g.arc(146,62,9,0,7);g.fill();return SWC[key]=c.toDataURL('image/jpeg',.85)}
const allC=[...FCOL,...TCOL,...DCOL,...RCOL];const cname=h=>{const f=allC.find(x=>x[1]===h);if(f)return f[0];const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),a=rgb(h);let best=['Custom',1e9];for(const[n,x]of allC){const b=rgb(x),d=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;if(d<best[1])best=[n,d]}return best[0]};
function chipRow(list,key){return list.map(h=>`<button class="chip${S[key]===h?' on':''}" style="background:${h}" data-k="${key}" data-c="${h}" aria-label="${cname(h)}" title="${cname(h)}"></button>`).join('')}
const OPENC={};
function colorBox(id,key,recs,all){const pal=all.map(x=>x[1]),r=[...new Set([...recs,...pal])].slice(0,5),rest=pal.filter(h=>!r.includes(h)),v=S[key],custom=v&&!r.includes(v)&&!pal.includes(v),open=OPENC[id]||rest.includes(v);
  $(id).innerHTML=`<div class="chips sm">${chipRow(r,key)}${custom?`<button class="chip on cust" style="background:${v}" data-k="${key}" data-c="${v}" aria-label="Your color" title="Your color"></button>`:''}<label class="chip pick" title="Pick any color"><input type="color" data-ck="${key}" value="${/^#[0-9a-f]{6}$/i.test(v)?v:'#888888'}" aria-label="Pick any color"></label>${open?chipRow(rest,key):''}</div>${open?'':`<button class="more" data-more="${id}">More colors</button>`}`}
function pitched(c){return S.type==='row'?/pitch|mansard|gable|step/.test(c.roof)||c.turret:c.roof!=='flat'}
function controls(){const D=SD(),c=D[S.style],r=rec(S.type,S.style);
  $('styleCards').innerHTML=Object.entries(D).map(([k,v])=>`<button class="card2${k===S.style?' on':''}" data-style="${k}" title="${v.d}"><img alt="" data-h="${k}"><span>${v.n}</span></button>`).join('');
  for(const im of $('styleCards').querySelectorAll('img'))houseThumb(S.type,im.dataset.h,u=>im.src=u);
  
  $('styleNote').textContent=c.d;
  const ml=[c.mat,...r[0].filter(k=>k!==c.mat),...Object.keys(MATS).filter(k=>k!==c.mat&&!r[0].includes(k))];
  $('matCards').innerHTML=ml.map((k,i)=>`<button class="card2${k===S.mat?' on':''}" data-mat="${k}"><img alt="" src="${matSwatch(k,S.fc)}"><span>${MATS[k]}</span>${i===0?'<span class="tag">Recommended</span>':i<=r[0].length-1+(r[0].includes(c.mat)?0:1)?'<span class="tag">Common</span>':''}</button>`).join('');
  {const T=THEMES[S.ist]||THEMES.mcm;colorBox('iwBox','iw',[T.wall,'#f4efe6','#e9e4da','#dfe6dd','#e6dccb'],IWCOL);colorBox('iflBox','ifl',[T.floor,'#8a5a36','#c49a64','#5a3a24','#d8c3a0'],IFCOL);if(!S.iw)for(const b of $('iwBox').querySelectorAll('.chip'))b.classList.toggle('on',b.dataset.c===T.wall);if(!S.ifl)for(const b of $('iflBox').querySelectorAll('.chip'))b.classList.toggle('on',b.dataset.c===T.floor);colorBox('cabBox','cabC',[T.cab,'#f1efe9','#93a38a','#25344f','#c49a64'],PAL.cab);colorBox('topBox','topC',[T.top,'#eeece6','#b0814f','#2a2a2a','#9c9a95'],TOPCOL);if(!S.cabC)for(const b of $('cabBox').querySelectorAll('.chip'))b.classList.toggle('on',b.dataset.c===T.cab);if(!S.topC)for(const b of $('topBox').querySelectorAll('.chip'))b.classList.toggle('on',b.dataset.c===T.top)}
  colorBox('fc','fc',[c.fc,...r[2]],FCOL);colorBox('tc','tc',[c.tc,...r[3]],TCOL);colorBox('dc','dc',[c.dc,...r[4]],DCOL);
  const pr=pitched(c);$('roofBox').style.display=pr?'':'none';$('rcBox').style.display=pr?'':'none';
  if(pr){const rr=r[1]||[c.rk||'slate'],rl=[...new Set([c.rk||rr[0],...rr,...Object.keys(RMATS)])];$('rmCards').innerHTML=rl.map((k,i)=>`<button class="card2${k===S.rm?' on':''}" data-rm="${k}"><img alt="" src="${matSwatch(k,S.rc)}"><span>${RMATS[k]}</span>${i===0?'<span class="tag">Recommended</span>':''}</button>`).join('');
    colorBox('rc','rc',[c.rc||'#4b4c50'],RCOL)}
  const ft=m=>Math.round(m*3.281),row=S.type==='row',W0=row?6:12,D0=row?12:9,fl=Math.min(c.fl,row?3:2),sq=Math.round(W0*S.hw*D0*S.hd*Math.max(1,c.fl)*10.764/10)*10;
  const rg=(k,lab,mn,mx,st,val,txt)=>`<div class="lr"><label class="dl" for="r-${k}"><span>${lab}</span><b>${txt}</b></label><input type="range" id="r-${k}" data-lot="${k}" min="${mn}" max="${mx}" step="${st}" value="${val}"></div>`;
  const sg=(k,opts)=>`<div class="seg sm" style="margin:2px 0 12px">${opts.map(([v,n])=>`<button data-lotv="${k}" data-v="${v}" class="${S[k]===v?'on':''}">${n}</button>`).join('')}</div>`;
  const gar=!row&&c.garage;
  const chChips=row=>{const k='ch'+S.type,cur=S[k]||(row?3.4:2.85);return `<div class="dl" style="margin-top:8px"><span>Ceilings</span></div><div class="seg sm chs" style="margin:2px 0 4px">${(row?[[3.05,'10 ft'],[3.4,'11 ft'],[3.66,'12 ft'],[4.27,'14 ft'],[4.88,'16 ft']]:[[2.44,'8 ft'],[2.85,'9 ft'],[3.05,'10 ft'],[3.66,'12 ft'],[4.27,'14 ft']]).map(([v,n])=>`<button data-chv="${v}" class="${Math.abs(cur-v)<.08?'on':''}">${n}</button>`).join('')}</div>`};
  $('lotBox').innerHTML=`<p class="dl" style="margin-top:2px">About ${sq.toLocaleString()} sq ft of living space</p>`+rg('hw','House width',.8,1.25,.05,S.hw,ft(W0*S.hw)+' ft')+rg('hd','House depth',.8,1.25,.05,S.hd,ft(D0*S.hd)+' ft')+
   chChips(row)+rg('ch'+S.type,'Ceiling height',row?2.7:2.4,row?4.9:4.3,.05,S['ch'+S.type]||(row?3.4:2.85),ft(S['ch'+S.type]||(row?3.4:2.85))+' ft')+(row?'':rg('lw','Lot width',16,40,1,S.lw,ft(S.lw)+' ft')+rg('fy','Front yard',-6,6,.5,S.fy,ft(12+S.fy)+' ft')+rg('by','Backyard',4,30,1,S.by,ft(S.by)+' ft')+`<span class="dl">Driveway${gar?' (on the garage side)':''}</span>`+(gar?'':sg('dw',[['left','Left'],['right','Right'],['none','None']]))+`<span class="dl">Driveway surface</span>`+sg('ds',[['concrete','Concrete'],['asphalt','Asphalt'],['pavers','Pavers']]));
  {const Y=yd(),ok=k=>S.type==='row'?!/tub|porch/.test(k):(k!=='porch'||c.porch);$('yardBox').innerHTML=YOPT.filter(([k])=>ok(k)).map(([k,n,d])=>`<button data-yd="${k}" class="${Y[k]?'on':''}">${n}<small>${d}</small></button>`).join('')}
  const shOK=/grid|lintel|case|arch|rect/.test(c.win);
  $('tgBox').innerHTML=`<label><input type="checkbox" data-t="gr"${S.gr?' checked':''}> Window grilles</label>`+(shOK?`<label><input type="checkbox" data-t="sh"${S.sh?' checked':''}> Shutters</label>`:'');
  $('styleCards').insertAdjacentHTML('afterbegin','');}
let tab3='style';function setTab(t){tab3=t;if(window.clipUI)clipUI();for(const b of $('tabs3').children)b.classList.toggle('on',b.dataset.tab===t);for(const q of document.querySelectorAll('#dock3 .pane'))q.classList.toggle('on',q.dataset.pane===t)}
function setStyle(k){const c=SD()[k],r=rec(S.type,k);Object.assign(S,{style:k,mat:c.mat,fc:c.fc,tc:c.tc,dc:c.dc,rc:c.rc||'#4b4c50',rm:c.rk||(r[1]&&r[1][0])||'slate',gr:1,sh:c.shut?1:0})}
function closeMenus(){for(const m of document.querySelectorAll('.menu.on'))m.classList.remove('on')}
function lvlBtns(){const n=HOME?HOME.NL:1;$('lvl').innerHTML=['Floor 1','Floor 2','Floor 3'].slice(0,n).map((t,i)=>`<button data-l="${i}"${i===0?' class="on"':''}>${t}</button>`).join('')+'<button data-l="out">Outside</button>';$('lvl').style.display='';bp2dBtn()}
function stairCards(){const el=$('stairBox');if(!el)return;const o=[['straight','Straight','Classic flight along the wall'],['float','Floating','Open treads, no risers'],['spiral','Spiral','Compact, winds around a pole']];el.innerHTML=o.map(([k,n,dd])=>`<button class="card2${(S.stair||'straight')===k?' on':''}" data-stair="${k}"><span>${n}</span><small style="display:block;font-size:12px;opacity:.7;margin-top:2px">${dd}</small></button>`).join('')+'<p class="note" style="grid-column:1/-1;margin:4px 0 0">Want an elevator? Open Shop, then Stairs and lifts.</p>'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-stair]');if(!b)return;S.stair=b.dataset.stair;stairCards();if(HOME)busy(()=>buildHome())});
function interiorCards(){stairCards();$('istCards').innerHTML=Object.entries(THEMES).map(([k,v])=>`<button class="card2${k===S.ist?' on':''}" data-ist="${k}"><img alt="" src="${themePic(k)}"><span>${v.n}</span></button>`).join('')}
function wxCards(){$('mwx').innerHTML=Object.entries(WX).map(([k,v])=>`<button class="wxo${k===S.wx?' on':''}" data-wx="${k}"><img alt="" src="${wxPic(k)}">${v[0]}</button>`).join('');}
function timeLbl(){const h=S.sun;if($('timeBtn'))$('timeBtn').textContent=(Math.floor(h)%12||12)+':'+String(Math.round(h%1*60)).padStart(2,'0')+(h<12?' AM':' PM')+' ▾'}
// ===== build estimate: regional cost per sq ft (2026-27 RSMeans-based state ranges; NYC from RLB Q2 2026), adjusted for materials and style =====
const SQFT={HI:[280,380],CA:[250,360],NY:[225,325],AK:[220,310],MA:[215,295],NJ:[210,290],WA:[200,285],CT:[195,275],IL:[185,260],MD:[180,250],OR:[175,245],CO:[170,240],MN:[165,235],NV:[165,230],PA:[165,230],AZ:[160,225],VA:[160,225],OH:[155,220],WI:[155,215],MI:[155,215],FL:[155,215],UT:[155,215],GA:[150,210],IN:[145,205],NC:[145,205],TX:[145,200],MT:[145,200],NM:[140,195],KS:[140,195],ID:[140,195],IA:[140,195],TN:[140,195],MO:[140,190],NE:[135,190],WY:[135,190],SD:[135,185],ND:[135,185],OK:[135,185],AR:[125,180],KY:[130,180],WV:[130,180],LA:[130,180],AL:[125,175],SC:[130,180],MS:[100,150],ME:[165,230],NH:[170,240],VT:[165,230],RI:[190,265],DE:[165,230],DC:[230,330]};
const STN={alabama:'AL',alaska:'AK',arizona:'AZ',arkansas:'AR',california:'CA',colorado:'CO',connecticut:'CT',delaware:'DE',florida:'FL',georgia:'GA',hawaii:'HI',idaho:'ID',illinois:'IL',indiana:'IN',iowa:'IA',kansas:'KS',kentucky:'KY',louisiana:'LA',maine:'ME',maryland:'MD',massachusetts:'MA',michigan:'MI',minnesota:'MN',mississippi:'MS',missouri:'MO',montana:'MT',nebraska:'NE',nevada:'NV','new hampshire':'NH','new jersey':'NJ','new mexico':'NM','new york':'NY','north carolina':'NC','north dakota':'ND',ohio:'OH',oklahoma:'OK',oregon:'OR',pennsylvania:'PA','rhode island':'RI','south carolina':'SC','south dakota':'SD',tennessee:'TN',texas:'TX',utah:'UT',vermont:'VT',virginia:'VA',washington:'WA','west virginia':'WV',wisconsin:'WI',wyoming:'WY'};
function region(a){a=a||'';const lo=a.toLowerCase();
  if(/\b(brooklyn|manhattan|queens|bronx|staten island|new york,? ny|nyc)\b/.test(lo)||/\b(10\d{3}|11[0-4]\d{2})\b/.test(a))return{st:'NY',nyc:1,name:'New York City',r:[365,730]};
  const m=a.toUpperCase().match(/,\s*([A-Z]{2})\b(?:\s+\d{5})?\s*$/)||a.toUpperCase().match(/\b([A-Z]{2})\s+\d{5}\b/);let st=m&&SQFT[m[1]]?m[1]:null;
  if(!st)for(const n in STN)if(lo.includes(n)){st=STN[n];break}
  return st?{st,name:Object.keys(STN).find(k=>STN[k]===st)?.replace(/\b\w/g,c=>c.toUpperCase())||st,r:SQFT[st]}:{st:null,name:'the US average',r:[155,220]}}
function estimate(){const D=SD()[S.style]||{},row=S.type==='row',R0=region(S.addr),W0=row?6:12,D0=row?12:9,fl0=Math.max(1,Math.min(D.fl||2,row?3:2));let fl=fl0,sq=Math.round(W0*S.hw*D0*S.hd*fl*10.764/10)*10;if(S.custom&&!row){const t=custStats();sq=t.sq;fl=t.fl}
  const matK={brick:1.08,stone:1.14,limestone:1.16,rough:1.14,field:1.12,stucco:1.03,concrete:1.1,wood:1,vinyl:.96,board:1.01,shingle:1.03,log:1.1,panel:1.02,metalc:1.05}[S.mat]||1,roofK={slate:1.04,tile:1.03,metal:1.02,shake:1.02}[S.rm]||1,
   ornK=/queen|gothic|victorian|empire|deco|fairy|roman|cottage|tudor|french|spanish/.test(S.style)?1.07:1,chK=1+Math.max(0,((S['ch'+S.type]||(row?3.4:2.85))-(row?3.4:2.85)))*.08;
  const mid=(R0.r[0]+R0.r[1])/2,psf=Math.round(mid*matK*roofK*ornK*chK),site=Math.round(sq*psf),fact=Math.round(site*.84),
   design=Math.round(fact*.07),permit=Math.round(fact*(R0.nyc?.045:.025)),siteW=(row?(R0.nyc?95000:60000):Math.round(22000+(S.dw!=='none'?9000:0)+(S.lw||20)*900)*(S.adu?.6:1))+lotAdd(),deliv=R0.nyc?32000:14000,
   furn=fdata().filter(Boolean).reduce((s,o)=>s+(PRICE[o.k]||0),0),addon=addonCost(sq),sub=fact+design+permit+siteW+deliv+addon,cont=Math.round(sub*.06),total=sub+cont,dep=Math.max(5000,Math.round(total*.01/500)*500);
  return{R0,sq,psf,site,fact,design,permit,siteW,deliv,addon,furn,cont,total,dep,fl}}
const usd=n=>'$'+Math.round(n).toLocaleString();
function summary(){const nm=(l,c)=>(l.find(x=>x[1]===c)||[cname(c)])[0],E=estimate();
  const rows=[['Address',fmtAddr(S.addr)||'Not entered'],['Home',(S.custom&&S.type!=='row'?'Your own design':(S.type==='row'?'Row house, ':S.adu?'Backyard cottage, ':'Detached house, ')+SD()[S.style].n)+', '+(S.custom&&S.type!=='row'?custBB():bedBath(S.type,S.style,S.adu)).join(' bed, ').replace(/$/,' bath')+', '+E.fl+(E.fl>1?' floors':' floor')+', about '+E.sq.toLocaleString()+' sq ft'],['Outside',(nm(FCOL,S.fc).toLowerCase()===MATS[S.mat].toLowerCase()?MATS[S.mat]:nm(FCOL,S.fc)+' '+MATS[S.mat].toLowerCase())+', '+nm(TCOL,S.tc).toLowerCase()+' trim, '+nm(DCOL,S.dc).toLowerCase()+' door'],['Inside',THEMES[S.ist].n+', '+fdata().filter(Boolean).length+' pieces of furniture'],
   ['Typical site-built cost',usd(E.site)+'  ('+usd(E.psf)+' per sq ft in '+E.R0.name+')'],['HŌMM factory-built home',usd(E.fact)],['Design and engineering',usd(E.design)],['Permits and fees',usd(E.permit)],['Foundation, utilities and site work',usd(E.siteW)],['Delivery and crane',usd(E.deliv)],...(E.addon?[['Add-ons you picked',usd(E.addon)]]:[]),['Contingency (6%)',usd(E.cont)],['Estimated total',usd(E.total)],['Refundable deposit to reserve',usd(E.dep)],['Optional: furnish it like the 3D view',usd(E.furn)]];
  $('sum').innerHTML=rows.map(()=>'<div><span></span><span></span></div>').join('');[...$('sum').children].forEach((d,i)=>{d.firstChild.textContent=rows[i][0];d.lastChild.textContent=rows[i][1];if(/total|deposit/i.test(rows[i][0]))d.classList.add('tot');if(String(rows[i][1]).length>16||rows[i][0].length>40)d.classList.add('w')});
  $('saveNote').textContent='You save about '+usd(E.site-E.fact)+' against building the same home on site. Land is not included.';$('resBtn').textContent='Reserve with a '+usd(E.dep)+' refundable deposit';payUI();lotUI();addonUI();cmpUI()}
function estChip(){const c=$('estChip');if(c&&S.addr){if(S.custom&&S.type!=='row'&&!custStats().sq){c.textContent='Add rooms to see your price';const q=$('estP');if(q)q.textContent='Add rooms to see a price';return}const E=estimate();const M=monthly(E.total);c.textContent='About '+usd(E.total)+' all in, or '+usd(M.m)+' a month';const q=$('estP');if(q)q.innerHTML=usdK(E.total)+'<i> · '+usd(M.m)+'/mo</i>'}}
function usdK(v){return v>=1e6?'$'+(v/1e6).toFixed(2).replace(/0$/,'')+'M':'$'+Math.round(v/1000)+'k'}
function seg(id,v,attr){for(const b of $(id).children)b.classList.toggle('on',b.dataset[attr]===v)}
let BUILT='';
function guessType(a){a=' '+a.toLowerCase()+' ';
  if(/\b(new york|nyc|brooklyn|manhattan|queens|bronx|staten island|jersey city|hoboken|weehawken|union city|newark|philadelphia|philly|boston|cambridge|somerville|baltimore|washington,? ?dc|d\.c\.|pittsburgh|richmond|st\.? louis|new orleans|savannah|charleston|providence|albany|troy|wilmington|camden|trenton|san francisco|chicago|apt|apartment|unit|#)\b/.test(a)||/\b(10\d{3}|11[0-4]\d{2}|0703\d|07302|191\d{2}|021\d{2}|212\d{2}|200\d{2}|941\d{2}|606\d{2})\b/.test(a))return'row';return'sub'}
let PICK=null;
function variants(t,k){const c=(t==='row'?RS:SS)[k],r=rec(t,k),U=a=>[...new Set(a.filter(Boolean))];
  const mats=U([c.mat,...r[0]]),fcs=U([c.fc,...r[2]]),tcs=U([c.tc,...r[3],'#f4f2ec','#e9dfc5','#1a1a1a']),dcs=U([c.dc,...r[4],'#9c2a22','#2b4a6f','#24382c','#8a5a33']),rms=U([c.rk||(r[1]&&r[1][0])||'slate',...(r[1]||[])]),rcs=U([c.rc||'#4b4c50','#3a3a3a','#5a4632','#6f7d63']);
  const base={mat:c.mat,fc:c.fc,tc:c.tc,dc:c.dc,rm:rms[0],rc:rcs[0],sh:c.shut?1:0,gr:1},out=[{n:'The classic',...base}],seen=new Set([JSON.stringify(base)]);
  for(let i=1;out.length<10&&i<80;i++){const v={mat:mats[(i*3+(i>>2))%mats.length],fc:fcs[(i*7+(i>>1))%fcs.length],tc:tcs[(i*5+(i>>3))%tcs.length],dc:dcs[(i*3+1)%dcs.length],rm:rms[i%rms.length],rc:rcs[(i*2+(i>>2))%rcs.length],sh:c.shut?(i%3?1:0):0,gr:i%4?1:0};
    if(v.fc===v.tc&&v.mat!=='concrete'&&v.mat!=='stucco')continue;const key=JSON.stringify(v);if(seen.has(key))continue;seen.add(key);out.push({n:cname(v.fc)+' '+MATS[v.mat].toLowerCase()+', '+cname(v.dc).toLowerCase()+' door',...v})}
  return out}
function picks(){if(window.THREE)init3d();const row=S.type==='row',a=S.addr||'Your lot';
  if(PICK&&!SD()[PICK])PICK=null;
  if(PICK){if($('flt'))$('flt').innerHTML='';if($('fltNote'))$('fltNote').innerHTML='';if($('lotCard'))$('lotCard').style.display='none';const c=SD()[PICK],V=variants(S.type,PICK);$('fitNote').innerHTML='';$('fitNote').append(c.d+' Here are '+V.length+' ways to build it. Every one is still fully customizable.');
    $('swapType').textContent='← All styles';
    $('picks').innerHTML=V.map((v,i)=>`<button class="pick" data-var="${i}"><img alt=""><span>${i?v.n:'The classic'}</span><small>${i?'A '+c.n.toLowerCase()+' in new colors.':'The way it usually looks.'}</small></button>`).join('');
    [...$('picks').children].forEach((b,i)=>{const im=b.querySelector('img'),{n,...o}=V[i];houseSketch(S.type,PICK,u=>im.src=u,o,watercolor)});$('picksH').textContent=c.n+'.';return}
  const fa=fmtAddr(S.addr);$('picksH').textContent=fa?'Homes for '+fa.split(',')[0]+'.':'Homes for your lot.';
  $('fitNote').textContent=(fa?fa+'. ':'')+lotLine()+' Prices are all-in estimates for your area.';lotCard();
  $('swapType').textContent=row?'Not right? Show standalone homes instead':'Not right? Show city row houses instead';
  const adu=!row&&S.aduView,f=S.flt||(S.flt={beds:0,b:14}),cap=BUDG[f.b]||0;fltUI();
  if(adu)$('picksH').textContent=fa?'Backyard cottages for '+fa.split(',')[0]+'.':'Backyard cottages.';
  if(adu)$('fitNote').textContent=(fa?fa+'. ':'')+'A small one-floor home for your backyard: a place for family, guests, an office, or rental income. Check your town allows one.';
  const L=Object.entries(SD()).filter(([k])=>!adu||ADU_ST.includes(k)).map(([k,v])=>{const E=estFor(k,adu),bb=bedBath(S.type,k,adu);return{k,v,E,bb,M:monthly(E.total)}}),ok=L.filter(o=>o.bb[0]>=f.beds&&(!cap||o.E.total<=cap)),hid=L.length-ok.length;
  $('picks').innerHTML=(row||adu?'':`<button class="pick dyo" data-dyo="1"><div class="dyoi">${dyoArt()}</div><span>Design your own</span><small>Snap rooms, wings, a garage and a porch together on your lot. Add as many bedrooms as you like.</small></button>`)+ok.map(({k,v,E,bb,M})=>`<button class="pick" data-pick="${k}"><img alt=""><span>${v.n}</span><b class="meta">${bb[0]} bed · ${bb[1]} bath<br>${E.sq.toLocaleString()} sq ft<br><i>${usdK(E.total)} · ${usd(M.m)}/mo</i></b><small>${v.d}</small></button>`).join('');
  $('fltNote').innerHTML=(ok.length?`Showing ${ok.length} of ${L.length} ${adu?'cottages':'homes'}. Prices include site work and permits for your area. `:'')+(hid?(ok.length?`${hid} more ${hid>1?'homes don\'t':'home doesn\'t'} match your bedrooms or budget. `:`No ready-made home matches yet. `)+(row||adu?'':'Design your own lets you add rooms and size it to your budget.'):'');
  for(const b of $('picks').querySelectorAll('[data-pick]')){const im=b.querySelector('img');houseSketch(S.type,b.dataset.pick,u=>im.src=u,null,lineArtHD)}}
function studioUI(){if(S.step!==3)return;const plan=mode==='plan',w=OVER?'over':plan?'plan':S.where;seg('where',w,'w');const n=HOME?HOME.NL:1;$('lvl').style.display=!OVER&&(S.where==='in'||plan)?'':'none';$('st3').classList.toggle('planm',plan);
  $('shopBtn').style.display=S.where==='in'||plan?'':'none';$('move').style.display=plan?'none':'';seg('move',mode==='walk'||mode==='fly'?mode:'tour','m');
  $('stTitle').textContent=S.custom&&S.type!=='row'?'Your own design.':'Your '+SD()[S.style].n+(S.adu?' cottage':'')+'.';$('sttN').textContent=S.custom&&S.type!=='row'?'Your own design':SD()[S.style].n;$('sttA').textContent=(fmtAddr(S.addr)||'').split(',').slice(0,2).join(',');$('dyoBtn').style.display=S.custom&&S.type!=='row'?'':'none';$('dyoBtn').classList.toggle('on',!!BLD);$('st3').classList.toggle('bldon',!!BLD);estChip()}
window.studioUI=studioUI;
function setWhere(w){if(!R||!HOME)return;closePop();if(HAND)cancelHand();if(w==='over'){ovEnter();return}ovExit();
  if(w==='plan'){bpL=S.where==='in'&&mode==='tour'&&TOUR.list[TOUR.i]?TOUR.list[TOUR.i][6]||0:S.where==='in'?curL():0;S.where='in';mode='plan';applyMode();studioUI();return}
  S.where=w;mode='tour';HOME.dt=w==='in'?1:0;setTour(0,1);applyMode();if(w==='in')lvlBtns();studioUI()}
function insideHouse(){const c=cam.position;if(HOME&&HOME.cviews)return cps().some(q=>{if(!BLDGK(q.k))return false;const o=bx(q);return c.x>o.x0&&c.x<o.x1&&c.z>o.z0&&c.z<o.z1&&c.y>HOME.b-.5});return HOME&&Math.abs(c.x)<HOME.W/2&&c.z<-.1&&c.z>-HOME.D&&c.y>HOME.b-.5}
function go(n){
  if(!SD()[S.style])setStyle(S.type==='row'?'brown':(SS.trad?'trad':Object.keys(SS)[0]));
  if(n>6)n=3;if(n>=2&&n<=4&&!S.addr)n=1;S.step=n;closePop();closeMenus();
  ids.forEach((id,i)=>$(id).classList.toggle('on',i===n));
  $('nav').innerHTML=steps.slice(1).map((s,i)=>`<button data-go="${i+1}" class="${n===i+1?'on':''}"${i>0&&!S.addr?' disabled':''}>${s}</button>`).join('')+`<button data-go="6" class="hib${n===6?' on':''}">How it's built</button>`;
  if(n===2){PICK=null;picks()}
  if(n===3){controls();interiorCards();wxCards();lt();$('dock3').classList.remove('on');
    if(init3d()){const key=S.type+'|'+S.style+(S.custom&&S.type!=='row'?'|c':''),needW=!HOME||!BUILT||BUILT.split('|')[0]!==S.type||BUILT.endsWith('|c')!==!!(S.custom&&S.type!=='row'),needH=needW||BUILT!==key;
      loadRun($('st3'),[['Setting up the view',()=>mount('v3')],needW&&['Laying out the street',()=>buildWorld()],needH&&['Building your home',()=>buildHome()],
        ['Turning on the lights',()=>{BUILT=key;if(S.where!=='in')S.where='out';mode='tour';HOME.dt=S.where==='in'?1:0;setTour(0,1);applyMode();lvlBtns();setSun();studioUI();try{R.compile(W3,cam)}catch(e){}if(S.autoMax){S.autoMax=0;toggleMax(true)}if(S.bldGo||(S.custom&&S.type!=='row'&&!custStats().sq)){S.bldGo=0;setBld(1)}else if(S.where!=='in')ovEnter()}]].filter(Boolean))}}
  if(n!==3){if($('shop'))$('shop').classList.remove('on');if(HAND)cancelHand();if(MAXED)toggleMax(false)}
  if(n===4)summary();
  scrollTo({top:0});
}
function start(d){{const L=readLink();if(L){d={...L,step:L.addr?3:1};try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){}}}if(S.lowq==null&&(!d||d.lowq==null)){S.lowq=autoLow()?1:0}if(d&&d.lowq!=null)S.lowq=d.lowq;RICH=S.lowq?0:1;if(d&&d.v!==9)Object.assign(d,{lw:20,fy:-5,by:8,hd:1.15,v:9});
  if(d&&d.type&&(d.type==='row'?RS:SS)[d.style])S={...S,...d};
  $('heroStreet').innerHTML=scene({style:'brown',facade:O,trim:Wh},1200,null);
  $('addr').value=S.addr;$('nm').value=S.nm;$('em').value=S.em;
  document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(+g.dataset.go)}});
  const rebuild=()=>{controls();estChip();if(HOME)busy(()=>buildHome())};
  document.querySelector('#dock3').addEventListener('click',e=>{const t=e.target.closest('[data-style],[data-mat],[data-rm],.chip');if(!t||t.classList.contains('pick'))return;
    if(t.dataset.style){setStyle(t.dataset.style);rebuild()}else if(t.dataset.mat){S.mat=t.dataset.mat;rebuild()}else if(t.dataset.rm){S.rm=t.dataset.rm;rebuild()}else if(t.dataset.k){S[t.dataset.k]=t.dataset.c;rebuild()}});
  document.querySelector('#dock3').addEventListener('change',e=>{if(e.target.dataset.ck){controls();return}const t=e.target.dataset.t;if(t){S[t]=e.target.checked?1:0;rebuild()}const l=e.target.dataset.lot;if(l){S[l]=+e.target.value;controls();if(R){buildWorld();buildHome();if(mode==='tour')setTour(TOUR.i,1)}}});
  let CT=0;document.querySelector('#dock3').addEventListener('input',e=>{const ck=e.target.dataset.ck;if(ck){S[ck]=e.target.value;clearTimeout(CT);CT=setTimeout(()=>{if(HOME)buildHome();estChip()},140);return}const l=e.target.dataset.lot;if(l){const b=e.target.previousElementSibling.querySelector('b');const v=+e.target.value,row=S.type==='row',ft=m=>Math.round(m*3.281);b.textContent=ft(l==='hw'?(row?6:12)*v:l==='hd'?(row?12:9)*v:l==='fy'?12+v:v)+' ft'}});
  document.querySelector('#dock3').addEventListener('click',e=>{const y=e.target.closest('[data-yd]');if(!y)return;const Y=yd(),k=y.dataset.yd;Y[k]=Y[k]?0:1;$('yardNote').textContent='';if(k==='pool'&&Y.pool&&S.type!=='row'&&(S.by==null?8:S.by)<18){S.by=18;$('yardNote').textContent='A pool needs room, so the backyard grew to 59 ft. You can change it under Size.'}controls();if(R){buildWorld();buildHome();if(mode==='tour')setTour(TOUR.i,1)}});
  document.querySelector('#dock3').addEventListener('click',e=>{const c=e.target.closest('[data-chv]');if(!c)return;S['ch'+S.type]=+c.dataset.chv;controls();estChip();if(R){buildWorld();buildHome();if(mode==='tour')setTour(TOUR.i,1)}});
  document.querySelector('#dock3').addEventListener('click',e=>{const b=e.target.closest('[data-lotv]');if(!b)return;S[b.dataset.lotv]=b.dataset.v;controls();if(R){buildWorld();buildHome()}});
  {const dk=$('dock3'),dh=dk.querySelector('.dh');let st=null;dh.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=dk.getBoundingClientRect(),pr=dk.parentElement.getBoundingClientRect();st={x:e.clientX,y:e.clientY,l:r.left-pr.left,t:r.top-pr.top,h:r.height};dh.setPointerCapture(e.pointerId)});
   dh.addEventListener('pointermove',e=>{if(!st)return;const pr=dk.parentElement.getBoundingClientRect();const l=Math.max(0,Math.min(pr.width-dk.offsetWidth,st.l+e.clientX-st.x)),t=Math.max(0,Math.min(pr.height-80,st.t+e.clientY-st.y));Object.assign(dk.style,{left:l+'px',top:t+'px',right:'auto',bottom:'auto',height:Math.min(st.h,pr.height-t-12)+'px'})});
   dh.addEventListener('pointerup',()=>st=null)}
  $('reset').onclick=()=>{setStyle(S.style);rebuild()};
  $('mwx').onclick=e=>{const b=e.target.closest('[data-wx]');if(!b)return;S.wx=b.dataset.wx;wxCards();setWx()};
  $('tabs3').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab)};
  document.addEventListener('click',e=>{const d=e.target.closest('[data-dock]');if(d){const k=$(d.dataset.dock);k.classList.toggle('on');return}
    const m=e.target.closest('[data-menu]');if(m){const el=$(m.dataset.menu),was=el.classList.contains('on');closeMenus();if(!was)el.classList.add('on');return}
    if(!e.target.closest('.menu'))closeMenus();
    const mo=e.target.closest('[data-more]');if(mo){OPENC[mo.dataset.more]=1;controls()}});
  $('istCards').onclick=e=>{const b=e.target.closest('[data-ist]');if(!b)return;S.ist=b.dataset.ist;S.iw=S.ifl=S.cabC=S.topC=null;controls();interiorCards();closePop();if(HOME){buildHome();lvlBtns();if(S.where!=='in'){setWhere('in')}else applyMode()}};
  $('shopBtn').onclick=()=>{if(R)openShop()};
  const lt=()=>{$('lampOn').checked=!!S.lampOn;$('warm').value=S.warm;$('bright').value=S.bright;$('sun').value=S.sun;if(R)updLights();else $('warmL').textContent=S.warm+' K'};
  window.lt=lt;
  $('lampOn').onchange=e=>{S.lampOn=e.target.checked?1:0;updLights()};$('warm').oninput=e=>{S.warm=+e.target.value;updLights()};$('bright').oninput=e=>{S.bright=+e.target.value;updLights()};
  $('home').onclick=()=>go(0);
  addrUI();
  $('addrForm').onsubmit=async e=>{e.preventDefault();if(ASUG.length){pickAddr(ASUG[Math.max(0,AI)]);return}const raw=$('addr').value.trim();if(raw&&!NOLOOK){await suggest(raw);if(ASUG.length){pickAddr(ASUG[0]);return}}if(!raw){$('addr').focus();return}
    const btn=$('addrForm').querySelector('button');btn.disabled=true;btn.textContent='Looking up your address…';let A=null;try{A=await aiLookup(raw)}finally{btn.disabled=false;btn.textContent='Show me homes'}
    S.addr=A&&A.formatted?A.formatted:nycFill(raw);S.lot=A&&A.lot&&A.lot.front?A.lot:null;S.aiKind=A?A.kind:'';let t=S.lot?typeForLot(S.lot):A&&A.kind?(/row|semi/.test(A.kind)?'row':/detached/.test(A.kind)?'sub':guessType(S.addr)):guessType(S.addr);if(S.lot)fitLot(S.lot);if(t!==S.type){S.type=t;setStyle(t==='row'?'brown':(SS.trad?'trad':Object.keys(SS)[0]))}go(2);return;if(t!==S.type){S.type=t;setStyle(t==='row'?'brown':(SS.trad?'trad':Object.keys(SS)[0]))}go(2)};
  $('sun').oninput=e=>{S.sun=+e.target.value;setSun();timeLbl()};
  $('where').onclick=e=>{const b=e.target.closest('[data-w]');if(b)setWhere(b.dataset.w)};
  $('move').onclick=e=>{const b=e.target.closest('[data-m]');if(!b||!R||!HOME)return;closePop();if(OVER&&b.dataset.m!=='tour'){ovExit();S.where='out'}else if(OVER){setWhere('out');return}const m=b.dataset.m;if(m===mode)return;const c=cam.position;
    if(m==='tour'){S.where=camIn()?'in':'out';mode='tour';setTour(0,1);applyMode();studioUI();return}
    if(m==='fly'){Object.assign(FLY,{x:c.x,y:c.y,z:c.z,yaw:cam.rotation.y,pitch:cam.rotation.x});mode='fly';applyMode();studioUI();return}
    if(camIn()){const L=Math.max(0,Math.min(HOME.NL-1,Math.floor((c.y-HOME.b+.3)/HOME.F)));Object.assign(PL,{x:c.x,z:c.z,feet:HOME.b+L*HOME.F,yaw:cam.rotation.y,pitch:0});S.where='in'}
    else if(c.y<3)Object.assign(PL,{x:c.x,z:c.z,feet:groundAt(c.x,c.z,c.y-1),yaw:cam.rotation.y,pitch:0});else startStreet();
    mode='walk';applyMode();studioUI()};
  $('lvl').onclick=e=>{const b=e.target.closest('button');if(!b||!R)return;if(b.dataset.l==='out'){setWhere('out');return}const L=+b.dataset.l;if(mode==='plan'){bpL=L;applyMode()}else if(mode==='tour'){const i=TOUR.list.findIndex(v=>v[6]===L);if(i>=0)setTour(i)}else{startInside(L)}setLvl(L)};
  $('picks').onclick=e=>{const v=e.target.closest('[data-var]');if(e.target.closest('[data-dyo]')){goFS();S.custom=1;S.adu=0;if(!SS[S.style])setStyle('midcentury');S.where='out';S.bldGo=1;go(3);return}if(v&&PICK){goFS();S.custom=0;const {n,...o}=variants(S.type,PICK)[+v.dataset.var];setStyle(PICK);Object.assign(S,o);const ad=S.type!=='row'&&S.aduView?1:0;if(ad){S.hw=.8;S.hd=.8}else if(S.type!=='row'){[S.hw,S.hd]=sizeFor(PICK)}S.adu=ad;S.where='out';go(3);return}const b=e.target.closest('[data-pick]');if(!b)return;PICK=b.dataset.pick;picks();scrollTo({top:0})};
  $('swapType').onclick=()=>{if(PICK){PICK=null;picks();return}S.type=S.type==='row'?'sub':'row';setStyle(S.type==='row'?'brown':(SS.trad?'trad':Object.keys(SS)[0]));picks()};
  for(const f of['nm','em'])$(f).oninput=e=>S[f]=e.target.value;
  $('resForm').onsubmit=async e=>{e.preventDefault();const E=estimate();const sent=await sendForm('reserve',{name:S.nm,email:S.em,addr:S.addr,style:S.style,adu:S.adu||0,total:Math.round(E.total),link:shareLink()});$('ok').textContent="You're on the list. Next we book a site survey and send your final quote."+(sent?'':' (Prototype: saved on this device only, nothing was sent.)');$('ok').style.display='block'};
  $('wlForm').onsubmit=async e=>{e.preventDefault();const w=S.wl||{};const sent=await sendForm('waitlist',{name:$('wnm').value,email:$('wem').value,where:$('wwh').value,question:$('wq').value,...w});$('wlOk').textContent="You're on the waitlist. We'll be in touch when we build near you."+(sent?'':' (Prototype: saved on this device only, nothing was sent.)');$('wlOk').style.display='block'};
  if(loadLocal())$('heroSaved').style.display='';$('lowQ').checked=!!S.lowq;
  document.addEventListener('click',e=>{const a=e.target.closest('[data-ask]');if(!a)return;go(5);const w=$('wwh');if(w&&!w.value&&S.addr)w.value=S.addr;const q=$('wq');if(q){if(!q.value&&S.addr)q.value='About my '+(S.custom?'own design':(SD()[S.style]||{}).n||'home')+' at '+S.addr+': ';setTimeout(()=>{q.focus();q.setSelectionRange(q.value.length,q.value.length)},400)}});
for(const g of document.querySelectorAll('.grid2.clip'))new MutationObserver(()=>clipUI()).observe(g,{childList:true});
function clipUI(){for(const g of document.querySelectorAll('.grid2.clip')){let b=g.nextElementSibling;if(!b||!b.classList.contains('clipm')){b=document.createElement('button');b.type='button';b.className='clipm';b.onclick=()=>{g.classList.toggle('all');clipUI()};g.after(b)}const n=g.children.length;b.style.display=n>6?'':'none';b.textContent=g.classList.contains('all')?'Show fewer':'Show all '+n}const sw=$('stairWrap');if(sw)sw.style.display=HOME&&HOME.NL<2&&!S.custom?'none':''}
window.claude?.hot?.snapshot?.(()=>S);
  go(S.step||0);
  readLinkZ().then(L=>{if(L){try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){}applyDesign(L)}});
}
function fmtAddr(s){if(!s)return'';const AB={st:'Street',ave:'Avenue',av:'Avenue',rd:'Road',blvd:'Boulevard',dr:'Drive',ln:'Lane',ct:'Court',pl:'Place',ter:'Terrace',pkwy:'Parkway',hwy:'Highway',sq:'Square',cir:'Circle',n:'North',s:'South',e:'East',w:'West'};
 return s.trim().replace(/\s+/g,' ').split(',').map((part,pi)=>part.trim().split(' ').map(w=>{const k=w.toLowerCase().replace(/\.$/,'');if(/^[a-z]{2}$/i.test(w)&&pi>1)return w.toUpperCase();if(/^\d/.test(w))return w.toLowerCase();if(pi===0&&AB[k])return AB[k];if(/^(ny|nj|ca|tx|pa|ma|usa)$/i.test(k))return w.toUpperCase();return w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()}).join(' ')).filter(Boolean).join(', ')}
document.addEventListener('click',e=>{if(e.target.closest('#dyoBtn'))setBld(!BLD)});

function goFS(){S.autoMax=1;try{if(document.fullscreenEnabled&&!document.fullscreenElement){const q=document.documentElement.requestFullscreen();if(q&&q.catch)q.catch(()=>{})}}catch(e){}}
document.addEventListener('click',e=>{const t=e.target;
  if(t.closest('#fsR'))toggleMax();
  else if(t.closest('#xR')){toggleMax(false);if(BLD)setBld(0);go(2)}
  else if(t.closest('[data-shop]')){$('dock3').classList.remove('on');if(S.where!=='in')setWhere('in');setTimeout(()=>$('shopBtn').click(),50)}});
// controls fade away after a few quiet seconds so the house fills the screen
{let it=0;const wake=()=>{const s=$('st3');if(!s)return;s.classList.remove('idle');clearTimeout(it);it=setTimeout(()=>{const busyUI=document.querySelector('#st3 .dock.on,#st3 .shop.on,#st3 .pop.on,#st3 .ldr.on')||BLD||HAND||S.step!==3;if(!busyUI)s.classList.add('idle')},3500)};
  for(const ev of['pointermove','pointerdown','keydown','wheel','touchstart'])addEventListener(ev,wake,{passive:true,capture:true});}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
</script>
</body>
</html>