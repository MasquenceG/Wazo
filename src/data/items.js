// Wazo — items (GDD §4.5, §4.6, §4.8, §4.12). Data only.
// Ids are the sprite ids of src/data/sprites.js (icons reuse the sprites), except
// SPECIALS which carry an `icon` field ('spriteId' or 'spriteId:tag').

// Foods. price 0 = free and unlimited ; price null = never sold.
// treat: one of the 4 treats (favorite food candidates, nest finds, quest bonus).
// funWinter: fun instead of `fun` during winterMonths.
// event: only sold while that calendar event is active.
// friendship: friendship points given outside daily caps (cake).
export const FOODS = [
  { id: 'item.seedmix', name: 'Mélange de graines', price: 0, satiety: 20, fun: 0, treat: false, free: true },
  { id: 'item.apple', name: 'Quartiers de pomme', price: 5, satiety: 30, fun: 3, treat: true },
  { id: 'item.sunflower', name: 'Tournesol décortiqué', price: 6, satiety: 35, fun: 2, treat: true },
  { id: 'item.raspberry', name: 'Framboises', price: 8, satiety: 30, fun: 6, treat: true },
  { id: 'item.suet', name: 'Boule de graisse', price: 12, satiety: 50, fun: 4, funWinter: 10, winterMonths: [12, 1, 2], treat: true },
  { id: 'item.cookie', name: 'Biscuit cannelle', price: 10, satiety: 35, fun: 8, treat: false, event: 'winter' },
  { id: 'item.cake', name: 'Gâteau', price: null, satiety: 40, fun: 20, treat: false, friendship: 20 },
  { id: 'item.crepe', name: 'Crêpe', price: 8, satiety: 40, fun: 10, treat: false, event: 'candlemas' },
];

export const TREATS = ['item.apple', 'item.sunflower', 'item.raspberry', 'item.suet'];

// Supplies (v1.1): consumables that are not meals. Inventory state.supplies (id -> qty),
// never in the meal tray. Bought 1-99 at a time like foods.
// use: 'bath' (used by the next bath) | 'feeder' (choice when tapping the feeder) | 'planter' (sowing)
export const SUPPLIES = [
  { id: 'item.bubbles', name: 'Bain moussant', price: 15, level: 4, use: 'bath' },
  { id: 'item.feast', name: "Festin d'oiseaux", price: 50, level: 7, use: 'feeder' },
  { id: 'seed.sunflower', name: 'Sachet de tournesol', price: 40, level: 9, use: 'planter', plant: 'sunflower' },
  { id: 'seed.teasel', name: 'Sachet de cardère', price: 50, level: 9, use: 'planter', plant: 'teasel' },
  { id: 'seed.holly', name: 'Sachet de houx', price: 60, level: 9, use: 'planter', plant: 'holly' },
  { id: 'seed.elder', name: 'Sachet de sureau', price: 60, level: 9, use: 'planter', plant: 'elder' },
];

// Plants of the planter. attracts: visitor id -> weight multiplier while the plant is in bloom (stage 3).
// fact: herbarium page (verified).
export const PLANTS = [
  {
    id: 'sunflower',
    name: 'Tournesol',
    seed: 'seed.sunflower',
    attracts: { 'visitor.bluetit': 3, 'visitor.greattit': 3, 'visitor.chaffinch': 3, 'visitor.brambling': 3, 'visitor.goldfinch': 3 },
    fact: 'Ses graines riches en huile font partie des préférées des mésanges et des pinsons.',
  },
  {
    id: 'teasel',
    name: 'Cardère',
    seed: 'seed.teasel',
    attracts: { 'visitor.goldfinch': 4 },
    fact: "Le chardonneret est l'un des rares oiseaux dont le bec fin peut aller chercher les graines au fond de ses têtes épineuses.",
  },
  {
    id: 'holly',
    name: 'Houx',
    seed: 'seed.holly',
    attracts: { 'visitor.blackbird': 3, 'visitor.fieldfare': 3 },
    fact: "Ses baies rouges restent sur l'arbuste une bonne partie de l'hiver et nourrissent merles et grives quand la nourriture se fait rare.",
  },
  {
    id: 'elder',
    name: 'Sureau',
    seed: 'seed.elder',
    attracts: { 'visitor.blackcap': 3, 'visitor.starling': 3, 'visitor.blackbird': 3 },
    fact: "À la fin de l'été, les fauvettes à tête noire se gavent de ses baies noires pour faire des réserves avant leur long voyage vers le sud.",
  },
];

