// Controles: Walker (lógica sem DOM), seleção de pontos no chão e entrada por mouse/toque/teclado.
import * as THREE from 'three';
import { WAYPOINTS } from './data/plan.js';
import { moveWithCollision, findPath, nearestWaypoint, groundHeight } from './nav.js';

const WALK_SPEED = 1.5;   // m/s, passo de caminhada livre
const TOUR_SPEED = 1.6;   // m/s, caminhada do tour guiado (passo de adulto tranquilo)
const ACCEL = 1.1, DECEL = 0.9; // m/s² ao arrancar e ao parar
const STRIDE = 0.68;      // m por passo (para o balanço da cabeça)
const PITCH_LIMIT = 1.2;
const byId = new Map(WAYPOINTS.map((w) => [w.id, w]));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Arredonda as quinas da rota com curvas suaves e devolve pontos a cada ~5 cm com o comprimento acumulado.
export function smoothRoute(pts, radius = 0.7) {
  const raw = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const la = Math.hypot(b.x - a.x, b.z - a.z), lc = Math.hypot(c.x - b.x, c.z - b.z);
    if (la < 1e-6 || lc < 1e-6) continue;
    const turn = Math.abs(wrap(Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x)));
    if (turn < 0.02) { raw.push(b); continue; }
    const r = Math.min(radius, 0.45 * la, 0.45 * lc);
    const p1 = { x: b.x + ((a.x - b.x) / la) * r, z: b.z + ((a.z - b.z) / la) * r };
    const p2 = { x: b.x + ((c.x - b.x) / lc) * r, z: b.z + ((c.z - b.z) / lc) * r };
    for (let k = 0; k <= 10; k++) { // Bézier quadrática p1 → b → p2
      const t = k / 10, u = 1 - t;
      raw.push({ x: u * u * p1.x + 2 * u * t * b.x + t * t * p2.x, z: u * u * p1.z + 2 * u * t * b.z + t * t * p2.z });
    }
  }
  raw.push(pts[pts.length - 1]);
  const out = [{ ...raw[0], s: 0 }];
  for (let i = 1; i < raw.length; i++) {
    const prev = out[out.length - 1], q = raw[i];
    const d = Math.hypot(q.x - prev.x, q.z - prev.z);
    if (d < 1e-6) continue;
    const n = Math.max(1, Math.ceil(d / 0.05));
    for (let k = 1; k <= n; k++) {
      out.push({ x: prev.x + ((q.x - prev.x) * k) / n, z: prev.z + ((q.z - prev.z) * k) / n, s: prev.s + (d * k) / n });
    }
  }
  return out;
}

function sampleAt(path, s) {
  if (s <= 0) return path[0];
  const last = path[path.length - 1];
  if (s >= last.s) return last;
  let lo = 0, hi = path.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (path[mid].s <= s) lo = mid; else hi = mid; }
  const a = path[lo], b = path[hi], t = (s - a.s) / (b.s - a.s || 1);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, s };
}
const headingAt = (path, s, ahead = 0.3) => {
  const a = sampleAt(path, s), b = sampleAt(path, s + ahead);
  return Math.atan2(b.z - a.z, b.x - a.x);
};

