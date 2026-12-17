// ===== loading bar: shows progress and lets the page paint between heavy steps =====
let LAZY=1;
function loadEl(host){let el=host.querySelector(':scope > .ldr');if(!el){el=document.createElement('div');el.className='ldr';el.innerHTML='<div class="lb"><b>HŌMM</b><span class="lt"></span><div class="bar"><i></i></div></div>';host.appendChild(el)}return el}
function loadRun(host,steps,done){const el=loadEl(host),bar=el.querySelector('i'),lt=el.querySelector('.lt');el.classList.add('on');let i=0;const n=steps.length;bar.style.width='4%';
  const next=()=>{if(i>=n){bar.style.width='100%';setTimeout(()=>el.classList.remove('on'),220);done&&done();return}lt.textContent=steps[i][0]+'…';bar.style.width=Math.round(4+92*i/n)+'%';
    requestAnimationFrame(()=>setTimeout(()=>{try{steps[i][1]()}catch(e){console.error(e)}i++;next()},30))};next()}
let BUSYT=0;function busy(fn){const st=$('st3');if(!st){fn();return}const el=loadEl(st);el.classList.add('on','mini');el.querySelector('.lt').textContent='Updating your home…';el.querySelector('i').style.width='60%';clearTimeout(BUSYT);
  requestAnimationFrame(()=>setTimeout(()=>{try{fn()}finally{el.querySelector('i').style.width='100%';BUSYT=setTimeout(()=>el.classList.remove('on','mini'),160)}},20))}
let THN=0;function thBar(){const b=$('thbar');if(!b)return;if(!TQ.length){b.classList.add('done');b.firstChild.style.width='100%';THN=0;return}b.classList.remove('done');b.firstChild.style.width=Math.round(100*(1-TQ.length/Math.max(1,THN)))+'%'}
