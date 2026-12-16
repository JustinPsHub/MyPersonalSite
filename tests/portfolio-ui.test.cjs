const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const root=path.resolve(__dirname,'../site/portfolio');
function setup(page='index',options={}){
 const errors=[],virtualConsole=new VirtualConsole();virtualConsole.on('jsdomError',e=>errors.push(e));
 const dom=new JSDOM(fs.readFileSync(path.join(root,page+'.html'),'utf8'),{url:'https://www.justinraypalmer.com/'+page+'.html'+(options.query||''),runScripts:'outside-only',pretendToBeVisual:true,virtualConsole});
 const w=dom.window,raf=new Map(),observers=[];let frameId=0,drawCalls=0;
 if(options.paused)w.localStorage.setItem('jp-motion','paused');
 w.matchMedia=query=>({get matches(){return query.includes('reduced-motion')?!!options.reduced:query.includes('pointer: coarse')?!!options.landscape:query.includes('900px')?!!options.phone:false},addEventListener(){},removeEventListener(){}});
 w.requestAnimationFrame=fn=>{const id=++frameId;raf.set(id,fn);return id};w.cancelAnimationFrame=id=>raf.delete(id);
 w.ResizeObserver=class{constructor(fn){this.fn=fn}observe(){this.fn()}unobserve(){}};
 w.IntersectionObserver=class{constructor(fn){this.fn=fn;observers.push(this)}observe(el){this.el=el;this.fn([{target:el,isIntersecting:true}])}unobserve(){}disconnect(){}};
 const defaultRect=w.HTMLElement.prototype.getBoundingClientRect;if(options.chartWidth)w.HTMLElement.prototype.getBoundingClientRect=function(){return this.id==='volume-chart'?{width:options.chartWidth,height:250,left:0,top:0}:defaultRect.call(this)};
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'));};
 for(const file of [...w.document.querySelectorAll('script[src]')].map(el=>new URL(el.src).pathname.split('/').pop()))vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),dom.getInternalVMContext(),{filename:file});
 return {w,doc:w.document,raf,observers,errors,drawCalls:()=>drawCalls,frame(now){const current=[...raf.values()];raf.clear();for(const fn of current)fn(now)},close(){dom.window.close()}};
}
test('every page initializes with semantic navigation and unique IDs',()=>{for(const page of ['index','visuals','platform','resume']){const ui=setup(page);assert.deepEqual(ui.errors,[]);const ids=[...ui.doc.querySelectorAll('[id]')].map(el=>el.id);assert.equal(new Set(ids).size,ids.length);assert.equal(ui.doc.querySelectorAll('h1').length,1);assert.equal(ui.doc.querySelectorAll('nav[aria-label="Main navigation"] a').length,3);assert.equal(ui.doc.querySelector('canvas,.search-trigger'),null);ui.close()}});
test('dashboard links restore filters, metric and service totals consistently',()=>{const ui=setup('visuals',{query:'?service=Identity&days=7&metric=latency&sort=name'}),{doc,w}=ui;assert.equal(doc.querySelector('#service').value,'Identity');assert.equal(doc.querySelector('#chart-metric').value,'latency');assert.equal(doc.querySelector('#requests').title,'470,013 service requests');assert.equal(doc.querySelectorAll('#service-table tr').length,5);assert.equal(doc.querySelectorAll('#service-table tr[data-selected=true]').length,1);assert.equal(doc.querySelector('#metric-title').textContent,'Response time');assert.match(doc.querySelector('#volume-chart title').textContent,/Average latency/);const select=doc.querySelector('#chart-metric');select.value='errors';select.dispatchEvent(new w.Event('change'));assert.match(w.location.search,/metric=errors/);assert.equal(doc.querySelector('#metric-title').textContent,'Failed requests');doc.querySelector('#reset-filters').click();assert.equal(doc.querySelectorAll('#service-table tr').length,5);assert.equal(doc.querySelector('#chart-metric').value,'requests');assert.equal(doc.querySelector('[data-days="30"]').getAttribute('aria-pressed'),'true');ui.close()});
test('navigation disclosure closes with Escape and restores its control focus',()=>{const ui=setup(),{doc,w}=ui,button=doc.querySelector('#nav-toggle');assert.equal(button.getAttribute('aria-controls'),'main-navigation');assert.equal(button.getAttribute('aria-expanded'),'false');button.click();assert.equal(button.getAttribute('aria-expanded'),'true');assert.equal(doc.querySelector('.header').dataset.menuOpen,'true');doc.querySelector('#main-navigation a').focus();doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));assert.equal(button.getAttribute('aria-expanded'),'false');assert.equal(doc.activeElement,button);button.click();doc.querySelector('#profile-title').dispatchEvent(new w.Event('pointerdown',{bubbles:true}));assert.equal(button.getAttribute('aria-expanded'),'false');assert.deepEqual(ui.errors,[]);ui.close()});
test('narrow charts use the available width and service cards retain labeled metrics',()=>{const ui=setup('visuals',{chartWidth:227,query:'?service=Identity&days=7'}),{doc}=ui;const svg=doc.querySelector('#volume-chart svg');assert.equal(svg.getAttribute('viewBox'),'0 0 240 240');assert.equal(doc.querySelector('#requests').title,'470,013 service requests');assert.deepEqual([...doc.querySelectorAll('#service-table td')].map(td=>td.dataset.label),Array(5).fill(['Requests','Success','Avg. latency','Releases',undefined]).flat());assert.ok([...svg.querySelectorAll('text')].every(el=>el.classList.contains('chart-text')));assert.deepEqual(ui.errors,[]);ui.close()});
test('valid events complete the pipeline and produce a normalized payload',()=>{const ui=setup('platform',{paused:true});ui.doc.querySelector('#run-pipeline').click();assert.match(ui.doc.querySelector('#pipeline-status').textContent,/All four stages completed/);const result=JSON.parse(ui.doc.querySelector('#event-code').textContent);assert.equal(result.total,129);assert.equal(result.destination,'analytics.orders');assert.equal(ui.doc.querySelectorAll('[data-status="complete"]').length,4);assert.equal(ui.doc.querySelector('#run-pipeline').disabled,false);ui.close()});
test('invalid events are isolated with their reasons and never produce downstream output',()=>{const ui=setup('platform',{paused:true}),{doc}=ui;doc.querySelector('[data-event-preset=invalid]').click();assert.match(doc.querySelector('#pipeline-status').textContent,/Isolated/);assert.equal(doc.querySelectorAll('[data-status="skipped"]').length,1);assert.match(doc.querySelector('#event-code').textContent,/nonnegative safe integer/);assert.equal(JSON.parse(doc.querySelector('#event-code').textContent).status,'dead-letter');assert.equal(doc.querySelector('#event-delivered').textContent,'0');assert.equal(doc.querySelector('#event-rejected').textContent,'1');assert.equal(doc.querySelectorAll('[data-dead-letter]').length,1);doc.querySelector('[data-stage="2"]').click();assert.equal(JSON.parse(doc.querySelector('#event-code').textContent).status,'skipped');assert.equal(doc.querySelector('#run-pipeline').disabled,false);ui.close()});

