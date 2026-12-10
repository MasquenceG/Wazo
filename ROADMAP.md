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
- [ ] Reste de la recette : deux onglets ouverts (le dernier qui sauvegarde écrase l'autre), service worker à vérifier sur HTTPS (le navigateur intégré refuse tout service worker)
- [ ] Mise en ligne : push sur `main`, activer GitHub Pages (Settings → Pages → GitHub Actions)
- [ ] Test sur le vrai téléphone (installation sur l'écran d'accueil, son, sauvegarde persistante sur iOS)

## Ensuite : 0.2 — le vrai pixel art

Dessin des sprites avec Aseprite (Docker local), par priorité du GDD §6 :

- [ ] P1 : oiseau (33 frames indispensables), œuf, Verger, branche, nid, vasque, icônes UI, cœur, note, rouge-gorge
- [ ] P2 : autres décors et perchoirs, visiteurs, aliments, accessoires, trésors, fx
- [ ] P3 : tours (danse, révérence, pirouette), premiers plans, pots, étoile filante
- [ ] Police pixel art pour les panneaux HTML

## Plus tard (idées du GDD)

1. Mode photo (PNG ×4 + partage)
2. Météo du jour seedée
3. Nouveaux décors : rebord de fenêtre, bord de mer, jardin d'hiver ; variantes saisonnières
4. Jardinage qui attire certaines espèces
5. Nouvelles espèces et chants plus fidèles
6. Il imite ton sifflement (micro), plus de tours, mini-jeu « Vol plané »
7. Musique générative douce
8. Un compagnon pour l'oiseau, décoration du nid

## En attente du PO

Voir [docs/GDD.md](docs/GDD.md) §9 : date de sortie (cadeau de Noël ?), oiseau préféré, Il/Elle, dates secrètes et messages personnels, rythme.
