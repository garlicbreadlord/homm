// Buildings of Harrow's old town: tall narrow Gothic houses with pointed windows, oriels, stepped gables and pinnacles, shops and pubs
// below, a guild hall over an arcade, houses that span a lane, the cathedral. Built with the kit of castle.js, furnished like urban.js.
//   OLDTOWN   [key]: builder       OLDTOWN_PLANS   what plans.js lists
//   LOOKS     walls, trim and roof of the three looks; the map's `look` chooses one of them
import {KIT,B0} from './castle.js';
import {makeMinster} from './minster.js';
import {SHOPKIT} from './urban.js';
import {F,q_} from './furniture.js';
const PI=Math.PI,H2=PI/2,{min,max,hypot,atan2,sin,cos,round,abs}=Math;
const ST='stone',IRON='#1b1d1f',MP='metal_painted',WW='wood_worn',CE='floor_wood',TR={sup:'trim',nocol:1,hp:50,b:0,snd:'concrete'};
// dk the foot of the walls, sash the window frames; stone, brick: wall, trim, door, roof and accent of single houses.
// Every house of one kind has the same shape and trade; the palette of its plot tells it from the next one.
export const LOOKS={
  soot:{dk:'#5c574e',sash:'#20262a',stone:['8d8677 b0a794 1f3b33 464b52 1f3b33','777166 a39b89 5a1f22 3f444a 5a1f22','9a9280 bab19e 1d2f4a 4a5058 1d2f4a','6f6a61 9d9585 3a2a1e 43484e 3a2a1e','a39a86 c0b7a2 23272b 50555b 23272b'],brick:['6f6660 aaa18f 1f3b33 464b52 1f3b33','5e5550 b0a794 5a1f22 40454b 5a1f22','81726a b8ae9a 1d2f4a 4a5058 1d2f4a','74564b aaa18f 23272b 464b52 23272b','8a7a6c c0b7a2 4a3a18 50555b 4a3a18']},
  honey:{dk:'#a88d60',sash:'#33302a',stone:['d9bf8c ecd9ae 1f3b33 666a6c 1f3b33','cfb27c e6d2a4 5a1f22 5c6063 5a1f22','e2cb9b f2e3bf 1d2f4a 6e7274 1d2f4a','c8a974 e0c998 3a2a1e 606467 3a2a1e','dcc491 efdfb8 23272b 6a6e70 23272b']},
  brick:{dk:'#8d8474',sash:'#efe9da',brick:['a9573f e3d9c2 1f3b33 4e5358 1f3b33','8f4636 e8dfca 23272b 474c51 23272b','b9694d ece4d0 1d2f4a 54595e 1d2f4a','7b3b31 ddd2ba 3a2a1e 4a4f54 3a2a1e','c07a58 efe7d4 5a1f22 565b60 5a1f22']}};
const LOOK={k:'soot'};export const L=LOOKS[LOOK.k];
export const matOf=k=>!L.brick?ST:!L.stone?'brick':OT[k]?.m||ST;
let room,deck,walls,door,gap,win,lamp,spire;
const start=(s,n,W,D,fl,m=ST)=>{({room,deck,walls,door,gap,win,lamp,spire}=KIT);const b=KIT.base(s,n,'@wall',{steps:[WW,'#6b4a34'],sash:L.sash,lintel:0,glass:'#7f949c'},s.pal);b.old=0;b.st.m=m;b.w=W;b.d=D;b.floors=fl;b.wl=[m,'@wall'];b.ac='@accent';b.st.d='@door';b.tin='#3b2c22';return b};
const end=(b,h,x0,x1,z0,z1,fr=0)=>{b.h=h;b.grow(x0,x1,z0,z1);b.front=fr;return b.done()};

// ---------------------------------------------------------------- stone work on a wall. A wall frame: put(u, y, out, w, h, d) with u along it
const plane=(b,x,z,yaw)=>{const c=cos(yaw),s=sin(yaw);return(m,k,u,y,n,w,h,d,o={})=>{const{rz,k:kd,...e}=o;return b.add(kd||'box',m,k,w,h,d,x+u*c+n*s,y,z-u*s+n*c,{...TR,...(yaw||rz?{r:[0,yaw,rz||0]}:{}),...e})}};
// the head of a pointed window over an opening w wide whose straight part ends at y: dark glass and a moulding in four pieces, with jambs h tall
function lancet(P,u,y,w,h,o={}){const a=o.rise||w*.82,t=o.t||.13,d=o.d||.12,g='#12171a',c=o.c||'@trim',q=w/2;
  P('plastic',g,u,y+a*.24,.03,w*.84,a*.5,.05,{snd:'glass'});for(const s of[-1,1])P('plastic',g,u+s*w*.2,y+a*.73,.03,w*.4,a*.5,.05,{k:'wedge',snd:'glass',r:undefined,...(s>0?{flip:1}:{})});
  const seg=[[q+t/2,-.02],[q*.80+t/2,a*.52],[0,a+t*.6]];for(const s of[-1,1])for(let i=0;i<2;i++){const[p,e]=seg[i],[p2,e2]=seg[i+1],l=hypot(p2-p,e2-e)+.05;P(ST,c,u+s*(p+p2)/2,y+(e+e2)/2,.05,t,l,d,{rz:s*atan2(p-p2,e2-e)})}
  if(h){for(const s of[-1,1])P(ST,c,u+s*(q+t/2),y-h/2,.045,t,h,d);if(o.sill!==0)P(ST,c,u,y-h-.06,.09,w+.42,.13,d+.12)}
  if(o.mull)P(ST,c,u,y-h/2+a*.2,.035,.07,h+a*.42,.07);if(o.rose){P(ST,c,u,y+a*.36,.05,w*.44,.07,w*.44,{k:'cyl',lay:1});P('plastic',g,u,y+a*.36,.09,w*.28,.03,w*.28,{k:'cyl',lay:1,snd:'glass'})}}
