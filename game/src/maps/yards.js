// The insides of city blocks: the strip between the backs of the houses and the alley, one yard to a house. Rows of lock-up garages, small car
// parks, loading docks, gardens, fenced storage and ball courts, with walls between them. They give cover, close long views and give every alley
// its own face. A map calls yards() from streets(); what it leaves in Y is used by the map's ground(), paved(), cars(), paint() and trees().
const {min,max,abs,floor,PI}=Math;
export const newYards=()=>({green:[],bays:[],lines:[],trees:[]});
export const inRects=(L,x,z)=>{for(const r of L)if(x>r[0]&&x<r[1]&&z>r[2]&&z<r[3])return true;return false};
// a rectangle [x0,x1,z0,z1] with holes cut out, as rectangles
export function cut(R,holes){let L=[R];for(const h of holes){const N=[];for(const q of L){const a=max(q[0],h[0]),b=min(q[1],h[1]),c=max(q[2],h[2]),d=min(q[3],h[3]);if(b-a<.01||d-c<.01){N.push(q);continue}
  if(c>q[2])N.push([q[0],q[1],q[2],c]);if(d<q[3])N.push([q[0],q[1],d,q[3]]);if(a>q[0])N.push([q[0],a,c,d]);if(b<q[1])N.push([b,q[1],c,d])}L=N}return L}
