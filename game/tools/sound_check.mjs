// node tools/sound_check.mjs   Goes through every piece of every plan, every street and yard prop, everything in the item menu, plants, vehicle
// parts and usable things, asks the sound engine what they answer when walked on, touched, hit and broken, and lists gaps:
// no sound, only the bare material where the object should answer for itself, or a sound that does not fit its texture.
import*as PL from'../src/plans.js';import*as W from'../src/world.js';import{F,PALS}from'../src/furniture.js';import{LAYERS}from'../src/texlist.js';import{Sfx}from'../src/audio.js';import{NEW}from'../src/recorded.js';import fs from'node:fs';
import{propItems}from'../src/catalog.js';
const s=new Sfx(),meta=Sfx.synth().meta,M=new Map([...meta.map(m=>[m.name,m]),...Object.keys(NEW).map(k=>[k,{name:k}])]),miss=new Set();s.meta=M;s.ready=true;s.ctx={currentTime:0};let got=[],t=0;s.play=(n,o={})=>{if(!M.has(n))miss.add(n);got.push(n);return{};};
const rnd=Math.random,ask=f=>{const all=new Set();s.ctx.currentTime+=1;for(const r of[.01,.5,.99]){got=[];Math.random=()=>r;s.ctx.currentTime+=1;f();got.forEach(n=>all.add(n));}Math.random=rnd;return[...all];};
// texture -> materials that may stand for it
const FIT={wood:/clapboard|shingle|board_batten|log|barnwood|floor_wood|wood|bark|roof_asphalt|roof_shake|cedar|butcher|wicker/,brick:/brick/,concrete:/stone|stucco|concrete|rock|cinder|granite|marble|asphalt|sidewalk/,metal:/metal|corrugated|rust|stainless|roof_metal/,plaster:/plaster|wallpaper|ceiling|tile_white|fabric|wood_worn|stucco/,ceramic:/tile|slate|rust|stucco|ceramic|granite|marble|plastic/,fabric:/fabric|carpet|rug|leather|linen|wicker|paper/,glass:/plastic|metal_brushed|glass/,plastic:/plastic|vinyl|metal_painted|painted_wood|fabric|rubber/,paper:/paper|books|cardboard|leather|plastic|fabric/,foliage:/moss|carpet|paper|plastic|fabric|rubber|leaf|forest_floor|grass|bark|litter|dirt/,rubber:/rubber|plastic/,dirt:/dirt|gravel|moss|forest|sand|litter|carpet/};
// objects for which the plain material is what one would hear in life
const PLAIN=/^(table|round|coffee|fireplace|clock|mat|rug|floorlamp|tablelamp|ceil|tube|candles|shelfwall|island|bookshelf|pool|shoerack|crate|boxes|cabinet|hutch|upper|bath|toilet|vanity|sink|tv|radio|jukebox|gondola|cooler|display|flowers|altar|pulpit|board|acunit|popcorn|screen|bed|cot2?|sofa|armchair|booth|pew|bench|pot|plant|mannequin|clothtable|till|washer|dryers|counter|desk|stove|towel|coatrack|wardrobe|bottleshelf|exam|blackboard|pump|metalshelf|workbench|wallshelf|rack|stool|officechair|patioset|toolchest|mower|gascan|lockers|hooks|outlet|fruit|hood|kitchentowel|rail|hangsign|picture|menuboard|cupshelf|kettle|bookledge|showercurtain|poster|schooldesk|barber|tyres|hay|seats|frame|mirror|toybox|dresser|side|night|filecab|grill|fridge|bin|barrel)$/;
const rows=new Map(),bad=[],own={};let n=0;
function look(q,where){n++;const key=[where.split('|')[0],q.fk||q.kind||q.sup||'-',q.m,q.snd,q.k,q.g?1:0,Math.max(...q.s)>.45?'big':'small',q.e>0?1:0,q.sup||''].join(' ');if(rows.has(key))return;
  const T=ask(()=>s.touchPiece(q,{p:[0,0,0]})),H=ask(()=>s.hitPiece(q,.6,{p:[0,0,0]})),B=q.sup==='found'?['-']:ask(()=>s.breakPiece(q,{p:[0,0,0]})),S=ask(()=>s.step(q.m||q.snd,{}));rows.set(key,{T,H,B,S,where});
  const k=Sfx.kindOf(q),say=x=>bad.push(x+': '+key+'  ['+where+'] touch '+T+' hit '+H+' break '+B+' step '+S.filter(x=>!/cloth|board/.test(x)));
  if(!T.length)say('SILENT touch');if(!H.length)say('SILENT hit');if(!B.length)say('SILENT break');if(!S.some(x=>/^step_/.test(x)))say('SILENT step');
  if(!q.snd||!Sfx.materials.includes(q.snd))say('NO MATERIAL');else if(!FIT[q.snd]?.test(q.m||q.snd)&&!/^(bandstand|bin|trampoline|clothesline|hammock|lamppost)$/.test(q.kind||where.split('|')[1]))say('ODD MATERIAL');
  if(S.includes('step_dirt')&&!/dirt|gravel/.test(q.m))say('STEP FALLS BACK');
  if(q.g&&!T.includes('glass_rattle'))say('GLASS IS NOT GLASS');
  if(/wood|brick|concrete|metal/.test(q.snd)&&T.some(x=>/bush|cushion|dish_clink|curtain|splash|book/.test(x))&&!/hutch|pool|trough|bed$/.test(q.fk||q.kind||''))say('WRONG');
  if(q.fk&&!k&&!PLAIN.test(q.fk))say('ONLY MATERIAL furniture');if(q.kind&&!q.fk)(own[q.kind]??=[]).push(k);}
