// What the player hears of things that move or stand near: other people's footsteps, tyres on loose ground, kerbs, leaves of the
// nearest tree, ivy and bushes that are brushed by a hand, a tool, a bullet or a car, and how big the room is.
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,LOOSE={gravel:'roll_gravel',dirt:'roll_gravel',litter:'roll_grass',forest_floor:'roll_grass',leaves:'roll_grass',grass_ground:'roll_grass',grass:'roll_grass',moss:'roll_grass',snow:'roll_grass'};
const HARD=/^(asphalt|concrete|sidewalk|road_paint)$/;
export class Hear{
  constructor(W,sfx,occ){this.W=W;this.s=sfx;this.occ=occ;this.t=0;this.roll={};this.last=new Map();this.tree=null;}
  // leaves at a point: ivy on this wall, fence or pole. e: what was touched
  ivy(e,p){const own=e?.B?.L||e?.B?.rec,l=own&&this.W.worn?.by?.get(own);if(!l)return false;for(const c of l)if(!c.off&&Math.abs(c.p[0]-p.x)<.5&&Math.abs(c.p[1]-p.y)<.6&&Math.abs(c.p[2]-p.z)<.5)return true;return false;}
  brushIvy(e,p,v=1){if(this.ivy(e,p))this.W.sfx.play('ivy_brush',{p,v});}
  // plants whose patch of 8 m touches a circle
  *plants(x,z,r){const g=this.W.underGrid;for(let i=(x-r)>>3;i<=(x+r)>>3;i++)for(let j=(z-r)>>3;j<=(z+r)>>3;j++){const a=g.get(i+','+j);if(a)yield*a;}}
  // the first bush, fern or tuft on a line: d a unit vector
  leaf(o,d,max,st=.3){for(let t=.3;t<=max;t+=st){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;for(const u of this.plants(x,z,.6)){const r=Math.max(.18,(u.r||.5)*u.s*.8);if(y>u.y-.05&&y<u.y+Math.max(.4,(u.h||.9)*u.s)&&Math.abs(u.x-x)<r&&Math.abs(u.z-z)<r)return{u,p:{x,y,z}};}}return null;}
  rustle(h,v=1){this.W.sfx.thing(this.kind(h.u),{p:h.p,v});}
  kind(u){return u.k==='deadBranch'?'deadBranch':['corn','bush','reed','flower','fern','wheat','grass','shrub','hedge'].includes(u.k)?u.k:'bush';}
  // a blow or a bullet in the ground
  ground(s,kind,p){const S=this.W.sfx,hard=HARD.test(s);if(kind==='shot'){S.play(hard?'bullet_concrete':'bullet_dirt',{p,v:s==='snow'?.45:1});}else{if(hard)S.impact('concrete',.8,{p});S.tool(kind,hard?'concrete':'dirt',{p,v:hard?1:.8});if(!hard)S.impact('dirt',s==='snow'?.3:.7,{p});}
    if(!hard)S.step(s,{p,land:kind==='shot'?.1:.4,self:false});}
  // what a car runs into: the material that gives the crash its sound
  struck(v,at){let m=null,z=-1;this.W.phys.obb(at,v.q,[v.size[0]*.55,.55,.9],e=>{if(e.v===v||e.t==='player')return;if(e.t==='car')m='metal';else if(m!=='metal'){const k=e.t==='tree'?9:e.t==='piece'?e.p.s[0]*e.p.s[1]*e.p.s[2]:e.t==='door'?.1:e.t==='debris'?.01*e.size:-1;if(k>z){z=k;m=e.t==='tree'?(e.snd==='concrete'?'stone':'tree'):e.p?.snd||e.snd;}}});return m||(this.W.t-(v.bt||-9)<.6?v.bm:null);}
  tick(dt){const W=this.W,s=this.s;if(!s.ready)return;const c=W.cam.position;
    // people walking by
    if(W.people&&W.play)for(const q of W.people.list){if(q.rag||q.gone)continue;const dx=q.x-c.x,dz=q.z-c.z,d2=dx*dx+dz*dz;let m=this.last.get(q);if(d2>484){if(m)this.last.delete(q);continue;}if(!m){this.last.set(q,{x:q.x,z:q.z,d:0});continue;}const v=Math.hypot(q.x-m.x,q.z-m.z);m.x=q.x;m.z=q.z;if(v>1)continue;m.d+=v;const run=v>dt*2.6;if(m.d>(run?1.15:.7)){m.d=0;const p={x:q.x,y:q.pos.y+.05,z:q.z};W.sfx.step(this.under(p),{p,run,self:false,v:.8});}}
    // tyres on loose ground
    const D=W.drive,sf=D&&D.near?W.ter.surface(D.pos.x,D.pos.z,W.snow):null,want=sf&&LOOSE[sf],sp=D?Math.abs(D.fs||0):0;if(D)D.loose=!!want;
    for(const n of['roll_gravel','roll_grass']){const v=want===n?clamp(sp/14)*.9+(D.skid||0)*.5*clamp(sp/4):0;let L=this.roll[n];if(!L){if(v<.02)continue;L=this.roll[n]=s.loop(n,{v:0});}if(v>.01||L.v>.01){L.v=v;L.set({p:[D?.pos.x??c.x,D?.pos.y??c.y,D?.pos.z??c.z],v,rate:.7+clamp(sp/22)*.6});}}
    if(D&&sp>1.8&&W.t-(this.bt||0)>.2){const h=W.camMode?.75:1,k=D.fs<0?1:-1,q=D.q,fx=2*(q.x*q.z+q.w*q.y)*k,fz=(1-2*(q.x*q.x+q.y*q.y))*k,l=D.size[2]*.42,x=D.pos.x+fx*l,z=D.pos.z+fz*l;for(const u of this.plants(x,z,1.4))if(Math.hypot(u.x-x,u.z-z)<1+(u.r||.5)*u.s*.6){this.bt=W.t;this.rustle({u,p:{x,y:D.pos.y+.5,z}},clamp(.6+sp*.09,.6,1.7)*h);break;}}
    // a car over a kerb or landing on its wheels
    if(D?.body3&&W.play){const y=D.body3.linvel().y,k=y-(this.vy??y);this.vy=y;if(k>1.1&&sp>1&&W.t-(this.kt||-9)>.22&&W.t-(D.lc||-9)>.3){this.kt=W.t;s.play('car_thump',{p:[D.pos.x,D.pos.y,D.pos.z],v:clamp(k*.3,.25,1.3)});}}else this.vy=null;
    if((this.t-=dt)>0)return;this.t=.5;
    const B=W.inB;let vol=W.metro?.on?900:60;if(B?.b.rooms){const l=B.local(c);for(const r of B.b.rooms)if(l[0]>r.min[0]&&l[0]<r.max[0]&&l[2]>r.min[2]&&l[2]<r.max[2]&&l[1]>r.min[1]-.2&&l[1]<r.max[1]+.3){vol=(r.max[0]-r.min[0])*(r.max[2]-r.min[2])*(r.max[1]-r.min[1]);break;}}s.room(vol);
    // leaves right above: the wind is heard from the nearest crown, not only from everywhere
    let b=196,t=null;for(let a=-1;a<2;a++)for(let e=-1;e<2;e++)for(const u of W.solidGrid.get(((c.x>>4)+a)+','+((c.z>>4)+e))||[]){if(u.tree===undefined&&u.k!=='tree')continue;const d=(u.x-c.x)**2+(u.z-c.z)**2;if(d<b){b=d;t=u;}}
    const g=W.scape?.gust||.3,v=t&&!(W.snow>.5)?(.35+g*1.5)*(W.play?1:0):0;if(!this.tree&&v)this.tree=s.loop('amb_leaves',{v:0,p:[t.x,t.y+5,t.z]});if(this.tree){if(t)this.tree.set({p:[t.x,t.y+5,t.z],v,rate:1.06,occl:(W.indoor||0)*.7});else this.tree.set({v:0});}}
  under(p){const P=this.W.phys,S=P.stream;P.stream=null;/* only what is solid already: the far search costs too much for a footstep */let h;try{h=P.ray({x:p.x,y:p.y+.4,z:p.z},{x:0,y:-1,z:0},.9,null);}finally{P.stream=S;}const e=h?.e;return e?.t==='piece'?e.p.m||e.p.snd:e?.m||this.W.ter.surface(p.x,p.z,this.W.snow);}
}
