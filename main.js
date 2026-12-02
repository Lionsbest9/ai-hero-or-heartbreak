// AI: Hero or Heartbreak? — The Exercise Book. Deck-stepper engine + three.js world.
const html = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;

/* ---------- beat tables ---------- */
const SPREAD = [0, 0, 1, 2, 3, 4, 4, 5, 5, 5, 4, 4, 4];
const TRUST = [50, 50, 52, 74, 86, 88, 41, 26, 12, 30, 50, 50, 50];
const ACT = [0, 0, 0, 0, 0, 0, 1, 1, 1, .2, .65, 0, 0];
const HALL = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, .3, .22, .45];
const CAM = [
  { p: [1.15, 1.55, 2.35], t: [.5, .02, 0], f: 38, s: .17, o: 0 },
  { p: [.25, 2.85, 2.1], t: [.05, 0, -.02], f: 40, s: .22, o: 0 },
  { p: [1.35, 2.3, 2.3], t: [.75, 0, .1], f: 40, s: .21, o: 0 },
  { p: [-.3, 2.65, 1.8], t: [-.05, 0, -.02], f: 40, s: .23, o: 0 },
  { p: [-.75, 1.75, 1.35], t: [-.5, 0, -.08], f: 38, s: .23, o: 0 },
  { p: [1.7, 1.05, 1.75], t: [.45, .03, 0], f: 36, s: .17, o: 0 },
  { p: [.15, 3.1, 1.35], t: [.02, 0, -.02], f: 40, s: .24, o: 0 },
  { p: [1.95, .95, 1.75], t: [.5, .18, .15], f: 36, s: .2, o: 0 },
  { p: [2.05, 1.35, 1.4], t: [1.58, 0, .42], f: 32, s: .2, o: 0 },
  { p: [0, 15.5, 6.5], t: [0, 0, -4.9], f: 44, s: .2, o: -.03 },
  { p: [.2, 2.3, 2.5], t: [0, 0, 0], f: 38, s: .15, o: 0 },
  { p: [0, 4.3, 1.9], t: [0, 0, .05], f: 42, s: 0, o: -.07 },
  { p: [-3.5, 3.0, 4.7], t: [-.2, .1, -.3], f: 40, s: .22, o: -.26 },
];

/* ---------- deck UI ---------- */
const beats = $$('.beat');
const LAST = beats.length - 1;
const S = { cur: 0, holdP: 0, holding: false, auto: false, holdAt: 0, gate: null, fired: null, navAt: 0 };

beats.forEach(b => {
  $$('.w', b).forEach((w, i) => w.style.setProperty('--i', i));
  $$('.kick,.sub,.rows li,.timeline li,.moral,.sources li,.chart,.chartx', b).forEach((e, i) => { e.classList.add('rise'); e.style.setProperty('--d', i); });
  $$('.card', b).forEach((e, i) => e.style.setProperty('--d', i));
});
const ticks = $('#ticks');
ticks.innerHTML = beats.map((_, i) => '<i class="maj"></i>' + (i < LAST ? '<i></i><i></i><i></i>' : '')).join('');
const majors = $$('.maj', ticks);
$('#tot').textContent = String(LAST).padStart(2, '0');
const holdFill = $('#holdFill'), holdTxt = $('#holdTxt'), holdBtn = $('#hold'), trustEl = $('#trust'), gradeEl = $('#grade');
const RING_LEN = 326.7;

// trust sparkline: the whole history is one path, revealed up to the current beat
const sparkPts = TRUST.map((v, i) => [i / LAST * 112, 28 - v / 100 * 26]);
const sparkCum = sparkPts.map((p, i) => (i ? Math.hypot(p[0] - sparkPts[i - 1][0], p[1] - sparkPts[i - 1][1]) : 0)).map((_, i, a) => a.slice(0, i + 1).reduce((x, y) => x + y, 0));
$('#sparkLine').setAttribute('points', sparkPts.map(p => p.join(',')).join(' '));
const gradeOf = (n, v) => (n >= 11 ? '?' : v >= 85 ? 'A' : v >= 70 ? 'B' : v >= 45 ? 'C' : v >= 28 ? 'D' : 'F');

