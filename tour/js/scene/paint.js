// Pintura procedural (canvas) dos murais, piso e logo do Videira Kids, redesenhados
// a partir dos vídeos. Só funciona no navegador; em Node devolve null e a cena usa cores lisas.
import * as THREE from 'three';
import { PALETTE } from '../data/plan.js';
import { rng } from './materials.js';

const hasCanvas = () => typeof document !== 'undefined';
const COLORS = [PALETTE.azul, PALETTE.verde, PALETTE.roxo, PALETTE.laranja, PALETTE.amarelo, PALETTE.rosa];

function canvasTexture(w, h, draw, { repeat = null } = {}) {
  if (!hasCanvas()) return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/** Forma orgânica fechada e suave, como as manchas dos murais. */
function organic(ctx, cx, cy, r, color, rand, squash = 1) {
  const n = 9;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.72 + rand() * 0.5;
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * squash]);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p0 = pts[i], p1 = pts[(i + 1) % n];
    const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
  }
  const p0 = pts[0], p1 = pts[1];
  ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
  ctx.fill();
}

function cross(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = s * 0.28; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.stroke();
}

function squiggle(ctx, x0, y0, len, amp, color, width, rand) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0);
  const steps = 5;
  for (let i = 1; i <= steps; i++) {
    const x = x0 + (len * i) / steps;
    ctx.quadraticCurveTo(x - len / steps / 2, y0 + (i % 2 ? -1 : 1) * amp * (0.6 + rand() * 0.8), x, y0 + (rand() - 0.5) * amp * 0.5);
  }
  ctx.stroke();
}

/** Trecho de parede do corredor (largura em metros): fundo cinza claro com murais. */
export function corridorWallTexture(widthM, heightM, seed) {
  const ppm = 300;
  const W = Math.max(64, Math.round(widthM * ppm)), Hh = Math.round(heightM * ppm);
  return canvasTexture(W, Hh, (ctx, w, h) => {
    const rand = rng(seed);
    ctx.fillStyle = '#d4d5d3'; ctx.fillRect(0, 0, w, h);
    // faixa cinza-escuro de rodapé suave
    ctx.fillStyle = '#c5c7c6'; ctx.fillRect(0, h - 0.12 * ppm, w, 0.12 * ppm);
    const count = Math.max(1, Math.round(widthM * 1.1));
    for (let i = 0; i < count; i++) {
      const cx = ((i + 0.3 + rand() * 0.5) / count) * w;
      const cy = h * (0.3 + rand() * 0.5);
      const r = (0.28 + rand() * 0.34) * ppm;
      organic(ctx, cx, cy, r, COLORS[Math.floor(rand() * COLORS.length)], rand, 0.8 + rand() * 0.6);
      if (rand() < 0.5) organic(ctx, cx + (rand() - 0.5) * r * 2, cy + (rand() - 0.5) * r * 2, r * 0.45, COLORS[Math.floor(rand() * COLORS.length)], rand);
    }
    for (let i = 0; i < Math.max(1, Math.round(widthM * 0.7)); i++) {
      const x = rand() * w, y = h * (0.15 + rand() * 0.7);
      cross(ctx, x, y, 12 + rand() * 10, rand() < 0.5 ? PALETTE.rosa : PALETTE.verde);
    }
    for (let i = 0; i < Math.max(1, Math.round(widthM * 0.6)); i++) {
      ctx.fillStyle = PALETTE.roxo;
      ctx.beginPath(); ctx.arc(rand() * w, h * (0.2 + rand() * 0.6), 4 + rand() * 4, 0, 7); ctx.fill();
    }
  });
}

/** Piso de porcelanato claro em placas de ~0,6 m. repeat = (comprimento/0,6, largura/0,6). */
export function floorTexture(lengthM, widthM) {
  return canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ecebe6'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#cfcdc6'; ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, w, h);
  }, { repeat: [Math.max(1, lengthM / 0.6), Math.max(1, widthM / 0.6)] });
}

