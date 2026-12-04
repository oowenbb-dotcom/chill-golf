// Golf-cart movement, par rewards, pro shop, stance lock, and peer-to-peer challenges.
import './game.js';
import { HOLES, height, CLUBS, LIE } from './physics.js';

const game = globalThis.__golf;
if (!game) throw new Error('Chill Golf did not initialize');
const { S, P, E } = game;

// Fairway scenery stays clear: only the existing rough-side trees in game.js are used.
const oldTreeOverlay = document.getElementById('trees-overlay');
if (oldTreeOverlay) oldTreeOverlay.style.display = 'none';

// Keep the golfer in a stable ball-side stance while aiming.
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
  { id: 'roll', name: 'Tour-Grip Golf Ball', price: 300, icon: '⛳', description: 'Smoother fairway and green roll.', effect: 'Roll friction −15%' },
  { id: 'wind', name: 'Aerodynamic Ball', price: 350, icon: '💨', description: 'Cuts wind effect and preserves bounce.', effect: 'Wind effect −30%' },
  { id: 'cart', name: 'Club Car Golf Cart', price: 800, icon: '🛺', description: 'Own a cart and drive around the course at run speed.', effect: 'Toggle cart with G' },
];

// Apply permanent physics upgrades once per page load.
if (store.owned.includes('precision')) for (const club of CLUBS) club.dp *= .8;
if (store.owned.includes('distance')) for (const club of CLUBS) if (!club.putt) { club.v *= 1.08; club.yd = Math.round(club.yd * 1.08); }
if (store.owned.includes('roll')) { LIE.tee.roll *= .85; LIE.fairway.roll *= .85; LIE.green.roll *= .85; }
if (store.owned.includes('wind')) for (const lie of Object.values(LIE)) { lie.r = Math.min(.95, lie.r * 1.05); lie.e = Math.min(.8, lie.e * 1.05); }
let seenWind = null;
function applyWindUpgrade() {
  if (E.wind !== seenWind) {
    seenWind = E.wind;
    const scale = store.owned.includes('wind') ? .7 : 1;
    E.wind[0] = S.wind[0] * scale; E.wind[1] = S.wind[1] * scale;
  }
}

