// Talking with the people of the town: E says hello and opens a few things to say, picked with the number keys. Everybody
// has a temper of their own, remembers what they have been asked, can show the way, lend a hand, or come along for a while.
// They also speak up by themselves about what goes on around them.
const pick=a=>a[Math.random()*a.length|0],{hypot,sin,cos,atan2,round}=Math;
const KIND=['cheerful','grumpy','nervous','gossip','dreamer','joker'];
const HOW={
 cheerful:['Best day I have had all week, and it is not even lunch.','Can not complain. Well, I could, but who would listen?','Sun is out, coffee is hot. I am doing great.','Better now that somebody asked!'],
 grumpy:['I was fine until people started asking.','My knee hurts, so it will rain.','Same as yesterday. And the day before.','Ask me after I have eaten.'],
 nervous:['Fine! Why? Did somebody say something?','I did not sleep. Something was scratching at the window.','I am okay. I keep looking over my shoulder, that is all.','Fine, as long as we stay in the sun.'],
 gossip:['Me? Fine. But have you seen the state of that lawn on the corner?','Wonderful. You would not believe what I heard at the diner.','Good, good. Did you know the hardware store lost another ladder?','Busy! Everybody tells me everything.'],
 dreamer:['I was just looking at the clouds. One of them was a tractor.','I think I would like to live by the lake one day.','Light like this makes me want to paint.','I forgot where I was going. It is a good feeling.'],
 joker:['I am on a seafood diet. I see food and I eat it.','Living the dream. Not mine, but somebody\'s.','Like a scarecrow: outstanding in my field.','On a scale from one to ten? Tuesday.']};
const ODD={
 cheerful:['Odd? The bakery ran out of rolls by nine. That is odd enough for me.','Some kids say a door made of light stands in the woods. Kids!'],
 grumpy:['You are asking strangers questions. That is strange.','Lights in the trees, at night. I keep my curtains shut.'],
 nervous:['There is a shape by the lagoon. Tall. It does not blink.','If you see violet light, do not walk into it. Please.','My dog will not go near the maple any more.'],
 gossip:['They say someone walked into the woods and came out by the church a week later.','The officer found claw marks on a car. On the roof!','I heard the library has a book that nobody returns, because nobody can.'],
 dreamer:['Sometimes the street looks like a copy of itself. Do you ever get that?','I dreamt of a town like this one, only dark. I knew all the houses.'],
 joker:['My neighbor mowed the lawn twice. Call somebody.','A big spider asked me for directions. I said web, dot, com.']};
const JOKE=['Why did the scarecrow get a prize? He was outstanding in his field.','I used to hate facial hair, but then it grew on me.','What do you call a fish with no eyes? Fsh.','I told my car a joke. It broke down.','Why do seagulls fly over the sea? Over the bay they would be bagels.','I would tell you a joke about the roof, but it is over your head.','Parallel lines have so much in common. Shame they never meet.','My axe and I broke up. We just could not cut it.'];
const LIFE={
 cheerful:['I help out at the bakery. I am mostly there for the smell.','I coach the kids on Saturdays. We have never won. We have never cared.'],
 grumpy:['Thirty years at the sawmill. Then they closed it. Next question.','I fix things. People break them. It is steady work.'],
 nervous:['I do the books for the hardware store. Numbers stay where you put them.','I moved here because it was quiet. It is too quiet.'],
 gossip:['I cut hair. Nobody lies in a barber\'s chair.','I carry the mail. I do not read it. Much.'],
 dreamer:['I write songs. I have finished one so far.','I take pictures of doors. Every house has a different one.'],
 joker:['I am a retired astronaut. Never went up. Very relaxed career.','I test sofas. Professionally. By which I mean I nap.']};
const YES=['Sure, lead the way.','All right, but not too fast.','I have nothing better to do.','Okay. Where to?'],NO={grumpy:'No. I have a home to go to.',nervous:'With you? Alone? I would rather not.'},STAY=['I will stay here, then.','Good, my feet hurt.','See you around.'],
 GAVE=['Here, take this.','I was going to throw it out anyway. Take it.','You look like you need it more than I do.'],BROKE=['Sorry, my pockets are empty.','I gave you something already.','Not today.'],BYE=['Take care.','See you around.','Mind how you go.','Bye now.'],HELLO2=['You again. Hello!','Back already?','Hello again.'];
