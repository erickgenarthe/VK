// Prédio: corredor + oito salas vazias, com vãos de porta e murais coloridos.
import * as THREE from 'three';
import { CORRIDOR, ROOMS, PALETTE, WALL_HEIGHT as H } from '../data/plan.js';
import { makeMaterials, slab, box, blob, textPlane, rng } from './materials.js';
import { corridorWallTexture, floorTexture, logoTexture } from './paint.js';

const T = 0.2; // espessura das paredes

/** Material de piso com placas de porcelanato (navegador) ou cor lisa (Node). */
function floorMaterial(m, lengthM, widthM) {
  const tex = floorTexture(lengthM, widthM);
  return tex ? new THREE.MeshLambertMaterial({ map: tex }) : m.floor;
}
/** Plano com textura pintada, sobre a face de uma parede. */
function overlay(tex, w, h, x, y, z, rotY) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true }));
  p.position.set(x, y, z);
  p.rotation.y = rotY;
  return p;
}
const DOOR_H = 2.1;
const MURAL_COLORS = [PALETTE.azul, PALETTE.verde, PALETTE.roxo, PALETTE.laranja, PALETTE.amarelo, PALETTE.rosa];

/** Parede ao longo de x em z=zc, de x0 a x1, com vãos [{x0,x1}] ordenados. */
function wallWithGaps(x0, x1, zc, gaps, mat, group) {
  let cur = x0;
  const z0 = zc - T / 2, z1 = zc + T / 2;
  for (const g of gaps) {
    if (g.x0 > cur) group.add(slab(cur, g.x0, 0, H, z0, z1, mat));
    group.add(slab(g.x0, g.x1, DOOR_H, H, z0, z1, mat)); // verga acima do vão
    cur = g.x1;
  }
  if (cur < x1) group.add(slab(cur, x1, 0, H, z0, z1, mat));
}

function lightPanels(group, x0, x1, z0, z1, mat, step) {
  for (let x = x0 + step / 2; x < x1; x += step) {
    group.add(slab(x - 0.3, x + 0.3, H - 0.03, H, (z0 + z1) / 2 - 0.15, (z0 + z1) / 2 + 0.15, mat));
  }
}

function buildCorridor(m) {
  const g = new THREE.Group();
  g.name = 'corredor';
  const { x0, x1, z0, z1 } = CORRIDOR;
  g.add(slab(x0, x1, -0.05, 0, z0, z1, floorMaterial(m, x1 - x0, z1 - z0)));
  g.add(slab(x0, x1, H, H + 0.05, z0, z1, m.ceiling));
  lightPanels(g, x0, x1, z0, z1, m.light, 2.5);

  for (const side of ['left', 'right']) {
    const zc = side === 'left' ? z0 : z1;
    const gaps = ROOMS.filter((r) => r.side === side)
      .map((r) => ({ x0: r.door.x - r.door.width / 2, x1: r.door.x + r.door.width / 2 }))
      .sort((a, b) => a.x0 - b.x0);
    wallWithGaps(x0, x1, zc, gaps, m.wall, g);
    // batentes cinza-chumbo
    for (const gp of gaps) {
      g.add(slab(gp.x0 - 0.06, gp.x0, 0, DOOR_H, zc - T / 2 - 0.01, zc + T / 2 + 0.01, m.door));
      g.add(slab(gp.x1, gp.x1 + 0.06, 0, DOOR_H, zc - T / 2 - 0.01, zc + T / 2 + 0.01, m.door));
    }
    // murais coloridos: trechos de parede entre as portas, pintados à mão (canvas)
    const face = side === 'left' ? zc + T / 2 + 0.005 : zc - T / 2 - 0.005;
    const rotY = side === 'left' ? 0 : Math.PI;
    const segs = [];
    let cur = x0;
    for (const gp of gaps) { if (gp.x0 - cur > 0.3) segs.push([cur, gp.x0]); cur = gp.x1; }
    if (x1 - cur > 0.3) segs.push([cur, x1]);
    segs.forEach(([sx0, sx1], i) => {
      const tex = corridorWallTexture(sx1 - sx0, H, (side === 'left' ? 7 : 31) + i * 13);
      if (tex) { g.add(overlay(tex, sx1 - sx0, H, (sx0 + sx1) / 2, H / 2, face, rotY)); return; }
      const rand = rng((side === 'left' ? 7 : 31) + i * 13); // sem canvas (Node): manchas simples
      for (let x = sx0 + 0.3; x < sx1 - 0.3; x += 0.55 + rand() * 0.5) {
        const bl = blob(MURAL_COLORS[Math.floor(rand() * MURAL_COLORS.length)], 0.35 + rand() * 0.6, 0.4 + rand() * 0.8);
        bl.position.set(x, 0.5 + rand() * 1.7, face);
        bl.rotation.y = rotY;
        g.add(bl);
      }
    });
  }
  // extintor em nicho vermelho, lixeiras azuis, pilar cinza-escuro e janela com grade ao fundo
  const red = new THREE.MeshLambertMaterial({ color: '#c8281e' });
  const bin = new THREE.MeshLambertMaterial({ color: '#1f6fd0' });
  g.add(box(0.3, 0.55, 0.12, red, 6.3, 1.1, z1 - T / 2 - 0.06));
  g.add(box(0.5, 0.25, 0.05, m.solid('#e9e9e5'), 6.3, 1.65, z1 - T / 2 - 0.03));
  for (const [x, z] of [[1.6, z1 - T / 2 - 0.22], [16.5, z0 + T / 2 + 0.22]]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.6, 12), bin);
    c.position.set(x, 0.3, z);
    g.add(c);
  }
  g.add(slab(0.2, 0.75, 0, H, z0 + T / 2, z0 + T / 2 + 0.12, m.solid('#555b63')));
  g.add(slab(0.2, 0.75, 0, H, z1 - T / 2 - 0.12, z1 - T / 2, m.solid('#555b63')));
  // fim do corredor: bebedouro, porta da sala de materiais e placa para o restante da igreja
  g.add(box(0.4, 1.0, 0.3, m.solid('#e9ecef'), 23, 0.5, z1 - T / 2 - 0.15)); // bebedouro
  g.add(box(0.3, 0.12, 0.2, m.solid('#2f9be0'), 23, 1.06, z1 - T / 2 - 0.15));
  const sala = box(1.0, 2.1, 0.06, m.door, 24.8, 1.05, z0 + T / 2 + 0.03); // porta da sala de materiais
  sala.name = 'porta-materiais';
  g.add(sala);
  const pl = textPlane('Sala de materiais', 0.9, 0.25, { bg: '#5b6168', fg: '#ffffff', font: 'bold 54px sans-serif' });
  pl.position.set(24.8, 2.25, z0 + T / 2 + 0.02); pl.name = 'placa-materiais'; g.add(pl);
  const fim = textPlane('Bebedouro\nSala de materiais\nRestante da igreja', 1.2, 0.7, { bg: '#eeede8', fg: '#2b2118', font: 'bold 52px sans-serif' });
  fim.position.set(x1 - 0.03, 1.7, 0); fim.rotation.y = -Math.PI / 2; fim.name = 'placa-fim'; g.add(fim);
  g.add(slab(x1 - 0.02, x1, 0.9, 2.3, -0.7, 0.7, new THREE.MeshBasicMaterial({ color: '#cfe3d4' })));
  // parede do fundo e entrada (abertura de 1,6 m com verga)
  g.add(slab(x1, x1 + T, 0, H, z0 - T / 2, z1 + T / 2, m.wall));
  const open = 0.8;
  g.add(slab(-T, 0, 0, H, z0 - T / 2, -open, m.wall));
  g.add(slab(-T, 0, 0, H, open, z1 + T / 2, m.wall));
  g.add(slab(-T, 0, DOOR_H + 0.1, H, -open, open, m.wall));
  return g;
}