// Small UI styles and shop/challenge panels are injected to keep game logic modular.
const style = document.createElement('style');
style.textContent = `
#shop-open,#cart-toggle,#challenge-open{position:absolute;right:16px;pointer-events:auto;background:#fffaf0e8;color:#20352c;border:1px solid #ffffff75;border-radius:12px;padding:8px 12px;box-shadow:0 8px 26px #102d2135;font:inherit;cursor:pointer}
#shop-open{bottom:66px}#cart-toggle{bottom:116px;display:none}#cart-toggle.visible{display:block}#challenge-open{bottom:166px}
#shop-screen,#challenge-screen{position:fixed;inset:0;z-index:10;display:none;place-items:center;padding:18px;background:#102d21b8;backdrop-filter:blur(5px);font:15px/1.45 system-ui,sans-serif;color:#20352c}
#shop-screen.open,#challenge-screen.open{display:grid}#shop-box,#challenge-box{width:min(720px,96vw);max-height:90vh;overflow:auto;background:#fffaf0;border-radius:20px;padding:22px;box-shadow:0 20px 70px #0006}
#shop-head,.panel-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}#shop-head h2,#challenge-box h2{margin:0 0 4px}#shop-cash{font-weight:700;color:#795819}.panel-close,.shop-buy,.challenge-action{background:#376c47;color:white;border:0;border-radius:8px;padding:8px 11px;font:inherit;cursor:pointer}.shop-buy:disabled,.challenge-action:disabled{background:#829084;cursor:default}
#shop-items{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-top:16px}.shop-item{border:1px solid #315c3b2b;border-radius:14px;padding:14px;background:#fff}.shop-item h3{margin:0 0 5px;font-size:16px}.shop-item p{margin:5px 0 10px;font-size:13px}.shop-effect{font-size:12px;color:#376c47;font-weight:700}#shop-note,.fine-print{font-size:12px;color:#526455;margin:12px 0 0}
#challenge-box textarea{width:100%;min-height:80px;margin:6px 0 10px;padding:9px;border:1px solid #aeb9a8;border-radius:8px;font:12px ui-monospace,monospace;resize:vertical}#challenge-box label{display:block;font-weight:700;margin-top:10px}.challenge-row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.challenge-status{padding:9px;border-radius:9px;background:#edf3e6;min-height:38px}#online-status{position:fixed;left:50%;top:112px;transform:translateX(-50%);z-index:4;display:none;padding:8px 12px;border-radius:10px;background:#fffaf0e8;box-shadow:0 4px 14px #0002;font:13px system-ui,sans-serif;pointer-events:none}#online-status.visible{display:block}
#cart-hint{position:fixed;left:16px;bottom:70px;z-index:3;display:none;padding:7px 10px;border-radius:10px;background:#fffaf0e8;font:13px system-ui,sans-serif;pointer-events:none}#cart-hint.visible{display:block}
`;
document.head.appendChild(style);
const hud = document.getElementById('hud');
const shopButton = document.createElement('button'); shopButton.id = 'shop-open';
shopButton.innerHTML = 'Pro Shop · $<span id="shop-cash-hud"></span>'; hud.appendChild(shopButton);
const cartButton = document.createElement('button'); cartButton.id = 'cart-toggle'; cartButton.textContent = '🛺 Cart: Off [G]'; hud.appendChild(cartButton);
const challengeButton = document.createElement('button'); challengeButton.id = 'challenge-open'; challengeButton.textContent = 'Challenge a friend'; hud.appendChild(challengeButton);
const shopScreen = document.createElement('div'); shopScreen.id = 'shop-screen';
shopScreen.innerHTML = `<section id="shop-box" role="dialog" aria-modal="true"><div id="shop-head"><div><h2>⛳ Pro Shop</h2><div>Upgrade your clubs, ball physics, or buy a golf cart.</div></div><div><div id="shop-cash"></div><button class="panel-close" id="shop-close">Close</button></div></div><div id="shop-items"></div><p id="shop-note">Earn money for making par. Purchases are saved on this device.</p></section>`;
document.body.appendChild(shopScreen);
const challengeScreen = document.createElement('div'); challengeScreen.id = 'challenge-screen';
challengeScreen.innerHTML = `<section id="challenge-box" role="dialog" aria-modal="true"><div class="panel-head"><div><h2>🏆 Challenge a friend online</h2><div>Connect browsers directly with a one-time invite code.</div></div><button class="panel-close" id="challenge-close">Close</button></div><p class="fine-print">Both players need this game open. Create an invite, send the offer to your friend, then exchange the answer code. The connection is peer-to-peer; no game server or account is required. Internet access and WebRTC availability are required.</p><div class="challenge-row"><button class="challenge-action" id="make-offer">Create invite</button><button class="challenge-action" id="make-answer">Join with offer</button><button class="challenge-action" id="apply-answer">Connect using answer</button></div><label for="offer-code">Offer code (send this to your friend, or paste your friend's offer here)</label><textarea id="offer-code" placeholder="Offer code appears here"></textarea><label for="answer-code">Answer code (paste your friend's answer here, or send yours back)</label><textarea id="answer-code" placeholder="Answer code appears here"></textarea><div class="challenge-row"><button class="challenge-action" id="copy-offer">Copy offer</button><button class="challenge-action" id="copy-answer">Copy answer</button></div><div class="challenge-status" id="challenge-status">Not connected.</div><p class="fine-print">Challenge scores are compared live as both players play their own round. Keep playing the same hole to compare fairly.</p></section>`;
document.body.appendChild(challengeScreen);
const onlineStatus = document.createElement('div'); onlineStatus.id = 'online-status'; document.body.appendChild(onlineStatus);
const cartHint = document.createElement('div'); cartHint.id = 'cart-hint'; cartHint.textContent = '🛺 Golf cart active · WASD to drive · G to park'; document.body.appendChild(cartHint);
const cashHud = document.getElementById('shop-cash-hud'), cashLabel = document.getElementById('shop-cash'), itemList = document.getElementById('shop-items');
function saveStore() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* game remains playable when storage is disabled */ } }
function refreshShop() {
  cashHud.textContent = store.cash; cashLabel.textContent = `Balance: $${store.cash}`;
  itemList.innerHTML = items.map(item => {
    const owned = store.owned.includes(item.id);
    return `<article class="shop-item"><h3>${item.icon} ${item.name}</h3><div class="shop-effect">${item.effect}</div><p>${item.description}</p><button class="shop-buy" data-item="${item.id}" ${owned || store.cash < item.price ? 'disabled' : ''}>${owned ? 'Purchased' : `Buy · $${item.price}`}</button></article>`;
  }).join('');
  cartButton.classList.toggle('visible', store.owned.includes('cart'));
}
let shopWasPlaying = false;
function openShop() { if (S.mode !== 'play') return; shopWasPlaying = true; S.mode = 'pause'; refreshShop(); shopScreen.classList.add('open'); }
function closeShop() { shopScreen.classList.remove('open'); if (S.mode === 'pause' && shopWasPlaying) { S.mode = 'play'; document.body.classList.add('play'); } }
shopButton.addEventListener('click', openShop);
document.getElementById('shop-close').addEventListener('click', closeShop);
shopScreen.addEventListener('click', e => { if (e.target === shopScreen) closeShop(); });

