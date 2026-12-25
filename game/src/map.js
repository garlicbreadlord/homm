// The drawn town: a small round map in the corner that turns with the player, and the full printed map on M.
// The ground (woods, fields, water) and the small map are painted once on canvases; roads, houses and names of the full map are
// drawn as lines whenever it moves, so they stay sharp at any zoom.
const PI=Math.PI,cl=(v,a,b)=>Math.min(b,Math.max(a,v));
const C={paper:'#eee7d3',wood:[186,203,158],tree:'rgba(92,122,74,.5)',field:'#e6d9a4',field2:'#d9d49b',park:'#cbdcaa',grave:'#d3dbbb',lot:'#e2d9c2',water:'#9cc3d3',shore:'#6f9db1',edge:'#a59778',main:'#f4c65e',road:'#fffdf6',lane:'#f6eeda',walk:'#d8cdb4',path:'#cdbf9f',ink:'#3a352c'};
const KIND={home:['#c9a183','#8b684e','Homes'],shop:['#d3694c','#8c3b27','Shops and food'],civic:['#5b83ad','#345474','Town services'],gas:['#8a6bab','#573f73','Gas and repair'],farm:['#a8854a','#6e5427','Barns']};
const CIVIC=/^(townhall|library|police|post|bank|church|clinic|school|firehouse)$/,GAS=/^(gas|workshop)$/;
const NAMES={townhall:'Town Hall',library:'Library',post:'Post Office',police:'Police',bank:'Bank',church:'Church',theater:'Theater',clinic:'Clinic',cafe:'Café',school:'School',firehouse:'Fire Station',pharmacy:'Pharmacy',thrift:'Thrift Store',laundry:'Laundry',grocery:'Grocery',barber:'Barber',toys:'Toys',bakery:'Bakery',hardware:'Hardware',diner:'Diner',books:'Books',bar:'Bar',gas:'Gas',workshop:'Garage',motel:'Motel',farm:'Farm'};
const AREA={green:'Town Green',park:'Park',playground:'Playground',ballfield:'Ball Field',cemetery:'Cemetery'};
const kindOf=l=>{const k=l.tag||l.kind;return l.kind==='barn'?'farm':CIVIC.test(k)?'civic':GAS.test(k)?'gas':l.kind==='house'||l.kind==='row'?'home':'shop';};
const quad=(o,e=o.e)=>{const c=Math.cos(o.yaw||0),s=Math.sin(o.yaw||0);return[[e.x0,e.z0],[e.x1,e.z0],[e.x1,e.z1],[e.x0,e.z1]].map(([a,b])=>[o.x+a*c+b*s,o.z-a*s+b*c]);};
const poly=(g,p,close)=>{g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);if(close)g.closePath();};
const FONT='"Avenir Next","Segoe UI Variable Text","Segoe UI",system-ui,sans-serif',SERIF='Georgia,"Iowan Old Style","Times New Roman",serif';

