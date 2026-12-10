// Wazo — unlocks (GDD §4.3 friendship levels, §4.9 days together). Data only.
//
// Unlock keys (isUnlocked(state, key)) — labels in texts.js -> unlocks.<key>:
//   pet, feed, bath, whistle, feather, decor.bg.orchard   (level 1, the basics)
//   minigame.berries | minigame.echo | minigame.hide
//   workshop (color workshop), shop, accessories, callToFinger
//   molt, feeder, decor.bg.pond | decor.bg.woods | decor.bg.meadow (buyable)
//   trick.dance | trick.bow | trick.spin, rareTreasures, song, cuddle,
//   friendForLife (certificate + letters)
//
// Reward specs (also used by tuning, events, carnet): resolved by src/game/rewards.js
//   { kind: 'seeds', amount } | { kind: 'food', id, qty } | { kind: 'treat' } (random treat)
//   { kind: 'color', id } | { kind: 'acc', id } | { kind: 'perch', id } | { kind: 'decor', id }
//   { kind: 'treasure' } (random draw) | { kind: 'treasure', id } | { kind: 'feeder' }
//   { kind: 'friendship', amount } (outside caps) | { kind: 'letter', id } | { kind: 'title', id }
// Objects already owned are turned into seeds (duplicateItemSeeds ; treasures: nest.duplicateSeeds).

export const LEVELS = [
  { level: 1, unlocks: ['pet', 'feed', 'bath', 'whistle', 'feather', 'minigame.berries', 'decor.bg.orchard'], gifts: [] },
  { level: 2, unlocks: ['workshop', 'shop', 'accessories', 'callToFinger'], gifts: [] },
  { level: 3, unlocks: ['molt', 'minigame.echo', 'decor.bg.pond', 'feeder'], gifts: [{ kind: 'feeder' }] },
  { level: 4, unlocks: ['trick.dance'], gifts: [] },
  { level: 5, unlocks: ['minigame.hide', 'decor.bg.woods'], gifts: [] },
  { level: 6, unlocks: ['trick.bow', 'rareTreasures'], gifts: [] },
  { level: 7, unlocks: ['song', 'decor.bg.meadow'], gifts: [] },
  { level: 8, unlocks: ['trick.spin'], gifts: [] },
  { level: 9, unlocks: ['cuddle'], gifts: [] },
  {
    level: 10,
    unlocks: ['friendForLife'],
    gifts: [{ kind: 'acc', id: 'acc.neck.medal' }, { kind: 'color', id: 'gold' }],
  },
];

// Days together (cumulated, never reset). Explicit milestones first; then every
// `every` days after `after` (if no explicit milestone that day).
export const DAYS_MILESTONES = [
  { days: 2, rewards: [{ kind: 'seeds', amount: 30 }] },
  { days: 3, rewards: [{ kind: 'acc', id: 'acc.head.bow' }] },
  { days: 5, rewards: [{ kind: 'color', id: 'lavender' }] },
  { days: 7, rewards: [{ kind: 'perch', id: 'perch.swing' }] },
  { days: 10, rewards: [{ kind: 'seeds', amount: 80 }, { kind: 'treasure' }] },
  { days: 14, rewards: [{ kind: 'acc', id: 'acc.neck.bell' }] },
  { days: 21, rewards: [{ kind: 'color', id: 'lagoon' }] },
  { days: 30, rewards: [{ kind: 'acc', id: 'acc.head.daisies' }, { kind: 'food', id: 'item.cake', qty: 1 }] },
  { days: 100, rewards: [{ kind: 'color', id: 'aurora' }, { kind: 'seeds', amount: 50 }, { kind: 'treasure' }] },
  { days: 365, rewards: [{ kind: 'letter', id: 'days365' }, { kind: 'seeds', amount: 200 }] },
];

export const DAYS_REPEAT = { after: 30, every: 10, rewards: [{ kind: 'seeds', amount: 50 }, { kind: 'treasure' }] };
