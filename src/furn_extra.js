// ===== extra furniture variants =====
const GLASS_M=new T3.MeshStandardMaterial({color:0xdfe9ee,transparent:true,opacity:.35,roughness:.05,metalness:.1});
const fxD=(c,r=.5,m=0)=>new T3.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T3.DoubleSide});
const fxM=(geo,mat,x,y,z,g)=>{const m=new T3.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
const fxCyl=(r,h,mat,x,y,z,g,ts,tl,seg=24)=>fxM(new T3.CylinderGeometry(r,r,h,seg,1,true,ts,tl),mat,x,y,z,g);
// tilted rod from (x1,y1,z1) to (x2,y2,z2)
const fxRod=(r,m,x1,y1,z1,x2,y2,z2,g)=>{const a=new T3.Vector3(x1,y1,z1),b=new T3.Vector3(x2,y2,z2),d=b.clone().sub(a);const o=C(r,r,d.length(),m,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,g,8);o.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),d.normalize());return o};
const fxCan=(g,c,x,y,z)=>{const s=C(.05,.07,.16,glow(c),x,y,z,g,12);return s};

VAR.sofa.push(
 ['Loveseat',(g,c,T)=>{const f=fab(c),w=wd(T.wood);B(1.5,.3,.85,f,0,.3,0,g);for(const s of[-1,1])B(.7,.14,.7,f,s*.35,.5,.06,g);B(1.5,.45,.18,f,0,.7,-.33,g);for(const s of[-1,1]){B(.14,.3,.85,f,s*.68,.5,0,g);B(.14,.12,.85,f,s*.68,.68,0,g)}legs4(g,.66,.34,.15,w,.025,.08)}],
 ['Curved',(g,c,T)=>{const f=fab(c),dm=fxD(c,.9);B(1.9,.3,.85,f,0,.28,.05,g);for(const s of[-1,1])B(.9,.14,.72,f,s*.46,.5,.1,g);const R=1.6,ts=PI-.6,tl=1.2;fxCyl(R,.5,dm,0,.72,-.4+R,g,ts,tl);fxCyl(R-.18,.5,dm,0,.72,-.4+R,g,ts,tl);const rg=fxM(new T3.RingGeometry(R-.18,R,20,1,ts-P2,tl),dm,0,.97,-.4+R,g);rg.rotation.x=-P2;const rg2=fxM(new T3.RingGeometry(R-.18,R,20,1,ts-P2,tl),dm,0,.47,-.4+R,g);rg2.rotation.x=-P2;legs4(g,.85,.32,.12,wd(T.wood),.025,.08)}],
 ['Chesterfield',(g,c,T)=>{const f=fab(c),w=wd(T.wood),bm=pmat(shade(c,-.25),.6);B(2.1,.3,.92,f,0,.3,0,g);B(1.66,.14,.74,f,0,.5,.08,g);B(2.1,.62,.2,f,0,.76,-.36,g);for(const s of[-1,1]){B(.22,.5,.92,f,s*.94,.55,0,g);const r=C(.14,.14,.92,f,s*.94,.8,0,g,14);r.rotation.x=P2}for(let i=-4;i<=4;i++)for(let j=0;j<3;j++)SP(.022,bm,i*.2,.58+j*.17,-.255,g,6,5);for(const s of[-1,1])for(let j=0;j<2;j++)for(let k=-1;k<=1;k++)SP(.022,bm,s*1.056,.5+j*.13,k*.26,g,6,5);for(const s of[-1,1])for(const t of[-1,1])SP(.05,w,s*.95,.06,t*.38,g,8,6)}]);
