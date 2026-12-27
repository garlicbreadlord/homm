// Things that stand in the car-free streets of Harrow: a stone fountain, cast-iron bollards, a cafe terrace under a parasol, a rack full of
// bicycles. Each gets the kit k of world.js (k.b box, k.y cylinder, k.n cone, k.s ball) and the prop p, like oldprops.js.
const PI=Math.PI,H2=PI/2,ST={snd:'concrete',hp:420},MT={snd:'metal',hp:160},IRON='#1d2022';
export const CITY_PROPS={
  // eight sides, two bowls; the water lies a hand below the rim
  fountain(k){const n=8,R=2.7,W={snd:'plastic',nocol:1,b:0,water:1};k.y('stone','#8d897e',R*2.35,.16,[0,.06,0],ST);
    for(let i=0;i<n;i++){const a=i/n*2*PI,l=2*R*Math.tan(PI/n)+.12;k.b('stone','#a19c90',[l,.62,.3],[Math.sin(a)*R,.42,Math.cos(a)*R],{...ST,r:[0,a,0],b:.03});k.b('stone','#b1ac9f',[l+.1,.1,.46],[Math.sin(a)*R,.77,Math.cos(a)*R],{...ST,r:[0,a,0],b:.03,nocol:1});}
    k.y('plastic','#2b4148',R*1.98,.03,[0,.58,0],W);k.y('stone','#97928a',.9,.7,[0,.45,0],ST);k.y('stone','#a19c90',.46,1,[0,1.2,0],ST);k.y('stone','#b1ac9f',2,.16,[0,1.72,0],ST);k.y('stone','#a19c90',1.5,.14,[0,1.6,0],{...ST,nocol:1});k.y('plastic','#2b4148',1.8,.02,[0,1.81,0],W);
    k.y('stone','#a19c90',.28,.62,[0,2.1,0],ST);k.y('stone','#b1ac9f',.95,.12,[0,2.42,0],ST);k.y('plastic','#2b4148',.8,.02,[0,2.49,0],W);k.n('stone','#a19c90',.24,.5,[0,2.72,0],{...ST,nocol:1});
    for(let i=0;i<8;i++){const a=(i+.5)/8*2*PI;k.b('plastic','#c4d6da',[.05,1.16,.025],[Math.sin(a)*1.03,1.2,Math.cos(a)*1.03],{...W,r:[0,a,0]});}},
  bollard(k){k.y('metal_painted',IRON,.2,.12,[0,.06,0],MT);k.y('metal_painted',IRON,.13,.78,[0,.48,0],MT);k.y('metal_painted',IRON,.18,.06,[0,.84,0],{...MT,nocol:1});k.s('metal_painted',IRON,[.17,.17,.17],[0,.93,0],{...MT,nocol:1});},
  terrace(k,p){const c=['#7c2622','#23473a','#d6cbb0','#28405c'][(p.v||0)%4];k.y('metal_painted',IRON,.05,2.5,[0,1.25,0],{...MT,hp:60});k.y('concrete','#8d8a84',.5,.1,[0,.05,0],ST);
    for(let i=0;i<8;i++){const a=(i+.5)/8*2*PI;k.b('fabric',i%2?'#e9e2d0':c,[1.06,.025,1.36],[Math.sin(a)*.68,2.42,Math.cos(a)*.68],{r:[.24,a,0],snd:'fabric',hp:12,b:0});}
    k.y('metal_painted',IRON,.8,.03,[0,.73,0],{...MT,hp:50});for(let i=0;i<3;i++){const a=i*2.09+.5,x=Math.sin(a)*.82,z=Math.cos(a)*.82;k.b('wood_worn','#7a5a3c',[.4,.035,.4],[x,.45,z],{r:[0,a,0],hp:30});k.b('wood_worn','#7a5a3c',[.4,.42,.03],[x+Math.sin(a)*.2,.72,z+Math.cos(a)*.2],{r:[0,a,0],hp:30});for(const s of[-1,1])for(const t of[-1,1])k.y('metal_painted',IRON,.022,.44,[x+Math.cos(a)*.16*s+Math.sin(a)*.16*t,.22,z-Math.sin(a)*.16*s+Math.cos(a)*.16*t],{...MT,nocol:1,hp:30});}},
  railings(k,p){const w=p.w||3;for(const y of[.14,1.02])k.b('metal_painted',IRON,[w,.045,.045],[0,y,0],MT);for(const x of[-w/2,w/2]){k.y('metal_painted',IRON,.08,1.12,[x,.54,0],MT);k.s('metal_painted',IRON,[.12,.12,.12],[x,1.14,0],{...MT,nocol:1});}const n=Math.round(w/.3);for(let i=1;i<n;i++)k.b('metal_painted',IRON,[.022,.88,.022],[-w/2+w/n*i,.58,0],{...MT,nocol:1});},
};