function applyUpgrade(id) {
  if (id === 'precision') for (const club of CLUBS) club.dp *= .8;
  if (id === 'distance') for (const club of CLUBS) if (!club.putt) { club.v *= 1.08; club.yd = Math.round(club.yd * 1.08); }
  if (id === 'roll') { LIE.tee.roll *= .85; LIE.fairway.roll *= .85; LIE.green.roll *= .85; }
  if (id === 'wind') for (const lie of Object.values(LIE)) { lie.r = Math.min(.95, lie.r * 1.05); lie.e = Math.min(.8, lie.e * 1.05); }
}
itemList.addEventListener('click', e => {
  const button = e.target.closest('button[data-item]'); if (!button) return;
  const item = items.find(row => row.id === button.dataset.item);
  if (!item || store.owned.includes(item.id) || store.cash < item.price) return;
  store.cash -= item.price; store.owned.push(item.id); saveStore(); applyUpgrade(item.id); refreshShop();
});
refreshShop();

// Golf cart toggles the game's run speed while the player is driving.
let cartOn = false;
function setCart(on) {
  if (!store.owned.includes('cart') || cartOn === on) return;
  cartOn = on;
  if (cartOn) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift', bubbles: true }));
  else window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', key: 'Shift', bubbles: true }));
  cartButton.textContent = cartOn ? '🛺 Cart: On [G]' : '🛺 Cart: Off [G]';
  cartHint.classList.toggle('visible', cartOn);
}
cartButton.addEventListener('click', () => setCart(!cartOn));
addEventListener('keydown', e => {
  if (e.code === 'KeyG' && S.mode === 'play' && store.owned.includes('cart') && S.ph === 'ready') { e.preventDefault(); setCart(!cartOn); }
}, true);

// Reward par only, exactly once each time the phase enters "holed".
let wasHoled = false;
function updateParReward() {
  requestAnimationFrame(updateParReward);
  if (S.ph !== 'holed') { wasHoled = false; return; }
  if (wasHoled) return;
  wasHoled = true;
  const result = S.card[S.hi];
  if (!result || result.str + result.pen !== result.par) return;
  store.cash += 150; saveStore(); refreshShop();
  document.getElementById('msg').innerHTML += '<br><small>Par reward: +$150</small>';
}
requestAnimationFrame(updateParReward);

