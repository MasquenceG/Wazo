# Wazo : pipeline des assets pixel art (Aseprite)

Le jeu est jouable sans aucune image : chaque sprite a un placeholder dessiné en code (`src/data/sprites.js`). Ce document explique comment produire les **vrais** sprites et les brancher sans toucher au code. Contrat des formats : [TECH.md](TECH.md) ; liste des sprites et animations : [GDD.md §6](GDD.md).

```
art/**/<id>.pxs ──► tools\build-art.ps1 ──► assets/sprites/<id>.png  planche horizontale
 (source texte)      (ase.ps1 build,        assets/sprites/<id>.json frames, durées, tags (base 0)
                      Aseprite dans Docker)  assets/manifest.json     ids des sprites réels
                                             art/build/, art/preview/ intermédiaires (non versionnés)
```

Jamais d'image générée par IA : tout passe par Aseprite (skill `pixel-art-aseprite` pour les agents).

## Prérequis

- **Docker Desktop** lancé. Rien d'autre à installer.
- L'installation Aseprite de la machine : `C:\Users\maxgo\source\claude-code\pixel-art\` (point d'entrée `ase.ps1`, image Docker `pixelart-aseprite`). Vérifier :

```powershell
& "C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1" version
```

- Si l'image manque (le script le signale), la construire une fois (5 à 20 min) :

```powershell
docker compose -f "C:\Users\maxgo\source\claude-code\pixel-art\docker-compose.yml" build aseprite
```

- Licence d'Aseprite : l'image est compilée pour un usage personnel, **elle ne doit jamais être poussée** sur un registre.
- Si PowerShell refuse d'exécuter les scripts : `powershell -ExecutionPolicy Bypass -File .\tools\build-art.ps1`.

## Où sont les fichiers

| Chemin | Contenu | Versionné |
| --- | --- | --- |
| `art/_palette_wazo.pxs` | palette partagée, incluse par tous les sprites | oui |
| `art/<famille>/<id>.pxs` | source d'un sprite (dossier libre : `bird/`, `visitors/`, `bg/`, `props/`, `items/`, `acc/`, `fx/`, `ui/`...) | oui |
| `art/**/*.lua` | scripts générateurs éventuels, rangés à côté du `.pxs` qu'ils écrivent | oui |
| `art/**/_*.pxs` | fichiers inclus ou de travail : **ignorés** par le build | oui |
| `art/build/` | `.aseprite`, `.png`, `.gif` produits par `ase.ps1` | non |
| `art/preview/` | aperçus agrandis sur damier (`<id>_apercu.png`) | non |
| `assets/sprites/<id>.png` + `.json` | ce que le jeu charge | oui |
| `assets/manifest.json` | `{ "sprites": [...] }`, régénéré par le build | oui |

**Identifiant** = nom du fichier sans `.pxs` : `art/bird/bird.pxs` → `bird`, `art/bg/bg.orchard.pxs` → `bg.orchard`. Minuscules, chiffres, `.`, `-`, `_` uniquement (GitHub Pages distingue la casse, Windows non). Deux sources ne peuvent pas avoir le même id.

## Règles du métier

### Taille et rendu

- **1 px d'asset = 1 px du jeu** (canvas logique 180×320, agrandi par facteur entier). On dessine à la taille exacte de la frame, jamais plus grand pour réduire ensuite.
- **Taille de frame = celle du registre** (`src/data/sprites.js`, GDD §6) : oiseau 48×48, visiteurs 24×24, décors 180×320, objets et accessoires 16×16, etc. C'est la ligne `size` du `.pxs`.
- **Planche horizontale** : toutes les frames côte à côte, dans l'ordre des lignes `frame` du `.pxs`. `ase.ps1` la produit seul ; le build vérifie que sa largeur vaut `frameW × nombre de frames`.
- **Palette fermée** : chaque sprite commence par `include ../_palette_wazo.pxs` (chemin relatif au fichier, séparateur `/`). Une couleur qui manque s'ajoute dans la palette partagée, pas dans le sprite.
- **Pas d'anti-aliasing**, pas de dégradé, pas de transparence partielle (seule exception : `G`, ombre portée des décors et objets). Contour 1 px brun-prune (`K`), jamais noir pur ; une seule lumière, en haut à gauche ; rampes de 3 ou 4 teintes.

