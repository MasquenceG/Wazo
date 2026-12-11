// Pure helpers of the scenes and the UI: clock, formatting, platform, texts, icons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { local, H } from './game-helpers.js';
import { createClock, msToNextDay } from '../src/scenes/clock.js';
import { formatDate, formatDayKeyLabel, minutesLeft, formatCount } from '../src/ui/format.js';
import { detectPlatform, homeTipKey, isStandalone } from '../src/ui/platform.js';
import { tt, UI_TEXTS } from '../src/ui/texts-ui.js';
import { hasText } from '../src/game/text.js';
import { PIXEL_ICONS, mapRuns, mirrorMap, pixelIconURL } from '../src/ui/pixel-icons.js';
import { frenchSpacing } from '../src/ui/dom.js';

test('French spacing (QA v1.1): no-break space before ! ? : ; » and after «, nothing else changes', () => {
  assert.equal(frenchSpacing('Miaou ? Euh… piou !'), 'Miaou ? Euh… piou !');
  assert.equal(frenchSpacing('Mélodie : 3 notes ; « Piou »'), 'Mélodie : 3 notes ; « Piou »');
  assert.equal(frenchSpacing('Acheter — 15'), 'Acheter — 15');
  assert.equal(frenchSpacing('Bravo!'), 'Bravo!');
  assert.equal(frenchSpacing(42), '42');
});

test('clock: offset and advance', () => {
  let wall = 1000;
  const clock = createClock(() => wall, 500);
  assert.equal(clock.now(), 1500);
  clock.advance(2 * H);
  assert.equal(clock.now(), 1500 + 2 * H);
  wall = 2000;
  assert.equal(clock.now(), 2500 + 2 * H);
  clock.offset = 0;
  assert.equal(clock.now(), 2000);
});

test('msToNextDay lands one minute after the 4 h rollover', () => {
  const now = local(2026, 12, 10, 22, 30);
  assert.equal(new Date(now + msToNextDay(now)).getHours(), 4);
  assert.equal(new Date(now + msToNextDay(now)).getDate(), 11);
  const early = local(2026, 12, 10, 2, 0);
  const t = new Date(early + msToNextDay(early));
  assert.equal(t.getDate(), 10);
  assert.equal(t.getHours(), 4);
  assert.equal(t.getMinutes(), 1);
});

test('formatting helpers', () => {
  assert.equal(formatDate(local(2026, 12, 1)), '1er décembre 2026');
  assert.equal(formatDate(local(2026, 12, 10)), '10 décembre 2026');
  assert.equal(formatDayKeyLabel('2027-02-14'), '14 février 2027');
  assert.equal(formatDate(null), '');
  assert.equal(minutesLeft(10 * 60000 + 1, 0), 11);
  assert.equal(minutesLeft(0, 5000), 0);
  assert.equal(formatCount(12345), '12 345'); // narrow no-break space (French)
  assert.equal(formatCount(-3), '0');
});

test('platform detection and home-screen tip key', () => {
  assert.equal(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'ios');
  assert.equal(detectPlatform('Mozilla/5.0 (Macintosh)', { platform: 'MacIntel', maxTouchPoints: 5 }), 'ios');
  assert.equal(detectPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), 'android');
  assert.equal(detectPlatform('Mozilla/5.0 (Windows NT 10.0)'), 'other');
  assert.equal(homeTipKey('ios', true), 'options.homeTipInstalled');
  assert.equal(homeTipKey('android', false), 'options.homeTipAndroid');
  assert.equal(homeTipKey('other', false), 'options.homeTip');
  assert.equal(isStandalone({ matchMedia: () => ({ matches: true }) }), true);
  assert.equal(isStandalone({ navigator: { standalone: false } }), false);
});

test('tt reads texts.js first, then UI_TEXTS, with the usual tokens', () => {
  const state = { bird: { name: 'Pépin', pronoun: 'elle' } };
  assert.equal(tt('ui.ok'), 'OK');
  assert.equal(tt('hud.level', { level: 3 }), 'Niv. 3');
  assert.equal(tt('play.fullGamesLeft', { n: 1 }), "Encore 1 partie avec toutes les graines aujourd'hui.");
  assert.match(tt('care.gauges', {}, state), /Pépin/);
  assert.equal(tt('nope.missing'), 'nope.missing');
  // an object node of texts.js is not a text: fall back to UI_TEXTS
  assert.equal(tt('carnet.titlesLabel'), 'Titres');
});

test('UI_TEXTS never shadows a key of texts.js (move them as is)', () => {
  const walk = (node, prefix) => Object.entries(node).flatMap(([k, v]) => (typeof v === 'object' && !Array.isArray(v) ? walk(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
  for (const key of walk(UI_TEXTS, '')) assert.equal(hasText(key), false, `${key} already exists in texts.js`);
});

function sources(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? sources(p) : p.endsWith('.js') ? [p] : [];
  });
}

test('every literal tt() key used by scenes and UI resolves to a text', () => {
  const files = [...sources('src/ui'), ...sources('src/scenes')];
  const missing = [];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\btt\('([a-zA-Z0-9_.]+)'/g)) {
      if (tt(m[1], { variant: 0 }) === m[1]) missing.push(`${f}: ${m[1]}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('pixel icons: rectangular maps, runs and data URLs', () => {
  for (const [name, rows] of Object.entries(PIXEL_ICONS)) {
    const w = rows[0].length;
    for (const r of rows) assert.equal(r.length, w, `${name} rows have the same width`);
    assert.ok(pixelIconURL(name).startsWith('data:image/svg+xml'), name);
  }
  assert.deepEqual(mirrorMap(['ab.', '.cd']), ['.ba', 'dc.']);
  const runs = mapRuns(['KK.K']);
  assert.equal(runs.length, 2);
});
