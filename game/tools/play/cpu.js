// What a frame costs the processor, without drawing: a player who walks down streets, on Main Street and through the woods.
// Run it with a profiler: node --cpu-prof --cpu-prof-dir=/tmp/prof tools/play.mjs cpu. ARG {"n":frames in each place}
W.ui.playing=true;W.ui.menuOpen=false;W.ui.seen={guide:9,start:1,rift:1};const N=ARG.n||1500,out={},at={street:[W.town.spawn.x,W.town.spawn.z],main:[30,2],woods:null};
for(let i=0;i<4000&&!at.woods;i++){const x=(i*137.5)%1000-500,z=(i*61.7)%900-450;if([[0,0],[20,0],[0,20],[-20,-15]].every(([a,b])=>W.animals.fits('deer',x+a,z+b)))at.woods=[x,z];}
for(const[k,[x,z]]of Object.entries(at)){await GAME.go(x,z,0);for(let i=0;i<300;i++){step(1);if(i%20===0)await sleep(1);}const T=[];for(let i=0;i<N;i++){if(i%240===0)P.yaw+=1.3;input({my:1});P.hp=1;const t=performance.now();step(1);T.push(performance.now()-t);if(i%30===0)await sleep(1);}T.sort((a,b)=>a-b);out[k]={middle:+T[N>>1].toFixed(2),p95:+T[N*.95|0].toFixed(2),p99:+T[N*.99|0].toFixed(2),worst:+T[N-1].toFixed(1),people:W.people.list.length};}
input({my:0});return out;
