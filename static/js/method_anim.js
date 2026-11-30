// Method figure, built up step by step the first time it scrolls into view; it stops on the whole figure.
// Coordinates are pixels of method.png (2000 x 808). The empty panels come from method_panels.png
// (src/method_panels.py); every other piece is a region of method.png wiped in over them.
(() => {
  const root = document.getElementById('method-fig');
  if (!root || !('IntersectionObserver' in window) || !root.animate) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const W = 2000, H = 808;
  const FULL = 'static/images/method.png', PANELS = 'static/images/method_panels.png';
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // the actor (detections, joint state, pi, a_t, sim render) and the critic (V, PPO) share a column: split around
  // the PPO arrow so the critic can come in after the actor
  const ACTOR = [[1330, 182], [1514, 182], [1514, 202], [1563, 202], [1563, 236], [1590, 250], [1650, 250],
                 [1650, 182], [1990, 182], [1990, 410], [1330, 410]];
  const CRITIC = [[1458, 80], [1650, 80], [1650, 250], [1590, 250], [1563, 236], [1563, 202], [1514, 202],
                  [1514, 182], [1458, 182]];
  // t: start (ms), ms: duration, dir: r = wipe left to right, d = top to bottom, f = fade
  const STEPS = [
    // scene dynamics in real
    { t: 0,    ms: 450, dir: 'f', src: PANELS, poly: R(10, 11, 790, 434) },
    { t: 300,  ms: 650, dir: 'r', poly: R(22, 92, 312, 336) },          // robot-free recording
    { t: 1000, ms: 500, dir: 'r', poly: R(312, 138, 446, 312) },        // 200 real
    { t: 1600, ms: 500, dir: 'r', poly: R(446, 104, 602, 282) },        // diffusion model
    { t: 2200, ms: 500, dir: 'r', poly: R(602, 118, 745, 312) },        // 100k generated
    // actor dynamics in sim
    { t: 2900, ms: 450, dir: 'f', src: PANELS, poly: R(799, 11, 1990, 434) },
    { t: 2900, ms: 400, dir: 'r', poly: R(745, 182, 822, 206) },        // generated motion into the simulator
    { t: 3400, ms: 900, dir: 'r', poly: R(817, 68, 1321, 420) },        // soft replay: guidance, gravity, contact
    { t: 4500, ms: 450, dir: 'r', poly: R(1321, 98, 1458, 182) },       // object state
    { t: 5100, ms: 900, dir: 'r', poly: ACTOR },
    { t: 6200, ms: 500, dir: 'r', poly: CRITIC },
    // deploy in real
    { t: 7000, ms: 450, dir: 'f', src: PANELS, poly: R(476, 447, 1990, 797) },
    { t: 7000, ms: 900, dir: 'd', poly: [[1515, 407], [1800, 407], [1800, 548], [1633, 548], [1633, 742], [1517, 742]] },
    { t: 8100, ms: 900, dir: 'r', poly: R(494, 509, 1518, 780) },       // camera, detector, policy inputs
    { t: 9200, ms: 500, dir: 'r', poly: R(1632, 553, 1990, 742) },      // a_t on the real robot
    { t: 9900, ms: 600, dir: 'r', poly: R(6, 466, 477, 782) },          // privileged / onboard key
  ];
  const pct = (v, n) => (100 * v / n).toFixed(3) + '%';
  const ease = 'cubic-bezier(.4, 0, .2, 1)';

  const btn = document.createElement('button');
  btn.className = 'mfig-replay';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Replay the figure animation');
  btn.innerHTML = '<i class="fas fa-rotate-right" aria-hidden="true"></i>';
  root.appendChild(btn);

  let pieces = [], running = false;
  function play() {
    if (running) return;
    running = true;
    root.classList.remove('done');
    root.classList.add('playing');
    pieces.forEach(p => p.remove());
    pieces = [];
    const anims = STEPS.map(s => {
      const xs = s.poly.map(p => p[0]), ys = s.poly.map(p => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const outer = document.createElement('div');
      outer.className = 'mfig-piece';
      outer.style.clipPath = 'polygon(' + s.poly.map(([x, y]) => pct(x, W) + ' ' + pct(y, H)).join(',') + ')';
      const inner = document.createElement('div');
      inner.className = 'mfig-wipe';
      inner.style.backgroundImage = `url(${s.src || FULL})`;
      outer.appendChild(inner);
      root.insertBefore(outer, btn);
      pieces.push(outer);
      let frames;
      if (s.dir === 'r') frames = [{ clipPath: `inset(0 ${pct(W - x0, W)} 0 0)`, opacity: 0 }, { opacity: 1, offset: 0.3 },
                                   { clipPath: `inset(0 ${pct(W - x1, W)} 0 0)`, opacity: 1 }];
      else if (s.dir === 'd') frames = [{ clipPath: `inset(0 0 ${pct(H - y0, H)} 0)`, opacity: 0 }, { opacity: 1, offset: 0.3 },
                                        { clipPath: `inset(0 0 ${pct(H - y1, H)} 0)`, opacity: 1 }];
      else frames = [{ opacity: 0 }, { opacity: 1 }];
      return inner.animate(frames, { duration: s.ms, delay: s.t, easing: ease, fill: 'both' });
    });
    Promise.all(anims.map(a => a.finished)).then(() => {
      root.classList.remove('playing');          // the full figure, identical to the last step, takes over
      pieces.forEach(p => p.remove());
      pieces = [];
      root.classList.add('done');
      running = false;
    }).catch(() => { running = false; });
  }
  btn.addEventListener('click', play);

  // start once the backdrop has loaded and the figure is well into view
  const ready = Promise.all([FULL, PANELS].map(src => {
    const im = new Image();
    im.src = src;
    return im.decode ? im.decode().catch(() => {}) : Promise.resolve();
  }));
  root.classList.add('playing');               // empty until it plays; without JS the full figure stays
  new IntersectionObserver((es, io) => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.disconnect();
    ready.then(play);
  }), { threshold: 0.5 }).observe(root);
})();
