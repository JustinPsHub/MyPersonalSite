import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const js=readFileSync(new URL('../../site/portfolio/desktop-flow.js',import.meta.url),'utf8');
function run(height, desktop=true, reduced=false){
 const page=new EventTarget(), doc=new EventTarget(), root={scrollHeight:2430}, m=new EventTarget(), r=new EventTarget();
 page.scrollY=0; page.innerHeight=height; m.matches=desktop; r.matches=reduced;
 let draw;
 const node=(top,h=20)=>{
   const values=new Map(),attrs=new Set();
   return {values,attrs,style:{setProperty(k,v){values.set(k,Number.parseFloat(v));}},
   toggleAttribute(k,enabled){if(enabled)attrs.add(k);else attrs.delete(k);},
   getBoundingClientRect(){return {top:top-page.scrollY,height:h};}};
 };
 const body=node(0), gallery=node(955,1050), rows=[node(1090),node(1160),node(1225)], ask=node(1704), close=node(1940);
 doc.querySelector=()=>body; doc.documentElement=root;
 body.querySelector=s=>s==='.gallery-world'?gallery:close;
 gallery.querySelectorAll=()=>rows; gallery.querySelector=()=>ask;
 runInNewContext(js,{document:doc,window:page,addEventListener:page.addEventListener.bind(page),
   matchMedia:s=>s.includes('min-width')?m:r,requestAnimationFrame(fn){draw=fn;return 1;},cancelAnimationFrame(){draw=null;}});
 function scroll(y){page.scrollY=y;page.dispatchEvent(new Event('scroll'));const frame=draw;draw=null;frame?.();}
 const signals=()=>[...rows.map(row=>row.values.get('--row-signal')),ask.values.get('--ask-signal'),close.values.get('--exit-signal')];
 return {scroll,signals,body,bottom:root.scrollHeight-height};
}
test('desktop reveals start quiet, finish by page bottom, and rewind even on a tall monitor',()=>{
 for(const h of [720,900,1080,1440]){
   const p=run(h);
   p.scroll(0);assert.deepEqual(p.signals(),[0,0,0,0,0]);
   p.scroll(p.bottom/2);const mid=p.signals(); assert.ok(mid[0]>0); assert.ok(mid[4]<1);
   p.scroll(p.bottom);assert.deepEqual(p.signals(),[1,1,1,1,1]);
   p.scroll(p.bottom/2);assert.deepEqual(p.signals(),mid);
   p.scroll(0);assert.deepEqual(p.signals(),[0,0,0,0,0]);
 }
});
test('desktop motion never starts on phone or in reduced motion',()=>{
 for(const [desktop,reduced] of [[false,false],[true,true]]){
   const p=run(900,desktop,reduced); p.scroll(300);
   assert.equal(p.body.attrs.has('data-desktop-flow'),false);
   assert.deepEqual(p.signals(),[undefined,undefined,undefined,undefined,undefined]);
 }
});