### Animations = tags

- **Une animation du jeu = un tag**, avec **exactement** le nom déclaré dans `src/data/sprites.js` (`idle`, `blink`, `hop`...). Un tag manquant ou mal orthographié = le jeu garde son placeholder pour cette animation.
- Dans le `.pxs`, les frames d'un tag se comptent **à partir de 1** (`tag idle 1 4 pingpong`) ; le JSON les donne **à partir de 0** (`"from": 0, "to": 3`). Sens : `forward` (défaut), `reverse`, `pingpong`.
- Durée **par frame**, en ms : `frame idle1 220` (défaut 100). `frame idle2 220 = idle1` reprend tous les calques d'`idle1` ; on ne redessine que les calques qui changent.
- Le **nombre de frames et les durées** du `.pxs` font foi pour le vrai sprite : le jeu les lit dans le JSON. Les valeurs du GDD sont une cible, pas une contrainte du code.
- Sprite fixe : une seule frame, aucun tag. Variantes choisies par index (`ui.mood`, `ui.icons`) : plusieurs frames sans tag (le build affiche un simple avertissement), ou un tag d'une frame par état si le registre les nomme (`tag empty 1 1`, `tag full 2 3`).

### Couleurs clés de recoloration (oiseau)

La joueuse choisit les couleurs de son oiseau. Le jeu remplace à l'exécution chaque **couleur clé exacte** par la teinte choisie (comparaison pixel à pixel, mise en cache). D'où trois règles strictes :

1. Les zones recolorées ne contiennent **que** des couleurs clés : une teinte voisine (`#e04141`, un pixel adouci) ne serait pas recolorée et resterait rouge vif.
2. Une couleur clé n'apparaît **jamais** hors de sa zone, ni dans un décor : elle serait recolorée à tort.
3. Les couleurs fixes (contour, œil, bec, pattes) n'utilisent jamais une couleur clé.

| Zone | Clair | Moyen | Sombre | Lettres `.pxs` |
| --- | --- | --- | --- | --- |
| Plumage principal (`body`) | `#ff8080` | `#e04040` | `#a02020` | `r` `R` `1` |
| Ailes / queue (`wing`) | `#80a0ff` | `#4060e0` | `#2030a0` | `b` `B` `2` |
| Ventre / gorge (`belly`) | `#ffff90` | `#e0e040` | `#a0a020` | `j` `J` `3` |
| Crête / joues (`accent`) | `#ff90ff` | `#e040e0` | `#a020a0` | `m` `M` `4` |

