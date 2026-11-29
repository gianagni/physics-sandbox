// Tumbleworks configuration: world size, materials, tools and challenge rules.
// Every number here is tuned for a 1280 by 720 yard with a gap in the middle.
export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 640,
  gapLeft: 560,
  gapRight: 720,
  towerLineY: 420,
  targetX: 1080,
  targetY: 470,
  targetR: 46,
  rampX: 180,
  rampY: 600,
};

export const MATERIALS = {
  wood: { fill: '#b07a3e', dark: '#7d5527', light: '#d9a55f', density: 0.0012, friction: 0.6, restitution: 0.1 },
  steel: { fill: '#8d99ae', dark: '#5c6675', light: '#c3cede', density: 0.004, friction: 0.35, restitution: 0.05 },
  ball: { fill: '#e63946', dark: '#a62639', light: '#ff7b86', density: 0.0016, friction: 0.4, restitution: 0.55 },
  wheel: { fill: '#2b2d42', dark: '#171821', light: '#5a5e7a', density: 0.0018, friction: 0.9, restitution: 0.2 },
  barrel: { fill: '#d62828', dark: '#8f1d1d', light: '#ff6b5e', density: 0.001, friction: 0.5, restitution: 0.15 },
  rope: { fill: '#e9c46a', dark: '#a98f3f', light: '#f4d98c', density: 0.0006, friction: 0.5, restitution: 0.1 },
  crate: { fill: '#c89b5a', dark: '#8a6a35', light: '#e8c07e', density: 0.001, friction: 0.6, restitution: 0.1 },
  pin: { fill: '#43aa8b', dark: '#2c6e5b', light: '#7fd1b5', density: 0.001, friction: 0.6, restitution: 0.1 },
};

export const TOOLS = [
  { id: 'plank', label: 'Wood plank', key: '1' },
  { id: 'beam', label: 'Steel beam', key: '2' },
  { id: 'ball', label: 'Ball', key: '3' },
  { id: 'wheel', label: 'Wheel', key: '4' },
  { id: 'rope', label: 'Rope', key: '5' },
  { id: 'barrel', label: 'Boom barrel', key: '6' },
  { id: 'pin', label: 'Pin / freeze', key: '7' },
  { id: 'delete', label: 'Delete', key: '8' },
];

export const TOOL_SIZE = {
  plank: { w: 120, h: 16 },
  beam: { w: 150, h: 12 },
  ball: { r: 24 },
  wheel: { r: 26 },
  rope: { len: 170 },
  barrel: { r: 22 },
};

/** Mulberry32: a tiny seeded generator so staged screenshots are reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a number into a range. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
