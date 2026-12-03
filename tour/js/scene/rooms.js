// Decoração de cada sala (sem pessoas). Coordenadas no mesmo sistema do prédio.
import * as THREE from 'three';
import { ROOMS, PALETTE, WALL_HEIGHT as H } from '../data/plan.js';
import { makeMaterials, slab, box, blob, textPlane, rng } from './materials.js';
import { oficinaMural, ninhoMural, arcaMural, arcaLogo } from './paint.js';

const m = makeMaterials();
const S = (c) => m.solid(c);
const white = S('#f4f4f2');
const glowBlue = new THREE.MeshBasicMaterial({ color: '#37a8ff' });
const black = S('#1b1c20');

const chair = (g, x, z, color) => {
  g.add(box(0.32, 0.04, 0.32, S(color), x, 0.28, z));
  g.add(box(0.32, 0.3, 0.04, S(color), x, 0.45, z - 0.16));
  g.add(box(0.04, 0.26, 0.04, S('#555'), x - 0.13, 0.13, z - 0.13));
  g.add(box(0.04, 0.26, 0.04, S('#555'), x + 0.13, 0.13, z + 0.13));
};
const table = (g, x, z, w, d) => {
  g.add(box(w, 0.04, d, S('#f2f3f5'), x, 0.5, z));
  g.add(box(0.05, 0.48, d - 0.1, S('#666'), x - w / 2 + 0.1, 0.24, z));
  g.add(box(0.05, 0.48, d - 0.1, S('#666'), x + w / 2 - 0.1, 0.24, z));
};
const tv = (g, x, y, z, rot) => {
  const t = box(0.9, 0.5, 0.04, black, x, y, z);
  t.rotation.y = rot;
  g.add(t);
};
const cubby = (g, x, y, z, w, h, d, color = '#f6f6f4') => {
  g.add(box(w, h, d, S(color), x, y, z));
  for (let i = 1; i < 3; i++) g.add(box(w + 0.01, 0.015, d + 0.01, S('#d4d4d0'), x, y - h / 2 + (h * i) / 3, z));
};
// Mural pintado na parede do fundo; devolve false quando não há canvas (Node).
const mural = (g, tex, w, h, x, y, z, rot) => {
  if (!tex) return false;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex }));
  p.position.set(x, y, z);
  p.rotation.y = rot;
  g.add(p);
  return true;
};
const label = (g, text, w, h, x, y, z, rot, opts) => {
  const p = textPlane(text, w, h, opts);
  p.position.set(x, y, z);
  p.rotation.y = rot;
  g.add(p);
};

// dir = +1 para sala da direita (parede do fundo em z+), −1 para esquerda
function frame(r) {
  const B = r.bounds, dir = r.side === 'left' ? -1 : 1;
  const back = dir * 4.88;           // face interna da parede do fundo (z)
  const front = dir * 1.12;          // face interna da parede do corredor
  const rot = dir === 1 ? Math.PI : 0; // plano na parede do fundo olhando para o corredor
  return { B, dir, back, front, rot, cx: (B.x0 + B.x1) / 2 };
}

// guirlanda de papel colorido atravessando o teto
const garland = (g, x0, x1, z, y = 2.55) => {
  const cols = [PALETTE.rosa, PALETTE.amarelo, PALETTE.azul, PALETTE.verde, PALETTE.laranja];
  for (let x = x0, i = 0; x < x1; x += 0.18, i++) g.add(box(0.12, 0.1, 0.03, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }), x, y - Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 0.15, z));
};
// cartaz colorido na parede
const poster = (g, color, x, y, z, w, h, rot) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color }));
  p.position.set(x, y, z); p.rotation.y = rot; g.add(p);
};