// boxes lie flat on the wall; discs and the mirrored wedge need turns of their own, which depend on the wall
const wallKit=(b,x,z,yaw)=>{const P=plane(b,x,z,yaw);return(m,k,u,y,n,w,h,d,o={})=>{const{lay,flip,...e}=o;if(lay)e.r=yaw===0?[H2,0,0]:[H2,0,-yaw];if(flip)e.r=[0,yaw+PI,0];else if(e.r===undefined)delete e.r;return P(m,k,u,y,n,w,h,d,e)}};
// a stone needle on a square foot
const pinnacle=(b,x,y,z,w=.34,h=1.5,c='@trim')=>{b.bb(ST,c,x-w/2,x+w/2,y,y+h*.36,z-w/2,z+w/2,TR);b.bb(ST,c,x-w*.66,x+w*.66,y+h*.36,y+h*.42,z-w*.66,z+w*.66,TR);b.add('cone',ST,c,w*1.25,h*.36,w*1.25,x,y+h*.60,z,TR);b.add('cone',ST,c,w*.72,h*.34,w*.72,x,y+h*.94,z,TR);b.add('sph',ST,c,w*.5,w*.5,w*.5,x,y+h*1.12,z,TR)};
// a pier at the wall that steps back as it goes up
const pier=(b,x,z,y1,o={})=>{const w=o.w||.44,s=o.s||1,y0=-.3,m=y0+(y1-y0)*.38,n=y0+(y1-y0)*.72;for(const[a,c,d]of[[y0,m,.46],[m,n,.32],[n,y1,.2]]){b.bb(ST,c===m?L.dk:'@trim',x-w/2,x+w/2,a,c,min(z-.02*s,z+s*d),max(z-.02*s,z+s*d),{sup:a<0?'found':'wall',hp:a<0?1e9:200,b:0,snd:'concrete'});if(c<y1)b.add('box',ST,'@trim',w+.04,.09,.3,x,c+.03,z+s*(d-.06),{...TR,r:[s*.7,0,0]})}};
const course=(b,x0,x1,y,z,h=.16,d=.12,c='@trim')=>b.bb(ST,c,x0,x1,y,y+h,z-.01,z+d,TR);
// battlements in little, over a row of small brackets
const cresting=(b,x0,x1,y,z)=>{course(b,x0-.06,x1+.06,y-.12,z,.14,.24);const n=max(3,round((x1-x0)/.72));for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+.5)/n;if(i%2===0)b.bb(ST,'@trim',x-.2,x+.2,y+.62,y+.95,z-.26,z+.04,TR);b.bb(ST,'@trim',x-.07,x+.07,y-.3,y-.12,z,z+.18,TR)}b.bb(ST,'@trim',x0,x1,y+.55,y+.63,z-.28,z+.08,TR)};
const iron=(b,x0,x1,y0,y1,z0,z1)=>b.bb(MP,IRON,x0,x1,y0,y1,z0,z1,{...TR,snd:'metal'});
// a sign that hangs over the lane on an iron arm
function hang(b,x,y,z,txt,c){iron(b,x-.02,x+.02,y+.44,y+.48,z,z+1.15);b.add('box',MP,IRON,.03,.03,.8,x,y+.72,z+.36,{...TR,snd:'metal',r:[.62,0,0]});for(const k of[.32,.98])iron(b,x-.01,x+.01,y+.3,y+.46,z+k,z+k+.02);b.add('box',WW,c,.86,.62,.05,x,y,z+.65,{...TR,hp:15,snd:'wood',r:[0,H2,0],txt,tc:'#ecd9a0',th:.16})}

// ---------------------------------------------------------------- the houses
// W wide to the lane, D deep, n floors, use of the ground floor, top: step | crow | crest | spire, or oriel over the door, tur a corner turret
const BR='brick',KINDS={
  shop:{W:6.6,D:9,fl:4,use:'shop',top:'step',or:1},tall:{W:5.6,D:9.4,fl:5,use:'home',top:'crow',or:0},crest:{W:8.4,D:9,fl:4,use:'shop',top:'crest',or:2},slim:{W:4.9,D:8.6,fl:4,use:'home',top:'step',or:0},
  corner:{W:8.8,D:9.4,fl:5,use:'shop',top:'crest',or:0,tur:1},wide:{W:11.4,D:9.6,fl:4,use:'shop',top:'twin',or:2}};
// no: the trade of the shop and the paper on the walls
export const OT={ot_shop:{...KINDS.shop,m:BR,no:0},ot_shop2:{...KINDS.shop,top:'crow',no:3},ot_shop3:{...KINDS.shop,fl:5,or:0,m:BR,no:4},ot_tall:{...KINDS.tall,m:BR,no:1},ot_tall2:{...KINDS.tall,top:'step',or:1,no:2},ot_crest:{...KINDS.crest,no:1},ot_crest2:{...KINDS.crest,m:BR,fl:5,no:5},
  ot_slim:{...KINDS.slim,no:3},ot_slim2:{...KINDS.slim,m:BR,fl:5,top:'crow',no:0},ot_corner:{...KINDS.corner,m:BR,no:2},ot_corner2:{...KINDS.corner,fl:4,no:0},ot_wide:{...KINDS.wide,m:BR,no:5},ot_wide2:{...KINDS.wide,or:1,no:1},ot_pub:{n:'The Black Friar',W:9.6,D:9.6,fl:3,use:'pub',top:'twin',or:1,no:2}};