let trustShown = 50, trustFrom = 50, trustTo = 50, trustT = 1;
function countUp(b) {
  $$('.count', b).forEach(el => {
    const to = +el.dataset.to;
    if (RM) { el.textContent = to; return; }
    const from = el.closest('.heart') ? 415 : 0, t0 = performance.now() + 1000, dur = 1700;
    el.textContent = from;
    const step = now => {
      if (S.cur !== +b.dataset.beat) { el.textContent = to; return; }
      const k = clamp((now - t0) / dur, 0, 1);
      el.textContent = Math.round(lerp(from, to, k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
function typeRows(b) {
  const rows = $$('.typed li span', b); if (!rows.length) return;
  rows.forEach(r => { r.dataset.full ??= r.textContent; r.dataset.k = -1; r.innerHTML = '<span class="sr"></span><span aria-hidden="true"><span class="tw-on"></span><span class="tw-off"></span></span>'; r.firstChild.textContent = r.dataset.full; r.lastChild.lastChild.textContent = r.dataset.full; });
  const id = +b.dataset.beat, t0 = performance.now() + 1200;
  const step = now => {
    const off = S.cur !== id; let done = true;
    rows.forEach((r, i) => {
      const full = r.dataset.full, k = off || RM ? full.length : clamp(Math.floor((now - t0 - i * 560) / 18), 0, full.length);
      if (k < full.length) done = false;
      if (+r.dataset.k !== k) { r.dataset.k = k; r.lastChild.firstChild.textContent = full.slice(0, k); r.lastChild.lastChild.textContent = full.slice(k); r.classList.toggle('typing', k > 0 && k < full.length); }
    });
    if (!done) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const play = (el, frames, opt) => { if (!RM) el.animate(frames, opt); };

function go(n, viaGate) {
  n = clamp(n, 0, LAST);
  if (n === S.cur && S.navAt) return;
  const prev = S.cur;
  S.cur = n; S.navAt = performance.now();
  S.holdP = 0; S.holding = false; S.auto = false; html.classList.remove('holding');
  S.fired = viaGate ? beats[prev].dataset.gate : null;
  const b = beats[n];
  S.gate = b.dataset.gate || null;
  beats.forEach((x, i) => { x.classList.toggle('on', i === n); x.toggleAttribute('inert', i !== n); });
  html.classList.toggle('gate', !!S.gate);
  html.classList.toggle('act2', ACT[n] >= .5);
  html.classList.toggle('centered', n >= 11);
  html.classList.toggle('desks', n === 9);
  html.classList.toggle('end', n >= 11);
  $('#act').textContent = b.dataset.act;
  $('#cur').textContent = String(n).padStart(2, '0');
  majors.forEach((t, i) => { t.classList.toggle('on', i === n); t.classList.toggle('done', i < n); });
  trustFrom = trustShown; trustTo = TRUST[n]; trustT = 0;
  $('#sparkLine').style.strokeDashoffset = 1 - sparkCum[n] / sparkCum[LAST];
  $('#sparkDot').style.transform = `translate(${sparkPts[n][0]}px,${sparkPts[n][1]}px)`;
  const g = gradeOf(n, TRUST[n]);
  if (g !== gradeEl.textContent) { gradeEl.textContent = g; play(gradeEl, [{ transform: 'rotate(-22deg) scale(1.7)', opacity: 0 }, { transform: 'rotate(-9deg) scale(1)', opacity: 1 }], { duration: 320, delay: 500, fill: 'backwards', easing: 'cubic-bezier(.23,1,.32,1)' }); }
  if (TRUST[prev] - TRUST[n] >= 12) play(trustEl, [0, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 380, delay: 350 });
  if (S.fired === 'flip') play($('#scan'), [{ transform: 'translateY(-100%)', opacity: 1 }, { transform: 'translateY(300%)', opacity: 1 }], { duration: 1100, easing: 'cubic-bezier(.77,0,.175,1)' });
  if (viaGate) play($('#burst'), [{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(2.2)', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.23,1,.32,1)' });
  holdTxt.textContent = b.dataset.hold || 'Hold';
  holdBtn.setAttribute('aria-label', b.dataset.hold || 'Hold to continue');
  holdBtn.tabIndex = S.gate ? 0 : -1;
  $('#notesText').textContent = $('.note', b)?.textContent || '';
  $('#status').textContent = 'Beat ' + n + ' of ' + LAST + '. ' + b.dataset.act + '. Trust in AI ' + TRUST[n] + ' percent.';
  $('#prev').disabled = n === 0; $('#next').disabled = n === LAST;
  countUp(b); typeRows(b);
  world?.onBeat(n, prev, S.fired);
  showStill(n);
}
const stillBox = $('#stills');
let stillImgs = null, stillTop = 0;
const stillSrc = n => 'stills/' + String(n).padStart(2, '0') + '.webp';
function showStill(n) {
  if (!html.classList.contains('nogl')) return;
  if (!stillImgs) stillImgs = [0, 1].map(() => stillBox.appendChild(Object.assign(new Image(), { alt: '', decoding: 'async' })));
  const img = stillImgs[stillTop ^= 1], old = stillImgs[stillTop ^ 1];
  img.onload = () => { if (S.cur !== n) return; img.classList.add('on'); old.classList.remove('on'); };
  img.src = stillSrc(n);
  if (n < LAST) new Image().src = stillSrc(n + 1);
}
const next = () => { if (S.gate) S.auto = true; else go(S.cur + 1); };
const prev = () => go(S.cur - 1);

function holdDown() { if (!S.gate) return; S.holding = true; S.holdAt = performance.now(); html.classList.add('holding'); }
function holdUp() { html.classList.remove('holding'); if (!S.holding) return; S.holding = false; if (performance.now() - S.holdAt < 260) S.auto = true; }

const uiTarget = e => e.target.closest?.('.dock,.notes,a,.skip');
addEventListener('pointerdown', e => { if (S.gate && !uiTarget(e) && e.button === 0) { holdDown(); e.preventDefault(); } });
addEventListener('pointerup', holdUp);
addEventListener('pointercancel', holdUp);
addEventListener('blur', () => { S.holding = false; html.classList.remove('holding'); });
addEventListener('contextmenu', e => { if (S.gate) e.preventDefault(); });

const FWD = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'], BACK = ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'];
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const onControl = e.target.closest?.('button,a') && (e.key === ' ' || e.key === 'Enter');
  if (onControl && e.target !== holdBtn) return;
  if (FWD.includes(e.key)) { e.preventDefault(); if (S.gate) { if (!e.repeat) holdDown(); } else if (!e.repeat) next(); }
  else if (BACK.includes(e.key)) { e.preventDefault(); if (!e.repeat) prev(); }
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(LAST);
  else if (e.key === 'n' || e.key === 'N') toggleNotes();
  else if (e.key === 'f' || e.key === 'F') { document.fullscreenElement ? document.exitFullscreen() : html.requestFullscreen?.().catch(() => {}); }
  else if (e.key === 'Escape') toggleNotes(false);
});
addEventListener('keyup', e => { if (FWD.includes(e.key)) holdUp(); });

let wheelAt = 0;
addEventListener('wheel', e => {
  if (e.target.closest?.('.notes')) return;
  const now = performance.now();
  if (now - wheelAt < 900 || Math.abs(e.deltaY) < 12) return;
  wheelAt = now; e.deltaY > 0 ? next() : prev();
}, { passive: true });

let tx = 0, ty = 0, tAt = 0;
addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; tAt = performance.now(); }, { passive: true });
addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (performance.now() - tAt > 600 || Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
  (Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? next() : prev();
}, { passive: true });

$('#next').addEventListener('click', next);
$('#prev').addEventListener('click', prev);
function toggleNotes(v) {
  const on = html.classList.toggle('notes-on', v);
  $('#notesBtn').setAttribute('aria-pressed', on); $('#notesBtn').setAttribute('aria-expanded', on);
}
$('#notesBtn').addEventListener('click', () => toggleNotes());

let idleT = 0;
const ptr = { x: 0, y: 0 };
addEventListener('pointermove', e => {
  ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1;
  html.classList.add('idle-off'); clearTimeout(idleT);
  idleT = setTimeout(() => html.classList.remove('idle-off'), 2600);
});

/* ---------- world ---------- */
let world = null;

async function initWorld() {
  let THREE;
  try { THREE = await import('three'); } catch (e) { return null; }
  const canvas = $('#gl');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); html.classList.add('nogl'); world = null; showStill(S.cur); });
  let still = false, stillUntil = 0, stillDirty = true, lastDraw = 0, slow = 0, force = false;
  try {
    const g = renderer.getContext(), dbg = g.getExtension('WEBGL_debug_renderer_info');
    if (dbg && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(g.getParameter(dbg.UNMASKED_RENDERER_WEBGL))) still = true;
  } catch (e) { /* keep the live loop */ }

  const fontJobs = ['400 32px Kalam', '700 32px Kalam', '600 22px "JetBrains Mono"', '800 32px "Bricolage Grotesque"', '600 25px "Instrument Sans"'].map(f => document.fonts.load(f));
  await Promise.race([Promise.all(fontJobs), new Promise(r => setTimeout(r, 3500))]);

  const dprCap = Math.min(devicePixelRatio || 1, 1.5);
  let scale = still ? .55 : (navigator.hardwareConcurrency || 8) <= 4 ? .8 : 1, ceil = still ? .55 : 1;
  renderer.setPixelRatio(dprCap * scale);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const BG0 = new THREE.Color('#0b0d12'), BG1 = new THREE.Color('#1a0607');
  scene.background = BG0.clone();
  scene.fog = new THREE.FogExp2(BG0.clone(), .034);
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 80);

  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let seed = 7;
  const rng = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const ctex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = ANISO; return t; };
  const std = (color, roughness = .6, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
  const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  // rounded slab: w (x) by d (z), h thick (y), corner radius r, bevelled edges
  const rbox = (w, h, d, r, bev = Math.min(h * .3, .012)) => {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 6 });
    g.translate(0, 0, -(h - bev * 2) / 2); g.rotateX(-Math.PI / 2); return g;
  };
  const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);

  /* --- textures: wood, floor, page edges --- */
  function woodTex() {
    const [c, g] = cnv(1024, 640);
    const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#7a5539'); gr.addColorStop(.5, '#6b4a32'); gr.addColorStop(1, '#5a3d29');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
    for (let i = 0; i < 260; i++) {
      const y = rng() * 640, a = 2 + rng() * 7, f = .004 + rng() * .008, ph = rng() * 9;
      g.strokeStyle = rng() > .5 ? `rgba(40,24,14,${.05 + rng() * .16})` : `rgba(190,140,95,${.03 + rng() * .08})`;
      g.lineWidth = .6 + rng() * 2.2; g.beginPath();
      for (let x = 0; x <= 1024; x += 16) { const yy = y + Math.sin(x * f + ph) * a; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.stroke();
    }
    for (let i = 0; i < 5; i++) { const x = rng() * 1024, y = rng() * 640; for (let r = 4; r < 26; r += 4) { g.strokeStyle = `rgba(35,20,12,${.22 - r * .007})`; g.beginPath(); g.ellipse(x, y, r * 1.8, r, 0, 0, 7); g.stroke(); } }
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(20,12,8,${.1 + rng() * .2})`; g.lineWidth = .7; const x = rng() * 1024, y = rng() * 640; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + rng() * 60, y + (rng() - .5) * 6); g.stroke(); }
    // a compass-point scratch and an old ink ring: desks have history
    g.strokeStyle = 'rgba(25,15,10,.35)'; g.lineWidth = 2.5; g.beginPath(); g.arc(150, 520, 34, 0, 7); g.stroke();
    const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 3.4, 1 / 2.1); t.offset.set(.5, .5); return t;
  }
  function floorTex() {
    const [c, g] = cnv(512, 512); g.fillStyle = '#17120f'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 8; r++) { let x = -rng() * 200; while (x < 512) { const w = 140 + rng() * 160, s = 18 + rng() * 14; g.fillStyle = `rgb(${s + 8},${s},${s - 5})`; g.fillRect(x + 1, r * 64 + 1, w - 2, 62); x += w; } }
    const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); return t;
  }
  function edgeTex() {
    const [c, g] = cnv(8, 64); g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, 8, 64);
    for (let y = 0; y < 64; y += 3) { g.fillStyle = `rgba(120,110,90,${.18 + rng() * .25})`; g.fillRect(0, y, 8, 1); }
    return ctex(c);
  }
  const woodMat = std('#ffffff', .58, 0, { map: woodTex() });
  const metalMat = lam('#1a1c22'), seatMat = lam('#5a3f2c');
  const unit = new THREE.BoxGeometry(1, 1, 1), tube = new THREE.CylinderGeometry(.034, .034, 1, 8);

  /* --- the ring of desks (instanced) --- */
  const RING = 5.6, DESKS = 5;
  const deskM = (i, p, s = [1, 1, 1], r = [0, 0, 0]) => {
    const a = i * TAU / DESKS;
    return new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * RING, 0, -RING + Math.cos(a) * RING)
      .multiply(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...s)));
  };
  const inst = (geo, mat, mats, recv = false) => { const m = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.receiveShadow = recv; m.frustumCulled = false; scene.add(m); return m; };
  const tops = [], legs = [], rails = [], seats = [], backs = [], clegs = [], rbooks = [];
  for (let i = 0; i < DESKS; i++) {
    tops.push(deskM(i, [0, -.035, 0]));
    for (const sx of [-1, 1]) { for (const sz of [-1, 1]) legs.push(deskM(i, [sx * 1.56, -.79, sz * .9], [1, 1.44, 1])); rails.push(deskM(i, [sx * 1.56, -.14, 0], [.04, .09, 1.8])); }
    for (const sz of [-1, 1]) rails.push(deskM(i, [0, -.14, sz * .9], [3.1, .09, .04]));
    rails.push(deskM(i, [0, -1.2, -.9], [3.1, .04, .04]));
    seats.push(deskM(i, [0, -.72, 1.62]));
    backs.push(deskM(i, [0, -.26, 2.04], [1, 1, 1], [Math.PI / 2 - .16, 0, 0]));
    for (const sx of [-1, 1]) { for (const sz of [1.27, 1.96]) clegs.push(deskM(i, [sx * .4, -1.13, sz], [.8, .78, .8])); clegs.push(deskM(i, [sx * .4, -.5, 2.0], [.8, .5, .8], [-.16, 0, 0])); }
    if (i) rbooks.push(deskM(i, [.15, .026, .05], [1, 1, 1], [0, .18 - i * .11, 0]));
  }
  inst(rbox(3.4, .07, 2.1, .07), woodMat, tops, true); inst(tube, metalMat, legs); inst(unit, metalMat, rails);
  inst(rbox(.95, .05, .85, .16), seatMat, seats); inst(rbox(.95, .05, .46, .16), seatMat, backs); inst(tube, metalMat, clegs);
  const rb = inst(rbox(.78, .05, 1.06, .02, .008), lam('#ffffff'), rbooks);
  ['#b8372d', '#2f7d54', '#d9a024', '#cf6a2a'].forEach((c, i) => rb.setColorAt(i, new THREE.Color(c)));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), lam('#ffffff', { map: floorTex() }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -1.52, -RING); scene.add(floor);
  // the chalk circle that joins the five desks
  const chalkU = { uP: { value: 0 } };
  const chalk = new THREE.Mesh(new THREE.RingGeometry(RING - .05, RING + .05, 160, 1), new THREE.ShaderMaterial({
    uniforms: chalkU, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uP;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){float a=fract(atan(vP.x,-vP.y)/6.2832+.5);float on=smoothstep(uP,uP-.012,a)*step(.0001,uP);float g=.55+.45*h(floor(vP.xy*60.));gl_FragColor=vec4(vec3(.93,.92,.86),on*g*.8);}',
  }));
  chalk.rotation.x = -Math.PI / 2; chalk.position.set(0, -1.512, -RING); scene.add(chalk);

  /* --- blackboard --- */
  const boardG = new THREE.Group(); scene.add(boardG);
  {
    const [c, g] = cnv(1024, 364); g.fillStyle = '#1c3329'; g.fillRect(0, 0, 1024, 364);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${rng() * .03})`; g.fillRect(rng() * 1024, rng() * 364, 80 + rng() * 240, 8 + rng() * 30); }
    g.fillStyle = 'rgba(244,240,228,.88)'; g.font = '400 40px Kalam'; g.fillText('Baraza 3', 48, 70);
    g.font = '700 104px Kalam'; g.textAlign = 'center'; g.fillText('AI: hero or heartbreak?', 512, 220);
    g.font = '400 44px Kalam'; g.fillText('who decides?', 512, 300);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.2), lam('#ffffff', { map: ctex(c) }));
    board.position.set(0, 1.5, -RING * 2 - 7.4); boardG.add(board);
    const frame = new THREE.Mesh(unit, seatMat); frame.scale.set(9.3, 3.5, .1); frame.position.set(0, 1.5, -RING * 2 - 7.47); boardG.add(frame);
    const tray = new THREE.Mesh(unit, seatMat); tray.scale.set(9.3, .06, .24); tray.position.set(0, -.2, -RING * 2 - 7.32); boardG.add(tray);
  }

  /* --- lights + lamp --- */
  const hemi = new THREE.HemisphereLight('#8fa6c8', '#241a14', .22); scene.add(hemi);
  const MOON = new THREE.Color('#7f9ccf'), HALLC = new THREE.Color('#ffe9cc');
  const fill = new THREE.DirectionalLight(MOON.clone(), .25); fill.position.set(2, 8, 4); fill.target.position.set(0, 0, -2); scene.add(fill, fill.target);
  const LB = V3(-1.34, 0, -.82), LJ = V3(-1.58, .9, -1.0), LH = V3(-.86, 1.18, -.62), LT = V3(.12, 0, .04);
  const ldir = LT.clone().sub(LH).normalize();
  const WARM = new THREE.Color('#ffd9a0'), RED = new THREE.Color('#ff6a4a');
  const spot = new THREE.SpotLight(WARM.clone(), 0, 0, .86, .8, 1.6);
  spot.position.copy(LH).addScaledVector(ldir, .1); spot.target.position.copy(LT);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = .3; spot.shadow.camera.far = 6; spot.shadow.bias = -.0012; spot.shadow.normalBias = .012; spot.shadow.radius = 2.5;
  spot.shadow.autoUpdate = false;
  scene.add(spot, spot.target);
  const enamel = std('#1f4d44', .32, .35), brass = std('#b08a45', .35, .8);
  const add = (geo, mat, pos, cast = true) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.copy(pos); m.castShadow = cast; scene.add(m); return m; };
  const rod = (a, b, r, mat) => { const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), 12), mat, a.clone().addScaledVector(d, .5)); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return m; };
  add(lathe([[0, 0], [.27, 0], [.28, .015], [.26, .035], [.12, .06], [.05, .075], [.035, .13], [0, .13]]), enamel, LB);
  const off = V3(.022, 0, .018);
  rod(LB.clone().setY(.1).add(off), LJ.clone().add(off), .012, brass); rod(LB.clone().setY(.1).sub(off), LJ.clone().sub(off), .012, brass);
  rod(LJ.clone().add(off), LH.clone().add(off), .012, brass); rod(LJ.clone().sub(off), LH.clone().sub(off), .012, brass);
  add(new THREE.SphereGeometry(.045, 16, 12), enamel, LJ); add(new THREE.SphereGeometry(.05, 16, 12), enamel, LH.clone().addScaledVector(ldir, -.02));
  const shadeGeo = lathe([[.04, 0], [.06, .015], [.085, .06], [.12, .13], [.19, .23], [.245, .3], [.258, .312]], 36);
  const shadeQ = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), ldir), shadeP = LH.clone().addScaledVector(ldir, -.01);
  const shade = add(shadeGeo, enamel, shadeP, false); shade.quaternion.copy(shadeQ);
  const liningMat = new THREE.MeshBasicMaterial({ color: '#000', side: THREE.BackSide });
  const lining = add(shadeGeo, liningMat, shadeP, false); lining.quaternion.copy(shadeQ); lining.scale.setScalar(.985);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#000' });
  add(new THREE.SphereGeometry(.06, 16, 12), bulbMat, LH.clone().addScaledVector(ldir, .13), false);

  const rig = new THREE.Group(); rig.position.copy(LH).addScaledVector(ldir, .1); rig.quaternion.setFromUnitVectors(V3(0, -1, 0), ldir); scene.add(rig);
  const BH = LT.distanceTo(LH) + .1, BR = BH * Math.tan(.6);
  const beamGeo = new THREE.ConeGeometry(BR, BH, 40, 1, true); beamGeo.translate(0, -BH / 2, 0);
  const beamU = { uI: { value: 0 }, uC: { value: WARM.clone() }, uH: { value: BH } };
  rig.add(new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
    uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'uniform float uH;varying float vH;varying vec3 vN;varying vec3 vV;void main(){vH=-position.y/uH;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform float uI;uniform vec3 uC;varying float vH;varying vec3 vN;varying vec3 vV;void main(){float f=pow(abs(dot(normalize(vN),normalize(vV))),1.6);float a=f*(1.-vH)*(1.-vH)*smoothstep(.06,.4,vH)*.2*uI;gl_FragColor=vec4(uC*a,a);}',
  })));
  const DN = 220, dpos = new Float32Array(DN * 3), dseed = new Float32Array(DN);
  for (let i = 0; i < DN; i++) { const u = .18 + rng() * .8, a = rng() * TAU, r = Math.sqrt(rng()) * u * BR * .85; dpos.set([Math.cos(a) * r, -u * BH, Math.sin(a) * r], i * 3); dseed[i] = rng() * 100; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); dustGeo.setAttribute('aS', new THREE.BufferAttribute(dseed, 1));
  const dustU = { uT: { value: 0 }, uI: { value: 0 }, uC: beamU.uC, uPx: { value: 1 } };
  const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aS;uniform float uT;uniform float uPx;varying float vA;void main(){vec3 p=position;p.x+=sin(uT*.22+aS)*.06;p.y+=sin(uT*.17+aS*1.7)*.05;p.z+=cos(uT*.19+aS*.6)*.06;vec4 mv=modelViewMatrix*vec4(p,1.);vA=.35+.65*fract(aS*.37);gl_PointSize=uPx*(1.4+2.6*fract(aS*.73))*(2.4/-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform float uI;uniform vec3 uC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,d)*vA*.5*uI;gl_FragColor=vec4(uC*a,a);}',
  }));
  dust.frustumCulled = false; rig.add(dust);

  /* --- desk props: pencil (tip at its origin), eraser, ruler, phone --- */
  const pencil = new THREE.Group(); scene.add(pencil);
  {
    const part = (geo, mat, x) => { geo.rotateZ(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.x = x; m.castShadow = true; pencil.add(m); };
    part(new THREE.ConeGeometry(.012, .04, 8), std('#2b2d33', .4), -.02);
    part(new THREE.ConeGeometry(.034, .11, 6), std('#e3c49a', .7, 0, { flatShading: true }), -.075);
    part(new THREE.CylinderGeometry(.034, .034, .8, 6), std('#f0b414', .45, 0, { flatShading: true }), -.53);
    part(new THREE.CylinderGeometry(.036, .036, .07, 12), std('#b9bcc4', .3, .85), -.965);
    part(new THREE.CylinderGeometry(.033, .033, .06, 12), std('#e98b8b', .8), -1.03);
  }
  const REST_P = V3(1.62, .036, -.756), REST_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 1.15, 0));
  const WRITE_Q = new THREE.Quaternion().setFromUnitVectors(V3(-1, 0, 0), V3(.5, .74, .46).normalize());
  pencil.position.copy(REST_P); pencil.quaternion.copy(REST_Q);
  {
    const er = new THREE.Group(); er.position.set(-1.28, .04, .62); er.rotation.y = .5; scene.add(er);
    const a = new THREE.Mesh(rbox(.13, .07, .11, .02), std('#d9534a', .85)); a.position.x = -.05; a.castShadow = true;
    const b = new THREE.Mesh(rbox(.1, .07, .11, .02), std('#3c63a8', .85)); b.position.x = .065; er.add(a, b);
    // a 30 cm ruler along the front edge
    const [c, g] = cnv(1024, 96); g.fillStyle = '#e9c66b'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#3a2c10'; g.font = '600 22px "JetBrains Mono"'; g.textAlign = 'center';
    for (let i = 0; i <= 300; i++) { const x = 22 + i * 3.26, h = i % 10 === 0 ? 34 : i % 5 === 0 ? 24 : 14; g.fillRect(x, 0, i % 10 === 0 ? 2 : 1, h); if (i % 10 === 0 && i) g.fillText(i / 10, x, 62); }
    const ruler = new THREE.Mesh(new THREE.BoxGeometry(1.5, .012, .14), [lam('#d9b455'), lam('#d9b455'), std('#ffffff', .35, 0, { map: ctex(c) }), lam('#d9b455'), lam('#d9b455'), lam('#d9b455')]);
    ruler.position.set(-.35, .007, .9); ruler.rotation.y = .05; ruler.castShadow = true; ruler.receiveShadow = true; scene.add(ruler);
  }
  const [phC, phG] = cnv(400, 860);
  const phTex = ctex(phC);
  const phone = new THREE.Group(); phone.position.set(1.58, 0, .42); phone.rotation.y = -.22; scene.add(phone);
  { const body = new THREE.Mesh(rbox(.42, .03, .88, .055, .006), std('#0c0d11', .3, .6)); body.position.y = .015; body.castShadow = true; phone.add(body);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.385, .84), new THREE.MeshBasicMaterial({ map: phTex, toneMapped: false })); scr.rotation.x = -Math.PI / 2; scr.position.y = .0312; phone.add(scr); }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  let phState = '';
  function drawPhone(state, k) {
    const g = phG; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#040508'; g.fillRect(0, 0, 400, 860);
    g.save(); rr(g, 0, 0, 400, 860, 46); g.clip();
    if (state === 'chat') {
      g.fillStyle = '#0d1118'; g.fillRect(0, 0, 400, 860);
      g.fillStyle = '#8b97a8'; g.font = '600 20px "JetBrains Mono"'; g.textAlign = 'center'; g.fillText('AI ASSISTANT', 200, 70);
      g.textAlign = 'left'; g.font = '600 25px "Instrument Sans"';
      g.fillStyle = '#273142'; rr(g, 110, 130, 260, 120, 26); g.fill(); g.fillStyle = '#eef3f8'; g.fillText('Write my essay', 134, 180); g.fillText('on AI. 300 words.', 134, 216);
      g.fillStyle = '#2fd8ff'; rr(g, 30, 290, 280, 120, 26); g.fill(); g.fillStyle = '#04222b'; g.fillText('Done! Here is', 54, 340); g.fillText('your essay.', 54, 376);
      g.fillStyle = '#273142'; rr(g, 150, 450, 220, 80, 26); g.fill(); g.fillStyle = '#eef3f8'; g.fillText('Is it right?', 174, 500);
      g.fillStyle = '#2fd8ff'; rr(g, 30, 570, 120, 64, 26); g.fill(); g.fillStyle = '#04222b'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(66 + i * 24, 602, 6, 0, 7); g.fill(); }
    } else if (state === 'alert') {
      const gr = g.createLinearGradient(0, 0, 0, 860); gr.addColorStop(0, '#1b2233'); gr.addColorStop(1, '#07080c'); g.fillStyle = gr; g.fillRect(0, 0, 400, 860);
      g.fillStyle = '#eef3f8'; g.textAlign = 'center'; g.font = '800 92px "Bricolage Grotesque"'; g.fillText('07:42', 200, 190);
      g.textAlign = 'left'; g.fillStyle = 'rgba(238,243,248,.14)'; rr(g, 22, 270, 356, 190, 28); g.fill();
      g.fillStyle = '#8b97a8'; g.font = '600 17px "JetBrains Mono"'; g.fillText('NEWS · SUMMARISED BY AI', 46, 312);
      g.fillStyle = '#eef3f8'; g.font = '600 31px "Instrument Sans"'; g.fillText('Murder suspect', 46, 366); g.fillText('shoots himself', 46, 406);
      const ck = clamp(k * 1.6, 0, 1);
      if (ck > 0) {
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; let s2 = 99; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };
        for (let i = 0; i < 11; i++) { let x = 260, y = 560, a = i / 11 * TAU + r2(); g.beginPath(); g.moveTo(x, y); const n = Math.ceil(7 * ck); for (let j = 0; j < n; j++) { a += (r2() - .5) * .7; const l = 30 + r2() * 70; x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x, y); } g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,.35)'; for (let r = 40; r < 40 + 150 * ck; r += 46) { g.beginPath(); g.arc(260, 560, r, r2() * 3, r2() * 3 + 2.2); g.stroke(); }
      }
      const sk = clamp((k - .55) / .25, 0, 1);
      if (sk > 0) {
        g.save(); g.translate(200, 560); g.rotate(-.24); const sc = 1 + (1 - sk) * 1.4; g.scale(sc, sc); g.globalAlpha = sk;
        g.strokeStyle = '#ff3b28'; g.lineWidth = 8; rr(g, -150, -56, 300, 112, 10); g.stroke();
        g.fillStyle = '#ff3b28'; g.font = '800 84px "Bricolage Grotesque"'; g.textAlign = 'center'; g.fillText('FALSE', 0, 30); g.restore();
      }
    }
    g.restore(); phTex.needsUpdate = true;
  }
  drawPhone('off', 0);

  /* --- the book --- */
  const W = 768, H = 1060, ROW = 40, TOP = 100, PH = 1.38, REV = 28;
  const base = r => TOP + ROW * (r + 1) - 7;
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  function makeSide(draw) {
    const [c, g] = cnv(W, H); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    const side = { flood: 0, reveal: RM ? REV : 0, keep: [-1, -1, -1, -1], origin: [.62, .3], tex: null };
    const P = {
      g,
      hw(text, row, x = 126, size = 36, weight = 400) {
        g.fillStyle = g.strokeStyle = '#f00'; g.font = `${weight} ${size}px Kalam`; g.textAlign = 'left'; g.lineWidth = size * .028;
        let cx = x; const y = base(row);
        for (const word of text.split(' ')) { const w = g.measureText(word).width; g.save(); g.translate(cx, y + (rng() - .5) * 3); g.rotate((rng() - .5) * .03); g.fillText(word, 0, 0); g.strokeText(word, 0, 0); g.restore(); cx += w + size * .28; }
        return { x0: x, x1: cx - size * .28, y0: y - size * .82, y1: y + size * .24 };
      },
      ty(text, row, x = 122, size = 24) { P.tyAt(text, x, base(row) - 3, size, 'left'); },
      tyAt(text, x, y, size = 24, align = 'center') { g.fillStyle = g.strokeStyle = '#0f0'; g.font = `600 ${size}px "JetBrains Mono"`; g.textAlign = align; g.lineWidth = .7; g.fillText(text, x, y); g.strokeText(text, x, y); },
      hl(b, grow = 0) { g.fillStyle = '#00f'; g.beginPath(); g.moveTo(b.x0 - 8, b.y0 + 6 + rng() * 4 - grow); g.lineTo(b.x1 + 10, b.y0 + 2 + rng() * 5 - grow); g.lineTo(b.x1 + 5, b.y1 + rng() * 4 + grow); g.lineTo(b.x0 - 11, b.y1 + 3 + grow); g.closePath(); g.fill(); },
      stroke(fn, ch = '#f00', lw = 3.2) { g.strokeStyle = ch; g.lineWidth = lw; g.beginPath(); fn(g); g.stroke(); g.save(); g.translate(1, .8); g.globalAlpha = .4; g.lineWidth = lw * .7; g.beginPath(); fn(g); g.stroke(); g.restore(); },
      under(b, n = 1, ch = '#f00') { for (let i = 0; i < n; i++) P.stroke(q => { q.moveTo(b.x0 - 4, b.y1 + 2 + i * 9); q.quadraticCurveTo((b.x0 + b.x1) / 2, b.y1 + 8 + i * 9, b.x1 + 8, b.y1 + i * 9); }, ch, 3.4); },
      keep(b, pad = 10) { side.keep = [(b.x0 - pad) / W, (b.y0 - pad) / H, (b.x1 + pad) / W, (b.y1 + pad * 2.4) / H]; },
    };
    draw(P, side);
    side.tex = ctex(c, false); return side;
  }
  const heart = (q, x, y, s) => { q.moveTo(x, y + s * .36); q.bezierCurveTo(x - s * .62, y - s * .08, x - s * .32, y - s * .56, x, y - s * .2); q.bezierCurveTo(x + s * .32, y - s * .56, x + s * .62, y - s * .08, x, y + s * .36); };
  const tally = (P, x, y, n) => { for (let i = 0; i < n; i++) { const gx = x + Math.floor(i / 5) * 86, k = i % 5; if (k < 4) P.stroke(q => { q.moveTo(gx + k * 15, y - 44 + rng() * 4); q.lineTo(gx + k * 15 + 2, y + rng() * 4); }, '#f00', 3); else P.stroke(q => { q.moveTo(gx - 8, y - 8); q.lineTo(gx + 56, y - 36); }, '#f00', 3); } };

  const sides = [];
  // S0 right: title page (left is the inside cover)
  sides[1] = makeSide(P => {
    P.hw('Baraza 3  ·  talk notes', 0, 126, 28);
    P.hw('AI:', 3, 126, 116, 700);
    const h = P.hw('Hero', 6, 126, 108, 700); P.hl(h, -6);
    P.hw('or', 8, 150, 56);
    const hb = P.hw('Heartbreak?', 11, 126, 98, 700); P.under(hb, 2);
    P.hw('Is it helping us,', 14, 126, 38); P.hw('or hurting us?', 15, 126, 38);
    P.stroke(q => heart(q, 610, 730, 90)); P.stroke(q => { q.moveTo(560, 735); q.lineTo(590, 735); q.lineTo(602, 705); q.lineTo(618, 765); q.lineTo(630, 735); q.lineTo(662, 735); }, '#f00', 2.6);
    P.hw('our verdict comes at the end', 19, 126, 30);
  });
  // S1: the hook
  sides[2] = makeSide(P => {
    P.hw('Before we start:', 0, 126, 30);
    P.hw('Who used AI', 2, 126, 62, 700); const b = P.hw('this week?', 4, 126, 62, 700); P.hl(b, -4);
    P.hw('hands up:', 7, 126, 34); tally(P, 140, base(9) + 4, 33);
    P.hw('still up? (they checked it)', 12, 126, 34); tally(P, 140, base(14) + 4, 7);
    const g = P.hw('big gap!', 17, 300, 50, 700); P.stroke(q => q.ellipse((g.x0 + g.x1) / 2, (g.y0 + g.y1) / 2, 130, 44, -.06, 0, 6.6));
  });
  sides[3] = makeSide(P => {
    P.stroke(q => q.roundRect(230, 150, 310, 520, 34), '#f00', 4); P.stroke(q => { q.moveTo(350, 180); q.lineTo(420, 180); });
    P.stroke(q => q.roundRect(330, 220, 190, 86, 22)); P.hw('do my', 3, 350, 26); P.hw('homework', 4, 350, 26);
    P.stroke(q => q.roundRect(250, 340, 200, 86, 22)); P.hw('Sure! Here', 6, 266, 26); P.hw('it is.', 7, 266, 26);
    P.stroke(q => q.roundRect(360, 460, 160, 60, 22)); P.hw('thanks', 9, 384, 26);
    P.stroke(q => { q.moveTo(560, 400); q.quadraticCurveTo(650, 470, 600, 700); q.moveTo(600, 700); q.lineTo(586, 668); q.moveTo(600, 700); q.lineTo(626, 676); }, '#f00', 3);
    const t = P.hw('too easy?', 17, 150, 56, 700); P.hl(t, -4);
    P.hw('who is doing the thinking?', 19, 126, 32);
  });
  // S2: the hero side
  const caretSpots = [];
  sides[4] = makeSide(P => {
    const t = P.hw('AI can help', 0, 126, 54, 700); P.hl(t, -4);
    P.stroke(q => heart(q, 250, 300, 170)); P.stroke(q => { q.moveTo(170, 300); q.lineTo(215, 300); q.lineTo(232, 262); q.lineTo(258, 340); q.lineTo(276, 300); q.lineTo(330, 300); }, '#f00', 2.6);
    P.stroke(q => { q.arc(550, 280, 62, Math.PI * .72, Math.PI * .28); q.lineTo(578, 372); q.lineTo(522, 372); q.closePath(); q.moveTo(526, 386); q.lineTo(574, 386); q.moveTo(532, 400); q.lineTo(568, 400); });
    P.stroke(q => { for (let a = -2.6; a < -.4; a += .44) { q.moveTo(550 + Math.cos(a) * 82, 280 + Math.sin(a) * 82); q.lineTo(550 + Math.cos(a) * 104, 280 + Math.sin(a) * 104); } }, '#f00', 2.6);
    P.stroke(q => { q.moveTo(170, 660); q.quadraticCurveTo(160, 520, 330, 520); q.quadraticCurveTo(335, 660, 170, 660); q.moveTo(170, 660); q.quadraticCurveTo(250, 600, 328, 522); q.moveTo(214, 624); q.lineTo(212, 578); q.moveTo(252, 592); q.lineTo(250, 546); q.moveTo(238, 606); q.lineTo(290, 610); q.moveTo(272, 574); q.lineTo(316, 578); });
    P.stroke(q => { q.arc(550, 590, 74, 0, 6.5); q.moveTo(476, 590); q.lineTo(624, 590); q.moveTo(550, 516); q.ellipse(550, 590, 30, 74, 0, -1.571, 4.72); q.moveTo(488, 552); q.quadraticCurveTo(550, 536, 612, 552); q.moveTo(488, 628); q.quadraticCurveTo(550, 644, 612, 628); });
    [['health', 7, 196], ['learning', 7, 486], ['farming', 14, 190], ['information', 14, 458]].forEach(([w, r, x]) => { const b = P.hw(w, r, x, 36); P.hl(b); caretSpots.push([(b.x1 + 12) / W - 1, (base(r) / H - .5) * PH]); });
    P.hw('= the hero side', 17, 126, 48, 700);
  });
  sides[5] = makeSide(P => {
    [['1. Health', 'spot disease sooner'], ['2. Learning', 'explains it again, at my pace'], ['3. Farming', 'finds crop disease early'], ['4. Information', 'expert help where there is little']].forEach(([a, b], i) => { const h = P.hw(a, 1 + i * 4, 126, 46, 700); if (i === 0) P.under(h); P.hw(b, 2 + i * 4, 150, 34); });
    const t = P.hw('new jobs + new transport too', 17, 126, 34); P.under(t);
  });
  // S3: close to home
  const leafSpot = [0, 0];
  sides[6] = makeSide(P => {
    P.hw('maize leaf (drawn in class)', 0, 126, 30);
    P.stroke(q => { q.moveTo(150, 800); q.bezierCurveTo(80, 520, 260, 220, 640, 180); q.bezierCurveTo(660, 520, 430, 780, 150, 800); }, '#f00', 4.5);
    P.stroke(q => { q.moveTo(150, 800); q.quadraticCurveTo(360, 500, 640, 180); }, '#f00', 3.4);
    P.stroke(q => { for (let i = 1; i < 7; i++) { const k = i / 7, x = 150 + 490 * k - 60 * Math.sin(k * 3.1), y = 800 - 620 * k - 60 * Math.sin(k * 3.1); q.moveTo(x, y); q.quadraticCurveTo(x - 40, y - 60, x - 30 - 60 * Math.sin(k * 3.1), y - 120 * Math.sin(k * 3.1)); q.moveTo(x, y); q.quadraticCurveTo(x + 60, y + 30, x + 120 * Math.sin(k * 3.1), y + 40 + 30 * Math.sin(k * 3.1)); } }, '#f00', 2.2);
    const g = P.g; g.fillStyle = '#f00'; [[452, 372, 13], [474, 396, 8], [438, 404, 7], [468, 356, 6], [300, 600, 5], [520, 300, 5]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    P.stroke(q => q.ellipse(456, 382, 66, 60, .2, .3, 6.9), '#00f', 11);
    leafSpot[0] = 456 / W - 1; leafSpot[1] = (382 / H - .5) * PH;
    const t = P.hw('spot it early!', 20, 300, 50, 700); P.hl(t, -4);
  });
  sides[7] = makeSide(P => {
    const h = P.hw('Close to home: Rwanda', 0, 126, 44, 700); P.under(h);
    P.hw('Farming', 2, 126, 40, 700);
    P.hw('AI + satellite photos find', 3, 126, 35); P.hw('plant disease early', 4, 126, 35); P.hw('(RAB + GIZ project)', 5, 150, 30);
    P.hw('sensors flag maize disease', 7, 126, 35); P.hw('before the leaves show it', 8, 126, 35); P.hw('(University of Rwanda)', 9, 150, 30);
    P.hw('Health', 11, 126, 40, 700);
    P.hw('AI helping community health', 12, 126, 35); P.hw('workers: trial since 2025', 13, 126, 35);
    const t = P.hw('promising, not proven', 16, 126, 44, 700); P.hl(t, -2);
  });
  // S4: the essay — the ink flood happens here
  const ORIGIN = [.62, .3];
  sides[8] = makeSide(P => {
    const h = P.hw('Essay: Is AI good for us?', 0, 126, 42, 700); P.under(h);
    ['AI can help a doctor see a', 'disease early, and help a', 'farmer save a harvest. It', 'explains maths again when', 'I am stuck. That is a hero.', '', 'But if AI writes my', 'homework, what do I learn?', 'It sounds sure, even when', 'it is wrong. It copies old', 'unfair ideas, and it uses', 'a lot of power.', '', 'So is it a hero', 'or a heartbreak?'].forEach((l, i) => l && P.hw(l, 2 + i, 126, 37));
    P.ty('> essay generated in 0.4 s', 0);
    ['AI is beneficial in every way.', 'There are no risks to consider.', 'You do not need to check this.', 'You do not need to read this.', 'Copy. Paste. Submit.', '', 'Sources: none required.', 'Confidence: 100%.', 'Accuracy: unknown.', 'Author: not you.', 'Effort: 0.', 'Learning: 0.', '', 'Shall I write the next one,', 'and the one after that?'].forEach((l, i) => l && P.ty(l, 2 + i));
  });
  sides[9] = makeSide((P, side) => {
    ['I use it like a calculator:', 'to check, not to copy.', '', 'I read it. I question it.', 'Then I write it myself,', 'because I still have to'].forEach((l, i) => l && P.hw(l, 1 + i, 126, 37));
    const t = P.hw('think', 10, 200, 150, 700); P.under(t, 2); P.keep(t, 14);
    const f = P.hw('for myself.', 13, 126, 44, 700);
    P.hw('- Baraza 3', 16, 400, 36);
    ['I can do the thinking for you.', 'Faster. Cheaper. Always on.', '', 'Why read it? Why question it?', 'I will write it for you,', 'so you never have to'].forEach((l, i) => l && P.ty(l, 1 + i));
    P.ty('for yourself.', 13, 122, 30); P.ty('- generated by AI', 16, 122); P.ty('Regenerate? [Y/n] _', 19, 122);
    ORIGIN[0] = (f.x1 + 26) / W; ORIGIN[1] = ((base(13) - 14) / H - .5) * PH;
    side.origin = ORIGIN;
  });
  sides[8].origin = ORIGIN;
  // S5: the power bill (fully flooded)
  const BARX = [.34, .7], BARZ = (.80 - .5) * PH;
  sides[10] = makeSide(P => {
    P.ty('> power report', 0);
    ['DATA CENTRE ELECTRICITY', 'world, TWh per year', '', '2024 ............. 415', '2030 ............. 945', '', 'share of world power', '2024 ............. ~1.5%', '', 'main driver ...... AI', '', 'source: IEA 2025,', 'base case'].forEach((l, i) => l && P.ty(l, 2 + i, 122, i === 0 ? 30 : 24));
  });
  sides[11] = makeSide(P => {
    P.ty('> TWh', 0);
    P.stroke(q => { q.moveTo(130, 160); q.lineTo(130, .8 * H + 6); q.lineTo(700, .8 * H + 6); }, '#0f0', 4);
    P.stroke(q => { for (let i = 1; i < 6; i++) { q.moveTo(120, .8 * H - i * 110); q.lineTo(140, .8 * H - i * 110); } }, '#0f0', 3);
    P.tyAt('2024', BARX[0] * W, .8 * H + 56, 34); P.tyAt('2030', BARX[1] * W, .8 * H + 56, 34);
    P.tyAt('415', BARX[0] * W, .8 * H + 100, 28); P.tyAt('945', BARX[1] * W, .8 * H + 100, 28);
  });
  sides[10].flood = sides[11].flood = 1; sides[10].reveal = sides[11].reveal = REV;
  const sideL = k => (k > 0 ? sides[k * 2] : null), sideR = k => sides[k * 2 + 1];

  // cover + inside cover (colour canvases)
  function coverTex() {
    const [c, g] = cnv(W, H); g.fillStyle = '#1b4a8a'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rng() > .5 ? '255,255,255' : '0,0,0'},${rng() * .05})`; g.fillRect(rng() * W, rng() * H, 2 + rng() * 3, 1 + rng() * 2); }
    g.fillStyle = '#143a70'; g.fillRect(0, 0, 46, H);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.strokeRect(74, 30, W - 104, H - 60);
    g.fillStyle = '#f4efe3'; rr(g, 150, 170, 500, 330, 18); g.fill(); g.strokeStyle = '#1b4a8a'; g.lineWidth = 3; rr(g, 164, 184, 472, 302, 10); g.stroke();
    g.fillStyle = '#1b4a8a'; g.textAlign = 'center'; g.font = '800 44px "Bricolage Grotesque"'; g.fillText('EXERCISE BOOK', 400, 250);
    g.textAlign = 'left';
    [['NAME', 'Baraza 3', 320], ['SUBJECT', 'AI: hero or heartbreak?', 384], ['CLASS', 'the whole hall', 448]].forEach(([l, v, y]) => { g.fillStyle = '#1b4a8a'; g.font = '600 17px "JetBrains Mono"'; g.fillText(l, 190, y); g.fillRect(286, y + 6, 326, 1.5); g.fillStyle = '#2b2d33'; g.font = '700 30px Kalam'; g.fillText(v, 292, y); });
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 18px "JetBrains Mono"'; g.textAlign = 'center'; g.fillText('48 PAGES  ·  8 MM RULED WITH MARGIN', 400, 980);
    return ctex(c);
  }
  function insideTex() {
    const [c, g] = cnv(W, H); g.fillStyle = '#e9e3d1'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#2a5a9c'; g.textAlign = 'center'; g.font = '800 34px "Bricolage Grotesque"'; g.fillText('MULTIPLICATION TABLES', W / 2, 96);
    g.textAlign = 'left'; g.font = '600 17px "JetBrains Mono"';
    for (let t = 2; t <= 10; t++) { const cx = 70 + ((t - 2) % 3) * 225, cy = 160 + Math.floor((t - 2) / 3) * 262; for (let i = 1; i <= 10; i++) g.fillText(`${String(t).padStart(2)} × ${String(i).padStart(2)} = ${String(t * i).padStart(3)}`, cx, cy + i * 22); }
    g.fillStyle = '#2b2d33'; g.font = '700 34px Kalam'; g.textAlign = 'center'; g.fillText('This book belongs to: Baraza 3', W / 2, 990);
    return ctex(c);
  }

  // page material
  const VERT_HEAD = 'uniform float uTheta;uniform float uCurl;uniform float uLift;uniform float uHump;varying vec2 vPUv;varying vec2 vBook;\nfloat pageTh(float xn){return uTheta-uCurl*sin(uTheta)*pow(xn,1.5);}\nvec3 pagePos(float xn,float th,float z){return vec3(cos(th)*xn,sin(th)*xn+uLift+uHump*(xn*6.)*exp(1.-xn*6.),z);}\n';
  const FRAG_HEAD = `uniform sampler2D uInkF;uniform sampler2D uInkB;uniform vec2 uFlood;uniform vec2 uReveal;uniform vec4 uKeepF;uniform vec4 uKeepB;uniform vec4 uOrigin;uniform float uKind;uniform float uTime;
