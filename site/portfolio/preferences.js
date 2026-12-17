// Apply the palette before paint. Legacy light or unknown values become Dark.
(() => {
  const root=document.documentElement;
  root.dataset.theme='dark';
  try {
    if (localStorage.getItem('jp-theme')==='uk') root.dataset.palette='uk';
  } catch {}
})();