test('the profile, contact, resume, and focused reliability example are linked without scripts', () => {
 const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
 const doc = dom.window.document;
 assert.equal(doc.querySelectorAll('#capabilities section').length, 2);
 assert.ok(doc.querySelector('#approach h2'));
 assert.ok(doc.querySelector('nav[aria-label="Main navigation"] a[href="/resume"]'));
 assert.ok(doc.querySelector('nav[aria-label="Main navigation"] a[href="/contact"]'));
 assert.ok(doc.querySelector('footer a[href="/privacy"]'));
 const examples = doc.querySelectorAll('main a[href^="/visuals"], main a[href^="/platform"]');
 assert.equal(examples.length, 2);
 assert.equal(examples[1].getAttribute('href'),'/platform#playground');
 assert.match(doc.querySelector('.studio-event-plate figcaption').textContent,/Valid order\s+Delivered\s+Invalid amount\s+Set aside/);
 assert.equal(doc.querySelector('.opening-copy a').getAttribute('href'),'#capabilities');
 const example = new URL(examples[0].getAttribute('href'), 'https://example.test');
 assert.equal(example.pathname, '/visuals');
 assert.equal(example.hash, '#dependencies');
 const simulation = setup('visuals', {query: example.search});
 assert.equal(simulation.doc.querySelector('[data-atlas-scenario="latency"]').getAttribute('aria-pressed'), 'true');
 assert.equal(simulation.doc.querySelector('#latency-delta').value, '150');
 simulation.close();
 dom.window.close();
});

test('the public profile generalizes assignments and keeps verifiable career context', () => {
 for (const page of ['index', 'resume', 'visuals', 'platform']) {
  const dom = new JSDOM(fs.readFileSync(path.join(root, page + '.html'), 'utf8'));
  const doc = dom.window.document, copy = doc.querySelector('main').textContent;
  assert.doesNotMatch(copy, /25 fact tables|90 dimensions|VM quarantine|PL\/SQL|\$3 million|millions of audit records|workforce planning application/i);
  if (page === 'resume') {
   assert.match(copy, /U.S. Department of the Treasury/);
   assert.match(copy, /Internal Revenue Service/);
   assert.equal(doc.querySelectorAll('.experience').length, 3);
   assert.ok(doc.querySelector('#examples a[href="/visuals"]'));
   assert.ok(doc.querySelector('#examples a[href="/platform"]'));
  } else {
   assert.doesNotMatch(copy, /Treasury|Internal Revenue Service/);
  }
  dom.window.close();
 }
});
test('theme changes persist and dashboard colors update without losing filters',()=>{const ui=setup('visuals',{query:'?service=Identity&days=7'}),{doc,w}=ui;doc.querySelector('#theme').click();assert.equal(doc.documentElement.dataset.theme,'dark');assert.equal(w.localStorage.getItem('jp-theme'),'dark');assert.equal(doc.querySelector('#service').value,'Identity');assert.equal(doc.querySelector('#requests').title,'470,013 service requests');doc.querySelector('#theme').click();assert.equal(w.localStorage.getItem('jp-theme'),'light');ui.close()});
test('resume printing uses the browser and retains printable contact identity',()=>{const ui=setup('resume');let called=false;ui.w.print=()=>{called=true};ui.doc.querySelector('#print-resume').click();assert.equal(called,true);assert.match(ui.doc.querySelector('.print-contact').textContent,/Justin Palmer.*justinraypalmer\.com\/contact/);assert.ok(ui.doc.querySelector('a[href="/resume/jrp_resume_20260128.docx"]'));ui.close()});


test('dependency selection coordinates all views and preserves keyboard focus',()=>{
 const ui=setup('visuals'),{doc,w}=ui;const node=doc.querySelector('[data-map-node="identity"]');node.focus();node.click();assert.equal(doc.activeElement.dataset.mapNode,'identity');assert.equal(doc.querySelector('#service').value,'Identity');assert.equal(doc.querySelector('#inspector-title').textContent,'Identity');assert.match(w.location.search,/service=Identity/);assert.equal(doc.querySelectorAll('#service-table tr[data-selected=true]').length,1);assert.equal(doc.querySelector('#atlas-error').hidden,true);ui.close();
});
test('what-if controls change model output and preserve the observed metrics',()=>{
 const ui=setup('visuals'),{doc,w}=ui;const requests=doc.querySelector('#requests').textContent,latency=doc.querySelector('#latency').textContent;const slider=doc.querySelector('#latency-delta');slider.value='100';slider.dispatchEvent(new w.Event('input'));assert.equal(doc.querySelector('#delta-output').textContent,'+100 ms');assert.match(doc.querySelector('#scenario-insight').textContent,/69.5 ms/);assert.equal(doc.querySelector('#requests').textContent,requests);assert.equal(doc.querySelector('#latency').textContent,latency);assert.match(w.location.search,/delta=100/);doc.querySelector('[data-map-node="observe"]').click();assert.equal(doc.querySelector('#modeled-impact').textContent.trim().startsWith('+'),true);assert.match(doc.querySelector('#scenario-insight').textContent,/asynchronous/);assert.equal(doc.querySelector('#affected-count').textContent,'0');ui.close();
});
test('incident investigation applies a coherent day filter that can be cleared',()=>{
 const ui=setup('visuals'),{doc}=ui;doc.querySelector('#investigate').click();assert.equal(doc.querySelector('#service').value,'Storage');assert.equal(doc.querySelector('#latency').textContent,'276 ms');assert.equal(doc.querySelector('#requests').title,'55,781 service requests');assert.equal(doc.querySelector('#clear-date').hidden,false);assert.match(doc.querySelector('#selection-summary').textContent,/1 synthetic daily record$/);doc.querySelector('#clear-date').click();assert.equal(doc.querySelector('#clear-date').hidden,true);assert.equal(doc.activeElement.id,'inspect-day');assert.match(doc.querySelector('#selection-summary').textContent,/7 synthetic daily records/);ui.close();
});
test('service search has a safe useful empty state and a focused recovery action',()=>{
 const ui=setup('visuals'),{doc,w}=ui;const search=doc.querySelector('#service-search');search.value='<img src=x onerror=alert(1)>';search.dispatchEvent(new w.Event('input'));assert.equal(doc.querySelector('#service-table').children.length,0);assert.equal(doc.querySelector('#explorer-empty').hidden,false);assert.equal(doc.querySelector('#explorer-empty img'),null);doc.querySelector('#clear-search').click();assert.equal(doc.querySelectorAll('#service-table tr').length,5);assert.equal(doc.activeElement.id,'service-search');search.value='infrastructure';search.dispatchEvent(new w.Event('input'));assert.equal(doc.querySelectorAll('#service-table tr').length,1);assert.match(doc.querySelector('#service-table').textContent,/Storage/);ui.close();
});
test('service dialog supports relationship drilldown, focus action, and opener restoration',()=>{
 const ui=setup('visuals'),{doc}=ui;const opener=doc.querySelector('[data-details="data"]');opener.click();assert.equal(doc.querySelector('#service-dialog').open,true);assert.equal(doc.querySelector('#detail-title').textContent,'Data Platform');doc.querySelector('[data-related="storage"]').click();assert.equal(doc.querySelector('#detail-title').textContent,'Storage');doc.querySelector('#focus-service').click();assert.equal(doc.querySelector('#service-dialog').open,false);assert.equal(doc.querySelector('#service').value,'Storage');doc.querySelector('#open-details').click();doc.querySelector('#close-details').click();assert.equal(doc.activeElement.id,'open-details');ui.close();
});
test('URL restoration includes the selected day, model and safe table search',()=>{
 const ui=setup('visuals',{query:'?service=Storage&days=7&date=2026-10-08&metric=latency&focus=storage&delta=125&q=infra'}),{doc,w}=ui;assert.equal(doc.querySelector('#latency').textContent,'276 ms');assert.equal(doc.querySelector('#latency-delta').value,'125');assert.equal(doc.querySelector('#service-search').value,'infra');assert.equal(doc.querySelectorAll('#service-table tr').length,1);w.history.replaceState(null,'','?service=Identity&days=7');w.dispatchEvent(new w.PopStateEvent('popstate'));assert.equal(doc.querySelector('#service').value,'Identity');assert.equal(doc.querySelector('#service-search').value,'');assert.equal(doc.querySelector('#requests').title,'470,013 service requests');ui.close();
});
test('exports contain exactly the selected observed records and label their provenance',()=>{
 const ui=setup('visuals',{query:'?service=Storage&days=7&date=2026-10-08&delta=300'}),{doc,w}=ui;let blob,download;w.Blob=class{constructor(parts){blob=parts.join('')}};w.URL.createObjectURL=()=> 'blob:demo';w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){download=this.download};doc.querySelector('#export-data').click();const rows=blob.split('\r\n');assert.equal(rows.length,2);assert.equal(rows[1],'synthetic,2026-10-08,Storage,55781,642,276,0');assert.match(download,/synthetic-2026-10-08/);ui.close();
});
test('daily chart inspection exposes exact values and focuses every analytical view',()=>{
 const ui=setup('visuals'),{doc,w}=ui;const slider=doc.querySelector('#inspect-day');slider.value='23';slider.dispatchEvent(new w.Event('input'));assert.match(slider.getAttribute('aria-valuetext'),/Oct 8/);doc.querySelector('#focus-day').click();assert.match(doc.querySelector('#selection-summary').textContent,/Oct 8/);assert.match(doc.querySelector('#selection-summary').textContent,/5 synthetic daily records/);assert.match(w.location.search,/date=2026-10-08/);ui.close();
});