function buildRoom(r, m) {
  const g = new THREE.Group();
  g.name = r.id;
  const { x0, x1, z0, z1 } = r.bounds;
  g.add(slab(x0, x1, -0.05, 0, z0, z1, floorMaterial(m, x1 - x0, z1 - z0)));
  g.add(slab(x0, x1, H, H + 0.05, z0, z1, m.ceiling));
  lightPanels(g, x0, x1, z0, z1, m.light, Math.max(2.8, x1 - x0));
  const outer = r.side === 'left' ? z0 : z1;
  g.add(slab(x0, x1, 0, H, outer - T / 2, outer + T / 2, m.wall));
  g.add(slab(x1 - T / 2, x1 + T / 2, 0, H, z0, z1, m.wall));
  if (x0 === 0) g.add(slab(x0 - T / 2, x0 + T / 2, 0, H, z0, z1, m.wall));
  // placa pequena na parede, ao lado da porta (como no vídeo), e a folha da porta aberta para dentro da sala
  const zc = r.side === 'left' ? CORRIDOR.z0 : CORRIDOR.z1;
  const dir = r.side === 'left' ? -1 : 1;
  const face = zc - dir * (T / 2 + 0.02);
  const sign = textPlane(r.name.replace('Estação ', ''), 0.34, 0.24, { bg: r.color, fg: '#ffffff', font: 'bold 70px sans-serif' });
  sign.position.set(r.door.x + r.door.width / 2 + 0.3, 1.5, face);
  sign.rotation.y = r.side === 'left' ? 0 : Math.PI;
  sign.name = 'placa';
  g.add(sign);
  const leaf = box(0.04, DOOR_H, 0.9, m.door, r.door.x - r.door.width / 2 + 0.03, DOOR_H / 2, zc + dir * 0.6);
  leaf.name = 'porta';
  g.add(leaf);
  const win = box(0.045, 0.35, 0.3, new THREE.MeshBasicMaterial({ color: '#cfe8f2' }), r.door.x - r.door.width / 2 + 0.03, 1.55, zc + dir * 0.6);
  g.add(win);
  return g;
}

export function buildBuilding() {
  const m = makeMaterials();
  const root = new THREE.Group();
  root.name = 'predio';
  root.add(buildCorridor(m));
  for (const r of ROOMS) root.add(buildRoom(r, m));
  // frase do mural (só no navegador)
  const frase = textPlane('viver, amar, servir\nE SE DIVERTIR', 2.0, 0.7, { fg: '#2b2118', font: 'bold 64px sans-serif' });
  frase.position.set(2.5, 1.7, CORRIDOR.z0 + T / 2 + 0.01);
  frase.name = 'frase';
  root.add(frase);
  const logoTex = logoTexture(512, 256);
  if (logoTex) {
    const logo = overlay(logoTex, 1.0, 0.5, 0.95, 1.7, CORRIDOR.z0 + T / 2 + 0.012, 0);
    logo.name = 'logo';
    root.add(logo);
  }
  return root;
}