export class Walker {
  constructor() {
    this.position = { x: byId.get('tenda').x, z: byId.get('tenda').z };
    this.yaw = -1.1;    // 0 olha para +x; começa olhando para o balcão de check-in
    this.pitch = 0;
    this.eyeHeight = 1.55;
    this.onArrive = null;
    this.speed = 0;        // m/s atual (para o balanço da cabeça)
    this.stepPhase = 0;
    this._route = null;    // { path, s, v, id }
    this._yawTarget = null;
    this._yawVel = 0;
    this._pitchTarget = null;
    this._vel = { x: 0, z: 0 };
    this._input = { f: 0, r: 0 };
  }
  /** Move na hora (sem inércia); usado em testes e por quem quiser um passo direto. */
  step(moveForward, moveRight, dt) {
    const f = { x: Math.cos(this.yaw), z: Math.sin(this.yaw) };
    const r = { x: -Math.sin(this.yaw), z: Math.cos(this.yaw) };
    const len = Math.hypot(moveForward, moveRight);
    if (len < 1e-6) return;
    const k = (WALK_SPEED * dt) / Math.max(1, len);
    this.position = moveWithCollision(this.position, {
      x: (f.x * moveForward + r.x * moveRight) * k,
      z: (f.z * moveForward + r.z * moveRight) * k,
    });
  }
  /** Entrada de caminhada livre (−1..1); a velocidade acelera e freia suavemente em update(). */
  setInput(moveForward, moveRight) { this._input = { f: moveForward, r: moveRight }; }
  look(dYaw, dPitch) {
    this.yaw += dYaw;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch + dPitch));
    this._yawTarget = null; this._yawVel = 0; this._pitchTarget = null;
  }
  /** Gira suavemente (com aceleração e freio) até yaw e, opcionalmente, inclina até pitch. */
  turnTo(yaw, pitch = null) { this._yawTarget = yaw; if (pitch !== null) this._pitchTarget = pitch; }
  goTo(waypointId) {
    if (!byId.has(waypointId)) return;
    const ids = findPath(nearestWaypoint(this.position), waypointId);
    if (!ids.length) return;
    const pts = [{ ...this.position }, ...ids.map((i) => ({ x: byId.get(i).x, z: byId.get(i).z }))];
    const keep = [pts[0]];
    for (const q of pts.slice(1)) if (Math.hypot(q.x - keep[keep.length - 1].x, q.z - keep[keep.length - 1].z) > 0.05) keep.push(q);
    if (keep.length < 2) keep.push({ ...pts[pts.length - 1] });
    const v0 = this._route ? this._route.v : Math.hypot(this._vel.x, this._vel.z);
    this._route = { path: smoothRoute(keep), s: 0, v: v0, id: waypointId };
    this._yawTarget = null;
    this._pitchTarget = -0.04; // durante a caminhada olha um pouco para a frente e para baixo
  }
  isAnimating() { return this._route !== null; }
  cancel() {
    const rt = this._route;
    if (rt) { const h = headingAt(rt.path, rt.s); this._vel = { x: Math.cos(h) * rt.v, z: Math.sin(h) * rt.v }; }
    this._route = null;
  }
  _springYaw(target, omega, dt) {
    const d = wrap(target - this.yaw);
    this._yawVel += (omega * omega * d - 2 * omega * this._yawVel) * dt;
    this.yaw += this._yawVel * dt;
    return Math.abs(d) < 0.003 && Math.abs(this._yawVel) < 0.01;
  }
  update(dt) {
    if (dt <= 0) return;
    const before = { ...this.position };
    const rt = this._route;
    if (rt) {
      const L = rt.path[rt.path.length - 1].s;
      const rem = L - rt.s;
      // desacelera em curvas fechadas e ao se aproximar do destino
      const bend = Math.abs(wrap(headingAt(rt.path, rt.s + 0.8, 0.3) - headingAt(rt.path, rt.s, 0.3)));
      const vMax = TOUR_SPEED * (1 - 0.45 * Math.min(1, bend / (Math.PI / 2)));
      const vTarget = Math.min(vMax, Math.sqrt(2 * DECEL * Math.max(0, rem)) + 0.06);
      rt.v += Math.max(-DECEL * 1.6 * dt, Math.min(ACCEL * dt, vTarget - rt.v));
      rt.s = Math.min(L, rt.s + rt.v * dt);
      const p = sampleAt(rt.path, rt.s);
      this.position = { x: p.x, z: p.z };
      // olha para um ponto um pouco à frente no caminho, como uma pessoa andando
      if (L - rt.s > 0.25) this._springYaw(headingAt(rt.path, rt.s, Math.min(1.6, L - rt.s)), 3.2, dt);
      if (rt.s >= L - 1e-4) {
        const id = rt.id;
        this._route = null; this._vel = { x: 0, z: 0 };
        this.speed = 0;
        if (this.onArrive) this.onArrive(id);
      }
    } else {
      const { f: mf, r: mr } = this._input;
      const fw = { x: Math.cos(this.yaw), z: Math.sin(this.yaw) };
      const rv = { x: -Math.sin(this.yaw), z: Math.cos(this.yaw) };
      const len = Math.hypot(mf, mr);
      const k = len > 1e-6 ? WALK_SPEED / Math.max(1, len) : 0;
      const want = { x: (fw.x * mf + rv.x * mr) * k, z: (fw.z * mf + rv.z * mr) * k };
      const a = 1 - Math.exp(-dt * (len > 1e-6 ? 6 : 8));
      this._vel.x += (want.x - this._vel.x) * a;
      this._vel.z += (want.z - this._vel.z) * a;
      if (Math.hypot(this._vel.x, this._vel.z) < 0.01) this._vel = { x: 0, z: 0 };
      else {
        this.position = moveWithCollision(this.position, { x: this._vel.x * dt, z: this._vel.z * dt });
        // bateu na parede: perde a velocidade naquela direção
        this._vel = { x: (this.position.x - before.x) / dt, z: (this.position.z - before.z) / dt };
      }
      if (this._yawTarget !== null && this._springYaw(this._yawTarget, 2.6, dt)) {
        this.yaw = this._yawTarget; this._yawTarget = null; this._yawVel = 0;
      }
    }
    if (this._pitchTarget !== null) {
      this.pitch += (this._pitchTarget - this.pitch) * (1 - Math.exp(-dt * 2.5));
      if (Math.abs(this._pitchTarget - this.pitch) < 0.001) this._pitchTarget = null;
    }
    const moved = Math.hypot(this.position.x - before.x, this.position.z - before.z);
    this.speed += (moved / dt - this.speed) * (1 - Math.exp(-dt * 10));
    this.stepPhase += (moved / STRIDE) * Math.PI;
  }
  /** Balanço natural da cabeça ao andar: sobe e desce a cada passo e oscila de lado a cada passada. */
  bob() {
    const amp = Math.min(1, this.speed / 1.3);
    const ph = this.stepPhase;
    return {
      y: amp * 0.022 * (Math.abs(Math.sin(ph)) - 0.64),
      side: amp * 0.012 * Math.sin(ph),
      roll: amp * 0.005 * Math.sin(ph),
    };
  }
}

