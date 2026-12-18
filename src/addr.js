// ===== real address lookup (works on the hosted site; the preview frame blocks outside requests) =====
const ST={Alabama:'AL',Alaska:'AK',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE','District of Columbia':'DC',Florida:'FL',Georgia:'GA',Hawaii:'HI',Idaho:'ID',Illinois:'IL',Indiana:'IN',Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY'};
const NYCW=/\b(brooklyn|queens|bronx|manhattan|staten island|new york,? ny|nyc|astoria|harlem|flushing|williamsburg|bushwick|jamaica|long island city|park slope|bed[- ]?stuy)\b|\b1[01]\d{3}\b/i;
const tc=s=>(s||'').toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
let AQ=0,ASUG=[],AI=-1,NOLOOK=0;
async function jget(u,ms=6000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{let r;try{r=await fetch(u,{signal:c.signal})}catch(e){if(e&&e.name!=='AbortError')NOLOOK=1;throw e}if(!r.ok)throw 0;return await r.json()}finally{clearTimeout(t)}}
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
function showSug(a){ASUG=a;AI=-1;const L=$('sug');if(!L)return;L.innerHTML=a.map((x,i)=>{const[h,...r]=x.label.split(', ');return`<button type="button" role="option" data-i="${i}"><b>${h}</b><span>${r.join(', ')}</span></button>`}).join('');L.classList.toggle('on',a.length>0);const ai=$('addr');if(ai)ai.setAttribute('aria-expanded',a.length>0?'true':'false')}
async function lotFor(x){if(!x.bbl)return x.lat?parcelFor(x):null;try{const j=await jget('https://data.cityofnewyork.us/resource/64uk-42ks.json?bbl='+x.bbl);const r=j&&j[0];if(!r)return null;
  return{front:+r.lotfront||0,depth:+r.lotdepth||0,area:+r.lotarea||0,zone:r.zonedist1||'',zone2:r.zonedist2||'',hist:r.histdist||'',year:+r.yearbuilt||0,floors:+r.numfloors||0,units:+r.unitsres||0,cls:r.bldgclass||'',far:+r.residfar||0,src:'NYC PLUTO',hgt:nycHeight(r.zonedist1||'')}}catch(e){return null}}
function typeForLot(L){if(L.kind){if(/row|semi/.test(L.kind))return'row';if(/detached/.test(L.kind))return'sub'}const z=(L.zone||'').toUpperCase(),fm=L.front*.3048;if(!z)return fm<9?'row':'sub';if(/^R(1|2)\b|^R1|^R2|^R3A|^R3X|^R4A|^R3-1|^R4-1/.test(z))return'sub';if(fm<12)return'row';if(/^R[345]/.test(z))return'sub';return'row'}
function fitLot(L){const fm=L.front*.3048,dm=L.depth*.3048,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),r2=v=>Math.round(v*20)/20;
  if(S.type==='row'){S.hw=r2(cl(fm/6,.8,1.25));S.hd=r2(cl(dm*.5/12,.8,1.25))}
  else{S.lw=Math.round(cl(fm,16,40));S.hw=r2(cl((fm-8)/12,.8,1.25));S.fy=cl(Math.round(dm*.22)-12,-6,6);S.by=Math.round(cl(dm-(12+S.fy)-9*S.hd,4,30))}}
async function pickAddr(x){showSug([]);$('addr').value=x.label;S.addr=x.label;S.geo={lat:x.lat,lon:x.lon};S.lot=null;
  const btn=$('addrForm').querySelector('button');btn.disabled=true;btn.textContent='Looking up the lot…';
  const L=await lotFor(x);btn.disabled=false;btn.textContent='Show me homes';
  let t=guessType(x.label);if(L&&L.front){S.lot=L;t=typeForLot(L)}
  if(t!==S.type){S.type=t;setStyle(t==='row'?'brown':(SS.trad?'trad':Object.keys(SS)[0]))}if(S.lot)fitLot(S.lot);PICK=null;go(2)}
