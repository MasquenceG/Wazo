import { test } from 'node:test';
import assert from 'node:assert/strict';
import { local, H, newGame, setLevel, find, findAll } from './game-helpers.js';
import { act, tick, getActiveEvents, getShop, getAmbience, getStyle, getHello, loadGame, serialize } from '../src/game/store.js';
import { SECRETS } from '../src/data/secrets.js';

const activeIds = (state, now) => getActiveEvents(state, now).map((e) => e.id);
const occ = (state, now, id) => getActiveEvents(state, now).find((e) => e.id === id)?.occurrence;

test('winter holidays span New Year: one occurrence from 15/12 to 02/01 (game day)', () => {
  const { state } = newGame();
  assert.ok(!activeIds(state, local(2026, 12, 14, 12)).includes('winter'));
  assert.equal(occ(state, local(2026, 12, 15, 12), 'winter'), '2026');
  assert.equal(occ(state, local(2027, 1, 1, 12), 'winter'), '2026');
  assert.equal(occ(state, local(2027, 1, 2, 23), 'winter'), '2026');
  assert.equal(occ(state, local(2027, 1, 3, 2), 'winter'), '2026'); // still the game day of 02/01
  assert.ok(!activeIds(state, local(2027, 1, 3, 12)).includes('winter'));
  assert.equal(occ(state, local(2027, 12, 20, 12), 'winter'), '2027');
});

