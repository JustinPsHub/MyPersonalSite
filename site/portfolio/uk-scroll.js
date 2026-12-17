(() => {
  const work = document.querySelector('.uk-work-detail');
  const stadium = document.querySelector('.uk-stadium');
  const footer = document.querySelector('.uk-footnote');
  if (!work || !stadium || !footer) return;
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const active = () => root.dataset.palette === 'uk' && !motion.matches;
  const shots = [
    {element:work, target:work, seconds:2.26},
    {element:stadium, target:stadium, seconds:2.22},
    {element:footer, target:footer.querySelector('.uk-trophy-case') || footer, seconds:1.13, expandable:true}
  ];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  let frame = 0;
  let dirty = true;

  function measure(position, viewport) {
    const bottom = Math.max(0, root.scrollHeight - viewport);
    for (const shot of shots) {
      if (shot.expandable && !footer.open) { shot.span = 0; continue; }
      const top = shot.target.getBoundingClientRect().top + position;
      const start = clamp(top - viewport * .94, 0, Math.max(0, bottom - 1));
      const end = clamp(top - viewport * .42, start + 1, Math.max(start + 1, bottom));
      shot.start = start;
      shot.span = end - start;
    }
    dirty = false;
  }
  function render() {
    frame = 0;
    if (!active() || document.hidden) return;
    const position = window.scrollY;
    if (dirty) measure(position, window.innerHeight);
    for (const shot of shots) {
      const progress = shot.span ? clamp((position - shot.start) / shot.span, 0, 1) : 0;
      const value = (progress * shot.seconds).toFixed(3) + 's';
      if (value !== shot.last) {
        shot.element.style.setProperty('--uk-time', value);
        shot.last = value;
      }
    }
  }
  function queue() {
    if (active() && !frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  function refresh() { dirty = true; queue(); }
  function configure() {
    root.toggleAttribute('data-uk-scroll', active());
    if (!active() && frame) { cancelAnimationFrame(frame); frame = 0; }
    refresh();
  }
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', refresh, {passive:true});
  addEventListener('pageshow', configure);
  // The theme control dispatches a non-bubbling event on document.
  document.addEventListener('themechange', configure);
  motion.addEventListener?.('change', configure);
  footer.addEventListener('toggle', refresh);
  document.addEventListener('visibilitychange', refresh);
  document.fonts?.ready.then(refresh);
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(refresh);
    sizes.observe(document.body);
  }
  configure();
})();
