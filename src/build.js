// ===== house builders =====
function mats(st,c){const sm=st.mat==='stone'||st.mat==='rough';return{wall:fmat(st.mat,st.fc),trim:st.tc===st.fc&&st.mat==='concrete'?fmat('concrete',st.fc):pmat(st.tc,.55),door:pmat(st.dc,.45),stone:fmat(sm?st.mat:'stone',sm?shade(st.fc,-.05):'#cfc4ab'),roof:fmat(st.rm||c.rk||'slate',st.rc||c.rc||'#4b4c50'),iron:pmat('#141414',.4,.6),shut:st.dc}}
function newH(){const g=new T3.Group(),ext=new T3.Group(),lv=[new T3.Group(),new T3.Group(),new T3.Group()],ceil=new T3.Group();g.add(ext,lv[0],lv[1],lv[2],ceil);return{g,ext,lv,ceil,sol:[],sur:[],walls:[],floors:[[],[],[]],ops:[[],[],[]],NL:1}}
function stoop(Hh,M,dx,b,w=1.7,iron=1){const n=Math.round(b/.19);if(n<1)return;const rise=b/n,run=.3,e=Hh.ext;
  B(w,b,.9,M.stone,dx,b/2,.45,e);Hh.sur.push([dx-w/2,dx+w/2,0,.9,b]);
  for(let i=1;i<n;i++){const hh=b-i*rise;B(w,hh,run,M.stone,dx,hh/2,.9+(i-.5)*run,e);Hh.sur.push([dx-w/2,dx+w/2,.9+(i-1)*run,.9+i*run,hh])}
  if(n>3&&iron){const L=Math.hypot((n-1)*run,b-rise),a=Math.atan2(b-rise,(n-1)*run);for(const s of[-1,1]){const x=dx+s*(w/2-.05);const r=B(.05,.06,L,M.iron,x,(b+rise)/2+.95,.9+(n-1)*run/2,e);r.rotation.x=a;for(let i=0;i<n;i+=2){const hh=b-i*rise;B(.025,.95,.025,M.iron,x,hh+.47,.9+Math.max(0,i-.5)*run,e)}B(.08,1.05,.08,M.iron,x,rise+.52,.9+(n-1.5)*run,e);Hh.sol.push([x-.08,x+.08,.05,.9+(n-1)*run+.05,0,b+1.2])}}}
// rear door: cut the ground-floor back wall, then a deck or patio with steps down to the yard
function rearCut(g,m,xa,xb,zc,t,y0,F,bx0,bx1,dh,sol,s0,s1,o0,o1){B(bx0-xa,F,t,m,(xa+bx0)/2,y0+F/2,zc,g);B(xb-bx1,F,t,m,(bx1+xb)/2,y0+F/2,zc,g);B(bx1-bx0,F-dh,t,m,(bx0+bx1)/2,y0+dh+(F-dh)/2,zc,g);
  sol.push([o0,bx0,s0,s1,y0,y0+F],[bx1,o1,s0,s1,y0,y0+F],[bx0,bx1,s0,s1,y0+dh,y0+F])}
function backSteps(Hh,M,x0,x1,zt,b,deck,wood){const e=Hh.ext,dm=wood?pmat('#8a6a4a',.75):M.stone,n=Math.max(0,Math.round(b/.18)),rise=n?b/n:0,run=.28,sw=Math.min(1.3,x1-x0),sx=x1-sw/2-.05;
  if(deck>0){const W=x1-x0,cx=(x0+x1)/2,zc=zt-deck/2;
    if(wood){const bd=fmat('plank','#a07a55'),fa=pmat('#6e5038',.7),cap=pmat('#7a5a40',.6),dk=pmat('#3a2c20',.9);
      B(W,.05,deck,bd,cx,b-.025,zc,e);B(W+.04,.2,.04,fa,cx,b-.1,zt-deck-.02,e);for(const x of[x0-.02,x1+.02])B(.04,.2,deck,fa,x,b-.1,zc,e);
      if(b>.3){const np=Math.max(2,Math.round(W/1.8));for(let k=0;k<=np;k++){const x=x0+.08+(W-.16)*k/np;B(.14,b-.2,.14,fa,x,(b-.2)/2,zt-deck+.1,e);B(.14,b-.2,.14,fa,x,(b-.2)/2,zt-.15,e)}
        for(let x=x0+.06;x<x1;x+=.09)B(.07,b-.22,.02,dk,x,(b-.22)/2,zt-deck+.16,e)}
      if(b>.3){const rails=[[x0+.03,'z'],[x1-.03,'z'],[zt-deck+.03,'x']],gap=[sx-sw/2-.05,sx+sw/2+.05];
        for(const[v,ax]of rails){const seg=ax==='z'?[[zt-deck,zt]]:[[x0,gap[0]],[gap[1],x1]];for(const[a,c]of seg){const L=c-a;if(L<.15)continue;const m=(a+c)/2;
          if(ax==='z'){B(.12,.04,L,cap,v,b+1,m,e);B(.05,.05,L,fa,v,b+.12,m,e);for(let z=a+.1;z<c;z+=.12)B(.035,.86,.035,fa,v,b+.55,z,e);Hh.sol.push([v-.07,v+.07,a,c,b,b+1.1])}
          else{B(L,.04,.12,cap,m,b+1,v,e);B(L,.05,.05,fa,m,b+.12,v,e);for(let x=a+.06;x<c;x+=.12)B(.035,.86,.035,fa,x,b+.55,v,e);Hh.sol.push([a,c,v-.07,v+.07,b,b+1.1])}
          for(const p of[a,c]){const px=ax==='z'?v:p,pz=ax==='z'?p:v;B(.11,1.05,.11,fa,px,b+.52,pz,e);B(.15,.04,.15,cap,px,b+1.06,pz,e);SP(.035,emat('#fff3dc','#ffd9a0',.3,1.4),px,b+1.11,pz,e,8,6)}}}}
      if(deck>2.8){const pm=pmat('#b5653d',.75);for(const x of[x0+.45,x1-.45]){C(.26,.2,.42,pm,x,b+.21,zt-deck+.45,e,14);const s=SP(.3,pmat('#4d6a39',.9),x,b+.62,zt-deck+.45,e,10,8);s.scale.y=.85;Hh.sol.push([x-.3,x+.3,zt-deck+.15,zt-deck+.75,b,b+1])}
        const ch=pmat('#e9e2d4',.7);const qx=x1-1.6;for(const k of[-1,1]){const x=qx+k*.75,g=new T3.Group();g.position.set(x,b,zc-.1);g.rotation.y=PI+k*.3;e.add(g);B(.66,.06,.6,ch,0,.38,0,g);const bk=B(.66,.8,.05,ch,0,.75,-.36,g);bk.rotation.x=-.32;for(const s of[-1,1]){B(.07,.05,.72,ch,s*.36,.6,.02,g);B(.06,.58,.06,ch,s*.3,.29,.24,g);B(.06,.48,.06,ch,s*.3,.24,-.24,g)}Hh.sol.push([x-.4,x+.4,zc-.5,zc+.3,b,b+.9])}
        C(.22,.22,.03,pmat('#2b2b2b',.5,.3),qx,b+.5,zc-.1,e,16);C(.03,.03,.5,pmat('#2b2b2b',.5,.3),qx,b+.25,zc-.1,e,6)}}
    else{B(W,.08,deck,dm,cx,b-.04,zc,e);if(b>.3)for(const x of[x0+.1,x1-.1])for(const z of[zt-.1,zt-deck+.1])B(.12,b,.12,dm,x,b/2,z,e);
      if(b>.5){const rm=M.iron;for(const x of[x0+.03,x1-.03]){B(.05,.05,deck,rm,x,b+.95,zc,e);for(let z=zt-.1;z>zt-deck;z-=.14)B(.03,.95,.03,rm,x,b+.47,z,e);Hh.sol.push([x-.06,x+.06,zt-deck,zt,b,b+1.1])}}}
    Hh.sur.push([x0,x1,zt-deck,zt,b])}
  if(!n)return;const z0=zt-deck,tm=wood?fmat('plank','#a07a55'):dm,sm=wood?pmat('#6e5038',.7):dm;
  for(let i=1;i<=n;i++){const hh=b-i*rise,zc=z0-(i-.5)*run;if(hh>0){B(sw,.04,run+.02,tm,sx,hh-.02,zc,e);if(!wood)B(sw,hh,run,dm,sx,hh/2,zc,e);else B(sw-.04,rise-.04,.02,sm,sx,hh-rise/2,zc+run/2-.01,e)}Hh.sur.push([sx-sw/2,sx+sw/2,z0-i*run,z0-(i-1)*run,Math.max(hh,0)])}
  if(wood&&n>1){const L=Math.hypot(n*run,b),a=Math.atan2(b,n*run);for(const s of[-1,1]){const st=B(.05,.25,L,sm,sx+s*(sw/2-.03),b/2-.08,z0-n*run/2,e);st.rotation.x=-a;const rl=B(.05,.05,L,pmat('#7a5a40',.6),sx+s*(sw/2+.02),b/2+.92,z0-n*run/2,e);rl.rotation.x=-a;for(const t of[.05,.95]){const zz=z0-n*run*t,yy=b*(1-t);B(.08,.95,.08,sm,sx+s*(sw/2+.02),yy+.47,zz,e)}}}}
