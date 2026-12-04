const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.join(__dirname,'../MyPersonalSite/wwwroot/portfolio');
const get=name=>readFileSync(path.join(root,name),'utf8');
function fixture(start=true){
  const dom=new JSDOM(get('index.html'),{runScripts:'outside-only',url:'https://example.com/#evidence-lab'});
  const {window:w}=dom,{document:d}=w;
  let requests=0;
  for(const fn of ['fetch','XMLHttpRequest','WebSocket']) w[fn]=()=>{requests++;throw Error('Network is not needed')};
  w.navigator.sendBeacon=()=>{requests++;throw Error('Telemetry is not needed')};
  if(start)w.eval(get('evidence-lab.js'));
  const form=d.querySelector('.evidence-query'),input=d.querySelector('#evidence-question');
  const result=d.querySelector('.evidence-result'),cite=d.querySelector('[data-evidence-cite]');
  const send=value=>{
    input.value=value;
    const ev=new w.Event('submit',{cancelable:true});
    form.dispatchEvent(ev);
    assert.equal(ev.defaultPrevented,true);
  };
  return {dom,w,d,form,input,result,cite,send,requests:()=>requests};
}
test('readable no-script example and working keyboard form with exact source',()=>{
  const fallback=fixture(false);
  assert.ok(fallback.form.hidden);
  assert.match(fallback.result.textContent,/set aside/);
  assert.match(fallback.cite.textContent,/E-02/);
  fallback.dom.window.close();
  const {dom,d,form,result,cite,send,requests}=fixture();
  assert.equal(form.hidden,false);
  send('What is in a delivery receipt?');
  assert.equal(result.dataset.state,'found');
  assert.match(result.textContent,/delivery timestamp/);
  assert.match(cite.textContent,/E-03/);
  send('Does a new order need a positive amount?');
  assert.match(cite.textContent,/E-01/);
  assert.equal(d.querySelector('#evidence-question').labels.length,1);
  assert.equal(requests(),0);
  dom.window.close();
});
test('abstains for missing, mixed, ambiguous, and HTML input without stale citations',()=>{
  const {dom,d,input,result,cite,send,requests}=fixture();
  d.querySelector('[data-evidence-example*="retry"]').click();
  assert.match(input.value,/retry/);
  for(const q of ['What happens to an invalid order and its refund?', 'Is order ID available?', '<img src=x onerror=alert(1)>', ' ']){
    send(q);
    assert.equal(result.dataset.state,'missing',q);
    assert.ok(cite.hidden);
    assert.equal(cite.textContent,'');
  }
  assert.equal(result.querySelector('img'),null);
  d.querySelector('[data-evidence-example*="invalid"]').click();
  assert.equal(result.dataset.state,'found');
  assert.equal(cite.hidden,false);
  assert.equal(requests(),0);
  dom.window.close();
});
test('the live evidence form and result pass semantic accessibility checks',async()=>{
  const {dom,w,d}=fixture();
  w.eval(require('axe-core').source);
  const result=await w.axe.run(d.querySelector('#evidence-lab'),{
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']},
    rules:{'color-contrast':{enabled:false}}
  });
  assert.equal(result.violations.length,0,JSON.stringify(result.violations.map(v=>v.id)));
  dom.window.close();
});
