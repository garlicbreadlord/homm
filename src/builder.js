// ===== Design your own: snap-together pieces on your lot =====
const PK={room:{n:'Room',w:5,d:5,fl:1,roof:'gable'},two:{n:'Two-story',w:7,d:7,fl:2,roof:'gable'},wing:{n:'Long wing',w:9,d:4.5,fl:1,roof:'gable'},
  garage:{n:'Garage',w:6,d:6.5,fl:1,roof:'gable'},sun:{n:'Sunroom',w:4,d:4,fl:1,roof:'flat'},porch:{n:'Porch',w:6,d:2.4,fl:1,roof:'shed',open:1},deck:{n:'Deck',w:5,d:4,fl:1,roof:'none',open:1},
  tree:{n:'Shade tree',w:4,d:4,land:1,h:6},pine:{n:'Evergreen',w:3,d:3,land:1,h:7},shrub:{n:'Shrub',w:1.2,d:1.2,land:1,h:1},hedge:{n:'Hedge',w:4,d:.9,land:1,h:1.4},
  fence:{n:'Fence',w:6,d:.2,land:1,h:1.1},flowers:{n:'Flower bed',w:3,d:1,land:1,h:.4},path:{n:'Path',w:1.2,d:5,land:1,h:.05},patio:{n:'Patio',w:4,d:4,land:1,h:.1},pool:{n:'Pool',w:4,d:8,land:1,h:.1}};
const BLDGK=k=>!PK[k].land&&!PK[k].open;
const ROOFN={gable:'Gable',hip:'Hip',flat:'Flat',shed:'Shed',none:'None'};
function lotBox(){const lw=S.lw||20,FY=S.fy==null?-5:S.fy,by=S.by==null?8:S.by,curb=11+FY;return{x0:-lw/2+1.5,x1:lw/2-1.5,z0:-(9+by)+3,zf:curb-3,zo:curb-1.2}}
function CDEF(){return[]}
let BLD=0,BSEL=-1,GHOST=null,GM=null,SELM=null,BMOVE=null,BUNDO=[];
const cps=()=>{if(S.custV!==2){S.custV=2;S.cust=CDEF()}return S.cust||(S.cust=CDEF())};
const bx=p=>({x0:p.x-p.w/2,x1:p.x+p.w/2,z0:p.z-p.d/2,z1:p.z+p.d/2});
function triZ(par,m,pts,x,th){const s=new T3.Shape();s.moveTo(pts[0][0],pts[0][1]);for(const q of pts.slice(1))s.lineTo(q[0],q[1]);const me=new T3.Mesh(new T3.ExtrudeGeometry(s,{depth:th,bevelEnabled:false}),m);me.rotation.y=-PI/2;me.position.x=x;par.add(me);return me}
function triX(par,m,pts,z,th){const s=new T3.Shape();s.moveTo(pts[0][0],pts[0][1]);for(const q of pts.slice(1))s.lineTo(q[0],q[1]);const me=new T3.Mesh(new T3.ExtrudeGeometry(s,{depth:th,bevelEnabled:false}),m);me.position.z=z;par.add(me);return me}
function roofOn(Hh,M,p,H){const e=Hh.ext,{x0,x1,z0,z1}=bx(p),ov=.35,r=p.roof;if(r==='none')return 0;
  if(r==='flat'){B(p.w+.3,.28,p.d+.3,M.trim,p.x,H+.14,p.z,e);B(p.w,.02,p.d,pmat('#5b5f64',.9),p.x,H+.29,p.z,e);return .3}
  if(r==='hip'){const rh=Math.min(2.6,Math.min(p.w,p.d)*.38),g=new T3.ConeGeometry(1,rh,4,1);g.rotateY(PI/4);const me=new T3.Mesh(g,M.roof);me.scale.set((p.w/2+ov)/.7071,1,(p.d/2+ov)/.7071);me.position.set(p.x,H+rh/2,p.z);e.add(me);return rh}
  if(r==='shed'){const rh=Math.min(1.6,p.d*.25),L=Math.hypot(p.d+2*ov,rh),a=Math.atan2(rh,p.d+2*ov),s=B(p.w+2*ov,.12,L,M.roof,p.x,H+rh/2,p.z,e);s.rotation.x=a;
    if(!PK[p.k].open)for(const x of[x0,x1+.15])triZ(e,M.wall,[[z0,H],[z1,H],[z1,H+rh*(p.d/(p.d+2*ov))]],x,.15);return rh}
  const alongX=p.w>=p.d,span=alongX?p.d:p.w,rh=Math.min(3,span*.36),half=span/2+ov,L=Math.hypot(half,rh),a=Math.atan2(rh,half),len=(alongX?p.w:p.d)+2*ov;
  for(const s of[-1,1]){const sl=alongX?B(len,.12,L,M.roof,p.x,H+rh/2,p.z+s*half/2,e):B(L,.12,len,M.roof,p.x+s*half/2,H+rh/2,p.z,e);if(alongX)sl.rotation.x=s*a;else sl.rotation.z=-s*a}
  if(alongX){for(const x of[x0+.15,x1])triZ(e,M.wall,[[z0,H],[z1,H],[p.z,H+rh]],x,.15)}else{for(const z of[z0,z1-.15])triX(e,M.wall,[[x0,H],[x1,H],[p.x,H+rh]],z,.15)}return rh}