export class TownMap{
  constructor(W,o){this.W=W;this.o=o;this.T=o.TOWN;this.S=this.T?.size||1500;this.mark=null;this.v={x:0,z:0,k:1};this.on=false;this.f=0;this.hud();}
  async build(nap){const T=this.T;if(!T||!this.el)return;const S=this.S,H=S/2,low=this.W.q.low;
    this.roads=T.roads.map(r=>{const p=[];for(let i=0;i<r.pts.length;i++){const a=r.pts[i],b=p[p.length-1];if(!b||i===r.pts.length-1||Math.hypot(a[0]-b[0],a[1]-b[1])>3.5)p.push(a);}return{p,w:r.w,kind:r.kind,name:r.name,walk:r.walk?.[0]||r.walk?.[1]};}).sort((a,b)=>a.w-b.w);
    this.lots=T.lots.map(l=>({q:quad(l),k:kindOf(l),x:l.x,z:l.z,t:l.tag||l.kind,r:Math.hypot(l.e.x1-l.e.x0,l.e.z1-l.e.z0)/2+4}));this.creeks=(T.water?.creeks||[]).map(c=>({w:Array.isArray(c.w)?c.w.reduce((a,b)=>a+b,0)/c.w.length:c.w||4,p:c.pts.filter((_,i)=>i%2===0||i===c.pts.length-1).map(p=>[p[0],p[2]])}));this.lake=T.water?.lake;this.waters=[this.lake,...(T.water?.lagoons||[]).map(l=>({...l,rx:l.r,rz:l.r}))].filter(Boolean);
    await nap?.();
    // woods, from the same function that plants the trees
    const n=250,im=new Uint8ClampedArray(n*n*4),fr=new Float32Array(n*n),st=S/n;for(let j=0;j<n;j++){for(let i=0;i<n;i++){const f=fr[j*n+i]=this.o.forestAt(-H+(i+.5)*st,-H+(j+.5)*st),o=(j*n+i)*4;im[o]=C.wood[0];im[o+1]=C.wood[1];im[o+2]=C.wood[2];im[o+3]=cl((f-.3)*640,0,255);}if(j%50===49)await nap?.();}
    const wc=mk(n,n),wg=wc.getContext('2d'),id=wg.createImageData(n,n);id.data.set(im);wg.putImageData(id,0,0);
    const gk=low?.8:1.6,G=this.ground=mk(S*gk,S*gk),g=G.getContext('2d');g.fillStyle=C.paper;g.fillRect(0,0,G.width,G.height);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(wc,0,0,G.width,G.height);g.setTransform(gk,0,0,gk,H*gk,H*gk);
    for(const a of T.areas){const q=quad(a);g.beginPath();poly(g,q,1);g.fillStyle=a.k==='field'?(Math.abs(a.x*7+a.z|0)%2?C.field:C.field2):a.k==='parking'?C.walk:a.k==='cemetery'?C.grave:a.k==='schoolyard'?'#d9ddb6':C.park;g.fill();
      if(a.k==='field'){g.save();g.clip();g.translate(a.x,a.z);g.rotate(-(a.yaw||0));g.strokeStyle='rgba(150,128,60,.26)';g.lineWidth=.8;g.beginPath();for(let x=a.e.x0+3;x<a.e.x1;x+=5){g.moveTo(x,a.e.z0);g.lineTo(x,a.e.z1);}g.stroke();g.restore();}g.strokeStyle='rgba(120,110,70,.35)';g.lineWidth=.7;g.beginPath();poly(g,q,1);g.stroke();}
    // small trees where the woods are thick
    let h=7;const rnd=()=>((h=Math.imul(h^h>>>15,h|1)+0x6D2B79F5|0)>>>0)/4294967296;g.fillStyle=C.tree;g.beginPath();for(let z=-H+6;z<H;z+=13)for(let x=-H+6;x<H;x+=13){const X=x+rnd()*9,Z=z+rnd()*9,i=(X+H)/st|0,j=(Z+H)/st|0;if((fr[j*n+i]||0)<.55)continue;const r=1.5+rnd()*1.3;g.moveTo(X+r,Z);g.arc(X,Z,r,0,PI*2);}g.fill();
    for(const c of this.creeks){for(const[col,w]of[[C.shore,Math.max(c.w,5)+2.4],['#8bbbd0',Math.max(c.w,5)]]){g.strokeStyle=col;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();poly(g,c.p);g.stroke();}}
    for(const L of this.waters){const ring=[];for(let i=0;i<120;i++){const a=i/120*PI*2;let r=1;if(L.d){let lo=.4,hi=1.7;for(let k=0;k<14;k++){const m=(lo+hi)/2;L.d(L.x+Math.cos(a)*L.rx*m,L.z+Math.sin(a)*L.rz*m)>0?hi=m:lo=m;}r=(lo+hi)/2;}ring.push([L.x+Math.cos(a)*L.rx*r,L.z+Math.sin(a)*L.rz*r]);}
      g.beginPath();poly(g,ring,1);g.fillStyle=C.water;g.fill();g.save();g.clip();g.strokeStyle='rgba(255,255,255,.35)';for(const w of[16,8]){g.lineWidth=w;g.beginPath();poly(g,ring,1);g.stroke();}g.restore();g.strokeStyle=C.shore;g.lineWidth=1.5;g.beginPath();poly(g,ring,1);g.stroke();}
    await nap?.();
    const mkk=this.mk=low?1:2,M=this.small=mk(S*mkk,S*mkk),m=M.getContext('2d');m.drawImage(G,0,0,M.width,M.height);m.setTransform(mkk,0,0,mkk,H*mkk,H*mkk);this.lines(m,2);
    this.ready=1;this.mini(this.W.ui.settings?.minimap!==false);}

