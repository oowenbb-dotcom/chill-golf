// Chill Golf add-ons: shop, cart, tree-removal upgrade, score rewards, and online challenges.
import './game.js';
import { CLUBS, LIE } from './physics.js';

const game = globalThis.__golf;
if (!game) throw new Error('Chill Golf did not initialize');
const { S, P, E } = game;

// The previous fairway-tree overlay placed obstacles in playable lanes. Do not generate any;
// the base game's remaining trees are restricted to rough.
const oldOverlay = document.getElementById('trees-overlay');
if (oldOverlay) oldOverlay.remove();

const STORE_KEY = 'chill-golf-pro-shop-v1';
function loadStore() {
  try {
    const value = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (!value || typeof value !== 'object') return { cash: 600, owned: [] };
    return { cash: Math.max(0, Number(value.cash) || 0), owned: Array.isArray(value.owned) ? value.owned : [] };
  } catch { return { cash: 600, owned: [] }; }
}
const store = loadStore();
const items = [
  { id: 'precision', name: 'Precision Clubface', price: 250, icon: '🎯', effect: 'Shot spread −20%', description: 'Tighter shot dispersion with every club.' },
  { id: 'distance', name: 'Long-Drive Shafts', price: 400, icon: '🚀', effect: 'Club distance +8%', description: 'More launch speed from every non-putter club.' },
  { id: 'roll', name: 'Tour-Grip Golf Ball', price: 300, icon: '⛳', effect: 'Roll friction −15%', description: 'A smoother roll on fairways and greens.' },
  { id: 'wind', name: 'Aerodynamic Ball', price: 350, icon: '💨', effect: 'Wind effect −30%', description: 'Cuts wind influence and improves bounce.' },
  { id: 'cart', name: 'Golf Cart', price: 800, icon: '🛺', effect: 'Faster travel · toggle with G', description: 'Drive around the course at run speed.' },
  { id: 'tree-remover', name: 'Tree Removal Crew', price: 1000, icon: '🌳', effect: 'Removes course trees and collisions', description: 'Clears the trees from this course for unobstructed play.' },
];

// Apply permanent physics upgrades once at startup.
if (store.owned.includes('precision')) for (const club of CLUBS) club.dp *= .8;
if (store.owned.includes('distance')) for (const club of CLUBS) if (!club.putt) { club.v *= 1.08; club.yd = Math.round(club.yd * 1.08); }
if (store.owned.includes('roll')) { LIE.tee.roll *= .85; LIE.fairway.roll *= .85; LIE.green.roll *= .85; }
if (store.owned.includes('wind')) for (const lie of Object.values(LIE)) { lie.r = Math.min(.95, lie.r * 1.05); lie.e = Math.min(.8, lie.e * 1.05); }
function removeTrees() {
  for (const tree of globalThis.__courseTreeGroups || []) tree.parent?.remove(tree);
  globalThis.__courseTreeGroups = [];
  E.trees.length = 0;
}
if (store.owned.includes('tree-remover')) removeTrees();

