// Tumbleworks world: the Matter.js engine, the yard, part factories, explosions
// and the three challenge checks. All bodies carry a `label` and a `plugin.tumble`
// tag so the renderer and the challenges can tell wood from steel from barrels.
import { WORLD, MATERIALS, TOOL_SIZE, clamp } from './config.js';

const Matter = window.Matter;
const { Engine, Bodies, Body, Composite, Constraint, Events, Vector } = Matter;

export const KIND = {
  plank: 'plank',
  beam: 'beam',
  ball: 'ball',
  wheel: 'wheel',
  barrel: 'barrel',
  rope: 'rope',
  crate: 'crate',
  ground: 'ground',
  ramp: 'ramp',
};

/** Build a fresh engine with the yard: two ground slabs with a gap, side walls, a ramp and a target ring. */
export function createWorld() {
  const engine = Engine.create({ enableSleeping: false });
  engine.gravity.y = 1;
  const world = engine.world;
  const groundMat = { isStatic: true, friction: 0.9, restitution: 0.05, label: KIND.ground };

  const leftGround = Bodies.rectangle(WORLD.gapLeft / 2, WORLD.groundY + 40, WORLD.gapLeft, 80, groundMat);
  const rightGround = Bodies.rectangle(
    (WORLD.gapRight + WORLD.width) / 2, WORLD.groundY + 40, WORLD.width - WORLD.gapRight, 80, groundMat,
  );
  const leftWall = Bodies.rectangle(-20, WORLD.height / 2, 40, WORLD.height * 2, groundMat);
  const rightWall = Bodies.rectangle(WORLD.width + 20, WORLD.height / 2, 40, WORLD.height * 2, groundMat);
  const ramp = Bodies.rectangle(WORLD.rampX, WORLD.rampY + 10, 200, 24, {
    isStatic: true, friction: 0.4, restitution: 0.1, label: KIND.ramp, angle: -0.25,
  });
  for (const b of [leftGround, rightGround, leftWall, rightWall, ramp]) {
    b.plugin.tumble = { kind: b.label, fixed: true };
  }
  Composite.add(world, [leftGround, rightGround, leftWall, rightWall, ramp]);

  const state = {
    engine,
    world,
    score: 0,
    booms: 0,
    parts: [],
    ropes: [],
    cars: [],
    particles: [],
    flashes: [],
    challenges: { bridge: false, tower: false, target: false },
    crate: null,
    slowMo: false,
    gravityScale: 1,
  };
  return state;
}

/** Tag a body with its kind and material so the renderer knows how to draw it.
 * The true width and height ride along too: Matter chamfers rectangle corners,
 * so the vertex list has 12 points and the first three sit on one corner. */
function tag(body, kind, material, w, h) {
  body.label = kind;
  body.plugin.tumble = { kind, material, w, h };
  return body;
}

function woodOpts(mat) {
  return { density: mat.density, friction: mat.friction, restitution: mat.restitution, chamfer: { radius: 3 } };
}

export function spawnPlank(state, x, y, angle) {
  const s = TOOL_SIZE.plank;
  const body = Bodies.rectangle(x, y, s.w, s.h, { ...woodOpts(MATERIALS.wood), angle: angle || 0 });
  tag(body, KIND.plank, 'wood', s.w, s.h);
  Composite.add(state.world, body);
  state.parts.push(body);
  return body;
}

export function spawnBeam(state, x, y, angle) {
  const s = TOOL_SIZE.beam;
  const body = Bodies.rectangle(x, y, s.w, s.h, { ...woodOpts(MATERIALS.steel), angle: angle || 0 });
  tag(body, KIND.beam, 'steel', s.w, s.h);
  Composite.add(state.world, body);
  state.parts.push(body);
  return body;
}

export function spawnBall(state, x, y) {
  const body = Bodies.circle(x, y, TOOL_SIZE.ball.r, { ...woodOpts(MATERIALS.ball) });
  tag(body, KIND.ball, 'ball');
  Composite.add(state.world, body);
  state.parts.push(body);
  return body;
}

export function spawnWheel(state, x, y) {
  const body = Bodies.circle(x, y, TOOL_SIZE.wheel.r, {
    density: MATERIALS.wheel.density, friction: MATERIALS.wheel.friction,
    restitution: MATERIALS.wheel.restitution, frictionAir: 0.005,
  });
  tag(body, KIND.wheel, 'wheel');
  Composite.add(state.world, body);
  state.parts.push(body);
  return body;
}

