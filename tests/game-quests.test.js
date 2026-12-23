import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, newGame, setNeeds, setLevel, find, findAll, types } from './game-helpers.js';
import { createState } from '../src/game/state.js';
import { generateQuests, pairsWishMoves } from '../src/game/quests.js';
import { QUEST_TYPES, MINIGAMES } from '../src/data/quests.js';
import { act, tick, loadGame, serialize, getQuests } from '../src/game/store.js';

const MG = new Set(['mg_play', 'mg_berries', 'mg_echo', 'mg_hide', 'mg_pairs', 'mg_quiz', 'mg_cozy']);
const MG_LEVEL = Object.fromEntries(MINIGAMES.map((g) => [g.id, g.level]));
const minLevel = Object.fromEntries(QUEST_TYPES.map((q) => [q.id, q.minLevel]));

function richState(seed, level) {
  const s = createState({ now: 0, seed });
  s.phase = 'play';
  setLevel(s, level);
  s.owned.decors = ['bg.orchard', 'bg.pond', 'bg.woods', 'bg.meadow'];
  s.owned.acc.push('acc.head.acorn', 'acc.neck.scarf');
  s.carnet['visitor.robin'] = { count: 1, firstSeen: 0, decors: ['bg.orchard'] };
  return s;
}

test('wishes are seeded by hash(seed + dayKey): same state and day -> same wishes', () => {
  const a = richState(77, 6);
  const b = richState(77, 6);
  assert.deepEqual(generateQuests(a, '2026-12-11'), generateQuests(b, '2026-12-11'));
  const days = new Set();
  for (let d = 1; d <= 20; d++) days.add(JSON.stringify(generateQuests(a, `2027-01-${String(d).padStart(2, '0')}`)));
  assert.ok(days.size > 5);
});

test('3 distinct types, at most one mini-game wish, level and ownership rules', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const level = 1 + (seed % 20);
    const s = level === 1 ? createState({ now: 0, seed }) : richState(seed, level);
    s.phase = 'play';
    const qs = generateQuests(s, '2026-12-11');
    assert.equal(qs.length, 3);
    assert.equal(new Set(qs.map((q) => q.id)).size, 3);
    assert.ok(qs.filter((q) => MG.has(q.id)).length <= 1);
    for (const q of qs) {
      assert.ok(minLevel[q.id] <= level, `${q.id} at level ${level}`);
      if (level === 1) assert.ok(!['walk', 'wear', 'feeder', 'trick', 'feed_treat', 'mg_echo', 'mg_hide'].includes(q.id), q.id);
      if (q.id === 'walk') assert.notEqual(q.params.decor, s.decor);
      if (q.id === 'wear') assert.ok(![s.bird.equip.head, s.bird.equip.neck].includes(q.params.acc));
      if (q.id === 'mg_berries') assert.equal(q.target, Math.min(90, 40 + 4 * level));
      if (q.id === 'mg_pairs') assert.deepEqual([q.target, q.params.moves], [1, Math.max(10, 16 - Math.floor(level / 4))]);
      if (q.id === 'observe_species') assert.ok(s.carnet[q.params.species], 'species already seen');
      assert.ok(!['water', 'display'].includes(q.id), 'water needs a plant, display needs 2 treasures');
      if (q.id === 'mg_echo') assert.equal(q.target, Math.min(9, 4 + Math.floor(level / 2)));
      if (q.id === 'mg_hide') assert.equal(q.target, level >= 7 ? 6 : 5);
      if (q.id === 'mg_play') assert.ok(level >= MG_LEVEL[q.params.game], `${q.params.game} at level ${level}`);
      if (q.id === 'mg_quiz') assert.equal(q.target, level >= 7 ? 7 : 6);
      if (q.id === 'mg_cozy') assert.deepEqual([q.target, q.params.moves], [1, 3]);
    }
  }
});

test('wishes stay the same after a reload on the same day, and are renewed (no debt) the next day', () => {
  const { state, now } = newGame({ keepQuests: true });
  const day2 = local(2026, 12, 11, 9);
  tick(state, day2);
  const text = serialize(state);
  const q1 = loadGame(text, day2 + 60000).state.daily.quests;
  const q2 = loadGame(text, day2 + 3600000).state.daily.quests;
  assert.deepEqual(q1, state.daily.quests);
  assert.deepEqual(q2, state.daily.quests);
  state.daily.quests[0].progress = 1;
  tick(state, local(2026, 12, 12, 9));
  assert.ok(state.daily.quests.every((q) => q.progress === 0 && !q.done));
  assert.ok(now < day2);
});

test('progress, rewards (7 seeds + 10 friendship), bonus of the 3 wishes', () => {
  const { state, now } = newGame();
  setNeeds(state, 30, 30, 30);
  state.daily.quests = [
    { id: 'pet', params: {}, target: 10, progress: 0, done: false },
    { id: 'bath', params: {}, target: 1, progress: 0, done: false },
    { id: 'feed_treat', params: { food: 'item.apple' }, target: 1, progress: 0, done: false },
  ];
  const all = [];
  for (let i = 0; i < 9; i++) all.push(...act(state, { type: 'pet' }, now));
  assert.equal(findAll(all, 'questProgress').length, 9);
  const seeds0 = state.seeds;
  const done = find(act(state, { type: 'pet' }, now), 'questDone');
  assert.equal(done.index, 0);
  assert.equal(done.quest.text, 'Des câlins !');
  assert.deepEqual(done.rewards, [{ kind: 'seeds', amount: 7 }, { kind: 'friendship', amount: 10 }]);
  assert.equal(state.seeds - seeds0, 7);
  act(state, { type: 'bath' }, now);
  state.foods['item.apple'] = 1;
  const last = act(state, { type: 'feed', food: 'item.apple' }, now);
  assert.ok(find(last, 'allQuestsDone'));
  assert.equal(state.daily.questBonus, 'ready');
  const seeds1 = state.seeds;
  const bonus = find(act(state, { type: 'claimQuestBonus' }, now), 'questBonus');
  assert.equal(bonus.rewards[0].amount, 14);
  assert.equal(bonus.rewards[1].kind, 'food');
  assert.equal(state.seeds - seeds1, 14);
  assert.equal(find(act(state, { type: 'claimQuestBonus' }, now), 'refused').reason, 'claimed');
});

