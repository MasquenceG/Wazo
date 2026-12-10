# Changelog

## [Non publié]

### Ajouté
- Carnet : flèches ◀ ▶ sur la page d'une espèce pour passer à la voisine.
- Mini-jeux jamais joués : leur règle s'affiche dans le tiroir Jouer à la place de « Pas encore de record ».
- Téléphone tenu à l'horizontale : écran « Tourne ton téléphone » au lieu d'un HUD tronqué.
- Boutique : solde de graines affiché en haut du tiroir.

### Corrigé
- Deux onglets ouverts : l'onglet qui voit l'autre sauvegarder se met en pause (« Reprendre ici ») au lieu d'écraser sa progression.
- Décors : à la Mare, la mangeoire ne chevauche plus le perchoir et aucun visiteur ne se pose sur l'eau ; points revus au Sous-bois (branche collée au chêne, mangeoire posée au sol, visiteur sur la souche) et à la Prairie (visiteurs sur la colline et le fil de clôture, plus dans le ciel).
- Les visiteurs ne dérivent plus de leur point à force de sautiller (±6 px).
- Accords : « Dans tes affaires : Framboises ! », « Observation notée : Mésange bleue ! », certificat « amies pour la vie » avec Elle.

## [0.1.0] — 2026-12-10 — MVP avec placeholders

### Ajouté
- **Game design** complet ([docs/GDD.md](docs/GDD.md)), contrat technique, architecture.
- **Onboarding** : l'œuf tombé du pommier à réchauffer, éclosion, choix de la robe, du nom et de Il/Elle, nid remis dans l'arbre, premiers soins guidés, premier visiteur.
- **Soins** : besoins (satiété, propreté, entrain) jamais punitifs avec progression hors-ligne, humeur, caresses, repas par glisser-déposer, plat préféré secret, bain, sifflet, plume, tours, câlin.
- **Amitié** sur 10 niveaux avec déblocages, mue, son propre chant, certificat, puis lettres de l'oiseau.
- **Mini-jeux** : Pluie de baies, Chant en écho, Cache-cache.
- **Économie** : graines, boutique, mangeoire ; **personnalisation** : 21 teintes sur 4 zones, 18 accessoires, 4 décors, 4 perchoirs.
- **Carnet** : 16 vraies espèces d'Europe avec anecdote, selon décor, saison et heure ; 12 trésors ; souvenirs et calendrier.
- **Retour quotidien** : trouvaille du nid, 3 envies du jour, jours ensemble jamais remis à zéro, saisons, 8 événements datés (fêtes d'hiver, Saint-Valentin, hirondelles, Perséides, courges, anniversaire, moisiversaire, dates secrètes).
- **Audio** synthétisé (voix de l'oiseau tirée de son nom, chants des visiteurs, ambiances).
- **Moteur** : rendu pixel net à échelle entière, sprites Aseprite ou placeholders, recoloration, ancres d'accessoires, gestes tactiles.
- **Pipeline Aseprite** (`tools/build-art.ps1`), palette et gabarit de l'oiseau.
- **PWA** hors-ligne, sauvegarde avec export/import, écran de secours en cas de sauvegarde illisible.
- Outils Docker (serveur, tests), workflow GitHub Pages, galerie de sprites et bancs d'essai.
