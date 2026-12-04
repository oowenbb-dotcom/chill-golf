// Course scenery, ball-side stance controls, and the pro shop.
import './game.js';
import { HOLES, height, pathDist, CLUBS, LIE } from './physics.js';

const game = globalThis.__golf;
if (!game) throw new Error('Chill Golf did not initialize');
const { S, P, E } = game;

// The original 3D scene places trees only in rough. Do not add any trees inside fairways;
// retain the peripheral rough trees and their existing ball collision behavior.
const treeOverlay = document.getElementById('trees-overlay');
if (treeOverlay) treeOverlay.style.display = 'none';

// Ball-side stance: walk near the ball, then stay behind it as you adjust your aim.
let locked = false, letWalkAway = false;
const distanceToBall = () => Math.hypot(P.x - game.B.x, P.z - game.B.z);
const behindBall = () => {
  P.x = game.B.x - Math.sin(S.aim) * .9;
  P.z = game.B.z + Math.cos(S.aim) * .9;
  P.face = S.aim;
};
addEventListener('keydown', e => {
  if (!locked || S.mode !== 'play' || S.ph !== 'ready') return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
    locked = false;
    letWalkAway = true;
  }
}, true);

// Shop state survives reloads. A small starter balance lets players try an upgrade right away.
const STORE_KEY = 'chill-golf-pro-shop-v1';
const defaultStore = { cash: 600, owned: [] };
function loadStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return { ...defaultStore, owned: [] };
    return { cash: Math.max(0, Number(saved.cash) || 0), owned: Array.isArray(saved.owned) ? saved.owned : [] };
  } catch { return { ...defaultStore, owned: [] }; }
}
const store = loadStore();
const items = [
  { id: 'precision', name: 'Precision Clubface', price: 250, icon: '🎯', description: 'Tighter shot dispersion with every club.', effect: 'Shot spread −20%' },
  { id: 'distance', name: 'Long-Drive Shafts', price: 400, icon: '🚀', description: 'More launch speed from every non-putter club.', effect: 'Club distance +8%' },
  { id: 'roll', name: 'Tour-Grip Golf Ball', price: 300, icon: '⛳', description: 'Smoother fairway and green roll for more predictable distance.', effect: 'Roll friction −15%' },
  { id: 'wind', name: 'Aerodynamic Ball', price: 350, icon: '💨', description: 'Cuts the effect of wind and preserves a little more bounce.', effect: 'Wind effect −30%' },
];

// Apply owned upgrades to the existing shared club and physics data once at startup.
if (store.owned.includes('precision')) for (const club of CLUBS) club.dp *= .8;
if (store.owned.includes('distance')) for (const club of CLUBS) if (!club.putt) { club.v *= 1.08; club.yd = Math.round(club.yd * 1.08); }
if (store.owned.includes('roll')) {
  LIE.tee.roll *= .85; LIE.fairway.roll *= .85; LIE.green.roll *= .85;
}
if (store.owned.includes('wind')) {
  for (const lie of Object.values(LIE)) { lie.r = Math.min(.95, lie.r * 1.05); lie.e = Math.min(.8, lie.e * 1.05); }
}
let seenWind = null;
function applyWindUpgrade() {
  if (E.wind !== seenWind) {
    seenWind = E.wind;
    const scale = store.owned.includes('wind') ? .7 : 1;
    E.wind[0] = S.wind[0] * scale;
    E.wind[1] = S.wind[1] * scale;
  }
}

