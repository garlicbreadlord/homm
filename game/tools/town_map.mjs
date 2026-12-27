// node tools/town_map.mjs out.png [x z size px]  draws the plan from above: ground, lots, trees, cars, lamps
import{spawnSync}from'node:child_process';import fs from'node:fs';
const T=await import('../src/town.js');const out=process.argv[2]||'/tmp/map.png',cx=+(process.argv[3]||0),cz=+(process.argv[4]||0),S=+(process.argv[5]||1500),N=+(process.argv[6]||1500);
const C={grass_ground:[122,142,82],forest_floor:[70,92,54],asphalt:[86,86,90],sidewalk:[190,186,176],gravel:[166,154,134],dirt:[150,124,94],water:[78,120,146],corn:[158,158,70],wheat:[206,184,110]};
const b=Buffer.alloc(N*N*3);let t=performance.now(),nh=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=cx+(i/N-.5)*S,z=cz+(j/N-.5)*S;const g=T.groundAt(x,z),c=C[g]||[255,0,255];let k=1;if(!process.env.NOH){const e=S/N*2,h=T.heightAt(x,z);k=1+Math.max(-.35,Math.min(.35,(T.heightAt(x+e,z+e)-h)/e*1.6))}if(g==='grass_ground'&&T.lawnAt(x,z))k*=1.1;const o=(j*N+i)*3;for(let q=0;q<3;q++)b[o+q]=Math.max(0,Math.min(255,c[q]*k))}
console.log('raster',(performance.now()-t).toFixed(0),'ms');fs.writeFileSync('/tmp/map.raw',b);
const r=T.treesNear?T.treesNear(cx,cz,S*.75).map(t=>[t.x,t.z,t.s,typeof t.k==='string'?(t.k==='sakura'?9:4):t.k]):[];
const A=[...(S<700?T.propsNear(cx,cz,S*.75):[])].map(p=>[p.k,p.p[0],p.p[2],p.yaw,p.w||0,p.l||0]);
fs.writeFileSync('/tmp/map.json',JSON.stringify({S,N,cx,cz,out,trees:r,props:S<700?A:[],lamps:(T.TOWN?.lamps||[]).map(l=>[l.p[0],l.p[2]]),cars:(T.TOWN?.cars||[]).map(c=>[c.p[0],c.p[2],c.yaw]),lots:T.TOWN.lots.map(l=>({k:l.kind,t:l.tag,x:l.x,z:l.z,yaw:l.yaw,e:l.e,w:l.pal.wall,r:l.pal.roof,pz:l.pz}))}));
fs.writeFileSync('/tmp/map.py',`
import json,math
from PIL import Image,ImageDraw
d=json.load(open('/tmp/map.json'));N=d['N'];S=d['S'];im=Image.frombytes('RGB',(N,N),open('/tmp/map.raw','rb').read());g=ImageDraw.Draw(im,'RGBA')
k=N/S;P=lambda x,z:((x-d['cx'])*k+N/2,(z-d['cz'])*k+N/2)
def rect(x,z,yaw,e):
    c,s=math.cos(yaw),math.sin(yaw);return[P(x+a*c+b*s,z-a*s+b*c) for a,b in((e['x0'],e['z0']),(e['x1'],e['z0']),(e['x1'],e['z1']),(e['x0'],e['z1']))]
COL={'row':'#8b3a2b','house':None}
for l in d['lots']:
    if S<900:g.polygon(rect(l['x'],l['z'],l['yaw'],l['pz']),outline=(255,255,255,60))
    q=rect(l['x'],l['z'],l['yaw'],l['e']);g.polygon([(a+2*k*.6,b+2*k*.6) for a,b in q],fill=(0,0,0,70))
    c=(l['r'] or '#6b5a50') if l['k']=='house' else '#a24a34' if l['k']=='row' else '#d08a2c' if l['k']!='barn' else '#a03028';g.polygon(q,fill=c,outline='#222')
    m=((q[2][0]+q[3][0])/2,(q[2][1]+q[3][1])/2);g.ellipse((m[0]-1.5,m[1]-1.5,m[0]+1.5,m[1]+1.5),fill='#fff')
    if l['k'] not in('house','row') and S<1000:g.text(q[0],l['t'],fill='#000')
for x,z,yaw in d['cars']:g.polygon(rect(x,z,yaw,dict(x0=-.95,x1=.95,z0=-2.3,z1=2.3)),fill='#3c4d9d')
for p in d['props']:
    a=P(p[1],p[2]);w=max(1,(p[4]or .6)*k/2);c,s=math.cos(p[3]),math.sin(p[3])
    if p[0] in('fence','hedge'):g.line((a[0]-c*w,a[1]+s*w,a[0]+c*w,a[1]-s*w),fill='#fff' if p[0]=='fence' else '#1d4a1d',width=1 if p[0]=='fence' else 2)
    else:g.ellipse((a[0]-1.5,a[1]-1.5,a[0]+1.5,a[1]+1.5),fill='#e040c0')
for x,z,s,q in d['trees']:
    a=P(x,z);r=2.6*s*k;g.ellipse((a[0]-r,a[1]-r,a[0]+r,a[1]+r),fill=(40,74,34,150) if q<3 else (62,98,40,150))
for x,z in d['lamps']:a=P(x,z);g.ellipse((a[0]-1.4,a[1]-1.4,a[0]+1.4,a[1]+1.4),fill='#ffe060')
im.save(d['out'])
`);const p=spawnSync('python3',['/tmp/map.py'],{encoding:'utf8'});if(p.stderr)console.log(p.stderr);
