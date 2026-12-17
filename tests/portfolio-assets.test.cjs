const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {gzipSync}=require('node:zlib');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'../site/portfolio');
test('runtime remains self-hosted and inside the compressed asset budget',()=>{const scripts=['preferences.js','engine.js','app.js','modern.js','contact.js'];const scriptBytes=scripts.reduce((sum,file)=>sum+gzipSync(fs.readFileSync(path.join(root,file))).length,0);assert.ok(scriptBytes<8*1024,`${scriptBytes} compressed script bytes`);const styleBytes=gzipSync(fs.readFileSync(path.join(root,'style.css'))).length;assert.ok(styleBytes<7*1024,`${styleBytes} compressed stylesheet bytes`);for(const page of ['index','visuals','platform','resume']){const dom=new JSDOM(fs.readFileSync(path.join(root,page+'.html'),'utf8'));for(const el of dom.window.document.querySelectorAll('script[src],link[rel="stylesheet"]')){const url=new URL(el.getAttribute('src')||el.getAttribute('href'),'https://www.justinraypalmer.com');assert.equal(url.origin,'https://www.justinraypalmer.com');assert.ok(fs.existsSync(path.join(root,path.basename(url.pathname))))}dom.window.close()}});
test('the main content and navigation do not depend on JavaScript',()=>{for(const page of ['index','visuals','platform','resume']){const dom=new JSDOM(fs.readFileSync(path.join(root,page+'.html'),'utf8'));const doc=dom.window.document;assert.equal(doc.querySelectorAll('nav[aria-label="Main navigation"] a').length,3);assert.ok(doc.querySelector('h1').textContent.trim());assert.ok(doc.querySelector('main p').textContent.trim());if(page==='index')assert.equal(doc.querySelectorAll('#capabilities section').length,0);dom.window.close()}});

test('Atlas workspace assets remain isolated to the dedicated study',()=>{
 const scripts=['atlas.js','atlas-engine.js'];const bytes=scripts.reduce((sum,file)=>sum+gzipSync(fs.readFileSync(path.join(root,file))).length,0);assert.ok(bytes<12*1024,`${bytes} compressed Atlas script bytes`);const styles=gzipSync(fs.readFileSync(path.join(root,'atlas.css'))).length;assert.ok(styles<9*1024,`${styles} compressed Atlas stylesheet bytes`);
 for(const page of ['index','resume','contact','platform']){const html=fs.readFileSync(path.join(root,page+'.html'),'utf8');assert.doesNotMatch(html,/atlas\.(js|css)|atlas-engine\.js/)}
});

