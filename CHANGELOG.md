# Changelog

## [Non publié]

### v1.3 — nouveaux horizons (spécification : [docs/V1.3.md](docs/V1.3.md))

- **Trois mini-jeux** : L'œil du naturaliste (niveau 4), Nid douillet (niveau 6), Le Grand Voyage (niveau 10, le plus long), avec records et médailles.
- **Les mini-jeux longs rapportent plus de graines que les courts** : plafonds de 16 graines (Jeu des paires) à 36 (Le Grand Voyage).
- **Deux décors** : Bord de mer (niveau 9, 900 graines) et Montagne (niveau 14, 1 500 graines), de saison comme les autres, avec leur ambiance sonore.
- **16 oiseaux** en pixel art (44 espèces au total), avec leurs fiches et de nouveaux paliers de carnet : 32, 38, puis les 44 espèces.
- **Un partenaire** au niveau 20 : trois visites, trois jours différents, puis il reste. Du sexe opposé, plumage naturel tiré de la robe de départ, non personnalisable ; elle le nomme (et peut le renommer dans les Options). Il chante en duo, lisse les plumes, offre une plume, dort à côté de l'oiseau principal et s'écarte pour les visiteurs.
- **Sauvegarde v3** : migration automatique d'une partie v1.2 sans rien perdre (testée sur une vraie sauvegarde v1.2.1), et popup « Du nouveau ! » affichée une seule fois.

