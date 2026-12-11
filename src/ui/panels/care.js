// Wazo — care tray (GDD §5 E5): foods to drag onto the bird, gauges as icons,
// Bain / Siffler. In the onboarding tutorial only the expected control is active.

import { FOODS, SUPPLIES } from '../../data/items.js';
import { TUNING } from '../../data/tuning.js';
import { audio } from '../../core/audio.js';
import { h, spriteImg, pixelImg, button } from '../dom.js';
import { tt } from '../texts-ui.js';

const GAUGES = [
  { key: 'satiety', icon: () => spriteImg('item.seedmix', { size: 12 }) },
  { key: 'clean', icon: () => pixelImg('drop', { size: 10 }) },
  { key: 'fun', icon: () => pixelImg('ball', { size: 10 }) },
];

export const carePanel = {
  id: 'care',
  cls: 'tray',
  title: (c) => tt('care.trayTitle', {}, c.state),
  render(c) {
    const { state } = c;
    const tut = c.opts && c.opts.tutorial;
    const gauges = h('div', { class: 'gauges', title: tt('care.gauges', {}, state) },
      GAUGES.map((g) => {
        const v = Math.round(state.needs[g.key]);
        return h('div', { class: `gauge gauge-${g.key}`, title: tt(`needs.${g.key}`, {}, state) },
          g.icon(), h('span', { class: 'gauge-bar' }, h('i', { style: { width: `${v}%` } })));
      }));
    const bathBtn = tut ? null : button(tt('care.bath', {}, state), () => {
      audio.sfx('click');
      c.app.do('startBath');
    }, { icon: pixelImg('drop', { size: 10 }), cls: 'small' });
    // v1.1: bubble bath in stock -> "×n" badge (one is used by the next useful bath)
    const bubbles = (state.supplies && state.supplies['item.bubbles']) || 0;
    if (bathBtn && bubbles > 0) {
      bathBtn.classList.add('has-badge');
      const name = (SUPPLIES.find((s) => s.id === 'item.bubbles') || {}).name || '';
      bathBtn.append(h('span', { class: 'btn-badge', title: name }, `×${bubbles}`));
    }
    const whistleBtn = button(tt('care.whistle', {}, state), () => {
      audio.sfx('click');
      c.app.do('whistle');
    }, { icon: pixelImg('note', { size: 10 }), cls: `small ${tut === 'whistle' ? 'pulse primary' : ''}`, disabled: !!tut && tut !== 'whistle' });
    whistleBtn.dataset.anchor = 'whistle';
    if (tut === 'whistle') whistleBtn.append(pixelImg('hand', { size: 12, cls: 'hint-hand' }));

    const foods = FOODS.filter((f) => f.free || (state.foods[f.id] || 0) > 0).map((f) => {
      const qty = f.free ? tt('care.infinite') : `×${state.foods[f.id]}`;
      const enabled = !tut || (tut === 'feed' && f.free);
      const chip = h('button', {
        type: 'button',
        class: `food-chip ${tut === 'feed' && f.free ? 'pulse' : ''}`,
        title: f.name,
        disabled: !enabled,
        dataset: { anchor: `food:${f.id}` },
      }, spriteImg(f.id, { size: 16 }), h('span', { class: 'qty' }, qty));
      if (enabled) chip.addEventListener('pointerdown', (e) => startFoodDrag(c, f.id, chip, e));
      return chip;
    });

    return h('div', { class: 'care' },
      h('div', { class: 'care-row' }, gauges, h('div', { class: 'care-actions' }, bathBtn, whistleBtn)),
      h('div', { class: 'food-row' }, foods),
    );
  },
};

/** Drag a food from the tray: a ghost follows the finger; dropped on the bird = feed. */
function startFoodDrag(c, foodId, chip, e) {
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
  e.preventDefault();
  const app = c.app;
  const ui = app.ui;
  const ghost = spriteImg(foodId, { size: 16, cls: 'drag-ghost' });
  ui.root.append(ghost);
  const rect = ui.root.getBoundingClientRect();
  const x0 = e.clientX;
  const y0 = e.clientY;
  let moved = false;
  const place = (cx, cy) => {
    ghost.style.left = `${cx - rect.left}px`;
    ghost.style.top = `${cy - rect.top}px`;
  };
  place(x0, y0);
  ui.busy = true;
  chip.classList.add('dragging');
  try {
    chip.setPointerCapture(e.pointerId);
  } catch {
    /* ignore */
  }
  const onMove = (ev) => {
    if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) moved = true;
    place(ev.clientX, ev.clientY);
  };
  const finish = (ev, cancelled) => {
    chip.removeEventListener('pointermove', onMove);
    chip.removeEventListener('pointerup', onUp);
    chip.removeEventListener('pointercancel', onCancel);
    chip.classList.remove('dragging');
    ui.busy = false;
    let result = 'miss';
    if (!cancelled && moved) {
      // drop point: the ghost is drawn 12 logical px above the fingertip
      const p = app.screen.toLogical(ev.clientX, ev.clientY);
      result = app.do('dropFood', foodId, p.x, p.y - 12) || 'miss';
    } else if (!cancelled && !moved) {
      ui.toast(tt('care.feedHint', {}, app.session.state));
    }
    ui.refresh();
    if (result === 'eaten') {
      ghost.classList.add('eaten');
      setTimeout(() => ghost.remove(), 250);
    } else {
      const r = chip.getBoundingClientRect();
      ghost.classList.add('back');
      place(r.left + r.width / 2, r.top + r.height / 2);
      setTimeout(() => ghost.remove(), 260);
    }
  };
  const onUp = (ev) => finish(ev, false);
  const onCancel = (ev) => finish(ev, true);
  chip.addEventListener('pointermove', onMove);
  chip.addEventListener('pointerup', onUp);
  chip.addEventListener('pointercancel', onCancel);
}

export const FOOD_DROP_RADIUS = TUNING.food.dropRadiusPx;
