// Health bars over people and creatures: shown while they are hurt or under the crosshair (people: only with a weapon in hand, and not while talking), never through a wall
import * as THREE from 'three';
const V3=THREE.Vector3,v=new V3(),d=new V3(),N=10;
export class Bars{
  constructor(W){this.W=W;this.t=0;this.live=new Map();this.pool=[];const root=W.ui?.root;if(!root?.nodeType)return;const box=this.box=document.createElement('div');box.className='bars';(W.ui.$.hud||root).append(box);
    for(let i=0;i<N;i++){const e=document.createElement('div');e.innerHTML='<b></b><span><i></i></span>';e.hidden=true;box.append(e);this.pool.push({e,n:e.querySelector('b'),i:e.querySelector('i'),w:-1,s:''});}
    const h=this.me=document.createElement('div');h.className='myhp';h.innerHTML='<b>Health <em></em></b><span><i></i></span>';this.mi=h.querySelector('i');this.me_=h.querySelector('em');(W.ui.$.hud||root).append(h);}
  note(s){if(this.me_)this.me_.textContent=s;}
  max(o){return o.K?.hp||o.hpMax||100;}
  top(o){return o.K?(o.y??o.pos.y)+(o.L?.H.height||o.L?.H.h||(o.L?.C?o.L.C.y+o.L.R*.75:1.9))*(o.s&&!o.L?.C?o.s:1)+.15:(o.pos.y)+2.05*(o.big||1);}
  find(){const W=this.W,C=W.cam.getWorldPosition(new V3()),D=W.cam.getWorldDirection(new V3()),h=W.phys.ray(C,D,45,null),aim=h?.e?.t==='person'?h.e.person:h?.e?.t==='creature'?h.e.c:null,out=[],calm=W.story?.lines||W.talk?.q||!W.item||/^(hands|flashlight)$/.test(W.item.id); /* nobody measures up a friend */
    const see=o=>{if(!o.pos||o.me||o.hp<=0||o.dead||o.gone||o.sub||o.net)return;const x=o.pos.x-C.x,z=o.pos.z-C.z,l=x*x+z*z;if(l>2500||x*D.x+z*D.z<0)return;const m=this.max(o);if(o.hp>=m-.5&&(o!==aim||calm&&!o.K))return;const y=this.top(o)-C.y,L=Math.hypot(x,y,z),q=W.phys.ray(C,d.set(x/L,y/L,z/L),L-.3,null);if(o!==aim&&q&&q.e?.person!==o&&q.e?.c!==o&&q.t<L-.6)return;out.push([l,o]);};
    for(const p of W.people?.list||[])see(p);for(const c of W.creatures?.list||[])see(c);out.sort((a,b)=>a[0]-b[0]);this.show=out.slice(0,N).map(a=>a[1]);}
  update(dt){const W=this.W;if(!this.box)return;const on=W.ui.settings?.bars!==false;this.box.hidden=!on;const w=Math.round(Math.max(0,W.player.hp)*100);if(w!==this.mw){this.mw=w;this.mi.style.transform=`scaleX(${w/100})`;this.me.classList.toggle('low',w<35);}
    if(!on)return;if((this.t-=dt)<0){this.t=.15;this.find();}const S=this.show||[],hw=innerWidth/2,hh=innerHeight/2;
    this.pool.forEach((b,i)=>{const o=S[i];let ok=o&&o.hp>0&&!o.dead&&o.pos;if(ok){v.set(o.pos.x,this.top(o),o.pos.z).project(W.cam);ok=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05;}if(b.e.hidden===!!ok)b.e.hidden=!ok;if(!ok)return;
      b.e.style.transform=`translate(${(v.x*hw+hw).toFixed(1)}px,${(hh-v.y*hh).toFixed(1)}px) translate(-50%,-100%)`;const k=Math.max(0,Math.min(1,o.hp/this.max(o))),r=Math.round(k*100);if(b.w!==r){b.w=r;b.i.style.transform=`scaleX(${k})`;}const n=o.K?.name||o.nick||'';if(n!==b.s)b.n.textContent=b.s=n;});}
}
