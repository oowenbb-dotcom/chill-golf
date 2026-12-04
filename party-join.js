// Five-character party codes, live scorecards and realtime golfer/ball sharing via PeerJS.
const screen = document.getElementById('challenge-screen');
const openButton = document.getElementById('challenge-open');
const friendStatus = document.getElementById('friend-status');
const { S, P } = globalThis.__golf;

screen.innerHTML = `<section class="addon-box" id="party-box" role="dialog" aria-modal="true" aria-labelledby="party-title">
  <div class="addon-head"><div><h2 id="party-title">🏆 Play with a friend</h2><div>See each other walk, swing and play in real time.</div></div><button class="addon-close" id="party-close">Close</button></div>
  <p class="fine">Both players need the game open and an internet connection. Make a code and share it, or enter your friend's code. No account needed.</p>
  <div class="addon-row"><button class="addon-action" id="make-party-code">Make code</button></div>
  <label for="party-code">Party code</label>
  <input id="party-code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" placeholder="ABCDE" aria-label="Five-character party code">
  <div class="addon-row"><button class="addon-action" id="join-party">Join party</button></div>
  <p id="party-status" role="status" aria-live="polite">Make a code and share it with your friend, or enter their code to join.</p>
  <p id="party-friend-status" aria-live="polite"></p>
</section>`;

