(() => {
 const body=document.querySelector('.linked-edition'), gallery=body?.querySelector('.gallery-world');
 if(!gallery)return;
 const rows=[...gallery.querySelectorAll('.study-index li')], ask=gallery.querySelector('.ask-relay'), close=body.querySelector('.portfolio-exit');
 if(!ask||!close||!rows.length)return;
 const media=matchMedia('(min-width:960px)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
 const active=()=>media.matches&&!reduced.matches;
 const clamp=(n,limit=1)=>Math.max(0,Math.min(limit,n));
 let frame=0;
 function render(){
  frame=0;
  if(!active()||document.hidden)return;
  const h=window.innerHeight,g=gallery.getBoundingClientRect();
  const boxes=rows.map(r=>r.getBoundingClientRect());
  const positions=boxes.map(r=>clamp((h*.92-r.top)/(h*.44)));
  const plate=boxes.reduce((selected,r,i)=>r.top<h*.53?i:selected,0);
  const relay=clamp((h*.93-ask.getBoundingClientRect().top)/(h*.65));
  const closing=clamp((h-close.getBoundingClientRect().top)/(h*.46));
  gallery.style.setProperty('--gallery-sweep',clamp(h*.62-g.top,g.height).toFixed(1)+'px');
  rows.forEach((r,i)=>{r.style.setProperty('--row-signal',positions[i].toFixed(3));r.toggleAttribute('data-scroll-plate',i===plate)});
  ask.style.setProperty('--ask-signal',relay.toFixed(3));
  close.style.setProperty('--exit-signal',closing.toFixed(3));
 }
 function queue(){if(active()&&!document.hidden&&!frame)frame=requestAnimationFrame(render)}
 function configure(){body.toggleAttribute('data-desktop-flow',active());if(!active()&&frame){cancelAnimationFrame(frame);frame=0}queue()}
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',queue,{passive:true});
 addEventListener('pageshow',queue);
 document.addEventListener('visibilitychange',queue);
 media.addEventListener?.('change',configure);
 reduced.addEventListener?.('change',configure);
 document.fonts?.ready.then(queue);
 configure();
})();