const decorators = {
  culto(g, f) {
    const { B } = f;
    const carpet = S('#9ea5ad');
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, 0.02, B.z0 + 0.1, B.z1 - 0.1, carpet)); // carpete cinza
    // Palco ocupando toda a ponta da sala (parede x0), de parede a parede, com paredes pretas e o telão.
    const sx1 = B.x0 + 2.1, pz0 = -4.9, pz1 = -1.1;
    g.add(slab(B.x0 + 0.02, sx1, 0, 0.3, pz0, pz1, S('#8d949b')));          // plataforma
    g.add(slab(B.x0, B.x0 + 0.02, 0, H, pz0, pz1, black));                  // parede preta da ponta
    g.add(slab(B.x0, sx1 + 0.2, 0, H, -4.9, -4.88, black));                 // canto do fundo, também preto
    g.add(slab(B.x0, sx1 + 0.2, 0, H, -1.12, -1.1, black));                 // canto do corredor, também preto
    const t = box(1.3, 0.75, 0.05, black, B.x0 + 0.06, 1.8, -3.0);          // telão voltado para a sala
    t.rotation.y = Math.PI / 2; g.add(t);
    for (const z of [-4.5, -1.5]) g.add(box(0.35, 0.55, 0.4, black, B.x0 + 0.25, 2.3, z)); // caixas de som
    g.add(box(0.05, 0.05, 3.4, black, B.x0 + 1.0, H - 0.25, -3.0));         // barra de refletores
    for (const z of [-4.2, -3.0, -1.8]) { // refletores PAR
      const par = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 12), black);
      par.position.set(B.x0 + 1.0, H - 0.4, z); g.add(par);
    }
    for (const z of [-2.2, -3.0, -3.8]) { // microfones com pedestal
      g.add(box(0.03, 1.3, 0.03, black, B.x0 + 1.3, 0.95, z));
      g.add(box(0.02, 0.02, 0.5, black, B.x0 + 1.3, 0.32, z));
    }
    g.add(box(0.35, 0.5, 0.35, S('#b8854f'), B.x0 + 0.7, 0.55, -3.6));      // cajón
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16), S('#f2f0e6'));
    drum.position.set(B.x0 + 0.6, 0.75, -4.5); g.add(drum);                 // barril colorido
    [['#3cc6b0', 0.3], ['#f2d230', 0.55], ['#7a3fb0', 0.8]].forEach(([c, y]) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.12, 16), S(c)); band.position.set(B.x0 + 0.6, y + 0.3, -4.5); g.add(band);
    });
    // Mesa de som preta na outra ponta, perto da parede do fundo e alinhada com a porta:
    // a lateral fica de frente para a porta e a frente da mesa olha para o telão.
    const dx0 = 7.2, dx1 = 7.9, dz0 = -4.6, dz1 = -2.9;
    g.add(slab(dx0, dx1, 0, 1.0, dz0, dz1, black));
    g.add(slab(dx0 - 0.02, dx1 + 0.02, 1.0, 1.03, dz0 - 0.02, dz1 + 0.02, S('#2a2b2e'))); // tampo de granito
    g.add(box(0.3, 0.05, 0.45, S('#222'), dx0 + 0.25, 1.07, -3.75));          // mesa de som (mixer)
    g.add(box(0.3, 0.04, 0.3, S('#f2c82e'), 8.08, 0.3, -3.75));              // cadeirinha amarela atrás da mesa
    g.add(box(0.04, 0.3, 0.3, S('#f2c82e'), 8.24, 0.47, -3.75));
    // Nicho de cubículos com monitor e cadeirinhas empilhadas, na parede da ponta, entre a mesa e a porta.
    cubby(g, 8.15, 1.7, -2.15, 0.3, 0.8, 1.4, '#f0e9dc');
    g.add(box(0.05, 0.25, 0.4, black, 8.27, 2.3, -2.15));
    [['#4b2aa0', -2.6], ['#9ad4e0', -2.15], ['#4b2aa0', -1.7]].forEach(([c, z]) => {
      for (let i = 0; i < 6; i++) g.add(box(0.3, 0.07, 0.3, S(i % 2 ? '#5fb89a' : c), 8.1, 0.08 + i * 0.07, z));
      g.add(box(0.04, 0.3, 0.3, S(c), 8.25, 0.5, z));
    });
    g.add(box(0.9, 0.3, 0.2, S('#f4f4f2'), 4.5, 2.3, -4.78)); // ar-condicionado
    g.add(box(B.x1 - B.x0 - 0.3, 0.25, 0.3, S('#f4f4f2'), f.cx, H - 0.12, -3.3)); // viga no teto
  },
  ninho(g, f) {
    const { B, dir, back } = f;
    label(g, 'Antes mesmo de formá-lo no ventre,\neu o escolhi. Jeremias 1:5', 2.6, 0.7, B.x0 + 1.9, 1.7, -4.86, 0, { fg: '#4a3a2c', font: 'bold 40px sans-serif' });
    const r = rng(11);
    if (!mural(g, ninhoMural(5.4, 2.6), 5.4, 2.6, f.cx, 1.4, -4.865, 0)) {
      [[PALETTE.verde, 0.6], ['#e9c07a', 1.0], ['#f4a58a', 0.8]].forEach(([c, s], i) => {
        const b = blob(c, 0.9 * s + 0.3, 0.7 * s + 0.2); b.position.set(B.x0 + 0.9 + i * 1.6, 0.8 + r() * 0.3, -4.86); g.add(b);
      });
    }
    for (const x of [B.x0 + 0.9, B.x0 + 2.4]) g.add(box(0.7, 0.9, 1.3, white, x, 0.45, -4.1)); // berços
    g.add(box(0.7, 0.7, 0.7, S('#2a56c6'), B.x0 + 3.3, 0.35, -4.4)); // poltrona azul
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, 0.02, B.z0 + 0.1, B.z1 - 0.1, S('#efe9dc'))); // piso bege claro
    // berços brancos encostados na parede esquerda
    for (let i = 0; i < 3; i++) {
      const z = -1.9 - i * 0.95;
      g.add(box(0.7, 0.55, 0.85, white, B.x0 + 0.5, 0.3, z));
      g.add(box(0.7, 0.35, 0.05, white, B.x0 + 0.5, 0.85, z - 0.43));
      g.add(box(0.7, 0.3, 0.05, white, B.x0 + 0.5, 0.8, z + 0.43));
    }
    // poltronas azuis
    for (const dz of [0, 0.7]) g.add(box(0.6, 0.75, 0.6, S('#2a56c6'), B.x0 + 0.5, 0.38, -4.6 + dz * 0));
    g.add(box(0.55, 0.65, 0.55, S('#2a56c6'), B.x0 + 1.25, 0.33, -4.6));
    // cercadinho de varetas coloridas com tapete de EVA e casinha-estante
    const colors = ['#e8c21a', '#3a8de0', '#e85a5a', '#47b36a', '#f08fb8'];
    const fx0 = 11.6, fx1 = B.x1 - 0.1, fz = -2.2;
    for (let x = fx0; x <= fx1; x += 0.14) g.add(box(0.035, 0.62, 0.035, S(colors[Math.floor((x - fx0) / 0.14) % 5]), x, 0.31, fz));
    for (let z = fz - 0.14; z > -4.7; z -= 0.14) g.add(box(0.035, 0.62, 0.035, S(colors[Math.floor((fz - z) / 0.14) % 5]), fx0, 0.31, z));
    g.add(slab(fx0, fx1, 0.6, 0.66, fz - 0.02, fz + 0.02, S('#f2d230')));
    g.add(slab(fx0 - 0.02, fx0 + 0.02, 0.6, 0.66, -4.7, fz, S('#f2d230')));
    [['#d63a2f', 0], ['#3a8de0', 1], ['#47b36a', 2], ['#f2d230', 3]].forEach(([c, i]) => {
      const cx = fx0 + 0.6 + (i % 2) * 0.9, cz = -2.7 - Math.floor(i / 2) * 0.9;
      g.add(slab(cx - 0.45, cx + 0.45, 0, 0.03, cz - 0.45, cz + 0.45, S(c)));
    });
    g.add(box(0.8, 1.1, 0.35, white, B.x1 - 0.6, 0.55, -4.65)); // estante em forma de casinha
    g.add(box(0.7, 0.9, 0.05, S('#f0e8d8'), B.x1 - 0.6, 0.6, -4.5));
    g.add(box(0.7, 0.45, 0.7, S('#8a8f95'), 12.5, 0.23, -4.5)); // cercadinho de bolinhas
    for (let i = 0; i < 8; i++) {
      const sph = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), S(['#e85a5a', '#3a8de0', '#f2c230', '#47b36a'][i % 4]));
      sph.position.set(12.3 + (i % 4) * 0.12, 0.5, -4.4 - Math.floor(i / 4) * 0.2); g.add(sph);
    }
    g.add(box(0.2, 0.25, 0.8, S('#f1f1ee'), B.x1 - 0.2, 2.3, -3.4)); // ar-condicionado
    label(g, 'ninho', 0.9, 0.35, B.x1 - 0.14, 1.9, -2.6, Math.PI / 2, { fg: '#e46f86', font: 'bold 80px sans-serif' });
    tv(g, B.x1 - 1.6, 1.6, -4.84, 0);
  },
  oficina(g, f) {
    const { B } = f;
    const mc = [PALETTE.verde, PALETTE.azul, PALETTE.rosa, PALETTE.laranja];
    if (!mural(g, oficinaMural(5.4, 2.4), 5.4, 2.4, f.cx, 1.4, 4.865, Math.PI)) {
      mc.forEach((c, i) => { const b = blob(c, 0.9, 0.35); b.position.set(B.x0 + 0.8 + i * 1.3, 1.1 + (i % 2) * 0.5, 4.86); b.rotation.y = Math.PI; g.add(b); });
    }
    table(g, B.x0 + 1.5, 3.2, 1.8, 0.7);
    table(g, B.x0 + 1.5, 2.1, 1.8, 0.7);
    const cc = ['#d63a2f', '#b5d334', '#17a2b8'];
    for (let i = 0; i < 6; i++) chair(g, B.x0 + 0.8 + (i % 3) * 0.7, i < 3 ? 3.7 : 1.6, cc[i % 3]);
    cubby(g, B.x1 - 0.4, 1.5, 3.2, 0.4, 1.3, 1.6);
    tv(g, B.x0 + 4.3, 1.7, 4.84, 0);
    g.add(box(0.9, 0.08, 0.5, S('#4a4744'), B.x0 + 4.6, 0.95, 4.65)); // bancada de granito flutuante
    g.add(box(0.4, 0.1, 0.3, white, B.x0 + 4.6, 1.04, 4.65)); // cuba
    g.add(box(0.4, 0.45, 0.4, S('#c8281e'), B.x1 - 0.4, 0.23, 4.5)); // lixeira vermelha
    g.add(box(0.35, 2.2, 0.35, S('#2a2b2e'), B.x1 - 0.3, 1.1, 2.4)); // coluna de tijolinho preto
    cubby(g, B.x0 + 1.4, 2.0, 4.72, 1.8, 0.7, 0.35); // nicho de cubículos brancos

    poster(g, '#7fd4f0', B.x0 + 3.5, 1.5, 4.84, 0.5, 0.6, Math.PI);
    poster(g, '#f08a3c', B.x0 + 5.1, 1.5, 4.84, 0.6, 0.7, Math.PI);
    poster(g, '#f2d230', B.x1 - 0.14, 1.0, 3.2, 0.7, 0.9, -Math.PI / 2);
    garland(g, B.x0 + 0.3, B.x1 - 0.3, 3.0);
  },
  brincar(g, f) {
    const { B } = f;
    const pink = '#e89aa8';
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, 0.02, B.z0 + 0.1, B.z1 - 0.1, S('#e9e5d8'))); // piso bege claro
    g.add(box(B.x1 - B.x0 - 0.3, 0.25, 0.3, S('#f4f4f2'), f.cx, H - 0.12, 3.0)); // viga no teto
    // parede dos armários: nichos abertos, armários suspensos e armário alto com prateleira de brinquedos
    g.add(box(1.7, 0.5, 0.35, white, B.x0 + 1.2, 2.1, 4.7));
    ['#f2823a', '#2a2a2e', '#e8e0d0'].forEach((c, i) => g.add(box(0.5, 0.12, 0.25, S(c), B.x0 + 0.7 + i * 0.5, 1.95 + (i % 2) * 0.28, 4.7)));
    g.add(box(2.0, 0.5, 0.35, white, B.x0 + 3.2, 2.1, 4.7));
    g.add(box(0.9, 2.2, 0.5, white, B.x1 - 0.7, 1.1, 4.65));
    g.add(box(0.5, 0.7, 0.3, S('#f0ebe0'), B.x1 - 1.3, 0.4, 4.7)); // prateleira com carrinhos e bichinhos
    ['#f2c21a', '#d63a2f', '#9a5a2a'].forEach((c, i) => g.add(box(0.12, 0.1, 0.18, S(c), B.x1 - 1.45 + i * 0.15, 0.55, 4.7)));
    // duas mesinhas dobráveis baixas com cadeirinhas rosa sob os armários
    table(g, B.x0 + 0.9, 4.55, 1.4, 0.55);
    table(g, B.x0 + 2.6, 4.55, 1.4, 0.55);
    for (const x of [B.x0 + 0.6, B.x0 + 1.1, B.x0 + 2.7]) chair(g, x, 4.05, pink);
    tv(g, B.x0 + 0.14, 1.5, 3.9, Math.PI / 2); // TV na parede lateral
    // fitas de papel crepom penduradas no teto
    [['#f08fb8', 7.5, 3.5], ['#f2d230', 8.6, 2.6], ['#2f9be0', 9.6, 3.8], ['#f08a5a', 7.0, 2.8]].forEach(([c, x, z]) => g.add(box(0.07, 0.7, 0.02, new THREE.MeshBasicMaterial({ color: c }), x, H - 0.4, z)));
  },
  arca(g, f) {
    const { B } = f;
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, 0.02, B.z0 + 0.1, B.z1 - 0.1, S('#eeece4'))); // piso claro
    // parede do fundo: animais em linha preta, ar-condicionado e mesas baixas com cadeirinhas pastel
    mural(g, arcaMural(5.4, 2.4), 5.4, 2.4, f.cx, 1.4, 4.865, Math.PI);
    g.add(box(0.9, 0.25, 0.2, S('#f4f4f2'), f.cx - 0.3, 2.4, 4.78));
    [B.x0 + 1.1, B.x0 + 2.7, B.x0 + 4.3].forEach((x) => {
      table(g, x, 4.35, 1.4, 0.55);
      chair(g, x - 0.35, 3.95, '#9ad4e0'); chair(g, x + 0.35, 3.95, '#e8a0a8');
    });
    // parede da direita: logo "arca" entre dois armários brancos com nichos de brinquedos
    const lg = arcaLogo(1.6, 0.8);
    if (lg) mural(g, lg, 1.6, 0.8, B.x1 - 0.11, 1.55, 3.0, -Math.PI / 2);
    else label(g, 'arca', 1.0, 0.5, B.x1 - 0.12, 1.4, 3.0, -Math.PI / 2, { fg: '#1f8fd0', font: 'bold 80px sans-serif' });
    for (const z of [1.8, 4.2]) {
      cubby(g, B.x1 - 0.25, 1.6, z, 0.4, 1.0, 0.9, '#f6f6f4');
      g.add(box(0.4, 0.9, 0.9, white, B.x1 - 0.25, 0.55, z));
    }
    g.add(box(0.4, 0.1, 0.9, S('#e8c21a'), B.x1 - 0.25, 2.2, 4.2)); // colchonetes no topo do armário
    g.add(box(0.2, 0.5, 0.2, S('#f08fb8'), B.x1 - 0.2, 2.35, 1.8)); // brinquedo rosa
    tv(g, B.x0 + 0.14, 1.6, 2.9, Math.PI / 2);
    // pilha de placas de EVA (verde-água e rosa) no canto
    for (let i = 0; i < 6; i++) g.add(box(0.6, 0.04, 0.6, S(i % 2 ? '#f08fb8' : '#2fcf9a'), B.x0 + 0.5, 0.05 + i * 0.045, 1.8));
    // corrente de papel colorido pendurada do teto
    for (let i = 0; i < 12; i++) g.add(box(0.07, 0.1, 0.03, new THREE.MeshBasicMaterial({ color: [PALETTE.rosa, PALETTE.amarelo, PALETTE.azul, PALETTE.verde, PALETTE.laranja][i % 5] }), B.x0 + 3.5, H - 0.1 - i * 0.12, 3.3));
  },
  generico(g, f) { // banheiro, farol, apoio: modelo simples
    const { B, dir } = f;
    g.add(slab(B.x0 + 0.3, B.x1 - 0.3, 0, 0.02, B.z0 + 0.5, B.z1 - 0.5, S('#cfd8e0')));
    g.add(box(0.5, 1.0, 0.4, white, f.cx, 0.5, dir * 4.6));
  },
};

export function decorateRooms(building) {
  for (const r of ROOMS) {
    const g = building.getObjectByName(r.id);
    if (!g) continue;
    const deco = new THREE.Group();
    deco.name = 'decoracao';
    (decorators[r.id] || decorators.generico)(deco, frame(r));
    g.add(deco);
  }
}
