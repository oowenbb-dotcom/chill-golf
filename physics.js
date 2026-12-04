// physics.js — course data, terrain, lies and ball physics.
// Pure JS (no DOM / THREE) so the same code runs in the browser and in Node tests (test.mjs).
// Units: metres, seconds. +x east, -z "north/forward". yaw 0 = aiming -z, yaw grows clockwise from above.
export const G = 9.81, K_DRAG = .0014, YD = 1.0936, CUP = .13, VPUTT = 6.4;

// Three themed 6-hole courses, played as one 18-hole tour. sand = [x,z,radius], water = [x,z,radiusX,radiusZ]
export const HOLES = [
  // Sunny Meadows — wide, welcoming parkland
  { course: 'Sunny Meadows', par: 4, tee: [0, 0], pin: [15, -300], path: [[0, 0], [0, -150], [15, -300]], fw: 38, gr: 16,
    sand: [[-22, -190, 9], [24, -238, 8], [2, -292, 7]], water: [[36, -125, 13, 20]] },
  { course: 'Sunny Meadows', par: 3, tee: [200, 0], pin: [200, -150], path: [[200, 0], [200, -100]], fw: 30, gr: 15,
    sand: [[182, -148, 7], [219, -155, 7]], water: [[200, -122, 30, 11]] },
  { course: 'Sunny Meadows', par: 5, tee: [400, 0], pin: [370, -430], path: [[400, 0], [400, -200], [370, -330], [370, -430]], fw: 40, gr: 17,
    sand: [[372, -190, 10], [400, -300, 9], [352, -418, 7], [388, -425, 7]], water: [[430, -260, 16, 26], [395, -380, 12, 10]] },
  // Canyon Dunes — tighter lines, sandy waste and water to carry
  { course: 'Canyon Dunes', par: 3, tee: [55, 22], pin: [68, -138], path: [[55, 22], [45, -55], [68, -138]], fw: 30, gr: 15,
    sand: [[34, -112, 9], [88, -145, 8]], water: [[91, -88, 14, 20]] },
  { course: 'Canyon Dunes', par: 4, tee: [225, 22], pin: [245, -255], path: [[225, 22], [220, -110], [245, -255]], fw: 34, gr: 16,
    sand: [[195, -170, 10], [272, -225, 9], [232, -278, 7]], water: [[278, -124, 15, 23]] },
  { course: 'Canyon Dunes', par: 5, tee: [425, 22], pin: [390, -425], path: [[425, 22], [410, -165], [390, -300], [390, -425]], fw: 36, gr: 17,
    sand: [[447, -205, 11], [365, -327, 9], [416, -410, 8]], water: [[366, -255, 17, 26]] },
  // Pine Hollow — rolling doglegs and guarded greens
  { course: 'Pine Hollow', par: 5, tee: [18, -28], pin: [70, -375], path: [[18, -28], [5, -160], [75, -260], [70, -375]], fw: 34, gr: 17,
    sand: [[-5, -245, 9], [96, -350, 10]], water: [[28, -310, 13, 24]] },
  { course: 'Pine Hollow', par: 4, tee: [245, -28], pin: [205, -190], path: [[245, -28], [220, -105], [205, -190]], fw: 32, gr: 15,
    sand: [[181, -166, 8], [229, -202, 7]], water: [[268, -142, 13, 20]] },
  { course: 'Pine Hollow', par: 3, tee: [445, -28], pin: [430, -185], path: [[445, -28], [430, -105], [430, -185]], fw: 29, gr: 15,
    sand: [[407, -181, 8], [452, -193, 7]], water: [[463, -130, 12, 17]] },
  // Sunny Meadows back nine — longer carries and a new pair of ponds
  { course: 'Sunny Meadows', par: 4, tee: [35, 18], pin: [52, -235], path: [[35, 18], [15, -95], [52, -235]], fw: 34, gr: 16,
    sand: [[-7, -175, 9], [70, -218, 8]], water: [[-25, -112, 15, 20]] },
  { course: 'Sunny Meadows', par: 3, tee: [210, 18], pin: [185, -125], path: [[210, 18], [195, -55], [185, -125]], fw: 31, gr: 15,
    sand: [[164, -128, 8], [207, -139, 7]], water: [[220, -90, 13, 18]] },
  { course: 'Sunny Meadows', par: 5, tee: [405, 18], pin: [360, -405], path: [[405, 18], [430, -130], [380, -270], [360, -405]], fw: 38, gr: 17,
    sand: [[448, -205, 10], [345, -320, 9], [381, -415, 8]], water: [[405, -235, 16, 24]] },
  // Canyon Dunes back nine — forced carries and angled approaches
  { course: 'Canyon Dunes', par: 4, tee: [70, -8], pin: [45, -270], path: [[70, -8], [82, -125], [45, -270]], fw: 32, gr: 16,
    sand: [[98, -188, 9], [25, -256, 8]], water: [[35, -106, 15, 22]] },
  { course: 'Canyon Dunes', par: 5, tee: [230, -8], pin: [260, -420], path: [[230, -8], [250, -145], [225, -285], [260, -420]], fw: 36, gr: 17,
    sand: [[275, -198, 10], [202, -330, 9], [280, -428, 8]], water: [[200, -230, 15, 23]] },
  { course: 'Canyon Dunes', par: 3, tee: [410, -8], pin: [425, -165], path: [[410, -8], [418, -90], [425, -165]], fw: 29, gr: 15,
    sand: [[401, -175, 8], [449, -158, 7]], water: [[390, -112, 13, 19]] },
  // Pine Hollow back nine — winding woodland holes
  { course: 'Pine Hollow', par: 4, tee: [10, -18], pin: [95, -300], path: [[10, -18], [-5, -128], [52, -210], [95, -300]], fw: 32, gr: 16,
    sand: [[23, -246, 8], [112, -286, 9]], water: [[-18, -181, 13, 21]] },
  { course: 'Pine Hollow', par: 3, tee: [220, -18], pin: [180, -160], path: [[220, -18], [198, -83], [180, -160]], fw: 29, gr: 15,
    sand: [[157, -158, 8], [201, -174, 7]], water: [[227, -120, 12, 18]] },
  { course: 'Pine Hollow', par: 5, tee: [420, -18], pin: [385, -375], path: [[420, -18], [395, -140], [440, -245], [385, -375]], fw: 35, gr: 17,
    sand: [[416, -196, 9], [365, -300, 10], [403, -385, 8]], water: [[450, -320, 13, 22]] },
];
const TILT = [[.022, -.012], [-.018, .02], [.015, .025]]; // gentle green slopes (rise per metre)