test('Atlas has no serious semantic accessibility violations, including the service dialog',async()=>{
 const ui=setup('visuals'),{w,doc}=ui;w.eval(require('axe-core').source);
 const options={runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']},rules:{'color-contrast':{enabled:false}}};
 const result=await w.axe.run(doc,options);assert.equal(result.violations.length,0,JSON.stringify(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))));
 doc.querySelector('[data-details="storage"]').click();const dialogResult=await w.axe.run(doc,options);assert.equal(dialogResult.violations.length,0,JSON.stringify(dialogResult.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))));ui.close();
});

test('reduced motion retains the full Atlas workflow and live chart values',()=>{const ui=setup('visuals',{reduced:true});ui.doc.querySelector('#investigate').click();assert.equal(ui.doc.querySelector('#latency').textContent,'276 ms');assert.equal(ui.doc.querySelector('#atlas-error').hidden,true);assert.equal(ui.raf.size,0);ui.close()});
test('keyboard focus survives cross filtering from a failure contribution',()=>{const ui=setup('visuals'),b=ui.doc.querySelector('.failure-row[data-service="storage"]');b.focus();b.click();assert.equal(ui.doc.activeElement.dataset.service,'storage');assert.ok(ui.doc.activeElement.classList.contains('failure-row'));ui.close()});

test('journey scenarios change derived measures and reveal rejected provenance without altering telemetry',()=>{
 const ui=setup('visuals',{query:'?service=API+Gateway&days=7&date=2026-10-14'}),{doc,w}=ui,requests=doc.querySelector('#requests').textContent;
 assert.equal(doc.querySelector('#journey-total').textContent,'$1,729.00');
 const scenario=doc.querySelector('#journey-scenario');scenario.value='drift';scenario.dispatchEvent(new w.Event('change'));
 assert.equal(doc.querySelector('#journey-total').textContent,'$1,340.50');assert.equal(doc.querySelector('#journey-orders').textContent,'9');
 doc.querySelector('#journey-ledger [data-event="3"]').click();assert.match(doc.querySelector('#journey-code').textContent,/quarantined/);assert.match(doc.querySelector('#journey-code').textContent,/safe integer/);
 assert.equal(doc.activeElement.dataset.event,'3');assert.equal(doc.querySelector('#requests').textContent,requests);
 scenario.value='retry';scenario.dispatchEvent(new w.Event('change'));doc.querySelector('#journey-ledger [data-event="10"]').click();assert.match(doc.querySelector('#journey-code').textContent,/skipped/);
 assert.equal(doc.querySelector('#journey-total').textContent,'$0.00');doc.querySelector('#journey-clear-selection').click();assert.equal(doc.querySelector('#journey-total').textContent,'$1,356.00');assert.deepEqual(ui.errors,[]);ui.close();
});
test('journey share state survives analytical filters, browser navigation and reset',()=>{
 const ui=setup('visuals',{query:'?journey=drift&stage=1&event=7'}),{doc,w}=ui;
 assert.equal(doc.querySelector('#journey-scenario').value,'drift');assert.match(doc.querySelector('#journey-code').textContent,/USD/);
 doc.querySelector('[data-days="7"]').click();assert.match(w.location.search,/journey=drift/);assert.match(w.location.search,/stage=1/);assert.match(w.location.search,/event=0/);
 w.history.replaceState(null,'','?journey=retry&stage=2&event=10');w.dispatchEvent(new w.PopStateEvent('popstate'));assert.match(doc.querySelector('#journey-code').textContent,/skipped/);
 doc.querySelector('#reset-filters').click();assert.equal(doc.querySelector('#journey-scenario').value,'clean');assert.equal(doc.querySelector('#journey-total').textContent,'$350,589.69');ui.close();
});
test('matrix keyboard movement and selection coordinate the exact service and day',()=>{
 const ui=setup('visuals'),{doc,w}=ui;let cell=doc.querySelector('[data-cell="49"]');cell.focus();cell.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
 assert.equal(doc.activeElement.dataset.cell,'50');doc.activeElement.click();assert.equal(doc.querySelector('#service').value,'Storage');assert.match(doc.querySelector('#selection-summary').textContent,/Oct 9/);
 assert.equal(doc.activeElement.dataset.cell,'50');assert.match(doc.querySelector('#matrix-readout').textContent,/250 failed/);
 doc.querySelector('[data-days="7"]').click();assert.equal(doc.querySelectorAll('[data-cell]').length,35);assert.equal(doc.querySelectorAll('[data-cell][tabindex="0"]').length,1);ui.close();
});
test('command menu supports query, arrow keys, safe empty state, navigation and focus return',async()=>{
 const ui=setup('visuals'),{doc,w}=ui;const opener=doc.querySelector('#open-command');opener.focus();opener.click();assert.equal(doc.querySelector('#command-dialog').open,true);assert.equal(doc.activeElement.id,'command-search');
 const input=doc.querySelector('#command-search');input.value='<img>';input.dispatchEvent(new w.Event('input'));assert.ok(doc.querySelector('.command-empty'));assert.equal(doc.querySelector('#command-results img'),null);
 input.value='data journey';input.dispatchEvent(new w.Event('input'));input.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}));assert.equal(doc.activeElement.dataset.command,'0');doc.activeElement.click();assert.equal(w.location.hash,'#journey');assert.equal(doc.activeElement.id,'journey-title');
 opener.focus();opener.click();doc.querySelector('#close-command').click();assert.equal(doc.activeElement,opener);
 doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true,cancelable:true}));assert.equal(doc.querySelector('#command-dialog').open,true);
 w.eval(require('axe-core').source);const result=await w.axe.run(doc,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']},rules:{'color-contrast':{enabled:false}}});assert.equal(result.violations.length,0,JSON.stringify(result.violations.map(v=>v.id)));ui.close();
});
test('reduced motion replay is immediate, inspectable and schedules no animation',()=>{
 const ui=setup('visuals',{reduced:true}),{doc}=ui;doc.querySelector('#journey-replay').click();assert.equal(doc.querySelector('#journey-progress').textContent,'5 of 5');assert.equal(doc.querySelector('#journey-canvas').dataset.replaying,'false');doc.querySelector('[data-journey-stage="0"]').focus();doc.querySelector('[data-journey-stage="0"]').click();assert.equal(doc.activeElement.dataset.journeyStage,'0');assert.match(doc.querySelector('#journey-code').textContent,/totalCents/);ui.close();
});


