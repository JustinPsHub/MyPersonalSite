(() => {
 const body=document.querySelector('.linked-edition'), gallery=body?.querySelector('.gallery-world');
 if(!gallery)return;
 const rows=[...gallery.querySelectorAll('.study-index li')], ask=gallery.querySelector('.ask-relay'), close=body.querySelector('.portfolio-exit');
 if(!ask||!close||!rows.length)return;
 const joins=[...gallery.querySelectorAll('.folio-seam')];
 const media=matchMedia('(min-width:960px)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
 const active=()=>media.matches&&!reduced.matches;
 const clamp=(n,limit=1)=>Math.max(0,Math.min(limit,n));
 let frame=0;
 function render(){
  frame=0;
  if(!active()||document.hidden)return;
  const h=window.innerHeight,y=window.scrollY,g=gallery.getBoundingClientRect();
  const last=Math.max(0,document.documentElement.scrollHeight-h);
  // Fit each reveal into the scroll range this viewport can actually reach.
  // Above-the-fold cards should still start quiet; the last scene must finish at the bottom.
  function progress(top,entry,travel){
   if(!last)return 1;
   const distance=h*travel;
   const start=clamp(top+y-h*entry,Math.max(0,last-Math.min(last,distance)*.24));
   const end=Math.min(last,start+distance);
   return clamp((y-start)/Math.max(.001,end-start));
  }
  const boxes=rows.map(r=>r.getBoundingClientRect());
  const positions=boxes.map(r=>progress(r.top,.92,.44));
  const plate=boxes.reduce((selected,r,i)=>r.top<h*.53?i:selected,0);
  const relay=progress(ask.getBoundingClientRect().top,.93,.65);
  const closing=progress(close.getBoundingClientRect().top,1,.46);
  const copper=document.documentElement.dataset?.palette!=='uk';
  const joinSignals=copper?joins.map(join=>progress(join.getBoundingClientRect().top,.90,.52)):[];
  gallery.style.setProperty('--gallery-sweep',clamp(h*.62-g.top,g.height).toFixed(1)+'px');
  rows.forEach((r,i)=>{r.style.setProperty('--row-signal',positions[i].toFixed(3));r.toggleAttribute('data-scroll-plate',i===plate)});
  ask.style.setProperty('--ask-signal',relay.toFixed(3));
  close.style.setProperty('--exit-signal',closing.toFixed(3));
  // The base folio uses native view timelines where available. Copper's three
  // joins share the reachable desktop scroll range, including on tall displays.
  joinSignals.forEach((t,i)=>{
   const style=joins[i].style;
   style.setProperty('--copper-join',t.toFixed(3));
   style.setProperty('--copper-glint',Math.min(1,t*6,(1-t)*6).toFixed(3));
  });
 }
 function queue(){if(active()&&!document.hidden&&!frame)frame=requestAnimationFrame(render)}
 function configure(){body.toggleAttribute('data-desktop-flow',active());if(!active()&&frame){cancelAnimationFrame(frame);frame=0}queue()}
 addEventListener('scroll',queue,{passive:true});
 addEventListener('resize',queue,{passive:true});
 addEventListener('pageshow',queue);
 document.addEventListener('visibilitychange',queue);
 document.addEventListener('themechange',queue);
 if ('ResizeObserver' in window) new ResizeObserver(queue).observe(gallery);
 media.addEventListener?.('change',configure);
 reduced.addEventListener?.('change',configure);
 document.fonts?.ready.then(queue);
 configure();
})();