const style = document.createElement('style');
style.textContent = `
#addon-buttons{position:absolute;right:16px;bottom:62px;display:flex;flex-direction:column;gap:7px;align-items:flex-end;pointer-events:auto}#addon-buttons button{border:1px solid #ffffff75;border-radius:11px;padding:8px 12px;background:#fffaf0e8;color:#20352c;box-shadow:0 6px 20px #102d2135;font:inherit;cursor:pointer}#addon-buttons button:hover{background:#fff}
.addon-screen{position:fixed;inset:0;z-index:20;display:none;place-items:center;padding:16px;background:#102d21b8;backdrop-filter:blur(5px);font:15px/1.45 system-ui,sans-serif;color:#20352c}.addon-screen.open{display:grid}.addon-box{width:min(740px,96vw);max-height:92vh;overflow:auto;background:#fffaf0;border-radius:20px;padding:22px;box-shadow:0 20px 70px #0006}.addon-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.addon-head h2{margin:0 0 4px}.addon-close,.addon-action{border:0;border-radius:9px;padding:8px 12px;background:#376c47;color:white;font:inherit;cursor:pointer}.addon-close:disabled,.addon-action:disabled{opacity:.55;cursor:default}
#shop-balance{font-weight:bold;color:#795819}#shop-items{display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:11px;margin-top:16px}.shop-item{padding:13px;border:1px solid #315c3b2b;border-radius:13px;background:white}.shop-item h3{margin:0 0 5px;font-size:16px}.shop-item p{margin:6px 0 10px;font-size:13px}.shop-effect{font-size:12px;font-weight:bold;color:#376c47}.shop-buy{border:0;border-radius:8px;padding:8px 11px;background:#376c47;color:white;font:inherit;cursor:pointer}.shop-buy:disabled{background:#829084;cursor:default}
#challenge-box textarea{width:100%;min-height:75px;margin:6px 0 10px;padding:9px;border:1px solid #aeb9a8;border-radius:8px;font:12px ui-monospace,monospace;resize:vertical}#challenge-box label{display:block;font-weight:bold;margin-top:10px}.addon-row{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.fine{font-size:12px;color:#526455}#challenge-status{padding:9px;border-radius:9px;background:#edf3e6;min-height:38px}#friend-status{position:fixed;top:118px;left:50%;transform:translateX(-50%);z-index:5;display:none;padding:8px 12px;border-radius:10px;background:#fffaf0e8;box-shadow:0 4px 14px #0002;font:13px system-ui,sans-serif;pointer-events:none}#friend-status.visible{display:block}
#cart-hint{position:fixed;left:16px;bottom:64px;z-index:4;display:none;padding:7px 10px;border-radius:10px;background:#fffaf0e8;font:13px system-ui,sans-serif;pointer-events:none}#cart-hint.visible{display:block}
`;
document.head.appendChild(style);
const buttons = document.createElement('div'); buttons.id = 'addon-buttons';
buttons.innerHTML = '<button id="shop-open">⛳ Pro Shop · $<span id="shop-cash-hud"></span></button><button id="cart-toggle">🛺 Cart: Off [G]</button><button id="challenge-open">🏆 Challenge a friend</button>';
document.getElementById('hud').appendChild(buttons);
const shop = document.createElement('div'); shop.className = 'addon-screen'; shop.id = 'shop-screen';
shop.innerHTML = `<section class="addon-box" role="dialog" aria-modal="true"><div class="addon-head"><div><h2>⛳ Pro Shop</h2><div>Spend your par rewards on course upgrades.</div></div><div><div id="shop-balance"></div><button class="addon-close" id="shop-close">Close</button></div></div><div id="shop-items"></div><p class="fine">Earn $150 when you finish a hole at par. Purchases are saved on this device.</p></section>`;
document.body.appendChild(shop);
const challenge = document.createElement('div'); challenge.className = 'addon-screen'; challenge.id = 'challenge-screen';
challenge.innerHTML = `<section class="addon-box" id="challenge-box" role="dialog" aria-modal="true"><div class="addon-head"><div><h2>🏆 Challenge a friend online</h2><div>Connect browsers directly with an invite code.</div></div><button class="addon-close" id="challenge-close">Close</button></div><p class="fine">Both players need this game open. One player creates an offer and sends it to the other. The second player pastes the offer, creates an answer, and sends it back. The first player pastes that answer to connect. WebRTC connects players peer-to-peer; no game server or account is required. Internet access is needed for connection setup.</p><div class="addon-row"><button class="addon-action" id="make-offer">Create invite</button><button class="addon-action" id="make-answer">Join invite</button><button class="addon-action" id="apply-answer">Connect answer</button></div><label for="offer-code">Offer code (send yours, or paste your friend's)</label><textarea id="offer-code" placeholder="Offer code"></textarea><label for="answer-code">Answer code (send yours back, or paste your friend's)</label><textarea id="answer-code" placeholder="Answer code"></textarea><div class="addon-row"><button class="addon-action" id="copy-offer">Copy offer</button><button class="addon-action" id="copy-answer">Copy answer</button></div><div id="challenge-status">Not connected.</div><p class="fine">Play the same hole and compare live stroke totals. Each player controls their own round.</p></section>`;
document.body.appendChild(challenge);
const friendStatus = document.createElement('div'); friendStatus.id = 'friend-status'; document.body.appendChild(friendStatus);
const cartHint = document.createElement('div'); cartHint.id = 'cart-hint'; cartHint.textContent = '🛺 Cart active · WASD to drive · G to park'; document.body.appendChild(cartHint);
const cashHud = document.getElementById('shop-cash-hud'), balance = document.getElementById('shop-balance'), itemGrid = document.getElementById('shop-items');
function saveStore() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* storage is optional */ } }
function renderShop() {
  cashHud.textContent = store.cash; balance.textContent = `Balance: $${store.cash}`;
  itemGrid.innerHTML = items.map(item => {
    const owned = store.owned.includes(item.id);
    return `<article class="shop-item"><h3>${item.icon} ${item.name}</h3><div class="shop-effect">${item.effect}</div><p>${item.description}</p><button class="shop-buy" data-item="${item.id}" ${owned || store.cash < item.price ? 'disabled' : ''}>${owned ? 'Purchased' : `Buy · $${item.price}`}</button></article>`;
  }).join('');
  document.getElementById('cart-toggle').style.display = store.owned.includes('cart') ? 'block' : 'none';
}
let pausedForShop = false;
function openShop() { if (S.mode !== 'play') return; pausedForShop = true; S.mode = 'pause'; renderShop(); shop.classList.add('open'); }
function closeShop() { shop.classList.remove('open'); if (pausedForShop && S.mode === 'pause') { S.mode = 'play'; document.body.classList.add('play'); } pausedForShop = false; }
document.getElementById('shop-open').addEventListener('click', openShop);
document.getElementById('shop-close').addEventListener('click', closeShop);
shop.addEventListener('click', e => { if (e.target === shop) closeShop(); });
function applyUpgrade(id) {
  if (id === 'precision') for (const club of CLUBS) club.dp *= .8;
  if (id === 'distance') for (const club of CLUBS) if (!club.putt) { club.v *= 1.08; club.yd = Math.round(club.yd * 1.08); }
  if (id === 'roll') { LIE.tee.roll *= .85; LIE.fairway.roll *= .85; LIE.green.roll *= .85; }
  if (id === 'wind') for (const lie of Object.values(LIE)) { lie.r = Math.min(.95, lie.r * 1.05); lie.e = Math.min(.8, lie.e * 1.05); }
  if (id === 'tree-remover') removeTrees();
}
itemGrid.addEventListener('click', e => {
  const button = e.target.closest('[data-item]'); if (!button) return;
  const item = items.find(row => row.id === button.dataset.item);
  if (!item || store.owned.includes(item.id) || store.cash < item.price) return;
  store.cash -= item.price; store.owned.push(item.id); saveStore(); applyUpgrade(item.id); renderShop();
});
renderShop();

