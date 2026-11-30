// Área externa: chão, tenda de check-in, cama elástica, árvore, rampa e portão.
import * as THREE from 'three';
import { OUTDOOR, BUILDING_FLOOR_Y, PALETTE } from '../data/plan.js';
import { makeMaterials, slab, box, blob, textPlane, rng } from './materials.js';

const metal = new THREE.MeshLambertMaterial({ color: '#b9bcc0' });
const black = new THREE.MeshLambertMaterial({ color: '#1b1b1d' });
const yellow = new THREE.MeshLambertMaterial({ color: '#f2c230' });

function ground(m) {
  const g = OUTDOOR.ground;
  const g1 = new THREE.Group();
  g1.name = 'chao';
  g1.add(slab(g.x0 - 20, 0.2, -0.3, 0, g.z0 - 20, g.z1 + 20, m.solid('#a89a82'))); // terra batida
  const t = OUTDOOR.tent;
  g1.add(slab(t.x0 - 1, t.x1 + 3, 0, 0.03, t.z0 - 1, t.z1 + 1, m.solid('#5f6368'))); // laje de concreto sob a tenda
  return g1;
}

function tent(m) {
  const t = OUTDOOR.tent;
  const g = new THREE.Group();
  g.name = 'tenda';
  const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2;
  for (const [x, z] of [[t.x0, t.z0], [t.x1, t.z0], [t.x0, t.z1], [t.x1, t.z1]]) g.add(box(0.1, 2.8, 0.1, metal, x, 1.4, z));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1), m.solid('#8f9aa3'));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set((t.x1 - t.x0) / Math.SQRT2, 1.1, (t.z1 - t.z0) / Math.SQRT2);
  roof.position.set(cx, 3.3, cz);
  g.add(roof);
  g.add(slab(t.x0, t.x1, 2.75, 2.85, t.z0 - 0.05, t.z1 + 0.05, m.solid('#8f9aa3')));
  // banner "Videira Kids" ao fundo (lado -x... fica atrás do balcão, no lado de z negativo)
  const banner = textPlane('VIDEIRA\nkids', 5, 2.2, { bg: '#ffffff', fg: '#2f5fd0', font: 'bold 120px sans-serif' });
  banner.position.set(cx, 1.5, t.z0 + 0.1);
  g.add(banner);
  const r = rng(5);
  [PALETTE.verde, PALETTE.amarelo, PALETTE.azul, PALETTE.roxo, PALETTE.laranja].forEach((c, i) => {
    const b = blob(c, 0.8 + r() * 0.6, 0.8 + r() * 0.8);
    b.position.set(t.x0 + 0.8 + i * 2, 0.5 + r() * 1.5, t.z0 + 0.12);
    g.add(b);
  });
  return g;
}

function desk(m) {
  const g = new THREE.Group();
  g.name = 'balcao-checkin';
  const { x, z } = OUTDOOR.desk;
  g.add(box(2, 1.0, 0.7, m.solid('#ffffff'), x, 0.5, z));
  g.add(box(2.05, 0.06, 0.75, m.solid('#d63a2f'), x, 1.03, z));
  g.add(box(0.5, 0.35, 0.05, black, x - 0.4, 1.25, z - 0.1)); // monitor
  g.add(box(0.4, 0.02, 0.28, black, x + 0.3, 1.07, z)); // notebook
  for (const dx of [-1.6, 1.6]) {
    g.add(box(0.06, 0.9, 0.06, black, x + dx, 0.45, z + 1.2));
    g.add(box(1.0, 0.06, 0.06, yellow, x + dx / 2, 0.85, z + 1.2)); // corrente
  }
  return g;
}

function trampoline() {
  const T = OUTDOOR.trampoline;
  const g = new THREE.Group();
  g.name = 'cama-elastica';
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(T.r, T.r, 0.08, 24), new THREE.MeshLambertMaterial({ color: '#25282d' }));
  mat.position.set(T.x, 0.75, T.z);
  g.add(mat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(T.r, 0.05, 8, 24), new THREE.MeshLambertMaterial({ color: '#c93a3a' }));
  ring.rotation.x = Math.PI / 2; ring.position.set(T.x, 0.78, T.z);
  g.add(ring);
  const net = new THREE.Mesh(new THREE.CylinderGeometry(T.r, T.r, 1.8, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#111', transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  net.position.set(T.x, 1.7, T.z);
  g.add(net);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(box(0.05, 2.5, 0.05, metal, T.x + Math.cos(a) * T.r, 1.25, T.z + Math.sin(a) * T.r));
    const leg = box(0.05, 0.75, 0.05, metal, T.x + Math.cos(a) * T.r * 0.9, 0.37, T.z + Math.sin(a) * T.r * 0.9);
    g.add(leg);
  }
  return g;
}

