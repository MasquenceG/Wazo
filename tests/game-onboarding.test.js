import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, find, findAll, types, sequence } from './game-helpers.js';
import { createGame, act, getLevel, getVoice, getBird, validateName, getNameIdea, t } from '../src/game/store.js';
import { TREATS } from '../src/data/items.js';
import { SUGGESTED_NAMES } from '../src/data/texts.js';

const NOW = local(2026, 12, 10, 18);

test('createGame: egg phase, starting values of the GDD', () => {
  const s = createGame({ now: NOW, seed: 99 });
  assert.equal(s.phase, 'egg');
  assert.equal(s.version, 2);
  assert.deepEqual(s.needs, { satiety: 50, clean: 80, fun: 70 });
  assert.equal(s.seeds, 0);
  assert.equal(s.bird.equip.head, 'acc.head.fluff');
  assert.equal(s.owned.colors.length, 8);
  assert.equal(s.decor, 'bg.orchard');
  assert.equal(s.perch, 'perch.branch');
});

test('full first session: egg -> robe -> name (il/elle) -> nest -> first care -> trust (level 2)', () => {
  const s = createGame({ now: NOW, seed: 99 });
  const all = [];
  const step = (a) => {
    const ev = act(s, a, NOW);
    all.push(...ev);
    return ev;
  };
  assert.equal(find(step({ type: 'chooseRobe', robe: 'tit' }), 'refused').reason, 'phase');
  assert.ok(find(step({ type: 'hatch' }), 'hatched'));
  assert.ok(TREATS.includes(s.bird.favoriteFood));
  assert.equal(s.hatchedAt, NOW);
  assert.equal(find(step({ type: 'hatch' }), 'refused').reason, 'phase');
  const robe = find(step({ type: 'chooseRobe', robe: 'bluedream' }), 'robeChosen');
  assert.deepEqual(robe.palette, { body: 'forgetmenot', wing: 'night', belly: 'snow', accent: 'candy' });
  assert.equal(robe.ramps.wing[0], '#7f8fcf');
  assert.equal(find(step({ type: 'setName', name: 'R2-D2' }), 'refused').reason, 'invalidName');
  assert.equal(s.phase, 'name');
  const named = find(step({ type: 'setName', name: '  Zoé  ', pronoun: 'elle' }), 'named');
  assert.equal(named.name, 'Zoé');
  assert.equal(named.text, 'Piou ? … Zoé !');
  assert.ok(named.voice.f0 >= 2200 && named.voice.f0 < 3000);
  assert.equal(s.bird.pronoun, 'elle');
  assert.ok(find(step({ type: 'placeNest' }), 'nestPlaced'));
  assert.equal(s.phase, 'tutorial');
  assert.equal(find(step({ type: 'buy', id: 'item.apple' }), 'refused').reason, 'phase');
  assert.ok(find(step({ type: 'feed', food: 'item.seedmix' }), 'feed'));
  for (let i = 0; i < 5; i++) step({ type: 'pet' });
  assert.ok(find(step({ type: 'whistle' }), 'whistle'));
  const done = step({ type: 'finishOnboarding' });
  assert.equal(s.phase, 'play');
  assert.equal(s.friendship, 40);
  assert.equal(getLevel(s), 2);
  const lvl = find(done, 'levelUp');
  assert.equal(lvl.level, 2);
  assert.ok(lvl.labels.includes('Boutique'));
  assert.ok(lvl.labels.includes('Atelier de couleurs'));
  assert.equal(s.seeds, 50);
  assert.equal(s.foods['item.raspberry'], 2);
  assert.equal(s.days.count, 1);
  assert.equal(s.daily.quests.length, 3);
  assert.equal(find(done, 'quests').quests.length, 3);
  assert.equal(find(done, 'onboardingDone').text, 'Zoé te fait confiance !');
  assert.ok(types(done).includes('seeds'));
  assert.equal(findAll(all, 'refused').length, 4);
  assert.equal(find(act(s, { type: 'finishOnboarding' }, NOW), 'refused').reason, 'phase');
});

