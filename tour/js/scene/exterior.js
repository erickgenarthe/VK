// Área externa: chão, tenda de check-in, cama elástica, árvore, rampa e portão.
import * as THREE from 'three';
import { OUTDOOR, BUILDING_FLOOR_Y, PALETTE } from '../data/plan.js';
import { makeMaterials, slab, box, blob, textPlane, rng } from './materials.js';
import { logoTexture, deskFrontTexture } from './paint.js';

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
  const bannerTex = logoTexture(1024, 460, '#ffffff');
  if (bannerTex) banner.material = new THREE.MeshBasicMaterial({ map: bannerTex });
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
  const front = deskFrontTexture();
  if (front) {
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshBasicMaterial({ map: front }));
    fp.position.set(x, 0.5, z + 0.36);
    g.add(fp);
  }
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
  const H = BUILDING_FLOOR_Y;
  const g = new THREE.Group();
  g.name = 'rampa';
  const len = R.z1 - R.z0, w = R.x1 - R.x0;
  // cunha: comprimento ao longo de +z, largura em x (de x1 para x0), subindo até H no topo
  const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(len, 0), new THREE.Vector2(len, H)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
  geo.rotateY(-Math.PI / 2);
  const piso = new THREE.Mesh(geo, m.solid('#6c6f73'));
  piso.position.set(R.x1, 0, R.z0);
  piso.name = 'rampa-piso';
  g.add(piso);
  const land = slab(L.x0, L.x1, 0, H, L.z0, L.z1, m.solid('#6c6f73'));
  land.name = 'patamar';
  g.add(land);

  // UM só corrimão, do lado aberto (a outra lateral é a parede da fachada)
  const rx = R.x0 - 0.05;
  const ang = Math.atan2(H, len);
  const slope = Math.hypot(len, H);
  const zc = (R.z0 + R.z1) / 2;
  for (const [dy, th] of [[0.9, 0.05], [0.45, 0.04]]) {
    const rail = box(th, th, slope, black, rx, H / 2 + dy, zc);
    rail.rotation.x = -ang;
    g.add(rail);
  }
  for (let z = R.z0; z <= R.z1 + 1e-6; z += 1.5) {
    const y = ((z - R.z0) / len) * H;
    g.add(box(0.05, 0.9, 0.05, black, rx, y + 0.45, z));
  }
  // continua plano ao longo do patamar
  const lz = (L.z0 + L.z1) / 2, ll = L.z1 - L.z0;
  g.add(box(0.05, 0.05, ll, black, rx, H + 0.9, lz));
  g.add(box(0.04, 0.04, ll, black, rx, H + 0.45, lz));
  for (let z = L.z0 + 0.5; z <= L.z1; z += 1.5) g.add(box(0.05, 0.9, 0.05, black, rx, H + 0.45, z));
  return g;
}

function gate(m) {
  const g = new THREE.Group();
  g.name = 'portao';
  const y0 = BUILDING_FLOOR_Y;
  const L = OUTDOOR.landing;
  const white = m.solid('#f5f5f2');
  // fachada branca rente à rampa (x -0.2..0), com a abertura da porta de vidro (z -0.8..0.8)
  g.add(slab(-0.2, 0, 0, 4.2, -14, -0.8, white));
  g.add(slab(-0.2, 0, 0, 4.2, 0.8, 14, white));
  g.add(slab(-0.2, 0, y0 + 2.2, 4.2, -0.8, 0.8, white));
  // parede do fim do patamar
  g.add(slab(L.x0 - 0.1, 0, 0, 4.2, L.z1, L.z1 + 0.2, white));
  // marquise sobre o patamar
  g.add(slab(L.x0 - 0.1, 0, y0 + 3.0, y0 + 3.2, L.z0 - 0.4, L.z1 + 0.2, m.solid('#c9cacc')));
  // porta de vidro e capacho
  g.add(box(0.02, 2.2, 1.6, new THREE.MeshBasicMaterial({ color: '#a8d8e8', transparent: true, opacity: 0.18 }), -0.1, y0 + 1.1, 0));
  g.add(slab(-1.0, -0.2, y0, y0 + 0.02, -0.7, 0.7, m.solid('#2a2a2c')));
  // portão de grade branco, aberto junto à parede, à esquerda de quem chega
  for (let z = -1.7; z <= -1.2; z += 0.1) g.add(box(0.03, 2.1, 0.03, m.solid('#e5e7ea'), -0.15, y0 + 1.05, z));
  g.add(box(0.04, 0.04, 0.55, m.solid('#e5e7ea'), -0.15, y0 + 2.1, -1.45));
  // vasos de planta junto à parede, no patamar
  for (const [x, z] of [[-0.55, 1.5], [-0.55, -1.0], [-1.5, 1.7]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.4, 10), m.solid('#8a8f94'));
    pot.position.set(x, y0 + 0.2, z);
    g.add(pot);
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.75, 6), m.solid('#2e7d3a'));
    leaf.position.set(x, y0 + 0.78, z);
    g.add(leaf);
  }
  return g;
}

function car(x, z, rot, color) {
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color });
  g.add(box(4.1, 0.8, 1.75, body, 0, 0.7, 0));
  g.add(box(2.2, 0.65, 1.6, new THREE.MeshLambertMaterial({ color: '#2b3038' }), -0.2, 1.4, 0));
  for (const dx of [-1.3, 1.3]) for (const dz of [-0.85, 0.85]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10), new THREE.MeshLambertMaterial({ color: '#111' }));
    w.rotation.x = Math.PI / 2; w.position.set(dx, 0.32, dz); g.add(w);
  }
  g.position.set(x, 0, z); g.rotation.y = rot;
  return g;
}

function lamp(x, z) {
  const g = new THREE.Group();
  g.add(box(0.14, 5, 0.14, metal, x, 2.5, z));
  g.add(box(0.15, 0.6, 0.15, yellow, x, 0.9, z));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff3c4' }));
  bulb.position.set(x, 5.1, z); g.add(bulb);
  return g;
}

function surroundings(m) {
  const g = new THREE.Group();
  g.name = 'entorno';
  const cols = ['#6b6e72', '#9aa0a6', '#8c2f2f', '#d8d8d8', '#2e3a4a', '#6b6e72'];
  [[-29, -10, 0.2], [-29, -6.5, -0.1], [-29, 8, 0.1], [-29, 11.5, 0], [-8, -12, Math.PI / 2], [-5, 10, Math.PI / 2], [-20, 11, 0]].forEach(([x, z, r], i) => g.add(car(x, z, r, cols[i % cols.length])));
  g.add(lamp(-10, -6)); g.add(lamp(-27, 4)); g.add(lamp(-6, 9));
  g.add(slab(-34, -0.2, 0, 3.2, -14.4, -14.2, m.solid('#8a8d90'))); // muro ao fundo
  return g;
}

export function buildExterior() {
  const m = makeMaterials();
  const root = new THREE.Group();
  root.name = 'externo';
  root.add(ground(m), tent(m), desk(m), trampoline(), tree(), ramp(m), gate(m), surroundings(m));
  return root;
}
