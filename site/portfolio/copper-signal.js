(() => {
  const figure = document.querySelector('[data-copper-signal]');
  const origin = document.querySelector('[data-copper-origin]');
  const assembly = origin?.querySelector('[data-copper-assembly]');
  if (!figure) return;
  const plate = figure.querySelector('.signal-plate');
  const group = figure.querySelector('[data-ribs]');
  const paths = [...group.querySelectorAll('path')];
  const nodes = figure.querySelector('.signal-nodes');
  const pulse = figure.querySelector('[data-signal-pulse]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stacked = matchMedia('(max-width: 559px), (orientation: portrait) and (max-width: 900px)');
  const touch = matchMedia('(pointer: coarse)');
  const scan = assembly?.querySelector('#copper-scan');
  const touchLandscape = matchMedia('(pointer: coarse) and (orientation: landscape)');
  const routes = paths.map(path => path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number));
  const originals = paths.map(path => path.getAttribute('d'));
  const lower = (p, min, max) => Math.min(max, Math.max(min, p));
  const smooth = p => p * p * (3 - 2 * p);
  let request = 0;
  let last = -1;
  let lastAssembly = -1;
  let viewWidth, viewHeight, viewMode, previousFrame, scene, heroRoom;
  let heroValue, signalValue;
  let needsMeasure = true;
  const pieces = [];
  const project = (x, y, z) => [x + 18 + z * .75, y - z * .40 + x * .16];
  const xy = point => point.map(v => v.toFixed(1)).join(' ');
  const svg = 'http://www.w3.org/2000/svg';

  function arch(z, grow) {
    const points = [[66,339],[68,268],[113,189],[213,175],[294,161],[341,225],[341,295],
      [310,299],[307,242],[268,201],[216,208],[153,213],[104,265],[100,333]];
    return 'M'+xy(project(...points[0],z))+
      [1,4].map(i=>'C'+points.slice(i,i+3).map(([x,y])=>xy(project(x,y-grow,z))).join(' ')).join('')+
      'L'+xy(project(...points[7],z))+
      [8,11].map(i=>'C'+points.slice(i,i+3).map(([x,y])=>xy(project(x,y-grow,z))).join(' ')).join('')+'Z';
  }
  function initializeAssembly() {
    if (!assembly || pieces.length) return;
    const holder = assembly.querySelector('[data-assembly-pieces]');
    for (let i=13;i>=0;i--) {
      const part=document.createElementNS(svg,'g');
      part.setAttribute('class','copper-piece');
      const depth=i*15.5;
      for (const [kind,z] of [['copper-edge',depth+6.5],['copper-face',depth],['copper-brush',depth],['copper-specular',depth]]) {
        const face=document.createElementNS(svg,'path');
        face.setAttribute('class',kind);
        face.setAttribute('d',arch(z,i*1.7));
        part.append(face);
      }
      const seam=document.createElementNS(svg,'path');
      seam.setAttribute('class','copper-seam');
      seam.setAttribute('d','M'+xy(project(90,275-i*1.7,depth))+'Q'+xy(project(118,204-i*1.7,depth))+' '+xy(project(176,187-i*1.7,depth)));
      part.append(seam);
      pieces.push({part,i});
      holder.append(part);
    }
  }
  function renderAssembly(p) {
    if (!assembly || p === lastAssembly) return;
    lastAssembly = p;
    origin.style.setProperty('--assembly',p.toFixed(3));
    initializeAssembly();
    if (!touch.matches) scan?.setAttribute('gradientTransform', `translate(${Math.round(p*728-118)} 0)`);
    pieces.forEach(({part,i})=>{
      const depth=(i-6.5)/6.5;
      const t=smooth(lower((p-i*.014)/.73,0,1));
      const spread=1-t;
      const recess=lower((i-4)/6,0,1)*(1-smooth(lower((p-i*.025)/.58,0,1)));
      const dx=depth*77*spread;
      const dy=(-depth*29+Math.sin(i*1.27)*19)*spread+38*recess;
      const tilt=depth*5*spread;
      part.setAttribute('opacity',(1-recess).toFixed(3));
      part.setAttribute('transform',`translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${tilt.toFixed(2)} 284 234)`);
    });
    origin.dataset.assemblyStage=p===0?'rest':p===1?'assembled':'assembling';
    origin.dataset.assemblyMode='drawn';
  }

  function rib(index) {
    const x = 91 + index * 38;
    const y = 241 - index * 11;
    return [
      x, y,
      x, y - 48, x + 9, y - 83, x + 34, y - 116,
      x + 54, y - 148, x + 125, y - 148, x + 150, y - 116,
      x + 178, y - 84, x + 184, y - 49, x + 184, y,
      x + 184, y + 4, x + 185, y + 6, x + 186, y + 8
    ];
  }
  const ribs = paths.map((_, i) => rib(i));
  function draw(coords) {
    const n = coords.map(value => Math.round(value * 10) / 10);
    return 'M' + n.slice(0, 2).join(' ') + [2, 8, 14, 20].map(i => 'C' + n.slice(i, i + 6).join(' ')).join('');
  }
  function still() {
    last = -1;
    paths.forEach((path, i) => path.setAttribute('d', originals[i]));
    nodes.removeAttribute('opacity');
    pulse.style.removeProperty('opacity');
    lastAssembly = -1;
    heroValue=signalValue=previousFrame=undefined;
    if (origin) {
      origin.dataset.assemblyStage='still';
      delete origin.dataset.assemblyMode;
      origin.style.removeProperty('--assembly');
    }
    figure.dataset.signalStage = 'still';
  }
  function measure() {
    const width=window.innerWidth;
    const small=stacked.matches, landscape=touchLandscape.matches;
    const mode=landscape?'landscape':small?'narrow':'wide';
    const artwork=origin?.getBoundingClientRect(), y=window.scrollY;
    // Mobile browser chrome can change the reported height during a scroll.
    if(width!==viewWidth||mode!==viewMode||(!touch.matches&&mode==='wide'&&viewHeight!==window.innerHeight)){
      if(width!==viewWidth||mode!==viewMode){
        // Recompose at the current scroll position, never interpolate from the old orientation.
        heroValue=signalValue=previousFrame=undefined;
      }
      viewWidth=width;viewHeight=window.innerHeight;viewMode=mode;
      heroRoom=artwork?.height ? artwork.top+y+artwork.height*.15 : Infinity;
    }
    const h=viewHeight;
    const frame=plate.getBoundingClientRect();
    const heroTravel=landscape?lower(h*.42,140,200):small?lower(h*.30,150,228):lower(h*.30,188,275);
    const signalTravel=small?lower(h*.23,128,178):lower(h*.29,185,263);
    const heroStart=small&&artwork?Math.max(0,artwork.top+y-h*.72):0;
    const visible=rect=>!!rect&&rect.top<h&&(rect.bottom??(rect.top+400))>0;
    return {
      hero:lower((y-heroStart)/lower(heroRoom-heroStart,92,heroTravel),0,1),
      signal:lower((h*(small?.86:.80)-frame.top)/signalTravel,0,1),
      heroVisible:visible(artwork),signalVisible:visible(frame)
    };
  }
  function toward(current,target,weight,visible) {
    if(current===undefined||!visible||Math.abs(current-target)<.002)return target;
    return current+(target-current)*weight;
  }
  function render(now) {
    request = 0;
    if (motion.matches) {
      if (figure.dataset.signalStage !== 'still') still();
      return;
    }
    if(needsMeasure||!scene){scene=measure();needsMeasure=false;}
    const dt=lower(now-(previousFrame??now-16),5,40);
    previousFrame=now;
    const weight=1-Math.exp(-dt/45);
    // On touch landscape, scroll drives only the SVG pieces, with no trailing animation.
    heroValue=touchLandscape.matches?scene.hero:toward(heroValue,scene.hero,weight,scene.heroVisible);
    signalValue=toward(signalValue,scene.signal,weight,scene.signalVisible);
    renderAssembly(heroValue);
    renderSignal(signalValue);
    if(heroValue!==scene.hero||signalValue!==scene.signal)request=requestAnimationFrame(render);
    else previousFrame=undefined;
  }
  function renderSignal(position) {
    if (position === last) return;
    last = position;
    paths.forEach((path, i) => {
      const t = smooth(lower((position - i * .023) / .77, 0, 1));
      path.setAttribute('d', t === 1 ? originals[i] : draw(ribs[i].map((v, j) => v + (routes[i][j] - v) * t)));
    });
    nodes.setAttribute('opacity', String(smooth(lower((position - .5) / .4, 0, 1))));
    const race = lower((position - .69) / .31, 0, 1);
    pulse.style.opacity = race > 0 && race < 1 ? String(Math.sin(race * Math.PI)) : '0';
    if (race > 0 && race < 1 && paths[1].getTotalLength) {
      const point = paths[1].getPointAtLength(paths[1].getTotalLength() * race);
      pulse.setAttribute('cx', String(point.x));
      pulse.setAttribute('cy', String(point.y));
    }
    figure.dataset.signalStage = position === 1 ? 'network' : position === 0 ? 'ribs' : 'unfolding';
  }
  function queue() {
    needsMeasure=true;
    if (motion.matches) {
      if (request) cancelAnimationFrame(request);
      request = 0;
      if (figure.dataset.signalStage !== 'still') still();
      return;
    }
    if (!request) request = requestAnimationFrame(render);
  }
  addEventListener('scroll', queue, {passive: true});
  addEventListener('resize', queue, {passive: true});
  motion.addEventListener('change', queue);
  stacked.addEventListener('change', queue);
  touchLandscape.addEventListener('change', queue);
  queue();
})();
