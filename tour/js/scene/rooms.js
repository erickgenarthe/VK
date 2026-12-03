// Decoração de cada sala (sem pessoas). Coordenadas no mesmo sistema do prédio.
import * as THREE from 'three';
import { ROOMS, PALETTE, WALL_HEIGHT as H } from '../data/plan.js';
import { makeMaterials, slab, box, blob, textPlane, rng } from './materials.js';
import { oficinaMural, ninhoMural, arcaMural } from './paint.js';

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
    // palco baixo com paredes pretas no canto do fundo
    const sx0 = B.x0 + 0.3, sx1 = B.x0 + 5.4;
    g.add(slab(sx0, sx1, 0, 0.3, -4.9, -3.7, S('#8d949b')));
    g.add(slab(sx0, sx1, 0, H, -4.9, -4.88, black));
    g.add(slab(sx0, sx0 + 0.02, 0, H, -4.9, -3.7, black));
    g.add(slab(sx1 - 0.02, sx1, 0, 1.5, -4.9, -3.7, black));
    tv(g, B.x0 + 2.8, 1.9, -4.84, 0);
    for (const x of [sx0 + 0.3, sx1 - 0.3]) g.add(box(0.4, 0.55, 0.35, black, x, 2.1, -4.7)); // caixas de som
    for (const x of [sx0 + 1.6, sx0 + 3.2, sx0 + 4.2]) { // microfones com pedestal
      g.add(box(0.03, 1.3, 0.03, black, x, 0.95, -4.3));
      g.add(box(0.5, 0.02, 0.02, black, x, 0.32, -4.3));
    }
    g.add(box(0.35, 0.5, 0.35, S('#b8854f'), sx0 + 2.6, 0.55, -4.6)); // cajón
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16), S('#f2f0e6'));
    drum.position.set(sx0 + 0.6, 0.75, -4.55); g.add(drum); // barril colorido "Kids"
    [['#3cc6b0', 0.3], ['#f2d230', 0.55], ['#7a3fb0', 0.8]].forEach(([c, y]) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.12, 16), S(c)); band.position.set(sx0 + 0.6, y + 0.3, -4.55); g.add(band);
    });
    // mesa de som preta, em frente ao palco, e cadeirinha amarela
    g.add(box(1.9, 1.0, 0.8, black, B.x0 + 6.2, 0.5, -3.1));
    g.add(box(0.4, 0.45, 0.04, S('#222'), B.x0 + 6.0, 1.1, -3.3));
    chair(g, B.x0 + 6.9, -2.6, '#f2c82e');
    // nicho de cubículos com monitor, cadeirinhas empilhadas (roxo, azul-claro, verde) ao lado da porta
    cubby(g, B.x0 + 2.4, 1.7, -1.3, 1.6, 0.8, 0.3, '#f0e9dc');
    g.add(box(0.4, 0.25, 0.05, black, B.x0 + 2.4, 2.3, -1.2));
    [['#4b2aa0', 1.9], ['#9ad4e0', 2.3], ['#4b2aa0', 2.7]].forEach(([c, x]) => {
      for (let i = 0; i < 6; i++) g.add(box(0.3, 0.07, 0.3, S(i % 2 ? '#5fb89a' : c), B.x0 + x, 0.08 + i * 0.07, -1.4));
      g.add(box(0.3, 0.3, 0.04, S(c), B.x0 + x, 0.5, -1.55));
    });
    g.add(box(0.2, 0.3, 0.9, S('#f4f4f2'), B.x1 - 0.2, 2.3, -3.0)); // ar-condicionado
    for (const x of [1.5, 6.8]) { // refletores PAR no teto
      const par = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 12), black);
      par.position.set(B.x0 + x, H - 0.15, -3.8); g.add(par);
    }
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
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, 0.03, B.z0 + 0.1, B.z1 - 0.1, S('#2fcf9a'))); // tatame verde
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
      if ((i + j) % 2 === 0) continue;
      g.add(slab(B.x0 + 0.1 + i * 0.6, B.x0 + 0.7 + i * 0.6, 0.03, 0.035, B.z0 + 0.1 + j * 0.6, B.z0 + 0.7 + j * 0.6, S('#f08fb8')));
    }
    if (!mural(g, arcaMural(2.4, 1.4), 2.4, 1.4, B.x0 + 1.5, 1.5, 4.865, Math.PI)) {
      const w = blob(PALETTE.azul, 0.9, 0.35); w.position.set(B.x0 + 1.1, 1.5, 4.86); w.rotation.y = Math.PI; g.add(w);
      label(g, 'arca', 1.0, 0.5, B.x0 + 1.1, 1.4, 4.85, Math.PI, { fg: '#1f8fd0', font: 'bold 80px sans-serif' });
    }
    table(g, B.x0 + 4.6, 1.8, 1.6, 0.7);
    table(g, B.x0 + 4.6, 3.0, 1.6, 0.7);
    for (let i = 0; i < 6; i++) chair(g, B.x0 + 4.1 + (i % 3) * 0.5, i < 3 ? 2.35 : 3.65, ['#7fa7d8', '#9a63c4', '#e68fb0'][i % 3]);
    cubby(g, B.x0 + 2.6, 1.0, 4.5, 1.0, 1.9, 0.5); // armário com brinquedos
    for (let i = 0; i < 4; i++) g.add(box(0.2, 0.2, 0.2, S(['#e85a5a', '#3a8de0', '#f2c230', '#47b36a'][i]), B.x0 + 2.3 + i * 0.25, 2.05, 4.5));
    tv(g, B.x1 - 1.0, 1.7, 4.84, 0);
    for (let i = 0; i < 3; i++) g.add(box(0.8, 0.07, 0.4, S(['#1d5fb8', '#f2c230', '#2e9e4f'][i]), B.x0 + 2.6, 2.1 + i * 0.07, 4.5)); // colchonetes sobre o armário
    for (let i = 0; i < 7; i++) { const b = blob(PALETTE.azul, 0.7, 0.5); b.position.set(B.x1 - 0.12, 0.5 + (i % 2) * 0.15, 1.6 + i * 0.45); b.rotation.y = -Math.PI / 2; g.add(b); } // onda azul na parede
    garland(g, B.x0 + 0.3, B.x1 - 0.3, 2.4);
  },
  banheiro(g, f) {
    const { B } = f;
    const granite = S('#5d5650'), glass = S('#c9e6d6'), tile = S('#f1f0ea'), wallM = S('#eeede8');
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, H, -4.9, -4.88, tile)); // azulejo branco no fundo
    // corredorzinho de entrada: paredes laterais fecham o trecho até a porta interna
    g.add(slab(B.x0 + 0.1, 15.1, 0, H, -3.3, -1.1, wallM));
    g.add(slab(16.1, B.x1 - 0.1, 0, H, -3.3, -1.1, wallM));
    g.add(slab(15.1, 16.1, 0, 0.03, -3.32, -3.2, S('#9a9388'))); // soleira de granito da porta interna
    g.add(slab(15.1, 16.1, 0, 0.03, -1.3, -1.1, S('#9a9388'))); // soleira de granito na entrada
    g.add(box(0.05, 2.1, 0.9, S('#e9e8e2'), 15.1, 1.05, -3.3)); // porta interna aberta
    g.add(slab(15.45, 15.75, H - 0.02, H, -2.3, -2.0, new THREE.MeshBasicMaterial({ color: '#ffffff' }))); // luminária
    g.add(box(0.02, 0.12, 0.08, white, 15.14, 1.2, -1.6)); // interruptor
    // boxes de frente para a porta: portas de vidro fosco verde entre divisórias altas de granito
    [14.25, 14.9, 15.55].forEach((x) => g.add(box(0.06, 2.0, 0.5, granite, x, 1.0, -4.6)));
    [14.58, 15.22].forEach((x, i) => {
      g.add(box(0.6, 1.9, 0.03, glass, x, 0.95, -4.35));
      g.add(box(0.12, 0.17, 0.02, i ? S('#d9482b') : S('#1f5fbf'), x, 1.45, -4.33)); // cartaz masculino/feminino
    });
    // pias na parede da direita: bancada de granito, cubas, espelho e saboneteira
    const gx = B.x1 - 0.1;
    g.add(slab(gx - 0.01, gx, 0.9, 2.3, -4.8, -3.4, S('#cdd6da'))); // espelho
    g.add(box(0.55, 0.06, 1.5, granite, B.x1 - 0.4, 0.82, -4.1));
    g.add(box(0.05, 0.3, 1.5, granite, gx - 0.03, 0.98, -4.1));
    for (let i = 0; i < 3; i++) {
      const z = -3.65 - i * 0.45;
      g.add(box(0.38, 0.14, 0.4, white, B.x1 - 0.4, 0.92, z)); // cuba retangular
      g.add(box(0.04, 0.22, 0.04, S('#c9ced2'), B.x1 - 0.2, 1.05, z)); // torneira
    }
    g.add(box(0.12, 0.28, 0.2, S('#222'), gx - 0.06, 1.5, -3.6)); // dispensador de papel
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0.0, 0.025, B.z0 + 0.1, B.z1 - 0.1, S('#efeee6')));
    g.add(box(0.35, 0.28, 0.3, S('#9ad24a'), 16.2, 0.14, -4.0)); // banquinho verde
    g.add(box(0.35, 0.55, 0.35, S('#2b2b2e'), B.x1 - 0.45, 0.28, -3.4)); // lixeira
  },
  farol(g, f) {
    const { B } = f;
    const gray = S('#8f969c');
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, H, -4.9, -4.88, gray));
    g.add(slab(B.x1 - 0.12, B.x1 - 0.1, 0, H, B.z0 + 0.1, B.z1 - 0.1, gray));
    g.add(slab(B.x0 + 0.1, B.x0 + 0.12, 0, H, B.z0 + 0.1, B.z1 - 0.1, gray));
    const tiles = ['#d63a2f', '#f2d230', '#2d6fd0', '#2fb36a', '#3a8de0', '#d63a2f'];
    tiles.forEach((c, i) => {
      const cx = B.x0 + 0.6 + (i % 3) * 0.55, cz = -4.6 + Math.floor(i / 3) * 0.55;
      g.add(slab(cx - 0.27, cx + 0.27, 0.0, 0.03, cz - 0.27, cz + 0.27, S(c)));
    }); // tapete de EVA em quebra-cabeça
    g.add(box(0.7, 0.2, 0.28, S('#e8a640'), B.x0 + 0.5, 0.15, -4.4)); // almofadas estampadas
    g.add(box(0.7, 0.2, 0.28, S('#2d6fd0'), B.x0 + 0.5, 0.15, -4.1));
    g.add(box(0.03, 0.6, 0.03, black, B.x0 + 1.6, 2.5, -3.7)); // pendente em peças de quebra-cabeça
    g.add(box(0.12, 0.35, 0.12, white, B.x0 + 1.6, 2.2, -3.7));
    tv(g, B.x0 + 0.14, 1.5, -2.8, Math.PI / 2);
    g.add(box(0.35, 0.05, 0.9, white, B.x0 + 0.3, 1.95, -2.8)); // prateleira branca com borda azul
    g.add(box(0.8, 0.25, 0.2, S('#f1f1ee'), B.x0 + 1.5, 2.3, -4.78)); // ar-condicionado
    // estante organizadora branca com caixas coloridas e puff preto
    g.add(box(0.9, 0.55, 0.3, white, B.x1 - 1.1, 0.3, -4.7));
    ['#d63a2f', '#2d6fd0', '#2fb36a', '#f2d230'].forEach((c, i) => g.add(box(0.2, 0.15, 0.22, S(c), B.x1 - 1.4 + i * 0.22, 0.4, -4.7)));
    g.add(box(0.45, 0.4, 0.45, S('#232428'), B.x1 - 0.5, 0.2, -3.7)); // puff
    g.add(box(0.06, 1.2, 0.6, S('#1f6b78'), B.x0 + 0.2, 0.6, -3.5)); // colchonete encostado na parede
    g.add(box(0.35, 0.4, 0.35, S('#2a4fb0'), B.x0 + 0.95, 0.2, -4.7)); // caixa azul de brinquedos
    // prateleira com borda azul e dardo na parede direita
    g.add(box(0.3, 0.05, 0.9, white, B.x1 - 0.25, 1.9, -3.9));
    g.add(box(0.32, 0.02, 0.9, S('#2d6fd0'), B.x1 - 0.25, 1.88, -3.9));
    const dart = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 16), S('#222'));
    dart.rotation.z = Math.PI / 2; dart.position.set(B.x1 - 0.14, 1.4, -3.9); g.add(dart);
    label(g, 'EU VEJO UMA\nIGREJA INCLUSIVA', 0.6, 0.8, B.x1 - 0.13, 1.5, -2.2, -Math.PI / 2, { bg: '#d9482b', fg: '#fff', font: 'bold 46px sans-serif' });
  },
  apoio(g, f) {
    const { B } = f;
    const yellow = S('#f2c21a'), blk = S('#1d1f23'), gray = S('#cfd2d4');
    g.add(slab(B.x0 + 0.1, B.x0 + 0.12, 0, H, B.z0 + 0.1, B.z1 - 0.1, yellow)); // paredes laterais amarelas
    g.add(slab(B.x1 - 0.12, B.x1 - 0.1, 0, H, B.z0 + 0.1, B.z1 - 0.1, yellow));
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, H, 4.88, 4.9, blk)); // parede do fundo preta (lousa)
    g.add(slab(B.x0 + 0.1, B.x1 - 0.1, 0, 0.02, B.z0 + 0.1, B.z1 - 0.1, S('#f1f0ea')));
    g.add(box(0.8, 0.25, 0.2, S('#efe6c8'), B.x0 + 1.4, 2.3, 4.78)); // ar-condicionado
    g.add(box(1.6, 0.35, 0.8, blk, f.cx, 0.17, 4.5)); // plataforma preta acolchoada
    g.add(box(0.3, 0.2, 0.3, S('#e8c21a'), f.cx - 0.3, 0.45, 4.5)); // caixa de brinquedos
    // armários cinza de duas portas na parede direita
    for (let i = 0; i < 3; i++) g.add(box(0.5, 1.6, 0.8, gray, B.x1 - 0.4, 0.8, 1.9 + i * 0.85));
    g.add(slab(B.x1 - 0.5, B.x1 - 0.12, 1.9, 1.95, 3.6, 4.85, blk)); // prateleira alta preta
    [['#2aa86a', 4.1], ['#e8798a', 4.5], ['#f2c21a', 4.75]].forEach(([c, z]) => g.add(box(0.3, 0.3, 0.3, S(c), B.x1 - 0.32, 2.1, z)));
    // estante de plástico preta com caixas na parede esquerda
    for (let i = 0; i < 4; i++) g.add(box(0.5, 0.03, 1.4, blk, B.x0 + 0.4, 0.3 + i * 0.5, 2.9));
    for (const z of [2.3, 3.5]) g.add(box(0.04, 1.8, 0.04, blk, B.x0 + 0.65, 0.9, z));
    ['#f4f1e6', '#7fb3e8', '#e5d4a8'].forEach((c, i) => g.add(box(0.4, 0.3, 0.5, S(c), B.x0 + 0.4, 0.5 + i * 0.5, 2.9)));
    g.add(box(0.3, 0.4, 0.3, blk, B.x0 + 0.5, 0.2, 1.7)); // lixeira preta
    g.add(box(0.4, 0.4, 0.4, white, B.x1 - 0.6, 0.2, 4.2)); // cadeira de plástico branca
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