function lotLine(){const L=S.lot;if(!L)return S.addr?(NOLOOK?(S.aiKind?'We found the address but not its lot records, so it\u2019s set to a typical size for '+(/row|semi/.test(S.aiKind)?'a city row house':'a house like this')+'.':'We couldn\u2019t look up this lot, so it\u2019s set to a typical size.'):'We couldn\u2019t find this lot in public records yet, so it\u2019s set to a typical size. You can change it in the 3D view.'):'';
  const f=n=>Math.round(n).toLocaleString();let s=`Lot ${f(L.front)} × ${f(L.depth)} ft (${f(L.area)} sq ft), zoned ${L.zone}${L.zone2?' and '+L.zone2:''}.`;
  if(L.year)s+=` What stands there now was built in ${L.year}${L.floors?', '+Math.round(L.floors)+(L.floors>=2?' floors':' floor'):''}.`;
  return 'Here\u2019s what we found for your lot.'}
function addrUI(){const i=$('addr');let T=0;
  i.addEventListener('input',()=>{clearTimeout(T);T=setTimeout(()=>suggest(i.value.trim()),220)});
  i.addEventListener('keydown',e=>{const n=ASUG.length;if(!n)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();AI=(AI+(e.key==='ArrowDown'?1:-1)+n)%n;[...$('sug').children].forEach((b,k)=>b.classList.toggle('on',k===AI))}else if(e.key==='Enter'&&AI>=0){e.preventDefault();pickAddr(ASUG[AI])}else if(e.key==='Escape')showSug([])});
  $('sug').addEventListener('mousedown',e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();pickAddr(ASUG[+b.dataset.i])}});
  i.addEventListener('blur',()=>setTimeout(()=>showSug([]),150))}

// statewide public parcel services (ArcGIS REST). Lot size comes from the parcel's own boundary.
const PARCELS={NY:'https://nysgeohub.ny.gov/arcgis/rest/services/Parcels/NYS_Tax_Parcels_Public/FeatureServer/1',
 NJ:'https://services2.arcgis.com/XVOqAjTOJ5P6ngMu/arcgis/rest/services/Parcels_Composite_NJ_WM/FeatureServer/0',
 NC:'https://services.nconemap.gov/secure/rest/services/NC1Map_Parcels/FeatureServer/1',
 WA:'https://services.arcgis.com/jsIt88o09Q0r1j8h/ArcGIS/rest/services/Current_Parcels/FeatureServer/0',
 MA:'https://services1.arcgis.com/hGdibHYSPO59RG1h/ArcGIS/rest/services/L3_TAXPAR_POLY_ASSESS_gdb/FeatureServer/0',
 WI:'https://services3.arcgis.com/n6uYoouQZW75n5WI/ArcGIS/rest/services/Wisconsin_Statewide_Parcels/FeatureServer/0',
 DE:'https://hosting.firstmap.delaware.gov/hosting/rest/services/PlanningCadastre/DE_StateParcels_SP_Public/FeatureServer/0',
 NE:'https://giscat.ne.gov/enterprise/rest/services/StatewideParcelsExternal/MapServer/0',
 NV:'https://gis.dot.nv.gov/agsphs/rest/services/Reference/Statewide_Parcels/MapServer/0'};
const SNAME={NY:'New York State tax parcels',NJ:'NJ parcels and MOD-IV',NC:'NC OneMap parcels',WA:'Washington State parcels',MA:'MassGIS parcels',WI:'Wisconsin statewide parcels',DE:'Delaware FirstMap parcels',NE:'Nebraska statewide parcels',NV:'Nevada statewide parcels'};
function ringDims(ring,lat){const kx=111320*Math.cos(lat*PI/180),ky=110540,P=ring.map(([x,y])=>[x*kx,y*ky]);let A=0;for(let i=0;i<P.length-1;i++)A+=P[i][0]*P[i+1][1]-P[i+1][0]*P[i][1];A=Math.abs(A)/2;
  let best=null;for(let i=0;i<P.length-1;i++){const dx=P[i+1][0]-P[i][0],dy=P[i+1][1]-P[i][1],l=Math.hypot(dx,dy);if(l<.5)continue;const ux=dx/l,uy=dy/l;let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const[x,y]of P){const u=x*ux+y*uy,v=-x*uy+y*ux;a0=Math.min(a0,u);a1=Math.max(a1,u);b0=Math.min(b0,v);b1=Math.max(b1,v)}const ar=(a1-a0)*(b1-b0);if(!best||ar<best.ar)best={ar,a:a1-a0,b:b1-b0}}
  return{area:A,w:best?Math.min(best.a,best.b):Math.sqrt(A),d:best?Math.max(best.a,best.b):Math.sqrt(A)}}