  // Roads, paths and buildings, in metres. k: pixels to a metre, b: what is in view [x0,z0,x1,z1]
  lines(g,k,b){const T=this.T,px=1/k;g.lineCap=g.lineJoin='round';
    if(k>.9){for(const[m,c]of[['sidewalk',C.path],['','#d9cba9']]){g.strokeStyle=c;g.beginPath();for(const d of T.drives){if((d.m==='sidewalk')!==(m==='sidewalk'))continue;const p=d.pts[0];if(b&&(p[0]<b[0]-40||p[0]>b[2]+40||p[1]<b[1]-40||p[1]>b[3]+40))continue;poly(g,d.pts);}g.lineWidth=m?1.3:3;g.stroke();}}
    const each=(f,w,c)=>{for(const r of this.roads){if(f&&!f(r))continue;g.strokeStyle=typeof c==='function'?c(r):c;g.lineWidth=w(r);g.beginPath();poly(g,r.p);g.stroke();}};
    if(k>.9)each(r=>r.walk,r=>r.w+5.4,C.walk);each(null,r=>Math.max(r.w+1.6,r.w+2*px),C.edge);each(null,r=>r.w,r=>r.kind==='main'?C.main:r.kind==='lane'?C.lane:C.road);
    if(k>1.4){g.setLineDash([3,4]);g.lineCap='butt';each(r=>r.w>8,()=>.35,r=>r.kind==='main'?'#fff':'#c8bb98');g.setLineDash([]);}
    for(const K in KIND){g.beginPath();for(const l of this.lots){if(l.k!==K||b&&(l.x<b[0]-l.r||l.x>b[2]+l.r||l.z<b[1]-l.r||l.z>b[3]+l.r))continue;poly(g,l.q,1);}g.save();g.translate(.9,1.1);g.fillStyle='rgba(70,55,35,.22)';g.fill();g.restore();g.fillStyle=KIND[K][0];g.fill();g.strokeStyle=KIND[K][1];g.lineWidth=Math.max(.35,px*.7);g.stroke();}}

