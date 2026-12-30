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
| `src/core/` | Dev Moteur | boucle, canvas/échelle, assets + placeholders + recoloration + ancres, versions de saison des sprites (v1.2), animateur, gestes, audio WebAudio, accès `localStorage` |
| `src/data/sprites.js` | Dev Moteur | registre de **tous** les sprites du GDD §6 + peintres de placeholders |
| `src/game/` | Dev Systèmes | état, règles, temps, aléatoire seedé, sauvegarde/migrations (logique) |
| `src/data/` (sauf sprites.js) | Dev Systèmes | `tuning.js`, `colors.js`, `items.js`, `decors.js`, `visitors.js`, `quests.js`, `events.js`, `unlocks.js`, `texts.js`, `secrets.js`, `seasons.js` (v1.2) |
| `tests/` | Dev Systèmes (puis tous) | `node --test` |
| `src/scenes/`, `src/ui/`, `src/main.js`, `index.html`, `css/`, `sw.js`, `manifest.webmanifest`, `icons/` | Dev Jeu & UI (phase 2) | intégration, scènes, panneaux HTML, onboarding, PWA |
| `src/minigames/` | Dev Mini-jeux (phase 2) | Pluie de baies, Chant en écho, Cache-cache, Jeu des paires (v1.1) ; modes Normal et Défi ; L'œil du naturaliste, Nid douillet, Le Grand Voyage (v1.3, Normal seul) |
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

Modules v1.1 : `weekly.js` (défi de la semaine, thèmes dans `src/data/weekly.js`), `garden.js` (jardinière, herbier), `medals.js` (médailles des mini-jeux) ; formules des mini-jeux par mode dans `minigame-rules.js` (`berriesParams(mode, weeklyEffect)`, `echoParams`, `hideParams`, `pairsParams`, v1.3 : `quizParams`, `cozyParams`, `voyageParams` ; `minigameBaseSeeds`, `minigameMaxSeeds(game, mode)`). Simulation de 90 jours : `tests/game-sim90.test.js`.

Modules v1.3 : `src/game/partner.js` (règles pures du partenaire : `partnerVisitDue`, `getPartner`, actions `partnerVisit` et `namePartner`) et `src/scenes/partner-life.js` (`PartnerLife`, sa vie dans la scène principale : visites, moments à deux, sieste ; il lit la scène, ne bloque jamais une action et cède toujours la place). Sauvegarde v3 : `state.partner`, records `quiz` / `cozy` / `voyage`.

- `action` = `{ type, ...params }`. Types attendus (liste à tenir à jour dans `src/game/actions.js`, avec JSDoc) : onboarding (`hatch`, `chooseRobe`, `setName`, `placeNest`, `finishOnboarding`), soins (`pet`, `feed`, `bath`, `whistle`, `featherCatch`, `featherEnd`, `trick`, `cuddle`), progression (`claimNest`, `observe`, `minigameEnd`, `claimEvent`, `claimQuestBonus`), boutique/style (`buy`, `setColor`, `equip`, `setDecor`, `setPerch`, `fillFeeder`), options (`rename`, `setSetting`, `setPronoun`).
- `event` = `{ type, ...data }` que scènes/UI traduisent en animations, sons, popups. Exemples : `friendship`, `levelUp {level, unlocks}`, `seeds {amount, reason}`, `refused {reason}` (ex. rassasié), `favoriteFood`, `questProgress`, `questDone`, `allQuestsDone`, `newSpecies`, `stamp`, `item {kind,id}`, `molt`, `letter`, `reunion`, `daysTogether {count, gift}`, `newDay`, `eventStart {id}`, `capReached`. Liste exhaustive tenue dans `src/game/events.js`.
- Textes affichés : clés dans `src/data/texts.js` avec gabarits `{name}`, `{il}`/`{elle}`, etc. Une fonction `t(key, vars, state)` les résout (accords selon `state.bird.pronoun`).
- Utilitaires partagés (utilisables par tous, y compris `src/core/`) : `src/game/rng.js` (`mulberry32`, `hashString`, `pickWeighted`), `src/game/time.js` (`dayKey(now)` avec bascule à 4 h, `getPeriod`, `getSeason`, mois…).
- v1.2 : `getSeason(now)` devient **météorologique** (§ Saisons) ; `src/game/seasons.js` ajoute `seasonState(now, { date })` ; `getAmbience(state, now, { seasonDate })` renvoie en plus l'état de saison `nature` et les touches de saison (`snowCap`, `breath`, `puff`, `steam`, `windowWarm`).

## Contrat 2 — moteur (`src/core/`)