VAR.armchair.push(
 ['Barrel',(g,c,T)=>{const dm=fxD(c,.9),f=fab(c);fxCyl(.45,.62,dm,0,.6,0,g,PI-1.9,3.8);fxCyl(.34,.62,dm,0,.6,0,g,PI-1.9,3.8);C(.4,.4,.2,f,0,.35,0,g,20);C(.34,.34,.1,f,0,.5,.03,g,20);legs4(g,.22,.22,.08,wd(T.wood),.03,.1)}],
 ['Egg',(g,c,T)=>{const dm=fxD(c,.7),m=pmat(T.metal,.3,.8);const sh=fxM(new T3.SphereGeometry(.5,24,16,P2+.9,2*PI-1.8),dm,0,.85,0,g);sh.scale.set(.95,1.25,.9);SP(.32,fab(shade(c,.15)),0,.55,.05,g,16,10).scale.set(1,.45,1);C(.04,.05,.38,m,0,.2,0,g,10);C(.3,.32,.03,m,0,.015,0,g,24)}],
 ['Butterfly',(g,c,T)=>{const m=pmat(T.metal,.4,.7),sl=fab(c);for(const s of[-1,1]){fxRod(.012,m,s*.38,.02,.35,s*.38,.02,-.35,g);fxRod(.012,m,s*.38,.02,.35,s*.38,.45,.3,g);fxRod(.012,m,s*.38,.02,-.35,s*.38,.9,-.3,g);fxRod(.012,m,s*.38,.45,.3,s*.38,.45,-.2,g)}const a=B(.76,.02,.65,sl,0,.4,.05,g);a.rotation.x=.18;const b=B(.76,.62,.02,sl,0,.7,-.3,g);b.rotation.x=-.3;fxRod(.012,m,-.38,.02,.35,.38,.02,.35,g);fxRod(.012,m,-.38,.02,-.35,.38,.02,-.35,g)}]);
VAR.dining.push(
 ['Trestle',(g,c)=>{const w=wd(c);B(2.0,.05,.9,w,0,.75,0,g);for(const s of[-1,1]){fxRod(.035,w,s*.7,.02,.3,s*.7,.72,0,g);fxRod(.035,w,s*.7,.02,-.3,s*.7,.72,0,g);B(.06,.05,.7,w,s*.7,.025,0,g);B(.1,.1,.6,w,s*.7,.7,0,g)}B(1.4,.06,.06,w,0,.2,0,g)}],
 ['Glass top',(g,c,T)=>{const m=pmat(T.metal,.3,.8);B(1.8,.02,.95,GLASS_M,0,.76,0,g);B(1.6,.03,.75,m,0,.735,0,g);legs4(g,.75,.33,.73,m,.025,.04)}]);
VAR.coffee.push(
 ['Glass top',(g,c,T)=>{const m=pmat(T.metal,.3,.8);B(1.1,.02,.6,GLASS_M,0,.42,0,g);B(1.0,.02,.5,GLASS_M,0,.15,0,g);legs4(g,.5,.25,.41,m,.015)}],
 ['Drum',(g,c,T)=>{const w=wd(c);C(.4,.4,.38,w,0,.2,0,g,24);C(.41,.41,.03,w,0,.395,0,g,24);C(.405,.405,.02,pmat(T.metal,.3,.8),0,.06,0,g,24)}],
 ['Nesting',(g,c,T)=>{const w=wd(c),w2=wd(shade(c,.15));B(.6,.03,.4,w,-.15,.42,-.1,g);for(const s of[-1,1])for(const t of[-1,1])leg(g,-.15+s*.27,-.1+t*.17,.41,w,.02);B(.5,.03,.35,w2,.2,.34,.22,g);for(const s of[-1,1])for(const t of[-1,1])leg(g,.2+s*.22,.22+t*.14,.33,w2,.02)}]);
VAR.side.push(
 ['Drum',(g,c,T)=>{const w=wd(c);C(.22,.22,.5,w,0,.28,0,g,20);C(.23,.23,.03,w,0,.535,0,g,20);C(.225,.225,.015,pmat(T.metal,.3,.8),0,.04,0,g,20)}],
 ['C-table',(g,c,T)=>{const m=pmat(T.metal,.3,.8);B(.4,.025,.55,m,-.05,.0125,0,g);B(.025,.58,.025,m,.15,.3,-.2,g);B(.025,.58,.025,m,.15,.3,.2,g);B(.45,.03,.4,wd(c),-.1,.6,0,g);B(.5,.02,.05,m,.12,.58,0,g)}]);
