/**
 * Synthesised sound (pure WebAudio, no files) — docs/GDD.md §4.10, §4.13.
 * Three buses: sounds (sfx, default 0.7), ambience (default 0.3) and, in v1.1,
 * music (the music box, default 0.25).
 * The AudioContext is created/resumed by unlock() inside a user gesture (iOS);
 * before that, one-shot calls are silent no-ops (music handles wait for the
 * unlock). Nothing throws if audio is unavailable.
 *
 *   audio.unlock(); audio.setVolumes({ sfx, ambience, music }); audio.getVolumes()
 *   audio.voice('piou'|'chirp'|'trill'|'sulk'|'yawn', f0) → ms
 *   audio.melody(notes, f0) → ms   notes: [degree | [degree, ms] | {deg, ms}], major pentatonic of f0
 *   audio.note(hz, ms, opts?) ; audio.sfx(name) ; audio.visitorCall(signature) → ms
 *   audio.ambience(decorId | null, { night, season, rain })   ('window': fireplace + rain on the glass)
 *   v1.1:
 *   audio.musicBox(steps, { f0, tempo, stepMs, loop, gain, onEnd }) → { stop(), playing }
 *   audio.music(config | null) → generative background music (GDD §4.13), null = off
 *   audio.setMusicDuck(mult)   → music bus × mult (0.5 during mini-games, 1 otherwise)
 *   audio.sequence(items, { gap, onStep }) → { totalMs, done, stop() }   (Grand Concert)
 */

const DEFAULT_VOLUMES = Object.freeze({ sfx: 0.7, ambience: 0.3, music: 0.25 });
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
export const SFX_NAMES = ['click', 'buy', 'levelUp', 'seeds', 'splash', 'pop', 'whoosh', 'bell', 'error', 'shutter', 'flip'];
export const VOICE_KINDS = ['piou', 'chirp', 'trill', 'sulk', 'yawn'];
/** Nominal length (ms) of each voice, for planning (chirp varies, this is its mean). */
export const VOICE_MS = Object.freeze({ piou: 130, chirp: 330, trill: 380, sulk: 220, yawn: 800 });
/** Defaults of the generative music (GDD §4.13 / §10.1 `audio.music*`). */
export const MUSIC_DEFAULTS = Object.freeze({
  f0: 2600, noteMs: { min: 400, max: 800 }, phraseNotes: 8, restSec: { min: 4, max: 8 }, pitchDiv: 4, gain: 0.18,
});
const LOOKAHEAD = 0.3; // s of audio scheduled ahead by music handles
const TICK_MS = 60;

/** Frequency of a pentatonic degree (0 = f0, 5 = octave above...). Pure. */
export function pentatonicHz(f0, degree) {
  const d = Math.round(degree);
  const oct = Math.floor(d / 5);
  return f0 * PENTA[((d % 5) + 5) % 5] * 2 ** oct;
}

/** Duration (ms) of a visitor call signature { notes: [[h0, h1, dur, gap]], repeat }. Pure. */
export function signatureDuration(signature) {
  const { notes = [], repeat = 1 } = signature || {};
  const once = notes.reduce((s, [, , dur = 100, gap = 0]) => s + dur + gap, 0);
  return once * Math.max(1, repeat);
}

/** Duration (ms) of a melody (same note format as audio.melody, 180 ms by default). Pure. */
export function melodyDuration(notes) {
  return (notes || []).reduce((s, n) => s + ((Array.isArray(n) ? n[1] : n && typeof n === 'object' ? n.ms : 0) || 180), 0);
}

/** Duration (ms) of one item of audio.sequence. Pure. */
export function itemDuration(item) {
  if (!item) return 0;
  if (item.call) return signatureDuration(item.call);
  if (item.melody) return melodyDuration(item.melody);
  if (item.voice) return VOICE_MS[item.voice] || VOICE_MS.piou;
  if (item.note) return item.note[1] || 300;
  return Math.max(0, item.wait || 0);
}

/**
 * Timeline of audio.sequence. Items play one after the other, `gap` ms apart
 * (item.gap overrides); an item with `at` (ms from the start) is placed there
 * instead (canon / overlap) and the next ones follow it. Pure.
 * → { steps: [{ index, at, ms }], totalMs }
 */
