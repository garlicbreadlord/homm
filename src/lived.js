// ===== lived-in touches: books, mugs, throws, fruit, plants, laptops =====
const LBK=['#7a2e2e','#2f4b6e','#d9c9a3','#3f5e3a','#c98f3c','#1f1f1f','#a65a48','#e9e2d0','#5a4a7a'];
function books(g,x,y,z,n,ry=0){let h=y;for(let i=0;i<n;i++){const t=.03+((i*37)%5)*.008,b=B(.22-((i*13)%4)*.02,t,.16-((i*7)%3)*.015,pmat(LBK[(i*5+Math.round(x*10))%LBK.length],.8),x,h+t/2,z,g);b.rotation.y=ry+((i*29)%7-3)*.05;h+=t}return h}
function mug(g,x,y,z,c='#f2efe8'){C(.04,.035,.09,pmat(c,.35),x,y+.045,z,g,12);const h=new T3.Mesh(new T3.TorusGeometry(.025,.007,6,10),pmat(c,.35));h.position.set(x+.045,y+.05,z);h.rotation.y=PI/2;g.add(h)}
function fruit(g,x,y,z){const bw=new T3.Mesh(new T3.SphereGeometry(.14,16,8,0,PI*2,PI/2,PI/2),pmat('#efe9dd',.4));bw.rotation.x=PI;bw.position.set(x,y+.12,z);bw.scale.y=.6;g.add(bw);
  const F=[['#e0b33a',.045],['#d9442f',.04],['#e8873a',.042],['#8fb04a',.04],['#d9442f',.04]];F.forEach(([c,r],i)=>{const a=i*1.3;SP(r,pmat(c,.5),x+Math.cos(a)*.06,y+.1+(i>2?.05:0),z+Math.sin(a)*.06,g,10,8)})}
function vase(g,x,y,z){C(.04,.06,.22,pmat('#2f6f6a',.25),x,y+.11,z,g,12);for(let i=0;i<5;i++){const a=i*1.25,s=C(.004,.004,.22,pmat('#4f7a3a',.8),x+Math.cos(a)*.02,y+.3,z+Math.sin(a)*.02,g,4);s.rotation.z=Math.cos(a)*.2;SP(.03,pmat(['#f7f3ea','#e86fa4','#f2c14e'][i%3],.7),x+Math.cos(a)*.06,y+.42,z+Math.sin(a)*.06,g,6,4)}}
function laptop(g,x,y,z){B(.32,.015,.22,pmat('#b9bcc0',.3,.7),x,y+.008,z,g);const s=B(.32,.21,.01,pmat('#b9bcc0',.3,.7),x,y+.11,z-.11,g);s.rotation.x=-.25;B(.29,.18,.002,emat('#203040','#4a7aa8',.35,.6),x,y+.11,z-.103,g).rotation.x=-.25}
function throwB(g,x,y,z,w,d,c,ry=0){const t=B(w,.035,d,fmat('fabric',c),x,y,z,g);t.rotation.y=ry;return t}
function lived(g,o,i){const bb=new T3.Box3().setFromObject(g);if(!isFinite(bb.max.y))return;const top=bb.max.y,cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2,wx=bb.max.x-bb.min.x,wz=bb.max.z-bb.min.z,k=o.k,v=i%3;
  const P=new T3.Group();g.add(P);
  if(k==='coffee'){books(P,cx-wx*.22,top,cz,3,.3);mug(P,cx+wx*.18,top,cz+.05,'#c98f3c');}
  else if(k==='dining'){fruit(P,cx,top,cz);if(v)vase(P,cx+wx*.3,top,cz-wz*.15)}
  else if(k==='counter'||k==='island'){if(v===0)fruit(P,cx+wx*.25,top,cz);else if(v===1){B(.38,.02,.26,pmat('#b08a5e',.6),cx-wx*.2,top+.01,cz,P);SP(.05,pmat('#d9442f',.5),cx-wx*.2,top+.06,cz,P,10,8)}else{C(.08,.09,.18,pmat('#d8d2c4',.3,.6),cx,top+.09,cz-.05,P,14);mug(P,cx+.2,top,cz+.05)}}
  else if(k==='night'||k==='side'){books(P,cx-.03,top,cz,v===2?1:2,.4);if(v!==1)mug(P,cx+.1,top,cz+.06)}
  else if(k==='desk'){laptop(P,cx,top,cz);mug(P,cx+wx*.32,top,cz+.05,'#2f4b6e');books(P,cx-wx*.33,top,cz-.05,2)}
  else if(k==='credenza'){books(P,cx-wx*.3,top,cz,4,.1);if(v!==2)vase(P,cx+wx*.32,top,cz)}
  else if(k==='sofa'){throwB(P,bb.max.x-.3,bb.min.y+.5,cz+.05,.45,wz*.7,['#c98f3c','#e9e1cf','#8c8a5a'][v],.15).rotation.z=-.08}
  else if(k==='bed'){const tz=bb.max.z-.42,V=T3.Vector3,rc=new T3.Raycaster(new V(cx,bb.min.y+1.1,tz),new V(0,-1,0)),hy=rc.intersectObject(g,true).find(h=>h.point.y<bb.min.y+1.05&&h.point.y>bb.min.y+.25),ty=hy?hy.point.y+.018:bb.min.y+.62;rc.set(new V(bb.min.x-.5,ty-.06,tz),new V(1,0,0));const hl=rc.intersectObject(g,true)[0];rc.set(new V(bb.max.x+.5,ty-.06,tz),new V(-1,0,0));const hr=rc.intersectObject(g,true)[0];const L=hl&&hl.point.x<cx?hl.point.x:cx-Math.min(wx-.12,1.62)/2,R=hr&&hr.point.x>cx?hr.point.x:cx+Math.min(wx-.12,1.62)/2,tw=Math.min(R-L+.03,1.9),tc=['#7d6a52','#56636d','#8a4a2e'][v];throwB(P,(L+R)/2,ty,tz,tw,.5,tc);for(const s of[-1,1])B(.02,.24,.5,fmat('fabric',tc),(L+R)/2+s*(tw/2+.01),ty-.11,tz,P);if(v===1)books(P,cx+wx*.25,ty-.015,cz+.2,1,.6)}
  else if(k==='armchair'&&v===0){books(P,cx,bb.min.y+.46,cz+.05,1,.9)}}
