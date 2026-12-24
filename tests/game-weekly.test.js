import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, newGame, setLevel, setNeeds, find, findAll, ctxOf } from './game-helpers.js';
import { readFileSync } from 'node:fs';
import { dayKey } from '../src/game/time.js';
import { act, tick, loadGame, getWeekly, getMood, getToday } from '../src/game/store.js';
import { chooseTheme, currentPeriod, startWeekly, isThemeEligible } from '../src/game/weekly.js';
import { WEEKLY } from '../src/data/weekly.js';

/** Level 6 game with the weekly challenge started on 2026-12-10. */
function weeklyGame() {
  const g = newGame();
  const ctx = ctxOf(g.state, g.now);
  setLevel(g.state, 6);
  startWeekly(ctx);
  return { ...g, start: ctx.events };
}

test('starts with level 6: 7-day periods from that day, first theme = first eligible of the list', () => {
  const { state, now, start } = weeklyGame();
  const ev = find(start, 'weeklyStart');
  assert.equal(ev.theme, 'tits');
  assert.match(ev.text, /^Défi de la semaine : /);
  assert.equal(ev.daysLeft, 7);
  assert.equal(currentPeriod(state, now), 0);
  assert.equal(currentPeriod(state, local(2026, 12, 17, 3)), 0, 'before 4:00 = still the previous game day');
  assert.equal(currentPeriod(state, local(2026, 12, 17, 9)), 1);
  const w = getWeekly(state, local(2026, 12, 16, 12));
  assert.deepEqual([w.active, w.daysLeft, w.daysLeftText], [true, 1, 'Dernier jour !']);
  assert.equal(getWeekly(state, now).daysLeftText, 'Encore 7 jours');
  assert.ok(getToday(state, now).weekly.active);
});

test('theme choice: requirements, never won first (list order), previous avoided, then least won', () => {
  const { state } = weeklyGame();
  // level 6, orchard only: no pond / woods / meadow / garden themes
  const eligible = WEEKLY.filter((d) => isThemeEligible(state, d)).map((d) => d.id);
  assert.deepEqual(eligible, ['tits', 'berries', 'song', 'treasures', 'treats', 'games', 'cuddles', 'meetings']);
  assert.equal(chooseTheme(state, 'tits').id, 'berries');
  state.weekly.wins = { tits: 1, berries: 1 };
  assert.equal(chooseTheme(state, 'berries').id, 'song');
  state.weekly.wins = Object.fromEntries(WEEKLY.map((d) => [d.id, 2]));
  state.weekly.wins.games = 1;
  assert.equal(chooseTheme(state, 'tits').id, 'games');
  assert.equal(chooseTheme(state, 'games').id, 'tits', 'previous avoided even if least won');
  state.owned.decors.push('bg.pond');
  state.weekly.wins = { tits: 1, berries: 1, song: 1 };
  assert.equal(chooseTheme(state, null).id, 'pond');
});

test('success: progress, first win = unique object + 30 seeds, the effect lasts until the end of the period', () => {
  const { state, now } = weeklyGame();
  state.weekly.theme = 'cuddles';
  setNeeds(state, 70, 70, 70);
  assert.equal(getMood(state, now).id, 'radiant', 'radiant from 65 during the cuddles week');
  assert.equal(getMood(state, local(2026, 12, 18, 12)).id, 'content', 'effect gone the next period');
  state.weekly.progress = 74;
  const seeds = state.seeds;
  const ev = act(state, { type: 'pet' }, now);
  const done = find(ev, 'weeklyDone');
  assert.deepEqual([done.theme, done.first], ['cuddles', true]);
  assert.match(done.text, /Défi réussi/);
  assert.deepEqual(done.rewards.map((r) => r.id || r.kind), ['dustyrose', 'seeds']);
  assert.ok(state.owned.colors.includes('dustyrose'));
  assert.ok(state.seeds - seeds >= 30);
  assert.equal(getWeekly(state, now).done, true);
  assert.ok(!find(act(state, { type: 'pet' }, now), 'weeklyProgress'), 'no progress after success');
  assert.equal(getMood(state, now).id, 'radiant', 'effect kept after success');
  // second win of the same theme: 50 seeds + 1 treasure
  state.weekly.done = false;
  state.weekly.progress = 74;
  state.daily.caps.pet = 0;
  const again = find(act(state, { type: 'pet' }, now), 'weeklyDone');
  assert.equal(again.first, false);
  assert.deepEqual(again.rewards.map((r) => r.kind), ['seeds', 'treasure']);
  assert.equal(again.rewards[0].amount, 50);
  assert.equal(state.weekly.wins.cuddles, 2);
});