// WebRTC data channel: users exchange SDP offer/answer codes to set up a direct challenge.
let peer = null, channel = null, remote = null, challengeIsPlaying = false;
const statusNode = document.getElementById('challenge-status');
function status(text) { statusNode.textContent = text; }
function setOnline(text, visible = true) { onlineStatus.textContent = text; onlineStatus.classList.toggle('visible', visible); }
function encode(value) { return btoa(unescape(encodeURIComponent(JSON.stringify(value)))); }
function decode(value) { return JSON.parse(decodeURIComponent(escape(atob(value.trim())))); }
function waitIce(pc) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise(resolve => {
    const done = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', done); resolve(); } };
    pc.addEventListener('icegatheringstatechange', done);
    setTimeout(resolve, 12000);
  });
}
function myScore() {
  const completed = S.card.reduce((n, card) => n + (card ? card.str + card.pen : 0), 0);
  return { type: 'score', hole: S.hi + 1, total: completed + S.str + S.pen, strokes: S.str + S.pen, phase: S.ph, x: P.x, z: P.z, ballX: game.B.x, ballZ: game.B.z };
}
function showRemote(data) {
  if (data.type !== 'score') return;
  remote = data;
  const mine = myScore();
  const comparison = mine.total === data.total ? 'Tied' : mine.total < data.total ? 'You are ahead' : 'Friend is ahead';
  setOnline(`Friend connected · Hole ${data.hole} · ${data.strokes} strokes this hole · ${comparison}`);
}
function attachChannel(dc) {
  channel = dc;
  channel.onopen = () => { challengeIsPlaying = true; status('Connected! Start or continue your rounds to compare scores.'); setOnline('Friend connected · challenge live'); };
  channel.onclose = () => { challengeIsPlaying = false; remote = null; setOnline('', false); status('Connection closed.'); };
  channel.onerror = () => status('Connection issue. Try making a new invite code.');
  channel.onmessage = event => { try { showRemote(JSON.parse(event.data)); } catch { /* ignore malformed peer packets */ } };
}
function newPeer() {
  if (!('RTCPeerConnection' in window)) throw new Error('WebRTC is not available in this browser.');
  if (peer) peer.close();
  peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  peer.onconnectionstatechange = () => { if (peer.connectionState === 'failed') status('Could not connect. Check both players are online and exchange fresh codes.'); };
  return peer;
}
challengeButton.addEventListener('click', () => { if (S.mode === 'play') { S.mode = 'pause'; challengeIsPlaying = false; } challengeScreen.classList.add('open'); });
document.getElementById('challenge-close').addEventListener('click', () => { challengeScreen.classList.remove('open'); if (S.mode === 'pause') { S.mode = 'play'; document.body.classList.add('play'); } });
challengeScreen.addEventListener('click', e => { if (e.target === challengeScreen) document.getElementById('challenge-close').click(); });
document.getElementById('make-offer').addEventListener('click', async () => {
  try {
    status('Creating invite…'); const pc = newPeer(); attachChannel(pc.createDataChannel('chill-golf-challenge'));
    await pc.setLocalDescription(await pc.createOffer()); await waitIce(pc);
    document.getElementById('offer-code').value = encode(pc.localDescription); status('Invite ready. Copy the offer code and send it to your friend.');
  } catch (error) { status(error.message || 'Unable to create the invite.'); }
});
document.getElementById('make-answer').addEventListener('click', async () => {
  try {
    const offer = decode(document.getElementById('offer-code').value); if (offer.type !== 'offer') throw new Error('Paste a valid offer code first.');
    status('Joining challenge…'); const pc = newPeer(); pc.ondatachannel = event => attachChannel(event.channel);
    await pc.setRemoteDescription(offer); await pc.setLocalDescription(await pc.createAnswer()); await waitIce(pc);
    document.getElementById('answer-code').value = encode(pc.localDescription); status('Answer ready. Send the answer code back to the player who made the invite.');
  } catch (error) { status(error.message || 'Unable to join.'); }
});
document.getElementById('apply-answer').addEventListener('click', async () => {
  try {
    if (!peer || !peer.localDescription) throw new Error('Create an invite first.');
    const answer = decode(document.getElementById('answer-code').value); if (answer.type !== 'answer') throw new Error('Paste your friend’s answer code.');
    await peer.setRemoteDescription(answer); status('Answer accepted. Connecting…');
  } catch (error) { status(error.message || 'Unable to connect.'); }
});
for (const [id, source] of [['copy-offer', 'offer-code'], ['copy-answer', 'answer-code']]) {
  document.getElementById(id).addEventListener('click', async () => {
    const value = document.getElementById(source).value;
    if (!value) { status('There is no code to copy yet.'); return; }
    try { await navigator.clipboard.writeText(value); status('Code copied to clipboard.'); }
    catch { document.getElementById(source).select(); status('Code selected. Copy it and send it to your friend.'); }
  });
}
let lastPacket = 0;
function updateOnline() {
  requestAnimationFrame(updateOnline);
  if (!channel || channel.readyState !== 'open') return;
  const now = performance.now(); if (now - lastPacket < 350) return; lastPacket = now;
  try { channel.send(JSON.stringify(myScore())); } catch { /* channel may be closing */ }
  if (remote) {
    const mine = myScore();
    const comparison = mine.total === remote.total ? 'Tied' : mine.total < remote.total ? 'You are ahead' : 'Friend is ahead';
    setOnline(`Friend connected · Hole ${remote.hole} · ${remote.strokes} strokes this hole · ${comparison}`);
  }
}
requestAnimationFrame(updateOnline);

let lockedHole = -1;
function updateStance() {
  requestAnimationFrame(updateStance); applyWindUpgrade();
  if (S.mode !== 'play' || S.ph !== 'ready') { locked = false; letWalkAway = false; lockedHole = -1; return; }
  const d = distanceToBall();
  if (letWalkAway && d > 3.6) letWalkAway = false;
  if (!locked && !letWalkAway && !P.moving && d < 2.35) { locked = true; lockedHole = S.hi; }
  if (locked && lockedHole !== S.hi) { locked = false; lockedHole = -1; }
  if (locked) behindBall();
  const help = document.getElementById('aim-help');
  if (help) help.innerHTML = locked
    ? '<b>Stance locked</b> &middot; Aim with <b>Q / E</b> or &larr; / &rarr; &middot; Click / Space to swing &middot; WASD to walk away'
    : 'Walk up to your ball to lock your stance &middot; <b>Q / E</b> aim &middot; <b>WASD</b> to leave the ball';
}
requestAnimationFrame(updateStance);