VAR.chair.push(
 ['Bentwood',(g,c)=>{const w=wd(c);C(.22,.22,.04,w,0,.45,0,g,20);for(let i=0;i<4;i++){const a=i*P2+.785;fxRod(.014,w,Math.sin(a)*.2,.02,Math.cos(a)*.2,Math.sin(a)*.25,.45,Math.cos(a)*.25,g)}fxM(new T3.TorusGeometry(.17,.012,6,16,PI),w,0,.8,-.2,g).rotation.set(0,0,0);fxRod(.014,w,-.17,.8,-.2,-.2,.46,-.2,g);fxRod(.014,w,.17,.8,-.2,.2,.46,-.2,g);fxM(new T3.TorusGeometry(.2,.012,6,16),w,0,.3,0,g).rotation.x=P2}],
 ['Upholstered',(g,c,T)=>{const f=fab(c),w=wd(T.wood);B(.48,.1,.46,f,0,.47,0,g);const b=B(.46,.45,.08,f,0,.8,-.22,g);b.rotation.x=-.08;legs4(g,.2,.19,.42,w,.022,.04)}],
 ['Wishbone',(g,c)=>{const w=wd(c);B(.46,.03,.44,pmat('#d8c39a',.8),0,.45,0,g);legs4(g,.2,.18,.45,w,.02,.05);fxM(new T3.TorusGeometry(.22,.017,6,20,PI),w,0,.55,-.02,g);fxRod(.017,w,-.2,.45,-.2,0,.7,-.2,g);fxRod(.017,w,.2,.45,-.2,0,.7,-.2,g);const t=fxM(new T3.TorusGeometry(.22,.017,6,20,PI),w,0,.75,-.2,g);t.rotation.set(0,0,0);t.scale.y=.4}]);
VAR.floorlamp.push(
 ['Torchiere',(g,c,T)=>{const m=pmat(T.metal,.3,.8);C(.17,.19,.03,m,0,.015,0,g,24);C(.014,.014,1.6,m,0,.82,0,g,8);const d=C(.08,.21,.2,glow(c),0,1.7,0,g,24,true);d.material=d.material.clone();d.material.side=T3.DoubleSide}],
 ['Tripod spotlight',(g,c,T)=>{const m=pmat(T.metal,.3,.7);for(let i=0;i<3;i++){const a=i*2.09;fxRod(.012,m,Math.sin(a)*.32,0,Math.cos(a)*.32,0,1.35,0,g)}C(.03,.03,.1,m,0,1.4,0,g,10);for(let i=0;i<3;i++){const a=i*2.09+.5,cn=C(.06,.09,.2,m,Math.sin(a)*.1,1.5,Math.cos(a)*.1,g,14);cn.rotation.set(Math.cos(a)*.6,0,-Math.sin(a)*.6);SP(.04,glow('#fff'),Math.sin(a)*.17,1.55,Math.cos(a)*.17,g,8,6)}}]);
VAR.tablelamp.push(
 ['Banker',(g,c,T)=>{const m=pmat(T.metal,.25,.9);C(.09,.11,.03,m,0,.015,0,g,20);C(.012,.012,.3,m,0,.18,0,g,8);const h=fxM(new T3.CylinderGeometry(.09,.09,.36,16,1,true,0,PI),glow('#2f7a4a'),0,.38,0,g);h.rotation.z=P2;h.material=h.material.clone();h.material.side=T3.DoubleSide}],
 ['Arc desk',(g,c,T)=>{const m=pmat(T.metal,.3,.7);C(.12,.13,.03,pmat('#2b2b2b',.5),0,.015,0,g,20);const t=fxM(new T3.TorusGeometry(.3,.01,6,20,PI*.8),m,.0,.03,0,g);t.rotation.z=P2*.6;const d=new T3.Mesh(new T3.ConeGeometry(.1,.14,16,1,true),glow(c));d.material=d.material.clone();d.material.side=T3.DoubleSide;d.position.set(.45,.36,0);d.rotation.z=PI;g.add(d)}]);
VAR.pendant.push(
 ['Drum',(g,c)=>{C(.006,.006,.9,IK,0,2.65,0,g,6);const d=C(.25,.25,.3,fxD(c,.6),0,2.1,0,g,24,true);C(.24,.24,.01,glow('#fff'),0,2.2,0,g,24)}],
 ['Cluster',(g,c,T)=>{C(.12,.12,.03,pmat(T.metal,.3,.8),0,2.79,0,g,16);const hs=[2.2,1.9,1.6,2.05,1.75];for(let i=0;i<5;i++){const a=i*1.26,x=Math.sin(a)*.14,z=Math.cos(a)*.14;C(.004,.004,2.78-hs[i],IK,x,(2.78+hs[i])/2,z,g,5);SP(.11,glow(c),x,hs[i],z,g,14,10)}}],
 ['Linear',(g,c)=>{for(const s of[-1,1])C(.005,.005,.8,IK,s*.6,2.6,0,g,5);B(1.5,.06,.08,pmat('#2b2b2b',.4,.5),0,2.2,0,g);B(1.4,.02,.06,glow(c),0,2.17,0,g)}]);