// Drive at the game's existing run speed while the cart is toggled on.
let cartOn = false;
function setCart(on) {
  if (!store.owned.includes('cart') || cartOn === on) return;
  cartOn = on;
  window.dispatchEvent(new KeyboardEvent(cartOn ? 'keydown' : 'keyup', { code: 'ShiftLeft', key: 'Shift', bubbles: true }));
  document.getElementById('cart-toggle').textContent = cartOn ? '🛺 Cart: On [G]' : '🛺 Cart: Off [G]';
  cartHint.classList.toggle('visible', cartOn);
}
document.getElementById('cart-toggle').addEventListener('click', () => setCart(!cartOn));
addEventListener('keydown', e => { if (e.code === 'KeyG' && S.mode === 'play' && S.ph === 'ready') { e.preventDefault(); setCart(!cartOn); } }, true);
addEventListener('blur', () => { if (cartOn) setCart(false); });

// Pay par reward exactly once per completed hole.
let observedHole = -1;
function rewardOnPar() {
  requestAnimationFrame(rewardOnPar);
  if (S.ph !== 'holed' || S.hi === observedHole) return;
  observedHole = S.hi;
  const card = S.card[S.hi];
  if (!card || card.str + card.pen !== card.par) return;
  store.cash += 150; saveStore(); renderShop();
  document.getElementById('msg').innerHTML += '<br><small>Par reward: +$150</small>';
}
requestAnimationFrame(rewardOnPar);