function rowHome(st,o={}){
  WG=st.gr!=null?st.gr:1;const c=RS[st.style]||RS.brown,Hh=newH(),{ext,lv}=Hh,W=6,D=12,F=st.F||3.6,b=c.base,H=b+c.fl*F,M=(Hh.M=mats(st,c)),sh=o.shell,simple=o.simple;
  Hh.b=b;Hh.F=F;Hh.W=W;Hh.D=D;
  const NL=sh?Math.min(c.fl,3):0,th=sh?.24:.18;Hh.NL=NL;const gl=f=>f<NL?GLT:pick(GLN);
  if(!sh){B(W-.02,H,D-th,M.wall,0,H/2,-D/2-th/2,ext);Hh.sol.push([-3,3,-D,0,0,H+4]);sideWinMesh(Hh,M,sideWins(c,F,'row',1,{x0:-1.75,x1:-.25}),b,F,3,D+.01,1,gl)}
  else{if(b>.02){B(W-.02,b-.03,D-th,M.wall,0,(b-.03)/2,-D/2-th/2,ext);for(const s of[-1,1])B(.2,.05,D,M.wall,s*2.9,b-.025,-D/2,ext);B(W-.02,.05,.2,M.wall,0,b-.025,-D+.1,ext)}Hh.sur.push([-3,3,-D,0,b]);
    Hh.bdoor={x0:-1.75,x1:-.25,h:2.35,type:'french'};const sw=Hh.sw=sideWins(c,F,'row',1,Hh.bdoor,S.addWin&&S.addWin.row,fdata());for(let L=0;L<NL;L++){const y0=b+L*F;B(.2,F,D,M.wall,-2.9,y0+F/2,-D/2,lv[L]);B(.2,F,D,M.wall,2.9,y0+F/2,-D/2,lv[L]);Hh.sol.push([-3,-2.78,-D,0,y0,y0+F],[2.78,3,-D,0,y0,y0+F]);const o=sw[L];if(L)wallO(lv[L],M.wall,'x',-D+.1,-2.8,2.8,y0,F,o.B,.2),Hh.sol.push([-3,3,-D,-D+.22,y0,y0+F]);else{wallO(lv[0],M.wall,'x',-D+.1,-2.8,2.8,y0,F,[...o.B,[-1.75,-.25,0,2.35]],.2);Hh.sol.push([-3,-1.75,-D,-D+.22,y0,y0+F],[-.25,3,-D,-D+.22,y0,y0+F],[-1.75,-.25,-D,-D+.22,y0+2.35,y0+F])}}sideWinMesh(Hh,M,sw,b,F,3,D,simple,gl,NL,.22);
    backSteps(Hh,M,-2.9,.6,-D,b,(st.yard||{deck:1}).deck?2.6:0,1);
    if(c.fl>NL)B(W-.02,H-b-NL*F,D-th,M.wall,0,(H+b+NL*F)/2,-D/2-th/2,ext)}
  if(c.roof==='flat')B(W-.04,.06,D-.1,pmat('#55575a',.95),0,H+.03,-D/2-.05,ext);
  const bays=[-1.8,0,1.8],rib=c.win==='ribbon',dx=rib?-2.05:-1.8;
  for(let f=0;f<c.fl;f++){
    const y0=b+f*F,op=null;
    if(rib){B(W,.28,.14,M.trim,0,y0+F-.14,.07,ext);const[x,w,h,yo]=f===0?[.9,3.2,2.5,.25]:[0,5.2,1.9,.7];ext.add(at(windowG(w,h,{c:f?5:3,r:1,glass:gl(f),simple},M),x,y0+yo,0));if(op)op.push([x-w/2,x+w/2,yo,yo+h]);continue}
    for(const x of bays){
      if(f===0&&x===dx)continue;if(c.turret&&x>1)continue;if(c.bay&&x>-1)continue;
      const tall=f===0&&(st.style==='greek'||b>1.1),w=c.win==='case'?.95:1.05,h=c.win==='case'?1.5:tall?2.35:f===c.fl-1&&c.fl>2?1.65:2.0,yb=y0+(F-h)/2+.15;
      const shape=c.win==='arch'?'arch':c.win==='point'?'point':'rect',hr=shape==='arch'?h-w/2:shape==='point'?h-w*.6:h;
      if(c.win==='deep'){for(const[a,bb,cx,cy]of[[1.6,.28,0,h+.14],[1.6,.28,0,-.14],[.28,h,-.66,h/2],[.28,h,.66,h/2]])B(a,bb,.7,M.trim,x+cx,yb+cy,.35,ext);ext.add(at(windowG(.9,h,{c:1,r:1,glass:gl(f)},M),x,yb,0));if(op)op.push([x-.45,x+.45,yb-y0,yb-y0+h]);continue}
      ext.add(at(windowG(w,h,{shape,c:c.win==='case'?3:shape==='rect'?(c.win==='rect'?2:3):2,r:c.win==='case'?3:c.win==='lintel'?4:2,simple,glass:gl(f),shut:(st.sh!=null?st.sh:c.shut)?M.shut:null},M),x,yb,0));
      if(op)op.push([x-w/2,x+w/2,yb-y0,yb-y0+hr]);
      if(c.win==='lintel')B(w+.4,.24,.12,M.stone,x,yb+h+.22,.06,ext);
      B(w+.3,.08,.18,M.stone,x,yb-.13,.09,ext);
      if(c.hood||(st.style==='brown'&&f===0))B(w+.5,.14,.28,c.hood?M.trim:M.stone,x,yb+h+.24,.14,ext);
      if(c.cor==='deco'&&f>0)B(1.1,.7,.06,M.trim,x,y0+.35,.03,ext);
    }
  }
  if(c.bay){const bh=H-b;if(c.bay==='square'){B(3.4,bh,.9,M.wall,1.1,b+bh/2,.45,ext);for(let f=0;f<c.fl;f++)for(const x of[.3,1.9]){const y=b+f*F+.8;ext.add(at(windowG(1,1.9,{c:2,r:4,simple,glass:gl(f)},M),x,y,.9));B(1.25,.08,.18,M.stone,x,y-.13,.99,ext)}}
    else{const cy=new T3.Mesh(new T3.CylinderGeometry(1.7,1.7,bh,28,1,false,-P2,PI),M.wall);cy.scale.z=.55;cy.position.set(1.1,b+bh/2,0);ext.add(cy);for(let f=0;f<c.fl;f++)for(const a of[-.75,0,.75]){const wg=windowG(.75,1.9,{shape:'arch',c:1,r:2,simple,glass:gl(f)},M);wg.position.set(1.1+1.7*Math.sin(a),b+f*F+.8,.935*Math.cos(a)-.02);wg.rotation.y=a;ext.add(wg)}}
    Hh.sol.push([-.6,2.8,0,1,0,H])}
  if(st.style==='brown'||c.fence)for(const x of[0,1.8])ext.add(at(windowG(.9,.85,{c:2,r:1,simple,glass:pick(GLN)},M),x,.45,0));
  if(c.quoin)for(let y=.2,i=0;y<H;y+=.45,i++)for(const s of[-1,1])B(i%2?.5:.35,.38,.1,M.stone,s*(3-(i%2?.25:.175)),y+.19,.05,ext);
  const dg=doorG({...c.door,open:sh},M);dg.position.set(dx,b,0);ext.add(dg);
  if(st.style==='brut')for(const[a,bb,cx,cy]of[[1.9,.4,0,2.8],[.4,2.8,-.75,1.4],[.4,2.8,.75,1.4]]){B(a,bb,.9,M.trim,dx+cx,cy,.45,ext)}
  if(st.style==='brut')Hh.sol.push([dx-.95,dx-.55,0,.9,0,3],[dx+.55,dx+.95,0,.9,0,3]);
  if(rib)B(1.6,.12,1.2,M.trim,dx,2.75,.6,ext);
  if(c.slats)for(let i=0;i<8;i++)B(.06,2.6,.08,pmat('#8a5a33',.6),-2.85+i*.1,1.3,.06,ext);
  stoop(Hh,M,dx,b);Hh.door=dg;
  if(c.fence&&!simple){for(const[a,bb]of[[-3,dx-.85],[dx+.85,3]]){B(bb-a,.05,.05,M.iron,(a+bb)/2,1,3.7,ext);B(bb-a,.05,.05,M.iron,(a+bb)/2,.2,3.7,ext);for(let x=a+.1;x<bb;x+=.14)B(.025,.95,.025,M.iron,x,.55,3.7,ext)}Hh.sol.push([-3,dx-.85,3.65,3.75,0,1.1],[dx+.85,3,3.65,3.75,0,1.1])}
  // cornice
  if(c.cor==='dentil'){B(W,.55,.35,M.trim,0,H+.27,.17,ext);B(W,.15,.6,M.trim,0,H+.62,.3,ext);if(!simple)for(let i=0;i<28;i++)B(.09,.12,.1,M.trim,-W/2+.12+i*.214,H-.06,.39,ext)}
  if(c.cor==='bracket'){B(W,.8,.4,M.trim,0,H+.4,.2,ext);B(W,.18,.8,M.trim,0,H+.88,.4,ext);for(let i=0;i<6;i++)B(.16,.55,.55,M.trim,-W/2+.3+i*(W-.6)/5,H+.5,.55,ext)}
  if(c.cor==='simple')B(W,.3,.45,M.trim,0,H+.15,.22,ext);
  if(c.cor==='coping')B(W,.14,.24,M.trim,0,H+.07,.1,ext);
  if(c.cor==='slab')B(W,1.1,1.6,M.trim,0,H+.55,.4,ext);
  if(c.cor==='cren'){B(W,.8,.3,M.stone,0,H+.4,.15,ext);for(let i=0;i<8;i++)B(.45,.5,.3,M.stone,-W/2+.35+i*.757,H+1.05,.15,ext)}
  if(c.cor==='deco'){for(const x of[-2.8,-.9,.9,2.8])B(.4,H+1.4,.3,M.stone,x,(H+1.4)/2,.15,ext);B(2.4,1.6,.3,M.stone,0,H+.8,.15,ext);B(1.2,2.5,.3,M.stone,0,H+1.25,.15,ext);B(W,.2,.3,M.trim,0,b+2.9,.16,ext)}
  if(c.roof==='pitch'){prismX([[.35,0],[-D/2,2.8],[-D-.35,0],[-D,.3],[0,.3]].map(([z,y])=>[z,y+H]),-W/2,W/2,[M.wall,M.roof],ext);
    for(const x of[-1.4,1.4]){B(1.3,1.5,1.8,M.trim,x,H+1.05,-1.2,ext);B(1.5,.12,2,M.roof,x,H+1.86,-1.2,ext);ext.add(at(windowG(.7,.9,{c:2,r:2,simple,glass:pick(GLN)},M),x,H+.6,-.29))}
    for(const x of[-2.6,2.6])B(.7,1.8,.7,fmat('brick','#7d3527'),x,H+2.7,-6,ext)}
  if(c.roof==='mansard'){B(W,.3,.5,M.trim,0,H+.15,.2,ext);const fr=frustum(W,D,W,D-2,2.8,M.roof);fr.position.set(0,H+.3,-D/2);ext.add(fr);
    for(const x of bays){B(1.2,1.7,1,M.trim,x,H+1.3,-.5,ext);ext.add(at(windowG(.7,1.2,{shape:'arch',c:1,r:2,simple,glass:pick(GLN)},M),x,H+.65,.0));B(1.4,.14,1.1,M.trim,x,H+2.2,-.45,ext)}}
  if(c.roof==='gable'||c.roof==='step'){const gh=c.gh||4;prismZ([[-W/2+.01,H],[W/2-.01,H],[0,H+gh]],-D,0,M.wall,ext);
    const a=Math.atan2(gh,W/2),L=Math.hypot(W/2,gh)+.04;
    for(const sg of[-1,1]){const r=B(L,.18,D+.6,M.roof,sg*(W/4+.09*Math.sin(a)-.02*Math.cos(a)),H+gh/2+.09*Math.cos(a)+.02*Math.sin(a),-D/2,ext);r.rotation.z=-sg*a}
    if(c.roof==='step'){for(let i=0;i<5;i++){const wd=W-i*1.2;B(wd,.9,.4,M.wall,0,H+.45+i*.9,-.2,ext);B(wd+.1,.08,.46,M.stone,0,H+.94+i*.9,-.2,ext)}ext.add(at(windowG(.8,1.1,{c:2,r:2,simple,glass:pick(GLN)},M),0,H+.7,0))}
    if(c.timber){const tm=M.trim;B(W,.2,.1,tm,0,b+F,.05,ext);B(W,.2,.1,tm,0,H,.05,ext);for(const x of[-2.85,-.9,.9,2.85])B(.18,F,.1,tm,x,b+F*1.5,.05,ext);B(.18,gh-.4,.1,tm,0,H+(gh-.4)/2,.05,ext);for(const sg of[-1,1]){const br=B(.16,2.2,.1,tm,sg*.9,H+1.1,.05,ext);br.rotation.z=sg*.6}ext.add(at(windowG(1.1,1.2,{c:3,r:2,simple,glass:pick(GLN)},M),0,H+.5,0))}
    if(c.turret){C(.95,.95,H+1.2,M.wall,2.15,(H+1.2)/2,.35,ext,28);const cn=new T3.Mesh(new T3.ConeGeometry(1.25,3.4,28),M.roof);cn.position.set(2.15,H+2.9,.35);ext.add(cn);
      for(let f=0;f<c.fl;f++)ext.add(at(windowG(.55,1.2,{shape:'arch',c:1,r:1,glass:pick(GLN)},M),2.15,b+f*F+1,1.27));
      const gm=new T3.Mesh(new T3.CircleGeometry(.55,32),GLD);gm.position.set(-.5,H+1.6,.03);ext.add(gm);const tr=new T3.Mesh(new T3.TorusGeometry(.6,.08,10,32),M.trim);tr.position.set(-.5,H+1.6,.05);ext.add(tr);
      const ch=B(.6,2.8,.6,M.stone,-1.9,H+2.6,-4,ext);ch.rotation.z=.08;Hh.sol.push([1.1,3,-.7,1.3,0,H])}
    if(c.roof==='gable'&&!c.timber&&!c.turret)ext.add(at(windowG(1,1.3,{shape:'arch',c:2,r:2,simple,glass:pick(GLN)},M),0,H+.5,0))}
  front(Hh,M,W-.02,H,b,F,c.fl,th,sh,b>.3?M.stone:M.wall);
  shadowAll(Hh.g);
  return Hh;
}
// windows on side and back walls: spaced evenly, kept clear of inside walls, the back door, a garage or side chimney; plus windows people add by clicking a wall
function sideWins(c,F,key,row,bd,user,fd){const Ly=LAY[key]||(row?LAY.row:LAY.sub),[x0,x1]=Ly.x,[z0,z1]=Ly.z,w=1,h=Math.min(2.2,F-1.4),yb=.9,out=[];
  const even=(a,b,sp)=>{const n=Math.max(1,Math.floor((b-a)/sp)),L=(b-a)/n;return[...Array(n)].map((_,i)=>a+(i+.5)*L)};
  for(let l=0;l<c.fl;l++){const parts=(Ly.walls||[]).filter(q=>q[0]===l),hit=(arr,p)=>arr.some(q=>Math.abs(q-p)<w/2+.28),o={L:[],R:[],B:[]};
    const zL=parts.filter(q=>q[1]==='x'&&q[3]<=x0+.05).map(q=>q[2]),zR=parts.filter(q=>q[1]==='x'&&q[4]>=x1-.05).map(q=>q[2]),xB=parts.filter(q=>q[1]==='z'&&q[3]<=z0+.05).map(q=>q[2]);
    const put=(sd,p)=>{const A=o[sd];if(A.some(q=>Math.abs((q[0]+q[1])/2-p)<w+.2))return;A.push([p-w/2,p+w/2,yb,yb+h])};
    const tvs=sd=>(fd||[]).filter(f=>f.k==='tv'&&(f.L||0)===l&&(sd==='L'?Math.abs(f.x-x0)<.4:sd==='R'?Math.abs(f.x-x1)<.4:Math.abs(f.z-z0)<.4)).map(f=>sd==='B'?f.x:f.z);
    const segs=(a,b2,cuts,sp,sd)=>{const cs=[a,...cuts.filter(q=>q>a+.1&&q<b2-.1).sort((u,v)=>u-v),b2],r=[],tv=tvs(sd);for(let i=0;i<cs.length-1;i++){const s0=cs[i]+.12,s1=cs[i+1]-.12;if(s1-s0<w+.5)continue;for(let p of even(s0,s1,sp)){const t=tv.find(q=>Math.abs(q-p)<w/2+.8);if(t!=null){const alt=[t-w/2-.85,t+w/2+.85].filter(q=>q-w/2>=s0&&q+w/2<=s1).sort((u,v)=>Math.abs(u-p)-Math.abs(v-p));if(!alt.length)continue;p=alt[0]}r.push(p)}}return r};
    if(!row){for(const p of segs(z0,z1,zL,4.2,'L'))if(!(c.chim==='side'&&p>-5.5&&p<-2.5)&&!(c.turret&&p>-2.2))put('L',p);if(!(c.garage&&l===0))for(const p of segs(z0,z1,zR,4.2,'R'))put('R',p)}
    const bc=l===0&&bd?[bd.x0-.3-w/2-.01,bd.x1+.3+w/2+.01]:[];for(const p of segs(x0,x1,[...xB,...bc],3.4,'B')){if(l===0&&bd&&p+w/2>bd.x0-.3&&p-w/2<bd.x1+.3)continue;if(hit(xB,p))continue;put('B',p)}
    for(const u of user||[]){if(u.l!==l||!o[u.s]||(row&&u.s!=='B'))continue;if(hit(u.s==='L'?zL:u.s==='R'?zR:xB,u.p))continue;if(u.s==='B'&&l===0&&bd&&u.p+w/2>bd.x0-.3&&u.p-w/2<bd.x1+.3)continue;if(u.s==='R'&&c.garage&&l===0)continue;put(u.s,u.p)}
    for(const k in o)o[k].sort((a,b)=>a[0]-b[0]);out.push(o)}
  return out}
