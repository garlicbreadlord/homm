// How fast the game runs: the time the graphics card needs, the counter (F3) and the half-minute test drive (/bench).
import {ROADS} from './townapi.js';
import {Costs} from './costs.js';
const N=180,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),QN={auto:'Auto',min:'Ultra low',low:'Low',medium:'Medium',high:'High',ultra:'Ultra'};
const FX=['all effects','lighter edges','no soft corner shade','coarser shadows','ultra low'];
export const SECONDS=30;
// {avg,low,worst,late} from frame times in ms. low: the rate of the slowest hundredth of the frames
export function sum(a){const v=[...a].sort((x,y)=>x-y),n=v.length;if(!n)return{avg:0,low:0,worst:0,late:0,n};const k=Math.max(1,Math.round(n*.01));let t=0,l=0;for(let i=0;i<n;i++){t+=v[i];if(i>=n-k)l+=v[i];}return{avg:1000*n/t,low:1000*k/l,worst:v[n-1],late:v.filter(x=>x>20).length,n};}

export class Perf{
  constructor(W,api){this.W=W;this.api=api;this.costs=new Costs(W,this);this.a=new Float32Array(N);this.i=0;this.n=0;this.cpu=this.gpu=0;this.on=false;this.t=0;const g=this.gl=W.R.getContext();
    try{this.x=g.getExtension('EXT_disjoint_timer_query_webgl2');}catch{this.x=null;}if(typeof this.x?.TIME_ELAPSED_EXT!=='number'||!g.createQuery)this.x=null;this.free=[];this.busy=[];this.q=null;}
  get card(){if(this.name)return this.name;const g=this.gl,e=g.getExtension('WEBGL_debug_renderer_info');let s=String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)||'Unknown card');const m=/^ANGLE \([^,]+,\s*(.+?)(?:\s*\(0x[0-9a-f]+\))?(?:\s+Direct3D.*|\s*,.*|\s+OpenGL.*)?\)$/i.exec(s);return this.name=(m?m[1]:s).replace(/^NVIDIA (?=GeForce)/,'').slice(0,60);}
  // No graphics card at work: the browser draws with the processor, which is many times slower
  get soft(){return/swiftshader|llvmpipe|softpipe|basic render|software/i.test(this.card);}
  tell(){const e=this.W.ui.root?.querySelector?.('[data-r=card]');if(!e)return;e.classList.toggle('warn',this.soft);e.textContent=this.soft?`No graphics card in use (${this.card}). Turn on graphics acceleration in your browser's settings, under System, then restart the browser.`:`Graphics card: ${this.card}`;}
  // ---- the card's own clock. Answers arrive a few frames late
  begin(){const g=this.gl,x=this.x;if(!x||this.busy.length>5)return;this.q=this.free.pop()||g.createQuery();g.beginQuery(x.TIME_ELAPSED_EXT,this.q);}
  end(){const g=this.gl,x=this.x;if(!x)return;if(this.q){g.endQuery(x.TIME_ELAPSED_EXT);this.busy.push(this.q);this.q=null;}
    this.fresh=0;const bad=g.getParameter(x.GPU_DISJOINT_EXT);while(this.busy.length&&g.getQueryParameter(this.busy[0],g.QUERY_RESULT_AVAILABLE)){const q=this.busy.shift(),v=g.getQueryParameter(q,g.QUERY_RESULT)/1e6;this.free.push(q);if(!bad&&v>0&&v<400){this.fresh=v;this.gpu=this.gpu?this.gpu+(v-this.gpu)*.1:v;}}}
  // ---- after each frame: ms since the one before, and the part of it the game itself worked
  frame(ms,cpu){this.a[this.i]=ms;this.i=(this.i+1)%N;this.n=Math.min(N,this.n+1);this.cpu+=(cpu-this.cpu)*.1;if(this.run)this.measure(ms,cpu);this.costs.frame(ms,this.fresh);if(this.on)this.draw(ms);}
  detail(){const P=this.W.post,q=this.W.qn,A=this.W.adapt,r=this.api.size();return`${r[0]} × ${r[1]}, ${QN[q]||q}${this.W.auto?' (Auto)':''}${P.w!==r[0]?`, drawn at ${P.w} × ${P.h}`:''}${this.W.auto&&A.fx?', '+FX[A.fx]:''}`;}
  show(v){v=!!v;if(v===this.on)return;this.on=v;const root=this.W.ui.root;if(!root?.append)return;if(!this.el){const e=this.el=document.createElement('div');e.className='perf';e.innerHTML='<b></b><span></span><canvas width="180" height="40"></canvas><i></i>';root.append(e);[this.big,this.sub,this.cv,this.inf]=e.children;this.c=this.cv.getContext('2d');}this.el.hidden=!v;this.t=0;}
  toggle(){const u=this.W.ui;u.setVal?u.setVal('settings.fps',!this.on):this.show(!this.on);}
  key(e){if(e.code==='F3'){if(!e.repeat)this.toggle();return true;}if(this.panel&&!this.panel.hidden&&e.code==='Enter'){this.panel.hidden=true;return true;}if(this.run&&e.code==='KeyE'){this.stop();return true;}return false;}
  draw(ms){if(!this.c)return;graph(this.c,180,40,this.a,this.i,this.n);if((this.t-=ms)>0)return;this.t=300;const s=sum(this.n<N?this.a.subarray(0,this.n):this.a),i=this.W.post.info||{};
    this.big.textContent=Math.round(s.avg)+' fps';this.sub.textContent=`slowest ${s.worst.toFixed(0)} ms`;this.inf.textContent=`${this.soft?'No graphics card in use: turn on graphics acceleration in the browser\n':''}${this.card}\ngame ${this.cpu.toFixed(1)} ms${this.gpu?`, card ${this.gpu.toFixed(1)} ms`:''}\n${this.detail()}\n${i.calls||0} draws, ${((i.tris||0)/1e6).toFixed(2)} M triangles`;}

  // ---- /bench: the same drive every time, at the same hour and in clear weather, then everything is put back
  route(){if(this.path)return this.path;const L=this.W.stream.lots;let b=-1,road=null;for(const r of ROADS){if(!r.pts||r.pts.length<4)continue;let s=0,l=0;for(let i=1;i<r.pts.length;i++){const p=r.pts[i],q=r.pts[i-1],d=Math.hypot(p[0]-q[0],p[1]-q[1]);l+=d;let n=0;for(const o of L)if(Math.abs(o.x-p[0])<60&&Math.abs(o.z-p[1])<60)n++;s+=n*d;}if(l<240)continue;s=s/l*Math.min(l,480);if(s>b){b=s;road=r;}}
    const at=[0];for(let i=1;i<road.pts.length;i++)at.push(at[i-1]+Math.hypot(road.pts[i][0]-road.pts[i-1][0],road.pts[i][1]-road.pts[i-1][1]));return this.path={p:road.pts,at,len:at.at(-1),name:road.name||road.id};}
  at(s){const{p,at}=this.path;let i=0;while(i<p.length-2&&at[i+1]<s)i++;const k=clamp((s-at[i])/(at[i+1]-at[i]||1),0,1);return[p[i][0]+(p[i+1][0]-p[i][0])*k,p[i][1]+(p[i+1][1]-p[i][1])*k];}
  async bench(sec=SECONDS){if(this.run||this.costs.on)return'The test is already running';const W=this.W,P=W.player,api=this.api,r=this.route(),v=Math.min(15,(r.len-50)/(sec+3));if(this.panel)this.panel.hidden=true;
    const back={p:P.p.clone(),yaw:P.yaw,time:W.time,weather:W.weather,fog:W.fog,god:W.god,view:W.views.i,item:W.item};this.back=back;W.god=1;const run=this.run={sec,v,s:22,t:-2.5,ms:[],cpu:0,gpu:0,gn:0,wait:1};
    api.mood('day','clear',0);const a=this.at(run.s),b=this.at(run.s+4);api.teleport(a[0],a[1],Math.atan2(a[0]-b[0],a[1]-b[1]));W.ui.toast('Test drive: half a minute. E stops it.',4000);await W.stream.settle(W.cam,P.p,8000);if(this.run!==run)return;
    run.car=api.addCar('sedan','#8a2f2a',a[0],a[1],P.yaw);api.enterCar(run.car);W.views.i=0;W.views.cy=null;W.camMode=false;run.wait=0;}
  // Before each step of the world: the car is led along the road
  lead(){const r=this.run;if(!r||r.wait||!r.car?.body3)return;const W=this.W,b=r.car.body3,t=b.translation(),q=this.at(r.s+7),dx=q[0]-t.x,dz=q[1]-t.z,l=Math.hypot(dx,dz)||1,y=Math.atan2(-dx,-dz),n=b.linvel(),fx=dx/l,fz=dz/l,up=Math.atan2(W.ter.h(t.x+fx*1.6,t.z+fz*1.6)-W.ter.h(t.x-fx*1.6,t.z-fz*1.6),3.2),k=Math.min(1.5,l/7)*r.v,cy=Math.cos(y/2),sy=Math.sin(y/2),cp=Math.cos(up/2),sp=Math.sin(up/2);
    if(W.drive!==r.car){this.stop();return;}b.setLinvel({x:fx*k,y:Math.min(n.y,2),z:fz*k},true);b.setAngvel({x:0,y:0,z:0},true);b.setRotation({x:cy*sp,y:sy*cp,z:-sy*sp,w:cy*cp},true);r.car.hp=300;r.s+=r.v/60;}
  measure(ms,cpu){const r=this.run;if(r.wait)return;r.t+=ms/1000;if(r.t<0)return;{r.ms.push(ms);r.cpu+=cpu;if(this.fresh){r.gpu+=this.fresh;r.gn++;}}if(r.t>=r.sec)this.done();}
  put(){const W=this.W,r=this.run,b=this.back,api=this.api;this.run=null;if(r.car){if(W.drive===r.car)api.exitCar();W.fleet.remove(r.car);}W.god=b.god;W.views.i=b.view;W.camMode=W.views.mode==='driver';api.mood(b.time,b.weather,b.fog);api.teleport(b.p.x,b.p.z,b.yaw,b.p.y);api.setView(b.item);return r;}
  stop(){this.put();this.W.ui.toast('Test drive stopped');}
  done(){const d=this.detail(),r=this.put(),n=r.ms.length,s=this.last={...sum(r.ms),cpu:r.cpu/(n||1),gpu:r.gn?r.gpu/r.gn:0,card:this.card,detail:d,ms:r.ms};const root=this.W.ui.root;if(!root?.append)return;
    const e=this.panel||(this.panel=root.appendChild(document.createElement('div')));e.className='bench panel';e.hidden=false;const f=(v,t)=>`<div><b>${v}</b><span>${t}</span></div>`;
    e.innerHTML=`<h2>Test drive</h2><p class="who"></p><div class="nums">${f(s.avg.toFixed(0),'frames a second')}${f(s.low.toFixed(0),'slowest 1%')}${f(s.worst.toFixed(0)+'<small> ms</small>','longest frame')}</div><canvas width="420" height="70"></canvas><p class="dim">${s.late} of ${n} frames took over 20 ms. Game ${s.cpu.toFixed(1)} ms${s.gpu?`, graphics card ${s.gpu.toFixed(1)} ms`:''} a frame.</p><p class="dim">Enter closes this. /bench runs it again.</p>`;
    e.querySelector('.who').textContent=s.card+'\n'+d;graph(e.querySelector('canvas').getContext('2d'),420,70,r.ms,0,n);}
}
// Frame times as bars from old to new; the line is 60 a second. Each bar shows the longest frame it stands for
function graph(c,w,h,a,at,n){c.clearRect(0,0,w,h);const L=a.length,k=Math.max(1,n/w),st=n<L?0:at,hi=50;c.fillStyle='rgba(238,241,243,.75)';let slow=[];const bars=Math.min(w,n),bw=n<=w?w/Math.max(n,Math.min(L,w)):1;for(let x=0;x<bars;x++){let m=0;for(let i=x*k|0;i<Math.min(n,Math.max((x+1)*k|0,(x*k|0)+1));i++)m=Math.max(m,a[(st+i)%L]);const y=Math.min(h,m/hi*h);if(m>20)slow.push(x,y);else c.fillRect(x*bw,h-y,Math.ceil(bw),y);}
  c.fillStyle='#e0322b';for(let i=0;i<slow.length;i+=2)c.fillRect(slow[i]*bw,h-slow[i+1],Math.ceil(bw),slow[i+1]);c.fillStyle='rgba(238,241,243,.35)';c.fillRect(0,h-16.7/hi*h,w,1);}
