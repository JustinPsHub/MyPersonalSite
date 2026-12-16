(() => {
  const audit = document.querySelector('[data-home-audit]');
  if (!audit) return;
  const controls = audit.querySelector('[data-audit-compare]');
  const button = controls.querySelector('[data-sample-toggle]');
  const source = audit.querySelector('[data-sample-source]');
  const quote = audit.querySelector('[data-sample-quote]');
  const verdict = audit.querySelector('[data-sample-verdict]');
  const latest = [source.textContent, quote.textContent, 'Supports an answer.', 'The current policy says no.'];
  const older = ['Older handbook · Superseded', 'Monthly exports go to the managed archive.', 'Hold the answer.', 'The handbook doesn’t say who can download the export.'];
  let compare = false;
  button.addEventListener('click', () => {
    compare = !compare;
    const [label, citation, decision, reason] = compare ? older : latest;
    button.setAttribute('aria-pressed', String(compare));
    audit.toggleAttribute('data-older-source', compare);
    audit.setAttribute('data-audit-reviewed', '');
    source.textContent = label;
    quote.textContent = citation;
    const strong = document.createElement('strong');
    strong.textContent = decision;
    verdict.replaceChildren(strong, ' ' + reason);
  });
  controls.hidden = false;
})();
