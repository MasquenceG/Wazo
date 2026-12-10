// Wazo — secret dates of the PO (GDD §4.9 event 'secret', §9 question 4). Data only.
//
// Left empty on purpose: the PO fills it. On each matching GAME day (every year),
// the bird brings a letter with the message (event 'secret', claimable once a year).
//
// Format of an entry:
//   {
//     month: 1-12, day: 1-31,          // date, every year
//     title: 'Un jour très spécial',    // popup / letter title
//     message: 'Texte libre…',          // supports {name}, {il}/{Il}, {masc|fém} (see texts.js)
//     giftAccessory: 'acc.head.bow',    // optional: accessory id of src/data/items.js
//   }                                   //   (a new accessory must also exist in items.js + sprites.js)
//
// Example (commented out):
//   { month: 6, day: 21, title: 'Notre jour', message: "{name} a quelque chose à te dire : je t'aime !", giftAccessory: 'acc.neck.heart' },

export const SECRETS = [];