test('replay can be paused and scenario changes cancel an in-flight sequence',()=>{
 const ui=setup('visuals'),{doc,w}=ui;const timers=new Map();let id=0;w.setTimeout=fn=>{timers.set(++id,fn);return id};w.clearTimeout=key=>timers.delete(key);
 doc.querySelector('#journey-replay').click();assert.equal(doc.querySelector('#journey-progress').textContent,'1 of 5 · Replaying');assert.equal(timers.size,1);
 const advance=[...timers.values()][0];timers.clear();advance();assert.equal(doc.querySelector('#journey-progress').textContent,'2 of 5 · Replaying');
 doc.querySelector('#journey-replay').click();assert.equal(timers.size,0);assert.equal(doc.querySelector('#journey-progress').textContent,'2 of 5');
 doc.querySelector('#journey-replay').click();const scenario=doc.querySelector('#journey-scenario');scenario.value='retry';scenario.dispatchEvent(new w.Event('change'));assert.equal(timers.size,0);assert.equal(doc.querySelector('#journey-progress').textContent,'5 of 5');assert.equal(doc.querySelector('#journey-total').textContent,'$274,956.27');ui.close();
});

test('scenario comparison derives exact outcomes and opens the first exclusion with URL state and focus',()=>{
 const ui=setup('visuals',{query:'?service=API+Gateway&days=7&date=2026-10-14'}),{doc,w}=ui;const before=doc.querySelector('#requests').textContent;
 assert.equal(doc.querySelectorAll('[data-compare-scenario]').length,3);
 assert.match(doc.querySelector('[data-compare-scenario=drift]').textContent,/9 accepted · 3 quarantined · 0 duplicates/);
 assert.match(doc.querySelector('[data-compare-scenario=drift]').textContent,/\$1,340\.50/);
 doc.querySelector('[data-compare-scenario=drift]').click();assert.match(w.location.search,/journey=drift/);assert.match(w.location.search,/event=3/);assert.match(w.location.search,/stage=4/);assert.match(doc.querySelector('#journey-code').textContent,/quarantined/);assert.equal(doc.activeElement.id,'journey-stage-title');
 doc.querySelector('[data-compare-scenario=retry]').click();assert.match(doc.querySelector('#journey-code').textContent,/skipped/);assert.match(w.location.search,/event=10/);assert.match(doc.querySelector('#journey-total').textContent,/1,356\.00/);
 assert.equal(doc.querySelectorAll('[data-compare-scenario][aria-pressed=true]').length,1);assert.equal(doc.querySelector('#requests').textContent,before);
 doc.querySelector('#reset-filters').click();assert.equal(doc.querySelector('[data-compare-scenario=clean]').getAttribute('aria-pressed'),'true');ui.close();
});
test('the homepage has no WCAG semantic accessibility violations',async()=>{
 const ui=setup('index'),{doc,w}=ui;w.eval(require('axe-core').source);
 const result=await w.axe.run(doc,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']},rules:{'color-contrast':{enabled:false}}});assert.equal(result.violations.length,0,JSON.stringify(result.violations.map(v=>v.id)));ui.close();
});

test('order intelligence recalculates for service, period, day slider, map and reset selections',()=>{
 const ui=setup('visuals'),{doc,w}=ui;
 assert.equal(doc.querySelector('#journey-orders').textContent,'1,800');
 const initial=doc.querySelector('#journey-total').textContent;
 const service=doc.querySelector('#service');service.value='Identity';service.dispatchEvent(new w.Event('change'));
 assert.equal(doc.querySelector('#journey-orders').textContent,'360');assert.notEqual(doc.querySelector('#journey-total').textContent,initial);
 doc.querySelector('[data-days="7"]').click();assert.equal(doc.querySelector('#journey-orders').textContent,'84');
 assert.equal(doc.querySelector('#journey-total').textContent,'$15,867.06');
 const slider=doc.querySelector('#inspect-day');slider.value='0';slider.dispatchEvent(new w.Event('input'));
 assert.equal(doc.querySelector('#journey-orders').textContent,'12');assert.match(doc.querySelector('#journey-scope').textContent,/Oct 8/);
 doc.querySelector('[data-map-node="storage"]').click();assert.equal(doc.querySelector('#journey-total').textContent,'$2,579.67');
 doc.querySelector('#reset-filters').click();assert.equal(doc.querySelector('#journey-total').textContent,initial);assert.equal(doc.querySelector('#journey-orders').textContent,'1,800');assert.deepEqual(ui.errors,[]);ui.close();
});
test('delivery selection filters measures, stages expose processing state, and clearing retains workspace filters',()=>{
 const ui=setup('visuals',{query:'?service=API+Gateway&days=7&date=2026-10-14'}),{doc,w}=ui;
 doc.querySelector('#journey-ledger [data-event="0"]').click();assert.equal(doc.querySelector('#journey-total').textContent,'$129.00');assert.equal(doc.querySelector('#journey-orders').textContent,'1');assert.match(w.location.search,/order=selected/);assert.match(doc.querySelector('[data-journey-stage="0"]').textContent,/1 delivery/);assert.match(doc.querySelector('[data-journey-stage="4"]').textContent,/1 order/);
 doc.querySelector('#journey-contributions [data-event="1"]').click();assert.equal(doc.querySelector('#journey-total').textContent,'$84.50');
 doc.querySelector('[data-journey-stage="0"]').click();assert.equal(doc.querySelector('#journey-total').textContent,'Pending');assert.equal(doc.querySelector('#journey-count-label').textContent,'Received deliveries');
 doc.querySelector('[data-journey-stage="4"]').click();assert.equal(doc.querySelector('#journey-total').textContent,'$84.50');
 doc.querySelector('#journey-clear-selection').click();assert.equal(doc.querySelector('#journey-total').textContent,'$1,729.00');assert.equal(doc.querySelector('#journey-clear-selection').hidden,true);assert.equal(doc.querySelector('#service').value,'API Gateway');assert.doesNotMatch(w.location.search,/order=selected/);ui.close();
});
test('scoped order URLs, history, paging, comparison and exclusions stay coordinated',()=>{
 const ui=setup('visuals',{query:'?service=Storage&days=7&date=2026-10-08&journey=drift&stage=4&event=399&order=selected'}),{doc,w}=ui;
 assert.equal(doc.querySelector('#journey-total').textContent,'$0.00');assert.equal(doc.querySelector('#journey-orders').textContent,'0');assert.match(doc.querySelector('#journey-code').textContent,/quarantined/);
 doc.querySelector('#journey-clear-selection').click();assert.equal(doc.querySelector('#journey-total').textContent,'$2,000.03');
 assert.match(doc.querySelector('[data-compare-scenario=drift]').textContent,/9 accepted · 3 quarantined/);
 const date=doc.querySelector('#clear-date');date.click();assert.equal(doc.querySelector('#journey-orders').textContent,'63');
 doc.querySelector('#journey-page-next').click();assert.match(doc.querySelector('#journey-page').textContent,/Page 2 of 7/);assert.equal(doc.querySelectorAll('#journey-ledger button').length,12);
 w.history.replaceState(null,'','?service=API+Gateway&days=7&date=2026-10-14&event=0&order=selected');w.dispatchEvent(new w.PopStateEvent('popstate'));
 assert.equal(doc.querySelector('#journey-total').textContent,'$129.00');assert.match(doc.querySelector('#journey-page').textContent,/Page 1 of 1/);
 const before=doc.querySelector('#journey-total').textContent;const delta=doc.querySelector('#latency-delta');delta.value='100';delta.dispatchEvent(new w.Event('input'));assert.equal(doc.querySelector('#journey-total').textContent,before);assert.match(w.location.search,/order=selected/);assert.deepEqual(ui.errors,[]);ui.close();
});
test('public Resume labels use plain lettering',()=>{
 for(const page of ['index','resume','contact','visuals','platform']){
  const dom=new JSDOM(fs.readFileSync(path.join(root,page+'.html'),'utf8'));
  assert.doesNotMatch(dom.window.document.documentElement.textContent,/r[ée]sum[é]/i);
  if(page==='resume')assert.match(dom.window.document.querySelector('main').textContent,/Download PDF/);
  dom.window.close();
 }
});


test('the shared masthead exposes the professional profile and identifies the current destination', () => {
 for (const page of ['index','visuals','platform','resume','contact','privacy']) {
  const dom = new JSDOM(fs.readFileSync(path.join(root, page + '.html'), 'utf8'));
  const doc = dom.window.document, nav = doc.querySelector('#main-navigation');
  assert.deepEqual([...nav.querySelectorAll('a')].map(a => a.textContent), ['Work','Resume','Contact']);
  assert.deepEqual([...nav.querySelectorAll('a')].map(a => a.getAttribute('href')), [page==='index'?'#capabilities':'/#capabilities','/resume','/contact']);
  assert.ok(doc.querySelector('a.skip[href="#main"]') && doc.querySelector('#main'));
  if (page==='resume'||page==='privacy') {
   const index=[...doc.querySelectorAll('.reading-index a')];
   assert.equal(index.length,4);
   for (const link of index) assert.ok(doc.getElementById(link.hash.slice(1)),link.hash);
  }
  if (page==='index') {
   assert.ok(doc.getElementById('approach'),'Previously shared approach bookmarks still work');
   const demo = doc.querySelector('#approach');
   assert.equal(demo.querySelector('.section-label').textContent, '01 / SIGNAL STUDY');
   assert.match(demo.querySelector('.approach-copy p').textContent, /simulated 150 ms storage slowdown/);
   const actions = [...demo.querySelectorAll('a, button')];
   assert.equal(actions.length,3,'Signal has scenario, reset and full simulation controls');
   assert.deepEqual(actions.map(a=>a.textContent.trim()),['Add 150 ms','Reset','Open the full simulation']);
   const destination=new URL(actions[2].getAttribute('href'),'https://www.justinraypalmer.com/');
   assert.equal(destination.pathname,'/visuals');
   assert.equal(destination.searchParams.get('focus'),'storage');
   assert.equal(destination.searchParams.get('delta'),'150');
   assert.equal(destination.hash,'#dependencies');
  }
  const active = [...doc.querySelectorAll('.public-head a[aria-current=page],.public-foot a[aria-current=page]')];
  const expected = {index:'/', resume:'/resume', contact:'/contact', privacy:'/privacy'}[page];
  assert.deepEqual(active.map(a => a.getAttribute('href')), expected ? [expected] : []);
  dom.window.close();
 }
});

test('resume includes experience, technical depth, education, credentials, and both file formats', () => {
 const ui = setup('resume'), {doc} = ui;
 assert.deepEqual([...doc.querySelectorAll('.background-section h2')].map(x => x.textContent), ['Experience','Technical expertise','Education','Credentials']);
 assert.equal(doc.querySelectorAll('.experience .employer').length, 3);
 assert.deepEqual([...doc.querySelectorAll('.actions [download]')].map(a => a.href.split('.').at(-1)), ['pdf','docx']);
 assert.equal(doc.querySelectorAll('.credential-list li').length, 3);
 assert.deepEqual(ui.errors, []); ui.close();
});
test('guided Atlas scenarios replace stale state and produce reproducible views and announcements',()=>{
 const ui=setup('visuals',{query:'?service=Identity&days=90&date=2026-10-08&delta=275&q=missing&journey=drift&event=396&order=selected'}),{w,doc}=ui;
 doc.querySelector('[data-atlas-scenario=slowdown]').click();let state=w.AtlasEngine.parse(w.location.search);assert.equal(state.days,7);assert.equal(state.service,'Storage');assert.equal(state.date,'2026-10-08');assert.equal(state.delta,0);assert.equal(doc.querySelector('#affected-count').textContent,'3');assert.equal(doc.querySelector('#latency').textContent,'276 ms');assert.equal(doc.querySelector('#service-search').value,'');assert.doesNotMatch(w.location.search,/order=selected|journey=drift/);assert.match(doc.querySelector('#atlas-scenario-status').textContent,/three callers/);
 doc.querySelector('[data-atlas-scenario=latency]').click();state=w.AtlasEngine.parse(w.location.search);assert.equal(state.service,'all');assert.equal(state.days,30);assert.equal(state.date,'');assert.equal(state.delta,150);assert.match(doc.querySelector('#scenario-insight').textContent,/104.3 ms/);assert.equal(doc.querySelectorAll('[data-atlas-scenario][aria-pressed=true]').length,1);
 doc.querySelector('[data-atlas-scenario=slo]').click();state=w.AtlasEngine.parse(w.location.search);assert.equal(state.metric,'errors');assert.equal(state.sort,'success');assert.equal(state.delta,0);assert.match(doc.querySelector('#budget-note').textContent,/error budget used/);assert.equal(doc.querySelector('#atlas-scenario-status').getAttribute('aria-live'),'polite');
 doc.querySelector('#scenario-reset').click();assert.equal(w.AtlasEngine.parse(w.location.search).metric,'requests');assert.equal(doc.querySelectorAll('[data-atlas-scenario][aria-pressed=true]').length,0);assert.equal(doc.querySelector('#journey-orders').textContent,'1,800');assert.deepEqual(ui.errors,[]);ui.close();
});
test('Atlas error descriptions are absent from static DOM until actual failure',()=>{
 const html=fs.readFileSync(path.join(root,'visuals.html'),'utf8'),dom=new JSDOM(html);assert.equal(dom.window.document.querySelector('#atlas-error').textContent,'');assert.equal(dom.window.document.querySelector('#journey-error').textContent,'');assert.doesNotMatch(html,/workspace could not initialize|demonstration could not initialize/);dom.window.close();
 const ui=setup('visuals');ui.w.AtlasEngine=undefined;ui.w.eval(fs.readFileSync(path.join(root,'atlas.js'),'utf8'));assert.equal(ui.doc.querySelector('#atlas-error').hidden,false);assert.match(ui.doc.querySelector('#atlas-error').textContent,/couldn’t start/);assert.ok(ui.doc.querySelector('#atlas-error a'));ui.close();
});

test('burst scenarios reconcile 100 events, support inspection and paging, and reset cleanly',()=>{
 const ui=setup('platform',{reduced:true}),{doc}=ui;doc.querySelector('[data-event-preset=burst]').click();assert.equal(doc.querySelector('#event-received').textContent,'100');assert.equal(doc.querySelector('#event-delivered').textContent,'80');assert.equal(doc.querySelector('#event-rejected').textContent,'10');assert.equal(doc.querySelector('#event-duplicates').textContent,'10');assert.equal(doc.querySelectorAll('[data-receipt]').length,10);assert.equal(doc.querySelectorAll('[data-dead-letter]').length,10);assert.match(doc.querySelector('#pipeline-status').textContent,/Batch complete/);assert.equal(doc.querySelector('#pipeline-status').getAttribute('aria-live'),'polite');
 doc.querySelector('[data-receipt="9"]').click();assert.equal(JSON.parse(doc.querySelector('#event-code').textContent).status,'duplicate');assert.equal(doc.querySelectorAll('[data-receipt][aria-pressed=true]').length,1);doc.querySelector('#event-next').click();assert.equal(doc.querySelector('#event-page').textContent,'11–20 of 100');assert.equal(doc.querySelector('#event-delivered').textContent,'80');doc.querySelector('[data-dead-letter="96"]').click();assert.equal(doc.querySelector('#event-page').textContent,'91–100 of 100');assert.match(doc.querySelector('#event-selection').textContent,/burst-096/);assert.equal(JSON.parse(doc.querySelector('#event-code').textContent).output,undefined);
 doc.querySelector('#run-pipeline').click();assert.equal(doc.querySelector('#event-received').textContent,'100');assert.equal(doc.querySelector('#event-page').textContent,'1–10 of 100');doc.querySelector('[data-event-preset=valid]').click();assert.equal(doc.querySelector('#event-received').textContent,'1');assert.equal(doc.querySelector('#event-rejected').textContent,'0');doc.querySelector('#event-reset').click();assert.equal(doc.querySelector('#event-received').textContent,'0');assert.equal(doc.querySelectorAll('[data-dead-letter]').length,0);assert.equal(doc.querySelectorAll('[data-receipt]').length,0);assert.equal(doc.querySelectorAll('[data-event-preset][aria-pressed=true]').length,0);assert.deepEqual(ui.errors,[]);assert.equal(ui.raf.size,0);ui.close();
});
test('background and event workspace have no WCAG semantic accessibility violations',async()=>{
 for(const page of ['index','resume','platform']){const ui=setup(page),{doc,w}=ui;if(page==='platform')doc.querySelector('[data-event-preset=burst]').click();w.eval(require('axe-core').source);const result=await w.axe.run(doc,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']},rules:{'color-contrast':{enabled:false}}});assert.equal(result.violations.length,0,JSON.stringify(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))));ui.close();}
});

// The landing page intentionally presents links, not a second simulation surface.
test('minimal homepage stays usable with reduced motion without loading the lab engines',()=>{
 const ui=setup('index',{reduced:true}),{doc}=ui;
 assert.equal(ui.raf.size,0);
 assert.equal(doc.querySelector('script[src*="atlas-engine"],script[src*="lab-previews"],script[src*="studio.js"]'),null);
 assert.equal(doc.querySelectorAll('#capabilities section').length,2);
 assert.ok(doc.querySelector('.opening-art img[width][height][srcset]'));
 assert.equal(doc.querySelector('.opening-copy').children.length,2);
 assert.equal(doc.querySelector('.opening-study-link').getAttribute('href'),'#capabilities');
 assert.equal(doc.querySelector('.opening-copy > h1 em').textContent,'Applied AI.');
 assert.equal(doc.querySelector('nav a[href="#capabilities"]').textContent,'Work');
 assert.equal(doc.querySelector('#capabilities').getAttribute('aria-label'),'Selected work');
 assert.deepEqual(ui.errors,[]);ui.close();
});

test('the copper reveal unfolds on normal scroll without stealing an action',()=>{
 for(const phone of [false,true]){
  const ui=setup('index',{phone}),{w,doc}=ui,figure=doc.querySelector('[data-copper-signal]'),plate=figure.querySelector('.signal-plate');
  let y=900;
  w.innerHeight=800;
  // The simulated viewport reaches the same element at the same scroll distance.
  plate.getBoundingClientRect=()=>({top:y});
  const path=figure.querySelector('[data-ribs] path:nth-child(2)'),diagram=path.getAttribute('d');
  ui.frame(0);assert.equal(figure.dataset.signalStage,'ribs');const start=path.getAttribute('d');assert.notEqual(start,diagram);
  y=phone?625:545;w.dispatchEvent(new w.Event('scroll'));ui.frame(100);assert.equal(figure.dataset.signalStage,'unfolding');assert.notEqual(path.getAttribute('d'),start);
  y=phone?490:390;w.dispatchEvent(new w.Event('scroll'));for(let t=200;t<=650;t+=16)ui.frame(t);assert.equal(figure.dataset.signalStage,'network');assert.equal(path.getAttribute('d'),diagram);
  assert.match(figure.querySelector('figcaption').textContent,/Storage/);
  assert.equal(doc.querySelectorAll('#approach a').length,1);
  assert.equal(doc.querySelectorAll('#approach button').length,2);
  assert.ok(figure.closest('section').compareDocumentPosition(doc.querySelector('#work')) & w.Node.DOCUMENT_POSITION_FOLLOWING);
  ui.close();
 }
});
test('the reduced-motion version keeps the complete diagram without scheduling animation',()=>{
 const ui=setup('index',{reduced:true}),figure=ui.doc.querySelector('[data-copper-signal]');
 assert.equal(figure.dataset.signalStage,'still');
 assert.equal(ui.raf.size,0);
 assert.match(figure.querySelector('figcaption').textContent,/API gateway/);
 const pathBefore=figure.querySelector('[data-ribs] path').getAttribute('d');
 ui.w.dispatchEvent(new ui.w.Event('scroll'));ui.frame(100);
 assert.equal(figure.querySelector('[data-ribs] path').getAttribute('d'),pathBefore);
 ui.close();
});

test('the hero builds individual copper parts and seats them through normal, reversible scrolling',()=>{
 for(const phone of [false,true]){
  const ui=setup('index',{phone}),{w,doc}=ui;
  const art=doc.querySelector('[data-copper-origin]'),assembly=art.querySelector('[data-copper-assembly]'),image=art.querySelector('img');
  w.innerHeight=800;
  art.getBoundingClientRect=()=>({top:(phone?410:160)-w.scrollY});
  let now=0;
  function scroll(y,frames=1){Object.defineProperty(w,'scrollY',{configurable:true,value:y});w.dispatchEvent(new w.Event('scroll'));while(frames--)ui.frame(now+=16)}
  scroll(0);assert.equal(art.dataset.assemblyStage,'rest');assert.equal(assembly.querySelectorAll('.copper-piece').length,14);
  assert.equal(art.dataset.assemblyMode,'drawn');
  assert.equal(assembly.querySelectorAll('.copper-piece .copper-brush').length,14);
  const part=assembly.querySelector('.copper-piece'),apart=part.getAttribute('transform');
  const layers=()=>[...assembly.querySelectorAll('.copper-piece')].map(node=>Number(node.getAttribute('opacity')));
  const initial=layers();
  assert.equal(initial[0],0,'deepest rib is not revealed at first paint');
  assert.equal(initial.at(-1),1,'the nearest copper already invites you into the scene');
  scroll(100,25);assert.equal(art.dataset.assemblyStage,'assembling');const half=part.getAttribute('transform');
  assert.notEqual(half,apart);
  assert.ok(layers().some((alpha,i)=>alpha>initial[i]),'scroll brings new copper into view');
  assert.ok(Number(art.style.getPropertyValue('--assembly'))>0);
  assert.ok(Number(art.style.getPropertyValue('--assembly'))<1);
  if(phone){w.innerHeight=720;w.dispatchEvent(new w.Event('resize'));ui.frame(now+=16);assert.equal(part.getAttribute('transform'),half,'Mobile chrome must not shift the animation frame')}
  scroll(340);assert.equal(art.dataset.assemblyStage,'assembling','Fast scroll does not teleport to the endpoint');
  const reverse=part.getAttribute('transform');assert.notEqual(reverse,half);
  scroll(0,25);assert.equal(part.getAttribute('transform'),apart,'Reversal returns to the exact start');
  assert.deepEqual(layers(),initial,'reversing restores the same partial reveal');
  scroll(300,25);assert.equal(art.dataset.assemblyStage,'assembled');
  assert.equal(art.dataset.assemblyMode,'drawn','Do not swap the drawing for the photo at the endpoint');
  assert.equal(art.style.getPropertyValue('--assembly'),'1.000');
  assert.ok(layers().every(alpha=>alpha===1),'all 14 ribs are visible after scrolling');
  assert.equal(image.style.opacity,'');
  assert.equal(ui.raf.size,0,'Motion loop idles when it has settled');
  ui.close();
 }
 const still=setup('index',{reduced:true});
 assert.equal(still.doc.querySelector('[data-copper-origin]').dataset.assemblyStage,'still');
 assert.equal(still.doc.querySelectorAll('.copper-piece').length,0);
 assert.equal(still.doc.querySelector('[data-copper-origin]').style.getPropertyValue('--assembly'),'');
 still.close();
});

test('compact touch landscape assembles from spread ribs on scroll without swapping or resetting on browser resize',()=>{
 const viewport={phone:true};
 const ui=setup('index',viewport),{w,doc}=ui;
 const art=doc.querySelector('[data-copper-origin]');
 const partList=()=>[...art.querySelectorAll('.copper-piece')];
 art.getBoundingClientRect=()=>({top:100-w.scrollY,bottom:470-w.scrollY});
 w.innerWidth=412;w.innerHeight=915;
 let now=0;
 function frame(type,y,frames=1){
  Object.defineProperty(w,'scrollY',{configurable:true,value:y});
  w.dispatchEvent(new w.Event(type));
  while(frames--)ui.frame(now+=16);
 }
 frame('scroll',0);
 assert.equal(art.dataset.assemblyStage,'rest');
 const firstPiece=partList()[0];
 viewport.phone=false;viewport.landscape=true;
 w.innerWidth=915;w.innerHeight=412;
 frame('resize',0);
 assert.equal(art.dataset.assemblyStage,'rest','rotate at the top with ribs spread');
 assert.equal(partList()[0],firstPiece,'rotation keeps the same SVG');
 assert.equal(art.dataset.assemblyMode,'drawn','rotation does not swap in the photo');
 const transforms=()=>partList().map(part=>part.getAttribute('transform'));
 const spread=transforms();
 frame('scroll',86);
 assert.equal(art.dataset.assemblyStage,'assembling');
 assert.notDeepEqual(transforms(),spread);
 const midway=transforms();
 const progress=art.style.getPropertyValue('--assembly');
 for(const height of [460,390,440,412]){
  w.innerHeight=height;frame('resize',86);
  assert.deepEqual(transforms(),midway,'toolbar height changes do not move the ribs');
  assert.equal(art.style.getPropertyValue('--assembly'),progress);
  assert.equal(art.dataset.assemblyMode,'drawn');
 }
 frame('scroll',175);
 assert.equal(art.dataset.assemblyStage,'assembled');
 assert.notDeepEqual(transforms(),midway);
 frame('scroll',86);
 assert.deepEqual(transforms(),midway,'reverse scroll exactly retraces the assembly');
 frame('scroll',0);
 assert.equal(art.dataset.assemblyStage,'rest');
 assert.deepEqual(transforms(),spread);
 viewport.phone=true;viewport.landscape=false;
 w.innerWidth=412;w.innerHeight=915;
 frame('resize',0,34);
 assert.equal(art.dataset.assemblyStage,'rest');
 frame('scroll',110,25);
 assert.equal(art.dataset.assemblyStage,'assembling');
 assert.equal(partList()[0],firstPiece);
 assert.deepEqual(ui.errors,[]);
 ui.close();
});

test('the Event Lab traces only the stages reached, cancels earlier runs, and respects reduced motion',()=>{
 for (const reduced of [false,true]) {
  const ui=setup('platform',{reduced}),{doc}=ui;
  const seen=[],cancelled=[];
  for (const b of doc.querySelectorAll('[data-stage]')) b.animate=(_frames,{delay})=>{
    seen.push([b.dataset.stage,delay]);return {cancel:()=>cancelled.push(b.dataset.stage)};
  };
  doc.querySelector('[data-event-preset="invalid"]').click();
  assert.deepEqual(seen,reduced?[]:[['0',0],['1',175],['3',350]]);
  assert.equal(doc.querySelector('#event-rejected').textContent,'1');
  doc.querySelector('#run-pipeline').click();
  assert.deepEqual(cancelled,reduced?[]:['0','1','3']);
  doc.querySelector('#event-reset').click();
  assert.equal(cancelled.length,reduced?0:6);
  ui.close();
 }
});
test('the homepage Event Lab builds visible routes as you scroll and reverses cleanly',()=>{
 for (const reduced of [false,true]) {
  const ui=setup('index',{reduced}),{doc,w}=ui;
  const board=doc.querySelector('[data-event-flow]');
  const deliver=board.querySelector('[data-event-track="deliver"]');
  const reject=board.querySelector('[data-event-track="reject"]');
  const rejectionTravel=board.querySelector('[data-event-travel="reject"]');
  const packet=board.querySelector('[data-event-packet="reject"]');
  for (const path of [deliver,rejectionTravel]) {
    path.getTotalLength=()=>path===deliver?326:375;
    path.getPointAtLength=x=>({x:67+x,y:path===deliver?104:104+Math.max(0,Math.min(50,x-106))});
  }
  w.innerHeight=800;
  Object.defineProperty(doc.documentElement,'scrollHeight',{value:2110});
  Object.defineProperty(doc.documentElement,'clientHeight',{value:800});
  board.getBoundingClientRect=()=>({top:1700-w.scrollY});
  w.eval(fs.readFileSync(path.join(root,'event-preview.js'),'utf8'));
  const pass=y=>{Object.defineProperty(w,'scrollY',{configurable:true,value:y});w.dispatchEvent(new w.Event('scroll'));ui.frame(y+10)};
  pass(950);
  assert.equal(board.dataset.eventReveal,reduced?undefined:'ready');
  pass(1175);
  assert.equal(board.dataset.eventReveal,reduced?undefined:'routing');
  if (!reduced) {
    assert.ok(Number(deliver.style.strokeDashoffset)<100);
    assert.ok(Number(reject.style.strokeDashoffset)<100);
    assert.ok(Number(packet.style.opacity)>0);
  }
  pass(1310);
  assert.equal(board.dataset.eventReveal,reduced?undefined:'complete','The page floor can complete the sequence.');
  if (!reduced) {
    assert.equal(deliver.style.strokeDashoffset,'0.00');
    assert.equal(reject.style.strokeDashoffset,'0.00');
  }
  pass(950);
  assert.equal(board.dataset.eventReveal,reduced?undefined:'ready');
  assert.equal(deliver.style.strokeDashoffset,reduced?'':'100.00');
  ui.close();
 }
});

test('playable Signal Study runs and resets the documented fixed Atlas case accessibly',()=>{
 const ui=setup(),{doc}=ui;
 const atlas=require('../site/portfolio/atlas-engine.js');
 const card=doc.querySelector('[data-signal-scenario]'), run=card.querySelector('[data-signal-run]'), reset=card.querySelector('[data-signal-reset]'), status=card.querySelector('[role="status"]');
 const metrics=[...card.querySelectorAll('[data-signal-number]')];
 const weights=atlas.model('storage',150,[]).weights;
 const branches=[...card.querySelectorAll('[data-signal-branch]')];
 assert.deepEqual(branches.map(el=>Number(el.dataset.signalBranch)),['data','identity'].map(k=>Math.round(150*weights[k])));
 assert.deepEqual(metrics.map(el=>Number(el.dataset.signalNumber)),['storage','gateway'].map(k=>Math.round(150*weights[k])));
 assert.deepEqual(metrics.map(el=>el.textContent),['0','0']);
 assert.equal(card.querySelector('[data-signal-controls]').hidden,false);
 assert.equal(reset.getAttribute('aria-disabled'),'true');
 run.focus();run.click();run.click();
 assert.equal(doc.activeElement,run);
 assert.equal(run.getAttribute('aria-disabled'),'true');
 assert.equal(reset.getAttribute('aria-disabled'),'false');
 assert.equal(card.hasAttribute('data-active'),true);
 assert.deepEqual(metrics.map(el=>el.textContent),['+150','+104']);
 assert.match(status.textContent,/storage plus 150 milliseconds; API gateway plus 104 milliseconds/);
 reset.click();assert.equal(card.hasAttribute('data-active'),false);
 assert.equal(run.getAttribute('aria-disabled'),'false');
 assert.deepEqual(metrics.map(el=>el.textContent),['0','0']);
 assert.match(status.textContent,/back at baseline/);
 run.click();assert.equal(card.hasAttribute('data-active'),true);
 assert.deepEqual(ui.errors,[]);ui.close();
});

test('inline order comparison stops at validation and can switch back to delivery',()=>{
 for(const reduced of [false,true]){
  const ui=setup('index',{reduced}),{doc,w}=ui;
  const board=doc.querySelector('[data-event-flow]');
  const deliver=board.querySelector('[data-event-track=deliver]');
  const reject=board.querySelector('[data-event-track=reject]');
  for(const path of [deliver,board.querySelector('[data-event-travel=reject]')]){
   path.getTotalLength=()=>374;
   path.getPointAtLength=x=>({x,y:104});
  }
  w.eval(fs.readFileSync(path.join(root,'event-preview.js'),'utf8'));
  assert.equal(doc.querySelector('[data-exhibit-controls]').hidden,false);
  const bad=doc.querySelector('[data-exhibit-run=reject]'), good=doc.querySelector('[data-exhibit-run=deliver]');
  bad.focus();bad.click();ui.frame(1000);ui.frame(1820);
  assert.equal(doc.activeElement,bad);
  assert.equal(bad.getAttribute('aria-pressed'),'true');
  assert.equal(deliver.style.strokeDashoffset,'100.00');
  assert.equal(reject.style.strokeDashoffset,'0.00');
  assert.match(doc.querySelector('[data-exhibit-status]').textContent,/never delivered/);
  good.click();ui.frame(2000);ui.frame(2820);
  assert.equal(bad.getAttribute('aria-pressed'),'false');
  assert.equal(good.getAttribute('aria-pressed'),'true');
  assert.equal(deliver.style.strokeDashoffset,'0.00');
  assert.equal(reject.style.strokeDashoffset,'100.00');
  assert.match(doc.querySelector('[data-exhibit-status]').textContent,/delivered to analytics/);
  ui.close();
 }
});

test('Signal Study updates the circuit and deep link at every supported slider value',()=>{
 const ui=setup(),{doc,w}=ui;
 const atlas=require('../site/portfolio/atlas-engine.js');
 const card=doc.querySelector('[data-signal-scenario]'), slider=card.querySelector('input');
 const update=()=>slider.dispatchEvent(new w.Event('input'));
 const link=card.querySelector('.signal-scenario-actions a');
 assert.equal(card.querySelector('[data-signal-adjust]').hidden,true);
 card.querySelector('[data-signal-run]').click();
 assert.equal(card.querySelector('[data-signal-adjust]').hidden,false);
 for(let n=25;n<=300;n+=25){
  slider.value=String(n);update();
  const model=atlas.model('storage',n,[]).weights;
  const numbers=[...card.querySelectorAll('[data-signal-number]')].map(el=>Number(el.textContent));
  assert.deepEqual(numbers,[n,Math.round(n*model.gateway)]);
  assert.equal(new URL(link.href).searchParams.get('delta'),String(n));
  assert.equal(slider.getAttribute('aria-valuetext'),n+' milliseconds');
 }
 assert.equal(card.dataset.amplitude,'high');
 slider.dispatchEvent(new w.Event('change'));
 assert.match(card.querySelector('[role=status]').textContent,/209 milliseconds/);
 card.querySelector('[data-signal-reset]').click();
 assert.equal(card.querySelector('[data-signal-adjust]').hidden,true);
 assert.equal(new URL(link.href).searchParams.get('delta'),'150');
 ui.close();
});

test('copper pulses begin once a cue becomes visible, replay after leaving, and respect live motion settings',()=>{
 const config={reduced:false}, ui=setup('index',config),{w,doc}=ui;
 let entries, change, tracked=[]; const motion={get matches(){return config.reduced},addEventListener(_event,cb){change=cb}};
 w.matchMedia=()=>motion;
 w.IntersectionObserver=class {constructor(cb){entries=cb}observe(el){tracked.push(el)}disconnect(){tracked=[]}};
 w.eval(fs.readFileSync(path.join(root,'motion-cues.js'),'utf8'));
 assert.equal(tracked.length,6);
 const target=doc.querySelector('.gallery-crossing [data-motion-cue]');const at=n=>entries([{target,intersectionRatio:n}]);
 at(.07);assert.equal(target.hasAttribute('data-current'),false);
 at(.7);assert.equal(target.hasAttribute('data-current'),true);
 at(0);assert.equal(target.hasAttribute('data-current'),false);
 at(.7);assert.equal(target.hasAttribute('data-current'),true);
 const signature=doc.querySelector('.exit-signature');
 assert.ok(tracked.includes(signature));
 entries([{target:signature,intersectionRatio:.7}]);
 assert.equal(signature.hasAttribute('data-current'),true);
 config.reduced=true;change();
 assert.equal(signature.hasAttribute('data-current'),false);
 assert.equal(target.hasAttribute('data-current'),false);
 assert.equal(tracked.length,0);
 ui.close();
});

test('homepage audit contrasts excerpts from the real sample sources without leaving the page',()=>{
 const ui=setup(),{doc}=ui;
 const exhibit=doc.querySelector('[data-home-audit]');
 const button=exhibit.querySelector('[data-sample-toggle]');
 const quote=exhibit.querySelector('[data-sample-quote]');
 const status=exhibit.querySelector('[data-sample-verdict]');
 const sources=fs.readFileSync(path.join(root,'answer-audit.js'),'utf8');
 assert.equal(exhibit.querySelector('[data-audit-compare]').hidden,false);
 assert.ok(sources.includes(quote.textContent));
 button.focus();button.click();
 assert.equal(doc.activeElement,button);
 assert.equal(button.getAttribute('aria-pressed'),'true');
 assert.equal(quote.textContent,'Monthly exports go to the managed archive.');
 assert.ok(sources.includes(quote.textContent));
 assert.match(status.textContent,/Hold the answer/);
 assert.equal(exhibit.hasAttribute('data-older-source'),true);
 button.click();
 assert.match(quote.textContent,/may not download/);
 assert.match(status.textContent,/Supports an answer/);
 assert.equal(exhibit.hasAttribute('data-older-source'),false);
 assert.equal(button.closest('a'),null);
 assert.equal(exhibit.querySelector('a').getAttribute('href'),'/answer-audit');
 ui.close();
});