async function parcelFor(x){const u=PARCELS[x.st];if(!u)return null;const q=`${u}/query?geometry=${x.lon},${x.lat}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=true&outSR=4326&f=json`;
  let j=null;try{j=await jget(q,8000);if(!j.features||!j.features.length)j=await jget(q+'&distance=15&units=esriSRUnit_Meter',8000)}catch(e){return null}
  const f=j&&j.features&&j.features[0];if(!f||!f.geometry||!f.geometry.rings)return null;const ring=f.geometry.rings.reduce((a,b)=>b.length>a.length?b:a),D=ringDims(ring,x.lat),M2F=10.7639,a=f.attributes||{},get=(...k)=>{for(const n of k)for(const key in a)if(key.toLowerCase()===n&&a[key]!=null&&a[key]!=='')return a[key];return null};
  const zone=get('zoning','zone','zoning_code','zone_class','zoning_desc')||'';const yr=+get('yr_blt','yr_constr','structyear','year_built','yearbuilt','yrbuilt')||0;
  return{front:D.w*3.2808,depth:D.d*3.2808,area:D.area*M2F,zone:String(zone),zone2:'',hist:'',year:yr>1700?yr:0,floors:0,src:SNAME[x.st]||'county parcel records',hgt:0}}
const NYH={R1:35,R2:35,R2A:35,R2X:35,R3:35,'R3-1':35,'R3-2':35,R3A:35,R3X:35,R4:35,'R4-1':35,R4A:35,R4B:24,R5:40,R5A:35,R5B:33,R5D:40,R6:65,R6A:75,R6B:55,R6D:65,R7:75,R7A:85,R7B:75,R7D:105,R7X:125,R8:125,R8A:125,R8B:75,R8X:155,R9:145,R9A:145,R9D:175,R9X:175,R10:215,R10A:215,R10X:215};
function nycHeight(z){z=(z||'').toUpperCase().trim();if(NYH[z])return NYH[z];const m=z.match(/^C\d-\d*\(?(R\d+[A-Z]?)/)||z.match(/(R\d+[A-Z]?)/);if(m&&NYH[m[1]])return NYH[m[1]];if(/^C\d-[1-3]/.test(z))return 65;if(/^M/.test(z))return 60;return 0}
const ZIPB=[[/^10[0-2]\d\d$/,'New York'],[/^104\d\d$/,'Bronx'],[/^112\d\d$/,'Brooklyn'],[/^103\d\d$/,'Staten Island'],[/^11[013-6]\d\d$/,'Queens']];
function nycFill(s){if(/,\s*(ny|new york)\b/i.test(s))return s;const z=(s.match(/\b(\d{5})\b/)||[])[1],b=(s.match(/\b(brooklyn|queens|bronx|manhattan|staten island)\b/i)||[])[1];const bor=b?tc(b).replace('Manhattan','New York'):z&&(ZIPB.find(([r])=>r.test(z))||[])[1];return bor?s.replace(new RegExp('\\b'+(b||'')+'\\b','i'),'').replace(/\b\d{5}\b/,'').replace(/[ ,]+$/,'')+', '+bor+', NY'+(z?' '+z:''):s}

function lotCard(){const L=S.lot,el=$('lotCard');if(!el)return;if(!L){el.innerHTML='';el.style.display='none';return}el.style.display='';const f=n=>Math.round(n).toLocaleString();
  const h=L.hgt,st=h?Math.max(1,Math.floor((h-4)/10.5)):0;const cells=[['Lot size',f(L.area)+' sq ft',f(L.front)+' × '+f(L.depth)+' ft'],['Zoning',L.zone||'Not listed',L.zone?(L.zone2?'and '+L.zone2:'Residential district'):'Check with the town'],
   ['You can build',h?'Up to '+h+' ft':'About 35 ft',h?'About '+st+(st>1?' stories':' story'):'Typical for homes in most towns'],L.year?['There now','Built '+L.year,L.floors?Math.round(L.floors)+(L.floors>=2?' floors':' floor'):'Existing building']:null].filter(Boolean);
  el.innerHTML=cells.map(([k,v,s],i)=>`<div class="lc c${i}"><span>${k}</span><b>${v}</b><small>${s}</small></div>`).join('')+`<p class="lsrc">${L.hist?'In the '+L.hist+', so the outside needs Landmarks approval. ':''}Source: ${L.src.replace(/[<>&"]/g,'')}${h?'':'. Zoning heights vary by town, so we confirm before building'}.</p>`}
// ===== preview lookup: when this page can't reach records directly, ask Claude to search the web for the property =====
let SAMPLE=null,SAMPLEP=null;function sampleNS(){if(!SAMPLEP)SAMPLEP=(async()=>{try{SAMPLE=window.claude&&window.claude.use?await window.claude.use('sample'):null}catch(e){SAMPLE=null}return SAMPLE})();return SAMPLEP}
setTimeout(sampleNS,50);
async function aiLookup(raw){const sm=await sampleNS();if(!sm)return null;
  const q=`You look up a US home address for a home-building website. The person typed: ${JSON.stringify(raw.slice(0,160))}.
Search the web (county or city parcel viewers and assessor records, NYC ZoLa, listing sites like Zillow, Redfin or Realtor.com) to identify the exact property and its lot.
Reply with JSON only, no other text:
{"found":true,"formatted":"<house number and street, city, two-letter state, ZIP>","city":"","state":"","zip":"","kind":"row|semi|detached|multi|condo","lot_front_ft":0,"lot_depth_ft":0,"lot_sqft":0,"zoning":"","max_height_ft":0,"year_built":0,"stories":0,"historic_district":"","sources":[{"title":"","url":""}]}
Rules: kind is "row" for attached row houses or townhouses sharing side walls, "semi" for semi-detached, "detached" for a standalone house. Use 0 or "" for anything you could not find; do not guess numbers. If you cannot identify the address, set found to false but still fill formatted, city, state and zip as best you can.`;
  let v=null;try{const lim=sm.limits?await sm.limits():{};v=await sm.json(q,lim&&lim.webSearch?{webSearch:true}:{})}catch(e){return null}
  if(!v||typeof v!=='object')return null;const n=x=>Math.max(0,+x||0),s=x=>typeof x==='string'?x.slice(0,120).replace(/[<>&"]/g,''):'';
  const src=(Array.isArray(v.sources)?v.sources:[]).filter(o=>o&&/^https:\/\//.test(o.url||'')).slice(0,3).map(o=>({t:s(o.title)||s(o.url),u:s(o.url)}));
  const fr=n(v.lot_front_ft),dp=n(v.lot_depth_ft),ar=n(v.lot_sqft)||(fr&&dp?fr*dp:0);
  return{formatted:s(v.formatted),kind:s(v.kind),found:!!v.found,lot:ar?{front:fr||Math.sqrt(ar),depth:dp||ar/(fr||Math.sqrt(ar)),area:ar,zone:s(v.zoning),zone2:'',hist:s(v.historic_district),year:n(v.year_built),floors:n(v.stories),hgt:n(v.max_height_ft)||0,src:'Web search'+(src.length?' ('+src.map(o=>o.t).join(', ')+')':''),links:src,kind:s(v.kind)}:null}}