  // ---- the small map
  hud(){const root=this.W.ui?.root;if(!root?.nodeType)return;const d=document.createElement('div');d.className='mini';d.hidden=true;d.innerHTML='<canvas></canvas><i>N</i><svg viewBox="0 0 20 20"><path d="M10 2.500 15.500 17 10 13.700 4.500 17z"/></svg>';const h=document.createElement('div');h.className='way';h.hidden=true;h.innerHTML='<svg viewBox="0 0 20 20"><path d="M10 2.500 15.500 17 10 13.700 4.500 17z"/></svg><span></span>';const xyz=document.createElement('div');xyz.className='xyz';xyz.hidden=true;(this.W.ui.$.hud||root).append(d,h,xyz);
    const f=document.createElement('div');f.className='town';f.hidden=true;f.innerHTML='<canvas></canvas><div class="tkey"></div><p>Drag to move, wheel to zoom, click to set a marker<span></span></p><b class="at"></b><button aria-label="Close map">Close <kbd>M</kbd></button>';root.append(f);
    this.el={xyz,at:f.querySelector('.at'),d,c:d.querySelector('canvas'),n:d.querySelector('i'),h,ha:h.querySelector('svg'),ht:h.querySelector('span'),f,fc:f.querySelector('canvas'),tip:f.querySelector('p span')};f.querySelector('button').onclick=()=>this.toggle(false);
    f.querySelector('.tkey').innerHTML=Object.values(KIND).map(([a,b,n])=>`<div><i style="background:${a};border-color:${b}"></i>${n}</div>`).join('');this.bind();}
  mini(v){this.want=v;if(this.el)this.el.d.hidden=!v||!this.ready;this.sz=0;}
  me(){const W=this.W,v=W.drive;if(!v)return{x:W.player.p.x,z:W.player.p.z,yaw:W.player.yaw,sp:W.player.sp||0};const q=v.q,x=-2*(q.x*q.z+q.w*q.y),z=-(1-2*(q.x*q.x+q.y*q.y));return{x:v.pos.x,z:v.pos.z,yaw:Math.atan2(-x,-z),sp:Math.abs(v.fs||0)};}
  people(f){for(const p of this.W.people?.list||[]){if(!p||p.dead||p.gone)continue;if(p.net)continue;const q=p.pos||p.p||p;if(q.x!=null&&q.z!=null)f(q.x,q.z,p);}}
  // friends, each in their own color
  friends(f){const N=this.W.net;if(N?.on)for(const p of N.peers.values())if(p.same&&p.x!=null)f(p.x,p.z,p);}
  // Where you are, in metres: X east, Y up, Z south, as the /tp command takes them
  coords(m){const show=this.W.ui.settings?.coords!==false,e=this.el.xyz;if(e.hidden===show)e.hidden=!show;if(!show||this.f%6)return;const W=this.W,y=W.drive?W.drive.pos.y:W.player.p.y,t=`X ${Math.round(m.x)}   Y ${Math.round(y)}   Z ${Math.round(m.z)}`;if(t!==this.xt)e.textContent=this.xt=t;e.classList.toggle('up',!this.want);}
  update(dt){if(!this.ready||this.W.paused)return;this.f++;const m=this.me();this.coords(m);
    if(this.mark){const dx=this.mark.x-m.x,dz=this.mark.z-m.z,d=Math.hypot(dx,dz);if(d<(this.W.drive?14:7)&&!this.mark.story){this.mark=null;this.W.ui.toast('You are there');this.W.sfxRaw?.play('ui_tick');}else if(this.f%3===0){const a=Math.atan2(dx,-dz)+m.yaw+(this.W.drive?-(this.W.carYaw||0)*0:0);this.el.ha.style.transform=`rotate(${a.toFixed(2)}rad)`;const t=d<1000?`${Math.round(d/5)*5} m`:`${(d/1000).toFixed(1)} km`;if(t!==this.ht)this.el.ht.textContent=this.ht=t;}}
    {const v=!!this.mark&&!(this.mark.story&&Math.hypot(this.mark.x-m.x,this.mark.z-m.z)<5);if(v===this.el.h.hidden)this.el.h.hidden=!v;}
    if(this.on){if(this.f%6===0)this.draw();return;}
    if(!this.want)return;const mv=this.lm&&Math.abs(m.x-this.lm.x)+Math.abs(m.z-this.lm.z)<.04&&Math.abs(m.yaw-this.lm.yaw)<.002;if(this.f&1||mv&&this.f%10)return;this.lm=m;
    const c=this.el.c;if(!this.sz){const r=Math.min(2,globalThis.devicePixelRatio||1);this.css=c.clientWidth||188;this.sz=c.width=c.height=Math.round(this.css*r);}
    const g=c.getContext('2d'),R=this.sz/2,range=72+cl(m.sp*5,0,110);this.rg=this.rg?this.rg+(range-this.rg)*.06:range;const k=R/this.rg,H=this.S/2,cs=Math.cos(m.yaw),sn=Math.sin(m.yaw);
    g.setTransform(1,0,0,1,0,0);g.fillStyle=C.paper;g.fillRect(0,0,this.sz,this.sz);g.setTransform(cs*k,sn*k,-sn*k,cs*k,R-(m.x*cs-m.z*sn)*k,R-(m.x*sn+m.z*cs)*k);
    const q=this.rg*1.45,K=this.mk,x0=cl(m.x-q,-H,H),x1=cl(m.x+q,-H,H),z0=cl(m.z-q,-H,H),z1=cl(m.z+q,-H,H);if(x1>x0&&z1>z0)g.drawImage(this.small,(x0+H)*K,(z0+H)*K,(x1-x0)*K,(z1-z0)*K,x0,z0,x1-x0,z1-z0);
    const u=R/94,dot=(x,z,r,col)=>{const a=x-m.x,b=z-m.z,X=(a*cs-b*sn)*k,Y=(a*sn+b*cs)*k;if(X*X+Y*Y>R*R)return;g.beginPath();g.arc(R+X,R+Y,r*u,0,7);g.fillStyle=col;g.fill();};g.setTransform(1,0,0,1,0,0);g.lineWidth=u;g.strokeStyle='#fff';
    for(const v of this.W.cars)if(v!==this.W.drive&&v.pos){dot(v.pos.x,v.pos.z,3,'#fff');dot(v.pos.x,v.pos.z,2.2,v.wreck?'#777':'#35659c');}
    for(const r of this.W.realm?.rifts||[]){if(r.shut)continue;dot(r.x,r.z,5.2,'#fff');dot(r.x,r.z,4.1,'#8d3fb0');dot(r.x,r.z,1.6,'#f6d9ff');}
    for(const[x,z,own]of this.W.home?.marks||[]){dot(x,z,5.4,'#fff');dot(x,z,4.3,own?'#2f7a4a':'#a8322a');}
    this.people((x,z)=>{dot(x,z,3.4,'#fff');dot(x,z,2.5,'#cf3f2e');});this.friends((x,z,p)=>{dot(x,z,5.2,'#fff');dot(x,z,4,p.col);});
    if(this.mark){let a=this.mark.x-m.x,b=this.mark.z-m.z,X=(a*cs-b*sn)*k,Y=(a*sn+b*cs)*k,l=Math.hypot(X,Y),e=R-9*u;if(l>e){X*=e/l;Y*=e/l;}g.beginPath();g.arc(R+X,R+Y,5*u,0,7);g.fillStyle='#d8322a';g.fill();g.lineWidth=1.8*u;g.stroke();}
    const nr=this.css/2-1;this.el.n.style.transform=`translate(${(-sn*0+Math.sin(m.yaw)*nr).toFixed(1)}px,${(-Math.cos(m.yaw)*nr).toFixed(1)}px)`;}

