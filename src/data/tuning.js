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
    // Season start dates (month, day), GDD §4.9
    seasons: {
      spring: { month: 3, day: 20 },
      summer: { month: 6, day: 21 },
      autumn: { month: 9, day: 22 },
      winter: { month: 12, day: 21 },
    },
    fireflyHours: { from: 19, to: 23 }, // summer, local hours [from, to)
    particleEverySec: { petals: 2, leaves: 1.5 },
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
    idleWeights: { blink: 35, flip: 20, preen: 20, hop: 15, sing: 10 },
    feet: { x: 24, y: 46 }, // feet point inside the 48x48 frame
  },

  friendship: {
    levels: [0, 40, 120, 240, 400, 600, 850, 1150, 1500, 1900], // cumulated, level 1..10
    letterEvery: 250,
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
    ids: ['berries', 'echo', 'hide'],
    fullRewardsPerDay: 4,
    reducedMult: 0.25,
    reducedMin: 1,
    reward: { fun: 25, satiety: -5, friendship: 5 },
    backgroundDarken: 0.25,
  },

  berries: {
    durationSec: 60,
    fallSpeed: { from: 45, to: 100, jitter: 0.1 }, // px/s, 45 + 55*t/60, +-10 %
    spawnInterval: { from: 0.9, to: 0.45 }, // s, 0.9 - 0.45*t/60
    weights: { raspberry: 45, blueberry: 30, goldseed: 5, leaf: 10, pinecone: 10 },
    points: { fruit: 1, goldseed: 5, streakEvery: 10, streakBonus: 5 },
    stunSec: 0.8,
    followLerp: 12,
    maxSpeed: 240,
    birdFeetY: 290,
    catchBox: { w: 20, h: 12 },
    spawnY: -12,
    spawnX: { min: 12, max: 168 },
    seeds: { divisor: 3, max: 30 }, // min(30, floor(score / 3))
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
    noteMs: { base: 600, step: 25, min: 300 }, // max(300, 600 - 25*(r-1))
    litRatio: 0.7,
    maxRounds: 12,
    jokers: 1,
    seeds: { perRound: 2.5, max: 30 }, // min(30, floor(2.5 * rounds))
  },

  hide: {
    rounds: 8,
    pots: [3, 3, 3, 4, 4, 4, 5, 5], // per round (index = round - 1)
    potsY: 220,
    potSize: 32,
    swapsBase: 3, // 3 + r
    swapMs: { base: 450, step: 30, min: 220 }, // max(220, 450 - 30*r)
    jumpInSec: 0.8,
    seeds: { perFind: 3, perfectBonus: 6, max: 30 },
  },

  visitor: {
    checkSec: 45,
    chance: 0.25,
    feederChance: 0.5,
    staySec: { min: 25, max: 45 },
    holdSec: 1.2,
    rarityWeights: { C: 60, PC: 30, R: 10 },
    unseenMult: 1.5,
    nightChance: 0.08,
    points: 4,
    seeds: { first: 20, third: 10, next: 3, nextMaxPerDay: 5 },
  },

  carnet: {
    milestones: [
      { id: 'species5', count: 5, rewards: [{ kind: 'seeds', amount: 50 }] },
      { id: 'species10', count: 10, rewards: [{ kind: 'acc', id: 'acc.neck.binoculars' }] },
      {
        id: 'daySpecies',
        dayOnly: true, // all day species (15): the owl is not required
        rewards: [{ kind: 'seeds', amount: 150 }, { kind: 'title', id: 'ornithologist' }],
      },
    ],
  },

  feeder: { cost: 20, durationMin: 30 },

  nest: {
    weights: { seeds: 50, treasure: 40, food: 10 },
    seedRange: { min: 10, max: 25 },
    treasureRarity: { C: 60, PC: 30, R: 10 },
    treasureRarityBoosted: { C: 60, PC: 30, R: 15 },
    boostLevel: 6,
    duplicateSeeds: 10,
  },

  quests: {
    perDay: 3,
    maxMinigame: 1,
    reward: [{ kind: 'seeds', amount: 10 }], // + friendship 'quest' (10, capped 3/day)
    allBonus: [{ kind: 'seeds', amount: 20 }, { kind: 'treat' }],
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
  },

  name: { minLen: 1, maxLen: 12, pattern: "^[\\p{L} '\\-]+$" },

  settings: { sfx: 0.7, ambience: 0.3, vibrate: true },

  ui: { pricesConfirm: true },
};

export default TUNING;
