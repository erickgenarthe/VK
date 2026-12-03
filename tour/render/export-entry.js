// Monta a mesma cena do tour e exporta em GLB (para renderizar no Blender).
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { BUILDING_FLOOR_Y } from '../js/data/plan.js';
import { buildBuilding } from '../js/scene/building.js';
import { decorateRooms } from '../js/scene/rooms.js';
import { buildExterior } from '../js/scene/exterior.js';

window.exportGLB = async () => {
  const scene = new THREE.Scene();
  const exterior = buildExterior();
  const building = buildBuilding();
  decorateRooms(building);
  building.position.y = BUILDING_FLOOR_Y;
  scene.add(exterior, building);
  scene.updateMatrixWorld(true);
  const buf = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: 4096 });
  let s = ''; const u = new Uint8Array(buf);
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
};
