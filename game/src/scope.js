// The view through the rifle's scope: a round lens with a dark surround, a fine crosshair with mil marks, shading at the rim, sway and held breath.
//   const s=new Scope(W); s.update(dt,want) every frame; s.on; s.fov(base) the lens angle; s.wheel(e); s.sx,s.sy how far the aim drifts (radians)
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),tan=d=>Math.tan(d*Math.PI/360);
export const MAGS=[4,8,12];
export class Scope{
  constructor(W){this.W=W;this.i=0;this.k=0;this.on=false;this.sx=this.sy=0;this.air=1;this.t=Math.random()*9;this.kick=0;this.px=this.py=0;this.m=MAGS[0];this.quiet=1;}
  get mag(){return MAGS[this.i];}
  // the angle that shows things so many times larger than the plain 75 degree view does
  fov(){return Math.atan(tan(75)/this.m)*360/Math.PI;}
  wheel(e){if(!this.on)return false;const d=e.deltaY||e.deltaX,t=performance.now();if(!d||t-(this.w||0)<110)return true;this.w=t;const i=clamp(this.i-Math.sign(d),0,MAGS.length-1);if(i!==this.i){this.i=i;this.W.sfxRaw?.play('scope_click');}return true;}
  update(dt,want){const W=this.W,P=W.player;this.k=clamp(this.k+(want?dt*7:-dt*9));const on=this.k>=.5;if(on!==this.on){this.on=on;this.m=this.mag;if(on){W.views.f=this.fov();this.t=Math.random()*9;}else W.views.f=(W.fov||75)*.8;}
    this.m=damp(this.m,this.mag,16,dt);
    if(on){this.t+=dt;const hold=W.in.sprint&&this.air>0&&!this.gasp;if(hold){if(!this.h)W.sfxRaw?.play('breath_in',{v:.7});this.air-=dt/6;if(this.air<=0){this.gasp=1;}}else{if(this.h)W.sfxRaw?.play('breath_out',{v:this.gasp?1.2:.6});this.air=Math.min(1,this.air+dt/4);if(this.air>.45)this.gasp=0;}this.h=hold;
      const low=W.in.crouch&&P.sp<.2,a=(hold?.07:this.gasp?1.9:1)*(low?.3:1)*(1+P.sp*1.6)*(1+(P.tired||0));this.quiet=damp(this.quiet,a,hold?5:2.4,dt);const t=this.t,q=this.quiet*.0021;
      this.sx=(Math.sin(t*.83)+.55*Math.sin(t*1.71+1)+.12*Math.sin(t*5.3))*q;this.sy=(Math.sin(t*1.27+.6)+.5*Math.sin(t*.61)+.12*Math.sin(t*6.1))*q;}else{this.sx=damp(this.sx,0,12,dt);this.sy=damp(this.sy,0,12,dt);this.h=0;this.air=Math.min(1,this.air+dt/4);}
    this.kick=Math.max(0,this.kick-dt*3.2);this.draw(dt);}
  shot(){this.kick=1;}
  build(){const d=this.el=document.createElement('div');d.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;display:none;z-index:0';this.rim=document.createElement('canvas');this.ret=document.createElement('canvas');for(const c of[this.rim,this.ret]){c.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%';d.append(c);}this.fade=document.createElement('div');this.fade.style.cssText='position:absolute;inset:0;background:#000';d.append(this.fade);const u=document.getElementById('ui');u?.parentNode.insertBefore(d,u);}
  draw(dt){if(this.no??=typeof document==='undefined'||!document.createElement('div').append)return;const show=this.k>0;if(!this.el){if(!show)return;this.build();}if(show!==this.vis){this.vis=show;this.el.style.display=show?'':'none';}if(!show)return;
    const w=innerWidth,h=innerHeight;if(w!==this.w0||h!==this.h0){this.w0=w;this.h0=h;this.drawRim(w,h);this.rm=0;}if(Math.abs(this.m-(this.rm||0))>.02){this.rm=this.m;this.reticle(w,h);}
    // a quick dark wink hides the step from the eye to the lens
    this.fade.style.opacity=(1-Math.abs(this.k*2-1))**.6*(this.on?1:.9);this.rim.style.opacity=this.ret.style.opacity=this.on?1:0;
    const P=this.W.player,s=h*.9;this.px=damp(this.px,clamp((P.yaw-(this.y0??P.yaw))*-2.2,-.03,.03),9,dt||.016);this.py=damp(this.py,clamp((P.pitch-(this.p0??P.pitch))*2.2,-.03,.03),9,dt||.016);this.y0=P.yaw;this.p0=P.pitch;const k=this.kick*this.kick;
    this.rim.style.transform=`translate(${((this.px+this.sx*3)*s).toFixed(1)}px,${((this.py+this.sy*3+k*.05)*s).toFixed(1)}px) scale(${(1.08+k*.10).toFixed(3)})`;}
  // the tube seen from behind: dark, with a soft edge, the lens going dim towards its rim and a hint of coloured fringe
  drawRim(w,h){const c=this.rim;c.width=w;c.height=h;const g=c.getContext('2d'),x=w/2,y=h/2,r=h*.445;g.fillStyle='#020303';g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalCompositeOperation='source-over';
    const q=g.createRadialGradient(x,y,r*.55,x,y,r*1.004);for(const[a,b]of[[0,0],[.45,.05],[.7,.17],[.85,.4],[.94,.76],[.985,.97],[1,1]])q.addColorStop(a,`rgba(2,3,4,${b})`);g.fillStyle=q;g.beginPath();g.arc(x,y,r+1,0,7);g.fill();
    const e=g.createRadialGradient(x,y,r*.86,x,y,r*.985);e.addColorStop(0,'rgba(70,110,190,0)');e.addColorStop(.6,'rgba(60,96,170,.10)');e.addColorStop(1,'rgba(20,30,60,0)');g.fillStyle=e;g.beginPath();g.arc(x,y,r,0,7);g.fill();
    const s=g.createRadialGradient(x,y,r,x,y,r*1.09);s.addColorStop(0,'rgba(58,62,66,.55)');s.addColorStop(.16,'rgba(26,28,30,.6)');s.addColorStop(1,'rgba(2,3,3,0)');g.fillStyle=s;g.beginPath();g.arc(x,y,r*1.09,0,7);g.arc(x,y,r,0,7,true);g.fill();}
  // One mil is a metre at a kilometre. The marks grow with the magnification, so they always measure the same
  reticle(w,h){const c=this.ret,d=Math.min(2,devicePixelRatio||1);c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);const x=Math.round(w/2)+.5,y=Math.round(h/2)+.5,r=h*.47,mil=h/2/tan(this.fov())*.001,n=Math.min(10,Math.floor(r*.8/mil)),st=mil<6?5:mil<9?2:1;
    g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();const line=(a,b,c2,e,t)=>{g.lineWidth=t+1.6;g.strokeStyle='rgba(230,235,238,.13)';g.beginPath();g.moveTo(a,b);g.lineTo(c2,e);g.stroke();g.lineWidth=t;g.strokeStyle='rgba(6,8,9,.94)';g.beginPath();g.moveTo(a,b);g.lineTo(c2,e);g.stroke();};
    const end=Math.min(r*.82,(n+1)*mil),gap=Math.max(3,mil*.22);for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){line(x+u*gap,y+v*gap,x+u*end,y+v*end,1);line(x+u*end,y+v*end,x+u*r,y+v*r,h*.0052);
      for(let i=1;i<=n;i++){if(i%st)continue;const l=i%5===0?h*.0125:h*.007;line(x+u*i*mil-v*l,y+v*i*mil-u*l,x+u*i*mil+v*l,y+v*i*mil+u*l,1);if(mil>16&&i<n)line(x+u*(i+.5)*mil-v*l*.45,y+v*(i+.5)*mil-u*l*.45,x+u*(i+.5)*mil+v*l*.45,y+v*(i+.5)*mil+u*l*.45,1);}}
    g.fillStyle='rgba(6,8,9,.95)';g.beginPath();g.arc(x,y,1.3,0,7);g.fill();g.font=`600 ${Math.max(10,h*.0145)|0}px system-ui,sans-serif`;g.textBaseline='middle';for(let i=5;i<=n;i+=5){g.fillText(i,x+h*.018,y+i*mil);}g.restore();
    g.font=`500 ${Math.max(12,h*.02)|0}px system-ui,sans-serif`;g.textAlign='center';g.fillStyle='rgba(214,222,226,.62)';g.fillText(this.mag+'×',x+r*.80,y+r*.74);}
}
