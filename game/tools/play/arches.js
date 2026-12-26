// Every arch can be walked through: nothing stands within 3 m in front of it or behind it. Any map
const out=[],bad=[];W.ui.playing=true;W.people.max=0;W.creatures.max=0;for(const r of W.realm.rifts){const c=Math.cos(r.yaw||0),s=Math.sin(r.yaw||0);await GAME.go(r.x+s*7,r.z+c*7,0);for(let i=0;i<30;i++)step(1);
 for(const k of[1,-1]){let n=9,w='';for(let u=-.75;u<=.76;u+=.25)for(const h of[.5,1.2]){const x=r.x+c*u,z=r.z-s*u,a=W.phys.ray({x,y:(r.y??W.ter.h(r.x,r.z))+h,z},{x:s*k,y:0,z:c*k},6,null);if(a&&a.t<n&&a.e.t!=='ground'){n=a.t;w=a.e.t+' '+(a.e.p?.fk||a.e.p?.sup||a.e.p?.m||'');}}out.push(r.name+(k>0?' front ':' back ')+(n<9?n.toFixed(1)+' m to '+w:'free'));if(n<3)bad.push(out.at(-1)+' at '+[r.x,r.z].map(Math.round));}}
return{out,bad};
