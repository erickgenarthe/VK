// Materiais compartilhados e pequenos utilitários de geometria.
import * as THREE from 'three';
import { PALETTE } from '../data/plan.js';

const cache = new Map();
function lambert(color) {
  if (!cache.has(color)) cache.set(color, new THREE.MeshLambertMaterial({ color }));
  return cache.get(color);
}
function basic(color) {
  const k = 'b' + color;
  if (!cache.has(k)) cache.set(k, new THREE.MeshBasicMaterial({ color }));
  return cache.get(k);
}

export function makeMaterials() {
  return {
    floor: lambert(PALETTE.piso),
    wall: lambert(PALETTE.parede),
    door: lambert(PALETTE.porta),
    ceiling: lambert('#f4f4f0'),
    light: basic('#ffffff'),
    mural: (color) => basic(color),
    solid: (color) => lambert(color),
  };
}

const geoCache = new Map();
const boxGeo = (w, h, d) => {
  const k = `${w}|${h}|${d}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(k);
};

/** Caixa com dimensões (w,h,d) centrada em (x,y,z). */
export function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(boxGeo(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

/** Caixa definida por extremos x0..x1, y0..y1, z0..z1. */
export function slab(x0, x1, y0, y1, z0, z1, mat) {
  return box(x1 - x0, y1 - y0, z1 - z0, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Textura de texto (só no navegador); em Node devolve null. */
export function textTexture(text, { w = 512, h = 128, bg = 'transparent', fg = '#2b2118', font = 'bold 56px sans-serif' } = {}) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg !== 'transparent') { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = String(text).split('\n');
  lines.forEach((ln, i) => g.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (h / (lines.length + 0.6))));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Plano com texto, virado para +z por padrão (rotação aplicada por quem chama). */
export function textPlane(text, width, height, opts = {}) {
  const tex = textTexture(text, { w: 512, h: Math.round(512 * height / width), ...opts });
  const mat = tex ? new THREE.MeshBasicMaterial({ map: tex, transparent: true }) : new THREE.MeshBasicMaterial({ color: opts.bg && opts.bg !== 'transparent' ? opts.bg : '#ffffff' });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
}

/** Gerador pseudoaleatório determinístico. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const blobGeo = new THREE.CircleGeometry(0.5, 20);
/** Mancha de mural (elipse) num plano; normal virada para +z; chamador rotaciona. */
export function blob(color, w, h) {
  const m = new THREE.Mesh(blobGeo, basic(color));
  m.scale.set(w, h, 1);
  return m;
}