test('popup once per occurrence, gift claimable once per occurrence (duplicate next year -> seeds)', () => {
  const { state } = newGame();
  const d1 = local(2026, 12, 15, 9);
  const start = find(tick(state, d1), 'eventStart');
  assert.equal(start.id, 'winter');
  assert.equal(start.claimable, true);
  assert.match(start.text, /fêtes d'hiver/);
  assert.ok(!find(tick(state, d1 + 60000), 'eventStart'));
  assert.ok(!findAll(tick(state, local(2027, 1, 1, 9)), 'eventStart').some((e) => e.id === 'winter'));

  const claim = find(act(state, { type: 'claimEvent', id: 'winter' }, local(2026, 12, 20, 9)), 'eventClaimed');
  assert.deepEqual(claim.rewards, [{ kind: 'acc', id: 'acc.head.holly', duplicate: false }]);
  assert.equal(find(act(state, { type: 'claimEvent', id: 'winter' }, local(2027, 1, 1, 9)), 'refused').reason, 'claimed');
  assert.equal(find(act(state, { type: 'claimEvent', id: 'winter' }, local(2027, 1, 10, 9)), 'refused').reason, 'notActive');

  const next = local(2027, 12, 16, 9);
  assert.ok(findAll(tick(state, next), 'eventStart').some((e) => e.id === 'winter'));
  const again = find(act(state, { type: 'claimEvent', id: 'winter' }, next), 'eventClaimed');
  assert.deepEqual(again.rewards, [{ kind: 'acc', id: 'acc.head.holly', duplicate: true, seeds: 50 }]);
});

test('winter shop: Frost swatch and cinnamon cookie only during the event', () => {
  const { state } = newGame();
  setLevel(state, 2);
  state.seeds = 500;
  const has = (now, id) => getShop(state, now).tabs.some((t) => t.items.some((i) => i.id === id));
  assert.ok(!has(local(2026, 11, 20, 12), 'frost'));
  assert.ok(!has(local(2026, 11, 20, 12), 'item.cookie'));
  assert.ok(has(local(2026, 12, 20, 12), 'frost'));
  assert.ok(has(local(2026, 12, 20, 12), 'item.cookie'));
  assert.equal(find(act(state, { type: 'buy', id: 'frost' }, local(2026, 12, 12, 12)), 'refused').reason, 'unavailable');
  assert.ok(find(act(state, { type: 'buy', id: 'frost' }, local(2026, 12, 16, 12)), 'bought'));
  assert.ok(state.owned.colors.includes('frost'));
});

test('perseids: nights of 10-14/08, 21 h - 2 h; wishes +5 seeds, max 10 per night', () => {
  const { state } = newGame();
  const on = (m, d, h) => activeIds(state, local(2027, m, d, h)).includes('perseids');
  assert.ok(!on(8, 10, 1));
  assert.ok(!on(8, 10, 20));
  assert.ok(on(8, 10, 22));
  assert.ok(on(8, 11, 1));
  assert.ok(on(8, 15, 1));
  assert.ok(!on(8, 15, 3));
  assert.ok(!on(8, 15, 22));
  const night = local(2027, 8, 12, 23);
  tick(state, night); // reunion, new day... before measuring
  const seeds = state.seeds;
  const res = [];
  for (let i = 0; i < 11; i++) res.push(...act(state, { type: 'wish' }, night));
  assert.equal(findAll(res, 'wish').length, 10);
  assert.equal(find(res, 'refused').reason, 'cap');
  assert.equal(state.seeds - seeds, 50);
  assert.equal(find(act(state, { type: 'wish' }, local(2027, 8, 20, 23)), 'refused').reason, 'notActive');
  assert.equal(find(act(state, { type: 'claimEvent', id: 'perseids' }, night), 'refused').reason, 'noGift');
});

test('birthday every year on the hatch date, monthly anniversary in between', () => {
  const { state } = newGame(); // hatched 2026-12-10
  assert.ok(!activeIds(state, local(2026, 12, 10, 12)).includes('birthday'));
  const m1 = getActiveEvents(state, local(2027, 1, 10, 12)).find((e) => e.id === 'monthly');
  assert.equal(m1.vars.n, 1);
  assert.equal(m1.text, "Ça fait 1 mois qu'on se connaît !");
  assert.equal(m1.occurrence, '2027-01');
  const bd = local(2027, 12, 10, 12);
  assert.ok(!activeIds(state, bd).includes('monthly'));
  const b = getActiveEvents(state, bd).find((e) => e.id === 'birthday');
  assert.equal(b.title, 'Anniversaire de Pépin');
  assert.equal(b.text, 'Pépin a 1 an !');
  assert.equal(getActiveEvents(state, local(2028, 12, 10, 12)).find((e) => e.id === 'birthday').text, 'Pépin a 2 ans !');
  const claim = find(act(state, { type: 'claimEvent', id: 'birthday' }, bd), 'eventClaimed');
  assert.deepEqual(claim.rewards.map((r) => r.id || r.amount), ['item.cake', 'acc.head.party', 50]);
});

test('monthly on the last day of short months; birthday of a 29 February', () => {
  const a = newGame({ now: local(2027, 1, 31, 10), name: 'Iris', pronoun: 'elle' }).state;
  assert.ok(activeIds(a, local(2027, 2, 28, 12)).includes('monthly'));
  assert.ok(activeIds(a, local(2027, 4, 30, 12)).includes('monthly'));
  assert.ok(!activeIds(a, local(2027, 4, 29, 12)).includes('monthly'));
  assert.equal(getActiveEvents(a, local(2028, 1, 31, 12)).find((e) => e.id === 'birthday').title, "Anniversaire d'Iris");
  const b = newGame({ now: local(2028, 2, 29, 10) }).state;
  assert.ok(activeIds(b, local(2029, 2, 28, 12)).includes('birthday'));
});

test('secret dates from secrets.js: letter with the message, optional accessory, once a year', () => {
  const { state } = newGame();
  const real = SECRETS.slice();
  SECRETS.push({ month: 6, day: 21, title: 'Notre jour', message: '{name} a un secret pour toi.', giftAccessory: 'acc.neck.heart' });
  try {
    const now = local(2027, 6, 21, 12);
    const ev = getActiveEvents(state, now).find((e) => e.eventId === 'secret');
    assert.equal(ev.id, 'secret:6-21');
    assert.equal(ev.title, 'Notre jour');
    assert.equal(ev.text, 'Pépin a un secret pour toi.');
    assert.ok(!ev.signature, 'not signed');
    const out = act(state, { type: 'claimEvent', id: 'secret:6-21' }, now);
    assert.equal(find(out, 'letter').text, 'Pépin a un secret pour toi.');
    assert.ok(state.owned.acc.includes('acc.neck.heart'));
    assert.equal(find(act(state, { type: 'claimEvent', id: 'secret:6-21' }, now), 'refused').reason, 'claimed');
    assert.equal(state.letters.at(-1).key, 'secret:6-21');
  } finally {
    SECRETS.splice(0, SECRETS.length, ...real);
  }
});

test('the two GDD secret dates: hello on first opening, gifts, fx, signed letter; secret accessories hidden until owned', () => {
  const { state, now } = newGame({ name: 'Plume' });
  assert.ok(!getStyle(state).accessories.some((a) => a.id === 'acc.head.catears'));
  const day = local(2027, 5, 15, 10);
  const text = serialize(state);
  const first = loadGame(text, day);
  const w = find(first.events, 'welcome');
  assert.equal(w.secretHello, true);
  assert.ok(w.hello.includes('chatChoux'));
  assert.equal(getHello(first.state, day), w.hello);
  const ev = find(first.events, 'eventStart');
  assert.equal(ev.eventId, 'secret');
  assert.ok(ev.fx.length > 0);
  assert.equal(ev.signature, '— Plume');
  const again = loadGame(serialize(first.state), day + 2 * H);
  assert.equal(find(again.events, 'welcome').secretHello, false, 'only the first opening of the day');
  const claim = act(first.state, { type: 'claimEvent', id: ev.id }, day);
  const letter = find(claim, 'letter');
  assert.equal(letter.signature, '— Plume');
  assert.ok(first.state.owned.acc.includes('acc.head.catears'));
  assert.ok(getStyle(first.state).accessories.some((a) => a.id === 'acc.head.catears'));
  assert.ok(find(claim, 'eventClaimed').rewards.length >= 2);
  // the other date
  assert.ok(getActiveEvents(state, local(2027, 12, 25, 12)).some((e) => e.id === 'secret:12-25'));
  assert.equal(getHello(state, local(2027, 12, 24, 12)), null);
  assert.ok(now < day);
});

test('Chandeleur and Printemps: dates, crêpe in the shop, petal shower', () => {
  const { state } = newGame();
  assert.ok(activeIds(state, local(2027, 2, 2, 12)).includes('candlemas'));
  assert.ok(!activeIds(state, local(2027, 2, 3, 12)).includes('candlemas'));
  const treats = (t) => getShop(state, t).tabs[0].items.map((i) => i.id);
  assert.ok(treats(local(2027, 2, 2, 12)).includes('item.crepe'));
  assert.ok(!treats(local(2027, 2, 3, 12)).includes('item.crepe'));
  assert.ok(activeIds(state, local(2027, 3, 20, 12)).includes('spring'));
  const a = getAmbience(state, local(2027, 3, 20, 12));
  assert.ok(a.fx.includes('petalShower'));
  assert.equal(a.particles, 'petals');
  assert.equal(a.particleEverySec, 0.5);
});
test('ambience: tint per period, season particles, winter event = garland + snow', () => {
  const { state } = newGame();
  const a = getAmbience(state, local(2026, 12, 20, 23));
  assert.equal(a.period, 'night');
  assert.deepEqual(a.tint, { color: '#102040', alpha: 0.45 });
  assert.equal(a.particles, 'snow');
  assert.ok(a.fx.includes('garland'));
  assert.equal(getAmbience(state, local(2027, 4, 10, 12)).particles, 'petals');
  assert.equal(getAmbience(state, local(2027, 10, 10, 12)).particles, 'leaves');
  assert.equal(getAmbience(state, local(2027, 7, 10, 20)).particles, 'fireflies');
  assert.equal(getAmbience(state, local(2027, 7, 10, 12)).particles, null);
  assert.equal(getAmbience(state, local(2027, 10, 28, 12)).fx.includes('pumpkin'), true);
  // plain winter: snow one day out of two
  let snowy = 0;
  for (let d = 5; d < 65; d++) if (getAmbience(state, local(2027, 1, d, 12)).particles === 'snow') snowy += 1;
  assert.ok(snowy > 15 && snowy < 45, `snowy ${snowy}`);
});
