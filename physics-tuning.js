// More readable lie response: rough grabs the ball, bunkers absorb impact, and greens roll true.
// This keeps the core integrator deterministic while giving each surface a clearer feel.
import { LIE } from './physics.js';

Object.assign(LIE.rough, { e: 0.12, r: 0.24, roll: 7.8, fx: '-15% power, deep grass slows and grabs the ball' });
Object.assign(LIE.sand, { e: 0, r: 0.12, roll: 11, fx: '-30% power (sand wedge -12%), soft bunker landing' });
Object.assign(LIE.green, { e: 0.24, r: 0.62, roll: 0.62, fx: 'putt · smooth, responsive roll' });
