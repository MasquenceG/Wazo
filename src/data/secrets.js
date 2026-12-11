// Wazo — secret dates of the PO (GDD §4.9 "Dates secrètes", event 'secret'). Data only.
//
// On each matching GAME day (every year), the bird brings a letter with the message
// (event 'secret', claimable once a year). The secret popup always comes last that day.
//
// Format of an entry:
//   {
//     month: 1-12, day: 1-31,          // date, every year
//     title: 'Un jour très spécial',    // popup / letter title
//     hello: 'Bonjour… {name}…',        // optional: replaces the welcome phrase of that game day
//     message: 'Texte libre…',          // paragraphs separated by \n\n ; supports {name}, {il}/{Il},
//                                       //   {e}, {masc|fém} (see texts.js)
//     giftAccessory: 'acc.head.bow',    // optional: accessory id of src/data/items.js
//                                       //   (a new accessory must also exist in items.js + sprites.js)
//     gifts: [...],                     // optional: extra rewards (format of unlocks.js)
//     fx: ['hearts'],                   // optional: scene effects all day (keys of events.js)
//     signed: true,                     // optional: the letter is signed « — {name} »
//   }
// The nickname « chatChoux » appears only in these two entries (hello + letter).

export const SECRETS = [
  {
    month: 5, day: 15, // anniversaire de la joueuse
    title: "C'est ton anniversaire !",
    hello: 'Bonjour, chatChoux ! {name} a une surprise pour toi.',
    message:
      "Joyeux anniversaire, chatChoux ! Tout le verger me l'a chuchoté ce matin : le pommier, le vent, et même le merle, qui a chanté faux mais de tout son cœur.\n\n" +
      "J'ai cherché le plus beau cadeau du monde… et j'ai eu une idée : aujourd'hui, je me déguise en petit chat, rien que pour toi. Miaou ? Euh… piou !\n\n" +
      'Je te souhaite une journée toute douce, pleine de rires, de câlins et de gâteau. Tu es mon rayon de soleil préféré.',
    giftAccessory: 'acc.head.catears',
    gifts: [{ kind: 'food', id: 'item.cake', qty: 1 }],
    fx: ['hearts', 'cake'],
    signed: true,
  },
  {
    month: 12, day: 25, // Noël
    title: 'Une lettre sous le sapin',
    hello: 'Bonjour, chatChoux ! {name} a une lettre pour toi.',
    message:
      "Joyeux Noël ! Cette nuit, j'ai guetté le ciel pour voir passer le traîneau… et je me suis endormi{e} sur ma branche, le bec dans les plumes.\n\n" +
      "Alors j'ai préparé mon cadeau moi-même : une étoile, comme celle tout en haut du sapin. Je la porterai rien que pour toi.\n\n" +
      "Merci pour les graines, les bains, les chansons, et pour ton doigt tout chaud quand il fait froid dehors. Le plus beau cadeau de mon hiver, c'est toi.",
    giftAccessory: 'acc.head.xmasstar',
    gifts: [{ kind: 'food', id: 'item.cookie', qty: 3 }],
    fx: [],
    signed: true,
  },
];