Moyen mnémotechnique : **R**ouge, **B**leu, **J**aune, **M**agenta ; minuscule = clair, MAJUSCULE = moyen, chiffre = sombre (1 à 4 dans l'ordre du tableau). Couleurs fixes de l'oiseau : contour `K` `k`, œil `E` `H`, bec et pattes `o` `O` `U`. Le reste de la palette est commenté dans `art/_palette_wazo.pxs`.

Les mêmes clés servent à `mg.flower` (zone `accent`) et aux variantes de l'oiseau ; nulle part ailleurs.

### Marqueurs d'ancrage (oiseau)

Chaque frame de `bird` porte au plus **un** pixel `^` (`#00ff00`, point « tête » : milieu du bas d'un chapeau 16×16) et **un** pixel `*` (`#00ffff`, point « cou » : milieu du bas d'un collier 16×16). Le jeu relève leur position au chargement puis les efface (règle complète : TECH.md). On les met dans un calque `ancres` au-dessus des autres et on les déplace quand la tête bouge. Frame sans marqueur = accessoire repris de la frame précédente du tag, sinon masqué (sommeil). Ces deux couleurs ne servent à rien d'autre. **Le build refuse une frame qui en montre deux de la même sorte.**

### L'oiseau `bird`

- Cadre 48×48, profil tourné **vers la droite** (le jeu fait le miroir).
- **Pieds sur le point (24, 46)** : le bas des pattes est sur la ligne 46 (comptée à partir de 0) dans toutes les poses au sol. Le haut du cadre reste libre pour les sauts et le vol.
- **Pas d'ombre portée dans le sprite** : l'oiseau se pose aussi sur un perchoir ; c'est le jeu qui dessine l'ombre au sol.
- Rien ne touche les bords gauche, droit et haut (1 px de marge, contour compris).
- Calques conseillés : `corps`, `yeux`, `ancres`. Les yeux à part : clignement, caresse et sommeil ne redessinent qu'un calque.
- `art/bird/bird.pxs` est **généré** par `art/bird/bird.lua` (`& $ase lua art\bird\bird.lua --out art\bird`) : corps et tête en champs de distance ombrés en 3 tons de clé, contour `K`, trait entre pièces dans le ton sombre de la pièce de devant, une pose par frame (table `POSES`), vues de face et de dos pour `spin` et `sulk`. **Retoucher le script, pas le `.pxs`** (le relancer l'écrase). Essai rapide : `tags=idle,hop` écrit `_bird_test.pxs` (préfixe `_` : ignoré par le build).

### L'œuf `egg`

- Cadre 24×24, posé sur (12, 22) ; pas recoloré (couleurs fixes : coquille `e` `g` `h`, taches `T` `d`).
- `art/egg/egg.pxs` est **généré** par `art/egg/egg.lua` (même principe). Éclosion : la calotte se soulève, un oisillon brun (comme la robe de départ, rouge-gorge) sort la tête.

### Les visiteurs `visitor.*`

- Cadre 24×24, profil tourné **vers la droite**, pieds sur (12, 22) ; tags `idle` 2 (400 ms, pingpong), `hop` 2 (100 ms), `fly` 2 (90 ms). Pas d'ombre (le jeu la dessine). Pas de couleur clé ni d'ancre.
- Les 44 `art/visitors/visitor.<id>.pxs` (28 d'origine + 16 de la v1.3) sont **générés** : `& $ase lua art\visitors\visitors.lua --out art\visitors` (toutes) ou `only=robin,jay`. Moteur commun `art/visitors/base.lua` (volumes en champs de distance, lumière haut-gauche, 3-4 tons, contour coloré, poses de la table `POSES`) ; une fiche par espèce dans `art/visitors/species/<id>.lua` (silhouette, rampes de couleur, marques, bec, pattes, œil). Les chouettes `owl` et `barnowl` (vue de face) ont leurs propres volumes (`build`), le grèbe est coupé par la ligne d'eau (`clip`). **Retoucher la fiche, pas le `.pxs`.**
- Grands oiseaux (v1.3) : `geo.neckPts` = long cou en chaîne de capsules (héron, aigrette, cormoran) ; `pose.geo` = volumes propres à une pose (cou rentré en vol) ; pattes `trail` = tendues derrière en vol ; `B.POSES_WIDE` + `geo.openUp` = vol plus bas dans le cadre, pour que la pointe de l'aile levée reste visible.
- Palette : chaque `.pxs` inclut `_palette_wazo.pxs` puis déclare sa palette **locale** (caractères libres, puis caractères partagés non utilisés par ce sprite redéfinis localement). Rien n'est ajouté à la palette partagée.
- Revue : `& $ase lua art\visitors\_compare.lua --out art\preview ph=<png des placeholders> new=art\build ids=robin,jay k=4 frames=all|first` (placeholder à gauche, nouveau à droite). Sans construire, directement depuis les fiches : `& $ase lua art\visitors\_planche.lua --out art\preview mode=cards|frames|shadow k=6 cols=4 name=<nom> "ids=egret,heron"` (agrandi, ×2 et ×1 sur ciel, neige, nuit et herbe ; `shadow` = silhouettes). Garder les guillemets autour d'`ids=` : sinon PowerShell coupe la liste aux virgules.

### Les objets (perchoirs, props, nourriture, accessoires, mini-jeux, fx, ui)

- Un dossier par groupe : `art/perches`, `art/props`, `art/items`, `art/acc`, `art/mg`, `art/fx`, `art/ui` (et `art/treasures`, vide pour l'instant). Contrat (taille, origine, tags) : celui de `src/data/sprites.js`.
- **Générés** (retoucher le script, pas le `.pxs`) : `& $ase lua art\perches\perches.lua --out art\perches` (`perch.branch`), `art\props\props.lua --out art\props` (`prop.nest`, `prop.bath`), `art\mg\mg.lua --out art\mg` (`mg.pinecone`). Les autres sont dessinés à la main dans leur `.pxs`.
- `perch.branch` : à x = 0..4 le corps occupe les lignes 12 à 19 (contour K lignes 11 et 20, ton `t` en haut, deux lignes `d` en bas) pour prolonger la branche du pommier du Verger ; elle s'affine vers la droite (feuilles, pomme).
- **Accessoires portés** : générés par `art/acc/wear.lua` à partir des poses de `art/bird/bird.lua`, avec `.\tools\build-wear.ps1` (options du script Lua pour la relecture : `full=1` = une planche des 72 frames par accessoire, `check=1` = signale un œil masqué, une image rognée, un morceau isolé, ce qui touche le sol ; `-Preview` : planches `art/preview/wear_*.png`, `-Frames "1,32,64"` : poses à montrer). **À relancer dès que `bird.lua` change.** Règles : trois vues (profil, face, dos) ; rien de ce qui pend sur la poitrine ne se voit de dos ; la cape couvre le dos ; l'aile ouverte et le bec passent devant ; un chapeau s'arrête au-dessus de l'œil ; ce qui pend suit la tête avec une frame de retard. Nouvel accessoire : une fonction `HEAD.x` ou `NECK.x` + son nom dans `ORDER_*` (le test `core-wear` vérifie qu'il n'en manque aucun).
- Icônes d'accessoires et repli sans atlas (16×16, origine (8,15) ; huit icônes de cou viennent de `art/acc/icons.lua`) : la ligne 15 se pose **sur** l'ancre (haut du crâne ou poitrine) ; rien ne peut descendre plus bas, donc pas de bandeau qui entoure la tête. Vérifier sur toutes les poses (galerie, robe au choix).
- Couleurs ajoutées à la palette partagée (chiffres et symboles) : rouge `5 6 7 8`, or `9 0` (avec `Y` et `U`), rose `% &`, lilas/violet `( ) [`, gris `- =`, paille `+ ~`.
- Brouillons non retenus (préfixe `_`, ignorés par le build, le placeholder reste) : `_ui.seed`, `_ui.bubble`, `_ui.mood`, `_fx.note`, `_mg.goldseed` (pas assez meilleurs que le placeholder).

### Format `.pxs` : pièges

- `#` ne peut pas être un caractère de couleur (il ouvre un commentaire).
- Commentaire en fin de ligne autorisé **seulement** après une couleur de palette ; pas après `size`, `frame`, `tag` ou `include`.
- Une grille compte exactement `hauteur` lignes de `largeur` caractères : ni ligne vide ni commentaire au milieu.
- `include` : chemin relatif avec des `/` (Aseprite tourne sous Linux).
- `scale N` ne change que l'aperçu, pas le sprite. `name` change le nom des fichiers de `art/build/`, pas l'id du jeu : à éviter.

## Cycle de travail

1. **Partir du registre** : id, taille, tags et frames dans `src/data/sprites.js` (et GDD §6). Regarder le placeholder dans la galerie du jeu (`index.html?debug=sprites`).
2. **Dessiner**, au choix :
   - **à la main dans le `.pxs`** : petits sprites, retouches au pixel près ;
   - **script Lua** (`& $ase lua art\bird\bird.lua --out art\bird`, bibliothèque `lib/pixel.lua`, modèle dans `pixel-art\aseprite\examples\modele_sprite.lua`) qui écrit le `.pxs` : formes rondes, animations paramétrées. Une fois le `.pxs` retouché à la main, ne plus relancer le générateur (il écraserait les retouches) ;
   - **dans l'application Aseprite**, dans le navigateur : `& $ase ui` → http://127.0.0.1:5800, où `/workspace` = `C:\Users\maxgo\source` (le projet est sous `/workspace/repos/Wazo/`). Ouvrir `art/build/<id>.aseprite` (calques, frames, tags et palette y sont), retoucher, enregistrer.
3. **Revenir au texte après l'application** : `& $ase read art\build\bird.aseprite -o art\bird\_bird.read.pxs` (préfixe `_` : ignoré par le build). Attention, `read` **aplatit les calques**, **perd les tags**, nomme les frames `bird_1`, `bird_2`... et **réattribue les lettres** par fréquence (A = couleur la plus courante, valeurs hexadécimales exactes conservées). Deux façons d'en repartir :
   - petite retouche : recopier les lignes modifiées dans `bird.pxs`, en retraduisant les lettres (la palette du fichier lu donne lettre → couleur, `_palette_wazo.pxs` donne couleur → lettre) ;
   - refonte : le fichier lu devient `bird.pxs` ; y remettre les lignes `tag` (et les noms de frames si on y tient). Sa palette explicite garde les couleurs exactes, donc la recoloration marche toujours.
4. **Construire** : `.\tools\build-art.ps1 -Only bird`, puis **regarder l'aperçu** `art/preview/bird_apercu.png` (un agent l'ouvre avec l'outil Read). Itérer : une construction prend quelques secondes.
5. **Voir dans le jeu** : `.\tools\serve.ps1` puis http://localhost:8080 (recharger avec Ctrl+F5) ; la galerie `?debug=sprites` montre le vrai sprite animé, avec le sélecteur de palettes. Juger à la taille réelle, sur le vrai fond.
6. **Commiter ensemble** le `.pxs` (et son script), `assets/sprites/<id>.png`, `assets/sprites/<id>.json` et `assets/manifest.json`.

`$ase` désigne `"C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1"` : `$ase = "C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1"`.

## Ajouter un sprite

1. **Côté jeu** (devs) : déclarer l'id dans `src/data/sprites.js` avec sa taille de frame, ses animations et son placeholder.
2. **Côté art** : créer `art/<famille>/<id>.pxs` avec **le même id** (nom du fichier), **la même taille** (`size`) et **les mêmes noms de tags** ; commencer par `include ../_palette_wazo.pxs`.
3. `.\tools\build-art.ps1 -Only <id>` : PNG + JSON dans `assets/sprites/`, id ajouté au manifest.
4. Vérifier dans la galerie du jeu, puis commiter (voir étape 6 ci-dessus).

**Retirer un vrai sprite** (retour au placeholder) : supprimer `assets/sprites/<id>.png` et `.json` (et le `.pxs` s'il n'a plus lieu d'être), puis `.\tools\build-art.ps1 -NoBuild` pour régénérer le manifest.

## Commandes

| Commande | Effet |
| --- | --- |
| `.\tools\build-art.ps1` | construit tous les `art/**/*.pxs` (sauf `_*.pxs`), copie les PNG, écrit les JSON, régénère le manifest |
| `.\tools\build-art.ps1 -Only bird` | un seul sprite |
| `.\tools\build-art.ps1 -Clean` | vide d'abord `assets/sprites/` (sauf `.gitkeep`) ; avec `-Only`, ne supprime que ce sprite |
| `.\tools\build-art.ps1 -NoBuild` | sans Docker : vérifie les `.pxs`, réécrit les JSON et le manifest (le PNG n'est pas reconstruit ; un sprite jamais construit n'a qu'un JSON et reste hors du manifest) |
| `-ArtDir <dossier> -AssetsDir <dossier>` | autres dossiers source et sortie (tests) |
| `& $ase version` | vérifie l'image Aseprite |
| `& $ase ui` / `& $ase ui stop` | application Aseprite dans le navigateur |
| `& $ase read <image> -o <f.pxs> [--frame-w 48]` | image, planche ou `.aseprite` → `.pxs` |
| `.\tools\serve.ps1` / `-Stop` | le jeu sur http://localhost:8080 (`-Lan` pour un téléphone sur le wifi) |

Le build lit chaque `.pxs` avec la même grammaire que `ase.ps1` : une erreur de syntaxe est signalée avec `fichier:ligne` avant même de lancer Docker. Un sprite en erreur n'empêche pas les autres d'être construits ; l'ancien PNG/JSON du sprite fautif reste en place ; le code de sortie vaut 1.

## Checklist de revue

- [ ] Aperçu `art/preview/<id>_apercu.png` regardé, **et** rendu à la taille du jeu (galerie `?debug=sprites`, sur le vrai fond).
- [ ] Taille de frame = registre ; tags = noms du registre, tous présents, sens corrects.
- [ ] `include ../_palette_wazo.pxs`, aucune couleur hors palette.
- [ ] Oiseau : couleurs clés uniquement dans leur zone, zones recolorées sans autre couleur ; testé avec plusieurs palettes de la joueuse.
- [ ] Oiseau : un `^` et un `*` par frame qui suivent la tête (aucun pendant le sommeil) ; pieds sur (24, 46) au sol ; profil vers la droite.
- [ ] Pas d'anti-aliasing ni de transparence partielle, contour 1 px, lumière en haut à gauche.
- [ ] Rien ne touche les bords du cadre (sauf décors pleine taille).
- [ ] Le build passe sans erreur ni avertissement inattendu.
- [ ] `.pxs`, PNG, JSON et manifest commités ensemble.

## Dépannage

| Symptôme | Cause et solution |
| --- | --- |
| `Image Docker 'pixelart-aseprite' absente` | la construire une fois (commande affichée, voir Prérequis), ou travailler en `-NoBuild` |
| `Docker ne repond pas` | lancer Docker Desktop et attendre qu'il soit prêt |
| `bird.pxs:57 : ligne de 47 caracteres, 48 attendus` | ligne de grille trop courte ou trop longue ; ou ligne vide / commentaire au milieu d'une grille |
| `caractere 'x' absent de la palette` | lettre inconnue, ou `include` de la palette oublié |
| `ligne incomprise` | commentaire en fin de ligne `size` / `frame` / `tag`, faute de frappe dans un mot-clé |
| `include ... utiliser '/'` | `include ..\_palette_wazo.pxs` → `include ../_palette_wazo.pxs` |
| `tag 'x' hors des frames` / `en double` | numéros de frames (base 1) au-delà du nombre de frames, ou tag déclaré deux fois |
| `N pixels marqueurs tete` | deux `^` (ou deux `*`) visibles dans une même frame |
| `N frames mais aucun tag` | fichier issu de `ase.ps1 read` : remettre les lignes `tag` (normal pour des frames fixes choisies par index) |
| `identifiant ... invalide` | renommer le fichier en minuscules sans espace |
| Le jeu affiche encore le placeholder | id absent de `assets/manifest.json` (relancer le build), PNG ou JSON manquant, nom de fichier ≠ id du registre, tag mal nommé ; recharger avec Ctrl+F5 ; vider le cache du service worker si le jeu est installé ; voir la console du navigateur |
| Une zone ne change pas de couleur | pixels qui ne sont pas exactement une couleur clé (couleur prise hors palette dans l'application, adoucissement) |
| Accessoire mal placé ou absent | marqueur `^` / `*` déplacé, manquant ou en double dans la frame |
| `-NoBuild` : `bird.png fait ..., le .pxs decrit ...` | le PNG ne correspond plus au `.pxs` : relancer sans `-NoBuild` |

## Liste des sprites

Source de vérité : `src/data/sprites.js` (contenu cible : GDD §6). Le GD et les devs complètent ce tableau ; le Tech-Art met à jour l'état.

| id | Source | Frame | Tags | État |
| --- | --- | --- | --- | --- |
| `bird` | `art/bird/bird.pxs` (généré par `bird.lua`) | 48×48 | 19 tags du GDD §6 (72 frames, dont `wave`) | fait, dans `assets/` |
| `egg` | `art/egg/egg.pxs` (généré par `egg.lua`) | 24×24 | idle 1, wobble 4, crack 2, hatch 5 | fait, dans `assets/` |
| `visitor.*` (44 espèces) | `art/visitors/visitor.<id>.pxs` (générés par `visitors.lua` + `species/<id>.lua`) | 24×24 | idle 2, hop 2, fly 2 | fait, dans `assets/` |

Les 118 autres sprites (dont les 53 de la v1.1) n'existent qu'en placeholders peints en code (`src/core/placeholders/`) ; leur taille, leurs tags et leur priorité (P1/P2/P3) sont dans `src/data/sprites.js` et la galerie `?debug=sprites`.
