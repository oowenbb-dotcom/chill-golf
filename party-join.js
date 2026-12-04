// Simple five-character party codes using PeerJS for signaling and direct browser-to-browser play.
const screen = document.getElementById('challenge-screen');
const openButton = document.getElementById('challenge-open');
const status = document.createElement('p');
const friendStatus = document.getElementById('friend-status');
const { S } = globalThis.__golf;

screen.innerHTML = `<section class="addon-box" id="party-box" role="dialog" aria-modal="true" aria-labelledby="party-title">
  <div class="addon-head"><div><h2 id="party-title">🏆 Play with a friend</h2><div>Make a short code or enter your friend's code.</div></div><button class="addon-close" id="party-close">Close</button></div>
  <p class="fine">Both players need the game open and an internet connection. Codes are five letters or numbers; no account needed.</p>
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
let PeerClassPromise;
let peer = null;
let connection = null;
let remoteScore = null;
let lastSent = 0;

const style = document.createElement('style');
style.textContent = `
#party-box input{width:100%;padding:12px;border:1px solid #aeb9a8;border-radius:8px;font:700 24px ui-monospace,monospace;letter-spacing:.22em;text-align:center;text-transform:uppercase}
#party-status,#party-friend-status{padding:9px;border-radius:9px;background:#edf3e6;min-height:38px}
#party-friend-status:empty{display:none}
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
function showFriendScore(data) {
  if (!data) return;
  const mine = myScore();
  const lead = mine.total === data.total ? 'Tied' : mine.total < data.total ? 'You are ahead' : 'Friend is ahead';
  friendNode.textContent = `Friend connected · Hole ${data.hole} · ${data.strokes} strokes this hole · ${lead}`;
  friendStatus.textContent = friendNode.textContent;
  friendStatus.classList.add('visible');
}
function wireConnection(conn) {
  connection = conn;
  conn.on('open', () => setStatus('Connected! You and your friend are in the same party.'));
  conn.on('data', data => {
    if (data?.type === 'score') { remoteScore = data; showFriendScore(data); }
  });
  conn.on('close', () => {
    connection = null;
    remoteScore = null;
    friendNode.textContent = '';
    friendStatus.classList.remove('visible');
    setStatus('The party connection closed. Make a new code to play again.');
  });
  conn.on('error', () => setStatus('Could not connect. Check the code and internet connection, then try again.'));
}
async function createPeer(id) {
  const Peer = await loadPeerJS();
  if (peer) peer.destroy();
  peer = new Peer(id, { debug: 0 });
  peer.on('connection', wireConnection);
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
function makeCode() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  return [...bytes].map(value => alphabet[value % alphabet.length]).join('');
}

openButton.addEventListener('click', () => {
  if (globalThis.__golf.S.mode === 'play') { globalThis.__golf.S.mode = 'pause'; }
  screen.classList.add('open');
});
document.getElementById('party-close').addEventListener('click', () => {
  screen.classList.remove('open');
  if (S.mode === 'pause') { S.mode = 'play'; document.body.classList.add('play'); }
});
screen.addEventListener('click', event => {
  if (event.target === screen) {
    screen.classList.remove('open');
    if (S.mode === 'pause') { S.mode = 'play'; document.body.classList.add('play'); }
  }
});
document.getElementById('make-party-code').addEventListener('click', async () => {
  try {
    setStatus('Making your party code…');
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = makeCode();
      try {
        await createPeer(code);
        codeInput.value = code;
        setStatus('Your code is ready! Share these five characters with your friend. Keep this page open.');
        return;
      } catch (error) {
        if (error.type !== 'unavailable-id') throw error;
      }
    }
    setStatus('Could not reserve a code right now. Please try Make code again.');
  } catch (error) { setStatus(error.message || 'Could not make a party code.'); }
});
document.getElementById('join-party').addEventListener('click', async () => {
  const code = codeInput.value.trim().toUpperCase();
  if (!/^[A-Z0-9]{5}$/.test(code)) { setStatus('Enter all five letters or numbers from your friend.'); return; }
  try {
    setStatus('Joining party…');
    const joiningPeer = await createPeer();
    const conn = joiningPeer.connect(code, { reliable: true });
    wireConnection(conn);
    setStatus('Connecting to your friend…');
  } catch (error) { setStatus(error.message || 'Could not join that party.'); }
});
codeInput.addEventListener('input', () => {
  const start = codeInput.selectionStart;
  codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  codeInput.setSelectionRange(start, start);
});
function sendScore() {
  requestAnimationFrame(sendScore);
  if (!connection?.open || performance.now() - lastSent < 500) return;
  lastSent = performance.now();
  try { connection.send({ type: 'score', ...myScore() }); } catch { /* the peer may be disconnecting */ }
  if (remoteScore) showFriendScore(remoteScore);
}
requestAnimationFrame(sendScore);
