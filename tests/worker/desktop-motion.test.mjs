import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const js=readFileSync(new URL('../../site/portfolio/desktop-flow.js',import.meta.url),'utf8');
function run(height, desktop=true, reduced=false, uk=false){
 const page=new EventTarget(), doc=new EventTarget(), root={scrollHeight:2430,dataset:uk?{palette:'uk'}:{}}, m=new EventTarget(), r=new EventTarget();
 page.scrollY=0; page.innerHeight=height; m.matches=desktop; r.matches=reduced;
 let draw;
 const node=(top,h=20)=>{
   const values=new Map(),attrs=new Set();
   return {values,attrs,style:{setProperty(k,v){values.set(k,Number.parseFloat(v));}},
   toggleAttribute(k,enabled){if(enabled)attrs.add(k);else attrs.delete(k);},
   getBoundingClientRect(){return {top:top-page.scrollY,height:h};}};
 };
 const body=node(0), gallery=node(955,1050), rows=[node(1090),node(1160),node(1225)], ask=node(1704), close=node(1940);
 const joins=[node(955),node(1570),node(1925)];
 doc.querySelector=()=>body; doc.documentElement=root;
 body.querySelector=s=>s==='.gallery-world'?gallery:close;
 gallery.querySelectorAll=s=>s==='.folio-seam'?joins:rows; gallery.querySelector=()=>ask;
 runInNewContext(js,{document:doc,window:page,addEventListener:page.addEventListener.bind(page),
   matchMedia:s=>s.includes('min-width')?m:r,requestAnimationFrame(fn){draw=fn;return 1;},cancelAnimationFrame(){draw=null;}});
 function scroll(y){page.scrollY=y;page.dispatchEvent(new Event('scroll'));const frame=draw;draw=null;frame?.();}
 const signals=()=>[...rows.map(row=>row.values.get('--row-signal')),ask.values.get('--ask-signal'),close.values.get('--exit-signal')];
 const joinsAt=()=>joins.map(join=>[join.values.get('--copper-join'),join.values.get('--copper-glint')]);
 return {scroll,signals,joinsAt,body,bottom:root.scrollHeight-height};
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

test('copper joins scrub and reverse without replacing UK Blue motion',()=>{
 for(const h of [720,900,1080,1440]){
  const p=run(h);
  p.scroll(0); assert.deepEqual(p.joinsAt(),[[0,0],[0,0],[0,0]]);
  const samples=Array.from({length:33},(_,i)=>{p.scroll(p.bottom*i/32); return p.joinsAt();});
  for(let i=0;i<3;i++)assert.ok(samples.some(row=>row[i][0]>0&&row[i][0]<1&&row[i][1]>0));
  assert.deepEqual(p.joinsAt(),[[1,0],[1,0],[1,0]]);
  p.scroll(p.bottom/2);assert.deepEqual(p.joinsAt(),samples[16]);
  p.scroll(0);assert.deepEqual(p.joinsAt(),[[0,0],[0,0],[0,0]]);
  const uk=run(h,true,false,true);
  uk.scroll(uk.bottom/2);assert.deepEqual(uk.joinsAt(),Array(3).fill([undefined,undefined]));
 }
});