VAR.bed.push(
 ['Daybed',(g,c,T)=>{const w=wd(T.wood),f=fab(c);B(1.0,.22,2.0,w,0,.25,0,g);legs4(g,.45,.92,.14,w,.03);B(.9,.18,1.9,WHT(),0,.45,0,g);B(1.0,.55,.05,w,0,.65,-.97,g);for(const s of[-1,1])B(.05,.45,1.9,w,s*.48,.58,0,g);for(let i=-4;i<=4;i++){B(.02,.45,.02,w,i*.1,.65,-.97,g)}B(.7,.12,.3,f,0,.57,-.7,g)}],
 ['Low futon',(g,c,T)=>{const w=wd(T.wood);B(1.5,.12,2.0,w,0,.1,0,g);B(1.45,.18,1.95,fab(c),0,.25,0,g);B(.6,.1,.3,WHT(),0,.38,-.75,g);for(const s of[-1,1])B(.1,.1,2,w,s*.75,.05,0,g)}],
 ['Canopy metal',(g,c,T)=>{const m=pmat(T.metal,.35,.8);B(1.7,.18,2.15,m,0,.22,0,g);B(1.55,.22,2,WHT(),0,.42,0,g);B(1.6,.08,1.4,fab(c),0,.56,.28,g);for(const s of[-1,1])B(.6,.12,.35,WHT(),s*.38,.59,-.75,g);for(const s of[-1,1])for(const t of[-1,1])C(.02,.02,2.0,m,s*.85,1.0,t*1.07,g,8);for(const t of[-1,1])C(.015,.015,1.7,m,0,2.0,t*1.07,g,8).rotation.z=P2;for(const s of[-1,1])C(.015,.015,2.14,m,s*.85,2.0,0,g,8).rotation.x=P2;B(1.7,1.0,.03,m,0,.8,-1.07,g)}]);
VAR.night.push(
 ['Pedestal',(g,c,T)=>{const w=wd(c);C(.22,.22,.03,w,0,.555,0,g,24);C(.06,.06,.5,w,0,.28,0,g,12);C(.2,.22,.03,w,0,.015,0,g,24)}],
 ['Floating',(g,c,T)=>{const w=wd(c);B(.5,.2,.32,w,0,.5,-.04,g);B(.44,.012,.01,pmat(T.metal,.3,.8),0,.5,.12,g);B(.5,.02,.04,pmat('#2b2b2b',.5),0,.6,-.2,g)}]);
VAR.counter.push(
 ['Slab walnut',(g,c,T)=>{const m=pmat(c,.5),wn=wd('#4a2e1b');B(2.4,.86,.62,m,0,.43,0,g);B(2.44,.06,.68,wn,0,.91,0,g);B(2.4,.72,.34,m,0,1.95,-.14,g);for(let i=0;i<4;i++){B(.01,.8,.01,pmat(shade(c,-.15),.6),-1.2+i*.6+.6,.43,.311,g);B(.3,.015,.015,pmat(T.metal,.3,.8),-.9+i*.6,.75,.315,g)}B(.6,.02,.4,pmat('#9a9894',.3,.6),.4,.945,0,g)}],
 ['Open shelving',(g,c,T)=>{const m=pmat(c,.5),wn=wd(T.wood),k=pmat(T.metal,.3,.8);B(2.4,.88,.62,m,0,.44,0,g);B(2.42,.04,.65,pmat(T.top,.3),0,.9,0,g);for(const y of[1.75,2.15])B(2.2,.04,.3,wn,0,y,-.16,g);for(const s of[-1,1])for(const y of[1.75,2.15])B(.03,.25,.04,k,s*1.0,y-.12,-.28,g);for(let i=0;i<5;i++)C(.05,.04,.1,pmat(['#e9e1cf','#8f3b22','#2f6f6a','#d39a2c','#25344f'][i],.6),-.8+i*.4,1.82,-.16,g,10)}]);
