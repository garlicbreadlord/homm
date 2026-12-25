// Shadows of people too far off for the shadow maps: a flat figure on the ground for each, two triangles, all in one go. Without
// them somebody seen through a scope hovers over the road.   const F=new FarShade(scene);  F.begin(); F.put(W,q); F.end();
import * as THREE from 'three';
import { patch, U } from './shaders.js';
const MAX = 64, { min, max, hypot, abs } = Math;
const VP = 'uniform vec3 uSunD;attribute vec4 aA;attribute vec4 aB;varying vec2 vQ;varying vec3 vK;\n';
// aA: where the feet are, how high the ground lies at the far end. aB: length on the ground, how far the legs are apart, how low they crouch, lying
const VERT = `{ vec2 d=-normalize(uSunD.xz+vec2(1e-5,0.)); float h=position.z*aB.x; vec2 s=vec2(-d.y,d.x)*position.x*mix(.75,.62,aB.w);
 transformed=vec3(aA.x+d.x*h+s.x,mix(aA.y,aA.w,clamp(position.z,0.,1.))+.045,aA.z+d.y*h+s.y); vQ=vec2(position.x*.75,position.z*1.80); vK=aB.yzw; }\n`;
const END = `{ float h=vQ.y/mix(1.,.68,vK.y),w=min(length(vec2(fwidth(vQ.y),fwidth(vQ.x))),.6),b=.025+.055*max(h,0.)+w*.5,a;
 if(vK.z>.5)a=1.-smoothstep(.3,1.,length(vec2(vQ.x/.62,(vQ.y-.9)/.95)));
 else{ vec2 q=vec2(vQ.x,h); float leg=vK.x,sd=length(q-vec2(0.,1.64))-.115; vec2 p1; float t;
  t=clamp((q.y-.98)/.42,0.,1.); sd=min(sd,length(q-vec2(0.,.98+.42*t))-mix(.15,.19,t));
  for(int i=0;i<2;i++){ vec2 f=vec2(i==0?leg:-leg,.0),c=vec2(0.,.94)-f; t=clamp(dot(q-f,c)/dot(c,c),0.,1.); sd=min(sd,length(q-f-c*t)-mix(.065,.10,t)); }
  sd=min(sd,length(vec2(abs(q.x)-.24,q.y-clamp(q.y,.95,1.38)))-.055); // arms
  a=1.-smoothstep(-b,b,sd-w*.22); a=max(a,.95*(1.-smoothstep(.3,1.,length(vQ/vec2(.20+leg,.15+w*.7))))); } // seen flat from far off a thin figure would thin out to nothing: it gets a little fuller
 vec3 v=vWP-cameraPosition; float d=length(v); float S=uSunC.y*uSunD.y; a*=.92*uShd*S/(S+uAmb.y)*sunSh(vWP+vec3(0.,.25,0.),vec3(0.,1.,0.))*cloudSh(vWP)*exp(-uFogD*d*d/(d+40.))*smoothstep(.03,.12,uSunD.y);
 gl_FragColor=vec4(uFogC*vec3(.03,.036,.047),a); }\n}`;
export class FarShade {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -.2, 1, 0, -.2, -1, 0, 1.06, 1, 0, 1.06], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 1, 2, 3]); this.A = at('aA'); this.B = at('aB'); g.instanceCount = 0;
    const m = patch(new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'plain', {}, {}, { key: 'farshade', vp: VP, fp: 'varying vec2 vQ;varying vec3 vK;\n', vert: VERT }) , was = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => { was.call(m, s, r); const i = s.fragmentShader.lastIndexOf('}'); s.fragmentShader = s.fragmentShader.slice(0, i) + END; };
    this.m = new THREE.Mesh(g, m); this.m.name = 'far shadows'; this.m.frustumCulled = false; this.m.visible = false; this.m.castShadow = this.m.receiveShadow = false; this.m.renderOrder = 1; scene.add(this.m); this.n = 0;
  }
  begin() { this.n = 0; const s = U.uSunD.value, l = hypot(s.x, s.z); this.on = s.y > .03; this.dx = -s.x / (l || 1); this.dz = -s.z / (l || 1); this.k = min(5, l / max(s.y, .05)); }
  put(W, q) {
    if (!this.on || this.n >= MAX || q.inK > .5) return; const L = 1.78 * q.s * this.k, t = W.people.tick; if (!((t + q.id) % 6) || q.shy == null) { const y0 = W.ter.h(q.x, q.z), y1 = W.ter.h(q.x + this.dx * L, q.z + this.dz * L); q.shy = abs(y0 - q.y) < .35 && abs(y1 - y0) < L * .5 ? y1 - y0 : 0; } // on the ground it follows the slope, on a floor it is flat
    const o = this.n++ * 4, A = this.A.array, B = this.B.array, P = q.pose.P, lie = q.rag || q.state === 'crawl' || q.state === 'down', c = lie ? P[0] : q, back = lie ? .75 : 0; A[o] = c.x - this.dx * back; A[o + 1] = q.y; A[o + 2] = c.z - this.dz * back; A[o + 3] = q.y + q.shy;
    B[o] = L; B[o + 1] = lie ? 0 : max(.09, min(.42, hypot(P[13].x - P[14].x, P[13].z - P[14].z) * .5)); B[o + 2] = q.pose.crouch || 0; B[o + 3] = lie ? 1 : 0; if (lie) B[o] = 1.5; // somebody lying down: a soft patch under the hips
  }
  end() { const g = this.m.geometry; g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) this.A.needsUpdate = this.B.needsUpdate = true; }
}
