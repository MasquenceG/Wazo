// 90-day simulation (GDD §3, §6 "Équilibre sur 90 jours"): two players drive the real
// game through act / tick, day after day. Checks the pacing of the GDD and prints the
// key numbers (node --test diagnostics).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, DAY } from './game-helpers.js';
import { createGame, act, tick, getShop, getLevel, getActiveEvents, pickVisitor, getEligibleVisitors, getPlanter, isUnlocked } from '../src/game/store.js';
import { mulberry32 } from '../src/game/rng.js';
import { TREATS } from '../src/data/items.js';

const START = local(2026, 12, 24, 10);

/**
 * @param {object} p profile
 *   sessions: hours of the sessions of a day ; care: full care (all daily caps) or light
 *   games: full mini-games per day ; checks: visitor checks per day ; wishes: wishes done per day
 */
function simulate(p, days = 90) {
  const rand = mulberry32(p.seed);
  const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const s = createGame({ now: START, seed: p.seed });
  const out = { levelDay: {}, moments: new Set([1]), friendshipByDay: [], seedsByDay: [], dormant: [], income: 0, spent: 0, completeDay: null, species: 0, bySource: {} };
  const watch = (ev) => {
    for (const e of ev) {
      if (e.type === 'levelUp') out.levelDay[e.level] = s.days.count;
      if (e.type === 'levelUp' || e.type === 'daysTogether') out.moments.add(s.days.count);
      if (e.type === 'seeds') out.income += e.amount;
      if (e.type === 'bought') out.spent += e.price;
      if (e.type === 'friendship') out.bySource[e.source] = Math.round((out.bySource[e.source] || 0) + e.amount);
    }
    return ev;
  };
  const run = (a, t) => watch(act(s, a, t));
  // onboarding (day 1)
  for (const a of [{ type: 'hatch' }, { type: 'chooseRobe', robe: 'tit' }, { type: 'setName', name: 'Plume', pronoun: 'elle' }, { type: 'placeNest' }]) run(a, START);
  for (let i = 0; i < 5; i++) run({ type: 'pet' }, START);
  run({ type: 'finishOnboarding' }, START);

  const play = (game, t, result) => run({ type: 'minigameEnd', game, result: { completed: true, ...result } }, t);
  const typical = (game) => {
    if (game === 'berries') return { score: ri(70, 110) };
    if (game === 'echo') return { rounds: ri(6, 8) };
    if (game === 'hide') return { found: ri(5, 7) };
    if (game === 'quiz') return { found: ri(6, 9) };
    if (game === 'cozy') return { rounds: 3, moves: ri(0, 4) };
    if (game === 'voyage') return { score: ri(110, 200) };
    return { moves: ri(10, 14) };
  };
  const unlockedGames = () => ['berries', 'echo', 'hide', 'pairs', 'quiz', 'cozy', 'voyage'].filter((g) => isUnlocked(s, `minigame.${g}`));

  const doWishes = (t, max) => {
    let done = 0;
    for (const q of s.daily.quests) {
      if (q.done || done >= max) continue;
      done += 1;
      const n = q.target - q.progress;
      switch (q.id) {
        case 'feed_any':
          for (let i = 0; i < n; i++) run({ type: 'feed', food: 'item.seedmix' }, t);
          break;
        case 'feed_treat':
          if (!s.foods[q.params.food]) run({ type: 'buy', id: q.params.food }, t);
          run({ type: 'feed', food: q.params.food }, t);
          break;
        case 'bath':
          if (s.needs.clean >= 90) s.needs.clean = 85; // she waits a little
          run({ type: 'bath' }, t);
          break;
        case 'pet':
          for (let i = 0; i < n; i++) run({ type: 'pet' }, t);
          break;
        case 'whistle':
          for (let i = 0; i < n; i++) run({ type: 'whistle' }, t);
          break;
        case 'feather':
          run({ type: 'featherCatch' }, t);
          run({ type: 'featherEnd' }, t);
          break;
        case 'mg_play':
          play(q.params.game, t, typical(q.params.game));
          break;
        case 'mg_berries':
          play('berries', t, { score: Math.max(q.target, typical('berries').score) });
          break;
        case 'mg_echo':
          play('echo', t, { rounds: Math.max(q.target, typical('echo').rounds) });
          break;
        case 'mg_hide':
          play('hide', t, { found: Math.max(q.target, typical('hide').found) });
          break;
        case 'mg_pairs':
          play('pairs', t, { moves: Math.min(q.params.moves, typical('pairs').moves) });
          break;
        case 'mg_quiz':
          play('quiz', t, { found: Math.max(q.target, typical('quiz').found) });
          break;
        case 'mg_cozy':
          play('cozy', t, typical('cozy'));
          break;
        case 'walk':
          run({ type: 'setDecor', decor: q.params.decor }, t);
          break;
        case 'observe': {
          const list = getEligibleVisitors(s, t);
          for (let i = 0; i < n && list.length; i++) run({ type: 'observe', species: list[ri(0, list.length - 1)].id }, t);
          break;
        }
        case 'wear':
          run({ type: 'equip', id: q.params.acc }, t);
          break;
        case 'feeder':
          run({ type: 'fillFeeder' }, t);
          break;
        case 'trick':
          run({ type: 'trick', trick: q.params.trick }, t);
          break;
        case 'observe_species':
          run({ type: 'observe', species: q.params.species }, t);
          break;
        case 'water':
          run({ type: 'water' }, t);
          break;
        case 'cuddle':
          run({ type: 'cuddle', seconds: 5 }, t);
          break;
        case 'display': {
          const id = s.treasures.find((x) => !s.display.includes(x));
          if (id) run({ type: 'displayTreasure', slot: 1, id }, t);
          break;
        }
        case 'photo':
          run({ type: 'photoTaken' }, t);
          break;
        default:
          throw new Error(`wish not simulated: ${q.id}`);
      }
    }
  };

  const shopping = (t, day, last) => {
    // consumables (from day 10, last session of the day, GDD ≈ 35/day): feeder every other day,
    // a treat every other day (+ the treats of the wishes), bubbles every 4 days, a feast every
    // 10 days, a new seed packet a few days after each bloom
    if (day >= 10 && last) {
      if (day % 2 === 1 && s.owned.feeder && s.seeds >= 20) run({ type: 'fillFeeder' }, t);
      if (day % 2 === 0) run({ type: 'buy', id: TREATS[ri(0, TREATS.length - 1)] }, t);
      if (day % 4 === 0 && isUnlocked(s, 'bath')) run({ type: 'buy', id: 'item.bubbles' }, t);
      if (day % 10 === 0 && isUnlocked(s, 'feast')) run({ type: 'buy', id: 'item.feast' }, t);
      const pl = getPlanter(s, t);
      if (pl.unlocked && (!pl.plant || (pl.bloom && day % 5 === 0))) {
        const next = pl.herbier.find((h) => !h.done) || pl.herbier[ri(0, 3)];
        const seed = pl.seeds.find((x) => x.plant === next.id).id;
        run({ type: 'buy', id: seed }, t);
        run({ type: 'sow', seed }, t);
      }
    }
    // permanent catalogue: the cheapest affordable item first (keeps 40 seeds for the consumables)
    for (let guard = 0; guard < 20; guard++) {
      const items = getShop(s, t).tabs.slice(1).flatMap((tab) => tab.items).filter((i) => !i.locked && !i.owned && i.available && i.requiresOk);
      if (!items.length) break;
      items.sort((a, b) => a.price - b.price);
      if (s.seeds - items[0].price < 40) break;
      run({ type: 'buy', id: items[0].id }, t);
    }
  };

  for (let d = 0; d < days; d++) {
    const date = START + d * DAY;
    const day0 = new Date(date);
    p.sessions.forEach((h, si) => {
      const t = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate(), h, 0).getTime();
      if (d === 0 && h < 10) return;
      watch(tick(s, t));
      if (s.phase !== 'play') return;
      run({ type: 'claimNest' }, t);
      for (const e of getActiveEvents(s, t)) if (e.claimable) run({ type: 'claimEvent', id: e.id }, t);
      const share = (n) => Math.round(n / p.sessions.length) + (si === 0 ? n % p.sessions.length : 0);
      // wishes first (they count for the daily caps too)
      doWishes(t, p.wishes);
      // care: up to the planned count of the day so far (wishes included), session after session
      const upTo = (n) => Math.min(n, Math.ceil((n * (si + 1)) / p.sessions.length));
      const caps = s.daily.caps;
      for (let i = 0; i < 30 && (caps.pet || 0) < upTo(p.pets); i++) run({ type: 'pet' }, t);
      for (let i = 0; i < 3 && (caps.meal || 0) < upTo(p.meals); i++) run({ type: 'feed', food: 'item.seedmix' }, t);
      if (si === p.sessions.length - 1 && p.bath) run({ type: 'bath' }, t);
      for (let i = 0; i < 10 && (caps.whistle || 0) < upTo(p.whistles); i++) run({ type: 'whistle' }, t);
      for (let i = 0; i < 3 && (caps.feather || 0) < upTo(p.feathers); i++) {
        run({ type: 'featherCatch' }, t);
        run({ type: 'featherEnd' }, t);
      }
      if (isUnlocked(s, 'cuddle')) run({ type: 'cuddle', seconds: 5 }, t);
      if (isUnlocked(s, 'planter')) run({ type: 'water' }, t);
      // mini-games up to the full games of the day
      const games = unlockedGames();
      while (s.daily.fullGames < Math.min(p.games, Math.ceil(p.games * (si + 1) / p.sessions.length))) {
        const g = games[ri(0, games.length - 1)];
        play(g, t, typical(g));
      }
      // visitors
      for (let i = 0; i < share(p.checks); i++) {
        const v = pickVisitor(s, t + i * 30000, rand);
        if (v) run({ type: 'observe', species: v.id }, t + i * 30000);
      }
      if (s.daily.questBonus === 'ready') run({ type: 'claimQuestBonus' }, t);
      shopping(t, s.days.count, si === p.sessions.length - 1);
    });
    out.friendshipByDay.push(s.friendship);
    out.seedsByDay.push(s.seeds);
    // dormant seeds: nothing left to buy in the unlocked permanent catalogue
    const left = getShop(s, date).tabs.slice(1).flatMap((tab) => tab.items).filter((i) => !i.locked && !i.owned && i.available && i.requiresOk);
    if (!left.length) out.dormant.push([s.days.count, s.seeds]);
    const all = getShop(s, date).tabs.slice(1).flatMap((tab) => tab.items).filter((i) => !i.owned && !i.event);
    if (!all.length && out.completeDay == null) out.completeDay = s.days.count;
  }
  out.state = s;
  out.level = getLevel(s);
  out.species = Object.keys(s.carnet).length;
  const moments = [...out.moments].sort((a, b) => a - b).filter((d) => d <= days);
  out.maxGap = 0;
  for (let i = 1; i < moments.length; i++) out.maxGap = Math.max(out.maxGap, moments[i] - moments[i - 1] - 1);
  out.perDay = Math.round(s.friendship / days);
  out.spent = out.income - s.seeds; // everything that left the balance (shop, feeder)
  out.left = getShop(s, START + days * DAY).tabs.slice(1).flatMap((tab) => tab.items).filter((i) => !i.owned && !i.event).map((i) => i.id + ':' + i.price);
  return out;
}

