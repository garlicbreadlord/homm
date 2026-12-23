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
