// Tumbleworks input: mouse placement, live dragging of parts while the
// simulation runs, rotation, right-click delete and keyboard shortcuts.
import { WORLD, TOOL_SIZE, clamp } from './config.js';
import { spawnPlank, spawnBeam, spawnBall, spawnWheel, spawnRope, spawnBarrel, togglePin, removeBody } from './world.js';

const Matter = window.Matter;
const { Bodies, Body, Composite, Query } = Matter;

/** Where a ghost preview sits for the active tool. */
export function ghostFor(tool, x, y, angle) {
  if (tool === 'plank') return { shape: 'rect', x, y, angle, w: TOOL_SIZE.plank.w, h: TOOL_SIZE.plank.h, label: 'Wood plank' };
  if (tool === 'beam') return { shape: 'rect', x, y, angle, w: TOOL_SIZE.beam.w, h: TOOL_SIZE.beam.h, label: 'Steel beam' };
  if (tool === 'ball') return { shape: 'circle', x, y, angle: 0, r: TOOL_SIZE.ball.r, label: 'Ball' };
  if (tool === 'wheel') return { shape: 'circle', x, y, angle: 0, r: TOOL_SIZE.wheel.r, label: 'Wheel' };
  if (tool === 'barrel') return { shape: 'circle', x, y, angle: 0, r: TOOL_SIZE.barrel.r, label: 'Boom barrel' };
  if (tool === 'rope') return { shape: 'rope', x, y, angle, w: TOOL_SIZE.rope.len, h: 8, label: 'Rope' };
  return null;
}

/** Place one part of the active tool at the pointer. Returns the body or null. */
export function placeAt(state, tool, x, y, angle) {
  const cx = clamp(x, 40, WORLD.width - 40);
  const cy = clamp(y, 40, WORLD.groundY - 20);
  if (tool === 'plank') return spawnPlank(state, cx, cy, angle);
  if (tool === 'beam') return spawnBeam(state, cx, cy, angle);
  if (tool === 'ball') return spawnBall(state, cx, cy);
  if (tool === 'wheel') return spawnWheel(state, cx, cy);
  if (tool === 'barrel') return spawnBarrel(state, cx, cy);
  if (tool === 'rope') { spawnRope(state, cx, cy); return null; }
  return null;
}

/** The topmost player part under a point, or null. */
export function pickBody(state, x, y) {
  const found = Query.point(state.parts, { x, y });
  return found.length > 0 ? found[found.length - 1] : null;
}

/** Handle a pointer press: pin, delete, place, or start dragging a part. */
export function pressAt(game, x, y, button) {
  const { state } = game;
  if (button === 2) {
    const body = pickBody(state, x, y);
    if (body) {
      removeBody(state, body);
      game.sound.pop(false);
      game.toast('Part removed');
    }
    return;
  }
  if (game.tool === 'pin') {
    const body = pickBody(state, x, y);
    if (body && togglePin(state, body)) {
      game.sound.pop(true);
      game.toast('Pinned in place');
    }
    return;
  }
  if (game.tool === 'delete') {
    const body = pickBody(state, x, y);
    if (body) {
      removeBody(state, body);
      game.sound.pop(false);
      game.toast('Part removed');
    }
    return;
  }
  const body = pickBody(state, x, y);
  if (body && game.playing) {
    game.drag = { body, dx: body.position.x - x, dy: body.position.y - y };
    Body.setVelocity(body, { x: 0, y: 0 });
    return;
  }
  const placed = placeAt(state, game.tool, x, y, game.angle);
  if (placed) game.sound.pop(false);
}

/** Drag the grabbed part toward the pointer with a soft spring. */
export function dragTo(game, x, y) {
  if (!game.drag) return;
  const body = game.drag.body;
  const tx = x + game.drag.dx;
  const ty = y + game.drag.dy;
  const vx = (tx - body.position.x) * 0.25;
  const vy = (ty - body.position.y) * 0.25;
  Body.setVelocity(body, { x: vx, y: vy });
  Body.setAngularVelocity(body, body.angularVelocity * 0.8);
}

/** Release the grabbed part. */
export function releaseDrag(game) {
  game.drag = null;
}
