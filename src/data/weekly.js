// Wazo — Défi de la semaine (GDD §4.14). Data only ; règles dans src/game/weekly.js.
// requires  { unlock } (clé de unlocks.js) | { decor } (décor possédé)
// effect    lu par les modules concernés via weeklyEffect(state, now)
// goal      { kind, target, decor?, species? } : compteur cumulé sur la période (kinds : §10.4)
// reward    1re réussite (+ TUNING.weekly.firstReward) ; ensuite TUNING.weekly.repeatReward
export const WEEKLY = [
  { id: 'tits', effect: { visitorMult: { 'visitor.bluetit': 3, 'visitor.greattit': 3, 'visitor.longtailedtit': 3 } },
    goal: { kind: 'observe', species: ['visitor.bluetit', 'visitor.greattit', 'visitor.longtailedtit'], target: 4 }, reward: [{ kind: 'color', id: 'sapphire' }] },
  { id: 'berries', effect: { berriesWeightMult: { goldseed: 2 } },
    goal: { kind: 'berriesPoints', target: 300 }, reward: [{ kind: 'color', id: 'cherry' }] },
  { id: 'song', requires: { unlock: 'minigame.echo' }, effect: { echoBonusSeeds: 5 },
    goal: { kind: 'whistle', target: 15 }, reward: [{ kind: 'acc', id: 'acc.head.note' }] },
  { id: 'pond', requires: { decor: 'bg.pond' }, effect: { decorChance: { 'bg.pond': 0.6 } },
    goal: { kind: 'observe', decor: 'bg.pond', target: 6 }, reward: [{ kind: 'acc', id: 'acc.head.lilypad' }] },
  { id: 'treasures', effect: { nestWeights: { seeds: 30, treasure: 60, food: 10 } },
    goal: { kind: 'nest', target: 5 }, reward: [{ kind: 'treasure', id: 'treasure.compass' }] },
  { id: 'treats', requires: { unlock: 'shop' }, effect: { treatPriceMult: 0.5 },
    goal: { kind: 'treat', target: 10 }, reward: [{ kind: 'color', id: 'lime' }] },
  { id: 'woods', requires: { decor: 'bg.woods' }, effect: { decorChance: { 'bg.woods': 0.6 } },
    goal: { kind: 'observe', decor: 'bg.woods', target: 6 }, reward: [{ kind: 'acc', id: 'acc.head.mushroom' }] },
  { id: 'games', requires: { unlock: 'minigame.hide' }, effect: { fullRewardsPerDay: 5 },
    goal: { kind: 'minigame', target: 15 }, reward: [{ kind: 'color', id: 'fuchsia' }] },
  { id: 'meadow', requires: { decor: 'bg.meadow' }, effect: { decorChance: { 'bg.meadow': 0.6 } },
    goal: { kind: 'observe', decor: 'bg.meadow', target: 6 }, reward: [{ kind: 'acc', id: 'acc.head.poppy' }] },
  { id: 'garden', requires: { unlock: 'planter' }, effect: { growthPerWater: 2 },
    goal: { kind: 'water', target: 5 }, reward: [{ kind: 'color', id: 'olive' }] },
  { id: 'cuddles', effect: { radiantThreshold: 65 },
    goal: { kind: 'pet', target: 75 }, reward: [{ kind: 'color', id: 'dustyrose' }] },
  { id: 'meetings', effect: { unseenMult: 5, nightChance: 0.2 },
    goal: { kind: 'observe', target: 12 }, reward: [{ kind: 'treasure', id: 'treasure.owlfeather' }] },
];
