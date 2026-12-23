// Wazo — exhaustive list of player actions accepted by act(state, action, now).
// action = { type, ...params }. A refused action returns a 'refused' event
// { type: 'refused', action, reason, ... } and changes nothing (except the time catch-up).
// Common reasons: 'phase' (not allowed in the current phase), 'unknownAction', 'unknown'
// (bad id), 'locked' (+ level), 'notOwned', 'seeds' (+ missing, price).

const PLAY = ['play'];
const CARE = ['tutorial', 'play'];
const ALL = '*';

/**
 * @typedef {(
 *  { type: 'hatch' } |
 *  { type: 'chooseRobe', robe: 'robin'|'tit'|'canary'|'bluedream' } |
 *  { type: 'setName', name: string, pronoun?: 'il'|'elle' } |
 *  { type: 'placeNest' } |
 *  { type: 'finishOnboarding' } |
 *  { type: 'pet', streak?: number } |
 *  { type: 'feed', food: string } |
 *  { type: 'bath' } |
 *  { type: 'whistle' } |
 *  { type: 'featherCatch' } |
 *  { type: 'featherEnd' } |
 *  { type: 'trick', trick: 'dance'|'bow'|'spin'|'concert'|'wave'|'finale' } |
 *  { type: 'cuddle', seconds: number } |
 *  { type: 'sow', seed: string } |
 *  { type: 'water' } |
 *  { type: 'claimNest' } |
 *  { type: 'observe', species: string } |
 *  { type: 'minigameEnd', game: 'berries'|'echo'|'hide'|'pairs'|'quiz'|'cozy'|'voyage', mode?: 'normal'|'hard'|'challenge',
 *    result: { completed: boolean, score?: number, rounds?: number, found?: number, moves?: number } } |
 *  { type: 'claimEvent', id: string } |
 *  { type: 'claimQuestBonus' } |
 *  { type: 'wish' } |
 *  { type: 'replayConcert' } |
 *  { type: 'concertSeen' } |
 *  { type: 'buy', id: string, qty?: number } |
 *  { type: 'setColor', zone: 'body'|'wing'|'belly'|'accent', color: string } |
 *  { type: 'equip', slot?: 'head'|'neck', id: string|null } |
 *  { type: 'setDecor', decor: string } |
 *  { type: 'setPerch', perch: string } |
 *  { type: 'fillFeeder', kind?: 'seed'|'feast' } |
 *  { type: 'displayTreasure', slot: 1|2, id: string|null } |
 *  { type: 'photoTaken' } |
 *  { type: 'rename', name: string } |
 *  { type: 'setSetting', key: 'sfx'|'ambience'|'music'|'vibrate', value: number|boolean } |
 *  { type: 'setPronoun', pronoun: 'il'|'elle' } |
 *  { type: 'partnerVisit' } |
 *  { type: 'namePartner', name: string }
 * )} Action
 */

/**
 * type -> { phases: allowed phases ('*' = always), params, doc }.
 * Main events emitted are listed in `emits` (details in src/game/events.js).
 */
