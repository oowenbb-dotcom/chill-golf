// game.js — Three.js scene, golfer, cameras, input, HUD, minimap and hole flow. Physics/course data: physics.js.
import * as T from 'three';
import { HOLES, CLUBS, LIE, YD, CUP, height, lie, pathDist, newBall, launch, stepBall, simulate, putPf } from './physics.js';

const $ = id => document.getElementById(id), D2R = Math.PI / 180, rel = d => d ? (d > 0 ? '+' + d : d) : 'E';
const DIFF = [{ n: 'Easy', w: .4, d: .5 }, { n: 'Normal', w: 1, d: 1 }, { n: 'Pro', w: 1.5, d: 1.4 }];
// S = game state. ph (phase): ready -> meter -> swing -> fly -> ready ... -> holed
const S = { mode: 'title', hi: 0, diff: 1, ph: 'ready', ci: 0, fill: 0, hold: 0, fp: false, yaw: 0, pitch: [-.05, -.3], aim: 0, sens: 1,
  look: 0, lt: 9, card: [], str: 0, pen: 0, wind: [0, 0], ws: 0, wa: 0, start: [0, 0], t: 0, sw: 9, wait: 0, blk: -9, fb: 0, mk: 1 };
const P = { x: 0, z: 0, face: 0, walk: 0, moving: false }; // the golfer
let B = newBall(0, 0, height), acc = 0;
const E = { h: height, lie: (x, z) => lie(x, z, S.hi), wind: S.wind, trees: [], pin: null }; // physics environment
const bl = () => lie(B.x, B.z, S.hi), isPutt = () => bl() === 'green', dyd = (a, b, c, d) => Math.hypot(a - c, b - d) * YD;
const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return Math.max(-2, Math.min(2, (s - 3) / .707)); };
const set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };

// ---------- renderer / scene ----------
const R = new T.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); $('c').appendChild(R.domElement);
const sc = new T.Scene(), cam = new T.PerspectiveCamera(65, 1, .1, 1000);
sc.background = new T.Color(0xbfe3f2); sc.fog = new T.Fog(0xbfe3f2, 150, 600);
sc.add(new T.HemisphereLight(0xfff6dd, 0x5d7f3c, 1.15));
const sun = new T.DirectionalLight(0xffe8b8, 1.2); sun.position.set(-60, 100, 40); sc.add(sun);
const resize = () => { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
const M = c => new T.MeshLambertMaterial({ color: c, flatShading: true });
const mesh = (geo, c, p) => { const m = new T.Mesh(geo, M(c)); if (p) p.add(m); return m; };

// ---------- ground: one painted canvas = texture + minimap source. Lie logic uses physics.lie() (same shapes) ----------
const X0 = -80, Z0 = -480, W = 560, DD = 530, SC = 2, cv = document.createElement('canvas'); cv.width = W * SC; cv.height = DD * SC;
const g = cv.getContext('2d'), px = (x, z) => [(x - X0) * SC, (z - Z0) * SC];
g.fillStyle = '#4d7a34'; g.fillRect(0, 0, cv.width, cv.height); g.lineCap = g.lineJoin = 'round';
const disc = (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(...px(x, z), r * SC, 0, 7); g.fill(); };
for (const H of HOLES) {
  const b = H.b, [a, c] = px(b.x0, b.z0), w = (b.x1 - b.x0) * SC, h = (b.z1 - b.z0) * SC;
  g.fillStyle = '#74a944'; g.fillRect(a, c, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(a, c, w, h); // white line = out of bounds
  g.strokeStyle = '#9ad35b'; g.lineWidth = H.fw * SC; g.beginPath(); H.path.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...px(...p))); g.stroke();
  disc(...H.tee, 4, '#b4e46c'); disc(...H.pin, H.gr, '#bdee77'); H.sand.forEach(s => disc(s[0], s[1], s[2], '#f0d48b'));
  H.water.forEach(w => { g.fillStyle = '#4fb1e3'; g.beginPath(); g.ellipse(...px(w[0], w[1]), w[2] * SC, w[3] * SC, 0, 0, 7); g.fill(); });
}
const tg = new T.PlaneGeometry(W, DD, W / 5, DD / 5); tg.rotateX(-Math.PI / 2); tg.translate(X0 + W / 2, 0, Z0 + DD / 2);
const pa = tg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, height(pa.getX(i), pa.getZ(i)));
tg.computeVertexNormals();
const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = R.capabilities.getMaxAnisotropy();
sc.add(new T.Mesh(tg, new T.MeshLambertMaterial({ map: tex })));

