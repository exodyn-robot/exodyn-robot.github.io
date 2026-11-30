// Method figure, built up step by step the first time it scrolls into view; it stops on the whole figure.
// Coordinates are pixels of method.png (2000 x 808). The empty panels come from method_panels.png
// (src/method_panels.py); every other piece is a region of method.png faded in over them.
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
  // each step fades in at t (ms) and takes FADE ms
  const FADE = 500;
  const STEPS = [
    // scene dynamics in real
    { t: 0,    src: PANELS, poly: R(10, 11, 790, 434) },
    { t: 500,  poly: R(22, 92, 312, 336) },          // robot-free recording
    { t: 1200, poly: R(312, 138, 446, 312) },        // 200 real
    { t: 1900, poly: R(446, 104, 602, 282) },        // diffusion model
    { t: 2600, poly: R(602, 118, 745, 312) },        // 100k generated
    // actor dynamics in sim
    { t: 3400, src: PANELS, poly: R(799, 11, 1990, 434) },
    { t: 3400, poly: R(745, 182, 822, 206) },        // generated motion into the simulator
    { t: 4100, poly: R(817, 68, 1321, 420) },        // soft replay: guidance, gravity, contact
    { t: 4800, poly: R(1321, 98, 1458, 182) },       // object state
    { t: 5500, poly: ACTOR },
    { t: 6200, poly: CRITIC },
    // deploy in real
    { t: 7000, src: PANELS, poly: R(476, 447, 1990, 797) },
    { t: 7000, poly: [[1515, 407], [1800, 407], [1800, 548], [1633, 548], [1633, 742], [1517, 742]] },  // copy and freeze
    { t: 7700, poly: R(494, 509, 1518, 780) },       // camera, detector, policy inputs
    { t: 8400, poly: R(1632, 553, 1990, 742) },      // a_t on the real robot
    { t: 9100, poly: R(6, 466, 477, 782) },          // privileged / onboard key
  ];
  const pct = (v, n) => (100 * v / n).toFixed(3) + '%';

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
      const el = document.createElement('div');
      el.className = 'mfig-piece';
      el.style.clipPath = 'polygon(' + s.poly.map(([x, y]) => pct(x, W) + ' ' + pct(y, H)).join(',') + ')';
      el.style.backgroundImage = `url(${s.src || FULL})`;
      root.insertBefore(el, btn);
      pieces.push(el);
      return el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, delay: s.t, easing: 'ease-out', fill: 'both' });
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
