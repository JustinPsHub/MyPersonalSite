(() => {
  if (!('IntersectionObserver' in window)) return;
  const cues = document.querySelectorAll('[data-motion-cue], [data-flow-cue]');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(entries => {
    for (const {target, intersectionRatio} of entries)
      target.toggleAttribute('data-current', intersectionRatio >= .22 && !still.matches);
  }, {threshold: .22});
  function configure() {
    observer.disconnect();
    for (const cue of cues) {
      cue.removeAttribute('data-current');
      if (!still.matches) observer.observe(cue);
    }
  }
  still.addEventListener?.('change', configure);
  configure();
})();
