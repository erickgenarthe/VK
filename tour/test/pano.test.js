import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WAYPOINTS } from '../js/data/plan.js';
import { createPanoLayer } from '../js/scene/pano.js';

const withPano = () => { const w = WAYPOINTS.find((x) => x.id === 'arca'); w.pano = 'pano/arca.jpg'; return () => { w.pano = null; }; };
const okTex = () => Promise.resolve(new THREE.Texture());

test('show devolve false para waypoint sem pano', async () => {
  const layer = createPanoLayer(new THREE.Scene(), { loadTexture: okTex });
  assert.equal(await layer.show('arca'), false);
  assert.equal(await layer.show('inexistente'), false);
});
test('show devolve false e não lança quando a textura falha', async () => {
  const undo = withPano();
  const scene = new THREE.Scene();
  const layer = createPanoLayer(scene, { loadTexture: () => Promise.reject(new Error('404')) });
  assert.equal(await layer.show('arca'), false);
  assert.equal(scene.children.length, 0);
  undo();
});
test('show devolve true com textura e hide remove a esfera', async () => {
  const undo = withPano();
  const scene = new THREE.Scene();
  const layer = createPanoLayer(scene, { loadTexture: okTex });
  assert.equal(await layer.show('arca'), true);
  assert.equal(scene.children.length, 1);
  layer.hide();
  assert.equal(scene.children.length, 0);
  undo();
});
test('esmaece: aparece, avisa quando cobre a tela e some ao voltar a andar', async () => {
  const undo = withPano();
  const scene = new THREE.Scene();
  const layer = createPanoLayer(scene, { loadTexture: okTex, fadeIn: 0.5, fadeOut: 0.2 });
  let opaque = false;
  assert.equal(await layer.show('arca', 2.15, () => { opaque = true; }), true);
  assert.equal(scene.children[0].position.y, 2.15);
  layer.update(0.25); assert.ok(!opaque);
  layer.update(0.3); assert.ok(opaque && layer.isShowing());
  layer.fade(); layer.update(0.1); assert.equal(scene.children.length, 1);
  layer.update(0.2); assert.equal(scene.children.length, 0);
  undo();
});
