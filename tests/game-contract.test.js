import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { local, newGame, setLevel, setNeeds } from './game-helpers.js';
import { act, tick, loadGame, serialize, createGame } from '../src/game/store.js';
import * as store from '../src/game/store.js';
import { ACTIONS, ACTION_TYPES } from '../src/game/actions.js';
import { EVENTS, EVENT_TYPES } from '../src/game/events.js';
import { SECRETS } from '../src/data/secrets.js';

test('src/game and src/data are pure: no DOM, no hidden Date.now() / Math.random()', () => {
  for (const dir of ['src/game', 'src/data']) {
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.js') || f === 'sprites.js') continue;
      const code = readFileSync(join(dir, f), 'utf8').replace(/\/\/.*$/gm, '');
      assert.ok(!/Date\.now\s*\(/.test(code), `${dir}/${f}: Date.now`);
      assert.ok(!/Math\.random\s*\(/.test(code), `${dir}/${f}: Math.random`);
      assert.ok(!/\b(document|window|localStorage|navigator)\./.test(code), `${dir}/${f}: DOM`);
      assert.ok(!/new Date\(\s*\)/.test(code), `${dir}/${f}: new Date()`);
    }
  }
});

test('store exposes the Contract 1 API and the selectors', () => {
  for (const name of [
    'createGame', 'loadGame', 'serialize', 'act', 'tick',
    'getMood', 'getLevel', 'getLevelProgress', 'isUnlocked', 'getQuests', 'getShop', 'getEligibleVisitors', 'pickVisitor',
    'getActiveEvents', 'getSeason', 'getPeriod', 'getVoice', 'getAmbience', 'getNeedBubble', 'getCarnet', 'getTreasures',
    'getCalendar', 'getFeeder', 'getBird', 'getDecor', 'getWalk', 'getStyle', 'getPlayMenu', 'getLetters', 'getSouvenirs',
    'getTomorrowTeaser', 'getToday', 'getHatchDate', 'getNameIdea', 'validateName', 'describeReward', 't', 'dayKey', 'SaveError',
  ]) {
    assert.ok(name in store, name);
  }
});

test('every documented action is handled (no unknownAction)', () => {
  const sample = {
    hatch: {}, chooseRobe: { robe: 'tit' }, setName: { name: 'Plume' }, placeNest: {}, finishOnboarding: {},
    pet: {}, feed: { food: 'item.seedmix' }, bath: {}, whistle: {}, featherCatch: {}, featherEnd: {}, trick: { trick: 'dance' },
    cuddle: { seconds: 3 }, claimNest: {}, observe: { species: 'visitor.robin' }, minigameEnd: { game: 'berries', result: { completed: true, score: 10 } },
    claimEvent: { id: 'winter' }, claimQuestBonus: {}, wish: {}, buy: { id: 'item.apple' }, setColor: { zone: 'body', color: 'night' },
    equip: { id: 'acc.head.fluff' }, setDecor: { decor: 'bg.orchard' }, setPerch: { perch: 'perch.branch' }, fillFeeder: {},
    rename: { name: 'Moka' }, setSetting: { key: 'sfx', value: 0.5 }, setPronoun: { pronoun: 'elle' },
  };
  assert.deepEqual(Object.keys(sample).sort(), [...ACTION_TYPES].sort());
  const { state, now } = newGame();
  for (const type of ACTION_TYPES) {
    const ev = act(state, { type, ...sample[type] }, now);
    assert.ok(!ev.some((e) => e.type === 'refused' && e.reason === 'unknownAction'), type);
    assert.ok(Array.isArray(ACTIONS[type].emits) && ACTIONS[type].doc, type);
  }
});

test('every emitted event type is documented in events.js (long scripted session)', () => {
  const seen = new Set();
  const add = (evs) => evs.forEach((e) => seen.add(e.type));
  SECRETS.push({ month: 3, day: 3, title: 'Test', message: 'Coucou {name}', giftAccessory: 'acc.neck.heart' });
  try {
    const s = createGame({ now: local(2026, 12, 10, 10), seed: 7 });
    let now = local(2026, 12, 10, 10);
    const A = (a, t = now) => add(act(s, a, t));
    A({ type: 'setSetting', key: 'sfx', value: 0.5 });
    A({ type: 'hatch' });
    A({ type: 'chooseRobe', robe: 'canary' });
    A({ type: 'setName', name: '!!' });
    A({ type: 'setName', name: 'Biscotte', pronoun: 'elle' });
    A({ type: 'placeNest' });
    setNeeds(s, 20, 20, 20);
    A({ type: 'pet', streak: 25 });
    A({ type: 'feed', food: 'item.seedmix' });
    A({ type: 'finishOnboarding' });
    A({ type: 'bath' });
    A({ type: 'bath' });
    for (let i = 0; i < 6; i++) A({ type: 'whistle' });
    A({ type: 'featherCatch' });
    A({ type: 'featherEnd' });
    s.foods['item.apple'] = 1;
    s.foods['item.sunflower'] = 1;
    s.bird.favoriteFood = 'item.sunflower';
    s.needs.satiety = 20;
    A({ type: 'feed', food: 'item.apple' });
    A({ type: 'feed', food: 'item.sunflower' });
    s.needs.satiety = 99;
    A({ type: 'feed', food: 'item.seedmix' });
    A({ type: 'observe', species: 'visitor.robin' });
    for (const sp of ['visitor.robin', 'visitor.robin', 'visitor.bluetit', 'visitor.sparrow', 'visitor.blackbird', 'visitor.nuthatch']) A({ type: 'observe', species: sp });
    for (let i = 0; i < 6; i++) A({ type: 'minigameEnd', game: 'berries', result: { completed: true, score: 40 + i } });
    s.seeds += 2000;
    A({ type: 'buy', id: 'acc.head.acorn' });
    A({ type: 'equip', id: 'acc.head.acorn' });
    A({ type: 'setColor', zone: 'wing', color: 'night' });
    s.daily.quests = [{ id: 'bath', params: {}, target: 1, progress: 0, done: false }, { id: 'pet', params: {}, target: 2, progress: 0, done: false }];
    s.needs.clean = 20;
    A({ type: 'pet' });
    A({ type: 'bath' });
    A({ type: 'pet' });
    A({ type: 'claimQuestBonus' });
    A({ type: 'rename', name: 'Praline' });
    A({ type: 'setPronoun', pronoun: 'il' });
    if (s.friendship < 120) {
      s.friendship = 119;
      A({ type: 'pet' }); // level 3: molt
    }
    setLevel(s, 9);
    A({ type: 'buy', id: 'bg.pond' });
    A({ type: 'setDecor', decor: 'bg.pond' });
    A({ type: 'buy', id: 'perch.log' });
    A({ type: 'setPerch', perch: 'perch.log' });
    A({ type: 'fillFeeder' });
    A({ type: 'trick', trick: 'bow' });
    A({ type: 'cuddle', seconds: 4 });
    s.friendship = 1899;
    A({ type: 'pet' });
    s.friendship = 2149;
    s.daily.caps.pet = 0;
    A({ type: 'pet' });
    s.treasures = ['treasure.pebble', 'treasure.acorn', 'treasure.shell', 'treasure.twig', 'treasure.button', 'treasure.marble', 'treasure.ribbon', 'treasure.jayfeather', 'treasure.thimble', 'treasure.seaglass', 'treasure.clover'];
    now = local(2026, 12, 11, 9);
    add(tick(s, now));
    A({ type: 'claimNest' });
    A({ type: 'claimNest' });
    now = local(2026, 12, 16, 9);
    add(tick(s, now));
    A({ type: 'claimEvent', id: 'winter' });
    add(tick(s, now - 3600000 * 30));
    now = local(2027, 3, 3, 12);
    add(loadGame(serialize(s), now).events);
    add(tick(s, now));
    A({ type: 'claimEvent', id: 'secret:3-3' });
    now = local(2027, 8, 12, 23);
    add(tick(s, now));
    A({ type: 'wish' });
  } finally {
    SECRETS.length = 0;
  }
  for (const type of seen) assert.ok(EVENT_TYPES.includes(type), `undocumented event: ${type}`);
  for (const type of ['levelUp', 'molt', 'certificate', 'letter', 'reunion', 'welcome', 'newDay', 'daysTogether', 'eventStart', 'eventClaimed', 'wish', 'newSpecies', 'stamp', 'carnetMilestone', 'minigameResult', 'reconcile', 'favoriteFood', 'notFavorite', 'questDone', 'allQuestsDone', 'questBonus', 'bought', 'feederFilled', 'clockBack', 'capReached', 'nestFind']) {
    assert.ok(seen.has(type), `not covered: ${type}`);
  }
  for (const [type, def] of Object.entries(EVENTS)) assert.ok(Array.isArray(def.fields) && def.doc, type);
});
