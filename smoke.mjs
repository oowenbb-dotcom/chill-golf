// Run with:  node smoke.mjs
// Logic smoke test of game.js with a STUBBED Three.js and a fake DOM. It drives the real game code (menus, meter, shots,
// hazards, putting, scoring, results) but does NOT render anything, so it cannot catch visual or WebGL problems.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'golf-smoke-')), here = path.dirname(new URL(import.meta.url).pathname);
fs.copyFileSync(path.join(here, 'physics.js'), path.join(dir, 'physics.js'));
fs.writeFileSync(path.join(dir, 'game.js'), fs.readFileSync(path.join(here, 'game.js'), 'utf8').replace("from 'three'", "from './three-stub.mjs'"));
const names = 'Scene PerspectiveCamera Color HemisphereLight DirectionalLight MeshLambertMaterial Mesh PlaneGeometry CanvasTexture CylinderGeometry ConeGeometry Group SphereGeometry BoxGeometry CircleGeometry Line BufferGeometry LineBasicMaterial Vector3 RingGeometry Points PointsMaterial BufferAttribute Fog'.split(' ');
fs.writeFileSync(path.join(dir, 'three-stub.mjs'), `const mk=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:mk(),apply:()=>mk(),construct:()=>mk(),set:()=>true});
${names.map(n => `export const ${n}=mk();`).join('\n')}
export const SRGBColorSpace='srgb',DoubleSide=2;
export class WebGLRenderer{constructor(){this.domElement=globalThis.__fakeEl();this.capabilities={getMaxAnisotropy:()=>1}}setPixelRatio(){}setSize(){}render(){}}`);
const els = {}, listeners = {}, fakeEl = () => ({ innerHTML: '', textContent: '', style: {}, children: [], className: '', handlers: {}, width: 100, height: 100,
  classList: { toggle() {}, add() {}, remove() {} }, appendChild(c) { this.children.push(c); }, addEventListener(t, f) { this.handlers[t] = f; }, blur() {},
  getContext: () => new Proxy(function () {}, { get: () => () => {}, set: () => true }) });
Object.assign(globalThis, { __fakeEl: fakeEl, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener: (t, f) => listeners[t] = f,
  requestAnimationFrame: f => { globalThis.__raf = f; }, document: { getElementById: id => els[id] ??= fakeEl(), createElement: () => fakeEl(), body: fakeEl() } });
await import(pathToFileURL(path.join(dir, 'game.js')));
const gm = globalThis.__golf, { S, E } = gm; let T0 = 0, fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const frame = (n = 1, dt = .016) => { for (let i = 0; i < n; i++) { T0 += dt * 1000; globalThis.__raf(T0); } };
const key = (code, d = {}) => listeners.keydown({ code, preventDefault() {}, ...d }), up = code => listeners.keyup({ code });
const press = () => key('Space'), until = (f, max = 2000) => { for (let i = 0; i < max && !f(); i++) frame(); return f(); };
const txt = id => els[id].innerHTML.replace(/<[^>]+>/g, ' ');
const fullShot = (fill) => { press(); frame(2); until(() => S.fill >= fill); press(); frame(30); until(() => S.ph !== 'fly' && S.ph !== 'swing', 3000); };
const setBall = (hi, x, z, ci) => { S.hi = hi; gm.startHole(hi); gm.B.x = x; gm.B.z = z; gm.B.y = E.h(x, z); S.ci = ci; S.aim = 0; frame(80); };

