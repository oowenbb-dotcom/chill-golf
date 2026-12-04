// Install scene hooks before the game creates its course, then load the layout and UI.
import * as THREE from 'three';
import { HOLES } from './physics.js';

const originalAdd = THREE.Scene.prototype.add;
THREE.Scene.prototype.add = function (...objects) {
  if (this.isScene) globalThis.__golfScene = this;
  for (const object of objects) {
    if (!object?.isGroup) continue;
    if (object.children?.some(child => child.geometry?.type === 'ConeGeometry')) {
      globalThis.__courseTreeGroups ??= [];
      globalThis.__courseTreeGroups.push(object);
    }

    // Give each pin a clearly defined green surface that follows the green's slope.
    // Also hide every unused hole's flag; game.js reveals the active one at tee-off.
    const pin = HOLES.find(hole => Math.hypot(object.position.x - hole.pin[0], object.position.z - hole.pin[1]) < 0.01);
    const isFlag = object.children?.some(child => child.geometry?.type === 'PlaneGeometry') &&
      object.children?.some(child => child.geometry?.type === 'CylinderGeometry');
    if (pin && isFlag && !object.userData.greenSurface) {
      object.visible = false;
      const segments = 48, positions = [0, 0.04, 0], indices = [];
      for (let i = 0; i <= segments; i++) {
        const angle = i / segments * Math.PI * 2;
        const x = Math.cos(angle) * pin.gr, z = Math.sin(angle) * pin.gr;
        positions.push(x, 0.04 + x * pin.tl[0] + z * pin.tl[1], z);
        if (i < segments) indices.push(0, i + 1, i + 2);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const green = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: 0xbdee77, side: THREE.DoubleSide }));
      object.add(green);
      object.userData.greenSurface = green;
    }
  }
  return originalAdd.apply(this, objects);
};

// Correct incomplete fairway endpoints before game.js paints the course or places the flag.
await import('./course-layout.js');
// Tune distinct lies before the game begins using the shared physics constants.
await import('./physics-tuning.js');
await import('./enhancements.js');
await import('./party-join.js');
await import('./world-upgrade.js');
// Prune legacy trees that overlap any fairway or green after the scene has been built.
await import('./course-clearance.js');
