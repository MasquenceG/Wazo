// v1.1 UI glue (pure parts): feedback of the new events, shop icons 'sprite:tag',
// result card lines, records of the 8 modes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, local, find, setLevel } from './game-helpers.js';
import { act, getProps } from '../src/game/store.js';
import { feedbackFor, parseIcon, BIRDHOUSE_TAG, mergeMedals } from '../src/ui/feedback.js';
import { resultLines, resultMode } from '../src/ui/minigame-ui.js';
import { recordText } from '../src/ui/panels/play.js';
import { recordLines } from '../src/ui/panels/carnet.js';
import { minigameCollection } from '../src/scenes/minigame-scene.js';
import { planterTag } from '../src/scenes/main-scene.js';

test('parseIcon reads "sprite:tag" shop icons', () => {
  assert.deepEqual(parseIcon('prop.birdhouse:roof'), { sprite: 'prop.birdhouse', frame: 'roof' });
  assert.deepEqual(parseIcon('fx.note'), { sprite: 'fx.note' });
  assert.equal(parseIcon(null), null);
  assert.equal(BIRDHOUSE_TAG[2], 'roof');
});

test('the molt popup waits for the shake (afterAnim)', () => {
  const { state, now } = newGame();
  const fb = feedbackFor({ type: 'molt', fluffFlew: true }, state, now);
  assert.equal(fb.afterAnim, 'molt');
  assert.equal(fb.popup.kind, 'molt');
});

test('soft refusals (feast, seeds, watering) are silent toasts', () => {
  const { state, now } = newGame();
  setLevel(state, 9);
  const feast = find(act(state, { type: 'fillFeeder', kind: 'feast' }, now), 'refused');
  assert.ok(feast, 'no feast in stock');
  const fb = feedbackFor(feast, state, now);
  assert.ok(fb.toast);
  assert.equal(fb.sfx ?? null, null);
  const water = find(act(state, { type: 'water' }, now), 'refused');
  assert.ok(water, 'nothing sown yet');
  const fbw = feedbackFor(water, state, now);
  assert.ok(fbw.toast);
  assert.equal(fbw.sfx ?? null, null);
});

test('weekly, medal and birdhouse events get their popups', () => {
  const { state, now } = newGame();
  const wk = feedbackFor({ type: 'weeklyStart', text: 'Défi de la semaine : X !', effectText: 'e', goalText: 'g', daysLeftText: 'd' }, state, now);
  assert.equal(wk.popup.kind, 'weekly');
  assert.deepEqual(wk.badges, ['quests']);
  assert.deepEqual(feedbackFor({ type: 'weeklyStart', active: false }, state, now), {});
  const md = feedbackFor({ type: 'medal', game: 'berries', tier: 'gold', text: 'Médaille !', rewards: [] }, state, now);
  assert.equal(md.popup.kind, 'medal');
  assert.equal(md.popup.text, 'Or');
  const bh = feedbackFor({ type: 'birdhouse', step: 2, text: 't' }, state, now);
  assert.equal(bh.popup.icon.frame, 'roof');
  // the birdhouse step purchase itself: only the sound (its popup comes with 'birdhouse')
  assert.deepEqual(feedbackFor({ type: 'bought', kind: 'special', id: 'special.birdhouse2', name: 'n' }, state, now), { sfx: 'buy' });
});

test('three medals of one game: a single popup with every tier and reward', () => {
  const { state, now } = newGame();
  const seeds = (n) => [{ kind: 'seeds', amount: n }];
  const evs = mergeMedals([
    { type: 'minigameResult', game: 'pairs' },
    { type: 'medal', game: 'pairs', tier: 'bronze', text: 'b', rewards: seeds(20) },
    { type: 'medal', game: 'pairs', tier: 'silver', text: 's', rewards: seeds(40) },
    { type: 'medal', game: 'pairs', tier: 'gold', text: 'g', rewards: seeds(60) },
  ]);
  assert.equal(evs.length, 2);
  const fb = feedbackFor(evs[1], state, now);
  assert.equal(fb.popup.title, 'g');
  assert.equal(fb.popup.text, 'Bronze · Argent · Or');
  assert.equal(fb.popup.rewards.length, 3);
  const one = [{ type: 'medal', game: 'echo', tier: 'bronze', text: 'b' }];
  assert.equal(mergeMedals(one), one);
});

test('result card: mode name, pairs moves, Défi max of hide, weekly bonus', () => {
  const { state } = newGame();
  const pairs = resultLines({ game: 'pairs', mode: 'normal', completed: true, moves: 14, record: 12, seeds: 20 }, state);
  assert.match(pairs[0], /14 coups/);
  assert.match(pairs[1], /12 coups/);
  const hide = resultLines({ game: 'hide', mode: 'hard', found: 7, score: 7, newRecord: true, bonusSeeds: 5 }, state);
  assert.match(hide[0], /7 \/ 10/);
  assert.equal(hide.length, 3);
  assert.match(resultMode({ game: 'berries', mode: 'hard' }, state), /Défi · Averse/);
  assert.equal(resultMode({ game: 'echo', mode: 'normal' }, state), 'Chant en écho');
});

test('records: fewest moves for pairs, 8 modes in the Souvenirs', () => {
  const { state } = newGame();
  const g = { record: 18, hard: { record: 0 }, lowerIsBetter: true };
  assert.match(recordText(g, false, state), /18 coups/);
  assert.equal(recordText(g, true, state), null);
  assert.equal(recordLines({}, state).length, 3);
  const all = recordLines({ berries: 1, berriesHard: 2, echo: 3, echoHard: 4, hide: 5, hideHard: 6, pairs: 7, pairsHard: 8 }, state);
  assert.equal(all.length, 8);
  assert.match(all[7], /Grand jeu : 8 coups/);
});

test('pairs collection: species by first sighting, foods owned first', () => {
  const { state } = newGame();
  state.carnet['visitor.blackbird'] = { count: 1, firstSeen: 200 };
  state.carnet['visitor.robin'] = { count: 2, firstSeen: 100 };
  state.foods['item.raspberry'] = 2;
  const c = minigameCollection(state);
  assert.deepEqual(c.species.slice(0, 2), ['visitor.robin', 'visitor.blackbird']);
  assert.equal(c.foods[0], 'item.raspberry');
  assert.ok(Array.isArray(c.treasures));
});

test('planter tag follows the stage, then the plant in bloom', () => {
  assert.equal(planterTag(null), 'empty');
  assert.equal(planterTag({ plant: null, stage: 0 }), 'empty');
  assert.equal(planterTag({ plant: 'teasel', stage: 0 }), 'seeded');
  assert.equal(planterTag({ plant: 'teasel', stage: 2 }), 'bud');
  assert.equal(planterTag({ plant: 'teasel', stage: 3 }), 'teasel');
  const { state } = newGame({ now: local(2026, 12, 10, 10) });
  assert.equal(getProps(state).musicbox, false);
});
