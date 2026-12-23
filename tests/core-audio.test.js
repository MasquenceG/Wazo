import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createAudio, pentatonicHz, signatureDuration, melodyDuration, itemDuration, planSequence, musicPhrase, musicSteps,
  SFX_NAMES, VOICE_MS, MUSIC_DEFAULTS,
} from '../src/core/audio.js';

/** Deterministic rng (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('pentatonic degrees: octave every 5 degrees', () => {
  assert.equal(pentatonicHz(440, 0), 440);
  assert.equal(pentatonicHz(440, 5), 880);
  assert.equal(pentatonicHz(440, -5), 220);
  assert.ok(Math.abs(pentatonicHz(440, 3) - 660) < 1e-9);
});

test('durations: signature (repeat), melody (180 ms default), items', () => {
  const sig = { notes: [[3000, 3200, 100, 50], [2800, 2800, 80]], repeat: 2 };
  assert.equal(signatureDuration(sig), (150 + 80) * 2);
  assert.equal(signatureDuration(null), 0);
  assert.equal(melodyDuration([0, [2, 300], { deg: 4, ms: 120 }]), 180 + 300 + 120);
  assert.equal(itemDuration({ call: sig }), 460);
  assert.equal(itemDuration({ voice: 'trill' }), VOICE_MS.trill);
  assert.equal(itemDuration({ note: [440, 250] }), 250);
  assert.equal(itemDuration({ wait: 700 }), 700);
});

test('planSequence: chained with gaps, `at` for a canon, wait replaces the gap', () => {
  const a = { call: { notes: [[3000, 3000, 200, 0]] } };
  const b = { voice: 'piou' };
  const plan = planSequence([a, b, { wait: 500 }, { melody: [0, 1], gap: 0 }, { note: [440, 100], at: 50 }], 250);
  assert.deepEqual(plan.steps.map((s) => s.at), [0, 450, 830, 1330, 50]);
  assert.equal(plan.totalMs, 1330 + 360);
  assert.deepEqual(planSequence([]), { steps: [], totalMs: 0 });
});

test('musicPhrase: n degrees in 0..9, steps of at most 2, ends on a tonic', () => {
  for (let seed = 1; seed < 200; seed++) {
    const p = musicPhrase(rng(seed), 8);
    assert.equal(p.length, 8);
    for (const d of p) assert.ok(Number.isInteger(d) && d >= 0 && d <= 9);
    for (let i = 1; i < p.length - 1; i++) assert.ok(Math.abs(p[i] - p[i - 1]) <= 2, `seed ${seed}`);
    assert.ok([0, 5].includes(p[7]));
  }
  assert.deepEqual(musicPhrase(rng(7)), musicPhrase(rng(7)));
});

test('musicSteps: degrees, rests and [degree, beats]', () => {
  assert.deepEqual(musicSteps([0, null, [4, 2], '-', [null, 0.5]]), [
    { deg: 0, beats: 1 }, { deg: null, beats: 1 }, { deg: 4, beats: 2 }, { deg: null, beats: 1 }, { deg: null, beats: 0.5 },
  ]);
});

test('without WebAudio: three buses, silent calls, inert music handles, sequence still times its steps', async () => {
  const a = createAudio();
  assert.deepEqual(a.getVolumes(), { sfx: 0.7, ambience: 0.3, music: 0.25 });
  a.setVolumes({ music: 2, sfx: -1 });
  assert.deepEqual(a.getVolumes(), { sfx: 0, ambience: 0.3, music: 1 });
  a.setMusicDuck(0.5);
  assert.equal(a.visitorCall({ notes: [[3000, 3000, 100]] }), 0);
  assert.equal(a.sfx('shutter'), 0);
  const box = a.musicBox([0, 2, 4], { tempo: 120 });
  assert.equal(box.playing, false);
  box.stop();
  assert.equal(a.music({ f0: 2400 }).playing, false);
  assert.equal(a.musicPlaying, false);
  a.music(null);
  a.ambience('bg.window', { rain: true, night: true });
  a.ambience('shore', { season: 'winter' });
  a.ambience('mountain', { season: 'summer' });
  const seen = [];
  const seq = a.sequence([{ voice: 'piou' }, { note: [440, 20] }], { gap: 10, onStep: (i) => seen.push(i) });
  assert.equal(seq.totalMs, 130 + 10 + 20);
  await seq.done;
  assert.deepEqual(seen, [0, 1]);
  const cut = a.sequence([{ wait: 5000 }]);
  cut.stop();
  await cut.done;
  assert.ok(SFX_NAMES.includes('shutter') && SFX_NAMES.includes('flip'));
  assert.equal(MUSIC_DEFAULTS.pitchDiv, 4);
});