function customHome(st){const c=SS[st.style]||SS.midcentury,Hh=newH(),{ext,lv}=Hh,F=st.F||3.05,b=.35,M=(Hh.M=mats(st,c)),P=cps();
  IW=RICH?fmat('plaster',S.iw||'#f4efe6'):pmat(S.iw||'#f4efe6',.92);const FM=fmat('plank',S.ifl||'#b08a5e'),CM=pmat('#f7f5f0',.9),dm=fmat('plank','#a07a55');
  const E=P.map((p,i)=>({...p,i,...bx(p)})),enc=E.filter(p=>BLDGK(p.k));Hh.b=b;Hh.F=F;Hh.NL=Math.max(1,...enc.map(p=>p.fl));Hh.cviews=[];
  const main=enc.filter(p=>p.k!=='garage'&&p.k!=='sun').sort((a,b_)=>b_.z1-a.z1)[0]||enc[0];let stairP=enc.find(p=>p.fl>1&&p.d>=6&&p.w>=4);let SH=null;
  if(stairP){const n=16,rise=F/n,run=.27,sx0=stairP.x0+.22,sx1=sx0+1,zs=stairP.z1-.9;SH=[sx0-.05,sx1+.05,zs-n*run,zs];
    for(let i=1;i<=n;i++){const y=b+i*rise,zc=zs-(i-.5)*run;B(1,.05,run+.02,FM,(sx0+sx1)/2,y-.025,zc,lv[0]);B(1,rise,.02,IW,(sx0+sx1)/2,y-rise/2,zc+run/2,lv[0]);Hh.sur.push([sx0,sx1,zs-i*run,zs-(i-1)*run,y])}
    const st2=B(1,.2,n*run,IW,(sx0+sx1)/2,b+F/2-.3,zs-n*run/2,lv[0]);st2.rotation.x=-Math.atan2(F,n*run);
    B(.05,.05,n*run,pmat('#3a2c20',.6),sx1+.03,b+F+.95,zs-n*run/2,lv[1]);for(let z=zs-.1;z>zs-n*run;z-=.14)B(.03,.95,.03,pmat('#3a2c20',.6),sx1+.03,b+F+.47,z,lv[1]);Hh.sol.push([sx1-.02,sx1+.08,zs-n*run,zs,b+F,b+F+1.1])}
  const edges=p=>[{ax:'x',c:p.z1,a:p.x0,b:p.x1,o:1,side:'s'},{ax:'x',c:p.z0,a:p.x0,b:p.x1,o:-1,side:'n'},{ax:'z',c:p.x0,a:p.z0,b:p.z1,o:-1,side:'w'},{ax:'z',c:p.x1,a:p.z0,b:p.z1,o:1,side:'e'}];
  const glass=[],frames=[];
  for(const p of enc){const isSun=p.k==='sun';
    for(let l=0;l<p.fl;l++){const y0=b+l*F,top=y0+F;
      // floor slab (with stair hole on level 1)
      const slab=(x0,x1,z0,z1)=>{if(x1-x0<.05||z1-z0<.05)return;const s=B(x1-x0,.2,z1-z0,FM,(x0+x1)/2,y0-.1,(z0+z1)/2,lv[l]);s.userData.fl=l;Hh.floors[l].push(s);Hh.sur.push([x0,x1,z0,z1,y0])};
      if(l===1&&p===stairP&&SH){slab(SH[1],p.x1,p.z0,p.z1);slab(p.x0,SH[1],p.z0,SH[2]);slab(p.x0,SH[1],SH[3],p.z1)}else slab(p.x0,p.x1,p.z0,p.z1);
      if(!isSun||l>0)B(p.w,.02,p.d,CM,p.x,top-.01,p.z,Hh.ceil);
      for(const ed of edges(p)){const ops=[],L=ed.b-ed.a,shared=[];
        for(const q of enc){if(q===p||q.fl<=l)continue;const qe=edges(q).find(f=>f.ax===ed.ax&&Math.abs(f.c-ed.c)<.06&&f.o===-ed.o);if(!qe)continue;const a=Math.max(ed.a,qe.a),bb=Math.min(ed.b,qe.b);if(bb-a>1.3)shared.push([a,bb])}
        for(const[a,bb]of shared){const m=(a+bb)/2;ops.push([m-.6,m+.6,0,2.2])}
        const free=v=>!shared.some(([a,bb])=>v>a-.2&&v<bb+.2);
        if(l===0&&p===main&&ed.side==='s'){const m=ed.a+L*.35;ops.push([m-.5,m+.5,0,2.25]);Hh.fdoor=[m,ed.c]}
        if(l===0&&p.k==='garage'&&ed.side==='s'){const gw=Math.min(L-1,4.8),m=(ed.a+ed.b)/2;ops.push([m-gw/2,m+gw/2,0,2.3]);const gd=B(gw,2.3,.06,fmat('garage',st.tc==='#ffffff'?'#f1efe9':st.tc),m,y0+1.15,ed.c,ext);Hh.sol.push([m-gw/2,m+gw/2,ed.c-.1,ed.c+.1,y0,y0+2.3])}
        else if(isSun&&!shared.length){ops.push([ed.a+.3,ed.b-.3,.35,F-.35]);glass.push([ed,ed.a+.3,ed.b-.3,y0+.35,y0+F-.35,1])}
        else if(!(p.k==='garage'&&l===0)){const n=Math.max(0,Math.floor((L-.8)/2.3));for(let k=0;k<n;k++){const m=ed.a+L*(k+.5)/n,ww=p.k==='two'||p.k==='room'?1.1:1;if(!free(m)||ops.some(o=>m+ww/2>o[0]-.3&&m-ww/2<o[1]+.3))continue;ops.push([m-ww/2,m+ww/2,.9,2.25]);glass.push([ed,m-ww/2,m+ww/2,y0+.9,y0+2.25,0])}}
        wallO(lv[l],M.wall,ed.ax,ed.c,ed.a-(ed.ax==='x'?.09:0),ed.b+(ed.ax==='x'?.09:0),y0,F,ops,.18,Hh.sol,null);
        wallO(lv[l],IW,ed.ax,ed.c-ed.o*.1,ed.a+.1,ed.b-.1,y0,F-.01,ops,.02,null,Hh.walls)}
      if(l===0||p.fl>1){const cx=p===stairP?p.x1-.9:p.x0+.9,cz=p.z1-.9,yaw=Math.atan2(-(p.x-cx),-(p.z-cz));Hh.cviews.push([PK[p.k].n+(p.fl>1?[' downstairs',' upstairs',' top floor'][l]:''),cx,l,cz,yaw,-.12])}}
    Hh.roofH=Math.max(Hh.roofH||0,b+p.fl*F+roofOn(Hh,M,p,b+p.fl*F));
    B(p.w+.06,b,p.d+.06,M.stone,p.x,b/2,p.z,ext)}
  for(const[ed,a,bb,y0,y1,big]of glass){const w=bb-a,h=y1-y0,m=(a+bb)/2,ym=(y0+y1)/2,pz=ed.c+ed.o*.02;
    if(ed.ax==='x'){B(w,h,.02,GLT,m,ym,ed.c,ext);for(const[fw,fh,fx,fy]of[[w+.12,.08,m,y1+.04],[w+.16,.08,m,y0-.04],[.07,h,a-.03,ym],[.07,h,bb+.03,ym]])B(fw,fh,.1,M.trim,fx,fy,pz,ext);if(big)for(let x=a+1;x<bb-.3;x+=1)B(.05,h,.08,M.trim,x,ym,pz,ext);else B(.04,h,.06,M.trim,m,ym,pz,ext)}
    else{B(.02,h,w,GLT,ed.c,ym,m,ext);for(const[fw,fh,fz,fy]of[[w+.12,.08,m,y1+.04],[w+.16,.08,m,y0-.04],[.07,h,a-.03,ym],[.07,h,bb+.03,ym]])B(.1,fh,fw,M.trim,pz,fy,fz,ext);if(big)for(let z=a+1;z<bb-.3;z+=1)B(.08,h,.05,M.trim,pz,ym,z,ext);else B(.06,h,.04,M.trim,pz,ym,m,ext)}}
  if(Hh.fdoor){const[m,c]=Hh.fdoor;B(1.12,.1,.12,M.trim,m,b+2.3,c+.05,ext);for(const s of[-1,1])B(.08,2.25,.12,M.trim,m+s*.54,b+1.12,c+.05,ext);const lf=B(.96,2.2,.05,M.door,m-.46,b+1.1,c+.3,ext);lf.position.x=m-.48+.48*Math.cos(1.2);lf.rotation.y=-1.2}
  for(const p of E.filter(q=>PK[q.k].land)){const pg=new T3.Group();pg.userData.land=p.i;landOn(Hh,p,M,pg);ext.add(pg)}
  for(const p of E.filter(q=>PK[q.k].open)){const{x0,x1,z0,z1}=bx(p),h=p.k==='deck'?b:b,pm=p.k==='deck'?dm:fmat('plank','#b9a58a');B(p.w,h,p.d,pm,p.x,h/2,p.z,ext);Hh.sur.push([x0,x1,z0,z1,h]);
    const st=Math.max(1,Math.round(h/.17));for(let i=1;i<=st;i++){const hh=h-i*h/st;if(hh>.01)B(1.4,hh,.3,pm,p.x,hh/2,z1+(i-.5)*.3,ext);Hh.sur.push([p.x-.7,p.x+.7,z1+(i-1)*.3,z1+i*.3,Math.max(0,hh)])}
    if(p.k==='porch'){for(let x=x0+.15;x<=x1-.1;x+=Math.max(1.8,(p.w-.3)/Math.max(1,Math.round((p.w-.3)/2.4)))){C(.08,.08,2.6,M.trim,x,h+1.3,z1-.15,ext,10);Hh.sol.push([x-.12,x+.12,z1-.27,z1-.03,h,h+3])}C(.08,.08,2.6,M.trim,x1-.15,h+1.3,z1-.15,ext,10);roofOn(Hh,M,p,h+2.6)}
    else{for(const[a,bb,c,ax]of[[x0,x1,z1-.03,'x'],[z0,z1,x0+.03,'z'],[z0,z1,x1-.03,'z']]){if(ax==='x'){const g0=p.x-.75,g1=p.x+.75;for(const[s0,s1]of[[a,g0],[g1,bb]])if(s1-s0>.2){B(s1-s0,.05,.08,dm,(s0+s1)/2,h+.95,c,ext);for(let x=s0+.06;x<s1;x+=.14)B(.03,.9,.03,dm,x,h+.47,c,ext);Hh.sol.push([s0,s1,c-.06,c+.06,h,h+1])}}
      else{if(enc.some(q=>Math.abs((c<p.x?q.x1:q.x0)-(c<p.x?x0:x1))<.1&&q.z1>z0&&q.z0<z1))continue;B(.08,.05,bb-a,dm,c,h+.95,(a+bb)/2,ext);for(let z=a+.06;z<bb;z+=.14)B(.03,.9,.03,dm,c,h+.47,z,ext);Hh.sol.push([c-.06,c+.06,a,bb,h,h+1])}}}}
  const xs=E.length?E.flatMap(p=>[p.x0,p.x1]):[-.5,.5],zs=E.length?E.flatMap(p=>[p.z0,p.z1]):[-1,0];Hh.W=Math.max(...xs)-Math.min(...xs);Hh.D=Math.max(1,-Math.min(...zs));Hh.cx=(Math.max(...xs)+Math.min(...xs))/2;
  shadowAll(ext);for(const g of lv)shadowAll(g);return Hh}
