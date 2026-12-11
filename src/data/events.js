// Wazo — dated events (GDD §4.9). Data only; rules in src/game/calendar.js.
// Dates are compared to the GAME day (day rolls over at 4 h).
//
// kind      'range'    : from start to end included (end before start = spans New Year)
//           'birthday' : hatch date, every year (year 1 onwards)
//           'monthly'  : same day of month as the hatch (last day of the month if missing),
//                        from month 1, except on the birthday
//           'secret'   : dates and messages of src/data/secrets.js
// hours     optional { from, to } local hours window (to < from = past midnight)
// gift      rewards claimable once per occurrence (claimEvent)
// shop      extra shop entries while active: { colors: [...], foods: [...] }
// fx        scene effects while active (scenes): 'garland', 'snowAlways', 'hearts',
//           'shootingStars', 'pumpkin', 'cake', 'petalShower' (petals every 0.5 s instead of 2 s)
// guarantee visitor guaranteed on the first draw in its decors (until observed)

export const CALENDAR_EVENTS = [
  {
    id: 'winter',
    name: "Fêtes d'hiver",
    kind: 'range',
    start: { month: 12, day: 15 },
    end: { month: 1, day: 2 },
    gift: [{ kind: 'acc', id: 'acc.head.holly' }],
    shop: { colors: ['frost'], foods: ['item.cookie'] },
    fx: ['garland', 'snowAlways'],
  },
  {
    id: 'candlemas',
    name: 'La Chandeleur',
    kind: 'range',
    start: { month: 2, day: 2 },
    end: { month: 2, day: 2 },
    gift: [{ kind: 'food', id: 'item.crepe', qty: 2 }],
    shop: { colors: [], foods: ['item.crepe'] },
    fx: [],
  },
  {
    id: 'valentine',
    name: 'Fête des cœurs',
    kind: 'range',
    start: { month: 2, day: 12 },
    end: { month: 2, day: 14 },
    gift: [{ kind: 'acc', id: 'acc.neck.heart' }],
    fx: ['hearts'],
  },
  {
    id: 'spring',
    name: 'Premier jour du printemps',
    kind: 'range',
    start: { month: 3, day: 20 },
    end: { month: 3, day: 22 },
    gift: [{ kind: 'supply', id: 'seed.sunflower', qty: 1 }, { kind: 'seeds', amount: 30 }],
    fx: ['petalShower'],
  },
  {
    id: 'swallows',
    name: 'Retour des hirondelles',
    kind: 'range',
    start: { month: 4, day: 1 },
    end: { month: 4, day: 15 },
    gift: [{ kind: 'acc', id: 'acc.head.daisies' }],
    guarantee: { visitor: 'visitor.swallow', decors: ['bg.pond', 'bg.meadow'] },
    fx: [],
  },
  {
    id: 'perseids',
    name: 'Nuit des étoiles filantes',
    kind: 'range',
    start: { month: 8, day: 10 },
    end: { month: 8, day: 14 },
    hours: { from: 21, to: 2 },
    gift: [],
    fx: ['shootingStars'],
  },
  {
    id: 'pumpkins',
    name: 'Fête des courges',
    kind: 'range',
    start: { month: 10, day: 25 },
    end: { month: 11, day: 2 },
    gift: [{ kind: 'acc', id: 'acc.head.pumpkin' }],
    fx: ['pumpkin'],
  },
  {
    id: 'birthday',
    name: 'Anniversaire',
    kind: 'birthday',
    gift: [{ kind: 'food', id: 'item.cake', qty: 1 }, { kind: 'acc', id: 'acc.head.party' }, { kind: 'seeds', amount: 50 }],
    fx: ['cake'],
  },
  {
    id: 'monthly',
    name: 'Moisiversaire',
    kind: 'monthly',
    gift: [{ kind: 'food', id: 'item.cake', qty: 1 }],
    fx: ['cake'],
  },
  {
    id: 'secret',
    name: 'Un jour spécial',
    kind: 'secret',
    gift: [], // built from the matching entry of src/data/secrets.js
    fx: [],
  },
];