### Modifié
- **Les 32 accessoires sont redessinés et vraiment portés** (retour de la joueuse) : chapeaux enfoncés sur la tête, cache-oreilles avec arceau et coussinets sur les oreilles, colliers autour du cou. Chacun est dessiné pour chaque pose. De dos, on ne voit que le tour de cou ; la cape couvre le dos et flotte en vol ; l'aile levée passe devant. Pompons, pans d'écharpe et pendentifs suivent le mouvement avec un léger retard. Ils restent visibles pendant le sommeil. Cache `wazo-v9`.
- **Semaine des mésanges** : seules les mésanges (bleue, charbonnière, à longue queue) font avancer le défi, et l'objectif passe de 10 visiteurs à 6 mésanges. Le texte dit où les trouver. Un défi en cours garde sa progression (au plus 5 / 6 : la prochaine mésange le termine). Cache `wazo-v8`.
- **Nouvelle adresse : https://wazo.masquence.fr/** (domaine personnalisé GitHub Pages). L'ancienne adresse `masquenceg.github.io/Wazo/` y redirige. La sauvegarde locale est liée à l'adresse : une partie commencée sur l'ancienne ne suit pas (passer par l'export / import en texte), et l'application installée doit être réinstallée depuis la nouvelle adresse.
- **Économie des graines resserrée** (retour du PO « on devient vite riche ») : revenus ≈ −28 % sur 90 jours. Mini-jeux plafonnés à 16 graines (Défi 24) au lieu de 25 (35) ; envie 7 (bonus des 3 : 14) au lieu de 10 (20) ; trouvaille du nid 8-18 au lieu de 10-25 ; visiteurs 15 / 8 / 2 au lieu de 20 / 10 / 3 ; médailles 15 / 30 / 60 (+ 120 pour les 4 ors). Les prix ne changent pas. Simulation : la joueuse assidue garde au plus ≈ 500 graines en banque avant le jour 80, et il lui reste 2 à 4 achats au jour 90.
- **Boutique** en tiroir haut (comme le Carnet), pour lire et acheter confortablement.
- **Tiroirs** : ouverture en glissement fluide (plus de défilement saccadé en 4 images ni de transparence). Le tiroir passe derrière la barre d'outils.
- **Balade** : cartes plus larges et plus compactes (vignette 74×34, titre sur une ligne) ; plus rien ne déborde (bouton « Acheter », cadenas, mangeoire), y compris sur un petit écran. Cache `wazo-v6`.
- **Mangeoire** : la zone de toucher couvre toute la mangeoire avec une marge pour le doigt, toit et minuteur compris (on pouvait rater le toit).
- **Plein écran sur téléphone** (navigateur et application installée) : plus de bandes noires. Le décor remplit la largeur et se prolonge en haut (ciel) et en bas (sol) ; HUD collé en haut de l'écran et barre d'outils en bas, sous l'encoche et au-dessus de la barre d'accueil. Sur PC, bandes sombres sur les côtés comme avant. La photo reste le décor seul en 720×1280. Cache du service worker `wazo-v3`.
- **Perchoir de départ (Branche de pommier)** : redessiné en vraie branche (écorce, s'affine vers une pointe feuillue, petite pomme) au lieu d'une planche, et rattaché au décor : au Verger, la branche basse du pommier part du tronc et la prolonge ; à la Mare et à la Prairie, elle est attachée à un vieux poteau ; au Rebord, à un pied de perchoir posé sur l'appui ; au Sous-bois, elle sort déjà du chêne. Le rouge-gorge du Verger se pose sur la branche. Cache `wazo-v4`.

### Ajouté
- **v1.2, saisons réelles** (GDD §4.9) : le jeu suit le calendrier de la nature au jour près (saisons météorologiques, l'hiver commence le 1er décembre). Les 5 décors et leurs premiers plans évoluent jour après jour, sans saut (au plus 0,08 par jour) : ciel, herbe et eau de la saison, arbres nus en hiver, feuillage qui pousse et tombe par touffes, floraison du pommier, pommes vertes puis rouges, pommes au sol, feuilles mortes, champignons, baies, perce-neige et crocus, neige au sol par plaques en relief, neige sur les branches, les toits et les props, givre, glace de la Mare (une poche d'eau reste libre), givre aux coins des vitres du Rebord, voile chaud à l'intérieur. Particules du jour (pétales, feuilles dorées puis rousses, lucioles, flocons les jours de neige), buée et ébouriffement de l'oiseau dehors quand il fait froid, vapeur au-dessus de la vasque. Mini-jeux sur le décor du jour (flocon au lieu de la feuille en hiver, pots enneigés), prologue « œuf dans la neige », vignettes de Balade et de Boutique de saison. Calques saisonniers prévus pour le vrai pixel art (replis générés pour la neige, la glace et le givre). Débogage : `?cheats=1&season=12-11` (badge « Saison forcée »), `wazo.cheats.season()` / `seasonTour()`, curseur « Jour de l'année » dans la galerie, `&season=` dans le banc des mini-jeux. Cache `wazo-v5`.
- **Vrai pixel art des 28 visiteurs** (marques de terrain de chaque espèce) et de 14 objets : branche de pommier, nid, vasque, bol de graines, framboise, accessoires duvet / oreilles de chat / étoile de Noël, cœur, icônes, feuille et pomme de pin des mini-jeux. Les placeholders déjà réussis restent en place.
- **Vrai pixel art (Aseprite) de l'oiseau et de l'œuf** : les 72 frames de l'oiseau sont redessinées (plus rond, grand œil avec reflet, joues, aile festonnée, queue en éventail, contours dans le ton de la robe, donc recoloriés avec elle) ; l'œuf a une vraie fissure et une éclosion où la calotte se soulève et un oisillon brun sort la tête. Sources dans `art/bird/` et `art/egg/` (générateurs `.lua`), sprites dans `assets/sprites/`.
- **v1.1, scènes et UI** :
  - popup « Du nouveau ! » à l'ouverture d'une sauvegarde v1 ;
  - lignes « Nouveautés en boutique » et lettres des niveaux 11 à 20 dans le popup de niveau ;
  - tiroir Jouer :
    - boutons **Normal / Défi** (verrou « Niveau N ») ;
    - record de chaque mode (paires : moins de coups) ;
    - médaille ;
  - écran de fin :
    - mode joué ;
    - coups ;
    - bonus du défi de la semaine ;
    - médailles (un seul popup quand une partie en gagne plusieurs) ;
  - **défi de la semaine** dans les Envies (effet, objectif, barre, jours restants) et popups de début et de réussite ;
  - boutique :
    - provisions achetées de 1 à 99 (bain moussant, festin, sachets) ;
    - remise −50 % de la semaine gourmande ;
    - objets spéciaux avec icône `sprite:tag` ;
    - étape précédente du nichoir requise ;
  - mangeoire : choix graines ou **festin** ;
  - **bain moussant** (bulles, badge « ×n » sur le bouton Bain) ;
  - **jardinière** :
    - semer, arroser, pousses dessinées dans le décor ;
    - onglet **Herbier** du carnet ;
  - **nichoir** construit en 3 étapes dans le Verger, avec des visiteurs posés sur le toit ;
  - trésors :
    - deux étagères ;
    - « Exposer près du nid » (2 places) ;
    - le trésor exposé dit sa phrase quand on le touche ;
  - carnet :
    - « Revient en {mois} » ;
    - espèces visibles en ce moment ;
  - souvenirs :
    - records des 8 modes ;
    - médailles ;
    - défis réussis ;
    - **« Revoir le Grand Concert »** ;
  - décor **Rebord de fenêtre** : premier plan, particules derrière la vitre, pluie sur la vitre les jours de neige ;
  - **mode photo** (Style, niveau 14) :
    - l'interface disparaît, déclic ;
    - PNG 720×1280 ;
    - bouton « Partager » (ou téléchargement), rien n'est envoyé ailleurs ;
  - **boîte à musique** :
    - musique douce coupée la nuit et pendant le concert ;
    - baissée de moitié pendant les mini-jeux ;
    - curseur Musique dans les Options ;
  - **Grand Concert** des 90 jours :
    - jusqu'à 4 visiteurs arrivent un à un et chantent, puis l'oiseau chante sa mélodie ;
    - lettre et cadeaux après la scène ;
  - tours combinés (Petit concert, Grand final) et Salut ;
  - refus en douceur (sans son d'erreur) pour la jardinière, le festin, le concert pas encore prêt.
- Carnet : flèches ◀ ▶ sur la page d'une espèce pour passer à la voisine.
- Mini-jeux jamais joués : leur règle s'affiche dans le tiroir Jouer à la place de « Pas encore de record ».
- Téléphone tenu à l'horizontale : écran « Tourne ton téléphone » au lieu d'un HUD tronqué.
- Boutique : solde de graines affiché en haut du tiroir.

### Corrigé
- Le popup de niveau ne masque plus la mue : l'oiseau se secoue une fois le popup fermé, puis vient le popup de la mue.
- Service worker : cache `wazo-v2` avec tous les modules de la v1.1 (jeu hors-ligne complet).
- Deux onglets ouverts : l'onglet qui voit l'autre sauvegarder se met en pause (« Reprendre ici ») au lieu d'écraser sa progression.
- Décors : à la Mare, la mangeoire ne chevauche plus le perchoir et aucun visiteur ne se pose sur l'eau ; points revus au Sous-bois (branche collée au chêne, mangeoire posée au sol, visiteur sur la souche) et à la Prairie (visiteurs sur la colline et le fil de clôture, plus dans le ciel).
- Les visiteurs ne dérivent plus de leur point à force de sautiller (±6 px).
- Accords : « Dans tes affaires : Framboises ! », « Observation notée : Mésange bleue ! », certificat « amies pour la vie » avec Elle.
- QA v1.1 :
  - Balade, « Espèces vues ici » : compté par décor (le carnet retient les décors de chaque observation). Rattrapage des anciennes sauvegardes : une espèce déjà vue compte dans les décors possédés où elle peut venir.
  - Salut de bienvenue : plus de « Bonsoir » à 4 h. « Coucou, oiseau de nuit ! » avant 5 h, « Bonjour ! » de 5 h à 7 h.
  - Cache-cache : les pots restent dans une zone propre à chaque décor (`points.pots`, transmise au mini-jeu par `host.decor`). Ils ne chevauchent plus le tronc du Verger ni l'eau de la Mare, et sont posés sur l'appui au Rebord.
  - Chant en écho : le HUD n'affiche plus la manche deux fois (« Mélodie : n notes » / « Manche x / y »).
  - Nichoir : point `birdhouseRoof` dans le décor au lieu d'un décalage codé en dur.
  - Triche `unlockAll` : donne aussi les spéciaux et 10 de chaque fourniture.
  - Icône d'entrain : un ballon de plage au lieu d'un rond barré qui évoquait un sens interdit.
  - Casse : « à la boutique », « Le festin d'oiseaux ».
  - Typographie : espace insécable avant ! ? : ; » et après « dans les panneaux, popups, toasts et HUD des mini-jeux. Le « ! » ne passe plus seul à la ligne.
  - Pluie de baies vérifiée par simulation (bot, 40 parties par profil), sans changement de réglage. Partie correcte en Normal : environ 16 graines ; Averse : environ 20 ; le plafond n'est jamais atteint.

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
