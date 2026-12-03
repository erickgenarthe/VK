import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WAYPOINTS } from '../js/data/plan.js';
import { isWalkable } from '../js/nav.js';
import { Walker, pickWaypointAt } from '../js/controls.js';

const wp = (id) => WAYPOINTS.find((w) => w.id === id);
const run = (w, secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) w.update(dt); };

test('step contra a parede não atravessa', () => {
  const w = new Walker(); w.position = { x: 10, z: 0 }; w.yaw = Math.PI / 2; // olhando para +z (direita)
  for (let i = 0; i < 100; i++) w.step(1, 0, 1 / 30);
  assert.ok(isWalkable(w.position));
  assert.ok(w.position.z <= 0.9 + 1e-9);
});
test('look limita pitch a ±1.2', () => {
  const w = new Walker();
  w.look(0, 5); assert.equal(w.pitch, 1.2);
  w.look(0, -10); assert.equal(w.pitch, -1.2);
});
test('goTo arca chega, chama onArrive e passa por entrada', () => {
  const w = new Walker(); w.position = { x: wp('tenda').x, z: wp('tenda').z };
  let arrived = null; w.onArrive = (id) => { arrived = id; };
  w.goTo('arca');
  assert.ok(w.isAnimating());
  const e = wp('entrada'); let passed = false;
  for (let i = 0; i < 3000 && w.isAnimating(); i++) {
    w.update(1 / 30);
    if (Math.hypot(w.position.x - e.x, w.position.z - e.z) < 0.3) passed = true;
  }
  assert.equal(arrived, 'arca'); assert.ok(passed); assert.ok(!w.isAnimating());
});
test('goTo novo cancela o anterior', () => {
  const w = new Walker(); w.position = { x: wp('tenda').x, z: wp('tenda').z };
  const arrived = []; w.onArrive = (id) => arrived.push(id);
  w.goTo('arca'); run(w, 1);
  w.goTo('oficina'); run(w, 120);
  assert.deepEqual(arrived, ['oficina']);
});
test('goTo de id inexistente é ignorado', () => {
  const w = new Walker(); const p = { ...w.position };
  w.goTo('nao-existe');
  assert.ok(!w.isAnimating()); assert.deepEqual(w.position, p);
});
test('pickWaypointAt: null no céu, id sobre o marcador', () => {
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  const a = wp('c-arca');
  cam.position.set(a.x, 1.6, a.z - 0.0); // acima do marcador, olhando para baixo-frente
  cam.position.set(a.x - 2, 1.6, a.z);
  cam.lookAt(a.x, 0.6, a.z); cam.updateMatrixWorld(true);
  assert.equal(pickWaypointAt({ x: 0, y: 0 }, cam, WAYPOINTS), 'c-arca');
  cam.lookAt(a.x, 8, a.z + 0.001); cam.updateMatrixWorld(true);
  assert.equal(pickWaypointAt({ x: 0, y: 0 }, cam, WAYPOINTS), null);
});
test('caminhada do tour inteiro fica sempre em área caminhável e acelera/freia suavemente', async () => {
  const { TOUR_STOPS } = await import('../js/tourScript.js');
  const w = new Walker(); w.position = { x: wp('tenda').x, z: wp('tenda').z };
  let maxV = 0, maxJump = 0;
  for (const st of TOUR_STOPS.slice(1)) {
    w.goTo(st.waypointId);
    for (let i = 0; i < 20000 && w.isAnimating(); i++) {
      const prev = { ...w.position };
      w.update(1 / 30);
      assert.ok(isWalkable(w.position), `fora da área em ${JSON.stringify(w.position)} indo para ${st.waypointId}`);
      maxJump = Math.max(maxJump, Math.hypot(w.position.x - prev.x, w.position.z - prev.z));
      maxV = Math.max(maxV, w.speed);
    }
    assert.ok(!w.isAnimating());
  }
  assert.ok(maxV < 1.8 && maxJump < 1.8 / 30 + 1e-6, `vel ${maxV} salto ${maxJump}`);
});
test('caminhada livre acelera e para devagar (inércia)', () => {
  const w = new Walker(); w.position = { x: 10, z: 0 }; w.yaw = 0;
  w.setInput(1, 0); w.update(1 / 30);
  const v1 = w.speed;
  for (let i = 0; i < 60; i++) w.update(1 / 30);
  assert.ok(v1 < w.speed && w.speed > 1.2);
  w.setInput(0, 0); const x = w.position.x; w.update(1 / 30);
  assert.ok(w.position.x > x); // ainda desliza um pouco ao soltar
  for (let i = 0; i < 60; i++) w.update(1 / 30);
  assert.ok(w.speed < 0.05);
});
