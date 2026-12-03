import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ROOMS } from '../js/data/plan.js';
import { buildBuilding } from '../js/scene/building.js';
import { decorateRooms } from '../js/scene/rooms.js';

const count = (g) => { let n = 0; g.traverse((o) => o.isMesh && n++); return n; };

test('toda sala recebe objetos decorativos', () => {
  const b = buildBuilding();
  const before = new Map(ROOMS.map((r) => [r.id, count(b.getObjectByName(r.id))]));
  decorateRooms(b);
  for (const r of ROOMS) assert.ok(count(b.getObjectByName(r.id)) > before.get(r.id), r.id);
});
test('decoração fica dentro dos limites da sala', () => {
  const b = buildBuilding();
  decorateRooms(b);
  b.updateMatrixWorld(true);
  for (const r of ROOMS) {
    const g = b.getObjectByName(r.id);
    const deco = g.getObjectByName('decoracao');
    assert.ok(deco, r.id);
    const bb = new THREE.Box3().setFromObject(deco);
    const t = 0.06, B = r.bounds;
    assert.ok(bb.min.x >= B.x0 - t && bb.max.x <= B.x1 + t && bb.min.z >= B.z0 - t && bb.max.z <= B.z1 + t, `${r.id} ${JSON.stringify(bb.min)} ${JSON.stringify(bb.max)}`);
  }
});
test('salas sem vídeo (known=false) têm modelo genérico simples', () => {
  const b = buildBuilding();
  decorateRooms(b);
  for (const r of ROOMS.filter((x) => !x.known)) assert.ok(count(b.getObjectByName(r.id).getObjectByName('decoracao')) < 10, r.id);
});
test('decoração não bloqueia a porta (corredor de passagem livre na altura de 1 m)', () => {
  const b = buildBuilding();
  decorateRooms(b);
  b.updateMatrixWorld(true);
  for (const r of ROOMS) {
    const deco = b.getObjectByName(r.id).getObjectByName('decoracao');
    const ms = []; deco.traverse((o) => o.isMesh && ms.push(o));
    const s = r.side === 'left' ? -1 : 1;
    const z0 = s * (1 + 0.1), x = r.door.x;
    const rc = new THREE.Raycaster(new THREE.Vector3(x, 1, z0), new THREE.Vector3(0, 0, s), 0, 1.0);
    assert.equal(rc.intersectObjects(ms, false).length, 0, r.id);
  }
});
