import test from 'node:test';
import assert from 'node:assert/strict';
import { WAYPOINTS, ROOMS } from '../js/data/plan.js';
import { TOUR_STOPS, tourPath } from '../js/tourScript.js';

test('paradas na ordem exata', () => {
  assert.deepEqual(TOUR_STOPS.map((s) => s.waypointId),
    ['tenda', 'cama-elastica', 'rampa-base', 'entrada', 'culto', 'ninho', 'banheiro', 'farol', 'oficina', 'brincar', 'arca', 'apoio', 'fim']);
  for (const r of ROOMS) assert.equal(TOUR_STOPS.find((s) => s.waypointId === r.id).title, r.name);
});
test('waypoints existem; title e text não vazios', () => {
  for (const s of TOUR_STOPS) {
    assert.ok(WAYPOINTS.some((w) => w.id === s.waypointId));
    assert.ok(s.title.length > 0 && s.text.length > 0);
    assert.equal(typeof s.yaw, 'number');
  }
});
test('tourPath: começa em tenda, termina em fim, pares consecutivos são vizinhos', () => {
  const p = tourPath();
  assert.equal(p[0], 'tenda');
  assert.equal(p.at(-1), 'fim');
  const by = new Map(WAYPOINTS.map((w) => [w.id, w]));
  for (let i = 1; i < p.length; i++) assert.ok(by.get(p[i - 1]).neighbors.includes(p[i]), `${p[i - 1]}→${p[i]}`);
});
