import { test } from 'node:test';
import assert from 'node:assert/strict';
import './game-helpers.js';
import { t, format, hasText, rawText } from '../src/game/text.js';
import { TEXTS, SUGGESTED_NAMES } from '../src/data/texts.js';
import { QUEST_TYPES, MINIGAMES } from '../src/data/quests.js';
import { LEVELS } from '../src/data/unlocks.js';
import { CALENDAR_EVENTS } from '../src/data/events.js';
import { DECORS } from '../src/data/decors.js';
import { MOODS } from '../src/game/mood.js';

const il = { bird: { name: 'Pépin', pronoun: 'il' } };
const elle = { bird: { name: 'Iris', pronoun: 'elle' } };

test('t(): name, pronoun tokens, alternatives, plural, elision, variables', () => {
  assert.equal(t('onboarding.trust', {}, il), 'Pépin te fait confiance !');
  assert.equal(t('onboarding.robeConfirm', {}, il), "C'est lui !");
  assert.equal(t('onboarding.robeConfirm', {}, elle), "C'est elle !");
  assert.equal(t('mood.radiant', {}, elle), 'Radieuse');
  assert.equal(t('mood.sulky', {}, il), 'Boudeur');
  assert.equal(t('care.notFavorite', {}, elle), "Elle aime bien… mais elle rêve d'autre chose.");
  assert.equal(format('{name} est content{e}', {}, elle), 'Iris est contente');
  assert.equal(format('{Le} voilà', {}, elle), 'La voilà');
  assert.equal(t('events.birthday.text', { n: 1 }, il), 'Pépin a 1 an !');
  assert.equal(t('events.birthday.text', { n: 3 }, il), 'Pépin a 3 ans !');
  assert.equal(t('events.birthday.title', {}, il), 'Anniversaire de Pépin');
  assert.equal(t('events.birthday.title', {}, elle), "Anniversaire d'Iris");
  assert.equal(t('letters.title', {}, { bird: { name: 'Écho' } }), "Une lettre d'Écho");
  assert.equal(t('shop.buy', { price: 120 }), 'Acheter — 120');
  assert.equal(t('ui.seeds', { n: 1 }), '1 graine');
  assert.equal(t('ui.seeds', { n: 25 }), '25 graines');
});

test('texts with a variable item / species / pronoun agree whatever they get (QA)', () => {
  // item names are singular or plural, species names masculine or feminine
  assert.equal(t('shop.bought', { item: 'Framboises' }), 'Dans tes affaires : Framboises !');
  assert.equal(t('visitors.observed', { visitor: 'Mésange bleue' }), 'Observation notée : Mésange bleue !');
  assert.equal(t('friendship.certificate', { date: '1 mai' }, il), 'Pépin et toi, amis pour la vie depuis le 1 mai.');
  assert.equal(t('friendship.certificate', { date: '1 mai' }, elle), 'Iris et toi, amies pour la vie depuis le 1 mai.');
});

test('t(): missing keys, arrays, dotted leaf keys', () => {
  assert.equal(t('nope.nothing'), 'nope.nothing');
  assert.equal(t('onboarding'), 'onboarding');
  assert.equal(t('onboarding.prologue'), 'Cette nuit, le vent a soufflé fort sur le verger…');
  assert.equal(t('onboarding.prologue', { variant: 1 }), 'Un œuf est tombé. Il est encore tiède.');
  assert.equal(t('unlocks.minigame.echo'), 'Mini-jeu : Chant en écho');
  assert.equal(t('decorsAt.bg.pond'), 'à la mare');
  assert.equal(format('{unknown} reste', {}), '{unknown} reste');
});

test('every key used by the logic exists', () => {
  for (const q of QUEST_TYPES) assert.ok(hasText(`quests.${q.id}`), q.id);
  for (const l of LEVELS) for (const u of l.unlocks) assert.ok(hasText(`unlocks.${u}`), u);
  for (const e of CALENDAR_EVENTS) assert.ok(hasText(`events.${e.id}.title`), e.id);
  for (const e of CALENDAR_EVENTS.filter((x) => x.kind !== 'secret')) assert.ok(hasText(`events.${e.id}.text`), e.id);
  for (const g of MINIGAMES) assert.ok(hasText(`minigames.${g.id}.name`), g.id);
  for (const d of DECORS) assert.ok(hasText(`decorsAt.${d.id}`), d.id);
  for (const m of MOODS) assert.ok(hasText(`mood.${m}`), m);
  for (const c of ['empty', 'json', 'notWazo', 'tooNew', 'invalid']) assert.ok(hasText(`save.errors.${c}`), c);
  for (const p of ['dawn', 'day', 'dusk', 'night']) assert.ok(hasText(`welcome.hello.${p}`), p);
  assert.ok(rawText('letters.list').length >= 12);
  assert.ok(hasText('letters.days365'));
  assert.equal(rawText('welcome.activities').length >= 10, true);
  assert.equal(SUGGESTED_NAMES.length, 16);
});

test('all templates have balanced braces and resolve without leftovers for both pronouns', () => {
  const walk = (node, path) => {
    if (typeof node === 'string') {
      let depth = 0;
      for (const ch of node) {
        if (ch === '{') depth += 1;
        if (ch === '}') depth -= 1;
        assert.ok(depth >= 0 && depth <= 1, path);
      }
      assert.equal(depth, 0, path);
      for (const state of [il, elle]) {
        const out = format(node, {}, state);
        // only plain variables may remain (filled by callers)
        for (const m of out.matchAll(/\{([^{}]+)\}/g)) assert.match(m[1], /^[a-zA-Z]+$/, `${path}: ${m[0]}`);
      }
    } else if (Array.isArray(node)) {
      node.forEach((x, i) => walk(x, `${path}[${i}]`));
    } else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`);
    }
  };
  walk(TEXTS, 'TEXTS');
});