// ---------- trees (seeded so the course is identical every visit), pins, tee markers ----------
let sd = 11; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
const trunkG = new T.CylinderGeometry(.25, .35, 3, 6), coneG = new T.ConeGeometry(2.1, 4.5, 7), trunkM = M(0x7a5230);
HOLES.forEach((H, hi) => {
  let n = 0;
  for (let k = 0; k < 1500 && n < 46; k++) {
    const i = Math.floor(rn() * (H.path.length - 1)), t = rn(), a = H.path[i], c = H.path[i + 1], side = rn() < .5 ? -1 : 1;
    const x = a[0] + (c[0] - a[0]) * t + side * (H.fw / 2 + 5 + rn() * 28), z = a[1] + (c[1] - a[1]) * t + (rn() - .5) * 20;
    if (lie(x, z, hi) !== 'rough' || pathDist(H.path, x, z) < H.fw / 2 + 5 || Math.hypot(x - H.pin[0], z - H.pin[1]) < H.gr + 12 || Math.hypot(x - H.tee[0], z - H.tee[1]) < 14) continue;
    n++; const s = .8 + rn() * .7, tr = new T.Group(); tr.position.set(x, height(x, z), z); tr.scale.setScalar(s);
    const tk = new T.Mesh(trunkG, trunkM); tk.position.y = 1.5; tr.add(tk);
    const col = new T.Color().setHSL(.33 + rn() * .06, .45, .3 + rn() * .08);
    const c1 = new T.Mesh(coneG, M(col)); c1.position.y = 4.8; tr.add(c1); const c2 = new T.Mesh(coneG, M(col)); c2.position.y = 7; c2.scale.setScalar(.7); tr.add(c2);
    sc.add(tr); E.trees.push([x, z, 1.7 * s, 9 * s]);
  }
  for (const s of [-2.2, 2.2]) { const m = mesh(new T.SphereGeometry(.15, 8, 6), s < 0 ? 0xe0402f : 0x2b6cff, sc); m.position.set(H.tee[0] + s, height(H.tee[0] + s, H.tee[1]) + .15, H.tee[1]); }
});
const pins = HOLES.map(H => {
  const p = new T.Group(); p.position.set(H.pin[0], height(...H.pin), H.pin[1]);
  mesh(new T.CylinderGeometry(.02, .02, 2.4, 6), 0xffffff, p).position.y = 1.2;
  const fl = mesh(new T.PlaneGeometry(.7, .45), 0xe0402f, p); fl.position.set(.35, 2.15, 0); fl.material.side = T.DoubleSide;
  const cup = mesh(new T.CircleGeometry(CUP, 16), 0x111111, p); cup.rotation.x = -Math.PI / 2; cup.position.y = .05; // visible cup
  sc.add(p); p.flag = fl; return p;
});

