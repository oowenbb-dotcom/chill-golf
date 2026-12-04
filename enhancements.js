// Course scenery and ball-side stance controls. Loaded after game.js so its debug handle is ready.
import './game.js';
import { HOLES, height, pathDist } from './physics.js';

const game = globalThis.__golf;
if (!game) throw new Error('Chill Golf did not initialize');
const { S, P, E } = game;
const canvas = document.getElementById('trees-overlay');
const ctx = canvas.getContext('2d');
canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
const trees = [];

// Deliberately put a few obstacles just inside the fairway, not only around its edges.
// Each entry is [x, z, trunk radius, tree height], matching physics.js collision data.
for (const [hi, H] of HOLES.entries()) {
  const i = Math.floor((H.path.length - 1) * .52);
  const a = H.path[i], b = H.path[i + 1];
  const t = .48;
  const x = a[0] + (b[0] - a[0]) * t;
  const z = a[1] + (b[1] - a[1]) * t;
  const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1;
  const side = hi % 2 ? -1 : 1;
  const tx = x + side * -dz / n * H.fw * .12;
  const tz = z + side * dx / n * H.fw * .12;
  if (pathDist(H.path, tx, tz) < H.fw * .42 && Math.hypot(tx - H.pin[0], tz - H.pin[1]) > H.gr + 10) {
    const tree = { x: tx, z: tz, radius: 1.65, height: 8.5, hole: hi };
    trees.push(tree);
    E.trees.push([tree.x, tree.z, tree.radius, tree.height]);
  }
}

let locked = false, letWalkAway = false;
const distanceToBall = () => Math.hypot(P.x - game.B.x, P.z - game.B.z);
const behindBall = () => {
  P.x = game.B.x - Math.sin(S.aim) * .9;
  P.z = game.B.z + Math.cos(S.aim) * .9;
  P.face = S.aim;
};

// Once you stop within range, keep the golfer planted behind the ball while Q/E adjusts aim.
// WASD deliberately unlocks the stance so you can walk away again.
addEventListener('keydown', e => {
  if (!locked || S.mode !== 'play' || S.ph !== 'ready') return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
    locked = false;
    letWalkAway = true;
  }
}, true);

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();
const project = (v, camera, right, up, forward, focal) => {
  const dx = v[0] - camera[0], dy = v[1] - camera[1], dz = v[2] - camera[2];
  const depth = dx * forward[0] + dy * forward[1] + dz * forward[2];
  if (depth <= .5) return null;
  return [innerWidth / 2 + (dx * right[0] + dy * right[1] + dz * right[2]) * focal / depth,
    innerHeight / 2 - (dx * up[0] + dy * up[1] + dz * up[2]) * focal / depth, depth];
};
const norm = v => { const n = Math.hypot(...v) || 1; return v.map(q => q / n); };
function drawTrees() {
  requestAnimationFrame(drawTrees);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (S.mode !== 'play' || S.ph === 'fly' || S.ph === 'holed') return;
  const yaw = S.yaw, pitch = S.pitch[+S.fp];
  const f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  let camera, target;
  if (S.fp) {
    camera = [P.x, height(P.x, P.z) + 1.62, P.z];
    target = camera.map((q, i) => q + f[i]);
  } else {
    target = [P.x, height(P.x, P.z) + 1.3, P.z];
    const dist = (game.B && HOLES[S.hi] && E.lie(game.B.x, game.B.z) === 'green') ? 2.8 : 5.2;
    camera = [target[0] - f[0] * dist, Math.max(target[1] - f[1] * dist, height(target[0] - f[0] * dist, target[2] - f[2] * dist) + .5), target[2] - f[2] * dist];
  }
  const forward = norm(target.map((q, i) => q - camera[i]));
  const right = norm([forward[2], 0, -forward[0]]);
  const up = norm([right[1] * forward[2] - right[2] * forward[1], right[2] * forward[0] - right[0] * forward[2], right[0] * forward[1] - right[1] * forward[0]]);
  const focal = innerHeight / (2 * Math.tan(65 * Math.PI / 360));
  const active = trees.filter(t => t.hole === S.hi).sort((a, b) => Math.hypot(a.x - camera[0], a.z - camera[2]) - Math.hypot(b.x - camera[0], b.z - camera[2]));
  for (const t of active) {
    const ground = project([t.x, height(t.x, t.z), t.z], camera, right, up, forward, focal);
    const top = project([t.x, height(t.x, t.z) + t.height, t.z], camera, right, up, forward, focal);
    if (!ground || !top) continue;
    const h = ground[1] - top[1], w = Math.max(2, h * .5), x = ground[0], y = top[1];
    if (x < -w || x > innerWidth + w || ground[1] < 0 || y > innerHeight) continue;
    ctx.fillStyle = '#65452d'; ctx.fillRect(x - w * .09, ground[1] - h * .4, w * .18, h * .4);
    ctx.fillStyle = '#244d2d'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - w * .52, y + h * .4); ctx.lineTo(x + w * .52, y + h * .4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#376b37'; ctx.beginPath(); ctx.moveTo(x, y + h * .16); ctx.lineTo(x - w * .42, y + h * .58); ctx.lineTo(x + w * .42, y + h * .58); ctx.closePath(); ctx.fill();
  }
}
requestAnimationFrame(drawTrees);

function updateStance() {
  requestAnimationFrame(updateStance);
  if (S.mode !== 'play' || S.ph !== 'ready') { locked = false; letWalkAway = false; return; }
  const d = distanceToBall();
  if (letWalkAway && d > 3.6) letWalkAway = false;
  if (!locked && !letWalkAway && !P.moving && d < 2.35) locked = true;
  if (locked) behindBall();
  const help = document.getElementById('aim-help');
  help.innerHTML = locked
    ? '<b>Stance locked</b> &middot; Aim with <b>Q / E</b> or &larr; / &rarr; &middot; Click / Space to swing &middot; WASD to walk away'
    : 'Walk up to your ball to lock your stance &middot; <b>Q / E</b> aim &middot; <b>WASD</b> to leave the ball';
}
requestAnimationFrame(updateStance);