export const ACTIONS = {
  // --- Onboarding (GDD §2) -------------------------------------------------
  hatch: { phases: ['egg'], params: [], emits: ['hatched'], doc: 'The egg hatches (after 3 s of cumulated holding, counted by the scene). Draws the favorite food.' },
  chooseRobe: { phases: ['robe'], params: ['robe'], emits: ['robeChosen'], doc: 'Commit one of the 4 starting robes (live preview is UI only).' },
  setName: { phases: ['name'], params: ['name', 'pronoun?'], emits: ['named', 'refused(invalidName)'], doc: "Name (1-12 letters, spaces, - and ') and pronoun 'il' | 'elle' (default 'il')." },
  placeNest: { phases: ['nest'], params: [], emits: ['nestPlaced'], doc: 'Nest dragged back to the fork of the tree.' },
  finishOnboarding: {
    phases: ['tutorial'],
    params: [],
    emits: ['onboardingDone', 'friendship', 'levelUp', 'seeds', 'item', 'quests'],
    doc: 'End of the first care steps: friendship -> 40 (level 2), 50 seeds + 2 raspberries, day 1, first wishes.',
  },

  // --- Care (GDD §4.2) -----------------------------------------------------
  pet: { phases: CARE, params: ['streak?'], emits: ['pet', 'friendship', 'capReached', 'reconcile'], doc: 'One stroke = 0.6 s of rubbing. streak = strokes in the current rub (melt >= 10, tickle > 20).' },
  feed: { phases: CARE, params: ['food'], emits: ['feed', 'favoriteFood', 'notFavorite', 'refused(full|noFood)'], doc: 'Food dropped on the bird (item id, ex. item.seedmix).' },
  bath: { phases: CARE, params: [], emits: ['bath', 'refused(clean)'], doc: 'Bath button. Refused if cleanliness >= 90 (he dips a foot). Uses a bubble bath in stock (bubbles: true).' },
  whistle: { phases: CARE, params: [], emits: ['whistle'], doc: 'Whistle button: she plays 3 notes, he answers (own song from level 7).' },
  featherCatch: { phases: CARE, params: [], emits: ['featherCatch'], doc: 'Feather held <= 16 px from him for 0.5 s (max 3 per game).' },
  featherEnd: { phases: CARE, params: [], emits: ['featherEnd'], doc: 'End of a feather game (3 catches or 15 s).' },
  trick: { phases: PLAY, params: ['trick'], emits: ['trick'], doc: 'Trick: dance (4), bow (6), spin (8), concert (13, combo), wave (16), finale (19, combo).' },
  cuddle: { phases: PLAY, params: ['seconds'], emits: ['cuddle'], doc: 'Cuddle (lvl 9): seconds held after the 2 s long press; +1 fun/s, max 10.' },
  sow: { phases: PLAY, params: ['seed'], emits: ['sown', 'refused(locked|noSeeds|unknown)'], doc: 'Planter (lvl 9): sow a seed packet (seed.sunflower|teasel|holly|elder); replaces the current plant, no refund.' },
  water: { phases: PLAY, params: [], emits: ['watered', 'bloom', 'refused(watered|empty|locked)'], doc: 'Planter: water once per game day (+1 stage, +2 during the weekly garden challenge), +2 fun.' },

  // --- Progression ---------------------------------------------------------
  claimNest: { phases: PLAY, params: [], emits: ['nestFind', 'seeds', 'item'], doc: "Take today's find in the nest." },
  observe: { phases: CARE, params: ['species'], emits: ['observed', 'newSpecies', 'stamp', 'carnetMilestone'], doc: 'Finger held 1.2 s on a visitor (visitor id).' },
  minigameEnd: {
    phases: PLAY,
    params: ['game', 'mode?', 'result'],
    emits: ['minigameResult', 'medal', 'medalsAllGold'],
    doc: "End of a mini-game; mode 'normal' (default) | 'hard' ('challenge' accepted, needs mode.<game>); result = { completed, score, rounds, found, moves } (abandon: completed false).",
  },
  claimEvent: { phases: PLAY, params: ['id'], emits: ['eventClaimed'], doc: 'Gift of an active dated event (id from getActiveEvents), once per occurrence.' },
  claimQuestBonus: { phases: PLAY, params: [], emits: ['questBonus'], doc: 'Bonus of the 3 wishes (20 seeds + 1 treat). Auto-granted at the next day if forgotten.' },
  wish: { phases: PLAY, params: [], emits: ['wish', 'refused(cap)'], doc: 'Shooting star touched during the Perseids (+5 seeds, max 10 per night).' },
  replayConcert: { phases: PLAY, params: [], emits: ['concert', 'refused(notReady)'], doc: 'Carnet -> Souvenirs: replay the Grand Concert scene (no reward), once day 90 was reached.' },
  concertSeen: { phases: PLAY, params: [], emits: ['flagSet'], doc: 'The UI finished the first Grand Concert scene (flags.concertSeen = true).' },

  // --- Shop / style / walk ---------------------------------------------------
  buy: {
    phases: PLAY,
    params: ['id', 'qty?'],
    emits: ['bought', 'item', 'birdhouse', 'refused(locked|seeds|owned|unavailable|notForSale|requires)'],
    doc: 'Buy an item (qty 1-99 only for foods and supplies).',
  },
  setColor: { phases: PLAY, params: ['zone', 'color'], emits: ['colorChanged'], doc: 'Color workshop (lvl 2): owned swatch on a zone, free.' },
  equip: { phases: PLAY, params: ['slot?', 'id'], emits: ['equipped'], doc: 'Wear an owned accessory (slot from the item), or id null + slot to remove.' },
  setDecor: { phases: PLAY, params: ['decor'], emits: ['decorChanged'], doc: 'Walk to an owned decor.' },
  setPerch: { phases: PLAY, params: ['perch'], emits: ['perchChanged'], doc: 'Choose an owned perch (global).' },
  fillFeeder: {
    phases: PLAY,
    params: ['kind?'],
    emits: ['feederFilled', 'refused(feederFull|seeds|locked|noFeast)'],
    doc: "Fill the feeder: kind 'seed' (default: 20 seeds, 30 min, chance 0.6; refused while full) | 'feast' (1 item.feast, lvl 7, 30 min, rare species x2; replaces a current fill).",
  },
  displayTreasure: { phases: PLAY, params: ['slot', 'id'], emits: ['displayChanged', 'refused(locked|notOwned|unknown)'], doc: 'Show an owned treasure by the nest: slot 1 (lvl 11) or 2 (lvl 17); id null = put it back.' },
  photoTaken: { phases: PLAY, params: [], emits: ['photo'], doc: 'Photo mode (lvl 14): a picture was saved or shared (counts for the wish photo).' },

  // --- Options -------------------------------------------------------------
  rename: { phases: CARE, params: ['name'], emits: ['renamed'], doc: 'Rename the bird (same rules as setName). Voice follows the name.' },
  setSetting: { phases: ALL, params: ['key', 'value'], emits: ['settingChanged'], doc: 'sfx / ambience / music (0-1), vibrate (boolean).' },
  setPronoun: { phases: CARE, params: ['pronoun'], emits: ['pronounChanged'], doc: "'il' | 'elle'." },

  // --- Partner (v1.3, docs/V1.3.md §4) ----------------------------------------
  partnerVisit: { phases: PLAY, params: [], emits: ['partnerVisit', 'refused(notReady)'], doc: 'The scene starts the visit of the day (level 20, one per game day): stage 1, 2, then 3 = it stays.' },
  namePartner: { phases: PLAY, params: ['name'], emits: ['partnerNamed', 'refused(invalidName|sameName|notReady)'], doc: 'Name (or rename) the partner once it has settled.' },
};

/** Action type names. */
export const ACTION_TYPES = Object.freeze(Object.keys(ACTIONS));