// ---------- golfer (original low-poly model). Faces -z at rotation 0. ----------
function makeGolfer() {
  const o = new T.Group(), skin = 0xf1c59b;
  const add = (geo, c, x, y, z, p = o) => { const m = mesh(geo, c, p); m.position.set(x, y, z); return m; };
  add(new T.CylinderGeometry(.24, .28, .75, 10), 0xf2b632, 0, 1.15, 0); add(new T.SphereGeometry(.18, 12, 10), skin, 0, 1.72, 0);
  add(new T.CylinderGeometry(.19, .19, .1, 12), 0xd8462f, 0, 1.86, 0); add(new T.BoxGeometry(.22, .03, .18), 0xd8462f, 0, 1.82, -.2); // cap + brim
  const legs = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * .13, .78, 0); o.add(p); add(new T.CylinderGeometry(.09, .08, .78, 8), 0x35538a, 0, -.39, 0, p); add(new T.BoxGeometry(.16, .1, .28), 0x4b3a2a, 0, -.8, -.05, p); return p; });
  const arm = s => { const p = new T.Group(); p.position.set(s * .32, 1.42, 0); o.add(p); add(new T.CylinderGeometry(.07, .06, .6, 8), skin, 0, -.3, 0, p); return p; };
  const aL = arm(-1), aR = arm(1), club = new T.Group(); club.position.y = -.6; aR.add(club);
  add(new T.CylinderGeometry(.015, .015, .85, 6), 0xcccccc, 0, -.42, 0, club); add(new T.BoxGeometry(.1, .07, .22), 0x555555, 0, -.85, -.08, club);
  o.userData = { legs, aL, aR }; return o;
}
const gol = makeGolfer(); sc.add(gol);
const ball = mesh(new T.SphereGeometry(.09, 12, 10), 0xffffff, sc);   // drawn larger than a real ball so it is easy to see
const beacon = mesh(new T.CylinderGeometry(.05, .05, 14, 6), 0xffe14d, sc); beacon.material.transparent = true; beacon.material.opacity = .45;
const aimLine = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: 0xffffff })); aimLine.frustumCulled = false; sc.add(aimLine);
const mark = mesh(new T.RingGeometry(.9, 1.4, 24), 0xffffff, sc); mark.rotation.x = -Math.PI / 2;
const dots = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: 0xfff27a, size: .16 }));
dots.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(1200), 3)); dots.frustumCulled = false; sc.add(dots);

