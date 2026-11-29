(() => {
  'use strict';
  document.documentElement.classList.add('enhanced');

  const header = document.querySelector('.public-head .header');
  const toggle = document.getElementById('nav-toggle');
  const label = document.getElementById('nav-toggle-label');
  const nav = document.getElementById('main-navigation');
  if (!header || !toggle || !label || !nav) return;

  function setOpen(open) {
    header.dataset.menuOpen = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    label.textContent = open ? 'Close' : 'Menu';
  }

  setOpen(false);
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    setOpen(false);
    if (link.hash && link.pathname === location.pathname) {
      const section = document.getElementById(link.hash.slice(1));
      if (section) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
      }
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
      event.preventDefault();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) setOpen(false);
  });
  matchMedia('(max-width: 900px)').addEventListener('change', () => setOpen(false));
})();