VAR.island.push(
 ['Waterfall',(g,c,T)=>{const m=pmat(T.top,.25);B(2,.06,.9,m,0,.9,0,g);for(const s of[-1,1])B(.06,.9,.9,m,s*.97,.45,0,g);B(1.88,.8,.78,pmat(c,.5),0,.4,0,g)}],
 ['Butcher block',(g,c,T)=>{const w=wd(T.wood),m=pmat(c,.5);B(2,.07,.9,pmat('#b8884f',.6),0,.92,0,g);B(1.9,.08,.7,m,0,.8,0,g);legs4(g,.93,.38,.88,w,.045);B(1.85,.03,.8,w,0,.15,0,g);B(1.8,.08,.6,m,0,.04,0,g)}]);
VAR.credenza.push(
 ['Media console',(g,c,T)=>{const w=wd(c),m=pmat(T.metal,.3,.8);B(1.8,.04,.42,w,0,.5,0,g);B(1.8,.03,.42,w,0,.25,0,g);for(const x of[-.9,-.3,.3,.9])B(.03,.28,.42,w,x*(x>0?.995:.995),.38,0,g);B(1.8,.28,.02,pmat(shade(c,-.1),.6),0,.38,-.2,g);legs4(g,.82,.17,.23,m,.02,.06);for(const x of[-.6,.6])B(.38,.1,.3,pmat('#2b2b2b',.5),x,.57,0,g)}],
 ['Sideboard tall',(g,c,T)=>{const w=wd(c);B(1.6,.82,.45,w,0,.58,0,g);legs4(g,.72,.17,.17,w,.025,.05);for(const x of[-.4,0,.4])B(.008,.7,.01,pmat(shade(c,-.15),.6),x,.58,.226,g);for(const x of[-.35,.05,.45])SP(.015,pmat(T.metal,.3,.8),x,.65,.235,g,8,6)}]);
VAR.shelf.push(
 ['Ladder',(g,c)=>{const w=wd(c);for(const s of[-1,1]){const rr=B(.04,1.9,.04,w,s*.38,.95,-.12,g);rr.rotation.x=-.17}for(let i=0;i<5;i++){const d=.38-i*.05;B(.8,.03,d,w,0,.25+i*.38,d/2-.2,g)}}],
 ['Cube grid',(g,c)=>{const w=wd(c);for(let i=0;i<=3;i++)B(.03,1.3,.35,w,-.6+i*.4,.65,0,g);for(let j=0;j<=4;j++)B(1.23,.03,.35,w,0,j*.3125+.015,0,g);B(1.23,1.3,.01,wd(shade(c,-.1)),0,.65,-.17,g)}]);
VAR.plant.push(
 ['Monstera',(g,c)=>{C(.2,.15,.38,pmat(c,.7),0,.19,0,g,16);const lm=fxD('#2f6b3a',.55);for(let i=0;i<9;i++){const a=i*2.4,h=.7+i*.1,r=.15+(i%3)*.04;fxRod(.01,pmat('#4a6b30',.8),0,.38,0,Math.sin(a)*r*2,h,Math.cos(a)*r*2,g);const l=SP(.2,lm,Math.sin(a)*r*2.3,h+.03,Math.cos(a)*r*2.3,g,10,6);l.scale.set(1,.12,.8);l.rotation.set(0,a,.2)}}],
 ['Olive tree',(g,c)=>{C(.22,.17,.42,pmat(c,.7),0,.21,0,g,16);C(.03,.04,1.0,pmat('#6b5a45',.9),0,.9,0,g,8);fxRod(.015,pmat('#6b5a45',.9),0,1.0,0,.2,1.3,.05,g);fxRod(.015,pmat('#6b5a45',.9),0,1.1,0,-.2,1.4,-.05,g);const lm=pmat('#7a8a5a',.7);for(let i=0;i<14;i++){const a=i*2.4,y=1.25+((i*37)%10)*.04,r=.18+((i*13)%5)*.04;SP(.14,lm,Math.sin(a)*r,y,Math.cos(a)*r,g,8,6)}}],
 ['Cactus',(g,c)=>{C(.16,.12,.26,pmat(c,.7),0,.13,0,g,16);const cm=pmat('#3f7a4a',.6);C(.07,.07,.8,cm,0,.65,0,g,12);SP(.07,cm,0,1.05,0,g,12,8);for(const s of[-1,1]){C(.045,.045,.18,cm,s*.14,.62,0,g,10).rotation.z=P2;const u=C(.045,.045,.3,cm,s*.22,.78,0,g,10);SP(.045,cm,s*.22,.93,0,g,8,6)}}]);
