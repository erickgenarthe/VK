import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ROOMS } from '../js/data/plan.js';
import { buildBuilding } from '../js/scene/building.js';

const meshes = (g) => { const a = []; g.traverse((o) => o.isMesh && a.push(o)); return a; };

test('um filho nomeado por sala e um para o corredor', () => {
  const b = buildBuilding();
  for (const r of ROOMS) assert.ok(b.getObjectByName(r.id), r.id);
  assert.ok(b.getObjectByName('corredor'));
});
test('caixa limite cobre x 0..26 e z -5..5', () => {
  const b = buildBuilding();
  const bb = new THREE.Box3().setFromObject(b);
  assert.ok(Math.abs(bb.min.x - 0) < 0.25 && Math.abs(bb.max.x - 26) < 0.25, `${bb.min.x} ${bb.max.x}`);
  assert.ok(Math.abs(bb.min.z + 5) < 0.25 && Math.abs(bb.max.z - 5) < 0.25, `${bb.min.z} ${bb.max.z}`);
});
test('há vão de porta em cada sala (nenhum mesh na altura de 1 m)', () => {
  const b = buildBuilding();
  b.updateMatrixWorld(true);
  const ms = meshes(b);
  for (const r of ROOMS) {
    const dir = new THREE.Vector3(0, 0, r.side === 'left' ? -1 : 1);
    const rc = new THREE.Raycaster(new THREE.Vector3(r.door.x, 1, 0), dir, 0, 3.5);
    const hits = rc.intersectObjects(ms, false);
    assert.equal(hits.length, 0, `${r.id}: ${hits[0]?.object.name || hits[0]?.object.type}`);
  }
});
test('paredes bloqueiam fora do vão', () => {
  const b = buildBuilding();
  b.updateMatrixWorld(true);
  const r = ROOMS.find((x) => x.id === 'culto');
  const rc = new THREE.Raycaster(new THREE.Vector3(r.door.x + 2, 1, 0), new THREE.Vector3(0, 0, -1), 0, 3);
  assert.ok(rc.intersectObjects(meshes(b), false).length > 0);
});
test('menos de 400 meshes', () => {
  assert.ok(meshes(buildBuilding()).length < 400);
});
