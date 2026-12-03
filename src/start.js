// Hold the button, five lights come on, they go out, let go. Measures the reaction time.
export function initStart({onGo,atGrid,audio}){
  const btn=document.querySelector('#hold'),rig=document.querySelector('#rig'),cols=[...rig.querySelectorAll('div')],msg=document.querySelector('#rmsg'),toast=document.querySelector('#toast');
  let state='idle',timers=[],tOut=0,best=null;try{best=+localStorage.getItem('vh-react')||null}catch{}
  if(best)msg.textContent=`Your best: ${best} ms`;
  const clear=()=>{timers.forEach(clearTimeout);timers=[]},lit=n=>cols.forEach((c,i)=>c.classList.toggle('on',i<n));
  const beep=f=>{const a=audio();if(!a.on||!a.c)return;const o=a.c.createOscillator(),g=a.c.createGain();o.frequency.value=f;g.gain.value=.06;o.connect(g).connect(a.c.destination);o.start();o.stop(a.c.currentTime+.12)};
  const reset=()=>{clear();lit(0);state='idle';btn.classList.remove('down');rig.classList.remove('live');btn.textContent='Hold for lights out'};
  function down(){if(state!=='idle'||!atGrid())return;state='arming';btn.classList.add('down');rig.classList.add('live');btn.textContent='Keep holding';msg.textContent='Let go when the lights go out.';
    for(let i=1;i<=5;i++)timers.push(setTimeout(()=>{lit(i);beep(520);if(i===5){state='armed';timers.push(setTimeout(()=>requestAnimationFrame(n=>{lit(0);tOut=performance.now();state='out';btn.textContent='Go'}),500+Math.random()*2000))}},i*620))}
  function up(now){
    if(state==='idle')return;
    if(state==='out'){const ms=Math.max(1,Math.round(now-tOut));reset();beep(880);let t=`${ms} ms`;
      if(ms<80){msg.textContent=`${ms} ms looks like a guess. Try again.`;return}
      const was=best;if(!best||ms<best){best=ms;try{localStorage.setItem('vh-react',ms)}catch{}}
      const note=ms<200?'Quicker than most racing drivers.':ms<260?'Racing-driver territory, around 200 ms.':ms<350?'A clean start.':'The car behind just passed you.';
      msg.textContent=`${t}. ${note}`;toast.innerHTML='';const b=document.createElement('b'),s=document.createElement('span');b.textContent=t;s.textContent=was&&ms<was?`New best. Before: ${was} ms`:note;toast.append(b,s);toast.classList.add('on');setTimeout(()=>toast.classList.remove('on'),4200);onGo(ms)}
    else{reset();rig.classList.add('jump');msg.textContent='Jump start. You let go before the lights went out.';setTimeout(()=>rig.classList.remove('jump'),900)}
  }
  btn.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();try{btn.setPointerCapture(e.pointerId)}catch{}down()});
  btn.addEventListener('pointerup',()=>up(performance.now()));btn.addEventListener('pointercancel',reset);btn.addEventListener('contextmenu',e=>e.preventDefault());
  btn.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')){e.preventDefault();if(!e.repeat)down()}});
  btn.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();up(performance.now())}});
  btn.addEventListener('blur',()=>{if(state!=='idle'&&state!=='out')reset()});
}