export function spawnBarrel(state, x, y) {
  const body = Bodies.circle(x, y, TOOL_SIZE.barrel.r, { ...woodOpts(MATERIALS.barrel) });
  tag(body, KIND.barrel, 'barrel');
  Composite.add(state.world, body);
  state.parts.push(body);
  return body;
}

export function spawnCrate(state, x, y) {
  const body = Bodies.rectangle(x, y, 46, 46, { ...woodOpts(MATERIALS.crate), angle: 0 });
  tag(body, KIND.crate, 'crate', 46, 46);
  Composite.add(state.world, body);
  state.parts.push(body);
  state.crate = body;
  return body;
}

/** A rope is a chain of small linked circles pinned at both ends to the world. */
export function spawnRope(state, x, y) {
  const links = 7;
  const segLen = TOOL_SIZE.rope.len / links;
  const bodies = [];
  let prev = null;
  for (let i = 0; i < links; i += 1) {
    const link = Bodies.circle(x + i * segLen, y + Math.sin(i * 0.5) * 6, 7, {
      density: MATERIALS.rope.density, friction: MATERIALS.rope.friction, restitution: 0.05,
      collisionFilter: { group: Body.nextGroup(true) },
    });
    tag(link, KIND.rope, 'rope');
    bodies.push(link);
    Composite.add(state.world, link);
    if (prev) {
      Composite.add(state.world, Constraint.create({ bodyA: prev, bodyB: link, length: segLen, stiffness: 0.9 }));
    }
    prev = link;
  }
  Composite.add(state.world, Constraint.create({
    pointA: { x, y }, bodyB: bodies[0], length: 2, stiffness: 1,
  }));
  state.parts.push(...bodies);
  state.ropes.push(bodies);
  return bodies;
}

/** A car: a plank body with two wheels on stiff axles and a motor flag. */
export function spawnCar(state, x, y) {
  const chassis = Bodies.rectangle(x, y, 130, 18, { ...woodOpts(MATERIALS.wood), angle: 0 });
  tag(chassis, KIND.plank, 'wood', 130, 18);
  const wheelA = Bodies.circle(x - 42, y + 22, TOOL_SIZE.wheel.r, {
    density: MATERIALS.wheel.density, friction: 1, restitution: 0.2,
  });
  const wheelB = Bodies.circle(x + 42, y + 22, TOOL_SIZE.wheel.r, {
    density: MATERIALS.wheel.density, friction: 1, restitution: 0.2,
  });
  tag(wheelA, KIND.wheel, 'wheel');
  tag(wheelB, KIND.wheel, 'wheel');
  const axleA = Constraint.create({ bodyA: chassis, pointA: { x: -42, y: 8 }, bodyB: wheelA, length: 0, stiffness: 1 });
  const axleB = Constraint.create({ bodyA: chassis, pointA: { x: 42, y: 8 }, bodyB: wheelB, length: 0, stiffness: 1 });
  Composite.add(state.world, [chassis, wheelA, wheelB, axleA, axleB]);
  state.parts.push(chassis, wheelA, wheelB);
  const car = { chassis, wheels: [wheelA, wheelB], motor: true };
  state.cars.push(car);
  return car;
}

/** Freeze a body in place (pin tool) or unfreeze it again. */
export function togglePin(state, body) {
  if (!body || body.isStatic) return false;
  Body.setStatic(body, true);
  body.plugin.tumble.pinned = true;
  return true;
}

/** Remove a body (and its constraints) from the world. */
export function removeBody(state, body) {
  if (!body) return;
  const constraints = Composite.allConstraints(state.world).filter(
    (c) => c.bodyA === body || c.bodyB === body,
  );
  for (const c of constraints) Composite.remove(state.world, c);
  Composite.remove(state.world, body);
  state.parts = state.parts.filter((p) => p !== body);
  state.cars = state.cars.filter((c) => c.chassis !== body && !c.wheels.includes(body));
  if (state.crate === body) state.crate = null;
}

/** Remove every player part, leaving the yard standing. */
export function clearParts(state) {
  for (const body of [...state.parts]) removeBody(state, body);
  state.parts = [];
  state.ropes = [];
  state.cars = [];
  state.crate = null;
  state.challenges = { bridge: false, tower: false, target: false };
  state.score = 0;
}