test('Atlas light and dark text and chart tokens meet their contrast thresholds',()=>{
 const css=fs.readFileSync(path.join(root,'atlas.css'),'utf8');
 function luminance(hex){return (hex.length===3?hex.split('').map(c=>c+c).join(''):hex).match(/[a-f0-9]{2}/gi).map(h=>parseInt(h,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0)}
 function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
 for(const rule of [css.match(/\.atlas-page\s*\{([^}]+)/)[1],css.match(/\[data-theme="?dark"?\] \.atlas-page\s*\{([^}]+)/)[1]]){
  const colors=Object.fromEntries([...rule.matchAll(/--([\w-]+):\s*#([0-9a-f]{3,6})/g)].map(m=>[m[1],m[2]]));
  for(const [fg,bg,min] of [['ink','surface',4.5],['muted','surface',4.5],['warning','warning-soft',4.5],['chart','surface',3],['compare','surface',3]])assert.ok(contrast(colors[fg],colors[bg])>=min,`${fg} on ${bg}`);
 }
});


test('journey enhancements remain isolated to Atlas and within their compressed budget',()=>{
 const scripts=['journey.js','journey-engine.js'];const bytes=scripts.reduce((sum,file)=>sum+gzipSync(fs.readFileSync(path.join(root,file))).length,0);assert.ok(bytes<10*1024,`${bytes} compressed journey script bytes`);
 assert.ok(gzipSync(fs.readFileSync(path.join(root,'journey.css'))).length<6*1024);
 for(const page of ['index','resume','contact','platform'])assert.doesNotMatch(fs.readFileSync(path.join(root,page+'.html'),'utf8'),/\/portfolio\/(?:journey\.(?:js|css)|journey-engine\.js)/);
});

test('Systems Studio stays isolated, self-hosted and within its compressed budget',()=>{
 const z=file=>gzipSync(fs.readFileSync(path.join(root,file))).length;
 assert.ok(z('studio.js')<2*1024);assert.ok(z('studio.css')<6*1024);
 for(const page of ['visuals','platform','resume','contact'])assert.doesNotMatch(fs.readFileSync(path.join(root,page+'.html'),'utf8'),/studio\.(css|js)/);
});

test('event workspace and preview enhancements retain bounded self-hosted assets',()=>{
 const size=file=>gzipSync(fs.readFileSync(path.join(root,file))).length;assert.ok(size('event-lab.js')<5*1024);assert.ok(size('lab-previews.js')<2*1024);assert.ok(size('product.css')<8*1024);
 for(const page of ['index','resume','contact','visuals'])assert.doesNotMatch(fs.readFileSync(path.join(root,page+'.html'),'utf8'),/event-lab\.js/);
});

test('shared light and dark text tokens remain readable on every new surface',()=>{
 const css=fs.readFileSync(path.join(root,'style.css'),'utf8');const rules=[css.match(/:root\{([^}]+)/)[1],css.match(/:root\[data-theme=dark\]\{([^}]+)/)[1]];
 const lum=h=>h.match(/../g).map(c=>parseInt(c,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 for(const rule of rules){const c=Object.fromEntries([...rule.matchAll(/--([\w-]+):#([a-f0-9]{3,6})/g)].map(m=>[m[1],m[2].length===3?m[2].split('').map(x=>x+x).join(''):m[2]]));for(const fg of ['ink','muted','accent'])for(const bg of ['bg','surface','soft']){const a=lum(c[fg]),b=lum(c[bg]);assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,fg+' on '+bg);}}
});

test('the editorial homepage has a bounded responsive illustration and no workspace styles', () => {
 const doc = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8')).window.document;
 const css = [...doc.querySelectorAll('link[rel="stylesheet"]')].map(el => path.basename(el.href.split('?')[0]));
 assert.deepEqual(css, ['identity.css','copper-gallery.css','studio-journey.css','study-index.css','studio-arrival.css','sculpture-finish.css','studio-continuity.css','studio-motion.css','motion-cues.css','portfolio-exit.css','portfolio-assistant.css','gallery-world.css','home-flow.css','exhibit-index.css','desktop-flow.css','folio-relay.css','kentucky.css']);
 assert.ok(gzipSync(fs.readFileSync(path.join(root, css[0]))).length < 8 * 1024);
 const image = doc.querySelector('.opening-art img');
 for (const item of image.getAttribute('srcset').split(',')) {
  const [file, width] = item.trim().split(/\s+/);
  assert.ok(fs.statSync(path.join(root, path.basename(file))).size < (width === '540w' ? 45 : 110) * 1024, file);
 }
});

test('the scroll-driven copper scene stays under a 5 KiB compressed budget',()=>{
 const assets=['copper-signal.js','copper-signal.css'];
 const compressed=assets.reduce((sum,file)=>sum+gzipSync(fs.readFileSync(path.join(root,file))).length,0);
 assert.ok(compressed<5120,`${compressed} compressed bytes`);
});

test('the homepage gallery and exhibit styles stay under 3 KiB compressed',()=>{
 const assets=gzipSync(fs.readFileSync(path.join(root,'copper-gallery.css'))).length;
 assert.ok(assets<3072,`${assets} compressed bytes`);
});

test('the gallery handoff is a homepage-only stylesheet under 2 KiB',()=>{
 assert.ok(gzipSync(fs.readFileSync(path.join(root,'studio-journey.css'))).length<2048);
 for(const page of ['visuals','platform','resume','contact','privacy'])
   assert.doesNotMatch(fs.readFileSync(path.join(root,page+'.html'),'utf8'),/studio-journey\.css/);
});

test('Signal and exhibit presentation add only two small homepage assets',()=>{
 const files=['signal-scenario.js','signal-scenario.css'];
 assert.ok(files.reduce((n,file)=>n+gzipSync(fs.readFileSync(path.join(root,file))).length,0)<3456);
 for (const page of ['visuals','platform','answer-audit','resume','contact','privacy'])
   assert.doesNotMatch(fs.readFileSync(path.join(root,page+'.html'),'utf8'),/signal-scenario\.(?:css|js)/);
});

test('the folio provides native cross-study navigation and lightweight decorative art',()=>{
  const files=['folio.css','folio-signal.svg','folio-events.svg','folio-audit.svg'];
  assert.ok(files.reduce((bytes,file)=>bytes+gzipSync(fs.readFileSync(path.join(root,file))).length,0)<4096);
  const routes=['visuals','platform','answer-audit'];
  for(const page of routes){
    const {window}=new JSDOM(fs.readFileSync(path.join(root,page+'.html'),'utf8'));
    const doc=window.document, photo=doc.querySelector('.study-engraving');
    assert.ok(doc.querySelector('.study-titleplate h1'));
    assert.equal(photo.getAttribute('alt'),'');
    assert.equal(photo.getAttribute('aria-hidden'),'true');
    assert.equal(photo.getAttribute('width'),'660');
    assert.ok(files.includes(path.basename(photo.getAttribute('src'))));
    const nav=doc.querySelector('main nav[aria-label="More studies"]');
    assert.deepEqual([...nav.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')),routes.filter(r=>r!==page).map(r=>'/'+r));
    window.close();
  }
  assert.doesNotMatch(fs.readFileSync(path.join(root,'index.html'),'utf8'),/folio\.(css|js)/);
});

test('the lightweight selected-work index routes without scripting and has focusable destinations',()=>{
 const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const {window}=new JSDOM(src);
 const nav=window.document.querySelector('nav[aria-label="Browse the studies"]');
 const links=[...nav.querySelectorAll('a')];
 assert.deepEqual(links.map(a=>a.getAttribute('href')),['/signal-study','/platform#playground','/answer-audit']);
 links.forEach(a=>assert.equal(a.tabIndex,0));
 assert.deepEqual(links.map(a=>a.querySelector('img[alt=""]').getAttribute('src')),[
    '/portfolio/folio-signal.svg','/portfolio/folio-events.svg','/portfolio/folio-audit.svg'
 ]);
 assert.equal(nav.querySelectorAll('button,[tabindex],input').length,0);
 const exhibitCss=fs.readFileSync(path.join(root,'exhibit-index.css'),'utf8');
 assert.match(exhibitCss,/focus-visible/);
 assert.match(exhibitCss,/prefers-reduced-motion:no-preference/);
 assert.match(exhibitCss,/forced-colors:active/);
 assert.ok(gzipSync(exhibitCss).length<1750);
 assert.ok(gzipSync(fs.readFileSync(path.join(root,'study-index.css'))).length<1000);
 for(const page of ['visuals','platform','answer-audit','resume','contact','privacy'])
  assert.doesNotMatch(fs.readFileSync(path.join(root,page+'.html'),'utf8'),/study-index\.css/);
 window.close();
});


test('the homepage arrival skin is lightweight, keeps all controls, and is not loaded on study pages',()=>{
 const style=fs.readFileSync(path.join(root,'studio-arrival.css'),'utf8');
 assert.ok(gzipSync(style).length<1100);
 assert.match(style,/forced-colors:active/);
 assert.doesNotMatch(style,/scroll-behavior|animation|position:fixed|overflow:/);
 for(const page of ['visuals','platform','answer-audit','resume','contact','privacy'])
  assert.doesNotMatch(fs.readFileSync(path.join(root,page+'.html'),'utf8'),/studio-arrival\.css/);
});

test('the sculpture’s floor stays decorative and has no animated layer on touch',()=>{
 const {window}=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'));
 const art=window.document.querySelector('[data-copper-assembly]');
 assert.equal(art.querySelectorAll('.copper-ground ellipse').length,2);
 assert.equal(art.getAttribute('aria-hidden'),'true');
 assert.ok(window.document.querySelector('[data-copper-origin] img[srcset]'));
 const finish=fs.readFileSync(path.join(root,'sculpture-finish.css'),'utf8');
 assert.match(finish,/\(pointer:fine\) and \(prefers-reduced-motion:no-preference\)/);
 assert.doesNotMatch(finish,/transform:|filter:|animation:|will-change:/);
 window.close();
});

test('the Signal Study inlay is decorative and adds no action',()=>{
 const {window}=new JSDOM(fs.readFileSync(path.join(root,'signal-study.html'),'utf8'));
 const landing=window.document.querySelector('#approach .signal-landing');
 assert.equal(landing.getAttribute('aria-hidden'),'true');
 assert.equal(landing.getAttribute('focusable'),'false');
 assert.ok(landing.querySelector('.landing-inlay[pathLength="100"]'));
 assert.equal(landing.querySelectorAll('a,button').length,0);
 const css=fs.readFileSync(path.join(root,'studio-continuity.css'),'utf8');
 assert.match(css,/pointer-events:none/);
 assert.match(css,/prefers-reduced-motion:no-preference/);
 assert.ok(gzipSync(css).length<1120);
 window.close();
});

test('the evidence passage pairs one decorative drawing per page and respects reduced motion',()=>{
 const css=fs.readFileSync(path.join(root,'evidence-passage.css'),'utf8');
 assert.match(css,/@media \(prefers-reduced-motion:no-preference\)/);
 assert.match(css,/@view-transition \{navigation:auto\}/);
 for(const page of ['answer-audit']){
  const {window}=new JSDOM(fs.readFileSync(path.join(root,page+'.html'),'utf8'));
  assert.equal(window.document.querySelectorAll('.evidence-passage-art').length,1);
  assert.ok(window.document.querySelector('link[href^="/portfolio/evidence-passage.css"]'));
  window.close();
 }
 for(const page of ['visuals','platform','resume','contact','privacy'])
  assert.doesNotMatch(fs.readFileSync(path.join(root,page+'.html'),'utf8'),/evidence-passage\.css/);
 assert.ok(gzipSync(css).length<720);
});

test('homepage-wide motion animates decorative accents only and preserves the native scroll',()=>{
 const css=fs.readFileSync(path.join(root,'studio-motion.css'),'utf8');
 assert.match(css,/prefers-reduced-motion:no-preference/);
 assert.match(css,/animation-timeline:--index-in/);
 assert.match(css,/animation-timeline:--studio-exit/);
 assert.doesNotMatch(css,/infinite|scroll-snap|scroll-behavior|position:fixed|overflow:hidden/);
 assert.ok(gzipSync(css).length<1200);
});


test('the portfolio closing links provide a native path to résumé and contact',()=>{
 const {window}=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'));
 const doc=window.document;
 const close=doc.getElementById('recruiter');
 assert.equal(close.getAttribute('aria-labelledby'),'recruiter-title');
 assert.equal(close.querySelectorAll('button, input').length,0);
 assert.deepEqual([...close.querySelectorAll('a')].map(a=>[a.getAttribute('href'),a.querySelector('strong').textContent]),[
   ['/resume','View resume'],['/contact','Get in touch']
 ]);
 assert.ok(gzipSync(fs.readFileSync(path.join(root,'portfolio-exit.css'))).length<1800);
 const resume=fs.readFileSync(path.join(root,'resume.html'),'utf8');
 assert.match(resume,/IT Specialist \(Business Intelligence Architect\)/);
 assert.match(resume,/href="\/resume\/justin-palmer-resume\.pdf" download/);
 window.close();
});


test('one sculpture switches from poster to SVG and the work handoff stays decorative',()=>{
 const {window}=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'));
 const doc=window.document, mark=doc.querySelector('.folio-seam-open');
 const hero=doc.querySelector('[data-copper-origin]');
 assert.equal(doc.querySelectorAll('[data-copper-assembly]').length,1);
 assert.ok(hero.querySelector(':scope > img'));
 assert.equal(doc.querySelector('.exit-signature, .exit-orbit, #foundry-ring-ink'),null);
 const finish=fs.readFileSync(path.join(root,'sculpture-finish.css'),'utf8');
 assert.match(finish,/assembly-mode="drawn"\] > img \{visibility:hidden\}/);
 assert.match(finish,/prefers-reduced-motion:reduce/);
 assert.equal(mark.getAttribute('aria-hidden'),'true');
 assert.equal(mark.querySelector('svg').getAttribute('focusable'),'false');
 assert.ok(mark.matches('[data-motion-cue]') && mark.querySelector('.seam-pulse'));
 assert.ok(doc.querySelector('.portfolio-footing footer nav a[href="/contact"]'));
 const css=fs.readFileSync(path.join(root,'portfolio-exit.css'),'utf8');
 assert.match(css,/grid-template-areas:"copy" "actions"/);
 assert.match(css,/prefers-reduced-motion:no-preference/);
 assert.match(css,/forced-colors:active/);
 assert.doesNotMatch(css,/scroll-snap|position:fixed|animation:.*infinite/);
 window.close();
});


test('assistant focus and source disclosure polish does not replace native controls',()=>{
 const {window}=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'));
 const form=window.document.querySelector('[data-ask-form]');
 assert.ok(form.querySelector('label[for=portfolio-question]'));
 assert.ok(form.querySelector('#portfolio-question[required]'));
 assert.ok(form.querySelector('button[type=submit]'));
 const css=fs.readFileSync(path.join(root,'portfolio-assistant.css'),'utf8');
 assert.match(css,/focus-within/);
 assert.match(css,/source-unfold/);
 assert.match(css,/prefers-reduced-motion:no-preference/);
 assert.match(css,/forced-colors:active/);
 assert.ok(gzipSync(css).length<4500);
 window.close();
});

test('gallery choreography moves decorative layers only and preserves native focus',()=>{
 const css=fs.readFileSync(path.join(root,'home-flow.css'),'utf8');
 assert.match(css,/@supports \(animation-timeline:view\(\)\)/);
 assert.match(css,/prefers-reduced-motion:no-preference.*forced-colors:none/);
 for (const timeline of ['gallery-travel','work-reveal','ask-arrival','exit-arrival'])
  assert.ok(css.includes('animation-timeline:--'+timeline));
 assert.match(css,/:is\(:hover,:focus-visible\) \.index-plate \{animation:none\}/);
 assert.doesNotMatch(css,/position:\s*(fixed|sticky)|scroll-snap|scroll-behavior/);
 assert.ok(gzipSync(css).length<2400);
});

test('tactile feedback keeps native targets in place and applies plate depth only on suitable pointers',()=>{
 const css=fs.readFileSync(path.join(root,'home-flow.css'),'utf8');
 assert.match(css,/a:active :is\(\.index-arrow,\.exit-arrow\)/);
 assert.match(css,/\.ask-submit:active:not\(:disabled\)/);
 assert.match(css,/\(hover:hover\) and \(pointer:fine\)/);
 assert.match(css,/perspective\(68rem\) rotateY\(var\(--plate-angle\)\)/);
 const {window}=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'));
 assert.equal(window.document.querySelectorAll('.study-index a[href]').length,3);
 assert.equal(window.document.querySelector('.ask-submit').type,'submit');
 window.close();
});

test('the Selected Work deep-link focus ring stays inside the section on phones',()=>{
 const {window}=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'));
 const target=window.document.querySelector('.linked-edition #capabilities');
 const ask=window.document.querySelector('#ask');
 assert.equal(target.getAttribute('tabindex'),'-1');
 assert.ok(target.querySelector('.study-index'));
 assert.equal(target.nextElementSibling.nextElementSibling,ask);
 assert.ok(target.nextElementSibling.matches('.folio-seam-ask[aria-hidden=true]'));
 const css=fs.readFileSync(path.join(root,'exhibit-index.css'),'utf8');
 assert.match(css,/#capabilities:focus-visible \{outline:none\}/);
 assert.match(css,/#capabilities:focus-visible \.study-index\s*\{[^}]+outline:2px solid/);
 assert.match(css,/@media \(max-width: 690px\) \{\s+\.linked-edition \.gallery-world \.ask-portfolio \{\s+padding-block-start:/);
 window.close();
});

test('desktop flow stays light and leaves reduced-motion and phone layouts alone',()=>{
 const css=fs.readFileSync(path.join(root,'desktop-flow.css'),'utf8');
 assert.match(css,/min-width:960px.*prefers-reduced-motion:no-preference.*forced-colors:none/);
 assert.doesNotMatch(css,/position:\s*fixed|scroll-snap/);
 assert.ok(gzipSync(css).length<1400);
 const doc=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8')).window.document;
 assert.equal(doc.querySelector('.opening-scroll-cue'),null);
 assert.equal(doc.querySelector('.folio-current').getAttribute('aria-hidden'),'true');
});

test('portfolio handoffs are decorative, and the header retains the Work link',()=>{
 const doc=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8')).window.document;
 assert.equal(doc.querySelectorAll('.folio-seam[aria-hidden=true][data-motion-cue]').length,3);
 assert.equal(doc.querySelector('#main-navigation a[href="#capabilities"]').textContent,'Work');
 assert.ok(doc.querySelector('#ask .ask-relay-wave'));
 const css=fs.readFileSync(path.join(root,'folio-relay.css'),'utf8');
 assert.match(css,/prefers-reduced-motion:no-preference.*forced-colors:none/);
 assert.doesNotMatch(css,/scroll-snap|position:\s*fixed/);
});

test('homepage joins and illustrations scrub with the viewport without moving controls',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const css=fs.readFileSync(path.join(root,'folio-relay.css'),'utf8');
 assert.match(html,/folio-relay\.css\?v=4/);
 assert.match(css,/@supports \(animation-timeline:view\(\)\)/);
 for(const timeline of ['join','aperture','row','relay','exit-link']){
  assert.ok(css.includes('animation-timeline:--folio-'+timeline),timeline);
 }
 assert.match(css,/#ask\.ask-replaying \.ask-relay-wave\{animation:folio-answer-light/);
 assert.doesNotMatch(css,/scroll-snap|position:\s*fixed/);
});

test('the homepage has one decorative conductor and no new navigation control',()=>{
 const doc=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8')).window.document;
 assert.equal(doc.querySelectorAll('#main > svg[data-folio-crossing][aria-hidden=true][focusable=false]').length,1);
 assert.equal(doc.querySelectorAll('[data-copper-assembly]').length,1);
 assert.equal(doc.querySelector('[data-folio-crossing]').querySelectorAll('a,button,input').length,0);
 assert.ok(doc.querySelector('script[src="/portfolio/folio-crossing.js?v=1"]'));
});

test('Selected work is a readable heading before the three distinct studies',()=>{
 const doc=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8')).window.document;
 const heading=doc.querySelector('.study-index h2#work-title');
 assert.equal(heading.textContent,'Selected work');
 assert.deepEqual([...heading.parentElement.querySelectorAll('li a')].map(a=>a.getAttribute('href')),
  ['/signal-study','/platform#playground','/answer-audit']);
 assert.equal(doc.querySelector('.opening a.opening-study-link'),null);
});

test('every portfolio page opts into the same palette and only the homepage mounts sports ornaments',()=>{
 for(const page of ['index','signal-study','visuals','platform','answer-audit','resume','contact','privacy']){
  const dom=new JSDOM(fs.readFileSync(path.join(root,page+'.html'),'utf8'));
  const doc=dom.window.document;
  assert.ok(doc.querySelector('link[href="/portfolio/kentucky.css?v=10"]'),page);
  assert.ok(doc.querySelector('script[src="/portfolio/preferences.js?v=18"]'),page);
  assert.ok(doc.querySelector('button#theme'),page);
  const moments=[...doc.querySelectorAll('.uk-moment')];
  assert.equal(moments.length,page==='index'?2:0,page);
  moments.forEach(e=>{assert.equal(e.getAttribute('aria-hidden'),'true');assert.ok(e.hasAttribute('data-motion-cue'));});
  dom.window.close();
 }
 const css=fs.readFileSync(path.join(root,'kentucky.css'),'utf8');
 assert.match(css,/@media\(prefers-reduced-motion:no-preference\)/);
 assert.doesNotMatch(css,/animation:[^{};]*infinite/);
});

test('Kentucky fan notes are optional, native and sourced',()=>{
 const doc=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8')).window.document;
 const note=doc.querySelector('footer details.uk-footnote');
 assert.equal(note.open,false);
 assert.equal(note.querySelector('summary').textContent.trim(),'From the Bluegrass');
 assert.ok(note.querySelector('.uk-state-etch .uk-state-line'));
 assert.ok(doc.querySelector('#capabilities .uk-rupp-etching[aria-hidden=true] .uk-rupp-reflection'));
 assert.doesNotMatch(doc.querySelector('#capabilities .uk-work-detail').textContent,/rupp/i);
 assert.ok(doc.querySelector('.uk-swish .uk-shot-light'));
 assert.ok(doc.querySelector('.uk-stadium .uk-stadium-wake'));
 assert.equal(note.querySelectorAll('a[href^="https://ukathletics.com/"]').length,4);
 assert.deepEqual([...note.querySelectorAll('#uk-hoops-titles + ul li')].map(e=>e.textContent),['1948','1949','1951','1958','1978','1996','1998','2012']);
 assert.equal(note.querySelector('.uk-gridiron-title li').textContent,'1950');
 assert.match(note.querySelector('.uk-gridiron-title').textContent,/Claimed national title/);
 assert.equal(note.querySelector('.uk-arena-marquee a').textContent,'Rupp Arena');
 assert.equal(doc.querySelector('.opening-art .uk-color-date'),null);
 assert.doesNotMatch(note.textContent,/1892/);
 assert.ok(doc.querySelector('.uk-swish .uk-rafters'));
 assert.equal(doc.querySelector('.uk-title-banner text').textContent,'2012');
 assert.equal(doc.querySelector('.uk-stadium .uk-score-year').textContent,'’73');
 assert.equal(doc.querySelector('.uk-stadium .uk-score-six').textContent,'+6');
 assert.ok(doc.querySelector('.uk-swish .uk-rim-catch'));
 assert.equal(doc.querySelector('.uk-stadium .uk-bowl-etch').textContent,'13–7');
 assert.equal(doc.querySelectorAll('.uk-arena-doors path').length,3);
});

test('Kentucky details are sampled from scroll, not running on a timer',()=>{
 const css=fs.readFileSync(path.join(root,'kentucky.css'),'utf8');
 const uk=[...css.matchAll(/animation:(uk-[^;}\n]+)/g)].map(m=>m[1]);
 assert.ok(uk.length>=12);
 for(const rule of uk){assert.match(rule,/var\(--uk-time,0s\)/);assert.match(rule,/paused$/);}
 const script=fs.readFileSync(path.join(root,'uk-scroll.js'),'utf8');
 assert.doesNotMatch(script,/setTimeout|setInterval|preventDefault/);
});
