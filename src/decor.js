// ===== media: TVs and record players =====
{const scr=()=>pmat('#0c0d10',.18,.35),blk=()=>pmat('#1b1b1d',.5,.2),alu=()=>pmat('#b9bcc0',.35,.8);
 const spk=(g,x,y,z,c)=>{B(.2,.32,.22,pmat(c,.6),x,y+.16,z,g);C(.06,.06,.01,blk(),x,y+.2,z+.111,g,16).rotation.x=PI/2;C(.035,.035,.01,blk(),x,y+.07,z+.111,g,12).rotation.x=PI/2};
 const deck=(g,x,y,z)=>{B(.46,.07,.36,pmat('#2a1d14',.5),x,y+.035,z,g);C(.15,.15,.02,blk(),x-.04,y+.08,z,g,28);C(.148,.148,.004,pmat('#121212',.3),x-.04,y+.092,z,g,28);C(.03,.03,.006,pmat('#c8402c',.5),x-.04,y+.096,z,g,12);
  const arm=B(.012,.012,.26,alu(),x+.15,y+.1,z-.02,g);arm.rotation.y=.35;C(.02,.02,.04,alu(),x+.17,y+.09,z+.12,g,10)};
 VAR.tv=[
  ['Wall TV',(g,c)=>{B(1.26,.74,.035,blk(),0,1.3,-.16,g);B(1.21,.69,.006,scr(),0,1.3,-.14,g);B(.3,.2,.03,blk(),0,1.3,-.19,g)}],
  ['TV on media console',(g,c)=>{const w=wd(c);B(1.7,.46,.42,w,0,.4,0,g);legs4(g,.78,.16,.17,w,.022,0);for(const x of[-.43,.43])B(.006,.38,.006,pmat(shade(c,-.18),.6),x,.4,.212,g);
    B(1.12,.66,.03,blk(),0,1.0,-.08,g);B(1.08,.62,.006,scr(),0,1.0,-.064,g);B(.28,.02,.16,blk(),0,.64,-.06,g);B(.05,.06,.03,blk(),0,.66,-.08,g);
    for(let i=0;i<5;i++)B(.035,.24,.17,pmat(['#8f3b22','#25344f','#d39a2c','#e9e1cf','#2f6f6a'][i],.8),-.75+i*.04,.75,0,g)}],
  ['Retro TV cabinet',(g,c)=>{const w=wd(c);B(.8,.6,.5,w,0,.62,0,g);for(const[x,z]of[[-.33,-.18],[.33,-.18],[-.33,.18],[.33,.18]]){const l=C(.015,.01,.3,w,x,.17,z,g,8);l.rotation.z=x>0?-.12:.12}
    B(.5,.4,.02,scr(),-.08,.64,.251,g);B(.12,.4,.01,pmat('#3a3a3a',.7),.28,.64,.251,g);for(const y of[.74,.62])C(.025,.025,.03,alu(),.28,y,.26,g,12).rotation.x=PI/2}],
  ['Frame TV',(g,c)=>{B(1.3,.76,.04,pmat(c,.6),0,1.35,-.16,g);B(1.2,.66,.006,pmat('#d9cdb8',.9),0,1.35,-.138,g);B(.5,.34,.004,pmat('#7d9a8a',.9),-.2,1.37,-.134,g);B(.3,.4,.004,pmat('#c98b5b',.9),.25,1.33,-.133,g)}]];
 VAR.record=[
  ['Turntable console',(g,c)=>{const w=wd(c);B(1.2,.42,.42,w,0,.42,0,g);legs4(g,.55,.16,.21,blk(),.012,0);B(1.12,.34,.006,pmat(shade(c,-.12),.7),0,.42,.212,g);
    for(let i=0;i<14;i++)B(.31,.31,.006,pmat(['#d34f2c','#20314f','#e8c547','#f0ebe0','#2f6f6a','#111111','#b9502a'][i%7],.7),-.38,.42,-.15+i*.022,g);
    deck(g,-.05,.63,0);spk(g,-.47,.63,0,shade(c,-.25));spk(g,.47,.63,0,shade(c,-.25))}],
  ['Turntable and floor speakers',(g,c)=>{const w=wd(c);B(.6,.04,.4,w,0,.62,0,g);B(.6,.04,.4,w,0,.25,0,g);for(const x of[-.28,.28])for(const z of[-.18,.18])C(.012,.012,.62,blk(),x,.31,z,g,8);
    deck(g,0,.64,0);for(let i=0;i<10;i++)B(.31,.31,.006,pmat(['#d34f2c','#20314f','#e8c547','#f0ebe0','#2f6f6a'][i%5],.7),0,.43,-.1+i*.022,g).rotation.y=P2;
    for(const x of[-.65,.65]){B(.24,.9,.26,pmat(shade(c,-.2),.6),x,.45,0,g);for(const y of[.72,.45,.25])C(.07,.07,.01,blk(),x,y,.131,g,16).rotation.x=PI/2}}]];
 ROLE.tv='wood';ROLE.record='wood';NAMES.tv='TV';NAMES.record='Record player';}
