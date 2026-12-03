# Sunny Meadows Golf — Stage 1 prototype

A chill, low-poly 3D golf game for desktop browsers. **This is the Stage 1 prototype from the plan, not the full game** — see "Not built yet".

**Engine:** [Three.js](https://threejs.org) r160 (WebGL, MIT). It is a small, static, no-build library, so the game is plain ES modules that GitHub Pages can serve as-is. All art is generated in code (no image/audio/model files), so there are no asset licences to track.

## What is in this build
- 3 holes (par 4, 3, 5) on one course with tees, fairway, rough, greens, flags, cups, bunkers, water, trees, out-of-bounds line.
- Animated 3D golfer, free-roam walking (WASD, Shift to run), first/third-person camera switch (C) that keeps position, aim, club and shot state.
- Clubs: Driver, 3 Wood, 5/7/9 Iron, Pitching Wedge, Sand Wedge, Putter, with listed distances (calibrated in code to match on calm flat ground).
- Two-click power meter with a marked red zone (last 10%): up to +20% distance and up to ±9° miss. Full club distance is the white tick at 90%.
- Wind (speed and direction, shown in the HUD), slopes that affect bounce and roll, backspin by club, lies: tee/fairway (normal), rough (−15% power, less accurate), bunker (−30% power, sand wedge −12%, less accurate).
- Water: +1 stroke, dry drop near where the ball entered. Out of bounds: +1 stroke, replay from previous spot.
- Putting mode on the green: putter, closer camera, slower meter, slope readout and a dotted break line (path of a putt that would just reach the hole on flat ground; blue meter marker = that power).
- North-up minimap with tee, pin, hazards, golfer and ball (collapse with M). Other-player markers: **multiplayer only, not in this build**.
- Scoring vs par (hole in one … triple bogey), per-hole penalty tracking, scorecard/results screen, pause menu, difficulty (Easy/Normal/Pro scale wind and shot dispersion), sensitivity and graphics settings.

## Controls
WASD walk · hold right mouse to look · C camera · Q/E or ←/→ aim · F face pin · ↑/↓ or wheel club · click/Space start meter, again to set power · R return to ball · M minimap · Esc pause.

## Run locally
ES modules need a web server (not `file://`):
```
cd golf
python3 -m http.server 8000      # then open http://localhost:8000
```
The default `index.html` loads Three.js from a pinned jsDelivr URL, so you need internet the first time.

### Vendoring Three.js (recommended for publishing; no CDN dependency)
```
mkdir vendor
curl -L https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js -o vendor/three.module.js
```
then change the import map in `index.html` to `"three": "./vendor/three.module.js"` and commit `vendor/`.

## Test
```
node test.mjs     # physics: club distances, lies, wind, hazards, slope, holing (Node 18+)
node smoke.mjs    # game logic driven with a STUBBED Three.js and fake DOM (menus, meter, shots, hazards, putting, scorecard)
```
What I ran: both pass. **Not tested:** actual rendering, WebGL, real mouse/keyboard feel, browser compatibility, performance on real devices. Please play it in a browser and treat visuals/controls as unverified.

## Publish on GitHub Pages
1. Create a repository and push the contents of this folder (`index.html`, `game.js`, `physics.js`, optional `vendor/`) to the `main` branch root.
2. Repository **Settings → Pages → Build and deployment → Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Open `https://<your-user>.github.io/<repo>/` after the deploy finishes. No build step is required.

## Saving, multiplayer, assets
- **Saving:** not implemented. Nothing is stored in your browser; closing the tab ends the round.
- **Multiplayer:** not implemented. GitHub Pages cannot host game servers; real online play needs a separate realtime service (e.g. a WebSocket server) that would be built in a later phase. Single-player needs no connection after load (except the CDN unless you vendor Three.js).
- **Assets/credits:** Three.js (MIT, © three.js authors). Everything else is original code and procedurally generated shapes/colours. No third-party logos, characters or brands.

## Not built yet (later stages)
More courses, golfer selection and outfits (banana costume, vineyard-inspired clothing), Golf Coins, Pro Shop, equipment and rangefinder (the HUD currently shows distance to pin for everyone), golf carts, achievements, save/load, audio and volume, touch/mobile controls, interactive tutorial (instructions are on the title screen), online multiplayer.

## Known limitations
Ball is drawn larger than real scale so it is visible; the cup is slightly oversized and captures balls slower than 2.2 m/s; trees are approximate cylinders (ball is knocked down, golfer cannot walk through trunks); the first-person view hides the golfer model; random shot dispersion is small but not zero; hole-by-hole progress is only kept in memory.