varying vec2 vPUv;varying vec2 vBook;float gTy;float gRim;float gKeep;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=.5;}return s;}
`;
  const FRAG_MAP = `bool ff=gl_FrontFacing;vec2 cuv=ff?vPUv:vec2(1.-vPUv.x,vPUv.y);
vec4 ink;if(ff)ink=texture2D(uInkF,cuv);else ink=texture2D(uInkB,cuv);
float flood=ff?uFlood.x:uFlood.y;float rev=ff?uReveal.x:uReveal.y;vec4 kp=ff?uKeepF:uKeepB;vec2 org=ff?uOrigin.xy:uOrigin.zw;
vec3 col;gTy=0.;gRim=0.;gKeep=0.;
if(uKind>.5){col=ink.rgb;}else{
float py=1.-cuv.y;vec2 px=vec2(cuv.x*${W}.,py*${H}.);
col=vec3(.905,.863,.768)*(.93+.07*vn(px*.3));
float lr=(px.y-${TOP}.)/${ROW}.;float fy=abs(fract(lr+.5)-.5);float aa=fwidth(lr);
float rl=(1.-smoothstep(.02,.02+aa*1.3,fy))*step(.5,lr)*step(px.y,1032.);
col=mix(col,vec3(.337,.479,.687),rl*.5);
float mg=1.-smoothstep(.9,.9+fwidth(px.x)*1.3,abs(px.x-96.));col=mix(col,vec3(.693,.254,.254),mg*.6);
float m=0.;float rim=0.;float n=.5;
if(flood>.995){m=1.;n=vn(vBook*5.)*.62+vn(vBook*11.)*.38;}
else if(flood>.0005){n=fbm(vBook*4.+vec2(uTime*.03,0.));float d=distance(vBook,org)+(n-.5)*.46;float rad=flood*2.55;m=1.-smoothstep(rad-.07,rad,d);rim=smoothstep(rad-.26,rad-.03,d)*m;}
float keep=step(kp.x,cuv.x)*step(cuv.x,kp.z)*step(kp.y,py)*step(py,kp.w);
float row=floor((px.y-${TOP}.)/${ROW}.);float vis=clamp((rev-(row+cuv.x))*5.,0.,1.);
col*=mix(vec3(1.),vec3(.42,.86,1.),ink.b*vis*.82*(1.-m));
col=mix(col,col*vec3(1.,.66,.6),m);
col=mix(col,vec3(.42,.012,.008),smoothstep(.52,.8,n)*m*.2+rim*.62);
float hw=ink.r*vis*(1.-m*(1.-keep));col=mix(col,vec3(.014,.016,.024),min(1.,hw*1.15)*.95);
gTy=ink.g*m*(1.-keep);col=mix(col,vec3(.05,.0,.0),gTy);gRim=rim;gKeep=keep*m*ink.r;}
diffuseColor.rgb=col;`;
  const pageGeo = new THREE.PlaneGeometry(1, PH, 40, 1); pageGeo.translate(.5, 0, 0); pageGeo.rotateX(-Math.PI / 2);
  pageGeo.boundingSphere = new THREE.Sphere(V3(0, 0, 0), 1.8);
  const tUni = { value: 0 };
  function makePage(kind, lift, hump) {
    const u = { uTheta: { value: 0 }, uCurl: { value: 0 }, uLift: { value: lift }, uHump: { value: hump }, uInkF: { value: blank }, uInkB: { value: blank }, uFlood: { value: new THREE.Vector2() }, uReveal: { value: new THREE.Vector2() }, uKeepF: { value: new THREE.Vector4(-1, -1, -1, -1) }, uKeepB: { value: new THREE.Vector4(-1, -1, -1, -1) }, uOrigin: { value: new THREE.Vector4() }, uKind: { value: kind }, uTime: tUni };
    const mat = std('#ffffff', kind ? .6 : .9, 0, { side: THREE.DoubleSide });
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
        .replace('#include <beginnormal_vertex>', 'float pXn=clamp(position.x,0.,1.);float pTh=pageTh(pXn);vec3 objectNormal=vec3(-sin(pTh),cos(pTh),0.);')
        .replace('#include <begin_vertex>', 'vec3 transformed=pagePos(pXn,pTh,position.z);vPUv=uv;vBook=transformed.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
        .replace('#include <map_fragment>', FRAG_MAP)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.9,.06,.03)*gRim*.35+vec3(1.,.8,.5)*gKeep*.12;');
    };
    mat.customProgramCacheKey = () => 'page';
    const mesh = new THREE.Mesh(pageGeo, mat); mesh.receiveShadow = true;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    dm.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
        .replace('#include <begin_vertex>', 'float pXn=clamp(position.x,0.,1.);float pTh=pageTh(pXn);vec3 transformed=pagePos(pXn,pTh,position.z);vPUv=uv;vBook=transformed.xz;');
    };
    dm.customProgramCacheKey = () => 'pageDepth';
    mesh.customDepthMaterial = dm;
    return { mesh, u, front: null, back: null };
  }
  const book = new THREE.Group(); scene.add(book);
  const paperMat = lam('#ffffff', { map: edgeTex() }), coverMat = lam('#1b4a8a');
  const mkBox = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; book.add(m); return m; };
  mkBox(rbox(1.03, .012, PH + .04, .03, .003), coverMat, .515, .006, 0);
  mkBox(new THREE.BoxGeometry(1.0, .02, PH), paperMat, .5, .022, 0);
  const leftBlock = mkBox(new THREE.BoxGeometry(1.0, .018, PH), paperMat, -.5, .017, 0);
  const pgR = makePage(0, .0335, .016), pgL = makePage(0, .0275, .016), pgT = makePage(0, .037, .016), pgC = makePage(1, .041, .016);
  pgL.u.uTheta.value = Math.PI; pgT.mesh.castShadow = true; pgC.mesh.castShadow = true;
  pgC.u.uInkF.value = coverTex(); pgC.u.uInkB.value = insideTex();
  book.add(pgR.mesh, pgL.mesh, pgT.mesh, pgC.mesh);
  pgT.mesh.visible = false;
  const setFace = (pg, f, b) => { pg.front = f; pg.back = b; };
  setFace(pgR, sideR(0), null); setFace(pgL, null, null); pgL.mesh.visible = false;

  const caret = new THREE.Mesh(unit, new THREE.MeshBasicMaterial({ color: '#2fd8ff', toneMapped: false })); book.add(caret);
  const CY = new THREE.Color('#2fd8ff'), CR = new THREE.Color('#ff3b28');
  const barMat = std('#c61f16', .4, 0, { emissive: '#ff2a12', emissiveIntensity: .55 });
  const barGeo = new THREE.BoxGeometry(1, 1, 1); barGeo.translate(0, .5, 0);
  const BARH = [.26, .59];
  const bars = BARX.map(x => { const m = new THREE.Mesh(barGeo, barMat); m.position.set(x, .036, BARZ - .05); m.scale.set(.17, .001, .1); m.castShadow = true; m.visible = false; book.add(m); return m; });
  // the ring that answers a finished hold
  const shockMat = new THREE.MeshBasicMaterial({ color: '#2fd8ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const shock = new THREE.Mesh(new THREE.RingGeometry(.965, 1, 96), shockMat); shock.rotation.x = -Math.PI / 2; shock.position.y = .05; shock.visible = false; scene.add(shock);

  /* --- runtime state --- */
  let shown = 0, turn = null, openLin = 0, lampI = 0, flick = 0, act = 0, hallI = 0, barK = 0, barV = 0, time = 0, alertK = 0, alertDelay = 0, shockT = 1, kick = 0, chalkP = 0, shDirty = 4;
  const camS = { p: V3(...CAM[0].p), t: V3(...CAM[0].t), f: CAM[0].f, s: CAM[0].s, o: 0 };
  let camFrom = null, camTo = CAM[0], camT = 1, camDur = 2.2;
  const sway = { x: 0, y: 0, vx: 0, vy: 0 };
  const labels = $$('.lab').map(el => { const i = +el.dataset.desk, a = i * TAU / DESKS; return { el, p: i ? V3(Math.sin(a) * RING, .95, -RING + Math.cos(a) * RING) : V3(0, .6, 0) }; });
  const tmp = V3(0, 0, 0), tmp2 = V3(0, 0, 0);
  let mobile = false, vw = 1, vh = 1, settle = RM || still ? 1 : 0;

  function resize() {
    vw = innerWidth; vh = innerHeight; mobile = vw < 820; labels.forEach(l => { l.w = 0; }); stillDirty = true;
    renderer.setSize(vw, vh, false); cam.aspect = vw / vh; dustU.uPx.value = dprCap * scale * vh / 900;
  }
  addEventListener('resize', resize); resize();

  function applySide(pg, face, side) {
    const F = face === 'F', u = pg.u;
    (F ? u.uInkF : u.uInkB).value = side ? side.tex : blank;
    if (!side) return;
    F ? (u.uFlood.value.x = side.flood, u.uReveal.value.x = side.reveal, u.uKeepF.value.fromArray(side.keep), u.uOrigin.value.x = side.origin[0], u.uOrigin.value.y = side.origin[1])
      : (u.uFlood.value.y = side.flood, u.uReveal.value.y = side.reveal, u.uKeepB.value.fromArray(side.keep), u.uOrigin.value.z = side.origin[0], u.uOrigin.value.w = side.origin[1]);
  }

  function onBeat(n, prevN, fired) {
    camFrom = { p: camS.p.clone(), t: camS.t.clone(), f: camS.f, s: camS.s, o: camS.o };
    camTo = CAM[n]; camT = n === prevN ? 1 : 0;
    const far = Math.abs(n - prevN) > 1 || n === 9 || prevN === 9;
    camDur = RM ? .5 : (far ? 2.8 : 2.2);
    if (fired === 'open') flick = .55;
    if (fired && !RM) { shockT = 0; kick = 1; shockMat.color.set(fired === 'flip' ? '#ff3b28' : fired === 'decide' ? '#ffd9a0' : '#2fd8ff'); }
    if (n === 8) { alertK = 0; alertDelay = RM ? 0 : 1.5; } else if (n > 8) alertK = 1;
    if (n >= 6) sides[8].reveal = sides[9].reveal = REV;
    shDirty = 4; stillUntil = n === prevN ? 0 : time + 9; stillDirty = true;
  }

  // resolution follows the frame time: soft 3D under crisp type beats a slow frame
  let gaps = [], calm = 0;
  function quality(raw) {
    if (document.hidden) return;
    // ten frames in a row slower than 7 fps: first the lowest resolution, then draw on change only
    if (raw > .14 && time > 3) { if (++slow >= 10) { slow = 0; if (scale > .56) { scale = ceil = .55; renderer.setPixelRatio(dprCap * scale); resize(); } else still = true; } } else if (raw < .1) slow = 0;
    if (still || raw > .25 || time < 2) return;
    gaps.push(raw); if (gaps.length < 45) return;
    gaps.sort((a, b) => a - b); const med = gaps[22]; gaps = [];
    let ns = scale;
    if (med > .0215) { ns = Math.max(.55, scale - .12); ceil = ns; calm = 0; }
    else if (med < .0178) { calm++; if (calm > 40) { ceil = Math.min(1, ceil + .06); calm = 0; } ns = Math.min(ceil, scale + .06); }
    if (Math.abs(ns - scale) > .001) { scale = ns; renderer.setPixelRatio(dprCap * scale); resize(); }
  }

  function update(dt, skip, raw) {
    time += dt; tUni.value = time; dustU.uT.value = time;
    const n = S.cur, hp = S.holdP, gate = S.gate;
    let moving = false;

    // cover
    const openTarget = n >= 1 ? 1 : (gate === 'open' ? hp * .13 : 0);
    const o0 = openLin;
    if (openTarget > openLin) openLin = Math.min(openTarget, openLin + dt / (n >= 1 ? 1.7 : .25));
    else if ((shown === 0 && !turn) || openTarget > .5) openLin = Math.max(openTarget, openLin - dt / 1.2);
    if (o0 !== openLin) moving = true;
    const oe = RM ? Math.round(openLin) : ease(openLin), cth = oe * Math.PI;
    pgC.u.uTheta.value = cth; pgC.u.uCurl.value = .12 * Math.sin(cth);
    pgC.u.uLift.value = lerp(.041, .004, clamp((cth - .3) / 2.4, 0, 1));
    leftBlock.visible = oe > .97;

    // page turns
    const target = SPREAD[n];
    if (!turn && shown !== target && openLin >= 1) {
      const dir = Math.sign(target - shown), to = shown + dir;
      turn = { dir, to, t: 0, fast: Math.abs(target - shown) > 1 };
      pgT.mesh.visible = true;
      if (dir > 0) { setFace(pgT, sideR(shown), sideL(to)); setFace(pgR, sideR(to), null); }
      else { setFace(pgT, sideR(to), sideL(shown)); setFace(pgL, null, sideL(to)); pgL.mesh.visible = !!sideL(to); }
    }
    if (turn) {
      moving = true;
      turn.t += dt / (RM ? .01 : turn.fast ? .42 : 1.25);
      const k = ease(clamp(turn.t, 0, 1)), th = (turn.dir > 0 ? k : 1 - k) * Math.PI;
      pgT.u.uTheta.value = th; pgT.u.uCurl.value = .85 * Math.sin(th);
      if (turn.t >= 1) {
        if (turn.dir > 0) { setFace(pgL, null, sideL(turn.to)); pgL.mesh.visible = true; } else setFace(pgR, sideR(turn.to), null);
        shown = turn.to; turn = null; pgT.mesh.visible = false;
      }
    }
    const settled = !turn && shown === target;

    // ink: floods
    let f8 = n >= 6 && n <= 10 ? 1 : 0, f9 = n >= 6 ? 1 : 0;
    if (gate === 'flip') f8 = f9 = hp * .1;
    if (gate === 'decide') f8 = 1 - hp * .1;
    [[sides[8], f8], [sides[9], f9]].forEach(([s, t]) => {
      if (RM || (shown !== 4 && Math.abs(t - s.flood) > .5)) { s.flood = t; return; }
      if (t > s.flood) s.flood = Math.min(t, s.flood + dt / (t < .2 ? .6 : 3.0));
      else s.flood = Math.max(t, s.flood - dt / (t > .8 ? .6 : 2.4));
    });

    // the pencil writes the left page, then the right, then goes back to rest
    let writing = null;
    if (settled && openLin >= 1 && n <= 5) {
      if (pgL.mesh.visible && pgL.back && pgL.back.reveal < REV) writing = [pgL.back, -1];
      else if (pgR.front && pgR.front.reveal < REV) writing = [pgR.front, 0];
    }
    if (writing) {
      const s = writing[0]; s.reveal += dt * (n === 5 ? 15 : 8.5);
      const row = Math.floor(s.reveal), cx = s.reveal - row;
      tmp.set(cx + writing[1], .045 + Math.abs(Math.sin(time * 31)) * .006, ((TOP + ROW * (row + .55)) / H - .5) * PH + Math.sin(time * 43) * .012);
      pencil.position.lerp(tmp, 1 - Math.exp(-14 * dt)); pencil.quaternion.slerp(WRITE_Q, 1 - Math.exp(-9 * dt)); moving = true;
    } else if (pencil.position.distanceToSquared(REST_P) > 1e-6) {
      const k = 1 - Math.exp(-4.5 * dt), d = pencil.position.distanceTo(REST_P);
      tmp.copy(REST_P); tmp.y += Math.min(.22, d * .35); pencil.position.lerp(tmp, k); pencil.quaternion.slerp(REST_Q, k); moving = true;
      if (d < .002) { pencil.position.copy(REST_P); pencil.quaternion.copy(REST_Q); }
    }
    applySide(pgR, 'F', pgR.front); applySide(pgL, 'B', pgL.back); applySide(pgT, 'F', pgT.front); applySide(pgT, 'B', pgT.back);

    // caret
    let cv = false, cx = 0, cz = 0;
    if (settled && !writing && n === 3) { const sp = caretSpots[Math.floor(time / 1.5) % 4]; cx = sp[0]; cz = sp[1]; cv = true; }
    else if (settled && !writing && n === 4) { cx = leafSpot[0] + Math.cos(time * 1.6) * .1; cz = leafSpot[1] + Math.sin(time * 1.6) * .1; cv = true; }
    else if (settled && (n === 6 || (n === 5 && !writing))) { cx = ORIGIN[0]; cz = ORIGIN[1]; cv = true; }
    caret.visible = cv && (RM || n === 4 || Math.sin(time * 6.5) > -.25);
    if (cv) {
      const k = n === 3 ? 1 - Math.exp(-9 * dt) : 1;
      caret.position.set(lerp(caret.position.x, cx, k), .046, lerp(caret.position.z, cz, k));
      const red = n === 6 ? 1 : (n === 5 ? hp : 0);
      caret.material.color.copy(CY).lerp(CR, red); caret.scale.set(.014 * (1 + red), .006, .075 * (1 + red * .4));
    }

    // bars rise on a spring
    const bt = n === 7 && settled ? 1 : 0;
    if (RM) { barK = bt; barV = 0; } else { barV += ((bt - barK) * 60 - barV * 9) * dt; barK += barV * dt; }
    if (Math.abs(barV) > .002) moving = true;
    bars.forEach((b, i) => { b.visible = barK > .01; b.scale.y = Math.max(.001, BARH[i] * barK); });

    // phone
    const want = n === 2 ? 'chat' : n >= 8 ? 'alert' : 'off';
    if (want === 'alert' && n === 8 && alertK < 1) { if (alertDelay > 0) alertDelay -= dt; else { alertK = Math.min(1, alertK + dt / 1.5); phState = ''; } }
    if (want !== phState) { phState = want; drawPhone(want, alertK); }

    // light + grade
    lampI = damp(lampI, n >= 1 ? 1 : hp * .22, 5, dt);
    if (flick > 0) flick -= dt;
    const fl = flick > 0 && !RM ? (Math.sin(time * 95) > .1 ? 1 : .2) : 1;
    act = damp(act, ACT[n] + (gate === 'flip' ? hp * .35 : 0), 2.2, dt);
    hallI = damp(hallI, HALL[n], 1.6, dt);
    const li = lampI * fl;
    spot.color.copy(WARM).lerp(RED, act); spot.intensity = 10.5 * li * (1 + act * .2);
    beamU.uC.value.copy(spot.color); beamU.uI.value = li; dustU.uI.value = li;
    bulbMat.color.copy(spot.color).multiplyScalar(li * 1.6); liningMat.color.copy(spot.color).multiplyScalar(li * .75);
    hemi.intensity = .2 + hallI * 1.3 + act * .1; hemi.color.set('#8fa6c8').lerp(RED, act * .7);
    fill.color.copy(MOON).lerp(HALLC, hallI); fill.intensity = lerp(.25 * (1 - act * .7), 6.5, hallI);
    scene.background.copy(BG0).lerp(BG1, act); scene.fog.color.copy(scene.background);
    scene.fog.density = lerp(.034, .02, hallI);
    boardG.visible = n !== 9 || camT < .35;
    chalkP = clamp(chalkP + (n >= 9 ? 1 : -2) * dt / (RM ? .01 : 2.2), 0, 1); chalkU.uP.value = ease(chalkP); chalk.visible = chalkP > 0;
    if (shockT < 1) { shockT = Math.min(1, shockT + dt / .9); const e = 1 - Math.pow(1 - shockT, 3); shock.visible = true; shock.scale.setScalar(lerp(.35, 1.04, e)); shock.position.x = shown === 0 && n <= 1 ? .5 : 0; shockMat.opacity = (1 - shockT) * (1 - shockT) * .9; } else shock.visible = false;
    kick = damp(kick, 0, 5, dt);

    // camera
    if (camT < 1 && camFrom) {
      camT = Math.min(1, camT + dt / camDur); const e = ease(camT);
      camS.p.lerpVectors(camFrom.p, tmp.fromArray(camTo.p), e); camS.t.lerpVectors(camFrom.t, tmp.fromArray(camTo.t), e);
      camS.p.y += Math.sin(Math.PI * e) * Math.min(.7, .1 * camFrom.p.distanceTo(tmp.fromArray(camTo.p)));
      camS.f = lerp(camFrom.f, camTo.f, e); camS.s = lerp(camFrom.s, camTo.s, e); camS.o = lerp(camFrom.o, camTo.o, e);
    }
    const k = 40, c = 11;
    sway.vx += ((RM || still ? 0 : ptr.x) - sway.x) * k * dt - sway.vx * c * dt; sway.x += sway.vx * dt;
    sway.vy += ((RM || still ? 0 : ptr.y) - sway.y) * k * dt - sway.vy * c * dt; sway.y += sway.vy * dt;
    // the room settles toward the desk once, on arrival
    if (settle < 1) settle = Math.min(1, settle + dt / 9);
    const arrive = 1 + Math.pow(1 - settle, 3) * .2;
    const far = mobile ? clamp(1.25 / cam.aspect, 1, 2.3) : Math.max(1, 1.55 / cam.aspect);
    const dist = camS.p.distanceTo(camS.t), push = gate ? 1 - hp * .1 : 1;
    const orbit = n === 12 && !RM ? Math.sin(time * .12) * .22 : 0;
    tmp.copy(camS.p).sub(camS.t).multiplyScalar(far * push * arrive).applyAxisAngle(tmp2.set(0, 1, 0), orbit + sway.x * -.035).add(camS.t);
    tmp.y += sway.y * -.05 * dist + Math.sin(time * .5) * .012;
    cam.position.copy(tmp); cam.lookAt(camS.t); cam.fov = camS.f - kick * 2.5;
    cam.setViewOffset(vw, vh, mobile ? 0 : -camS.s * vw, mobile ? vh * (n >= 11 ? .02 : .2) : camS.o * vh, vw, vh);
    cam.updateProjectionMatrix();

    // desk labels
    if (n === 9) for (const l of labels) { tmp.copy(l.p).project(cam); const hw = (l.w || (l.w = l.el.offsetWidth)) / 2 + 8; l.el.style.transform = `translate(${clamp((tmp.x * .5 + .5) * vw, hw, vw - hw).toFixed(1)}px,${((-tmp.y * .5 + .5) * vh).toFixed(1)}px) translate(-50%,-100%)`; }

    if (skip) { shDirty = 4; stillDirty = true; return; }
    if (moving) shDirty = 3;
    if (still && !force) {
      const active = moving || camT < 1 || settle < 1 || S.holdP > 0 || time < stillUntil, now = performance.now();
      if (!(active || stillDirty) || now - lastDraw < 200) return;
      stillDirty = active; lastDraw = now;
    }
    if (shDirty > 0) { spot.shadow.needsUpdate = true; shDirty--; }
    renderer.render(scene, cam);
    if (raw) quality(raw);
  }
  const bench = (n = 40) => { force = true; const gl = renderer.getContext(), px = new Uint8Array(4); update(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); for (let i = 0; i < n; i++) update(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); force = false; return (performance.now() - t0) / n; };
  const setScale = v => { scale = ceil = v; renderer.setPixelRatio(dprCap * scale); resize(); };
  return { update, onBeat, bench, setScale, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, shown, scale, still }) };
}

// A software renderer cannot hold this scene: Chrome refuses the context below and the stills take over.
// ?3d=force and ?3d=off override the test.
function gpuOk() {
  const q = new URLSearchParams(location.search).get('3d');
  if (q === 'off') return false;
  if (q === 'force') return true;
  try {
    const c = document.createElement('canvas'), o = { failIfMajorPerformanceCaveat: true };
    const g = c.getContext('webgl2', o) || c.getContext('webgl', o);
    if (!g) return false;
    const d = g.getExtension('WEBGL_debug_renderer_info'), name = d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '';
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch (e) { return false; }
}

/* ---------- loop ---------- */
let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - lastT) / 1000 || .016, dt = Math.min(.1, raw); lastT = now;
  if (S.gate) {
    if (S.holding || S.auto) S.holdP += dt / (S.auto ? 1.15 : 1.0); else S.holdP = S.holdP < .004 ? 0 : S.holdP * Math.exp(-dt * 8);
    holdFill.style.strokeDashoffset = (RING_LEN * (1 - clamp(S.holdP, 0, 1))).toFixed(1);
    if (S.holdP >= 1) go(S.cur + 1, true);
  }
  if (trustT < 1) {
    trustT = Math.min(1, trustT + dt / 1.2); trustShown = lerp(trustFrom, trustTo, 1 - Math.pow(1 - trustT, 3));
    $('#trustNum').textContent = Math.round(trustShown);
  }
  world?.update(dt, false, raw);
}

(async () => {
  go(0);
  requestAnimationFrame(t => { lastT = t; frame(t); });
  const gpu = gpuOk();
  if (gpu) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: './vendor/three.module.min.js' }));
  // the first words land before the world is built
  await new Promise(r => { const last = $$('.w', beats[0]).pop(); last?.addEventListener('transitionend', r, { once: true }); setTimeout(r, RM ? 60 : 1800); });
  let w = null;
  if (gpu) try { w = await initWorld(); } catch (e) { console.error(e); }
  if (w) { w.onBeat(S.cur, S.cur, null); w.update(1 / 60); world = w; requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('lit'))); }
  else { html.classList.add('nogl'); showStill(S.cur); }
  html.classList.add('ready');
  window.__deck = { go, S, world: () => world, info: () => world?.info(), ff: sec => { for (let i = 0; i < sec * 60; i++) world?.update(1 / 60, true); } };
})();