// Unique objects bought once (state.owned.specials). requires: id to own before it can be bought
// (hidden in the shop until then, and once owned). icon: 'spriteId' or 'spriteId:tag'.
export const SPECIALS = [
  { id: 'special.musicbox', name: 'Boîte à musique', price: 800, level: 16, icon: 'fx.note' },
  { id: 'special.birdhouse1', name: 'Nichoir : les planches', price: 500, level: 15, icon: 'prop.birdhouse:planks', step: 1 },
  { id: 'special.birdhouse2', name: 'Nichoir : le toit', price: 700, level: 15, requires: 'special.birdhouse1', icon: 'prop.birdhouse:roof', step: 2 },
  { id: 'special.birdhouse3', name: 'Nichoir : la finition', price: 800, level: 15, requires: 'special.birdhouse2', icon: 'prop.birdhouse:done', step: 3 },
];

// Accessories: 16x16 sprites drawn on the head / neck anchor.
// the: name with its article, for sentences ("Mets-moi la casquette-gland !").
// source: 'start' | 'shop' (price + level) | 'days' | 'event' | 'carnet' | 'level'
//   | 'weekly' (weekly = id of the theme) | 'secret' (date 'MM-DD' of src/data/secrets.js:
//     NEVER shown, not even as a silhouette, until owned)
export const ACCESSORIES = [
  { id: 'acc.head.fluff', name: 'Épi de duvet', the: "l'épi de duvet", slot: 'head', source: 'start' },
  { id: 'acc.head.acorn', name: 'Casquette-gland', the: 'la casquette-gland', slot: 'head', source: 'shop', price: 120, level: 2 },
  { id: 'acc.head.straw', name: 'Chapeau de paille', the: 'le chapeau de paille', slot: 'head', source: 'shop', price: 150, level: 2 },
  { id: 'acc.head.wool', name: 'Bonnet de laine', the: 'le bonnet de laine', slot: 'head', source: 'shop', price: 180, level: 4 },
  { id: 'acc.head.beret', name: "Béret d'artiste", the: "le béret d'artiste", slot: 'head', source: 'shop', price: 220, level: 6 },
  { id: 'acc.head.bow', name: 'Petit nœud', the: 'le petit nœud', slot: 'head', source: 'days', days: 3 },
  { id: 'acc.head.daisies', name: 'Couronne de pâquerettes', the: 'la couronne de pâquerettes', slot: 'head', source: 'days', days: 30, event: 'swallows' },
  { id: 'acc.head.holly', name: 'Couronne de houx', the: 'la couronne de houx', slot: 'head', source: 'event', event: 'winter' },
  { id: 'acc.head.pumpkin', name: 'Chapeau citrouille', the: 'le chapeau citrouille', slot: 'head', source: 'event', event: 'pumpkins' },
  { id: 'acc.head.party', name: 'Chapeau de fête', the: 'le chapeau de fête', slot: 'head', source: 'event', event: 'birthday' },
  { id: 'acc.neck.berries', name: 'Collier de baies', the: 'le collier de baies', slot: 'neck', source: 'shop', price: 100, level: 2 },
  { id: 'acc.neck.bowtie', name: 'Nœud papillon', the: 'le nœud papillon', slot: 'neck', source: 'shop', price: 120, level: 2 },
  { id: 'acc.neck.polka', name: 'Foulard à pois', the: 'le foulard à pois', slot: 'neck', source: 'shop', price: 160, level: 5 },
  { id: 'acc.neck.scarf', name: 'Écharpe tricotée', the: "l'écharpe tricotée", slot: 'neck', source: 'shop', price: 180, level: 3 },
  { id: 'acc.neck.bell', name: 'Clochette', the: 'la clochette', slot: 'neck', source: 'days', days: 14, jingleOnHop: true },
  { id: 'acc.neck.heart', name: 'Nœud cœur', the: 'le nœud cœur', slot: 'neck', source: 'event', event: 'valentine' },
  { id: 'acc.neck.binoculars', name: 'Jumelles', the: 'les jumelles', slot: 'neck', source: 'carnet', species: 10 },
  { id: 'acc.neck.medal', name: "Médaille d'amitié", the: "la médaille d'amitié", slot: 'neck', source: 'level', level: 10 },
  // v1.1
  { id: 'acc.head.earmuffs', name: 'Cache-oreilles', the: 'le cache-oreilles', slot: 'head', source: 'shop', price: 260, level: 8 },
  { id: 'acc.head.tophat', name: 'Haut-de-forme', the: 'le haut-de-forme', slot: 'head', source: 'shop', price: 500, level: 16 },
  { id: 'acc.head.tiara', name: 'Diadème', the: 'le diadème', slot: 'head', source: 'shop', price: 600, level: 18 },
  { id: 'acc.head.note', name: 'Barrette note de musique', the: 'la barrette note de musique', slot: 'head', source: 'weekly', weekly: 'song' },
  { id: 'acc.head.lilypad', name: 'Chapeau nénuphar', the: 'le chapeau nénuphar', slot: 'head', source: 'weekly', weekly: 'pond' },
  { id: 'acc.head.mushroom', name: 'Chapeau-champignon', the: 'le chapeau-champignon', slot: 'head', source: 'weekly', weekly: 'woods' },
  { id: 'acc.head.poppy', name: 'Fleur de coquelicot', the: 'la fleur de coquelicot', slot: 'head', source: 'weekly', weekly: 'meadow' },
  { id: 'acc.head.catears', name: 'Oreilles de chat', the: 'les oreilles de chat', slot: 'head', source: 'secret', date: '05-15' },
  { id: 'acc.head.xmasstar', name: 'Étoile de Noël', the: "l'étoile de Noël", slot: 'head', source: 'secret', date: '12-25' },
  { id: 'acc.head.crown', name: "Couronne d'or", the: "la couronne d'or", slot: 'head', source: 'level', level: 20 },
  { id: 'acc.neck.pearls', name: 'Collier de perles', the: 'le collier de perles', slot: 'neck', source: 'shop', price: 320, level: 11 },
  { id: 'acc.neck.cape', name: 'Petite cape', the: 'la petite cape', slot: 'neck', source: 'shop', price: 380, level: 14 },
  { id: 'acc.neck.clover', name: 'Pendentif trèfle', the: 'le pendentif trèfle', slot: 'neck', source: 'days', days: 60 },
  { id: 'acc.neck.locket', name: 'Médaillon souvenir', the: 'le médaillon souvenir', slot: 'neck', source: 'days', days: 90 },
];

