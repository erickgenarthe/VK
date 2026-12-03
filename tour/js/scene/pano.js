// Camada de foto 360° renderizada por waypoint: aparece com um esmaecimento suave sobre o 3D
// e some quando o visitante volta a andar. Sem a imagem, o 3D continua normalmente.
import * as THREE from 'three';
import { WAYPOINTS } from '../data/plan.js';

const defaultLoad = (url) => new Promise((resolve, reject) => new THREE.TextureLoader().load(url, resolve, undefined, reject));

export function createPanoLayer(scene, { loadTexture = defaultLoad, fadeIn = 0.9, fadeOut = 0.35 } = {}) {
  let sphere = null;
  let target = 0;          // opacidade desejada
  let onOpaque = null;
  const cache = new Map(); // url -> Promise<Texture>

  const load = (url) => {
    if (!cache.has(url)) {
      const p = loadTexture(url).then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; });
      p.catch(() => cache.delete(url));
      cache.set(url, p);
    }
    return cache.get(url);
  };
  const hide = () => {
    if (!sphere) return;
    scene.remove(sphere);
    sphere.geometry.dispose();
    sphere.material.dispose();
    sphere = null;
    target = 0;
    onOpaque = null;
  };
  /** Baixa antes a foto do próximo ponto, para ela já estar pronta na chegada. */
  function preload(waypointId) {
    const w = WAYPOINTS.find((x) => x.id === waypointId);
    if (w && w.pano) load(w.pano).catch(() => {});
  }
  /** Mostra a foto 360° do ponto, centrada na altura dos olhos eyeY. whenOpaque() roda quando ela cobre a tela. */
  async function show(waypointId, eyeY = 1.6, whenOpaque = null) {
    const w = WAYPOINTS.find((x) => x.id === waypointId);
    if (!w || !w.pano) return false;
    try {
      const tex = await load(w.pano);
      hide();
      const geo = new THREE.SphereGeometry(40, 64, 32);
      geo.scale(-1, 1, 1); // vista de dentro; o centro da imagem olha para −x
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
      sphere = new THREE.Mesh(geo, mat);
      sphere.renderOrder = 999;
      sphere.position.set(w.x, eyeY, w.z);
      scene.add(sphere);
      target = 1;
      onOpaque = whenOpaque;
      return true;
    } catch {
      return false;
    }
  }
  /** Some suavemente (o 3D precisa estar visível de novo). */
  function fade() { if (sphere) { target = 0; onOpaque = null; } }
  function update(dt) {
    if (!sphere) return;
    const m = sphere.material;
    if (target > m.opacity) {
      m.opacity = Math.min(1, m.opacity + dt / fadeIn);
      if (m.opacity >= 1 && onOpaque) { const cb = onOpaque; onOpaque = null; cb(); }
    } else if (target < m.opacity) {
      m.opacity = Math.max(0, m.opacity - dt / fadeOut);
      if (m.opacity <= 0) hide();
    }
  }
  const isShowing = () => !!sphere && target === 1;
  return { show, hide, fade, update, preload, isShowing };
}
