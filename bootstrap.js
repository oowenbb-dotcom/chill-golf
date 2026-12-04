// Install a small scene hook before the game creates its course, then load the game UI.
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
await import('./enhancements.js');
