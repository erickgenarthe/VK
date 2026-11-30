// Camada opcional de foto 360° por waypoint, com fallback silencioso para o 3D.
import * as THREE from 'three';
import { WAYPOINTS } from '../data/plan.js';

const defaultLoad = (url) => new Promise((resolve, reject) => new THREE.TextureLoader().load(url, resolve, undefined, reject));

export function createPanoLayer(scene, { loadTexture = defaultLoad } = {}) {
  let sphere = null;
  const hide = () => {
    if (!sphere) return;
    scene.remove(sphere);
    sphere.geometry.dispose();
    sphere.material.dispose();
    sphere = null;
  };
  async function show(waypointId) {
    const w = WAYPOINTS.find((x) => x.id === waypointId);
    if (!w || !w.pano) return false;
    try {
      const tex = await loadTexture(w.pano);
      hide();
      tex.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.SphereGeometry(40, 48, 32);
      geo.scale(-1, 1, 1); // vista de dentro
      sphere = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex }));
      sphere.position.set(w.x, 1.6, w.z);
      scene.add(sphere);
      return true;
    } catch {
      return false;
    }
  }
  return { show, hide };
}
