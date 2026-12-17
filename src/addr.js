// ===== real address lookup (works on the hosted site; the preview frame blocks outside requests) =====
const ST={Alabama:'AL',Alaska:'AK',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE','District of Columbia':'DC',Florida:'FL',Georgia:'GA',Hawaii:'HI',Idaho:'ID',Illinois:'IL',Indiana:'IN',Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY'};
const NYCW=/\b(brooklyn|queens|bronx|manhattan|staten island|new york,? ny|nyc|astoria|harlem|flushing|williamsburg|bushwick|jamaica|long island city|park slope|bed[- ]?stuy)\b|\b1[01]\d{3}\b/i;
const tc=s=>(s||'').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
let AQ=0,ASUG=[],AI=-1;
async function jget(u,ms=6000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw 0;return await r.json()}finally{clearTimeout(t)}}
function nycItem(f){const p=f.properties,b=p.borough||tc(p.locality),zip=p.postalcode||'';return{label:tc(p.housenumber?p.housenumber+' '+p.street:p.name)+', '+(b==='Manhattan'?'New York':b)+', NY'+(zip?' '+zip:''),bbl:p.addendum&&p.addendum.pad&&p.addendum.pad.bbl,lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0],nyc:1,house:!!p.housenumber,hood:p.neighbourhood||''}}
function phItem(f){const p=f.properties,st=ST[p.state]||p.state||'',town=p.city||p.town||p.village||p.district||p.county||'';const line=p.housenumber&&p.street?p.housenumber+' '+p.street:(p.name||p.street||'');return{label:[line,town,(st+' '+(p.postcode||'')).trim()].filter(Boolean).join(', '),lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0],nyc:st==='NY'&&/new york|brooklyn|queens|bronx|staten island/i.test(town+' '+(p.county||'')),county:p.county||'',st,house:!!p.housenumber}}
async function suggest(q){const my=++AQ;if(q.length<4){showSug([]);return}
  const nycQ=NYCW.test(q);let out=[];
  const P=jget('https://photon.komoot.io/api/?limit=6&lang=en&bbox=-125,24,-66,50&q='+encodeURIComponent(q)).then(j=>j.features.filter(f=>f.properties.countrycode==='US').map(phItem)).catch(()=>[]);
  const G=nycQ?jget('https://geosearch.planninglabs.nyc/v2/autocomplete?text='+encodeURIComponent(q)).then(j=>j.features.slice(0,5).map(nycItem)).catch(()=>[]):Promise.resolve([]);
  const [ph,gs]=await Promise.all([P,G]);if(my!==AQ)return;
  if(!nycQ&&ph.some(x=>x.nyc)){const g2=await jget('https://geosearch.planninglabs.nyc/v2/autocomplete?text='+encodeURIComponent(q)).then(j=>j.features.slice(0,5).map(nycItem)).catch(()=>[]);if(my!==AQ)return;out=[...g2,...ph.filter(x=>!x.nyc)]}
  else out=[...gs,...ph.filter(x=>!(gs.length&&x.nyc))];
  const seen=new Set();out=out.filter(x=>x.label&&!seen.has(x.label)&&seen.add(x.label)).sort((a,b)=>(b.house?1:0)-(a.house?1:0)).slice(0,6);showSug(out)}
function showSug(a){ASUG=a;AI=-1;const L=$('sug');if(!L)return;L.innerHTML=a.map((x,i)=>{const[h,...r]=x.label.split(', ');return`<button type="button" role="option" data-i="${i}"><b>${h}</b><span>${r.join(', ')}</span></button>`}).join('');L.classList.toggle('on',a.length>0)}
async function lotFor(x){if(!x.bbl)return null;try{const j=await jget('https://data.cityofnewyork.us/resource/64uk-42ks.json?bbl='+x.bbl);const r=j&&j[0];if(!r)return null;
  return{front:+r.lotfront||0,depth:+r.lotdepth||0,area:+r.lotarea||0,zone:r.zonedist1||'',zone2:r.zonedist2||'',hist:r.histdist||'',year:+r.yearbuilt||0,floors:+r.numfloors||0,units:+r.unitsres||0,cls:r.bldgclass||'',far:+r.residfar||0,src:'NYC PLUTO'}}catch(e){return null}}
function typeForLot(L){const z=L.zone.toUpperCase(),fm=L.front*.3048;if(/^R(1|2)\b|^R1|^R2|^R3A|^R3X|^R4A|^R3-1|^R4-1/.test(z))return'sub';if(fm<12)return'row';if(/^R[345]/.test(z))return'sub';return'row'}
function fitLot(L){const fm=L.front*.3048,dm=L.depth*.3048,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),r2=v=>Math.round(v*20)/20;
  if(S.type==='row'){S.hw=r2(cl(fm/6,.8,1.25));S.hd=r2(cl(dm*.5/12,.8,1.25))}
  else{S.lw=Math.round(cl(fm,16,40));S.hw=r2(cl((fm-8)/12,.8,1.25));S.fy=cl(Math.round(dm*.22)-12,-6,6);S.by=Math.round(cl(dm-(12+S.fy)-9*S.hd,4,30))}}
async function pickAddr(x){showSug([]);$('addr').value=x.label;S.addr=x.label;S.geo={lat:x.lat,lon:x.lon};S.lot=null;
  const btn=$('addrForm').querySelector('button');btn.disabled=true;btn.textContent='Looking up the lot…';
  const L=await lotFor(x);btn.disabled=false;btn.textContent='Show me homes';
  let t=guessType(x.label);if(L&&L.front){S.lot=L;t=typeForLot(L)}
  if(t!==S.type){S.type=t;setStyle(t==='row'?'brown':(SS.trad?'trad':Object.keys(SS)[0]))}if(S.lot)fitLot(S.lot);PICK=null;go(2)}
function lotLine(){const L=S.lot;if(!L)return S.addr?'We don\u2019t have this town\u2019s lot records yet, so the lot is set to a typical size. You can change it in the 3D view.':'';
  const f=n=>Math.round(n).toLocaleString();let s=`Lot ${f(L.front)} × ${f(L.depth)} ft (${f(L.area)} sq ft), zoned ${L.zone}${L.zone2?' and '+L.zone2:''}.`;
  if(L.year)s+=` What stands there now was built in ${L.year}${L.floors?', '+Math.round(L.floors)+(L.floors>=2?' floors':' floor'):''}.`;
  if(L.hist)s+=` It\u2019s in the ${L.hist}, so the outside will need Landmarks approval.`;return s+` Source: ${L.src}.`}
function addrUI(){const i=$('addr');let T=0;
  i.addEventListener('input',()=>{clearTimeout(T);T=setTimeout(()=>suggest(i.value.trim()),220)});
  i.addEventListener('keydown',e=>{const n=ASUG.length;if(!n)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();AI=(AI+(e.key==='ArrowDown'?1:-1)+n)%n;[...$('sug').children].forEach((b,k)=>b.classList.toggle('on',k===AI))}else if(e.key==='Enter'&&AI>=0){e.preventDefault();pickAddr(ASUG[AI])}else if(e.key==='Escape')showSug([])});
  $('sug').addEventListener('mousedown',e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();pickAddr(ASUG[+b.dataset.i])}});
  i.addEventListener('blur',()=>setTimeout(()=>showSug([]),150))}
