import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, WAYPOINTS, BUILDING_FLOOR_Y } from '../js/data/plan.js';
import { isWalkable, moveWithCollision, groundHeight, findPath, nearestWaypoint } from '../js/nav.js';

const wp = (id) => WAYPOINTS.find((w) => w.id === id);

test('meio do corredor caminhável; parede entre sala e corredor não', () => {
  assert.ok(isWalkable({ x: 10, z: 0 }));
  const r = ROOMS.find((x) => x.id === 'culto');
  assert.ok(!isWalkable({ x: r.door.x + 3, z: -1 })); // fora do vão, sobre a parede
});
test('passa pelo vão da porta de cada sala', () => {
  for (const r of ROOMS) {
    const zc = r.side === 'left' ? -1 : 1;
    const s = r.side === 'left' ? 1 : -1;
    assert.ok(isWalkable({ x: r.door.x, z: zc + 0.01 * s }), r.id);
    assert.ok(isWalkable({ x: r.door.x, z: zc - 0.3 * s }), r.id);
  }
});
test('moveWithCollision não atravessa parede', () => {
  const p = moveWithCollision({ x: 10, z: 0.6 }, { x: 0, z: 3 }); // contra parede da direita
  assert.ok(isWalkable(p));
  assert.ok(p.z <= 0.9 + 1e-9);
});
test('canto não prende', () => {
  let p = { x: 19.5, z: 0.6 };
  p = moveWithCollision(p, { x: 1, z: 1 });
  assert.ok(isWalkable(p));
  const q = moveWithCollision(p, { x: -0.5, z: 0 });
  assert.ok(q.x < p.x);
});
test('groundHeight: 0 fora da rampa e sobe de rampa-base a rampa-topo', () => {
  assert.equal(groundHeight({ x: -20, z: 8 }), 0);
  const hs = [-9, -7, -5, -3, -1.2].map((z) => groundHeight({ x: -1, z }));
  for (let i = 1; i < hs.length; i++) assert.ok(hs[i] > hs[i - 1]);
  assert.ok(Math.abs(hs.at(-1) - BUILDING_FLOOR_Y) < 1e-9);
  assert.equal(groundHeight({ x: 5, z: 0 }), BUILDING_FLOOR_Y);
  assert.equal(groundHeight({ x: -1, z: 0 }), BUILDING_FLOOR_Y); // patamar
});
test('findPath tenda→arca', () => {
  const p = findPath('tenda', 'arca');
  for (const id of ['rampa-base', 'rampa-topo', 'patamar', 'entrada']) assert.ok(p.includes(id), id);
  assert.equal(p[0], 'tenda');
  assert.equal(p.at(-1), 'arca');
  assert.deepEqual(findPath('x-nao-existe', 'arca'), []);
});
test('nearestWaypoint dentro da Arca', () => {
  const a = wp('arca');
  assert.equal(nearestWaypoint({ x: a.x + 0.5, z: a.z - 0.5 }), 'arca');
});
test('todos os waypoints são caminháveis e alcançáveis desde a tenda', () => {
  for (const w of WAYPOINTS) {
    assert.ok(isWalkable({ x: w.x, z: w.z }), w.id);
    assert.ok(findPath('tenda', w.id).length > 0, w.id);
  }
});

test('rampa tem corrimão só do lado aberto: o lado da parede não bloqueia e o aberto sim', () => {
  assert.ok(isWalkable({ x: -0.5, z: -5 }));            // perto da parede, sobre a rampa
  assert.ok(!isWalkable({ x: -2.1, z: -5 }));           // corrimão do lado aberto
});
test('não dá para sair da rampa pelo lado aberto', () => {
  const p = moveWithCollision({ x: -1.1, z: -5 }, { x: -3, z: 0 });
  assert.ok(p.x >= -1.75 - 1e-9, String(p.x));
});
