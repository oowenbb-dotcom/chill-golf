// Remove any legacy tree that overlaps a fairway corridor or green, in visuals and ball physics.
import { HOLES, pathDist } from './physics.js';

const game = globalThis.__golf;
if (!game) throw new Error('Chill Golf did not initialize');
const { E } = game;
const inPlayableGrass = (x, z, radius = 0) => HOLES.some(hole =>
  pathDist(hole.path, x, z) <= hole.fw / 2 + radius + 1 ||
  Math.hypot(x - hole.pin[0], z - hole.pin[1]) <= hole.gr + radius + 1
);

const keep = [];
for (const tree of globalThis.__courseTreeGroups || []) {
  if (inPlayableGrass(tree.position.x, tree.position.z, 2.5)) tree.parent?.remove(tree);
  else keep.push(tree);
}
globalThis.__courseTreeGroups = keep;
E.trees = E.trees.filter(tree => !inPlayableGrass(tree[0], tree[1], tree[2] || 0));