for(const p in PL.PLANS)for(const q of PL.buildPlan(p).pieces)look(q,(q.fk?'furniture|':'house|')+p);
for(const k in F)for(const P of PALS)for(let i=0;i<3;i++){let o;try{o=F[k](rnd,P);}catch{try{o=F[k](rnd,P,2.7);}catch(e){bad.push('cannot build '+k+' '+e.message);continue;}}for(const q of o.ps)look(q,'furniture|'+k);}
const seen=new Set();for(const p of W.TOWN.props){const k=W.propKey(p);if(seen.has(k))continue;seen.add(k);for(const q of W.propPieces(p)?.pieces||[])look({...q,kind:q.kind||p.k},'prop|'+p.k);}
for(const k of W.PROP_KINDS)if(![...rows.values()].some(r=>r.where==='prop|'+k)&&!W.TOWN.props.some(p=>p.k===k))bad.push('note: prop kind '+k+' is never placed');
for(const l of W.TOWN.lamps.slice(0,40))for(const q of W.lampPieces(l).pieces)look({...q,kind:'lamppost'},'prop|lamp');
for(const it of propItems())for(const q of it.make().ps)look(q,'menu|'+it.id);
for(const k in own)if(!own[k].some(Boolean))bad.push('ONLY MATERIAL prop '+k);
// ground, plants, cars, using
for(const g of['grass','leaves','dirt','gravel','asphalt','concrete','snow','water','tile','wood','carpet','metal',...LAYERS.map(l=>l.n)]){const S=ask(()=>s.step(g,{})),L=ask(()=>s.step(g,{land:.5}));if(!S.some(x=>/^step_/.test(x))||!L.some(x=>/^land_/.test(x))||S.includes('step_dirt')&&!/dirt/.test(g))bad.push('GROUND '+g+' '+S+' '+L);}
const under=new Set();for(let i=0;i<W.CHUNKS;i+=2)for(let j=0;j<W.CHUNKS;j+=2)for(const u of[...W.chunkUnder(i,j),...W.chunkCorn(i,j)])under.add(u.k);for(const k of[...under,'tree','car','tyre','window','door']){if(!ask(()=>s.thing(k,{p:[0,0,0],snd:'wood'})).length)bad.push('NO SOUND plant or part '+k);}
const main=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8'),use=new Map();for(const p in PL.PLANS)for(const u of PL.buildPlan(p).use||[])use.set(u.t+'|'+u.label,p);for(const p of seen){}for(const[k,p]of use){const[ty,l]=k.split('|');const own=Sfx.things[l];if(!own&&!new RegExp("t==='"+ty+"'|[{,]"+ty+":'").test(main.slice(main.indexOf('function useIt'),main.indexOf('// ----',main.indexOf('function useIt')))))bad.push('USE has only the default sound: '+k+' in '+p);}
for(const k in Sfx.things)if(!ask(()=>s.thing(k,{p:[0,0,0],snd:'metal'})).length)bad.push('EMPTY thing '+k);
for(const m of main.matchAll(/sfx\.(?:play|loop)\('([a-z_]+)'[,)]/g))if(!M.has(m[1]))bad.push('main.js plays unknown '+m[1]);for(const x of miss)bad.push('UNKNOWN SOUND NAME '+x);
if(process.argv.includes('--table')){const by={};for(const[k,r]of rows){const w=r.where.split('|')[0]+' '+k.split(' ')[1]+' '+k.split(' ')[3];(by[w]??=new Set()).add(r.T.join('+'));}for(const k of Object.keys(by).sort())console.log(k.padEnd(34),[...by[k]].join('  /  '));}
console.log(n+' pieces, '+rows.size+' different, '+use.size+' usable things, '+under.size+' plants');const g={};for(const b of bad){const k=b.split(':')[0].slice(0,40);(g[k]??=[]).push(b);}for(const k in g){console.log('\n'+k+' x'+g[k].length);for(const b of g[k].slice(0,process.env.ALL?999:14))console.log('  '+b);}
const real=bad.filter(b=>!b.startsWith('note'));console.log('\nGAPS '+real.length);process.exit(real.length?1:0);
