(() => {
  const bridge = document.querySelector('[data-folio-crossing]');
  const hero = document.querySelector('.opening-gallery');
  const gate = document.querySelector('.folio-seam-open');
  if (!bridge || !hero || !gate) return;
  const main = bridge.parentElement;
  const paths = bridge.querySelectorAll('path');
  const port = bridge.querySelector('.crossing-port');
  const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
  const ease = x => x * x * (3 - 2 * x);
  let frame = 0, geometry, previous;

  function measure() {
    const a = hero.getBoundingClientRect(), b = gate.getBoundingClientRect(), m = main.getBoundingClientRect();
    const scroll = window.scrollY;
    const x0 = Math.round(a.left + .53 * a.width - m.left);
    const x1 = Math.round(b.left + .50 * b.width - m.left);
    const y0 = Math.round(a.bottom - m.top - 1);
    const y1 = Math.round(b.top + b.height * 9 / 34 - m.top);
    if (y1 - y0 < 14 || !m.width) return;
    const gap = y1 - y0;
    const hinge = Math.round(y0 + gap * .62);
    const bend = Math.min(22, Math.round(gap * .15), Math.round(Math.abs(x0-x1) / 2));
    const dir = Math.sign(x1-x0);
    const path = bend < 3 ? `M${x0} ${y0}L${x1} ${y1}` :
      `M${x0} ${y0}V${hinge-bend}Q${x0} ${hinge} ${x0+dir*bend} ${hinge}H${x1-dir*bend}Q${x1} ${hinge} ${x1} ${hinge+bend}V${y1}`;
    for (const part of paths) part.setAttribute('d', path);
    port.setAttribute('cx', x0);
    port.setAttribute('cy', y0 + 1);
    bridge.style.setProperty('--crossing-height', (y1 + 5) + 'px');
    const h = window.innerHeight;
    const passes = clamp(h * .34, 136, 300);
    const sculptureEnd = a.bottom + scroll - h * .56;
    const start = clamp(sculptureEnd - passes * .46, 12, Math.max(12, b.top + scroll - passes));
    previous = undefined;
    return {start, passes};
  }
  function render() {
    frame = 0;
    if (still.matches || document.hidden) return;
    if (!geometry) geometry = measure();
    bridge.toggleAttribute('data-ready', Boolean(geometry));
    if (!geometry) return;
    const t = clamp((window.scrollY - geometry.start) / geometry.passes, 0, 1);
    if (t === previous) return;
    previous = t;
    bridge.style.setProperty('--crossing', ease(t).toFixed(4));
    bridge.style.setProperty('--crossing-head', (Math.sin(t * Math.PI) * .98).toFixed(3));
    bridge.style.setProperty('--crossing-port', clamp(t * 5, 0, .94).toFixed(3));
    gate.toggleAttribute('data-conducting', t > .92);
  }
  function queue(){if (!still.matches && !document.hidden && !frame) frame = requestAnimationFrame(render)}
  function recalc(){geometry = undefined; queue()}
  function configure(){
    if (still.matches){
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      bridge.removeAttribute('data-ready');
      gate.removeAttribute('data-conducting');
    } else recalc();
  }
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', recalc, {passive:true});
  addEventListener('pageshow', recalc);
  document.addEventListener('visibilitychange', recalc);
  document.fonts?.ready.then(recalc);
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(recalc);
    sizes.observe(hero);
    sizes.observe(hero.closest('section') || hero);
  }
  still.addEventListener?.('change',configure);
  configure();
})();