Object.assign(OT,{ch_neck:{W:6.2,D:10,fl:4,use:'home',flat:1,gable:'neck',no:0},ch_bell:{W:5.6,D:10,fl:4,use:'home',flat:1,gable:'bell',no:1},ch_step:{W:6.6,D:10,fl:4,use:'shop',flat:1,gable:'step',no:4},ch_corn:{W:7.2,D:10,fl:5,use:'home',flat:1,gable:'cornice',no:2},ch_slim:{W:4.9,D:10,fl:5,use:'home',flat:1,gable:'neck',no:3},ch_shop:{W:7.2,D:10,fl:4,use:'shop',flat:1,gable:'bell',no:0}});
// The other quarters of the city, from the same bones. lf: lofts with cast-iron fronts, all column and glass, a water tank on the roof. bs: brownstones
// with bay windows under a heavy cornice. pt: painted houses. md: modern houses of white plaster and concrete with ribbon windows and balconies.
Object.assign(OT,{lf_wide:{W:12.6,D:12,fl:5,use:'shop',iron:1,no:1},lf_mid:{W:9.8,D:12,fl:6,use:'shop',iron:1,no:0},lf_slim:{W:7.4,D:12,fl:5,use:'home',iron:1,no:2},lf_corner:{W:12.6,D:12,fl:6,use:'shop',iron:1,no:4},
  bs_bay:{W:6.8,D:11,fl:4,use:'home',or:1,brown:1,no:1},bs_flat:{W:6.2,D:11,fl:4,use:'home',brown:1,no:3},bs_two:{W:9.4,D:11,fl:4,use:'home',or:2,brown:1,no:2},bs_shop:{W:7.4,D:11,fl:4,use:'shop',brown:1,no:3},
  pt_step:{W:6.2,D:10,fl:3,use:'home',gable:'cornice',no:4},pt_shop:{W:7.2,D:10,fl:4,use:'shop',gable:'cornice',no:5},pt_bell:{W:5.8,D:10,fl:4,use:'home',gable:'cornice',or:1,no:1},pt_cafe:{n:'The Yellow Door',W:9.4,D:10,fl:3,use:'pub',gable:'cornice',no:2},
  md_white:{W:13.4,D:12,fl:5,use:'shop',mod:1,no:1},md_slab:{W:9.6,D:12,fl:7,use:'home',mod:1,no:4},md_wood:{W:11.4,D:12,fl:4,use:'home',mod:1,no:0},md_tall:{W:13.4,D:12,fl:8,use:'shop',mod:1,no:3}});
const QUARTER={lf:['loftrow','Loft house'],bs:['brownrow','Brownstone'],pt:['paintrow','Painted house'],md:['modernrow','Modern house'],ch:['canal','Canal house']},quarter=k=>QUARTER[k.slice(0,2)];
for(const k in OT)if(quarter(k)&&k[0]+k[1]!=='ch'){OT[k].flat=1;OT[k].n||=quarter(k)[1];OT[k].skin=OT[k].iron?'painted_wood':OT[k].mod?'plaster':OT[k].brown?ST:'plaster'}
for(const k in OT)OT[k].n||=OT[k].flat?'Canal house':'Old town house';
const ADS=[['GARMENTS','BUTTONS & THREAD'],['PIANOS','TUNED AND SOLD'],['HARROW STEEL','SINCE 1888'],['FLOUR','MILLED ON THE RIVER'],['OLD ALE','BREWED IN HARROW'],['FRESH BREAD','TWICE A DAY'],['ROOMS','BY THE WEEK'],['HATS','FOR EVERY HEAD'],['COAL & ICE','DELIVERED']];
const TRADES=['records','clothes','pawn','deli','noodle','pizza'],NAMES={records:'WAX & NEEDLE',clothes:'THREAD & CO',pawn:'OLD GOLD',deli:'LANE GROCER',noodle:'NOODLE BAR',pizza:'BRICK OVEN'};
function furnish(b,q,use,i,n){const r=b.r,P=b.P,K=SHOPKIT;if(use==='shop'){const t=TRADES[(b.no0||0)%TRADES.length];K.shop[t](b,q);for(const w of[1.6,1.3,1])if(!b.pieces.some(p=>p.fk==='till'))b.along(q,F.till(r,P,w),{});K.dressShop(b,q,t);K.tubes(b,q);return}
  b.prep(q);const al=(k,o,...a)=>F[k]&&b.along(q,F[k](r,P,...a),o||{}),W=q.x1-q.x0,mx=(q.x0+q.x1)/2+.5;
  if(use==='pub'){al('bottleshelf',{s:'x1'},2.2);b.along(q,F.till(r,P,1.6),{s:['z0','x1']});const bar=b.center(q,F.coffeebar?F.counter(r,P,2.6):F.table(r,P),q.x1-2,.2,H2,{m:0});for(const z of[1.6,-.2,2.9])if(b.center(q,F.round(r,P,.8),-.6,z,0,{m:.2}))for(const s of[-1,1])b.center(q,F.stool(r,P,.46,'#4a3222'),-.6+s*.72,z,0,{m:-.1});al('booth',{s:'z1'});al('booth',{s:'x1'});al('jukebox');al('fireplace',{s:'z0'});for(let k=0;k<4;k++)al('picture',0,.6,.5);al('clock');lamp(b,mx-1,q.y0+2.4,1,12)}
  else if(use==='hall'){al('coatrack',{corner:1});al('mirror',0,.6,1);al('shoerack');al('bike');al('picture',0,.7,.5);al('picture',0,.5,.6);al('plant',{corner:1});al('heater');b.center(q,F.runner(r,P,1.1,2.6,'#5a2a2a'),mx,1.6,0,{force:1});b.lightOf(q)}
  else if(i===n-1){for(const[k,...a]of[['bed',1.4],['night'],['wardrobe'],['dresser'],['bookshelf'],['frame']])al(k,k==='bed'?{corner:1}:0,...a);b.untangle(q);b.lightOf(q)}
  else if(i%2){for(const[k,...a]of[['fireplace'],['sofa',1.7],['armchair'],['bookshelf'],['tv'],['floorlamp'],['picture',.8,.6]])al(k,k==='floorlamp'?{corner:1}:0,...a);b.center(q,F.rug(r,P,2.2,1.5),mx,(q.z0+q.z1)/2,0,{force:1});b.untangle(q);b.lightOf(q)}
  else{for(const[k,...a]of[['fridge'],['counter',1.2],['sink'],['stove'],['shelfwall'],['bookshelf'],['picture',.6,.5]])al(k,/fridge|counter|sink|stove/.test(k)?{s:'z0'}:0,...a);b.seek(q,F.round(r,P,.9),0,{m:.6});b.untangle(q);b.lightOf(q)}}
