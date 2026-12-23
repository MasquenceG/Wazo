import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { local, newGame, setLevel, find, H } from './game-helpers.js';
import { act, loadGame, serialize, getPartner, partnerVisitDue, partnerText, getLevel } from '../src/game/store.js';
import { mixHex } from '../src/game/partner.js';
import { freeSpot } from '../src/scenes/partner-life.js';
import { ROBES } from '../src/data/colors.js';

test('partner: three visits on three game days from level 20, then it stays', () => {
  const { state } = newGame({ pronoun: 'elle', name: 'Plume' });
  let now = local(2027, 3, 20, 10);
  setLevel(state, 19);
  assert.equal(partnerVisitDue(state, now), false);
  assert.equal(find(act(state, { type: 'partnerVisit' }, now), 'refused').reason, 'notReady');
  setLevel(state, 20);
  assert.equal(partnerVisitDue(state, now), true);
  const v1 = find(act(state, { type: 'partnerVisit' }, now), 'partnerVisit');
  assert.deepEqual([v1.stage, v1.settled], [1, false]);
  assert.match(v1.text, /Il regarde Plume/);
  assert.equal(partnerVisitDue(state, now + H), false, 'one visit a day');
  assert.equal(find(act(state, { type: 'namePartner', name: 'Moka' }, now), 'refused').reason, 'notReady');
  now = local(2027, 3, 29, 10); // days missed: nothing lost
  assert.equal(find(act(state, { type: 'partnerVisit' }, now), 'partnerVisit').stage, 2);
  now = local(2027, 3, 30, 10);
  assert.equal(find(act(state, { type: 'partnerVisit' }, now), 'partnerVisit').settled, true);
  assert.equal(partnerVisitDue(state, local(2027, 4, 2)), false);
  const p = getPartner(state);
  assert.deepEqual([p.here, p.named, p.since], [true, false, now]);
});

test('partner: named and renamed, never like the main bird, opposite sex', () => {
  const { state, now } = newGame({ pronoun: 'il', name: 'Pépin' });
  setLevel(state, 20);
  state.partner = { stage: 3, lastDay: '2027-03-20', name: '', since: now };
  assert.match(partnerText('partner.nameText', state), /Pépin n'est plus seul\. Comment s'appelle sa compagne/);
  assert.equal(find(act(state, { type: 'namePartner', name: '  ' }, now), 'refused').reason, 'invalidName');
  assert.equal(find(act(state, { type: 'namePartner', name: 'pépin' }, now), 'refused').reason, 'sameName');
  assert.equal(find(act(state, { type: 'namePartner', name: 'Iris' }, now), 'partnerNamed').first, true);
  assert.equal(find(act(state, { type: 'namePartner', name: 'Moka' }, now), 'partnerNamed').first, false);
  assert.equal(getPartner(state).pronoun, 'elle');
  act(state, { type: 'setPronoun', pronoun: 'elle' }, now);
  assert.equal(getPartner(state).pronoun, 'il');
  const again = loadGame(serialize(state), now + H).state;
  assert.equal(getPartner(again).name, 'Moka');
});

test('partner: natural plumage from the starting robe, untouched by the color workshop', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
  for (const robe of ROBES) {
    const { state, now } = newGame({ robe: robe.id });
    const before = getPartner(state).ramps;
    act(state, { type: 'setColor', zone: 'body', color: 'night' }, now);
    assert.deepEqual(getPartner(state).ramps, before);
    for (const z of ['body', 'wing', 'belly', 'accent']) for (const c of before[z]) assert.match(c, /^#[0-9a-f]{6}$/);
  }
});

test('freeSpot keeps clear of the obstacles and stays near', () => {
  const x = freeSpot(24, 156, [88, 60], 80);
  assert.ok(Math.abs(x - 88) >= 24 && Math.abs(x - 60) >= 24, String(x));
  assert.ok(Math.abs(freeSpot(24, 156, [], 100) - 100) <= 3);
});

test('a real v1.2.1 save loads in v1.3 without losing anything; « Du nouveau ! » once', () => {
  const text = readFileSync('tests/fixtures/save-v1.2.json', 'utf8');
  const old = JSON.parse(text);
  assert.equal(old.version, 2);
  const now = local(2026, 12, 23, 22);
  const { state, events } = loadGame(text, now);
  assert.equal(state.version, 3);
  for (const k of ['seed', 'createdAt', 'hatchedAt', 'phase', 'bird', 'friendship', 'seeds', 'foods', 'supplies', 'owned', 'decor', 'perch', 'carnet', 'treasures', 'display', 'days', 'daily', 'medals', 'planter', 'herbier', 'milestones', 'letters', 'titles', 'settings', 'events', 'weekly']) {
    assert.deepEqual(state[k], old[k], k);
  }
  assert.deepEqual(state.records, { ...old.records, quiz: 0, cozy: 0, voyage: 0 });
  assert.deepEqual(state.partner, { stage: 0, lastDay: null, name: '', since: null });
  const intro = find(events, 'v13Intro');
  assert.ok(intro.lines.length >= 3);
  assert.equal(intro.lines.some((l) => l.includes('Œil') || l.includes('œil')), getLevel(state) >= 4);
  const again = loadGame(serialize(state), now + H);
  assert.ok(!find(again.events, 'v13Intro'));
  // the next day (Christmas eve) works too, wishes included
  assert.ok(find(loadGame(serialize(state), local(2026, 12, 25, 9)).events, 'newDay'));
});
