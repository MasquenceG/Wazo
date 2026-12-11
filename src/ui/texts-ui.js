// Wazo — texts needed by the scenes / UI that are not (yet) in src/data/texts.js.
// To be moved into src/data/texts.js by the PM (same keys). tt() reads texts.js
// first, then this table, so moving a key changes nothing for the UI.

import { t, format, hasText, rawText } from '../game/text.js';

export const UI_TEXTS = {
  boot: {
    loading: 'Chargement…',
    rotate: 'Tourne ton téléphone : Wazo se joue en hauteur.',
    elsewhere: 'Wazo est ouvert dans un autre onglet. Pour ne rien perdre, cet onglet-ci se met en pause.',
    reload: 'Reprendre ici',
  },

  saveError: {
    title: 'Oh ! Ta sauvegarde ne se lit pas',
    intro: "Rien n'a été effacé : une copie de ta partie est gardée de côté sur cet appareil.",
    detail: 'Détail : {message}',
    exportHelp: 'Copie ce texte et garde-le précieusement : il pourra sans doute être réparé.',
    copy: 'Copier le texte',
    copied: 'Copié !',
    retry: 'Réessayer',
    restart: 'Recommencer une partie',
    restartConfirm1: "Recommencer une nouvelle partie ? Pense d'abord à copier le texte ci-dessus.",
    restartConfirm2: "Vraiment ? Tu repartiras de l'œuf (la copie illisible reste gardée de côté).",
    restartYes: 'Oui, recommencer',
  },

  tutorial: {
    tapToContinue: 'Touche pour continuer',
  },

  hud: {
    level: 'Niv. {level}',
  },

  care: {
    infinite: '∞',
    gauges: 'Comment va {name} ?',
  },

  play: {
    soon: 'Bientôt',
    soonText: 'Ce mini-jeu arrive bientôt !',
    fullGamesLeft: "Encore {n} {n:partie|parties} avec toutes les graines aujourd'hui.",
    fullGamesNone: "Les graines sont réduites pour aujourd'hui, mais on peut jouer pour le plaisir !",
    featherHelp: 'Une plume au bout d’un fil : promène-la devant {lui|elle} !',
    trickHelp: 'Touche un tour pour que {name} te le montre.',
  },

  minigames: {
    scoreRounds: 'Manches réussies : {n}',
    scoreFound: 'Trouvé : {n} / {max}',
    resultTitle: 'Partie terminée !',
  },

  feeder: {
    title: 'La mangeoire',
    help: 'Pleine, elle attire deux fois plus de visiteurs pendant 30 minutes.',
    active: 'Encore {min} min de festin pour les visiteurs.',
  },

  walk: {
    feederTitle: 'La mangeoire',
  },

  style: {
    worn: 'Porté',
    installed: 'Installé',
    pickColor: 'Choisis une teinte pour : {zone}',
  },

  carnet: {
    rarity: { C: 'Commun', PC: 'Peu commun', R: 'Rare' },
    rarityLabel: 'Rareté : {rarity}',
    stamped: 'Tampon plume !',
    back: 'Retour',
    playedThisMonth: '{n} {n:jour|jours} ensemble ce mois-ci',
    titlesLabel: 'Titres',
  },

  options: {
    homeTipIos: "Sur iPhone ou iPad : touche le bouton Partager, puis « Sur l'écran d'accueil ».",
    homeTipAndroid: "Sur Android : ouvre le menu ⋮ du navigateur, puis « Ajouter à l'écran d'accueil ».",
    homeTipInstalled: "Wazo est déjà sur ton écran d'accueil. Bravo !",
    renameValidate: 'Valider',
    exportShow: 'Afficher le texte',
    importButton: 'Importer ce texte',
    resetBackup: 'Une copie de la partie actuelle est gardée de côté sur cet appareil.',
    noGame: "Les autres options apparaissent une fois l'œuf éclos.",
  },
};

function lookup(node, key) {
  let cur = node;
  for (const part of String(key).split('.')) {
    if (cur == null || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

/**
 * Text of a key: src/data/texts.js first, then UI_TEXTS. Missing -> the key itself.
 * @param {string} key
 * @param {object} [vars]
 * @param {object} [state]
 */
export function tt(key, vars = {}, state = null) {
  if (hasText(key)) {
    const main = rawText(key);
    if (typeof main === 'string' || Array.isArray(main)) return t(key, vars, state);
  }
  let raw = lookup(UI_TEXTS, key);
  if (Array.isArray(raw)) {
    const n = raw.length;
    const v = Math.floor(Number(vars.variant) || 0);
    raw = raw[((v % n) + n) % n];
  }
  if (typeof raw !== 'string') return String(key);
  return format(raw, vars, state);
}