const BRICK=['#a4563f','#8e4a3a','#b08a6c','#7d6a60','#9c6a4c'],SHEET=['#8f9698','#6f7f86','#a08c78','#7c8a74'];
// blocks: [{x0,x1,alley,z0,z1}] in metres, the alley running along x at height `alley`
export function yards(Y,blocks,{lots,prop,fence,hold,mul,toW,okAt,corners}){
  const r=mul(9041),any=a=>a[floor(r()*a.length)],W0={x:0,z:0,yaw:0};
  const box=l=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const x of[l.e.x0,l.e.x1])for(const z of[l.e.z0,l.e.z1]){const[u,v]=toW(l,x,z);a=min(a,u);b=max(b,u);c=min(c,v);d=max(d,v)}return[a,b,c,d]};
  const fits=(x0,x1,z0,z1)=>{for(let i=0;i<=4;i++)for(let j=0;j<=3;j++)if(!okAt(x0+(x1-x0)*i/4,z0+(z1-z0)*j/3,.05))return false;return true};
  const P=(k,x,z,yaw,o={},m=.7)=>okAt(x,z,m*.6)&&prop(k,x,z,yaw,{force:1,...o},m);
  let last='';
  for(const b of blocks)for(const s of[-1,1]){ // s: which side of the alley; everything below is measured from the alley (0) to the house (D)
    const edge=b.alley+s*3.1,L=lots.map(l=>({l,b:box(l)})).filter(({l,b:q})=>q[0]>b.x0-1&&q[1]<b.x1+1&&(q[2]+q[3])/2>b.z0&&(q[2]+q[3])/2<b.z1&&((q[2]+q[3])/2-b.alley)*s>0&&!/^av|barber|florist/.test(l.road)).sort((a,c)=>a.b[0]-c.b[0]);
    let wall=-1e9;
    L.forEach(({l,b:q},i)=>{let x0=q[0]+.1,x1=q[1]-.1;const D=s>0?q[2]-edge:edge-q[3],Z=d=>edge+s*d,F=s>0?PI:0,B=PI-F,w=x1-x0,cx=(x0+x1)/2; // F looks at the alley, B at the house
      if(D<3.2||w<5)return;const rect=(a,c,d,e)=>[a,c,min(Z(d),Z(e)),max(Z(d),Z(e))];
      const shop=!/walkup|flats/.test(l.tag||''),pick=[];if(D>6.6&&fits(...rect(x0+.3,x1-.3,.4,6.2)))pick.push('lock','lock','park','park');if(D>6&&fits(...rect(x0+.3,x1-.3,.6,D-1.6))){pick.push('garden','garden','store','store');if(w>10.5&&D>8.5)pick.push('court')}if(D>4.4&&(shop||r()<.4)&&fits(...rect(cx-2.6,cx+2.6,D-3,D-.4)))pick.push('dock','dock');
      const end=corners&&(!i||i===L.length-1);if(end)for(let j=pick.length;j--;)if(pick[j]==='lock')pick.splice(j,1); // no bare back of a garage at the corner of a street
      const c=pick.filter(k=>k!==last),k=c.length?any(c):pick[0]||'bare';last=k;
      // a wall between this yard and the last one. It stops short of the house, so nobody is ever shut in
      const side=(x,sty,o,to=1.7)=>{if(abs(x-wall)<2)return;wall=x;fence([[x,Z(.3)],[x,Z(D-to)]],W0,sty,undefined,o)};
      if(D>4.6)side(x0,any(['brickwall','brickwall','sheet','board']),{c:r()<.5?any(BRICK):undefined},corners&&!i?.1:1.7);
      const front=(sty,g,o)=>{const a=x0+(w-g)*(r()<.5?.12:.88);fence([[x0,Z(.3)],[a,Z(.3)]],W0,sty,undefined,o);fence([[a+g,Z(.3)],[x1,Z(.3)]],W0,sty,undefined,o)};
      const bins=()=>{const a=r()<.5?x0+1.3:x1-1.3;P('dumpster',a,Z(D-1),F,{c:any(['#2f5140','#4a4f56','#5a3a2a'])},1.2);P('bin',a+(a<cx?1.7:-1.7),Z(D-.6),F,{},.4)};
      if(k==='lock'){const n=max(2,min(4,floor((w-1.5)/3))),W=n*3+.24,x=r()<.5?x0+W/2+.15:x1-W/2-.15;prop('lockup',x,Z(3),F,{force:1,n,v:floor(r()*3),c:any(BRICK.slice(0,4))},.5);for(let j=0;j<n;j++)hold(x-W/2+1.5+j*3,Z(3),2);for(const g of[-1,1])hold(x+g*(W/2-.6),Z(3),2.4);const f=x<cx?x1-1:x0+1;P(any(['bin','pallets','woodcrates','barrel']),f,Z(1.4),F,{},.6);bins()}
      else if(k==='park'){const n=floor((w-.6)/2.75),a=cx-n*1.375;for(let j=0;j<=n;j++)Y.lines.push([[a+j*2.75,Z(.5)],[a+j*2.75,Z(5.3)]]);for(let j=0;j<n;j++){const x=a+(j+.5)*2.75;if(r()<.6)Y.bays.push([x,Z(2.8),r()<.7?F:B]);prop('wheelstop',x,Z(5.45),F,{force:1},.2)}bins()}
      else if(k==='garden'){Y.green.push(rect(x0+.2,x1-.2,.5,D-1.8));front(any(['board','brickwall','iron']),2,{});const g=r()<.5?1:-1;Y.trees.push({x:cx+g*(w/2-2.6),z:Z(3),k:any([3,4,8])});hold(cx+g*(w/2-2.6),Z(3),1.6);P('gardenbed',cx-g*(w/2-2.2),Z(2.6),0,{v:floor(r()*5)},1.3);P('clothesline',cx,Z(D-3),0,{v:floor(r()*4)},1.8);P('patioset',cx-g*(w/2-2.6),Z(D-3.4),r(),{},1.4);P('grill',cx+g*(w/2-1.3),Z(D-2.4),F,{},.6)}
      else if(k==='store'){front(any(['sheet','brickwall','sheet']),3.2,{});const g=r()<.5?1:-1;P('shed',cx+g*(w/2-1.9),Z(D-3.2),F,{c:any(['#5a6468','#7a4a34','#4f6250'])},1.5);P('pallets',cx-g*(w/2-1.4),Z(2),0,{},.9);P('tarp',cx-g*(w/2-1.7),Z(4.4),PI/2,{v:floor(r()*3)},1.1);P('woodcrates',cx+g*(w/2-1.2),Z(1.6),r(),{},.7);P('planks',cx,Z(D-2),0,{},1)}
      else if(k==='court'){front('iron',2,{});prop('hoop',cx,Z(D-2.1),F,{force:1},.8);Y.lines.push([[cx-3.4,Z(D-7)],[cx+3.4,Z(D-7)]],[[cx-3.4,Z(D-1.9)],[cx-3.4,Z(D-7)]],[[cx+3.4,Z(D-1.9)],[cx+3.4,Z(D-7)]]);P('bench',x0+1,Z(D/2),PI/2,{},.9)}
      else if(k==='dock'){prop('dock',cx,Z(D-1.75),F,{force:1,v:floor(r()*2)},2.6);if(D>10.6&&r()<.7)Y.bays.push([cx,Z(D-6.6),B,'boxtruck']);const g=r()<.5?1:-1;P('pallets',cx+g*3.6,Z(D-1),0,{},.9);P('dumpster',cx-g*3.9,Z(D-1),F,{c:'#4a4f56'},1.2);P('woodcrates',cx+g*3.5,Z(D-2.6),r(),{},.7)}
      else bins();
      const nx=L[i+1];if(!nx||nx.b[0]-q[1]>3)if(D>4.6)side(x1,'brickwall',{c:any(BRICK)},corners&&!nx?.1:1.7)})}
}
