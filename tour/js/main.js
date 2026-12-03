import * as THREE from 'three';
import { WAYPOINTS, BUILDING_FLOOR_Y } from './data/plan.js';
import { groundHeight } from './nav.js';
import { TOUR_STOPS } from './tourScript.js';
import { Walker, attachInput } from './controls.js';
import { buildBuilding } from './scene/building.js';
import { decorateRooms } from './scene/rooms.js';
import { buildExterior } from './scene/exterior.js';
import { createPanoLayer } from './scene/pano.js';
import { createUI } from './ui.js';
import { PHOTOS } from './data/photos.js';
import { PANOS } from './data/panos.js';

for (const w of WAYPOINTS) if (PANOS[w.id]) w.pano = PANOS[w.id];

const canvas = document.getElementById('view');
const app = document.getElementById('app');
// as ações reais são ligadas dentro de start(), depois que a cena existe
const actions = { startTour() {}, stopTour() {}, leavePano() {} };
const ui = createUI(app, {
  onStartTour: () => actions.startTour(),
  onStopTour: () => actions.stopTour(),
  onGoTo: (id) => { actions.stopTour(); actions.leavePano(); walker.goTo(id); },
}, canvas);

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

const walker = new Walker();
let renderer;

if (!hasWebGL()) {
  ui.showFatal('Não foi possível abrir o tour 3D neste navegador. Tente abrir o link no Chrome ou no Safari (toque nos três pontinhos e escolha "Abrir no navegador").');
} else {
  try {
    start();
  } catch (err) {
    console.error(err);
    ui.showFatal('Ops, algo deu errado ao carregar o tour. Tente abrir o link no Chrome ou no Safari.');
  }
}

function start() {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1020');
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8b8c8', 1.9));
  scene.add(new THREE.AmbientLight('#ffffff', 0.9));
  const sun = new THREE.DirectionalLight('#fff6e0', 0.7);
  sun.position.set(-6, 12, 8);
  scene.add(sun);

  const exterior = buildExterior();
  const building = buildBuilding();
  decorateRooms(building);
  building.position.y = BUILDING_FLOOR_Y;
  scene.add(exterior, building);

  // marcadores no chão (toque para ir até lá)
  const markers = new THREE.Group();
  const ringGeo = new THREE.RingGeometry(0.28, 0.42, 28);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
  for (const w of WAYPOINTS) {
    const m = new THREE.Mesh(ringGeo, ringMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(w.x, groundHeight({ x: w.x, z: w.z }) + 0.03, w.z);
    m.userData.id = w.id;
    markers.add(m);
  }
  scene.add(markers);

  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 200);
  camera.rotation.order = 'YXZ';
  const pano = createPanoLayer(scene);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 88 : 78; // retrato precisa de campo de visão maior
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();

  // --- tour guiado ---
  let tourIndex = -1, tourTimer = null;
  const stopFor = (id) => TOUR_STOPS.find((s) => s.waypointId === id);

  function goStop(i) {
    tourIndex = i;
    ui.clearCaption();
    leavePano();
    pano.preload(TOUR_STOPS[i].waypointId);
    walker.goTo(TOUR_STOPS[i].waypointId);
  }
  function startTour() {
    clearTimeout(tourTimer);
    ui.hideIntro();
    ui.setTourActive(true);
    walker.position = { x: WAYPOINTS[0].x, z: WAYPOINTS[0].z };
    goStop(0);
  }
  function stopTour() {
    clearTimeout(tourTimer);
    tourIndex = -1;
    ui.setTourActive(false);
  }
  actions.startTour = startTour;
  actions.stopTour = stopTour;
  walker.onArrive = (id) => {
    const stop = stopFor(id);
    if (stop) { ui.setCaption(stop.title, stop.text); ui.setPhotos(PHOTOS[id]); walker.turnTo(stop.yaw, -0.12); }
    else ui.clearCaption();
    pano.show(id, groundHeight(walker.position) + walker.eyeHeight, () => setVisible(false));
    if (tourIndex >= 0 && stop && stop.waypointId === TOUR_STOPS[tourIndex].waypointId) {
      tourTimer = setTimeout(() => {
        if (tourIndex < 0) return;
        if (tourIndex + 1 < TOUR_STOPS.length) goStop(tourIndex + 1);
        else { stopTour(); }
      }, 5500);
    }
  };
  function setVisible(v) { building.visible = v; exterior.visible = v; markers.visible = v; }
  function leavePano() { setVisible(true); pano.fade(); }
  actions.leavePano = leavePano;

  const input = attachInput(canvas, walker, {
    camera,
    onTapHotspot: (id) => { stopTour(); leavePano(); walker.goTo(id); },
    onUserMove: () => { if (tourIndex >= 0) stopTour(); leavePano(); },
  });

  // --- laço de animação ---
  let last = performance.now();
  let eyeY = null;
  const reduceMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    input.update(dt);
    walker.update(dt);
    pano.update(dt);
    const p = walker.position;
    const b = reduceMotion ? { y: 0, side: 0, roll: 0 } : walker.bob();
    // altura suavizada: na rampa o corpo sobe aos poucos, sem degrau
    const gh = groundHeight(p);
    eyeY = eyeY === null ? gh : eyeY + (gh - eyeY) * (1 - Math.exp(-dt * 12));
    camera.position.set(p.x - Math.sin(walker.yaw) * b.side, eyeY + walker.eyeHeight + b.y, p.z + Math.cos(walker.yaw) * b.side);
    camera.rotation.y = -walker.yaw - Math.PI / 2;
    camera.rotation.x = walker.pitch;
    camera.rotation.z = b.roll;
    const t = now / 1000;
    ringMat.opacity = 0.55 + 0.3 * Math.sin(t * 3);
    for (const m of markers.children) {
      const wp = WAYPOINTS.find((w) => w.id === m.userData.id);
      m.visible = Math.hypot(wp.x - p.x, wp.z - p.z) > 1.4;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.__tour = { walker, camera, scene, ui, startTour, stopTour, stops: TOUR_STOPS, waypoints: WAYPOINTS };
}