// a flat brick arch with a keystone over a tall white sash
const flatHead=(P,u,y,w,h,o={})=>{P(ST,'@trim',u,y+.1,.03,w+.26,.2,.09);P(ST,'@trim',u,y+.13,.06,.18,.3,.1);if(o.sill!==0)P(ST,'@trim',u,y-h-.05,.06,w+.26,.1,.16);for(const k of[-1,1])P('painted_wood',o.sash,u+k*(w/2+.03),y-h/2,.02,.08,h,.07,{snd:'wood'})};
function house(s){const p=OT[s.id0||s.plan],no=p.no||0,b=start(s,p.n,p.W,p.D,p.fl,p.flat?p.skin||'brick':matOf(s.plan)),CI=p.iron,MO=p.mod,SASH=CI||MO?'#23272a':p.brown?'#2b2320':'#ece8dc',FL=p.flat,DK=FL?'#5a5650':L.dk,r=b.r,w=p.W/2,d=p.D/2,t=.32,F0=3.3,n=p.fl,wl=b.wl,P=wallKit(b,0,d,0),S={x:-w+t+.12,zb:.9,w:1,open:1},qs=[],shop=p.use!=='home';b.no0=no;
  if(FL){b.lite.sash=SASH}const head=(P,u,y,w,h,o)=>MO?0:FL?flatHead(P,u,y,w,h,{sill:o.sill,sash:SASH}):lancet(P,u,y,w,h,o);const bays=max(2,round(p.W/2.35)),bw=(p.W-.5)/bays,X=i=>-w+.25+bw*(i+.5),db=p.use==='home'?bays-1:bays>2?bays>>1:1,dx=X(db),sg=(NAMES[TRADES[no%6]]);
  const orb=p.or===2?[0,bays-1]:p.or===1?[bays>2?bays>>1:0]:[],ow=min(1.7,bw-.45);
  for(let i=0;i<n;i++){const y=B0+F0*i,hole=i?b.holeOf(S,F0):null,use=i?'flat':p.use==='home'?'hall':p.use,wc=i||p.use==='home'?['plaster',['#d9d2c0','#cfc4ae','#c3c8bd','#d8c8b4'][(no+i)%4]]:p.use==='pub'?['wood_grain','#5a3c28']:SHOPKIT.WALLS[TRADES[no%6]];
    const q=room(b,use==='flat'?['room ','kitchen '][1-i%2]+(i+1):use,use==='shop'?'sales':use==='pub'?'sales':i===n-1?'bed':i%2?'living':'kitchen',i,-w+t,w-t,-d+t,d-t,y,y+F0-.2,wc,i?['floor_wood','#7a5438']:p.use==='shop'?['tile_checker','#fff']:['floor_wood','#6a4830']);
    deck(b,-w+t,w-t,-d+t,d-t,y,hole,i?'floor_wood':p.use==='shop'?'tile_checker':'floor_wood',i?'#7a5438':p.use==='shop'?'#ffffff':'#6a4830','plaster','#d8d2c4',i?{snd:'wood'}:{});if(!i)b.bb(ST,DK,-w,w,-.9,B0-.21,-d,d,{sup:'found',hp:1e9,snd:'concrete',b:0});
    const f=[];if(!i){for(let k=0;k<bays;k++)f.push(k===db?door(X(k),1.15,2.2,{dc:undefined,dm:'painted_wood',...(shop?{glass:p.use==='shop'?1:0}:{})}):win(X(k),bw-.5,shop?.62:.95,2.35,shop?2:2,{r:shop?1:2}))}
    else for(let k=0;k<bays;k++)f.push(orb.includes(k)&&i<n-(p.top==='crest'?0:1)?{c:X(k),w:ow,v0:.45,v1:2.55,type:'slit',or:1}:MO?win(X(k),bw-.12,.75,1.75,1,{r:1}):CI?win(X(k),bw-.5,.55,2.45-i*.06,2,{r:2}):win(X(k),min(FL?1.15:1.25,bw-.62),FL?.6:.75,FL?2.5-i*.1:2.05,2,{r:2}));
    const back=i?[win(w*.45,1,.85,2.1),win(-w*.4,.8,1.1,2.1)]:[door(w*.4,.95,2.1,{dc:'#3c4a44',dm:MP}),win(-w*.35,.8,1.2,2.1)],side=[win(d*.45,.8,1,2.1)];
    walls(b,q,-w,w,-d,d,y,F0,t,{z1:f,z0:back,x1:side},wl,{hp:190,each:(sd,A,yaw,Ln,l)=>{if(sd==='z1')return;const Q=wallKit(b,A[0]+t/2*sin(yaw),A[1]+t/2*cos(yaw),yaw);for(const o of l)if(o.type==='win'){const m=(o.u0+o.u1)/2,W=o.u1-o.u0;Q(ST,'@trim',m,y+o.v1+.1,.02,W+.3,.2,.08);Q(ST,'@trim',m,y+o.v0-.06,.05,W+.3,.11,.14)}}});
    for(let k=0;k<bays;k++){const o=f[k],u=X(k);if(o.type==='win')head(P,u,y+o.v1,o.w,o.v1-o.v0,i?{rise:o.w*.72,mull:1}:{rise:min(.72,o.w*.5),t:.16,d:.16,mull:1});else if(o.type==='door')head(P,u,y+2.24,1.2,2.24,{rise:.8,t:.24,d:.26,sill:0,rose:p.use==='home'})}
    // flower boxes under the windows one sees from the street, geraniums over the edge
    if(i&&i<(p.brown||!FL?2:3)&&!CI&&!MO)for(let k=0;k<bays;k++){const o=f[k],u=X(k),e=min(.7,o.w/2+.04);if(o.or||(k+i+no)%2&&bays>2)continue;const h=y+o.v0-.14,z=d+.2,g={...TR,hp:14,snd:'foliage'},C=['#b8283a','#d8586a','#e8e0d4','#c8472c','#8a4a9a'][(no+i)%5];b.bb('painted_wood',p.brown?'#2b2320':'@door',u-e,u+e,h-.1,h+.12,z-.13,z+.13,{...TR,snd:'wood'});for(let j=0;j<13;j++){const a=(j*7.3+k*2.1+no)%6.28,v=(j%3)/2,q=u+e*(-.9+j*.15);b.add('box','foliage',['#4f6f38','#5d7d3e','#456232'][j%3],.2,.02,.13,q,h+.2-v*.26+sin(a*3)*.05,z-.04+v*.2,{...g,r:[.5+cos(a)*.7+v*.5,a,sin(a)*.6]})}for(let j=0;j<11;j++){const a=(j*5.1+k+no*1.7)%6.28,v=(j*2%5)/4;b.add('box','foliage',j%4===3?'#f0d9d4':C,.075,.05,.075,u+e*(-.86+j*.172),h+.31-v*.3+sin(a*2)*.03,z+.02+v*.2,{...g,r:[a,a*2,.4]})}}
    if(i&&!FL)course(b,-w-.04,w+.04,y-.1,d,.18,.14);if(i<n-1)b.liteStair(S,y,F0,[q]);if(i)b.liteRail(hole,y,[q],i===n-1);b.prep(q);qs.push([q,use,i])}
  // iron fronts: round columns between the windows and a moulded beam at every floor. Modern ones: the floors reach out as slabs, balconies with glass
  if(CI)for(let i=0;i<n;i++){const y=B0+F0*i;for(let k=0;k<=bays;k++){const u=-w+.25+bw*k,e=k===0?.1:k===bays?-.1:0;b.add('cyl',MP,'@trim',.26,F0-.62,.26,u+e,y+F0/2-.05,d+.13,{...TR,snd:'metal'});for(const[v,q]of[[.16,.36],[F0-.42,.38]])b.bb(MP,'@trim',u+e-q/2,u+e+q/2,y+v-.09,y+v+.09,d,d+.31,{...TR,snd:'metal'})}b.bb(MP,'@trim',-w-.04,w+.04,y+F0-.32,y+F0-.06,d,d+.3,{...TR,snd:'metal'});b.bb(MP,'@trim',-w-.08,w+.08,y+F0-.06,y+F0+.04,d,d+.42,{...TR,snd:'metal'})}
  if(MO)for(let i=1;i<n;i++){const y=B0+F0*i,s=(i+no)%2?1:-1,a=s>0?0:-w+.2,c=s>0?w-.2:0;b.bb('concrete','@trim',-w-.05,w+.05,y-.24,y+.02,d,d+.22,{...TR,snd:'concrete'});b.bb('concrete','@trim',a,c,y-.16,y+.02,d+.2,d+1.05,{sup:'floor',hp:160,b:0,snd:'concrete'});b.bb('plastic','#9fb4b8',a+.04,c-.04,y+.1,y+1,d+1,d+1.02,{...TR,g:1,snd:'glass',hp:5,nocol:0});b.bb(MP,SASH,a,c,y+1,y+1.05,d+.98,d+1.04,{...TR,snd:'metal'});for(const x of[a,c])b.bb(MP,SASH,x-.02,x+.02,y,y+1.03,d+.2,d+1.03,{...TR,snd:'metal'})}
  if(MO)b.bb('wood_grain','@accent',X(db)-bw/2+.05,X(db)+bw/2-.05,B0+2.36,B0+F0-.3,d,d+.06,{...TR,snd:'wood'});
  // oriels: a glazed bay of stone and lead on a corbel
  for(const k of orb){const u=X(k),e=ow/2+.16,y0=B0+F0,y1=B0+F0*(n-(p.top==='crest'?0:1)),z=d,o=.72;for(let j=0;j<4;j++)b.bb(ST,'@trim',u-e*(1-j*.2),u+e*(1-j*.2),y0+.18-j*.24,y0+.42-j*.24,z,z+o*(1-j*.24),TR);
    for(let i=1;B0+F0*i<y1-.1;i++){const y=B0+F0*i;b.bb(ST,'@trim',u-e,u+e,y+.4,y+.62,z-t,z+o,{sup:'floor',hp:120,b:0,snd:'concrete'});b.bb(ST,'@trim',u-e,u+e,y+2.42,y+2.72,z-.02,z+o,{...TR,hp:90});if(y+F0<y1-.1)b.bb(wl[0],wl[1],u-e+.03,u+e-.03,y+2.72,y+F0+.4,z,z+o-.03,{...TR,hp:90});
      for(const s of[-1,1]){b.bb(ST,'@trim',min(u+s*e,u+s*(e-.13)),max(u+s*e,u+s*(e-.13)),y+.62,y+2.42,z+o-.14,z+o,TR);b.bb('plastic','#7f949c',u+s*(e-.07)-.01,u+s*(e-.07)+.01,y+.62,y+2.42,z,z+o-.14,{...TR,g:1,snd:'glass',hp:5,nocol:0})}
      b.bb('plastic','#7f949c',u-e+.13,u+e-.13,y+.62,y+2.42,z+o-.08,z+o-.06,{...TR,g:1,snd:'glass',hp:5,nocol:0});for(const v of[-1,1])b.bb(ST,'@trim',u+v*e/3-.04,u+v*e/3+.04,y+.62,y+2.42,z+o-.12,z+o-.02,TR);b.bb(ST,'@trim',u-e+.1,u+e-.1,y+1.7,y+1.78,z+o-.12,z+o-.02,TR)}
    if(p.top!=='crest'){b.add('box','slate','@roof',2*e+.2,.08,hypot(o+.1,.6),u,y1+.02,z+o/2,{...TR,r:[atan2(.6,o+.1),0,0]});b.bb(ST,'@trim',u-e,u+e,y1-.58,y1-.2,z,z+o,TR)}
    else{b.bb(wl[0],wl[1],u-e+.02,u+e-.02,y1-.58,y1+.1,z,z+o-.02,TR);cresting(b,u-e,u+e,y1+.1,z+o);for(const s of[-1,1])pinnacle(b,u+s*(e-.1),y1+.7,z+o-.12,.22,1.1)}}
  // shop front of dark painted wood with the name in gilt, or an iron railing and steps at a home
  const top=B0+F0*n;if(shop){const y=B0+2.78,nm=p.use==='pub'?p.n.toUpperCase():sg;b.sign(nm,0,y+.16,d+.2,min(p.W-.9,nm.length*.36+.8),.4,{c:b.ac,tc:'#e6c878',e:.25});P('painted_wood',b.ac,0,B0+2.72+.24,.09,p.W-.5,.52,.12);hang(b,X(db===0?bays-1:0)-bw*.42,B0+3.55,d+.05,p.use==='pub'?'PINTS':sg.split(' ')[0],b.ac)}
  else{for(let u=-w+.35;u<dx-.85;u+=.2)iron(b,u-.012,u+.012,B0,B0+.95,d+.62,d+.644);if(dx-.85>-w+.5)iron(b,-w+.3,dx-.85,B0+.92,B0+.97,d+.61,d+.65);b.porchLight(dx-.85,B0+2.1,d+.05)}
  if(B0>.12)b.steps(dx,d,1.5,B0);
  if(p.brown)for(const x of[dx-.95,dx+.95]){for(let j=0;j<3;j++)b.bb(ST,'@trim',x-.12,x+.12,-.3,B0+.72-j*.22,d+.1+j*.38,d+.48+j*.38,TR);b.add('sph',ST,'@trim',.3,.3,.3,x,B0+.95,d+.3,TR)}
  if(!FL)for(const x of[-w+.22,w-.22])pier(b,x,d,top-.2);course(b,-w,w,-.3,d,.75,.1,DK);
  // roof and gable
  const rf=['slate','@roof'],wm=wl,in_=['plaster','#cfc8b8'];deck(b,-w+t,w-t,-d+t,d-t,top,null,'floor_wood','#6a4a34','plaster','#d8d2c4',{sup:'roof',hp:120});
  const gables=(x0,x1)=>{const hw=(x1-x0)/2,c=(x0+x1)/2,h=hw*1.55;b.roof('z',[[x0,0],[c,h],[x1,0]],-d,d,top,.12,-.02,rf[0],rf[1],{inner:in_,wall:wm,noTrim:1});
    const zf=d,N=p.top==='crow'?0:5;if(N)for(let k=0;k<N;k++){const y0=top+h*k/N-.1,y1=top+h*(k+1)/N+.42,e=hw*(1-k/N)+.04,e2=hw*(1-(k+1)/N)-.02;for(const s of[-1,1]){const a=c+s*max(e2,.18),q=c+s*e;b.bb(wm[0],wm[1],min(a,q),max(a,q),y0,y1,zf-.3,zf+.06,{sup:'wall',hp:120,b:0});b.bb(ST,'@trim',min(a,q)-.05,max(a,q)+.05,y1,y1+.1,zf-.36,zf+.13,TR)}if(k===N-1){b.bb(wm[0],wm[1],c-.3,c+.3,y0,y1+.35,zf-.3,zf+.06,{sup:'wall',hp:120,b:0});pinnacle(b,c,y1+.35,zf-.12,.3,1.5)}}
    else{const l=hypot(hw,h)+.25,a=atan2(h,hw);for(const s of[-1,1]){b.add('box',ST,'@trim',l,.16,.42,c+s*(hw/2+.05),top+h/2+.2,zf-.12,{...TR,r:[0,0,-s*a]});for(let k=1;k<5;k++)b.add('box',ST,'@trim',.2,.3,.16,c+s*hw*(1-k/5),top+h*k/5+.42,zf-.12,{...TR,r:[0,0,-s*a+.4]})}pinnacle(b,c,top+h+.1,zf-.12,.34,1.9)}
    const G=(m,k,u,...a)=>P(m,k,u+c,...a);if(hw>2)lancet((m,k,u,...a)=>P(m,k,u+c,...a),0,top+h*.36,hw*.42,h*.3,{rise:hw*.36,mull:1,rose:1});for(const x of[x0+.2,x1-.2])pinnacle(b,x,top-.25,d+.02,.32,1.9);return top+h};
  let hh;if(p.top==='crest'){const X0=-w,z0=-d;hh=top+2.6;const hz=d-1.0;b.roof('x',[[-d,0],[-d+1.9,2.3],[hz-1.9,2.3],[hz,0]],-w,w,top,.12,0,rf[0],rf[1],{inner:in_,wall:wm,noTrim:1});b.bb(wm[0],wm[1],-w,w,top,top+.6,d-.3,d,{sup:'wall',hp:140,b:0});cresting(b,-w,w,top+.12,d);for(const x of[-w+.2,w-.2])pinnacle(b,x,top+.5,d-.05,.36,2.1);
      for(const k of[...Array(bays).keys()]){if(k%2)continue;const u=X(k);b.bb(rf[0],rf[1],u-.75,u+.75,top+.2,top+1.9,hz-1.3,hz-.12,{sup:'roof',hp:70,b:0});lancet(wallKit(b,0,hz-.12,0),u,top+1.55,.8,.8,{rise:.5,sill:0});for(const s of[-1,1])b.add('box',rf[0],rf[1],1.25,.1,1.5,u+s*.42,top+2.3,hz-.65,{...TR,r:[0,0,-s*.85]})}}
  else if(FL)hh=dutch(b,p,w,d,top,wl,rf);
  else if(p.top==='twin')hh=max(gables(-w,0),gables(0,w));else hh=gables(-w,w);
  // a round turret on the corner, from the first floor up
  if(p.tur){const x=w-.25,z=d-.25,R=1.25,y0=B0+F0;for(let j=0;j<4;j++)b.add('cyl',ST,'@trim',2*R*(1-j*.22),.34,2*R*(1-j*.22),x,y0-.15-j*.32,z,TR);b.add('cyl',wl[0],wl[1],2*R,top+1.6-y0,2*R,x,(top+1.6+y0)/2,z,{sup:'wall',hp:400,b:0});for(let i=1;i<=n;i++){const y=B0+F0*i;b.add('cyl',ST,'@trim',2*R+.18,.18,2*R+.18,x,y,z,TR);if(i<n)for(const a of[.15,1.42]){const Q=wallKit(b,x+sin(a)*(R-.03),z+cos(a)*(R-.03),a);Q('plastic','#12171a',0,y+1.5,.03,.5,1.2,.05,{snd:'glass'});for(const s of[-1,1])Q(ST,'@trim',s*.3,y+1.5,.04,.1,1.3,.1);Q(ST,'@trim',0,y+2.2,.04,.72,.16,.12);Q(ST,'@trim',0,y+.84,.06,.72,.12,.16)}}
    b.add('cyl',ST,'@trim',2*R+.36,.3,2*R+.36,x,top+1.65,z,TR);spire(b,rf[0],rf[1],2*R+.5,5.2,x,top+1.8,z,'ceramic');b.add('cyl',MP,IRON,.05,1.4,.05,x,top+7.2,z,{...TR,snd:'metal'});hh=max(hh,top+8)}
  // chimney stacks with pots
  if(!MO&&!CI)for(const z of[-d+1.2,.4]){const x=(z>0?1:-1)*(w-.42);b.bb(wl[0],wl[1],x-.4,x+.4,top-.2,hh+(p.tur?-4.4:.3),z-.62,z+.62,{sup:'roof',hp:170,b:0});const y=hh+(p.tur?-4.4:.3);b.bb(ST,'@trim',x-.48,x+.48,y,y+.16,z-.7,z+.7,TR);for(const k of[-.38,0,.38])b.add('cyl','plastic','#a2583c',.22,.5,.22,x,y+.4,z+k,{...TR,snd:'ceramic'})}
  // painted advertisements on the side walls, where a corner or a gap shows them
  if(FL&&!MO&&p.fl>3){const A=ADS[(no+(CI?0:p.brown?6:3))%ADS.length],y=B0+F0*2+.6,bg=['#2f4a5c','#7a2f26','#3c5a40','#8a6a2c','#40384a'][(no+p.fl)%5];for(const s of[-1,1]){const o={...TR,snd:'wood',r:[0,s*H2,0]},x=s*(w+.012);b.add('box','painted_wood',bg,d*1.62,4.1,.02,x,y+1.7,-.2,o);b.add('box','painted_wood','#e6dcc0',d*1.5,.09,.026,x,y+3.5,-.2,o);b.add('box','painted_wood','#e6dcc0',d*1.5,.09,.026,x,y-.1,-.2,o);A.forEach((t,j)=>{const l=min(d*1.5,t.length*(j?.62:.86));b.add('box','painted_wood',bg,l,j?.75:1.05,.028,x,y+2.45-j*1.35,-.2,{...o,txt:t,tc:j?'#e9c46a':'#f1e7cc',e:.02})})}}
  for(const[q,u,i]of qs)furnish(b,q,u==='shop'?'shop':u,i,n);
  return end(b,hh+2,-w-.05,w+(p.tur?1.1:.05),-d-.3,d+1.2,dx)}

