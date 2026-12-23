// Wazo — tuning table (GDD §8). Data only: every number of the game lives here.
// Formulas from the GDD are stored as parameters; the pure helpers that apply them
// live in src/game/minigame-rules.js (shared with the mini-games).

export const TUNING = {
  time: {
    dayRolloverHour: 4, // game day = local date of the wall clock minus 4 h
    periods: { dawn: 7, day: 9, dusk: 19, night: 22 }, // start hours (local)
    tint: {
      dawn: { color: '#ffc8a0', alpha: 0.15 },
      day: null,
      dusk: { color: '#ff9060', alpha: 0.18 },
      night: { color: '#102040', alpha: 0.45 },
    },
    sleepIdleSec: 60,
    // Meteorological seasons (v1.2, GDD §4.9): start month of each season (northern hemisphere)
    seasons: { spring: 3, summer: 6, autumn: 9, winter: 12 },
    fireflyHours: { from: 19, to: 23 }, // local hours [from, to) while p.fireflies > 0
    particleEverySec: { petalShower: 0.5 }, // petalShower: event fx 'petalShower' (petals / leaves: `season` below)
  },

  // Real seasons (v1.2, GDD §4.9): what reads the nature parameters of src/game/seasons.js.
  // Visual only: no game rule reads them.
  season: {
    particles: {
      petals: { min: 0.15, everySec: [2.6, 1.8] }, // blossom >= 0.15: one petal every 2.6 - 1.8 * blossom s
      leaves: { min: 0.1, everySec: [3, 1.6] }, // leafDrop >= 0.1: one leaf every 3 - 1.6 * leafDrop s
      fireflyMax: 7, // at most round(7 * fireflies), in the evening
    },
    snowCap: [0.15, 0.45, 0.75], // prop snow cap level 1 / 2 / 3 from these snow values
    breath: { cold: 0.5, hours: [7, 11], allDayCold: 0.85, allDayHours: [7, 22], everySec: [4, 7] },
    puff: { cold: 0.6 }, // autonomous action `puff` (outdoors; weight: bird.idleWeights.puff)
    steam: { cold: 0.5, everyMs: 350 }, // the bath bowl steams
    windowWarm: { cold: 0.4, alpha: 0.06 }, // Rebord: warm veil alpha 0.06 * cold from cold 0.4
    prologueSnow: 0.3, // onboarding: « Un œuf est tombé dans la neige » from this snow value
  },

  needs: {
    keys: ['satiety', 'clean', 'fun'],
    start: { satiety: 50, clean: 80, fun: 70 },
    decayPerHour: { satiety: 3, clean: 2, fun: 3.5 },
    nightFactor: 0.25,
    floor: 20,
    max: 100,
    offlineStepMin: 10,
    offlineMaxDays: 14,
    tickSec: 10,
    bubbleBelow: 40,
    bubbleEverySec: 25,
    bubbleEverySecGrumpy: 15,
    bubbleDurationSec: 4,
  },

  mood: {
    thresholds: { radiant: 75, content: 50, grumpy: 30 },
    radiantFriendshipMult: 1.2,
    radiantTrickChancePerMin: 0.1,
  },

  reunion: {
    minAbsenceH: 48,
    gift: [{ kind: 'seeds', amount: 30 }, { kind: 'treasure' }],
    partyAfterSec: 10, // UI: sulk until first pet or this delay
  },

  input: { tapMaxMs: 250, tapMaxPx: 6, rubMinPx: 12, rubSecPerPet: 0.6, longPressMs: 300 },

  pet: { fun: 2, meltAt: 10, tickleAt: 20 },
  bath: { clean: 60, refuseAbove: 90, batheSec: 4 },
  food: { refuseAbove: 95, dropRadiusPx: 20 },
  whistle: { fun: 3, notes: 3 },
  feather: { funPerCatch: 4, catchRadiusPx: 16, catchHoldSec: 0.5, maxCatches: 3, maxSec: 15 },
  trick: { fun: 3 },
  cuddle: { holdSec: 2, funPerSec: 1, maxFun: 10 },

  bird: {
    callBackSec: 20,
    idleActionSec: { min: 4, max: 8 },
    idleWeights: { blink: 35, flip: 20, preen: 20, hop: 15, sing: 10, puff: 12 }, // puff (v1.2): only outdoors when cold
    feet: { x: 24, y: 46 }, // feet point inside the 48x48 frame
  },

  friendship: {
    // cumulated, level 1..20 (v1.1): at ~100 friendship/day, level 10 around day 21, level 20 around day 87
    levels: [0, 40, 150, 270, 450, 650, 950, 1250, 1650, 2050, 2550, 3050, 3650, 4250, 4950, 5650, 6350, 7050, 7850, 8650],
    levelsV1: [0, 40, 120, 240, 400, 600, 850, 1150, 1500, 1900], // v1.0 thresholds, for the save migration only
    letterEvery: 500, // friendship letters after the last level (20)
    letterGift: [{ kind: 'seeds', amount: 40 }, { kind: 'treasure' }],
    gain: { visit: 5, pet: 1, meal: 3, bath: 8, whistle: 2, feather: 3, minigame: 5, quest: 10 },
    dailyCap: { visit: 1, pet: 15, meal: 3, bath: 1, whistle: 5, feather: 2, minigame: 4, quest: 3 },
    favoriteFoodMult: 2,
    radiantSources: ['pet', 'meal', 'bath', 'whistle', 'feather'],
  },

  onboarding: { hatchHoldSec: 3, friendshipAtEnd: 40, petsNeeded: 5, firstVisitorWithinSec: 30 },

  start: {
    seeds: 50,
    foods: { 'item.raspberry': 2 },
    decor: 'bg.orchard',
    perch: 'perch.branch',
    robe: 'robin',
    accessories: ['acc.head.fluff'],
    equip: { head: 'acc.head.fluff', neck: null },
  },

  minigame: {
    ids: ['berries', 'echo', 'hide', 'pairs', 'quiz', 'cozy', 'voyage'],
    fullRewardsPerDay: 4, // 5 during the weekly challenge 'games'
    reducedMult: 0.25,
    reducedMin: 1,
    reward: { fun: 25, satiety: -5, friendship: 5 },
    backgroundDarken: 0.25,
  },

  berries: {
    durationSec: 60,
    fallSpeed: { from: 50, to: 110, jitter: 0.1 }, // px/s, 50 + 60*t/60, +-10 %
    spawnInterval: { from: 0.9, to: 0.45 }, // s, 0.9 - 0.45*t/60
    weights: { raspberry: 42, blueberry: 28, goldseed: 5, leaf: 10, pinecone: 15 },
    points: { fruit: 1, goldseed: 5, streakEvery: 10, streakBonus: 5 },
    stunSec: 1.0,
    followLerp: 12,
    maxSpeed: 240,
    birdFeetY: 290,
    catchBox: { w: 20, h: 12 },
    spawnY: -12,
    spawnX: { min: 12, max: 168 },
    seeds: { divisor: 6, max: 20 }, // min(20, floor(score / 6)) ; v1.3: the longer the game, the more seeds
  },

  // Challenge mode "Averse" (level 11): overrides of `berries`.
  berriesHard: {
    durationSec: 75,
    fallSpeed: { from: 60, to: 140, jitter: 0.1 },
    spawnInterval: { from: 0.8, to: 0.35 },
    weights: { raspberry: 36, blueberry: 26, cherry: 6, goldseed: 4, leaf: 10, pinecone: 18 },
    points: { fruit: 1, cherry: 3, goldseed: 5, streakEvery: 10, streakBonus: 5 }, // the cherry counts as a fruit for the streak
    stunSec: 1.0,
    seeds: { divisor: 7, max: 28 },
  },

  echo: {
    notesHz: [523, 587, 659, 784], // red Do5, yellow Re5, blue Mi5, violet Sol5
    flowers: [
      { color: 'red', x: 50, y: 190 },
      { color: 'yellow', x: 130, y: 190 },
      { color: 'blue', x: 50, y: 260 },
      { color: 'violet', x: 130, y: 260 },
    ],
    flowerSize: 32,
    flowerHit: 40,
    birdFeetY: 110,
    extraNotes: 1, // round r = sequence of r + 1 notes
    noteMs: { base: 600, step: 25, min: 300 }, // max(300, 600 - 25*(r-1))
    litRatio: 0.7,
    maxRounds: 12,
    jokers: 1,
    seeds: { perRound: 2.4, max: 28 }, // min(28, floor(2.4 * rounds))
  },

  // Challenge mode "Chœur" (level 13): sequence r + 2, faster notes, 14 rounds.
  echoHard: { extraNotes: 2, noteMs: { base: 480, step: 20, min: 260 }, maxRounds: 14, jokers: 1, seeds: { perRound: 2.6, max: 36 } },

  hide: {
    rounds: 8,
    pots: [3, 3, 3, 4, 4, 4, 5, 5], // per round (index = round - 1)
    potsY: 220,
    potSize: 32,
    swapsBase: 3, // 3 + r
    swapMs: { base: 450, step: 30, min: 220 }, // max(220, 450 - 30*r)
    jumpInSec: 0.8,
    seeds: { perFind: 2, perfectBonus: 4, max: 20 }, // 2 x found + 4 if 8/8
  },

  // Challenge mode "Grand cache-cache" (level 14).
  hideHard: { rounds: 10, pots: [4, 4, 4, 5, 5, 5, 5, 5, 5, 5], swapsBase: 4, swapMs: { base: 420, step: 25, min: 200 }, seeds: { perFind: 2.4, perfectBonus: 4, max: 28 } },

  // Memory pairs (level 8, v1.1). Seeds = clamp(base - perMove * (moves - par), min, max).
  pairs: {
    pairs: 6,
    colsX: [9, 51, 93, 135],
    rowsY: [70, 120, 170],
    card: { w: 36, h: 44 },
    mismatchSec: 0.8,
    birdFeetY: 290,
    seeds: { base: 16, par: 8, perMove: 1, min: 5, max: 16 },
  },
  // Challenge mode "Grand jeu" (level 15).
  pairsHard: { pairs: 8, colsX: [9, 51, 93, 135], rowsY: [60, 110, 160, 210], seeds: { base: 24, par: 11, perMove: 1, min: 7, max: 24 } },

  // L'œil du naturaliste (level 4, v1.3, docs/V1.3.md §1). No Challenge mode, no timer.
  quiz: {
    questions: 10,
    choices: 4,
    mix: { silhouette: 4, glimpse: 3, clues: 3 }, // fewer known birds: more clues
    minPictures: 6, // under 6 species seen, the most common ones complete the pictures
    maxSilhouetteIoU: 0.74, // two outlines more alike than this never meet in a silhouette question
    minGlimpseDiff: 0.16, // least colour difference (0-1) between the glimpse and the same spot of a decoy
    glimpseRadius: 5, // px of the 24 px sprite
    seeds: { perFind: 2, perfectBonus: 4, max: 24 }, // 2 x found + 4 if 10/10
  },

  // Nid douillet (level 6, v1.3). No timer, no failure.
  cozy: {
    grids: [{ cols: 4, rows: 4 }, { cols: 5, rows: 4 }, { cols: 5, rows: 5 }],
    piece: { min: 2, max: 5 }, // cells
    cell: 22, // px of a cell in the nest
    trayCell: 9, // px of a cell in the reserve
    liftPx: 14, // free space between the finger and the piece held
    snapCells: 0.85, // magnet radius, in cells
    seeds: { perRound: 10, perMove: 2, minPerRound: 5, max: 30 }, // 10 x nests - 2 x helping hands, at least 5 per nest
  },

  // Le Grand Voyage (level 10, v1.3): 5 stages of 30 s, always completed.
  voyage: {
    stageSec: 30,
    stages: ['country', 'river', 'mountains', 'sea', 'sunset'],
    birdX: 92,
    minY: 62, // height of the bird's body
    maxY: 262,
    follow: 7, // smoothing (1/s) towards the finger
    maxSpeed: 230, // px/s
    speed: 62, // px/s without breath
    breathBoost: 0.45, // + 45 % with full breath
    breath: { start: 40, max: 100, thermal: 60, perSec: 5, storm: 35 }, // perSec: gently lost ; thermal: gained per second inside
    slow: { sec: 1.6, mult: 0.55 }, // after a storm or a gust
    safeSec: 2.5, // no second bump during this time
    points: { seed: 1, feather: 5, thermal: 3, companion: 4, stagePerCompanion: 1 },
    maxCompanions: 6,
    seeds: { base: 12, divisor: 10, max: 36 }, // min(36, 12 + floor(score / 10))
  },

  medals: {
    // threshold without `mode`: reached in any mode ; `mode: 'hard'`: in Challenge mode only
    thresholds: {
      berries: { bronze: { score: 60 }, silver: { score: 100 }, gold: { score: 120, mode: 'hard' } },
      echo: { bronze: { rounds: 6 }, silver: { rounds: 10 }, gold: { rounds: 10, mode: 'hard' } },
      hide: { bronze: { found: 6 }, silver: { found: 8 }, gold: { found: 9, mode: 'hard' } },
      pairs: { bronze: { maxMoves: 14 }, silver: { maxMoves: 10 }, gold: { maxMoves: 14, mode: 'hard' } },
      // v1.3: games without a Challenge mode, three medals in Normal
      quiz: { bronze: { found: 6 }, silver: { found: 8 }, gold: { found: 10 } },
      cozy: { bronze: { rounds: 3, maxMoves: 4 }, silver: { rounds: 3, maxMoves: 2 }, gold: { rounds: 3, maxMoves: 0 } },
      voyage: { bronze: { score: 100 }, silver: { score: 170 }, gold: { score: 240 } },
    },
    rewards: {
      bronze: [{ kind: 'seeds', amount: 15 }],
      silver: [{ kind: 'seeds', amount: 30 }],
      gold: [{ kind: 'seeds', amount: 60 }, { kind: 'treasure' }],
    },
    allGold: [{ kind: 'seeds', amount: 120 }, { kind: 'title', id: 'ace' }], // the 4 games of v1.1 only
  },

  visitor: {
    checkSec: 45,
    chance: 0.3,
    feederChance: 0.6, // feeder filled with the seed mix or a feast
    staySec: { min: 25, max: 45 },
    holdSec: 1.2,
    rarityWeights: { C: 60, PC: 30, R: 10 },
    unseenMult: 2.5, // 5 during the weekly challenge 'meetings'
    nightChance: 0.08, // 0.2 during 'meetings'
    points: 4,
    seeds: { first: 15, third: 8, next: 2, nextMaxPerDay: 5 },
    newcomer: { days: 14, checkSec: 30, chance: 0.45 }, // days together 1-14 (welcome bonus)
    feast: { chance: 0.6, rareMult: 2 },
    decorWeekChance: 0.6, // weekly challenges Mare / Sous-bois / Prairie (value read from weekly.js)
    plantMult: 3, // overridden by PLANTS[].attracts
    birdhouseMult: 2,
    concert: { maxVisitors: 4, arrivalGapSec: 1.5 },
  },

  carnet: {
    milestones: [
      { id: 'species5', count: 5, rewards: [{ kind: 'seeds', amount: 50 }] },
      { id: 'species10', count: 10, rewards: [{ kind: 'acc', id: 'acc.neck.binoculars' }] },
      { id: 'species15', count: 15, rewards: [{ kind: 'seeds', amount: 100 }, { kind: 'treasure' }] },
      { id: 'species20', count: 20, rewards: [{ kind: 'color', id: 'opal' }] },
      { id: 'species25', count: 25, rewards: [{ kind: 'seeds', amount: 200 }, { kind: 'supply', id: 'item.feast', qty: 2 }] },
      {
        id: 'daySpecies',
        dayOnly: true, // the 27 day species of v1.1: the owl is not required
        rewards: [{ kind: 'seeds', amount: 150 }, { kind: 'title', id: 'ornithologist' }],
      },
      // v1.3 (44 species): 'daySpecies' stays on the 27 species it always asked for
      { id: 'species32', count: 32, rewards: [{ kind: 'seeds', amount: 250 }, { kind: 'treasure', rarity: 'R' }] },
      { id: 'species38', count: 38, rewards: [{ kind: 'seeds', amount: 300 }, { kind: 'supply', id: 'item.feast', qty: 3 }] },
      { id: 'speciesAll', all: true, rewards: [{ kind: 'seeds', amount: 400 }, { kind: 'title', id: 'naturalist' }] },
    ],
  },

  // Partner of the endgame (level 20, docs/V1.3.md §4): scene timings and look.
  partner: {
    soften: { color: '#e6dccb', mix: 0.24 }, // plumage = starting robe mixed with this color
    voiceMult: 0.84,
    visitAfterSec: 14, // calm time in the main scene before the visit of the day
    stagesSec: [0, 14, 18], // length of the visits 1 and 2
    interactSec: { min: 40, max: 90 }, // between two moments with the main bird
    idleSec: { min: 4, max: 9 },
    besidePx: 25, // distance between the two birds side by side
    widePerches: ['perch.branch', 'perch.log', 'perch.cherry'], // wide enough for two
  },

  feeder: { cost: 20, durationMin: 30, feastDurationMin: 30 },

  nest: {
    weights: { seeds: 50, treasure: 40, food: 10 }, // 30/60/10 during the weekly challenge 'treasures'
    seedRange: { min: 8, max: 18 },
    treasureRarity: { C: 60, PC: 30, R: 10 },
    treasureRarityBoosted: { C: 60, PC: 30, R: 15 },
    boostLevel: 6,
    duplicateSeeds: 10,
    unownedMult: 2, // within the drawn rarity, treasures not owned yet weigh x2
  },

  bubbles: { fun: 10 }, // bubble bath: +10 fun on top of the bath

  // Planter (level 9): stage 0 seeded .. 3 in bloom; 1 watering per game day.
  planter: {
    stages: 3,
    growthPerWater: 1, // 2 during the weekly challenge 'garden'
    waterFun: 2,
    firstBloom: [{ kind: 'seeds', amount: 30 }],
    complete: [{ kind: 'seeds', amount: 100 }, { kind: 'title', id: 'greenthumb' }],
  },

  // Birdhouse (level 15): tits x2 in the orchard once finished, + 5th arrival point.
  birdhouse: { species: ['visitor.bluetit', 'visitor.greattit'], decor: 'bg.orchard' },

  // Treasures shown next to the nest (slot 1 level 11, slot 2 level 17): +-offsetX around the nest point.
  display: { offsetX: 18 },

  // Completion of a treasure shelf (shelf 1 keeps the 'collection' swatch, Nacre).
  treasureShelves: { 2: [{ kind: 'seeds', amount: 150 }, { kind: 'title', id: 'magpie' }] },

  weekly: { periodDays: 7, firstReward: [{ kind: 'seeds', amount: 30 }], repeatReward: [{ kind: 'seeds', amount: 50 }, { kind: 'treasure' }] },

  photo: { scale: 4, hideUiMs: 1000 },

  quests: {
    perDay: 3,
    maxMinigame: 1,
    reward: [{ kind: 'seeds', amount: 7 }], // + friendship 'quest' (10, capped 3/day)
    allBonus: [{ kind: 'seeds', amount: 14 }, { kind: 'treat' }],
  },

  duplicateItemSeeds: 50,

  perseids: { starEverySec: { min: 15, max: 30 }, wishSeeds: 5, maxWishesPerNight: 10, hours: { from: 21, to: 2 } },

  audio: {
    sfx: 0.7,
    ambience: 0.3,
    voiceBaseHz: 2200,
    voiceRangeHz: 800, // f0 = 2200 + hash(name) % 800
    songNotes: 8,
    songRatios: [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2], // pentatonic on f0 (+ octave)
    songNoteMs: [120, 180, 240],
    // Music box (v1.1, special.musicbox): generative background music bus.
    music: 0.25,
    musicNoteMs: { min: 400, max: 800 },
    musicPhraseNotes: 8,
    musicRestSec: { min: 4, max: 8 },
    musicPitchDiv: 4, // pentatonic of f0 / 4 (two octaves lower)
    musicMinigameMult: 0.5,
    musicNightOff: true,
  },

  name: { minLen: 1, maxLen: 12, pattern: "^[\\p{L} '\\-]+$" },

  settings: { sfx: 0.7, ambience: 0.3, music: 0.25, vibrate: true },

  ui: { pricesConfirm: true },
};

export default TUNING;
