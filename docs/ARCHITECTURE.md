# Wazo — architecture et répartition du code

Complète [TECH.md](TECH.md) (contraintes, formats) et [GDD.md](GDD.md) (règles, chiffres). Chaque dossier a un **propriétaire** pendant la construction du MVP : on ne modifie pas le dossier d'un autre ; si un contrat doit changer, on le signale au PM.

## Vue d'ensemble

```
            ┌──────────── src/main.js (démarrage) ────────────┐
            │                                                 │
   src/scenes/  src/ui/  ── utilisent ──►  src/core/  (moteur : rendu, sprites, entrées, audio, stockage)
            │                                 ▲
            └──── act()/tick() ───► src/game/ │ (règles PURES, sans DOM)  ◄── src/data/ (contenu, réglages, textes)
                                              └── src/data/sprites.js (registre + placeholders)
   src/minigames/  ── interface MinigameHost ──► fournie par src/scenes/
```

| Dossier | Propriétaire (MVP) | Rôle |
| --- | --- | --- |
| `src/core/` | Dev Moteur | boucle, canvas/échelle, assets + placeholders + recoloration + ancres, animateur, gestes, audio WebAudio, accès `localStorage` |
| `src/data/sprites.js` | Dev Moteur | registre de **tous** les sprites du GDD §6 + peintres de placeholders |
| `src/game/` | Dev Systèmes | état, règles, temps, aléatoire seedé, sauvegarde/migrations (logique) |
| `src/data/` (sauf sprites.js) | Dev Systèmes | `tuning.js`, `colors.js`, `items.js`, `decors.js`, `visitors.js`, `quests.js`, `events.js`, `unlocks.js`, `texts.js`, `secrets.js` |
| `tests/` | Dev Systèmes (puis tous) | `node --test` |
| `src/scenes/`, `src/ui/`, `src/main.js`, `index.html`, `css/`, `sw.js`, `manifest.webmanifest`, `icons/` | Dev Jeu & UI (phase 2) | intégration, scènes, panneaux HTML, onboarding, PWA |
| `src/minigames/` | Dev Mini-jeux (phase 2) | Pluie de baies, Chant en écho, Cache-cache, Jeu des paires (v1.1) ; modes Normal et Défi |
| `tools/`, `art/`, `assets/`, `docs/ASSETS.md` | Tech-Art | pipeline Aseprite |

## Contrat 1 — logique de jeu (`src/game/`)

Pure, sans DOM, sans `Date.now()` ni `Math.random()` cachés : `now` (ms epoch) et l'aléatoire viennent des paramètres ou du RNG seedé de l'état.

```js
// src/game/store.js — point d'entrée unique pour scènes et UI
createGame({ now, seed })            // → state neuf (avant onboarding : state.phase = 'egg')
loadGame(jsonText, now)              // → { state, events } : migrations + progression hors-ligne + nouveau jour
serialize(state)                     // → texte JSON (version incluse)
act(state, action, now)              // → events[] ; MUTE state. Toute action joueuse passe par ici.
tick(state, now)                     // → events[] ; appelé ~toutes les 10 s : besoins, bascule de jour, fin de mangeoire, événements datés
// Sélecteurs (lecture seule) : getMood, getLevel, getLevelProgress, isUnlocked, getQuests, getShop,
// getEligibleVisitors / pickVisitor(state, now, rand), getActiveEvents, getSeason, getPeriod, getVoice(state), etc.
// v1.1 : getWeekly / weeklyEffect, getPlanter, getMedals, getHello, concertCast, getVisitorCheckSec, getProps,
// getPlayMenu (modes Défi, médailles), getTreasures (2 étagères, trésors exposés), getSouvenirs, getCarnet.
```

Modules v1.1 : `weekly.js` (défi de la semaine, thèmes dans `src/data/weekly.js`), `garden.js` (jardinière, herbier), `medals.js` (médailles des mini-jeux) ; formules des mini-jeux par mode dans `minigame-rules.js` (`berriesParams(mode, weeklyEffect)`, `echoParams`, `hideParams`, `pairsParams`, `minigameBaseSeeds`). Simulation de 90 jours : `tests/game-sim90.test.js`.

