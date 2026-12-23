// Wazo — unlocks (GDD §4.3 friendship levels 1-20, §4.9 days together). Data only.
//
// Unlock keys (isUnlocked(state, key)) — labels in texts.js -> unlocks.<key>:
//   pet, feed, bath, whistle, feather, decor.bg.orchard   (level 1, the basics)
//   minigame.berries | minigame.echo | minigame.hide | minigame.pairs | minigame.quiz | minigame.cozy | minigame.voyage
//   mode.berries | mode.echo | mode.hide | mode.pairs     (Challenge modes, v1.1)
//   workshop (color workshop), shop, accessories, callToFinger
//   molt, feeder, decor.bg.pond | decor.bg.woods | decor.bg.meadow | decor.bg.window | decor.bg.shore | decor.bg.mountain (buyable)
//   trick.dance | trick.bow | trick.spin | trick.concert | trick.wave | trick.finale
//   rareTreasures, song, cuddle, friendForLife (certificate)
//   weekly (Défi de la semaine), feast (Festin in the shop), planter (+ seed packets),
//   display | display2 (treasures shown by the nest), photo, birdhouse, musicbox, inseparable
// The "Nouveautés en boutique" line of the level popup is NOT a key: it is computed
// (at least one shop item has `level === reached level`).
//
// Reward specs (also used by tuning, events, carnet, weekly): resolved by src/game/rewards.js
//   { kind: 'seeds', amount } | { kind: 'food', id, qty } | { kind: 'treat' } (random treat)
//   { kind: 'supply', id, qty } (state.supplies: bubbles, feast, seed packets)
//   { kind: 'color', id } | { kind: 'acc', id } | { kind: 'perch', id } | { kind: 'decor', id }
//   { kind: 'special', id } (state.owned.specials)
//   { kind: 'treasure' } (random draw among nest treasures) | { kind: 'treasure', rarity: 'C'|'PC'|'R' }
//   | { kind: 'treasure', id } (any treasure, exclusive ones included) | { kind: 'feeder' }
//   { kind: 'friendship', amount } (outside caps) | { kind: 'title', id }
//   { kind: 'letter', id: 'level', level } | { kind: 'letter', id: 'days90' } | { kind: 'letter', id: 'days365' }
// Objects already owned are turned into seeds (duplicateItemSeeds ; treasures: nest.duplicateSeeds).

export const LEVELS = [
  { level: 1, unlocks: ['pet', 'feed', 'bath', 'whistle', 'feather', 'minigame.berries', 'decor.bg.orchard'], gifts: [] },
  { level: 2, unlocks: ['workshop', 'shop', 'accessories', 'callToFinger'], gifts: [] },
  { level: 3, unlocks: ['molt', 'minigame.echo', 'decor.bg.pond', 'feeder'], gifts: [{ kind: 'feeder' }] },
  { level: 4, unlocks: ['trick.dance', 'minigame.quiz'], gifts: [] },
  { level: 5, unlocks: ['minigame.hide', 'decor.bg.woods'], gifts: [] },
  { level: 6, unlocks: ['trick.bow', 'minigame.cozy', 'rareTreasures', 'weekly'], gifts: [] },
  { level: 7, unlocks: ['song', 'decor.bg.meadow', 'feast'], gifts: [] },
  { level: 8, unlocks: ['trick.spin', 'minigame.pairs'], gifts: [] },
  { level: 9, unlocks: ['cuddle', 'planter', 'decor.bg.shore'], gifts: [] },
  { level: 10, unlocks: ['friendForLife', 'minigame.voyage'], gifts: [{ kind: 'acc', id: 'acc.neck.medal' }, { kind: 'color', id: 'gold' }] },
  { level: 11, unlocks: ['display', 'mode.berries'], gifts: [{ kind: 'letter', id: 'level', level: 11 }, { kind: 'seeds', amount: 50 }] },
  { level: 12, unlocks: ['decor.bg.window'], gifts: [{ kind: 'letter', id: 'level', level: 12 }, { kind: 'seeds', amount: 50 }] },
  { level: 13, unlocks: ['trick.concert', 'mode.echo'], gifts: [{ kind: 'letter', id: 'level', level: 13 }, { kind: 'color', id: 'mint' }] },
  { level: 14, unlocks: ['photo', 'mode.hide', 'decor.bg.mountain'], gifts: [{ kind: 'letter', id: 'level', level: 14 }, { kind: 'seeds', amount: 50 }, { kind: 'treasure' }] },
  { level: 15, unlocks: ['mode.pairs', 'birdhouse'], gifts: [{ kind: 'letter', id: 'level', level: 15 }, { kind: 'color', id: 'sunset' }] },
  { level: 16, unlocks: ['trick.wave', 'musicbox'], gifts: [{ kind: 'letter', id: 'level', level: 16 }, { kind: 'seeds', amount: 60 }] },
  { level: 17, unlocks: ['display2'], gifts: [{ kind: 'letter', id: 'level', level: 17 }, { kind: 'color', id: 'emerald' }] },
  { level: 18, unlocks: [], gifts: [{ kind: 'letter', id: 'level', level: 18 }, { kind: 'perch', id: 'perch.moon' }] },
  { level: 19, unlocks: ['trick.finale'], gifts: [{ kind: 'letter', id: 'level', level: 19 }, { kind: 'color', id: 'amethyst' }] },
  {
    level: 20,
    unlocks: ['inseparable', 'partner'],
    gifts: [{ kind: 'letter', id: 'level', level: 20 }, { kind: 'acc', id: 'acc.head.crown' }, { kind: 'color', id: 'moonlight' }, { kind: 'title', id: 'inseparable' }],
  },
];

