import test from 'node:test';
import assert from 'node:assert/strict';
import { createUI } from '../js/ui.js';

class El {
  constructor(tag) { this.tag = tag; this.children = []; this.listeners = {}; this.attrs = {}; this.hidden = false; this.textContent = ''; this.className = ''; this.style = {};
    const set = new Set(); this.classList = { add: (c) => set.add(c), remove: (c) => set.delete(c), toggle: (c, on) => (on ? set.add(c) : set.delete(c)), contains: (c) => set.has(c) }; }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); }
  setAttribute(k, v) { this.attrs[k] = v; }
  click() { (this.listeners.click || []).forEach((f) => f({ preventDefault() {} })); }
}
const doc = { createElement: (t) => new El(t) };
const mk = () => { const root = new El('div'); root.ownerDocument = doc; return root; };

test('showFatal exibe a mensagem e esconde o canvas', () => {
  const canvas = new El('canvas'); const calls = [];
  const ui = createUI(mk(), { onStartTour() {}, onStopTour() {}, onGoTo() {} }, canvas);
  ui.showFatal('Seu navegador não suporta 3D');
  assert.equal(canvas.hidden, true);
  assert.ok(ui.elements.fatal.textContent.includes('não suporta 3D'));
  assert.equal(ui.elements.fatal.hidden, false);
});
test('setCaption / clearCaption', () => {
  const ui = createUI(mk(), { onStartTour() {}, onStopTour() {}, onGoTo() {} }, new El('canvas'));
  ui.setCaption('Arca', 'Texto da arca');
  assert.equal(ui.elements.captionTitle.textContent, 'Arca');
  assert.equal(ui.elements.caption.hidden, false);
  ui.clearCaption();
  assert.equal(ui.elements.caption.hidden, true);
});
test('onStartTour é chamado ao clicar no botão de tour e onStopTour ao clicar de novo', () => {
  let started = 0, stopped = 0;
  const ui = createUI(mk(), { onStartTour: () => started++, onStopTour: () => stopped++, onGoTo() {} }, new El('canvas'));
  ui.elements.tourButton.click(); assert.equal(started, 1);
  ui.setTourActive(true);
  ui.elements.tourButton.click(); assert.equal(stopped, 1);
});
test('lista de salas chama onGoTo com o id', () => {
  const got = [];
  const ui = createUI(mk(), { onStartTour() {}, onStopTour() {}, onGoTo: (id) => got.push(id) }, new El('canvas'));
  const btn = ui.elements.roomButtons.find((b) => b.attrs['data-id'] === 'arca');
  btn.click();
  assert.deepEqual(got, ['arca']);
});
