// Make each fairway lead all the way to its pin/green. This runs before game.js renders the course.
import { HOLES } from './physics.js';

for (const hole of HOLES) {
  const end = hole.path[hole.path.length - 1];
  if (Math.hypot(end[0] - hole.pin[0], end[1] - hole.pin[1]) > 2) {
    hole.path.push([...hole.pin]);
  }
}
