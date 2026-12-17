import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const asset = name => readFileSync(new URL('../../site/portfolio/' + name, import.meta.url), 'utf8');
function setup(height, startingPalette, reduced = false) {
  const doc = new EventTarget(), page = new EventTarget(), preferences = new EventTarget();
  const frames = new Map(), attrs = new Set();
  let id = 0;
  page.innerHeight = height;
  page.scrollY = 0;
  doc.documentElement = {
    dataset:{ palette: startingPalette }, scrollHeight: 3600,
    toggleAttribute(name, on) { if (on) attrs.add(name); else attrs.delete(name); },
  };
  preferences.matches = reduced;
  const makeShot = top => Object.assign(new EventTarget(), {
    values: new Map(),
    style: { setProperty(name, value) { this.shot.values.set(name, value); } },
    getBoundingClientRect() { return { top: top - page.scrollY }; },
    querySelector() { return null; },
  });
  const work = makeShot(830), stadium = makeShot(1760), footer = makeShot(3100);
  for (const shot of [work, stadium, footer]) shot.style.shot = shot;
  doc.querySelector = sel => ({'.uk-work-detail': work, '.uk-stadium': stadium, '.uk-footnote': footer})[sel];
  const tick = () => { for (const [key, fn] of [...frames]) { frames.delete(key); fn(); } };
  runInNewContext(asset('uk-scroll.js'), {
    document: doc, window: page, matchMedia: () => preferences,
    addEventListener: page.addEventListener.bind(page),
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; },
    cancelAnimationFrame(key) { frames.delete(key); },
  });
  tick();
  return { work, stadium, attrs, preferences, tick, doc,
    toggle(palette) { doc.documentElement.dataset.palette = palette; doc.dispatchEvent(new Event('themechange')); tick(); },
    scroll(y) { page.scrollY = y; page.dispatchEvent(new Event('scroll')); tick(); },
  };
}

test('switching to UK Blue without reload activates both sports scenes and scroll reverses them', () => {
  assert.match(asset('app.js'), /document\.dispatchEvent\(new Event\('themechange'\)\)/);
  for (const height of [660, 936]) {
    const session = setup(height, undefined);
    assert.equal(session.attrs.has('data-uk-scroll'), false);
    session.toggle('uk');
    assert.equal(session.attrs.has('data-uk-scroll'), true);
    for (const [shot, top] of [[session.work,830],[session.stadium,1760]]) {
      const t = () => parseFloat(shot.values.get('--uk-time'));
      session.scroll(top - height * .8);
      const early = t();
      session.scroll(top - height * .55);
      assert.ok(t() > early);
      session.scroll(top - height * .8);
      assert.equal(t(), early);
      session.tick();
      assert.equal(t(), early);
    }
    session.toggle('dark');
    assert.equal(session.attrs.has('data-uk-scroll'), false);
  }
});

test('saved UK Blue respects reduced motion and responds to a settings change', () => {
  const session = setup(660, 'uk', true);
  assert.equal(session.attrs.has('data-uk-scroll'), false);
  session.preferences.matches = false;
  session.preferences.dispatchEvent(new Event('change'));
  session.tick();
  assert.equal(session.attrs.has('data-uk-scroll'), true);
  session.preferences.matches = true;
  session.preferences.dispatchEvent(new Event('change'));
  assert.equal(session.attrs.has('data-uk-scroll'), false);
});
