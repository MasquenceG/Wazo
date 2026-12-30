# Wazo — feuille de route

## En cours : MVP 0.1 (placeholders)

Tout le jeu jouable avec des sprites provisoires générés en code (voir [docs/GDD.md](docs/GDD.md) §7).

- [x] Game design (GDD), contrat technique, architecture
- [x] Pipeline pixel art Aseprite → jeu (`tools/build-art.ps1`)
- [x] Logique de jeu pure + tests (besoins, amitié, économie, envies, carnet, événements, sauvegarde)
- [x] Moteur (rendu net, sprites + recoloration + ancres, gestes, audio WebAudio) et placeholders
- [x] Scènes, onboarding, panneaux HTML, PWA hors-ligne
- [x] Mini-jeux : Pluie de baies, Chant en écho, Cache-cache
- [x] QA navigateur mobile (recette complète, défauts corrigés : voir CHANGELOG)
- [x] Deux onglets ouverts : l'onglet devancé se met en pause au lieu d'écraser la sauvegarde
- [x] Service worker vérifié sur HTTPS (actif sur GitHub Pages, cache `wazo-v1`, `wazo-v2` depuis la v1.1)
- [x] Équilibrage de la Pluie de baies (réglages v1.1, vérifié par simulation : partie correcte 15-20 graines, plafond seulement sur une partie quasi parfaite)
- [ ] Équilibrage : visiteurs un peu plus fréquents les premiers jours
- [x] Popup de niveau qui masquait la mue (la mue se joue après, puis son popup)
- [x] Cosmétique : HUD de l'écho en double, icône d'entrain, pots sur le tronc (zone de pots par décor), « Bonsoir » à 4 h
- [x] Mise en ligne : https://wazo.masquence.fr/ (GitHub Pages, domaine personnalisé ; déployé par GitHub Actions à chaque push sur `main`)
- [ ] Test sur le vrai téléphone (installation sur l'écran d'accueil, son, sauvegarde persistante sur iOS)

## En cours : v1.3 — nouveaux horizons

Spécification : [docs/V1.3.md](docs/V1.3.md).

- [x] Sauvegarde v3 et migration testée sur une vraie sauvegarde v1.2.1
- [x] Partenaire de fin de jeu (niveau 20)
- [x] Trois mini-jeux : L'œil du naturaliste, Nid douillet, Le Grand Voyage ; graines selon la durée
- [x] Décors Bord de mer et Montagne
- [x] Pixel art des 16 nouveaux oiseaux (un plumage par espèce, le plus typique ; idée pour plus tard : plumages d'hiver du tournepierre, du tichodrome, de la niverolle et du goéland)
- [x] Équilibrage sur 90 jours et recette dans le navigateur en taille mobile
- [x] Semaine des mésanges : seules les mésanges comptent, objectif 6
- [ ] Sur le vrai téléphone : fluidité et difficulté du Grand Voyage (or à 240 points), sons des deux décors

## En cours : v1.2 — saisons réelles

- [x] Calendrier de la nature (`seasonState`, saisons météorologiques), décors et premiers plans de saison, neige, givre, glace, props enneigés, buée, vapeur, mini-jeux et vignettes de saison, outils de débogage
- [x] Revue visuelle (mobile) des 5 décors aux 8 dates de référence
- [ ] Vrai pixel art des calques saisonniers (`bg.*.snow`, `bare`, `ice`, `flowers`, `fruit`, `autumn`, `frost`, `fg.*.snow`)
- [ ] Recette sur le vrai téléphone en décembre
- [x] Retours du PO sur téléphone (v1.2.1) : économie des graines resserrée (≈ −28 %), Boutique en tiroir haut, cartes de Balade sans débordement, ouverture des tiroirs fluide, zone de toucher de la mangeoire agrandie

## En cours : v1.1 — une progression sur 90 jours

- [x] Phase A : logique (20 niveaux, sauvegarde v2, défi de la semaine, modes Défi et médailles, jardinière, nichoir, trésors exposés, concert), sprites placeholders, audio (musique, ambiance fenêtre, séquences)
- [x] Phase B : scènes et UI (popups v1.1, Normal / Défi, médailles, défi de la semaine dans les Envies, boutique par quantité et remises, festin, bain moussant, herbier, étagères de trésors, nichoir, Rebord de fenêtre, mode photo, boîte à musique, Grand Concert et « Revoir »)
- [x] Tableau « Espèces vues ici » de la Balade : compté par décor (carnet `decors`)
- [x] QA navigateur v1.1 (mini-jeux Normal / Défi, paires, concert pendant un mini-jeu, dates secrètes, migration d'une sauvegarde v1.0, journée v1.1 : voir CHANGELOG)
- [ ] Petites finitions relevées en QA v1.1 : graines non formatées en boutique (« 1823 »), « Annuler » en bouton principal au semis, fleurs de l'écho en l'air sur le Rebord, silhouette d'espèce inconnue rognée dans le carnet, « Vous êtes ici » (vouvoiement), sous-titre du popup de médaille qui répète le nom
- [x] Plein écran sur téléphone (plus de bandes noires ; zones sûres de l'encoche et de la barre d'accueil)
- [x] Branche de pommier redessinée et rattachée au décor (tronc, poteau ou pied de perchoir selon le décor)
- [ ] Perchoirs suspendus (anneau, balançoire) : rien ne les tient encore dans le décor, à prévoir avec le vrai pixel art
- [ ] Test sur le vrai téléphone (plein écran, partage de la photo, musique, concert)

## Ensuite : 0.2 — le vrai pixel art

Dessin des sprites avec Aseprite (Docker local), par priorité du GDD §6 :

- [x] P1 : oiseau (les 72 frames) et œuf
- [x] P1 : branche, nid, vasque, icônes UI, cœur, rouge-gorge (décors : restent peints en code, saisonniers)
- [x] Les 28 visiteurs
- [x] Les 32 accessoires redessinés et portés pose par pose (profil, face, dos, sommeil), icônes de cou refaites
- [ ] P2 restant (optionnel, cohérence de style) : autres perchoirs, mangeoire, jardinière, icônes des chapeaux, trésors, fx
- [ ] P3 : tours (danse, révérence, pirouette), premiers plans, pots, étoile filante
- [ ] Police pixel art pour les panneaux HTML

## Plus tard (idées du GDD)

1. Météo du jour seedée
2. Nouveau décor : jardin d'hiver
3. Nouvelles espèces et chants plus fidèles
4. Il imite ton sifflement (micro), plus de tours, mini-jeu « Vol plané »
5. Décoration du nid

(Mode photo, Rebord de fenêtre, jardinage et musique générative : faits en v1.1.)

## En attente du PO

Voir [docs/GDD.md](docs/GDD.md) §9 : date de sortie (cadeau de Noël ?), oiseau préféré, Il/Elle, dates secrètes et messages personnels, rythme.
