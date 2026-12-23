// Wazo — daily wishes ("envies du jour", GDD §4.9). Data only; rules in src/game/quests.js.
// Bubble texts: src/data/texts.js -> quests.<id>.
//
// minLevel    friendship level required
// minigame    counts as the (single) mini-game wish of the day (both modes count, v1.1)
// game        mini-game the wish is about (unlock required)
// target      fixed target, or a formula { base, perLevel, max } / { base, from7 } (see below)
// requires    extra eligibility:
//   decors: n        owns at least n decors (param: an owned decor other than the current one)
//   accessories: n   owns at least n accessories not currently worn (param: one of them)
//   feeder: true     owns the feeder (level 3)
//   tricks: n        knows at least n tricks (param: one of them)
//   planted: true    a plant is sown in the planter (v1.1)
//   treasures: n     owns at least n treasures (v1.1)
// param       parameter of the wish: 'treat' | 'game' | 'decor' | 'acc' | 'trick'
//   | 'species' (species already seen, by day, in season this month, present in an owned decor ;
//     none -> the type is not eligible) | 'moves' (computed: max(10, 16 - floor(level / 4)))

export const QUEST_TYPES = [
  { id: 'feed_any', minLevel: 1, target: 2 },
  { id: 'feed_treat', minLevel: 2, target: 1, param: 'treat' },
  { id: 'bath', minLevel: 1, target: 1 },
  { id: 'pet', minLevel: 1, target: 10 },
  { id: 'whistle', minLevel: 1, target: 3 },
  { id: 'feather', minLevel: 1, target: 1 },
  { id: 'mg_play', minLevel: 1, minigame: true, target: 1, param: 'game' },
  // N = min(90, 40 + 4 x level) (v1.1, rebalanced with the new berry rain)
  { id: 'mg_berries', minLevel: 1, minigame: true, game: 'berries', target: { base: 40, perLevel: 4, max: 90 } },
  // N = min(9, 4 + floor(level / 2))
  { id: 'mg_echo', minLevel: 3, minigame: true, game: 'echo', target: { base: 4, perTwoLevels: 1, max: 9 } },
  // N = 5, or 6 from level 7
  { id: 'mg_hide', minLevel: 5, minigame: true, game: 'hide', target: { base: 5, from7: 6 } },
  { id: 'walk', minLevel: 1, target: 1, requires: { decors: 2 }, param: 'decor' },
  { id: 'observe', minLevel: 1, target: 2 },
  { id: 'wear', minLevel: 1, target: 1, requires: { accessories: 1 }, param: 'acc' },
  { id: 'feeder', minLevel: 3, target: 1, requires: { feeder: true } },
  { id: 'trick', minLevel: 4, target: 1, requires: { tricks: 1 }, param: 'trick' },
  // v1.1
  { id: 'observe_species', minLevel: 6, target: 1, param: 'species' },
  { id: 'mg_pairs', minLevel: 8, minigame: true, game: 'pairs', target: 1, param: 'moves' }, // finish in <= params.moves moves
  { id: 'water', minLevel: 9, target: 1, requires: { planted: true } },
  { id: 'cuddle', minLevel: 9, target: 1 },
  { id: 'display', minLevel: 11, target: 1, requires: { treasures: 2 } },
  { id: 'photo', minLevel: 14, target: 1 },
  // v1.3 (at the end of the table: the order feeds the seeded draw)
  { id: 'mg_quiz', minLevel: 4, minigame: true, game: 'quiz', target: { base: 6, from7: 7 } }, // N birds named
  { id: 'mg_cozy', minLevel: 6, minigame: true, game: 'cozy', target: 1, param: 'hints' }, // 3 nests, <= params.moves helping hands
];

// Mini-games and tricks (ids shared with src/minigames/ and the bird animation tags).
// toPlay: "On joue {toPlay} ?" ; hard: Challenge mode (name, unlock level -> key mode.<id>), absent
// for the games of v1.3: their three medals are won in Normal. durationSec: usual length of a
// game (the longer, the more seeds: maximum = seeds.max in tuning.js) ; since: version of the game.
export const MINIGAMES = [
  { id: 'berries', name: 'Pluie de baies', toPlay: 'à la Pluie de baies', level: 1, durationSec: 60, hard: { name: 'Averse', level: 11, durationSec: 75 } },
  { id: 'echo', name: 'Chant en écho', toPlay: 'au Chant en écho', level: 3, durationSec: 100, hard: { name: 'Chœur', level: 13, durationSec: 130 } },
  { id: 'hide', name: 'Cache-cache', toPlay: 'à Cache-cache', level: 5, durationSec: 60, hard: { name: 'Grand cache-cache', level: 14, durationSec: 75 } },
  { id: 'pairs', name: 'Jeu des paires', toPlay: 'au Jeu des paires', level: 8, durationSec: 35, hard: { name: 'Grand jeu', level: 15, durationSec: 50 } },
  { id: 'quiz', since: '1.3', name: "L'œil du naturaliste", toPlay: "à L'œil du naturaliste", level: 4, durationSec: 80 },
  { id: 'cozy', since: '1.3', name: 'Nid douillet', toPlay: 'à Nid douillet', level: 6, durationSec: 120 },
  { id: 'voyage', since: '1.3', name: 'Le Grand Voyage', toPlay: 'au Grand Voyage', level: 10, durationSec: 150 },
];

// combo: sequence of bird animation tags played instead of the tag `id` (no own sprite).
// song: the bird sings its song during the combo ; fx: particle keys emitted with the trick.
export const TRICKS = [
  { id: 'dance', name: 'la Danse', label: 'Danse', level: 4 },
  { id: 'bow', name: 'la Révérence', label: 'Révérence', level: 6 },
  { id: 'spin', name: 'la Pirouette', label: 'Pirouette', level: 8 },
  { id: 'concert', name: 'le Petit concert', label: 'Petit concert', level: 13, combo: ['sing', 'sing', 'happy', 'sing', 'bow'], song: true, fx: ['note'] },
  { id: 'wave', name: 'le Salut', label: 'Salut', level: 16 },
  { id: 'finale', name: 'le Grand final', label: 'Grand final', level: 19, combo: ['dance', 'spin', 'happy', 'bow'], fx: ['heart', 'sparkle'] },
];
