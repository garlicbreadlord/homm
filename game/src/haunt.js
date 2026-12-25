// Houses of the Shadow Realm: words scratched into the walls that were not there a moment ago, doors that move behind one's back,
// steps in the next room. Everything ends with the realm. Used by realm.js: new Haunt(W,scene); update(dt); clear().
import * as THREE from 'three';
const {random,sin,cos,PI,min,max,hypot,atan2}=Math,V3=THREE.Vector3,R=(a,b)=>a+random()*(b-a),pick=a=>a[random()*a.length|0];
const SAY=['IT STANDS STILL\nWHEN YOU LOOK','STAND IN\nTHE SHADE','#','WE NEVER LEFT','DO NOT GO\nNEAR THE WATER','#','NOT MY\nSHADOW','BEHIND YOU'];
// letters as strokes on a grid of 4 x 6
const ABC={A:'062046 1434',B:'0006 00203122030 03334536160'.replace('00203122030','0020312203').replace('03334536160','0333453606'),D:'0006 0020424426 2606',E:'0006 0040 0333 0646',F:'0006 0040 0333',G:'4120000626464323',H:'0006 4046 0343',I:'2026',K:'0006 4003 0346',L:'0006 0646',M:'0600234046',N:'06004640',O:'2002042646442220',R:'0006 0040430303 1346',S:'4010020343451606',T:'0040 2026',U:'000516364540',V:'002640',W:'0016233640',Y:'0023 4023 2326'};
function sheet(){const C=document.createElement('canvas');C.width=C.height=1024;const g=C.getContext?.('2d');if(!g?.fillText)return C;g.lineCap='round';
  SAY.forEach((s,i)=>{const X=(i%2)*512,Y=(i>>1)*256;g.save();g.beginPath();g.rect(X+4,Y+4,504,248);g.clip();
    if(s==='#')for(let k=0;k<17;k++){const x=X+50+k*25+(k/5|0)*14,five=k%5===4;for(let j=0;j<5;j++){g.strokeStyle=`rgba(${R(10,60)|0},${R(6,22)|0},${R(6,20)|0},${R(.3,.8)})`;g.lineWidth=R(1,3.4);g.beginPath();g.moveTo((five?x-112:x)+R(-4,4),Y+(five?R(140,160):R(62,80)));g.lineTo(x+R(-5,5)-(five?6:0),Y+(five?R(86,104):R(158,186)));g.stroke();}}
    else{const L=s.split('\n'),n=max(...L.map(t=>t.length)),u=min(30,440/n),h=L.length>1?58:74; // each letter cut with a few strokes, gone over again and again
      L.forEach((t,j)=>{let x=X+256-t.length*u/2,y0=Y+128+(j-(L.length-1)/2)*(h+24)-h/2;for(const ch of t){const a=R(-.12,.12),dy=R(-7,7),k=R(.85,1.18);for(const l of(ABC[ch]||'').split(' '))for(let n=0;n<4;n++){g.strokeStyle=`rgba(${R(14,60)|0},${R(6,18)|0},${R(6,16)|0},${R(.35,.8)})`;g.lineWidth=R(1,n?2.4:4.2);g.beginPath();
          for(let q=0;q<l.length;q+=2){const px=(+l[q]/4-.5)*u*.74,py=(+l[q+1]/6-.5)*h*k,o=q===0||q===l.length-2?3.2:1.8;g.lineTo(x+u/2+px-py*a+R(-o,o)*.7,y0+h/2+dy+py+px*a+R(-o,o));}g.stroke();}x+=u;}});
      for(let k=0;k<9;k++){const x=X+R(70,440),y=Y+R(130,170);g.strokeStyle=`rgba(40,10,10,${R(.2,.5)})`;g.lineWidth=R(1,2.6);g.beginPath();g.moveTo(x,y);g.lineTo(x+R(-2,2),y+R(14,64));g.stroke();}}
    // worn away here and there
    g.globalCompositeOperation='destination-out';for(let k=0;k<420;k++){g.fillStyle=`rgba(0,0,0,${R(.2,.9)})`;g.fillRect(X+R(0,512),Y+R(0,256),R(1,9),R(1,3));}g.restore();});return C;}

