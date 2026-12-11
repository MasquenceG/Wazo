import { test } from 'node:test';
import assert from 'node:assert/strict';
import { upscaleNearest, photoFilename, shareOrDownload, capturePNG } from '../src/core/renderer.js';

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
