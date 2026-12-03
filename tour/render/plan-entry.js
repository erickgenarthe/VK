// Vista de cima (planta) de uma sala, renderizada da própria cena do tour, sem o teto.
import * as THREE from 'three';
import { BUILDING_FLOOR_Y, ROOMS, WALL_HEIGHT } from '../js/data/plan.js';
import { buildBuilding } from '../js/scene/building.js';
import { decorateRooms } from '../js/scene/rooms.js';

window.renderPlan = (id, pxPerM = 110) => {
  const r = ROOMS.find((x) => x.id === id);
  const B = r.bounds, pad = 0.9;
  const x0 = B.x0 - 0.3, x1 = B.x1 + 0.3, z0 = Math.min(B.z0, -1.2) - (r.side === 'left' ? 0.3 : 0), z1 = Math.max(B.z1, 1.2) + (r.side === 'left' ? 0 : 0.3);
  const zA = r.side === 'left' ? B.z0 - 0.3 : B.z0 - pad, zB = r.side === 'left' ? B.z1 + pad : B.z1 + 0.3;
  const W = Math.round((x1 - x0) * pxPerM), H = Math.round((zB - zA) * pxPerM);
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#ffffff');
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8b8c8', 2.2), new THREE.AmbientLight('#ffffff', 1.0));
  const b = buildBuilding(); decorateRooms(b); b.position.y = BUILDING_FLOOR_Y; scene.add(b);
  const cam = new THREE.OrthographicCamera(x0, x1, -zA, -zB, 0.05, 10);
  cam.position.set(0, BUILDING_FLOOR_Y + WALL_HEIGHT - 0.05, 0);
  cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
  // com up = −z, o topo da imagem é o lado −z (fundo das salas da esquerda)
  cam.left = x0; cam.right = x1; cam.top = -zA; cam.bottom = -zB;
  cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  // paredes, porta e legendas por cima da vista de cima
  const M = 60; // margem para legendas
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H + 2 * M;
  const g = c2.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c2.width, c2.height);
  g.drawImage(canvas, 0, M);
  const P = (x, z) => [(x - x0) * pxPerM, M + (z - zA) * pxPerM];
  g.strokeStyle = '#000'; g.lineWidth = 7;
  const [ax, az] = P(B.x0, B.z0), [bx, bz] = P(B.x1, B.z1);
  g.strokeRect(ax, az, bx - ax, bz - az);
  const zDoor = r.side === 'left' ? B.z1 : B.z0;
  const [d0x, dz] = P(r.door.x - r.door.width / 2, zDoor), [d1x] = P(r.door.x + r.door.width / 2, zDoor);
  g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(d0x, dz); g.lineTo(d1x, dz); g.stroke();
  g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#c00';
  const below = r.side === 'left';
  g.fillText('PORTA', (d0x + d1x) / 2, below ? dz + 34 : dz - 20);
  g.fillStyle = '#000';
  g.fillText('PAREDE DO FUNDO', (ax + bx) / 2, below ? az - 16 : bz + 36);
  g.fillStyle = '#777';
  g.fillText('CORREDOR', (ax + bx) / 2, below ? c2.height - 12 : 28);
  g.fillStyle = '#000'; g.font = 'bold 26px sans-serif'; g.textAlign = 'left';
  g.fillText(r.name.toUpperCase(), 10, below ? 30 : c2.height - 14);
  return { url: c2.toDataURL('image/png') };
};