// GDD §4.3: assiduous = all wishes, 4 games, pets and whistles at the cap, one meal out of three forgotten (≈ 100/day)
const ASSIDUOUS = { seed: 11, sessions: [9, 13, 19], pets: 15, meals: 2, bath: true, whistles: 5, feathers: 1, games: 4, checks: 10, wishes: 3 };
// less assiduous (≈ 60/day): one session, 2 games, 2 wishes out of 3, less care
const LIGHT = { seed: 12, sessions: [19], pets: 10, meals: 2, bath: false, whistles: 2, feathers: 0, games: 2, checks: 5, wishes: 2 };

test('90-day simulation, assiduous player (~100 friendship/day): N10 ≈ day 21, N20 ≈ day 87, rhythm, seeds', (t) => {
  const r = simulate(ASSIDUOUS);
  const levels = Object.entries(r.levelDay).map(([l, d]) => `N${l}:j${d}`).join(' ');
  t.diagnostic(`assidue: ${r.perDay} amitié/jour ; ${levels}`);
  t.diagnostic(`assidue: amitié par source sur 90 j ${JSON.stringify(r.bySource)}`);
  t.diagnostic(`assidue: moments forts ${[...r.moments].sort((a, b) => a - b).join(',')}`);
  t.diagnostic(`assidue: plus long trou sans moment fort (niveaux + paliers) = ${r.maxGap} j ; espèces ${r.species} ; titres ${r.state.titles.join(',')}`);
  t.diagnostic(`assidue: graines gagnées ${r.income}, dépensées ${r.spent}, solde j30 ${r.seedsByDay[29]} j60 ${r.seedsByDay[59]} j80 ${r.seedsByDay[79]} j90 ${r.seedsByDay[89]} ; max avant j80 ${Math.max(...r.seedsByDay.slice(0, 79))}`);
  t.diagnostic(`assidue: reste à acheter au j90 : ${r.left.join(' ')}`);
  t.diagnostic(`assidue: graines dormantes (rien à acheter) ${JSON.stringify(r.dormant.filter(([d, v]) => v > 300).slice(0, 12))} ; catalogue complet au jour ${r.completeDay}`);
  assert.ok(r.perDay >= 95 && r.perDay <= 115, `friendship/day ${r.perDay}`);
  assert.ok(Math.abs(r.levelDay[10] - 21) <= 3, `level 10 on day ${r.levelDay[10]}`);
  assert.ok(Math.abs(r.levelDay[20] - 87) <= 5, `level 20 on day ${r.levelDay[20]}`);
  assert.ok(r.maxGap <= 4, `max gap ${r.maxGap}`);
  const dormantBefore80 = r.dormant.filter(([d]) => d < 80).map(([, v]) => v);
  assert.ok(dormantBefore80.every((v) => v <= 1000), `dormant seeds before day 80: ${Math.max(0, ...dormantBefore80)}`);
  // v1.2.1 (PO feedback "on devient vite riche"): income -28 %, never more than ~600 in the bank before day 80
  // v1.3: two decors at 900 and 1 500 seeds, so she saves a little longer (income +25 %, still never dormant)
  assert.ok(Math.max(...r.seedsByDay.slice(0, 79)) <= 800, 'balance under ~800 before day 80 (cheapest-first buying)');
  assert.ok(r.left.length >= 2 && r.left.length <= 4, `2-4 purchases left at day 90 (they come in the following weeks): ${r.left}`);
  assert.equal(r.state.days.count, 90);
  assert.ok(r.state.flags.v11Intro);
});