frame(5); els.play.onclick(); frame(5);
ok(S.mode === 'play' && S.ph === 'ready', 'Tee off starts hole 1 in play mode');
ok(S.ci === 0 && /Hole 1\/3/.test(txt('top')), `driver suggested on par 4 tee; HUD: ${txt('top').trim().replace(/\s+/g, ' ')}`);
// controls: club change, camera toggle keeps position/aim/club/phase
const before = [gm.P.x, gm.P.z, S.aim, S.ci, S.ph]; key('ArrowDown'); key('ArrowUp'); key('KeyC'); frame(3); key('KeyC'); frame(3);
ok(S.ci === 0 && before.every((v, i) => v === [gm.P.x, gm.P.z, S.aim, S.ci, S.ph][i]), 'camera toggle (both ways) and club change preserve position, aim, club and shot state');
key('KeyC'); ok(S.fp === true && /First/.test(els.camb.textContent), 'first-person view active'); key('KeyC');
// walking
const x0 = gm.P.x, z0 = gm.P.z; key('KeyW'); frame(60); up('KeyW'); ok(Math.hypot(gm.P.x - x0, gm.P.z - z0) > 3, `golfer walks (${Math.hypot(gm.P.x - x0, gm.P.z - z0).toFixed(1)} m in ~1 s)`);
key('KeyR'); ok(Math.hypot(gm.P.x - gm.B.x, gm.P.z - gm.B.z) < 1.5, 'R returns the golfer to the ball');
// full tee shot
fullShot(.88); ok(gm.B.end !== null && S.str === 1, `tee shot taken; strokes=${S.str}, result "${txt('msg').trim().replace(/\s+/g, ' ')}"`);
// water on the par 3 (7 iron from tee carries into the pond), then penalty stroke + dry drop
setBall(1, 200, 0, 3); fullShot(.9);
ok(S.pen === 1 && /Splash/.test(txt('msg')) && E.lie(gm.B.x, gm.B.z) !== 'water', `water: +1 penalty, dropped dry at z=${gm.B.z.toFixed(0)}; HUD: ${txt('top').trim().replace(/\s+/g, ' ')}`);
// out of bounds
setBall(1, 200, 0, 0); fullShot(.9); ok(S.pen === 1 && /Out of bounds/.test(txt('msg')) && Math.abs(gm.B.z) < 1, 'out of bounds: +1 penalty, replay from previous spot');
// red zone: ends in the red, shot goes long and the message appears
setBall(0, 0, 0, 0); press(); frame(2); until(() => S.fill >= .99); frame(40); ok(/Red zone/.test(txt('msg')) || S.ph === 'fly', 'meter held to 100% auto-fires in the red zone');
until(() => S.ph === 'ready', 3000);
// putting: camera/club switch to putter on the green, and a short putt drops and is scored
let holed = false;
for (let k = 0; k < 8 && !holed; k++) { S.hi = 0; gm.startHole(0); gm.B.x = 15 + .02 * k; gm.B.z = -299.5; gm.B.y = E.h(gm.B.x, gm.B.z); S.aim = Math.atan2(15 - gm.B.x, -(-300 - gm.B.z)); key('KeyR'); frame(60); S.ci = 7;
  if (k === 0) ok(/Green/.test(txt('lie')) && /Slope/.test(txt('lie')), 'on the green: HUD shows Green lie and slope readout');
  press(); frame(2); until(() => S.fill >= .018); press(); frame(30); until(() => S.ph !== 'fly' && S.ph !== 'swing', 3000); holed = S.ph === 'holed'; }
ok(holed && /Birdie|Eagle|Hole in one|Par|Bogey/.test(txt('msg')), `putt holed and scored: "${txt('msg').trim().replace(/\s+/g, ' ')}"`);
// finish the round: holes 2 and 3 then scorecard
press(); ok(S.hi === 1, 'next hole after the hole is finished'); S.card[1] = { par: 3, str: 3, pen: 0 }; gm.startHole(2); S.card[2] = { par: 5, str: 6, pen: 1 }; S.ph = 'holed'; press();
ok(S.mode === 'results' && /Scorecard|Total/.test(els.card.innerHTML), `scorecard shown: ${txt('card').trim().replace(/\s+/g, ' ')}`);
console.log(fails ? `\n${fails} FAILED` : '\nSmoke test passed (logic only; rendering not tested)'); process.exit(fails ? 1 : 0);
