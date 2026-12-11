import { test } from 'node:test';
import assert from 'node:assert/strict';
import { upscaleNearest, photoFilename, shareOrDownload, capturePNG, computeLayout } from '../src/core/renderer.js';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} vs ${b}`);

test('computeLayout: a tall phone (PWA, notch) is filled edge to edge, the world centred in the safe area', () => {
  // iPhone 15 installed: 393x852 CSS px, dpr 3, status bar 59 px, home indicator 34 px
  const L = computeLayout({ vw: 393, vh: 852, dpr: 3, insets: { top: 59, bottom: 34 } });
  near(L.s, 393 / 180, 'scale fills the width');
  assert.deepEqual([L.view.width, L.view.x0], [180, 0]);
  assert.ok(L.view.height * L.s >= 852, 'canvas covers the full height');
  assert.equal(L.view.y0, 41); // (59 + (759 - 698.7) / 2) / 2.18 = 40.8
  assert.deepEqual([L.canvas.left, L.canvas.top], [0, 0]);
  assert.deepEqual([L.ui.left, L.ui.top, L.ui.height], [0, 0, 852]);
  near(L.ui.width, 393, 'ui spans the width');
  near(L.world.top, 41 * L.s, 'world top');
  assert.ok(L.world.top >= 59 && L.world.top + L.world.height <= 852 - 34 + L.s, 'world inside the safe area');
});

test('computeLayout: Android standalone (no insets) and exact 9:16 screens', () => {
  const A = computeLayout({ vw: 412, vh: 839, dpr: 2.625 });
  near(A.s, 412 / 180, 'fills the width');
  assert.ok(A.view.height * A.s >= 839);
  assert.equal(A.view.y0, Math.round((839 - 320 * A.s) / 2 / A.s));
  const B = computeLayout({ vw: 360, vh: 640, dpr: 3 });
  assert.deepEqual([B.s, B.view.width, B.view.height, B.view.x0, B.view.y0], [2, 180, 320, 0, 0]);
});

test('computeLayout: a short viewport repeats the side columns and leaves no sliver uncovered', () => {
  // phone browser with its bars: height-limited, ~5 logical px of side band each side
  const L = computeLayout({ vw: 393, vh: 660, dpr: 3 });
  near(L.s, 660 / 320, 'fills the height');
  assert.ok(L.view.x0 > 0 && L.view.width > 180);
  assert.ok(L.canvas.left <= 0, 'canvas starts at or before the left edge');
  assert.ok(L.canvas.left + L.view.width * L.s >= 393, 'and ends at or after the right edge');
  near(L.world.left, (393 - 180 * L.s) / 2, 'world centred');
  assert.equal(L.view.y0, 0);
});

test('computeLayout: desktop keeps an integer scale and dark side bands', () => {
  const L = computeLayout({ vw: 1920, vh: 1080, dpr: 1 });
  assert.equal(L.s, 3);
  assert.deepEqual([L.view.width, L.view.x0], [180, 0]);
  assert.equal(L.canvas.left, 690);
  assert.equal(L.view.height, 360);
  assert.equal(L.view.y0, 20);
  assert.deepEqual([L.ui.left, L.ui.top, L.ui.width, L.ui.height], [690, 0, 540, 1080]);
});

test('upscaleNearest: every pixel becomes an exact scale x scale block', () => {
  // 2x2 image: red, green / blue, transparent
  const src = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0]);
  const out = upscaleNearest(src, 2, 2, 3);
  assert.equal(out.length, 6 * 6 * 4);
  const px = (x, y) => Array.from(out.subarray((y * 6 + x) * 4, (y * 6 + x) * 4 + 4));
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 6; x++) {
      const sx = Math.floor(x / 3);
      const sy = Math.floor(y / 3);
      assert.deepEqual(px(x, y), Array.from(src.subarray((sy * 2 + sx) * 4, (sy * 2 + sx) * 4 + 4)), `${x},${y}`);
    }
  }
  assert.deepEqual(upscaleNearest(src, 2, 2, 0), src); // scale clamped to 1
  assert.equal(upscaleNearest(new Uint8ClampedArray(180 * 320 * 4), 180, 320, 4).length, 720 * 1280 * 4);
});

test('photoFilename: wazo-{name}-{AAAA-MM-JJ}.png, slug without accents', () => {
  const d = new Date(2026, 11, 5, 23, 59);
  assert.equal(photoFilename('Piou', d), 'wazo-piou-2026-12-05.png');
  assert.equal(photoFilename("Câline l'Hélène", d), 'wazo-caline-l-helene-2026-12-05.png');
  assert.equal(photoFilename('', d), 'wazo-oiseau-2026-12-05.png');
});

function fakeDoc() {
  const clicks = [];
  return {
    clicks,
    body: { appendChild() {} },
    createElement: () => ({ style: {}, click() { clicks.push({ href: this.href, download: this.download }); }, remove() {} }),
  };
}

test('shareOrDownload: shares the file when possible, else downloads; a cancelled share stays cancelled', async () => {
  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
  const shared = [];
  const nav = { canShare: ({ files }) => files.length === 1, share: async (data) => { shared.push(data.files[0].name); } };
  assert.equal(await shareOrDownload(blob, 'wazo-a.png', { nav, doc: fakeDoc() }), 'shared');
  assert.deepEqual(shared, ['wazo-a.png']);

  const doc = fakeDoc();
  assert.equal(await shareOrDownload(blob, 'wazo-b.png', { nav: {}, doc }), 'downloaded');
  assert.equal(doc.clicks[0].download, 'wazo-b.png');
  assert.match(doc.clicks[0].href, /^blob:/);

  const refused = { canShare: () => true, share: async () => { const e = new Error('no gesture'); e.name = 'NotAllowedError'; throw e; } };
  const doc2 = fakeDoc();
  assert.equal(await shareOrDownload(blob, 'wazo-c.png', { nav: refused, doc: doc2 }), 'downloaded');
  assert.equal(doc2.clicks.length, 1);

  const cancel = { canShare: () => true, share: async () => { const e = new Error('closed'); e.name = 'AbortError'; throw e; } };
  const doc3 = fakeDoc();
  assert.equal(await shareOrDownload(blob, 'wazo-d.png', { nav: cancel, doc: doc3 }), 'cancelled');
  assert.equal(doc3.clicks.length, 0);
});

test('capturePNG rejects (never throws) when there is no canvas to draw into', async () => {
  const canvas = { width: 2, height: 2, getContext: () => ({ getImageData: () => ({ data: new Uint8ClampedArray(16) }) }) };
  await assert.rejects(capturePNG(canvas, 4));
});
