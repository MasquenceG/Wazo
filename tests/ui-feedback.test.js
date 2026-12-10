// UI feedback of the game events (src/ui/feedback.js): pure descriptors.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, local, find, setLevel } from './game-helpers.js';
import { act } from '../src/game/store.js';
import { feedbackFor, rewardViews, badgesForUnlocks, rewardIcon } from '../src/ui/feedback.js';

test('levelUp gives a popup with unlock labels, rewards and badges', () => {
  const { state, events } = newGame();
  const lvl = find(events, 'levelUp');
  assert.ok(lvl, 'onboarding reaches level 2');
  const fb = feedbackFor(lvl, state, local(2026, 12, 10, 10));
  assert.equal(fb.popup.kind, 'level');
  assert.match(fb.popup.title, /Niveau 2/);
  assert.ok(fb.popup.lines.length > 0);
  assert.equal(fb.sfx, 'levelUp');
  assert.ok(fb.badges.includes('style') || fb.badges.includes('shop') || fb.badges.includes('play'));
});

test('levelUp does not repeat a label already shown as a reward chip', () => {
  const { state } = newGame();
  const ev = { type: 'levelUp', level: 3, labels: ['Première mue', 'La mangeoire'], rewards: [{ kind: 'feeder' }], unlocks: ['feeder'] };
  const chip = rewardViews(ev.rewards, state)[0].label;
  const fb = feedbackFor({ ...ev, labels: ['Première mue', chip] }, state, local(2026, 12, 10, 10));
  assert.deepEqual(fb.popup.lines, ['Première mue']);
  assert.equal(fb.popup.rewards.length, 1);
});

test('badgesForUnlocks maps unlock keys to bottom-bar buttons', () => {
  assert.deepEqual(badgesForUnlocks(['minigame.echo', 'feeder']).sort(), ['play', 'walk']);
  assert.deepEqual(badgesForUnlocks(['workshop', 'shop']).sort(), ['shop', 'style']);
  assert.deepEqual(badgesForUnlocks([]), []);
});

test('rewardViews describes seeds and items with icons', () => {
  const { state } = newGame();
  const views = rewardViews([{ kind: 'seeds', amount: 20 }, { kind: 'food', id: 'item.raspberry', qty: 2 }], state);
  assert.equal(views.length, 2);
  assert.match(views[0].label, /20/);
  assert.deepEqual(views[0].icon, { sprite: 'ui.seed' });
  assert.equal(views[1].icon.sprite, 'item.raspberry');
  assert.ok(rewardIcon({ kind: 'color', id: 'hazel' }).swatch);
});

test('first observation: new species popup with the first-page line', () => {
  const { state, now } = newGame();
  const events = act(state, { type: 'observe', species: 'visitor.robin' }, now);
  const ns = find(events, 'newSpecies');
  const fb = feedbackFor(ns, state, now);
  assert.equal(fb.popup.kind, 'species');
  assert.equal(fb.popup.species, 'visitor.robin');
  assert.equal(fb.popup.lines.length, 1);
  assert.ok(fb.badges.includes('carnet'));
});

test('refused actions become toasts (no sound for full / clean)', () => {
  const { state, now } = newGame();
  state.needs.satiety = 100;
  const ev = find(act(state, { type: 'feed', food: 'item.seedmix' }, now), 'refused');
  const fb = feedbackFor(ev, state, now);
  assert.ok(fb.toast && fb.toast.length > 0);
  assert.equal(fb.sfx, null);
  const seeds = feedbackFor({ type: 'refused', action: 'buy', reason: 'seeds' }, state, now);
  assert.equal(seeds.sfx, 'error');
});

test('capReached is shown once per source; quiet events give nothing', () => {
  const { state, now } = newGame();
  const fb = feedbackFor({ type: 'capReached', source: 'pet', cap: 10 }, state, now);
  assert.equal(fb.once, 'cap:pet');
  assert.deepEqual(feedbackFor({ type: 'moodChanged', from: 'content', to: 'radiant' }, state, now), {});
  assert.deepEqual(feedbackFor({ type: 'friendship', amount: 1 }, state, now), {});
});

test('all quests done offers the bonus; dated event start offers its gift', () => {
  const { state, now } = newGame({ keepQuests: true });
  setLevel(state, 3);
  const fb = feedbackFor({ type: 'allQuestsDone', text: 'Merci !' }, state, now);
  assert.equal(fb.popup.claimBonus, true);
  assert.equal(fb.popup.lines.length, 2);
  const ev = feedbackFor({ type: 'eventStart', id: 'winter', title: 'Fêtes', text: '…', claimable: true }, state, now);
  assert.equal(ev.popup.claimEvent, 'winter');
});

test('minigame-free events: shop purchase toast and badge', () => {
  const { state, now } = newGame();
  state.seeds = 500;
  const events = act(state, { type: 'buy', id: 'acc.head.acorn' }, now);
  const fb = feedbackFor(find(events, 'bought'), state, now);
  assert.match(fb.toast, /Casquette-gland/);
  assert.deepEqual(fb.badges, ['style']);
});
