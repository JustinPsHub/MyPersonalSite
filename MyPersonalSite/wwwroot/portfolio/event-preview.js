(() => {
  const board = document.querySelector('[data-event-flow]');
  const sequence = board?.querySelector('[data-event-sequence]');
  if (!sequence?.beginElement || !window.IntersectionObserver) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .60 || document.hidden) return;
    if (!motion.matches) sequence.beginElement();
    observer.disconnect();
  }, {threshold:.60});
  observer.observe(board);
})();