const MARKER_R = 0.7;
/** Id do waypoint cujo marcador (disco no chão) o raio do ponto NDC atinge, ou null. */
export function pickWaypointAt(ndc, camera, waypoints = WAYPOINTS) {
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
  let best = null, bd = Infinity;
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  for (const w of waypoints) {
    const y = groundHeight({ x: w.x, z: w.z });
    plane.constant = -y;
    if (!rc.ray.intersectPlane(plane, hit)) continue;
    const d = Math.hypot(hit.x - w.x, hit.z - w.z);
    const dist = rc.ray.origin.distanceTo(hit);
    if (d <= MARKER_R && dist < bd) { bd = dist; best = w.id; }
  }
  return best;
}

/**
 * Liga mouse, toque e teclado ao walker. Devolve { update(dt), dispose() }.
 * opts: { camera, onTapHotspot(id), onUserMove() }
 */
export function attachInput(el, walker, opts) {
  const keys = new Set();
  const joy = { x: 0, y: 0 };
  let drag = null;
  const rect = () => el.getBoundingClientRect();

  const onDown = (e) => {
    if (e.target.closest && e.target.closest('[data-joystick]')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
    el.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (dx || dy) walker.look(-dx * 0.005, dy * 0.005);
  };
  const onUp = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
    const quick = performance.now() - drag.t < 450;
    if (moved < 8 && quick && opts.camera) {
      const r = rect();
      const id = pickWaypointAt({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1) }, opts.camera);
      if (id) opts.onTapHotspot?.(id);
    }
    drag = null;
  };
  const onKey = (e) => {
    const k = e.key.toLowerCase();
    if (e.type === 'keydown') keys.add(k); else keys.delete(k);
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);

  // joystick virtual (só em telas de toque)
  let joyEl = null;
  if (typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
    joyEl = document.createElement('div');
    joyEl.setAttribute('data-joystick', '');
    joyEl.className = 'joystick';
    joyEl.innerHTML = '<div class="joystick-knob"></div>';
    el.parentElement.appendChild(joyEl);
    const knob = joyEl.firstChild;
    let jid = null;
    const setJoy = (e) => {
      const r = joyEl.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
      joy.x = dx / max; joy.y = -dy / max;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    joyEl.addEventListener('pointerdown', (e) => { jid = e.pointerId; joyEl.setPointerCapture(jid); walker.cancel(); setJoy(e); e.stopPropagation(); });
    joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === jid) setJoy(e); });
    const end = (e) => { if (e.pointerId === jid) { jid = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
    joyEl.addEventListener('pointerup', end);
    joyEl.addEventListener('pointercancel', end);
  }

  return {
    update(dt) {
      let f = joy.y, r = joy.x;
      if (keys.has('w') || keys.has('arrowup')) f += 1;
      if (keys.has('s') || keys.has('arrowdown')) f -= 1;
      if (keys.has('d')) r += 1;
      if (keys.has('a')) r -= 1;
      if (keys.has('arrowleft')) walker.look(-1.6 * dt, 0);
      if (keys.has('arrowright')) walker.look(1.6 * dt, 0);
      walker.setInput(f, r);
      if (f || r) { walker.cancel(); opts.onUserMove?.(); }
    },
    dispose() {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      joyEl?.remove();
    },
  };
}