export function planSequence(items, gap = 250) {
  const steps = [];
  let cursor = 0;
  let total = 0;
  (items || []).forEach((item, index) => {
    const ms = itemDuration(item);
    const at = typeof item.at === 'number' ? Math.max(0, item.at) : cursor;
    steps.push({ index, at, ms });
    cursor = at + ms + (typeof item.gap === 'number' ? item.gap : item.wait ? 0 : gap);
    total = Math.max(total, at + ms);
  });
  return { steps, totalMs: Math.round(total) };
}

/**
 * One phrase of the generative music: `n` pentatonic degrees (0..9, two
 * octaves), soft random walk (steps of -2..+2), ending on a tonic (0 or 5).
 * `rng` () → [0, 1). Pure.
 */
export function musicPhrase(rng = Math.random, n = 8) {
  const out = [];
  let d = 2 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    if (i === n - 1) d = d >= 3 ? 5 : 0;
    out.push(d);
    let step = Math.floor(rng() * 5) - 2;
    if (step === 0 && rng() < 0.5) step = d > 4 ? -1 : 1;
    d = Math.max(0, Math.min(9, d + step));
  }
  return out;
}

/** Normalises the steps of audio.musicBox: degree | null (rest) | [degree | null, beats]. Pure. */
export function musicSteps(steps) {
  return (steps || []).map((s) => {
    const [deg, beats = 1] = Array.isArray(s) ? s : [s, 1];
    return { deg: deg == null || deg === '-' ? null : Number(deg), beats: Math.max(0.125, Number(beats) || 1) };
  });
}