function sideWinMesh(Hh,M,sw,b,F,X,D,simple,gl,NL=0,T=.26){const e=Hh.ext,jm=M.trim;sw.forEach((o,l)=>{const y0=b+l*F;
  for(const[sd,rot,px]of[['L',-P2,-X],['R',P2,X],['B',PI,null]])for(const[p0,p1,yb,yt]of o[sd]){const p=(p0+p1)/2,g=windowG(p1-p0,yt-yb,{c:2,r:2,simple,glass:gl(l)},M);g.rotation.y=rot;sd==='B'?g.position.set(p,y0+yb,-D):g.position.set(px,y0+yb,p);e.add(g);
    const sl=B(p1-p0+.2,.06,.16,M.trim,0,0,0,e);sl.rotation.y=rot;sd==='B'?sl.position.set(p,y0+yb-.05,-D-.07):sl.position.set(px+(sd==='L'?-.07:.07),y0+yb-.05,p);
    if(l<NL){const wd=p1-p0,ht=yt-yb,yc=y0+yb+ht/2,dc=T/2;for(const[a,bb,c,u,v]of[[.04,ht,T,-wd/2+.02,0],[.04,ht,T,wd/2-.02,0],[wd,.04,T,0,ht/2-.02],[wd,.04,T,0,-ht/2+.02]]){const j=sd==='B'?B(a,bb,c,jm,p+u,yc+v,-D+dc,e):B(c,bb,a,jm,(sd==='L'?-X+dc:X-dc),yc+v,p+u,e)}}}})}
