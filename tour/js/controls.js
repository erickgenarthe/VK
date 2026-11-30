// Controles: Walker (lógica sem DOM), seleção de pontos no chão e entrada por mouse/toque/teclado.
import * as THREE from 'three';
import { WAYPOINTS } from './data/plan.js';
import { moveWithCollision, findPath, nearestWaypoint, groundHeight } from './nav.js';

const WALK_SPEED = 2.0;   // m/s
const TOUR_SPEED = 3.2;   // m/s ao usar goTo
const PITCH_LIMIT = 1.2;
const byId = new Map(WAYPOINTS.map((w) => [w.id, w]));

export class Walker {
  constructor() {
    this.position = { x: byId.get('tenda').x, z: byId.get('tenda').z };
    this.yaw = -1.1;    // 0 olha para +x; começa olhando para o balcão de check-in
    this.pitch = 0;
    this.eyeHeight = 1.55;
    this.onArrive = null;
    this._route = null; // { points: Vec2[], index: number, id: string }
    this._yawTarget = null;
  }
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
  look(dYaw, dPitch) {
    this.yaw += dYaw;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch + dPitch));
    this._yawTarget = null;
  }
  /** Gira suavemente até yaw (usado pelo tour). */
  turnTo(yaw) { this._yawTarget = yaw; }
  goTo(waypointId) {
    if (!byId.has(waypointId)) return;
    const ids = findPath(nearestWaypoint(this.position), waypointId);
    if (!ids.length) return;
    this._route = { points: ids.map((i) => ({ x: byId.get(i).x, z: byId.get(i).z })), index: 0, id: waypointId };
  }
  isAnimating() { return this._route !== null; }
  cancel() { this._route = null; }
  update(dt) {
    if (this._yawTarget !== null) {
      let d = this._yawTarget - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) < 0.01) { this.yaw = this._yawTarget; this._yawTarget = null; }
      else this.yaw += d * Math.min(1, dt * 4);
    }
    const rt = this._route;
    if (!rt) return;
    let budget = TOUR_SPEED * dt;
    while (budget > 0 && rt.index < rt.points.length) {
      const t = rt.points[rt.index];
      const dx = t.x - this.position.x, dz = t.z - this.position.z;
      const d = Math.hypot(dx, dz);
      if (d <= budget) { this.position = { x: t.x, z: t.z }; budget -= d; rt.index++; }
      else {
        this.position = { x: this.position.x + (dx / d) * budget, z: this.position.z + (dz / d) * budget };
        // vira suavemente na direção do movimento
        const want = Math.atan2(dz, dx);
        let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        this.yaw += dy * Math.min(1, dt * 3);
        budget = 0;
      }
    }
    if (rt.index >= rt.points.length) {
      const id = rt.id;
      this._route = null;
      if (this.onArrive) this.onArrive(id);
    }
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
      if (f || r) { walker.cancel(); walker.step(f, r, dt); opts.onUserMove?.(); }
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
