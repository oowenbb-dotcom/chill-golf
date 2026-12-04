# Chill Golf — Three-Course Tour

A chill, low-poly 3D golf game for desktop browsers. The nine-hole tour now takes you through three distinct course loops: Sunny Meadows, Canyon Dunes and Pine Hollow.

**Engine:** [Three.js](https://threejs.org) r160 (WebGL, MIT). This is a small, static game with no build step; GitHub Pages can serve it as-is. Art is generated in code from low-poly shapes and painted terrain.

## What's in this build
- **Three themed courses and nine playable holes**: parkland fairways, sandy canyon carries and twisting pine-lined holes, with tees, greens, flags, cups, bunkers, water and out-of-bounds.
- Animated golfer, free-roam walking (WASD, Shift to run), first/third-person camera switch (C), and per-hole scoring.
- Clubs: Driver, 3 Wood, 5/7/9 Iron, Pitching Wedge, Sand Wedge, Putter.
- Two-click power meter, wind, rolling terrain, lies, hazards, putting line and a north-up minimap.
- Scorecard/results screen, pause menu, difficulty, sensitivity and graphics settings.
- Refreshed responsive menus and HUD with softened glass panels, clearer hierarchy and mobile-friendly layout.

## Controls
WASD walk · hold right mouse to look · C camera · Q/E or ←/→ aim · F face pin · ↑/↓ or wheel club · click/Space start meter, again to set power · R return to ball · M minimap · Esc pause.

## Run locally
ES modules need a web server (not `file://`):
```sh
python3 -m http.server 8000
```
Then open http://localhost:8000. Three.js is loaded from a pinned jsDelivr URL, so internet is needed when running the game.

## Test
```sh
node test.mjs
node smoke.mjs
```
The tests cover physics and game flow with a stubbed renderer; they do not test real WebGL rendering or browser performance.