function subHome(st,o={}){
  WG=st.gr!=null?st.gr:1;const c=SS[st.style]||SS.midcentury,Hh=newH(),{ext,lv}=Hh,W=12,D=9,F=st.F||3.05,b=c.base,H=b+c.fl*F,M=(Hh.M=mats(st,c)),sh=o.shell,simple=o.simple,ov=c.o,p=c.p||.4;
  Hh.b=b;Hh.F=F;Hh.W=W;Hh.D=D;const NL=sh?Math.min(c.fl,2):0,th=sh?.24:.18;Hh.NL=NL;const gl=f=>f<NL?GLT:pick(GLN),dx=-2;
  if(!sh){B(W,H,D-th,M.wall,0,H/2,-D/2-th/2,ext);Hh.sol.push([-6,6,-D,0,0,H+4]);sideWinMesh(Hh,M,sideWins(c,F,c.fl>1?'sub2':'sub',0,{x0:-1.05,x1:1.05}),b,F,6.01,D+.01,1,gl)}
  else{if(b>.02){B(W,b-.03,D-th,M.wall,0,(b-.03)/2,-D/2-th/2,ext);for(const s of[-1,1])B(.24,.05,D,M.wall,s*5.88,b-.025,-D/2,ext);B(W,.05,.24,M.wall,0,b-.025,-D+.12,ext)}Hh.sur.push([-6,6,-D,0,b]);
    const slide=/midcentury|contemp|intl|farm|scandi|prairie|industrial|brutal|ranch|modern/.test(st.style),bd=slide?{x0:-1.05,x1:1.05,h:2.25,type:'slide'}:{x0:-.75,x1:.75,h:2.3,type:'french'};Hh.bdoor=bd;
    const sw=Hh.sw=sideWins(c,F,c.fl>1?'sub2':'sub',0,bd,S.addWin&&S.addWin[c.fl>1?'sub2':'sub'],fdata());
    for(let L=0;L<NL;L++){const y0=b+L*F,o=sw[L];wallO(lv[L],M.wall,'z',-5.88,-D,0,y0,F,o.L,.24);wallO(lv[L],M.wall,'z',5.88,-D,0,y0,F,o.R,.24);Hh.sol.push([-6,-5.76,-D,0,y0,y0+F],[5.76,6,-D,0,y0,y0+F]);
    if(L){wallO(lv[L],M.wall,'x',-D+.12,-5.76,5.76,y0,F,o.B,.24);Hh.sol.push([-6,6,-D,-D+.26,y0,y0+F])}else{wallO(lv[0],M.wall,'x',-D+.12,-5.76,5.76,y0,F,[...o.B,[bd.x0,bd.x1,0,bd.h]],.24);Hh.sol.push([-6,bd.x0,-D,-D+.26,y0,y0+F],[bd.x1,6,-D,-D+.26,y0,y0+F],[bd.x0,bd.x1,-D,-D+.26,y0+bd.h,y0+F])}}
    sideWinMesh(Hh,M,sw,b,F,6,D,simple,gl,NL,.25)
    {const Y=st.yard||{deck:1,patio:1},dk=Y.deck?3:(b>.25?1.6:0);backSteps(Hh,M,Y.deck?-4.5:-2.4,Y.deck?4.5:2.4,-D,b,dk,1);if(Y.patio)patio(Hh,-D-dk-Math.max(0,Math.round(b/.18))*.28);Hh.b=b}
    if(c.fl>NL)B(W,H-b-NL*F,D-th,M.wall,0,(H+b+NL*F)/2,-D/2-th/2,ext)}
  const WT={grid:[[[-4.4,1.1,1.7],[.2,1.1,1.7],[3.7,1.1,1.7]],2,3,'rect'],picture:[[[-4.3,2.6,2.5],[.2,1.5,2.5],[3.7,1.8,1.9]],3,1,'rect'],ribbon:[[[-4.2,2.8,1.3],[.6,1.6,1.3],[3.8,2.8,1.3]],4,1,'rect'],arch:[[[-4.4,1.1,2.1],[.2,1.1,2.1],[3.7,1.1,2.1]],2,3,'arch'],case:[[[-4.4,1,1.5],[.2,1,1.5],[3.7,1,1.5]],3,3,'rect'],deep:[[[-4.4,.9,1.8],[.2,.9,1.8],[3.7,.9,1.8]],1,1,'rect']}[c.win];
  for(let f=0;f<c.fl;f++){const y0=b+f*F,op=null;
    const list=f===0?WT[0]:[[-4.4,WT[0][0][1]>2?1.6:WT[0][0][1],Math.min(1.8,WT[0][0][2])],[dx,1,1.4],[.2,WT[0][1][1],Math.min(1.8,WT[0][1][2])],[3.7,WT[0][2][1],Math.min(1.8,WT[0][2][2])]];
    for(const[x,w,h]of list){if(c.turret&&x<-4)continue;const yb=c.win==='ribbon'?y0+1.4:y0+(F-h)/2+.15,hr=WT[3]==='arch'?h-w/2:h;
      if(c.win==='deep')for(const[a,bb,cx,cy]of[[w+.7,.28,0,h+.14],[w+.7,.28,0,-.14],[.28,h,-w/2-.21,h/2],[.28,h,w/2+.21,h/2]])B(a,bb,.7,M.trim,x+cx,yb+cy,.35,ext);
      ext.add(at(windowG(w,h,{shape:WT[3],c:w>2?WT[1]+1:WT[1],r:WT[2],simple,glass:gl(f),shut:(st.sh!=null?st.sh:c.shut)&&w<1.5?M.shut:null},M),x,yb,0));
      if(op)op.push([x-w/2,x+w/2,yb-y0,yb-y0+hr]);if(c.win==='grid'||c.win==='case')B(w+.3,.08,.18,M.trim,x,yb-.13,.09,ext)}}
  const dg=doorG({...(c.door||{}),arch:c.door&&c.door.arch,open:sh,tran:!c.door&&c.win!=='picture'},M);dg.position.set(dx,b,0);ext.add(dg);Hh.door=dg;
  if(c.band){B(W+.1,.25,.12,M.trim,0,b+F,.06,ext);B(W+.1,.12,.12,M.trim,0,b+F+1.3,.06,ext);B(W+.1,.12,.12,M.trim,0,b+1.3,.06,ext)}
  // porch or stoop
  if(c.porch){const pd=2.6;B(W,b,pd,M.trim===M.wall?M.stone:pmat(shade(st.tc,-.1),.8),0,b/2,pd/2,ext);Hh.sur.push([-6,6,0,pd,b]);
    for(const x of[-5.8,-3.2,-.8,2.2,5.8]){if(c.taper){B(.6,1.1,.6,fmat('stone','#8a8378'),x,b+.55,pd-.35,ext);C(.13,.22,1.6,M.trim,x,b+1.9,pd-.35,ext)}else C(.1,.1,2.7,M.trim,x,b+1.35,pd-.35,ext);Hh.sol.push([x-.25,x+.25,pd-.6,pd-.1,b,b+3])}
    if((st.yard||{}).porch){const wd=pmat('#f2efe8',.7);for(const x of[2.7,4.4]){const ch=new T3.Group();ch.position.set(x,b,1.2);ch.rotation.y=x<3?.25:-.25;ext.add(ch);B(.55,.05,.5,wd,0,.45,0,ch);B(.55,.6,.05,wd,0,.8,-.25,ch).rotation.x=-.15;for(const s of[-1,1]){B(.05,.45,.05,wd,s*.25,.22,.2,ch);B(.05,.45,.05,wd,s*.25,.22,-.2,ch);B(.05,.04,.75,wd,s*.27,.02,0,ch);B(.06,.05,.5,wd,s*.27,.62,0,ch)}Hh.sol.push([x-.35,x+.35,.9,1.5,b,b+1])}C(.22,.22,.45,pmat('#2f6f6a',.5),3.55,b+.23,1.35,ext,14);SP(.2,pmat('#4d6a39',.9),5.4,b+.75,.6,ext,10,8);C(.22,.18,.45,pmat('#b5653d',.7),5.4,b+.23,.6,ext,12)}
    const pr=B(W+.4,.16,pd+.6,M.roof,0,b+2.95,pd/2,ext);pr.rotation.x=.12;B(W,.25,.15,M.trim,0,b+2.75,pd-.3,ext);
    if(!simple)for(const[a,bb]of[[-6,dx-.7],[dx+.7,6]]){B(bb-a,.06,.06,M.trim,(a+bb)/2,b+.9,pd-.35,ext);for(let x=a+.1;x<bb;x+=.18)B(.04,.85,.04,M.trim,x,b+.45,pd-.35,ext)}
    Hh.sol.push([-6,dx-.7,pd-.45,pd-.25,b,b+1],[dx+.7,6,pd-.45,pd-.25,b,b+1]);
    const n=Math.max(1,Math.round(b/.18)),rise=b/n;for(let i=1;i<=n;i++){const hh=b-i*rise;if(hh<.01)break;B(1.6,hh,.3,M.stone,dx,hh/2,pd+(i-.5)*.3,ext);Hh.sur.push([dx-.8,dx+.8,pd+(i-1)*.3,pd+i*.3,hh])}}
  else if(c.loggia){const lw=5.6,lx=-3.2,ld=2.3;B(lw,b,ld,M.stone,lx,b/2,ld/2,ext);Hh.sur.push([lx-lw/2,lx+lw/2,0,ld,b]);const s=shp([[-lw/2,0],[lw/2,0],[lw/2,3.1],[-lw/2,3.1]]);const ac=[-2,0,1.8];for(const x of ac){const h=arch(1.3,2.5);h.curves.length&&0;const hp=new T3.Path(arch(1.3,2.5).getPoints().map(p=>new T3.Vector2(p.x+x,p.y)));s.holes.push(hp)}
    const aw=EX(s,.35,M.wall);aw.position.set(lx,b,ld-.35);ext.add(aw);let cur=lx-lw/2;for(const x of ac){Hh.sol.push([cur,lx+x-.65,ld-.4,ld,b,b+3]);cur=lx+x+.65}Hh.sol.push([cur,lx+lw/2,ld-.4,ld,b,b+3]);
    const lr=B(lw+.4,.16,ld+.4,M.roof,lx,b+3.25,ld/2,ext);lr.rotation.x=.15;const n=Math.max(1,Math.round(b/.18));for(let i=1;i<n;i++){}}
  else{stoop(Hh,M,dx,b,1.8,0)}
  if(c.bal){B(2.2,.15,1,M.trim,.2,b+F,.5,ext);for(let x=-.85;x<=1.25;x+=.15)B(.025,.9,.025,M.iron,x,b+F+.45,.98,ext);B(2.2,.05,.05,M.iron,.2,b+F+.9,.98,ext)}
  // garage / carport
  if(c.garage){B(6,3.1,7,M.wall,9,1.55,-3.5,ext);prismZ([[5.7,3.1],[12.3,3.1],[9,4.6]],-7.2,.3,[M.wall,M.roof],ext);B(4.6,2.4,.06,fmat('garage',st.tc),9,1.2,.03,ext);Hh.sol.push([6,12,-7,0,0,5])}
  if(c.carport){B(5.6,.2,8,M.trim,9,2.9,-3.2,ext);for(const[x,z]of[[6.5,.6],[11.5,.6],[6.5,-7],[11.5,-7]]){C(.06,.06,2.8,M.iron,x,1.4,z,ext);Hh.sol.push([x-.1,x+.1,z-.1,z+.1,0,3])}}
  // roofs
  let rh=.35;
  if(c.roof==='gable'){rh=D/2*p;prismX([[ov,H-ov*p],[-D/2,H+rh],[-D-ov,H-ov*p],[-D,H],[0,H]],-W/2-ov*.6,W/2+ov*.6,[M.wall,M.roof],ext)}
  if(c.roof==='hip'){rh=(D/2+ov)*p;const fr=frustum(W+2*ov,D+2*ov,W-D,.001,rh,M.roof);fr.position.set(0,H-.02,-D/2);ext.add(fr);B(W+2*ov,.18,D+2*ov,M.trim,0,H-.09,-D/2,ext)}
  if(c.roof==='gambrel'){rh=3;prismX([[ov,H-ov*1.4],[-1.3,H+2.1],[-D/2,H+3],[-D+1.3,H+2.1],[-D-ov,H-ov*1.4],[-D,H],[0,H]],-W/2-.2,W/2+.2,[M.wall,M.roof],ext);B(8,1.6,1.6,M.wall,0,H+1.0,-1.6,ext);B(8.3,.14,2,M.roof,0,H+1.85,-1.7,ext);for(const x of[-2.6,0,2.6])ext.add(at(windowG(1,1.1,{c:2,r:2,simple,glass:pick(GLN),shut:M.shut},M),x,H+.35,-.8))}
  if(c.roof==='flat'){B(W+2*ov,.35,D+2*ov,M.trim,0,H+.17,-D/2,ext);B(W,.05,D,pmat('#55575a',.95),0,H+.36,-D/2,ext);if(c.rail){for(const[w,d,x,z]of[[W,.04,0,-.05],[W,.04,0,-D+.05],[.04,D,-W/2+.05,-D/2],[.04,D,W/2-.05,-D/2]])B(w,.04,d,M.iron,x,H+1.35,z,ext);for(let x=-5.9;x<=5.9;x+=1)B(.03,1,.03,M.iron,x,H+.85,-.05,ext)}}
  if(c.roof==='shed'){rh=D*p;prismX([[0,H],[0,H+rh],[-D,H]],-W/2,W/2,[M.wall,M.wall],ext);const L=Math.hypot(D,rh)+2*ov,r=B(W+2*ov,.25,L,M.roof,0,H+rh/2+.15,-D/2,ext);r.rotation.x=-Math.atan(p);ext.add(at(windowG(W-1.2,rh*.6,{c:6,r:1,simple,glass:pick(GLN)},M),0,H+.2,0))}
  if(c.cross){const xc=3.4,wg=5,gh=Math.min(rh*.95,2.5*p+.3);prismZ([[xc-wg/2-.3,H+.01],[xc+wg/2+.3,H+.01],[xc,H+gh]],-D/2,.5,[M.wall,M.roof],ext);
    if(c.timber){for(const x of[xc-1.2,xc,xc+1.2])B(.14,gh*.7,.08,M.trim,x,H+gh*.3,.52,ext)}
    if(c.round){const gm=new T3.Mesh(new T3.CircleGeometry(.4,28),GLD);gm.position.set(xc,H+gh*.45,.52);ext.add(gm);const tr=new T3.Mesh(new T3.TorusGeometry(.44,.06,8,28),M.trim);tr.position.set(xc,H+gh*.45,.54);ext.add(tr)}
    else if(gh>1.4)ext.add(at(windowG(.8,Math.min(1.1,gh*.45),{c:2,r:2,simple,glass:pick(GLN)},M),xc,H+.25,.5))}
  if(c.timber&&c.fl>1){const y0=b+F;B(W,.2,.1,M.trim,0,y0,.05,ext);B(W,.2,.1,M.trim,0,H-.1,.05,ext);for(const x of[-5.9,-3.4,-1.3,1.3,2.8,5.9])B(.16,F,.1,M.trim,x,y0+F/2,.05,ext);if(!simple)for(const x of[-2.35,4.6]){const br=B(.14,2.5,.08,M.trim,x,y0+1.6,.05,ext);br.rotation.z=.5}}
  if(c.dorm){const n=c.dorm;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*3.2,z0=-1.2;B(1.5,1.7,2.2,M.wall,x,H+.85,z0-1.1,ext);prismZ([[x-.95,H+1.7],[x+.95,H+1.7],[x,H+2.6]],z0-2.2,z0+.25,[M.wall,M.roof],ext);ext.add(at(windowG(.8,1.1,{c:2,r:2,simple,glass:pick(GLN)},M),x,H+.35,z0))}}
  if(c.turret){C(1.4,1.4,H+1.5,M.wall,-5.4,(H+1.5)/2,.4,ext,28);const cn=new T3.Mesh(new T3.ConeGeometry(1.75,4,28),M.roof);cn.position.set(-5.4,H+3.5,.4);ext.add(cn);for(let f=0;f<c.fl;f++)ext.add(at(windowG(.7,1.6,{c:1,r:2,glass:pick(GLN)},M),-5.4,b+f*F+.9,1.81));Hh.sol.push([-6.8,-4,-1,1.8,0,H])}
  const chim=(x,z,m,tilt=0,y0=0)=>{const hh=H+rh+1.4;const ch=B(1,hh-y0,1,m,x,(hh+y0)/2,z,ext);ch.rotation.z=tilt;B(1.15,.15,1.15,M.stone,x,hh,z,ext);if(!y0)Hh.sol.push([x-.5,x+.5,z-.5,z+.5,0,hh])};
  if(c.chim==='brick')chim(3.6,-5,fmat('brick','#7d3527'),0,H-.25);
  if(c.chim==='ends'){chim(-6.5,-4.5,fmat('brick','#7d3527'));chim(6.5,-4.5,fmat('brick','#7d3527'))}
  if(c.chim==='side'){const hh=H+rh+1.2;B(1.6,hh,1.8,fmat('rough','#8a8378'),-6.7,hh/2,-4,ext);Hh.sol.push([-7.5,-5.9,-4.9,-3.1,0,hh])}
  if(c.chim==='crook')chim(-3.5,-5,fmat('stone','#8a8378'),.07,H-.25);
  front(Hh,M,W,H,b,F,c.fl,th,sh,M.stone);
  shadowAll(Hh.g);
  return Hh;
}

