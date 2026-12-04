(() => {
  'use strict';
  const lab = document.querySelector('[data-evidence-lab]');
  if (!lab) return;

  // A tiny, deliberately conservative retrieval stage: require every meaningful
  // term to occur in one note, then quote it verbatim. No model or network I/O.
  const notes = [
    {
      source: 'E-01 / Intake',
      quote: 'New orders need an order ID and a positive amount before validation.'
    },
    {
      source: 'E-02 / Validation',
      quote: 'Invalid orders are set aside before delivery. The validation error is recorded for review.'
    },
    {
      source: 'E-03 / Delivery',
      quote: 'A delivered order has a delivery receipt with the order ID and delivery timestamp.'
    }
  ];
  const glue = new Set('a an are be can could does do for happen happens have has how i in is it me of on please should the tell to what when where which will with you'.split(' '));
  const aliases = new Map(Object.entries({orders:'order',rejected:'invalid',reject:'invalid',receipts:'receipt',identifier:'id',identifiers:'id',timestamps:'timestamp'}));
  function terms(text) {
    return new Set((text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
      .filter(word => !glue.has(word)).map(word => aliases.get(word) ?? word));
  }
  const index = notes.map(note => ({ ...note, terms: terms(note.quote) }));
  const form = lab.querySelector('form');
  const input = lab.querySelector('input');
  const result = lab.querySelector('.evidence-result');
  const verdict = lab.querySelector('[data-evidence-verdict]');
  const quotation = lab.querySelector('[data-evidence-quotation]');
  const citation = lab.querySelector('[data-evidence-cite]');

  function check() {
    const queryTerms = [...terms(input.value)];
    const matches = queryTerms.length >= 2
      ? index.filter(note => queryTerms.every(word => note.terms.has(word))) : [];
    const match = matches.length === 1 ? matches[0] : null;
    result.dataset.state = match ? 'found' : 'missing';
    verdict.textContent = match ? 'Source found' : 'No answer in the notes';
    quotation.textContent = match ? match.quote : 'The sample notes don’t cover that question. The lab won’t guess.';
    citation.textContent = match ? 'Sample runbook · ' + match.source : '';
    citation.hidden = !match;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    check();
  });
  for (const button of lab.querySelectorAll('[data-evidence-example]')) {
    button.addEventListener('click', () => {
      input.value = button.dataset.evidenceExample;
      check();
    });
  }
  lab.querySelector('.evidence-fallback').hidden = true;
  form.hidden = false;
})();
