// Wazo — wild visitors and the bird book (GDD §4.7). Data only.
//
// decors   decor id -> rarity in that decor: 'C' common | 'PC' uncommon | 'R' rare
//          ('*' = every decor)
// night    true: only comes at night (22-7 h) ; false: only by day (dawn, day, dusk)
// months   months (1-12) when it can come
// boost    optional { months, mult }: weight multiplier during these months
// season   season label of the book page
// anecdote verified anecdote, verbatim from the GDD
// secret   page shown as a "???" silhouette until the first encounter
// signature synthetic call for src/core/audio.js visitorCall(signature):
//   { wave: 'sine'|'triangle'|'square'|'noise',
//     notes: [[hzStart, hzEnd, durMs, silenceAfterMs], ...], repeat = 1, vibratoHz = 0 }
//   'noise' = band-pass noise centered on hzStart. Approximations, not recordings.
// since    '1.3': added later; the milestone 'daySpecies' never asks for it
// Sprite id = id (24x24, tags idle / hop / fly).

const ALL_YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const VISITORS = [
  {
    id: 'visitor.robin',
    name: 'Rouge-gorge familier',
    latin: 'Erithacus rubecula',
    decors: { 'bg.orchard': 'C', 'bg.woods': 'C', 'bg.window': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Il suit volontiers le jardinier pour attraper les vers mis au jour par la bêche. Fait rare : la femelle chante aussi, surtout en hiver, pour défendre son propre territoire.",
    signature: {
      wave: 'sine',
      notes: [[4200, 3600, 120, 40], [3000, 3400, 90, 30], [5000, 4400, 80, 60], [3600, 2800, 160, 90], [4600, 5200, 70, 0]],
      repeat: 1,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.bluetit',
    name: 'Mésange bleue',
    latin: 'Cyanistes caeruleus',
    decors: { 'bg.orchard': 'C', 'bg.woods': 'C', 'bg.window': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "En Angleterre, entre les années 1920 et 1950, des mésanges ont appris à percer l'opercule des bouteilles de lait livrées devant les portes pour boire la crème, et l'astuce s'est propagée d'un quartier à l'autre.",
    signature: {
      wave: 'sine',
      notes: [[6200, 6000, 60, 70], [6200, 6000, 60, 70], [4800, 4700, 420, 0]],
      repeat: 1,
      vibratoHz: 28,
    },
  },
  {
    id: 'visitor.sparrow',
    name: 'Moineau domestique',
    latin: 'Passer domesticus',
    decors: { 'bg.orchard': 'C', 'bg.meadow': 'C', 'bg.window': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Il entretient son plumage en prenant des bains de poussière, et vit aux côtés des humains depuis les débuts de l'agriculture, il y a environ 10 000 ans.",
    signature: {
      wave: 'triangle',
      notes: [[3300, 2800, 80, 150]],
      repeat: 4,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.blackbird',
    name: 'Merle noir',
    latin: 'Turdus merula',
    decors: { 'bg.orchard': 'C', 'bg.woods': 'C', 'bg.meadow': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Seul le mâle est noir avec un bec jaune-orangé : la femelle est brune. C'est souvent l'un des premiers oiseaux à chanter à l'aube et l'un des derniers le soir.",
    signature: {
      wave: 'sine',
      notes: [[1400, 1800, 260, 60], [1800, 1300, 200, 70], [1500, 1700, 300, 110], [1300, 1200, 260, 0]],
      repeat: 1,
      vibratoHz: 5,
    },
  },
  {
    id: 'visitor.nuthatch',
    name: 'Sittelle torchepot',
    latin: 'Sitta europaea',
    decors: { 'bg.woods': 'C', 'bg.orchard': 'PC' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "C'est le seul oiseau de nos régions qui descend les troncs la tête en bas. Son nom vient de son habitude de maçonner de boue l'entrée de son nid pour l'ajuster à sa taille.",
    signature: {
      wave: 'sine',
      notes: [[1800, 2600, 90, 110]],
      repeat: 6,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.chaffinch',
    name: 'Pinson des arbres',
    latin: 'Fringilla coelebs',
    decors: { 'bg.meadow': 'C', 'bg.orchard': 'C', 'bg.window': 'PC' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Son nom latin coelebs signifie « célibataire » : Linné avait remarqué qu'en Suède, l'hiver, on ne voyait presque que des mâles, les femelles partant plus au sud.",
    signature: {
      wave: 'sine',
      notes: [
        [4800, 4600, 50, 30], [4600, 4400, 50, 30], [4400, 4200, 50, 30], [4200, 4000, 50, 30],
        [3800, 3600, 70, 30], [3400, 3200, 70, 30], [3000, 4200, 180, 0],
      ],
      repeat: 1,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.wagtail',
    name: 'Bergeronnette grise',
    latin: 'Motacilla alba',
    decors: { 'bg.pond': 'C', 'bg.meadow': 'C', 'bg.shore': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Elle hoche sans cesse la queue, d'où son surnom de « hochequeue ». On l'appelait aussi « lavandière », car elle accompagnait les laveuses au bord des rivières.",
    signature: {
      wave: 'sine',
      notes: [[5000, 6000, 70, 50], [6000, 5000, 90, 260]],
      repeat: 2,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.moorhen',
    name: "Gallinule poule-d'eau",
    latin: 'Gallinula chloropus',
    decors: { 'bg.pond': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Les jeunes de la première couvée aident souvent leurs parents à nourrir leurs petits frères et sœurs de la couvée suivante.",
    signature: {
      wave: 'square',
      notes: [[620, 500, 150, 70], [660, 540, 120, 300]],
      repeat: 2,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.goldfinch',
    name: 'Chardonneret élégant',
    latin: 'Carduelis carduelis',
    decors: { 'bg.meadow': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote: "Son nom vient du chardon, dont il extrait les graines grâce à son bec fin et pointu.",
    signature: {
      wave: 'triangle',
      notes: [[5500, 6000, 50, 30], [4500, 5200, 50, 30], [6000, 5000, 60, 30], [5200, 5800, 50, 30], [4800, 4400, 70, 120]],
      repeat: 2,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.skylark',
    name: 'Alouette des champs',
    latin: 'Alauda arvensis',
    decors: { 'bg.meadow': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année (chante surtout de février à juillet)",
    anecdote:
      "Le mâle chante en vol, en s'élevant souvent à plus de 50 m, et peut rester plusieurs minutes suspendu dans le ciel sans cesser de chanter.",
    signature: {
      // continuous ~3 s trill
      wave: 'sine',
      notes: [[3500, 4500, 100, 10], [4400, 3800, 90, 10], [3900, 4800, 110, 10], [4600, 3600, 100, 10]],
      repeat: 7,
      vibratoHz: 20,
    },
  },
  {
    id: 'visitor.swallow',
    name: 'Hirondelle rustique',
    latin: 'Hirundo rustica',
    decors: { 'bg.pond': 'PC', 'bg.meadow': 'PC' },
    rarity: 'PC',
    night: false,
    months: [4, 5, 6, 7, 8, 9],
    season: 'Avril à septembre',
    anecdote:
      "Elle passe l'hiver en Afrique, au sud du Sahara, et revient chaque printemps, souvent dans la même grange ou la même étable.",
    signature: {
      wave: 'sine',
      notes: [[4000, 5000, 60, 20], [5000, 3500, 70, 20], [3500, 4800, 60, 20], [4200, 4100, 220, 150]],
      repeat: 2,
      vibratoHz: 12,
    },
  },
  {
    id: 'visitor.jay',
    name: 'Geai des chênes',
    latin: 'Garrulus glandarius',
    decors: { 'bg.woods': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    boost: { months: [9, 10, 11], mult: 2 },
    season: "Toute l'année (plus fréquent de septembre à novembre)",
    anecdote:
      "À l'automne, un seul geai peut cacher plusieurs milliers de glands dans le sol. Ceux qu'il oublie germent : il plante ainsi des chênes.",
    signature: {
      wave: 'noise',
      notes: [[2500, 2500, 350, 160]],
      repeat: 2,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.woodpecker',
    name: 'Pic épeiche',
    latin: 'Dendrocopos major',
    decors: { 'bg.woods': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Au printemps, il tambourine sur les branches sèches non pour se nourrir mais pour communiquer : c'est sa façon de « chanter » et de marquer son territoire.",
    signature: {
      // drumming: 15 knocks per second for 1 s
      wave: 'noise',
      notes: [[1200, 1200, 15, 52]],
      repeat: 15,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.kingfisher',
    name: "Martin-pêcheur d'Europe",
    latin: 'Alcedo atthis',
    decors: { 'bg.pond': 'R' },
    rarity: 'R',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Le bleu éclatant de son dos ne vient pas d'un pigment : c'est la structure microscopique de ses plumes qui joue avec la lumière.",
    signature: {
      wave: 'sine',
      notes: [[6500, 6000, 180, 140]],
      repeat: 3,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.goldcrest',
    name: 'Roitelet huppé',
    latin: 'Regulus regulus',
    decors: { 'bg.woods': 'R', 'bg.mountain': 'PC' },
    rarity: 'R',
    night: false,
    months: ALL_YEAR,
    boost: { months: [11, 12, 1, 2], mult: 2 },
    season: "Toute l'année (plus fréquent de novembre à février)",
    anecdote:
      "Il pèse 5 à 6 grammes, à peu près le poids d'une feuille de papier A4 : c'est, avec le roitelet à triple bandeau, le plus petit oiseau d'Europe.",
    signature: {
      wave: 'sine',
      notes: [[8000, 7800, 50, 40], [8200, 8000, 50, 40], [8000, 7800, 50, 40], [8400, 7400, 130, 120]],
      repeat: 2,
      vibratoHz: 0,
    },
  },
  // --- v1.1: 12 species (inserted before the owl, which stays the last page) ---
  {
    id: 'visitor.greattit',
    name: 'Mésange charbonnière',
    latin: 'Parus major',
    decors: { 'bg.orchard': 'C', 'bg.woods': 'C', 'bg.window': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      'La bande noire de sa poitrine trahit le sexe : chez le mâle, elle est large et descend jusqu\'entre les pattes ; chez la femelle, elle est plus fine. Son chant « ti-tu, ti-tu » rappelle une pompe à vélo.',
    signature: { wave: 'sine', notes: [[5200, 5100, 90, 40], [3800, 3700, 110, 80]], repeat: 4, vibratoHz: 0 }, // « ti-tu »
  },
  {
    id: 'visitor.wren',
    name: 'Troglodyte mignon',
    latin: 'Troglodytes troglodytes',
    decors: { 'bg.woods': 'C', 'bg.orchard': 'PC', 'bg.mountain': 'PC' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Il pèse à peine une dizaine de grammes, mais son chant est l'un des plus puissants pour sa taille. Au printemps, le mâle construit plusieurs nids, et c'est la femelle qui choisit celui qu'elle préfère.",
    signature: { wave: 'sine', notes: [[5200, 6800, 35, 10], [6800, 4600, 35, 10]], repeat: 20, vibratoHz: 0 }, // powerful trill ~1.8 s
  },
  {
    id: 'visitor.longtailedtit',
    name: 'Mésange à longue queue',
    latin: 'Aegithalos caudatus',
    decors: { 'bg.woods': 'PC', 'bg.orchard': 'PC', 'bg.window': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    boost: { months: [11, 12, 1, 2], mult: 1.5 },
    season: "Toute l'année (plus fréquente de novembre à février)",
    anecdote:
      "Sa queue est plus longue que son corps. Les nuits d'hiver, toute la petite bande dort serrée sur une même branche, en rang d'oignons, pour se tenir chaud.",
    signature: { wave: 'sine', notes: [[7600, 7400, 40, 50]], repeat: 4, vibratoHz: 0 }, // very high « si-si-si »
  },
  {
    id: 'visitor.bullfinch',
    name: 'Bouvreuil pivoine',
    latin: 'Pyrrhula pyrrhula',
    decors: { 'bg.orchard': 'PC', 'bg.woods': 'PC', 'bg.window': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    boost: { months: [11, 12, 1, 2, 3], mult: 2 },
    season: "Toute l'année (plus fréquent de novembre à mars)",
    anecdote:
      'Le mâle a la poitrine rose-rouge et une calotte noire ; la femelle porte les mêmes motifs en beige rosé. Au printemps, il raffole des bourgeons des arbres fruitiers, au grand dam des jardiniers.',
    signature: { wave: 'sine', notes: [[1900, 1600, 220, 500]], repeat: 2, vibratoHz: 0 }, // soft, sad whistle
  },
  {
    id: 'visitor.starling',
    name: 'Étourneau sansonnet',
    latin: 'Sturnus vulgaris',
    decors: { 'bg.meadow': 'C', 'bg.orchard': 'PC', 'bg.window': 'PC', 'bg.shore': 'PC' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Imitateur hors pair, il glisse dans son chant les cris d'autres oiseaux, et parfois même des sonneries de téléphone. Les soirs d'hiver, des milliers d'étourneaux volent ensemble en nuées qui ondulent dans le ciel.",
    signature: { wave: 'sine', notes: [[3000, 4500, 120, 60], [6000, 2000, 150, 80], [2500, 2600, 60, 40], [2500, 2600, 60, 200]], repeat: 1, vibratoHz: 0 },
  },
  {
    id: 'visitor.brambling',
    name: 'Pinson du Nord',
    latin: 'Fringilla montifringilla',
    decors: { 'bg.meadow': 'PC', 'bg.orchard': 'PC', 'bg.window': 'R' },
    rarity: 'PC',
    night: false,
    months: [10, 11, 12, 1, 2, 3],
    season: 'Octobre à mars',
    anecdote:
      "Il niche en Scandinavie et en Russie et vient passer l'hiver chez nous. Les années où les faînes (les fruits du hêtre) abondent, des millions de pinsons du Nord peuvent se rassembler pour dormir dans une même forêt.",
    signature: { wave: 'triangle', notes: [[2600, 2300, 300, 500]], repeat: 2, vibratoHz: 0 }, // nasal « dzwèèè »
  },
  {
    id: 'visitor.fieldfare',
    name: 'Grive litorne',
    latin: 'Turdus pilaris',
    decors: { 'bg.orchard': 'PC', 'bg.meadow': 'PC' },
    rarity: 'PC',
    night: false,
    months: [11, 12, 1, 2, 3],
    season: 'Novembre à mars',
    anecdote:
      "Elle arrive du nord de l'Europe en bandes bruyantes à la fin de l'automne. L'hiver, elle se régale des pommes tombées au pied des arbres des vergers.",
    signature: { wave: 'noise', notes: [[3000, 3000, 60, 60]], repeat: 4, vibratoHz: 0 }, // « tchac-tchac »
  },
  {
    id: 'visitor.siskin',
    name: 'Tarin des aulnes',
    latin: 'Spinus spinus',
    decors: { 'bg.pond': 'PC', 'bg.woods': 'PC', 'bg.window': 'R' },
    rarity: 'PC',
    night: false,
    months: [10, 11, 12, 1, 2, 3, 4],
    season: 'Octobre à avril',
    anecdote:
      "Il se suspend la tête en bas, comme une mésange, pour picorer les minuscules graines des cônes d'aulnes et de bouleaux. Chez nous, on le voit surtout l'hiver : il niche plutôt dans les forêts de conifères du nord et des montagnes.",
    signature: { wave: 'sine', notes: [[5000, 3800, 180, 200]], repeat: 3, vibratoHz: 0 }, // falling « tsuu »
  },
  {
    id: 'visitor.grebe',
    name: 'Grèbe castagneux',
    latin: 'Tachybaptus ruficollis',
    decors: { 'bg.pond': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "C'est le plus petit grèbe d'Europe. Au moindre danger, il plonge et disparaît en un clin d'œil. Ses poussins se font souvent porter sur le dos de leurs parents.",
    signature: { wave: 'sine', notes: [[3200, 3000, 40, 10]], repeat: 12, vibratoHz: 20 }, // trilled whinny
  },
  {
    id: 'visitor.greenwoodpecker',
    name: 'Pic vert',
    latin: 'Picus viridis',
    decors: { 'bg.meadow': 'PC', 'bg.orchard': 'R' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Contrairement aux autres pics, il cherche surtout sa nourriture au sol. Il adore les fourmis, qu'il attrape avec une langue collante si longue qu'elle s'enroule à l'intérieur de son crâne. Son cri ressemble à un éclat de rire.",
    signature: {
      // « laugh »
      wave: 'triangle',
      notes: [
        [2100, 1900, 90, 60], [2050, 1850, 90, 60], [2000, 1800, 90, 60], [1950, 1750, 90, 60], [1900, 1700, 90, 60],
        [1850, 1650, 90, 60], [1800, 1600, 90, 60], [1750, 1550, 90, 60], [1700, 1500, 90, 60], [1650, 1450, 90, 0],
      ],
      repeat: 1,
      vibratoHz: 0,
    },
  },
  {
    id: 'visitor.blackcap',
    name: 'Fauvette à tête noire',
    latin: 'Sylvia atricapilla',
    decors: { 'bg.woods': 'C', 'bg.orchard': 'PC' },
    rarity: 'C',
    night: false,
    months: [3, 4, 5, 6, 7, 8, 9, 10],
    season: 'Mars à octobre',
    anecdote:
      "Seul le mâle porte une calotte noire ; celle de la femelle est brun-roux. À la fin de l'été, elle se gave de baies, de sureau notamment, pour faire des réserves avant sa migration.",
    signature: { wave: 'sine', notes: [[3000, 3400, 80, 30], [3600, 3200, 80, 30], [2800, 4200, 200, 40], [4200, 3000, 220, 0]], repeat: 1, vibratoHz: 0 }, // fluty
  },
  {
    id: 'visitor.redstart',
    name: 'Rougequeue noir',
    latin: 'Phoenicurus ochruros',
    decors: { 'bg.orchard': 'C', 'bg.meadow': 'PC', 'bg.window': 'PC', 'bg.mountain': 'C' },
    rarity: 'C',
    night: false,
    months: [3, 4, 5, 6, 7, 8, 9, 10, 11],
    season: 'Mars à novembre',
    anecdote:
      'À l\'origine oiseau des falaises de montagne, il a adopté nos villages, où les toits et les murs remplacent les rochers. Son chant se termine par un petit grésillement, comme du papier froissé.',
    signature: { wave: 'sine', notes: [[3800, 3600, 260, 90], [5200, 6000, 25, 10], [6000, 5200, 25, 10], [5400, 6200, 25, 10], [6000, 5000, 25, 0]], repeat: 1, vibratoHz: 0 }, // + crackle
  },
  // --- v1.3: 16 species (sea, mountain, and the other decors), docs/V1.3.md §3 ---
  {
    id: 'visitor.herringgull',
    since: '1.3',
    name: 'Goéland argenté',
    latin: 'Larus argentatus',
    decors: { 'bg.shore': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      'Le point rouge de son bec jaune est un signal : le poussin le tapote pour réclamer à manger. Il faut environ quatre ans à un jeune goéland brun tacheté pour prendre le plumage blanc et gris des adultes.',
    signature: { wave: 'triangle', notes: [[900, 1350, 160, 40], [1350, 950, 260, 110]], repeat: 3, vibratoHz: 0 },
  },
  {
    id: 'visitor.oystercatcher',
    since: '1.3',
    name: 'Huîtrier pie',
    latin: 'Haematopus ostralegus',
    decors: { 'bg.shore': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      'Malgré son nom, il mange surtout des coques, des moules et des vers. Son long bec rouge orangé lui sert à ouvrir les coquillages, en les martelant ou en se glissant entre les deux valves.',
    signature: { wave: 'sine', notes: [[2800, 3300, 90, 90]], repeat: 6, vibratoHz: 0 },
  },
  {
    id: 'visitor.cormorant',
    since: '1.3',
    name: 'Grand cormoran',
    latin: 'Phalacrocorax carbo',
    decors: { 'bg.shore': 'C', 'bg.pond': 'R' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Son plumage se laisse mouiller, ce qui l'aide à plonger. En sortant de l'eau, il reste longtemps perché les ailes grandes ouvertes, pour les faire sécher.",
    signature: { wave: 'noise', notes: [[520, 520, 180, 120]], repeat: 2, vibratoHz: 0 },
  },
  {
    id: 'visitor.turnstone',
    since: '1.3',
    name: 'Tournepierre à collier',
    latin: 'Arenaria interpres',
    decors: { 'bg.shore': 'PC' },
    rarity: 'PC',
    night: false,
    months: [8, 9, 10, 11, 12, 1, 2, 3, 4, 5],
    season: 'Août à mai',
    anecdote:
      "Il porte bien son nom : du bout du bec, il retourne les galets et les algues pour surprendre les petites bêtes cachées dessous. L'été, il part nicher dans le Grand Nord.",
    signature: { wave: 'sine', notes: [[2300, 1900, 45, 45]], repeat: 6, vibratoHz: 0 },
  },
  {
    id: 'visitor.egret',
    since: '1.3',
    name: 'Aigrette garzette',
    latin: 'Egretta garzetta',
    decors: { 'bg.shore': 'PC', 'bg.pond': 'R' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "On la reconnaît à ses doigts jaunes au bout de pattes noires. Au XIXe siècle, ses longues plumes ornaient les chapeaux : elle faillit disparaître de nos régions avant d'être protégée.",
    signature: { wave: 'noise', notes: [[900, 900, 280, 0]], repeat: 1, vibratoHz: 0 },
  },
  {
    id: 'visitor.heron',
    since: '1.3',
    name: 'Héron cendré',
    latin: 'Ardea cinerea',
    decors: { 'bg.pond': 'PC', 'bg.shore': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "En vol, il replie son cou en S, alors que les cigognes et les grues le gardent tendu. À l'affût, il peut rester immobile de longues minutes avant de harponner un poisson.",
    signature: { wave: 'noise', notes: [[1000, 1000, 400, 0]], repeat: 1, vibratoHz: 0 },
  },
  {
    id: 'visitor.puffin',
    since: '1.3',
    name: 'Macareux moine',
    latin: 'Fratercula arctica',
    decors: { 'bg.shore': 'R' },
    rarity: 'R',
    night: false,
    months: [4, 5, 6, 7],
    season: 'Avril à juillet',
    anecdote:
      "Son bec n'est aussi coloré qu'à la saison des nids : il en perd ensuite les plaques vives. En France, il niche en Bretagne, surtout aux Sept-Îles : c'est pour le protéger que la LPO est née en 1912.",
    signature: { wave: 'triangle', notes: [[320, 430, 420, 80], [430, 300, 480, 0]], repeat: 1, vibratoHz: 14 },
  },
  {
    id: 'visitor.chough',
    since: '1.3',
    name: 'Chocard à bec jaune',
    latin: 'Pyrrhocorax graculus',
    decors: { 'bg.mountain': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Acrobate des cimes, il joue en bande dans les courants d'air et vient chercher les miettes des randonneurs. Son bec jaune et court le distingue de son cousin le crave, au long bec rouge.",
    signature: { wave: 'sine', notes: [[4200, 2900, 240, 160]], repeat: 3, vibratoHz: 24 },
  },
  {
    id: 'visitor.nutcracker',
    since: '1.3',
    name: 'Cassenoix moucheté',
    latin: 'Nucifraga caryocatactes',
    decors: { 'bg.mountain': 'C' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "À l'automne, il enterre des dizaines de milliers de pignons de pin cembro et en retrouve la plupart, même sous la neige. Les graines oubliées donnent de nouveaux arbres.",
    signature: { wave: 'noise', notes: [[1800, 1800, 45, 20]], repeat: 14, vibratoHz: 0 },
  },
  {
    id: 'visitor.snowfinch',
    since: '1.3',
    name: 'Niverolle alpine',
    latin: 'Montifringilla nivalis',
    decors: { 'bg.mountain': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "On l'a longtemps appelée « pinson des neiges », mais elle est de la famille des moineaux. Elle vit au-dessus des derniers arbres et y reste même en plein hiver.",
    signature: { wave: 'triangle', notes: [[2400, 2700, 110, 130]], repeat: 3, vibratoHz: 0 },
  },
  {
    id: 'visitor.accentor',
    since: '1.3',
    name: 'Accenteur alpin',
    latin: 'Prunella collaris',
    decors: { 'bg.mountain': 'PC' },
    rarity: 'PC',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Peu farouche, il s'approche volontiers des refuges, surtout l'hiver. Au printemps, il vit en petits groupes de plusieurs mâles et plusieurs femelles, qui partagent le même territoire.",
    signature: { wave: 'sine', notes: [[3200, 2800, 150, 90]], repeat: 3, vibratoHz: 26 },
  },
  {
    id: 'visitor.ringouzel',
    since: '1.3',
    name: 'Merle à plastron',
    latin: 'Turdus torquatus',
    decors: { 'bg.mountain': 'PC' },
    rarity: 'PC',
    night: false,
    months: [4, 5, 6, 7, 8, 9],
    season: 'Avril à septembre',
    anecdote:
      "Ce cousin montagnard du merle noir porte un croissant blanc sur la poitrine, plus net chez le mâle. Il passe l'hiver autour de la Méditerranée et revient au printemps, quand la neige fond.",
    signature: { wave: 'sine', notes: [[2200, 2150, 170, 100]], repeat: 4, vibratoHz: 0 },
  },
  {
    id: 'visitor.wallcreeper',
    since: '1.3',
    name: 'Tichodrome échelette',
    latin: 'Tichodroma muraria',
    decors: { 'bg.mountain': 'R' },
    rarity: 'R',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Il grimpe les parois en entrouvrant sans cesse ses ailes rouge carmin, comme un papillon. L'hiver, il descend dans les vallées, et parfois jusque sur les murs d'un château ou d'une cathédrale.",
    signature: { wave: 'sine', notes: [[2200, 2800, 220, 80], [2800, 3600, 260, 70], [3600, 3000, 320, 0]], repeat: 1, vibratoHz: 0 },
  },
  {
    id: 'visitor.hoopoe',
    since: '1.3',
    name: 'Huppe fasciée',
    latin: 'Upupa epops',
    decors: { 'bg.meadow': 'PC', 'bg.orchard': 'R' },
    rarity: 'PC',
    night: false,
    months: [4, 5, 6, 7, 8],
    season: 'Avril à août',
    anecdote:
      "Son nom latin imite son chant, un doux « oup-oup-oup » qui porte loin. Elle dresse sa huppe quand elle se pose ou s'inquiète, et fouille le sol de son long bec courbe.",
    signature: { wave: 'sine', notes: [[540, 520, 130, 100]], repeat: 3, vibratoHz: 0 },
  },
  {
    id: 'visitor.treecreeper',
    since: '1.3',
    name: 'Grimpereau des jardins',
    latin: 'Certhia brachydactyla',
    decors: { 'bg.woods': 'C', 'bg.orchard': 'PC' },
    rarity: 'C',
    night: false,
    months: ALL_YEAR,
    season: "Toute l'année",
    anecdote:
      "Il monte le long des troncs en spirale, appuyé sur sa queue raide, puis redescend d'un coup d'aile au pied de l'arbre suivant. Contrairement à la sittelle, il ne descend pas la tête en bas.",
    signature: { wave: 'sine', notes: [[6000, 5800, 90, 80], [5600, 5400, 90, 80], [5200, 6200, 110, 30], [6400, 6000, 90, 0]], repeat: 1, vibratoHz: 0 },
  },
  {
    id: 'visitor.barnowl',
    since: '1.3',
    name: 'Effraie des clochers',
    latin: 'Tyto alba',
    decors: { 'bg.orchard': 'R', 'bg.meadow': 'R', 'bg.shore': 'R' },
    rarity: 'R',
    night: true,
    months: ALL_YEAR,
    secret: true,
    season: "Toute l'année, la nuit (22 h - 7 h)",
    anecdote:
      'Elle ne hulule pas : elle souffle et lance des cris rauques. Ses oreilles, placées à des hauteurs différentes sous son masque en cœur, lui permettent de repérer une souris dans le noir complet.',
    signature: { wave: 'noise', notes: [[2600, 2600, 1000, 0]], repeat: 1, vibratoHz: 0 },
  },
  {
    id: 'visitor.owl',
    name: 'Chouette hulotte',
    latin: 'Strix aluco',
    decors: { 'bg.orchard': 'R', 'bg.pond': 'R', 'bg.woods': 'R', 'bg.meadow': 'R', 'bg.window': 'R', 'bg.mountain': 'R' }, // never on the beach
    rarity: 'R',
    night: true,
    months: ALL_YEAR,
    secret: true,
    season: "Toute l'année, la nuit (22 h - 7 h)",
    anecdote:
      "Le fameux « hou-hou-hou » est le chant du mâle ; le « kiwitt » aigu est surtout lancé par la femelle. Leur duo est souvent pris pour le cri d'un seul oiseau.",
    signature: {
      wave: 'sine',
      notes: [[420, 400, 500, 300], [400, 380, 900, 600], [1800, 2600, 250, 0]],
      repeat: 1,
      vibratoHz: 6,
    },
  },
];