// The gable of a canal house stands in front of the roof like a screen: neck, bell, steps, or a straight cornice. A beam to hoist things in
function flatTop(b,p,w,d,top,wl){const c=p.mod?'@trim':'@trim',C='concrete',o={sup:'wall',hp:140,b:0};b.bb(C,'#77736b',-w,w,top,top+.14,-d,d,{sup:'roof',hp:260,b:0,snd:'concrete'});for(const s of[-1,1]){b.bb(wl[0],wl[1],min(s*w,s*(w-.24)),max(s*w,s*(w-.24)),top+.14,top+.8,-d,d,o);b.bb(wl[0],wl[1],-w+.24,w-.24,top+.14,top+.8,s>0?d-.24:-d,s>0?d:-d+.24,o)}b.bb(C,c,-w-.05,w+.05,top+.8,top+.88,-d-.05,-d+.3,TR);
  if(p.mod){b.bb(C,c,-w-.08,w+.08,top+.8,top+.92,d-.3,d+.1,TR);const x=-w*.35;b.bb('plaster','@wall',x-1.6,x+1.6,top+.14,top+2.7,-3.4,.2,{sup:'roof',hp:200,b:0});b.bb(C,c,x-1.8,x+1.8,top+2.7,top+2.86,-3.6,.4,{...TR});for(let i=0;i<3;i++){b.bb('wood_grain','#7d5a3a',w-1.7,w-.6,top+.14,top+.72,1.2-i*2.1,2.6-i*2.1,{sup:'roof',nocol:0,hp:60,b:0});b.add('sph','foliage','#4d6b35',1.1,.9,1.4,w-1.15,top+1.02,1.9-i*2.1,{...TR,hp:12,snd:'foliage'})}return top+2.9}
  // the cornice of the iron fronts and the brownstones: brackets under a deep shelf
  const K=p.brown?'@accent':'@trim',M=p.brown?'painted_wood':MP,T={...TR,snd:p.brown?'wood':'metal'};b.bb(M,K,-w-.05,w+.05,top-.15,top+.75,d,d+.16,T);b.bb(M,K,-w-.12,w+.12,top+.75,top+1,d-.24,d+.72,T);b.bb(M,K,-w-.06,w+.06,top+.62,top+.75,d,d+.5,T);const m=max(5,round(w*1.6));for(let i=0;i<=m;i++){const x=-w+.14+(2*w-.28)*i/m;b.bb(M,K,x-.08,x+.08,top-.05,top+.62,d+.1,d+.44,T)}
  if(p.iron){b.add('wedge',M,K,1.5,.6,.3,.75,top+1.28,d,{...T,r:[0,0,0]});b.add('wedge',M,K,1.5,.6,.3,-.75,top+1.28,d,{...T,r:[0,PI,0]});const X=-w*.3,Z=-d*.4,Y=top+2.3;for(const s of[-1,1])for(const t of[-1,1])b.bb(MP,'#3a3634',X+s*.95-.07,X+s*.95+.07,top+.14,Y,Z+t*.95-.07,Z+t*.95+.07,{sup:'roof',hp:120,b:0,snd:'metal'});b.bb(MP,'#3a3634',X-1.2,X+1.2,Y,Y+.12,Z-1.2,Z+1.2,{sup:'roof',hp:120,b:0,snd:'metal'});b.add('cyl','wood_worn','#7a6248',2.7,2.6,2.7,X,Y+1.42,Z,{sup:'roof',hp:160,b:0,snd:'wood'});for(const v of[.5,1.4,2.3])b.add('cyl',MP,'#3a3634',2.76,.05,2.76,X,Y+v,Z,{...TR,snd:'metal'});b.add('cone','wood_worn','#5a4a3a',3,.95,3,X,Y+3.18,Z,{...TR,snd:'wood'});return Y+3.6}
  return top+1}
