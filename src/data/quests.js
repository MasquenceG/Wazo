// Wazo — daily wishes ("envies du jour", GDD §4.9). Data only; rules in src/game/quests.js.
// Bubble texts: src/data/texts.js -> quests.<id>.
//
// minLevel    friendship level required
// minigame    counts as the (single) mini-game wish of the day
// game        mini-game the wish is about (unlock required)
// target      fixed target, or a formula { base, perLevel, max } / { base, from7 } (see below)
// requires    extra eligibility:
//   decors: n        owns at least n decors (param: an owned decor other than the current one)
//   accessories: n   owns at least n accessories not currently worn (param: one of them)
//   feeder: true     owns the feeder (level 3)
//   tricks: n        knows at least n tricks (param: one of them)
// param       parameter drawn when the wish is created: 'treat' | 'game' | 'decor' | 'acc' | 'trick'

export const QUEST_TYPES = [
  { id: 'feed_any', minLevel: 1, target: 2 },
  { id: 'feed_treat', minLevel: 2, target: 1, param: 'treat' },
  { id: 'bath', minLevel: 1, target: 1 },
  { id: 'pet', minLevel: 1, target: 10 },
  { id: 'whistle', minLevel: 1, target: 3 },
  { id: 'feather', minLevel: 1, target: 1 },
  { id: 'mg_play', minLevel: 1, minigame: true, target: 1, param: 'game' },
  // N = min(55, 25 + 3 x level)
  { id: 'mg_berries', minLevel: 1, minigame: true, game: 'berries', target: { base: 25, perLevel: 3, max: 55 } },
  // N = min(9, 4 + floor(level / 2))
  { id: 'mg_echo', minLevel: 3, minigame: true, game: 'echo', target: { base: 4, perTwoLevels: 1, max: 9 } },
  // N = 5, or 6 from level 7
  { id: 'mg_hide', minLevel: 5, minigame: true, game: 'hide', target: { base: 5, from7: 6 } },
  { id: 'walk', minLevel: 1, target: 1, requires: { decors: 2 }, param: 'decor' },
  { id: 'observe', minLevel: 1, target: 2 },
  { id: 'wear', minLevel: 1, target: 1, requires: { accessories: 1 }, param: 'acc' },
  { id: 'feeder', minLevel: 3, target: 1, requires: { feeder: true } },
  { id: 'trick', minLevel: 4, target: 1, requires: { tricks: 1 }, param: 'trick' },
];

// Mini-games and tricks (ids shared with src/minigames/ and the bird animation tags).
// toPlay: "On joue {toPlay} ?"
export const MINIGAMES = [
  { id: 'berries', name: 'Pluie de baies', toPlay: 'à la Pluie de baies', level: 1 },
  { id: 'echo', name: 'Chant en écho', toPlay: 'au Chant en écho', level: 3 },
  { id: 'hide', name: 'Cache-cache', toPlay: 'à Cache-cache', level: 5 },
];

export const TRICKS = [
  { id: 'dance', name: 'la Danse', label: 'Danse', level: 4 },
  { id: 'bow', name: 'la Révérence', label: 'Révérence', level: 6 },
  { id: 'spin', name: 'la Pirouette', label: 'Pirouette', level: 8 },
];
