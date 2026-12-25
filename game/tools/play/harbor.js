// The harbor map on foot (MAP=harbor): every flight of the crane, the lighthouse, the ship and a warehouse, the gangway, out along the boom,
// out of the water by the quay steps, and along a pier.
const bad=[],out=[];W.ui.playing=true;
const walk=(B,a,b,n=240)=>{const s=B.world(a),e=B.world(b);P.p.x=s.x;P.p.y=s.y+.2;P.p.z=s.z;P.v.x=P.v.y=P.v.z=0;step(20);GAME.look(Math.atan2(-(e.x-s.x),-(e.z-s.z)),0);let m=1e9;for(let i=0;i<n;i++){input({my:1});step(1);m=Math.hypot(P.p.x-e.x,P.p.z-e.z);if(m<.35)break}input({my:0});step(10);return{y:P.p.y,left:+m.toFixed(2)}};
const top=async(plan,near)=>{const L=W.stream.lots.find(l=>l.l.plan===plan);const B=await visit(L,0,near);return[L,B]};
const flights=async(plan,b0,F,n,x,zb,end)=>{const[L,B]=await top(plan,6);for(let f=0;f<n;f++){const y=b0+F*f;await GAME.go(B.world([x,y,zb]).x,B.world([x,y,zb]).z,0,L.y+y+.2);const r=walk(B,[x,y,zb+.5],[x,y,end]),up=r.y-L.y-y;out.push(`${plan} flight ${f+1} up ${up.toFixed(2)}`);if(Math.abs(up-F)>.3)bad.push(`${plan} flight ${f+1} ${up.toFixed(2)} of ${F}`);}return[L,B]};
{const[L,B]=await flights('quay_crane',.05,4.1,6,-6.42,3.2,-3.9),y=.05+4.1*6;let r=walk(B,[-5,y,0],[0,y,0]);out.push('to the boom '+JSON.stringify(r));if(r.left>.6||Math.abs(r.y-L.y-y)>.4)bad.push('to the boom '+JSON.stringify(r));r=walk(B,[0,y,-1],[0,y,-37],1400);out.push('boom '+JSON.stringify(r));if(r.left>.6||Math.abs(r.y-L.y-y)>.4)bad.push('boom '+JSON.stringify(r));}
await flights('light_tower',.1,3.4,7,-1.325,2.5,-3.2);
{const[L,B]=await top('ship_star',6);let r=walk(B,[-19.5,2.1,13],[-19.5,3.6,5.8],400);out.push('gangway '+JSON.stringify(r));if(r.left>.6||Math.abs(r.y-L.y-3.6)>.3)bad.push('gangway '+JSON.stringify(r));r=walk(B,[-22,3.6,-1.35],[-28,3.6,-1.35],400);out.push('into the deckhouse '+JSON.stringify(r));if(r.left>.6)bad.push('deckhouse door '+JSON.stringify(r));r=walk(B,[-16,3.6,6],[24,3.6,6],1400);out.push('along the deck '+JSON.stringify(r));if(r.left>.6)bad.push('deck '+JSON.stringify(r));}
await flights('ship_star',3.6,2.8,4,-38.92,1.9,-4.6);
await flights('wh_red',.1,3.1,1,12.15,5.4,0);
{const w=(x,z,X,Z,y,n)=>walk({world:a=>({x:a[0],y:a[1],z:a[2]})},[x,y,z],[X,y,Z],n);await GAME.go(-64,136,0);let r=w(-59.6,141.8,-66.7,141.8,-.4,700);out.push('steps out of the water '+JSON.stringify(r));if(r.y<1.3)bad.push('steps '+JSON.stringify(r));r=w(-108,138,-108,186,2.1,1600);out.push('pier '+JSON.stringify(r));if(r.left>.6||r.y<1.2)bad.push('pier '+JSON.stringify(r));}
return{bad,out};
