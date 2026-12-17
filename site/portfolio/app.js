'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const storage = {get(key){try{return localStorage.getItem(key)}catch{return null}},set(key,value){try{localStorage.setItem(key,value)}catch{}}};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const themeControl=$('#theme');
const paletteRoot=document.documentElement;
function applyPalette(palette){
  paletteRoot.dataset.theme='dark';
  if(palette==='uk')paletteRoot.dataset.palette='uk';
  else delete paletteRoot.dataset.palette;
  if(!themeControl)return;
  const next=palette==='uk'?'dark':'uk';
  const label=next==='uk'?'UK Blue':'Dark';
  themeControl.dataset.nextTheme=next;
  themeControl.setAttribute('aria-label','Switch to '+label+' theme');
  themeControl.title=next==='uk'?'Switch to University of Kentucky Blue theme':'Switch to Dark theme';
  themeControl.textContent=label;
}
applyPalette(storage.get('jp-theme')==='uk'?'uk':'dark');
themeControl?.addEventListener('click',()=>{
  const palette=paletteRoot.dataset.palette==='uk'?'dark':'uk';
  storage.set('jp-theme',palette);
  applyPalette(palette);
  document.dispatchEvent(new Event('themechange'));
});
addEventListener('storage',e=>{
  if(e.key!=='jp-theme'&&e.key!==null)return;
  applyPalette(e.newValue==='uk'?'uk':'dark');
  document.dispatchEvent(new Event('themechange'));
});
let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3500)}
$('#print-resume')?.addEventListener('click',()=>window.print());