/** Logotipo "Videira kids": letras coloridas e arredondadas. */
export function logoTexture(w = 512, h = 256, bg = null) {
  return canvasTexture(w, h, (ctx, W, Hh) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, Hh); } else ctx.clearRect(0, 0, W, Hh);
    ctx.fillStyle = '#8a1f3a'; ctx.font = `bold ${Hh * 0.14}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('VIDEIRA', W / 2, Hh * 0.2);
    const letters = [['k', PALETTE.amarelo], ['i', '#6f8fe0'], ['d', PALETTE.verde], ['s', '#6f8fe0']];
    ctx.font = `bold ${Hh * 0.62}px "Trebuchet MS", sans-serif`; ctx.textBaseline = 'alphabetic';
    const widths = letters.map(([l]) => ctx.measureText(l).width);
    let x = (W - widths.reduce((a, b) => a + b, 0)) / 2;
    letters.forEach(([l, c], i) => { ctx.fillStyle = c; ctx.fillText(l, x + widths[i] / 2, Hh * 0.86); x += widths[i]; });
    ctx.fillStyle = PALETTE.roxo; ctx.beginPath(); ctx.arc(W * 0.43, Hh * 0.3, Hh * 0.04, 0, 7); ctx.fill();
  });
}

/** Mural da Estação Oficina: linhas onduladas coloridas sobre parede cinza. */
export function oficinaMural(widthM, heightM) {
  const ppm = 280;
  return canvasTexture(Math.round(widthM * ppm), Math.round(heightM * ppm), (ctx, w, h) => {
    const rand = rng(21);
    ctx.fillStyle = '#c9c7c2'; ctx.fillRect(0, 0, w, h);
    const cols = ['#f08a6a', '#3cc6b0', '#2fa66a', '#f2a56a', '#4aa6d8', '#e88a8a', '#8b5ab0'];
    for (let i = 0; i < 8; i++) squiggle(ctx, rand() * w * 0.6, h * (0.15 + rand() * 0.7), w * (0.25 + rand() * 0.3), 30 + rand() * 30, cols[i % cols.length], 26 + rand() * 12, rand);
    // arcos grossos: azul-marinho e azul
    ctx.lineWidth = 30; ctx.lineCap = 'round';
    for (const [cx, c] of [[w * 0.72, '#2a3fa0'], [w * 0.2, '#2f6fd0']]) {
      ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, h * 0.85, h * 0.25, Math.PI, 0); ctx.stroke();
    }
    ctx.fillStyle = '#6a6a68'; ctx.font = `${Math.round(h * 0.05)}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('toda criança é um', w * 0.5, h * 0.32); ctx.font = `bold ${Math.round(h * 0.07)}px sans-serif`; ctx.fillText('ARTISTA', w * 0.5, h * 0.39);
  });
}

/** Mural do Ninho: colinas, árvores, nuvens, sol e um leão. */
export function ninhoMural(widthM, heightM) {
  const ppm = 280;
  return canvasTexture(Math.round(widthM * ppm), Math.round(heightM * ppm), (ctx, w, h) => {
    const rand = rng(33);
    ctx.fillStyle = '#d9dcd2'; ctx.fillRect(0, 0, w, h);
    const hill = (cx, cy, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); ctx.fill(); };
    hill(w * 0.2, h, w * 0.3, h * 0.35, '#8fc07a'); hill(w * 0.6, h, w * 0.36, h * 0.28, '#e7d28a'); hill(w * 0.9, h, w * 0.25, h * 0.4, '#a8cf8a');
    for (const x of [0.07, 0.38, 0.8, 0.93]) {
      ctx.fillStyle = '#6a4a35'; ctx.fillRect(w * x - 4, h * 0.55, 8, h * 0.3);
      organic(ctx, w * x, h * 0.45, h * 0.13, '#4f9a52', rand, 1.2);
    }
    ctx.fillStyle = '#ffffffcc';
    for (const [cx, cy] of [[0.15, 0.12], [0.55, 0.08], [0.85, 0.15]]) { organic(ctx, w * cx, h * cy, h * 0.07, '#ffffff', rand, 0.6); }
    ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(w * 0.7, h * 0.14, h * 0.07, 0, 7); ctx.fill();
    // leão
    ctx.fillStyle = '#d9822b'; ctx.beginPath(); ctx.arc(w * 0.3, h * 0.66, h * 0.11, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c076'; ctx.beginPath(); ctx.arc(w * 0.3, h * 0.67, h * 0.075, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a2a1e'; ctx.beginPath(); ctx.arc(w * 0.285, h * 0.65, 3, 0, 7); ctx.arc(w * 0.315, h * 0.65, 3, 0, 7); ctx.fill();
  });
}

