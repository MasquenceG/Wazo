import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  KEY_RAMPS, MARKERS, parseColor, normalizeRamps, rampsKey, buildRecolorMap, recolorPixels,
  findMarkers, eraseMarkerAt, resolveAnchors, extractAnchors, tagMap, tagList,
} from '../src/core/pixels.js';

function strip(w, h, fill = null) {
  const data = new Uint8ClampedArray(w * h * 4);
  if (fill) for (let i = 0; i < w * h; i++) data.set(parseColor(fill), i * 4);
  return data;
}
const px = (data, w, x, y, c) => data.set(parseColor(c), (y * w + x) * 4);
const at = (data, w, x, y) => Array.from(data.slice((y * w + x) * 4, (y * w + x) * 4 + 4));
const rgba = (c) => Array.from(parseColor(c));

test('parseColor handles #rgb, #rrggbb, #rrggbbaa', () => {
  assert.deepEqual(rgba('#f0a'), [255, 0, 170, 255]);
  assert.deepEqual(rgba('#00ff00'), [0, 255, 0, 255]);
  assert.deepEqual(rgba('#00000040'), [0, 0, 0, 64]);
  assert.equal(parseColor(null), null);
  assert.throws(() => parseColor('#zzz'));
});

test('recolouring replaces exactly the 12 key colours, keeps alpha and other colours', () => {
  const ramps = {
    body: ['#d9b48a', '#a87a4f', '#6f4c2e'],
    wing: ['#B8D4FF', '#6f9be8', '#3f62ad'],
    belly: ['#fff09a', '#f2cf3c', '#b8901c'],
    accent: ['#ffd0dc', '#f29ab2', '#c0607e'],
  };
  const keys = Object.values(KEY_RAMPS).flat();
  const others = ['#2e1d26', '#ff8081', '#ffd37a', '#00ff00'];
  const w = keys.length + others.length + 1;
  const data = strip(w, 1);
  keys.forEach((k, i) => px(data, w, i, 0, k));
  others.forEach((c, i) => px(data, w, keys.length + i, 0, c));
  // a half-transparent key pixel keeps its alpha
  data.set([0xe0, 0x40, 0x40, 128], (w - 1) * 4);
  const n = recolorPixels(data, ramps);
  assert.equal(n, keys.length + 1);
  const targets = ['body', 'wing', 'belly', 'accent'].flatMap((z) => ramps[z].map((c) => c.toLowerCase()));
  targets.forEach((c, i) => assert.deepEqual(at(data, w, i, 0), rgba(c), `key ${keys[i]}`));
  others.forEach((c, i) => assert.deepEqual(at(data, w, keys.length + i, 0), rgba(c), `untouched ${c}`));
  assert.deepEqual(at(data, w, w - 1, 0), [0xa8, 0x7a, 0x4f, 128]);
});

test('partial ramps only recolour the given zones; transparent pixels untouched', () => {
  const data = strip(3, 1);
  px(data, 3, 0, 0, '#ff8080');
  px(data, 3, 1, 0, '#80a0ff');
  const n = recolorPixels(data, { body: ['#111111', '#222222', '#333333'] });
  assert.equal(n, 1);
  assert.deepEqual(at(data, 3, 0, 0), rgba('#111111'));
  assert.deepEqual(at(data, 3, 1, 0), rgba('#80a0ff'));
  assert.deepEqual(at(data, 3, 2, 0), [0, 0, 0, 0]);
  assert.equal(buildRecolorMap({}).size, 0);
});

test('rampsKey is stable and case-insensitive', () => {
  const a = rampsKey({ wing: ['#AABBCC', '#000', '#fff'], body: ['#010203', '#040506', '#070809'] });
  const b = rampsKey({ body: ['#010203', '#040506', '#070809'], wing: ['#aabbcc', '#000000', '#ffffff'] });
  assert.equal(a, b);
  assert.equal(rampsKey(null), '');
  assert.deepEqual(normalizeRamps({ belly: ['#abc'] }), {});
});

test('findMarkers locates head/neck per frame and lists duplicates', () => {
  const fw = 4;
  const w = fw * 3;
  const data = strip(w, 4, '#a02020');
  px(data, w, 1, 0, MARKERS.head);
  px(data, w, 2, 3, MARKERS.neck);
  px(data, w, fw + 3, 1, MARKERS.neck);
  px(data, w, fw + 0, 2, MARKERS.neck); // duplicate in frame 1
  const m = findMarkers(data, w, 4, fw, 4);
  assert.deepEqual(m[0].head, { x: 1, y: 0 });
  assert.deepEqual(m[0].neck, { x: 2, y: 3 });
  assert.equal(m[1].head, null);
  assert.deepEqual(m[1].neck, { x: 3, y: 1 });
  assert.equal(m[1].extras.length, 1);
  assert.deepEqual(m[2], { head: null, neck: null, extras: [] });
});