test('goals: berry points, nest, observations in a decor, games', () => {
  const { state, now } = weeklyGame();
  state.weekly.theme = 'berries';
  act(state, { type: 'minigameEnd', game: 'berries', result: { completed: true, score: 120 } }, now);
  act(state, { type: 'minigameEnd', game: 'berries', result: { completed: false, score: 200 } }, now);
  assert.equal(state.weekly.progress, 120);
  state.weekly.theme = 'pond';
  state.weekly.progress = 0;
  state.owned.decors.push('bg.pond');
  act(state, { type: 'observe', species: 'visitor.moorhen' }, now);
  assert.equal(state.weekly.progress, 0, 'observed in the orchard');
  act(state, { type: 'setDecor', decor: 'bg.pond' }, now);
  act(state, { type: 'observe', species: 'visitor.moorhen' }, now);
  assert.equal(state.weekly.progress, 1);
  state.weekly.theme = 'games';
  state.weekly.progress = 0;
  setLevel(state, 6);
  for (let i = 0; i < 6; i++) act(state, { type: 'minigameEnd', game: 'berries', result: { completed: true, score: 5 } }, now);
  assert.equal(state.weekly.progress, 6);
  // 5 full games during the games week
  const r = findAll(act(state, { type: 'minigameEnd', game: 'berries', result: { completed: true, score: 50 } }, local(2026, 12, 11, 9)), 'minigameResult')[0];
  assert.equal(r.fullGamesLeft, 4);
});

test('a period not won ends softly; the next one opens with another theme; history kept', () => {
  const { state } = weeklyGame();
  const ev = tick(state, local(2026, 12, 17, 9));
  const ended = find(ev, 'weeklyEnded');
  assert.deepEqual([ended.theme, ended.text], ['tits', 'La semaine est finie ! Pas grave : ce défi reviendra.']);
  const start = find(ev, 'weeklyStart');
  assert.equal(start.theme, 'berries');
  assert.deepEqual(state.weekly.history, ['tits']);
  // skipping several weeks: one ended (the theme in progress), one new start
  const later = tick(state, local(2027, 1, 20, 9));
  assert.equal(findAll(later, 'weeklyEnded').length, 1);
  assert.equal(findAll(later, 'weeklyStart').length, 1);
  assert.equal(state.weekly.period, currentPeriod(state, local(2027, 1, 20, 9)));
});

test('weekly « Rencontres »: the owl is more frequent at night', async () => {
  const { nightChance } = await import('../src/game/visitors.js');
  const { state, now } = weeklyGame();
  assert.equal(nightChance(state, now), 0.08);
  state.weekly.theme = 'meetings';
  assert.equal(nightChance(state, now), 0.2);
});

test('tits week: only the three tits count, 6 of them win', () => {
  const { state, now } = weeklyGame();
  const { goal, effect } = WEEKLY.find((d) => d.id === 'tits');
  assert.deepEqual(goal.species, Object.keys(effect.visitorMult), 'the species that count are the boosted ones');
  assert.match(getWeekly(state, now).goalText, /^Observe 6 mésanges/);
  for (const species of ['visitor.chaffinch', 'visitor.jay', 'visitor.robin']) {
    assert.ok(!find(act(state, { type: 'observe', species }, now), 'weeklyProgress'), species);
  }
  assert.equal(state.weekly.progress, 0);
  for (const species of [...goal.species, 'visitor.bluetit', 'visitor.greattit']) act(state, { type: 'observe', species }, now);
  assert.equal(state.weekly.progress, 5);
  assert.equal(find(act(state, { type: 'observe', species: 'visitor.bluetit' }, now), 'weeklyDone').theme, 'tits');
});

test('tits week in progress in a real save (old target 10): progress kept, the next tit wins', () => {
  const load = (progress, done = false) => {
    const save = JSON.parse(readFileSync(new URL('./fixtures/save-v1.2.json', import.meta.url), 'utf8'));
    const now = save.lastTick;
    save.weekly = { ...save.weekly, start: dayKey(now), period: 0, theme: 'tits', progress, done };
    return { now, state: loadGame(JSON.stringify(save), now).state };
  };
  assert.equal(load(2).state.weekly.progress, 2);
  assert.equal(load(10, true).state.weekly.done, true, 'already won stays won');
  const { state, now } = load(7);
  assert.equal(getWeekly(state, now).progress, 5);
  act(state, { type: 'observe', species: 'visitor.jay' }, now);
  assert.equal(state.weekly.done, false);
  assert.ok(find(act(state, { type: 'observe', species: 'visitor.greattit' }, now), 'weeklyDone'));
});
