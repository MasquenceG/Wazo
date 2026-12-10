// Wazo — exhaustive list of events returned by act / tick / loadGame.
// event = { type, ...data }: scenes and UI turn them into animations, sounds, popups.
// Wrapper events ('levelUp', 'daysTogether', 'nestFind', 'reunion', 'questDone',
// 'eventClaimed', 'carnetMilestone', 'letter'...) carry the RESOLVED `rewards` for popups
// (see src/game/rewards.js); 'seeds' and 'item' are low-level feedback (counter "+N",
// "tic" sound, "new" badge on a bottom button) emitted for every gain.
// Texts: fields named `text` / `title` / `labels` are already resolved French strings;
// other displays use t(key, vars, state).
//
// Resolved reward: { kind: 'seeds', amount } | { kind: 'food', id, qty }
//   | { kind: 'color'|'acc'|'perch'|'decor'|'treasure', id, duplicate, seeds? }
//   | { kind: 'feeder', id, duplicate } | { kind: 'friendship', amount }
//   | { kind: 'letter', letterKind, title, text, ... } | { kind: 'title', id }

/** type -> { fields, doc } */
export const EVENTS = {
  // --- Time / session --------------------------------------------------------
  welcome: { fields: ['awayMs', 'period', 'reunion', 'hello', 'text'], doc: 'loadGame only (phase play): opening banner ("Bonjour ! Pendant ton absence...").' },
  reunion: { fields: ['awayMs', 'rewards', 'text', 'partyAfterSec'], doc: 'Absence >= 48 h: he starts sulking, party at the first pet or after partyAfterSec; 30 seeds + 1 treasure already granted.' },
  clockBack: { fields: ['byMs'], doc: 'The clock went back: no decay, lastTick reset to now.' },
  newDay: { fields: ['dayKey', 'prevDayKey', 'daysTogether'], doc: 'New game day (4 h rollover): caps reset, nest refilled.' },
  quests: { fields: ['quests'], doc: "Today's wishes were drawn (each with its resolved `text`)." },
  daysTogether: { fields: ['count', 'rewards'], doc: 'Days-together milestone reached (2, 3, 5, 7, 10, 14, 21, 30, every 10 after 30, 100, 365).' },
  moodChanged: { fields: ['from', 'to'], doc: "Mood category changed: 'radiant' | 'content' | 'grumpy' | 'sulky'." },
  feederEmpty: { fields: [], doc: 'The feeder timer ran out.' },
  eventStart: {
    fields: ['id', 'eventId', 'name', 'title', 'text', 'occurrence', 'vars', 'fx', 'shop', 'guarantee', 'gift', 'hasGift', 'claimed', 'claimable'],
    doc: 'First opening during a dated event occurrence: popup (+ gift button if claimable).',
  },

  // --- Friendship ------------------------------------------------------------
  friendship: { fields: ['amount', 'source', 'total', 'level'], doc: 'Friendship points gained (hearts).' },
  capReached: { fields: ['source', 'cap'], doc: 'Daily friendship cap of a source already reached: the action still works, no points.' },
  levelUp: { fields: ['level', 'unlocks', 'labels', 'rewards'], doc: 'New friendship level: popup (heart + level + what is unlocked) and jingle.' },
  molt: { fields: ['fluffFlew', 'souvenir'], doc: 'Level 3 first molt: shake twice, the fluff flies away as a particle if it was worn.' },
  certificate: { fields: ['at', 'hatchedAt'], doc: 'Level 10 "Ami pour la vie": friendship certificate page.' },
  letter: { fields: ['letterKind', 'index', 'key', 'at', 'title', 'text', 'signature', 'source', 'rewards'], doc: 'A letter from the bird (every 250 points after level 10, 365 days, secret date).' },

  // --- Rewards (low level) ---------------------------------------------------
  seeds: { fields: ['amount', 'reason', 'total'], doc: 'Seeds gained.' },
  item: { fields: ['kind', 'id', 'qty', 'source', 'duplicate', 'seeds'], doc: 'Object gained (kind food|color|acc|decor|perch|treasure|feeder); duplicate -> converted into seeds.' },
  title: { fields: ['id', 'label'], doc: 'Title earned (ornithologist).' },
  collectionComplete: { fields: ['rewards'], doc: 'All 12 treasures: swatch Nacre.' },

  // --- Care ------------------------------------------------------------------
  reconcile: { fields: ['text'], doc: 'First interaction while Sulky: mini-reconciliation (happy + hearts).' },
  pet: { fields: ['streak', 'melt', 'tickle', 'fun', 'friendship'], doc: 'A stroke: pet anim + hearts; melt (>= 10 in a row) = pet loop + trill; tickle (> 20) = sneeze hop.' },
  feed: { fields: ['food', 'favorite', 'satiety', 'fun', 'friendship', 'left', 'cake'], doc: 'He eats (eat anim, crumbs). favorite -> happy + notes.' },
  favoriteFood: { fields: ['food', 'discovered', 'text'], doc: 'Favorite food given; discovered = first time (noted in the book).' },
  notFavorite: { fields: ['food', 'text'], doc: 'First other treat before the favorite is found: "Il aime bien... mais il rêve d\'autre chose."' },
  bath: { fields: ['clean', 'friendship'], doc: 'Bath: bowl appears, bathe 4 s, then shake.' },
  whistle: { fields: ['ownSong', 'song', 'fun', 'friendship'], doc: 'He answers (sing); ownSong (lvl 7+) -> song = his 8 notes [{degree, hz, ms}].' },
  featherCatch: { fields: ['catches', 'fun', 'done'], doc: 'Feather caught (happy); done = 3 catches reached.' },
  featherEnd: { fields: ['catches', 'friendship', 'text'], doc: 'End of a feather game.' },
  trick: { fields: ['trick', 'anim', 'fun'], doc: 'Trick played (anim tag dance | bow | spin).' },
  cuddle: { fields: ['seconds', 'fun', 'text'], doc: 'Cuddle ended (pet loop + zzz while held).' },

  // --- Progression -----------------------------------------------------------
  nestFind: { fields: ['kind', 'amount', 'id', 'duplicate', 'seeds', 'rewards'], doc: "Today's find: kind seeds (amount) | treasure (id) | food (id)." },
  questProgress: { fields: ['index', 'quest'], doc: 'A wish progressed (quest = { id, params, target, progress, done, text }).' },
  questDone: { fields: ['index', 'quest', 'rewards'], doc: 'A wish is done: 10 seeds + 10 friendship.' },
  allQuestsDone: { fields: ['bonus', 'text'], doc: 'The 3 wishes are done: bonus claimable (claimQuestBonus), yawn + "Merci pour aujourd\'hui !".' },
  questBonus: { fields: ['rewards', 'auto'], doc: 'Bonus of the 3 wishes granted (auto = at the next day change).' },
  minigameResult: {
    fields: ['game', 'completed', 'score', 'rounds', 'found', 'seeds', 'baseSeeds', 'reduced', 'tiredText', 'friendship', 'fun', 'satiety', 'record', 'newRecord', 'fullGames', 'fullGamesLeft'],
    doc: 'Result screen data. reduced = after the 4 full games of the day (25 %), tiredText set. Abandon: completed false, no gain.',
  },
  observed: { fields: ['species', 'count', 'kind', 'seeds', 'carnetCount'], doc: "A visitor was observed; kind 'new' | 'stamp' (3rd) | 'again'." },
  newSpecies: { fields: ['species', 'name', 'secret', 'seeds', 'carnetCount'], doc: 'First observation: book page + "Nouvelle espèce !" banner.' },
  stamp: { fields: ['species', 'name', 'seeds'], doc: '3rd observation: feather stamp.' },
  carnetMilestone: { fields: ['id', 'count', 'rewards'], doc: "Book milestone: 'species5' | 'species10' | 'daySpecies'." },
  eventClaimed: { fields: ['id', 'eventId', 'occurrence', 'rewards'], doc: 'Gift of a dated event received.' },
  wish: { fields: ['seeds', 'wishes', 'left'], doc: 'Perseids wish: +5 seeds.' },

  // --- Shop / style ----------------------------------------------------------
  bought: { fields: ['kind', 'id', 'name', 'qty', 'price', 'seeds'], doc: 'Purchase done (seeds = balance after).' },
  colorChanged: { fields: ['zone', 'color', 'prev', 'palette', 'ramps'], doc: 'Swatch applied to a zone (ramps for getRecolored).' },
  equipped: { fields: ['slot', 'id', 'prev', 'equip'], doc: 'Accessory worn (id null = removed).' },
  decorChanged: { fields: ['decor', 'prev', 'ambience'], doc: 'Walked to another decor.' },
  perchChanged: { fields: ['perch', 'prev'], doc: 'Perch changed.' },
  feederFilled: { fields: ['until', 'price', 'seeds'], doc: 'Feeder filled until `until` (ms).' },

  // --- Onboarding / options -------------------------------------------------
  hatched: { fields: ['at'], doc: 'Egg hatched (egg:hatch, blink, piou).' },
  robeChosen: { fields: ['robe', 'palette', 'ramps'], doc: 'Starting robe committed.' },
  named: { fields: ['name', 'pronoun', 'voice', 'text'], doc: 'Name validated: "Piou ? ... {name} !" 3-note jingle with his voice.' },
  nestPlaced: { fields: ['decor'], doc: 'Nest back in the tree.' },
  onboardingDone: { fields: ['rewards', 'text'], doc: '"{name} te fait confiance !": rain of hearts; 50 seeds + 2 raspberries.' },
  renamed: { fields: ['name', 'prev', 'voice'], doc: 'Bird renamed (new voice).' },
  pronounChanged: { fields: ['pronoun', 'prev'], doc: "Pronoun changed ('il' | 'elle')." },
  settingChanged: { fields: ['key', 'value', 'settings'], doc: 'Option changed.' },

  // --- Refusals --------------------------------------------------------------
  refused: {
    fields: ['action', 'reason', 'level', 'missing', 'price', 'id', 'food', 'detail', 'text', 'phase', 'until', 'key'],
    doc:
      "Action refused, state unchanged. reason: 'phase' | 'unknownAction' | 'unknown' | 'locked' (level) | 'notOwned' | 'seeds' (missing, price) | " +
      "'full' (satiety >= 95: food given back) | 'clean' (cleanliness >= 90: dips a foot) | 'noFood' | 'featherMax' | 'invalidName' (detail) | " +
      "'nestEmpty' | 'notActive' | 'noGift' | 'claimed' | 'notReady' | 'cap' | 'owned' | 'unavailable' | 'notForSale' | 'feederFull' | 'invalid'.",
  },
};

/** Event type names. */
export const EVENT_TYPES = Object.freeze(Object.keys(EVENTS));