// ---- Terrain height: rolling hills, flattened at tees, gently tilted plane under each green
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const base = (x, z) => 1.6 * Math.sin(x * .021 + 1) * Math.cos(z * .017) + 1.1 * Math.sin(z * .043 + x * .011) + .6 * Math.sin(x * .07) * Math.sin(z * .06);
export function pathDist(p, x, z) { // distance from a point to a polyline
  let m = 1e9;
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return m;
}
HOLES.forEach((H, i) => {
  const xs = [...H.path.map(p => p[0]), H.pin[0]], zs = [...H.path.map(p => p[1]), H.pin[1]], m = H.fw / 2 + 50;
  H.b = { x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, z0: Math.min(...zs) - 35, z1: Math.max(...zs) + 30 }; // playable area
  H.tl = TILT[i % TILT.length]; H.gy = base(...H.pin); H.ty = base(...H.tee);
});
export function height(x, z) {
  let h = base(x, z);
  for (const H of HOLES) {
    const w = sm(H.gr + 2, H.gr + 16, Math.hypot(x - H.pin[0], z - H.pin[1]));
    if (w < 1) h = h * w + (H.gy + (x - H.pin[0]) * H.tl[0] + (z - H.pin[1]) * H.tl[1]) * (1 - w);
    const t = sm(3, 10, Math.hypot(x - H.tee[0], z - H.tee[1]));
    if (t < 1) h = h * t + H.ty * (1 - t);
  }
  return h;
}