function tree() {
  const g = new THREE.Group();
  g.name = 'arvore';
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 4, 8), new THREE.MeshLambertMaterial({ color: '#4a3a2c' }));
  trunk.position.set(-17, 2, -9);
  g.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(4.5, 10, 8), new THREE.MeshLambertMaterial({ color: '#2f5c33' }));
  crown.position.set(-17, 6.2, -9);
  g.add(crown);
  return g;
}

function ramp(m) {
  const R = OUTDOOR.ramp, L = OUTDOOR.landing;
  const g = new THREE.Group();
  g.name = 'rampa';
  const len = R.x1 - R.x0, w = R.z1 - R.z0;
  const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(len, 0), new THREE.Vector2(len, BUILDING_FLOOR_Y)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
  const piso = new THREE.Mesh(geo, m.solid('#6c6f73'));
  piso.position.set(R.x0, 0, R.z0);
  piso.name = 'rampa-piso';
  g.add(piso);
  const land = slab(L.x0, L.x1, 0, BUILDING_FLOOR_Y, L.z0, L.z1, m.solid('#6c6f73'));
  land.name = 'patamar';
  g.add(land);
  // corrimões pretos nos dois lados
  const ang = Math.atan2(BUILDING_FLOOR_Y, len);
  for (const z of [R.z0 - 0.1, R.z1 + 0.1]) {
    const rail = box(Math.hypot(len, BUILDING_FLOOR_Y), 0.05, 0.05, black, (R.x0 + R.x1) / 2, BUILDING_FLOOR_Y / 2 + 0.9, z);
    rail.rotation.z = ang;
    g.add(rail);
    const mid = box(Math.hypot(len, BUILDING_FLOOR_Y), 0.04, 0.04, black, (R.x0 + R.x1) / 2, BUILDING_FLOOR_Y / 2 + 0.45, z);
    mid.rotation.z = ang;
    g.add(mid);
    for (let x = R.x0; x <= R.x1; x += 1.5) {
      const h = 0.9;
      g.add(box(0.05, h, 0.05, black, x, ((x - R.x0) / len) * BUILDING_FLOOR_Y + h / 2, z));
    }
    g.add(box(1.5, 0.05, 0.05, black, (L.x0 + L.x1) / 2, BUILDING_FLOOR_Y + 0.9, z));
  }
  return g;
}

function gate(m) {
  const g = new THREE.Group();
  g.name = 'portao';
  // portão de grade branco recolhido ao lado da porta, e vasos de planta
  const y0 = BUILDING_FLOOR_Y;
  const gx = -0.15;
  for (let z = -1.3; z <= -0.85; z += 0.1) g.add(box(0.03, 2.1, 0.03, m.solid('#e5e7ea'), gx, y0 + 1.05, z));
  g.add(box(0.04, 0.04, 0.5, m.solid('#e5e7ea'), gx, y0 + 2.1, -1.07));
  for (const z of [1.1, -1.1]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.4, 10), m.solid('#8a8f94'));
    pot.position.set(-0.6, y0 + 0.2, z);
    g.add(pot);
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 6), m.solid('#2e7d3a'));
    leaf.position.set(-0.6, y0 + 0.75, z);
    g.add(leaf);
  }
  // fachada branca com a porta de vidro
  const mat = m.solid('#f5f5f2');
  g.add(slab(-0.2, 0, y0 + 0, y0 + 3, -OUTDOOR.landing.z1 - 4, -0.8, mat));
  g.add(slab(-0.2, 0, y0 + 0, y0 + 3, 0.8, OUTDOOR.landing.z1 + 4, mat));
  g.add(slab(-0.2, 0, y0 + 2.2, y0 + 3, -0.8, 0.8, mat));
  const glass = box(0.02, 2.2, 1.6, new THREE.MeshBasicMaterial({ color: '#a8d8e8', transparent: true, opacity: 0.18 }), -0.1, y0 + 1.1, 0);
  g.add(glass);
  return g;
}

export function buildExterior() {
  const m = makeMaterials();
  const root = new THREE.Group();
  root.name = 'externo';
  root.add(ground(m), tent(m), desk(m), trampoline(), tree(), ramp(m), gate(m));
  return root;
}
