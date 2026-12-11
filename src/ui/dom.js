// Wazo — tiny DOM helpers for the HTML panels.

import { spriteDataURL } from '../core/assets.js';
import { pixelIconURL } from './pixel-icons.js';

/**
 * French typography of displayed texts (pure): a no-break space before ! ? : ; » and
 * after «, so that the punctuation never wraps alone onto a new line (QA v1.1).
 */
export function frenchSpacing(s) {
  return String(s).replace(/ ([!?:;»])/g, ' $1').replace(/« /g, '« ');
}

/**
 * h('div', { class: 'x', onclick: fn, style: {...}, dataset: {...} }, ...children)
 * Attributes false / null / undefined are skipped; true -> empty attribute.
 * Text children (and `text`) go through frenchSpacing.
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = frenchSpacing(v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(typeof c === 'string' ? frenchSpacing(c) : String(c)));
  }
}

/** Replace the children of an element. */
export function fill(el, ...children) {
  el.replaceChildren();
  append(el, children);
  return el;
}

/**
 * <img> of a sprite frame (frame = index or tag name), crisp, sized in logical px.
 * @param {string} id
 * @param {{ frame?: number|string, ramps?: object, size?: number, cls?: string, alt?: string }} [opts]
 */
export function spriteImg(id, { frame = 0, ramps = null, size = null, cls = '', alt = '' } = {}) {
  const img = h('img', { class: `px-img ${cls}`.trim(), src: spriteDataURL(id, frame, ramps), alt, draggable: 'false' });
  if (size) img.style.setProperty('--s', size);
  return img;
}

/** <img> of a built-in pixel icon (src/ui/pixel-icons.js). */
export function pixelImg(name, { size = null, cls = '', alt = '' } = {}) {
  const img = h('img', { class: `px-img ${cls}`.trim(), src: pixelIconURL(name), alt, draggable: 'false' });
  if (size) img.style.setProperty('--s', size);
  return img;
}

/** Three-tone swatch of a color ramp ([light, mid, dark]). */
export function swatch(ramp, cls = '') {
  const el = h('span', { class: `swatch ${cls}`.trim() });
  (ramp || []).forEach((c) => el.append(h('i', { style: { background: c } })));
  return el;
}

/** Icon element from a feedback icon descriptor ({ sprite, frame } | { swatch }). */
export function iconOf(desc, size = 16) {
  if (!desc) return null;
  if (desc.swatch) return swatch(desc.swatch, 'big');
  if (desc.pixel) return pixelImg(desc.pixel, { size });
  return spriteImg(desc.sprite, { frame: desc.frame ?? 0, size });
}

/** Mini-game medal: a coloured pixel disc (bronze | silver | gold) + optional label. */
export function medalChip(tier, label = null) {
  return h('span', { class: `medal medal-${tier}`, title: label || null }, h('i', { 'aria-hidden': 'true' }), label ? h('span', {}, label) : null);
}

/** Button helper. */
export function button(label, onClick, { cls = '', icon = null, disabled = false, title = null } = {}) {
  return h('button', { type: 'button', class: `btn ${cls}`.trim(), onclick: onClick, disabled, title }, icon, label != null ? h('span', { class: 'btn-label' }, label) : null);
}