  // ---- the full map
  toggle(on=!this.on){if(!this.ready||on===this.on)return;const ui=this.W.ui;this.on=ui.mapOpen=on;this.el.f.hidden=!on;ui.releaseAll();ui.root.classList.toggle('in-map',on);this.W.sfxRaw?.play('book_touch');this.W.log.push(['map',on]);
    if(on){if(document.pointerLockElement)document.exitPointerLock();this.size();const m=this.me();if(!this.seen){this.seen=1;this.v.k=this.fit();}this.v.x=m.x;this.v.z=m.z;this.el.tip.textContent=this.W.creative&&!this.W.story?.on?', double click to go there':'';this.hold();this.draw();}else ui.lock();}
  size(){const c=this.el.fc,r=Math.min(2,globalThis.devicePixelRatio||1);this.fw=innerWidth;this.fh=innerHeight;c.width=this.fw*r;c.height=this.fh*r;this.dpr=r;}
  fit(){return Math.min(this.fw,this.fh)/this.S*1.75;}
  hold(){const v=this.v,H=this.S/2;v.k=cl(v.k,Math.min(this.fw,this.fh)/this.S*.92,7);const ax=Math.max(0,H+50-this.fw/2/v.k),az=Math.max(0,H+50-this.fh/2/v.k);v.x=cl(v.x,-ax,ax);v.z=cl(v.z,-az,az);}
  at(e){return{x:this.v.x+(e.clientX-this.fw/2)/this.v.k,z:this.v.z+(e.clientY-this.fh/2)/this.v.k};}
  bind(){const c=this.el.fc;let d=null,last=0;
    c.addEventListener('pointerdown',e=>{d={x:e.clientX,y:e.clientY,far:0,id:e.pointerId,b:e.button};try{c.setPointerCapture(e.pointerId);}catch{/* pointer gone */}});
    c.addEventListener('pointermove',e=>{const q=this.at(e);this.el.at.textContent=`X ${Math.round(q.x)}   Z ${Math.round(q.z)}`;if(!d||e.pointerId!==d.id)return;const x=e.clientX-d.x,y=e.clientY-d.y;d.far+=Math.abs(x)+Math.abs(y);if(d.far<5)return;d.x=e.clientX;d.y=e.clientY;this.v.x-=x/this.v.k;this.v.z-=y/this.v.k;this.hold();this.soon();c.style.cursor='grabbing';});
    c.addEventListener('pointerup',e=>{if(!d)return;const far=d.far,b=d.b;d=null;c.style.cursor='';if(far>=5)return;const p=this.at(e),t=performance.now();
      if(this.W.story?.on)return;if(b===0&&t-last<340&&this.W.creative){last=0;this.mark=null;const H=this.S/2-12;this.o.teleport(cl(p.x,-H,H),cl(p.z,-H,H));this.W.jumped=1;this.toggle(false);return;}last=t;
      if(b||this.mark&&Math.hypot(this.mark.x-p.x,this.mark.z-p.z)*this.v.k<14&&!this.W.creative)this.mark=null;else this.mark=p;this.W.sfxRaw?.play('ui_tick');this.draw();});
    c.addEventListener('wheel',e=>{e.preventDefault();const a=this.at(e);this.v.k*=Math.exp(-cl(e.deltaY,-240,240)*.0016);this.hold();const b=this.at(e);this.v.x+=a.x-b.x;this.v.z+=a.z-b.z;this.hold();this.soon();},{passive:false});
    addEventListener('resize',()=>{this.sz=0;if(this.on){this.size();this.hold();this.draw();}});}
  soon(){if(this.rq)return;this.rq=requestAnimationFrame(()=>{this.rq=0;if(this.on)this.draw();});}
  draw(){const g=this.el.fc.getContext('2d'),{x,z,k}=this.v,r=this.dpr,w=this.fw,h=this.fh,H=this.S/2,b=[x-w/2/k,z-h/2/k,x+w/2/k,z+h/2/k],X=a=>(a-x)*k+w/2,Z=a=>(a-z)*k+h/2;
    g.setTransform(r,0,0,r,0,0);g.fillStyle='#d9ceb2';g.fillRect(0,0,w,h);g.shadowColor='rgba(60,45,20,.4)';g.shadowBlur=26;g.fillStyle=C.paper;g.fillRect(X(-H)-12,Z(-H)-12,this.S*k+24,this.S*k+24);g.shadowBlur=0;g.shadowColor='transparent';
    g.save();g.beginPath();g.rect(X(-H),Z(-H),this.S*k,this.S*k);g.clip();g.setTransform(r*k,0,0,r*k,r*(w/2-x*k),r*(h/2-z*k));g.imageSmoothingQuality='high';g.drawImage(this.ground,-H,-H,this.S,this.S);this.lines(g,k,b);g.setTransform(r,0,0,r,0,0);
    this.names(g,X,Z,k,w,h);
    for(const v of this.W.cars)if(k>1.3&&v.pos&&v!==this.W.drive){g.beginPath();g.arc(X(v.pos.x),Z(v.pos.z),3,0,7);g.fillStyle='#35659c';g.fill();}this.people((a,c)=>{g.beginPath();g.arc(X(a),Z(c),3.4,0,7);g.fillStyle='#cf3f2e';g.fill();g.strokeStyle='#fff';g.lineWidth=1.2;g.stroke();});this.friends((a,c,p)=>{g.beginPath();g.arc(X(a),Z(c),7,0,7);g.fillStyle=p.col;g.fill();g.strokeStyle='#1d2a33';g.lineWidth=2;g.stroke();g.font=`700 14px ${FONT}`;g.textAlign='center';g.strokeStyle='#fff';g.lineWidth=3.5;g.strokeText(p.name,X(a),Z(c)-13);g.fillStyle='#1d2a33';g.fillText(p.name,X(a),Z(c)-13);});
    for(const r of this.W.realm?.rifts||[]){if(r.shut)continue;const a=X(r.x),c=Z(r.z);g.beginPath();g.moveTo(a,c-13);g.quadraticCurveTo(a+7,c,a,c+13);g.quadraticCurveTo(a-7,c,a,c-13);g.fillStyle='#8d3fb0';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();if(k>.8){g.font=`italic 600 13px ${SERIF}`;g.textAlign='center';g.strokeStyle='rgba(250,245,230,.92)';g.lineWidth=3.4;g.strokeText(r.name,a,c+24);g.fillStyle='#6b2a8a';g.fillText(r.name,a,c+24);}}
    for(const[q,p,own,t]of this.W.home?.marks||[]){const a=X(q),c=Z(p);g.beginPath();g.moveTo(a-10,c+1);g.lineTo(a,c-9);g.lineTo(a+10,c+1);g.lineTo(a+7,c+1);g.lineTo(a+7,c+9);g.lineTo(a-7,c+9);g.lineTo(a-7,c+1);g.closePath();g.fillStyle=own?'#2f7a4a':'#a8322a';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.font=`600 13px ${SERIF}`;g.textAlign='center';g.strokeStyle='rgba(250,245,230,.92)';g.lineWidth=3.4;g.strokeText(t,a,c+20);g.fillStyle=own?'#205a35':'#8a2820';g.fillText(t,a,c+20);}
    g.restore();g.strokeStyle='#6d5f43';g.lineWidth=2.5;g.strokeRect(X(-H),Z(-H),this.S*k,this.S*k);g.lineWidth=.8;g.strokeRect(X(-H)-6,Z(-H)-6,this.S*k+12,this.S*k+12);
    if(this.mark){const a=X(this.mark.x),c=Z(this.mark.z);g.beginPath();g.moveTo(a,c);g.bezierCurveTo(a-15,c-18,a-11,c-34,a,c-34);g.bezierCurveTo(a+11,c-34,a+15,c-18,a,c);g.fillStyle='#d8322a';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.beginPath();g.arc(a,c-22,4.4,0,7);g.fillStyle='#fff';g.fill();}
    const m=this.me();g.save();g.translate(X(m.x),Z(m.z));g.beginPath();g.arc(0,0,17,0,7);g.fillStyle='rgba(30,92,170,.2)';g.fill();g.rotate(-m.yaw);g.beginPath();poly(g,[[0,-13],[8.5,10],[0,5.5],[-8.5,10]],1);g.fillStyle='#1e5caa';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.lineJoin='round';g.stroke();g.restore();this.frame(g,w,h,k);}
  // Names along the roads, then buildings, areas and water; a name that would cover another is left out
  names(g,X,Z,k,w,h){const used=[],free=(a,c,W,H_)=>{const b=[a-W/2,c-H_/2,a+W/2,c+H_/2];if(used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]))return false;used.push(b);return true;},halo=(t,a,c,col,o='rgba(250,245,230,.92)',lw=3.4)=>{g.lineJoin='round';g.strokeStyle=o;g.lineWidth=lw;g.strokeText(t,a,c);g.fillStyle=col;g.fillText(t,a,c);};g.textAlign='center';g.textBaseline='middle';
    const m=this.me();used.push([X(m.x)-16,Z(m.z)-16,X(m.x)+16,Z(m.z)+16]);
    if(this.lake){const L=this.lake;g.font=`italic ${cl(20*k,15,42)}px ${SERIF}`;const t='Hollow Lake';halo(t,X(L.x),Z(L.z),'#41728a','rgba(190,218,228,.8)');used.push([X(L.x)-g.measureText(t).width/2,Z(L.z)-16,X(L.x)+g.measureText(t).width/2,Z(L.z)+16]);}
    if(k>.55)for(const l of this.waters.slice(1)){g.font=`italic ${cl(15*k,12,22)}px ${SERIF}`;const W=g.measureText(l.name).width,y=Z(l.z)+(l.r*k<20?l.r*k+10:0);if(free(X(l.x),y,W,20))halo(l.name,X(l.x),y,'#41728a','rgba(190,218,228,.8)');}
    const land=(l)=>{const n=NAMES[l.t];if(!n||l.t==='row')return;const big=l.k==='civic'&&l.t!=='church';if(k<(big?.85:l.t==='farm'?1.1:1.7))return;const a=X(l.x),c=Z(l.z);if(a<-60||a>w+60||c<-20||c>h+20)return;const f=big?13:12;g.font=`${big?700:600} ${f}px ${FONT}`;const W=g.measureText(n).width+8,y=c+(k>2.4?0:l.r*k*.62+4);if(free(a,y,W,f+4))halo(n,a,y,KIND[l.k][1]);};
    for(const l of this.lots)if(l.k==='civic')land(l);
    const ds=this.T.desert;if(ds?.r){const x=X(ds.x),y=Z(ds.z);g.beginPath();for(let i=0;i<=48;i++){const a=i/48*2*Math.PI,q=ds.r*(1+.07*Math.sin(a*3+1)+.05*Math.sin(a*5+2.2)+.03*Math.sin(a*9))*k;g[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q);}g.fillStyle='rgba(222,186,120,.75)';g.fill();g.font=`italic 600 14px ${SERIF}`;if(free(x,y,g.measureText(ds.name).width+8,18))halo(ds.name,x,y,'#8a5a24');}
    const cp=this.T.camp;if(cp){const x=X(cp.x),y=Z(cp.z);g.beginPath();g.rect(x-cp.w*k,y-cp.d*k,cp.w*2*k,cp.d*2*k);g.fillStyle='rgba(107,112,72,.5)';g.fill();g.strokeStyle='#4d5138';g.lineWidth=1.5;g.stroke();g.font=`700 13px ${FONT}`;if(free(x,y,g.measureText(cp.name).width+8,18))halo(cp.name,x,y,'#3c4028');}
    if(k>.75)for(const a of this.T.areas){const n=AREA[a.k];if(!n)continue;g.font=`italic 600 13px ${SERIF}`;if(free(X(a.x),Z(a.z),g.measureText(n).width+8,18))halo(n,X(a.x),Z(a.z),'#4c6a34');}
    for(const r of[...this.roads].reverse()){const fs=cl(r.w*k*.92,9.5,19);if(k<.8&&r.w<8.5)continue;g.font=`700 ${fs}px ${FONT}`;const t=r.name||'';if(!t)continue;const sp=fs*.09,ws=[...t].map(c=>g.measureText(c).width+sp),tw=ws.reduce((a,b)=>a+b,0),P=r.p;let L=0;const cum=[0];for(let i=1;i<P.length;i++)cum.push(L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])*k);if(L<tw*1.25)continue;const n=Math.max(1,Math.round(L/Math.max(520,tw*4)));
      const where=s=>{let a=0,b=cum.length-1;while(b-a>1){const c=a+b>>1;cum[c]<=s?a=c:b=c;}const f=(s-cum[a])/(cum[b]-cum[a]||1),p=P[a],q=P[b];return[X(p[0]+(q[0]-p[0])*f),Z(p[1]+(q[1]-p[1])*f),Math.atan2(q[1]-p[1],q[0]-p[0])];};
      for(let j=0;j<n;j++){let s0=L*(j+.5)/n-tw/2;const mid=where(s0+tw/2);if(mid[0]<-tw||mid[0]>w+tw||mid[1]<-tw||mid[1]>h+tw)continue;let ok=0,cs;for(const o of[0,70,-70,140,-140,210,-210]){const s=s0+o;if(s<4||s+tw>L-4)continue;const back=Math.cos(where(s+tw/2)[2])<-.01;let q=back?s+tw:s;cs=ws.map(c=>{const p=where(q+(back?-c/2:c/2));q+=back?-c:c;return[p[0],p[1],p[2]+(back?PI:0)];});let bend=0;for(let i=1;i<cs.length;i++)bend=Math.max(bend,Math.abs(Math.atan2(Math.sin(cs[i][2]-cs[i-1][2]),Math.cos(cs[i][2]-cs[i-1][2]))));if(bend>.42)continue;const bs=cs.map(p=>[p[0]-fs*.5,p[1]-fs*.5,p[0]+fs*.5,p[1]+fs*.5]);if(bs.some(b=>used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1])))continue;used.push(...bs);ok=1;break;}
        if(ok)[...t].forEach((c,i)=>{g.save();g.translate(cs[i][0],cs[i][1]);g.rotate(cs[i][2]);halo(c,0,.5,C.ink,r.kind==='main'?'rgba(250,214,130,.95)':'rgba(255,253,246,.95)',fs*.26);g.restore();});}}
    for(const l of this.lots)if(l.k!=='civic')land(l);}
  // Title, compass rose and scale, like the corner of a printed sheet
  frame(g,w,h,k){g.textAlign='left';g.textBaseline='alphabetic';const t=this.T.name||'Town';g.font=`600 30px ${SERIF}`;const tw=Math.max(180,g.measureText(t).width);g.fillStyle='rgba(247,241,224,.94)';g.strokeStyle='#6d5f43';g.lineWidth=1.2;g.beginPath();g.rect(22,22,tw+38,74);g.fill();g.stroke();g.lineWidth=.6;g.strokeRect(26,26,tw+30,66);g.fillStyle=C.ink;g.fillText(t,41,60);g.font=`italic 14px ${SERIF}`;g.fillStyle='#6d5f43';g.fillText('Map of the town and farms',42,81);
    let s=200;for(const c of[25,50,100,200,400])if(c*k<190)s=c;const x=w-40-s*k,y=h-36;g.fillStyle='rgba(247,241,224,.94)';g.fillRect(x-14,y-26,s*k+28,44);g.strokeRect(x-14,y-26,s*k+28,44);for(let i=0;i<4;i++){g.fillStyle=i%2?'#fff':'#5a4e37';g.fillRect(x+s*k*i/4,y,s*k/4,6);}g.lineWidth=1;g.strokeRect(x,y,s*k,6);g.fillStyle=C.ink;g.font=`600 12px ${FONT}`;g.fillText('0',x-2,y-7);g.textAlign='right';g.fillText(s+' m',x+s*k+4,y-7);
    const cx=w-72,cy=118;g.save();g.translate(cx,cy);g.beginPath();g.arc(0,0,42,0,7);g.fillStyle='rgba(247,241,224,.92)';g.fill();g.lineWidth=1.2;g.stroke();for(let i=0;i<8;i++){const L=i%2?17:33;g.save();g.rotate(i*PI/4);g.beginPath();poly(g,[[0,-L],[5,-6],[0,0]],1);g.fillStyle='#4c4230';g.fill();g.beginPath();poly(g,[[0,-L],[-5,-6],[0,0]],1);g.fillStyle='#d8c9a2';g.fill();g.lineWidth=.6;g.stroke();g.restore();}g.fillStyle='#b23a28';g.font=`700 17px ${SERIF}`;g.textAlign='center';g.fillText('N',0,-47);g.restore();}
}
function mk(w,h){const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c;}