test('90-day simulation, less assiduous player (~60/day): N10 ≈ day 35, still things to aim for at day 90', (t) => {
  const r = simulate(LIGHT);
  const levels = Object.entries(r.levelDay).map(([l, d]) => `N${l}:j${d}`).join(' ');
  t.diagnostic(`moins assidue: ${r.perDay} amitié/jour ; ${levels}`);
  t.diagnostic(`moins assidue: amitié par source ${JSON.stringify(r.bySource)} ; moments ${[...r.moments].sort((a, b) => a - b).join(',')}`);
  t.diagnostic(`moins assidue: plus long trou sans moment fort = ${r.maxGap} j ; espèces ${r.species} ; graines gagnées ${r.income}, dépensées ${r.spent}, solde j90 ${r.seedsByDay[89]}`);
  const dormantBefore80 = r.dormant.filter(([d]) => d < 80).map(([, v]) => v);
  t.diagnostic(`moins assidue: max graines dormantes avant j80 ${Math.max(0, ...dormantBefore80)}`);
  assert.ok(r.perDay >= 50 && r.perDay <= 72, `friendship/day ${r.perDay}`);
  assert.ok(Math.abs(r.levelDay[10] - 35) <= 6, `level 10 on day ${r.levelDay[10]}`);
  assert.ok(r.level < 20, 'level 20 comes later (≈ day 145)');
  assert.ok(r.maxGap <= 8, `max gap ${r.maxGap}`);
  assert.ok(dormantBefore80.every((v) => v <= 1000));
  assert.equal(r.completeDay, null, 'still something to buy at day 90');
});
