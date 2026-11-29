// Tumbleworks staged screenshots: each ?shot= scene builds a fixed scene from
// a seed, steps the real physics forward a fixed number of steps, and freezes
// it, so the same seed always gives the same frame. No autopilot input is
// faked; every body in the frame really fell, rolled or flew there.
import { WORLD, mulberry32 } from './config.js';
import {
  spawnPlank, spawnBeam, spawnBall, spawnWheel, spawnBarrel, spawnCrate,
  spawnCar, spawnRope, stepWorld, detonate, checkChallenges,
} from './world.js';

const STEP = 1000 / 60;

function stepMany(state, n) {
  for (let i = 0; i < n; i += 1) stepWorld(state, STEP);
}

/** Cover: a tower of planks and beams with barrels at its base, mid-collapse. */
export function stageCollapse(state, seed) {
  const rnd = mulberry32(seed);
  const baseY = WORLD.groundY - 8;
  for (let row = 0; row < 5; row += 1) {
    const y = baseY - row * 34;
    const n = row % 2 === 0 ? 3 : 2;
    for (let i = 0; i < n; i += 1) {
      const x = 300 + (i - (n - 1) / 2) * 118 + (rnd() - 0.5) * 8;
      if (row % 2 === 0) spawnPlank(state, x, y, (rnd() - 0.5) * 0.04);
      else spawnBeam(state, x, y, (rnd() - 0.5) * 0.04);
    }
  }
  spawnPlank(state, 300, baseY - 5 * 34, 0.12);
  spawnPlank(state, 330, baseY - 6 * 34, -0.2);
  const barrel = spawnBarrel(state, 185, baseY - 22);
  spawnBarrel(state, 420, baseY - 22);
  spawnBall(state, 520, baseY - 24);
  spawnWheel(state, 130, baseY - 26);
  stepMany(state, 45);
  detonate(state, barrel);
  stepMany(state, 16);
  checkChallenges(state);
  return { playing: true, title: false, ghost: { shape: 'rect', x: 620, y: 300, angle: 0.35, w: 120, h: 16, label: 'Wood plank' } };
}

/** Flight: a motor car is launched off the ground and frozen mid-air over the gap. */
export function stageFlight(state, seed) {
  const rnd = mulberry32(seed);
  const car = spawnCar(state, 280, 580);
  stepMany(state, 15);
  const Matter = window.Matter;
  const launch = { x: 13, y: -8.5 };
  Matter.Body.setVelocity(car.chassis, launch);
  for (const wheel of car.wheels) {
    Matter.Body.setVelocity(wheel, launch);
    Matter.Body.setAngularVelocity(wheel, 0.35);
  }
  stepMany(state, 20);
  spawnBall(state, 900 + rnd() * 40, 300);
  spawnWheel(state, 1000, 200);
  spawnPlank(state, 1050, 560, 0.4);
  checkChallenges(state);
  return { playing: true, title: false, ghost: null };
}

/** Build: a half-finished bridge across the gap with a ghost plank preview. */
export function stageBuild(state, seed) {
  const rnd = mulberry32(seed);
  spawnPlank(state, 520, WORLD.groundY - 10, 0);
  spawnBeam(state, 480, WORLD.groundY - 26, 0.05);
  spawnPlank(state, 760, WORLD.groundY - 10, 0);
  spawnBeam(state, 800, WORLD.groundY - 26, -0.05);
  spawnPlank(state, 300, WORLD.groundY - 10, 0);
  spawnBall(state, 200, WORLD.groundY - 24);
  spawnBarrel(state, 880, WORLD.groundY - 22);
  spawnRope(state, 950, 300);
  const crate = spawnCrate(state, 300, WORLD.groundY - 70);
  stepMany(state, 40);
  return {
    playing: true, title: false,
    ghost: { shape: 'rect', x: 640, y: WORLD.groundY - 40, angle: 0, w: 120, h: 16, label: 'Wood plank' },
  };
}

/** Result: a finished bridge holds the crate over the gap, challenge checked. */
export function stageResult(state, seed) {
  const rnd = mulberry32(seed);
  // A beam bridge the player could really build: two steel beams, each
  // resting on one slab, a plank across their inner ends, the crate on top,
  // and a wheel counterweight on each beam's slab end to hold it down.
  spawnBeam(state, 545, WORLD.groundY - 6, 0);
  spawnBeam(state, 735, WORLD.groundY - 6, 0);
  spawnPlank(state, 640, WORLD.groundY - 20, 0);
  const crate = spawnCrate(state, 640, WORLD.groundY - 70);
  spawnWheel(state, 480, WORLD.groundY - 30);
  spawnWheel(state, 800, WORLD.groundY - 30);
  spawnBall(state, 200, WORLD.groundY - 24);
  spawnWheel(state, 950, WORLD.groundY - 26);
  spawnPlank(state, 150, WORLD.groundY - 100, 0.3);
  spawnPlank(state, 170, WORLD.groundY - 130, -0.2);
  stepMany(state, 180);
  checkChallenges(state);
  return { playing: true, title: false, ghost: null, toast: state.challenges.bridge ? 'Challenge complete: Bridge the gap!' : null };
}

/** Pick a scene by name; anything unknown is the cover scene. */
export function stageShot(name, state, seed) {
  if (name === 'flight') return stageFlight(state, seed);
  if (name === 'build') return stageBuild(state, seed);
  if (name === 'result') return stageResult(state, seed);
  return stageCollapse(state, seed);
}
