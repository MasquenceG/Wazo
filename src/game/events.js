// Wazo — exhaustive list of events returned by act / tick / loadGame.
// event = { type, ...data }: scenes and UI turn them into animations, sounds, popups.
// Wrapper events ('levelUp', 'daysTogether', 'nestFind', 'reunion', 'questDone',
// 'eventClaimed', 'carnetMilestone', 'letter', 'weeklyDone', 'medal', 'bloom'...) carry the
// RESOLVED `rewards` for popups (see src/game/rewards.js); 'seeds' and 'item' are low-level
// feedback (counter "+N", "tic" sound, "new" badge on a bottom button) emitted for every gain.
// Texts: fields named `text` / `title` / `labels` are already resolved French strings;
// other displays use t(key, vars, state).
//
// Resolved reward: { kind: 'seeds', amount } | { kind: 'food'|'supply', id, qty }
//   | { kind: 'color'|'acc'|'perch'|'decor'|'special'|'treasure', id, duplicate, seeds? }
//   | { kind: 'feeder', id, duplicate } | { kind: 'friendship', amount }
//   | { kind: 'letter', letterKind, title, text, signature, ... } | { kind: 'title', id }

/** type -> { fields, doc } */
export const EVENTS = {
  // --- Time / session --------------------------------------------------------
  welcome: { fields: ['awayMs', 'period', 'reunion', 'hello', 'text', 'secretHello'], doc: 'loadGame only (phase play): opening banner ("Bonjour ! Pendant ton absence..."). secretHello: hello replaced by the secret date greeting (first opening of that day).' },
  v11Intro: { fields: ['title', 'text', 'rewards'], doc: 'First load of a v1.0 save: popup "Du nouveau !" (before the level popups); rewards = unique objects of the days milestones caught up.' },
  v13Intro: { fields: ['title', 'text', 'lines'], doc: 'First load of a v1.2 save: popup "Du nouveau !" (lines: new games already unlocked, new birds, new decors).' },
  reunion: { fields: ['awayMs', 'rewards', 'text', 'partyAfterSec'], doc: 'Absence >= 48 h: he starts sulking, party at the first pet or after partyAfterSec; 30 seeds + 1 treasure already granted.' },
  clockBack: { fields: ['byMs'], doc: 'The clock went back: no decay, lastTick reset to now.' },
  newDay: { fields: ['dayKey', 'prevDayKey', 'daysTogether'], doc: 'New game day (4 h rollover): caps reset, nest refilled.' },
  quests: { fields: ['quests'], doc: "Today's wishes were drawn (each with its resolved `text`)." },
  daysTogether: { fields: ['count', 'concert', 'rewards'], doc: 'Days-together milestone reached (2, 3, 5, 7, 10, 14, 19, 24, 30, 34, 40, 46, 53, 60, 67, 75, 83, 90, 100, every 10 after 100, 365). concert: day 90, a concert event follows.' },
  concert: { fields: ['cast', 'replay', 'text', 'arrivalGapSec'], doc: 'Grand Concert scene (day 90, before the letter and gifts of the source days90; or replayConcert): cast = up to 4 visitor ids.' },
  flagSet: { fields: ['flag'], doc: 'A UI acknowledgement flag was set (concertSeen).' },
  moodChanged: { fields: ['from', 'to'], doc: "Mood category changed: 'radiant' | 'content' | 'grumpy' | 'sulky'." },
  feederEmpty: { fields: [], doc: 'The feeder timer ran out.' },
  eventStart: {
    fields: ['id', 'eventId', 'name', 'title', 'text', 'occurrence', 'vars', 'fx', 'signature', 'shop', 'guarantee', 'gift', 'hasGift', 'claimed', 'claimable'],
    doc: 'First opening during a dated event occurrence: popup (+ gift button if claimable). The secret letter always comes last; signature "— {name}" if signed.',
  },

  // --- Friendship ------------------------------------------------------------
  friendship: { fields: ['amount', 'source', 'total', 'level'], doc: 'Friendship points gained (hearts).' },
  capReached: { fields: ['source', 'cap'], doc: 'Daily friendship cap of a source already reached: the action still works, no points.' },
  levelUp: { fields: ['level', 'unlocks', 'labels', 'rewards', 'shopNew', 'shopNewText'], doc: 'New friendship level: popup (heart + level + what is unlocked) and jingle; shopNew -> line "Nouveautés en boutique". From level 11 a letter event follows.' },
  molt: { fields: ['fluffFlew', 'souvenir'], doc: 'Level 3 first molt: shake twice, the fluff flies away as a particle if it was worn.' },
  certificate: { fields: ['at', 'hatchedAt'], doc: 'Level 10 "Ami pour la vie": friendship certificate page.' },
  letter: {
    fields: ['letterKind', 'index', 'level', 'key', 'at', 'title', 'text', 'signature', 'source', 'rewards'],
    doc: "A letter from the bird: letterKind 'level' (levels 11-20), 'friendship' (every 500 points after level 20), 'days90', 'days365', 'secret'.",
  },

  // --- Rewards (low level) ---------------------------------------------------
  seeds: { fields: ['amount', 'reason', 'total'], doc: 'Seeds gained.' },
  item: { fields: ['kind', 'id', 'qty', 'source', 'duplicate', 'seeds'], doc: 'Object gained (kind food|supply|color|acc|decor|perch|special|treasure|feeder); duplicate -> converted into seeds.' },
  title: { fields: ['id', 'label'], doc: 'Title earned (ornithologist, inseparable, ace, greenthumb, magpie).' },
  collectionComplete: { fields: ['shelf', 'rewards', 'text'], doc: 'A treasure shelf is complete: shelf 1 -> swatch Nacre ; shelf 2 -> 150 seeds + title magpie.' },

  // --- Care ------------------------------------------------------------------
  reconcile: { fields: ['text'], doc: 'First interaction while Sulky: mini-reconciliation (happy + hearts).' },
  pet: { fields: ['streak', 'melt', 'tickle', 'fun', 'friendship'], doc: 'A stroke: pet anim + hearts; melt (>= 10 in a row) = pet loop + trill; tickle (> 20) = sneeze hop.' },
  feed: { fields: ['food', 'favorite', 'satiety', 'fun', 'friendship', 'left', 'cake'], doc: 'He eats (eat anim, crumbs). favorite -> happy + notes.' },
  favoriteFood: { fields: ['food', 'discovered', 'text'], doc: 'Favorite food given; discovered = first time (noted in the book).' },
  notFavorite: { fields: ['food', 'text'], doc: 'First other treat before the favorite is found: "Il aime bien... mais il rêve d\'autre chose."' },
  bath: { fields: ['clean', 'friendship', 'bubbles', 'fun', 'bubblesLeft', 'text'], doc: 'Bath: bowl appears, bathe 4 s, then shake. bubbles: a bubble bath was used (fx.bubble, +10 fun).' },
  whistle: { fields: ['ownSong', 'song', 'fun', 'friendship'], doc: 'He answers (sing); ownSong (lvl 7+) -> song = his 8 notes [{degree, hz, ms}].' },
  featherCatch: { fields: ['catches', 'fun', 'done'], doc: 'Feather caught (happy); done = 3 catches reached.' },
  featherEnd: { fields: ['catches', 'friendship', 'text'], doc: 'End of a feather game.' },
  trick: { fields: ['trick', 'anim', 'combo', 'song', 'fx', 'fun'], doc: 'Trick played: anim tag (dance | bow | spin | wave); combo tricks (concert, finale): combo = tags played in turn (anim = the first), song = his notes (concert), fx = particles.' },
  cuddle: { fields: ['seconds', 'fun', 'text'], doc: 'Cuddle ended (pet loop + zzz while held).' },
  sown: { fields: ['plant', 'seed', 'name', 'replaced', 'left'], doc: 'A seed packet was sown in the planter (stage 0); replaced = previous plant id or null.' },
  watered: { fields: ['plant', 'stage', 'prevStage', 'fun'], doc: 'Planter watered (fx.drop): stage 0 seeded, 1 sprout, 2 bud, 3 in bloom.' },
  bloom: { fields: ['plant', 'name', 'first', 'complete', 'text', 'completeText', 'rewards'], doc: 'The plant is in bloom; first = new herbarium page (30 seeds); complete = 4 pages (100 seeds + title greenthumb).' },

  // --- Progression -----------------------------------------------------------
  nestFind: { fields: ['kind', 'amount', 'id', 'duplicate', 'seeds', 'rewards'], doc: "Today's find: kind seeds (amount) | treasure (id) | food (id)." },
  questProgress: { fields: ['index', 'quest'], doc: 'A wish progressed (quest = { id, params, target, progress, done, text }).' },
  questDone: { fields: ['index', 'quest', 'rewards'], doc: 'A wish is done: 10 seeds + 10 friendship.' },
  allQuestsDone: { fields: ['bonus', 'text'], doc: 'The 3 wishes are done: bonus claimable (claimQuestBonus), yawn + "Merci pour aujourd\'hui !".' },
  questBonus: { fields: ['rewards', 'auto'], doc: 'Bonus of the 3 wishes granted (auto = at the next day change).' },
  minigameResult: {
    fields: [
      'game', 'mode', 'completed', 'score', 'rounds', 'found', 'moves', 'seeds', 'baseSeeds', 'bonusSeeds', 'reduced', 'tiredText',
      'friendship', 'fun', 'satiety', 'recordKey', 'record', 'newRecord', 'medals', 'fullGames', 'fullGamesLeft',
    ],
    doc: "Result screen data. mode 'normal' | 'hard'; recordKey = key of state.records ('berriesHard'...); pairs record = fewest moves. reduced = after the full games of the day (25 %). medals = tiers won by this game. Abandon: completed false, no gain.",
  },
  medal: { fields: ['game', 'tier', 'text', 'rewards'], doc: "Mini-game medal won ('bronze' 20 seeds | 'silver' 40 | 'gold' 80 + treasure); one event per tier (a direct gold also gives bronze and silver)." },
  medalsAllGold: { fields: ['text', 'rewards'], doc: 'The 4 gold medals: 150 seeds + title ace.' },
  observed: { fields: ['species', 'count', 'kind', 'seeds', 'carnetCount'], doc: "A visitor was observed; kind 'new' | 'stamp' (3rd) | 'again'." },
  newSpecies: { fields: ['species', 'name', 'secret', 'seeds', 'carnetCount'], doc: 'First observation: book page + "Nouvelle espèce !" banner.' },
  stamp: { fields: ['species', 'name', 'seeds'], doc: '3rd observation: feather stamp.' },
  carnetMilestone: { fields: ['id', 'count', 'rewards'], doc: "Book milestone: 'species5' | 'species10' | 'species15' | 'species20' | 'species25' | 'daySpecies'." },
  eventClaimed: { fields: ['id', 'eventId', 'occurrence', 'rewards'], doc: 'Gift of a dated event received.' },
  wish: { fields: ['seeds', 'wishes', 'left'], doc: 'Perseids wish: +5 seeds.' },
  weeklyStart: {
    fields: ['unlocked', 'active', 'theme', 'name', 'effectText', 'goalText', 'effect', 'progress', 'target', 'done', 'period', 'daysLeft', 'daysLeftText', 'themes', 'text'],
    doc: 'A new weekly challenge period opens: popup "Défi de la semaine : {thème} !" + effect + goal (badge on the wishes icon).',
  },
  weeklyProgress: { fields: ['theme', 'progress', 'target'], doc: 'The weekly challenge counter moved.' },
  weeklyDone: { fields: ['theme', 'first', 'name', 'text', 'rewards'], doc: 'Weekly challenge won: first time = unique object + 30 seeds ; then 50 seeds + 1 treasure. The effect lasts until the end of the period.' },
  weeklyEnded: { fields: ['theme', 'progress', 'target', 'text'], doc: 'The previous period ended without success: soft banner "La semaine est finie ! Pas grave : ce défi reviendra."' },

  // --- Shop / style ----------------------------------------------------------
  bought: { fields: ['kind', 'id', 'name', 'qty', 'price', 'seeds', 'discount'], doc: 'Purchase done (seeds = balance after).' },
  birdhouse: { fields: ['step', 'done', 'text'], doc: 'A birdhouse step was bought (popup; prop.birdhouse tag planks | roof | done).' },
  colorChanged: { fields: ['zone', 'color', 'prev', 'palette', 'ramps'], doc: 'Swatch applied to a zone (ramps for getRecolored).' },
  equipped: { fields: ['slot', 'id', 'prev', 'equip'], doc: 'Accessory worn (id null = removed).' },
  decorChanged: { fields: ['decor', 'prev', 'ambience'], doc: 'Walked to another decor.' },
  perchChanged: { fields: ['perch', 'prev'], doc: 'Perch changed.' },
  feederFilled: { fields: ['kind', 'until', 'price', 'seeds', 'feasts', 'text'], doc: "Feeder filled until `until` (ms); kind 'seed' | 'feast'." },
  displayChanged: { fields: ['slot', 'id', 'prev', 'display'], doc: 'Treasure shown by the nest (id null = put back); display = [slot1, slot2].' },
  photo: { fields: [], doc: 'A photo was taken (photo mode).' },

  // --- Onboarding / options -------------------------------------------------
  hatched: { fields: ['at'], doc: 'Egg hatched (egg:hatch, blink, piou).' },
  robeChosen: { fields: ['robe', 'palette', 'ramps'], doc: 'Starting robe committed.' },
  named: { fields: ['name', 'pronoun', 'voice', 'text'], doc: 'Name validated: "Piou ? ... {name} !" 3-note jingle with his voice.' },
  nestPlaced: { fields: ['decor'], doc: 'Nest back in the tree.' },
  onboardingDone: { fields: ['rewards', 'text'], doc: '"{name} te fait confiance !": rain of hearts; 50 seeds + 2 raspberries.' },
  renamed: { fields: ['name', 'prev', 'voice'], doc: 'Bird renamed (new voice).' },
  pronounChanged: { fields: ['pronoun', 'prev'], doc: "Pronoun changed ('il' | 'elle')." },
  settingChanged: { fields: ['key', 'value', 'settings'], doc: 'Option changed.' },

  // --- Partner (v1.3) ----------------------------------------------------------
  partnerVisit: { fields: ['stage', 'settled', 'text'], doc: 'The partner visits (stage 1, 2) or settles (stage 3, settled: naming popup after the scene).' },
  partnerNamed: { fields: ['name', 'prev', 'first', 'text'], doc: 'The partner was named or renamed.' },

  // --- Refusals --------------------------------------------------------------
  refused: {
    fields: ['action', 'reason', 'level', 'missing', 'price', 'id', 'food', 'detail', 'text', 'phase', 'until', 'key', 'requires'],
    doc:
      "Action refused, state unchanged. reason: 'phase' | 'unknownAction' | 'unknown' | 'locked' (level) | 'notOwned' | 'seeds' (missing, price) | " +
      "'full' (satiety >= 95: food given back) | 'clean' (cleanliness >= 90: dips a foot) | 'noFood' | 'featherMax' | 'invalidName' (detail) | " +
      "'nestEmpty' | 'notActive' | 'noGift' | 'claimed' | 'notReady' | 'cap' | 'owned' | 'unavailable' | 'notForSale' | 'feederFull' | 'invalid' | " +
      "'requires' (previous birdhouse step) | 'noFeast' | 'noSeeds' | 'sameName' | 'watered' (already today) | 'empty' (no plant).",
  },
};

/** Event type names. */
export const EVENT_TYPES = Object.freeze(Object.keys(EVENTS));
