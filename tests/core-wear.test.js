import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkWear, wornCell, setWear, drawDressed } from '../src/core/wear.js';
import { tagMap } from '../src/core/pixels.js';
import { SPRITES } from '../src/data/sprites.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url));
const data = JSON.parse(read('assets/wear/wear.json'));
const bird = JSON.parse(read('assets/sprites/bird.json'));
const tags = tagMap(bird.tags);
const ids = Object.keys(SPRITES).filter((id) => id.startsWith('acc.'));
const BACK = tags.spin.from + 3; // same height as FRONT
const FRONT = tags.spin.from + 1;

test('wear: every accessory of the game is drawn for every frame of the bird', () => {
  assert.equal(checkWear(data), null);
  assert.equal(data.frames, bird.frames.length);
  assert.deepEqual(Object.keys(data.items).sort(), [...ids].sort());
  for (const id of ids) {
    for (let f = 0; f < data.frames; f++) assert.ok(wornCell(data, id, 'front', f), `${id} missing on frame ${f}`);
  }
});

test('wear: rectangles fit in the PNG (safe canvas size on phones)', () => {
  const png = read('assets/wear/wear.png');
  const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  assert.ok(w <= 4096 && h <= 4096);
  for (const [x, y, rw, rh] of data.rects) assert.ok(x >= 0 && y >= 0 && x + rw <= w && y + rh <= h);
});

test('wear: nothing hangs on the chest when the bird turns its back; the cape goes behind it when it faces us', () => {
  const bottom = (id, f) => { const c = wornCell(data, id, 'front', f); return c.y + c.h; };
  for (const n of ['bell', 'heart', 'binoculars', 'medal', 'pearls', 'clover', 'locket']) {
    assert.ok(bottom(`acc.neck.${n}`, BACK) < bottom(`acc.neck.${n}`, FRONT) - 1, `${n} hangs on the back`);
  }
  assert.ok(wornCell(data, 'acc.neck.cape', 'back', FRONT));
  assert.equal(wornCell(data, 'acc.neck.cape', 'back', BACK), null);
});

test('wear: mirrored position', () => {
  const a = wornCell(data, 'acc.head.party', 'front', 0);
  const b = wornCell(data, 'acc.head.party', 'front', 0, { flip: true });
  assert.equal(a.x + b.x + a.w, 48);
  assert.equal(a.y, b.y);
});

test('drawDressed: behind, bird, in front; without the atlas, back to the icons', () => {
  const log = [];
  const ctx = { globalAlpha: 1, save() {}, restore() {}, translate() {}, scale() {}, drawImage: (img) => log.push(img) };
  const sprite = { image: 'bird', frameW: 48, frameH: 48, frames: bird.frames, source: 'real', anchors: [] };
  setWear(data, 'wear');
  drawDressed(ctx, sprite, FRONT, 0, 0, { neck: 'acc.neck.cape', head: 'acc.head.wool' });
  assert.deepEqual(log.splice(0), ['wear', 'bird', 'wear', 'wear']);
  drawDressed(ctx, sprite, FRONT, 0, 0, null);
  assert.deepEqual(log.splice(0), ['bird']);
  setWear(null);
  drawDressed(ctx, sprite, FRONT, 0, 0, { head: 'acc.head.wool' });
  assert.deepEqual(log, ['bird']); // no anchor on this frame: nothing more, no error
});

test('checkWear refuses an incomplete atlas', () => {
  assert.ok(checkWear(null));
  assert.ok(checkWear({ frames: 2, rects: [], items: { a: { front: [0], back: null } } }));
  assert.ok(checkWear({ frames: 1, rects: [], items: { a: { front: [[3, 0, 0]], back: null } } }));
});