// Treasures of the nest, on two shelves (shelf 1 complete -> swatch 'pearl' ; shelf 2 complete
// -> tuning.treasureShelves[2]). rarity: C (common) | PC (uncommon) | R (rare).
// nest: false = exclusive, never drawn by the nest nor by { kind: 'treasure' } rewards.
// phrase: said by the bird in the treasure box.
export const TREASURES = [
  { id: 'treasure.pebble', name: 'Galet tout rond', rarity: 'C', shelf: 1, phrase: "Il est tout doux. Je l'ai trouvé près de la clôture !" },
  { id: 'treasure.acorn', name: 'Gland verni', rarity: 'C', shelf: 1, phrase: "Il brille comme s'il était ciré. Joli, non ?" },
  { id: 'treasure.shell', name: "Coquille d'escargot", rarity: 'C', shelf: 1, phrase: "Personne n'habitait dedans, promis !" },
  { id: 'treasure.twig', name: 'Brindille fourchue', rarity: 'C', shelf: 1, phrase: 'Parfaite pour consolider le nid.' },
  { id: 'treasure.button', name: 'Bouton nacré', rarity: 'PC', shelf: 1, phrase: 'Il brillait au soleil, au bord du chemin.' },
  { id: 'treasure.marble', name: 'Bille de verre', rarity: 'PC', shelf: 1, phrase: 'Regarde, il y a un arc-en-ciel dedans !' },
  { id: 'treasure.ribbon', name: 'Ruban rouge', rarity: 'PC', shelf: 1, phrase: "Il flottait dans la haie. Je l'ai démêlé du bout du bec." },
  { id: 'treasure.jayfeather', name: 'Plume de geai', rarity: 'PC', shelf: 1, phrase: "Un geai l'a perdue en passant. Elle est si bleue !" },
  { id: 'treasure.thimble', name: 'Dé à coudre', rarity: 'PC', shelf: 1, phrase: 'Un tout petit chapeau… mais pour qui ?' },
  { id: 'treasure.seaglass', name: 'Verre de mer poli', rarity: 'R', shelf: 1, phrase: 'Il vient de très loin. De la mer, peut-être ?' },
  { id: 'treasure.clover', name: 'Trèfle à quatre feuilles', rarity: 'R', shelf: 1, phrase: 'Quatre feuilles ! Ça porte bonheur, tu sais.' },
  { id: 'treasure.key', name: 'Petite clé dorée', rarity: 'R', shelf: 1, phrase: "Je me demande bien ce qu'elle ouvre…" },
  // v1.1 — second shelf
  { id: 'treasure.hazelnut', name: 'Noisette creuse', rarity: 'C', shelf: 2, phrase: "Un écureuil l'a vidée… mais la coquille est parfaite !" },
  { id: 'treasure.leaf', name: 'Feuille dorée', rarity: 'C', shelf: 2, phrase: "Elle est tombée toute seule, juste devant moi. Un cadeau de l'automne." },
  { id: 'treasure.bead', name: 'Perle de bois', rarity: 'PC', shelf: 2, phrase: "Elle roulait dans l'herbe. Je l'ai rattrapée du bout du bec !" },
  { id: 'treasure.bottlecap', name: 'Capsule brillante', rarity: 'PC', shelf: 2, phrase: "Elle brille comme une petite lune. Je n'ai pas pu résister." },
  { id: 'treasure.eggshell', name: "Coquille d'œuf bleu", rarity: 'PC', shelf: 2, phrase: "Un éclat d'œuf de grive, bleu comme le ciel. Le poussin est parti depuis longtemps !" },
  { id: 'treasure.ammonite', name: 'Petite ammonite', rarity: 'R', shelf: 2, phrase: "Un coquillage de pierre. Il a des millions d'années : plus vieux que le pommier !" },
  { id: 'treasure.amber', name: "Goutte d'ambre", rarity: 'R', shelf: 2, phrase: "De la résine d'arbre devenue pierre. On dirait du miel figé." },
  { id: 'treasure.compass', name: 'Boussole minuscule', rarity: 'R', shelf: 2, nest: false, phrase: 'Elle indique toujours le nord. Moi, je préfère la direction de chez toi.' },
  { id: 'treasure.owlfeather', name: 'Plume de chouette', rarity: 'R', shelf: 2, nest: false, phrase: "Elle est si douce qu'on ne l'entend pas voler. Comme la chouette !" },
  { id: 'treasure.snowglobe', name: 'Boule à neige miniature', rarity: 'R', shelf: 2, nest: false, phrase: 'Secoue-la : il neige sur un tout petit verger !' },
];