function dutch(b,p,w,d,top,wl,rf){if(p.iron||p.brown||p.mod)return flatTop(b,p,w,d,top,wl);const hw=w,h=hw*1.25,P=wallKit(b,0,d,0),T0='@trim',scr=(e,y0,y1)=>{b.bb(wl[0],wl[1],-e,e,y0,y1,d-.3,d+.02,{sup:'wall',hp:130,b:0});for(const s of[-1,1])b.bb(ST,T0,min(s*e,s*(e+.12)),max(s*e,s*(e+.12)),y0,y1+.04,d-.33,d+.07,TR)};
  const back=d-.28;b.roof('z',[[-w,0],[0,h],[w,0]],-d,back,top,.12,-.02,rf[0],rf[1],{inner:['plaster','#cfc8b8'],wall:wl,noTrim:1});let H=h+.5;
  if(p.gable==='neck'){scr(w-.14,top,top+.7);for(const s of[-1,1]){b.add('wedge',ST,T0,w*.5,h*.52,.22,s*w*.72,top+.7+h*.26,d-.12,{...TR,r:[0,s>0?0:PI,0]});b.add('cyl',ST,T0,.5,.2,.5,s*(w-.3),top+.95,d-.12,{...TR,r:[H2,0,0]})}scr(w*.48,top+.7,top+h+.2);for(const s of[-1,1])b.add('wedge',ST,T0,w*.56,.55,.4,s*w*.28,top+h+.48,d-.1,{...TR,r:[0,s>0?0:PI,0]});b.bb(ST,T0,-w*.58,w*.58,top+h+.1,top+h+.24,d-.36,d+.14,TR);b.add('sph',ST,T0,.3,.4,.3,0,top+h+.95,d-.12,TR);H=h+1.2}
  else if(p.gable==='bell'){const E=[1,.93,.80,.64,.52,.46,.42,.36,.24];E.forEach((k,i)=>scr(w*k-.12,top+h*1.12*i/9,top+h*1.12*(i+1)/9));b.add('sph',ST,T0,.7,.5,.24,0,top+h*1.12+.1,d-.14,TR);H=h+.9}
  else if(p.gable==='cornice'){scr(w-.12,top,top+.9);b.bb('painted_wood','#ece6d6',-w-.05,w+.05,top+.55,top+.95,d-.3,d+.42,{...TR,snd:'wood'});for(let i=0;i<=6;i++)b.bb('painted_wood','#ece6d6',-w+.2+(2*w-.4)*i/6-.09,-w+.2+(2*w-.4)*i/6+.09,top+.1,top+.55,d,d+.3,{...TR,snd:'wood'});b.bb(wl[0],wl[1],-.7,.7,top+.95,top+h+.1,d-.3,d-.02,{sup:'wall',hp:100,b:0});for(const s of[-1,1])b.add('wedge','painted_wood','#ece6d6',.95,.5,.4,s*.475,top+h+.35,d-.12,{...TR,snd:'wood',r:[0,s>0?0:PI,0]});H=h+.7}
  else{for(let i=0;i<6;i++)scr(w*(1-i/6)-.1,top+h*i/6,top+h*(i+1)/6+.35);H=h+.6}
  const y=top+h*.42;P('plastic','#12171a',0,y,.03,.9,1.5,.05,{snd:'glass'});P('painted_wood','#ece8dc',0,y,.05,.07,1.5,.06);P('painted_wood','#ece8dc',0,y,.05,.9,.07,.06);for(const s of[-1,1])P('painted_wood','@door',s*.68,y,.05,.42,1.5,.05,{snd:'wood'});b.bb(WW,'#3a2a1e',-.09,.09,y+1.15,y+1.35,d-.2,d+1.2,{...TR,hp:90,snd:'wood'});b.add('cyl',MP,IRON,.16,.05,.16,0,y+1.02,d+1.05,{...TR,snd:'metal',r:[0,0,H2]});return top+H}

export const OLDTOWN={};for(const k in OT)OLDTOWN[k]=s=>house({...s,plan:k});
const BIG=makeMinster({start,end,lancet,wallKit,pinnacle,pier,course,cresting,iron,house});Object.assign(OLDTOWN,BIG);
export const OLDTOWN_PLANS=[...Object.keys(BIG).map(k=>[k,[k],'goths']),...Object.keys(OT).map(k=>[k,[quarter(k)?.[0]||'oldtown',k],quarter(k)?quarter(k)[0]:matOf(k)==='brick'?'gothb':'goths'])];
// what is sold on the ground floor: plan -> trade
export const TRADE={};for(const k in OT)if(OT[k].use!=='home')TRADE[k]=OT[k].use==='shop'?TRADES[(OT[k].no||0)%6]:'pub';