// ---- stats ----
function custStats(){const P=cps(),enc=P.filter(p=>BLDGK(p.k)),F=(S.chsub||2.85)+.2,sq=Math.round(enc.reduce((s,p)=>s+p.w*p.d*p.fl,0)*10.764/10)*10,fl=Math.max(1,...enc.map(p=>p.fl));
  const hft=Math.round(((HOME&&HOME.roofH)||(.35+fl*F+2.5))*3.281),allow=(S.lot&&S.lot.hgt)||35,lw=S.lw||20,FY=S.fy==null?-5:S.fy,BY=9+(S.by==null?8:S.by),L=lotBox();
  const bad=[];for(const p of P){if(PK[p.k].land&&p.k!=='pool')continue;const q=bx(p);if(q.x0<L.x0-.01||q.x1>L.x1+.01)bad.push('side');if(q.z1>(PK[p.k].open?L.zo:L.zf)+.01)bad.push('front');if(q.z0<L.z0-.01)bad.push('back')}
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){if(!clash(P[i],P[j]))continue;const a=bx(P[i]),c=bx(P[j]);if(Math.min(a.x1,c.x1)-Math.max(a.x0,c.x0)>.05&&Math.min(a.z1,c.z1)-Math.max(a.z0,c.z0)>.05)bad.push('overlap')}
  const beds=Math.max(enc.length?1:0,Math.round(enc.filter(p=>p.k!=='garage'&&p.k!=='sun').reduce((s,p)=>s+p.w*p.d*(p.fl-(p.fl>1?0:.5)),0)/32));
  return{sq,fl,hft,allow,bad:[...new Set(bad)],beds,lotsq:Math.round(lw*(12+FY+BY)*10.764)}}
