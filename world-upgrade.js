// Course polish plus local golf-cart model and interpolated opponent visuals.
import * as T from 'three';
import { HOLES, height } from './physics.js';

const scene = globalThis.__golfScene;
const game = globalThis.__golf;
if (!scene || !game) throw new Error('Chill Golf scene did not initialize');
const { S, P } = game;
const mat = (color, roughness = 1) => new T.MeshLambertMaterial({ color, flatShading: true });
const part = (parent, geometry, color, x, y, z, material = null) => {
  const mesh = new T.Mesh(geometry, material || mat(color));
  mesh.position.set(x, y, z); parent.add(mesh); return mesh;
};

// Softer, warmer atmosphere and a few low-cost landscape accents make the course read better at a glance.
scene.background = new T.Color(0xa9d9ee);
scene.fog = new T.Fog(0xa9d9ee, 210, 680);
const warmFill = new T.HemisphereLight(0xfff8e8, 0x526d3c, 0.34);
scene.add(warmFill);
const ridgeMaterial = mat(0x77927a);
for (let i = 0; i < 8; i++) {
  const ridge = part(scene, new T.ConeGeometry(42 + (i % 3) * 13, 52 + (i % 4) * 9, 6), 0x77927a,
    -85 + i * 75, -7, -525 - (i % 2) * 24, ridgeMaterial);
  ridge.rotation.y = i * 0.31;
}
const cloudMaterial = new T.MeshLambertMaterial({ color: 0xf6fbf7, transparent: true, opacity: 0.62, flatShading: true });
for (let i = 0; i < 14; i++) {
  const cloud = new T.Group();
  cloud.position.set(-60 + (i * 43) % 530, 34 + (i % 4) * 8, -490 + (i * 71) % 510);
  for (let puff = 0; puff < 3; puff++) {
    const shape = new T.SphereGeometry(3.2 + ((i + puff) % 3), 7, 5);
    const bubble = new T.Mesh(shape, cloudMaterial);
    bubble.position.set(puff * 3.2, puff === 1 ? 1.4 : 0, 0); cloud.add(bubble);
  }
  scene.add(cloud); cloud.userData.drift = 0.18 + (i % 4) * 0.04;
  (globalThis.__golfClouds ||= []).push(cloud);
}
// Tiny flower patches along rough edges add scale without adding external assets.
let seed = 193;
const random = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
for (const hole of HOLES) for (let i = 0; i < 7; i++) {
  const segment = Math.floor(random() * (hole.path.length - 1));
  const a = hole.path[segment], b = hole.path[segment + 1], t = random();
  const side = random() < 0.5 ? -1 : 1, x = a[0] + (b[0] - a[0]) * t + side * (hole.fw * 0.58 + 2 + random() * 5);
  const z = a[1] + (b[1] - a[1]) * t + (random() - 0.5) * 8;
  if (Math.hypot(x - hole.pin[0], z - hole.pin[1]) < hole.gr + 7) continue;
  const flower = new T.Group(); flower.position.set(x, height(x, z), z);
  part(flower, new T.CylinderGeometry(0.025, 0.035, 0.36, 5), 0x4c8a47, 0, 0.18, 0);
  part(flower, new T.SphereGeometry(0.11, 6, 5), [0xf8e5a0, 0xf6f0dc, 0xf2bdc8][i % 3], 0, 0.4, 0);
  scene.add(flower);
}