// ---------- game flow ----------
function say(t, ms = 3000) { const m = $('msg'); m.innerHTML = t; m.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => m.style.opacity = 0, ms); }
const aimPin = () => { const p = HOLES[S.hi].pin; return Math.atan2(p[0] - B.x, -(p[1] - B.z)); };
function warp() { P.x = B.x - Math.sin(S.aim) * .9; P.z = B.z + Math.cos(S.aim) * .9; P.face = S.aim; } // stand behind the ball, facing the target
function pickClub() { // suggest a sensible club: putter on the green, driver on par 4/5 tees, else shortest club that reaches the pin
  const H = HOLES[S.hi], L = bl(); if (L === 'green') { S.ci = 7; return; }
  if (L === 'tee' && H.par > 3) { S.ci = 0; return; }
  const d = dyd(B.x, B.z, ...H.pin); S.ci = 0; for (let i = 0; i < 7; i++) if (CLUBS[i].yd >= d * .97) S.ci = i; if (d < 70) S.ci = 6;
}
function startHole(i) {
  const H = HOLES[i]; S.hi = i; E.pin = H.pin; S.str = S.pen = 0; S.ph = 'ready'; S.sw = 9; S.fill = 0;
  B = newBall(H.tee[0], H.tee[1], height); S.start = [B.x, B.z];
  const sp = (1 + Math.random() * 6.5) * DIFF[S.diff].w, a = Math.random() * 6.283; S.ws = sp; S.wa = a; S.wind = [Math.sin(a) * sp, -Math.cos(a) * sp]; E.wind = S.wind;
  S.aim = S.yaw = aimPin(); pickClub(); warp(); pins.forEach((p, k) => p.visible = k === i);
  const b = H.b, w = b.x1 - b.x0, h = b.z1 - b.z0; S.mk = Math.min(150 / w, 300 / h); $('mm').width = w * S.mk; $('mm').height = h * S.mk;
  say(`<b>Hole ${i + 1}</b> · Par ${H.par} · ${Math.round(dyd(...H.tee, ...H.pin))} yd`);
}
function press() { // click / Space: start meter, set power, or continue after a hole
  if (S.mode !== 'play') return;
  if (S.ph === 'holed') { S.hi < HOLES.length - 1 ? startHole(S.hi + 1) : results(); return; }
  if (S.ph === 'ready') {
    if (Math.hypot(P.x - B.x, P.z - B.z) > 3.5) { say('Walk to your ball, or press <b>R</b> to return to it'); return; }
    warp(); S.ph = 'meter'; S.fill = 0; S.hold = 0;
  } else if (S.ph === 'meter') { S.fb = -2.2 * S.fill * (isPutt() ? .3 : 1); S.ph = 'swing'; S.sw = 0; }
}
function takeShot() { // turns meter fill + club + lie + difficulty into a launch
  const c = CLUBS[S.ci], L = bl(), f = S.fill, pf = c.putt ? f : f <= .9 ? f / .9 : 1 + (f - .9) * 2;
  let err = gauss() * c.dp * DIFF[S.diff].d * LIE[L].dp * (L === 'sand' && c.sand ? .65 : 1);          // dispersion (degrees)
  if (!c.putt && f > .9) { err += (Math.random() < .5 ? -1 : 1) * (f - .9) / .1 * 9; say('<b>Red zone!</b> Too much power — it will fly long and wild'); } // red zone
  S.start = [B.x, B.z]; S.str++; S.club = c.n; launch(B, c, pf, S.aim + err * D2R, L); acc = 0;
}
function endShot() {
  const e = B.end, H = HOLES[S.hi]; S.ph = 'ready';
  if (e === 'holed') { B.x = H.pin[0]; B.z = H.pin[1]; B.y = height(B.x, B.z) - .1; holeDone(); return; }
  const yds = Math.round(Math.hypot(B.x - S.start[0], B.z - S.start[1]) * YD);
  if (e === 'water' || e === 'oob') {
    S.pen++; const [ox, oz] = S.start; let x = B.x, z = B.z;
    if (e === 'oob') { x = ox; z = oz; } // out of bounds: replay from the previous spot
    else { // water: walk back toward the previous spot until dry, then a little further
      const dx = ox - x, dz = oz - z, n = Math.hypot(dx, dz) || 1; let k = 0;
      while (lie(x, z, S.hi) === 'water' && k++ < n + 40) { x += dx / n; z += dz / n; }
      if (lie(x + dx / n * 1.5, z + dz / n * 1.5, S.hi) !== 'water') { x += dx / n * 1.5; z += dz / n * 1.5; }
    }
    B = newBall(x, z, height); S.aim = aimPin();
    say(e === 'water' ? '<b>Splash!</b> Water hazard: +1 penalty stroke. Dropped near where it entered the water.' : '<b>Out of bounds</b> (white line): +1 penalty stroke. Replay from your previous spot.', 5000);
  } else { const L = bl(); say(`${S.club}: <b>${yds} yd</b> · Lie: <b>${LIE[L].n}</b> (${LIE[L].fx})`, 4500); }
  if (e === 'rest') S.aim = aimPin();
  pickClub(); S.wait = 1.4; // golfer follows to the ball after a moment unless the player starts walking
}
function holeDone() {
  const H = HOLES[S.hi], tot = S.str + S.pen, d = tot - H.par; S.card[S.hi] = { par: H.par, str: S.str, pen: S.pen }; S.ph = 'holed';
  const nm = tot === 1 ? 'Hole in one!' : { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey' }[d] || rel(d);
  say(`<b>${nm}</b> · ${tot} strokes${S.pen ? ` (includes ${S.pen} penalty)` : ''}<br>Click or Space for ${S.hi < HOLES.length - 1 ? 'the next hole' : 'the scorecard'}`, 1e8);
}
function results() {
  setMode('results'); let tp = 0, ts = 0, rows = '';
  S.card.forEach((c, i) => { const t = c.str + c.pen; tp += c.par; ts += t; rows += `<tr><td>${i + 1}</td><td>${c.par}</td><td>${c.str}</td><td>${c.pen}</td><td>${t}</td><td>${rel(t - c.par)}</td></tr>`; });
  $('card').innerHTML = `<table><tr><th>Hole</th><th>Par</th><th>Strokes</th><th>Penalty</th><th>Total</th><th>vs par</th></tr>${rows}<tr><th>Total</th><th>${tp}</th><th colspan=3>${ts}</th><th>${rel(ts - tp)}</th></tr></table>`;
  show('res', true);
}
const show = (id, on) => $(id).classList.toggle('on', on);
const setMode = m => { S.mode = m; document.body.className = m === 'play' || m === 'pause' ? 'play' : ''; };

// ---------- input ----------
const K = {};
function toggleView() { S.fp = !S.fp; $('camb').textContent = S.fp ? 'View: First person [C]' : 'View: Third person [C]'; } // only the camera changes
const clubDelta = d => { if (S.ph === 'ready' && !isPutt()) S.ci = Math.max(0, Math.min(7, S.ci + d)); };
function pause(on) { setMode(on ? 'pause' : 'play'); show('pause', on); }
addEventListener('keydown', e => {
  K[e.code] = 1; const c = e.code;
  if (S.mode === 'play') {
    if (c === 'Space' || c === 'Enter') { e.preventDefault(); press(); }
    else if (c === 'KeyC') toggleView();
    else if (c === 'KeyR' && S.ph === 'ready') warp();
    else if (c === 'KeyF' && S.ph === 'ready') S.aim = aimPin();
    else if (c === 'KeyM') $('mmw').classList.toggle('min');
    else if (c === 'ArrowUp' || c === 'ArrowDown') { e.preventDefault(); clubDelta(c === 'ArrowUp' ? -1 : 1); }
    else if (c === 'Escape' || c === 'KeyP') pause(true);
  } else if (S.mode === 'pause' && (c === 'Escape' || c === 'KeyP')) pause(false);
});
addEventListener('keyup', e => K[e.code] = 0);
R.domElement.addEventListener('mousedown', e => { if (e.button === 2) S.look = 1; else if (e.button === 0) press(); });
addEventListener('mouseup', e => { if (e.button === 2) S.look = 0; });
addEventListener('mousemove', e => {
  if (!S.look || S.mode !== 'play') return; const i = +S.fp; S.lt = 0;
  S.yaw += e.movementX * .004 * S.sens; S.pitch[i] = Math.max(-1.3, Math.min(1.3, S.pitch[i] - e.movementY * .003 * S.sens));
});
R.domElement.addEventListener('contextmenu', e => e.preventDefault());
R.domElement.addEventListener('wheel', e => { if (S.mode === 'play') clubDelta(Math.sign(e.deltaY)); });
$('camb').onclick = () => { toggleView(); $('camb').blur(); }; $('mmb').onclick = () => { $('mmw').classList.toggle('min'); $('mmb').blur(); };
addEventListener('blur', () => { for (const k in K) K[k] = 0; S.look = 0; });
$('resume').onclick = () => pause(false); $('restart').onclick = () => { pause(false); startHole(S.hi); };
$('quit').onclick = () => { show('pause', false); setMode('title'); show('title', true); };
$('again').onclick = () => { show('res', false); setMode('title'); show('title', true); };
$('sens').oninput = e => S.sens = +e.target.value;
$('gfx').onchange = e => { R.setPixelRatio(Math.min(devicePixelRatio, +e.target.value)); resize(); };
$('play').onclick = () => { S.card = []; show('title', false); setMode('play'); startHole(0); };
DIFF.forEach((d, i) => { const b = document.createElement('button'); b.className = 'b' + (i === S.diff ? ' on' : ''); b.textContent = d.n; b.onclick = () => { S.diff = i; [...$('dbtns').children].forEach((x, k) => x.classList.toggle('on', k === i)); desc(); }; $('dbtns').appendChild(b); });
const desc = () => $('ddesc').textContent = `Wind x${DIFF[S.diff].w} and shot dispersion x${DIFF[S.diff].d} (lower = more forgiving). Red zone, lies and hazards are the same on every level.`; desc();

// ---------- per-frame update ----------
const lerpA = (a, b, t) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };
function tryMove(dx, dz) { // walking is blocked by water, out of bounds and tree trunks
  const ok = (x, z) => { const l = lie(x, z, S.hi); if (l === 'water' || l === 'oob') { if (S.t - S.blk > 2) { S.blk = S.t; say(l === 'water' ? 'Water ahead' : 'Out of bounds — turn back', 1500); } return false; } return !E.trees.some(t => Math.hypot(x - t[0], z - t[1]) < .55); };
  if (ok(P.x + dx, P.z)) P.x += dx; if (ok(P.x, P.z + dz)) P.z += dz;
}
function update(dt) {
  S.t += dt; S.sw += dt; S.lt += dt; P.moving = false;
  if (S.ph === 'ready') { // free roam
    const mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), mz = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0);
    if (mx || mz) {
      const sp = (K.ShiftLeft ? 8 : 4.6) * dt / Math.hypot(mx, mz), sy = Math.sin(S.yaw), cy = Math.cos(S.yaw), dx = (mz * sy + mx * cy) * sp, dz = (-mz * cy + mx * sy) * sp;
      tryMove(dx, dz); P.face = Math.atan2(dx, -dz); P.moving = true; S.wait = 0; S.lt = 0;
    }
    S.aim += (((K.KeyE || K.ArrowRight) ? 1 : 0) - ((K.KeyQ || K.ArrowLeft) ? 1 : 0)) * dt * .45 * S.sens;
    if (S.wait > 0 && (S.wait -= dt) <= 0) warp();
  }
  if (S.ph === 'meter') { // timing meter: fills until the player clicks; holding at 100% auto-fires
    S.fill = Math.min(1, S.fill + dt * (isPutt() ? .38 : .72));
    if (S.fill >= 1 && (S.hold += dt) > .35) { S.fb = -2.2 * (isPutt() ? .3 : 1); S.ph = 'swing'; S.sw = 0; }
  }
  if (S.ph === 'swing' && S.sw >= .16) { takeShot(); S.ph = 'fly'; }
  if (S.ph === 'fly') { acc += dt; while (acc >= 1 / 120 && !B.end) { stepBall(B, 1 / 120, E); acc -= 1 / 120; } if (B.end) endShot(); }
  const near = Math.hypot(P.x - B.x, P.z - B.z) < 3.5;
  if (S.ph !== 'fly' && near && !P.moving && !S.look && S.lt > 1.2) S.yaw = lerpA(S.yaw, S.aim, Math.min(1, dt * 5)); // camera settles behind the aim line
  if (S.ph === 'meter' || S.ph === 'swing') S.yaw = lerpA(S.yaw, S.aim, Math.min(1, dt * 8));
  P.walk += dt * (P.moving ? 9 : 0);
}
function armAngle() {
  if (S.ph === 'meter') return -2.2 * S.fill * (isPutt() ? .3 : 1);
  const t = S.sw; if (t >= 1.1) return 0;
  return t < .16 ? S.fb + (.1 - S.fb) * t / .16 : t < .5 ? .1 + 1.9 * (t - .16) / .34 : 2 * (1 - Math.min(1, (t - .5) / .5));
}
const fwd = (y, p) => new T.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
function updateCam(dt) {
  const gy = height(P.x, P.z), eye = new T.Vector3(P.x, gy + 1.62, P.z);
  if (S.ph === 'fly') { // follow the ball
    const tgt = new T.Vector3(B.x, B.y + .3, B.z);
    if (S.fp) cam.position.copy(eye);
    else { const d = new T.Vector3(B.vx, 0, B.vz); d.length() > 1 ? d.normalize() : d.set(Math.sin(S.aim), 0, -Math.cos(S.aim)); cam.position.lerp(tgt.clone().addScaledVector(d, -16).add(new T.Vector3(0, 6, 0)), Math.min(1, dt * 3)); }
    cam.lookAt(tgt); return;
  }
  const f = fwd(S.yaw, S.pitch[+S.fp]);
  if (S.fp) { cam.position.copy(eye); cam.lookAt(eye.clone().add(f)); }
  else {
    const tgt = new T.Vector3(P.x, gy + 1.3, P.z), pos = tgt.clone().addScaledVector(f, -(isPutt() ? 2.8 : 5.2)); // closer camera when putting
    pos.y = Math.max(pos.y, height(pos.x, pos.z) + .5); cam.position.lerp(pos, Math.min(1, dt * 12)); cam.lookAt(tgt);
  }
}
let dotKey = '';
function sync(dt) {
  const gy = height(P.x, P.z), a = armAngle(), { legs, aL, aR } = gol.userData, w = Math.sin(P.walk) * (P.amp = (P.amp || 0) + ((P.moving ? 1 : 0) - (P.amp || 0)) * Math.min(1, dt * 10));
  gol.position.set(P.x, gy, P.z); gol.rotation.y = -P.face; gol.visible = !S.fp;
  legs[0].rotation.x = w * .7; legs[1].rotation.x = -w * .7; aL.rotation.x = a || -w * .5; aR.rotation.x = a || w * .5;
  ball.position.set(B.x, B.y + .09, B.z); beacon.position.set(B.x, B.y + 7, B.z); beacon.visible = S.ph === 'ready' || S.ph === 'meter';
  pins[S.hi].flag.rotation.y = Math.sin(S.t * 3) * .3;
  // aim line + landing marker (full-power distance on this lie, ignoring wind and slope); putting shows the break instead
  const c = CLUBS[S.ci], on = S.ph === 'ready' || S.ph === 'meter' || S.ph === 'swing', putt = isPutt() && c.putt, dx = Math.sin(S.aim), dz = -Math.cos(S.aim);
  aimLine.visible = mark.visible = on && !putt; dots.visible = on && putt; if (!on) return;
  if (!putt) {
    const L = c.putt ? 3 : c.yd / YD * (bl() === 'sand' && c.sand ? .88 : LIE[bl()].pw), ex = B.x + dx * L, ez = B.z + dz * L, pos = aimLine.geometry.attributes.position;
    pos.setXYZ(0, B.x, B.y + .3, B.z); pos.setXYZ(1, ex, height(ex, ez) + .3, ez); pos.needsUpdate = true; mark.position.set(ex, height(ex, ez) + .2, ez);
  } else {
    const H = HOLES[S.hi], key = [B.x, B.z, S.aim, S.hi].join();
    if (key !== dotKey) { // predicted path of a putt that would just reach the hole on a flat green; slope bends it
      dotKey = key; const d = Math.hypot(B.x - H.pin[0], B.z - H.pin[1]), b = launch(newBall(B.x, B.z, height), CLUBS[7], putPf(d + .35), S.aim, 'green'), tr = [];
      simulate(b, { ...E, pin: null, trees: [] }, tr); const arr = dots.geometry.attributes.position.array, n = Math.min(tr.length, 400);
      for (let i = 0; i < n; i++) { arr[i * 3] = tr[i][0]; arr[i * 3 + 1] = tr[i][1] + .06; arr[i * 3 + 2] = tr[i][2]; }
      dots.geometry.setDrawRange(0, n); dots.geometry.attributes.position.needsUpdate = true;
    }
  }
}
function hud() {
  const H = HOLES[S.hi], c = CLUBS[S.ci], L = bl(), tot = S.str + S.pen, rr = S.card.reduce((s, x) => s + x.str + x.pen - x.par, 0);
  const dp = Math.round(dyd(B.x, B.z, ...H.pin)), dg = Math.round(Math.hypot(P.x - B.x, P.z - B.z) * YD);
  set($('top'), `<b>Hole ${S.hi + 1}/${HOLES.length}</b> · Par ${H.par} · Strokes <b>${tot}</b>${S.pen ? ` (${S.pen} penalty)` : ''} · Round <b>${rel(rr)}</b>`);
  let sl = ''; if (L === 'green') { // slope readout relative to the aim direction
    const e = .3, hx = (height(B.x + e, B.z) - height(B.x - e, B.z)) / .6, hz = (height(B.x, B.z + e) - height(B.x, B.z - e)) / .6, dx = Math.sin(S.aim), dz = -Math.cos(S.aim);
    const lat = hx * -dz + hz * dx, up = hx * dx + hz * dz; sl = `<br>Slope: ${Math.abs(up) < .004 ? 'flat' : (up > 0 ? 'uphill ' : 'downhill ') + (Math.abs(up) * 100).toFixed(1) + '%'}, ${Math.abs(lat) < .004 ? 'no side break' : 'breaks ' + (lat > 0 ? 'left ' : 'right ') + (Math.abs(lat) * 100).toFixed(1) + '%'}`;
  }
  set($('lie'), `Lie: <b>${LIE[L] ? LIE[L].n : '-'}</b> — ${LIE[L] ? LIE[L].fx : ''}<br>${dp} yd to pin${dg > 4 ? ` · you are ${dg} yd from the ball (R)` : ''}${sl}`);
  set($('clubs'), CLUBS.map((k, i) => `<div class="${i === S.ci ? 'sel' : ''}" style="display:flex;justify-content:space-between;gap:14px"><span>${k.n}</span><span>${k.putt ? 'putt' : k.yd + ' yd'}</span></div>`).join(''));
  set($('wv'), S.ws < .5 ? 'Calm' : `Wind ${(S.ws * 2.237).toFixed(0)} mph`); $('arr').style.transform = `rotate(${(S.wa - S.yaw) / D2R}deg)`;
  const putt = isPutt() && c.putt; $('meterw').style.display = S.ph === 'fly' || S.ph === 'holed' ? 'none' : 'block';
  $('fill').style.width = (S.ph === 'meter' || S.ph === 'swing' ? S.fill * 100 : 0) + '%'; $('red').style.display = $('full').style.display = putt ? 'none' : 'block';
  const fl = $('flat'); fl.style.display = putt ? 'block' : 'none'; if (putt) fl.style.left = Math.min(98, putPf(Math.hypot(B.x - H.pin[0], B.z - H.pin[1]) + .35) * 100) + '%';
  set($('mlab'), S.ph === 'meter' ? `Click / Space again to set power (${Math.round(S.fill * 100)}%)` : putt ? 'Putt: click / Space to start. Blue marker = power to just reach the hole on flat ground' : 'Click / Space to start the meter · white tick = full distance · red = overpower');
}
function drawMM() {
  const H = HOLES[S.hi], b = H.b, k = S.mk, m = $('mm').getContext('2d'), X = x => (x - b.x0) * k, Z = z => (z - b.z0) * k;
  m.drawImage(cv, (b.x0 - X0) * SC, (b.z0 - Z0) * SC, (b.x1 - b.x0) * SC, (b.z1 - b.z0) * SC, 0, 0, $('mm').width, $('mm').height);
  m.fillStyle = '#fff'; m.fillRect(X(H.tee[0]) - 3, Z(H.tee[1]) - 3, 6, 6);
  m.fillStyle = '#e0402f'; m.beginPath(); m.arc(X(H.pin[0]), Z(H.pin[1]), 3, 0, 7); m.fill(); m.fillRect(X(H.pin[0]), Z(H.pin[1]) - 9, 1.5, 9); m.fillRect(X(H.pin[0]), Z(H.pin[1]) - 9, 6, 4);
  m.fillStyle = '#fff'; m.strokeStyle = '#222'; m.lineWidth = 1.5; m.beginPath(); m.arc(X(B.x), Z(B.z), 3.2, 0, 7); m.fill(); m.stroke();
  m.save(); m.translate(X(P.x), Z(P.z)); m.rotate(P.face); m.fillStyle = '#2b6cff'; m.strokeStyle = '#fff'; m.beginPath(); m.moveTo(0, -7); m.lineTo(5, 5); m.lineTo(-5, 5); m.closePath(); m.fill(); m.stroke(); m.restore();
}
let last = performance.now();
(function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S.mode === 'play') { update(dt); sync(dt); updateCam(dt); hud(); drawMM(); }
  else if (S.mode === 'title') { const a = now / 6000; cam.position.set(Math.sin(a) * 60, 25, 40 + Math.cos(a) * 30); cam.lookAt(0, 3, -90); }
  R.render(sc, cam);
})(performance.now());

// Debug handle used by smoke.mjs (logic smoke test with stubbed Three.js/DOM). Harmless in the browser.
globalThis.__golf = { S, P, E, startHole, get B() { return B; }, set B(v) { B = v; } };