- `action` = `{ type, ...params }`. Types attendus (liste à tenir à jour dans `src/game/actions.js`, avec JSDoc) : onboarding (`hatch`, `chooseRobe`, `setName`, `placeNest`, `finishOnboarding`), soins (`pet`, `feed`, `bath`, `whistle`, `featherCatch`, `featherEnd`, `trick`, `cuddle`), progression (`claimNest`, `observe`, `minigameEnd`, `claimEvent`, `claimQuestBonus`), boutique/style (`buy`, `setColor`, `equip`, `setDecor`, `setPerch`, `fillFeeder`), options (`rename`, `setSetting`, `setPronoun`).
- `event` = `{ type, ...data }` que scènes/UI traduisent en animations, sons, popups. Exemples : `friendship`, `levelUp {level, unlocks}`, `seeds {amount, reason}`, `refused {reason}` (ex. rassasié), `favoriteFood`, `questProgress`, `questDone`, `allQuestsDone`, `newSpecies`, `stamp`, `item {kind,id}`, `molt`, `letter`, `reunion`, `daysTogether {count, gift}`, `newDay`, `eventStart {id}`, `capReached`. Liste exhaustive tenue dans `src/game/events.js`.
- Textes affichés : clés dans `src/data/texts.js` avec gabarits `{name}`, `{il}`/`{elle}`, etc. Une fonction `t(key, vars, state)` les résout (accords selon `state.bird.pronoun`).
- Utilitaires partagés (utilisables par tous, y compris `src/core/`) : `src/game/rng.js` (`mulberry32`, `hashString`, `pickWeighted`), `src/game/time.js` (`dayKey(now)` avec bascule à 4 h, `getPeriod`, `getSeason`, mois…).

## Contrat 2 — moteur (`src/core/`)

```js
// assets.js
await loadAssets(registry, { base: './assets/' })   // lit manifest.json ; vrai PNG+JSON sinon placeholder
getSprite(id)                     // → { id, frameW, frameH, frames:[{ms}], tags:{ name:{from,to,dir} }, image, anchors? }
getRecolored(id, ramps)           // ramps = { body:[clair,moyen,sombre], wing:[...], belly:[...], accent:[...] } (hex) — mis en cache
spriteDataURL(id, frame = 0, ramps?) // pour les icônes HTML (img src)
// animator.js
new Animator(sprite).play(tag, { loop = true, onEnd }) ; .update(dtMs) ; .frame ; .tag ; .done
// renderer.js
createScreen(canvasEl, { ui })    // monde 180×320 logiques en plein écran (TECH.md « Rendu »), retourne { ctx, view, world, rect,
                                  //   drawFrame(draw), worldBox(), toLogical(clientX, clientY), onResize(cb) } ; computeLayout() pur, testé
drawSprite(ctx, sprite, frame, x, y, { flip = false, alpha = 1 })   // x,y = coin haut-gauche, entiers
drawAnchored(ctx, accSprite, anchorPoint, birdX, birdY, flip)       // accessoire posé sur l'ancre (TECH.md)
capturePNG(canvas, scale = 4)     // → Promise<Blob> PNG agrandi au plus proche voisin (mode photo, v1.1)
shareOrDownload(blob, filename, { title })  // → 'shared'|'downloaded'|'cancelled' ; à appeler depuis un geste (bouton « Partager »)
photoFilename(name, date)         // → 'wazo-{nom}-{AAAA-MM-JJ}.png' ; rien n'est envoyé sur le réseau
// input.js
createGestures(canvasEl, screen, thresholds)  // émet { type:'tap'|'press'|'longpress'|'rubstart'|'rub'|'rubend'|'dragstart'|'drag'|'dragend', x, y, dx, dy, t }
// audio.js
audio.unlock() ; audio.setVolumes({ sfx, ambience, music }) ; audio.voice(kind, f0) ; audio.melody(notes, f0) ;
audio.note(hz, ms) ; audio.sfx(name) ; audio.visitorCall(signature) ; audio.ambience(decorId | null, { night, season, rain })
// v1.1 : bus musique (défaut 0,25) ; audio.setMusicDuck(mult) (×0,5 pendant les mini-jeux)
audio.music(config | null)        // musique de fond générative (GDD §4.13), défauts MUSIC_DEFAULTS ; coupure de nuit = music(null) par l'appelant
audio.musicBox(steps, { f0, tempo, loop, gain, onEnd })   // boîte à musique pentatonique → { stop(), playing }
audio.sequence(items, { gap, onStep })  // Grand Concert : items { call } | { melody, f0 } | { voice, f0 } | { note } | { wait }, option at → { totalMs, done, stop() }
//   signature (données de src/data/visitors.js) = { wave: 'sine'|'triangle'|'square'|'noise',
//     notes: [[hzDébut, hzFin, durMs, silenceAprèsMs], ...], repeat = 1, vibratoHz = 0 }
//   'noise' : bruit filtré passe-bande centré sur hzDébut. Générique : le moteur ne connaît aucune espèce.
//   sfx names : 'click', 'buy', 'levelUp', 'seeds', 'splash', 'pop', 'whoosh', 'bell', 'error', 'shutter', 'flip'
//   ambiances : une par décor, dont 'window' (Rebord : feu, crépitements, grillons la nuit ; rain = pluie sur la vitre)
//   voice kinds : 'piou', 'chirp', 'trill', 'sulk', 'yawn'
// loop.js
startLoop({ update(dtMs), render() })     // rAF, dt borné à 100 ms, pause quand l'onglet est caché
// storage.js
readSave() ; writeSave(text) ; requestPersist()   // clé 'wazo.save'
```

