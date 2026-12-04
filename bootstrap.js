// Install a scene hook before the game creates its course, then load layout fixes and the game UI.
import * as THREE from 'three';
const originalAdd = THREE.Scene.prototype.add;
THREE.Scene.prototype.add = function (...objects) {
  for (const object of objects) {
    if (object?.isGroup && object.children?.some(child => child.geometry?.type === 'ConeGeometry')) {
      globalThis.__courseTreeGroups ??= [];
      globalThis.__courseTreeGroups.push(object);
    }
  }
  return originalAdd.apply(this, objects);
};
// Correct incomplete fairway endpoints before game.js paints the course or places the flag.
await import('./course-layout.js');
await import('./enhancements.js');
// Prune legacy trees that overlap any fairway or green after the scene has been built.
await import('./course-clearance.js');
