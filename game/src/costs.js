// /card: finds out what the graphics card spends its time on. The player stands still while one kind of thing after another is left
// out of the picture; how much sooner the card is done is what that kind costs. Everything is put back afterwards.
import {U} from './shaders.js';
const WAIT=9,TAKE=18; // frames: answers from the card come late, then some to average
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[b.length>>1]:0;};

export class Costs{
  constructor(W,perf){this.W=W;this.perf=perf;}
  // What a mesh is, in words a player knows. '' for what this camera never draws
  kinds(){const W=this.W,S=W.scat,O=new Map(),put=(o,k)=>o&&O.set(o,k);
    for(const k in W.prims.sets)put(W.prims.sets[k].m,/glass/.test(k)?'Window glass':/shadow/.test(k)?'':'Buildings nearby');
    for(const k of S.T.kinds)if(k)for(const m of[...k.near,...k.mid,...(k.far||[])])put(m,'Trees');put(S.imp,'Trees');for(const s of S.sets)for(const m of[...(s.near||[]),...(s.mid||[])])put(m,'Bushes and plants');
    for(const r of W.ter.rings)put(r.m,'Grass');for(const c of W.ter.gm.live)put(c.m,'Ground and roads');for(const r of W.ter.gm.regs)put(r.m,'Ground and roads');for(const m of W.ter.paint)put(m,'Ground and roads');for(const m of W.worn.mesh)put(m,'Ivy and wear');
    for(const m of W.stream.far)put(m,'Buildings far away');for(const k in W.stream.plans)put(W.stream.plans[k].mid?.m,'Buildings far away');for(const t of W.stream.ptile.values())for(const m of t.m)put(m,'Fences, poles and yards');
    const G=new Map();W.scene.traverse(o=>{if(!o.isMesh&&!o.isPoints&&!o.isLine)return;const k=O.has(o)?O.get(o):o.layers.test(W.cam.layers)?'Everything else':'';if(!k)return;G.has(k)||G.set(k,[]);G.get(k).push(o);});return G;}
  start(){if(this.on)return'The test is already running';const W=this.W,P=W.post,T=[];this.look=[P.w,P.h];const same=()=>{};
    T.push({k:'',on:same,off:same});
    for(const[k,L]of this.kinds())T.push({k,on:()=>{for(const o of L){o.userData.was=o.layers.mask;o.layers.mask=0;}},off:()=>{for(const o of L){o.layers.mask=o.userData.was;delete o.userData.was;}}});
    T.push({k:'Redrawing shadows',on:()=>{W.dl.still=1;},off:()=>{W.dl.still=0;}});
    T.push({k:'Fine surface detail',on:()=>{this.fast=U.uFast.value;U.uFast.value=1;},off:()=>{U.uFast.value=this.fast;}});
    T.push({k:'Smooth edges',on:()=>{this.smp=[P.samples,P.quick,U.uCut.value];P.samples=0;P.quick=false;U.uCut.value=.5;P.size(...this.look);},off:()=>{[P.samples,P.quick,U.uCut.value]=this.smp;P.size(...this.look);}});
    T.push({k:'Light haze, glow and corner shade',on:()=>{this.fx=[P.ao,P.bare];P.ao=false;P.bare=true;},off:()=>{[P.ao,P.bare]=this.fx;}});
    T.push({k:'Half of the picture\'s width and height',on:()=>P.size(this.look[0]/2,this.look[1]/2),off:()=>P.size(...this.look)});
    T.push({k:'',on:same,off:same});this.T=T;this.i=0;this.n=0;this.on=1;for(const t of T){t.g=[];t.ms=[];}T[0].on();
    W.ui.toast('Measuring what the graphics card is busy with. Stand still for about 20 seconds.',9000);return'';}
  // After each frame. gpu: what the card needed, 0 when no answer came in
  frame(ms,gpu){if(!this.on)return;const t=this.T[this.i];if(++this.n>WAIT){t.ms.push(ms);if(gpu)t.g.push(gpu);t.tris=this.W.post.info?.tris||0;}
    if(this.n<WAIT+TAKE)return;t.off();this.n=0;if(++this.i<this.T.length)this.T[this.i].on();else{this.on=0;this.tell();}}
  stop(){if(!this.on)return;this.T[this.i].off();this.on=0;}
  tell(){const T=this.T,gpu=T.every(t=>t.g.length>4),v=t=>med(gpu?t.g:t.ms),a=T[0],b=T.at(-1),all=(v(a)+v(b))/2,R=this.last={card:this.perf.card,gpu,all,drift:Math.abs(v(a)-v(b)),detail:this.perf.detail(),ms:med(a.ms),tris:a.tris,rows:T.slice(1,-1).map(t=>({k:t.k,ms:all-v(t),tris:a.tris-t.tris})).sort((x,y)=>y.ms-x.ms)};
    const root=this.W.ui.root;if(!root?.append)return;const p=this.perf,e=p.panel||(p.panel=root.appendChild(document.createElement('div')));e.className='bench panel';e.hidden=false;const top=Math.max(1,...R.rows.map(r=>r.ms));
    e.innerHTML=`<h2>What the picture costs</h2><p class="who"></p><table>${R.rows.map(r=>`<tr><td>${r.k}</td><td><i style="width:${Math.max(0,r.ms/top*100).toFixed(0)}%"></i></td><td>${r.ms.toFixed(1)} ms</td></tr>`).join('')}</table><p class="dim">${gpu?`The card needs ${all.toFixed(1)} ms for a picture`:`A picture takes ${all.toFixed(1)} ms; this browser does not tell the card's own time`}. Each line is what it saves without that part. Two runs of the whole picture differed by ${R.drift.toFixed(1)} ms.</p><p class="dim">Enter closes this. /card runs it again.</p>`;
    e.querySelector('.who').textContent=`${R.card}\n${R.detail}\n${(R.tris/1e6).toFixed(2)} M triangles`;}
}