export class Haunt{
  constructor(W,scene){this.W=W;this.t=0;this.next=6;this.pool=[];if(W.q?.low)return;const t=new THREE.CanvasTexture(sheet());t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
    // it darkens whatever wall it is on, so it needs no light of its own and shows only where the torch falls
    this.mat=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    for(let i=0;i<SAY.length;i++){const g=new THREE.PlaneGeometry(1.7,.85),u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,(u.getX(k)+i%2)/2,1-((1-u.getY(k))+(i>>1))/4);const m=new THREE.Mesh(g,this.mat);m.name='writing';m.visible=false;m.renderOrder=2;scene.add(m);this.pool.push(m);}
    this.free=[...this.pool.keys()];this.seen=new Set();}
  clear(){for(const m of this.pool)m.visible=false;this.seen?.clear();}
  // on a bare piece of wall behind the player
  write(){const W=this.W,P=W.player.p,M=W.creatures,hit=(x,y,z,dx,dz,m)=>M.hit(x,y,z,dx,0,dz,m);const f=atan2(W.fx_,W.fz_);for(let k=0;k<40;k++){const a=f+PI+R(-1.3,1.3),dx=sin(a),dz=cos(a),y=P.y+R(1.35,1.7),h=hit(P.x,y,P.z,dx,dz,7);if(!h||h.t<.9||h.e.t!=='piece'||h.e.p.g||Math.abs(h.n.y)>.2)continue;const l=hypot(h.n.x,h.n.z),nx=h.n.x/l,nz=h.n.z/l;let ok=1;const ox=h.p.x+nx*.03,oz=h.p.z+nz*.03;if(hit(ox,y,oz,-nz,nx,1.05)||hit(ox,y,oz,nz,-nx,1.05))continue; // not across a corner
      
      for(const s of[-.8,-.55,-.3,0,.3,.55,.8])for(const v of[-.36,-.12,.12,.36]){const q=hit(h.p.x+nx*.35-nz*s,y+v,h.p.z+nz*.35+nx*s,-nx,-nz,.5);if(!q||Math.abs(q.t-.35)>.007||q.e.p?.g){ok=0;break;}}if(!ok||this.busy(h.p.x,y,h.p.z,nx,nz))continue;
      const i=this.pool.findIndex(m=>!m.visible),m=i>=0?pick(this.pool.filter(m=>!m.visible)):this.pool.sort((a,b)=>b.position.distanceTo(P)-a.position.distanceTo(P))[0];if(m.visible&&m.position.distanceTo(P)<9)return null;
      m.position.set(h.p.x+nx*.006,y,h.p.z+nz*.006);m.rotation.set(0,atan2(nx,nz),R(-.05,.05));m.scale.setScalar(R(.8,1.1));m.visible=true;W.log.push(['writing']);W.sfx.play('scrape_wood',{p:h.p,v:.35});return m;}return null;}
  // a picture, shelf or clock hangs there
  busy(x,y,z,nx,nz){const B=this.W.inB;if(!B?.ps)return false;const t=this.tv||=new V3();for(const p of B.ps){if(!p.p||!p.s||p.gone||p.off)continue;t.copy(B.world(p.p));const dx=t.x-x,dy=t.y-y,dz=t.z-z,d=dx*nx+dz*nz;if(d<.004||d>.5)continue;const a=max(p.s[0]??p.s.x,p.s[2]??p.s.z)/2,b=(p.s[1]??p.s.y)/2;if(d-min(a,.3)<.2&&Math.abs(dx*nz-dz*nx)<.72+a&&Math.abs(dy)<.34+b)return true;}return false;}
  update(dt){const W=this.W;if(!W.realm?.on||!W.play)return;if((this.t+=dt)<this.next)return;this.t=0;this.next=R(3,6);const B=W.inB;if(!B||!W.creatures?.enabled)return;const P=W.player.p,s=W.sfx;
    if(!this.seen.has(B)){if(this.write()){this.seen.add(B);this.next=R(14,26);}return;}
    if(random()<.45){this.write();this.next=R(18,34);return;}
    // a door behind the player falls shut or comes open by a hand's breadth
    const D=random()<.5&&(B.doors||[]).find(D=>{if(D.dead||!D.wp)return false;const w=D.wc(),x=w.x-P.x,z=w.z-P.z,l=hypot(x,z);return l>2&&l<8&&(x*W.fx_+z*W.fz_)/l<.2;});
    if(D){W.setDoor?.(D,D.ang<.05,false);this.next=R(20,36);return;}
    const a=R(-PI,PI),d=R(4,6),n=3+random()*3|0;for(let i=0;i<n;i++)W.delay.push([i*.55*R(.9,1.15),()=>{if(W.realm.on)s.play(i===n-1&&random()<.4?'floorboard':'step_wood',{p:new V3(P.x+sin(a)*(d-i*.3),P.y+.1,P.z+cos(a)*(d-i*.3)),v:.7,occl:.55});}]);this.next=R(20,38);}
}