/** Mural da Arca: onda azul e a palavra "arca". */
export function arcaMural(widthM, heightM) {
  const ppm = 280;
  return canvasTexture(Math.round(widthM * ppm), Math.round(heightM * ppm), (ctx, w, h) => {
    ctx.fillStyle = '#d8d9d6'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b1b1d'; ctx.lineWidth = Math.max(3, h * 0.008); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const circ = (x, y, r) => { ctx.beginPath(); ctx.arc(x * w, y * h, r * h, 0, Math.PI * 2); ctx.stroke(); };
    const cloud = (x, y) => { ctx.beginPath(); ctx.arc(x * w, y * h, 0.05 * h, Math.PI, 0); ctx.arc((x + 0.03) * w, y * h, 0.06 * h, Math.PI, 0); ctx.arc((x + 0.065) * w, y * h, 0.04 * h, Math.PI, 0); ctx.closePath(); ctx.stroke(); };
    cloud(0.13, 0.34); cloud(0.47, 0.4);
    // sol em espiral
    circ(0.62, 0.36, 0.07); ctx.beginPath(); ctx.arc(0.62 * w, 0.36 * h, 0.03 * h, 0, Math.PI * 1.6); ctx.stroke();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(w * 0.62 + Math.cos(a) * 0.1 * h, h * 0.36 + Math.sin(a) * 0.1 * h); ctx.lineTo(w * 0.62 + Math.cos(a) * 0.14 * h, h * 0.36 + Math.sin(a) * 0.14 * h); ctx.stroke(); }
    // galhos com folhas
    ctx.beginPath(); ctx.moveTo(w * 0.7, h * 0.1); ctx.quadraticCurveTo(w * 0.82, h * 0.22, w * 0.97, h * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.04, h * 0.6); ctx.quadraticCurveTo(w * 0.2, h * 0.55, w * 0.3, h * 0.48); ctx.stroke();
    // zebra (listras), elefante, girafa e leão
    ctx.fillStyle = '#1b1b1d'; ctx.beginPath(); ctx.ellipse(w * 0.15, h * 0.62, 0.025 * w, 0.06 * h, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) ctx.fillRect(w * 0.14, h * (0.7 + i * 0.03), w * 0.03, h * 0.012);
    circ(0.3, 0.68, 0.11); ctx.beginPath(); ctx.arc(0.255 * w, 0.64 * h, 0.07 * h, 0, Math.PI * 2); ctx.arc(0.345 * w, 0.64 * h, 0.07 * h, 0, Math.PI * 2); ctx.stroke(); // elefante
    ctx.beginPath(); ctx.ellipse(w * 0.55, h * 0.58, 0.03 * w, 0.06 * h, 0, 0, Math.PI * 2); ctx.stroke(); // girafa
    ctx.fillStyle = '#1b1b1d'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc((0.54 + (i % 2) * 0.02) * w, (0.68 + i * 0.03) * h, 0.008 * h, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; ctx.beginPath(); ctx.arc(w * 0.87 + Math.cos(a) * 0.1 * h, h * 0.68 + Math.sin(a) * 0.1 * h, 0.03 * h, 0, Math.PI * 2); ctx.stroke(); }
    circ(0.87, 0.68, 0.08);
    ctx.beginPath(); ctx.moveTo(w * 0.35, h * 0.56); ctx.quadraticCurveTo(w * 0.5, h * 0.62, w * 0.65, h * 0.56); ctx.stroke(); // varal
  });
}

/** Logo "arca" azul com onda, na parede dos armários. */
export function arcaLogo(widthM, heightM) {
  const ppm = 280;
  return canvasTexture(Math.round(widthM * ppm), Math.round(heightM * ppm), (ctx, w, h) => {
    ctx.fillStyle = '#dcdddb'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2f9be0'; ctx.lineWidth = h * 0.09; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.35);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(w * (0.18 + i * 0.2), h * (i % 2 ? 0.55 : 0.12), w * (0.28 + i * 0.2), h * 0.35);
    ctx.stroke();
    ctx.fillStyle = '#2f9be0'; ctx.font = `${h * 0.34}px "Trebuchet MS", sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('arca', w * 0.5, h * 0.88);
  });
}

/** Faixa "Seja bem-vindo ao kids" para a frente do balcão de check-in. */
export function deskFrontTexture() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    const rand = rng(9);
    organic(ctx, w * 0.8, h * 0.8, h * 0.3, PALETTE.verde, rand); organic(ctx, w * 0.1, h * 0.75, h * 0.2, PALETTE.laranja, rand);
    ctx.strokeStyle = PALETTE.amarelo; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(w * 0.3, 0); ctx.quadraticCurveTo(w * 0.5, h * 0.5, w * 0.3, h); ctx.stroke();
    ctx.fillStyle = '#6f8fe0'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Seja bem-vindo ao', 24, 60);
    ctx.fillStyle = PALETTE.amarelo; ctx.font = 'bold 110px "Trebuchet MS", sans-serif'; ctx.fillText('kids', 40, 170);
  });
}
