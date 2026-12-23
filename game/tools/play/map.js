// Prints a plan's floor as letters: # blocked for a standing person, . free. ARG={"plan":"gas","y":0.2,"k":0,"r":0.27}
const L=lots().filter(l=>l.plan===ARG.plan)[ARG.k||0],B=await visit(L,0,((L.l.e||{}).z1||8)+3);solidAll(B);solidAll(B);DOORS=0;
for(const r of B.b.rooms)await say(r.n+' '+r.min.map(v=>v.toFixed(1))+' .. '+r.max.map(v=>v.toFixed(1)));for(const d of B.doors){const c=B.local(d.wc());await say('door '+c.map(v=>v.toFixed(2))+' yaw '+(d.d.yaw||0).toFixed(2)+' w '+d.d.w+' ext '+d.d.ext);}
const y=ARG.y??B.b.rooms[0].min[1],E=B.b.ext||{x0:-B.box[0],x1:B.box[0],z0:-B.box[2],z1:B.box[2]},names={};let k=0;const leg=[];
for(let z=E.z0-.5;z<E.z1+.5;z+=.12){let s='';for(let x=E.x0-.3;x<E.x1+.3;x+=.12){const w=B.world([x,y,z]),g=down(w.x,B.y+y+.5,w.z,2);const e=g==null?1:blocked(w.x,g,w.z,ARG.r||.27);let c='.';if(e===1)c=' ';else if(e){const n=e.p?(e.p.fk||(e.p.sup==='wall'?'#':e.p.sup||e.p.kind)):e.t;if(n==='#')c='#';else{if(!names[n]){names[n]=String.fromCharCode(65+k%26+(k>25?6+26:0));k++;leg.push(names[n]+'='+n);}c=names[n];}}s+=c;}await say(z.toFixed(1).padStart(6)+' '+s);}
return leg.join(' ');