test('erasing a marker uses the most frequent opaque neighbour, else transparent', () => {
  const w = 5;
  const data = strip(w, 3);
  // neighbours of (2,1): 3 x A, 2 x B, rest transparent
  px(data, w, 1, 0, '#aaaaaa'); px(data, w, 2, 0, '#aaaaaa'); px(data, w, 3, 2, '#aaaaaa');
  px(data, w, 1, 1, '#bbbbbb'); px(data, w, 3, 1, '#bbbbbb');
  px(data, w, 2, 1, MARKERS.head);
  eraseMarkerAt(data, w, 3, 2, 1);
  assert.deepEqual(at(data, w, 2, 1), rgba('#aaaaaa'));

  const lonely = strip(3, 3);
  px(lonely, 3, 1, 1, MARKERS.neck);
  eraseMarkerAt(lonely, 3, 3, 1, 1);
  assert.deepEqual(at(lonely, 3, 1, 1), [0, 0, 0, 0]);
});

test('erasing ignores marker neighbours and pixels of the next frame', () => {
  const fw = 3;
  const w = fw * 2;
  const data = strip(w, 3);
  px(data, w, 2, 1, MARKERS.head);
  px(data, w, 2, 0, MARKERS.neck);
  px(data, w, 1, 1, '#123456');
  for (let y = 0; y < 3; y++) px(data, w, 3, y, '#ffffff'); // next frame column
  const res = extractAnchors(data, w, 3, fw, 3, {});
  assert.deepEqual(at(data, w, 2, 1), rgba('#123456'));
  assert.deepEqual(at(data, w, 2, 0), rgba('#123456'));
  assert.ok(res.found);
});

test('fallback: frame without marker takes the previous frame of the same tag, else null', () => {
  const markers = [
    { head: { x: 1, y: 1 }, neck: { x: 2, y: 2 }, extras: [] }, // idle 0
    { head: null, neck: null, extras: [] }, // idle 1 → idle 0
    { head: null, neck: { x: 5, y: 5 }, extras: [] }, // idle 2 → head from idle 0
    { head: null, neck: null, extras: [] }, // sleep 0 → null (first of its tag)
    { head: null, neck: null, extras: [] }, // sleep 1 → null
    { head: { x: 9, y: 9 }, neck: null, extras: [] }, // untagged frame
  ];
  const tags = [{ name: 'idle', from: 0, to: 2, dir: 'pingpong' }, { name: 'sleep', from: 3, to: 4 }];
  const a = resolveAnchors(markers, tags);
  assert.deepEqual(a[1], { head: { x: 1, y: 1 }, neck: { x: 2, y: 2 } });
  assert.deepEqual(a[2], { head: { x: 1, y: 1 }, neck: { x: 5, y: 5 } });
  assert.deepEqual(a[3], { head: null, neck: null });
  assert.deepEqual(a[4], { head: null, neck: null });
  assert.deepEqual(a[5], { head: { x: 9, y: 9 }, neck: null });
});

test('markers are erased before recolouring: the replacement pixel is recoloured too', () => {
  const w = 3;
  const data = strip(w, 3, '#e04040');
  px(data, w, 1, 1, MARKERS.head);
  const { anchors } = extractAnchors(data, w, 3, w, 3, { idle: { from: 0, to: 0 } });
  assert.deepEqual(anchors[0].head, { x: 1, y: 1 });
  recolorPixels(data, { body: ['#000001', '#000002', '#000003'] });
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) assert.deepEqual(at(data, w, x, y), rgba('#000002'));
});

test('tagMap / tagList convert between the JSON array and the registry map', () => {
  const arr = [{ name: 'idle', from: 0, to: 3, dir: 'pingpong' }, { name: 'hop', from: 4, to: 7 }];
  const map = tagMap(arr);
  assert.deepEqual(map, { idle: { from: 0, to: 3, dir: 'pingpong' }, hop: { from: 4, to: 7, dir: 'forward' } });
  assert.deepEqual(tagList(map).map((t) => t.name), ['idle', 'hop']);
});