test('forgotten bonus is granted automatically at the next day change', () => {
  const { state } = newGame();
  state.daily.quests = [{ id: 'bath', params: {}, target: 1, progress: 1, done: true }];
  state.daily.questBonus = 'ready';
  const ev = tick(state, local(2026, 12, 11, 8));
  const b = find(ev, 'questBonus');
  assert.equal(b.auto, true);
  assert.ok(types(ev).indexOf('questBonus') < types(ev).indexOf('newDay'));
});

test('parametrised wishes: walk, wear, trick, mini-game score targets', () => {
  const { state, now } = newGame();
  setLevel(state, 7);
  state.owned.decors.push('bg.pond');
  state.owned.acc.push('acc.head.acorn');
  state.daily.quests = [
    { id: 'walk', params: { decor: 'bg.pond' }, target: 1, progress: 0, done: false },
    { id: 'wear', params: { acc: 'acc.head.acorn' }, target: 1, progress: 0, done: false },
    { id: 'mg_berries', params: {}, target: 46, progress: 0, done: false },
  ];
  assert.match(getQuests(state).quests[0].text, /Emmène-moi à la mare/);
  assert.equal(getQuests(state).quests[1].text, 'Mets-moi la casquette-gland !');
  assert.ok(find(act(state, { type: 'setDecor', decor: 'bg.pond' }, now), 'questDone'));
  assert.ok(find(act(state, { type: 'equip', id: 'acc.head.acorn' }, now), 'questDone'));
  act(state, { type: 'minigameEnd', game: 'berries', result: { completed: true, score: 40 } }, now);
  assert.equal(state.daily.quests[2].progress, 40);
  assert.equal(state.daily.quests[2].done, false);
  act(state, { type: 'minigameEnd', game: 'berries', result: { completed: false, score: 60 } }, now);
  assert.equal(state.daily.quests[2].done, false);
  act(state, { type: 'minigameEnd', game: 'berries', result: { completed: true, score: 47 } }, now);
  assert.equal(state.daily.quests[2].done, true);
  assert.equal(getQuests(state).bonus, 'ready');
});

test('v1.1 wishes: observe_species, mg_pairs, water, cuddle, display, photo', () => {
  assert.deepEqual([8, 12, 16, 24, 40].map(pairsWishMoves), [14, 13, 12, 10, 10]);
  const { state, now } = newGame();
  setLevel(state, 14);
  setNeeds(state, 50, 50, 50);
  state.daily.quests = [
    { id: 'observe_species', params: { species: 'visitor.robin' }, target: 1, progress: 0, done: false },
    { id: 'mg_pairs', params: { moves: 13 }, target: 1, progress: 0, done: false },
    { id: 'cuddle', params: {}, target: 1, progress: 0, done: false },
  ];
  const texts = getQuests(state).quests.map((q) => q.text);
  assert.ok(texts[0].includes('Rouge-gorge'), texts[0]);
  assert.ok(texts[1].includes('13'), texts[1]);
  assert.ok(!find(act(state, { type: 'observe', species: 'visitor.bluetit' }, now), 'questDone'));
  assert.ok(find(act(state, { type: 'observe', species: 'visitor.robin' }, now), 'questDone'));
  act(state, { type: 'minigameEnd', game: 'pairs', result: { completed: true, moves: 14 } }, now);
  assert.equal(state.daily.quests[1].done, false);
  assert.ok(find(act(state, { type: 'minigameEnd', game: 'pairs', result: { completed: true, moves: 13 } }, now), 'questDone'));
  assert.ok(find(act(state, { type: 'cuddle', seconds: 3 }, now), 'questDone'));

  state.daily.quests = [
    { id: 'water', params: {}, target: 1, progress: 0, done: false },
    { id: 'display', params: {}, target: 1, progress: 0, done: false },
    { id: 'photo', params: {}, target: 1, progress: 0, done: false },
  ];
  state.supplies['seed.holly'] = 1;
  act(state, { type: 'sow', seed: 'seed.holly' }, now);
  assert.ok(find(act(state, { type: 'water' }, now), 'questDone'));
  state.treasures.push('treasure.pebble', 'treasure.acorn');
  assert.ok(find(act(state, { type: 'displayTreasure', slot: 1, id: 'treasure.acorn' }, now), 'questDone'));
  assert.ok(find(act(state, { type: 'photoTaken' }, now), 'questDone'));
  assert.equal(getQuests(state).bonus, 'ready');
});

test('water and display wishes are drawn only when possible', () => {
  let water = 0;
  let display = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const s = richState(seed, 14);
    s.planter = { plant: 'holly', stage: 1, wateredOn: null };
    s.treasures = ['treasure.pebble', 'treasure.acorn'];
    const qs = generateQuests(s, '2027-01-05');
    if (qs.some((q) => q.id === 'water')) water += 1;
    if (qs.some((q) => q.id === 'display')) display += 1;
    s.planter.wateredOn = '2027-01-05';
    assert.ok(!generateQuests(s, '2027-01-05').some((q) => q.id === 'water'), 'already watered today');
  }
  assert.ok(water > 5 && display > 5, `${water} ${display}`);
});