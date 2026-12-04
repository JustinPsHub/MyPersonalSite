(() => {
  const figure = document.querySelector('[data-copper-signal]');
  const origin = document.querySelector('[data-copper-origin] img');
  if (!figure) return;
  const plate = figure.querySelector('.signal-plate');
  const group = figure.querySelector('[data-ribs]');
  const paths = [...group.querySelectorAll('path')];
  const nodes = figure.querySelector('.signal-nodes');
  const pulse = figure.querySelector('[data-signal-pulse]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 740px)');
  const routes = paths.map(path => path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number));
  const originals = paths.map(path => path.getAttribute('d'));
  const lower = (p, min, max) => Math.min(max, Math.max(min, p));
  const smooth = p => p * p * (3 - 2 * p);
  let request = 0;
  let last = -1;

  // Every rib has four cubic segments, just like each final route.
  function rib(index) {
    const x = 91 + index * 38;
    const y = 241 - index * 11;
    return [
      x, y,
      x, y - 48, x + 9, y - 83, x + 34, y - 116,
      x + 54, y - 148, x + 125, y - 148, x + 150, y - 116,
      x + 178, y - 84, x + 184, y - 49, x + 184, y,
      x + 184, y + 4, x + 185, y + 6, x + 186, y + 8
    ];
  }
  const ribs = paths.map((_, i) => rib(i));
  function draw(coords) {
    const n = coords.map(value => Math.round(value * 10) / 10);
    return 'M' + n.slice(0, 2).join(' ') + [2, 8, 14, 20].map(i => 'C' + n.slice(i, i + 6).join(' ')).join('');
  }
  function still() {
    last = -1;
    paths.forEach((path, i) => path.setAttribute('d', originals[i]));
    nodes.removeAttribute('opacity');
    pulse.style.removeProperty('opacity');
    if (origin) origin.style.removeProperty('transform');
    figure.dataset.signalStage = 'still';
  }
  function render() {
    request = 0;
    if (motion.matches) {
      if (figure.dataset.signalStage !== 'still') still();
      return;
    }
    const frame = plate.getBoundingClientRect();
    const h = window.innerHeight;
    // A short, ordinary scroll into view. No pinning, takeover or autoplay.
    const travel = phone.matches ? lower(h * .22, 126, 174) : lower(h * .29, 185, 263);
    const position = lower((h * (phone.matches ? .86 : .80) - frame.top) / travel, 0, 1);
    if (position === last) return;
    last = position;
    paths.forEach((path, i) => {
      const t = smooth(lower((position - i * .023) / .77, 0, 1));
      path.setAttribute('d', t === 1 ? originals[i] : draw(ribs[i].map((v, j) => v + (routes[i][j] - v) * t)));
    });
    nodes.setAttribute('opacity', String(smooth(lower((position - .5) / .4, 0, 1))));
    const race = lower((position - .69) / .31, 0, 1);
    pulse.style.opacity = race > 0 && race < 1 ? String(Math.sin(race * Math.PI)) : '0';
    if (race > 0 && race < 1 && paths[1].getTotalLength) {
      const point = paths[1].getPointAtLength(paths[1].getTotalLength() * race);
      pulse.setAttribute('cx', String(point.x));
      pulse.setAttribute('cy', String(point.y));
    }
    if (origin) {
      const past = position;
      origin.style.transform = 'translateY(' + Math.round(past * 8) + 'px) scale(' + (1 + past * .015).toFixed(3) + ')';
    }
    figure.dataset.signalStage = position === 1 ? 'network' : position === 0 ? 'ribs' : 'unfolding';
  }
  function queue() {
    if (motion.matches) {
      if (request) cancelAnimationFrame(request);
      request = 0;
      if (figure.dataset.signalStage !== 'still') still();
      return;
    }
    if (!request) request = requestAnimationFrame(render);
  }
  addEventListener('scroll', queue, {passive: true});
  addEventListener('resize', queue, {passive: true});
  motion.addEventListener('change', queue);
  phone.addEventListener('change', queue);
  queue();
})();