// Add shop UI dynamically to keep the existing game markup and renderer untouched.
const style = document.createElement('style');
style.textContent = `
#shop-open{position:absolute;right:16px;bottom:66px;pointer-events:auto;background:#fffaf0e8;color:#20352c;border:1px solid #ffffff75;border-radius:12px;padding:9px 13px;box-shadow:0 8px 26px #102d2135;font:inherit;cursor:pointer}
#shop-open strong{color:#8b6420}#shop-screen{position:fixed;inset:0;z-index:10;display:none;place-items:center;padding:18px;background:#102d21b8;backdrop-filter:blur(5px);font:15px/1.45 system-ui,sans-serif;color:#20352c}
#shop-screen.open{display:grid}#shop-box{width:min(720px,96vw);max-height:90vh;overflow:auto;background:#fffaf0;border-radius:20px;padding:22px;box-shadow:0 20px 70px #0006}
#shop-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}#shop-head h2{margin:0 0 4px}#shop-cash{font-weight:700;color:#795819}#shop-close{background:#376c47;color:white;border:0;border-radius:9px;padding:8px 12px;font:inherit;cursor:pointer}
#shop-items{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-top:16px}.shop-item{border:1px solid #315c3b2b;border-radius:14px;padding:14px;background:#fff}.shop-item h3{margin:0 0 5px;font-size:16px}.shop-item p{margin:5px 0 10px;font-size:13px}.shop-effect{font-size:12px;color:#376c47;font-weight:700}.shop-buy{margin-top:10px;background:#376c47;color:white;border:0;border-radius:8px;padding:8px 11px;font:inherit;cursor:pointer}.shop-buy:disabled{background:#829084;cursor:default}#shop-note{font-size:12px;color:#526455;margin:12px 0 0}
`;
document.head.appendChild(style);
const openButton = document.createElement('button');
openButton.id = 'shop-open'; openButton.innerHTML = 'Pro Shop · <strong>$<span id="shop-cash-hud"></span></strong>';
document.getElementById('hud').appendChild(openButton);
const screen = document.createElement('div');
screen.id = 'shop-screen';
screen.innerHTML = `<section id="shop-box" role="dialog" aria-modal="true" aria-labelledby="shop-title"><div id="shop-head"><div><h2 id="shop-title">⛳ Pro Shop</h2><div>Upgrade your clubs and ball physics.</div></div><div><div id="shop-cash"></div><button id="shop-close">Close</button></div></div><div id="shop-items"></div><p id="shop-note">Earn $125 when you finish a hole. Purchases are saved on this device.</p></section>`;
document.body.appendChild(screen);
const cashHud = document.getElementById('shop-cash-hud'), cashLabel = document.getElementById('shop-cash'), itemList = document.getElementById('shop-items');
function saveStore() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* game remains playable if storage is unavailable */ } }
function refreshShop() {
  cashHud.textContent = store.cash;
  cashLabel.textContent = `Balance: $${store.cash}`;
  itemList.innerHTML = items.map(item => {
    const owned = store.owned.includes(item.id);
    return `<article class="shop-item"><h3>${item.icon} ${item.name}</h3><div class="shop-effect">${item.effect}</div><p>${item.description}</p><button class="shop-buy" data-item="${item.id}" ${owned || store.cash < item.price ? 'disabled' : ''}>${owned ? 'Purchased' : `Buy · $${item.price}`}</button></article>`;
  }).join('');
}
function closeShop() {
  screen.classList.remove('open');
  if (S.mode === 'pause' && shopWasPlaying) { S.mode = 'play'; document.body.classList.add('play'); }
}
let shopWasPlaying = false;
function showShop() {
  if (S.mode !== 'play') return;
  shopWasPlaying = true;
  S.mode = 'pause'; // suspend movement and shot simulation while the store is open
  refreshShop(); screen.classList.add('open');
}
openButton.addEventListener('click', showShop);
screen.addEventListener('click', e => { if (e.target === screen) closeShop(); });
document.getElementById('shop-close').addEventListener('click', closeShop);
addEventListener('keydown', e => {
  if (!screen.classList.contains('open')) return;
  if (e.code === 'Escape') { e.preventDefault(); closeShop(); }
  e.stopImmediatePropagation();
}, true);
itemList.addEventListener('click', e => {
  const button = e.target.closest('button[data-item]');
  if (!button) return;
  const item = items.find(row => row.id === button.dataset.item);
  if (!item || store.owned.includes(item.id) || store.cash < item.price) return;
  store.cash -= item.price; store.owned.push(item.id); saveStore();
  // Refresh only after a purchase; effects apply immediately to this round.
  if (item.id === 'precision') for (const club of CLUBS) club.dp *= .8;
  if (item.id === 'distance') for (const club of CLUBS) if (!club.putt) { club.v *= 1.08; club.yd = Math.round(club.yd * 1.08); }
  if (item.id === 'roll') { LIE.tee.roll *= .85; LIE.fairway.roll *= .85; LIE.green.roll *= .85; }
  if (item.id === 'wind') for (const lie of Object.values(LIE)) { lie.r = Math.min(.95, lie.r * 1.05); lie.e = Math.min(.8, lie.e * 1.05); }
  refreshShop();
});
refreshShop();

let lockedHole = -1;
function updateStance() {
  requestAnimationFrame(updateStance);
  applyWindUpgrade();
  if (S.mode !== 'play' || S.ph !== 'ready') { locked = false; letWalkAway = false; lockedHole = -1; return; }
  const d = distanceToBall();
  if (letWalkAway && d > 3.6) letWalkAway = false;
  if (!locked && !letWalkAway && !P.moving && d < 2.35) { locked = true; lockedHole = S.hi; }
  if (locked && lockedHole !== S.hi) { locked = false; lockedHole = -1; }
  if (locked) behindBall();
  const help = document.getElementById('aim-help');
  help.innerHTML = locked
    ? '<b>Stance locked</b> &middot; Aim with <b>Q / E</b> or &larr; / &rarr; &middot; Click / Space to swing &middot; WASD to walk away'
    : 'Walk up to your ball to lock your stance &middot; <b>Q / E</b> aim &middot; <b>WASD</b> to leave the ball';
}
requestAnimationFrame(updateStance);

// Give a single shop reward for each hole completed during this playthrough.
const rewardedHoles = new Set();
function watchRewards() {
  requestAnimationFrame(watchRewards);
  if (S.ph !== 'holed' || rewardedHoles.has(S.hi)) return;
  rewardedHoles.add(S.hi); store.cash += 125; saveStore(); refreshShop();
  const msg = document.getElementById('msg');
  msg.innerHTML += '<br><small>Pro Shop reward: +$125</small>';
}
requestAnimationFrame(watchRewards);
