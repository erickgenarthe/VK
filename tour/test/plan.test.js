import test from 'node:test';
import assert from 'node:assert/strict';
import { CORRIDOR, ROOMS, WAYPOINTS } from '../js/data/plan.js';

const overlap = (a, b) =>
  Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1e-9 &&
  Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 1e-9;

test('rooms ids são os oito do croqui', () => {
  assert.deepEqual(ROOMS.map((r) => r.id).sort(),
    ['apoio', 'arca', 'banheiro', 'brincar', 'culto', 'farol', 'ninho', 'oficina']);
});
test('lados: esquerda z < corredor, direita z > corredor', () => {
  for (const r of ROOMS) {
    if (r.side === 'left') assert.ok(r.bounds.z1 <= CORRIDOR.z0 + 1e-9, r.id);
    else assert.ok(r.bounds.z0 >= CORRIDOR.z1 - 1e-9, r.id);
  }
});
test('nenhuma sala se sobrepõe a outra nem ao corredor', () => {
  for (const a of ROOMS) {
    assert.ok(!overlap(a.bounds, CORRIDOR), a.id);
    for (const b of ROOMS) if (a !== b) assert.ok(!overlap(a.bounds, b.bounds), a.id + b.id);
  }
});
test('porta cai dentro da sala e do corredor', () => {
  for (const r of ROOMS) {
    const { x, width } = r.door;
    assert.ok(x - width / 2 >= r.bounds.x0 && x + width / 2 <= r.bounds.x1, r.id);
    assert.ok(x - width / 2 >= CORRIDOR.x0 && x + width / 2 <= CORRIDOR.x1, r.id);
  }
});
test('waypoints: vizinhos existem e relação é simétrica', () => {
  const by = new Map(WAYPOINTS.map((w) => [w.id, w]));
  assert.equal(by.size, WAYPOINTS.length, 'ids únicos');
  for (const w of WAYPOINTS) for (const n of w.neighbors) {
    assert.ok(by.has(n), `${w.id} -> ${n}`);
    assert.ok(by.get(n).neighbors.includes(w.id), `${n} <-> ${w.id}`);
  }
});
test('toda sala tem waypoint com roomId', () => {
  for (const r of ROOMS) assert.ok(WAYPOINTS.some((w) => w.roomId === r.id && w.id === r.id), r.id);
});
test('known=false são banheiro, farol e apoio', () => {
  assert.deepEqual(ROOMS.filter((r) => !r.known).map((r) => r.id).sort(), ['apoio', 'banheiro', 'farol']);
});