VAR.rug.push(
 ['Runner',(g,c)=>{B(.8,.012,3,pmat(c,1),0,.006,0,g);B(.7,.013,2.9,pmat(shade(c,-.08),1),0,.0065,0,g)}],
 ['Oval',(g,c)=>{const o=C(1,1,.012,pmat(c,1),0,.006,0,g,40);o.scale.set(1.35,1,.9);const i=C(1,1,.013,pmat(shade(c,-.08),1),0,.0065,0,g,40);i.scale.set(1.2,1,.78)}]);
VAR.tub.push(
 ['Clawfoot',(g,c)=>{const dm=fxD(c,.25);const t=C(1,.9,.55,dm,0,.5,0,g,32,true);t.scale.set(.85,1,.37);const r=fxM(new T3.TorusGeometry(1,.03,6,32),pmat(c,.25),0,.775,0,g);r.rotation.x=P2;r.scale.set(.85,.37,1);const wt=C(1,1,.01,pmat('#cfdbe0',.1),0,.62,0,g,32);wt.scale.set(.82,1,.34);for(const s of[-1,1])for(const t2 of[-1,1])SP(.06,pmat('#c49a4a',.3,.8),s*.6,.1,t2*.2,g,8,6);C(.015,.015,.4,pmat('#bdbdbd',.2,.9),.85,.9,0,g,8)}],
 ['Freestanding oval',(g,c)=>{const dm=fxD(c,.2);const t=C(1,.85,.6,dm,0,.3,0,g,32,true);t.scale.set(.8,1,.38);const b=C(.85,.85,.02,pmat(c,.2),0,.02,0,g,32);b.scale.set(.7,1,.3);const wt=C(1,1,.01,pmat('#cfdbe0',.1),0,.5,0,g,32);wt.scale.set(.76,1,.34);const m=pmat('#bdbdbd',.2,.9);C(.015,.015,.9,m,.75,.45,0,g,8);B(.02,.02,.2,m,.75,.92,0,g)}]);
VAR.vanity.push(
 ['Pedestal sink',(g,c,T)=>{const m=pmat('#f4f2ee',.2);C(.1,.14,.7,m,0,.35,0,g,16);B(.55,.14,.42,m,0,.78,0,g);B(.42,.02,.3,pmat('#dfe6ea',.1),0,.855,.01,g);C(.015,.015,.15,pmat('#bdbdbd',.2,.9),0,.93,-.17,g,8);B(.5,.8,.02,pmat('#cfd8de',.05,.9),0,1.55,-.2,g)}],
 ['Double vanity',(g,c,T)=>{B(1.5,.8,.52,pmat(c,.5),0,.4,0,g);B(1.52,.04,.54,pmat(T.top,.3),0,.82,0,g);for(const s of[-1,1]){B(.4,.02,.3,pmat('#9a9894',.3,.6),s*.38,.845,0,g);B(.55,.9,.02,pmat('#cfd8de',.05,.9),s*.38,1.6,-.25,g);C(.012,.012,.14,pmat('#bdbdbd',.2,.9),s*.38,.92,-.2,g,8)}B(.01,.76,.01,pmat(shade(c,-.15),.6),0,.4,.261,g)}]);
VAR.desk.push(
 ['Writing desk',(g,c,T)=>{const w=wd(c);B(1.1,.03,.55,w,0,.74,0,g);B(.5,.1,.45,w,0,.67,.0,g);B(.46,.01,.01,pmat(T.metal,.3,.8),0,.67,.226,g);legs4(g,.5,.23,.72,w,.02,.05)}],
 ['L-shaped',(g,c)=>{const w=wd(c);B(1.6,.04,.7,w,0,.74,0,g);B(.6,.04,1.2,w,-.5,.74,.95,g);for(const p of[[-.75,.3],[.75,.3],[.75,-.3],[-.75,-.3],[-.75,1.5],[-.25,1.5]])leg(g,p[0],p[1],.72,w,.025)}]);
