// ===== furniture =====
const TH=()=>{const t=THEMES[S.ist]||THEMES.mcm;return S.cabC||S.topC?{...t,cab:S.cabC||t.cab,top:S.topC||t.top}:t};
const TOPCOL=[['White marble','#eeece6'],['Warm quartz','#e3dccf'],['Concrete','#9c9a95'],['Butcher block','#b0814f'],['Black granite','#2a2a2a'],['Terrazzo','#e6ddd2'],['Soapstone','#4d5250']];
const fab=c=>RICH?fmat('weave',c):pmat(c,.9),wd=c=>RICH?fmat('grain',c):pmat(c,.55),WHT=()=>pmat('#f4f2ee',.5);
function glow(c){const m=emat(c,'#ffd9a0',.35,1.3);m.userData.glow=1;return m}
function leg(g,x,z,h,m,r=.025,sp=0){const l=C(r,r*.6,h,m,x,h/2,z,g,8);if(sp){l.rotation.z=Math.sign(x)*sp;l.rotation.x=-Math.sign(z)*sp}return l}
function legs4(g,w,d,h,m,r,sp){for(const s of[-1,1])for(const t of[-1,1])leg(g,s*w,t*d,h,m,r,sp)}
const VAR={
 elevator:[['Cabin with doors',(g,c,T)=>{const m=pmat(c,.5),st=pmat('#b9bcbf',.3,.85),dk=pmat('#2b2b2b',.5,.4);B(1.4,2.5,1.4,m,0,1.25,0,g);B(1.2,2.15,.04,st,0,1.08,.71,g);B(.02,2.15,.05,dk,0,1.08,.73,g);B(1.4,.25,.08,m,0,2.38,.72,g);
   B(.1,.22,.03,st,.82,1.15,.71,g);SP(.025,emat('#ffffff','#9fd3ff',.2,1.3),.82,1.2,.73,g,8,6);SP(.025,emat('#ffffff','#9fd3ff',.2,.6),.82,1.1,.73,g,8,6);B(.5,.08,.03,emat('#111111','#ff9a3a',.2,.8),0,2.38,.77,g)}],
  ['Glass tube',(g,c,T)=>{const st=pmat('#c8ccd0',.25,.9),gl=GLT;const t=new T3.Mesh(new T3.CylinderGeometry(.68,.68,2.5,28,1,true),gl);t.position.y=1.25;g.add(t);C(.72,.72,.1,st,0,.05,0,g,28);C(.72,.72,.1,st,0,2.5,0,g,28);
   for(let a=0;a<6;a++)C(.02,.02,2.5,st,Math.sin(a*PI/3)*.7,1.25,Math.cos(a*PI/3)*.7,g,6);B(.08,.25,.04,st,.75,1.15,.3,g);SP(.025,emat('#ffffff','#9fd3ff',.2,1.3),.75,1.2,.33,g,8,6)}]],
 sofa:[['Mid-century',(g,c,T)=>{const w=wd(T.wood),f=fab(c);B(2.1,.08,.85,w,0,.3,0,g);for(const s of[-1,1]){B(.98,.16,.75,f,s*.5,.42,.04,g);const bk=B(.98,.42,.16,f,s*.5,.68,-.33,g);bk.rotation.x=-.12;B(.08,.22,.8,w,s*1.02,.45,0,g)}legs4(g,.95,.33,.3,w,.03,.12)}],
  ['Block',(g,c,T)=>{const f=fab(c);B(2.2,.36,.95,f,0,.26,0,g);B(1.72,.14,.72,f,0,.51,.08,g);B(2.2,.5,.24,f,0,.68,-.36,g);for(const s of[-1,1])B(.24,.62,.95,f,s*.98,.39,0,g);B(2.1,.08,.85,pmat(T.metal,.4,.6),0,.04,0,g)}],
  ['Rolled arm',(g,c,T)=>{const f=fab(c);B(2.1,.34,.9,f,0,.3,0,g);B(1.6,.14,.72,f,0,.54,.06,g);B(2.1,.55,.22,f,0,.75,-.34,g);for(const s of[-1,1]){B(.22,.42,.9,f,s*1,.4,0,g);const r=C(.16,.16,.9,f,s*1,.66,0,g);r.rotation.x=P2;for(const t of[-1,1])SP(.06,wd(T.wood),s*.95,.06,t*.38,g,10,8)}}],
  ['Sectional',(g,c,T)=>{const f=fab(c);B(2.2,.36,.95,f,0,.26,0,g);B(2.2,.5,.24,f,0,.68,-.36,g);B(.24,.62,.95,f,-.98,.39,0,g);B(1.72,.14,.72,f,0,.51,.08,g);B(.95,.36,1.7,f,.62,.26,.38,g);B(.95,.14,1.5,f,.62,.51,.42,g);B(2.1,.08,.85,pmat(T.metal,.4,.6),0,.04,0,g)}]],
 armchair:[['Lounge',(g,c,T)=>{const w=wd(T.wood),f=fab(c),m=pmat(T.metal,.35,.8);const a=B(.8,.08,.75,w,0,.38,0,g);a.rotation.x=.08;const b=B(.72,.12,.66,f,0,.47,.03,g);b.rotation.x=.08;const s=B(.8,.75,.08,w,0,.82,-.38,g);s.rotation.x=-.25;const t=B(.72,.65,.12,f,0,.82,-.31,g);t.rotation.x=-.25;C(.03,.03,.3,m,0,.17,0,g);for(const r of[0,P2]){const k=B(.62,.03,.05,m,0,.03,0,g);k.rotation.y=r}}],
  ['Club',(g,c,T)=>{const f=fab(c);B(.95,.4,.9,f,0,.25,0,g);B(.6,.14,.7,f,0,.52,.08,g);B(.95,.5,.22,f,0,.7,-.34,g);for(const s of[-1,1])B(.18,.58,.9,f,s*.385,.5,0,g);legs4(g,.4,.38,.06,wd(T.wood),.03)}],
  ['Wingback',(g,c,T)=>{const f=fab(c),w=wd(T.wood);B(.75,.14,.7,f,0,.46,.05,g);B(.8,.95,.14,f,0,.95,-.32,g);for(const s of[-1,1]){B(.12,.45,.35,f,s*.38,1.05,-.18,g);B(.1,.24,.62,f,s*.36,.62,.04,g)}legs4(g,.32,.3,.4,w,.03)}]],
 dining:[['Rectangle',(g,c)=>{const w=wd(c);B(1.8,.05,.9,w,0,.75,0,g);legs4(g,.8,.36,.73,w,.035,.05)}],
  ['Round',(g,c)=>{const w=wd(c);C(.6,.6,.05,w,0,.75,0,g,32);C(.06,.08,.7,w,0,.37,0,g);C(.3,.32,.04,w,0,.02,0,g,24)}],
  ['Oval',(g,c)=>{const w=wd(c);const t=C(1,1,.05,w,0,.75,0,g,40);t.scale.set(.95,1,.55);C(.05,.3,.72,WHT(),0,.36,0,g,24)}]],
 coffee:[['Oval',(g,c)=>{const w=wd(c);const t=C(1,1,.05,w,0,.4,0,g,40);t.scale.set(.62,1,.36);legs4(g,.42,.16,.38,w,.025,.1)}],
  ['Rectangle',(g,c)=>{const w=wd(c);B(1.1,.05,.6,w,0,.42,0,g);B(1,.02,.5,w,0,.12,0,g);legs4(g,.52,.27,.42,w,.03)}],
  ['Round',(g,c)=>{const w=wd(c);C(.45,.45,.05,w,0,.4,0,g,32);C(.18,.22,.38,w,0,.19,0,g,20)}]],
 side:[['Square',(g,c)=>{const w=wd(c);B(.5,.04,.5,w,0,.56,0,g);legs4(g,.21,.21,.56,w,.025)}],
  ['Round',(g,c)=>{const w=wd(c);C(.26,.26,.04,w,0,.56,0,g,24);C(.03,.03,.54,w,0,.28,0,g);C(.18,.18,.03,w,0,.015,0,g,20)}]],
 chair:[['Wood',(g,c)=>{const w=wd(c);B(.45,.04,.44,w,0,.45,0,g);legs4(g,.19,.18,.45,w,.022,.06);B(.44,.12,.03,w,0,.82,-.2,g);for(const s of[-1,1])B(.03,.38,.03,w,s*.19,.64,-.2,g)}],
  ['Shell',(g,c,T)=>{const f=pmat(c,.4);B(.46,.05,.44,f,0,.46,0,g);const b=B(.46,.36,.05,f,0,.68,-.22,g);b.rotation.x=-.2;legs4(g,.18,.17,.45,pmat(T.metal,.3,.8),.012,.12)}],
  ['Ladder back',(g,c)=>{const w=wd(c);for(const s of[-1,1]){B(.035,1,.035,w,s*.2,.5,-.2,g);B(.035,.45,.035,w,s*.2,.225,.2,g)}B(.45,.04,.44,w,0,.45,0,g);for(const y of[.62,.77,.92])B(.4,.05,.02,w,0,y,-.2,g)}]],
 floorlamp:[['Arc',(g,c,T)=>{C(.2,.22,.05,pmat('#ece9e2',.3),0,.025,0,g,24);const m=pmat(T.metal,.3,.8);C(.015,.015,1.4,m,0,.72,0,g,8);const t=new T3.Mesh(new T3.TorusGeometry(.8,.015,8,32,PI),m);t.position.set(.8,1.4,0);g.add(t);const d=new T3.Mesh(new T3.SphereGeometry(.24,20,10,0,2*PI,0,P2),pmat(c,.4,.3));d.material.side=T3.DoubleSide;d.position.set(1.6,1.18,0);g.add(d);SP(.06,glow('#fff'),1.6,1.16,0,g,10,8)}],
  ['Tripod',(g,c,T)=>{const w=wd(T.wood);for(let i=0;i<3;i++){const a=i*2.1,l=C(.015,.02,1.45,w,Math.sin(a)*.18,.72,Math.cos(a)*.18,g,8);l.rotation.set(-Math.cos(a)*.2,0,Math.sin(a)*.2)}C(.22,.24,.32,glow(c),0,1.52,0,g,24,true)}],
  ['Column',(g,c,T)=>{const m=pmat(T.metal,.4,.6);C(.18,.18,.03,m,0,.015,0,g,20);C(.015,.015,1.5,m,0,.78,0,g,8);C(.2,.28,.38,glow(c),0,1.6,0,g,24,true)}]],
 tablelamp:[['Mushroom',(g,c,T)=>{C(.04,.07,.3,pmat(T.metal,.3,.7),0,.15,0,g,12);const d=new T3.Mesh(new T3.SphereGeometry(.18,20,10,0,2*PI,0,P2),glow(c));d.position.y=.28;g.add(d)}],
  ['Drum',(g,c,T)=>{C(.06,.08,.34,wd(T.wood),0,.17,0,g,12);C(.13,.17,.22,glow(c),0,.42,0,g,24,true)}],
  ['Globe',(g,c,T)=>{C(.07,.09,.12,pmat(T.metal,.3,.7),0,.06,0,g,12);SP(.15,glow(c),0,.27,0,g)}]],
 pendant:[['Dome',(g,c)=>{C(.006,.006,.9,IK,0,2.65,0,g,6);const d=new T3.Mesh(new T3.SphereGeometry(.28,24,12,0,2*PI,0,P2),pmat(c,.4,.2));d.material.side=T3.DoubleSide;d.scale.y=.7;d.position.y=2.15;g.add(d);SP(.07,glow('#fff'),0,2.12,0,g,10,8)}],
  ['Globe',(g,c)=>{C(.006,.006,.85,IK,0,2.67,0,g,6);SP(.2,glow(c),0,2.1,0,g)}],
  ['Starburst',(g,c,T)=>{const m=pmat(T.metal,.3,.8);C(.006,.006,.7,m,0,2.75,0,g,6);SP(.06,m,0,2.35,0,g,10,8);const r=(a,b)=>{const v=new T3.Vector3(.45,0,0).applyEuler(new T3.Euler(0,a,b));const rod=B(.45,.012,.012,m,v.x/2,2.35+v.y/2,v.z/2,g);rod.rotation.set(0,a,b);SP(.04,glow(c),v.x,2.35+v.y,v.z,g,8,6)};for(let i=0;i<12;i++)r(i*2.4,((i%3)-1)*.7)}]],
 bed:[['Platform',(g,c,T)=>{const w=wd(T.wood);B(1.7,.25,2.15,w,0,.2,0,g);legs4(g,.75,.95,.1,w,.03);B(1.55,.22,2,WHT(),0,.43,0,g);B(1.6,.08,1.4,fab(c),0,.57,.28,g);for(const s of[-1,1])B(.6,.12,.35,WHT(),s*.38,.6,-.75,g);B(1.75,.7,.06,w,0,.6,-1.07,g)}],
  ['Upholstered',(g,c)=>{const f=fab(c);B(1.7,.32,2.15,f,0,.2,0,g);B(1.55,.22,2,WHT(),0,.47,0,g);B(1.6,.08,1.4,pmat('#e9e4da',.9),0,.61,.28,g);for(const s of[-1,1])B(.6,.12,.35,WHT(),s*.38,.64,-.75,g);B(1.8,1.2,.12,f,0,.9,-1.05,g)}],
  ['Four-poster',(g,c,T)=>{const w=wd(T.wood);B(1.7,.3,2.15,w,0,.25,0,g);B(1.55,.22,2,WHT(),0,.5,0,g);B(1.6,.08,1.4,fab(c),0,.64,.28,g);for(const s of[-1,1])B(.6,.12,.35,WHT(),s*.38,.67,-.75,g);for(const s of[-1,1])for(const t of[-1,1])B(.07,2.1,.07,w,s*.82,1.05,t*1.03,g);for(const t of[-1,1])B(1.71,.05,.05,w,0,2.1,t*1.03,g);for(const s of[-1,1])B(.05,.05,2.1,w,s*.82,2.1,0,g);B(1.65,.8,.04,w,0,.8,-1.03,g)}]],
 night:[['Drawer',(g,c,T)=>{const w=wd(c);B(.5,.42,.4,w,0,.38,0,g);legs4(g,.21,.16,.17,w,.02);B(.44,.012,.01,pmat(T.metal,.3,.8),0,.42,.201,g)}],
  ['Open',(g,c)=>{const w=wd(c);for(const s of[-1,1])B(.03,.55,.4,w,s*.235,.275,0,g);B(.5,.03,.4,w,0,.55,0,g);B(.47,.03,.4,w,0,.25,0,g)}]],
 counter:[['Flat panel',(g,c,T)=>{const m=pmat(c,.5);B(2.4,.88,.62,m,0,.44,0,g);B(2.42,.04,.65,pmat(T.top,.3),0,.9,0,g);B(2.4,.72,.34,m,0,1.95,-.14,g);for(let i=0;i<4;i++){B(.3,.015,.015,pmat(T.metal,.3,.8),-.9+i*.6,.78,.315,g);B(.01,.85,.01,pmat(shade(c,-.15),.6),-1.2+i*.6+.6,.44,.311,g);if(i<3)B(.01,.7,.01,pmat(shade(c,-.15),.6),-1.2+i*.6+.6,1.95,.031,g);B(.2,.012,.015,pmat(T.metal,.3,.8),-.9+i*.6,1.65,.036,g)}B(.6,.02,.4,pmat('#9a9894',.3,.6),.4,.925,0,g);const f=C(.012,.012,.3,pmat('#bdbdbd',.2,.9),.4,1.07,-.22,g,8)}],
  ['Shaker',(g,c,T)=>{const m=pmat(c,.5),m2=pmat(shade(c,.05),.5);B(2.4,.88,.62,m,0,.44,0,g);B(2.42,.04,.65,pmat(T.top,.3),0,.9,0,g);B(2.4,.72,.34,m,0,1.95,-.14,g);for(let i=0;i<4;i++){B(.46,.6,.02,m2,-.9+i*.6,.42,.32,g);B(.46,.5,.02,m2,-.9+i*.6,1.95,.04,g)}B(.6,.02,.4,pmat('#9a9894',.3,.6),.4,.925,0,g)}]],
 island:[['Island',(g,c,T)=>{const m=pmat(c,.5);B(2,.88,.9,m,0,.44,0,g);B(2.1,.04,1,pmat(T.top,.3),0,.9,0,g)}]],
 credenza:[['Credenza',(g,c,T)=>{const w=wd(c);B(1.8,.5,.45,w,0,.58,0,g);legs4(g,.82,.17,.34,w,.025,.08);for(const x of[-.45,0,.45])B(.008,.42,.008,pmat(shade(c,-.15),.6),x,.58,.226,g);SP(.12,pmat('#2f6f6a',.4),-.5,.95,0,g,14,10)}]],
 shelf:[['Open shelf',(g,c)=>{const w=wd(c);for(const s of[-1,1])B(.03,1.9,.35,w,s*.5,.95,0,g);for(let i=0;i<5;i++){const y=.05+i*.45;B(1,.03,.35,w,0,y,0,g);if(i<4){let x=-.45;while(x<.38){const bw=.03+((x*97)%1+1)%1*.04;B(bw,.25+((x*31)%1+1)%1*.1,.22,pmat(['#8f3b22','#25344f','#d39a2c','#e9e1cf','#2f6f6a','#3a3a3a'][Math.abs(Math.floor(x*40))%6],.8),x,y+.15,0,g);x+=bw+.005}}}}]],
 plant:[['Fiddle leaf',(g,c)=>{C(.18,.14,.35,pmat(c,.7),0,.175,0,g,16);C(.02,.02,1.1,pmat('#5a4632',.8),0,.85,0,g,6);const lm=pmat('#3f6b35',.6);for(let i=0;i<10;i++){const a=i*2.4,y=.8+i*.08;const l=SP(.14,lm,Math.sin(a)*.2,y,Math.cos(a)*.2,g,10,6);l.scale.set(1,.3,.7);l.rotation.y=a}}],
  ['Snake plant',(g,c)=>{C(.16,.13,.35,pmat(c,.7),0,.175,0,g,16);const lm=pmat('#4f6b35',.6);for(let i=0;i<8;i++){const a=i*.8,l=new T3.Mesh(new T3.ConeGeometry(.045,.75,6),lm);l.position.set(Math.sin(a)*.08,.7,Math.cos(a)*.08);l.rotation.set(Math.cos(a)*.15,0,-Math.sin(a)*.15);l.scale.z=.35;g.add(l)}}],
  ['Palm',(g,c)=>{C(.2,.16,.4,pmat(c,.7),0,.2,0,g,16);const lm=pmat('#4c7a3a',.6);for(let i=0;i<7;i++){const a=i*.9,s=C(.01,.01,.9,pmat('#6b7d3a',.8),Math.sin(a)*.12,.8,Math.cos(a)*.12,g,5);s.rotation.set(Math.cos(a)*.35,0,-Math.sin(a)*.35);const l=B(.5,.01,.18,lm,Math.sin(a)*.45,1.25,Math.cos(a)*.45,g);l.rotation.y=a+P2;l.rotation.z=.3}}]],
 rug:[['Rectangle',(g,c)=>{B(2.8,.012,1.9,pmat(c,1),0,.006,0,g);B(2.6,.013,1.7,pmat(shade(c,-.08),1),0,.0065,0,g)}],['Round',(g,c)=>{C(1.1,1.1,.012,pmat(c,1),0,.006,0,g,40)}]],
 tub:[['Tub',(g,c)=>{B(1.7,.55,.75,pmat(c,.3),0,.275,0,g);B(1.5,.02,.55,pmat('#cfdbe0',.1),0,.56,0,g);C(.02,.02,.25,pmat('#bdbdbd',.2,.9),.75,.7,0,g,8)}]],
 vanity:[['Vanity',(g,c,T)=>{const k=pmat('#c9c9c9',.2,.9);B(.9,.82,.5,pmat(c,.5),0,.41,0,g);B(.92,.04,.52,pmat(T.top,.3),0,.84,0,g);C(.17,.14,.12,pmat('#f6f6f3',.15),0,.9,.02,g,24);C(.15,.15,.005,pmat('#e4ecef',.05),0,.963,.02,g,24);C(.012,.012,.2,k,0,.96,-.2,g,8);B(.02,.02,.12,k,0,1.06,-.15,g);for(const s of[-1,1])B(.008,.5,.4,pmat('#9a9894',.4),s*.21,.41,.251,g);B(.74,.94,.03,pmat(T.wood,.5),0,1.6,-.245,g);B(.68,.88,.02,pmat('#dfe7ec',.03,.95),0,1.6,-.23,g)}]],
 toilet:[['Toilet',(g,c)=>{const m=pmat(c,.15);B(.4,.36,.18,m,0,.58,-.26,g);B(.42,.04,.2,m,0,.78,-.26,g);C(.17,.13,.4,m,0,.2,0,g,20);C(.19,.19,.03,m,0,.415,.02,g,24)}]],
 desk:[['Desk',(g,c)=>{const w=wd(c);B(1.2,.04,.6,w,0,.74,0,g);legs4(g,.55,.26,.72,w,.025,.06)}]]
};
function fspec(o){let T=TH();if(o.f)T={...T,wood:o.f,metal:o.f};const k=o.k,vv=VAR[k],v=Math.min(vv.length-1,o.v!=null?o.v:(T.v[k]||0)),role=TROLE[k]||ROLE[k],c=o.c||(role==='white'?'#f4f2ee':T[role]||T.wood);return{T,v,c}}
function mkFurn(o){const g=new T3.Group(),{T,v,c}=fspec(o);VAR[o.k][v][1](g,c,T);shadowAll(g);return g}
