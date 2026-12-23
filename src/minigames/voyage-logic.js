/**
 * Le Grand Voyage — pure rules (docs/V1.3.md §1), no DOM. A migration of 5 stages: the
 * bird follows the height of the finger ; rising air gives breath (speed), seeds and
 * golden feathers give points, companions join the V. Storms and gusts send one companion
 * to shelter and slow the flight down: nothing ever stops the journey.
 * `P` = voyageParams(). Positions in px of the 180 × 320 screen, `y` = body of the bird.
 */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** What comes, per stage (weights). The first stage is calm, the last one is a present. */
const PATTERNS = {
  country: { trail: 52, feather: 10, thermal: 16, companion: 12, storm: 4, gust: 6 },
  river: { trail: 48, feather: 10, thermal: 12, companion: 10, storm: 6, gust: 14 },
  mountains: { trail: 38, feather: 11, thermal: 22, companion: 8, storm: 13, gust: 8 },
  sea: { trail: 40, feather: 12, thermal: 10, companion: 8, storm: 16, gust: 14 },
  sunset: { trail: 58, feather: 16, thermal: 12, companion: 10, storm: 0, gust: 4 },
};

export const GAP = 104; // px of free sky between two patterns
export const HIT = { seed: 17, feather: 19, companion: 22 }; // distance to the body of the bird
export const THERMAL = { w: 40, h: 130 };
export const STORM = { rx: 23, ry: 15 };
export const GUST = { w: 74, h: 22 };
const SPAWN_X = 200;
const LAST_SPAWN_SEC = 5; // nothing new just before the arrival

export function createVoyage(P, rand) {
  return {
    P,
    rand,
    t: 0,
    dist: 0,
    speed: P.speed,
    y: 150,
    breath: P.breath.start,
    score: 0,
    companions: 0,
    joined: 0,
    seeds: 0,
    feathers: 0,
    bumps: 0,
    slow: 0,
    safe: 0,
    stage: 0,
    items: [],
    nextAt: 40, // distance of the next pattern
    sinceFriend: 0,
    over: false,
  };
}

export const stageAt = (P, t) => Math.min(P.stages.length - 1, Math.floor(t / P.stageSec));

function pickKind(run) {
  const { P, rand } = run;
  if (run.companions < P.maxCompanions && run.sinceFriend >= 6) return 'companion'; // never alone for long
  const w = PATTERNS[P.stages[run.stage]] || PATTERNS.country;
  let total = 0;
  for (const k of Object.keys(w)) total += w[k];
  let r = rand() * total;
  for (const k of Object.keys(w)) {
    r -= w[k];
    if (r < 0) return k === 'companion' && run.companions >= P.maxCompanions ? 'trail' : k;
  }
  return 'trail';
}

/** Adds a pattern at the right edge. @returns {number} its width */
function spawn(run) {
  const { P, rand, items } = run;
  const kind = pickKind(run);
  run.sinceFriend = kind === 'companion' ? 0 : run.sinceFriend + 1;
  const span = P.maxY - P.minY;
  const y = P.minY + 14 + rand() * (span - 28);
  if (kind === 'trail') {
    const n = 4 + Math.floor(rand() * 3);
    const amp = 12 + rand() * 26;
    const phase = rand() * Math.PI * 2;
    for (let i = 0; i < n; i++) items.push({ kind: 'seed', x: SPAWN_X + i * 15, y: clamp(y + Math.sin(phase + i * 0.55) * amp, P.minY, P.maxY) });
    return n * 15;
  }
  if (kind === 'thermal') {
    items.push({ kind, x: SPAWN_X + THERMAL.w / 2, y: clamp(y, P.minY + THERMAL.h / 2 - 10, P.maxY - THERMAL.h / 2 + 10), used: false });
    return THERMAL.w;
  }
  if (kind === 'storm') {
    items.push({ kind, x: SPAWN_X + STORM.rx, y, hit: false });
    // a few seeds on the side with room: the way round is worth it
    const side = y > (P.minY + P.maxY) / 2 ? -1 : 1;
    for (let i = 0; i < 2; i++) items.push({ kind: 'seed', x: SPAWN_X + 16 + i * 15, y: y + side * 58 });
    return STORM.rx * 2;
  }
  if (kind === 'gust') {
    items.push({ kind, x: SPAWN_X + GUST.w / 2, y, hit: false, rush: 26 });
    return GUST.w;
  }
  items.push({ kind, x: SPAWN_X + 8, y, rush: kind === 'companion' ? -14 : 0 }); // feather, companion
  return 20;
}