function front(Hh,M,W,H,b,F,fl,th,sh,baseM){
  const ext=Hh.ext,rz=.14,bands=[];if(b>.02)bands.push([0,b,-1]);for(let f=0;f<fl;f++)bands.push([b+f*F,f===fl-1?H:b+(f+1)*F,f]);
  const ops=bands.map(()=>[]);
  for(const o of[...ext.children]){const u=o.userData;if(!u.win&&!u.op)continue;if(Math.abs(o.position.z)>.001||Math.abs(o.rotation.y)>.001)continue;
    const x=o.position.x,y=o.position.y,f=.09;let x0,x1,yb,yt,sp=null;
    if(u.win){const{w,h,shape}=u.win,Wd=w+2*f,top=h+f;x0=x-Wd/2;x1=x+Wd/2;yb=y-f-.02;
      if(shape==='rect')yt=y+top;else{yt=y+top+.05;sp=[shape,Wd,shape==='arch'?top-Wd/2:top-Wd*.6]}}
    else{x0=x-u.op.w/2;x1=x+u.op.w/2;yb=y;yt=y+u.op.top;sp=u.op.sp||null}
    if(x0<-W/2+.04||x1>W/2-.04)continue;
    const bi=bands.findIndex(q=>yb>=q[0]-.001&&yt<=q[1]+.001);if(bi<0)continue;
    ops[bi].push([x0,x1,yb-bands[bi][0],yt-bands[bi][0]]);
    if(u.win){o.children[0].position.z=-rz;B(x1-x0,.04,rz,M.trim,x,yb+.02,-rz/2,ext);if(sh)Hh.sol.push([x0,x1,-th,0,yb,yt])}
    else{u.lf.position.z=-rz;for(const c of o.children)if(c!==u.lf&&c.material===GLD)c.position.z-=rz}
    if(sp){const m=spandrel(sp[0],sp[1],sp[2]+(u.win?0:0),yt-y,th,bands[bi][2]<0?baseM:M.wall);m.position.set(x,y,0);ext.add(m)}}
  bands.forEach((q,i)=>wallO(ext,q[2]<0?baseM:M.wall,'x',-th/2,-W/2,W/2,q[0],q[1]-q[0],ops[i],th,sh?Hh.sol:null,null));
  bands.forEach((q,i)=>{if(q[2]>=0&&q[2]<3)Hh.ops[q[2]]=ops[i]});
}

