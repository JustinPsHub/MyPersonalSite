// Storage is the sole input. These are the full Atlas model's storage-path weights.
(() => {
  const card = document.querySelector('[data-signal-scenario]');
  if (!card) return;
  const controls = card.querySelector('[data-signal-controls]');
  const run = controls.querySelector('[data-signal-run]');
  const reset = controls.querySelector('[data-signal-reset]');
  const status = card.querySelector('[role="status"]');
  const metrics = [...card.querySelectorAll('[data-signal-number]')];
  const branches = [...card.querySelectorAll('[data-signal-branch]')];
  const adjust = card.querySelector('[data-signal-adjust]');
  const slider = adjust.querySelector('input');
  const display = adjust.querySelector('[data-delay-display]');
  const link = card.querySelector('.signal-scenario-actions a');
  const full = new URL(link.href);
  const ms = n => n ? '+' + n : '0';
  function apply(n, announce) {
    const active = n > 0;
    const [data, identity, gateway] = [.8, .5, .65*.8 + .35*.5].map(weight => Math.round(n * weight));
    card.toggleAttribute('data-active', active);
    card.dataset.amplitude = n <= 100 ? 'low' : n <= 200 ? 'medium' : 'high';
    run.setAttribute('aria-disabled', String(active));
    reset.setAttribute('aria-disabled', String(!active));
    adjust.hidden = !active;
    [n, gateway].forEach((value, i) => { metrics[i].textContent = ms(value); });
    ['Data ' + ms(data) + ' ms', 'Identity ' + ms(identity) + ' ms'].forEach((value, i) => { branches[i].textContent = value; });
    slider.setAttribute('aria-valuetext', (n || 150) + ' milliseconds');
    display.textContent = (n || 150) + ' ms';
    full.searchParams.set('delta', n || 150);
    link.setAttribute('href', full.pathname + full.search + full.hash);
    if (announce) status.textContent = active
      ? 'Modeled increase: storage plus ' + n + ' milliseconds; API gateway plus ' + gateway + ' milliseconds.'
      : 'Model reset. Both services are back at baseline.';
  }
  run.addEventListener('click', () => {
    if (card.hasAttribute('data-active')) return;
    slider.value = '150';
    apply(150, true);
  });
  reset.addEventListener('click', () => { if (card.hasAttribute('data-active')) apply(0, true); });
  slider.addEventListener('input', () => apply(slider.valueAsNumber, false));
  slider.addEventListener('change', () => apply(slider.valueAsNumber, true));
  controls.hidden = false;
})();
