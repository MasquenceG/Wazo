# Wazo

Un petit jeu cosy en pixel art : un matin de vent, un œuf tombe du vieux pommier. Tu le réchauffes, il éclot, tu lui choisis un nom et des couleurs. Chaque jour, quelques minutes, tu le nourris, tu le baignes, tu le caresses, tu siffles avec lui et vous jouez ensemble. Il te fait de plus en plus confiance, apprend des tours, et de **vrais oiseaux sauvages** viennent vous rendre visite pour remplir ton carnet.

- 100 % front-end, sans dépendance ni étape de build : HTML, CSS et JavaScript natifs, Canvas 2D, WebAudio.
- Pensé pour le téléphone, en portrait. Installable sur l'écran d'accueil (PWA) et jouable hors-ligne.
- Sauvegarde locale (`localStorage`), avec export et import en texte.
- Session de 10 à 15 min par jour, sans aucune punition : l'oiseau ne meurt pas et ne part pas.
- Une progression pensée pour 90 jours (v1.1) : 20 niveaux, défi de la semaine, modes Défi et médailles, jardinière et herbier, nichoir, mode photo, boîte à musique, et un Grand Concert pour les 90 jours.
- 7 mini-jeux, 7 décors, 44 espèces d'oiseaux à observer et, au niveau 20, un partenaire à nommer (v1.3).

**Jouer : https://wazo.masquence.fr/** (sur téléphone : « Ajouter à l'écran d'accueil » pour l'installer).

## Jouer en local

Prérequis : Docker Desktop (rien d'autre à installer).

```powershell
.\tools\serve.ps1
```

Ouvre http://localhost:8080. Pour tester sur un téléphone du même wifi : `.\tools\serve.ps1 -Lan`. Arrêt : `.\tools\serve.ps1 -Stop`.

| URL | Usage |
| --- | --- |
| `/` | le jeu |
| `/?nosw` | sans service worker (développement) |
| `/?cheats=1` | triche de test : `wazo.cheats.seeds(n)`, `friendship(n)`, `advance(heures)`, `newDay()`, `visitor(id)`, `unlockAll()` |
| `/?debug=sprites` | galerie de tous les sprites, animés, avec recoloration et ancres |
| `/?debug=minigame&game=berries` | banc d'essai d'un mini-jeu (`berries`, `echo`, `hide`, `pairs`, `quiz`, `cozy`, `voyage`) |

## Tests

```powershell
.\tools\test.ps1
```

`node --test` dans un conteneur `node:22-alpine` : logique de jeu, moteur, mini-jeux et UI.

## Le pixel art (Aseprite)

Le jeu tourne avec des placeholders peints en code. Les vrais sprites se dessinent avec l'installation Aseprite dockerisée de la machine, puis s'intègrent sans toucher au code :

```powershell
.\tools\build-art.ps1
```

Tout est expliqué dans [docs/ASSETS.md](docs/ASSETS.md) : sources `art/**/*.pxs`, couleurs clés de recoloration, accessoires portés (`tools/build-wear.ps1`), liste et priorités des sprites.

## Déploiement

Le workflow [.github/workflows/pages.yml](.github/workflows/pages.yml) lance les tests puis publie le site sur GitHub Pages à chaque push sur `main`. À activer une fois dans le dépôt GitHub : **Settings → Pages → Source : GitHub Actions**.

## Documentation

| Document | Contenu |
| --- | --- |
| [docs/GDD.md](docs/GDD.md) | game design : boucles, systèmes, chiffres, contenu, écrans |
| [docs/V1.3.md](docs/V1.3.md) | v1.3 : mini-jeux, décors, oiseaux, partenaire |
| [docs/TECH.md](docs/TECH.md) | contrat technique : stack, rendu, formats, sauvegarde |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | découpage du code et contrats entre modules |
| [docs/ASSETS.md](docs/ASSETS.md) | pipeline pixel art Aseprite |
| [ROADMAP.md](ROADMAP.md) / [CHANGELOG.md](CHANGELOG.md) | suite du projet / historique |

## Structure

```
index.html, sw.js, manifest.webmanifest, css/, icons/
src/core/        moteur (rendu, sprites, gestes, audio, stockage)
src/game/        règles du jeu, pures et testées
src/data/        contenu : réglages, teintes, objets, décors, oiseaux, textes, sprites
src/scenes/      scènes (titre, éclosion, jardin, mini-jeux)
src/ui/          panneaux HTML, popups, mode photo
src/minigames/   Pluie de baies, Chant en écho, Cache-cache, Jeu des paires, L'œil du naturaliste, Nid douillet, Le Grand Voyage
art/, tools/     sources Aseprite et scripts
tests/           tests node:test
```
