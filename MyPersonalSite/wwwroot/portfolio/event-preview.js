(() => {
  const board = document.querySelector('[data-event-flow]');
  if (!board || !window.matchMedia) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const clamp = n => Math.min(1, Math.max(0, n));
  const routes = ['deliver', 'reject'].map(key => {
    const track = board.querySelector('[data-event-track="'+key+'"]');
    return {
      track, travel: board.querySelector('[data-event-travel="'+key+'"]') || track,
      packet: board.querySelector('[data-event-packet="'+key+'"]'),
      arrival: board.querySelector('[data-event-arrival="'+key+'"]')
    };
  });
  if (routes.some(r => !r.travel?.getPointAtLength)) return;

  let frame = 0, previous = -1, viewport, width;
  function draw(route, value, split = 0) {
    const {travel, track, packet, arrival} = route;
    const length = route.length ??= travel.getTotalLength();
    const point = travel.getPointAtLength(length * value);
    const drawn = clamp((value - split) / (1 - split));
    track.style.strokeDashoffset = (100 - 100 * drawn).toFixed(2);
    packet.setAttribute('transform','translate('+point.x.toFixed(2)+' '+point.y.toFixed(2)+')');
    packet.style.opacity = Math.min(clamp(value * 15), clamp((1 - value) * 12)).toFixed(3);
    arrival.style.opacity = clamp((value - .91) * 12).toFixed(3);
  }
  function render() {
    frame = 0;
    if (reduced.matches) {
      previous = -1;
      delete board.dataset.eventReveal;
      return;
    }
    // A stable height keeps the scene from jumping as phone browser bars hide.
    if (width !== innerWidth) {width = innerWidth; viewport = innerHeight;}
    const top = board.getBoundingClientRect().top;
    const start = top + scrollY - viewport * .86;
    const final = root.scrollHeight - root.clientHeight;
    const travel = Math.max(1, Math.min(viewport * .54, final - start));
    const progress = clamp((scrollY - start) / travel);
    if (progress === previous) return;
    previous = progress;
    const forward = clamp((progress - .03) / .76);
    const branch = clamp((progress - .17) / .78);
    draw(routes[0],forward);
    const split = 106 / (routes[1].length ??= routes[1].travel.getTotalLength());
    draw(routes[1],branch,split);
    board.dataset.eventReveal = progress === 1 ? 'complete' : progress === 0 ? 'ready' : 'routing';
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',event=>{
    if (event && !matchMedia('(max-width: 740px)').matches) width=undefined;
    queue();
  },{passive:true});
  reduced.addEventListener?.('change',queue);
  queue();
})();