function makeGolfer(color = 0x2878b8) {
  const root = new T.Group(), limbs = [];
  part(root, new T.CylinderGeometry(0.25, 0.3, 0.72, 9), color, 0, 1.12, 0);
  part(root, new T.SphereGeometry(0.19, 10, 8), 0xf0c49a, 0, 1.68, 0);
  part(root, new T.CylinderGeometry(0.205, 0.205, 0.09, 10), 0xf0c64e, 0, 1.83, 0);
  part(root, new T.BoxGeometry(0.2, 0.03, 0.2), 0xf0c64e, 0, 1.79, -0.18);
  for (const side of [-1, 1]) {
    const leg = new T.Group(); leg.position.set(side * 0.13, 0.77, 0); root.add(leg);
    part(leg, new T.CylinderGeometry(0.075, 0.085, 0.7, 7), 0x253d69, 0, -0.35, 0);
    part(leg, new T.BoxGeometry(0.16, 0.1, 0.28), 0x40362e, 0, -0.72, -0.04); limbs.push(leg);
    const arm = new T.Group(); arm.position.set(side * 0.31, 1.4, 0); root.add(arm);
    part(arm, new T.CylinderGeometry(0.055, 0.07, 0.55, 7), 0xf0c49a, 0, -0.27, 0);
    if (side > 0) {
      part(arm, new T.CylinderGeometry(0.014, 0.014, 0.8, 5), 0xbcc5c6, 0.12, -0.57, -0.12);
      part(arm, new T.BoxGeometry(0.13, 0.07, 0.17), 0x4c5151, 0.12, -0.97, -0.12);
    }
    limbs.push(arm);
  }
  root.userData.limbs = limbs;
  return root;
}
function makeCart() {
  const root = new T.Group(), green = mat(0x72b95c), cream = mat(0xfff3cf), dark = mat(0x263633), tire = mat(0x252a29);
  part(root, new T.BoxGeometry(1.45, 0.22, 2.1), 0x4d9d4c, 0, 0.57, 0, green);
  part(root, new T.BoxGeometry(1.28, 0.35, 0.68), 0xe9eee0, 0, 0.9, -0.55, cream);
  part(root, new T.BoxGeometry(1.23, 0.08, 0.68), 0x355d47, 0, 1.25, 0.35, green);
  // Four posts and a broad canopy make the cart silhouette clear from the third-person camera.
  for (const x of [-0.55, 0.55]) for (const z of [-0.18, 0.72])
    part(root, new T.CylinderGeometry(0.035, 0.045, 0.9, 6), 0xe8e5d7, x, 1.2, z, cream);
  part(root, new T.BoxGeometry(1.5, 0.12, 1.2), 0xf5f0d7, 0, 1.7, 0.27, cream);
  part(root, new T.CylinderGeometry(0.035, 0.035, 0.6, 6), 0x292f2e, 0, 1.0, -0.83, dark).rotation.x = Math.PI / 2.5;
  for (const x of [-0.79, 0.79]) for (const z of [-0.62, 0.68]) {
    const wheel = part(root, new T.CylinderGeometry(0.28, 0.28, 0.16, 12), 0x252a29, x, 0.31, z, tire);
    wheel.rotation.z = Math.PI / 2;
    part(root, new T.CylinderGeometry(0.14, 0.14, 0.17, 8), 0xb6b7a3, x, 0.31, z, cream).rotation.z = Math.PI / 2;
  }
  for (const x of [-0.48, 0.48]) part(root, new T.SphereGeometry(0.09, 8, 6), 0xffe7a2, x, 0.65, -1.02, cream);
  part(root, new T.BoxGeometry(0.74, 0.07, 0.45), 0x315b42, 0, 1.4, 0.34, green);
  root.visible = false; scene.add(root); return root;
}
const cart = makeCart();
const opponent = makeGolfer(0x4377db); opponent.visible = false; scene.add(opponent);
const otherBall = part(scene, new T.SphereGeometry(0.12, 12, 9), 0xffdd45, 0, -100, 0);
otherBall.visible = false;
const marker = part(scene, new T.RingGeometry(0.62, 0.78, 20), 0x5de3ff, 0, -100, 0);
marker.rotation.x = -Math.PI / 2; marker.visible = false;
let remote = null, lastRemoteAt = 0;
function applyOpponent(state) {
  if (!state || ![state.x, state.z, state.face, state.ballX, state.ballY, state.ballZ].every(Number.isFinite)) return;
  remote = state; lastRemoteAt = performance.now();
  if (!opponent.visible) {
    opponent.position.set(state.x, height(state.x, state.z), state.z);
    otherBall.position.set(state.ballX, state.ballY + 0.12, state.ballZ);
  }
}
globalThis.__golfVisuals = { applyOpponent };
const cartButton = document.getElementById('cart-toggle');
const readCart = () => { cart.visible = !!cartButton && /Cart: On/.test(cartButton.textContent); };
if (cartButton) new MutationObserver(readCart).observe(cartButton, { childList: true, characterData: true, subtree: true });
readCart();
function frame() {
  requestAnimationFrame(frame);
  for (const cloud of globalThis.__golfClouds || []) {
    cloud.position.x += cloud.userData.drift * 0.016;
    if (cloud.position.x > 510) cloud.position.x = -90;
  }
  if (cart.visible) {
    const behind = 1.05;
    cart.position.set(P.x - Math.sin(P.face) * behind, height(P.x, P.z), P.z + Math.cos(P.face) * behind);
    cart.rotation.y = -P.face;
    const moving = P.moving;
    for (const child of cart.children) if (child.geometry?.type === 'CylinderGeometry' && child.position.y === 0.31) child.rotation.x += moving ? 0.12 : 0;
  }
  if (remote && performance.now() - lastRemoteAt < 5000) {
    const alpha = 0.24;
    opponent.visible = true; otherBall.visible = true; marker.visible = true;
    opponent.position.x += (remote.x - opponent.position.x) * alpha;
    opponent.position.z += (remote.z - opponent.position.z) * alpha;
    opponent.position.y += (height(opponent.position.x, opponent.position.z) - opponent.position.y) * alpha;
    let angle = (remote.face - opponent.rotation.y + Math.PI) % (2 * Math.PI) - Math.PI;
    opponent.rotation.y += angle * alpha;
    const walk = remote.moving ? Math.sin(performance.now() * 0.012) * 0.52 : 0;
    opponent.userData.limbs[0].rotation.x = walk;
    opponent.userData.limbs[1].rotation.x = -walk;
    const swinging = remote.phase === 'meter' || remote.phase === 'swing';
    opponent.userData.limbs[3].rotation.x = swinging ? -1.2 + Math.sin(performance.now() * 0.012) * 0.8 : walk * 0.3;
    otherBall.position.x += (remote.ballX - otherBall.position.x) * 0.42;
    otherBall.position.y += (remote.ballY + 0.12 - otherBall.position.y) * 0.42;
    otherBall.position.z += (remote.ballZ - otherBall.position.z) * 0.42;
    otherBall.rotation.x += remote.ballVz * 0.012;
    otherBall.rotation.z -= remote.ballVx * 0.012;
    marker.position.set(opponent.position.x, opponent.position.y + 0.025, opponent.position.z);
    marker.material.opacity = 0.72 + Math.sin(performance.now() * 0.004) * 0.2;
    marker.material.transparent = true;
  } else {
    opponent.visible = otherBall.visible = marker.visible = false;
  }
}
requestAnimationFrame(frame);
