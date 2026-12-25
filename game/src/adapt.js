// Automatic picture quality. Watches how long frames take and picks a step of the ladder: 0 is the full picture, higher is lighter.
// A slow picture drops within a second or two, by as many steps as it needs. It climbs back one step at a
// time after a calm stretch; a step that turned out too heavy is left alone for minutes, so it settles. If lighter pictures do not help (the phone is
// saving power at 30 a second, or the processor is the slow part), it goes back to the good picture and leaves it alone.
export const LADDER=[{s:1,fx:0},{s:.88,fx:1},{s:.77,fx:2},{s:.67,fx:2},{s:.58,fx:3},{s:.5,fx:3}];
export class Adapt{
  constructor(set){this.set=set;this.reset();}
  reset(){this.l=0;this.t=0;this.b=[];this.sum=0;this.skip=1200;this.calm=0;this.wait=6000;this.ban=120000;this.climbed=-1e9;this.from=null;this.lock=0;this.min=0;this.until=0;}
  to(l){this.l=l;this.skip=350;this.b.length=0;this.sum=0;this.calm=0;this.set(LADDER[l],l);}
  frame(ms){
    this.t+=ms;if(ms>400)return;if(this.skip>0){this.skip-=ms;return;}this.b.push(ms);this.sum+=ms;if(this.sum<700||this.b.length<8)return;
    const b=this.b.sort((a,c)=>a-c),m=b[b.length*.6|0];this.b=[];this.sum=0;this.m=m;const slow=m>20.5,top=LADDER.length-1;
if(this.lock){if(m<this.lock*1.35)return;this.lock=0;} // settled on purpose; only a much slower picture reopens the question
    const no=this.from&&m>this.from.m*.92;
    if(no&&slow&&(this.l===top||this.from.n>=2)){this.lock=Math.max(m,this.from.m);const l=this.from.l;this.from=null;return this.to(l);} // lighter did not help
    if(slow){this.calm=0;
      if(this.t-this.climbed<6000){this.climbed=-1e9;this.min=this.l+1;this.until=this.t+this.ban;this.ban*=3;return this.to(this.l+1);} // that climb was one too many
      if(this.l===top)return;
      const need=LADDER[this.l].s*Math.sqrt(16/m);let l=this.l+1;while(l<top&&l<this.l+3&&LADDER[l].s>need)l++;
      this.from=no?{...this.from,n:this.from.n+1}:{m,l:this.l,n:1};return this.to(l);}
    this.from=null;if(this.l&&m<17.6){this.calm+=700;if(this.calm>=this.wait&&(this.l>this.min||this.t>this.until)){this.climbed=this.t;this.to(this.l-1);}}else this.calm=0;}
}

// The same for a PC, where the browser can say how long the graphics card worked (gpu, in ms, 0 when it cannot) and the canvas keeps its size.
// Nothing changes while the frames come in time. When they are late and the card is the reason, the resolution goes down just far enough, in
// one move of at most a fifth; only at the bottom of the scale do effects go. It comes back in small steps, and only when the measured
// time says that the finer picture will fit as well. The gap between the two limits is what keeps it from swinging to and fro.
export const FX_TOP=4;
const LATE=18,AIM=12.8,BACK=13.4,LOW=.64,STEP=.04,q2=s=>Math.round(s*25)/25,part=(a,k)=>a.sort((x,y)=>x-y)[Math.min(a.length-1,a.length*k|0)];
export class Scaler{
  constructor(set){this.set=set;this.low=LOW;this.fxTop=FX_TOP;this.reset();} // low: the least it may go down to. fxTop 0: only the resolution may change
  reset(){this.s=1;this.fx=0;this.t=0;this.skip=1500;this.calm=0;this.gain=[1.2,1.2,1.2,1.4];this.ban=10000;this.hold=20000;this.until=0;this.up=-1e9;this.lock=0;this.from=null;this.clear();}
  clear(){this.a=[];this.c=[];this.g=[];this.sum=0;}
  to(s,fx){this.s=q2(Math.min(1,Math.max(this.low,s)));this.fx=fx;this.calm=0;this.skip=500;this.clear();this.set({s:this.s,fx});}
  frame(ms,cpu=0,gpu=0){
    this.t+=ms;if(ms>250){this.clear();return;}if(this.skip>0){this.skip-=ms;return;}
    this.a.push(ms);this.c.push(cpu);if(gpu>0)this.g.push(gpu);this.sum+=ms;if(this.sum<1000||this.a.length<12)return;
    const F=part(this.a,.8),M=part(this.a,.5),C=part(this.c,.5),G=this.g.length>=6?part(this.g,.6):0,span=this.sum;this.clear();this.m=F;this.G=G;
    const card=G?G>11&&G>C:C<M*.7,slow=F>LATE&&card,load=G||F; // late because of the card, not the game's own work
    if(this.lock){if(load<this.lock*1.3&&this.t<this.until)return;this.lock=0;}
    const f=this.from;if(f){this.from=null;if(f.fx!==undefined)this.gain[f.fx]=Math.min(2,Math.max(1.02,f.load/load)); // what leaving out that effect was worth
      else if(slow&&load>f.load*.95&&f.n>=2){this.lock=load;this.until=this.t+(this.hold=Math.min(600000,this.hold*3));return this.to(f.s,this.fx);}} // fewer pixels do not help: the good picture is as fast
    if(slow){
      if(this.t-this.up<(G?6000:40000)){this.until=this.t+this.ban;this.ban=Math.min(600000,this.ban*3);} // the last step up was one too many
      this.up=-1e9;if(this.s>this.low+.01){const s=G?this.s*Math.sqrt(AIM/G):this.s-.08;this.from={s:f&&f.fx===undefined?f.s:this.s,load:f&&f.fx===undefined?f.load:load,n:f&&f.fx===undefined?f.n+1:1};return this.to(Math.max(this.s-.2,Math.min(this.s-STEP,s)),this.fx);}
      if(this.fx<this.fxTop){this.from={fx:this.fx,load};return this.to(this.s,this.fx+1);}return;}
    if(F>LATE){this.calm=0;return;}
    if(this.s>=1&&!this.fx)return;this.calm+=span;if(this.t<this.until)return;
    if(this.s<1){const n=Math.min(1,q2(this.s+STEP));if(G?G*(n/this.s)**2<BACK&&this.calm>=3000:this.calm>=10000){this.up=this.t;this.to(n,this.fx);}}
    else if(G?G*this.gain[this.fx-1]<BACK&&this.calm>=6000:this.calm>=20000){this.up=this.t;this.to(this.s,this.fx-1);}}
}