const codeInput = document.getElementById('party-code');
const statusNode = document.getElementById('party-status');
const friendNode = document.getElementById('party-friend-status');
const setStatus = message => { statusNode.textContent = message; };
let PeerClassPromise, peer = null, connection = null, remoteScore = null, lastSent = 0;
const style = document.createElement('style');
style.textContent = `
#party-box input{width:100%;padding:12px;border:1px solid #aeb9a8;border-radius:8px;font:700 24px ui-monospace,monospace;letter-spacing:.22em;text-align:center;text-transform:uppercase}
#party-status,#party-friend-status{padding:9px;border-radius:9px;background:#edf3e6;min-height:38px}
#party-friend-status:empty{display:none}
#friend-status.visible{border:1px solid #c8e1c4}
`;
document.head.appendChild(style);
function loadPeerJS() {
  if (!PeerClassPromise) PeerClassPromise = new Promise((resolve, reject) => {
    if (window.Peer) { resolve(window.Peer); return; }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js';
    script.onload = () => window.Peer ? resolve(window.Peer) : reject(new Error('Could not load the connection service.'));
    script.onerror = () => reject(new Error('Could not load the connection service. Check your internet connection.'));
    document.head.appendChild(script);
  });
  return PeerClassPromise;
}
function myScore() {
  const completed = S.card.reduce((total, hole) => total + (hole ? hole.str + hole.pen : 0), 0);
  return { hole: S.hi + 1, total: completed + S.str + S.pen, strokes: S.str + S.pen };
}
function mySnapshot() {
  const ball = globalThis.__golf.B;
  return {
    type: 'state', x: P.x, z: P.z, face: P.face, moving: !!P.moving,
    ballX: ball.x, ballY: ball.y, ballZ: ball.z, ballVx: ball.vx || 0, ballVz: ball.vz || 0,
    phase: S.ph, swing: S.ph === 'meter' ? S.fill : S.ph === 'swing' ? 1 : 0,
    cart: /Cart: On/.test(document.getElementById('cart-toggle')?.textContent || ''), ...myScore()
  };
}
function validSnapshot(data) {
  return data && data.type === 'state' &&
    [data.x, data.z, data.face, data.ballX, data.ballY, data.ballZ, data.ballVx, data.ballVz].every(Number.isFinite) &&
    Math.abs(data.x) < 1000 && Math.abs(data.z) < 1000 && Math.abs(data.ballX) < 1000 && Math.abs(data.ballZ) < 1000 &&
    Number.isInteger(data.hole) && data.hole >= 1 && data.hole <= 18;
}
function showFriend(data) {
  const mine = myScore();
  const lead = mine.total === data.total ? 'Tied' : mine.total < data.total ? 'You are ahead' : 'Friend is ahead';
  const text = `Friend connected · Hole ${data.hole} · ${data.strokes} strokes this hole · ${lead}`;
  friendNode.textContent = text; friendStatus.textContent = `👤 ${text}`; friendStatus.classList.add('visible');
}
function wireConnection(conn) {
  connection = conn;
  conn.on('open', () => { setStatus('Connected! You can see your friend on the course.'); friendStatus.textContent = '👤 Friend connected · loading player…'; friendStatus.classList.add('visible'); });
  conn.on('data', data => {
    if (!validSnapshot(data)) return;
    remoteScore = data;
    globalThis.__golfVisuals?.applyOpponent(data);
    showFriend(data);
  });
  conn.on('close', () => {
    connection = null; remoteScore = null; friendNode.textContent = ''; friendStatus.classList.remove('visible');
    setStatus('The party connection closed. Make a new code to play again.');
  });
  conn.on('error', () => setStatus('Could not connect. Check the code and internet connection, then try again.'));
}
async function createPeer(id) {
  const Peer = await loadPeerJS();
  if (peer) peer.destroy();
  peer = new Peer(id, { debug: 0 }); peer.on('connection', wireConnection);
  peer.on('error', error => {
    if (error.type === 'unavailable-id') setStatus('That code was just taken. Choose Make code to try another.');
    else if (error.type === 'peer-unavailable') setStatus('Party code not found. Check it and try again.');
    else setStatus('Connection issue. Check your internet and try again.');
  });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Connection service timed out. Please try again.')), 15000);
    peer.once('open', () => { clearTimeout(timer); resolve(peer); });
    peer.once('error', error => { clearTimeout(timer); reject(error); });
  });
}
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode() { const bytes = new Uint8Array(5); crypto.getRandomValues(bytes); return [...bytes].map(value => alphabet[value % alphabet.length]).join(''); }
openButton.addEventListener('click', () => {
  if (S.mode === 'play') S.mode = 'pause';
  screen.classList.add('open');
});
function closeScreen() {
  screen.classList.remove('open');
  if (S.mode === 'pause') { S.mode = 'play'; document.body.classList.add('play'); }
}
document.getElementById('party-close').addEventListener('click', closeScreen);
screen.addEventListener('click', event => { if (event.target === screen) closeScreen(); });
document.getElementById('make-party-code').addEventListener('click', async () => {
  try {
    setStatus('Making your party code…');
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = makeCode();
      try { await createPeer(code); codeInput.value = code; setStatus('Your code is ready! Share these five characters and keep this page open.'); return; }
      catch (error) { if (error.type !== 'unavailable-id') throw error; }
    }
    setStatus('Could not reserve a code right now. Please try Make code again.');
  } catch (error) { setStatus(error.message || 'Could not make a party code.'); }
});
document.getElementById('join-party').addEventListener('click', async () => {
  const code = codeInput.value.trim().toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code)) { setStatus('Enter all five letters or numbers from your friend.'); return; }
  try { setStatus('Joining party…'); const joiningPeer = await createPeer(); wireConnection(joiningPeer.connect(code, { reliable: true })); setStatus('Connecting to your friend…'); }
  catch (error) { setStatus(error.message || 'Could not join that party.'); }
});
codeInput.addEventListener('input', () => {
  const start = codeInput.selectionStart;
  codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  codeInput.setSelectionRange(start, start);
});
function sendState() {
  requestAnimationFrame(sendState);
  if (!connection?.open || performance.now() - lastSent < 80) return;
  lastSent = performance.now();
  try { connection.send(mySnapshot()); } catch { /* the peer may be disconnecting */ }
  if (remoteScore) showFriend(remoteScore);
}
requestAnimationFrame(sendState);
