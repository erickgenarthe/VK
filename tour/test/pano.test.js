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