Page de contrôle : `index.html?debug=sprites` affiche la galerie de tous les sprites (placeholders ou vrais), animés, avec un sélecteur de palettes — sert à la revue graphique.

## Contrat 3 — mini-jeux (`src/minigames/<id>.js`)

```js
export default {
  id: 'berries',                       // 'berries' | 'echo' | 'hide'
  create(host) {                       // appelé au lancement d'une partie
    return {
      update(dtMs) {}, render(ctx) {},  // ctx = contexte 2D 180×320 logiques
      pointer(evt) {},                  // gestes de input.js (coordonnées logiques)
      pause() {}, resume() {}, destroy() {},
    };
  },
};
// host (fourni par la scène qui lance le mini-jeu) :
// host.width, host.height (180, 320)
// host.drawBackground(ctx)            décor courant assombri de 25 %
// host.bird                           { sprite (recoloré, pour new Animator), equip: {head, neck}, voiceF0 }
// host.drawBird(ctx, footX, footY, frame, { flip = false, shadow = true })
//                                     dessine l'oiseau recoloré + ses accessoires, pieds au point donné (x-24, y-46)
// host.sprites                        getSprite / getRecolored
// host.audio                          core/audio
// host.tuning                         src/data/tuning.js
// host.rand()                         aléatoire (non seedé, la partie n'a pas à être reproductible)
// host.setHud({ left, right, message })  texte du HUD HTML (score, temps/manche) ; message = ligne courte centrée, '' la masque
// host.bird.name, host.bird.pronoun   pour les gabarits {name} des messages
// host.mode                           'normal' | 'challenge' (v1.1 : mode Défi, GDD §4.4)
// host.collection                     { species: [ids observés], treasures: [ids possédés], foods: [ids] } (faces du Jeu des paires)
// host.signature(speciesId)           signature sonore d'une espèce (pour audio.visitorCall), ou null
// host.decor                          (facultatif) id du décor courant ; Cache-cache pose ses pots sur sa ligne points.pots (src/data/decors.js)
// host.end({ completed, score, rounds, found, moves })   fin de partie (moves : Jeu des paires, nombre de coups) → la scène appelle act(state, {type:'minigameEnd', game:id, result}) puis affiche l'écran de résultat
```

Les gains (graines, plafonds journaliers, amitié, besoins) sont calculés **uniquement** par `src/game/` à partir de `result`.

- Registre : `src/minigames/index.js` exporte `MINIGAMES = { berries, echo, hide, pairs }`.
- La scène envoie `act(state, { type: 'minigameEnd', game, mode, result })` ; gains, médailles et records par mode sont calculés dans `src/game/`.
- Banc d'essai : `index.html?debug=minigame&game=berries` → `src/main.js` fait `import('./debug/minigame-harness.js')` puis appelle son export par défaut `run({ canvas, ui })` ; le banc crée lui-même écran, boucle, gestes et un host factice.
