// Tumbleworks boot: wires the toolbar, the HUD, the keyboard and the game
// loop together, and stages a fixed screenshot scene when ?shot= is set.
import { WORLD, TOOLS } from './config.js';
import { SoundBank } from './audio.js';
import {
  createWorld, stepWorld, checkChallenges, partCount, detonateAll,
  spawnCar, spawnCrate, clearParts,
} from './world.js';
import { drawBackdrop, drawMarkers, drawBody, drawConstraints, drawEffects, drawGhost } from './render.js';
import { ghostFor, pressAt, dragTo, releaseDrag } from './input.js';
import { stageShot } from './shots.js';

const Matter = window.Matter;
const { Composite, Events } = Matter;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '7');

const state = createWorld();
const sound = new SoundBank();

const game = {
  state,
  sound,
  tool: 'plank',
  angle: 0,
  playing: true,
  drag: null,
  shot: null,
  mouse: { x: -100, y: -100, inside: false },
  toastTimer: 0,
};

const el = (id) => document.getElementById(id);

/** Debug hook: list every player part with its kind and position. */
window.__tumbleParts = () => Composite.allBodies(state.world)
  .filter((b) => b.plugin.tumble && !b.plugin.tumble.fixed)
  .map((b) => ({
    kind: b.plugin.tumble.kind,
    x: Math.round(b.position.x), y: Math.round(b.position.y),
    angle: Number(b.angle.toFixed(2)),
    w: Math.round(b.bounds.max.x - b.bounds.min.x),
    h: Math.round(b.bounds.max.y - b.bounds.min.y),
    v: b.vertices.map((p) => [Math.round(p.x), Math.round(p.y)]),
  }));
const toolsEl = el('tools');
for (const tool of TOOLS) {
  const btn = document.createElement('button');
  btn.className = 'tool' + (tool.id === game.tool ? ' active' : '');
  btn.dataset.tool = tool.id;
  btn.innerHTML = `${tool.label}<span class="k">${tool.key}</span>`;
  btn.addEventListener('click', () => setTool(tool.id));
  toolsEl.appendChild(btn);
}

function setTool(id) {
  game.tool = id;
  for (const btn of toolsEl.querySelectorAll('.tool')) {
    btn.classList.toggle('active', btn.dataset.tool === id);
  }
}

function toast(msg) {
  const t = el('toast');
  t.textContent = msg;
  t.style.display = 'block';
  game.toastTimer = 180;
}

game.toast = toast;

function setPlaying(value) {
  game.playing = value;
  el('btnPlay').textContent = value ? 'Pause' : 'Play';
  el('hudState').textContent = value ? 'Playing' : 'Paused';
  el('hudState').className = value ? 'state-play' : 'state-pause';
}

el('btnPlay').addEventListener('click', () => setPlaying(!game.playing));
el('btnStart').addEventListener('click', () => {
  sound.unlock();
  el('title').style.display = 'none';
  setPlaying(true);
  toast('Pick a tool, then click the yard to build');
});
el('btnClear').addEventListener('click', () => {
  clearParts(state);
  toast('Yard cleared');
});
el('btnCar').addEventListener('click', () => {
  sound.unlock();
  spawnCar(state, 300, 480);
  sound.pop(true);
  toast('Car built - watch it drive off the ramp');
});
el('btnSlow').addEventListener('click', () => {
  state.slowMo = !state.slowMo;
  el('btnSlow').textContent = state.slowMo ? 'Slow-mo: on' : 'Slow-mo: off';
});
el('btnBoom').addEventListener('click', () => {
  const n = detonateAll(state);
  if (n > 0) { sound.boom(); toast(n + ' barrel' + (n > 1 ? 's' : '') + ' detonated'); }
  else toast('No barrels on the field - place one first');
});
el('gravity').addEventListener('input', (ev) => {
  const v = Number(ev.target.value);
  state.gravityScale = v;
  state.engine.gravity.y = v;
  el('gravVal').textContent = v.toFixed(1) + 'x';
});

function pointerPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (canvas.width / rect.width),
    y: (ev.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('pointerdown', (ev) => {
  sound.unlock();
  if (el('title').style.display !== 'none' && !shotName) return;
  const p = pointerPos(ev);
  pressAt(game, p.x, p.y, ev.button);
  ev.preventDefault();
});
canvas.addEventListener('pointermove', (ev) => {
  const p = pointerPos(ev);
  game.mouse = { x: p.x, y: p.y, inside: true };
  dragTo(game, p.x, p.y);
});
canvas.addEventListener('pointerup', () => releaseDrag(game));
canvas.addEventListener('pointerleave', () => { game.mouse.inside = false; releaseDrag(game); });
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

window.addEventListener('keydown', (ev) => {
  if (ev.key === ' ') { setPlaying(!game.playing); ev.preventDefault(); }
  else if (ev.key === 'r' || ev.key === 'R') { game.angle += Math.PI / 12; }
  else if (ev.key === '[') { game.angle -= Math.PI / 12; }
  else if (ev.key === ']') { game.angle += Math.PI / 12; }
  else if (ev.key === 'c' || ev.key === 'C') { spawnCar(state, 300, 480); toast('Car built'); }
  else if (ev.key === 'b' || ev.key === 'B') { el('btnBoom').click(); }
  else {
    const tool = TOOLS.find((t) => t.key === ev.key);
    if (tool) setTool(tool.id);
  }
});

/** Collision thuds, scaled by how hard two bodies hit. */
Events.on(state.engine, 'collisionStart', (ev) => {
  if (!game.playing) return;
  let hardest = 0;
  for (const pair of ev.pairs) {
    const speed = Math.hypot(pair.bodyA.velocity.x - pair.bodyB.velocity.x, pair.bodyA.velocity.y - pair.bodyB.velocity.y);
    if (speed > hardest) hardest = speed;
  }
  if (hardest > 3) sound.thud(hardest);
});

function updateHud(fps) {
  el('hudParts').textContent = String(partCount(state));
  el('hudFps').textContent = String(Math.round(fps));
  el('hudScore').textContent = String(state.score);
  el('hudBooms').textContent = String(state.booms);
  const c = state.challenges;
  el('ch1').className = c.bridge ? 'done' : 'todo';
  el('ch1').innerHTML = (c.bridge ? '&#9746;' : '&#9744;') + ' 1. Bridge the gap, hold the crate';
  el('ch2').className = c.tower ? 'done' : 'todo';
  el('ch2').innerHTML = (c.tower ? '&#9746;' : '&#9744;') + ' 2. Tower: stack 10 parts above the line';
  el('ch3').className = c.target ? 'done' : 'todo';
  el('ch3').innerHTML = (c.target ? '&#9746;' : '&#9744;') + ' 3. Launch the ball into the target ring';
  el('status').textContent = `Tumbleworks: ${partCount(state)} parts, score ${state.score}, ${game.playing ? 'playing' : 'paused'}.`;
}

let last = performance.now();
let frames = 0;
let fps = 60;
let fpsTimer = 0;

function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  frames += 1;
  fpsTimer += dt;
  if (fpsTimer >= 500) {
    fps = (frames * 1000) / fpsTimer;
    frames = 0;
    fpsTimer = 0;
  }
  if (game.playing && !game.shot) {
    stepWorld(state, 1000 / 60);
    const newly = checkChallenges(state);
    if (newly.length > 0) {
      sound.pop(true);
      toast('Challenge complete: ' + newly.join(', '));
    }
  }
  if (game.toastTimer > 0) {
    game.toastTimer -= 1;
    if (game.toastTimer === 0) el('toast').style.display = 'none';
  }
  drawBackdrop(ctx, canvas.width, canvas.height);
  drawMarkers(ctx, state.challenges);
  const bodies = Composite.allBodies(state.world);
  for (const body of bodies) drawBody(ctx, body);
  drawConstraints(ctx, Composite.allConstraints(state.world));
  drawEffects(ctx, state);
  if (!game.shot && game.mouse.inside && el('title').style.display === 'none') {
    drawGhost(ctx, ghostFor(game.tool, game.mouse.x, game.mouse.y, game.angle));
  }
  if (game.shot && game.shot.ghost) drawGhost(ctx, game.shot.ghost);
  updateHud(fps);
  requestAnimationFrame(frame);
}

if (shotName) {
  el('title').style.display = 'none';
  game.shot = stageShot(shotName, state, shotSeed);
  setPlaying(game.shot.playing);
  if (game.shot.toast) toast(game.shot.toast);
  window.__tumbleReady = true;
} else {
  spawnCrate(state, 300, WORLD.groundY - 70);
  setPlaying(false);
  window.__tumbleReady = true;
}

requestAnimationFrame(frame);