function touches(item, x, y) {
  const dx = Math.abs(item.x - x);
  const dy = Math.abs(item.y - y);
  if (item.kind === 'thermal') return dx < THERMAL.w / 2 + 4 && dy < THERMAL.h / 2 + 4;
  if (item.kind === 'storm') return (dx / (STORM.rx + 5)) ** 2 + (dy / (STORM.ry + 6)) ** 2 < 1;
  if (item.kind === 'gust') return dx < GUST.w / 2 && dy < GUST.h / 2 + 4;
  return dx * dx + dy * dy < HIT[item.kind] ** 2;
}

/**
 * One step of the flight.
 * @param {number} dtMs @param {number} targetY height of the finger
 * @returns {{ type: 'seed'|'feather'|'thermal'|'companion'|'storm'|'gust'|'stage'|'arrived', x?, y?, points?, lost? }[]}
 */
export function stepVoyage(run, dtMs, targetY) {
  const { P } = run;
  const out = [];
  if (run.over) return out;
  const dt = dtMs / 1000;
  run.t += dt;
  const gain = (points) => {
    run.score += points;
    return points;
  };

  // height: smooth, at most maxSpeed
  const want = clamp(targetY, P.minY, P.maxY);
  const move = (want - run.y) * (1 - Math.exp(-P.follow * dt));
  run.y += clamp(move, -P.maxSpeed * dt, P.maxSpeed * dt);

  // speed: breath, softened after a bump
  run.breath = Math.max(0, run.breath - P.breath.perSec * dt);
  run.slow = Math.max(0, run.slow - dt);
  run.safe = Math.max(0, run.safe - dt);
  const cruise = P.speed * (1 + (P.breathBoost * run.breath) / P.breath.max) * (run.slow > 0 ? P.slow.mult : 1);
  run.speed += (cruise - run.speed) * (1 - Math.exp(-4 * dt));
  const step = run.speed * dt;
  run.dist += step;

  const total = P.stageSec * P.stages.length;
  if (run.dist >= run.nextAt && run.t < total - LAST_SPAWN_SEC) run.nextAt = run.dist + spawn(run) + GAP;

  const kept = [];
  for (const it of run.items) {
    it.x -= step + (it.rush || 0) * dt;
    if (it.x < -90) continue;
    if (!touches(it, P.birdX, run.y)) {
      kept.push(it);
      continue;
    }
    if (it.kind === 'seed') {
      run.seeds += 1;
      out.push({ type: 'seed', x: it.x, y: it.y, points: gain(P.points.seed) });
    } else if (it.kind === 'feather') {
      run.feathers += 1;
      out.push({ type: 'feather', x: it.x, y: it.y, points: gain(P.points.feather) });
    } else if (it.kind === 'companion') {
      if (run.companions < P.maxCompanions) {
        run.companions += 1;
        run.joined += 1;
      }
      out.push({ type: 'companion', x: it.x, y: it.y, points: gain(P.points.companion) });
    } else if (it.kind === 'thermal') {
      run.breath = Math.min(P.breath.max, run.breath + P.breath.thermal * dt);
      if (!it.used) {
        it.used = true;
        out.push({ type: 'thermal', x: it.x, y: it.y, points: gain(P.points.thermal) });
      }
      kept.push(it);
    } else {
      if (!it.hit && run.safe <= 0) {
        it.hit = true;
        run.bumps += 1;
        run.safe = P.safeSec;
        run.slow = P.slow.sec;
        run.breath = Math.max(0, run.breath - P.breath.storm);
        const lost = run.companions > 0;
        if (lost) run.companions -= 1;
        out.push({ type: it.kind, x: it.x, y: it.y, lost });
      }
      kept.push(it);
    }
  }
  run.items = kept;

  const stage = stageAt(P, run.t);
  if (stage !== run.stage) {
    run.stage = stage;
    out.push({ type: 'stage', stage, points: gain(run.companions * P.points.stagePerCompanion) });
  }
  if (run.t >= total) {
    run.over = true;
    out.push({ type: 'arrived', points: gain(run.companions * P.points.stagePerCompanion) });
  }
  return out;
}

/**
 * Species that may join: the passing birds already met (not there all year round), else the swallow.
 * @returns {string[]} never empty
 */
export function travelCompanions(visitors, seen, fallback = 'visitor.swallow') {
  const met = new Set(seen);
  const list = visitors.filter((v) => met.has(v.id) && !v.night && !v.secret && v.months.length < 12).map((v) => v.id);
  return list.length ? list : [fallback];
}

/** Place of the companion n (0, 1, 2…) in the V, from the head bird. */
export function formation(n) {
  const rank = Math.floor(n / 2) + 1;
  return { dx: -14 - rank * 19, dy: (n % 2 ? 1 : -1) * (4 + rank * 12), rank };
}