export function createAudio() {
  let ctx = null;
  let failed = false;
  let unlocked = false;
  let master = null;
  let buses = null;
  let noiseBuf = null;
  const volumes = { ...DEFAULT_VOLUMES };
  let musicDuck = 1;
  let wantedAmbience = null;
  let amb = null;
  let bgMusic = null; // handle of the generative music
  const warned = new Set();

  const busLevel = (name) => (name === 'music' ? volumes.music * musicDuck : volumes[name]);

  function ensure() {
    if (ctx || failed) return ctx;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) {
      failed = true;
      return null;
    }
    try {
      ctx = new AC();
      master = ctx.createDynamicsCompressor();
      master.threshold.value = -10;
      master.connect(ctx.destination);
      buses = { sfx: ctx.createGain(), ambience: ctx.createGain(), music: ctx.createGain() };
      for (const [name, bus] of Object.entries(buses)) {
        bus.gain.value = busLevel(name);
        bus.connect(master);
      }
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (!ctx || !unlocked) return;
          if (document.hidden) ctx.suspend().catch(() => {});
          else ctx.resume().catch(() => {});
        });
      }
    } catch {
      failed = true;
      ctx = null;
    }
    return ctx;
  }

  const ready = () => !!(ctx && unlocked && ctx.state === 'running');

  function safe(fn, fallback = 0) {
    if (!ready()) return fallback;
    try {
      return fn();
    } catch (err) {
      if (!warned.has(err && err.message)) {
        warned.add(err && err.message);
        console.warn('[audio]', err);
      }
      return fallback;
    }
  }

  // -- primitives ----------------------------------------------------------

  function envelope(g, t0, attack, hold, release, peak) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + attack);
    g.gain.setValueAtTime(peak, t0 + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + hold + release);
  }

  function tone({ t0 = ctx.currentTime, f0, f1 = f0, dur = 0.1, wave = 'sine', gain = 0.2, attack = 0.005, release = 0.04, bus = buses.sfx, vibrato = 0, depth = 0 }) {
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = ctx.createGain();
    envelope(g, t0, attack, Math.max(0, dur - attack), release, gain);
    o.connect(g).connect(bus);
    const end = t0 + dur + release + 0.05;
    if (vibrato > 0) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = vibrato;
      lg.gain.value = depth || f0 * 0.03;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t0);
      lfo.stop(end);
    }
    o.start(t0);
    o.stop(end);
  }

  function noise({ t0 = ctx.currentTime, dur = 0.2, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, gain = 0.2, attack = 0.005, release = 0.05, bus = buses.sfx }) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.Q.value = q;
    filt.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) filt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = ctx.createGain();
    envelope(g, t0, attack, Math.max(0, dur - attack), release, gain);
    src.connect(filt).connect(g).connect(bus);
    src.start(t0, Math.random() * 1.5);
    src.stop(t0 + dur + release + 0.05);
  }

  // -- voice ---------------------------------------------------------------

  /** Schedules a voice at t (s, context time) into `bus`; returns its length in ms. */
  function playVoice(kind, f0, t, bus) {
    switch (kind) {
      case 'chirp': {
        const n = 2 + Math.floor(Math.random() * 3);
        let dt = 0;
        for (let i = 0; i < n; i++) {
          tone({ t0: t + dt, f0: f0 * (0.92 + i * 0.04), f1: f0 * (1.22 + i * 0.04), dur: 0.05, gain: 0.16, release: 0.03, bus });
          dt += 0.09 + Math.random() * 0.07;
        }
        return Math.round((dt + 0.05) * 1000);
      }
      case 'trill':
        for (let i = 0; i < 6; i++) tone({ t0: t + i * 0.06, f0: f0 * (i % 2 ? 1.19 : 1.0) * (1 + i * 0.02), dur: 0.05, gain: 0.15, release: 0.02, bus });
        return 380;
      case 'sulk':
        tone({ t0: t, f0: f0 * 0.7, f1: f0 * 0.6, dur: 0.14, wave: 'triangle', gain: 0.16, release: 0.06, bus });
        return 220;
      case 'yawn':
        tone({ t0: t, f0: f0 * 0.75, f1: f0 * 0.42, dur: 0.6, gain: 0.09, attack: 0.08, release: 0.15, vibrato: 6, depth: f0 * 0.015, bus });
        return 800;
      case 'piou':
      default:
        tone({ t0: t, f0: f0 * 1.3, f1: f0, dur: 0.09, gain: 0.2, release: 0.035, bus });
        return 130;
    }
  }

  function voice(kind, f0 = 2600) {
    return safe(() => playVoice(kind, f0, ctx.currentTime + 0.01, buses.sfx));
  }

  /** Schedules a melody at t into `bus`; returns its length in ms. */
  function playMelody(notes, f0, t, bus) {
    let dt = 0;
    for (const n of notes || []) {
      const deg = typeof n === 'number' ? n : Array.isArray(n) ? n[0] : n.deg ?? n.d ?? 0;
      const ms = (Array.isArray(n) ? n[1] : typeof n === 'object' ? n.ms : 0) || 180;
      const hz = pentatonicHz(f0, deg);
      const dur = (ms / 1000) * 0.75;
      tone({ t0: t + dt, f0: hz * 1.04, f1: hz, dur, gain: 0.17, attack: 0.008, release: 0.05, bus });
      dt += ms / 1000;
    }
    return Math.round(dt * 1000);
  }

  function melody(notes, f0 = 2600) {
    return safe(() => playMelody(notes, f0, ctx.currentTime + 0.02, buses.sfx));
  }

  function note(hz, ms = 300, { wave = 'triangle', gain = 0.22, bus = 'sfx' } = {}) {
    return safe(() => {
      tone({ f0: hz, dur: ms / 1000, wave, gain, attack: 0.01, release: 0.08, bus: buses[bus] || buses.sfx });
      return ms;
    });
  }

  // -- interface sounds ----------------------------------------------------

  function sfx(name) {
    return safe(() => {
      const t = ctx.currentTime + 0.005;
      switch (name) {
        case 'click':
          tone({ t0: t, f0: 600, dur: 0.03, gain: 0.18, release: 0.02 });
          return 50;
        case 'buy':
          tone({ t0: t, f0: 660, dur: 0.08, wave: 'triangle', gain: 0.2 });
          tone({ t0: t + 0.1, f0: 990, dur: 0.14, wave: 'triangle', gain: 0.2, release: 0.1 });
          return 300;
        case 'levelUp':
          [523, 659, 784, 1047].forEach((hz, i) => tone({ t0: t + i * 0.11, f0: hz, dur: i === 3 ? 0.3 : 0.1, wave: 'triangle', gain: 0.2, release: i === 3 ? 0.3 : 0.05 }));
          return 800;
        case 'seeds':
          for (let i = 0; i < 4; i++) tone({ t0: t + i * 0.05, f0: 2200 + Math.random() * 600, f1: 1900, dur: 0.015, gain: 0.12, release: 0.02 });
          return 250;
        case 'splash':
          noise({ t0: t, dur: 0.35, f0: 1400, f1: 400, q: 0.8, gain: 0.3, release: 0.15 });
          tone({ t0: t + 0.05, f0: 700, f1: 1100, dur: 0.05, gain: 0.08 });
          return 500;
        case 'pop':
          tone({ t0: t, f0: 900, f1: 300, dur: 0.06, gain: 0.22, release: 0.02 });
          return 90;
        case 'whoosh':
          noise({ t0: t, dur: 0.4, f0: 300, f1: 1800, q: 1.2, gain: 0.22, attack: 0.08, release: 0.12 });
          return 550;
        case 'bell':
          [1, 2.76, 5.4].forEach((m, i) => tone({ t0: t, f0: 1320 * m, dur: 0.02, gain: 0.12 / (i + 1), release: 1.1 - i * 0.3 }));
          return 1200;
        case 'error':
          tone({ t0: t, f0: 440, dur: 0.11, wave: 'triangle', gain: 0.16 });
          tone({ t0: t + 0.13, f0: 330, dur: 0.16, wave: 'triangle', gain: 0.16, release: 0.08 });
          return 380;
        case 'shutter': // v1.1 photo mode: little camera "clic-clac"
          noise({ t0: t, dur: 0.012, type: 'highpass', f0: 2500, q: 0.7, gain: 0.3, attack: 0.001, release: 0.02 });
          tone({ t0: t, f0: 1800, f1: 900, dur: 0.012, gain: 0.08, release: 0.01 });
          noise({ t0: t + 0.07, dur: 0.02, type: 'bandpass', f0: 1600, q: 1.2, gain: 0.22, attack: 0.001, release: 0.03 });
          return 140;
        case 'flip': // v1.1 card turned over (pairs game)
          noise({ t0: t, dur: 0.07, type: 'bandpass', f0: 700, f1: 2600, q: 1.4, gain: 0.16, attack: 0.01, release: 0.03 });
          return 110;
        default:
          if (!warned.has(`sfx:${name}`)) {
            warned.add(`sfx:${name}`);
            console.warn(`[audio] son inconnu : ${name}`);
          }
          return 0;
      }
    });
  }

  /**
   * Generic visitor call (data from src/data/visitors.js):
   * { wave: 'sine'|'triangle'|'square'|'noise', notes: [[hzStart, hzEnd, durMs, gapAfterMs], ...], repeat = 1, vibratoHz = 0 }
   */
  /** Schedules a visitor call at t into `bus`; returns its length in ms. */
  function playCall(signature, t, bus) {
    const { wave = 'sine', notes = [], repeat = 1, vibratoHz = 0 } = signature || {};
    let dt = 0;
    for (let r = 0; r < Math.max(1, repeat); r++) {
      for (const [h0, h1 = h0, durMs = 100, gapMs = 0] of notes) {
        const dur = durMs / 1000;
        if (wave === 'noise') {
          noise({ t0: t + dt, dur, f0: h0, f1: h1 || h0, q: 5, gain: 0.35, attack: 0.003, release: 0.02, bus });
        } else {
          const gain = wave === 'square' ? 0.06 : wave === 'triangle' ? 0.16 : 0.15;
          tone({ t0: t + dt, f0: h0, f1: h1 || h0, dur, wave, gain, attack: 0.01, release: 0.03, vibrato: vibratoHz, depth: h0 * 0.04, bus });
        }
        dt += (durMs + gapMs) / 1000;
      }
    }
    return Math.round(dt * 1000);
  }

  function visitorCall(signature) {
    return safe(() => playCall(signature, ctx.currentTime + 0.02, buses.sfx));
  }

  // -- music box & generative music (v1.1, bus `music`) --------------------

  /** Soft music-box note: sine + light triangle, 10 ms attack, 600 ms decay. */
  function musicNote(hz, t, out, gain = 0.18) {
    tone({ t0: t, f0: hz, dur: 0.01, gain, attack: 0.01, release: 0.6, bus: out });
    tone({ t0: t, f0: hz, dur: 0.01, wave: 'triangle', gain: gain * 0.22, attack: 0.01, release: 0.45, bus: out });
  }

  /**
   * Lookahead scheduler on the music bus. `step(t, out)` schedules the event
   * at context time t and returns the delay (s) to the next one, or null when
   * finished. Waits for the unlock; skips time spent suspended (no burst).
   */
  function scheduled(step, { gain = 1, onEnd = null } = {}) {
    const h = { playing: true, out: null, next: null, timer: null };
    const inert = { stop() {}, get playing() { return false; } };
    if (failed || !(globalThis.AudioContext || globalThis.webkitAudioContext)) {
      if (onEnd) setTimeout(onEnd, 0);
      return inert;
    }
    const release = (fade) => {
      clearInterval(h.timer);
      const out = h.out;
      h.out = null;
      if (!out) return;
      try {
        const t = ctx.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(out.gain.value, t);
        out.gain.linearRampToValueAtTime(0.0001, t + fade);
      } catch { /* ignore */ }
      setTimeout(() => { try { out.disconnect(); } catch { /* ignore */ } }, fade * 1000 + 100);
    };
    const tick = () => {
      if (!h.playing || !ready()) return;
      try {
        if (!h.out) {
          h.out = ctx.createGain();
          h.out.gain.value = gain;
          h.out.connect(buses.music);
        }
        const now = ctx.currentTime;
        if (h.next == null || h.next < now - 0.1) h.next = now + 0.05;
        while (h.playing && h.next < now + LOOKAHEAD) {
          const d = step(h.next, h.out);
          if (d == null) {
            h.playing = false;
            const left = Math.max(0, h.next - now) + 0.7;
            clearInterval(h.timer);
            setTimeout(() => { release(0.05); if (onEnd) onEnd(); }, left * 1000);
            return;
          }
          h.next += Math.max(0.02, d);
        }
      } catch (err) {
        if (!warned.has('music')) { warned.add('music'); console.warn('[audio] musique', err); }
        h.playing = false;
        release(0.1);
      }
    };
    h.timer = setInterval(tick, TICK_MS);
    tick();
    return {
      /** Stops at once (300 ms fade). */
      stop() {
        if (!h.playing && !h.out) return;
        h.playing = false;
        release(0.3);
      },
      get playing() {
        return h.playing;
      },
    };
  }

  /**
   * Music box: plays `steps` (pentatonic degrees of f0, null = rest,
   * [degree, beats] for a longer step) on the music bus.
   * tempo = beats per minute (one step = one beat), or stepMs directly.
   * loop: starts over at the end. onEnd: called at the end (not if looping or stopped).
   */
  function musicBox(steps, { f0 = 523.25, tempo = 100, stepMs = null, loop = false, gain = 0.18, onEnd = null } = {}) {
    const list = musicSteps(steps);
    const beat = (stepMs || 60000 / Math.max(1, tempo)) / 1000;
    let i = 0;
    if (!list.length) return scheduled(() => null, { onEnd });
    return scheduled((t, out) => {
      if (i >= list.length) {
        if (!loop) return null;
        i = 0;
      }
      const s = list[i++];
      if (s.deg != null) musicNote(pentatonicHz(f0, s.deg), t, out, gain);
      return s.beats * beat;
    }, { onEnd });
  }

  /** Generative background music (GDD §4.13): phrases, then a rest, forever. */
  function startMusic(cfg) {
    const c = { ...MUSIC_DEFAULTS, ...cfg };
    const base = c.f0 / Math.max(1, c.pitchDiv);
    const rnd = (r) => r.min + Math.random() * (r.max - r.min);
    let phrase = [];
    return scheduled((t, out) => {
      if (!phrase.length) phrase = musicPhrase(Math.random, c.phraseNotes);
      musicNote(pentatonicHz(base, phrase.shift()), t, out, c.gain);
      return phrase.length ? rnd(c.noteMs) / 1000 : rnd(c.restSec);
    });
  }

  // -- sequences (Grand Concert) -------------------------------------------

  /**
   * Plays items one after another (or at `at` ms for a canon) on the sfx bus:
   *   { call: signature } | { melody: notes, f0 } | { voice: kind, f0 } | { note: [hz, ms] } | { wait: ms }
   * onStep(index, item) fires at each item's start, even with the sound locked.
   */
  function sequence(items, { gap = 250, onStep = null } = {}) {
    const list = items || [];
    const plan = planSequence(list, gap);
    const timers = [];
    let finish = () => {};
    const done = new Promise((resolve) => { finish = resolve; });
    let out = null;
    safe(() => {
      out = ctx.createGain();
      out.connect(buses.sfx);
      const t0 = ctx.currentTime + 0.05;
      for (const { index, at } of plan.steps) {
        const it = list[index];
        const t = t0 + at / 1000;
        if (it.call) playCall(it.call, t, out);
        else if (it.melody) playMelody(it.melody, it.f0 || 2600, t, out);
        else if (it.voice) playVoice(it.voice, it.f0 || 2600, t, out);
        else if (it.note) tone({ t0: t, f0: it.note[0], dur: (it.note[1] || 300) / 1000, wave: it.note[2] || 'triangle', gain: 0.2, attack: 0.01, release: 0.08, bus: out });
      }
      return 0;
    });
    if (onStep) for (const { index, at } of plan.steps) timers.push(setTimeout(() => onStep(index, list[index]), at));
    timers.push(setTimeout(() => finish(), plan.totalMs + 100));
    return {
      totalMs: plan.totalMs,
      steps: plan.steps,
      done,
      /** Cuts the sequence (150 ms fade); `done` resolves. */
      stop() {
        timers.forEach(clearTimeout);
        if (out) {
          const o = out;
          out = null;
          try {
            const t = ctx.currentTime;
            o.gain.setValueAtTime(o.gain.value, t);
            o.gain.linearRampToValueAtTime(0.0001, t + 0.15);
            setTimeout(() => { try { o.disconnect(); } catch { /* ignore */ } }, 300);
          } catch { /* ignore */ }
        }
        finish();
      },
    };
  }

  // -- ambience ------------------------------------------------------------

  function stopAmbience() {
    if (!amb) return;
    const old = amb;
    amb = null;
    old.timers.forEach(clearTimeout);
    old.stopped = true;
    try {
      const t = ctx.currentTime;
      old.out.gain.cancelScheduledValues(t);
      old.out.gain.setValueAtTime(old.out.gain.value, t);
      old.out.gain.linearRampToValueAtTime(0.0001, t + 0.8);
      setTimeout(() => {
        old.sources.forEach((s) => { try { s.stop(); } catch { /* already stopped */ } });
        try { old.out.disconnect(); } catch { /* ignore */ }
      }, 900);
    } catch {
      /* ignore */
    }
  }

  function loopNoise(a, { type, f, q = 0.7, level, lfoHz = 0.08, lfoDepth = 0.5 }) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = f;
    filt.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = level;
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = lfoHz;
    lg.gain.value = level * lfoDepth;
    lfo.connect(lg).connect(g.gain);
    src.connect(filt).connect(g).connect(a.out);
    src.start();
    lfo.start();
    a.sources.push(src, lfo);
  }

  function every(a, minMs, maxMs, fn) {
    const tick = () => {
      if (a.stopped) return;
      if (ctx.state === 'running') {
        try { fn(); } catch { /* ignore */ }
      }
      a.timers.push(setTimeout(tick, minMs + Math.random() * (maxMs - minMs)));
    };
    a.timers.push(setTimeout(tick, minMs * Math.random()));
  }

  function crickets(a, level = 0.05) {
    every(a, 700, 1600, () => {
      const t = ctx.currentTime;
      const n = 2 + Math.floor(Math.random() * 2);
      for (let c = 0; c < n; c++) {
        for (let p = 0; p < 3; p++) tone({ t0: t + c * 0.16 + p * 0.035, f0: 4500, dur: 0.012, gain: level, release: 0.01, bus: a.out });
      }
    });
  }

  /** Fireplace crackle (window): lowpass-1 kHz noise impulses, 2-6 per second, very faint. */
  function crackle(a) {
    every(a, 160, 500, () => {
      const t = ctx.currentTime + Math.random() * 0.03;
      const pop = (dt, g) => noise({ t0: t + dt, dur: 0.002 + Math.random() * 0.008, type: 'lowpass', f0: 1000, q: 0.7, gain: g, attack: 0.001, release: 0.01 + Math.random() * 0.03, bus: a.out });
      pop(0, 0.08 + Math.random() * 0.14);
      if (Math.random() < 0.25) pop(0.02 + Math.random() * 0.04, 0.05 + Math.random() * 0.06);
    });
    // now and then a log settles: a soft low thump
    every(a, 6000, 15000, () => noise({ t0: ctx.currentTime, dur: 0.06, type: 'lowpass', f0: 300, f1: 160, q: 0.8, gain: 0.12, attack: 0.005, release: 0.12, bus: a.out }));
  }

  /** Fine rain on the glass: a soft high hiss and sparse droplet ticks. */
  function rainOnGlass(a) {
    loopNoise(a, { type: 'bandpass', f: 4500, q: 0.6, level: 0.05, lfoHz: 0.2, lfoDepth: 0.4 });
    every(a, 50, 260, () => {
      const hz = 2400 + Math.random() * 2600;
      tone({ t0: ctx.currentTime, f0: hz, f1: hz * 0.7, dur: 0.006, gain: 0.015 + Math.random() * 0.03, release: 0.015, bus: a.out });
    });
  }

  /** Sea shore (v1.3): deep rumble, light wind, and one slow wave every 7-11 s (swell, break, backwash). */
  function surf(a) {
    loopNoise(a, { type: 'lowpass', f: 260, level: 0.3, lfoHz: 0.05, lfoDepth: 0.5 });
    loopNoise(a, { type: 'bandpass', f: 900, q: 0.5, level: 0.05, lfoHz: 0.09, lfoDepth: 0.7 });
    every(a, 7000, 11000, () => {
      const t = ctx.currentTime;
      const g = 0.75 + Math.random() * 0.5;
      noise({ t0: t, dur: 0.4, type: 'lowpass', f0: 350, f1: 900, q: 0.5, gain: 0.16 * g, attack: 1.8, release: 2.2, bus: a.out });
      noise({ t0: t + 1.9, dur: 0.5, type: 'bandpass', f0: 1500, f1: 2600, q: 0.4, gain: 0.07 * g, attack: 0.5, release: 3, bus: a.out });
    });
  }

  /** Very distant gulls: 2-4 falling mews, almost lost in the surf. */
  function farGulls(a) {
    every(a, 16000, 42000, () => {
      const t = ctx.currentTime + 0.5;
      const n = 2 + Math.floor(Math.random() * 3);
      const hz = 1050 + Math.random() * 250;
      for (let i = 0; i < n; i++) tone({ t0: t + i * 0.42, f0: hz * 1.12, f1: hz * 0.82, dur: 0.2, wave: 'triangle', gain: 0.012, attack: 0.05, release: 0.12, bus: a.out });
    });
  }

  /** Rare cowbells of the summer pasture: two or three detuned, muffled knocks. */
  function cowbells(a) {
    every(a, 9000, 26000, () => {
      const t = ctx.currentTime;
      const hz = [540, 610, 690][Math.floor(Math.random() * 3)];
      const n = 2 + Math.floor(Math.random() * 3);
      let at = 0;
      for (let i = 0; i < n; i++) {
        const g = 0.03 * (0.6 + Math.random() * 0.4);
        tone({ t0: t + at, f0: hz, dur: 0.03, wave: 'triangle', gain: g, attack: 0.003, release: 0.5, bus: a.out });
        tone({ t0: t + at, f0: hz * 1.51, dur: 0.02, gain: g * 0.5, attack: 0.003, release: 0.28, bus: a.out });
        at += 0.28 + Math.random() * 0.4;
      }
    });
  }

  function startAmbience(want) {
    const a = { id: want.id, out: ctx.createGain(), sources: [], timers: [], stopped: false };
    a.out.gain.setValueAtTime(0.0001, ctx.currentTime);
    a.out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    a.out.connect(buses.ambience);
    const id = want.id;
    if (id === 'window') {
      // v1.1 indoor room: warm hum of the fire, crackles, rain on snowy days, quiet crickets at night
      loopNoise(a, { type: 'lowpass', f: 220, level: 0.16, lfoHz: 0.05, lfoDepth: 0.3 });
      crackle(a);
      if (want.rain) rainOnGlass(a);
      if (want.night) crickets(a, 0.015);
      amb = a;
      return;
    }
    if (id === 'shore') {
      surf(a);
      if (!want.night) farGulls(a);
      amb = a; // no crickets on the beach
      return;
    }
    if (id === 'mountain') {
      loopNoise(a, { type: 'lowpass', f: 480, level: 0.34, lfoHz: 0.06, lfoDepth: 0.75 });
      loopNoise(a, { type: 'bandpass', f: 1300, q: 1.4, level: 0.035, lfoHz: 0.09, lfoDepth: 0.9 }); // whistle over the ridge
      if (want.season === 'summer') {
        if (want.night) crickets(a, 0.02);
        else cowbells(a);
      }
      amb = a;
      return;
    }
    if (id === 'woods') {
      loopNoise(a, { type: 'bandpass', f: 2000, q: 0.8, level: 0.12, lfoHz: 0.13, lfoDepth: 0.7 });
      loopNoise(a, { type: 'lowpass', f: 350, level: 0.25, lfoHz: 0.05 });
    } else if (id === 'meadow') {
      loopNoise(a, { type: 'lowpass', f: 600, level: 0.4, lfoHz: 0.11, lfoDepth: 0.8 });
      if (want.season === 'summer' && !want.night) crickets(a, 0.03);
    } else {
      loopNoise(a, { type: 'lowpass', f: 400, level: 0.4, lfoHz: 0.07, lfoDepth: 0.6 });
    }
    if (id === 'pond') {
      every(a, 1000, 3000, () => {
        const hz = 800 + Math.random() * 400;
        tone({ t0: ctx.currentTime, f0: hz, f1: hz * 1.5, dur: 0.03, gain: 0.12, release: 0.05, bus: a.out });
      });
    }
    if (want.night) crickets(a, 0.05);
    amb = a;
  }

  function applyAmbience() {
    if (!ready()) return;
    const want = wantedAmbience;
    if (amb && want && amb.id === want.id && amb.night === want.night && amb.season === want.season && amb.rain === want.rain) return;
    stopAmbience();
    if (!want) return;
    try {
      startAmbience(want);
      amb.night = want.night;
      amb.season = want.season;
      amb.rain = want.rain;
    } catch (err) {
      console.warn('[audio] ambiance indisponible', err);
    }
  }

  function applyBuses() {
    if (!buses) return;
    try {
      for (const [name, bus] of Object.entries(buses)) bus.gain.setTargetAtTime(busLevel(name), ctx.currentTime, 0.05);
    } catch {
      /* ignore */
    }
  }

  // -- public API ----------------------------------------------------------

  return {
    /** Creates/resumes the context. Call from a user gesture handler. */
    unlock() {
      const c = ensure();
      if (!c) return Promise.resolve(false);
      unlocked = true;
      try {
        const b = c.createBuffer(1, 1, 22050);
        const s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
      } catch {
        /* ignore */
      }
      const p = c.state === 'running' ? Promise.resolve() : c.resume();
      return p.then(() => {
        applyAmbience();
        return true;
      }).catch(() => false);
    },
    /** Registers one-shot listeners that unlock audio on the first gesture. */
    autoUnlock(target = globalThis.window) {
      if (!target || !target.addEventListener) return;
      const handler = () => {
        this.unlock();
        ['pointerdown', 'keydown', 'touchend'].forEach((t) => target.removeEventListener(t, handler, true));
      };
      ['pointerdown', 'keydown', 'touchend'].forEach((t) => target.addEventListener(t, handler, true));
    },
    get available() {
      return !failed && !!(globalThis.AudioContext || globalThis.webkitAudioContext);
    },
    get unlocked() {
      return ready();
    },
    /** Volumes 0..1 of the three buses (music: the music box, 0 = off). */
    setVolumes({ sfx, ambience, music } = {}) {
      const clamp = (v) => Math.max(0, Math.min(1, v));
      if (typeof sfx === 'number') volumes.sfx = clamp(sfx);
      if (typeof ambience === 'number') volumes.ambience = clamp(ambience);
      if (typeof music === 'number') volumes.music = clamp(music);
      applyBuses();
    },
    getVolumes() {
      return { ...volumes };
    },
    /** Music bus multiplier: 0.5 during mini-games (GDD §4.13), 1 otherwise. */
    setMusicDuck(mult = 1) {
      musicDuck = Math.max(0, Math.min(1, Number(mult) || 0));
      applyBuses();
    },
    voice,
    melody,
    note,
    sfx,
    visitorCall,
    musicBox,
    /**
     * Generative background music of the music box (GDD §4.13), on the music bus.
     * config: { f0 (bird voice), noteMs: {min,max}, phraseNotes, restSec: {min,max}, pitchDiv, gain }
     * (defaults: MUSIC_DEFAULTS); null = off. Calling it again restarts with the new config.
     * Night cut and the mini-game duck are the caller's decision (music(null) / setMusicDuck).
     */
    music(config) {
      if (bgMusic) bgMusic.stop();
      bgMusic = config ? startMusic(config) : null;
      return bgMusic;
    },
    get musicPlaying() {
      return !!(bgMusic && bgMusic.playing);
    },
    sequence,
    /**
     * Generative ambience of a decor ('orchard' or 'bg.orchard'...), null = silence.
     * rain (window only): fine rain on the glass (snowy days).
     */
    ambience(decorId, { night = false, season = null, rain = false } = {}) {
      wantedAmbience = decorId == null ? null : { id: String(decorId).replace(/^bg\./, ''), night: !!night, season, rain: !!rain };
      applyAmbience();
    },
    /** Short vibration where supported (caller checks the setting). */
    vibrate(ms = 10) {
      try {
        if (globalThis.navigator && navigator.vibrate) navigator.vibrate(ms);
      } catch {
        /* ignore */
      }
    },
  };
}

/** Shared instance. */
export const audio = createAudio();
