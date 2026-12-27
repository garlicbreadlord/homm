// Things that stand beside the railway of Hollow Pine: platforms, their ramps and steps, shelter, boards, and the posts at a crossing.
// Each gets the kit k of world.js, like oldprops.js. Platforms: y 0 is the top of the rail, x is metres beside the middle of the track
// (away from it), z along it. The arms of the gates, the red lights, hands and times are drawn by rail.js, since they change.
const PI=Math.PI,H2=PI/2,M={snd:'metal',hp:90},C={snd:'concrete',hp:900,b:.01,sup:'found'},MP='metal_painted',GREEN='#24443a',TOP=1.25;
export const EDGE=1.7,DEEP=3.9; // where a platform begins beside the track, and how deep it is
const X0=EDGE,X1=EDGE+DEEP,XM=(X0+X1)/2;
export const RAIL_PROPS={
  platform(k,p){const l=p.l||9.5;k.b('concrete','#a9a598',[DEEP,.16,l],[XM,TOP-.08,0],C);k.b('concrete','#8d897e',[.22,1.5,l],[X0+.24,TOP-.91,0],C);k.b('concrete','#8d897e',[.22,1.7,l],[X1-.16,TOP-1.01,0],C);
    // a yellow line to stand behind, a dark strip at the very edge
    k.b(MP,'#d9ab1c',[.12,.012,l],[X0+.62,TOP+.004,0],{snd:'concrete',nocol:1,b:0});k.b('rubber','#2c2c2c',[.1,.02,l],[X0+.05,TOP+.002,0],{snd:'rubber',nocol:1,b:0});
    if(p.gap){const g=1.6,w=l/2-g;for(const s of[-1,1]){for(let i=0;i<3;i++)k.b(MP,GREEN,[.06,1.04,.06],[X1-.1,TOP+.5,s*(g+w*i/2-(i===2?.04:0))],M);for(const y of[.55,1.02])k.b(MP,GREEN,[.05,.05,w],[X1-.1,TOP+y,s*(g+w/2)],M)}return}const n=Math.round(l/2.4);for(let i=0;i<=n;i++)if(i<n||p.end)k.b(MP,GREEN,[.06,1.04,.06],[X1-.1,TOP+.5,-l/2+l/n*i+(i===n?-.04:.04)],M);for(const y of[.55,1.02])k.b(MP,GREEN,[.05,.05,l],[X1-.1,TOP+y,0],M)},
  // goes down towards +z
  platramp(k,p){const l=p.l||9.6,h=TOP-(p.y??-.28),a=Math.atan2(h,l),L=Math.hypot(h,l),n=4;k.b('concrete','#a19d91',[DEEP,.2,L+.06],[XM,TOP-h/2-.1*Math.cos(a),0-.1*Math.sin(a)],{...C,r:[a,0,0]});
    for(const x of[X0+.2,X1-.16])for(let i=0;i<n;i++){const u=(i+.5)/n,t=TOP-h*(i+1)/n;k.b('concrete','#8d897e',[.2,t+.9,l/n],[x,t/2-.45-.06,(u-.5)*l],C)}
    for(const x of[X0+.12,X1-.1]){for(let i=0;i<=n;i++){const u=i/n;k.b(MP,GREEN,[.06,1.1,.06],[x,TOP-h*u+.46,(u-.5)*l+(i?-.04:.04)],M)}for(const y of[.5,1])k.b(MP,GREEN,[.05,.05,L],[x,TOP-h/2+y,0],{...M,r:[a,0,0]})}},
  // eight steps away from the track
  platsteps(k,p){const w=p.w||2.2,n=8,h=TOP-(p.y??-.28),r=h/n;for(let i=0;i<n-1;i++)k.b('concrete',i%2?'#a39f93':'#a9a598',[.31,h-r*(i+1)+.5,w],[X1+.15+i*.3,(TOP-r*(i+1))-(h-r*(i+1)+.5)/2,0],C);
    const L=n*.3,a=Math.atan2(h,L);for(const s of[-1,1]){k.b(MP,GREEN,[Math.hypot(L,h),.05,.05],[X1+L/2,TOP-h/2+.95,s*(w/2-.05)],{...M,r:[0,0,-a]});for(const u of[.02,.5,.96])k.b(MP,GREEN,[.05,1,.05],[X1+L*u,TOP-h*u+.44,s*(w/2-.05)],M)}},
  // open towards +z; the board with the times hangs on its wall, at [-1.2, 1.55, -.93]
  stationshed(k,p){const w=6,d=2;for(const x of[-w/2+.1,0,w/2-.1]){k.b('wood_worn','#5f4a35',[.14,2.6,.14],[x,1.3,-d/2],{hp:120});k.b('wood_worn','#5f4a35',[.14,2.45,.14],[x,1.22,d/2],{hp:120});k.b('wood_worn','#5f4a35',[.1,.1,.8],[x,2.2,d/2-.3],{r:[-.8,0,0],nocol:1})}
    k.b('wood_worn','#5f4a35',[w,.14,.12],[0,2.5,-d/2],{hp:90});k.b('wood_worn','#5f4a35',[w,.14,.12],[0,2.4,d/2],{hp:90});k.b('corrugated','#6d2c22',[w+.6,.05,d+1],[0,2.62,.1],{...M,r:[.05,0,0],b:0});k.b('painted_wood','#e6dcc0',[w,.95,.06],[0,.6,-d/2],{hp:60});for(const x of[-w/2,w/2])k.b('painted_wood','#e6dcc0',[.06,.95,d-.2],[x,.6,0],{hp:60});
    k.b('painted_wood',GREEN,[w,.1,.1],[0,1.12,-d/2],{hp:40,nocol:1});for(const x of[-1.5,1.5])k.b('plastic','#cfe0e6',[2.8,1.25,.014],[x,1.8,-d/2],{g:1,snd:'glass',hp:5});
    k.b('wood_worn','#8a6440',[2.7,.05,.4],[1.45,.46,-.68]);k.b('wood_worn','#8a6440',[2.7,.3,.04],[1.45,.8,-.9],{nocol:1});for(const x of[.3,1.45,2.6])k.b(MP,'#26302c',[.05,.44,.34],[x,.22,-.68],M);
    k.b(MP,GREEN,[1.5,1.08,.05],[-1.35,1.55,-.95],M);k.b('plastic','#fff4dc',[1.6,.05,.1],[0,2.42,-.2],{e:4,snd:'glass',hp:5,nocol:1});k.L.push({p:[0,2.25,0],c:'#ffe9c8',i:12,r:9})},
  stationsign(k,p){for(const x of[-1.35,1.35]){k.b('wood_worn','#5f4a35',[.12,2.5,.12],[x,1.25,0],{hp:90});k.n('wood_worn','#5f4a35',.18,.12,[x,2.55,0],{nocol:1})}k.b('painted_wood','#e9dfc3',[2.86,.62,.06],[0,2.02,0],{hp:70});k.b('painted_wood',GREEN,[2.72,.5,.08],[0,2.02,0],{hp:70,txt:p.txt,tc:'#f3e7c4',th:.27})},
  stationclock(k){k.y(MP,GREEN,.26,.3,[0,.15,0],M);k.y(MP,GREEN,.1,3,[0,1.5,0],M);k.y(MP,GREEN,.76,.2,[0,3.15,0],{...M,r:[H2,0,0]});k.y('plastic','#f4efdc',.68,.205,[0,3.15,0],{e:.5,snd:'glass',hp:8,nocol:1,r:[H2,0,0]});k.s(MP,GREEN,[.14,.14,.14],[0,3.58,0],{...M,nocol:1})},
  // the post at a crossing: it faces whoever comes along the road (+z). Its arm hangs at [0, 1.05, .24] and reaches to -x
  crossbuck(k){k.b('concrete','#9a968c',[.7,.3,.7],[0,.06,0],{snd:'concrete',hp:260});k.y('metal_brushed','#a4a6a4',.13,4.1,[0,2.05,0],{...M,hp:200});const W={...M,nocol:1,tc:'#141414',th:.17,b:0},a=.72,c=Math.cos(a),s=Math.sin(a);
    k.b(MP,'#eceae2',[1.36,.23,.02],[0,3.42,.09],{...W,r:[0,0,-a],txt:'CROSSING',tw:1.2});for(const e of[-1,1])k.b(MP,'#eceae2',[.56,.23,.02],[e*.4*c,3.42+e*.4*s,.075],{...W,r:[0,0,a],txt:e<0?'RAIL':'ROAD',tw:.44});
    k.b(MP,'#26282a',[1.3,.07,.07],[0,2.52,.08],M);for(const e of[-1,1]){k.y(MP,'#161718',.56,.03,[e*.46,2.52,.12],{...M,nocol:1,r:[H2,0,0]});k.y(MP,'#161718',.3,.2,[e*.46,2.52,.04],{...M,nocol:1,r:[H2,0,0]});for(const f of[-1,1])k.b(MP,'#161718',[.32,.02,.2],[e*.46,2.69,f*.2+.08],{...M,nocol:1})}
    k.b(MP,'#8d9091',[.46,.7,.4],[0,1.05,.05],{...M,b:.02});k.y(MP,'#8a7a3c',.34,.14,[0,4.12,0],{...M,nocol:1});k.s(MP,'#8a7a3c',[.34,.2,.34],[0,4.18,0],{...M,nocol:1});for(const f of[.28])k.b(MP,'#4a4d4e',[.14,.2,.1],[.02,1.05,f-.02],{...M,nocol:1})},
  railbox(k){k.b('concrete','#97938a',[1.5,.3,1],[0,.06,0],{snd:'concrete',hp:260});k.b(MP,'#9aa09c',[1.3,1.7,.8],[0,1.05,0],{...M,b:.02});k.b(MP,'#8b918d',[1.36,.08,.9],[0,1.93,0],{...M,nocol:1});k.b(MP,'#7d837f',[.02,1.4,.03],[0,1.05,.41],{...M,nocol:1});k.b(MP,'#3a3d3c',[.05,.16,.05],[.12,1.05,.42],{...M,nocol:1})}
};
