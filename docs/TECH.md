# Wazo — cadre technique (contrat commun de l'équipe)

Document de référence pour tous les agents. Toute évolution d'un contrat ci-dessous se fait ici, dans le même changement que le code.

## Contraintes non négociables

- **100 % front-end**, servi tel quel par **GitHub Pages**. Aucun serveur, aucune API distante.
- **Aucune étape de build, aucune dépendance** : HTML + CSS + JavaScript natif (modules ES `import`/`export`), Canvas 2D. Pas de npm, pas de bundler, pas de CDN.
- La machine de dev n'a **ni Node, ni Python** : tout outil s'exécute dans **Docker**.
- Chemins **relatifs** partout (le site est servi sous `https://<user>.github.io/Wazo/`).
- Joué surtout **sur téléphone** (navigateur mobile, ajout à l'écran d'accueil), aussi sur PC. Tactile **et** souris.
- Textes du jeu en **français**.

## Rendu

- Monde de jeu à **résolution logique 180 × 320** (portrait 9:16). **Plein écran** (`createScreen` / `computeLayout`, `src/core/renderer.js`) : sur téléphone le monde remplit la largeur (facteur fractionnaire dès 4 pixels physiques par pixel logique) et le canvas couvre tout l'écran ; le monde est centré dans la zone sûre (encoche, barre d'accueil) et les bandes au-dessus / en dessous répètent ses lignes de bord (ciel, sol), les colonnes de côté aussi si elles sont étroites. Sur PC : facteur entier, bandes sombres sur les côtés. Les scènes dessinent toujours en coordonnées du monde via `screen.drawFrame(ctx => …)` ; `screen.toLogical` renvoie des coordonnées du monde. `imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`.
- La couche HTML `#ui` a la largeur du monde et toute la hauteur de l'écran : HUD en haut, barre en bas (zones sûres comprises). Variables CSS : `--px` (pixels CSS par pixel logique), `--wy` (haut du monde dans `#ui`, pour ce qui s'ancre à un point du décor), `--sat` / `--sab` (zones sûres haut / bas).
- **1 pixel d'asset = 1 pixel logique** : on ne met jamais un sprite à l'échelle dans le monde (net, style Stardew Valley).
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
- Tests : `.\tools\test.ps1` → `docker run --rm -v "<racine>:/app:ro" -w /app node:22-alpine node --test "tests/**/*.test.js"`. Fichiers de test nommés `*.test.js`. (`node --test tests/` échoue avec Node 22 : le dossier est pris pour un module.)
- Serveur local : `.\tools\serve.ps1` → nginx:alpine sur http://localhost:8080.

## Sauvegarde

- `localStorage`, clé `wazo.save`, JSON avec champ `version` (entier) et **migrations** successives (`src/game/save.js` : `MIGRATIONS`). Version actuelle : **2** (v1.1). `migrateV1toV2` ajoute les champs v1.1 (provisions, jardinière, herbier, trésors exposés, défi de la semaine, médailles, records, `lettersBase`…) et rattrape les récompenses des paliers déjà passés ; l'événement `v11Intro` les présente au premier chargement.
- Export/import de la sauvegarde en texte (sauvegarde de secours, changement de téléphone).
- La progression hors-ligne est calculée au chargement à partir de l'heure enregistrée.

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

### Pixels marqueurs d'ancrage (accessoires)

Chaque frame de `bird` contient au plus **un pixel `#00ff00`** (point « tête ») et **un pixel `#00ffff`** (point « cou »). Au chargement, `assets.js` relève leur position par frame (`anchors[frame] = { head: {x,y}, neck: {x,y} }`) puis les **remplace par le pixel voisin le plus fréquent** (ou transparent s'il n'y en a pas). Un accessoire 16×16 est dessiné avec le **milieu de son bord bas** sur le point d'ancrage (miroir compris). Frame sans marqueur → l'accessoire reprend l'ancre de la frame précédente du même tag, sinon il est masqué (ex. `sleep`). Ces deux couleurs sont réservées : elles n'apparaissent nulle part ailleurs.

## Conventions de code

- Modules ES, un fichier = une responsabilité, noms de fichiers en `kebab-case.js`.
- Pas de variables globales hors `window.wazo` (debug uniquement).
- Commentaires et identifiants en anglais, textes affichés en français (centralisés dans `src/data/`).