// Days together (cumulated, never reset). Explicit milestones up to 100 (and 365); then
// every `every` days after `after` (if no explicit milestone that day).
// concert: true -> the Grand Concert scene is played before the rewards (event 'concert').
export const DAYS_MILESTONES = [
  { days: 2, rewards: [{ kind: 'seeds', amount: 30 }] },
  { days: 3, rewards: [{ kind: 'acc', id: 'acc.head.bow' }] },
  { days: 5, rewards: [{ kind: 'color', id: 'lavender' }] },
  { days: 7, rewards: [{ kind: 'perch', id: 'perch.swing' }] },
  { days: 10, rewards: [{ kind: 'seeds', amount: 80 }, { kind: 'treasure' }] },
  { days: 14, rewards: [{ kind: 'acc', id: 'acc.neck.bell' }] },
  { days: 19, rewards: [{ kind: 'color', id: 'peach' }] },
  { days: 24, rewards: [{ kind: 'color', id: 'lagoon' }] },
  { days: 30, rewards: [{ kind: 'acc', id: 'acc.head.daisies' }, { kind: 'food', id: 'item.cake', qty: 1 }] },
  { days: 34, rewards: [{ kind: 'seeds', amount: 50 }, { kind: 'supply', id: 'item.bubbles', qty: 3 }] },
  { days: 40, rewards: [{ kind: 'color', id: 'blackberry' }] },
  { days: 46, rewards: [{ kind: 'supply', id: 'item.feast', qty: 2 }, { kind: 'treasure' }] },
  { days: 53, rewards: [{ kind: 'seeds', amount: 100 }, { kind: 'treasure', rarity: 'R' }] },
  { days: 60, rewards: [{ kind: 'acc', id: 'acc.neck.clover' }, { kind: 'food', id: 'item.cake', qty: 1 }] },
  { days: 67, rewards: [{ kind: 'seeds', amount: 100 }, { kind: 'treasure', rarity: 'R' }, { kind: 'supply', id: 'item.bubbles', qty: 3 }] },
  { days: 75, rewards: [{ kind: 'seeds', amount: 150 }, { kind: 'supply', id: 'item.feast', qty: 2 }] },
  { days: 83, rewards: [{ kind: 'treasure', id: 'treasure.snowglobe' }] },
  { days: 90, concert: true, rewards: [{ kind: 'letter', id: 'days90' }, { kind: 'acc', id: 'acc.neck.locket' }, { kind: 'seeds', amount: 150 }] },
  { days: 100, rewards: [{ kind: 'color', id: 'aurora' }, { kind: 'seeds', amount: 50 }, { kind: 'treasure' }] },
  { days: 365, rewards: [{ kind: 'letter', id: 'days365' }, { kind: 'seeds', amount: 200 }] },
];

export const DAYS_REPEAT = { after: 100, every: 10, rewards: [{ kind: 'seeds', amount: 50 }, { kind: 'treasure' }] };
