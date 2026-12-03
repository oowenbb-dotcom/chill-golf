// Run with:  node test.mjs      (Node 18+). Tests physics.js only — no browser needed.
import { HOLES, CLUBS, YD, height, lie, newBall, launch, simulate, FLAT, putPf, LIE } from './physics.js';
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const env = (hi, wind = [0, 0], pin = null) => ({ h: height, lie: (x, z) => lie(x, z, hi), wind, trees: [], pin });
const shot = (c, pf, yaw, L, E, x = 0, z = 0) => { const b = newBall(x, z, E.h); return simulate(launch(b, c, pf, yaw, L), E); };
const dist = b => Math.hypot(b.x, b.z) * YD;

// 1. Club distances match their listed yardage on a flat, calm fairway
for (const c of CLUBS.filter(c => !c.putt)) { const d = dist(shot(c, 1, 0, 'fairway', FLAT)); ok(Math.abs(d - c.yd) < 2, `${c.n}: ${d.toFixed(1)} yd (listed ${c.yd})`); }
// 2. Clubs are ordered by distance; power is roughly linear
ok(CLUBS.slice(0, 7).every((c, i, a) => !i || a[i - 1].yd > c.yd), 'clubs ordered longest to shortest');
const half = dist(shot(CLUBS[3], .5, 0, 'fairway', FLAT)); ok(half > 50 && half < 110, `7 Iron at 50% power: ${half.toFixed(0)} yd (full 155)`);
// 3. Lies: rough and bunker cost distance; sand wedge copes better than a 7 iron in sand
const d7 = L => dist(shot(CLUBS[3], 1, 0, L, FLAT));
ok(d7('rough') < d7('fairway') && d7('sand') < d7('rough'), `7 Iron fairway ${d7('fairway').toFixed(0)} > rough ${d7('rough').toFixed(0)} > bunker ${d7('sand').toFixed(0)} yd`);
const sw = dist(shot(CLUBS[6], 1, 0, 'sand', FLAT)) / CLUBS[6].yd, i7 = d7('sand') / CLUBS[3].yd;
ok(sw > i7, `bunker: Sand Wedge keeps ${(sw * 100).toFixed(0)}% of its distance vs 7 Iron ${(i7 * 100).toFixed(0)}%`);
// 4. Wind: headwind shortens, tailwind lengthens, crosswind pushes sideways
const w = v => shot(CLUBS[0], 1, 0, 'fairway', { ...FLAT, wind: v });
ok(dist(w([0, 8])) < dist(w([0, 0])) && dist(w([0, -8])) > dist(w([0, 0])), `driver: headwind ${dist(w([0, 8])).toFixed(0)} < calm ${dist(w([0, 0])).toFixed(0)} < tailwind ${dist(w([0, -8])).toFixed(0)} yd`);
ok(w([8, 0]).x > 3, `8 m/s crosswind drifts driver ${w([8, 0]).x.toFixed(1)} m`);
// 5. Red zone: overpowering (pf 1.2) flies farther than full power
ok(dist(shot(CLUBS[0], 1.2, 0, 'fairway', FLAT)) > dist(shot(CLUBS[0], 1, 0, 'fairway', FLAT)) * 1.05, 'red-zone power flies farther (accuracy penalty is applied in game.js)');
// 6. Course layout: tees, greens, bunkers, water sit on the right lies
HOLES.forEach((H, i) => {
  ok(lie(...H.tee, i) === 'tee' && lie(...H.pin, i) === 'green', `hole ${i + 1}: tee and pin lies`);
  ok(H.sand.every(s => lie(s[0], s[1], i) === 'sand') && H.water.every(s => lie(s[0], s[1], i) === 'water'), `hole ${i + 1}: bunkers and water detected`);
});
// 7. Hazards: a driver on the par 3 leaves the playable area; some club from the tee finds the pond
const E2 = env(1); const clubs2 = CLUBS.slice(0, 7).map(c => shot(c, 1, 0, 'tee', E2, 200, 0).end);
ok(clubs2[0] === 'oob', `par 3 driver ends '${clubs2[0]}' (out of bounds)`); ok(clubs2.includes('water'), `a club from the par 3 tee finds water: ${clubs2.join(',')}`);
// 8. Putting: slope bends the putt, and a correctly aimed putt can drop
const E1 = env(0), pin = HOLES[0].pin, pf = putPf(10.35);
const putt = (yaw, E = E1) => shot(CLUBS[7], pf, yaw, 'green', E, pin[0], pin[1] + 10);
const p = putt(0, { ...E1, pin: null }); ok(Math.abs(p.x - pin[0]) > .15, `10 m putt aimed dead straight breaks ${Math.abs(p.x - pin[0]).toFixed(2)} m (slope works)`);
// the pin is slightly uphill from here, so the flat-green power falls short: scan power (x1.0-1.4) and aim
let holed = null;
for (const m of [1, 1.1, 1.2, 1.3, 1.4]) for (let a = -12; a <= 12 && !holed; a += .05) {
  const b = shot(CLUBS[7], Math.min(1, pf * m), a * Math.PI / 180, 'green', { ...E1, pin }, pin[0], pin[1] + 10); if (b.end === 'holed') holed = [a, m];
}
ok(holed !== null, `a 10 m putt can be holed (aim ${holed?.[0].toFixed(2)} deg, power x${holed?.[1]} of flat-green power)`);
ok(putt(0, { ...E1, pin: null }).end === 'rest', 'putt comes to rest');
// 9. Determinism
ok(dist(shot(CLUBS[2], .8, .1, 'fairway', env(0, [2, 1]))) === dist(shot(CLUBS[2], .8, .1, 'fairway', env(0, [2, 1]))), 'same inputs give identical results');
console.log(fail ? `\n${fail} FAILED` : '\nAll physics tests passed'); process.exit(fail ? 1 : 0);