// ---- Lies. pw = power multiplier, dp = dispersion multiplier, e = bounce restitution,
// r = speed kept along the ground on a bounce, roll = rolling deceleration (m/s^2).
export const LIE = {
  tee:     { n: 'Tee', pw: 1, dp: 1, e: .4, r: .5, roll: 2.8, fx: 'no penalty' },
  fairway: { n: 'Fairway', pw: 1, dp: 1, e: .38, r: .5, roll: 2.8, fx: 'no penalty' },
  rough:   { n: 'Rough', pw: .85, dp: 1.7, e: .18, r: .3, roll: 6.5, fx: '-15% power, less accurate' },
  sand:    { n: 'Bunker', pw: .7, dp: 2, e: 0, r: .08, roll: 14, fx: '-30% power (sand wedge -12%), less accurate' },
  green:   { n: 'Green', pw: 1, dp: 1, e: .3, r: .55, roll: .75, fx: 'putt' },
};
export function lie(x, z, hi) {
  const H = HOLES[hi], b = H.b;
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return 'oob';
  for (const w of H.water) if (((x - w[0]) / w[2]) ** 2 + ((z - w[1]) / w[3]) ** 2 < 1) return 'water';
  for (const s of H.sand) if (Math.hypot(x - s[0], z - s[1]) < s[2]) return 'sand';
  if (Math.hypot(x - H.pin[0], z - H.pin[1]) < H.gr) return 'green';
  if (Math.hypot(x - H.tee[0], z - H.tee[1]) < 4) return 'tee';
  return pathDist(H.path, x, z) < H.fw / 2 ? 'fairway' : 'rough';
}

// ---- Clubs. yd = total distance (carry + roll) at full power on a calm, flat fairway; ang = launch angle (deg);
// spin = backspin (0..1, more = stops quicker), dp = dispersion (deg, 1 sigma); v = launch speed (calibrated below).
export const CLUBS = [
  { n: 'Driver', yd: 250, ang: 12, spin: .15, dp: 3 },
  { n: '3 Wood', yd: 225, ang: 14, spin: .22, dp: 2.6 },
  { n: '5 Iron', yd: 185, ang: 19, spin: .4, dp: 2 },
  { n: '7 Iron', yd: 155, ang: 24, spin: .55, dp: 1.6 },
  { n: '9 Iron', yd: 125, ang: 30, spin: .7, dp: 1.3 },
  { n: 'Pitching Wedge', yd: 100, ang: 36, spin: .85, dp: 1 },
  { n: 'Sand Wedge', yd: 70, ang: 45, spin: 1, dp: .9, sand: 1 },
  { n: 'Putter', putt: 1, ang: 0, spin: 0, dp: .5 },
];