// Signaling is manual copy/paste; gameplay data then travels over a direct WebRTC data channel.
let peer = null, channel = null, remote = null;
const statusNode = document.getElementById('challenge-status');
const setChallengeStatus = text => { statusNode.textContent = text; };
function encode(value) { return btoa(unescape(encodeURIComponent(JSON.stringify(value)))); }
function decode(value) { return JSON.parse(decodeURIComponent(escape(atob(value.trim())))); }
async function waitIce(pc) {
  if (pc.iceGatheringState === 'complete') return;
  await new Promise(resolve => {
    const done = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', done); resolve(); } };
    pc.addEventListener('icegatheringstatechange', done); setTimeout(resolve, 12000);
  });
}
function myScore() {
  const complete = S.card.reduce((n, c) => n + (c ? c.str + c.pen : 0), 0);
  return { type: 'score', hole: S.hi + 1, total: complete + S.str + S.pen, strokes: S.str + S.pen };
}
function updateFriend(data) {
  if (!data || data.type !== 'score') return;
  remote = data;
  const mine = myScore();
  const lead = mine.total === data.total ? 'Tied' : mine.total < data.total ? 'You are ahead' : 'Friend is ahead';
  friendStatus.textContent = `Friend connected · Hole ${data.hole} · ${data.strokes} strokes this hole · ${lead}`;
  friendStatus.classList.add('visible');
}
function attachDataChannel(dc) {
  channel = dc;
  channel.onopen = () => { setChallengeStatus('Connected! Start playing to compare stroke totals.'); friendStatus.textContent = 'Friend connected · challenge live'; friendStatus.classList.add('visible'); };
  channel.onclose = () => { remote = null; friendStatus.classList.remove('visible'); setChallengeStatus('Connection closed.'); };
  channel.onerror = () => setChallengeStatus('Connection issue. Try making a fresh invite.');
  channel.onmessage = event => { try { updateFriend(JSON.parse(event.data)); } catch { /* ignore invalid messages */ } };
}
function createPeer() {
  if (!window.RTCPeerConnection) throw new Error('WebRTC is not available in this browser.');
  if (peer) peer.close();
  peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  peer.onconnectionstatechange = () => { if (peer.connectionState === 'failed') setChallengeStatus('Connection failed. Make fresh codes and check internet access.'); };
  return peer;
}
let pausedForChallenge = false;
document.getElementById('challenge-open').addEventListener('click', () => {
  if (S.mode === 'play') { pausedForChallenge = true; S.mode = 'pause'; }
  challenge.classList.add('open');
});
function closeChallenge() {
  challenge.classList.remove('open');
  if (pausedForChallenge && S.mode === 'pause') { S.mode = 'play'; document.body.classList.add('play'); }
  pausedForChallenge = false;
}
document.getElementById('challenge-close').addEventListener('click', closeChallenge);
challenge.addEventListener('click', e => { if (e.target === challenge) closeChallenge(); });
document.getElementById('make-offer').addEventListener('click', async () => {
  try {
    setChallengeStatus('Creating invite…'); const pc = createPeer(); attachDataChannel(pc.createDataChannel('golf-challenge'));
    await pc.setLocalDescription(await pc.createOffer()); await waitIce(pc);
    document.getElementById('offer-code').value = encode(pc.localDescription); setChallengeStatus('Offer ready. Copy it and send it to your friend.');
  } catch (error) { setChallengeStatus(error.message || 'Could not create offer.'); }
});
document.getElementById('make-answer').addEventListener('click', async () => {
  try {
    const offer = decode(document.getElementById('offer-code').value); if (offer.type !== 'offer') throw new Error('Paste a valid offer first.');
    setChallengeStatus('Preparing answer…'); const pc = createPeer(); pc.ondatachannel = event => attachDataChannel(event.channel);
    await pc.setRemoteDescription(offer); await pc.setLocalDescription(await pc.createAnswer()); await waitIce(pc);
    document.getElementById('answer-code').value = encode(pc.localDescription); setChallengeStatus('Answer ready. Send it back to the player who created the offer.');
  } catch (error) { setChallengeStatus(error.message || 'Could not join invite.'); }
});
document.getElementById('apply-answer').addEventListener('click', async () => {
  try {
    if (!peer?.localDescription) throw new Error('Create an invite first.');
    const answer = decode(document.getElementById('answer-code').value); if (answer.type !== 'answer') throw new Error('Paste a valid answer first.');
    await peer.setRemoteDescription(answer); setChallengeStatus('Answer accepted. Connecting…');
  } catch (error) { setChallengeStatus(error.message || 'Could not connect.'); }
});
for (const [buttonId, inputId] of [['copy-offer', 'offer-code'], ['copy-answer', 'answer-code']]) {
  document.getElementById(buttonId).addEventListener('click', async () => {
    const field = document.getElementById(inputId); if (!field.value) { setChallengeStatus('There is no code to copy yet.'); return; }
    try { await navigator.clipboard.writeText(field.value); setChallengeStatus('Code copied. Send it to your friend.'); }
    catch { field.select(); setChallengeStatus('Code selected. Copy it and send it to your friend.'); }
  });
}
let lastSent = 0;
function sendScore() {
  requestAnimationFrame(sendScore);
  if (!channel || channel.readyState !== 'open' || performance.now() - lastSent < 500) return;
  lastSent = performance.now();
  try { channel.send(JSON.stringify(myScore())); } catch { /* channel is closing */ }
  if (remote) updateFriend(remote);
}
requestAnimationFrame(sendScore);

