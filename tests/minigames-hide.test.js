import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hideParams } from '../src/game/minigame-rules.js';
import { mulberry32 } from '../src/game/rng.js';
import { fakeHost, lastHud, runUntil, stubCtx } from './minigames-helpers.js';
import hide from '../src/minigames/hide.js';
import { roundConfig, potXs, potZone, applySwap, finalSlot, genSwaps, swapPose, potAt, POT_VISIBLE_W } from '../src/minigames/hide-logic.js';
import { DECORS } from '../src/data/decors.js';
import { SPRITES } from '../src/data/sprites.js';
import { paintPlaceholder } from '../src/core/assets.js';

const H = hideParams('normal');
const HH = hideParams('challenge');
const hidePots = H.potsAt;
const hideSwaps = H.swapsAt;
const hideSwapMs = H.swapMsAt;

test('round table: 3 / 4 / 5 pots, 3 + r swaps of max(220, 450 - 30 r) ms', () => {
  const t = [1, 2, 3, 4, 5, 6, 7, 8].map((r) => roundConfig(r, H));
  assert.deepEqual(t.map((c) => c.pots), [3, 3, 3, 4, 4, 4, 5, 5]);
  assert.deepEqual(t.map((c) => c.swaps), [4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(t.map((c) => c.swapMs), [420, 390, 360, 330, 300, 270, 240, 220]);
});

test('pots are evenly spaced, centred, inside the screen and never overlap', () => {
  for (const n of [3, 4, 5]) {
    const xs = potXs(n);
    assert.equal(xs.length, n);
    const gaps = xs.slice(1).map((x, i) => x - xs[i]);
    assert.ok(gaps.every((g) => g === gaps[0]), `even ${n}`);
    assert.ok(gaps[0] >= H.potSize, `no overlap ${n}`);
    assert.ok(xs[0] - 16 >= 0 && xs[n - 1] + 16 <= 180, `inside ${n}`);
    assert.ok(Math.abs(xs[0] + xs[n - 1] - 180) <= 1, `centred ${n}`);
  }
  assert.deepEqual(potXs(3), [44, 90, 136]);
  assert.deepEqual(potXs(5), [20, 55, 90, 125, 160]);
});

/** Pot centres as hide.js computes them in a decor zone. */
const zoneXs = (n, z) => potXs(n, { xMin: z.xMin, xMax: z.xMax, potW: POT_VISIBLE_W, margin: 0 });
const hex = (img, x, y) => {
  const i = (y * img.width + x) * 4;
  return `#${[0, 1, 2].map((k) => img.data[i + k].toString(16).padStart(2, '0')).join('')}`;
};

test('pots per decor (QA v1.1): every decor has a pot line, 3 / 4 / 5 visible pots stay in its band without overlapping', () => {
  for (const d of DECORS) {
    const z = potZone(d.id);
    assert.ok(z && z.y > 200 && z.y + 13 < 300, `${d.id}: pot line on the ground`);
    for (const n of [3, 4, 5]) {
      const xs = zoneXs(n, z);
      const gaps = xs.slice(1).map((x, i) => x - xs[i]);
      assert.ok(gaps.every((g) => g >= POT_VISIBLE_W && Math.abs(g - gaps[0]) <= 1), `${d.id} ${n}: ${xs}`);
      assert.ok(xs[0] - 13 >= z.xMin && xs[n - 1] + 12 < z.xMax && xs[n - 1] + 12 < 180, `${d.id} ${n}: ${xs} in [${z.xMin}, ${z.xMax}]`);
    }
  }
  assert.equal(potZone('bg.nowhere'), null);
});

test('orchard: no pot stands over the apple tree trunk, in Normal (3-5 pots) and Défi (4-5 pots)', () => {
  const img = paintPlaceholder(SPRITES['bg.orchard'], 'bg.orchard');
  const TRUNK = new Set(['#2e1d26', '#d9a066', '#a0663d', '#66402c']);
  const z = potZone('bg.orchard');
  let trunkRight = 0;
  for (let y = z.y - 16; y <= z.y + 15; y++) {
    let x = 30; // inside the trunk
    while (TRUNK.has(hex(img, x + 1, y))) x += 1;
    trunkRight = Math.max(trunkRight, x);
  }
  assert.ok(trunkRight >= 40 && trunkRight < 50, `trunk right edge ${trunkRight}`);
  for (const n of [3, 4, 5]) assert.ok(zoneXs(n, z)[0] - 13 > trunkRight, `${n} pots: ${zoneXs(n, z)}`);
});

test('pond: the pots stand on the front bank, not on the water', () => {
  const img = paintPlaceholder(SPRITES['bg.pond'], 'bg.pond');
  const WATER = new Set(['#4a95d1', '#a6e0f0', '#2c5f99']);
  const z = potZone('bg.pond');
  for (const n of [3, 4, 5]) {
    for (const x of zoneXs(n, z)) for (let dx = -12; dx <= 12; dx += 4) assert.ok(!WATER.has(hex(img, x + dx, z.y + 13)), `${n} pots, x ${x + dx}`);
  }
});

test('the game puts its pots on the decor line (host.decor), the default line without it', () => {
  for (const [decor, mode] of [['bg.orchard', 'normal'], ['bg.window', 'challenge'], ['bg.woods', 'challenge']]) {
    const { host } = fakeHost({ seed: 2, mode, decor });
    const game = hide.create(host);
    const z = potZone(decor);
    const d = game.debug();
    assert.equal(d.potY, z.y, decor);
    assert.deepEqual(d.xs, zoneXs(d.pots.length, z), decor);
  }
  const { host } = fakeHost({ seed: 2 });
  const d = hide.create(host).debug();
  assert.equal(d.potY, H.potsY);
  assert.deepEqual(d.xs, potXs(3));
});

test('swaps move the bird slot like a shell game', () => {
  assert.equal(applySwap(0, [0, 2]), 2);
  assert.equal(applySwap(2, [0, 2]), 0);
  assert.equal(applySwap(1, [0, 2]), 1);
  assert.equal(finalSlot(0, [[0, 1], [1, 2], [0, 2]]), 0);
  assert.equal(finalSlot(1, [[0, 1], [1, 2], [0, 2]]), 2);
});

test('generated swaps: right count, valid distinct pairs, never the same pair twice in a row, the bird always moves', () => {
  const rand = mulberry32(42);
  let involved = 0;
  let total = 0;
  for (let r = 1; r <= 8; r++) {
    for (let k = 0; k < 50; k++) {
      const n = hidePots(r);
      const start = Math.floor(rand() * n);
      const swaps = genSwaps(n, hideSwaps(r), start, rand);
      assert.equal(swaps.length, hideSwaps(r));
      let slot = start;
      let moved = false;
      swaps.forEach(([a, b], i) => {
        assert.ok(Number.isInteger(a) && Number.isInteger(b) && a >= 0 && a < b && b < n);
        if (i) assert.ok(a !== swaps[i - 1][0] || b !== swaps[i - 1][1]);
        if (a === slot || b === slot) {
          involved += 1;
          moved = true;
        }
        slot = applySwap(slot, [a, b]);
        total += 1;
      });
      assert.ok(moved);
    }
  }
  const ratio = involved / total;
  assert.ok(ratio > 0.5 && ratio < 0.85, `bird's pot in ${Math.round(ratio * 100)} % of swaps`);
});

test('swap arcs: start and end on the line, one pot above, the other slightly below', () => {
  const a = swapPose(0, 44, 136, 220);
  assert.deepEqual([a.up.x, a.up.y, a.down.x, a.down.y], [44, 220, 136, 220]);
  const m = swapPose(0.5, 44, 136, 220, { hUp: 20, hDown: 5 });
  assert.equal(m.up.x, 90);
  assert.equal(m.down.x, 90);
  assert.equal(m.up.y, 200);
  assert.equal(m.down.y, 225);
  const e = swapPose(1, 44, 136, 220);
  assert.equal(e.up.x, 136);
  assert.equal(e.down.x, 44);
  assert.ok(Math.abs(e.up.y - 220) < 1e-9 && Math.abs(e.down.y - 220) < 1e-9);
});

test('generous pot tap zones', () => {
  const xs3 = potXs(3);
  assert.equal(potAt(44, 220, xs3, 220), 0);
  assert.equal(potAt(66, 200, xs3, 220), 0);
  assert.equal(potAt(68, 240, xs3, 220), 1);
  assert.equal(potAt(136, 187, xs3, 220), 2);
  assert.equal(potAt(136, 185, xs3, 220), -1);
  assert.equal(potAt(136, 247, xs3, 220), -1);
  assert.equal(potAt(170, 220, xs3, 220), -1);
  const xs5 = potXs(5);
  assert.equal(potAt(3, 230, xs5, 220), 0);
  assert.equal(potAt(72, 230, xs5, 220), 1);
  assert.equal(potAt(73, 230, xs5, 220), 2);
});

/** Plays: taps the right pot unless wrong(round). Records rounds, swap counts and shuffle times. */
function play(game, { wrong = () => false, viaRelease = false } = {}) {
  const rounds = [];
  let cur = null;
  runUntil(game, () => game.debug().ended, {
    dt: 10,
    each: () => {
      const d = game.debug();
      if (d.phase === 'jump' && (!cur || cur.round !== d.round)) {
        cur = { round: d.round, start: d.birdSlot, pots: d.pots.length, shuffleMs: 0 };
        rounds.push(cur);
      }
      if (d.phase === 'shuffle' && cur) cur.shuffleMs += 10;
      if (d.phase !== 'choose') return;
      cur.swaps = d.swaps;
      cur.end = d.birdSlot;
      const slot = wrong(d.round) ? (d.birdSlot + 1) % d.xs.length : d.birdSlot;
      if (viaRelease) game.pointer({ type: 'release', kind: 'press', cancelled: false, x: d.xs[slot] + 3, y: d.potY, x0: d.xs[slot], y0: d.potY });
      else game.pointer({ type: 'tap', x: d.xs[slot], y: d.potY - 10 });
    },
  });
  return rounds;
}

test('a perfect game: 8 rounds with the right pots and swaps, end() once with found 8', () => {
  const { host, log } = fakeHost({ seed: 8 });
  const game = hide.create(host);
  const ctx = stubCtx();
  const rounds = play(game);
  for (let i = 0; i < 5; i++) game.render(ctx);
  assert.equal(rounds.length, 8);
  rounds.forEach((r, i) => {
    const round = i + 1;
    assert.equal(r.pots, hidePots(round));
    assert.equal(r.swaps.length, hideSwaps(round));
    assert.equal(r.end, finalSlot(r.start, r.swaps), `bird tracked through the swaps (round ${round})`);
    const expected = hideSwaps(round) * hideSwapMs(round);
    assert.ok(Math.abs(r.shuffleMs - expected) <= 10 * (hideSwaps(round) + 1), `round ${round}: ${r.shuffleMs} ms vs ${expected} ms`);
  });
  assert.equal(log.ends.length, 1);
  assert.deepEqual(log.ends[0], { completed: true, score: 8, rounds: 8, found: 8, moves: 0 });
  assert.equal(lastHud(log, 'left'), '8 / 8');
  assert.equal(lastHud(log, 'right'), 'Manche 8 / 8');
  assert.equal(lastHud(log, 'message'), '8 sur 8 ! Bravo !');
  for (let i = 0; i < 100; i++) game.update(100);
  assert.equal(log.ends.length, 1);
});

test('wrong pots never block: a snail or a leaf, the bird pops out laughing, the next round starts', () => {
  const { host, log } = fakeHost({ seed: 3 });
  const game = hide.create(host);
  const rounds = play(game, { wrong: (r) => r % 2 === 0 });
  assert.equal(rounds.length, 8);
  assert.deepEqual(log.ends, [{ completed: true, score: 4, rounds: 8, found: 4, moves: 0 }]);
  assert.ok(log.hud.some((h) => /^Un escargot|^Une feuille/.test(h.message || '')));
  assert.ok(log.audio.some((a) => a[0] === 'voice' && a[1] === 'trill'));
  assert.equal(lastHud(log, 'message'), 'Bravo ! 4 / 8');
});

test('even with every pot wrong, the game goes to the end', () => {
  const { host, log } = fakeHost({ seed: 6 });
  const game = hide.create(host);
  play(game, { wrong: () => true, viaRelease: true });
  assert.deepEqual(log.ends, [{ completed: true, score: 0, rounds: 8, found: 0, moves: 0 }]);
});

test('taps are ignored while the pots move', () => {
  const { host } = fakeHost({ seed: 1 });
  const game = hide.create(host);
  runUntil(game, () => game.debug().phase === 'shuffle');
  const d = game.debug();
  game.pointer({ type: 'tap', x: d.xs[0], y: d.potY });
  game.pointer({ type: 'tap', x: d.xs[1], y: d.potY });
  assert.equal(game.debug().played, 0);
  assert.equal(game.debug().phase, 'shuffle');
});

test('« Grand cache-cache » round table: 4,4,4 then 5 pots, 4 + r swaps of max(200, 420 − 25 r) ms', () => {
  const t = Array.from({ length: 10 }, (_, i) => roundConfig(i + 1, HH));
  assert.deepEqual(t.map((c) => c.pots), [4, 4, 4, 5, 5, 5, 5, 5, 5, 5]);
  assert.deepEqual(t.map((c) => c.swaps), [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  assert.deepEqual(t.map((c) => c.swapMs), [395, 370, 345, 320, 295, 270, 245, 220, 200, 200]);
});

test('a perfect « Grand cache-cache »: 10 rounds with the right pots and swaps, end() once with found 10', () => {
  const { host, log } = fakeHost({ seed: 18, mode: 'challenge' });
  const game = hide.create(host);
  assert.equal(game.debug().pots.length, 4);
  const rounds = play(game);
  assert.equal(rounds.length, 10);
  rounds.forEach((r, i) => {
    const round = i + 1;
    assert.equal(r.pots, HH.potsAt(round));
    assert.equal(r.swaps.length, HH.swapsAt(round));
    assert.equal(r.end, finalSlot(r.start, r.swaps), `bird tracked through the swaps (round ${round})`);
    const expected = HH.swapsAt(round) * HH.swapMsAt(round);
    assert.ok(Math.abs(r.shuffleMs - expected) <= 10 * (HH.swapsAt(round) + 1), `round ${round}: ${r.shuffleMs} ms vs ${expected} ms`);
  });
  assert.deepEqual(log.ends, [{ completed: true, score: 10, rounds: 10, found: 10, moves: 0 }]);
  assert.equal(lastHud(log, 'left'), '10 / 10');
  assert.equal(lastHud(log, 'right'), 'Manche 10 / 10');
  assert.equal(lastHud(log, 'message'), '10 sur 10 ! Bravo !');
});

test('« Grand cache-cache » with one wrong pot: 9 / 10, the game still goes to the end', () => {
  const { host, log } = fakeHost({ seed: 19, mode: 'challenge' });
  const game = hide.create(host);
  play(game, { wrong: (r) => r === 7 });
  assert.deepEqual(log.ends, [{ completed: true, score: 9, rounds: 10, found: 9, moves: 0 }]);
  assert.equal(lastHud(log, 'message'), 'Bravo ! 9 / 10');
});