// ---- Ball. b.g = on the ground (rolling). b.end = null | 'rest' | 'water' | 'oob' | 'holed'
export const newBall = (x, z, h) => ({ x, z, y: h(x, z), vx: 0, vy: 0, vz: 0, g: true, spin: 0, end: null, t: 0 });
export function launch(b, c, pf, yaw, L) {
  const pw = L === 'sand' && c.sand ? .88 : LIE[L].pw;
  const v = (c.putt ? VPUTT : c.v) * Math.sqrt(pf * pw), a = c.ang * Math.PI / 180; // sqrt => distance ~ linear in power
  b.vx = Math.sin(yaw) * Math.cos(a) * v; b.vz = -Math.cos(yaw) * Math.cos(a) * v; b.vy = Math.sin(a) * v;
  b.g = !!c.putt; b.spin = c.spin; b.end = null; b.t = 0;
  return b;
}
// E = { h(x,z), lie(x,z), wind:[wx,wz], trees:[[x,z,radius,height]], pin:[x,z] | null }
export function stepBall(b, dt, E) {
  b.t += dt; if (b.t > 40) { b.end = 'rest'; return; }
  const cap = L => { // ball drops in if it reaches the cup slowly enough
    if (L === 'green' && E.pin && Math.hypot(b.x - E.pin[0], b.z - E.pin[1]) < CUP && Math.hypot(b.vx, b.vz) < 2.2) { b.end = 'holed'; return true; }
  };
  if (!b.g) { // ---- flight: gravity + drag against the air (wind) ----
    const rx = b.vx - E.wind[0], rz = b.vz - E.wind[1], rs = Math.hypot(rx, b.vy, rz) * K_DRAG;
    b.vx -= rs * rx * dt; b.vz -= rs * rz * dt; b.vy -= (G + rs * b.vy) * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    for (const t of E.trees || []) { // trees: ball is knocked down and loses most of its speed
      const dx = b.x - t[0], dz = b.z - t[1], d = Math.hypot(dx, dz) || 1, ty = E.h(t[0], t[1]);
      if (d < t[2] && b.y < ty + t[3] && b.y > ty + (d > .45 ? 2 : 0)) {
        const s = Math.hypot(b.vx, b.vz) * .2; b.vx = dx / d * s; b.vz = dz / d * s; b.vy = Math.min(b.vy, 0) * .3;
        b.x = t[0] + dx / d * (t[2] + .05); b.z = t[1] + dz / d * (t[2] + .05);
      }
    }
    const gy = E.h(b.x, b.z); if (b.y > gy) return;
    const L = E.lie(b.x, b.z); if (L === 'water' || L === 'oob') { b.end = L; return; }
    const P = LIE[L], e = .3, hx = (E.h(b.x + e, b.z) - E.h(b.x - e, b.z)) / (2 * e), hz = (E.h(b.x, b.z + e) - E.h(b.x, b.z - e)) / (2 * e);
    const nl = Math.hypot(hx, 1, hz), nx = -hx / nl, ny = 1 / nl, nz = -hz / nl, vn = b.vx * nx + b.vy * ny + b.vz * nz;
    b.y = gy;
    if (vn > -1.5) { b.g = true; b.vy = 0; } // too slow to bounce: start rolling
    else { // bounce off the sloped surface; backspin kills forward speed
      const r = P.r * (1 - .6 * b.spin);
      b.vx = (b.vx - vn * nx) * r - vn * P.e * nx; b.vy = (b.vy - vn * ny) * r - vn * P.e * ny; b.vz = (b.vz - vn * nz) * r - vn * P.e * nz;
      b.spin *= .5;
    }
    cap(L);
  } else { // ---- rolling: lie friction + downhill pull from the slope ----
    const L = E.lie(b.x, b.z); if (L === 'water' || L === 'oob') { b.end = L; return; }
    const P = LIE[L], e = .3, hx = (E.h(b.x + e, b.z) - E.h(b.x - e, b.z)) / (2 * e), hz = (E.h(b.x, b.z + e) - E.h(b.x, b.z - e)) / (2 * e);
    const sp = Math.hypot(b.vx, b.vz);
    if (sp > 0) { const n = Math.max(0, sp - P.roll * dt) / sp; b.vx *= n; b.vz *= n; }
    const ax = -G * hx, az = -G * hz;
    if (sp < .08 && Math.hypot(ax, az) < P.roll * .8) { b.vx = b.vz = 0; b.end = 'rest'; return; }
    b.vx += ax * dt; b.vz += az * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y = E.h(b.x, b.z);
    cap(L);
  }
}
export function simulate(b, E, trace) {
  let n = 0; while (!b.end) { stepBall(b, 1 / 120, E); if (trace && n++ % 6 === 0) trace.push([b.x, b.y, b.z]); }
  return b;
}
export const FLAT = { h: () => 0, lie: () => 'fairway', wind: [0, 0] };
// power fraction (0..1 of putter max) that just rolls dist metres on a flat green
export const putPf = d => Math.min(1, d * 2 * LIE.green.roll / VPUTT ** 2);

// Calibrate each club's launch speed so its flat/calm total distance equals its listed yardage.
for (const c of CLUBS) if (!c.putt) {
  let lo = 5, hi = 130;
  for (let i = 0; i < 28; i++) {
    const m = (lo + hi) / 2, b = launch(newBall(0, 0, FLAT.h), { ...c, v: m }, 1, 0, 'fairway');
    simulate(b, FLAT); if (Math.hypot(b.x, b.z) * YD < c.yd) lo = m; else hi = m;
  }
  c.v = (lo + hi) / 2;
}
