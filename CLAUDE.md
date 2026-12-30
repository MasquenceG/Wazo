# Wazo — instructions pour les agents

Jeu web 100 % front-end (GitHub Pages) : un petit oiseau pixel art à nommer, soigner, habiller et emmener dans différents décors. Conçu pour une joueuse qui aime les oiseaux, pour 10-15 min par jour.

## Documents de référence

- [docs/GDD.md](docs/GDD.md) — game design (quoi et pourquoi).
- [docs/V1.3.md](docs/V1.3.md) — ajouts v1.3 (mini-jeux, décors, oiseaux, partenaire, sauvegarde v3) ; prime sur le GDD pour ces sujets.
- [docs/TECH.md](docs/TECH.md) — contrat technique (stack, arborescence, formats, sauvegarde). **À respecter.**
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — découpage du code et contrats (logique `act`/`tick` → events, moteur, hôte des mini-jeux).
- [docs/ASSETS.md](docs/ASSETS.md) — pipeline pixel art Aseprite (Docker) et liste des sprites.

## Commandes

- Tests : `.\tools\test.ps1` · serveur local : `.\tools\serve.ps1` (http://localhost:8080) · sprites : `.\tools\build-art.ps1` · accessoires portés : `.\tools\build-wear.ps1` (à relancer si `art/bird/bird.lua` ou `art/acc/wear.lua` change).
- Pages utiles : `?nosw` (sans service worker), `?cheats=1` (`window.wazo.cheats`), `?cheats=1&season=12-11` (date de saison forcée, rendu seul), `?debug=sprites`, `?debug=minigame&game=berries|echo|hide|pairs|quiz|cozy|voyage`.
- Le service worker (`sw.js`) liste chaque module : tout nouveau fichier `src/**` doit y être ajouté (et `CACHE_VERSION` incrémenté à chaque version).

## Règles

- HTML/CSS/JS natif, modules ES, **aucune dépendance, aucun build**. Chemins relatifs.
- Pas de Node/Python sur la machine : tests et serveur via Docker (`tools/test.ps1`, `tools/serve.ps1`).
- Logique de jeu pure (sans DOM, temps injecté) dans `src/game/`, couverte par `tests/`.
- Le jeu doit rester jouable sans aucun asset image (placeholders générés en code).
- La joueuse a une vraie partie en cours : tout changement de format de sauvegarde passe par une migration testée (`tests/fixtures/save-v1.2.json`).
- Ne jamais punir la joueuse : l'oiseau ne meurt pas, ne s'enfuit pas.
- Racine : `CLAUDE.md`, `README.md`, `ROADMAP.md`, `CHANGELOG.md` à jour dans le même changement que le code.
- Pixel art : jamais d'image générée par IA ; passer par le skill `pixel-art-aseprite` / `C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1`.
