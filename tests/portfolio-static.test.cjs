const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'artifacts/static-site');

test('static release preserves page links, fonts, downloads, and route targets without publishing server files',()=>{
  execFileSync(process.execPath,[path.join(root,'scripts/build-static.mjs')]);
  const config=JSON.parse(fs.readFileSync(path.join(output,'staticwebapp.config.json'),'utf8'));
  for(const route of config.routes.filter(r=>r.rewrite)){if(route.rewrite==='/api/observatory-probe'){assert.ok(!route.allowedRoles);continue;}if(route.rewrite.startsWith('/api/')){assert.equal(route.rewrite,'/api/observatory/page');assert.ok(route.allowedRoles.includes('authenticated'));continue;}assert.ok(fs.existsSync(path.join(output,route.rewrite)),route.route);}
  assert.equal(config.routes.find(route=>route.route==='/answer-audit')?.rewrite,'/answer-audit.html');
  assert.match(fs.readFileSync(path.join(output,'sitemap.xml'),'utf8'),/<loc>https:\/\/www\.justinraypalmer\.com\/answer-audit<\/loc>/);
  const ownerRoute=config.routes.find(route=>route.route==='/admin/telemetry');
  assert.equal(ownerRoute?.rewrite,'/api/observatory/page');
  assert.ok(ownerRoute.allowedRoles.includes('authenticated'));
  for(const page of ['index','visuals','platform','answer-audit','resume','contact','privacy']){
    const dom=new JSDOM(fs.readFileSync(path.join(output,page+'.html'),'utf8'));
    const ownerLinks=dom.window.document.querySelectorAll('a[href="/admin/telemetry"]');
    assert.equal(ownerLinks.length,0,'Owner access stays on its protected route: '+page);
    for(const element of dom.window.document.querySelectorAll('[href],[src]')){
      const value=element.getAttribute('href')||element.getAttribute('src');
      if(!value||/^[a-z]+:/i.test(value))continue;
      if(value===ownerRoute.route)continue;
      if(value==='/api/contact'){assert.ok(fs.existsSync(path.join(root,'api/src/azure.js')));continue;}
      const url=new URL(value,'https://example.com/'+page+'.html');
      const rewrite=config.routes.find(route=>route.route===url.pathname)?.rewrite;
      const target=path.join(output,decodeURIComponent(rewrite||url.pathname));assert.ok(fs.existsSync(target),`${page}: ${value}`);
      if(url.hash&&target.endsWith('.html')){const targetDom=new JSDOM(fs.readFileSync(target,'utf8'));assert.ok(targetDom.window.document.getElementById(decodeURIComponent(url.hash.slice(1))),`${page}: missing fragment ${value}`);targetDom.window.close();}
    }
    dom.window.close();
  }
  const css=['style.css','design.css','identity.css','lab-reading.css'].map(file=>fs.readFileSync(path.join(output,'portfolio',file),'utf8')).join('\n');
  for(const [,value] of css.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)){
    const url=new URL(value,'https://example.com/portfolio/style.css');
    assert.ok(fs.existsSync(path.join(output,url.pathname)),value);
  }
  assert.equal(config.navigationFallback,undefined,'Missing files must remain 404s');
  assert.ok(config.globalHeaders['Content-Security-Policy'].includes("script-src 'self'"));
  assert.deepEqual(fs.readdirSync(output).sort(),['answer-audit.html','contact.html','index.html','platform.html','portfolio','privacy.html','resume','resume.html','robots.txt','sitemap.xml','staticwebapp.config.json','visuals.html']);
});