/** Blow up one barrel: radial impulse, sparks, smoke and a score bonus. */
export function detonate(state, barrel, silent) {
  if (!barrel || barrel.plugin.tumble.kind !== KIND.barrel) return false;
  const p = barrel.position;
  state.booms += 1;
  state.score += 25;
  state.flashes.push({ x: p.x, y: p.y, r: 26, life: 1 });
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2;
    const speed = 4 + (i % 5);
    state.particles.push({
      x: p.x, y: p.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 2,
      life: 1, size: 3 + (i % 4), color: i % 3 === 0 ? '#ffdd55' : i % 3 === 1 ? '#ff7b3d' : '#8a8a8a',
    });
  }
  const bodies = Composite.allBodies(state.world);
  for (const body of bodies) {
    if (body.isStatic || body === barrel) continue;
    const d = Vector.sub(body.position, p);
    const dist = Math.max(30, Vector.magnitude(d));
    if (dist > 320) continue;
    const force = Vector.mult(Vector.normalise(d), 0.04 * body.mass * (1 - dist / 340));
    Body.applyForce(body, body.position, force);
    Body.setVelocity(body, Vector.add(body.velocity, Vector.mult(Vector.normalise(d), 4 * (1 - dist / 340))));
  }
  removeBody(state, barrel);
  return true;
}

/** Chain-detonate every barrel on the field. */
export function detonateAll(state) {
  const barrels = state.parts.filter((p) => p.plugin.tumble.kind === KIND.barrel);
  for (const b of barrels) detonate(state, b, true);
  return barrels.length;
}

/** Drive every car: spin its wheels while the motor flag is on. */
export function driveCars(state, dt) {
  for (const car of state.cars) {
    if (!car.motor) continue;
    for (const wheel of car.wheels) {
      Body.setAngularVelocity(wheel, Math.min(0.55, wheel.angularVelocity + 0.02 * dt));
    }
  }
}

/** Step the engine with a fixed timestep and advance particles and flashes. */
export function stepWorld(state, dtMs) {
  const scale = state.slowMo ? 0.35 : 1;
  Engine.update(state.engine, dtMs * scale);
  driveCars(state, dtMs / 16.666);
  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25;
    p.vx *= 0.98;
    p.life -= 0.03;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.flashes) f.life -= 0.06;
  state.flashes = state.flashes.filter((f) => f.life > 0);
}

/** Challenge 1: the crate rests over the gap, held up by player parts. */
function checkBridge(state) {
  const crate = state.crate;
  if (!crate) return false;
  const overGap = crate.position.x > WORLD.gapLeft - 20 && crate.position.x < WORLD.gapRight + 20;
  const held = crate.position.y > WORLD.groundY - 90 && crate.position.y < WORLD.groundY + 30;
  const slow = Math.abs(crate.velocity.x) < 0.6 && Math.abs(crate.velocity.y) < 0.6;
  return overGap && held && slow;
}

/** Challenge 2: at least 10 player parts sit above the tower line. */
function checkTower(state) {
  let count = 0;
  for (const p of state.parts) {
    if (!p.isStatic && p.position.y < WORLD.towerLineY) count += 1;
  }
  return count >= 10;
}

/** Challenge 3: a ball sits inside the target ring, nearly still. */
function checkTarget(state) {
  for (const p of state.parts) {
    if (p.plugin.tumble.kind !== KIND.ball) continue;
    const dx = p.position.x - WORLD.targetX;
    const dy = p.position.y - WORLD.targetY;
    const slow = Math.abs(p.velocity.x) < 1 && Math.abs(p.velocity.y) < 1;
    if (dx * dx + dy * dy < WORLD.targetR * WORLD.targetR && slow) return true;
  }
  return false;
}

/** Re-check all three challenges; returns the ids newly completed this call. */
export function checkChallenges(state) {
  const newly = [];
  if (!state.challenges.bridge && checkBridge(state)) { state.challenges.bridge = true; newly.push('bridge'); }
  if (!state.challenges.tower && checkTower(state)) { state.challenges.tower = true; newly.push('tower'); }
  if (!state.challenges.target && checkTarget(state)) { state.challenges.target = true; newly.push('target'); }
  if (newly.length > 0) state.score += newly.length * 100;
  return newly;
}

/** Count the parts the player placed (not the yard). */
export function partCount(state) {
  return state.parts.length;
}
