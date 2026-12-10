// Wazo — items (GDD §4.5, §4.6, §4.8). Data only.
// Ids are the sprite ids of src/data/sprites.js (icons reuse the sprites).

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
];

export const TREATS = ['item.apple', 'item.sunflower', 'item.raspberry', 'item.suet'];

// Accessories: 16x16 sprites drawn on the head / neck anchor.
// the: name with its article, for sentences ("Mets-moi la casquette-gland !").
// source: 'start' | 'shop' (price + level) | 'days' | 'event' | 'carnet' | 'level'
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
];

// Treasures of the nest (collection of 12, complete -> swatch 'pearl').
// rarity: C (common) | PC (uncommon) | R (rare). phrase: said by the bird in the treasure box.
export const TREASURES = [
  { id: 'treasure.pebble', name: 'Galet tout rond', rarity: 'C', phrase: "Il est tout doux. Je l'ai trouvé près de la clôture !" },
  { id: 'treasure.acorn', name: 'Gland verni', rarity: 'C', phrase: "Il brille comme s'il était ciré. Joli, non ?" },
  { id: 'treasure.shell', name: "Coquille d'escargot", rarity: 'C', phrase: "Personne n'habitait dedans, promis !" },
  { id: 'treasure.twig', name: 'Brindille fourchue', rarity: 'C', phrase: 'Parfaite pour consolider le nid.' },
  { id: 'treasure.button', name: 'Bouton nacré', rarity: 'PC', phrase: 'Il brillait au soleil, au bord du chemin.' },
  { id: 'treasure.marble', name: 'Bille de verre', rarity: 'PC', phrase: 'Regarde, il y a un arc-en-ciel dedans !' },
  { id: 'treasure.ribbon', name: 'Ruban rouge', rarity: 'PC', phrase: "Il flottait dans la haie. Je l'ai démêlé du bout du bec." },
  { id: 'treasure.jayfeather', name: 'Plume de geai', rarity: 'PC', phrase: "Un geai l'a perdue en passant. Elle est si bleue !" },
  { id: 'treasure.thimble', name: 'Dé à coudre', rarity: 'PC', phrase: 'Un tout petit chapeau… mais pour qui ?' },
  { id: 'treasure.seaglass', name: 'Verre de mer poli', rarity: 'R', phrase: 'Il vient de très loin. De la mer, peut-être ?' },
  { id: 'treasure.clover', name: 'Trèfle à quatre feuilles', rarity: 'R', phrase: 'Quatre feuilles ! Ça porte bonheur, tu sais.' },
  { id: 'treasure.key', name: 'Petite clé dorée', rarity: 'R', phrase: "Je me demande bien ce qu'elle ouvre…" },
];