test('portfolio hero leads with engineering and AI without changing the exhibits',()=>{
  const dom=new JSDOM(fs.readFileSync(path.join(root,'site/portfolio/index.html'),'utf8'));
  const doc=dom.window.document;
  assert.equal(doc.querySelector('h1').textContent.trim(),'Software engineering. Applied AI.');
  assert.match(doc.title,/Software Engineering & Applied AI/);
  assert.match(doc.querySelector('meta[property="og:title"]').content,/Software Engineering & Applied AI/);
  assert.equal(doc.querySelector('.opening-gallery').getAttribute('aria-hidden'),'true');
  assert.ok(doc.querySelector('.opening-art img[srcset]'));
  assert.equal(doc.querySelectorAll('#capabilities a.text-link').length,2);
  assert.equal(doc.querySelectorAll('.studio-opening :is(button,a)').length,1);
  assert.equal(doc.querySelector('.opening-study-link').getAttribute('href'),'#capabilities');
  dom.window.close();
});

test('homepage exhibits keep one native full-simulation link and avoid nested controls',()=>{
  const dom=new JSDOM(fs.readFileSync(path.join(root,'site/portfolio/index.html'),'utf8'));
  const doc=dom.window.document;
  for(const [section,fragment,label] of [['#approach','#dependencies','Open the full simulation'],['#work','#playground','Open the event lab']]){
    const matches=doc.querySelectorAll(section+' a');
    assert.equal(matches.length,1);
    const link=matches[0];
    if(section==='#work') assert.ok(doc.querySelector('[data-event-exhibit] figure figcaption'));
    assert.ok(link.getAttribute('href').endsWith(fragment));
    assert.equal(link.hasAttribute('aria-labelledby') ? doc.getElementById(link.getAttribute('aria-labelledby')).textContent : link.textContent,label);
    assert.equal(link.querySelectorAll('button,input,a').length,0);
  }
  dom.window.close();
});

test('the spatial scene is decorative, has a static image, and adds no interactions',()=>{
  const dom=new JSDOM(fs.readFileSync(path.join(root,'site/portfolio/index.html'),'utf8'));
  const gallery=dom.window.document.querySelector('.opening-gallery');
  assert.equal(gallery.getAttribute('aria-hidden'),'true');
  assert.ok(gallery.querySelector('.opening-depth mask'));
  assert.equal(gallery.querySelectorAll('.opening-embers circle').length,9);
  assert.ok(gallery.querySelector('img[srcset]'));
  assert.equal(gallery.querySelectorAll('a,button,canvas,video,audio').length,0);
  dom.window.close();
});

test('the scroll journey connects the exhibits without changing navigation',()=>{
  const dom=new JSDOM(fs.readFileSync(path.join(root,'site/portfolio/index.html'),'utf8'));
  const doc=dom.window.document;
  const transfer=doc.querySelector('#capabilities .studio-transfer');
  assert.equal(transfer.getAttribute('aria-hidden'),'true');
  assert.equal(transfer.previousElementSibling.id,'approach');
  assert.equal(transfer.nextElementSibling.id,'work');
  assert.equal(transfer.querySelectorAll('button,a').length,0);
  assert.equal(doc.querySelectorAll('#capabilities .studio-demo-link').length,2);
  dom.window.close();
});

test('copper exhibit join and evidence mark are decorative and preserve work destinations',()=>{
 const dom=new JSDOM(fs.readFileSync(path.join(root,'site/portfolio/index.html'),'utf8'));
 const doc=dom.window.document;
 const audit=doc.querySelector('.audit-teaser > a');
 assert.equal(audit.getAttribute('href'),'/answer-audit');
 assert.equal(audit.querySelector('svg').getAttribute('aria-hidden'),'true');
 const join=doc.querySelector('.studio-transfer');
 assert.equal(join.getAttribute('aria-hidden'),'true');
 assert.ok(join.querySelector('.studio-trace-inlay'));
 assert.equal(join.querySelector('.studio-trace-live'),null);
 assert.ok(doc.querySelector('.event-demo-link .event-machined-channel'));
 assert.equal(doc.querySelector('.event-exhibit-link').getAttribute('href'),'/platform#playground');
 dom.window.close();
});