function patio(Hh,z0){const e=Hh.ext,pv=fmat('cobble','#a39a8c'),wm=pmat('#6b4f36',.7),cm=pmat('#2b2b2b',.5,.3);B(6.4,.04,4.2,pv,0,.02,z0-2.1,e);
  C(.5,.5,.04,wm,1.6,.74,z0-2.2,e,20);C(.05,.05,.72,cm,1.6,.37,z0-2.2,e,8);for(const a of[0,2.1,4.2]){const x=1.6+Math.cos(a)*.85,z=z0-2.2+Math.sin(a)*.85;B(.45,.06,.45,wm,x,.45,z,e);B(.45,.45,.05,wm,x-Math.cos(a)*.0,.7,z+(Math.sin(a)>0?.2:-.2),e).rotation.y=a;for(const s of[-.18,.18])C(.02,.02,.45,cm,x+s,.22,z,e,6)}
  C(.025,.025,2.3,pmat('#d8d2c4',.6),1.6,1.6,z0-2.2,e,6);const um=new T3.Mesh(new T3.ConeGeometry(1.4,.45,8,1,true),pmat('#e9e2d0',.8));um.material.side=T3.DoubleSide;um.position.set(1.6,2.55,z0-2.2);e.add(um);
  B(.7,.9,.6,cm,-2.2,.45,z0-1,e);B(.75,.05,.65,pmat('#555',.4,.6),-2.2,.92,z0-1,e);Hh.sol.push([-2.6,-1.8,z0-1.35,z0-.65,0,1]);
  for(const x of[-2.9,2.9]){const p=C(.25,.2,.5,pmat('#b5653d',.7),x,.25,z0-.3,e,12);SP(.35,pmat('#4d6a39',.9),x,.75,z0-.3,e,10,8)}}
