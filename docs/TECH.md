# Wazo — cadre technique (contrat commun de l'équipe)

Document de référence pour tous les agents. Toute évolution d'un contrat ci-dessous se fait ici, dans le même changement que le code.

## Contraintes non négociables

- **100 % front-end**, servi tel quel par **GitHub Pages**. Aucun serveur, aucune API distante.
- **Aucune étape de build, aucune dépendance** : HTML + CSS + JavaScript natif (modules ES `import`/`export`), Canvas 2D. Pas de npm, pas de bundler, pas de CDN.
- La machine de dev n'a **ni Node, ni Python** : tout outil s'exécute dans **Docker**.
- Chemins **relatifs** partout : le site est servi à la racine de `https://wazo.masquence.fr/` (domaine personnalisé de GitHub Pages, réglé dans Settings → Pages, CNAME DNS `wazo` → `masquenceg.github.io`), mais doit aussi marcher sous un sous-chemin (`https://<user>.github.io/Wazo/`, ou un fork sans domaine).
- Joué surtout **sur téléphone** (navigateur mobile, ajout à l'écran d'accueil), aussi sur PC. Tactile **et** souris.
- Textes du jeu en **français**.

## Rendu

- Monde de jeu à **résolution logique 180 × 320** (portrait 9:16). **Plein écran** (`createScreen` / `computeLayout`, `src/core/renderer.js`) : sur téléphone le monde remplit la largeur (facteur fractionnaire dès 4 pixels physiques par pixel logique) et le canvas couvre tout l'écran ; le monde est centré dans la zone sûre (encoche, barre d'accueil) et les bandes au-dessus / en dessous répètent ses lignes de bord (ciel, sol), les colonnes de côté aussi si elles sont étroites. Sur PC : facteur entier, bandes sombres sur les côtés. Les scènes dessinent toujours en coordonnées du monde via `screen.drawFrame(ctx => …)` ; `screen.toLogical` renvoie des coordonnées du monde. `imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`.
- La couche HTML `#ui` a la largeur du monde et toute la hauteur de l'écran : HUD en haut, barre en bas (zones sûres comprises). Variables CSS : `--px` (pixels CSS par pixel logique), `--wy` (haut du monde dans `#ui`, pour ce qui s'ancre à un point du décor), `--sat` / `--sab` (zones sûres haut / bas).
- **1 pixel d'asset = 1 pixel logique** : on ne met jamais un sprite à l'échelle dans le monde (net, style Stardew Valley).
- **Saisons (v1.2)** : le décor dessiné (scène, mini-jeux, titre, vignettes, photo) est sa **version du jour** (§ Variantes saisonnières des décors), recalculée au plus une fois par jour de jeu. La lumière de saison est peinte dans le décor ; il n'y a pas de voile de saison sur l'oiseau ni sur les visiteurs. Les bandes prolongées répètent les lignes 0 et 319 du décor du jour (ciel d'hiver, neige) : ces deux lignes ne contiennent que des aplats répétables, jamais une branche ni un élément isolé.
- Le monde, l'oiseau, les décors et les mini-jeux sont dessinés dans le canvas. Les **menus/panneaux** (boutons, inventaire, dialogues, saisie du nom) sont en **HTML/CSS par-dessus**, stylés pixel (bordures épaisses, couleurs de la palette), pour rester lisibles et accessibles.

## Arborescence

```
index.html                 point d'entrée unique
manifest.webmanifest       PWA (ajout à l'écran d'accueil)
sw.js                      service worker (hors-ligne)
css/style.css
src/main.js                démarrage
src/core/                  moteur générique (boucle, entrées, rendu, assets, audio, sauvegarde, horloge, rng)
src/game/                  logique du jeu PURE (pas de DOM) : état, oiseau, besoins, économie, quêtes...
src/data/                  tables de contenu (couleurs, décors, objets, quêtes, visiteurs) : données seules
src/scenes/                scènes (maison, décors, etc.)
src/minigames/             mini-jeux, un module par jeu
src/ui/                    panneaux HTML
assets/manifest.json       liste des sprites réels disponibles
assets/sprites/            PNG + JSON produits par le pipeline Aseprite
art/                       sources Aseprite (.pxs, .lua) — jamais servies au joueur
tools/                     scripts PowerShell (build des assets, serveur local, tests)
tests/                     tests unitaires `node --test` de src/game et src/core purs
docs/                      GDD, TECH, ASSETS
```

## Logique pure et tests

- Tout ce qui est règle de jeu (besoins, temps, récompenses, quêtes, sauvegarde/migrations) vit dans des modules **sans DOM** : testables avec `node --test`.
- Le temps est **injecté** (`now` passé en paramètre) : jamais de `Date.now()` caché dans la logique pure.
- Saisons (v1.2) : `seasonState(now)` (`src/game/seasons.js`) ne dépend que du **jour de jeu** (`dayKey(now)`, bascule à 4 h) : même résultat pour un même `MM-JJ`, quelle que soit l'année (le 29/02 est interpolé). Calendrier météorologique : hiver = décembre-février, printemps = mars-mai, été = juin-août, automne = septembre-novembre.
- Tests : `.\tools\test.ps1` → `docker run --rm -v "<racine>:/app:ro" -w /app node:22-alpine node --test "tests/**/*.test.js"`. Fichiers de test nommés `*.test.js`. (`node --test tests/` échoue avec Node 22 : le dossier est pris pour un module.)
- Serveur local : `.\tools\serve.ps1` → nginx:alpine sur http://localhost:8080.

## Sauvegarde

- `localStorage`, clé `wazo.save`, JSON avec champ `version` (entier) et **migrations** successives (`src/game/save.js` : `MIGRATIONS`). Version actuelle : **2** (v1.1). `migrateV1toV2` ajoute les champs v1.1 (provisions, jardinière, herbier, trésors exposés, défi de la semaine, médailles, records, `lettersBase`…) et rattrape les récompenses des paliers déjà passés ; l'événement `v11Intro` les présente au premier chargement.
- Export/import de la sauvegarde en texte (sauvegarde de secours, changement de téléphone).
- La progression hors-ligne est calculée au chargement à partir de l'heure enregistrée.
- Saisons (v1.2) : **rien n'est sauvegardé**, l'état de saison est recalculé à partir de la date ; pas de migration. Le forçage de saison du debug n'est jamais écrit dans la sauvegarde.

## Assets : placeholders d'abord, Aseprite ensuite

Chaque sprite a un **identifiant** (ex. `bird`, `bg.forest`, `item.seed`) déclaré dans `src/data/sprites.js` avec sa taille de frame, ses animations et un **peintre de placeholder** (fonction qui dessine le sprite en pixels dans un canvas hors-écran, avec les mêmes dimensions et les mêmes animations que le futur vrai sprite).

Au démarrage, `src/core/assets.js` lit `assets/manifest.json` :

```json
{ "sprites": ["bird", "bg.forest"] }
```

- Identifiant listé → charge `assets/sprites/<id>.png` + `assets/sprites/<id>.json`.
- Sinon (ou si le chargement échoue) → placeholder généré. Le jeu est **jouable à 100 % sans aucun fichier image**.

### Format d'un sprite réel

- PNG = **planche horizontale**, frames de taille fixe côte à côte (c'est ce que produit `ase.ps1 build`), transparence, sans anti-aliasing.
- JSON compagnon (généré par `tools/build-art.ps1` à partir des lignes `size`, `frame` et `tag` du `.pxs`) — indices **à partir de 0** :

```json
{
  "frameW": 48, "frameH": 48,
  "frames": [ { "name": "idle1", "ms": 200 }, { "name": "idle2", "ms": 200 } ],
  "tags":   [ { "name": "idle", "from": 0, "to": 1, "dir": "pingpong" } ]
}
```

`dir` ∈ `forward | reverse | pingpong`. Une animation du jeu = un tag.

### Recoloration de l'oiseau (couleurs clés)

L'oiseau (et ses variantes) est dessiné avec des **couleurs clés exactes**, remplacées à l'exécution par la palette choisie par la joueuse. Même chemin de code pour placeholders et vrais sprites.

| Zone | Clair | Moyen | Sombre |
| --- | --- | --- | --- |
| Plumage principal (`body`) | `#ff8080` | `#e04040` | `#a02020` |
| Ailes / queue (`wing`) | `#80a0ff` | `#4060e0` | `#2030a0` |
| Ventre / gorge (`belly`) | `#ffff90` | `#e0e040` | `#a0a020` |
| Crête / joues (`accent`) | `#ff90ff` | `#e040e0` | `#a020a0` |

Toutes les autres couleurs (contour, œil, bec, pattes) restent telles quelles. Recoloration faite **une fois** par combinaison (cache), jamais à chaque frame.

### Variantes saisonnières des décors (v1.2)

**Choix : une image de base (l'été) + des calques saisonniers à étapes + un remappage des couleurs clés de matière.** Une seule image complète par décor ; l'hiver, le plus visible, ne coûte que deux calques (neige, branches nues) ; les changements de teinte des autres mois sont gratuits (remappage, même principe que l'oiseau) et chaque calque manquant a un repli.

**Écarts d'implémentation (QA visuelle v1.2)** : les fondus de matière (`tone`) utilisent un seuil en plaques organiques (bruit groupé 80 % + Bayer 20 %, table fixe) au lieu de blocs Bayer 2×2, qui donnaient un quadrillage ; le givre au sol est un semis irrégulier (hash, 0,1 × `frost`) au lieu de la grille Bayer 0,25 × `frost` ; les plaques de neige passent par un filtre majoritaire et sont ombrées en aplats (pas de tramage) ; le feuillage partiel s'éclaircit du bord vers le cœur (`crownKeep`) et les trous n'ont pas de contour ; les pommes au sol (44,296) et (58,306), sur le pied du tronc, sont déplacées en (128,300) et (76,312) ; `fx.leaf` passe en P3 ; `seasonRegions` vit dans `src/core/seasonal.js` (partagé avec la galerie) ; le voile chaud du Rebord est dessiné à l'exécution par `world.js`.

Seule entrée : l'**état de saison du jour** `SeasonState` (paramètres, étapes et rampes du jour, clé `MM-JJ` : ARCHITECTURE.md § Saisons ; règles de dessin : GDD §4.9). Concerne les décors `bg.*` et premiers plans `fg.*` ; les props, perchoirs et pots reçoivent seulement un **chapeau de neige généré** (même chemin pour vrais sprites et placeholders).

**Placeholders.** Les entrées `bg.*` et `fg.*` du registre portent `seasonal: true`. Leur peintre reçoit l'état dans son contexte : `paint(view, { frame, tag, i, n, season })`. `season = null` → l'aspect actuel (l'été de référence, utilisé par `getSprite(id)`, la galerie par défaut et les tests). Le peintre dessine tout lui-même (GDD §4.9) avec les outils de `src/core/placeholders/season-kit.js`.

**Vrai pixel art.**

1. **Base** `bg.<décor>` (format inchangé) : l'été, feuillage plein, **sans élément saisonnier** (ni fleurs, ni fruits, ni feuilles mortes, ni neige), peinte avec les **couleurs clés de matière** ci-dessous.
2. **Remappage** : chaque couleur clé est remplacée ton à ton par la rampe du jour de sa matière (`season.ramps`), avec le même fondu que les placeholders (ciel : mélange continu ; autres : trame Bayer par blocs de 2×2 px). Appliqué à la base **et** à ses calques.
3. **Calques** `bg.<décor>.<calque>` (et `fg.<décor>.snow`) : PNG + JSON au format habituel, listés dans le manifest comme tout sprite ; même taille que la base, transparents, alignés ; **un tag d'une frame par état**. Chaque tag a une couverture `c = clamp((p − de) / (plein − de), 0, 1)` calculée sur son paramètre. Calque de **surface** (`snow`, `bare`, `ice`, `frost`) : un pixel du tag est dessiné si `bayer(x >> 1, y >> 1) < c`. Calque d'**éléments** (`flowers`, `fruit`, `autumn`) : chaque groupe de pixels opaques connexes (8-voisinage, calculé une fois au chargement) est dessiné **entier** si `hash(premier pixel du groupe) < c`.
4. **Ordre** : base remappée, puis `bare.thin`, `bare.bare`, `ice.rim`, `ice.sheet`, `autumn.fallen`, `autumn.mushrooms`, `flowers.spring`, `flowers.summer`, `fruit.blossom`, `fruit.green`, `fruit.red`, `snow.light`, `snow.deep`, `flowers.bulbs`, `fruit.windfall`, `autumn.berries`, `frost.frost` (ce qui est **sur** la neige vient après elle).
5. Les calques ne servent qu'avec une **base réelle** ; avec une base placeholder, le peintre fait tout. Ils n'ont pas de peintre de placeholder (exception à la règle des sprites) mais sont déclarés dans `src/data/sprites.js` (taille, tags, `layerOf`) pour les vérifications du build et de la galerie.

| Matière | Couleurs clés (= rampe d'été ou `clear` du GDD §4.9) | Lettres `.pxs` |
| --- | --- | --- |
| `sky` | `#6fb6e4` `#86c8ec` `#a2d8f0` `#c7ecf7` `#e2f3ec` | `C`, `c` existantes ; 3 à ajouter |
| `grass` | `#b5dc63` `#6cb04a` `#3a7d44` | `v`, `V`, `F` existantes |
| `meadow` | `#c8e66e` `#9fd05a` `#7cbc4e` | à ajouter |
| `far` | `#cfe8c4` `#a9d4a4` `#8cc08e` | à ajouter |
| `leaf` | `#9ad25e` `#5fa24c` `#357a42` `#22503a` (contour) | à ajouter |
| `mist` | `#a8d098` `#88bc78` `#6ea862` `#5a9452` | à ajouter |
| `water` | `#a6e0f0` `#4a95d1` `#2c5f99` | `a`, `A`, `N` existantes |

Mêmes règles que les clés de l'oiseau, **dans les sprites de décor seulement** (`bg.*`, `fg.*` et leurs calques) : une couleur clé ne sert qu'à sa matière (une touffe d'herbe n'utilise pas une clé de feuillage) ; une couleur qui ne doit jamais changer (contour `K`, tronc, rocher, sapin, mousse) n'est pas une clé. Hors des décors (props, objets, oiseau), ces couleurs sont ordinaires et jamais remappées. Les lettres à ajouter et les couleurs fixes de saison (neige, givre, glace, persistants : GDD §4.9) vont dans `art/_palette_wazo.pxs` et `docs/ASSETS.md` (Tech-Art).

| Calque | Tags | Paramètre : `de` → `plein` | Type |
| --- | --- | --- | --- |
| `snow` | `light`, `deep` | `snow` : 0,05 → 0,4 ; 0,5 → 0,9 | surface |
| `bare` | `thin`, `bare` | 1 − `foliage` : 0,1 → 0,5 ; 0,5 → 0,95 | surface (opaque : ciel et branches nues là où était le feuillage) |
| `ice` (Mare) | `rim`, `sheet` | `ice` : 0,05 → 0,5 ; 0,5 → 1 | surface |
| `frost` | `frost` | `frost` : 0,2 → 0,9 | surface |
| `flowers` | `bulbs`, `spring`, `summer` | `bulbs`, `springFlowers`, `summerFlowers` : 0,1 → 0,8 | éléments |
| `fruit` | `blossom`, `green`, `red`, `windfall` | `blossom`, `fruit`, `fruit × ripe`, `windfall` : 0,1 → 0,8 | éléments |
| `autumn` | `fallen`, `mushrooms`, `berries` | idem : 0,1 → 0,8 | éléments |

Un calque peut n'avoir qu'une partie de ses tags (ex. `bg.window.fruit` : `blossom` seul). **Replis** quand un calque manque :

| Calque absent | Repli |
| --- | --- |
| `snow` | Généré : pixels des clés `grass`, `meadow`, `far` → neige selon le bruit (GDD §4.9, règle 4) ; chapeaux (règle 5) sur tout pixel opaque dont le pixel du dessus est une clé `sky`. |
| `frost` | Généré : ton clair de `grass` → givre (règle 6) ; Rebord : givre des carreaux dessiné par le même code que le placeholder, aux carreaux déclarés dans `src/data/decors.js` (`glass`). |
| `ice` | Généré sur les clés `water` (règle de la Mare, GDD §4.9), poche d'eau libre déclarée dans `decors.js` (`openWater`). |
| `bare` | Aucun : le feuillage reste, remappé (brun l'hiver, comme un chêne qui garde ses feuilles sèches). |
| `flowers`, `fruit`, `autumn` | Aucun : non dessinés (le décor est plus sobre, jamais faux). |

**Chapeau de neige des sprites** (props, perchoirs, `mg.pot`) : copie du sprite où chaque pixel opaque dont le pixel du dessus est transparent devient `#fff6e6` (et le pixel dessous `#e8eef6` au niveau 3), colonne par colonne selon le niveau 0-3 (GDD §4.9, Props) ; pas sur un bord presque vertical. Toutes les frames, ancres et origine conservées.

**Cache et coût** : une version de saison est peinte ou composée **au plus une fois par (id, `MM-JJ`)**, gardée dans un cache LRU de 18 entrées (7 décors, 7 premiers plans, marge) ; au changement de jour, elle est préparée **hors de la boucle de rendu** et l'ancienne reste affichée jusqu'à ce qu'elle soit prête. Cible : ≤ 120 ms par décor sur un téléphone moyen. Chapeaux de neige : cache par (id, niveau). Climat local (v1.3) : un décor peut déclarer `climate: "mild" | "alpine"` ; sa neige (sol et chapeaux) est dérivée des paramètres du jour par `src/game/climate.js`, et `noParticles` liste les particules de saison qui n'y ont pas de sens.

**Debug** (jamais exposé à la joueuse) : `?cheats=1&season=AAAA-MM-JJ` (ou `MM-JJ`, ou `winter` / `spring` / `summer` / `autumn` = 15/01, 15/04, 15/07, 15/10) force la date du **rendu de saison** seulement ; `?debug=sprites&season=…` et un curseur « jour de l'année » dans la galerie ; `?debug=minigame&…&season=…`. Détail : ARCHITECTURE.md § Saisons.

### Accessoires portés (`assets/wear/`)

Chaque accessoire est dessiné **pour chacune des 72 frames** de l'oiseau, avec un calque devant et, au besoin, un calque derrière (oreille lointaine, cape vue de face). Tout tient dans un atlas : `wear.png` + `wear.json` = `{ frames, rects: [[x,y,w,h]…], items: { "acc.head.wool": { front: [[rect, x, y] | 0 …], back: … | null } } }` (positions dans le cadre 48×48, négatives possibles). `src/core/wear.js` : `loadWear(base)`, `drawDressed(ctx, sprite, frame, x, y, equip, { flip, alpha })` (derrière → oiseau → cou → tête). Les sprites 16×16 `acc.*` servent d'**icônes**, et de repli posé sur l'ancre si l'atlas manque.

### Pixels marqueurs d'ancrage (repli des accessoires)

Chaque frame de `bird` contient au plus **un pixel `#00ff00`** (point « tête ») et **un pixel `#00ffff`** (point « cou »). Au chargement, `assets.js` relève leur position par frame (`anchors[frame] = { head: {x,y}, neck: {x,y} }`) puis les **remplace par le pixel voisin le plus fréquent** (ou transparent s'il n'y en a pas). Un accessoire 16×16 est dessiné avec le **milieu de son bord bas** sur le point d'ancrage (miroir compris). Frame sans marqueur → l'accessoire reprend l'ancre de la frame précédente du même tag, sinon il est masqué (ex. `sleep`). Ces deux couleurs sont réservées : elles n'apparaissent nulle part ailleurs.

## Conventions de code

- Modules ES, un fichier = une responsabilité, noms de fichiers en `kebab-case.js`.
- Pas de variables globales hors `window.wazo` (debug uniquement).
- Commentaires et identifiants en anglais, textes affichés en français (centralisés dans `src/data/`).
