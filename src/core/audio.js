/**
 * Synthesised sound (pure WebAudio, no files) — docs/GDD.md §4.10.
 * Two buses: sounds (sfx, default 0.7) and ambience (default 0.3).
 * The AudioContext is created/resumed by unlock() inside a user gesture (iOS);
 * before that, every call is a silent no-op. Nothing throws if audio is
 * unavailable.
 *
 *   audio.unlock(); audio.setVolumes({ sfx, ambience });
 *   audio.voice('piou'|'chirp'|'trill'|'sulk'|'yawn', f0) → ms
 *   audio.melody(notes, f0) → ms   notes: [degree | [degree, ms] | {deg, ms}], major pentatonic of f0
 *   audio.note(hz, ms, opts?) ; audio.sfx(name) ; audio.visitorCall(signature) → ms
 *   audio.ambience(decorId | null, { night, season })
 */

const DEFAULT_VOLUMES = Object.freeze({ sfx: 0.7, ambience: 0.3 });
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3];
export const SFX_NAMES = ['click', 'buy', 'levelUp', 'seeds', 'splash', 'pop', 'whoosh', 'bell', 'error'];
export const VOICE_KINDS = ['piou', 'chirp', 'trill', 'sulk', 'yawn'];

/** Frequency of a pentatonic degree (0 = f0, 5 = octave above...). Pure. */
export function pentatonicHz(f0, degree) {
  const d = Math.round(degree);
  const oct = Math.floor(d / 5);
  return f0 * PENTA[((d % 5) + 5) % 5] * 2 ** oct;
}

export function createAudio() {
  let ctx = null;
  let failed = false;
  let unlocked = false;
  let master = null;
  let buses = null;
  let noiseBuf = null;
  const volumes = { ...DEFAULT_VOLUMES };
  let wantedAmbience = null;
  let amb = null;
  const warned = new Set();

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
      buses = { sfx: ctx.createGain(), ambience: ctx.createGain() };
      buses.sfx.gain.value = volumes.sfx;
      buses.ambience.gain.value = volumes.ambience;
      buses.sfx.connect(master);
      buses.ambience.connect(master);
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

  function voice(kind, f0 = 2600) {
    return safe(() => {
      const t = ctx.currentTime + 0.01;
      switch (kind) {
        case 'chirp': {
          const n = 2 + Math.floor(Math.random() * 3);
          let dt = 0;
          for (let i = 0; i < n; i++) {
            tone({ t0: t + dt, f0: f0 * (0.92 + i * 0.04), f1: f0 * (1.22 + i * 0.04), dur: 0.05, gain: 0.16, release: 0.03 });
            dt += 0.09 + Math.random() * 0.07;
          }
          return Math.round((dt + 0.05) * 1000);
        }
        case 'trill':
          for (let i = 0; i < 6; i++) tone({ t0: t + i * 0.06, f0: f0 * (i % 2 ? 1.19 : 1.0) * (1 + i * 0.02), dur: 0.05, gain: 0.15, release: 0.02 });
          return 380;
        case 'sulk':
          tone({ t0: t, f0: f0 * 0.7, f1: f0 * 0.6, dur: 0.14, wave: 'triangle', gain: 0.16, release: 0.06 });
          return 220;
        case 'yawn':
          tone({ t0: t, f0: f0 * 0.75, f1: f0 * 0.42, dur: 0.6, gain: 0.09, attack: 0.08, release: 0.15, vibrato: 6, depth: f0 * 0.015 });
          return 800;
        case 'piou':
        default:
          tone({ t0: t, f0: f0 * 1.3, f1: f0, dur: 0.09, gain: 0.2, release: 0.035 });
          return 130;
      }
    });
  }

  function melody(notes, f0 = 2600) {
    return safe(() => {
      let dt = 0;
      const t = ctx.currentTime + 0.02;
      for (const n of notes || []) {
        const deg = typeof n === 'number' ? n : Array.isArray(n) ? n[0] : n.deg ?? n.d ?? 0;
        const ms = (Array.isArray(n) ? n[1] : typeof n === 'object' ? n.ms : 0) || 180;
        const hz = pentatonicHz(f0, deg);
        const dur = (ms / 1000) * 0.75;
        tone({ t0: t + dt, f0: hz * 1.04, f1: hz, dur, gain: 0.17, attack: 0.008, release: 0.05 });
        dt += ms / 1000;
      }
      return Math.round(dt * 1000);
    });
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
  function visitorCall(signature) {
    return safe(() => {
      const { wave = 'sine', notes = [], repeat = 1, vibratoHz = 0 } = signature || {};
      let dt = 0;
      const t = ctx.currentTime + 0.02;
      for (let r = 0; r < Math.max(1, repeat); r++) {
        for (const [h0, h1 = h0, durMs = 100, gapMs = 0] of notes) {
          const dur = durMs / 1000;
          if (wave === 'noise') {
            noise({ t0: t + dt, dur, f0: h0, f1: h1 || h0, q: 5, gain: 0.35, attack: 0.003, release: 0.02 });
          } else {
            const gain = wave === 'square' ? 0.06 : wave === 'triangle' ? 0.16 : 0.15;
            tone({ t0: t + dt, f0: h0, f1: h1 || h0, dur, wave, gain, attack: 0.01, release: 0.03, vibrato: vibratoHz, depth: h0 * 0.04 });
          }
          dt += (durMs + gapMs) / 1000;
        }
      }
      return Math.round(dt * 1000);
    });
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

  function startAmbience(want) {
    const a = { id: want.id, out: ctx.createGain(), sources: [], timers: [], stopped: false };
    a.out.gain.setValueAtTime(0.0001, ctx.currentTime);
    a.out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    a.out.connect(buses.ambience);
    const id = want.id;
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
    if (amb && want && amb.id === want.id && amb.night === want.night && amb.season === want.season) return;
    stopAmbience();
    if (!want) return;
    try {
      startAmbience(want);
      amb.night = want.night;
      amb.season = want.season;
    } catch (err) {
      console.warn('[audio] ambiance indisponible', err);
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
    /** Volumes 0..1 for the two buses. */
    setVolumes({ sfx, ambience } = {}) {
      if (typeof sfx === 'number') volumes.sfx = Math.max(0, Math.min(1, sfx));
      if (typeof ambience === 'number') volumes.ambience = Math.max(0, Math.min(1, ambience));
      if (buses) {
        try {
          buses.sfx.gain.setTargetAtTime(volumes.sfx, ctx.currentTime, 0.05);
          buses.ambience.gain.setTargetAtTime(volumes.ambience, ctx.currentTime, 0.05);
        } catch {
          /* ignore */
        }
      }
    },
    getVolumes() {
      return { ...volumes };
    },
    voice,
    melody,
    note,
    sfx,
    visitorCall,
    /** Generative ambience of a decor ('orchard' or 'bg.orchard'...), null = silence. */
    ambience(decorId, { night = false, season = null } = {}) {
      wantedAmbience = decorId == null ? null : { id: String(decorId).replace(/^bg\./, ''), night: !!night, season };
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