test('favorite food and voice are deterministic (seed / name)', () => {
  const a = createGame({ now: NOW, seed: 5 });
  const b = createGame({ now: NOW, seed: 5 });
  act(a, { type: 'hatch' }, NOW);
  act(b, { type: 'hatch' }, NOW + 1000);
  assert.equal(a.bird.favoriteFood, b.bird.favoriteFood);
  a.bird.name = 'Pistache';
  b.bird.name = 'Pistache';
  assert.deepEqual(getVoice(a), getVoice(b));
  assert.equal(getVoice(a).song.length, 8);
  b.bird.name = 'Praline';
  assert.notDeepEqual(getVoice(a).song, getVoice(b).song);
});

test('name rules: 1-12 letters, spaces, - and \' (typographic apostrophe accepted)', () => {
  assert.deepEqual(validateName('Pépin'), { ok: true, name: 'Pépin' });
  assert.equal(validateName("D'Artagnan").ok, true);
  assert.equal(validateName('D’Artagnan').name, "D'Artagnan");
  assert.equal(validateName('Zoé-Lou').ok, true);
  assert.equal(validateName('Petit   Moka').name, 'Petit Moka');
  assert.equal(validateName('').reason, 'empty');
  assert.equal(validateName('   ').reason, 'empty');
  assert.equal(validateName('Abcdefghijklm').reason, 'tooLong');
  assert.equal(validateName('Abcdefghijkl').ok, true);
  assert.equal(validateName('R2D2').reason, 'chars');
  assert.equal(validateName('🐦').reason, 'chars');
  assert.equal(validateName("--'").reason, 'chars');
});

test('rename, pronoun, name ideas', () => {
  const s = createGame({ now: NOW, seed: 1 });
  for (const a of [{ type: 'hatch' }, { type: 'chooseRobe', robe: 'robin' }, { type: 'setName', name: 'Moka' }, { type: 'placeNest' }, { type: 'finishOnboarding' }]) {
    act(s, a, NOW);
  }
  assert.equal(s.bird.pronoun, 'il');
  const r = find(act(s, { type: 'rename', name: 'Cachou' }, NOW), 'renamed');
  assert.deepEqual([r.name, r.prev], ['Cachou', 'Moka']);
  assert.equal(getBird(s).name, 'Cachou');
  assert.equal(find(act(s, { type: 'rename', name: '' }, NOW), 'refused').reason, 'invalidName');
  act(s, { type: 'setPronoun', pronoun: 'elle' }, NOW);
  assert.equal(t('onboarding.robeConfirm', {}, s), "C'est elle !");
  assert.equal(find(act(s, { type: 'setPronoun', pronoun: 'iel' }, NOW), 'refused').reason, 'unknown');
  const idea = getNameIdea(sequence(0.1), 'Cachou');
  assert.ok(SUGGESTED_NAMES.includes(idea));
  assert.notEqual(getNameIdea(sequence(0), 'Pépin'), 'Pépin');
});

test('settings: volumes clamped, vibrate boolean, unknown key refused', () => {
  const s = createGame({ now: NOW, seed: 1 });
  act(s, { type: 'setSetting', key: 'sfx', value: 3 }, NOW);
  assert.equal(s.settings.sfx, 1);
  act(s, { type: 'setSetting', key: 'ambience', value: 0.2 }, NOW);
  assert.equal(s.settings.ambience, 0.2);
  act(s, { type: 'setSetting', key: 'vibrate', value: 0 }, NOW);
  assert.equal(s.settings.vibrate, false);
  assert.equal(s.settings.music, 0.25);
  act(s, { type: 'setSetting', key: 'music', value: -1 }, NOW);
  assert.equal(s.settings.music, 0);
  assert.equal(find(act(s, { type: 'setSetting', key: 'volume', value: 1 }, NOW), 'refused').reason, 'unknown');
  assert.equal(find(act(s, { type: 'dance' }, NOW), 'refused').reason, 'unknownAction');
});
