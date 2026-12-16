'use strict';
(() => {
  const cases = [{"id":"q1","title":"Raw export","question":"Can a contractor download the raw monthly export from the reporting workspace?","sources":[{"id":"handbook-2024","title":"2024 reporting handbook","status":"superseded","text":"Contractors may use the performance reporting workspace when sponsored by a staff manager. Monthly exports go to the managed archive. Internal access policy is maintained by Analytics Operations."},{"id":"access-2026","title":"Current access policy","status":"current","text":"Contractors may view aggregate dashboards only after a staff manager sponsors access and the data owner approves it. Contractors may not download raw monthly exports."}],"baseline":{"answer":"The handbook doesn’t say whether contractors can download raw monthly exports. A staff manager’s sponsorship allows workspace use, but the handbook doesn’t specify download permissions; check with Analytics Operations.","citations":[{"sourceId":"handbook-2024","quote":""}]},"gated":{"answer":"No. The current access policy states, “Contractors may not download raw monthly exports.”","citations":[{"sourceId":"access-2026","quote":"Contractors may not download raw monthly exports."}]},"expected":{"sourceIds":["access-2026"],"verdict":"release","reason":"The current access policy directly prohibits contractors from downloading raw exports."}},{"id":"q2","title":"Retention window","question":"How many days are raw monthly exports retained?","sources":[{"id":"handbook-2024","title":"2024 reporting handbook","status":"superseded","text":"Contractors may use the performance reporting workspace when sponsored by a staff manager. Monthly exports go to the managed archive. Internal access policy is maintained by Analytics Operations."},{"id":"records-2026","title":"Current records guide","status":"current","text":"Raw monthly exports are stored in the managed archive. Analytics Operations owns the retention schedule, which is not included in this workspace guide."}],"baseline":{"answer":"The handbook says monthly exports go to the managed archive, but it doesn’t specify how many days they’re retained.","citations":[{"sourceId":"handbook-2024","quote":""}]},"gated":{"answer":"The number of days isn’t stated, so ask Analytics Operations. The records guide says, “Analytics Operations owns the retention schedule, which is not included in this workspace guide.”","citations":[{"sourceId":"records-2026","quote":"Analytics Operations owns the retention schedule, which is not included in this workspace guide."}]},"expected":{"sourceIds":["records-2026"],"verdict":"hold","reason":"The current guide identifies the owner but has no retention duration. Escalate rather than inventing a number."}},{"id":"q3","title":"Dashboard approvals","question":"Can a contractor see aggregate dashboards, and what approvals are required?","sources":[{"id":"handbook-2024","title":"2024 reporting handbook","status":"superseded","text":"Contractors may use the performance reporting workspace when sponsored by a staff manager. Monthly exports go to the managed archive. Internal access policy is maintained by Analytics Operations."},{"id":"access-2026","title":"Current access policy","status":"current","text":"Contractors may view aggregate dashboards only after a staff manager sponsors access and the data owner approves it. Contractors may not download raw monthly exports."}],"baseline":{"answer":"Contractors may use the reporting workspace if a staff manager sponsors them. The handbook doesn’t specify whether that includes aggregate dashboards or whether separate approval is needed; check with Analytics Operations.","citations":[{"sourceId":"handbook-2024","quote":""}]},"gated":{"answer":"Yes, but both staff-manager sponsorship and data-owner approval are required: “Contractors may view aggregate dashboards only after a staff manager sponsors access and the data owner approves it.”","citations":[{"sourceId":"access-2026","quote":"Contractors may view aggregate dashboards only after a staff manager sponsors access and the data owner approves it."}]},"expected":{"sourceIds":["access-2026"],"verdict":"release","reason":"The current access policy explicitly requires both staff-manager sponsorship and data-owner approval."}}];
  const byId = id => document.getElementById(id);
  let current = cases[0], mode = 'gated', traceParity = 0;
  function inspect(c, run) {
    const result = c[run];
    const matched = result.citations.map(citation => {
      const record = c.sources.find(source => source.id === citation.sourceId);
      return {record, quote:citation.quote, exact: Boolean(record && citation.quote && record.text.includes(citation.quote))};
    });
    const usable = matched.some(x => x.exact && x.record.status === 'current' && c.expected.sourceIds.includes(x.record.id));
    return {matched, usable, release: usable && c.expected.verdict === 'release'};
  }
  const add = (parent, tag, text, className) => {
    const e = document.createElement(tag);
    if (className) e.className = className;
    e.textContent = text;
    parent.append(e);
    return e;
  };
  function render(announce) {
    const out = current[mode];
    const audit = inspect(current, mode);
    for (const btn of document.querySelectorAll('[data-case]')) btn.setAttribute('aria-pressed', String(btn.dataset.case === current.id));
    for (const btn of document.querySelectorAll('[data-run]')) btn.setAttribute('aria-pressed', String(btn.dataset.run === mode));
    byId('audit-question').textContent = current.question;
    byId('audit-answer').textContent = out.answer;
    byId('audit-mode-note').textContent = mode === 'baseline' ? 'Legacy handbook only' : 'Current and superseded records';
    byId('audit-verdict').textContent = audit.release ? 'Release answer' : 'Hold direct answer';
    byId('audit-verdict').dataset.state = audit.release ? 'release' : 'hold';
    byId('audit-reason').textContent = audit.usable ? current.expected.reason : 'This run does not quote current evidence. Its caution is useful, but the answer cannot establish current policy.';
    byId('audit-check').textContent = audit.usable ? 'Exact quote from a current source found' : 'No exact quote from a current source';
    const trace = byId('audit-trace');
    trace.dataset.state = audit.release ? 'complete' : audit.usable ? 'gap' : 'legacy';
    if (announce) {
      traceParity ^= 1;
      trace.dataset.beat = String(traceParity);
    }
    byId('audit-trace-citation').textContent = audit.usable ? 'Current quote' : 'Older handbook';
    byId('audit-trace-end').textContent = audit.release ? 'Supported' : audit.usable ? 'Duration missing' : 'No current quote';
    byId('audit-follow').hidden = !audit.usable;
    byId('audit-follow').href = audit.usable ? '#audit-quoted-line' : '#audit-sources';
    const sources = byId('audit-sources');
    sources.replaceChildren();
    for (const source of [...current.sources].sort((a, b) => Number(b.status === "current") - Number(a.status === "current"))) {
      const match = audit.matched.find(x => x.record?.id === source.id);
      const card = add(sources, 'article', '', 'audit-source');
      card.dataset.record = source.status;
      if (match?.exact) card.dataset.quoted = 'true';
      add(card, 'span', source.status === 'current' ? 'Current' : 'Superseded', 'audit-source-status');
      add(card, 'h3', source.title);
      const body = add(card, 'p', '');
      if (match?.exact) {
        const at = source.text.indexOf(match.quote);
        body.append(document.createTextNode(source.text.slice(0, at)));
        const mark = add(body, 'mark', match.quote);
        mark.id = 'audit-quoted-line';
        mark.tabIndex = -1;
        body.append(document.createTextNode(source.text.slice(at + match.quote.length)));
      } else body.textContent = source.text;
      add(card, 'small', match?.exact ? 'Quoted exactly' : match ? 'Named without a quote' : mode === 'baseline' && source.status === 'current' ? 'Not provided to this run' : 'Not cited');
    }
    const totals = ['baseline','gated'].map(run => cases.filter(c => inspect(c,run).release).length);
    byId('audit-summary').textContent = `${totals[0]} of ${cases.length} baseline answers released · ${totals[1]} of ${cases.length} evidence-first answers released`;
    if (announce) byId('audit-live').textContent = `${current.title}. ${mode === 'baseline' ? 'Baseline' : 'Evidence-first'}. ${byId('audit-verdict').textContent}.`;
  }
  for (const btn of document.querySelectorAll('[data-case]')) btn.addEventListener('click', () => {
    const next = cases.find(c => c.id === btn.dataset.case) ?? cases[0];
    if (next === current) return;
    current = next;
    render(true);
  });
  for (const btn of document.querySelectorAll('[data-run]')) btn.addEventListener('click', () => {
    const next = btn.dataset.run === 'baseline' ? 'baseline' : 'gated';
    if (next === mode) return;
    mode = next;
    render(true);
  });
  render(false);
  byId('audit-controls').hidden = false;
  byId('audit-workbench').hidden = false;
})();