const SEE={gun:['Is that thing loaded?','Easy. Put that away, please.','You do not need that around here.'],fire:['Fire! Something is burning!','Do you smell smoke?','Somebody call the fire department!'],creature:['What is that thing?!','That is not a dog. That is not a dog!','Get inside! Get inside!'],crash:['Who taught you to drive?','My insurance does not cover this street any more.'],tree:['Timber!','That tree was older than me.'],axe:['Off to the woods?','Mind your toes with that.'],rain:['I should have brought an umbrella.','Good for the garden, at least.'],snow:['It is snowing! Look at that.','Careful, it is slippery.'],night:['It is late to be out.','I do not like walking home in the dark.'],torch:['Would you mind? Right in my eyes.'],hurt:['You are bleeding. Are you all right?','You should sit down. You look awful.']};
const CHAT=[['Did you see the game?','I fell asleep in the second half.'],['They are putting up new lamps on Main Street.','About time.'],['How is your mother?','Winning at cards, as always.'],['I still have your ladder.','I know. I can see it from my kitchen.'],['It is going to rain.','You say that every day.'],['Coffee later?','Only if you are paying.'],['Somebody chopped down a tree last night.','Just one?'],['My car makes a funny noise.','Your car is a funny noise.'],['Heard something in the woods again.','Deer.','Deer do not whisper.']];
export class Talk{
  constructor(W){this.W=W;this.t=2;this.n=0;this.cool={};const root=W.ui?.root;if(!root?.nodeType)return;const e=this.el=document.createElement('div');e.className='chats';e.hidden=true;(W.ui.$.hud||root).append(e);}
  mood(q){return q.mood||(q.mood=KIND[(q.id*7+(q.L.who||0))%KIND.length]);}
  tell(q,t,ms){const W=this.W;W.ui?.subtitle?.(t,ms||1700+t.length*48);W.log.push(['say',t]);q.anim.talk=1;q.greet=Math.max(q.greet||0,1.2+t.length*.04);W.people.voice(q,'voice_hello',.7);}
  hello(q){const W=this.W;if(q.rag||q.hp<=0)return;if(q.fear>0||W.story?.on||q.net){W.people.greet(q.parts[1]||q.ent(1));return;}if(q.job){W.shops.hello(q);return;}W.people.greet(q.ent(1));const F=W.favors,g=F?.greet(q);if(g){this.tell(q,g,2600+g.length*40);if(F.shuns(q)){this.close();return;}}else if(!q.read&&(q.read=W.paper?.gossip())){this.tell(q,q.read,3200+q.read.length*45);}else if(q.met){const t=pick(HELLO2);this.tell(q,t);}q.met=1;this.open(q);}
  opts(q){if(q.job)return this.W.shops.opts(q);const L=[...(this.W.favors?.opts(q)||[]),['How are you?','how'],['Seen anything strange lately?','odd'],['What do you do here?','life'],['Tell me a joke','joke'],['How do I get to...','way'],['Can you spare anything?','give'],[q.tail?'Stay here':'Come with me','come'],['Goodbye','bye']];return L;}
  ways(){const P=this.W.player.p,L=[];for(const[n,f]of this.W.console?.places?.()||[]){if(/ (st|rd|ave|ln|dr|ct|loop|way|track|trail|lane|road)$|^(spawn|home)$/.test(n))continue;const a=f();L.push([n,hypot(a[0]-P.x,a[1]-P.z),a]);}const o=[],seen=new Set();for(const l of L.sort((a,b)=>a[1]-b[1])){const k=l[0].replace(/ ?\d+$/,'');if(l[1]<25||seen.has(k))continue;seen.add(k);o.push(l);if(o.length===7)break;}return o;}
  open(q){this.q=q;this.list=this.opts(q);this.draw();}
  draw(){const e=this.el;if(!e)return;e.replaceChildren(...this.list.map(([t],i)=>{const d=document.createElement('div'),b=document.createElement('b');b.textContent=i+1;d.append(b,t);return d;}));e.hidden=false;}
  close(){this.q=null;if(this.el)this.el.hidden=true;}
  key(e){if(!this.q)return false;const m=/^Digit([1-9])$/.exec(e.code);if(!m)return false;const o=this.list[m[1]-1];if(o&&!e.repeat)this.say(o);return true;}
  say(o){const q=this.q,W=this.W,m=this.mood(q),k=o[1],once=(key,a)=>{const u=q.said||(q.said={}),l=a.filter(x=>!(u[key]||[]).includes(x)),t=pick(l.length?l:a);(u[key]=l.length?u[key]||[]:[]).push(t);return t;};W.sfx.play('ui_tick');if(W.favors?.say(q,k)||W.shops?.say(q,k,o[2]))return;
    if(typeof k==='number'){const P=q,dx=o[2][0]-P.x,dz=o[2][1]-P.z,d=round(hypot(dx,dz)/10)*10,c=['north','northeast','east','southeast','south','southwest','west','northwest'][round((atan2(dx,-dz)/Math.PI*4+8))%8];W.map.mark={x:o[2][0],z:o[2][1]};this.tell(q,`${o[0].replace(/^./,c=>c.toUpperCase())}? Go ${c}, about ${d} meters. I will mark it on your map.`,4200);this.open(q);return;}
    if(k==='how')this.tell(q,once(k,HOW[m]));else if(k==='odd')this.tell(q,once(k,ODD[m]),4200);else if(k==='life')this.tell(q,once(k,LIFE[m]),4200);else if(k==='joke')this.tell(q,m==='grumpy'&&!q.gr?(q.gr=1,'Do I look like I tell jokes?'):once(k,JOKE),4400);
    else if(k==='way'){const w=this.ways();if(!w.length){this.tell(q,'I would not know. Sorry.');return;}this.list=[...w.map(([n,d,a])=>[n.replace(/^./,c=>c.toUpperCase()),1,a]),['Never mind','back']];this.tell(q,'Where do you want to go?');this.draw();return;}
    else if(k==='back'){this.open(q);return;}
    else if(k==='give'){if(q.gave||!W.favors?.loved&&Math.random()<(m==='grumpy'?.8:.35)){this.tell(q,q.gave?BROKE[1]:pick([BROKE[0],BROKE[2]]));q.gave=1;}else{q.gave=1;this.tell(q,pick(GAVE));W.store.give(pick(['matches','apple','battery','bandage','coins','cards','lighter','soda','tape','cloth']),[q.x,q.y+1,q.z]);}}
    else if(k==='come'){if(q.tail){q.tail=0;q.state=q.still?'stand':'walk';this.tell(q,pick(STAY));}else if(NO[m]&&!q.gave&&!W.favors?.loved&&Math.random()<.7)this.tell(q,NO[m]);else{q.tail=1;q.leave?.();q.state='tail';this.tell(q,pick(YES));this.close();return;}this.open(q);}
    else if(k==='bye'){this.tell(q,pick(BYE));this.close();}}
  // what they say by themselves; key: how often one kind of remark may come
  remark(kind,gap=14){const W=this.W;if((this.cool[kind]||0)>W.t)return;let b=null,bd=11;for(const q of W.people.list){if(q.me||q.net||q.rag||q.hp<=0||q.state==='chat')continue;const d=W.people.dist(q);if(d<bd){bd=d;b=q;}}if(!b)return;this.cool[kind]=W.t+gap;this.tell(b,pick(SEE[kind]));}
  update(dt){const W=this.W,q=this.q,P=W.player.p;if(q){if(q.gone||q.rag||q.hp<=0||q.fear>0||W.drive||hypot(q.x-P.x,q.z-P.z)>4.2)this.close();else if(q.state!=='sit'){q.greet=Math.max(q.greet||0,.4);if(q.state!=='tail'){q.state='greet';q.face=atan2(-(P.x-q.x),-(P.z-q.z));}}}
    if((this.t-=dt)>0||!W.people||W.realm?.on)return;this.t=.8;if(W.story?.on)return;const id=W.item?.id,near=W.creatures?.list.some(c=>!c.dead&&!c.sub&&!c.K.animal&&c.dn<30);
    if(near)this.remark('creature',7);if(W.fuel?.fires.some(f=>f.gen!==9&&hypot(f.p?.x-P.x,f.p?.z-P.z)<25))this.remark('fire',20);if(this.last!==W.log.length){for(const l of W.log.slice(-12)){if(l[0]==='fell')this.remark('tree',20);if(l[0]==='carhit')this.remark('crash',25);}this.last=W.log.length;}
    if(W.player.hp<.5)this.remark('hurt',30);if(id&&!W.drive){if(id==='axe')this.remark('axe',90);else if(!/hammer|crowbar|flashlight|hands/.test(id))this.remark('gun',45);}
    if(W.weather==='rain')this.remark('rain',120);if(W.weather==='snow')this.remark('snow',120);if(/night|dusk/.test(W.time))this.remark(W.torch?'torch':'night',100);
    if(!this.ch&&(this.cool.chat||0)<W.t)for(const a of W.people.list)if(a.state==='chat'&&a.mate&&W.people.dist(a)<9){this.ch={a,b:a.mate,l:W.paper?.chat()||pick(CHAT),i:0,t:0};this.cool.chat=W.t+22;break;}
    const c=this.ch;if(c&&(c.t-=.8)<=0){const s=c.i%2?c.b:c.a;if(c.i>=c.l.length||s.gone||s.state!=='chat')this.ch=null;else{const t=c.l[c.i++];W.ui.subtitle?.(t,2400);W.log.push(['say',t]);W.people.voice(s,'voice_hello',.45);c.t=2.6;}}}
}
