// Success against reach and speed (the paper's Fig. speed_success), drawn one panel at a time the first time it
// scrolls into view: the axes, then the other methods, then ExoDyn, then the panel's takeaway. It stops with both
// panels shown and a replay button.
// Numbers: figures/speed_success/plot.py (5 quantile bins pooled over all methods, one point per bin; on Ball Catch
// a half success counts 0.5). Tick labels are the inner bin edges, as in the paper.
(() => {
  const root = document.getElementById('speed-success');
  if (!root) return;

  const METHODS = {
    teleop:  { name: 'Human Expert', color: '#7a7873', dash: '5 4' },
    pi05:    { name: '&pi;<sub>0.5</sub>', color: '#1baf7a' },
    objhist: { name: '&pi;<sub>0.5</sub> + obj state', color: '#eda100' },
    tempo:   { name: 'TEMPO', color: '#e87ba4' },
    naive:   { name: 'Dynamics Rand.', color: '#6250d6' },
    p2r:     { name: 'Phys2Real', color: '#2a78d6' },
    dream:   { name: 'ExoDyn (Ours)', color: '#eb6834' },
  };
  const PANELS = [
    { title: 'Ball Catch', xlabel: 'arrival distance (cm)', ticks: ['18', '26', '32', '41'],
      take: 'Farther throws: others fall off, <b class="ss-ours">ExoDyn holds.</b>',
      y: { teleop: [56.2, 63.6, 56.2, 33.3, 15.0], pi05: [4.5, 31.8, 0, 0, 0], objhist: [29.2, 45.0, 0, 0, 0],
           tempo: [12.5, 18.8, 7.1, 0, 0], naive: [58.3, 50.0, 29.2, 16.7, 0], p2r: [68.2, 20.0, 40.9, 10.0, 0],
           dream: [70.0, 70.0, 65.8, 67.2, 42.9] } },
    { title: 'Saber Defense', xlabel: 'lightsaber tip speed (m/s)', ticks: ['3.4', '4.9', '6.8', '9.2'],
      take: 'Faster attacks: others stay low or fall off, <b class="ss-ours">ExoDyn holds.</b>',
      y: { pi05: [38.9, 31.0, 18.8, 15.8, 10.7], objhist: [23.1, 27.6, 31.0, 7.1, 0], tempo: [50.0, 11.9, 17.6, 4.3, 8.3],
           naive: [0, 6.7, 0, 5.3, 0], dream: [80.0, 80.0, 77.5, 83.1, 79.5] } },
  ];

  // plot geometry, in viewBox units
  const W = 400, H = 232, L = 50, R = 388, T = 12, B = 176;
  const px = i => L + (i + 0.3) / 4.6 * (R - L);
  const py = v => B - v / 100 * (B - T);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  // legend, shared by both panels
  const legend = document.createElement('div');
  legend.className = 'ss-legend';
  legend.innerHTML = Object.values(METHODS).map(m =>
    `<span class="k"><svg viewBox="0 0 24 10" aria-hidden="true"><line x1="1" y1="5" x2="23" y2="5" stroke="${m.color}"
      stroke-width="${m === METHODS.dream ? 3 : 2}"${m.dash ? ` stroke-dasharray="${m.dash}"` : ''}/><circle cx="12" cy="5"
      r="3" fill="${m.color}"/></svg><span>${m.name}</span></span>`).join('');
  root.appendChild(legend);

  const grid = document.createElement('div');
  grid.className = 'ss-panels';
  root.appendChild(grid);

  const panels = PANELS.map((P, pi) => {
    const box = document.createElement('div');
    box.className = 'ss-panel';
    box.innerHTML = `<div class="ss-title">${P.title}</div>`;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ss-plot', role: 'img',
      'aria-label': `${P.title}: success rate against ${P.xlabel}` }, box);
    const frame = el('g', {}, svg);
    el('path', { d: `M${L} ${T}V${B}H${R}`, fill: 'none', stroke: '#8a8985', 'stroke-width': 1.2 }, frame);
    [0, 50, 100].forEach(v => {
      el('line', { x1: L - 4, x2: L, y1: py(v), y2: py(v), stroke: '#8a8985', 'stroke-width': 1.2 }, frame);
      el('text', { x: L - 8, y: py(v) + 4, 'text-anchor': 'end', class: 'ss-tick' }, frame).textContent = v;
    });
    P.ticks.forEach((t, i) => {
      const x = px(i + 0.5);
      el('line', { x1: x, x2: x, y1: B, y2: B + 4, stroke: '#8a8985', 'stroke-width': 1.2 }, frame);
      el('text', { x, y: B + 18, 'text-anchor': 'middle', class: 'ss-tick' }, frame).textContent = t;
    });
    el('text', { x: (L + R) / 2, y: B + 44, 'text-anchor': 'middle', class: 'ss-axis' }, frame).textContent = P.xlabel;
    el('text', { x: 14, y: (T + B) / 2, 'text-anchor': 'middle', class: 'ss-axis',
                 transform: `rotate(-90 14 ${(T + B) / 2})` }, frame).textContent = 'success (%)';

    // the other methods, then ExoDyn on top; each group is revealed left to right through its own clip
    const clips = ['others', 'ours'].map(k => {
      const cp = el('clipPath', { id: `ss-clip-${pi}-${k}` }, svg);
      return el('rect', { x: 0, y: 0, width: 0, height: H }, cp);
    });
    const groups = clips.map((_, gi) => el('g', { 'clip-path': `url(#ss-clip-${pi}-${gi ? 'ours' : 'others'})` }, svg));
    Object.keys(METHODS).forEach(k => {
      if (!P.y[k]) return;
      const m = METHODS[k], ours = k === 'dream', g = groups[ours ? 1 : 0];
      el('polyline', { points: P.y[k].map((v, i) => `${px(i)},${py(v)}`).join(' '), fill: 'none', stroke: m.color,
        'stroke-width': ours ? 3.5 : 2, 'stroke-linejoin': 'round', 'stroke-dasharray': m.dash || 'none',
        opacity: ours ? 1 : 0.85 }, g);
      P.y[k].forEach((v, i) => el('circle', { cx: px(i), cy: py(v), r: ours ? 4.2 : 3, fill: m.color,
        opacity: ours ? 1 : 0.85 }, g));
    });

    const take = document.createElement('div');
    take.className = 'ss-take';
    take.innerHTML = P.take;
    box.appendChild(take);
    grid.appendChild(box);
    return { title: box.firstChild, frame, clips, take };
  });

  // timeline (ms): per panel, axes fade in, other methods draw, ExoDyn draws, takeaway fades in
  const STEP = { frame: [0, 400], others: [500, 1900], ours: [2200, 3300], take: [3500, 4000] }, PANEL = 4500;
  const TOTAL = PANEL * PANELS.length;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const ease = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const at = (t, [a, b]) => clamp01((t - a) / (b - a));
  const FULL = W;
  function render(t) {
    panels.forEach((p, i) => {
      const u = t - i * PANEL;
      const f = at(u, STEP.frame);
      p.title.style.opacity = p.frame.style.opacity = f;
      p.clips[0].setAttribute('width', FULL * ease(at(u, STEP.others)));
      p.clips[1].setAttribute('width', FULL * ease(at(u, STEP.ours)));
      p.take.style.opacity = at(u, STEP.take);
    });
  }

  const btn = document.createElement('button');
  btn.className = 'mfig-replay';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Replay the plot animation');
  btn.innerHTML = '<i class="fas fa-rotate-right" aria-hidden="true"></i>';
  root.appendChild(btn);

  let running = false;
  function play() {
    if (running) return;
    running = true;
    root.classList.remove('done');
    const t0 = performance.now();
    const tick = now => {
      const t = now - t0;
      render(t);
      if (t < TOTAL) requestAnimationFrame(tick);
      else { running = false; root.classList.add('done'); }
    };
    requestAnimationFrame(tick);
  }
  btn.addEventListener('click', play);

  const still = !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) { render(TOTAL); root.classList.add('done'); return; }
  render(0);
  new IntersectionObserver((es, io) => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.disconnect();
    play();
  }), { threshold: 0.5 }).observe(root);
})();
