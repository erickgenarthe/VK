// Navegação pura (sem DOM/WebGL): o que é caminhável, colisão e caminhos.
import { CORRIDOR, ROOMS, OUTDOOR, WAYPOINTS, BUILDING_FLOOR_Y } from './data/plan.js';

export const PLAYER_RADIUS = 0.25;
const EPS = 1e-9;

const inRect = (p, r) => p.x >= r.x0 - EPS && p.x <= r.x1 + EPS && p.z >= r.z0 - EPS && p.z <= r.z1 + EPS;

const doorRects = ROOMS.map((r) => {
  const { x, width } = r.door;
  const [z0, z1] = r.side === 'left' ? [r.bounds.z1 - 0.2, CORRIDOR.z0 + 0.2] : [CORRIDOR.z1 - 0.2, r.bounds.z0 + 0.2];
  return { x0: x - width / 2, x1: x + width / 2, z0: Math.min(z0, z1), z1: Math.max(z0, z1) };
});

// Paredes têm 0,2 m: a área caminhável de salas e corredor é recuada 0,1 m de cada lado,
// e só os vãos de porta atravessam a parede.
const WALL_HALF = 0.1;
const shrink = (r, d) => ({ x0: r.x0 + d, x1: r.x1 - d, z0: r.z0 + d, z1: r.z1 - d });
const corridorArea = { x0: CORRIDOR.x0, x1: CORRIDOR.x1 - WALL_HALF, z0: CORRIDOR.z0 + WALL_HALF, z1: CORRIDOR.z1 - WALL_HALF };

const WALKABLE = [
  corridorArea,
  ...ROOMS.map((r) => shrink(r.bounds, WALL_HALF)),
  ...doorRects,
  OUTDOOR.ground,
  OUTDOOR.ramp,
  OUTDOOR.landing,
];

// Obstáculos: corrimão da rampa (um só, do lado aberto), parede do fim do patamar,
// balcão de check-in e cama elástica.
const RAIL_X = OUTDOOR.ramp.x0;
const BLOCK_RECTS = [
  { x0: RAIL_X - 0.2, x1: RAIL_X, z0: OUTDOOR.ramp.z0, z1: OUTDOOR.landing.z1 },
  { x0: RAIL_X - 0.2, x1: -0.1, z0: OUTDOOR.landing.z1, z1: OUTDOOR.landing.z1 + 0.2 },
  { x0: 0, x1: 2.1, z0: -4.9, z1: -1.1 }, // palco do Culto (toda a ponta da sala)
  { x0: 7.2, x1: 8.3, z0: -4.6, z1: -2.9 }, // mesa de som e cadeira
  { x0: 7.95, x1: 8.3, z0: -2.85, z1: -1.45 }, // nicho e cadeirinhas
  { x0: 8.4, x1: 14, z0: -2.3, z1: -2.1 }, // cercadinho do Ninho, de parede a parede
  { x0: 14, x1: 15.1, z0: -3.3, z1: -1.0 }, // corredorzinho do banheiro
  { x0: 16.1, x1: 17.2, z0: -3.3, z1: -1.0 },
  { x0: OUTDOOR.desk.x - 1, x1: OUTDOOR.desk.x + 1, z0: OUTDOOR.desk.z - 0.6, z1: OUTDOOR.desk.z + 0.6 },
];
const T = OUTDOOR.trampoline;

export function isWalkable(p) {
  if (!WALKABLE.some((r) => inRect(p, r))) return false;
  if (BLOCK_RECTS.some((r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1)) return false;
  if (Math.hypot(p.x - T.x, p.z - T.z) < T.r) return false;
  return true;
}

// Um corpo de raio PLAYER_RADIUS cabe em p se os quatro cantos e os pontos médios cabem.
function fits(p) {
  const r = PLAYER_RADIUS;
  for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r], [-r, 0], [r, 0], [0, -r], [0, r]]) {
    if (!isWalkable({ x: p.x + dx, z: p.z + dz })) return false;
  }
  return true;
}

function stepOnce(from, delta) {
  const full = { x: from.x + delta.x, z: from.z + delta.z };
  if (fits(full)) return full;
  const ax = { x: from.x + delta.x, z: from.z };
  if (delta.x !== 0 && fits(ax)) return ax;
  const az = { x: from.x, z: from.z + delta.z };
  if (delta.z !== 0 && fits(az)) return az;
  return { x: from.x, z: from.z };
}

// Divide o movimento em passos de no máximo 0,1 m para nunca atravessar uma parede.
export function moveWithCollision(from, delta) {
  const n = Math.max(1, Math.ceil(Math.hypot(delta.x, delta.z) / 0.1));
  let p = { x: from.x, z: from.z };
  for (let i = 0; i < n; i++) p = stepOnce(p, { x: delta.x / n, z: delta.z / n });
  return p;
}

export function groundHeight(p) {
  const { ramp, landing } = OUTDOOR;
  if (p.x >= 0) return BUILDING_FLOOR_Y;
  if (p.x >= ramp.x0 - EPS && p.x <= ramp.x1 + EPS && p.z >= ramp.z0 - EPS && p.z <= ramp.z1 + EPS) {
    return ((p.z - ramp.z0) / (ramp.z1 - ramp.z0)) * BUILDING_FLOOR_Y;
  }
  if (p.x >= landing.x0 - EPS && p.x <= landing.x1 + EPS && p.z >= landing.z0 - EPS && p.z <= landing.z1 + EPS) return BUILDING_FLOOR_Y;
  return 0;
}

const byId = new Map(WAYPOINTS.map((w) => [w.id, w]));

export function findPath(fromId, toId) {
  if (!byId.has(fromId) || !byId.has(toId)) return [];
  const prev = new Map([[fromId, null]]);
  const queue = [fromId];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === toId) break;
    for (const n of byId.get(cur).neighbors) {
      if (!prev.has(n)) { prev.set(n, cur); queue.push(n); }
    }
  }
  if (!prev.has(toId)) return [];
  const path = [];
  for (let c = toId; c !== null; c = prev.get(c)) path.unshift(c);
  return path;
}

export function nearestWaypoint(p) {
  const room = ROOMS.find((r) => inRect(p, r.bounds));
  if (room) return room.id;
  let best = null, bd = Infinity;
  for (const w of WAYPOINTS) {
    if (w.kind === 'room') continue;
    const d = Math.hypot(w.x - p.x, w.z - p.z);
    if (d < bd) { bd = d; best = w.id; }
  }
  return best;
}
