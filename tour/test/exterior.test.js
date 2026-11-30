import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BUILDING_FLOOR_Y } from '../js/data/plan.js';
import { groundHeight } from '../js/nav.js';
import { OUTDOOR } from '../js/data/plan.js';
import { buildExterior } from '../js/scene/exterior.js';

test('filhos nomeados', () => {
  const e = buildExterior();
  for (const n of ['tenda', 'balcao-checkin', 'cama-elastica', 'rampa', 'portao']) assert.ok(e.getObjectByName(n), n);
});
test('topo da rampa bate com groundHeight', () => {
  const e = buildExterior();
  e.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(e.getObjectByName('rampa').getObjectByName('rampa-piso'));
  assert.ok(Math.abs(bb.max.y - groundHeight({ x: -1, z: OUTDOOR.ramp.z1 })) < 0.02);
  assert.ok(Math.abs(bb.max.y - BUILDING_FLOOR_Y) < 0.02);
});
test('menos de 150 meshes', () => {
  let n = 0; buildExterior().traverse((o) => o.isMesh && n++);
  assert.ok(n < 150, String(n));
});