// ---- builder UI ----
function pIcon(k){const O=[44,26,4.6],P=(x,y,z)=>[O[0]+(x-y)*O[2]*.866,O[1]+(x+y)*O[2]*.5-z*O[2]],pl=(pts,f)=>`<polygon points="${pts.map(q=>q.join(',')).join(' ')}" fill="${f}" stroke="#3b3b3b" stroke-width="1"/>`;
  const bxs=(x,y,z,w,d,h,c)=>pl([P(x+w,y,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x+w,y,z+h)],shade(c,-.12))+pl([P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x,y+d,z+h)],shade(c,-.25))+pl([P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)],c);
  const s={room:bxs(-2,-2,0,4,4,3,'#f2efe8'),two:bxs(-1.5,-1.5,0,3,3,5.2,'#f2efe8'),wing:bxs(-4,-1,0,7,2.6,2.4,'#f2efe8'),garage:bxs(-2,-2,0,4,4,2.6,'#e6e1d6'),sun:bxs(-2,-2,0,3.6,3.6,2.4,'#bfe0ff'),porch:bxs(-3,-1,0,6,2.4,.35,'#c9b79a')+bxs(-2.9,1.1,.35,.25,.25,2.2,'#ffffff')+bxs(2.7,1.1,.35,.25,.25,2.2,'#ffffff'),deck:bxs(-3,-2,0,6,4,.4,'#a07a55'),
   tree:bxs(-.3,-.3,0,.6,.6,2.4,'#7a5a40')+`<circle cx="44" cy="15" r="13" fill="#7fae62" stroke="#3b3b3b"/>`,pine:bxs(-.3,-.3,0,.6,.6,1.2,'#7a5a40')+`<polygon points="44,2 58,32 30,32" fill="#4d7a4a" stroke="#3b3b3b"/>`,shrub:`<ellipse cx="44" cy="32" rx="16" ry="11" fill="#6f9a55" stroke="#3b3b3b"/>`,
   hedge:bxs(-4,-.6,0,8,1.2,1.8,'#5f8a4a'),fence:`<g stroke="#3b3b3b" fill="#fff">${[0,1,2,3,4,5,6].map(i=>`<rect x="${18+i*8}" y="${14+i*2}" width="5" height="20"/>`).join('')}</g>`,flowers:bxs(-3,-1,0,6,2,.4,'#7a5a40')+`${[[34,30,'#e0566b'],[42,33,'#f2c14e'],[50,36,'#9b6bd1'],[58,38,'#e86fa4'],[38,36,'#ef8a3c']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="3.2" fill="${c}" stroke="#3b3b3b" stroke-width=".6"/>`).join('')}`,
   path:bxs(-.8,-4,0,1.6,8,.15,'#d6d0c6'),patio:bxs(-3,-3,0,6,6,.2,'#c9beb0'),pool:bxs(-2.4,-4,0,4.8,8,.25,'#e9e4da')+`<polygon points="${[P(-1.9,-3.5,.26),P(1.9,-3.5,.26),P(1.9,3.5,.26),P(-1.9,3.5,.26)].map(q=>q.join(',')).join(' ')}" fill="#7cc7dc" stroke="#3b3b3b"/>`}[k];
  return`<svg width="88" height="52" viewBox="0 0 88 52">${s}</svg>`}
function bldUI(){let el=$('bld');const host=$('pop')&&$('pop').parentElement;if(!host)return;if(!el){el=document.createElement('div');el.id='bld';el.className='bld';host.appendChild(el);
  el.innerHTML=`<div class="bpal" id="bpal"></div>
   <div class="btop"><button data-bact="done" class="on">Done</button><button data-bact="undo">Undo</button><button data-bact="reset">Start over</button></div>
   <div class="btb" id="btb"></div><div class="bst" id="bst"></div>`;
  el.addEventListener('click',e=>{const tb=e.target.closest('[data-bpt]');if(tb){BPT=tb.dataset.bpt;palUI();return}if(e.target.closest('#bst')&&!e.target.closest('button')){$('bst').classList.toggle('open');return}const pk=e.target.closest('[data-pk]');if(pk){startGhost(pk.dataset.pk);return}const a=e.target.closest('[data-bact]');if(a&&!a.closest('.btb'))bAct(a.dataset.bact)});
  el.addEventListener('pointerdown',e=>e.stopPropagation())}
  el.classList.toggle('on',!!BLD);palUI();bldStats();bldTb();bldInit()}
let BPT='home';function palUI(){const p=$('bpal');if(!p)return;const ks=Object.keys(PK).filter(k=>BPT==='yard'?PK[k].land:!PK[k].land);
  p.innerHTML=`<div class="bpt"><button data-bpt="home" class="${BPT==='home'?'on':''}">Home</button><button data-bpt="yard" class="${BPT==='yard'?'on':''}">Yard</button></div>`+ks.map(k=>`<button data-pk="${k}">${pIcon(k)}<span>${PK[k].n}</span></button>`).join('')}
function bldStats(){const s=$('bst');if(!s)return;if(!cps().length){s.innerHTML='<div class="bline"><span>Empty lot</span><span style="font-weight:400;opacity:.75">Pick a piece below, then '+(matchMedia('(pointer:coarse)').matches?'tap':'click')+' inside the dashed line.</span></div>';return}const t=custStats(),E=estimate(),ok=!t.bad.length;
  const bb=custBB();s.innerHTML=`<div class="bline"><span>${t.sq.toLocaleString()} sq ft</span><span>${bb[0]} bed · ${bb[1]} bath</span><span class="${ok?'ok':'no'}">${ok?'✓ Fits':'✕ Doesn\u2019t fit'}</span><span>${t.hft} of ${t.allow} ft</span><span>${usdK(E.total)}</span><span style="opacity:.5">▾</span></div><div class="bmore"><div class="bs">About ${t.beds} bedroom${t.beds>1?'s':''} · ${t.fl} floor${t.fl>1?'s':''}</div>
   <div class="bc c2"><b>Height</b><span>${t.hft} ft of ${t.allow} ft allowed</span><div class="bbar"><i style="width:${Math.min(100,Math.round(100*t.hft/t.allow))}%;${t.hft>t.allow?'background:#ff8a8a':''}"></i></div></div>
   <div class="bc ${ok?'c0':'cx'}"><b>${ok?'✓ Fits your lot':'Doesn\u2019t fit yet'}</b><span>${ok?'Inside the dashed setback lines.':t.bad.map(x=>({side:'Too close to a side line',front:'Too far toward the street',back:'Too close to the back line',overlap:'Two pieces overlap'})[x]).join('. ')+'.'}</span></div>
   <div class="bc c3"><b>Estimate</b><span>About ${usd(E.total)} all in</span></div></div>`}
function bldTb(){const t=$('btb');if(!t)return;const P=cps(),p=P[BSEL];if(!BLD||!p){t.classList.remove('on');return}t.classList.add('on');const op=PK[p.k].open||PK[p.k].land,rnd_=/tree|pine|shrub/.test(p.k);
  t.innerHTML=`<span class="bn">${PK[p.k].n}</span><button data-bact="rot">⟲ Turn</button>${rnd_?'<button data-bact="s+">Bigger</button><button data-bact="s-">Smaller</button>':`<button data-bact="w+">${p.k==='fence'||p.k==='hedge'?'Longer':'Wider'}</button><button data-bact="w-">${p.k==='fence'||p.k==='hedge'?'Shorter':'Narrower'}</button>${p.k==='fence'||p.k==='hedge'?'':'<button data-bact="d+">Deeper</button><button data-bact="d-">Shallower</button>'}`}${op?'':`<button data-bact="f+">＋ Floor</button><button data-bact="f-">− Floor</button><button data-bact="roof">Roof: ${ROOFN[p.roof]}</button>`}<button data-bact="del" class="del">Delete</button>`;
  t.onclick=e=>{const a=e.target.closest('[data-bact]');if(a)bAct(a.dataset.bact)};if(!btbPos.on){btbPos.on=1;requestAnimationFrame(()=>{btbPos.on=0;btbPos()})}}
function btbPos(){const t=$('btb'),p=cps()[BSEL];if(!t||!BLD||!p||!t.classList.contains('on')||!R){return}const h=PK[p.k].land?(PK[p.k].h||1)*(/tree|pine|shrub/.test(p.k)?p.w/PK[p.k].w:1):PK[p.k].open?.6:p.fl*3.05+(p.roof==='none'?.5:2.6);const v=new T3.Vector3(p.x,h+.4,p.z).project(cam),r=R.domElement.getBoundingClientRect(),hr=$('bld').getBoundingClientRect();
  let x=(v.x+1)/2*r.width+r.left-hr.left,y=(1-v.y)/2*r.height+r.top-hr.top-10;x=Math.max(t.offsetWidth/2+10,Math.min(hr.width-t.offsetWidth/2-10,x));y=Math.max(t.offsetHeight+60,Math.min(hr.height-130,y));t.style.left=x+'px';t.style.top=y+'px';requestAnimationFrame(btbPos)}
function snapP(p,skip){const P=cps(),g=v=>Math.round(v*2)/2;p.x=g(p.x);p.z=g(p.z);const q=bx(p);let bdx=.7,bdz=.7,sx=0,sz=0;
  P.forEach((o,i)=>{if(i===skip)return;const r=bx(o);for(const[a,c]of[[q.x0,r.x1],[q.x1,r.x0],[q.x0,r.x0],[q.x1,r.x1]]){const d=c-a;if(Math.abs(d)<Math.abs(bdx)){bdx=d;sx=1}}for(const[a,c]of[[q.z0,r.z1],[q.z1,r.z0],[q.z0,r.z0],[q.z1,r.z1]]){const d=c-a;if(Math.abs(d)<Math.abs(bdz)){bdz=d;sz=1}}});
  if(sx)p.x+=bdx;if(sz)p.z+=bdz;return p}
function unstick(p,skip){for(let it=0;it<8;it++){let hit=0;cps().forEach((o,i)=>{if(i===skip||!clash(p,o))return;const a=bx(p),c=bx(o),ox=Math.min(a.x1,c.x1)-Math.max(a.x0,c.x0),oz=Math.min(a.z1,c.z1)-Math.max(a.z0,c.z0);if(ox>.05&&oz>.05){hit=1;if(ox<oz)p.x+=p.x<o.x?-ox:ox;else p.z+=p.z<o.z?-oz:oz}});if(!hit)return true}return!overlaps(p,skip)}
function clash(a,c){const la=PK[a.k].land,lc=PK[c.k].land;if(la&&lc)return a.k==='pool'||c.k==='pool'?!(/path|patio/.test(a.k+c.k)):false;if(la||lc){const o=la?c:a;return BLDGK(o.k)||(o.k==='deck'&&(la?a:c).k!=='path')}return true}
function overlaps(p,skip){return cps().some((o,i)=>{if(i===skip||!clash(p,o))return false;const a=bx(p),c=bx(o);return Math.min(a.x1,c.x1)-Math.max(a.x0,c.x0)>.05&&Math.min(a.z1,c.z1)-Math.max(a.z0,c.z0)>.05})}
function ghostMesh(p,bad){if(GM){W3.remove(GM);GM.geometry.dispose()}const h=PK[p.k].land?Math.max(.15,PK[p.k].h*(p.k==='tree'||p.k==='pine'||p.k==='shrub'?p.w/PK[p.k].w:1)):PK[p.k].open?.5:p.fl*3.05+.35;GM=new T3.Mesh(new T3.BoxGeometry(p.w,h,p.d),new T3.MeshBasicMaterial({color:bad?0xff7a7a:0x7cc4ff,transparent:true,opacity:.45,depthWrite:false}));GM.position.set(p.x,h/2,p.z);W3.add(GM)}
function selMesh(){if(SELM){W3.remove(SELM);SELM.geometry.dispose();SELM=null}const p=cps()[BSEL];if(!BLD||!p)return;const h=PK[p.k].land?Math.max(.2,PK[p.k].h*(p.k==='tree'||p.k==='pine'||p.k==='shrub'?p.w/PK[p.k].w:1)):PK[p.k].open?.6:p.fl*3.05+.5;SELM=new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(p.w+.2,h,p.d+.2)),new T3.LineBasicMaterial({color:0x2a7fc4}));SELM.position.set(p.x,h/2,p.z);W3.add(SELM)}
function groundAtPtr(){if(!PTR)return null;setRay(PTR[0],PTR[1]);const pl=new T3.Plane(new T3.Vector3(0,1,0),0),v=new T3.Vector3();return ray.ray.intersectPlane(pl,v)?v:null}
function startGhost(k){const d=PK[k];GHOST={k,w:d.w,d:d.d,fl:d.fl,roof:d.roof,x:0,z:-14};BSEL=-1;selMesh();bldTb();showHint('Move over your lot and click to place it. Press Esc to cancel.')}
function ghostMove(){if(!GHOST&&!BMOVE)return;const g=groundAtPtr();if(!g)return;if(GHOST){GHOST.x=g.x;GHOST.z=g.z;snapP(GHOST,-1);ghostMesh(GHOST,overlaps(GHOST,-1))}
  else if(BMOVE){const p=cps()[BSEL];p.x=g.x-BMOVE.dx;p.z=g.z-BMOVE.dz;snapP(p,BSEL);selMesh();ghostMesh(p,overlaps(p,BSEL));if(HOME)HOME.root.visible=true}}
function bPush(){BUNDO.push(JSON.stringify(cps()));if(BUNDO.length>30)BUNDO.shift()}
function bRebuild(){if(GM){W3.remove(GM);GM=null}busy(()=>{buildHome();selMesh();bldStats();bldTb();estChip()})}
function bldPick(){if(!BLD)return false;if(GHOST){const p=GHOST;if(!unstick(p,-1)){showHint('That spot overlaps another piece. Try next to it.');return true}bPush();cps().push({k:p.k,x:p.x,z:p.z,w:p.w,d:p.d,fl:p.fl,roof:p.roof});BSEL=cps().length-1;GHOST=null;bRebuild();showHint('Placed. Drag it to move, or use the toolbar to change it.');return true}
  const g=groundAtPtr(),h=HOME&&ray.intersectObject(HOME.root,true).find(x=>x.object.visible),pt=h?h.point:g;if(!pt)return true;const P=cps();let best=-1;P.forEach((p,i)=>{const q=bx(p);if(pt.x>q.x0-.3&&pt.x<q.x1+.3&&pt.z>q.z0-.3&&pt.z<q.z1+.3&&(best<0||(PK[P[best].k].open&&!PK[p.k].open)))best=i});
  BSEL=best;selMesh();bldTb();return true}
function bAct(a){const P=cps(),p=P[BSEL];if(a==='done'){setBld(0);return}if(a==='undo'){const s=BUNDO.pop();if(s){S.cust=JSON.parse(s);BSEL=-1;bRebuild()}return}if(a==='reset'){bPush();S.cust=CDEF();BSEL=-1;bRebuild();return}
  if(!p)return;bPush();const st=.5;if(a==='rot'){[p.w,p.d]=[p.d,p.w]}else if(a==='s+'){p.w=p.d=Math.min(9,p.w*1.25)}else if(a==='s-'){p.w=p.d=Math.max(.6,p.w/1.25)}else if(a==='w+')p.w=Math.min(16,p.w+st*2);else if(a==='w-')p.w=Math.max(PK[p.k].land?1:2.5,p.w-st*2);else if(a==='d+')p.d=Math.min(16,p.d+st*2);else if(a==='d-')p.d=Math.max(PK[p.k].land?.6:2,p.d-st*2);
  else if(a==='f+')p.fl=Math.min(3,p.fl+1);else if(a==='f-')p.fl=Math.max(1,p.fl-1);else if(a==='roof'){const R_=['gable','hip','flat','shed'];p.roof=R_[(R_.indexOf(p.roof)+1)%4]}else if(a==='del'){P.splice(BSEL,1);BSEL=-1}
  bRebuild()}
let LOTL=null;function lotLines(){if(LOTL){W3.remove(LOTL);LOTL.traverse(o=>o.geometry&&o.geometry.dispose());LOTL=null}if(!BLD)return;const L=lotBox(),g=new T3.Group(),mk=(z1,c)=>{const pts=[[L.x0,L.z0],[L.x1,L.z0],[L.x1,z1],[L.x0,z1],[L.x0,L.z0]].map(([x,z])=>new T3.Vector3(x,.06,z)),l=new T3.Line(new T3.BufferGeometry().setFromPoints(pts),new T3.LineDashedMaterial({color:c,dashSize:.5,gapSize:.3}));l.computeLineDistances();g.add(l)};mk(L.zf,0x2a7fc4);mk(L.zo,0x7cc4ff);LOTL=g;W3.add(g)}
function setBld(on){BLD=on?1:0;GHOST=null;if(GM){W3.remove(GM);GM=null}if(!BLD){BSEL=-1;selMesh()}if(BLD){if(S.where!=='out')setWhere('out');mode='orbit';orb.t=new T3.Vector3(1,1,-4);orb.r=30;orb.th=.55;orb.ph=.85;applyMode();showHint(cps().length?'Click a piece to change it, or add one from the tray below.':'Your empty lot. Pick a piece from the tray below to start.')}else{mode='tour';setTour(0,1);applyMode()}
  lotLines();bldUI();studioUI()}
function bldInit(){if(!R||bldInit.done)return;bldInit.done=1;const cv=R.domElement;
  cv.addEventListener('pointerdown',e=>{if(!BLD||GHOST||BSEL<0)return;const r=cv.getBoundingClientRect();PTR=[(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1];const g=groundAtPtr(),p=cps()[BSEL];if(!g||!p)return;const q=bx(p),h=HOME&&ray.intersectObject(HOME.root,true).find(x=>x.object.visible),pt=h?h.point:g;
    if(pt.x>q.x0-.3&&pt.x<q.x1+.3&&pt.z>q.z0-.3&&pt.z<q.z1+.3){bPush();BMOVE={dx:g.x-p.x,dz:g.z-p.z,moved:0};cv.setPointerCapture(e.pointerId);e.stopImmediatePropagation()}},{capture:true});
  cv.addEventListener('pointermove',e=>{if(!BLD)return;const r=cv.getBoundingClientRect();PTR=[(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1];if(BMOVE){BMOVE.moved=1;e.stopImmediatePropagation()}ghostMove()},{capture:true});
  cv.addEventListener('pointerup',e=>{if(BMOVE){const m=BMOVE.moved;BMOVE=null;e.stopImmediatePropagation();if(m){const p=cps()[BSEL];if(!unstick(p,BSEL)){S.cust=JSON.parse(BUNDO.pop());showHint('No room there. It went back where it was.')}bRebuild()}else BUNDO.pop()}},{capture:true});
  addEventListener('keydown',e=>{if(BLD&&e.key==='Escape'&&GHOST){GHOST=null;if(GM){W3.remove(GM);GM=null}}})}
function custBB(){const f=autoFurn();return[f.filter(o=>o.k==='bed').length,f.filter(o=>o.k==='tub').length]}
function autoFurn(){const P=cps(),enc=P.filter(p=>BLDGK(p.k)&&p.k!=='garage'),out=[],A=(k,x,z,L,r,y)=>out.push({k,x,z,L,r:r||0,y:y||0});
  const ground=enc.filter(p=>p.k!=='sun').sort((a,b)=>b.w*b.d-a.w*a.d);let used=0;
  let bath=0;const bedroom=(p,q,l)=>{const bxp=p.x+(p.w>6?1.2:0);A('bed',bxp,q.z0+1.3,l);A('night',bxp-1.2,q.z0+.45,l);A('night',bxp+1.2,q.z0+.45,l);A('tablelamp',bxp-1.2,q.z0+.45,l,0,.62);if(!bath&&p.w>=3.4&&p.d>=4){bath=1;A('tub',q.x1-1.0,q.z1-.5,l);A('vanity',q.x0+.6,q.z1-.35,l,PI);A('toilet',q.x0+1.45,q.z1-.32,l,PI)}else A('rug',bxp,q.z0+2.6,l);A('plant',q.x1-.5,q.z1-.6,l)};
  ground.forEach((p,i)=>{const q=bx(p);
    if(i===0){const cz=q.z0+Math.min(p.d*.45,3.2);A('rug',p.x+.6,cz+1.1,0);A('sofa',p.x+.6,cz-.2,0);A('coffee',p.x+.6,cz+1.2,0);A('armchair',p.x+.6-1.9,cz+1.3,0,P2);A('floorlamp',p.x+.6-1.9,cz,0);A('side',p.x+.6+1.4,cz-.2,0);A('tablelamp',p.x+.6+1.4,cz-.2,0,0,.58);A('plant',q.x1-.5,q.z1-.6,0);A('art',p.x+.6,q.z0+.12,0,0)}
    else if(i===1){A('counter',p.x-1.1,q.z0+.5,0);A('counter',p.x+1.1,q.z0+.5,0);A('dining',p.x,p.z+.6,0,P2);for(const s of[-1,1])for(const dz of[-.5,.5])A('chair',p.x+s*.6,p.z+.6+dz,0,s<0?P2:-P2);A('pendant',p.x,p.z+.6,0)}
    else if(p.w>=3&&p.d>=3.4)bedroom(p,q,0);else{A('armchair',p.x,p.z,0);A('plant',q.x1-.5,q.z0+.5,0)}
    for(let l=1;l<p.fl;l++)bedroom(p,q,l)});
  for(const p of enc.filter(p=>p.k==='sun')){A('armchair',p.x-.6,p.z,0,.4);A('plant',p.x+.9,p.z-.9,0);A('plant',p.x+.9,p.z+.9,0)}
  if(!ground.length&&!enc.length)return[];return out}
function dyoArt(){const O=[110,70,9],P=(x,y,z)=>[O[0]+(x-y)*O[2]*.866,O[1]+(x+y)*O[2]*.5-z*O[2]],pl=(pts,f)=>`<polygon points="${pts.map(q=>q.join(',')).join(' ')}" fill="${f}" stroke="#2b2b2b" stroke-width="1.3" stroke-linejoin="round"/>`,
 bxs=(x,y,z,w,d,h,c)=>pl([P(x+w,y,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x+w,y,z+h)],shade(c,-.1))+pl([P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x,y+d,z+h)],shade(c,-.22))+pl([P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h)],c),
 gr=(x,y,z,w,d,r,c)=>pl([P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d/2,z+r),P(x,y+d/2,z+r)],shade(c,-.15))+pl([P(x+w,y+d/2,z+r),P(x+w,y+d,z),P(x+w,y,z)],shade(c,-.05));
 return`<svg viewBox="0 0 220 150">${pl([P(-7,-6,0),P(8,-6,0),P(8,7,0),P(-7,7,0)],'#e6f3dc')}${bxs(-5,-4,0,5,5,5.2,'#f4efe6')}${gr(-5,-4,5.2,5,5,2.2,'#7d8a96')}${bxs(0.6,-3,0,4,4,2.8,'#ffe9cf')}${gr(.6,-3,2.8,4,4,1.6,'#7d8a96')}
 ${bxs(-5,1.4,0,5,1.8,.4,'#cdb796')}<g opacity=".85">${bxs(4.8,1.6,0,2.6,2.6,2.4,'#bfe0ff')}</g><path d="M${P(6.1,2.9,3.4).join(',')}l0,-14" stroke="#2a7fc4" stroke-width="2" stroke-dasharray="3 3"/><circle cx="${P(6.1,2.9,3.4)[0]}" cy="${P(6.1,2.9,3.4)[1]-18}" r="7" fill="#2a7fc4"/><path d="M${P(6.1,2.9,3.4)[0]-3},${P(6.1,2.9,3.4)[1]-18}h6M${P(6.1,2.9,3.4)[0]},${P(6.1,2.9,3.4)[1]-21}v6" stroke="#fff" stroke-width="1.6"/></svg>`}

function landOn(Hh,p,M,e0){const e=e0||Hh.ext,{x0,x1,z0,z1}=bx(p),sd=Math.round(Math.abs(p.x*13+p.z*7))%97;seed=sd+3;
  if(p.k==='tree'||p.k==='pine'){tree(p.x,p.z,e,p.w/(p.k==='pine'?3.4:4.2),p.k==='pine',1);Hh.sol.push([p.x-.25,p.x+.25,p.z-.25,p.z+.25,0,5]);return}
  const leaf=pmat('#3f6332',.95);
  if(p.k==='shrub'){const s=SP(p.w/2,leaf,p.x,p.w*.38,p.z,e,9,7);s.scale.y=.8;SP(p.w*.32,pmat('#4f7a3a',.95),p.x+p.w*.18,p.w*.55,p.z-p.w*.1,e,8,6);return}
  if(p.k==='hedge'){const along=p.w>=p.d,L=along?p.w:p.d,T=Math.min(p.w,p.d),hm=[pmat('#3f6332',.95),pmat('#456b36',.95),pmat('#3a5c2e',.95)];let k=0;for(let t=-L/2+.4;t<=L/2-.39;t+=.42){const s=SP(.55,hm[k++%3],along?p.x+t:p.x+(rnd()-.5)*.06,.62+rnd()*.08,along?p.z+(rnd()-.5)*.06:p.z+t,e,8,6);s.scale.set(along?1:T/1.1,1.25,along?T/1.1:1)}Hh.sol.push([x0,x1,z0,z1,0,1.4]);return}
  if(p.k==='fence'){const fm=pmat('#f4f2ec',.6),along=p.w>=p.d,L=along?p.w:p.d;for(const y of[.35,.85])B(along?L:.05,.07,along?.05:L,fm,p.x,y,p.z,e);for(let t=-L/2+.06;t<=L/2;t+=.16){const q=B(.08,1.05,.03,fm,along?p.x+t:p.x,.52,along?p.z:p.z+t,e);if(!along)q.rotation.y=P2}for(let t=-L/2;t<=L/2+.01;t+=Math.max(1.5,L/Math.ceil(L/2.4)))B(.11,1.15,.11,fm,along?p.x+t:p.x,.57,along?p.z:p.z+t,e);Hh.sol.push([x0,x1,z0,z1,0,1.2]);return}
  if(p.k==='flowers'){B(p.w,.16,p.d,pmat('#4a3626',.95),p.x,.08,p.z,e);const fl=['#e0566b','#f2c14e','#f7f3ea','#9b6bd1','#ef8a3c','#e86fa4'];for(let i=0;i<Math.round(p.w*p.d*6);i++){const fx=x0+.12+rnd()*(p.w-.24),fz=z0+.12+rnd()*(p.d-.24);SP(.09,pmat('#4f7a3a',.9),fx,.22,fz,e,5,4);SP(.06,pmat(fl[i%6],.7),fx,.32,fz,e,5,4)}return}
  if(p.k==='path'){B(p.w,.05,p.d,fmat('cobble','#b9b2a6'),p.x,.025,p.z,e);Hh.sur.push([x0,x1,z0,z1,.05]);return}
  if(p.k==='patio'){B(p.w,.1,p.d,fmat('cobble','#a89c8c'),p.x,.05,p.z,e);Hh.sur.push([x0,x1,z0,z1,.1]);return}
  if(p.k==='pool'){poolG(e,Hh.sol,p.x,p.z,p.w,p.d,1);return}}