```js
// assets.js
await loadAssets(registry, { base: './assets/' })   // lit manifest.json ; vrai PNG+JSON sinon placeholder
getSprite(id)                     // → { id, frameW, frameH, frames:[{ms}], tags:{ name:{from,to,dir} }, image, anchors? }
getRecolored(id, ramps)           // ramps = { body:[clair,moyen,sombre], wing:[...], belly:[...], accent:[...] } (hex) — mis en cache
spriteDataURL(id, frame = 0, ramps?, season?) // pour les icônes HTML (img src) ; season (v1.2) : version de saison (vignettes de la Balade, Boutique), cache par id|frame|ramps|season.key
// seasonal.js (v1.2, § Saisons) — générique : reçoit données et état de saison en paramètres, n'importe ni src/data ni src/game/seasons
configureSeasonal({ keyColors, layers, layerOrder, regions })  // une fois au démarrage, par src/main.js (données de src/data/seasons.js et decors.js)
getSeasonalSprite(id, season)     // → sprite (même forme que getSprite) ; season null ou id non saisonnier → getSprite(id)
prepareSeasonal(ids, season)      // → Promise : prépare les versions de saison hors de la boucle (une par tâche de fond)
snowCapped(id, level)             // → sprite avec chapeau de neige généré (niveau 0-3 ; 0 → getSprite(id)), toutes frames, ancres conservées
// animator.js
new Animator(sprite).play(tag, { loop = true, onEnd }) ; .update(dtMs) ; .frame ; .tag ; .done
// renderer.js
createScreen(canvasEl, { ui })    // monde 180×320 logiques en plein écran (TECH.md « Rendu »), retourne { ctx, view, world, rect,
                                  //   drawFrame(draw), worldBox(), toLogical(clientX, clientY), onResize(cb) } ; computeLayout() pur, testé
drawSprite(ctx, sprite, frame, x, y, { flip = false, alpha = 1 })   // x,y = coin haut-gauche, entiers
drawDressed(ctx, sprite, frame, x, y, equip, { flip, alpha })       // wear.js : oiseau + accessoires portés (devant / derrière)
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
// host.drawBackground(ctx)            décor courant, version de saison du jour (v1.2), assombri de 25 %
// host.season                         (v1.2) état de saison calculé à l'ouverture (seasonState) ; lecture seule, ex. host.season.season === 'winter'
// host.snowCap                        (v1.2) niveau de chapeau de neige 0-3 des props (pots du Cache-cache : sprites.snowCapped('mg.pot', host.snowCap))
// host.bird                           { sprite (recoloré, pour new Animator), equip: {head, neck}, voiceF0 }
// host.drawBird(ctx, footX, footY, frame, { flip = false, shadow = true })
//                                     dessine l'oiseau recoloré + ses accessoires, pieds au point donné (x-24, y-46)
// host.sprites                        getSprite / getRecolored / snowCapped (v1.2)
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

- Registre : `src/minigames/index.js` exporte `MINIGAMES = { berries, echo, hide, pairs, quiz, cozy, voyage }`.
- v1.3 — jeux sans mode Défi (`quiz`, `cozy`, `voyage`) : pas de `hard` dans `MINIGAMES` (`src/data/quests.js`) ; la scène, `minigameEnd` et le jeu ramènent tout mode à `normal`, `getPlayMenu` renvoie `hard: null`, les trois médailles se gagnent en Normal, et le bonus « 4 ors » ne regarde que les jeux sans `since`. `durationSec` (données) et `maxSeeds` (tuning) alimentent les cartes du panneau Jouer.
- v1.3 — résultats : `quiz` → `found` (0-10) ; `cozy` → `rounds` (nids garnis), `moves` (coups de pouce), `score` (nids sans coup de pouce, le record) ; `voyage` → `score`, `found` (compagnons rencontrés).
- v1.3 — `host.setPanel(spec | null)` : texte et boutons HTML par-dessus le canvas (noms à choisir, carte d'indices, bouton) ; format dans `src/ui/minigame-panel.js`, partagé par la scène et le banc. `host.vibrate(ms)` : vibration courte, si le réglage l'autorise. Un jeu doit tolérer leur absence.
- v1.3 — `voyage` dessine ses propres paysages (`voyage-art.js`) et n'appelle `host.drawBackground` qu'en secours.
- La scène envoie `act(state, { type: 'minigameEnd', game, mode, result })` ; gains, médailles et records par mode sont calculés dans `src/game/`.
- Banc d'essai : `index.html?debug=minigame&game=berries` → `src/main.js` fait `import('./debug/minigame-harness.js')` puis appelle son export par défaut `run({ canvas, ui })` ; le banc crée lui-même écran, boucle, gestes et un host factice.

## Saisons (v1.2) — calendrier de la nature

Règles, jalons et rendu : [GDD.md](GDD.md) §4.9 « Saisons : le calendrier de la nature » ; formats du vrai pixel art, couleurs clés, replis : [TECH.md](TECH.md) § Variantes saisonnières des décors. Chaîne : `src/data/seasons.js` (données) → `src/game/seasons.js` (état du jour, pur) → `getAmbience` → scènes → `src/core/seasonal.js` (versions de saison des sprites) → peintres `src/core/placeholders/*` ou base réelle + calques.

### Logique (`src/game/seasons.js`, pure, testée)

```js
seasonState(now, { date } = {})   // → SeasonState, ne dépend que du jour de jeu (dayKey(now), bascule à 4 h)
// date (debug) : 'AAAA-MM-JJ' | 'MM-JJ' | 'winter'|'spring'|'summer'|'autumn' (= 01-15, 04-15, 07-15, 10-15) ;
//                remplace la date du jour pour le calcul ; invalide → ignorée (date réelle)
// SeasonState = {
//   key: '12-11',                  // MM-JJ effectif : clé de tous les caches de saison
//   date: '2026-12-11',            // AAAA-MM-JJ effectif (date forcée sans année : année du jour de jeu)
//   season: 'winter',              // météorologique : 12-2 winter, 3-5 spring, 6-8 summer, 9-11 autumn
//   doy: 344,                      // jour de l'année de référence 0-364 (non bissextile ; 29/02 → 58,5)
//   p: { cold, snow, snowfall, frost, ice, foliage, blossom, fruit, ripe, windfall, fallen, leafDrop,
//        bulbs, springFlowers, summerFlowers, lilies, mushrooms, berries, fireflies },   // 0-1, interpolés
//   stages: { sky, grass, leaf, mist, water },   // chacun { from: 'autumn', to: 'winter', t: 0-1 } (palier : from = to, t = 1)
//   ramps: { sky, grass, meadow, far, leaf, mist, water },  // chacun { from: [hex…], to: [hex…], t } (rampes des deux étapes)
//   forced: false,                 // true si date de debug
// }
// Objet figé, partagé : même key → mêmes valeurs. Mémoïsé par (key, forced).
seasonOf(month)                   // → 'winter'|'spring'|'summer'|'autumn' (TUNING.time.seasons = mois de début)
getSeason(now)                    // = seasonOf(mois du jour de jeu) ; reste exporté par time.js (sons, particules, mini-jeux)
isSnowDay(state, now, nature)     // (ambience.js) Fêtes d'hiver (fx snowAlways) || hashString(`${seed}:snow:${dayKey}`) % 1000 < 1000 × nature.p.snowfall
```

- **Données** (`src/data/seasons.js`, données seules) : `SEASON_KEYS` (jalons `[MM-JJ, valeur]` par paramètre), `SEASON_STAGES` (jalons `[MM-JJ, étape]` par matière), `SEASON_RAMPS` (rampes par matière et par étape), `SEASON_KEY_COLORS` (couleurs clés de matière du vrai pixel art), `SEASON_LAYERS` (calques : type `surface`/`elements` et, par tag, `{ param, times?, invert?, from, full }`), `SEASON_LAYER_ORDER` (ordre de composition). Valeurs : GDD §4.9 et TECH.md.
- **Interpolation** : jalons triés par date ; linéaire entre le dernier jalon ≤ jour et le premier > jour, en boucle sur l'année (après le dernier jalon de l'année : vers le premier, + 365). `MM-JJ` → `doy` par les débuts de mois d'une année non bissextile (janv. 0, févr. 31, mars 59, avr. 90, mai 120, juin 151, juil. 181, août 212, sept. 243, oct. 273, nov. 304, déc. 334) ; 29/02 = 58,5.
- **Ambiance** : `getAmbience(state, now, { seasonDate } = {})` (`src/game/ambience.js`) calcule `nature = seasonState(now, { date: seasonDate })` et renvoie en plus :
  - `nature` ; `season` = `nature.season` (aussi passé à `audio.ambience`) ;
  - `particles` et `particleEverySec` d'après `nature.p` (priorité flocons > pluie de pétales > pétales > feuilles ; lucioles le soir ; GDD §4.9) ; `leafStage` (`'golden'` ou `'russet'`, frame de `fx.leaf`) ;
  - `snowCap` (0-3, d'après `snow`) ; `breath`, `puff` (booléens : seuils de `cold`, heure, décor non `indoor`) ; `steam` (vasque, `cold ≥ 0,5`) ; `windowWarm` (alpha du voile chaud du Rebord, 0 hors Rebord).
  - Décors : `src/data/decors.js` ajoute `indoor: true` au Rebord et, pour les replis du vrai pixel art, `regions` : `glass` (4 carreaux du Rebord, d'après `WINDOW_LAYOUT`) et `openWater` (Mare : ellipse centrée en (88,234), 30×10).
- Aucune règle de jeu (visiteurs, envies, économie, événements) ne lit `nature`. Rien n'est sauvegardé.

### Moteur (`src/core/seasonal.js`, `src/core/placeholders/season-kit.js`)

- `src/data/sprites.js` : les entrées `bg.*` et `fg.*` portent `seasonal: true` ; leur peintre reçoit `paint(view, { frame, tag, i, n, season })` (`season = null` → aspect actuel, l'été de référence). Les calques sont déclarés par `layer(id, w, h, { of: 'bg.orchard', layer: 'snow', tags: ['light', 'deep'], prio })` : **pas de peintre** ; `loadAssets` ne les charge que s'ils sont dans le manifest (sinon absents : aucun placeholder).
- `getSeasonalSprite(id, season)` :
  - entrée non saisonnière ou `season` nul → `getSprite(id)` ;
  - base **placeholder** → le peintre est rappelé avec `season` ;
  - base **réelle** → copie de la base, remappage des couleurs clés vers `season.ramps` (TECH.md), puis calques présents dans l'ordre `layerOrder`, couverture par tag d'après `season.p` ; replis des calques absents (neige, givre, glace générés ; `regions` pour les carreaux et l'eau libre) ;
  - cache LRU de 18 entrées (7 décors et leurs premiers plans, marge) par `id@key` (+ `!` si `forced`) ; les sprites renvoyés ont la forme de `getSprite` (une frame).
- `prepareSeasonal(ids, season)` : prépare les versions manquantes une par une dans des tâches de fond (`requestIdleCallback`, sinon `setTimeout(…, 50)`) ; résout quand tout est prêt. Cible ≤ 120 ms par décor.
- `snowCapped(id, level)` : règle des props (GDD §4.9, TECH.md) ; cache par `id@level`.
- `season-kit.js` (utilisé par les peintres **et** par les replis, pour un rendu identique) : `stableU(R)` (tirage seedé par élément), `rampAt(ramp, x, y)` (trame Bayer 2×2 entre `from` et `to`), `skyRamp(ramp)` (mélange continu), `valueNoise(seed)`, `cellKeep(x, y, p)` (cellules 4×4 du feuillage), `snowGround(view, mask, snow, seed)`, `snowCap(view, shapeTest, snow)`, `frostTufts`, `frostSpeckle`, `iceSheet(view, waterTest, ice, open)`, `windowFrost(view, pane, frost)`, `bareBranches(view, skeleton, ramp)`.
- Le moteur reste générique : il ne connaît ni décors ni paramètres nommés au-delà de ce que `configureSeasonal` lui passe ; aucun import de `src/data/` ni de `src/game/` hors utilitaires (`rng.js`).

### Scènes et UI

- **Démarrage** (`src/main.js`) : `configureSeasonal({ keyColors: SEASON_KEY_COLORS, layers: SEASON_LAYERS, layerOrder: SEASON_LAYER_ORDER, regions })` après `loadAssets` ; la version de saison du décor courant est préparée avant la première image (≤ 120 ms), les 4 autres décors et les premiers plans ensuite en tâche de fond (vignettes de la Balade prêtes).
- **Scène principale** : `refreshAmbience()` (déjà appelé toutes les 2 s, à `newDay` et au changement de décor) compare `amb.nature.key` (+ `forced`) au précédent ; s'il change, `prepareSeasonal(['bg.<décor>', 'fg.<décor>'], amb.nature)` puis bascule à la résolution : le décor change à la bascule du jour de jeu (4 h), sans transition, sans à-coup.
- **Rendu** (`src/scenes/world.js`) : `drawDecor(ctx, decorId, nature)` et `drawForeground(ctx, decorId, nature)` → `getSeasonalSprite` ; nid, mangeoire, jardinière, nichoir, perchoir, courge via `snowCapped(id, amb.snowCap)` (au Rebord : mangeoire seulement) ; plus de voile de saison dans `drawTint` (seuls les voiles d'heure restent) ; voile chaud du Rebord (`windowWarm`) dessiné hors de la vitre.
- **Particules** (`src/scenes/particles.js`) : nouveaux types sans sprite `breath` (buée, émise au bec à chaque cri et toutes les 4-7 s quand `amb.breath`) et `steam` (vasque, quand `amb.steam`) ; `leaf` prend la frame `amb.leafStage` de `fx.leaf` (frame 0 si une seule).
- **Oiseau** (`src/scenes/main-scene.js`, tirage des actions autonomes sur `TUNING.bird.idleWeights`) : si `amb.puff`, action autonome `puff` (poids `season.puff`, tag `pet` ×2, sans cœurs ni son).
- **Autres écrans** : titre, onboarding, mini-jeux calculent `seasonState(now, { date: seasonOverride })` à l'ouverture (`host.season`, `host.snowCap`) ; Balade et Boutique : `spriteDataURL(id, 0, null, nature)` ; mode photo : capture de la scène telle quelle. Pluie de baies : `mg.snowflake` à la place de `mg.leaf` si `host.season.season === 'winter'`. Prologue : clé de texte `prologueSnow` si `nature.p.snow ≥ 0,3`.
- **`sw.js`** : ajouter `src/game/seasons.js`, `src/data/seasons.js`, `src/core/seasonal.js`, `src/core/placeholders/season-kit.js` ; incrémenter `CACHE_VERSION`.

### Debug (dev, QA, PO — jamais exposé à la joueuse)

- `?cheats=1&season=…` (`AAAA-MM-JJ`, `MM-JJ` ou nom de saison) : `seasonOverride` en mémoire (jamais sauvegardé, jamais dans `localStorage`), passé à `getAmbience(…, { seasonDate })` et aux écrans. Sans `cheats=1`, le paramètre est ignoré. Ne touche **ni l'horloge** (`advance`/`newDay`/`resetClock` gardent leur rôle : décaler tout le jeu), **ni la sauvegarde, ni les visiteurs, envies, événements** : seul le rendu de saison (décors, props, particules, touches de l'oiseau, son de saison) suit la date forcée. Badge HTML discret « Saison forcée : 15/01 » en haut à gauche tant qu'un forçage est actif.
- `wazo.cheats.season('01-15' | '2027-01-15' | 'winter' | null)` : change le forçage en direct (`null` = date réelle) et appelle `refreshAmbience(true)`.
- `wazo.cheats.seasonTour(joursParSeconde = 6)` : fait défiler l'année depuis la date affichée (forçage avancé d'un jour à chaque pas) ; `seasonTour(0)` l'arrête et garde la date atteinte.
- Galerie `?debug=sprites` : curseur « jour de l'année » (0-364, libellé `JJ/MM` et saison) et `&season=…` ; les sprites `seasonal` sont affichés dans leur version du jour ; chaque calque déclaré est marqué « présent » ou « absent (repli) ». Banc des mini-jeux : `?debug=minigame&game=…&season=…`.

### Tests (`node --test`)

- `tests/game-time.test.js` : réécrire « seasons on fixed dates » pour le calendrier météorologique (01/12, 28/02 et 29/02 → hiver ; 01/03 → printemps ; 01/06 → été ; 01/09 → automne ; 01/03 à 3 h 59 → encore hiver, bascule à 4 h).
- `tests/game-seasons.test.js` (nouveau) : jalons valides (triés, `MM-JJ` existants, valeurs dans [0, 1], étapes et rampes connues, rampes de même longueur par matière) ; **continuité** : pour chaque paramètre et chaque jour, |p(j+1) − p(j)| ≤ 0,08, exceptions documentées seulement (`ripe` le 31/05 avec `fruit = windfall = 0` ; étape `leaf` le 24/03 avec `foliage = 0`) ; position des étapes (index + t) : même borne ; **11/12** : `winter`, `snow` ∈ [0,4 ; 0,5], `foliage = 0`, `frost ≥ 0,8` ; 15/01 : `snow = 1` ; 15/04 : `blossom = 1` ; 15/06 : `summerFlowers = 1` ; 25/08 : étape `grass` `golden` ; 15/09 : `fruit = ripe = 1` ; 28/11 : `foliage = 0` ; même `MM-JJ` d'années différentes → même état ; 29/02 entre 28/02 et 01/03 ; options `date` (nom de saison, `MM-JJ`, `AAAA-MM-JJ`, invalide).
- Tests d'ambiance : jours de flocons d'après `snowfall` (aucun du 10/03 au 25/11, tous pendant les Fêtes d'hiver) ; `breath`/`puff` jamais au Rebord ; particules aux dates repères.
