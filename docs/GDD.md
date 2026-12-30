# Wazo — Game Design Document

> **Version 1.1** — progression étendue à ~90 jours (retours PO et recette QA). Contrat technique : [TECH.md](TECH.md) (canvas 180×320, 1 px d'asset = 1 px, oiseau recolorable par 4 zones, menus HTML, 100 % front, `localStorage`).
> Tous les chiffres sont des valeurs de départ, regroupés au §8 pour `src/data/`. **La liste exhaustive des écarts avec la v1.0, à implémenter, est au §10.**
> **v1.3 — nouveaux horizons** (3 mini-jeux, graines selon la durée, 2 décors, 16 oiseaux, partenaire au niveau 20) : [V1.3.md](V1.3.md), qui prime sur ce document pour ces sujets.
>
> **v1.2 — saisons réelles** (demande du PO : « le jeu en hiver quand c'est l'hiver ») : §4.9 « Saisons : le calendrier de la nature », §6 « Variantes et calques saisonniers », §7 (lots), §8, §9. Contrat technique : [ARCHITECTURE.md](ARCHITECTURE.md) § Saisons, [TECH.md](TECH.md) § Variantes saisonnières.
> Repères de calcul : joueuse **assidue** ≈ 12 min/jour, tous les jours, ≈ **100 points d'amitié/jour** ; joueuse **moins assidue** ≈ 60/jour (sessions courtes ou un jour sur deux). « Jour N » = N-ième jour ensemble (jours joués).

---

## 1. Pitch

**Un matin de vent, un œuf tombe du vieux pommier. Tu le réchauffes au creux de ta main, il éclot : c'est ton oiseau, tu lui donnes un nom.** Chaque jour, quelques minutes, tu le nourris, tu le baignes, tu le caresses du bout du doigt et tu siffles avec lui ; il te fait un peu plus confiance, apprend des tours et dépose des petits trésors dans son nid. Vous vous promenez ensemble au verger, au bord de la mare, en sous-bois ou dans la prairie, où de **vrais oiseaux sauvages** viennent vous rendre visite : tu les observes et tu les consignes dans ton carnet. Un jeu tout doux en pixel art, sans échec ni pression : juste un ami à plumes qui est content de te voir.

### Piliers

1. **Toujours content de te voir.** Rien ne se perd, rien ne meurt, personne ne part. L'absence n'est jamais punie : au pire il boude dix secondes, puis la fête des retrouvailles.
2. **Vivant au bout du doigt.** Chaque geste (toucher, frotter, glisser) déclenche une réaction animée et un petit cri. Il a une voix unique (tirée de son nom) et un plat préféré à découvrir.
3. **Le sien.** Son nom, ses couleurs zone par zone, ses accessoires, son perchoir, son décor. Il ressemble à ce qu'elle a imaginé.
4. **Les vrais oiseaux.** Les visiteurs sont de vraies espèces d'Europe, avec une anecdote exacte, qui suivent les vraies saisons : quand les hirondelles reviennent dehors, elles reviennent dans le jeu.

### Pourquoi elle reviendra chaque jour

Chaque jour, il y a **une trouvaille dans le nid** (graines, friandise ou trésor de collection) et **trois envies** nouvelles de l'oiseau. **Tous les 3-4 jours, pendant trois mois**, un moment fort visible : un niveau d'amitié (20 niveaux, chacun avec un déblocage et, à partir du 11, une lettre de l'oiseau) ou un palier « jours ensemble » avec cadeau. **Chaque semaine**, un nouveau **Défi de la semaine** change un petit quelque chose au jeu (les mésanges affluent, la boutique fait des prix sur les friandises, les graines dorées pleuvent…) et offre un objet unique. Le **carnet** (28 espèces, dont des oiseaux d'hiver) se remplit au fil des saisons, la **jardinière** fleurit en trois jours et attire certaines espèces, le **nichoir** se construit planche après planche. Le compteur **« Jours ensemble » ne se remet jamais à zéro** : chaque visite compte, sans culpabilité. Au **jour 90**, tous les amis à plumes de l'oiseau viennent lui donner un **Grand Concert**. Le décor lui-même suit **les vraies saisons, au jour près** (§4.9) : première neige et vitres givrées en décembre, perce-neige en mars, pommier en fleurs en avril, prairie fleurie en juin, feuilles rousses en octobre. Et le calendrier réel apporte des surprises : fêtes d'hiver, Chandeleur, étoiles filantes d'août, des dates secrètes, et chaque mois l'« anniversaire » de l'oiseau.

Rien ne se rate : tout ce qui est lié aux niveaux ou aux jours arrive simplement plus tard pour une joueuse moins assidue ; un Défi de la semaine non terminé revient plus tard ; les événements datés reviennent chaque année.

---

## 2. Première session (onboarding, 5-7 min)

Tout est jouable sans lire : une main fantôme montre le geste attendu. Textes courts dans un bandeau HTML en haut.

| # | Écran | Ce qui se passe | Durée |
|---|---|---|---|
| 1 | Titre | Logo « Wazo » sur le Verger à l'aube. Bouton **Commencer**. | — |
| 2 | Prologue | Fondu sur l'herbe sous le pommier (le Verger du jour, §4.9 : sous la neige en hiver). « Cette nuit, le vent a soufflé fort sur le verger… » Un nid renversé, un petit œuf dans la mousse. « Un œuf est tombé. Il est encore tiède. » (si `snow ≥ 0,3` : « Un œuf est tombé dans la neige. Il est encore tiède. ») | 10 s |
| 3 | Réchauffer | « Garde ton doigt sur l'œuf pour le réchauffer. » Appui maintenu, un cœur se remplit autour (3 s cumulées). L'œuf tremble (`egg:wobble`), se fêle (`egg:crack`), éclot (`egg:hatch`). Un oisillon cligne des yeux (épi de duvet sur la tête) et fait « piou ». | 20 s |
| 4 | Son plumage | Panneau HTML : 4 robes de départ (§4.6), aperçu en direct sur l'oisillon, flèches ◀ ▶, bouton **C'est lui !** | 30 s |
| 5 | Son nom | Champ texte (1-12 caractères : lettres, espaces, `-`, `'`), bouton **Une idée ?** (nom au hasard dans la liste §4.6). Validation : l'oisillon répète « Piou ? … {Nom} ! » (jingle 3 notes avec sa voix). | 30 s |
| 6 | Le nid | « Remettons son nid dans le pommier. » Glisser le nid jusqu'à la fourche. Le nid devient le lieu des **trouvailles du jour**. | 15 s |
| 7 | Il a faim | Le plateau Soins s'ouvre ; glisser le Mélange de graines sur lui (`eat`). | 15 s |
| 8 | Un câlin | « Frotte doucement du doigt sur lui. » 5 caresses (`pet`, cœurs). | 15 s |
| 9 | Une chanson | Bouton **Siffler** : 3 notes, il répond (`sing`). | 10 s |
| 10 | Confiance | Amitié portée à 40 → **niveau 2**. « {Nom} te fait confiance ! » Pluie de cœurs, jingle. Atelier de couleurs et Boutique s'ouvrent. 50 graines + 2 framboises offertes. | 10 s |
| 11 | Premier visiteur | Retour au jeu libre. Au premier tirage de visiteur (≤ 30 s), un **Rouge-gorge** arrive à coup sûr ; bulle d'aide « Garde ton doigt sur lui pour l'observer. » → première page du carnet. | 1 min |
| 12 | À demain | Les 3 premières envies du jour s'affichent. À la fermeture du panneau d'aide : « Reviens demain : {Nom} aura peut-être trouvé quelque chose pour toi. » | — |

**Oisillon → adulte** : l'épi de duvet (accessoire de tête `acc.head.fluff`) est équipé d'office. Au niveau 3 (jour 2 en général), **première mue** : il s'ébroue deux fois (`shake`), l'épi s'envole en particule, « {Nom} a fait sa première mue ! » L'épi devient un accessoire souvenir ré-équipable. Aucun sprite d'oisillon séparé n'est nécessaire.

**Personnalité tirée à l'éclosion** (graine aléatoire sauvegardée) : un **plat préféré** parmi les 4 friandises (à découvrir) ; sa **voix** (hauteur et motif) dépend du nom (hash).

---

## 3. Boucles de jeu

### 3.1 Session quotidienne type (12 min)

| Minute | Activité | Ressort |
|---|---|---|
| 0:00 | Ouverture. Il accueille selon le temps écoulé (`happy` si < 48 h, sinon retrouvailles §4.1). Bandeau : « Bonjour ! Pendant ton absence, {Nom} a fait la sieste et chanté 12 fois. » (texte d'ambiance généré). | Accueil chaleureux |
| 0:20 | **Trouvaille du jour** : le nid brille, toucher → objet. « Jours ensemble » +1, cadeau si palier. | Surprise quotidienne |
| 0:40 | Bulle d'envie au-dessus de lui ; parchemin **Envies** (3) + **Défi de la semaine** (niv. 6+, §4.14). | Objectifs clairs |
| 1:00 | **Soins** : 2 repas (dont une friandise), un bain, une dizaine de caresses, siffler 2-3 fois ; **arroser la jardinière** (niv. 9+). | Contact, tendresse |
| 4:00 | **Mini-jeux** : 3-4 parties d'1-1,5 min parmi 4 jeux, mode Normal ou Défi (les 4 premières rapportent plein pot). | Jeu, graines, médailles |
| 9:00 | **Balade** : changer de décor, remplir la mangeoire (ou un Festin), observer 1-3 visiteurs. | Collection, nature |
| 11:00 | **Boutique / Style** : acheter et essayer une teinte ou un accessoire, verser au nichoir ; lire une page du carnet ; une photo. | Personnalisation |
| 12:00 | Envies terminées : il bâille, bulle « Merci pour aujourd'hui ! » + aperçu de demain (« Demain : nouvelles envies… et qui sait, un visiteur rare à la mare ? »). Elle peut continuer librement. | Fin douce, envie de revenir |

Les plafonds journaliers (amitié, parties récompensées) sont **doux** : on peut continuer à jouer, les gains baissent simplement. C'est ce qui cale naturellement la session sur 10-15 min.

### 3.2 La progression sur 90 jours : quatre horloges

| Horloge | Ce qui avance | Rythme (joueuse assidue) | Détail |
|---|---|---|---|
| **Amitié** | 20 niveaux, un déblocage chacun ; une lettre par niveau dès le 11 | jours 1-21 : un niveau tous les 2-4 jours ; jours 21-87 : tous les 5-8 jours | §4.3 |
| **Jours ensemble** | Paliers avec cadeau (déterministes : 1 jour joué = +1) | intercalés entre les niveaux, tous les 3-7 jours jusqu'au jour 90 | §4.9 |
| **Défi de la semaine** | 12 thèmes tournants, un objet unique à la première réussite | un nouveau thème tous les 7 jours dès le niveau 6 (jour 7) → les 12 sont vus au jour 90 | §4.14 |
| **Collections** | Carnet (28 espèces), trésors (2 étagères, 22), herbier (4 plantes), médailles de mini-jeux (12), nichoir | en continu, avec des paliers | §4.4, §4.7, §4.8, §4.12 |

Règle de rythme : **jamais plus de 4 jours sans un moment fort visible** (popup avec cadeau ou déblocage), en ne comptant que les niveaux et les paliers « jours ensemble » (déterministes). Les défis, le carnet, l'herbier et les médailles s'ajoutent par-dessus.

### 3.3 Calendrier jour par jour (joueuse assidue, ≈ 100 amitié/jour)

« N » = niveau d'amitié ; « J » = palier jours ensemble ; « D » = Défi de la semaine. Les apparitions au carnet sont des estimations.

| Jour | Moment fort |
|---|---|
| 1 | Éclosion, robe, nom. **N2** : Atelier, Boutique, accessoires. Rouge-gorge garanti ; visiteurs fréquents pendant 14 jours (bonus d'accueil §4.7). |
| 2 | **N3** : première mue, **Chant en écho**, Mare achetable, mangeoire. **J2** : 30 graines. |
| 3 | **N4** : tour **Danse**. **J3** : Petit nœud. |
| 5 | **N5** : **Cache-cache**, Sous-bois achetable. **J5** : teinte Lavande. Carnet ≈ 7-9 espèces. |
| 7 | **N6** : tour Révérence, trésors rares, **premier Défi de la semaine (D1 Mésanges)**. **J7** : Balançoire. |
| 10 | **N7** : son chant, Prairie achetable, **Festin d'oiseaux** en boutique. **J10** : 80 graines + trésor. Carnet 10 espèces → Jumelles (≈ j. 8-12). |
| 11-13 | D1 réussi → teinte Saphir. |
| 13 | **N8** : tour Pirouette, mini-jeu **Jeu des paires**, nouveautés en boutique. |
| 14 | **J14** : Clochette. **D2 Baies**. Fin du bonus d'accueil des visiteurs. |
| 17 | **N9** : Câlin, **jardinière** et sachets de graines. |
| 19 | **J19** : teinte Pêche. D2 réussi → teinte Cerise. |
| 19-20 | Première fleur de la jardinière (semée j. 17-18, trois arrosages) → page d'herbier. |
| 21 | **N10 « Ami pour la vie »** : médaille, teinte Or, certificat. **D3 Chant**. |
| 24 | **J24** : teinte Lagon. |
| 26 | **N11** : **trésor exposé** près du nid, Pluie de baies **mode Averse**, première **lettre de niveau**. |
| 28 | **D4 Mare**. |
| 30 | **J30** : Couronne de pâquerettes + gâteau. Moisiversaire vers le j. 30-31. |
| 31 | **N12** : **Rebord de fenêtre** (nouveau décor) achetable, lettre. |
| 34 | **J34** : 3 bains moussants + 50 graines. |
| 35 | **D5 Trésors**. |
| 37 | **N13** : tour **Petit concert**, Écho **mode Chœur**, teinte Menthe, lettre. |
| 40 | **J40** : teinte Mûre. Carnet ≈ 20 espèces → teinte Opale (≈ j. 35-45). |
| 42 | **D6 Gourmande**. |
| 43 | **N14** : **mode photo**, **Grand cache-cache**, lettre. |
| 46 | **J46** : 2 Festins + trésor. |
| 49 | **D7 Sous-bois**. |
| 50 | **N15** : **Grand jeu des paires**, **nichoir** (projet à 2 000 graines), teinte Couchant, lettre. |
| 53 | **J53** : 100 graines + trésor rare. |
| 56 | **D8 Jeux**. |
| 57 | **N16** : tour **Salut**, **boîte à musique** en boutique, lettre. |
| 60 | **J60** : Pendentif trèfle + gâteau. |
| 63 | **D9 Prairie**. |
| 64 | **N17** : 2e trésor exposé, teinte Émeraude, lettre. |
| 67 | **J67** : 100 graines + trésor rare + 3 bains moussants. |
| 70 | **D10 Jardin**. |
| 71 | **N18** : perchoir **Croissant de lune**, lettre. |
| 75 | **J75** : 150 graines + 2 Festins. |
| 77 | **D11 Câlins**. |
| 79 | **N19** : tour **Grand final**, teinte Améthyste, lettre. |
| 83 | **J83** : trésor exclusif Boule à neige. |
| 84 | **D12 Rencontres** (dernier thème du premier cycle). |
| 87 | **N20 « Inséparables »** : Couronne d'or, teinte Clair de lune, titre, lettre. |
| **90** | **J90 : le Grand Concert** (§4.9) : ses amis du carnet viennent chanter avec lui ; lettre « 90 jours », Médaillon souvenir, 150 graines. |

Joueuse moins assidue (≈ 60/jour) : N10 vers le jour 35, N20 vers le jour 145 ; les paliers « jours ensemble » et les défis arrivent au même rythme de jours joués. Rien n'est raté.

### 3.4 Exemple : début le 24 décembre

| Jour | Date | Ce qui se superpose au calendrier ci-dessus |
|---|---|---|
| 1-10 | 24/12 → 02/01 | Fêtes d'hiver déjà actives (guirlande, neige, Couronne de houx, Givre). Verger sous la neige, arbres nus, givre, la Mare commence à geler (§4.9). Pinson du Nord, Grive litorne et Tarin des aulnes présents dès le début. |
| 2 | 25/12 | **Date secrète de Noël** : lettre à chatChoux + Étoile de Noël (§4.9). |
| 31 | 23/01 | Le Rebord de fenêtre arrive en plein hiver : décor cosy, jardin enneigé et givre aux coins des carreaux, mésanges au carreau. |
| 41 | 02/02 | **Chandeleur** : crêpes. |
| 51-53 | 12-14/02 | Fête des cœurs (Nœud cœur), pendant les niveaux 15-16. |
| 72-90 | mars | Dégel, perce-neige et crocus. Retour de la Fauvette à tête noire et du Rougequeue noir (nouvelles pages). |
| 87-89 | 20-22/03 | **Premier jour du printemps** : pétales en pluie ; N20 tombe ces jours-là. |
| 90 | 23/03 | Grand Concert, au début du printemps. |
| 99+ | avril → | Retour des hirondelles, puis le 15 mai : **date secrète d'anniversaire**. |

Progression attendue du carnet pour ce départ : ≈ 10 espèces au jour 7, 14 au jour 14, 19 au jour 30, 23 au jour 60, 25-26 au jour 90 (sur 28 ; l'Hirondelle arrive en avril, la Chouette seulement si elle joue la nuit).

### 3.5 Après le jour 90

- **Lettres de {Nom}** : après le niveau 20, une lettre tous les 500 points d'amitié (≈ 5 jours), + 40 graines + 1 trésor (liste de 18 textes, puis elle recommence).
- **Défis de la semaine** : second cycle (réussite : 50 graines + 1 trésor).
- **Carnet saisonnier** : hirondelle (avril-septembre), fauvette et rougequeue (printemps-automne), pinson du Nord, litorne et tarin (hiver) ; titre « Ornithologue » quand les 27 espèces de jour sont vues (en pratique au bout de 4-6 mois).
- **Jours ensemble** : teinte Aurore à 100 jours, puis 50 graines + 1 trésor tous les 10 jours ; lettre spéciale à 365 jours.
- **Collections longues** : 2e étagère de trésors, médailles d'or, nichoir, herbier complet, records.
- **Événements datés** et **dates secrètes** chaque année.

---

## 4. Systèmes

### 4.0 Temps de référence

- **Jour de jeu** : date locale de `(now − 4 h)`. Le jour bascule à **4 h du matin** (une joueuse du soir ne voit pas ses envies changer à minuit). Clé `YYYY-MM-DD`. Sert aux envies, trouvaille, plafonds, jours ensemble.
- **Périodes** (heure locale) : aube 7-9 h, jour 9-19 h, crépuscule 19-22 h, nuit 22-7 h. Teinte de scène par période (voile coloré sur le canvas, §8).
- **Nuit** : il s'endort après 60 s sans interaction (`sleep`), mais **tout reste jouable** ; le toucher le réveille en bâillant (`yawn`).

### 4.1 Besoins et humeur (jamais punitif)

Trois jauges de 0 à 100, affichées en icônes dans le plateau Soins (pas de chiffres à l'écran).

| Jauge | Départ | Baisse / h (jour) | Nuit | Plancher | Remontée principale |
|---|---|---|---|---|---|
| Satiété | 50 | 3 | ×0,25 | 20 | Repas |
| Propreté | 80 | 2 | ×0,25 | 20 | Bain (+60) |
| Entrain | 70 | 3,5 | ×0,25 | 20 | Caresses, jeux, siffler |

- **Après 24 h d'absence** (15 h de jour, 9 h de nuit) : satiété ≈ 48, propreté ≈ 65, entrain ≈ 40. Il y a toujours de quoi faire, jamais de catastrophe.
- **Plancher 20** : aucune jauge ne descend plus bas, même après des mois.
- **Calcul hors-ligne** : au chargement, `applyElapsed(state, lastTick, now)` simule par pas de 10 min (période jour/nuit de chaque pas), plafonné à 14 jours de simulation. Si `now < lastTick` (horloge reculée) : aucune baisse, `lastTick = now`. Le même code tourne en jeu (tick toutes les 10 s).
- **Bulle de besoin** : si une jauge < 40, bulle-icône (graine, goutte, balle) au-dessus de lui pendant 4 s, toutes les 25 s.

**Humeur** = moyenne des 3 jauges.

| Humeur | Seuil | Effet |
|---|---|---|
| Radieux | ≥ 75 | Amitié des interactions ×1,2 ; il fait spontanément un tour ou chante (10 % de chance par minute). |
| Content | ≥ 50 | Normal. |
| Ronchon | ≥ 30 | Bulles de besoin plus fréquentes (toutes les 15 s). Aucun malus. |
| Boudeur | < 30 | Anim `sulk` (dos tourné, gonflé) au repos. Toutes les interactions marchent normalement ; la première déclenche une mini-réconciliation (`happy` + cœurs). |

**Retrouvailles** (absence ≥ 48 h) : il démarre en `sulk` ; à la première caresse ou au bout de 10 s, fête (`happy`, pluie de cœurs) et « {Nom} t'a gardé quelque chose ! » : **30 graines + 1 trésor**. Revenir est toujours récompensé.

### 4.2 Interactions directes

Gestes sur le canvas (Pointer Events, `touch-action: none`). Désambiguïsation : **tap** < 250 ms et < 6 px ; **frotter** = mouvement cumulé ≥ 12 px en restant sur l'oiseau ; **appui long** ≥ 300 ms immobile.

| Interaction | Geste | Réaction (anim + son) | Effet | Amitié |
|---|---|---|---|---|
| Toucher | Tap sur lui | `hop` sur place + piou | — | 0 |
| Appeler | Tap au sol | Niv. 1 : il tourne la tête. Niv. 2+ : il descend du perchoir et sautille jusque-là (`hop`). Retour au perchoir (`fly`) après 20 s. | — | 0 |
| Caresser | Frotter sur lui | `pet` (yeux fermés, plumes gonflées), cœurs. Après 10 caresses d'affilée : il « fond » (`pet` en boucle + trille). Au-delà de 20 : il éternue de chatouille (`hop`). | +2 entrain / caresse (1 caresse = 0,6 s de frottement) | +1, max 15/jour |
| Nourrir | Glisser un aliment du plateau sur lui (≤ 20 px) | `eat` (3 coups de bec), miettes. Plat préféré : `happy` + notes. Si satiété ≥ 95 : il secoue la tête, aliment rendu. | Selon aliment (§4.5) | +3 (×2 préféré), max 3 repas/jour |
| Bain | Bouton Bain | La vasque apparaît au sol, il saute dedans (`bathe` 4 s, gouttes), puis s'ébroue (`shake`). Si propreté ≥ 90 : il trempe une patte et ressort. | +60 propreté | +8, 1er bain du jour |
| Siffler | Bouton Siffler | Elle joue 3 notes, il répond (`sing`). Niv. 7+ : il chante **sa** mélodie. | +3 entrain | +2, max 5/jour |
| Plume | Jouer → Plume | Une plume au bout d'un fil suit le doigt ; il la poursuit en sautillant. Plume à ≤ 16 px de lui pendant 0,5 s = attrapée (`happy`). Fin à 3 prises ou 15 s. | +4 entrain / prise | +3, max 2/jour |
| Tours | Jouer → Tours | `dance` (niv. 4), `bow` (niv. 6), `spin` (niv. 8), **Petit concert** (niv. 13, enchaînement), **Salut** `wave` (niv. 16), **Grand final** (niv. 19, enchaînement) — détail §4.13 | +3 entrain | 0 |
| Câlin | Appui long ≥ 2 s sur lui (niv. 9+) | Il se blottit (`pet` en boucle + `zzz`), ronronnement de trilles tant que le doigt reste | +1 entrain/s, max 10 | 0 |

**Vie autonome** (toutes les 4-8 s au repos, tirage pondéré) : `blink` 35 %, regarder de l'autre côté (miroir) 20 %, `preen` 20 %, sautiller vers un point du sol 15 % (s'il est au sol), `sing` 10 % (si Radieux). La nuit : `yawn` puis `sleep`. Quand un visiteur est là, il se tourne vers lui et pépie.

### 4.3 Amitié

Points cumulés, **niveaux 1 à 20** (v1.0 : 10). Le bonus Radieux ×1,2 s'applique aux caresses, repas, bain, siffler, plume. Les gains ne changent pas en v1.1 ; seuls les seuils sont recalculés.

| Source | Points | Plafond / jour |
|---|---|---|
| Première visite du jour | 5 | 1 |
| Caresse | 1 | 15 |
| Repas | 3 (6 si plat préféré) | 3 repas |
| Bain | 8 | 1 |
| Siffler | 2 | 5 |
| Plume | 3 | 2 |
| Mini-jeu (partie complète) | 5 | 4 |
| Envie du jour accomplie | 10 | 3 |
| **Total max** | **≈ 106** (+ ~8 Radieux, + 3 plat préféré) | |

**Gains réels mesurés sur ce barème** : maximum ≈ 115/jour ; une joueuse assidue (12 min, toutes les envies, 4 parties, caresses et sifflets au plafond, un repas sur trois oublié) fait **≈ 100/jour** ; une joueuse moins assidue ≈ 60/jour. Hors plafond : gâteau +20 (moisiversaire, anniversaire, paliers), soit ≈ +1/jour en moyenne. Les seuils ci-dessous sont calés sur **100/jour** : seuil du niveau visé au jour J ≈ `100 × J − 50` (atteint en cours de journée J).

| Niv. | Seuil cumulé | Jour ≈ (100/j) | Jour ≈ (60/j) | Débloque | Cadeau |
|---|---|---|---|---|---|
| 1 | 0 | 1 | 1 | Caresser, nourrir, bain, siffler, plume, **Pluie de baies**, Verger | — |
| 2 | 40 | 1 | 1 | **Atelier de couleurs**, **Boutique**, accessoires, il vient vers ton doigt | — |
| 3 | 150 | 2 | 3 | **Première mue**, **Chant en écho**, Mare achetable, **mangeoire** | Mangeoire |
| 4 | 270 | 3 | 5 | Tour **Danse** ; Bain moussant en boutique | — |
| 5 | 450 | 5 | 8 | **Cache-cache**, Sous-bois achetable | — |
| 6 | 650 | 7 | 11 | Tour **Révérence**, trésors rares ×1,5, **Défi de la semaine** | — |
| 7 | 950 | 10 | 16 | **Son chant**, Prairie achetable, **Festin d'oiseaux** en boutique | — |
| 8 | 1250 | 13 | 21 | Tour **Pirouette**, **Jeu des paires**, nouveautés en boutique | — |
| 9 | 1650 | 17 | 28 | **Câlin**, **Jardinière** (+ sachets de graines, Tasse à thé en boutique) | — |
| 10 | 2050 | 21 | 35 | « Ami pour la vie » : certificat ; nouveautés en boutique | Médaille d'amitié, teinte Or |
| 11 | 2550 | 26 | 43 | **Trésor exposé** (1 place), Pluie de baies **Averse**, nouveautés en boutique | Lettre + 50 graines |
| 12 | 3050 | 31 | 51 | **Rebord de fenêtre** achetable, nouveautés en boutique | Lettre + 50 graines |
| 13 | 3650 | 37 | 61 | Tour **Petit concert**, Écho **Chœur**, perchoir Cerisier en boutique | Lettre + teinte Menthe |
| 14 | 4250 | 43 | 71 | **Mode photo**, **Grand cache-cache**, nouveautés en boutique | Lettre + 50 graines + 1 trésor |
| 15 | 4950 | 50 | 83 | **Grand jeu des paires**, **Nichoir** (projet) | Lettre + teinte Couchant |
| 16 | 5650 | 57 | 95 | Tour **Salut**, **Boîte à musique** et Haut-de-forme en boutique | Lettre + 60 graines |
| 17 | 6350 | 64 | 106 | **2e trésor exposé** | Lettre + teinte Émeraude |
| 18 | 7050 | 71 | 118 | Diadème en boutique | Lettre + perchoir Croissant de lune |
| 19 | 7850 | 79 | 131 | Tour **Grand final** | Lettre + teinte Améthyste |
| 20 | 8650 | 87 | 145 | « **Inséparables** » | Lettre + Couronne d'or + teinte Clair de lune + titre « Inséparables » |
| 20+ | +500 | ≈ tous les 5 j | — | Lettre de {Nom} + 40 graines + 1 trésor (répétable) | |

Passage de niveau : popup HTML (cœur + niveau + ce qui est débloqué + cadeau) et jingle. À partir du niveau 11, le popup est suivi de la **lettre de niveau** (texte dédié par niveau, §10.5), rangée dans Carnet → Souvenirs → Lettres. « Nouveautés en boutique » est une ligne du popup qui signale que des objets du niveau sont devenus achetables (pastille sur Boutique).

### 4.4 Mini-jeux

Communs aux quatre : fond = **décor courant assombri de 25 %** (aucun décor dédié), écran de résultat HTML (score, record, graines, médaille éventuelle, **Rejouer** / **Retour**), bouton pause. **Partie complète** = +25 entrain, −5 satiété, +5 amitié. Les **4 premières parties complètes du jour** (tous jeux et modes confondus) rapportent 100 % des graines, les suivantes 25 % (arrondi inférieur, min. 1) avec le message « {Nom} fatigue un peu, mais on peut jouer pour le plaisir ! ». Abandon = aucun gain, aucune perte.

**Deux modes par jeu (v1.1)** : **Normal** (dès le déblocage du jeu) et **Défi** (débloqué plus tard, §4.3). Dans le panneau Jouer, la carte de chaque jeu affiche deux boutons « Normal » / « Défi » (le second grisé avec « Niveau N » tant qu'il est verrouillé) et un record par mode. Le mode Défi compte comme une partie normale pour les plafonds et les envies ; il plafonne à **35 graines** au lieu de 25. Objectif de calibrage : une partie Normale correcte rapporte **15-20 graines**, une partie Défi correcte **20-28**.

**Pourquoi c'est corrigé (recette QA)** : la Pluie de baies fait apparaître ≈ 92 objets en 60 s (et non ≈ 40 comme supposé en v1.0) ; un joueur correct fait 100-120 points et atteint le plafond de 30 graines dès 90 points. La v1.1 durcit légèrement le jeu (plus de pommes de pin, chute plus rapide en fin de partie, étourdissement plus long) et **recalibre la formule** sur les scores réels.

#### A. Pluie de baies (niv. 1) — adresse, glisser

- **But** : attraper au bec ce qui tombe du pommier pendant **60 s**.
- **Contrôle** : glisser le doigt n'importe où ; l'oiseau (pieds à y = 290) suit le x du doigt (lissage `x += (cible − x) × min(1, 12·dt)`, vitesse max 240 px/s). Zone d'attrape : 20×12 px sur le haut du corps.
- **Objets** (apparaissent à y = −12, x aléatoire 12-168) — mode Normal :

| Objet | Proba v1.0 → **v1.1** | Effet |
|---|---|---|
| Framboise | 45 → **42 %** | +1 |
| Myrtille | 30 → **28 %** | +1 |
| Graine dorée | 5 % | +5, étincelles |
| Feuille | 10 % | rien (elle virevolte, décor) |
| Pomme de pin | 10 → **15 %** | étourdi **1,0 s** (v1.0 : 0,8) (`dizzy`, ne bouge plus), **aucune perte de points** |

- **Difficulté** (t en s) : vitesse de chute `50 + 60·t/60` px/s, soit 50 → **110** (v1.0 : 45 → 100), ±10 % ; intervalle d'apparition `0,9 − 0,45·t/60` s (inchangé).
- **Série** : tous les 10 fruits d'affilée, +5 bonus. Un fruit raté remet la série à 0 (rien d'autre).
- **Graines** = `min(16, floor(score / 7))` (v1.2.1 ; v1.1 : `min(25, floor(score / 5))`). Score correct 75-100 → 10-14 graines ; le plafond (112) demande une très bonne partie. Averse : `min(24, floor(score / 8))`.

**Mode Défi « Averse »** (niv. 11) : **75 s** ; chute `60 + 80·t/75` px/s (60 → 140) ; apparition `0,8 − 0,45·t/75` s (0,8 → 0,35) ; nouvel objet **cerise** (`mg.cherry`, +3, compte comme un fruit pour la série). Probas : framboise 36, myrtille 26, cerise 6, graine dorée 4, feuille 10, pomme de pin 18. Étourdi 1,0 s. **Graines** = `min(35, floor(score / 6))` : score correct 120-150 → 20-25 ; ≈ 138 objets, maximum théorique ≈ 185.

#### B. Chant en écho (niv. 3) — mémoire, sons

- **But** : répéter les mélodies de l'oiseau, de plus en plus longues.
- **Écran** : oiseau sur son perchoir en haut (pieds à y = 110). 4 fleurs 32×32 (zone de tap 40×40) en carré : centres (50,190) (130,190) (50,260) (130,260). Notes pentatoniques : rouge Do5 523 Hz, jaune Ré5 587 Hz, bleue Mi5 659 Hz, violette Sol5 784 Hz.
- **Déroulé** : manche r = séquence de r + 1 notes (on rejoue la précédente + 1 note). L'oiseau chante (`sing`), chaque fleur s'illumine 70 % de la durée de note. Puis elle tape. **Pas de limite de temps.**
- **Tempo** : durée de note `max(300, 600 − 25·(r − 1))` ms. Fin victorieuse à la manche 12.
- **Erreur** : la 1re est un **joker** (« Oups ! On la refait ensemble ? », même séquence rejouée). La 2e termine la partie gentiment : « On a chanté {n} notes ensemble ! »
- **Graines** = `min(16, floor(1,6 × manches réussies))` (v1.2.1 ; v1.1 : 2,5, plafond 25). Manche 6 typique → 9.

**Mode Défi « Chœur »** (niv. 13) : la manche r est une séquence de **r + 2** notes (on démarre à 3) ; durée de note `max(260, 480 − 20·(r − 1))` ms ; **14 manches** max (fin victorieuse) ; toujours 1 joker. **Graines** = `min(24, floor(1,7 × manches réussies))` (v1.2.1).

#### C. Cache-cache (niv. 5) — attention, tap

- **But** : retrouver sous quel pot de terre cuite il s'est caché, **8 manches**.
- **Écran** : pots 32×32 alignés à y = 220, espacés régulièrement. Il saute dans un pot (0,8 s), les pots se ferment et s'échangent par paires (trajectoire en arc), puis elle tape un pot.

| Manches | Pots | Échanges | Durée d'un échange |
|---|---|---|---|
| 1-3 | 3 | 3 + r | `max(220, 450 − 30·r)` ms |
| 4-6 | 4 | 3 + r | idem |
| 7-8 | 5 | 3 + r | idem |

- **Bon pot** : il jaillit (`happy`, « piou ! »). **Mauvais pot** : il y a un escargot ou une feuille dessous, et l'oiseau sort du bon pot en riant (trille). Jamais d'échec bloquant, la manche suivante démarre.
- **Graines** = `min(16, floor(1,5 × pots trouvés) + 4 si 8/8)` (v1.2.1 ; v1.1 : 3 par pot + 6, max 25). 6/8 typique → 9 ; 8/8 → 16. Grand cache-cache : 2 par pot + 4 si 10/10, max 24.

**Mode Défi « Grand cache-cache »** (niv. 14) : **10 manches** ; pots par manche 4, 4, 4, 5, 5, 5, 5, 5, 5, 5 (5 pots × 32 px tiennent dans 180 px ; pas de 6e pot) ; échanges `4 + r` ; durée d'un échange `max(200, 420 − 25·r)` ms. **Graines** = `min(35, 3 par pot trouvé + 5 si 10/10)`.

#### D. Jeu des paires (niv. 8) — mémoire visuelle, calme

Nouveau mini-jeu v1.1 (`pairs`). Il réutilise les sprites existants et relie le jeu au carnet : **les cartes montrent les oiseaux qu'elle a observés**.

- **But** : retourner les cartes deux par deux et retrouver toutes les paires. **Pas de chrono, pas d'échec** : la partie se termine quand toutes les paires sont trouvées (partie complète).
- **Écran** : cartes `mg.card` 36×44 (dos / retournement / face). Mode Normal : **6 paires**, grille 4 × 3, colonnes x = 9, 51, 93, 135 (bord gauche), lignes y = 70, 120, 170 (bord haut). L'oiseau est au sol en bas (pieds à y = 290) et réagit.
- **Contenu des faces** (tirage seedé par partie) : des espèces **déjà observées** (frame 0 de `idle` du visiteur 24×24, centrée sur la carte) ; s'il en manque, des trésors possédés (16×16), puis des aliments (16×16). Jamais deux paires identiques.
- **Déroulé** : tap sur une carte → elle se retourne (`flip` 2 frames, puis `front`) ; 2e carte : si paire, les cartes restent visibles, l'oiseau fait `happy` et **la signature sonore de l'espèce** est jouée (ou le clic « trésor ») ; sinon, elles se retournent après 0,8 s et l'oiseau penche la tête (`blink`). Un **coup** = deux cartes retournées.
- **Graines** (Normal) = `clamp(16 − (coups − 8), 5, 16)` (v1.2.1) : 8 coups → 16, 12 → 12, 19 et plus → 5 (jamais moins de 5). Record = **moins de coups** (0 = pas encore de record).
- **Mode Défi « Grand jeu »** (niv. 15) : **8 paires**, grille 4 × 4, lignes y = 60, 110, 160, 210. **Graines** = `clamp(24 − (coups − 11), 7, 24)` (v1.2.1).

#### E. Médailles de mini-jeux (v1.1)

Une collection d'objectifs longs, visibles dans Carnet → Souvenirs (pastilles bronze / argent / or dessinées en CSS, aucun sprite). Chaque médaille se gagne une fois, à la fin d'une partie complète qui atteint le seuil.

| Jeu | Bronze | Argent | Or |
|---|---|---|---|
| Pluie de baies | 60 points | 100 points | 120 points en Averse |
| Chant en écho | manche 6 | manche 10 | manche 10 en Chœur |
| Cache-cache | 6/8 | 8/8 | 9/10 en Grand cache-cache |
| Jeu des paires | ≤ 14 coups | ≤ 10 coups | ≤ 14 coups en Grand jeu |

Récompenses : bronze **20 graines**, argent **40 graines**, or **80 graines + 1 trésor**. Les 4 médailles d'or → **150 graines + titre « As des mini-jeux »**. Popup « Médaille de bronze : {jeu} ! » (resp. « d'argent », « d'or ») sur l'écran de résultat.

### 4.5 Économie : les graines

Une seule monnaie, les **graines** (icône `ui.seed`). Départ : 50 graines + 2 framboises.

| Source | Gain | Fréquence |
|---|---|---|
| Trouvaille du jour (50 % des cas) | 8-18 | 1/jour |
| Envie accomplie | 7 | 3/jour |
| Les 3 envies faites | 14 + 1 friandise | 1/jour |
| Mini-jeu | Normal ≈ 9-14 (max 16), Défi ≈ 14-20 (max 24) | 4 parties pleines/jour |
| Visiteur : 1re observation d'une espèce | 15 | 28 fois en tout |
| Visiteur : 3e observation (tampon) | 8 | 28 fois en tout |
| Visiteur : observation suivante | 2 | max 5/jour |
| Défi de la semaine réussi | 30 + objet unique (1re fois) ; 50 + 1 trésor ensuite | 1/semaine |
| Médailles de mini-jeux | 15 / 30 / 60 + trésor ; 120 pour les 4 ors | 12 + 1 en tout |

**v1.2.1 (retour du PO : « on devient vite riche »)** : revenus récurrents ≈ −35 %, ponctuels un peu réduits, soit ≈ −28 % sur 90 jours (simulation : ≈ 10 700 graines au lieu de ≈ 15 400 pour la joueuse assidue ; banque jamais au-dessus de ≈ 500 avant le jour 80 ; 2 à 4 achats restants au jour 90, qui arrivent dans les semaines suivantes). Les chiffres de l'équilibre v1.1 ci-dessous restent la référence de forme ; les montants sont dans `src/data/tuning.js` et `tests/game-sim90.test.js`.
| Herbier (1re floraison d'une plante / herbier complet) | 30 / 100 | 4 + 1 en tout |
| Paliers jours ensemble, carnet, niveaux, lettres, retrouvailles | variable | ponctuel |

#### Équilibre sur 90 jours (v1.1)

**Revenus estimés, joueuse assidue** (4 parties pleines/jour) : récurrent ≈ **135/jour** (envies 50, mini-jeux ≈ 68, trouvaille ≈ 10, visiteurs revus ≈ 8) + ponctuels ≈ **2 900 sur 90 jours** (carnet ≈ 700, paliers carnet 350, jours ensemble 660, niveaux 210, défis 330, médailles ≈ 400, herbier 220), soit **≈ 14 500 graines en 90 jours** (≈ 11 500 avec 2 parties/jour).

**Dépenses** : catalogue permanent **≈ 10 700** (3 640 en v1.0 + 7 080 de nouveautés, verrouillées par niveau jusqu'au niv. 18) + **nichoir 2 000** + consommables ≈ **35/jour** à partir du jour 10 (≈ 2 800 : friandises, mangeoire, Festins, bains moussants, sachets de graines). Total ≈ **15 500**.

| Jour (assidue) | Revenus cumulés (nets des consommables) | Catalogue achetable cumulé | Lecture |
|---|---|---|---|
| 7 | ≈ 900 | 2 940 (niv. 6) | Elle choisit ses premiers achats. |
| 14 | ≈ 1 900 | 4 200 (niv. 8) | Toujours des envies en boutique. |
| 21 | ≈ 2 800 | 4 730 (niv. 10) | |
| 31 | ≈ 4 100 | 7 490 (niv. 12, Rebord 2 000) | Le Rebord est un vrai objectif d'épargne. |
| 50 | ≈ 6 600 | 8 820 + nichoir 2 000 | |
| 71 | ≈ 9 300 | 10 720 + 2 000 (tout est débloqué) | |
| 90 | ≈ 11 700 | 12 720 | Il reste 1-2 achats : le nichoir se termine vers les jours 90-100. |

Une joueuse très assidue (parties Défi, 4 parties/jour) boucle tout vers le jour 85-90 ; une joueuse moins assidue a toujours quelque chose à viser après le jour 90. **Plus de 1 000 graines dormantes ne devraient plus arriver avant le jour 80.**

**Puits à graines agréables (v1.1)** : tous optionnels, tous visibles.

| Puits | Prix | Effet | Dispo |
|---|---|---|---|
| Mangeoire (inchangée) | 20 | Visiteurs ×2 (chance 0,6) pendant 30 min | niv. 3 |
| **Festin d'oiseaux** `item.feast` | 50 | Se pose dans la mangeoire à la place du mélange : chance de visiteur 0,6 **et** rares ×2 pendant 30 min | niv. 7 |
| **Bain moussant** `item.bubbles` | 15 | Le prochain bain fait des bulles (`fx.bubble`), +10 entrain en plus | niv. 4 |
| **Sachets de graines** `seed.*` | 40-60 | Une plante dans la jardinière (§4.12) | niv. 9 |
| **Nichoir** (projet en 3 étapes) | 500 + 700 + 800 | Construit un nichoir dans le Verger (§4.12) | niv. 15 |
| **Boîte à musique** | 800 | Musique douce de fond (§4.13) | niv. 16 |
| Crêpes `item.crepe` | 8 | Friandise de la Chandeleur | 02/02 |

Les consommables non alimentaires (Festin, Bain moussant, sachets) vivent dans un nouvel inventaire `supplies` (ils n'apparaissent pas dans le plateau des repas).

**Aliments** (le Mélange est gratuit et illimité : on ne peut jamais « manquer » de nourriture).

| Aliment | id | Prix | Satiété | Entrain | Note |
|---|---|---|---|---|---|
| Mélange de graines | `item.seedmix` | gratuit | +20 | 0 | Toujours dispo |
| Quartiers de pomme | `item.apple` | 5 | +30 | +3 | Friandise |
| Tournesol décortiqué | `item.sunflower` | 6 | +35 | +2 | Friandise |
| Framboises | `item.raspberry` | 8 | +30 | +6 | Friandise |
| Boule de graisse | `item.suet` | 12 | +50 | +4 (+10 de déc. à fév.) | Friandise |
| Biscuit cannelle | `item.cookie` | 10 | +35 | +8 | Événement d'hiver |
| Gâteau | `item.cake` | non vendu | +40 | +20 | Anniversaires (+20 amitié, hors plafond) |
| Crêpe | `item.crepe` | 8 | +40 | +10 | Chandeleur (v1.1, vendue seulement pendant l'événement) |

**Plat préféré** : une des 4 friandises (tirée à l'éclosion). Entrain ×2 et amitié ×2. La première fois qu'elle donne une autre friandise : « Il aime bien… mais il rêve d'autre chose. » Une fois trouvé, il est noté dans le carnet (Souvenirs).

**Mangeoire** (offerte au niv. 3, posée dans chaque décor) : la remplir coûte **20 graines** et porte la chance de visiteurs à **0,6** (v1.0 : 0,5) pendant **30 min** réelles (minuteur affiché sur l'icône). Dès le niv. 7, si elle possède un **Festin**, le tap sur la mangeoire propose « Remplir — 20 » ou « Festin (×n) » ; le Festin dure 30 min, chance 0,6, et multiplie par 2 le poids des espèces de rareté R. Un Festin posé sur une mangeoire déjà pleine remplace le mélange et relance les 30 min.

**Boutique** : onglets **Provisions** (v1.0 : Friandises ; aliments + Festin, Bain moussant, sachets de graines) / Teintes / Accessoires / **Décors & objets** (v1.0 : Décors & perchoirs ; décors, perchoirs, boîte à musique, étapes du nichoir). Les objets verrouillés sont visibles, grisés, avec « Niveau N ». Achat = confirmation en un tap (pas d'achat accidentel : bouton « Acheter — 120 » puis « Confirmer »). Pendant la Semaine gourmande (§4.14), les 4 friandises sont à moitié prix (arrondi supérieur) avec une étiquette « −50 % ».

### 4.6 Personnalisation

#### Robes de départ (onboarding)

| Robe | Plumage (`body`) | Ailes/queue (`wing`) | Ventre (`belly`) | Crête/joues (`accent`) |
|---|---|---|---|---|
| Rouge-gorge | Noisette | Noisette | Abricot | Abricot |
| Mésange | Mousse | Myosotis | Bouton-d'or | Neige |
| Canari | Bouton-d'or | Bouton-d'or | Neige | Abricot |
| Rêve bleu | Myosotis | Nuit | Neige | Rose dragée |

#### Nuancier : 42 teintes (21 en v1.0 + 21 en v1.1) (clair / moyen / sombre)

Les teintes ne coûtent **aucun sprite** : c'est la récompense la moins chère et l'une des plus visibles. Le panneau Couleurs de l'Atelier passe en grille défilante (7 colonnes), teintes non possédées masquées (ou en silhouette grise avec leur moyen d'obtention au tap : « 40 jours ensemble », « Défi de la semaine », « Niveau 14 — 250 »).

Une teinte débloquée s'applique à **n'importe laquelle des 4 zones** (Atelier dès le niv. 2 : choisir une zone, puis une teinte ; aperçu immédiat, gratuit à changer). Les 3 tons remplacent les 3 couleurs clés de la zone (TECH.md).

| Teinte | Clair | Moyen | Sombre | Obtention |
|---|---|---|---|---|
| Noisette | `#d9b48a` | `#a87a4f` | `#6f4c2e` | Départ |
| Abricot | `#ffc58a` | `#f08a3c` | `#b35a1f` | Départ |
| Bouton-d'or | `#fff09a` | `#f2cf3c` | `#b8901c` | Départ |
| Mousse | `#c4e08a` | `#84b04a` | `#4f7a2a` | Départ |
| Myosotis | `#b8d4ff` | `#6f9be8` | `#3f62ad` | Départ |
| Nuit | `#7f8fcf` | `#46509a` | `#262c5e` | Départ |
| Neige | `#ffffff` | `#e4e6f0` | `#b4b8cc` | Départ |
| Rose dragée | `#ffd0dc` | `#f29ab2` | `#c0607e` | Départ |
| Coquelicot | `#ff9c8c` | `#e0503c` | `#9c2a22` | Boutique 60 |
| Sable | `#f4e6c4` | `#dcc492` | `#a88f62` | Boutique 60 |
| Cendre | `#cfcfd4` | `#9a9aa2` | `#64646e` | Boutique 60 |
| Sauge | `#cddcb8` | `#98ae82` | `#627656` | Boutique 80 |
| Cannelle | `#e8a878` | `#b8703e` | `#7a4424` | Boutique 80 |
| Prune | `#d095bb` | `#94507e` | `#5c2c50` | Boutique 100 |
| Charbon | `#74747e` | `#44444e` | `#22222a` | Boutique 100 |
| Lavande | `#e0d0f6` | `#ac90dc` | `#6e56a0` | 5 jours ensemble |
| Lagon | `#a8ece4` | `#40bab2` | `#227c7a` | **24** jours ensemble (v1.0 : 21) |
| Aurore | `#ffd0e8` | `#c890f0` | `#6070d0` | 100 jours ensemble |
| Givre | `#f2fbff` | `#bfe3f2` | `#7aaccc` | Boutique 120, fêtes d'hiver seulement |
| Or | `#fff2a8` | `#e8c040` | `#a8801c` | Amitié niv. 10 |
| Nacre | `#fffaf2` | `#f0dce4` | `#b8a2bc` | Collection de trésors complète (1re étagère, 12) |
| **v1.1** | | | | |
| Miel `honey` | `#ffe2a4` | `#e4a444` | `#a46c1e` | Boutique 150, niv. 8 |
| Ardoise `slate` | `#bcc6d6` | `#7c8ca6` | `#4a5670` | Boutique 150, niv. 8 |
| Corail `coral` | `#ffcab4` | `#f8846a` | `#b84e3c` | Boutique 180, niv. 10 |
| Cacao `cocoa` | `#c8a490` | `#7e5a48` | `#4a3226` | Boutique 220, niv. 12 |
| Sapin `fir` | `#90c4a4` | `#3e7c5c` | `#1e4a36` | Boutique 220, niv. 12 |
| Châtaigne `chestnut` | `#d89c7c` | `#9c5636` | `#5e2e1a` | Boutique 250, niv. 14 |
| Myrtille `bilberry` | `#aab4f4` | `#5a62c8` | `#30347c` | Boutique 250, niv. 14 |
| Pêche `peach` | `#ffe4d0` | `#ffb894` | `#d0805c` | 19 jours ensemble |
| Mûre `blackberry` | `#b49cce` | `#6c4c8e` | `#3a2452` | 40 jours ensemble |
| Menthe `mint` | `#d4f8e6` | `#8ee0b8` | `#4ca07c` | Amitié niv. 13 |
| Couchant `sunset` | `#ffd0a0` | `#ff8c6a` | `#c04e6e` | Amitié niv. 15 |
| Émeraude `emerald` | `#a0f0c4` | `#26b46e` | `#0e6a3c` | Amitié niv. 17 |
| Améthyste `amethyst` | `#dcb0ff` | `#9c4ce2` | `#5a1e96` | Amitié niv. 19 |
| Clair de lune `moonlight` | `#f4f4ff` | `#c8c8f0` | `#8c8cc0` | Amitié niv. 20 |
| Opale `opal` | `#f8fffc` | `#cfeee8` | `#8cbcc4` | Carnet : 20 espèces |
| Saphir `sapphire` | `#a4bcff` | `#3c5ef0` | `#1c2c9c` | Défi « Semaine des mésanges » |
| Cerise `cherry` | `#ff9aa8` | `#e03c5a` | `#8e1c34` | Défi « Semaine des baies » |
| Citron vert `lime` | `#e8ffa0` | `#b4e03c` | `#6e9a14` | Défi « Semaine gourmande » |
| Fuchsia `fuchsia` | `#ffb0e8` | `#e83cb4` | `#9a1474` | Défi « Semaine des jeux » |
| Olive `olive` | `#d8d49c` | `#a09c4c` | `#62601e` | Défi « Semaine du jardin » |
| Vieux rose `dustyrose` | `#f0c4c8` | `#c88890` | `#8a5058` | Défi « Semaine des câlins » |

#### Accessoires : 2 emplacements (tête, cou), sprites 16×16 fixes

| Accessoire | id | Emplacement | Obtention |
|---|---|---|---|
| Épi de duvet | `acc.head.fluff` | Tête | Éclosion (souvenir après la mue) |
| Casquette-gland | `acc.head.acorn` | Tête | Boutique 120, niv. 2 |
| Chapeau de paille | `acc.head.straw` | Tête | Boutique 150, niv. 2 |
| Bonnet de laine | `acc.head.wool` | Tête | Boutique 180, niv. 4 |
| Béret d'artiste | `acc.head.beret` | Tête | Boutique 220, niv. 6 |
| Petit nœud | `acc.head.bow` | Tête | 3 jours ensemble |
| Couronne de pâquerettes | `acc.head.daisies` | Tête | 30 jours ensemble ou Retour des hirondelles |
| Couronne de houx | `acc.head.holly` | Tête | Fêtes d'hiver |
| Chapeau citrouille | `acc.head.pumpkin` | Tête | Fête des courges |
| Chapeau de fête | `acc.head.party` | Tête | Anniversaire de l'oiseau |
| Collier de baies | `acc.neck.berries` | Cou | Boutique 100, niv. 2 |
| Nœud papillon | `acc.neck.bowtie` | Cou | Boutique 120, niv. 2 |
| Foulard à pois | `acc.neck.polka` | Cou | Boutique 160, niv. 5 |
| Écharpe tricotée | `acc.neck.scarf` | Cou | Boutique 180, niv. 3 |
| Clochette | `acc.neck.bell` | Cou | 14 jours ensemble (tinte à chaque `hop`) |
| Nœud cœur | `acc.neck.heart` | Cou | Fête des cœurs |
| Jumelles | `acc.neck.binoculars` | Cou | Carnet : 10 espèces |
| Médaille d'amitié | `acc.neck.medal` | Cou | Amitié niv. 10 |
| **v1.1** | | | |
| Cache-oreilles | `acc.head.earmuffs` | Tête | Boutique 260, niv. 8 |
| Haut-de-forme | `acc.head.tophat` | Tête | Boutique 500, niv. 16 |
| Diadème | `acc.head.tiara` | Tête | Boutique 600, niv. 18 |
| Barrette note de musique | `acc.head.note` | Tête | Défi « Semaine du chant » |
| Chapeau nénuphar | `acc.head.lilypad` | Tête | Défi « Semaine de la mare » |
| Chapeau-champignon | `acc.head.mushroom` | Tête | Défi « Semaine du sous-bois » |
| Fleur de coquelicot | `acc.head.poppy` | Tête | Défi « Semaine de la prairie » |
| Oreilles de chat | `acc.head.catears` | Tête | **Date secrète du 15 mai** (anniversaire de la joueuse) |
| Étoile de Noël | `acc.head.xmasstar` | Tête | **Date secrète du 25 décembre** |
| Couronne d'or | `acc.head.crown` | Tête | Amitié niv. 20 |
| Collier de perles | `acc.neck.pearls` | Cou | Boutique 320, niv. 11 |
| Petite cape | `acc.neck.cape` | Cou | Boutique 380, niv. 14 |
| Pendentif trèfle | `acc.neck.clover` | Cou | 60 jours ensemble |
| Médaillon souvenir | `acc.neck.locket` | Cou | 90 jours ensemble (Grand Concert) |

32 accessoires en tout (18 + 14). Un objet gagné en double (ex. pâquerettes) est converti en 50 graines.

**Port** (prime sur l'ancrage) : chaque accessoire est dessiné pour chaque pose de l'oiseau (profil, face, dos, sommeil) ; détail dans TECH.md, « Accessoires portés ». L'ancrage ci-dessous n'est plus que le repli.

**Ancrage** : chaque frame de l'oiseau a un point « tête » et un point « cou » ; l'accessoire y est dessiné (centre bas du 16×16), miroir compris. Proposition technique : un **pixel marqueur** de couleur réservée dans chaque frame (`#00ff00` tête, `#00ffff` cou), lu une fois au chargement puis effacé. *Validé par le PM : voir TECH.md, « Pixels marqueurs d'ancrage ».*

#### Décors (180×320) et perchoirs

| Décor | id | Ambiance | Obtention |
|---|---|---|---|
| Le Verger | `bg.orchard` | Vieux pommier à gauche (nid dans la fourche), herbe haute, clôture de bois, trèfle | Départ |
| La Mare | `bg.pond` | Nénuphars, roseaux, petit ponton, reflets | Niv. 3, 250 |
| Le Sous-bois | `bg.woods` | Bouleaux et chênes, fougères, champignons, rais de lumière, souche moussue | Niv. 5, 450 |
| La Prairie | `bg.meadow` | Coquelicots, bleuets, ciel immense, colline, piquet de clôture | Niv. 7, 700 |
| **Le Rebord de fenêtre** (v1.1) | `bg.window` | Intérieur douillet, lumière chaude : rebord de fenêtre en bois au premier plan (le « sol »), rideaux à carreaux, plante en pot, tasse fumante, panier-nid sur une étagère. Derrière la vitre (moitié haute) : un jardin, une branche et une mangeoire suspendue où se posent les visiteurs. L'intérieur ne change pas avec la saison (sauf une lumière plus chaude l'hiver) ; le jardin derrière la vitre suit la saison et les carreaux se givrent l'hiver (§4.9) ; les particules de saison passent derrière la vitre. | Niv. 12, **2 000** |

Composition commune : ciel 0-120, plan moyen 120-220, sol 220-320 ; zones « calmes » sous le HUD (0-20 et 292-320). **Tous les décors suivent la saison du jour** (v1.2, §4.9 : sol, arbres, fleurs, fruits, eau, ciel, props enneigés). Chaque décor déclare dans `src/data/decors.js` : point du perchoir, ligne de sol (y, x min, x max), nid, vasque, mangeoire, **jardinière** (v1.1), 4 points d'arrivée des visiteurs, son d'ambiance. Exemple Verger : perchoir (104,176), sol y = 276 pour x ∈ [24,156], nid (40,132), vasque (132,280), mangeoire (156,200), visiteurs (30,276) (70,170) (150,240) (120,276).

**Points v1.1** (valeurs de départ, à ajuster en scène sans chevaucher vasque, courge ni mangeoire) — jardinière `planter` : Verger (88,290), Mare (84,290), Sous-bois (78,288), Prairie (150,290), Rebord (34,262) ; nichoir `birdhouse` (Verger seulement) : (28,206), sur le tronc du pommier, sous le nid. **Rebord de fenêtre** : perchoir (100,196) (un crochet de rideau), sol (le rebord) y = 262 pour x ∈ [20,160], nid (36,150) (panier sur l'étagère), vasque (140,266) (soucoupe), mangeoire (150,112) (dehors, derrière la vitre), courge (70,266), visiteurs **derrière la vitre** (150,112) (40,96) (120,170) (76,170), vignette Balade (60,150). Ambiance `window` : crépitement doux de cheminée (impulsions de bruit filtré passe-bas 1 kHz, 2-6 par seconde, très faibles) + pluie fine sur la vitre les jours de flocons.

| Perchoir | id | Obtention |
|---|---|---|
| Branche de pommier | `perch.branch` | Départ |
| Bûche moussue | `perch.log` | Boutique 150, niv. 2 |
| Anneau de corde | `perch.ring` | Boutique 200, niv. 4 (balance de 1 px en pingpong) |
| Balançoire | `perch.swing` | 7 jours ensemble (balance de 1 px en pingpong) |
| **Tasse à thé** (v1.1) | `perch.teacup` | Boutique 350, niv. 9 (il se perche sur le bord) |
| **Branche de cerisier en fleurs** (v1.1) | `perch.cherry` | Boutique 450, niv. 13 |
| **Croissant de lune** (v1.1) | `perch.moon` | Amitié niv. 18 (balance de 1 px en pingpong) |

Le perchoir choisi est global et posé au point perchoir du décor courant.

**Noms suggérés** (bouton « Une idée ? ») : Pépin, Plume, Noisette, Grelot, Pistache, Mirabelle, Biscotte, Caramel, Zéphyr, Praline, Brindille, Pompon, Cachou, Moka, Tilleul, Filou.

### 4.7 Carnet d'oiseaux : les visiteurs sauvages

**Apparition** : dans la scène principale, toutes les **45 s**, tirage avec **30 %** de chance (v1.0 : 25 %) qu'un visiteur arrive (`fly`) sur un des 4 points du décor ; **60 %** si la mangeoire est pleine ou garnie d'un Festin (v1.0 : 50 %). Un seul visiteur à la fois. Il reste **25-45 s** (`idle`, `hop` entre points), puis repart. Pas de visiteur pendant un mini-jeu.

**Bonus d'accueil (v1.1)** : pendant les **14 premiers jours ensemble**, tirage toutes les **30 s** avec **45 %** de chance (la mangeoire garde 60 %, on prend la plus haute valeur). Elle voit ≈ 6 visiteurs par session au lieu de 2-3, et remplit vite les espèces communes de ses décors. Les Défis de décor (§4.14) portent la chance à 60 % dans leur décor pendant leur semaine.

**Choix de l'espèce** : parmi les espèces éligibles (décor courant, mois, période), pondération Commun 60 / Peu commun 30 / Rare 10, **×2,5 si l'espèce n'a jamais été observée** (v1.0 : ×1,5). Multiplicateurs v1.1, cumulés : saison (`boost` de l'espèce), plante en fleur dans la jardinière (×3, §4.12), nichoir terminé (×2 mésanges au Verger), Défi de la semaine (§4.14), Festin (rares ×2). De nuit (22-7 h), seule la Chouette peut venir (8 % par tirage, tous décors ; 20 % pendant la Semaine des rencontres).

**Observer** : garder le doigt **1,2 s** sur le visiteur (un anneau se remplit ; il ne s'envole jamais pendant l'appui). Première observation : page du carnet + 20 graines + bandeau « Nouvelle espèce ! ». 3e observation : tampon « plume » + 10 graines. Ensuite +3 graines (max 5/jour).

**Paliers** (v1.1) : 5 espèces → 50 graines ; 10 espèces → Jumelles ; **15 espèces → 100 graines + 1 trésor** ; **20 espèces → teinte Opale** ; **25 espèces → 200 graines + 2 Festins** ; **les 27 espèces de jour** → 150 graines et titre « Ornithologue » (en pratique après un printemps, l'hirondelle n'étant là que d'avril à septembre). La Chouette est une page secrète (silhouette « ??? » jusqu'à la rencontre).

**Hors saison** : la page d'une espèce saisonnière non encore vue affiche sa silhouette avec la mention « Revient en {mois} » (ex. « Revient en avril ») au lieu d'un simple « ??? » : la case vide devient une promesse, pas un manque. Le compteur du carnet affiche aussi « {n} espèces visibles en ce moment ».

**Page du carnet** (HTML) : sprite `idle` agrandi ×3 en CSS `image-rendering: pixelated` (panneau HTML, pas le monde), nom français, nom latin, décors et saison, nombre d'observations, date de la première rencontre, anecdote. Bouton « Écouter » (signature sonore synthétique, §4.10).

| # | Espèce (latin) | Décors | Rareté | Saison | Anecdote (vérifiée) |
|---|---|---|---|---|---|
| 1 | Rouge-gorge familier (*Erithacus rubecula*) | Verger, Sous-bois | C | Toute l'année | Il suit volontiers le jardinier pour attraper les vers mis au jour par la bêche. Fait rare : la femelle chante aussi, surtout en hiver, pour défendre son propre territoire. |
| 2 | Mésange bleue (*Cyanistes caeruleus*) | Verger, Sous-bois | C | Toute l'année | En Angleterre, entre les années 1920 et 1950, des mésanges ont appris à percer l'opercule des bouteilles de lait livrées devant les portes pour boire la crème, et l'astuce s'est propagée d'un quartier à l'autre. |
| 3 | Moineau domestique (*Passer domesticus*) | Verger, Prairie | C | Toute l'année | Il entretient son plumage en prenant des bains de poussière, et vit aux côtés des humains depuis les débuts de l'agriculture, il y a environ 10 000 ans. |
| 4 | Merle noir (*Turdus merula*) | Verger, Sous-bois, Prairie | C | Toute l'année | Seul le mâle est noir avec un bec jaune-orangé : la femelle est brune. C'est souvent l'un des premiers oiseaux à chanter à l'aube et l'un des derniers le soir. |
| 5 | Sittelle torchepot (*Sitta europaea*) | Sous-bois (C), Verger (PC) | C | Toute l'année | C'est le seul oiseau de nos régions qui descend les troncs la tête en bas. Son nom vient de son habitude de maçonner de boue l'entrée de son nid pour l'ajuster à sa taille. |
| 6 | Pinson des arbres (*Fringilla coelebs*) | Prairie, Verger | C | Toute l'année | Son nom latin *coelebs* signifie « célibataire » : Linné avait remarqué qu'en Suède, l'hiver, on ne voyait presque que des mâles, les femelles partant plus au sud. |
| 7 | Bergeronnette grise (*Motacilla alba*) | Mare, Prairie | C | Toute l'année | Elle hoche sans cesse la queue, d'où son surnom de « hochequeue ». On l'appelait aussi « lavandière », car elle accompagnait les laveuses au bord des rivières. |
| 8 | Gallinule poule-d'eau (*Gallinula chloropus*) | Mare | C | Toute l'année | Les jeunes de la première couvée aident souvent leurs parents à nourrir leurs petits frères et sœurs de la couvée suivante. |
| 9 | Chardonneret élégant (*Carduelis carduelis*) | Prairie | PC | Toute l'année | Son nom vient du chardon, dont il extrait les graines grâce à son bec fin et pointu. |
| 10 | Alouette des champs (*Alauda arvensis*) | Prairie | PC | Toute l'année (chante surtout de février à juillet) | Le mâle chante en vol, en s'élevant souvent à plus de 50 m, et peut rester plusieurs minutes suspendu dans le ciel sans cesser de chanter. |
| 11 | Hirondelle rustique (*Hirundo rustica*) | Mare, Prairie | PC | Avril à septembre | Elle passe l'hiver en Afrique, au sud du Sahara, et revient chaque printemps, souvent dans la même grange ou la même étable. |
| 12 | Geai des chênes (*Garrulus glandarius*) | Sous-bois | PC (×2 sept.-nov.) | Toute l'année | À l'automne, un seul geai peut cacher plusieurs milliers de glands dans le sol. Ceux qu'il oublie germent : il plante ainsi des chênes. |
| 13 | Pic épeiche (*Dendrocopos major*) | Sous-bois | PC | Toute l'année | Au printemps, il tambourine sur les branches sèches non pour se nourrir mais pour communiquer : c'est sa façon de « chanter » et de marquer son territoire. |
| 14 | Martin-pêcheur d'Europe (*Alcedo atthis*) | Mare | R | Toute l'année | Le bleu éclatant de son dos ne vient pas d'un pigment : c'est la structure microscopique de ses plumes qui joue avec la lumière. |
| 15 | Roitelet huppé (*Regulus regulus*) | Sous-bois | R (×2 nov.-fév.) | Toute l'année | Il pèse 5 à 6 grammes, à peu près le poids d'une feuille de papier A4 : c'est, avec le roitelet à triple bandeau, le plus petit oiseau d'Europe. |
| 16 | Chouette hulotte (*Strix aluco*) — secrète | Tous, la nuit | R | Toute l'année, 22-7 h | Le fameux « hou-hou-hou » est le chant du mâle ; le « kiwitt » aigu est surtout lancé par la femelle. Leur duo est souvent pris pour le cri d'un seul oiseau. |

**Espèces ajoutées en v1.1** (12 ; insérées **avant** la Chouette, qui reste la dernière page, n° 28). Choix : surtout des oiseaux communs de jardin et des **visiteurs d'hiver**, pour qu'un départ en décembre remplisse le carnet dès les premières semaines ; trois espèces de printemps-été pour le retour des beaux jours. Rareté par décor indiquée entre parenthèses.

| # | Espèce (latin) | Décors | Rareté | Saison (`months`) | Anecdote (vérifiée) |
|---|---|---|---|---|---|
| 16 | Mésange charbonnière (*Parus major*) | Verger (C), Sous-bois (C), Rebord (C) | C | Toute l'année | La bande noire de sa poitrine trahit le sexe : chez le mâle, elle est large et descend jusqu'entre les pattes ; chez la femelle, elle est plus fine. Son chant « ti-tu, ti-tu » rappelle une pompe à vélo. |
| 17 | Troglodyte mignon (*Troglodytes troglodytes*) | Sous-bois (C), Verger (PC) | C | Toute l'année | Il pèse à peine une dizaine de grammes, mais son chant est l'un des plus puissants pour sa taille. Au printemps, le mâle construit plusieurs nids, et c'est la femelle qui choisit celui qu'elle préfère. |
| 18 | Mésange à longue queue (*Aegithalos caudatus*) | Sous-bois (PC), Verger (PC), Rebord (PC) | PC (×1,5 nov.-fév.) | Toute l'année | Sa queue est plus longue que son corps. Les nuits d'hiver, toute la petite bande dort serrée sur une même branche, en rang d'oignons, pour se tenir chaud. |
| 19 | Bouvreuil pivoine (*Pyrrhula pyrrhula*) | Verger (PC), Sous-bois (PC), Rebord (PC) | PC (×2 nov.-mars) | Toute l'année | Le mâle a la poitrine rose-rouge et une calotte noire ; la femelle porte les mêmes motifs en beige rosé. Au printemps, il raffole des bourgeons des arbres fruitiers, au grand dam des jardiniers. |
| 20 | Étourneau sansonnet (*Sturnus vulgaris*) | Prairie (C), Verger (PC), Rebord (PC) | C | Toute l'année | Imitateur hors pair, il glisse dans son chant les cris d'autres oiseaux, et parfois même des sonneries de téléphone. Les soirs d'hiver, des milliers d'étourneaux volent ensemble en nuées qui ondulent dans le ciel. |
| 21 | Pinson du Nord (*Fringilla montifringilla*) | Prairie (PC), Verger (PC), Rebord (R) | PC | Octobre à mars | Il niche en Scandinavie et en Russie et vient passer l'hiver chez nous. Les années où les faînes (les fruits du hêtre) abondent, des millions de pinsons du Nord peuvent se rassembler pour dormir dans une même forêt. |
| 22 | Grive litorne (*Turdus pilaris*) | Verger (PC), Prairie (PC) | PC | Novembre à mars | Elle arrive du nord de l'Europe en bandes bruyantes à la fin de l'automne. L'hiver, elle se régale des pommes tombées au pied des arbres des vergers. |
| 23 | Tarin des aulnes (*Spinus spinus*) | Mare (PC), Sous-bois (PC), Rebord (R) | PC | Octobre à avril | Il se suspend la tête en bas, comme une mésange, pour picorer les minuscules graines des cônes d'aulnes et de bouleaux. Chez nous, on le voit surtout l'hiver : il niche plutôt dans les forêts de conifères du nord et des montagnes. |
| 24 | Grèbe castagneux (*Tachybaptus ruficollis*) | Mare (PC) | PC | Toute l'année | C'est le plus petit grèbe d'Europe. Au moindre danger, il plonge et disparaît en un clin d'œil. Ses poussins se font souvent porter sur le dos de leurs parents. |
| 25 | Pic vert (*Picus viridis*) | Prairie (PC), Verger (R) | PC | Toute l'année | Contrairement aux autres pics, il cherche surtout sa nourriture au sol. Il adore les fourmis, qu'il attrape avec une langue collante si longue qu'elle s'enroule à l'intérieur de son crâne. Son cri ressemble à un éclat de rire. |
| 26 | Fauvette à tête noire (*Sylvia atricapilla*) | Sous-bois (C), Verger (PC) | C | Mars à octobre | Seul le mâle porte une calotte noire ; celle de la femelle est brun-roux. À la fin de l'été, elle se gave de baies, de sureau notamment, pour faire des réserves avant sa migration. |
| 27 | Rougequeue noir (*Phoenicurus ochruros*) | Verger (C), Prairie (PC), Rebord (PC) | C | Mars à novembre | À l'origine oiseau des falaises de montagne, il a adopté nos villages, où les toits et les murs remplacent les rochers. Son chant se termine par un petit grésillement, comme du papier froissé. |
| 28 | Chouette hulotte — secrète | (inchangée, déplacée en dernière position) | | | |

Le Rebord de fenêtre accueille aussi des espèces v1.0 : Rouge-gorge (C), Mésange bleue (C), Moineau (C), Pinson des arbres (PC).

Pondération par décor : un même oiseau garde en général sa rareté partout ; exceptions indiquées entre parenthèses (Sittelle PC au Verger, etc.). Espèces par décor en v1.1 : **Verger 16, Mare 6, Sous-bois 13, Prairie 12, Rebord 11**. Espèces visibles en hiver (décembre-février) : 25 sur 28 (toutes sauf Hirondelle, Fauvette et Rougequeue ; la Chouette seulement la nuit).

### 4.8 Trouvailles et trésors

Une **trouvaille par jour de jeu** dans le nid (le nid brille, sprite `prop.nest:full`).

| Tirage | Proba | Contenu |
|---|---|---|
| Graines | 50 % | 10-25 (uniforme) |
| Trésor | 40 % | Commun 60 / Peu commun 30 / Rare 10 (Rare 15 dès le niv. 6), **puis, dans la rareté tirée, poids ×2 pour les trésors pas encore possédés** (v1.1) ; doublon → +10 graines |
| Friandise | 10 % | Une des 4 friandises au hasard |

Pendant la Semaine des trésors (§4.14) : graines 30 / trésor 60 / friandise 10.

**12 trésors v1.0 — 1re étagère** (`treasure.*`, 16×16) : Galet tout rond, Gland verni, Coquille d'escargot, Brindille fourchue (C) ; Bouton nacré, Bille de verre, Ruban rouge, Plume de geai, Dé à coudre (PC) ; Verre de mer poli, Trèfle à quatre feuilles, Petite clé dorée (R). 1re étagère complète → teinte Nacre. Vitrine « Boîte à trésors » dans le carnet, avec une phrase de l'oiseau par objet (« Je l'ai trouvé près de la clôture ! »).

**10 trésors v1.1 — 2e étagère** (`shelf: 2`). Les 7 premiers sont tirés dans le nid comme les autres ; les 3 derniers sont **exclusifs** (`nest: false`), donnés seulement par leur source.

| id | Nom | Rareté / source | Phrase de l'oiseau |
|---|---|---|---|
| `treasure.hazelnut` | Noisette creuse | C | « Un écureuil l'a vidée… mais la coquille est parfaite ! » |
| `treasure.leaf` | Feuille dorée | C | « Elle est tombée toute seule, juste devant moi. Un cadeau de l'automne. » |
| `treasure.bead` | Perle de bois | PC | « Elle roulait dans l'herbe. Je l'ai rattrapée du bout du bec ! » |
| `treasure.bottlecap` | Capsule brillante | PC | « Elle brille comme une petite lune. Je n'ai pas pu résister. » |
| `treasure.eggshell` | Coquille d'œuf bleu | PC | « Un éclat d'œuf de grive, bleu comme le ciel. Le poussin est parti depuis longtemps ! » |
| `treasure.ammonite` | Petite ammonite | R | « Un coquillage de pierre. Il a des millions d'années : plus vieux que le pommier ! » |
| `treasure.amber` | Goutte d'ambre | R | « De la résine d'arbre devenue pierre. On dirait du miel figé. » |
| `treasure.compass` | Boussole minuscule | Exclusif : Défi « Semaine des trésors » | « Elle indique toujours le nord. Moi, je préfère la direction de chez toi. » |
| `treasure.owlfeather` | Plume de chouette | Exclusif : Défi « Semaine des rencontres » | « Elle est si douce qu'on ne l'entend pas voler. Comme la chouette ! » |
| `treasure.snowglobe` | Boule à neige miniature | Exclusif : 83 jours ensemble | « Secoue-la : il neige sur un tout petit verger ! » |

2e étagère complète → **150 graines + titre « Pie collectionneuse »** (la pie, réputée aimer ce qui brille). Les récompenses `{ kind: 'treasure' }` sans id tirent dans les trésors `nest !== false` ; `{ kind: 'treasure', rarity: 'R' }` (nouveau) tire dans une rareté donnée, avec le même bonus ×2 des non-possédés.

**Trésor exposé (v1.1, niv. 11 ; 2e place au niv. 17)** : dans Carnet → Trésors, un bouton « Exposer près du nid » sur un trésor possédé. Le trésor est dessiné dans la scène, dans chaque décor, à côté du nid : place 1 à `(nid.x − 18, nid.y)`, place 2 à `(nid.x + 18, nid.y)` (origine = milieu du bord bas du 16×16 ; à ajuster si ça déborde d'une branche). Un tap dessus fait dire sa phrase à l'oiseau (bandeau). Aucun nouveau sprite.

### 4.9 Envies du jour, calendrier, événements

#### Envies du jour

3 envies par jour de jeu, tirées par un RNG seedé par `hash(graineSauvegarde + jourDeJeu)` (recharger la page ne les change pas). 3 types distincts parmi les éligibles, au plus une envie de mini-jeu. Récompense : **7 graines + 10 amitié** chacune ; les 3 → **14 graines + 1 friandise** (v1.2.1 ; v1.1 : 10 et 20). Elles ne s'accumulent pas d'un jour à l'autre (pas de dette).

| id | Texte (bulle de l'oiseau) | Condition | Niv. min |
|---|---|---|---|
| `feed_any` | « J'ai un petit creux… » | 2 repas | 1 |
| `feed_treat` | « J'ai envie de {friandise} ! » | Donner cette friandise | 2 |
| `bath` | « Un bain, s'il te plaît ! » | 1 bain | 1 |
| `pet` | « Des câlins ! » | 10 caresses | 1 |
| `whistle` | « On chante ? » | Siffler 3 fois | 1 |
| `feather` | « Joue avec moi ! » | 1 partie de plume | 1 |
| `mg_play` | « On joue à {mini-jeu} ? » | 1 partie complète | selon le jeu |
| `mg_berries` | « Je parie qu'on fait {N} points ! » | Pluie de baies (un des deux modes) ≥ N, **N = min(90, 40 + 4 × niv.)** (v1.0 : min(55, 25 + 3 × niv.)) | 1 |
| `mg_echo` | « Chantons jusqu'à la manche {N} ! » | Chant en écho : N = min(9, 4 + floor(niv. / 2)) | 3 |
| `mg_hide` | « Trouve-moi {N} fois ! » | Cache-cache ≥ N (5, ou 6 dès le niv. 7) | 5 |
| `walk` | « Emmène-moi à {décor} ! » | Aller dans un autre décor possédé | dès 2 décors |
| `observe` | « Regarde, des visiteurs ! » | Observer 2 visiteurs | 1 |
| `wear` | « Mets-moi {accessoire} ! » | Équiper un accessoire possédé | dès 1 accessoire |
| `feeder` | « Tu remplis la mangeoire ? » | Remplir la mangeoire | 3 |
| `trick` | « Regarde ce que je sais faire ! » | Faire faire {tour} (les 6 tours possibles) | 4 |
| **v1.1** | | | |
| `observe_species` | « Je voudrais revoir ce visiteur : {espèce} ! » | Observer cette espèce. Tirée parmi les espèces **déjà vues**, de jour, présentes ce mois-ci dans au moins un décor possédé | 6 |
| `mg_pairs` | « Trouvons toutes les paires en {N} coups ! » | Jeu des paires (un des deux modes) terminé en ≤ N coups, **N = max(10, 16 − floor(niv. / 4))** | 8 (envie de mini-jeu) |
| `water` | « Tu arroses ma plante ? » | Arroser la jardinière. Éligible si une plante est semée (même déjà épanouie) et pas encore arrosée ce jour-là | 9 |
| `cuddle` | « Un gros câlin ? » | 1 câlin (appui long ≥ 2 s) | 9 |
| `display` | « Montre-moi un trésor ! » | Exposer (ou changer) un trésor près du nid. Éligible dès 2 trésors possédés | 11 |
| `photo` | « Prends-moi en photo ! » | Prendre une photo (mode photo) | 14 |

`mg_play` peut aussi tirer le Jeu des paires. Le nombre d'envies reste 3/jour ; avec 21 types au lieu de 15, les journées se ressemblent beaucoup moins.

#### Jours ensemble (cumulés, jamais remis à zéro)

Paliers v1.1 (les paliers v1.0 sont conservés, sauf Lagon déplacé de 21 à 24 ; la règle « tous les 10 jours après 30 » est remplacée par des paliers explicites jusqu'à 90, puis « tous les 10 jours après 100 »).

| Jours | Cadeau | | Jours | Cadeau |
|---|---|---|---|---|
| 2 | 30 graines | | 46 | 2 Festins + 1 trésor |
| 3 | Petit nœud | | 53 | 100 graines + 1 trésor rare |
| 5 | Teinte Lavande | | 60 | Pendentif trèfle + gâteau |
| 7 | Balançoire | | 67 | 100 graines + 1 trésor rare + 3 bains moussants |
| 10 | 80 graines + 1 trésor | | 75 | 150 graines + 2 Festins |
| 14 | Clochette | | 83 | Boule à neige (trésor exclusif) |
| 19 | Teinte Pêche | | **90** | **Grand Concert** + lettre « 90 jours » + Médaillon souvenir + 150 graines |
| 24 | Teinte Lagon | | 100 | Teinte Aurore + 50 graines + 1 trésor |
| 30 | Couronne de pâquerettes + gâteau | | 110, 120, 130… | 50 graines + 1 trésor |
| 34 | 50 graines + 3 bains moussants | | 365 | Lettre spéciale + 200 graines |
| 40 | Teinte Mûre | | | |

#### Le Grand Concert (jour 90)

À la première ouverture du 90e jour ensemble, après le popup du palier, une courte scène scriptée (≈ 20 s, dans le décor courant, voile de crépuscule doux, ambiance coupée) :

1. Bandeau : « Pour vos 90 jours, les amis à plumes de {name} sont venus chanter ! »
2. Jusqu'à **4 visiteurs** arrivent un par un (`fly`, 1,5 s d'écart) sur les 4 points visiteurs : les 4 espèces **les plus observées** du carnet (égalité : la première rencontrée), sans tenir compte du décor, de la saison ni de l'heure. Moins de 4 espèces vues : seulement celles-là.
3. Chacun joue sa signature sonore à tour de rôle (`idle`, notes `fx.note` au-dessus), puis l'oiseau chante **sa** mélodie (`sing`), pluie de cœurs et d'étincelles.
4. Final : l'oiseau fait `happy` puis `bow` ; les visiteurs s'envolent ensemble.
5. Popup : lettre « 90 jours » (§10.5), puis cadeaux.

Aucun nouveau sprite. Bouton « Revoir le Grand Concert » dans Carnet → Souvenirs. Seule contrainte moteur nouvelle : afficher jusqu'à 4 visiteurs en même temps (le jeu normal en garde un seul).

Écran Calendrier : grille du mois avec une petite plume sur chaque jour joué (aucune case « ratée » marquée).

#### Saisons : le calendrier de la nature (v1.2)

> Remplace les saisons de la v1.0 (des particules seulement, sur les dates astronomiques : le 11 décembre était encore « l'automne »). Contrat technique : [ARCHITECTURE.md](ARCHITECTURE.md) § Saisons ; formats et replis du vrai pixel art : [TECH.md](TECH.md) § Variantes saisonnières des décors.

Le jeu suit **les vraies saisons, au jour près** : le 11 décembre, le Verger est poudré de neige, les arbres sont nus, l'herbe est givrée et l'oiseau fait de la buée le matin. Le décor change un tout petit peu chaque jour, jamais d'un coup.

**Principes**

- **Calendrier météorologique**, hémisphère nord (France), sur le **jour de jeu** (date locale du téléphone, bascule à 4 h, §4.0) : **hiver** du 1er décembre à fin février, **printemps** mars-mai, **été** juin-août, **automne** septembre-novembre. `getSeason` renvoie ce découpage (sons, particules, mini-jeux) à la place des dates astronomiques.
- **Une progression continue, pas quatre images** : 19 **paramètres de nature** (de 0 à 1) et 5 **étapes de couleur** sont interpolés **linéairement** entre des **jalons datés** `MM-JJ` (données ci-dessous), sur une année de référence de 365 jours, en boucle (le 31/12 enchaîne sur le 01/01 ; le 29/02 vaut la moyenne du 28/02 et du 01/03). Mêmes valeurs chaque année et pour tout le monde : pas de météo aléatoire (seuls les **jours de flocons** sont tirés, comme en v1.0).
- **Jamais de saut** : aucun paramètre ne bouge de plus de **0,08 par jour** ; les éléments (fleurs, pommes, feuilles…) apparaissent un par un sur des seuils stables, les couleurs changent par une trame ordonnée. Le décor se met à jour à la bascule du jour de jeu (4 h), sans transition.
- **Seulement visuel** : aucune règle de jeu ne lit ces paramètres. Les `months` des espèces (§4.7) restent la seule saisonnalité du gameplay ; visiteurs, envies, économie et règles des mini-jeux sont inchangés.
- **Doux** : l'hiver est cosy (neige, givre, vasque qui fume, lumière chaude au Rebord), jamais triste. L'oiseau n'a jamais froid : aucune jauge, aucun malus, aucun frisson. La lumière de saison est **peinte dans le décor** (ciel, sol, lointains) : elle ne teinte jamais l'oiseau ni les visiteurs (plus de « voile froid / chaud » global).

**Le calendrier de la nature** (ce qu'on voit ; les valeurs exactes sont dans les jalons plus bas)

| Période | Ce qu'on voit |
|---|---|
| **1er-14 déc.** | L'hiver commence : gelées blanches, ciel pâle et laiteux, arbres nus. La neige tient à partir du 3 et gagne chaque jour ; les bords de la Mare gèlent ; givre aux coins des carreaux du Rebord ; la vasque fume ; buée de l'oiseau le matin. **Le 11 décembre** : sol à moitié blanc, branches et clôtures poudrées, givre partout. |
| **15 déc.-14 janv.** | Fêtes d'hiver : flocons tous les jours jusqu'au 2 janvier, la couche s'épaissit ; la Mare se prend en glace autour d'une poche d'eau libre ; pommes tombées, rouges sur la neige (le régal des grives litornes) ; houx du Sous-bois chargé de baies. |
| **15 janv.-5 févr.** | Cœur de l'hiver : tout est blanc, glace et givre au maximum. |
| **6 févr.-fin févr.** | La neige recule en plaques, la glace fond ; perce-neige dès la fin janvier, crocus en février. |
| **mars** | Dégel (dernières plaques vers le 12) ; l'herbe vert-de-gris reverdit ; perce-neige, crocus et anémones au maximum du 1er au 15 ; 20-22 mars : pluie de pétales (événement) ; premiers bourgeons et premières fleurs d'arbres en fin de mois. |
| **avril** | Feuilles vert tendre ; **pommier en fleurs** (pic le 15), aubépine en fleurs derrière la vitre ; pétales qui volent ; pâquerettes, pissenlits, jacinthes des bois. |
| **mai** | Feuillage plein, encore tendre ; fin de la floraison vers le 12 ; prés fleuris ; premiers nénuphars ; premiers coquelicots en fin de mois. |
| **juin** | Vert profond ; **prairie fleurie au maximum** (coquelicots, bleuets, marguerites, trèfle) ; nénuphars en fleur ; petites pommes vertes ; lucioles le soir (pic du 15 juin au 20 juillet). |
| **juillet** | Plein été ; les pommes grossissent. |
| **août** | **L'herbe dore** (pic le 25) ; les fleurs passent ; les pommes rougissent ; lucioles plus rares ; étoiles filantes (événement). |
| **septembre** | **Pommes rouges au Verger** (pic le 15), premières pommes au sol ; les feuilles virent à partir du 20 et commencent à tomber. |
| **octobre** | Feuillage doré puis roux (roux vers le 25) ; feuilles qui tombent en nombre (pic le 25), tapis de feuilles mortes ; champignons au Sous-bois (pic le 10) ; baies rouges dans les haies ; horizons couleur pêche ; courges (événement). |
| **novembre** | Les arbres se dénudent (**nus le 28**), dernières feuilles brunes ; premières gelées vers le 10 ; buée de l'oiseau dès le 20 environ ; fin de mois : premiers flocons possibles (la neige ne tient qu'à partir du 3 décembre). |

**Paramètres de nature** (0 → 1 ; jalons dans `src/data/seasons.js`)

| Paramètre | Ce qu'il pilote | Repères |
|---|---|---|
| `cold` | froid : buée (≥ 0,5), oiseau en boule (≥ 0,6), vasque qui fume (≥ 0,5), lumière chaude du Rebord (≥ 0,4), soleil bas et pâle (Prairie), rais de lumière pâles (Sous-bois) | 1 le 15 janv. ; 0 du 15 mai au 1er sept. ; 0,80 le 11 déc. |
| `snow` | couverture de neige : sol, chapeaux de neige, props | > 0 du 26 nov. au 11 mars ; 1 du 15 janv. au 5 févr. ; 0,44 le 11 déc. |
| `snowfall` | probabilité qu'un jour de jeu soit un jour de flocons | 0,55 le 10 janv. ; 0 du 10 mars au 25 nov. |
| `frost` | givre : herbe, fils, carreaux du Rebord | du 1er nov. au 1er avril ; 1 le 10 janv. ; 0,83 le 11 déc. |
| `ice` | glace de la Mare (1 ≈ 70 % de la surface, jamais tout) | du 5 déc. au 1er mars ; 1 du 20 janv. au 5 févr. |
| `foliage` | feuillage des arbres et arbustes caducs (0 = nus) | 1 du 15 mai au 1er oct. ; 0 du 28 nov. au 25 mars |
| `blossom` | fleurs d'arbres (pommier, aubépine) | 1 le 15 avril ; du 15 mars au 20 mai |
| `fruit` | pommes sur l'arbre | 1 le 15 sept. ; du 1er juin au 25 nov. |
| `ripe` | pommes vertes → rouges (seuil par pomme) | 0,5 le 25 août, 1 dès le 15 sept. |
| `windfall` | pommes tombées au sol (sur la neige l'hiver) | 1 le 15 oct. ; du 20 août au 15 févr. |
| `fallen` | feuilles mortes au sol | 1 le 10 nov. ; du 20 sept. au 15 avril |
| `leafDrop` | feuilles qui tombent (particules) | 1 le 25 oct. ; du 15 sept. au 30 nov. |
| `bulbs` | perce-neige, crocus, anémones | 1 du 1er au 15 mars ; du 20 janv. au 20 avril |
| `springFlowers` | pâquerettes, pissenlits, ficaires, jacinthes des bois | 1 du 25 avril au 20 mai |
| `summerFlowers` | coquelicots, bleuets, marguerites, fleurs de trèfle, salicaires | 1 du 15 juin au 20 juillet |
| `lilies` | nénuphars (fleurs dès 0,85) | 1 en juillet-août ; du 1er mai au 10 nov. |
| `mushrooms` | champignons du Sous-bois | 1 le 10 oct. ; 0 de mi-janvier à fin mars |
| `berries` | baies rouges (houx, aubépine) | 1 le 15 nov. ; du 15 sept. au 15 mars |
| `fireflies` | lucioles du soir (nombre maximal) | 1 du 15 juin au 20 juillet ; du 25 mai au 1er sept. |

**Étapes de couleur** : chaque matière a quelques rampes nommées ; entre deux jalons d'étapes différentes, la matière passe de l'une à l'autre par un fondu (règles de dessin, point 2). `ciel` suit `sky` ; `grass`, `meadow` et `far` suivent `grass` ; `leaf` suit `leaf` ; `mist` (fond du Sous-bois) suit `mist` ; `water` suit `water`.

**Jalons, prêts à copier** dans `src/data/seasons.js` (vérifiés : aucune variation de plus de 0,08 par jour, sauf les deux changements invisibles signalés) :

```js
// [MM-JJ, valeur], jalons triés par date : interpolation linéaire, en boucle sur l'année (365 j ; 29/02 = 58,5).
// Avant le premier jalon et après le dernier : on interpole entre le dernier et le premier (année suivante).
export const SEASON_KEYS = {
  cold:          [['01-15', 1], ['02-15', 0.85], ['03-01', 0.6], ['03-20', 0.3], ['04-20', 0.05], ['05-15', 0],
                  ['09-01', 0], ['10-01', 0.1], ['11-01', 0.3], ['11-20', 0.5], ['12-01', 0.7], ['12-20', 0.9]],
  snow:          [['01-01', 0.8], ['01-15', 1], ['02-05', 1], ['02-20', 0.65], ['03-03', 0.2], ['03-12', 0],
                  ['11-25', 0], ['12-03', 0.12], ['12-15', 0.6]],
  snowfall:      [['01-10', 0.55], ['02-10', 0.45], ['03-01', 0.15], ['03-10', 0], ['11-25', 0], ['12-05', 0.35]],
  frost:         [['01-10', 1], ['02-10', 0.9], ['03-10', 0.35], ['04-01', 0], ['11-01', 0], ['11-20', 0.5], ['12-05', 0.8]],
  ice:           [['01-10', 0.9], ['01-20', 1], ['02-05', 1], ['02-20', 0.4], ['03-01', 0], ['12-05', 0], ['12-25', 0.4]],
  foliage:       [['03-25', 0], ['04-10', 0.3], ['04-25', 0.7], ['05-15', 1], ['10-01', 1], ['10-20', 0.75],
                  ['11-05', 0.4], ['11-20', 0.1], ['11-28', 0]],
  blossom:       [['03-15', 0], ['04-01', 0.4], ['04-15', 1], ['04-30', 0.8], ['05-12', 0.15], ['05-20', 0]],
  fruit:         [['06-01', 0], ['07-01', 0.4], ['08-15', 0.9], ['09-15', 1], ['10-15', 0.7], ['11-10', 0.2], ['11-25', 0]],
  ripe:          [['05-31', 1], ['06-01', 0], ['07-15', 0], ['08-25', 0.5], ['09-15', 1]], // 31/05 → 01/06 : invisible (fruit = windfall = 0)
  windfall:      [['01-15', 0.4], ['02-15', 0], ['08-20', 0], ['09-15', 0.4], ['10-15', 1], ['12-01', 0.8]],
  fallen:        [['01-31', 0.4], ['03-15', 0.1], ['04-15', 0], ['09-20', 0], ['10-15', 0.4], ['11-10', 1], ['12-01', 0.8]],
  leafDrop:      [['09-15', 0], ['10-01', 0.4], ['10-25', 1], ['11-15', 0.7], ['11-30', 0]],
  bulbs:         [['01-20', 0], ['02-10', 0.4], ['03-01', 1], ['03-15', 1], ['04-05', 0.3], ['04-20', 0]],
  springFlowers: [['03-20', 0], ['04-10', 0.6], ['04-25', 1], ['05-20', 1], ['06-15', 0.4], ['07-10', 0.1], ['08-01', 0]],
  summerFlowers: [['05-10', 0], ['06-01', 0.7], ['06-15', 1], ['07-20', 1], ['08-20', 0.5], ['09-20', 0]],
  lilies:        [['05-01', 0], ['06-01', 0.8], ['07-01', 1], ['08-31', 1], ['10-15', 0.4], ['11-10', 0]],
  mushrooms:     [['01-15', 0], ['04-01', 0], ['06-01', 0.3], ['08-31', 0.3], ['10-10', 1], ['11-10', 0.8], ['12-15', 0.2]],
  berries:       [['02-15', 0.8], ['03-15', 0], ['09-15', 0], ['10-15', 0.6], ['11-15', 1]],
  fireflies:     [['05-25', 0], ['06-15', 1], ['07-20', 1], ['08-20', 0.3], ['09-01', 0]],
};

// [MM-JJ, étape] : entre deux jalons d'étapes différentes, fondu de l'une vers l'autre (t de 0 à 1) ;
// deux jalons de même étape = palier.
export const SEASON_STAGES = {
  sky:   [['02-20', 'winter'], ['04-05', 'spring'], ['05-25', 'spring'], ['06-20', 'summer'], ['08-31', 'summer'],
          ['09-30', 'autumn'], ['11-10', 'autumn'], ['12-01', 'winter']],
  grass: [['03-05', 'winter'], ['04-10', 'tender'], ['05-20', 'tender'], ['06-25', 'summer'], ['07-25', 'summer'],
          ['08-25', 'golden'], ['10-01', 'golden'], ['11-20', 'winter']],
  leaf:  [['03-24', 'brown'], ['03-25', 'tender'], ['05-05', 'tender'], ['06-10', 'summer'], ['09-20', 'summer'],
          ['10-08', 'golden'], ['10-25', 'russet'], ['11-15', 'brown']], // 24 → 25/03 : invisible (foliage = 0)
  mist:  [['02-28', 'winter'], ['04-15', 'tender'], ['05-20', 'tender'], ['06-20', 'summer'], ['09-20', 'summer'],
          ['10-10', 'golden'], ['10-30', 'russet'], ['12-01', 'winter']],
  water: [['02-25', 'cold'], ['03-31', 'clear'], ['11-20', 'clear'], ['12-20', 'cold']],
};
```

Valeurs au **11 décembre** (test d'acceptation du PO) : saison `winter` ; `cold` 0,80 ; `snow` 0,44 ; `snowfall` 0,38 ; `frost` 0,83 ; `ice` 0,12 ; `foliage` 0 ; `windfall` 0,71 ; `fallen` 0,73 (sous la neige) ; `berries` 0,94 ; étapes : ciel `winter`, herbe `winter`, eau `cold` (t 0,7).

**Rampes de couleur par étape** (`SEASON_RAMPS`, même fichier). En **gras**, l'étape qui reprend l'aspect actuel des placeholders : ce sont aussi les **couleurs clés de matière** du vrai pixel art (TECH.md).

| Matière (tons) | Étapes |
|---|---|
| `sky` (5, du haut vers l'horizon) | spring `#7cc0ea #94d0ef #b2e0f3 #d4f0f6 #eef8ee` · **summer** `#6fb6e4 #86c8ec #a2d8f0 #c7ecf7 #e2f3ec` · autumn `#7aa8d8 #98bede #b8d0e2 #dcdcd0 #f2e0c0` · winter `#9cb8d8 #b4cce2 #c8dcea #dde8f0 #eef2f4` |
| `grass` (clair, moyen, sombre : sol) | tender `#c4e870 #82c454 #4a8c48` · **summer** `#b5dc63 #6cb04a #3a7d44` · golden `#e2d67c #bcb054 #7e8040` · winter `#a8b88a #7a9466 #4e6a4c` |
| `meadow` (3 : prés du plan moyen) | tender `#d4f080 #aedc66 #88c656` · **summer** `#c8e66e #9fd05a #7cbc4e` · golden `#ecdc8a #d0c060 #a8a048` · winter `#b8c49a #94a878 #728a62` |
| `far` (3 : collines et lointains) | tender `#d8f0c8 #b4dcaa #96c894` · **summer** `#cfe8c4 #a9d4a4 #8cc08e` · golden `#e8e0c0 #d0c8a0 #b4b088` · winter `#d4dcd4 #bcc8c0 #a2b2aa` |
| `leaf` (clair, moyen, sombre, contour) | tender `#c8ec7a #8ccc56 #5a9a48 #3a6a3a` · **summer** `#9ad25e #5fa24c #357a42 #22503a` · golden `#f6d66a #dca83e #a6772a #6a4a20` · russet `#f2a452 #d06a30 #96402a #5e2a1c` · brown `#c8a070 #9a7048 #6a4a30 #46301e` |
| `mist` (4 : fond brumeux du Sous-bois) | tender `#c0e0a8 #a4d090 #88bc78 #72a866` · **summer** `#a8d098 #88bc78 #6ea862 #5a9452` · golden `#e6d8a0 #d2bc80 #b8a066 #9c8a56` · russet `#e8c49a #d4a87c #b88c64 #9a7454` · winter `#e2e8ec #ccd6dc #b6c4cc #a2b2bc` |
| `water` (reflet, eau, profond) | **clear** `#a6e0f0 #4a95d1 #2c5f99` · cold `#c4dcea #6c98be #3c5c84` |

Dérivées : cimes lointaines = `leaf` mêlé à 35 % du dernier ton du ciel du jour ; voûte et buissons du Sous-bois = `leaf` mêlé à 15 % de `#1e3a2a`. (Le vert sombre du feuillage d'été passe de `#3a7d44` à `#357a42` pour ne plus être confondu avec l'herbe.)

**Couleurs fixes de saison** (placeholders ; le vrai pixel art les ajoute à la palette partagée)

| Usage | Couleurs |
|---|---|
| Neige : lumière, neige, ombre, éclat | `#fff6e6` (W), `#e8eef6`, `#c8d2ea` (w), `#ffffff` |
| Givre | `#e8f4fb`, `#cfe6f2` ; traits `#ffffff` |
| Glace | `#f2fbff`, `#d2ecf6`, `#a8d0e6` ; fissures `#7fb2d0` |
| Branches nues | écorce `T` `d` contour `K` ; brindilles `#7a5a44` ; arbres nus lointains `#9a8a84` ; silhouettes de la Mare `#8a7a72` `#6a5a58` ; branches du Sous-bois `#5a4a44` |
| Persistants | sapin `#3e7a52 #2a5a40 #1c3e2e` ; houx `#2f6a3a #1e4a2e`, baies `#e0383a #a01e24` ; lierre `#4a7a3a #2e5a2e` ; laurier `#4a8a4a #2e6a3a #1e4a2e` |
| Paille (roseaux secs) ; épis secs | `#e0c890 #b8985a #806838` ; `#c8a860 #a08040` |
| Fleurs d'arbre | `#ffffff`, `#ffe0ea`, cœur `#f7a1bf` |
| Pommes vertes / rouges | `#c8e070 #94bc48 #5a8a30` / `#ff9a7a #e2574c #a83636` (actuelles) |
| Perce-neige ; crocus ; anémone | `#ffffff` + `#e8eef6`, tige `#6cb04a` ; `#a184d8 #7a5ab8` ou `#ffd84f #e0a020` ; blanc, cœur `#ffd84f` |
| Pâquerette ; pissenlit et ficaire ; jacinthe ; salicaire | blanc, cœur `#ffd84f` ; `#ffd84f #e0a020` ; `#9a8ae0 #6a5ab8` ; `#c060b0 #8a3a80` |
| Baies d'aubépine | `#d8302a #a01e1e` |
| Feuilles mortes | tons moyen et sombre de `leaf` golden, russet ou brown (tirés par feuille) |

**Règles de dessin communes** (placeholders et vrai pixel art)

1. **Seuils stables.** Chaque élément dénombrable (fleur, pomme, bouquet, feuille morte, champignon, baie, touffe) reçoit à la peinture un tirage `u` ∈ [0, 1) du générateur seedé du décor ; il est dessiné si `u < paramètre`. Le peintre fait **toujours les mêmes tirages dans le même ordre**, quelle que soit la date : la saison décide seulement **si** un élément est dessiné et **de quelle couleur**. Les fleurs apparaissent donc une à une et ne changent jamais de place.
2. **Fondu des couleurs.** `sky` : mélange continu ton par ton (`mixHex(from[i], to[i], t)`). Autres matières : trame ordonnée par blocs de 2×2 px, le pixel prend la rampe d'arrivée si `bayer(x >> 1, y >> 1) < t`. Feuillage : par cellules de 4×4 px, la cellule vire si `hash(cellule) < t` (les arbres virent par touffes).
3. **Feuillage et branches nues.** Chaque arbre caduc a un **squelette** (branches maîtresses de 3 à 1 px, brindilles de 1 px) toujours peint **sous** son houppier. Le houppier est découpé en cellules de 4×4 px ; une cellule est gardée si `hash(cellule) < foliage`. Contour et taches de lumière sont calculés sur le masque effectif (forme ∩ cellules gardées). Cime lointaine sans feuilles : trame de brindilles `#9a8a84` (`bayer < 0,4`) dans la forme de la cime.
4. **Neige au sol.** Sur les surfaces horizontales (sol, berges, collines, pelouse, ponton), un pixel est blanc si `bruit(x / 12, y / 5) < 1,1 × snow` (bruit de valeur lissé, seedé par décor) : la neige vient en plaques, puis couvre tout. Bord haut d'une plaque `#fff6e6`, intérieur `#e8eef6`, bord bas et pied des objets `#c8d2ea`, 1 pixel sur 40 `#ffffff` (éclat). Les touffes d'herbe dont `u ≥ snow` dépassent encore.
5. **Chapeaux de neige.** Sur une forme connue (houppier, branche, lisse, poteau, souche, toit, massette, étage de sapin) : chaque pixel de **bord haut** (dans la forme, pixel du dessus hors de la forme) devient neige sur 1 px (2 px si `snow ≥ 0,6`, le second en `#e8eef6`), colonne par colonne si `hash(x) < min(1, 1,6 × snow)`. Pas de chapeau sur un bord presque vertical (il faut un bord haut sur au moins 2 des 3 colonnes voisines, à ±1 ligne).
6. **Givre.** Pointe claire d'une touffe d'herbe → `#e8f4fb` si `u < frost` ; sol sans neige : moucheture `#e8f4fb` si `bayer(x, y) < 0,25 × frost`.
7. **Bords répétés sur téléphone.** Les lignes y = 0 et y = 319 sont prolongées en haut et en bas de l'écran (TECH.md, Rendu) : elles ne contiennent que des aplats répétables (ciel, brume, herbe, neige), jamais une branche ni un élément isolé. Dès `snow ≥ 0,5`, la ligne 319 est uniformément blanche.
8. **Ordre de peinture.** Ciel → lointains → végétation (squelettes, houppiers, fleurs d'arbres, pommes) → sol (herbe, fleurs, feuilles mortes, champignons) → neige au sol → ce qui est **sur** la neige (bulbes, pommes tombées, houx et ses baies) → chapeaux de neige → givre.

**Rendu par décor**

*Le Verger* (`bg.orchard`)
- Ciel `sky` ; collines `far`, prés du plan moyen `meadow`, sol `grass` ; les 8 arbres de l'horizon : cimes lointaines, nues en brindilles selon `foliage`, poudrées de neige.
- **Pommier** : squelette de 7 branches maîtresses partant de la fourche et des deux bras du tronc vers les centres des touffes, puis brindilles ; houppier en cellules (`foliage`), teinte `leaf` ; neige sur les branches et ce qui reste du houppier. La pousse feuillue de la branche basse suit `foliage` ; la branche basse elle-même (et le perchoir qu'elle porte) ne change pas.
- **Fleurs du pommier** (`blossom`) : 40 bouquets de 3 à 5 px sur le houppier et la pousse de la branche basse (en avril, encore sur des branches à moitié nues : c'est voulu).
- **Pommes** (`fruit`) : les 16 actuelles, vertes puis rouges selon `ripe` (seuil propre à chaque pomme) ; **pommes au sol** (`windfall`) : 6, les 2 actuelles + (44,296) (58,306) (84,298) (110,304), dessinées sur la neige.
- Sol : feuilles de trèfle toute l'année (teinte `grass`) ; fleurs de trèfle blanches à cœur rose `summerFlowers` ; 18 marguerites du plan moyen : `max(springFlowers, summerFlowers)` ; 14 pâquerettes et 8 pissenlits au sol : `springFlowers` ; 14 perce-neige (`u < min(1, 1,6 × bulbs)`) et 10 crocus (`u < (bulbs − 0,3) / 0,7`) au pied du pommier et le long de la clôture (x 30-130, y 238-312), sur la neige.
- Feuilles mortes (`fallen`) : 50 taches de 2 px sous le pommier (x 0-120, y 232-318), cachées par la neige.
- Clôture : chapeaux de neige sur les 2 lisses et les 5 poteaux. Hautes herbes du bas (y 314-319) : `grass`, blanches dès `snow ≥ 0,5`.

*La Mare* (`bg.pond`)
- Rideau d'arbres de l'autre rive : les 16 houppiers ronds (`foliage`, `leaf`) devant 3 silhouettes d'arbres nus toujours peintes (troncs de 2 px, éventails de branches) ; **deux sapins toujours verts**, à x 140-162 (ils portent le nid (150,128) en hiver) et x 18-34, coiffés de neige étage par étage.
- Eau `water` ; nénuphars (`lilies`) : les 5 feuilles, leurs 2 fleurs à partir de 0,85.
- **Glace** (`ice`) : sur les pixels d'eau, `dRive + 6 × bruit(x / 10, y / 4) < 22 × ice` (dRive = distance verticale à la rive la plus proche), sauf dans l'ellipse d'eau libre centrée en (88,234), 30×10 px, toujours ouverte (poule d'eau, grèbe). À `ice = 1`, ≈ 70 % de la mare est prise. Glace `#d2ecf6`, `#f2fbff` à moins de 3 px d'une rive ou de l'eau libre, 2 reflets diagonaux blancs, 3 fissures `#a8d0e6` ; plaques de neige sur la glace si `snow > 0,5`.
- Roseaux : tiges `grass` qui virent à la paille quand l'étape `grass` est `golden` ou `winter` (même fondu) ; massettes brunes toute l'année, coiffées de neige.
- Berges : `grass`, neige au sol, galets enneigés dès `snow ≥ 0,4` ; ponton : neige sur le plancher (2 lignes, planche par planche) ; 8 ficaires jaunes sur la berge avant (`springFlowers`) ; 6 salicaires près des roseaux (`summerFlowers`) ; vieux poteau du perchoir coiffé de neige.

*Le Sous-bois* (`bg.woods`)
- Fond brumeux `mist` ; troncs lointains : tons 2 et 3 de `mist`. L'hiver, la brume pâle et les branches nues font un sous-bois clair et silencieux.
- Voûte de feuilles du haut : cellules (`foliage`), teinte `leaf` foncée ; dessous, toujours peintes : 8 branches nues du chêne et des bouleaux vers le haut (2 → 1 px, `#5a4a44`), sans toucher la ligne 0.
- **Lierre** toujours vert sur le chêne : 3 plaques (x 4-22, y 120-260).
- Buissons : les 12 actuels ; le 2e et le 9e sont des **houx** toujours verts avec 6 baies chacun (`berries`), dessinés sur la neige ; les autres perdent leurs feuilles (`foliage`) et deviennent des brindilles.
- Fougères : teinte `leaf` (tendres en avril, rousses en octobre, brunes l'hiver), taille × (0,55 + 0,45 × `foliage`), neige dessus.
- Sol : les 30 feuilles mortes actuelles + 60 (`fallen`) ; la mousse reste verte ; 18 anémones blanches (`bulbs`) ; 24 jacinthes des bois (`springFlowers`) ; champignons : les 3 actuels + 4 en (60,278) (132,290) (160,300) (88,312), `mushrooms`, cachés si `snow ≥ 0,5`.
- Souche : mousse verte toute l'année, chapeau de neige. Rais de lumière : force `0,18 − 0,06 × cold`, teinte de `#fff6c8` vers `#ffffff` selon `cold`.

*La Prairie* (`bg.meadow`)
- Le plus grand ciel : `sky` ; soleil en (152, 26 + round(20 × `cold`)), plus pâle l'hiver (couleurs mêlées vers `#fff8e8` / `#f6e6b0` selon `cold`).
- Colline lointaine `far`, colline du plan moyen `meadow` ; la neige blanchit d'abord les collines (seuil de neige × 1,3 au-dessus de y = 200).
- Fleurs : les 60 points du plan moyen (rouges et bleus : `summerFlowers` ; blancs et jaunes : `springFlowers`) ; les 70 fleurs du bas (coquelicots 45 % et bleuets 30 % : `summerFlowers` ; pâquerettes 25 % : `max(springFlowers, summerFlowers)`) ; les 12 grosses têtes de coquelicot : `summerFlowers` ; 12 crocus sur le flanc de colline : `bulbs`.
- **Herbe dorée** : 30 épis secs quand l'étape `grass` passe par `golden` (élément dessiné si `u <` part de `golden` dans le fondu du jour).
- Poteau : chapeau de neige ; fils givrés (`#e8f4fb`) dès `frost ≥ 0,5`.

*Le Rebord de fenêtre* (`bg.window`) : l'intérieur ne change pas, le jardin suit la saison
- Derrière la vitre : ciel `sky` (4 derniers tons), pelouse `grass`, lointains `far` ; arbre de gauche et branche de la mangeoire : squelette, cellules `foliage`, teinte `leaf` ; haie : 60 % d'aubépine caduque (`foliage`, fleurs `blossom`, 10 baies rouges `berries`), 40 % de laurier toujours vert ; clôture : chapeaux de neige sur les lisses (y 170 et 184) et les pointes des poteaux ; neige sur la pelouse.
- **Givre aux coins des carreaux** (`frost`) : aux 4 coins de chacun des 4 carreaux, rayon `round(2 + 14 × frost)` px ; depuis chaque coin, 4 traits de givre `#ffffff` de la longueur du rayon (à 15°, 35°, 55° et 75°), avec une ramille de 2 px tous les 3 px, sur un voile tramé `#e8f4fb` (`bayer < 0,35`) jusqu'à 60 % du rayon. Il reste à 19 px au moins de la mangeoire et des 4 points visiteurs.
- **Lumière chaude** dès `cold ≥ 0,4` : la flaque de lumière du rebord s'élargit (seuil de trame + 0,2 × `cold`) et un voile `#ffd8a0` d'alpha `0,06 × cold` couvre le mur, les rideaux et le rebord (jamais la vitre). La plante suspendue (d'intérieur) reste verte ; la tasse fume toute l'année.
- Particules de saison derrière la vitre (`particlesMaxY`, inchangé).

*Premiers plans* (`fg.*`) : herbes `grass` (Sous-bois : `grass` mêlé à 15 % de `#1e3a2a`) ; roseaux de la Mare : règle de la paille ; fleurs selon leur paramètre (Verger : marguerites `max(springFlowers, summerFlowers)` ; Prairie : coquelicots et bleuets `summerFlowers`) ; neige : hauteur des herbes × (1 − 0,6 × `snow`), pointes blanches dès 0,3, bande blanche de `round(8 × snow)` px en bas. `fg.window` ne change pas.

**Props**

| Prop | En saison |
|---|---|
| Nid, mangeoire, jardinière (plante comprise), nichoir, perchoir, courge, pots du Cache-cache | **Chapeau de neige généré** sur le sprite (réel ou placeholder) : un pixel opaque dont le pixel du dessus est transparent devient neige, même règle que le point 5. Niveau selon `snow` : 0 si < 0,15 ; 1 (< 0,45) : 1 px sur une colonne sur deux ; 2 (< 0,75) : 1 px partout + un 2e px une colonne sur deux ; 3 : 2 px partout. Au Rebord, rien n'est enneigé sauf la mangeoire (dehors). |
| Jardinière | La plante pousse et fleurit en toute saison (jamais punitif, §4.12) : un tournesol sous un petit chapeau de neige en janvier, c'est voulu. |
| Vasque | Inchangée ; si `cold ≥ 0,5`, de la vapeur monte (« l'eau du bain est tiède ») : particule `steam`, 1 px `#ffffff` α 0,5, monte de 8 à 12 px/s en ondulant de 2 px, vit 1,2 s, une toutes les 350 ms tant que la vasque est là. |
| Trésors exposés, guirlande des Fêtes d'hiver | Inchangés. |

**Particules** (recalées sur le calendrier ; une seule sorte à la fois, par ordre de priorité)

| Particule | Quand | Densité |
|---|---|---|
| Flocons | **Jour de flocons** : `hash(graine:snow:jour) % 1000 < 1000 × snowfall` (≈ 26 nov. → 10 mars) ; **tous les jours** pendant les Fêtes d'hiver (`snowAlways`) | inchangée : 1 / 260 ms, 70 au plus |
| Pluie de pétales | Premier jour du printemps (20-22/03, `petalShower`) | 1 / 0,5 s |
| Pétales | `blossom ≥ 0,15` (≈ 21 mars → 12 mai) | 1 / (2,6 − 1,8 × `blossom`) s : 0,8 s au pic |
| Feuilles | `leafDrop ≥ 0,1` (≈ 19 sept. → 28 nov.) | 1 / (3 − 1,6 × `leafDrop`) s : 1,4 s au pic ; feuille dorée tant que l'étape `leaf` est avant `russet`, rousse ensuite (`fx.leaf`, 2 frames) |
| Lucioles | `fireflies > 0` (≈ 26 mai → 31 août), de 19 h à 23 h | au plus round(7 × `fireflies`) |

Entre deux (début mars, deuxième quinzaine de mai le jour, début septembre) : pas de particule de saison, le décor suffit.

**L'oiseau** (petites touches, aucun nouveau système, aucun nouveau sprite)

- **Buée** : dans les décors d'extérieur, si `cold ≥ 0,5` entre 7 h et 11 h, ou `cold ≥ 0,85` entre 7 h et 22 h (≈ 20 nov. → 7 mars le matin, 15 déc. → 15 févr. toute la journée). Une petite bouffée (particule `breath` : 3 px `#ffffff` α 0,7) devant le bec à chaque cri (piou, pépiement, trille, chant) et toutes les 4 à 7 s au repos ; elle avance de 6 px, monte de 4 px, s'étale et s'efface en 0,9 s. Jamais quand il dort.
- **En boule** : dehors, si `cold ≥ 0,6`, nouvelle action de vie autonome `puff` (poids 12, ajoutée à `bird.idleWeights`) : il joue deux fois le tag `pet` (plumes gonflées, yeux mi-clos), sans cœurs ni son, puis un `blink`. C'est un oiseau qui se met en boule, pas un oiseau qui a froid.
- Au Rebord (dedans) : ni buée ni boule, c'est le coin chaud.
- *Optionnel (P3)* : en hiver, l'envie `wear` tire en priorité un accessoire chaud possédé (bonnet de laine, écharpe tricotée, cache-oreilles), avec la bulle « Il fait tout blanc dehors ! Tu me mets {accessoire} ? ».

**Mini-jeux**

- Fond = **décor de saison du jour** assombri de 25 % (pots du Cache-cache enneigés comme les props). Pas de particules de saison pendant une partie (lisibilité).
- Pluie de baies : en hiver (décembre-février), la **feuille** devient un **flocon** (`mg.snowflake`, même rôle : rien, il virevolte). Le reste des quatre jeux est inchangé (mêmes règles, mêmes sprites).

**Autres écrans** : l'écran titre et l'onboarding montrent le Verger du jour (prologue d'hiver : « Un œuf est tombé dans la neige. Il est encore tiède. » si `snow ≥ 0,3`) ; les vignettes de la Balade et de la Boutique sont des recadrages du décor **du jour** ; le mode photo et le Grand Concert montrent la scène telle qu'elle est.

**Cohérence avec les événements et le carnet**

- **Fêtes d'hiver** (15/12-02/01) : neige au sol de 0,6 à 0,83, flocons tous les jours, guirlande : Noël est blanc. **Chandeleur** et **Fête des cœurs** tombent en plein hiver, au début de la fonte.
- **Premier jour du printemps** (20-22/03) garde ses dates (l'équinoxe, la date que tout le monde connaît) : sa pluie de pétales accompagne les premières fleurs d'arbres et les crocus.
- **Retour des hirondelles** (01-15/04) : pommier qui fleurit. **Étoiles filantes** (10-14/08) : herbe dorée, dernières lucioles. **Fête des courges** (25/10-02/11) : feuillage roux, feuilles qui tombent au maximum.
- **Carnet** : `months` inchangés. Les visiteurs d'hiver arrivent avec la neige (la Grive litorne trouve des pommes au sol jusqu'à mi-février, le Bouvreuil et le Tarin sur les branches nues), l'Hirondelle avec le pommier en fleurs, la Fauvette et le Rougequeue avec les feuilles tendres.

**Debug** (dev, QA, PO ; jamais visible pour la joueuse, aucune option dans le jeu) : `?cheats=1&season=2027-01-15` (ou `01-15`, ou `winter`, `spring`, `summer`, `autumn` = 15/01, 15/04, 15/07, 15/10) force la date **du rendu de saison seulement** (décors, props, particules, oiseau, son de saison), sans toucher à l'horloge, à la sauvegarde, aux visiteurs ni aux événements ; un badge « Saison forcée : 15/01 » le rappelle. En console : `wazo.cheats.season('01-15')`, `season(null)`, `seasonTour(6)` (fait défiler l'année à 6 jours par seconde). Galerie `?debug=sprites` : curseur « jour de l'année » pour les décors. Détail : ARCHITECTURE.md § Saisons.

#### Événements datés (données dans `src/data/events.js`, cadeau réclamable une fois par an)

| id | Nom | Dates | Contenu |
|---|---|---|---|
| `winter` | Fêtes d'hiver | 15/12 → 02/01 | Guirlande lumineuse en haut du décor (`fx.garland`), flocons garantis, cadeau Couronne de houx ; en boutique : teinte Givre, Biscuit cannelle |
| `candlemas` (v1.1) | La Chandeleur | 02/02 | Cadeau 2 crêpes ; crêpes en boutique (8) ce jour-là |
| `valentine` | Fête des cœurs | 12/02 → 14/02 | Cœurs flottants, cadeau Nœud cœur |
| `spring` (v1.1) | Premier jour du printemps | 20/03 → 22/03 | Pluie de pétales (1 particule / 0,5 s au lieu de 2 s), cadeau 1 sachet de Tournesol + 30 graines |
| `swallows` | Retour des hirondelles | 01/04 → 15/04 | Hirondelle garantie au 1er passage Mare ou Prairie de la période, cadeau Couronne de pâquerettes |
| `perseids` | Nuit des étoiles filantes | 10/08 → 14/08, 21-2 h | Une étoile filante toutes les 15-30 s ; la toucher = un vœu, +5 graines (max 10/nuit) |
| `pumpkins` | Fête des courges | 25/10 → 02/11 | Courge posée au sol (`prop.pumpkin`), cadeau Chapeau citrouille |
| `birthday` | Anniversaire de {Nom} | Date d'éclosion, chaque année | Gâteau, Chapeau de fête, 50 graines, bandeau « {Nom} a {n} an(s) ! » |
| `monthly` | Moisiversaire | Même jour du mois que l'éclosion (dernier jour du mois si absent) | Gâteau, bulle « Ça fait {n} mois qu'on se connaît ! » |
| `secret` | Dates secrètes | 15/05 et 25/12 (`src/data/secrets.js`) | Lettre de l'oiseau à la joueuse + cadeau unique (ci-dessous) |

Popup à la première ouverture pendant l'événement. Les objets d'événement restent acquis pour toujours.

#### Dates secrètes (v1.1)

Trois choses différentes, à ne pas confondre :

| | Quoi | Quand | Qui est fêté | Ton |
|---|---|---|---|---|
| `winter` | Fêtes d'hiver (événement public) | 15/12 → 02/01 | Tout le monde | Décor de fête, boutique |
| `birthday` | Anniversaire **de l'oiseau** | Date d'éclosion, chaque année | L'oiseau (« {Nom} a 1 an ! ») | Gâteau, Chapeau de fête |
| `secret` 25/12 | **Noël** | 25 décembre | La joueuse | Lettre de l'oiseau à chatChoux, Étoile de Noël |
| `secret` 15/05 | **Anniversaire de la joueuse** | 15 mai | La joueuse | Lettre de l'oiseau à chatChoux, Oreilles de chat |

**Règles** (s'ajoutent au fonctionnement v1.0 de l'événement `secret`) :

- Le surnom **« chatChoux »** (écrit exactement ainsi) n'apparaît **que ces deux jours-là**, deux fois au plus : dans la phrase d'accueil et dans la lettre.
- **Accueil** : à la première ouverture de ce jour de jeu, la phrase d'accueil habituelle (« Bonjour ! ») est remplacée par le champ `hello` de l'entrée.
- **Ordre des popups** : la lettre secrète passe **en dernier**, après les autres popups d'événement du jour (le 25/12 : Fêtes d'hiver d'abord si elles n'ont pas encore été vues, puis la lettre ; si l'éclosion tombe un 15 mai : anniversaire de l'oiseau, puis la lettre). C'est le « dernier cadeau ».
- **Lettre** : le popup affiche le titre, le message (paragraphes séparés par `\n\n`, rendus avec `white-space: pre-line`) et la signature « — {name} » si `signed: true`. Bouton « Ouvrir le cadeau » (comportement v1.0). Rangée ensuite dans Carnet → Souvenirs → Lettres.
- **Cadeaux** : `giftAccessory` (v1.0) + nouveau champ `gifts` (liste de récompenses, même format que `unlocks.js`). Accessoire déjà possédé les années suivantes → 50 graines (règle des doublons).
- **Effets de scène** : nouveau champ `fx` (mêmes clés que `events.js` : `hearts`, `cake`…), actifs toute la journée.
- Si la date tombe le jour de l'éclosion, tout arrive à la fin du tutoriel (phase `play`).

**Entrées prêtes à copier** dans `src/data/secrets.js` (remplace `export const SECRETS = [];`) :

```js
export const SECRETS = [
  {
    month: 5, day: 15, // anniversaire de la joueuse
    title: "C'est ton anniversaire !",
    hello: 'Bonjour, chatChoux ! {name} a une surprise pour toi.',
    message:
      "Joyeux anniversaire, chatChoux ! Tout le verger me l'a chuchoté ce matin : le pommier, le vent, et même le merle, qui a chanté faux mais de tout son cœur.\n\n" +
      "J'ai cherché le plus beau cadeau du monde… et j'ai eu une idée : aujourd'hui, je me déguise en petit chat, rien que pour toi. Miaou ? Euh… piou !\n\n" +
      'Je te souhaite une journée toute douce, pleine de rires, de câlins et de gâteau. Tu es mon rayon de soleil préféré.',
    giftAccessory: 'acc.head.catears',
    gifts: [{ kind: 'food', id: 'item.cake', qty: 1 }],
    fx: ['hearts', 'cake'],
    signed: true,
  },
  {
    month: 12, day: 25, // Noël
    title: 'Une lettre sous le sapin',
    hello: 'Bonjour, chatChoux ! {name} a une lettre pour toi.',
    message:
      "Joyeux Noël ! Cette nuit, j'ai guetté le ciel pour voir passer le traîneau… et je me suis endormi{e} sur ma branche, le bec dans les plumes.\n\n" +
      "Alors j'ai préparé mon cadeau moi-même : une étoile, comme celle tout en haut du sapin. Je la porterai rien que pour toi.\n\n" +
      "Merci pour les graines, les bains, les chansons, et pour ton doigt tout chaud quand il fait froid dehors. Le plus beau cadeau de mon hiver, c'est toi.",
    giftAccessory: 'acc.head.xmasstar',
    gifts: [{ kind: 'food', id: 'item.cookie', qty: 3 }],
    fx: [],
    signed: true,
  },
];
```

(Le 25/12, « chatChoux » est dans la phrase d'accueil ; la lettre commence par « Joyeux Noël ! » pour ne pas le répéter. Le 15/05, il est dans l'accueil et en ouverture de lettre. `{e}` accorde « endormi » avec le pronom de l'oiseau.)

### 4.10 Ambiance sonore (WebAudio synthétisé, placeholder)

- Démarrage de l'`AudioContext` au premier geste. Deux bus : **Sons** (défaut 0,7) et **Ambiance** (défaut 0,3), réglables et coupables dans Options. Vibration courte optionnelle (`navigator.vibrate(10)`, ignorée là où non supportée).
- **Voix de l'oiseau** : hauteur de base `f0 = 2200 + (hash(nom) % 800)` Hz. « Piou » = sinus glissant de `f0 × 1,3` à `f0` en 90 ms (attaque 5 ms). Pépiement = 2-4 « tsip » montants de 50 ms espacés de 90-160 ms. Joie = trille de 6 notes de 50 ms. Bouderie = un « tsip » grave (`f0 × 0,7`). **Son chant** (niv. 7) : 8 notes sur la gamme pentatonique de `f0`, rythme et ordre tirés du hash du nom, identiques pour toujours.
- **Signatures des visiteurs** (approximations, pas des enregistrements) : paramètres par espèce dans `visitors.js` (`{ wave, notes, pattern }`). Exemples : Merle = sinus flûté grave (1 200-1 800 Hz) ; Pic = rafale de bruit, 15 coups/s pendant 1 s ; Chouette = « hou » sinus 400 Hz avec vibrato + « kiwitt » montant ; Alouette = trille continue de 3 s.
- **Ambiances par décor** (boucles génératives très douces) : Verger = brise (bruit filtré passe-bas 400 Hz, LFO lent) ; Mare = brise + « plics » aléatoires (sinus 800-1 200 Hz, toutes les 1-3 s) ; Sous-bois = froissement de feuilles (bruit passe-bande 2 kHz) ; Prairie = vent + grillons en été (impulsions 4,5 kHz). Nuit : grillons partout.
- **Interface** : clic doux (sinus 600 Hz, 30 ms), achat (2 notes montantes), niveau d'amitié (arpège Do-Mi-Sol-Do), graines gagnées (petits « tic »).
- Pas de musique par défaut. **v1.1** : la **Boîte à musique** (achat, niv. 16, §4.13) ajoute un 3e bus **Musique** (défaut 0,25). Ambiance `window` du Rebord de fenêtre : crépitement de cheminée (§4.6). Signatures des 12 nouvelles espèces : §10.2.

### 4.11 État sauvegardé (pour les devs)

`version`, `seed`, `createdAt` (éclosion), `bird` {`name`, `palette` {body, wing, belly, accent}, `equip` {head, neck}, `favoriteFood`, `molted`}, `needs` {satiety, clean, fun}, `lastTick`, `friendship`, `seeds`, `foods` {id: qté}, `owned` {teintes, acc, decors, perches}, `decor`, `perch`, `carnet` {espèce: {count, firstSeen}}, `treasures` [], `days` {count, lastDayKey, played: [dayKeys]}, `daily` {dayKey, quests, questDone, caps, fullGames, nestClaimed}, `records` {berries, echo, hide}, `feederUntil`, `events` {id: annéeRéclamée}, `settings` {sfx, ambience, vibrate}.

Ajouts v1.1 (détail et migration au §10.3) : `supplies` {id: qté}, `owned.specials` [], `feederKind`, `planter` {plant, stage, wateredOn}, `herbier` [], `display` [], `weekly` {…}, `medals` {}, `records` (+ modes Défi et paires), `flags.concertSeen`, `flags.v11Intro`, `settings.music` (l'étape du nichoir se déduit de `owned.specials`).

### 4.12 Jardinière, herbier et nichoir (v1.1)

#### Jardinière (niv. 9)

Une petite jardinière en bois (`prop.planter` 24×32) apparaît dans **chaque décor**, au point `planter`. Un seul contenu, global (la même plante dans tous les décors). Elle donne un rituel quotidien de 5 secondes, une attente de 3 jours et un effet visible sur le carnet.

- **Semer** : tap sur la jardinière → petit panneau HTML « Jardinière » : liste des sachets possédés (`supplies`) ; « Semer » consomme 1 sachet. Si une plante est déjà là : confirmation « La plante actuelle sera remplacée. Semer quand même ? ».
- **Arroser** : bouton « Arroser » du même panneau. **Une fois par jour de jeu.** Particules `fx.drop`, +2 entrain. Chaque arrosage fait avancer d'**un stade** (deux pendant la Semaine du jardin) : semis `seeded` (stade 0) → `sprout` pousse (1) → `bud` bouton (2) → **fleur** (3, tag du nom de la plante). Semis + 3 arrosages = fleur (3 jours ; on peut semer et arroser le même jour).
- **Jamais de flétrissement** : sans arrosage, la plante attend simplement. Une plante épanouie le reste **jusqu'à ce qu'elle soit remplacée** ; on peut continuer à l'arroser (+2 entrain, compte pour l'envie `water` et la Semaine du jardin). « Fleur » désigne le stade final : pour le houx, ce sont des baies.
- **Effet en fleur** : les espèces associées ont leur poids de tirage **×3** (dans les décors où elles viennent déjà ; la plante n'ajoute pas d'espèce à un décor).
- **Herbier** (Carnet → nouvel onglet **Herbier**, 4 pages) : à la première floraison de chaque plante, popup + page (nom, phrase, espèces attirées) + **30 graines**. Herbier complet → **100 graines + titre « Main verte »**.

| Sachet (`supplies`) | Plante | Prix | Attire (×3) | Phrase de l'herbier (vérifiée) |
|---|---|---|---|---|
| `seed.sunflower` | Tournesol | 40 | Mésange bleue, Mésange charbonnière, Pinson des arbres, Pinson du Nord, Chardonneret | Ses graines riches en huile font partie des préférées des mésanges et des pinsons. |
| `seed.teasel` | Cardère | 50 | Chardonneret (×4 au lieu de ×3) | Le chardonneret est l'un des rares oiseaux dont le bec fin peut aller chercher les graines au fond de ses têtes épineuses. |
| `seed.holly` | Houx | 60 | Merle noir, Grive litorne | Ses baies rouges restent sur l'arbuste une bonne partie de l'hiver et nourrissent merles et grives quand la nourriture se fait rare. |
| `seed.elder` | Sureau | 60 | Fauvette à tête noire, Étourneau sansonnet, Merle noir | À la fin de l'été, les fauvettes à tête noire se gavent de ses baies noires pour faire des réserves avant leur long voyage vers le sud. |

#### Nichoir (niv. 15) — le grand projet d'épargne

Un projet en 3 étapes, vendu dans Boutique → Décors & objets comme trois achats successifs (chacun n'apparaît qu'après le précédent). Chaque étape change le sprite `prop.birdhouse` (24×32) posé au point `birdhouse` du **Verger** :

| Étape | id (`owned.specials`) | Prix | Sprite | Popup |
|---|---|---|---|---|
| 1 | `special.birdhouse1` | 500 | `planks` (planches posées contre le tronc) | « {name} a apporté les planches. Le nichoir prend forme ! » |
| 2 | `special.birdhouse2` | 700 | `roof` (caisse avec toit) | « Le toit est posé ! Encore un petit effort… » |
| 3 | `special.birdhouse3` | 800 | `done` (nichoir terminé, trou d'envol) | « Le nichoir est terminé ! Les mésanges vont adorer. » |

Nichoir terminé : au Verger, Mésange bleue et Mésange charbonnière ont un poids ×2 et peuvent utiliser le point `birdhouse` comme **5e point d'arrivée** (posée sur le toit). Aucun autre effet : c'est un objectif d'épargne qui se voit.

### 4.13 Nouveaux tours, mode photo, boîte à musique (v1.1)

**Tours** (Jouer → Tours ; +3 entrain chacun, comme en v1.0) :

| id | Nom | Niv. | Déroulé |
|---|---|---|---|
| `concert` | le Petit concert | 13 | Enchaînement de tags existants : `sing` ×2, `happy`, `sing`, `bow` ; notes `fx.note` ; joue **sa** mélodie (8 notes). Aucun sprite. |
| `wave` | le Salut | 16 | Nouveau tag `wave` (4 frames, 140 ms, aile levée qui s'agite) ; un « piou » joyeux. |
| `finale` | le Grand final | 19 | Enchaînement : `dance`, `spin`, `happy`, `bow` ; cœurs + étincelles. Aucun sprite. |

Les tours « enchaînement » sont décrits dans les données par une liste de tags (`combo`), joués à la suite par l'acteur de l'oiseau.

**Mode photo** (niv. 14) : bouton « Photo » dans le panneau Style. L'interface HTML se masque 1 s, un petit « clic » d'appareil, la scène courante (sans HUD, avec l'oiseau, son perchoir, ses accessoires, le visiteur éventuel) est recopiée dans un canvas hors écran **×4 au plus proche voisin** (720×1280, aucun texte ajouté). Partage via `navigator.share({ files })` si `navigator.canShare` le permet, sinon téléchargement `wazo-{nom}-{AAAA-MM-JJ}.png`. Rien n'est envoyé ailleurs. Compte pour l'envie `photo`.

**Boîte à musique** (`special.musicbox`, boutique 800, niv. 16) : achetée une fois, elle active une musique de fond générative et douce, réglable dans Options (curseur **Musique**, défaut 0,25, 0 = coupée). Phrases de 8 notes (sinus + triangle léger, attaque 10 ms, déclin 600 ms), une note toutes les 400-800 ms, gamme pentatonique de la voix de l'oiseau transposée deux octaves plus bas (`f0 / 4`), puis 4-8 s de silence. Baissée de moitié pendant les mini-jeux ; coupée la nuit (22-7 h) pour laisser les grillons. Icône boutique : `fx.note`.

### 4.14 Défi de la semaine (v1.1, dès le niv. 6)

Le **micro-événement hebdomadaire** : un thème qui change un petit quelque chose au jeu pendant 7 jours, avec un objectif cumulatif facile et un objet unique à la clé.

- **Période** : 7 jours de jeu consécutifs (calendaires, pas joués), comptés à partir du jour où le niveau 6 est atteint (`weekly.start`). Période n° `p = floor((jourDeJeu − start) / 7)`. Une nouvelle carte s'ouvre à la première ouverture d'une nouvelle période (popup « Défi de la semaine : {thème} ! » + effet + objectif).
- **Objectif** : un compteur cumulatif sur la période, calibré pour **≈ 4-5 jours de jeu normal sur 7** (elle peut sauter 2-3 jours sans rien rater).
- **Choix du thème** (déterministe, sans hasard) : parmi les thèmes **éligibles** (prérequis remplis), d'abord ceux **jamais réussis**, dans l'ordre de la liste ; sinon celui réussi le moins de fois (égalité : ordre de la liste). On évite le thème de la période précédente s'il existe une autre possibilité. Un défi non terminé n'est pas perdu : il reviendra.
- **Récompense** : 1re réussite = **objet unique + 30 graines** ; réussites suivantes = **50 graines + 1 trésor**. Popup à la réussite ; l'effet du thème continue jusqu'à la fin de la période.
- **Fin de période sans réussite** : bandeau doux à la première ouverture suivante : « La semaine est finie ! Pas grave : ce défi reviendra. » Aucune autre conséquence.
- **Affichage** : section « Défi de la semaine » sous les envies dans le panneau Envies (nom, effet, barre « {progress} / {target} », « Encore {n} jours »). Pastille sur l'icône Envies quand une carte s'ouvre. Page « Défis » dans Carnet → Souvenirs : les 12 thèmes, réussis ou non (silhouette), avec l'objet gagné.

| # | id | Nom | Effet pendant la semaine | Objectif | Prérequis | 1re récompense |
|---|---|---|---|---|---|---|
| 1 | `tits` | Semaine des mésanges | Mésange bleue, charbonnière et à longue queue : poids ×3 | Observer 6 mésanges (ces 3 espèces seulement ; ≈ la moitié des visiteurs au Verger, au Sous-bois et au Rebord) | — | Teinte Saphir |
| 2 | `berries` | Semaine des baies | Pluie de baies : graines dorées 2 fois plus fréquentes (poids ×2, les deux modes) | 300 points cumulés à la Pluie de baies | — | Teinte Cerise |
| 3 | `song` | Semaine du chant | Chant en écho : +5 graines par partie complète (avant la réduction éventuelle) | Siffler 15 fois | Chant en écho | Barrette note de musique |
| 4 | `pond` | Semaine de la mare | Chance de visiteur 0,6 à la Mare | 6 visiteurs observés à la Mare | Posséder la Mare | Chapeau nénuphar |
| 5 | `treasures` | Semaine des trésors | Trouvaille : graines 30 / trésor 60 / friandise 10 | Ouvrir le nid 5 jours | — | Boussole minuscule (trésor exclusif) |
| 6 | `treats` | Semaine gourmande | Les 4 friandises à −50 % en boutique | Donner 10 friandises | Boutique | Teinte Citron vert |
| 7 | `woods` | Semaine du sous-bois | Chance de visiteur 0,6 au Sous-bois | 6 visiteurs observés au Sous-bois | Posséder le Sous-bois | Chapeau-champignon |
| 8 | `games` | Semaine des jeux | 5 parties pleinement récompensées par jour au lieu de 4 | 15 parties complètes | Cache-cache | Teinte Fuchsia |
| 9 | `meadow` | Semaine de la prairie | Chance de visiteur 0,6 à la Prairie | 6 visiteurs observés à la Prairie | Posséder la Prairie | Fleur de coquelicot |
| 10 | `garden` | Semaine du jardin | Chaque arrosage fait avancer la plante de 2 stades | Arroser 5 fois | Jardinière | Teinte Olive |
| 11 | `cuddles` | Semaine des câlins | Humeur Radieuse dès 65 (au lieu de 75) | 75 caresses | — | Teinte Vieux rose |
| 12 | `meetings` | Semaine des rencontres | Espèces jamais vues : ×5 (au lieu de ×2,5) ; Chouette : 20 % la nuit | Observer 12 visiteurs | — | Plume de chouette (trésor exclusif) |

Avec une joueuse assidue, les périodes commencent aux jours 7, 14, 21… 84 : les 12 thèmes sont vus avant le jour 90 (un thème inéligible, faute de décor acheté, est simplement décalé).

---

## 5. Écrans et navigation

Canvas 180×320 + couche HTML alignée sur le canvas (dimensions en px logiques × facteur d'échelle). Le texte est toujours en HTML ; dans le canvas, seules des bulles à icône (`ui.bubble` + icône 8×8). Portrait uniquement.

| Écran | Contenu | Boutons |
|---|---|---|
| **E1 Titre** | Décor courant en fond, logo | Continuer / Commencer, Options |
| **E2 Prologue & éclosion** | Canvas scripté (§2), bandeau texte en haut | Aucun (gestes) |
| **E3 Robe & nom** | Panneau bas : aperçu, choix | ◀ ▶, C'est lui !, Une idée ?, Valider |
| **E4 Scène principale** | Décor, perchoir, oiseau, nid, vasque, mangeoire, visiteur, particules | Barre haute + barre basse (ci-dessous) |
| **E5 Plateau Soins** | Bande au-dessus de la barre basse : aliments (glisser), jauges en icônes | Bain, Siffler, fermer |
| **E6 Jouer** | Panneau : Plume, Tours (liste de 6), **4** mini-jeux (records Normal / Défi, médailles, verrou « Niveau N ») | Normal, Défi |
| **E7 Mini-jeu** | Canvas plein ; HUD : score à gauche, temps/manche à droite | Pause (Reprendre / Quitter) ; résultat : Rejouer / Retour |
| **E8 Balade** | Cartes de décors : vignette = recadrage 60×60 du décor **tel qu'il est aujourd'hui** (saison, §4.9 ; pas de mise à l'échelle), espèces déjà vues ici, prix/verrou | Y aller, Acheter |
| **E9 Style** | Panneau bas (45 % de l'écran), oiseau visible au-dessus ; onglets Couleurs (zone puis teinte, grille défilante de 42) / Accessoires (tête, cou, aucun) / Perchoir | Onglets, Retirer, **Photo** (niv. 14), Fermer |
| **E10 Boutique** | Onglets **Provisions** / Teintes / Accessoires / **Décors & objets**, solde ; étiquette « −50 % » pendant la Semaine gourmande | Acheter → Confirmer |
| **E11 Carnet** | Onglets Oiseaux (grille 4 colonnes, 28 pages, silhouettes « Revient en {mois} » hors saison) / Trésors (2 étagères, bouton « Exposer près du nid ») / **Herbier** (niv. 9) / Souvenirs (jours ensemble, calendrier, plat préféré, records, **médailles**, **défis**, certificat, lettres, **Revoir le Grand Concert**) | Page espèce : Écouter, ◀ ▶ |
| **E12 Envies** | 3 envies + barre de progression, bonus des 3 ; **section Défi de la semaine** (niv. 6+) | Fermer |
| **E13 Options** | Sons, Ambiance, **Musique** (si boîte à musique), Vibrations ; Sauvegarde : Exporter (texte à copier), Importer (coller) ; Renommer l'oiseau ; conseil « Ajouter à l'écran d'accueil » ; Crédits ; Recommencer (double confirmation, avec rappel d'exporter) | — |
| **E14 Jardinière** (v1.1) | Petit panneau au tap sur la jardinière : plante et stade, sachets possédés, « Déjà arrosée aujourd'hui » | Arroser, Semer, Fermer |
| **E15 Mangeoire** (v1.1) | Au tap sur la mangeoire dès le niv. 7 : choix du remplissage, minuteur | Remplir — 20, Festin (×n), Fermer |
| **Popups** | Niveau d'amitié (+ lettre de niveau dès le 11), nouvelle espèce, trouvaille, retrouvailles, palier jours ensemble, événement, mue ; **v1.1** : Défi de la semaine (ouverture, réussite), médaille, floraison (herbier), étape du nichoir, lettre secrète, Grand Concert | OK |

**Barre haute** (y 0-20) : icône d'humeur + nom · cœur + niveau + barre de progression · graines (tap → Boutique) · parchemin Envies (pastille du nombre restant) · engrenage Options.

**Barre basse** (y 292-320) : 6 boutons de 30×28 : **Soins · Jouer · Balade · Style · Boutique · Carnet**. Pastille sur un bouton quand il y a du nouveau (objet débloqué, espèce observée).

Les panneaux sont des « tiroirs » qui montent du bas et laissent l'oiseau visible ; un seul ouvert à la fois ; fermeture par bouton ou tap sur la scène.

---

## 6. Liste des sprites

Format TECH.md (planche horizontale + JSON). L'oiseau regarde **vers la droite** ; la gauche = miroir en code. Priorité : **P1** indispensable au premier jour, **P2** MVP, **P3** MVP si le temps le permet (sinon placeholder conservé).

### Oiseau principal `bird` — frame 48×48, recolorable (4 zones), pixels marqueurs tête/cou

| Tag | Frames | ms | dir | Usage | Prio |
|---|---|---|---|---|---|
| `idle` | 4 | 220 | pingpong | Respiration | P1 |
| `blink` | 2 | 90 | forward | Clignement | P1 |
| `hop` | 4 | 70 | forward | Sautiller, déplacement au sol | P1 |
| `fly` | 4 | 70 | forward | Vol perchoir ↔ sol, arrivée | P1 |
| `eat` | 4 | 110 | forward | Picorer | P1 |
| `pet` | 4 | 150 | pingpong | Caresse, yeux fermés, gonflé | P1 |
| `happy` | 4 | 90 | forward | Saut ailes battantes | P1 |
| `sing` | 3 | 140 | pingpong | Bec ouvert, gorge gonflée | P1 |
| `sleep` | 2 | 700 | pingpong | Dort, tête dans les plumes | P1 |
| `sulk` | 2 | 450 | pingpong | Dos tourné, boudeur | P1 |
| `bathe` | 4 | 90 | forward | Bain (dans la vasque) | P2 |
| `shake` | 4 | 60 | forward | S'ébrouer | P2 |
| `preen` | 4 | 140 | forward | Se lisser les plumes | P2 |
| `yawn` | 3 | 180 | forward | Bâillement | P2 |
| `dizzy` | 4 | 100 | forward | Étourdi (mini-jeu) | P2 |
| `dance` | 6 | 110 | forward | Tour niv. 4 | P3 |
| `bow` | 4 | 160 | forward | Tour niv. 6 | P3 |
| `spin` | 6 | 70 | forward | Tour niv. 8 | P3 |
| `wave` (v1.1) | 4 | 140 | forward | Tour « le Salut » niv. 16 (aile levée qui s'agite) | P3 |

Total 72 frames (P1 : 33). Pieds au point (24,46) de la frame.

### Autres sprites

| id | Frame | Tags (frames @ ms) | Prio |
|---|---|---|---|
| `egg` | 24×24 | `idle` 1, `wobble` 4@90, `crack` 2@250, `hatch` 5@110 | P1 |
| `visitor.robin` … (16 espèces, ids ci-dessous) | 24×24 | `idle` 2@400 pingpong, `hop` 2@100, `fly` 2@90 | Rouge-gorge P1, autres P2 |
| `bg.orchard` | 180×320 | 1 frame | P1 |
| `bg.pond`, `bg.woods`, `bg.meadow` | 180×320 | 1 frame | P2 |
| `fg.orchard`, `fg.pond`, `fg.woods`, `fg.meadow` (premier plan optionnel : herbes devant l'oiseau) | 180×64 | 1 frame | P3 |
| `perch.branch` | 64×32 | 1 | P1 |
| `perch.log`, `perch.ring`, `perch.swing` | 64×32 | 1 | P2 |
| `prop.nest` | 32×24 | `empty` 1, `full` 2@300 (brillance) | P1 |
| `prop.bath` | 40×24 | `idle` 2@400 (eau) | P1 |
| `prop.feeder` | 24×32 | `empty` 1, `full` 1 | P2 |
| `prop.feather` | 16×16 | 1 (plume-ficelle) | P2 |
| `prop.pumpkin` | 24×24 | 1 | P3 |
| `item.seedmix`, `item.apple`, `item.sunflower`, `item.raspberry`, `item.suet`, `item.cookie`, `item.cake` | 16×16 | 1 | P1 (seedmix, raspberry), P2 |
| `acc.head.*` (10), `acc.neck.*` (8) | 16×16 | 1 | `acc.head.fluff` P1, autres P2 |
| `treasure.*` (12) | 16×16 | 1 | P2 |
| `mg.raspberry`, `mg.blueberry`, `mg.goldseed`, `mg.leaf`, `mg.pinecone` | 12×12 | 1 | P2 |
| `mg.flower` | 32×32 | `off` 1, `on` 1 (couleurs clés `accent`, recolorée ×4) | P2 |
| `mg.pot` | 32×32 | `closed` 1, `lifted` 1 | P3 |
| `fx.heart`, `fx.note`, `fx.zzz`, `fx.leaf`, `fx.petal` | 8×8 | 1 | P1 (heart, note), P2 |
| `fx.sparkle` | 8×8 | 3@80 | P2 |
| `fx.drop`, `fx.snow`, `fx.firefly` | 4×4 | 1 | P2 |
| `fx.star` (étoile filante) | 16×8 | 1 | P3 |
| `fx.garland` | 180×24 | 2@600 (clignote) | P2 (événement d'hiver) |
| `ui.seed`, `ui.heart` | 12×12 | 1 | P1 |
| `ui.mood` | 12×12 | 4 frames fixes (radieux, content, ronchon, boudeur) | P1 |
| `ui.bubble` | 16×16 | 1 (bulle de pensée) ; icônes de besoin via `item.*` et `fx.*` | P1 |
| `ui.icons` | 16×16 | 6 frames fixes (Soins, Jouer, Balade, Style, Boutique, Carnet) | P1 |

**ids des visiteurs** : `visitor.robin`, `visitor.bluetit`, `visitor.sparrow`, `visitor.blackbird`, `visitor.nuthatch`, `visitor.chaffinch`, `visitor.wagtail`, `visitor.moorhen`, `visitor.goldfinch`, `visitor.skylark`, `visitor.swallow`, `visitor.jay`, `visitor.woodpecker`, `visitor.kingfisher`, `visitor.goldcrest`, `visitor.owl`.

Les icônes HTML (graines, boutons, objets de boutique) réutilisent ces sprites : vrai PNG si présent, sinon `toDataURL()` du placeholder.

### Nouveaux sprites v1.1

Règle de sobriété : les récompenses « gratuites » en art (21 teintes, 3 tours sur 6, médailles, défis, Grand Concert, mode photo, boîte à musique) ne demandent **aucun** sprite. Le reste est majoritairement en petits formats (16×16, 24×24). Priorités v1.1 : **P1** = nécessaire au lancement de la v1.1 ; **P2** = contenu des 30 premiers jours ou des dates secrètes ; **P3** = contenu tardif ou secondaire (placeholder conservé en attendant). Chaque id a aussi un **peintre de placeholder** dans `src/core/placeholders/` (le jeu reste jouable à 100 % sans PNG).

| id | Frame | Tags (frames @ ms) | Prio | Note |
|---|---|---|---|---|
| `visitor.greattit`, `visitor.wren`, `visitor.longtailedtit`, `visitor.bullfinch`, `visitor.starling`, `visitor.brambling`, `visitor.fieldfare`, `visitor.siskin` | 24×24 | `idle` 2@400 pingpong, `hop` 2@100, `fly` 2@90 | **P2** | Espèces d'hiver et de toute l'année : visibles dès un départ en décembre |
| `visitor.grebe`, `visitor.greenwoodpecker`, `visitor.blackcap`, `visitor.redstart` | 24×24 | idem | P3 | Printemps ou plus rares ; le grèbe « flotte » (pieds cachés par l'eau acceptés) |
| `bg.window` | 180×320 | 1 | **P2** | Décor du niv. 12 (j. 31) |
| `fg.window` | 180×64 | 1 | P3 | Premier plan optionnel (bord du rebord, rideau) |
| `perch.moon` | 64×32 | 1 | **P2** | Cadeau du niv. 18 ; balance 1 px |
| `perch.teacup`, `perch.cherry` | 64×32 | 1 | P3 | Boutique niv. 9 et 13 |
| `prop.planter` | 24×32 | `empty` 1, `seeded` 1, `sprout` 1, `bud` 1, `sunflower` 1, `teasel` 1, `holly` 1, `elder` 1 | **P2** | Jardinière (niv. 9) ; origine (12,31) ; `seeded` = terre fraîche + sachet piqué sur un bâtonnet |
| `prop.birdhouse` | 24×32 | `planks` 1, `roof` 1, `done` 1 | P3 | Nichoir (niv. 15) ; origine (12,31) |
| `acc.head.catears`, `acc.head.xmasstar` | 16×16 | 1 | **P1** si la v1.1 sort avant le 25/12, sinon **P2** | Dates secrètes : les seuls objets « personnels » |
| `acc.head.crown`, `acc.neck.locket` | 16×16 | 1 | **P2** | Niv. 20 et jour 90 : les deux récompenses finales |
| `acc.head.earmuffs`, `acc.head.tophat`, `acc.head.tiara`, `acc.neck.pearls`, `acc.neck.cape` | 16×16 | 1 | **P2** | Boutique (puits à graines) |
| `acc.head.note`, `acc.head.lilypad`, `acc.head.mushroom`, `acc.head.poppy`, `acc.neck.clover` | 16×16 | 1 | P3 | Défis de la semaine, palier 60 jours |
| `treasure.hazelnut`, `treasure.leaf`, `treasure.bead`, `treasure.bottlecap`, `treasure.eggshell`, `treasure.ammonite`, `treasure.amber`, `treasure.compass`, `treasure.owlfeather`, `treasure.snowglobe` | 16×16 | 1 | P3 | 2e étagère |
| `item.feast`, `item.bubbles`, `item.crepe` | 16×16 | 1 | P3 | Icônes de provisions |
| `seed.sunflower`, `seed.teasel`, `seed.holly`, `seed.elder` | 16×16 | 1 | P3 | Sachets de graines : le même sachet, motif différent (convention : id d'objet = id de sprite) |
| `mg.cherry` | 12×12 | 1 | **P2** | Pluie de baies « Averse » |
| `mg.card` | 36×44 | `back` 1, `flip` 2@60, `front` 1 | **P2** | Jeu des paires ; la face est un cadre vide où le code dessine l'icône |
| `fx.bubble` | 6×6 | 1 | P3 | Bain moussant |
| `bird` tag `wave` | 48×48 | 4@140 | P3 | Voir le tableau de l'oiseau |

**Comptes** : 53 nouveaux ids de sprites + 4 frames d'oiseau. **P1 : 0 (2 si sortie avant Noël)**, **P2 : 22** (8 visiteurs, Rebord, Croissant de lune, jardinière, 9 accessoires dont les 2 des dates secrètes, cerise, cartes), **P3 : 31** (4 visiteurs, premier plan, 2 perchoirs, nichoir, 5 accessoires, 10 trésors, 3 provisions, 4 sachets, bulle) **+ tag `wave`**. La Boîte à musique et les étapes du nichoir n'ont pas de sprite propre : leur icône de boutique réutilise `fx.note` et `prop.birdhouse` (champ `icon`, §10.2). En surface dessinée, l'essentiel est le décor `bg.window` (le seul grand format P2).

**ids des visiteurs v1.1** : `visitor.greattit`, `visitor.wren`, `visitor.longtailedtit`, `visitor.bullfinch`, `visitor.starling`, `visitor.brambling`, `visitor.fieldfare`, `visitor.siskin`, `visitor.grebe`, `visitor.greenwoodpecker`, `visitor.blackcap`, `visitor.redstart`.

### Variantes et calques saisonniers (v1.2)

**Aucun sprite n'est nécessaire pour avoir les saisons** : les peintres de placeholders des décors (`bg.*`) et des premiers plans (`fg.*`) reçoivent l'état de saison du jour et dessinent tout en code (§4.9). Les props, perchoirs et pots n'ont pas de variante : leur chapeau de neige est généré, pour les vrais sprites comme pour les placeholders.

Pour le **vrai pixel art**, un décor = une **image de base** + des **calques** facultatifs (format, ordre et replis : TECH.md § Variantes saisonnières des décors).

- **Base** `bg.<décor>` : l'été, feuillage plein, **sans aucun élément saisonnier** (ni fleurs, ni fruits, ni feuilles mortes, ni neige), peinte avec les **couleurs clés de matière** (ciel, herbe, prés, lointains, feuillage, brume, eau = rampes en gras du §4.9). Le jeu remappe ces couleurs vers les rampes du jour : le ciel pâlit, l'herbe dore, le feuillage roussit, sans aucun dessin en plus.
- **Calques** `bg.<décor>.<calque>` : 180×320 (premiers plans 180×64), transparents, alignés sur la base, **un tag par état** ; chaque tag est révélé progressivement selon un paramètre de nature.
- **Calque absent** : la neige, le givre et la glace sont générés ; les branches nues manquent (l'arbre garde des feuilles brunes, comme un chêne l'hiver) ; fleurs, fruits et feuilles mortes ne sont pas dessinés. Le décor est plus sobre, jamais faux.

Priorités : **P1** = nécessaire pour une partie qui commence en hiver au Verger ; **P2** = hiver des autres décors et printemps du Verger ; **P3** = le reste (sinon repli).

| id | Frame | Tags | Paramètre | Prio | Note |
|---|---|---|---|---|---|
| `bg.orchard.snow` | 180×320 | `light`, `deep` | `snow` | **P1** | Neige au sol, sur les collines, la clôture, le pommier |
| `bg.orchard.bare` | 180×320 | `thin`, `bare` | 1 − `foliage` | **P1** | Ciel et branches nues à la place du houppier (opaque là où étaient les feuilles) |
| `bg.window.snow`, `bg.window.bare` | 180×320 | idem | idem | **P2** | Jardin derrière la vitre seulement (le reste transparent) |
| `bg.pond.snow`, `bg.pond.bare`, `bg.woods.snow`, `bg.woods.bare`, `bg.meadow.snow` | 180×320 | idem | idem | **P2** | La Prairie n'a pas d'arbre caduc |
| `bg.pond.ice` | 180×320 | `rim`, `sheet` | `ice` | **P2** | Bords gelés, puis glace ; la poche d'eau libre reste toujours |
| `bg.orchard.flowers` | 180×320 | `bulbs`, `spring`, `summer` | `bulbs`, `springFlowers`, `summerFlowers` | **P2** | Perce-neige et crocus ; pâquerettes, pissenlits ; trèfle, marguerites |
| `bg.orchard.fruit` | 180×320 | `blossom`, `green`, `red`, `windfall` | `blossom`, `fruit`, `fruit × ripe`, `windfall` | **P2** | Fleurs du pommier, pommes vertes, rouges (par-dessus), au sol |
| `bg.window.frost` | 180×320 | `frost` | `frost` | P3 | Givre aux coins des carreaux (sinon généré) |
| `bg.pond.flowers`, `bg.woods.flowers`, `bg.meadow.flowers`, `bg.window.flowers` | 180×320 | `bulbs`, `spring`, `summer` (ceux qui existent) | idem | P3 | Prairie : coquelicots et bleuets ; Sous-bois : anémones, jacinthes |
| `bg.window.fruit` | 180×320 | `blossom` | `blossom` | P3 | Aubépine en fleurs |
| `bg.orchard.autumn`, `bg.pond.autumn`, `bg.woods.autumn`, `bg.window.autumn` | 180×320 | `fallen`, `mushrooms`, `berries` (ceux qui existent) | idem | P3 | Feuilles mortes, champignons, baies de houx et d'aubépine |
| `bg.orchard.frost`, `bg.pond.frost`, `bg.woods.frost`, `bg.meadow.frost` | 180×320 | `frost` | `frost` | P3 | Sinon généré |
| `fg.orchard.snow`, `fg.pond.snow`, `fg.woods.snow`, `fg.meadow.snow` | 180×64 | `light`, `deep` | `snow` | P3 | Premiers plans (eux-mêmes P3) |
| `mg.snowflake` | 12×12 | 1 | — | **P2** | Pluie de baies en hiver ; placeholder peint en code |
| `fx.leaf` (v1.2) | 8×8 | `golden` 1, `russet` 1 | — | P3 | 2 frames au lieu d'une (feuilles qui tombent) ; placeholder mis à jour |

**Comptes** : 32 ids (dont `fx.leaf` modifié) ; **P1 : 2**, **P2 : 11**, P3 : 19. Les calques n'ont pas de peintre de placeholder (exception à la règle de TECH.md) : ils ne servent qu'avec une base réelle et ne sont jamais dessinés seuls ; ils sont déclarés dans `src/data/sprites.js` (taille et tags) pour que le build et la galerie les vérifient. `mg.snowflake` et `fx.leaf` ont un placeholder, comme tout sprite affiché seul.

---

## 7. Périmètre

### MVP v1.0 (codé, testé, en ligne)

- Onboarding complet (œuf, robe, nom, nid, premiers gestes, premier visiteur), mue au niv. 3.
- Scène principale avec 4 décors, perchoirs, voile jour/nuit, particules de saison.
- Besoins + humeur + calcul hors-ligne + retrouvailles.
- Interactions : toucher, appeler, caresser, nourrir, bain, siffler, plume, tours, câlin.
- Amitié 10 niveaux + lettres.
- 3 mini-jeux (**Cache-cache = premier candidat à la coupe** si le planning glisse).
- Graines, boutique, aliments, plat préféré, mangeoire.
- Atelier de couleurs (21 teintes × 4 zones), 18 accessoires (2 emplacements), 4 perchoirs.
- Carnet : 16 espèces, apparitions, observation ; 12 trésors ; trouvaille du jour.
- Envies du jour, jours ensemble, calendrier, saisons, système d'événements avec les 8 événements en données (seuls `fx.garland` et `prop.pumpkin` sont spécifiques).
- Sons WebAudio (voix, visiteurs, ambiances, interface).
- Options, export/import de sauvegarde, PWA hors-ligne.

### v1.1 — progression sur 90 jours (à coder maintenant ; détail au §10)

Ordre de livraison conseillé, chaque lot étant jouable seul :

1. **Équilibrage** (petit, immédiat) : Pluie de baies, plafonds de graines, visiteurs (chance, bonus d'accueil, ×2,5 non vues), cible `mg_berries`.
2. **Progression** : 20 niveaux + migration, lettres de niveau, paliers jours ensemble, dates secrètes (15/05, 25/12), Chandeleur et printemps.
3. **Contenu sans art** : 21 teintes, tours Petit concert et Grand final, médailles, modes Défi des 3 mini-jeux existants, envies v1.1, trésor exposé, Festin et Bain moussant.
4. **Défi de la semaine** (12 thèmes).
5. **Carnet** : 12 espèces, Rebord de fenêtre, paliers 15/20/25, « Revient en {mois} ».
6. **Jeu des paires**, **jardinière + herbier**, 2e étagère de trésors, 14 accessoires, 3 perchoirs.
7. **Fin de parcours** : nichoir, mode photo, boîte à musique, tour Salut, Grand Concert.

**Premiers candidats à la coupe** si le planning glisse (dans l'ordre) : boîte à musique, mode photo, tour Salut (nouvelle anim), nichoir. Le reste porte directement la durée de 90 jours.

### v1.2 — saisons réelles (à coder ; règles §4.9, contrat ARCHITECTURE.md § Saisons)

Ordre de livraison **dans l'ordre du calendrier**, chaque lot jouable seul :

1. **L'hiver, tout de suite** : `seasonState` avec **toutes** les données de l'année et ses tests ; `getSeason` météorologique ; décors de saison (cache, rafraîchissement au changement de jour) ; dans les 5 décors et les 4 premiers plans : rampes de couleur, squelettes et branches nues, neige au sol et chapeaux de neige, givre, glace de la Mare, sapins, houx, lierre, vitres givrées et lumière chaude du Rebord ; les éléments **existants** branchés sur leurs paramètres (fleurs, pommes, champignons, nénuphars, feuilles mortes : sinon des pâquerettes fleuriraient dans la neige) ; props enneigés ; particules recalées ; buée, oiseau en boule, vasque qui fume ; flocon de la Pluie de baies ; cheats `season` et curseur de la galerie. *C'est ce lot qui met le jeu en hiver le 11 décembre.*
2. **Le printemps, avant le 1er mars** : bulbes, fleurs de printemps, fleurs d'arbres (pommier, aubépine), jacinthes, ficaires.
3. **L'été, avant le 1er juin** : fleurs d'été, salicaires, fleurs de nénuphar, pommes vertes, lucioles.
4. **L'automne, avant le 1er septembre** : pommes rouges et pommes au sol, nouvelles feuilles mortes, champignons, baies, épis dorés, `fx.leaf` doré et roux.

**Effort** (hors pixel art) ≈ **11 jours-dev** : logique, données et tests 2 ; moteur (cache, composition du vrai pixel art, remappage, chapeaux de neige, replis) 2 ; peintres des 5 décors et 4 premiers plans 5 (dont ≈ 3 au lot 1) ; scènes, oiseau, particules, mini-jeux, cheats et galerie 2. Pixel art : 2 calques P1 (§6).

### Plus tard (roadmap)

1. ~~Mode photo~~ → v1.1.
2. **Météo du jour** seedée (soleil, nuages, pluie/neige) influençant visiteurs et envies.
3. Décors supplémentaires : ~~Rebord de fenêtre~~ (v1.1), Bord de mer, Jardin d'hiver ; ~~variantes saisonnières des décors~~ → **fait en v1.2** (« saisons réelles », §4.9 : tous les décors suivent le calendrier de la nature, pas seulement le Verger sous la neige).
4. ~~Jardinage~~ → jardinière v1.1 ; plus tard : plusieurs jardinières, plantes saisonnières.
5. ~~Nouvelles espèces~~ → 12 en v1.1 ; plus tard : Grive musicienne, Tourterelle turque, Bergeronnette des ruisseaux, Foulque, Rossignol (2e visiteur de nuit), Huppe ; vrai bouton « Écouter » avec chants plus fidèles.
6. Il imite ton sifflement (micro + détection de hauteur), mini-jeu « Vol plané ».
7. ~~Musique générative douce~~ → boîte à musique v1.1.
8. Un compagnon pour {Nom} (deuxième oiseau), décoration du nid (au-delà du trésor exposé).
9. Second cycle de Défis de la semaine avec de nouveaux thèmes saisonniers (Semaine des flocons, des hirondelles…).
10. Saisons, suite (v1.2+) : lumière qui suit la longueur des jours (aube et crépuscule plus tôt l'hiver) ; bandeau d'accueil aux grands jalons (« Les premières neiges ! », « Le pommier est en fleurs ! »).

---

## 8. Tableau de réglage (`src/data/tuning.js` sauf mention)

| Clé | Valeur | Unité / note |
|---|---|---|
| `time.dayRolloverHour` | 4 | h locale |
| `time.periods` | aube 7, jour 9, crépuscule 19, nuit 22 | h de début |
| `time.tint.dawn` / `.dusk` / `.night` | `#ffc8a0` α0,15 / `#ff9060` α0,18 / `#102040` α0,45 | voile sur la scène |
| `time.sleepIdleSec` | 60 | s sans interaction la nuit |
| `time.seasons` | **mois de début : printemps 3, été 6, automne 9, hiver 12** | v1.2, calendrier météorologique sur le jour de jeu (v1.0 : 20/03, 21/06, 22/09, 21/12) |
| `SEASON_KEYS` / `SEASON_STAGES` / `SEASON_RAMPS` | jalons des 19 paramètres, étapes de couleur et rampes du §4.9 | `src/data/seasons.js`, v1.2 |
| `season.particles` | pétales : `blossom ≥ 0,15`, 1 / (2,6 − 1,8 × blossom) s ; feuilles : `leafDrop ≥ 0,1`, 1 / (3 − 1,6 × leafDrop) s ; lucioles : ≤ round(7 × fireflies), 19-23 h ; flocons : 1 / 260 ms, 70 max ; pluie de pétales : 0,5 s | v1.2, remplace `time.particleEverySec` (`time.fireflyHours` gardé) |
| `season.snowDay` | `hash(graine:snow:jour) % 1000 < 1000 × snowfall` ; toujours pendant les Fêtes d'hiver | v1.2 (v1.0 : un jour sur deux en hiver) |
| `season.breath` | dehors ; `cold ≥ 0,5` de 7 à 11 h, `≥ 0,85` de 7 à 22 h ; à chaque cri + toutes les 4-7 s au repos ; 3 px, 0,9 s | v1.2 |
| `season.puff` | dehors, `cold ≥ 0,6` : `puff` 12 ajouté à `bird.idleWeights` (tag `pet` ×2, sans cœurs ni son) | v1.2 |
| `season.steam` | vasque, `cold ≥ 0,5` : 1 volute / 350 ms, vie 1,2 s | v1.2 |
| `season.snowCap` | niveaux 0 (`snow` < 0,15), 1 (< 0,45), 2 (< 0,75), 3 | v1.2, props et pots |
| `season.windowWarm` | `cold ≥ 0,4` : voile `#ffd8a0` d'alpha 0,06 × cold sur l'intérieur du Rebord | v1.2 |
| `season.windowFrost` | rayon `round(2 + 14 × frost)` px aux coins des carreaux | v1.2 |
| `needs.start` | satiété 50, propreté 80, entrain 70 | |
| `needs.decayPerHour` | satiété 3, propreté 2, entrain 3,5 | jour |
| `needs.nightFactor` | 0,25 | |
| `needs.floor` / `needs.max` | 20 / 100 | |
| `needs.offlineStepMin` / `offlineMaxDays` | 10 / 14 | |
| `needs.tickSec` | 10 | en jeu |
| `needs.bubbleBelow` | 40 | |
| `needs.bubbleEverySec` | 25 (15 si Ronchon) | durée 4 s |
| `mood.thresholds` | radieux 75, content 50, ronchon 30 | moyenne des jauges |
| `mood.radiantFriendshipMult` | 1,2 | |
| `mood.radiantTrickChancePerMin` | 0,10 | |
| `reunion.minAbsenceH` | 48 | |
| `reunion.gift` | 30 graines + 1 trésor | |
| `input.tapMaxMs` / `tapMaxPx` | 250 / 6 | |
| `input.rubMinPx` / `rubSecPerPet` | 12 / 0,6 | |
| `input.longPressMs` | 300 | |
| `pet.fun` / `pet.meltAt` / `pet.tickleAt` | 2 / 10 / 20 | |
| `bath.clean` / `bath.refuseAbove` | 60 / 90 | |
| `food.refuseAbove` | 95 | satiété |
| `food.dropRadiusPx` | 20 | |
| `whistle.fun` | 3 | |
| `feather.funPerCatch` / `catchRadiusPx` / `catchHoldSec` / `maxCatches` / `maxSec` | 4 / 16 / 0,5 / 3 / 15 | |
| `trick.fun` | 3 | |
| `cuddle.holdSec` / `funPerSec` / `maxFun` | 2 / 1 / 10 | |
| `bird.callBackSec` | 20 | retour au perchoir |
| `bird.idleActionSec` | 4-8 | |
| `bird.idleWeights` | blink 35, flip 20, preen 20, hop 15, sing 10 | |
| `friendship.levels` | **0, 40, 150, 270, 450, 650, 950, 1250, 1650, 2050, 2550, 3050, 3650, 4250, 4950, 5650, 6350, 7050, 7850, 8650** (v1.1, 20 niveaux) | cumulés |
| `friendship.letterEvery` / `letterGift` | **500** (v1.0 : 250) / 40 graines + 1 trésor | après le dernier niveau (20) |
| `friendship.gain` | visite 5, caresse 1, repas 3, bain 8, siffler 2, plume 3, mini-jeu 5, envie 10 | |
| `friendship.dailyCap` | caresses 15, repas 3, bain 1, siffler 5, plume 2, mini-jeux 4 | |
| `friendship.favoriteFoodMult` | 2 | |
| `onboarding.hatchHoldSec` / `friendshipAtEnd` | 3 / 40 | |
| `start.seeds` / `start.foods` | 50 / framboises ×2 | |
| `minigame.ids` | berries, echo, hide, **pairs** | v1.1 |
| `minigame.fullRewardsPerDay` / `reducedMult` | 4 (5 pendant la Semaine des jeux) / 0,25 | |
| `minigame.reward` | entrain +25, satiété −5, amitié +5 | partie complète |
| `berries.durationSec` | 60 | |
| `berries.fallSpeed` | **50 → 110** (v1.0 : 45 → 100) | px/s, ±10 % |
| `berries.spawnInterval` | 0,9 → 0,45 | s |
| `berries.weights` | framboise **42**, myrtille **28**, dorée 5, feuille 10, pomme de pin **15** | |
| `berries.points` | fruit 1, dorée 5, série de 10 → +5 (cerise 3 en Averse) | |
| `berries.stunSec` / `followLerp` / `maxSpeed` | **1,0** / 12 / 240 | |
| `berries.seeds` | **min(16, floor(score / 7))** (v1.2.1 ; v1.1 : min(25, floor(score / 5))) | |
| `berriesHard` (Averse) | 75 s ; chute 60 → 140 ; apparition 0,8 → 0,35 ; poids 36/26/cerise 6/4/10/18 ; étourdi 1,0 ; graines min(35, floor(score / 6)) | v1.1, niv. 11 |
| `echo.notesHz` | 523, 587, 659, 784 | |
| `echo.noteMs` | max(300, 600 − 25 × (r − 1)) | |
| `echo.maxRounds` / `jokers` | 12 / 1 | |
| `echo.seeds` | **min(16**, floor(1,6 × manches)) (v1.2.1) | |
| `echoHard` (Chœur) | séquence r + 2 ; note max(260, 480 − 20 × (r − 1)) ms ; 14 manches ; 1 joker ; graines min(24, floor(1,7 × manches)) (v1.2.1) | v1.1, niv. 13 |
| `hide.rounds` | 8 | |
| `hide.pots` | 3 (r1-3), 4 (r4-6), 5 (r7-8) | |
| `hide.swaps` / `swapMs` | 3 + r / max(220, 450 − 30 × r) | |
| `hide.seeds` | floor(1,5 par trouvaille), +4 si 8/8, **max 16** (v1.2.1) | |
| `hideHard` (Grand) | 10 manches ; pots 4,4,4,5,5,5,5,5,5,5 ; échanges 4 + r ; max(200, 420 − 25 × r) ms ; 2 par trouvaille + 4 si 10/10, max 24 (v1.2.1) | v1.1, niv. 14 |
| `pairs` | 6 paires (grille 4×3) ; retournement raté visible 0,8 s ; graines clamp(16 − (coups − 8), 5, 16) (v1.2.1) | v1.1, niv. 8 |
| `pairsHard` (Grand jeu) | 8 paires (4×4) ; graines clamp(24 − (coups − 11), 7, 24) (v1.2.1) | v1.1, niv. 15 |
| `medals` | seuils §4.4 E ; bronze 20, argent 40, or 80 + trésor ; 4 ors → 150 + titre | v1.1 |
| `visitor.checkSec` / `chance` / `feederChance` | 45 / **0,30** / **0,60** | v1.0 : 0,25 / 0,50 |
| `visitor.newcomer` | 14 premiers jours : checkSec 30, chance 0,45 | v1.1 |
| `visitor.feast` | chance 0,6, rares ×2, 30 min | v1.1 |
| `visitor.decorWeekChance` | 0,6 (Défis Mare / Sous-bois / Prairie) | v1.1 |
| `visitor.staySec` | 25-45 | |
| `visitor.holdSec` | 1,2 | |
| `visitor.rarityWeights` | C 60, PC 30, R 10 | |
| `visitor.unseenMult` | **2,5** (v1.0 : 1,5) ; 5 pendant la Semaine des rencontres | |
| `visitor.plantMult` / `birdhouseMult` | 3 (cardère : 4 pour le chardonneret) / 2 | v1.1 |
| `visitor.nightChance` | 0,08 (0,20 pendant la Semaine des rencontres) | chouette seule |
| `visitor.seeds` | 1re 20, 3e 10, suivantes 3 (max 5/jour) | |
| `carnet.milestones` | 5 → 50 graines, 10 → Jumelles, **15 → 100 graines + trésor, 20 → Opale, 25 → 200 graines + 2 Festins**, 27 espèces de jour → 150 graines + titre | |
| `feeder.cost` / `feeder.durationMin` | 20 / 30 | |
| `nest.weights` | graines 50, trésor 40, friandise 10 (30/60/10 pendant la Semaine des trésors) | |
| `nest.seedRange` | 10-25 | |
| `nest.treasureRarity` | C 60, PC 30, R 10 (R 15 dès niv. 6) | |
| `nest.unownedMult` | 2 | v1.1, dans la rareté tirée |
| `nest.duplicateSeeds` | 10 | |
| `planter` | 3 stades (1 par arrosage, 2 pendant la Semaine du jardin), 1 arrosage/jour, +2 entrain | v1.1 |
| `herbier` | 30 graines par 1re floraison ; complet → 100 + titre | v1.1 |
| `weekly` | période 7 jours dès niv. 6 ; 1re réussite objet + 30 ; suivantes 50 + trésor | v1.1 |
| `display.slots` | 1 (niv. 11), 2 (niv. 17) ; décalage ±18 px du nid | v1.1 |
| `bubbles.fun` | +10 | v1.1 |
| `quests.perDay` / `reward` / `allBonus` | 3 / 7 graines + 10 amitié / 14 graines + 1 friandise (v1.2.1) | |
| `duplicateItemSeeds` | 50 | objet gagné en double |
| `audio.sfx` / `audio.ambience` / `audio.music` | 0,7 / 0,3 / **0,25** | volumes par défaut (musique : v1.1, si boîte à musique) |
| `audio.voiceBaseHz` | 2200 + hash(nom) % 800 | |
| `name.maxLen` | 12 | |
| `ui.pricesConfirm` | true | double tap pour acheter |

Tables de contenu : `colors.js` (teintes §4.6, robes), `items.js` (aliments §4.5, **provisions et objets spéciaux**, accessoires §4.6, trésors §4.8, **plantes §4.12**), `decors.js` (décors, perchoirs, points de scène), `visitors.js` (§4.7 : décors, rareté, mois, période, anecdote, signature sonore), `quests.js` (§4.9, mini-jeux et tours), `events.js` (§4.9), `secrets.js` (dates secrètes), **`weekly.js`** (nouveau, §4.14), `unlocks.js` (niveaux §4.3, jours ensemble §4.9), `texts.js` (tous les textes affichés, noms suggérés, lettres).

---

## 9. Questions pour le PO

### Questions v1.0 : résolues

| # | Question | Réponse du PO | Conséquence dans la v1.1 |
|---|---|---|---|
| 1 | Date de sortie, cadeau de Noël ? | Pas forcément Noël, pas d'urgence. | Livraison par lots (§7) ; seuls les accessoires des dates secrètes passent P1 si la v1.1 sort avant le 25/12. |
| 2 | Oiseau préféré ? | Aucun ; robes et Rouge-gorge en premier visiteur conservés. | Inchangé. |
| 3 | « Il » ou « elle » ? | Choix au moment du nom (décision PM, codé). | Les nouveaux textes utilisent `{e}` / `{masc\|fém}` pour l'oiseau, jamais pour la joueuse. |
| 4 | Dates secrètes ? | Oui : 15 mai (son anniversaire) et 25 décembre (Noël). Pas de message personnel ; surnom « chatChoux ». | §4.9 « Dates secrètes » : lettres écrites par l'oiseau, Oreilles de chat et Étoile de Noël, entrées prêtes pour `secrets.js`. |
| 5 | Rythme ? | Étendre la progression à 3 mois, quitte à ajouter du contenu. | 20 niveaux, paliers jusqu'au jour 90, Défi de la semaine, 12 espèces, nouveau décor, 4e mini-jeu, jardinière, Grand Concert (§3). |

### Nouvelles questions (avec ma recommandation)

1. **Date de sortie de la v1.1 et date de début de sa partie.** Si elle commence avant le 25/12, il faut livrer au moins les lots 1-2 du §7 (équilibrage, progression, dates secrètes) et dessiner `acc.head.xmasstar` avant Noël. *Recommandation* : lui faire commencer la partie **le 24 décembre** avec les lots 1-2, la lettre de Noël tombe alors au jour 2 et le jour 90 au début du printemps (§3.4) ; le reste arrive en mises à jour, chaque lot devenant une surprise.
2. **Joue-t-elle le soir tard ?** La Chouette (page secrète) ne vient qu'entre 22 h et 7 h. *Recommandation* : garder ainsi (la Semaine des rencontres la rend plus fréquente) ; si elle ne joue jamais la nuit, avancer la Chouette au crépuscule (19-22 h) d'une ligne dans `visitors.js`.
3. **Oreilles de chat pour son anniversaire**, en clin d'œil à « chatChoux » : ça vous va ? *Recommandation* : oui ; alternative plus classique : une Couronne de roses (même coût).
4. **Mode photo avec partage** (Web Share ou téléchargement d'un PNG, rien n'est envoyé ailleurs) : d'accord ? *Recommandation* : oui, c'est le moyen le plus simple pour qu'elle vous montre son oiseau.
5. **Une troisième date secrète** (votre rencontre, par exemple) ? Le format est prêt (une entrée de plus dans `secrets.js`, un accessoire existant ou nouveau). *Recommandation* : seulement si vous avez une date qui compte pour vous deux ; sinon deux dates suffisent.

### Questions v1.2 : saisons réelles (avec ma recommandation)

1. **Une neige « de calendrier »**, la même chaque année : en plaques dès le 3 décembre, toute blanche de mi-janvier à début février, même s'il ne neige pas chez vous. *Recommandation* : oui, c'est l'image d'hiver attendue ; une vraie météo locale demanderait un service en ligne (exclu : 100 % front, rien n'est envoyé).
2. **La Mare gelée** aux deux tiers au cœur de l'hiver, avec toujours une poche d'eau libre (pour la poule d'eau et le grèbe). *Recommandation* : garder la poche ; une mare entièrement prise rendrait ces visiteurs incohérents.
3. **Heures du jour inchangées** toute l'année (aube 7 h, crépuscule 19 h, nuit 22 h) : le 11 décembre à 18 h, la scène est encore « de jour ». *Recommandation* : garder (la Chouette, le sommeil et la musique en dépendent) ; une lumière qui suit la longueur des jours est notée pour plus tard (§7).
4. **« Premier jour du printemps » le 20 mars** alors que le printemps du jeu commence le 1er mars. *Recommandation* : garder l'événement à l'équinoxe (la date que tout le monde connaît) ; sa pluie de pétales tombe avec les premières fleurs d'arbres.
5. **La plante de la jardinière fleurit aussi l'hiver**, sous un petit chapeau de neige (jamais punitif). *Recommandation* : oui.

---

## 10. Changements v1.1 pour les devs

Liste exhaustive des écarts avec le code v1.0 (`main`). Les §3-§4 décrivent le *pourquoi* ; ici, le *quoi*, fichier par fichier. Ordre de livraison conseillé : §7. Conventions inchangées : ids en minuscules, données dans `src/data`, logique pure dans `src/game`, aucun texte dans le canvas, tout texte affiché dans `texts.js`.

### 10.1 `src/data/tuning.js`

**Clés modifiées**

| Clé | v1.0 | v1.1 |
|---|---|---|
| `friendship.levels` | `[0, 40, 120, 240, 400, 600, 850, 1150, 1500, 1900]` | `[0, 40, 150, 270, 450, 650, 950, 1250, 1650, 2050, 2550, 3050, 3650, 4250, 4950, 5650, 6350, 7050, 7850, 8650]` |
| `friendship.letterEvery` | `250` | `500` |
| `minigame.ids` | `['berries', 'echo', 'hide']` | `['berries', 'echo', 'hide', 'pairs']` |
| `berries.fallSpeed` | `{ from: 45, to: 100, jitter: 0.1 }` | `{ from: 50, to: 110, jitter: 0.1 }` |
| `berries.weights` | `{ raspberry: 45, blueberry: 30, goldseed: 5, leaf: 10, pinecone: 10 }` | `{ raspberry: 42, blueberry: 28, goldseed: 5, leaf: 10, pinecone: 15 }` |
| `berries.stunSec` | `0.8` | `1.0` |
| `berries.seeds` | `{ divisor: 3, max: 30 }` | `{ divisor: 5, max: 25 }` |
| `echo.seeds.max` | `30` | `25` |
| `hide.seeds.max` | `30` | `25` |
| `visitor.chance` | `0.25` | `0.30` |
| `visitor.feederChance` | `0.5` | `0.6` |
| `visitor.unseenMult` | `1.5` | `2.5` |
| `carnet.milestones` | species5, species10, daySpecies | + species15, species20, species25 (ci-dessous) |
| `settings` | `{ sfx: 0.7, ambience: 0.3, vibrate: true }` | `{ sfx: 0.7, ambience: 0.3, music: 0.25, vibrate: true }` |

**Clés ajoutées**

```js
minigame: { /* … */ hardMaxSeeds: 35 },

berriesHard: {
  durationSec: 75,
  fallSpeed: { from: 60, to: 140, jitter: 0.1 },
  spawnInterval: { from: 0.8, to: 0.35 },
  weights: { raspberry: 36, blueberry: 26, cherry: 6, goldseed: 4, leaf: 10, pinecone: 18 },
  points: { fruit: 1, cherry: 3, goldseed: 5, streakEvery: 10, streakBonus: 5 }, // la cerise compte comme un fruit pour la série
  stunSec: 1.0,
  seeds: { divisor: 6, max: 35 },
},
echoHard: { extraNotes: 2, noteMs: { base: 480, step: 20, min: 260 }, maxRounds: 14, jokers: 1, seeds: { perRound: 2.5, max: 35 } }, // séquence r + 2
hideHard: { rounds: 10, pots: [4, 4, 4, 5, 5, 5, 5, 5, 5, 5], swapsBase: 4, swapMs: { base: 420, step: 25, min: 200 }, seeds: { perFind: 3, perfectBonus: 5, max: 35 } },
pairs: {
  pairs: 6, colsX: [9, 51, 93, 135], rowsY: [70, 120, 170], card: { w: 36, h: 44 },
  mismatchSec: 0.8, birdFeetY: 290,
  seeds: { base: 25, par: 8, perMove: 2, min: 8, max: 25 }, // clamp(base - perMove * (coups - par), min, max)
},
pairsHard: { pairs: 8, colsX: [9, 51, 93, 135], rowsY: [60, 110, 160, 210], seeds: { base: 35, par: 11, perMove: 2, min: 10, max: 35 } },

medals: {
  // seuil sans `mode` : atteint dans n'importe quel mode ; `mode: 'hard'` : en mode Défi seulement
  thresholds: {
    berries: { bronze: { score: 60 }, silver: { score: 100 }, gold: { score: 120, mode: 'hard' } },
    echo: { bronze: { rounds: 6 }, silver: { rounds: 10 }, gold: { rounds: 10, mode: 'hard' } },
    hide: { bronze: { found: 6 }, silver: { found: 8 }, gold: { found: 9, mode: 'hard' } },
    pairs: { bronze: { maxMoves: 14 }, silver: { maxMoves: 10 }, gold: { maxMoves: 14, mode: 'hard' } },
  },
  rewards: {
    bronze: [{ kind: 'seeds', amount: 20 }],
    silver: [{ kind: 'seeds', amount: 40 }],
    gold: [{ kind: 'seeds', amount: 80 }, { kind: 'treasure' }],
  },
  allGold: [{ kind: 'seeds', amount: 150 }, { kind: 'title', id: 'ace' }],
},

visitor: {
  /* … */
  newcomer: { days: 14, checkSec: 30, chance: 0.45 }, // jours ensemble 1-14
  feast: { chance: 0.6, rareMult: 2 },
  decorWeekChance: 0.6, // Défis Mare / Sous-bois / Prairie
  plantMult: 3,         // surchargé par PLANTS[].attracts
  birdhouseMult: 2,
  concert: { maxVisitors: 4, arrivalGapSec: 1.5 },
},

carnet: {
  milestones: [
    { id: 'species5', count: 5, rewards: [{ kind: 'seeds', amount: 50 }] },
    { id: 'species10', count: 10, rewards: [{ kind: 'acc', id: 'acc.neck.binoculars' }] },
    { id: 'species15', count: 15, rewards: [{ kind: 'seeds', amount: 100 }, { kind: 'treasure' }] },
    { id: 'species20', count: 20, rewards: [{ kind: 'color', id: 'opal' }] },
    { id: 'species25', count: 25, rewards: [{ kind: 'seeds', amount: 200 }, { kind: 'supply', id: 'item.feast', qty: 2 }] },
    { id: 'daySpecies', dayOnly: true, rewards: [{ kind: 'seeds', amount: 150 }, { kind: 'title', id: 'ornithologist' }] }, // 27 espèces de jour
  ],
},

feeder: { cost: 20, durationMin: 30, feastDurationMin: 30 },
nest: { /* … */ unownedMult: 2 },
bubbles: { fun: 10 },
planter: { stages: 3, growthPerWater: 1, waterFun: 2, firstBloom: [{ kind: 'seeds', amount: 30 }], complete: [{ kind: 'seeds', amount: 100 }, { kind: 'title', id: 'greenthumb' }] },
birdhouse: { species: ['visitor.bluetit', 'visitor.greattit'], decor: 'bg.orchard' },
display: { offsetX: 18 },
treasureShelves: { 2: [{ kind: 'seeds', amount: 150 }, { kind: 'title', id: 'magpie' }] }, // l'étagère 1 garde la teinte 'collection' (Nacre)
weekly: { periodDays: 7, firstReward: [{ kind: 'seeds', amount: 30 }], repeatReward: [{ kind: 'seeds', amount: 50 }, { kind: 'treasure' }] },
photo: { scale: 4, hideUiMs: 1000 },
audio: { /* … */ music: 0.25, musicNoteMs: { min: 400, max: 800 }, musicPhraseNotes: 8, musicRestSec: { min: 4, max: 8 }, musicPitchDiv: 4, musicMinigameMult: 0.5, musicNightOff: true },
```

### 10.2 Données, fichier par fichier

#### `src/data/unlocks.js`

Nouvelles clés de déblocage (libellés au §10.5) : `weekly`, `feast`, `minigame.pairs`, `planter`, `display`, `mode.berries`, `decor.bg.window`, `trick.concert`, `mode.echo`, `photo`, `mode.hide`, `mode.pairs`, `birdhouse`, `trick.wave`, `musicbox`, `display2`, `trick.finale`, `inseparable`. La ligne « Nouveautés en boutique » du popup de niveau n'est **pas** une clé : elle est calculée (au moins un article de boutique a `level === niveau atteint`).

Nouveaux kinds de récompense : `{ kind: 'supply', id, qty }`, `{ kind: 'treasure', rarity }`, `{ kind: 'letter', id: 'level', level }`, `{ kind: 'letter', id: 'days90' }`.

```js
export const LEVELS = [
  { level: 1, unlocks: ['pet', 'feed', 'bath', 'whistle', 'feather', 'minigame.berries', 'decor.bg.orchard'], gifts: [] },
  { level: 2, unlocks: ['workshop', 'shop', 'accessories', 'callToFinger'], gifts: [] },
  { level: 3, unlocks: ['molt', 'minigame.echo', 'decor.bg.pond', 'feeder'], gifts: [{ kind: 'feeder' }] },
  { level: 4, unlocks: ['trick.dance'], gifts: [] },
  { level: 5, unlocks: ['minigame.hide', 'decor.bg.woods'], gifts: [] },
  { level: 6, unlocks: ['trick.bow', 'rareTreasures', 'weekly'], gifts: [] },
  { level: 7, unlocks: ['song', 'decor.bg.meadow', 'feast'], gifts: [] },
  { level: 8, unlocks: ['trick.spin', 'minigame.pairs'], gifts: [] },
  { level: 9, unlocks: ['cuddle', 'planter'], gifts: [] },
  { level: 10, unlocks: ['friendForLife'], gifts: [{ kind: 'acc', id: 'acc.neck.medal' }, { kind: 'color', id: 'gold' }] },
  { level: 11, unlocks: ['display', 'mode.berries'], gifts: [{ kind: 'letter', id: 'level', level: 11 }, { kind: 'seeds', amount: 50 }] },
  { level: 12, unlocks: ['decor.bg.window'], gifts: [{ kind: 'letter', id: 'level', level: 12 }, { kind: 'seeds', amount: 50 }] },
  { level: 13, unlocks: ['trick.concert', 'mode.echo'], gifts: [{ kind: 'letter', id: 'level', level: 13 }, { kind: 'color', id: 'mint' }] },
  { level: 14, unlocks: ['photo', 'mode.hide'], gifts: [{ kind: 'letter', id: 'level', level: 14 }, { kind: 'seeds', amount: 50 }, { kind: 'treasure' }] },
  { level: 15, unlocks: ['mode.pairs', 'birdhouse'], gifts: [{ kind: 'letter', id: 'level', level: 15 }, { kind: 'color', id: 'sunset' }] },
  { level: 16, unlocks: ['trick.wave', 'musicbox'], gifts: [{ kind: 'letter', id: 'level', level: 16 }, { kind: 'seeds', amount: 60 }] },
  { level: 17, unlocks: ['display2'], gifts: [{ kind: 'letter', id: 'level', level: 17 }, { kind: 'color', id: 'emerald' }] },
  { level: 18, unlocks: [], gifts: [{ kind: 'letter', id: 'level', level: 18 }, { kind: 'perch', id: 'perch.moon' }] },
  { level: 19, unlocks: ['trick.finale'], gifts: [{ kind: 'letter', id: 'level', level: 19 }, { kind: 'color', id: 'amethyst' }] },
  {
    level: 20,
    unlocks: ['inseparable'],
    gifts: [{ kind: 'letter', id: 'level', level: 20 }, { kind: 'acc', id: 'acc.head.crown' }, { kind: 'color', id: 'moonlight' }, { kind: 'title', id: 'inseparable' }],
  },
];

export const DAYS_MILESTONES = [
  { days: 2, rewards: [{ kind: 'seeds', amount: 30 }] },
  { days: 3, rewards: [{ kind: 'acc', id: 'acc.head.bow' }] },
  { days: 5, rewards: [{ kind: 'color', id: 'lavender' }] },
  { days: 7, rewards: [{ kind: 'perch', id: 'perch.swing' }] },
  { days: 10, rewards: [{ kind: 'seeds', amount: 80 }, { kind: 'treasure' }] },
  { days: 14, rewards: [{ kind: 'acc', id: 'acc.neck.bell' }] },
  { days: 19, rewards: [{ kind: 'color', id: 'peach' }] },
  { days: 24, rewards: [{ kind: 'color', id: 'lagoon' }] },
  { days: 30, rewards: [{ kind: 'acc', id: 'acc.head.daisies' }, { kind: 'food', id: 'item.cake', qty: 1 }] },
  { days: 34, rewards: [{ kind: 'seeds', amount: 50 }, { kind: 'supply', id: 'item.bubbles', qty: 3 }] },
  { days: 40, rewards: [{ kind: 'color', id: 'blackberry' }] },
  { days: 46, rewards: [{ kind: 'supply', id: 'item.feast', qty: 2 }, { kind: 'treasure' }] },
  { days: 53, rewards: [{ kind: 'seeds', amount: 100 }, { kind: 'treasure', rarity: 'R' }] },
  { days: 60, rewards: [{ kind: 'acc', id: 'acc.neck.clover' }, { kind: 'food', id: 'item.cake', qty: 1 }] },
  { days: 67, rewards: [{ kind: 'seeds', amount: 100 }, { kind: 'treasure', rarity: 'R' }, { kind: 'supply', id: 'item.bubbles', qty: 3 }] },
  { days: 75, rewards: [{ kind: 'seeds', amount: 150 }, { kind: 'supply', id: 'item.feast', qty: 2 }] },
  { days: 83, rewards: [{ kind: 'treasure', id: 'treasure.snowglobe' }] },
  { days: 90, concert: true, rewards: [{ kind: 'letter', id: 'days90' }, { kind: 'acc', id: 'acc.neck.locket' }, { kind: 'seeds', amount: 150 }] },
  { days: 100, rewards: [{ kind: 'color', id: 'aurora' }, { kind: 'seeds', amount: 50 }, { kind: 'treasure' }] },
  { days: 365, rewards: [{ kind: 'letter', id: 'days365' }, { kind: 'seeds', amount: 200 }] },
];

export const DAYS_REPEAT = { after: 100, every: 10, rewards: [{ kind: 'seeds', amount: 50 }, { kind: 'treasure' }] };
```

#### `src/data/colors.js`

`lagoon` : `days: 21` → `days: 24`. Les teintes de boutique acceptent désormais `level` (déjà lu par `shop.js` via `def.level`). Nouvelles sources : `'carnet'` (`species`) et `'weekly'` (`weekly` = id du thème). À ajouter à la fin de `COLORS` :

```js
  { id: 'honey', name: 'Miel', ramp: ['#ffe2a4', '#e4a444', '#a46c1e'], source: 'shop', price: 150, level: 8 },
  { id: 'slate', name: 'Ardoise', ramp: ['#bcc6d6', '#7c8ca6', '#4a5670'], source: 'shop', price: 150, level: 8 },
  { id: 'coral', name: 'Corail', ramp: ['#ffcab4', '#f8846a', '#b84e3c'], source: 'shop', price: 180, level: 10 },
  { id: 'cocoa', name: 'Cacao', ramp: ['#c8a490', '#7e5a48', '#4a3226'], source: 'shop', price: 220, level: 12 },
  { id: 'fir', name: 'Sapin', ramp: ['#90c4a4', '#3e7c5c', '#1e4a36'], source: 'shop', price: 220, level: 12 },
  { id: 'chestnut', name: 'Châtaigne', ramp: ['#d89c7c', '#9c5636', '#5e2e1a'], source: 'shop', price: 250, level: 14 },
  { id: 'bilberry', name: 'Myrtille', ramp: ['#aab4f4', '#5a62c8', '#30347c'], source: 'shop', price: 250, level: 14 },
  { id: 'peach', name: 'Pêche', ramp: ['#ffe4d0', '#ffb894', '#d0805c'], source: 'days', days: 19 },
  { id: 'blackberry', name: 'Mûre', ramp: ['#b49cce', '#6c4c8e', '#3a2452'], source: 'days', days: 40 },
  { id: 'mint', name: 'Menthe', ramp: ['#d4f8e6', '#8ee0b8', '#4ca07c'], source: 'level', level: 13 },
  { id: 'sunset', name: 'Couchant', ramp: ['#ffd0a0', '#ff8c6a', '#c04e6e'], source: 'level', level: 15 },
  { id: 'emerald', name: 'Émeraude', ramp: ['#a0f0c4', '#26b46e', '#0e6a3c'], source: 'level', level: 17 },
  { id: 'amethyst', name: 'Améthyste', ramp: ['#dcb0ff', '#9c4ce2', '#5a1e96'], source: 'level', level: 19 },
  { id: 'moonlight', name: 'Clair de lune', ramp: ['#f4f4ff', '#c8c8f0', '#8c8cc0'], source: 'level', level: 20 },
  { id: 'opal', name: 'Opale', ramp: ['#f8fffc', '#cfeee8', '#8cbcc4'], source: 'carnet', species: 20 },
  { id: 'sapphire', name: 'Saphir', ramp: ['#a4bcff', '#3c5ef0', '#1c2c9c'], source: 'weekly', weekly: 'tits' },
  { id: 'cherry', name: 'Cerise', ramp: ['#ff9aa8', '#e03c5a', '#8e1c34'], source: 'weekly', weekly: 'berries' },
  { id: 'lime', name: 'Citron vert', ramp: ['#e8ffa0', '#b4e03c', '#6e9a14'], source: 'weekly', weekly: 'treats' },
  { id: 'fuchsia', name: 'Fuchsia', ramp: ['#ffb0e8', '#e83cb4', '#9a1474'], source: 'weekly', weekly: 'games' },
  { id: 'olive', name: 'Olive', ramp: ['#d8d49c', '#a09c4c', '#62601e'], source: 'weekly', weekly: 'garden' },
  { id: 'dustyrose', name: 'Vieux rose', ramp: ['#f0c4c8', '#c88890', '#8a5058'], source: 'weekly', weekly: 'cuddles' },
```

#### `src/data/items.js`

`FOODS` : ajouter `{ id: 'item.crepe', name: 'Crêpe', price: 8, satiety: 40, fun: 10, treat: false, event: 'candlemas' }`.

Nouveaux exports (l'id reste l'id du sprite, sauf `SPECIALS` qui portent un champ `icon` = `'spriteId'` ou `'spriteId:tag'`) :

```js
// Consommables hors repas : inventaire state.supplies, jamais dans le plateau des repas.
// use: 'bath' (consommé par le prochain bain) | 'feeder' (choix au tap sur la mangeoire) | 'planter' (semis)
export const SUPPLIES = [
  { id: 'item.bubbles', name: 'Bain moussant', price: 15, level: 4, use: 'bath' },
  { id: 'item.feast', name: "Festin d'oiseaux", price: 50, level: 7, use: 'feeder' },
  { id: 'seed.sunflower', name: 'Sachet de tournesol', price: 40, level: 9, use: 'planter', plant: 'sunflower' },
  { id: 'seed.teasel', name: 'Sachet de cardère', price: 50, level: 9, use: 'planter', plant: 'teasel' },
  { id: 'seed.holly', name: 'Sachet de houx', price: 60, level: 9, use: 'planter', plant: 'holly' },
  { id: 'seed.elder', name: 'Sachet de sureau', price: 60, level: 9, use: 'planter', plant: 'elder' },
];

// Plantes de la jardinière. attracts: id de visiteur -> multiplicateur de poids quand la plante est épanouie (stade 3).
export const PLANTS = [
  { id: 'sunflower', name: 'Tournesol', seed: 'seed.sunflower',
    attracts: { 'visitor.bluetit': 3, 'visitor.greattit': 3, 'visitor.chaffinch': 3, 'visitor.brambling': 3, 'visitor.goldfinch': 3 },
    fact: 'Ses graines riches en huile font partie des préférées des mésanges et des pinsons.' },
  { id: 'teasel', name: 'Cardère', seed: 'seed.teasel', attracts: { 'visitor.goldfinch': 4 },
    fact: "Le chardonneret est l'un des rares oiseaux dont le bec fin peut aller chercher les graines au fond de ses têtes épineuses." },
  { id: 'holly', name: 'Houx', seed: 'seed.holly', attracts: { 'visitor.blackbird': 3, 'visitor.fieldfare': 3 },
    fact: "Ses baies rouges restent sur l'arbuste une bonne partie de l'hiver et nourrissent merles et grives quand la nourriture se fait rare." },
  { id: 'elder', name: 'Sureau', seed: 'seed.elder', attracts: { 'visitor.blackcap': 3, 'visitor.starling': 3, 'visitor.blackbird': 3 },
    fact: "À la fin de l'été, les fauvettes à tête noire se gavent de ses baies noires pour faire des réserves avant leur long voyage vers le sud." },
];

// Objets uniques achetés (state.owned.specials). requires: id à posséder avant de pouvoir acheter.
export const SPECIALS = [
  { id: 'special.musicbox', name: 'Boîte à musique', price: 800, level: 16, icon: 'fx.note' },
  { id: 'special.birdhouse1', name: 'Nichoir : les planches', price: 500, level: 15, icon: 'prop.birdhouse:planks' },
  { id: 'special.birdhouse2', name: 'Nichoir : le toit', price: 700, level: 15, requires: 'special.birdhouse1', icon: 'prop.birdhouse:roof' },
  { id: 'special.birdhouse3', name: 'Nichoir : la finition', price: 800, level: 15, requires: 'special.birdhouse2', icon: 'prop.birdhouse:done' },
];
```

`ACCESSORIES` : nouvelles sources `'weekly'` (`weekly`) et `'secret'` (`date: 'MM-JJ'` ; **jamais affiché, même en silhouette, tant qu'il n'est pas possédé**). À ajouter :

```js
  { id: 'acc.head.earmuffs', name: 'Cache-oreilles', the: 'le cache-oreilles', slot: 'head', source: 'shop', price: 260, level: 8 },
  { id: 'acc.head.tophat', name: 'Haut-de-forme', the: 'le haut-de-forme', slot: 'head', source: 'shop', price: 500, level: 16 },
  { id: 'acc.head.tiara', name: 'Diadème', the: 'le diadème', slot: 'head', source: 'shop', price: 600, level: 18 },
  { id: 'acc.head.note', name: 'Barrette note de musique', the: 'la barrette note de musique', slot: 'head', source: 'weekly', weekly: 'song' },
  { id: 'acc.head.lilypad', name: 'Chapeau nénuphar', the: 'le chapeau nénuphar', slot: 'head', source: 'weekly', weekly: 'pond' },
  { id: 'acc.head.mushroom', name: 'Chapeau-champignon', the: 'le chapeau-champignon', slot: 'head', source: 'weekly', weekly: 'woods' },
  { id: 'acc.head.poppy', name: 'Fleur de coquelicot', the: 'la fleur de coquelicot', slot: 'head', source: 'weekly', weekly: 'meadow' },
  { id: 'acc.head.catears', name: 'Oreilles de chat', the: 'les oreilles de chat', slot: 'head', source: 'secret', date: '05-15' },
  { id: 'acc.head.xmasstar', name: 'Étoile de Noël', the: "l'étoile de Noël", slot: 'head', source: 'secret', date: '12-25' },
  { id: 'acc.head.crown', name: "Couronne d'or", the: "la couronne d'or", slot: 'head', source: 'level', level: 20 },
  { id: 'acc.neck.pearls', name: 'Collier de perles', the: 'le collier de perles', slot: 'neck', source: 'shop', price: 320, level: 11 },
  { id: 'acc.neck.cape', name: 'Petite cape', the: 'la petite cape', slot: 'neck', source: 'shop', price: 380, level: 14 },
  { id: 'acc.neck.clover', name: 'Pendentif trèfle', the: 'le pendentif trèfle', slot: 'neck', source: 'days', days: 60 },
  { id: 'acc.neck.locket', name: 'Médaillon souvenir', the: 'le médaillon souvenir', slot: 'neck', source: 'days', days: 90 },
```

`TREASURES` : ajouter `shelf: 1` aux 12 existants (ou lire `shelf ?? 1`), puis :

```js
  { id: 'treasure.hazelnut', name: 'Noisette creuse', rarity: 'C', shelf: 2, phrase: "Un écureuil l'a vidée… mais la coquille est parfaite !" },
  { id: 'treasure.leaf', name: 'Feuille dorée', rarity: 'C', shelf: 2, phrase: "Elle est tombée toute seule, juste devant moi. Un cadeau de l'automne." },
  { id: 'treasure.bead', name: 'Perle de bois', rarity: 'PC', shelf: 2, phrase: "Elle roulait dans l'herbe. Je l'ai rattrapée du bout du bec !" },
  { id: 'treasure.bottlecap', name: 'Capsule brillante', rarity: 'PC', shelf: 2, phrase: "Elle brille comme une petite lune. Je n'ai pas pu résister." },
  { id: 'treasure.eggshell', name: "Coquille d'œuf bleu", rarity: 'PC', shelf: 2, phrase: "Un éclat d'œuf de grive, bleu comme le ciel. Le poussin est parti depuis longtemps !" },
  { id: 'treasure.ammonite', name: 'Petite ammonite', rarity: 'R', shelf: 2, phrase: "Un coquillage de pierre. Il a des millions d'années : plus vieux que le pommier !" },
  { id: 'treasure.amber', name: "Goutte d'ambre", rarity: 'R', shelf: 2, phrase: "De la résine d'arbre devenue pierre. On dirait du miel figé." },
  { id: 'treasure.compass', name: 'Boussole minuscule', rarity: 'R', shelf: 2, nest: false, phrase: 'Elle indique toujours le nord. Moi, je préfère la direction de chez toi.' },
  { id: 'treasure.owlfeather', name: 'Plume de chouette', rarity: 'R', shelf: 2, nest: false, phrase: "Elle est si douce qu'on ne l'entend pas voler. Comme la chouette !" },
  { id: 'treasure.snowglobe', name: 'Boule à neige miniature', rarity: 'R', shelf: 2, nest: false, phrase: 'Secoue-la : il neige sur un tout petit verger !' },
```

#### `src/data/decors.js`

Nouveaux points : `planter` (tous les décors) et `birdhouse` (Verger seulement), origine = milieu du bord bas du sprite 24×32.

| Décor | `planter` | `birdhouse` |
|---|---|---|
| `bg.orchard` | `{ x: 88, y: 290 }` | `{ x: 28, y: 206 }` |
| `bg.pond` | `{ x: 84, y: 290 }` | — |
| `bg.woods` | `{ x: 78, y: 288 }` | — |
| `bg.meadow` | `{ x: 150, y: 290 }` | — |

```js
  {
    id: 'bg.window',
    name: 'Le Rebord de fenêtre',
    description: 'Un rebord tout chaud, une tasse fumante, des rideaux à carreaux et le jardin derrière la vitre.',
    fg: 'fg.window',
    ambience: 'window',
    price: 2000,
    level: 12,
    particlesMaxY: 200, // particules de saison dessinées seulement derrière la vitre
    points: {
      perch: { x: 100, y: 196 },              // crochet de rideau
      ground: { y: 262, xMin: 20, xMax: 160 }, // le rebord
      nest: { x: 36, y: 150 },                 // panier sur l'étagère
      bath: { x: 140, y: 266 },                // soucoupe
      feeder: { x: 150, y: 112 },              // dehors, derrière la vitre
      pumpkin: { x: 70, y: 266 },
      planter: { x: 34, y: 262 },
      visitors: [{ x: 150, y: 112 }, { x: 40, y: 96 }, { x: 120, y: 170 }, { x: 76, y: 170 }], // derrière la vitre
    },
    thumb: { x: 60, y: 150 },
  },
```

`PERCHES` (+ `PERCH_ORIGINS` dans `sprites.js`, à fixer avec le dessin) : `perch.teacup` « Tasse à thé » shop 350 niv. 9 ; `perch.cherry` « Branche de cerisier en fleurs » shop 450 niv. 13 ; `perch.moon` « Croissant de lune » `source: 'level', level: 18, sway: true`.

#### `src/data/visitors.js`

Ajouter `'bg.window'` aux `decors` de : `visitor.robin` (`'C'`), `visitor.bluetit` (`'C'`), `visitor.sparrow` (`'C'`), `visitor.chaffinch` (`'PC'`). Insérer les 12 espèces **avant** `visitor.owl` (ordre des pages = ordre du tableau). `anecdote` : texte du §4.7, mot pour mot. `night: false` pour toutes.

| id | name / latin | decors | rarity | months | boost | season |
|---|---|---|---|---|---|---|
| `visitor.greattit` | Mésange charbonnière / *Parus major* | orchard C, woods C, window C | C | ALL_YEAR | — | Toute l'année |
| `visitor.wren` | Troglodyte mignon / *Troglodytes troglodytes* | woods C, orchard PC | C | ALL_YEAR | — | Toute l'année |
| `visitor.longtailedtit` | Mésange à longue queue / *Aegithalos caudatus* | woods PC, orchard PC, window PC | PC | ALL_YEAR | `{ months: [11, 12, 1, 2], mult: 1.5 }` | Toute l'année (plus fréquente de novembre à février) |
| `visitor.bullfinch` | Bouvreuil pivoine / *Pyrrhula pyrrhula* | orchard PC, woods PC, window PC | PC | ALL_YEAR | `{ months: [11, 12, 1, 2, 3], mult: 2 }` | Toute l'année (plus fréquent de novembre à mars) |
| `visitor.starling` | Étourneau sansonnet / *Sturnus vulgaris* | meadow C, orchard PC, window PC | C | ALL_YEAR | — | Toute l'année |
| `visitor.brambling` | Pinson du Nord / *Fringilla montifringilla* | meadow PC, orchard PC, window R | PC | `[10, 11, 12, 1, 2, 3]` | — | Octobre à mars |
| `visitor.fieldfare` | Grive litorne / *Turdus pilaris* | orchard PC, meadow PC | PC | `[11, 12, 1, 2, 3]` | — | Novembre à mars |
| `visitor.siskin` | Tarin des aulnes / *Spinus spinus* | pond PC, woods PC, window R | PC | `[10, 11, 12, 1, 2, 3, 4]` | — | Octobre à avril |
| `visitor.grebe` | Grèbe castagneux / *Tachybaptus ruficollis* | pond PC | PC | ALL_YEAR | — | Toute l'année |
| `visitor.greenwoodpecker` | Pic vert / *Picus viridis* | meadow PC, orchard R | PC | ALL_YEAR | — | Toute l'année |
| `visitor.blackcap` | Fauvette à tête noire / *Sylvia atricapilla* | woods C, orchard PC | C | `[3, 4, 5, 6, 7, 8, 9, 10]` | — | Mars à octobre |
| `visitor.redstart` | Rougequeue noir / *Phoenicurus ochruros* | orchard C, meadow PC, window PC | C | `[3, 4, 5, 6, 7, 8, 9, 10, 11]` | — | Mars à novembre |

(Les clés de décor complètes : `bg.orchard`, `bg.pond`, `bg.woods`, `bg.meadow`, `bg.window`.)

Signatures (`vibratoHz: 0` sauf mention) :

```js
greattit:        { wave: 'sine', notes: [[5200, 5100, 90, 40], [3800, 3700, 110, 80]], repeat: 4 },            // « ti-tu »
wren:            { wave: 'sine', notes: [[5200, 6800, 35, 10], [6800, 4600, 35, 10]], repeat: 20 },            // trille puissante ≈ 1,8 s
longtailedtit:   { wave: 'sine', notes: [[7600, 7400, 40, 50]], repeat: 4 },                                   // « si-si-si » très aigu
bullfinch:       { wave: 'sine', notes: [[1900, 1600, 220, 500]], repeat: 2 },                                 // sifflet doux, triste
starling:        { wave: 'sine', notes: [[3000, 4500, 120, 60], [6000, 2000, 150, 80], [2500, 2600, 60, 40], [2500, 2600, 60, 200]], repeat: 1 },
brambling:       { wave: 'triangle', notes: [[2600, 2300, 300, 500]], repeat: 2 },                             // « dzwèèè » nasillard
fieldfare:       { wave: 'noise', notes: [[3000, 3000, 60, 60]], repeat: 4 },                                  // « tchac-tchac »
siskin:          { wave: 'sine', notes: [[5000, 3800, 180, 200]], repeat: 3 },                                 // « tsuu » descendant
grebe:           { wave: 'sine', notes: [[3200, 3000, 40, 10]], repeat: 12, vibratoHz: 20 },                   // hennissement en trille
greenwoodpecker: { wave: 'triangle', notes: [[2100, 1900, 90, 60], [2050, 1850, 90, 60], [2000, 1800, 90, 60], [1950, 1750, 90, 60], [1900, 1700, 90, 60],
                   [1850, 1650, 90, 60], [1800, 1600, 90, 60], [1750, 1550, 90, 60], [1700, 1500, 90, 60], [1650, 1450, 90, 0]], repeat: 1 }, // « rire »
blackcap:        { wave: 'sine', notes: [[3000, 3400, 80, 30], [3600, 3200, 80, 30], [2800, 4200, 200, 40], [4200, 3000, 220, 0]], repeat: 1 }, // flûté
redstart:        { wave: 'sine', notes: [[3800, 3600, 260, 90], [5200, 6000, 25, 10], [6000, 5200, 25, 10], [5400, 6200, 25, 10], [6000, 5000, 25, 0]], repeat: 1 }, // + grésillement
```

#### `src/data/quests.js`

```js
// modifié
{ id: 'mg_berries', minLevel: 1, minigame: true, game: 'berries', target: { base: 40, perLevel: 4, max: 90 } },
// ajoutés
{ id: 'observe_species', minLevel: 6, target: 1, param: 'species' },
{ id: 'mg_pairs', minLevel: 8, minigame: true, game: 'pairs', target: 1, param: 'moves' }, // params.moves = max(10, 16 - floor(niv / 4))
{ id: 'water', minLevel: 9, target: 1, requires: { planted: true } },
{ id: 'cuddle', minLevel: 9, target: 1 },
{ id: 'display', minLevel: 11, target: 1, requires: { treasures: 2 } },
{ id: 'photo', minLevel: 14, target: 1 },

export const MINIGAMES = [
  { id: 'berries', name: 'Pluie de baies', toPlay: 'à la Pluie de baies', level: 1, hard: { name: 'Averse', level: 11 } },
  { id: 'echo', name: 'Chant en écho', toPlay: 'au Chant en écho', level: 3, hard: { name: 'Chœur', level: 13 } },
  { id: 'hide', name: 'Cache-cache', toPlay: 'à Cache-cache', level: 5, hard: { name: 'Grand cache-cache', level: 14 } },
  { id: 'pairs', name: 'Jeu des paires', toPlay: 'au Jeu des paires', level: 8, hard: { name: 'Grand jeu', level: 15 } },
];

export const TRICKS = [
  { id: 'dance', name: 'la Danse', label: 'Danse', level: 4 },
  { id: 'bow', name: 'la Révérence', label: 'Révérence', level: 6 },
  { id: 'spin', name: 'la Pirouette', label: 'Pirouette', level: 8 },
  { id: 'concert', name: 'le Petit concert', label: 'Petit concert', level: 13, combo: ['sing', 'sing', 'happy', 'sing', 'bow'], song: true, fx: ['note'] },
  { id: 'wave', name: 'le Salut', label: 'Salut', level: 16 },
  { id: 'finale', name: 'le Grand final', label: 'Grand final', level: 19, combo: ['dance', 'spin', 'happy', 'bow'], fx: ['heart', 'sparkle'] },
];
```

Nouveaux `param` : `'species'` (espèce déjà vue, de jour, `months` incluant le mois courant, présente dans au moins un décor possédé ; si aucune, type inéligible) ; `'moves'` (nombre, pas un tirage). Nouveaux `requires` : `planted` (une plante est semée), `treasures: n` (au moins n trésors possédés).

#### `src/data/events.js`

Nouvelle clé `fx` : `'petalShower'` (pétales toutes les 0,5 s au lieu de 2 s). À insérer (ordre : `winter`, `candlemas`, `valentine`, `spring`, `swallows`…) :

```js
  {
    id: 'candlemas',
    name: 'La Chandeleur',
    kind: 'range',
    start: { month: 2, day: 2 },
    end: { month: 2, day: 2 },
    gift: [{ kind: 'food', id: 'item.crepe', qty: 2 }],
    shop: { colors: [], foods: ['item.crepe'] },
    fx: [],
  },
  {
    id: 'spring',
    name: 'Premier jour du printemps',
    kind: 'range',
    start: { month: 3, day: 20 },
    end: { month: 3, day: 22 },
    gift: [{ kind: 'supply', id: 'seed.sunflower', qty: 1 }, { kind: 'seeds', amount: 30 }],
    fx: ['petalShower'],
  },
```

#### `src/data/secrets.js`

Remplacer `export const SECRETS = [];` par le bloc du §4.9 « Dates secrètes ». Mettre à jour le commentaire d'en-tête avec les nouveaux champs : `hello` (accueil du jour, optionnel), `gifts` (récompenses en plus de `giftAccessory`), `fx` (clés de `events.js`), `signed` (signature « — {name} »).

#### `src/data/weekly.js` (nouveau)

```js
// Wazo — Défi de la semaine (GDD §4.14). Data only ; règles dans src/game/weekly.js.
// requires  { unlock } (clé de unlocks.js) | { decor } (décor possédé)
// effect    lu par les modules concernés via weeklyEffect(state, now)
// goal      { kind, target, decor?, species? } : compteur cumulé sur la période (kinds : §10.4)
// reward    1re réussite (+ TUNING.weekly.firstReward) ; ensuite TUNING.weekly.repeatReward
export const WEEKLY = [
  { id: 'tits', effect: { visitorMult: { 'visitor.bluetit': 3, 'visitor.greattit': 3, 'visitor.longtailedtit': 3 } },
    goal: { kind: 'observe', species: ['visitor.bluetit', 'visitor.greattit', 'visitor.longtailedtit'], target: 6 }, reward: [{ kind: 'color', id: 'sapphire' }] },
  { id: 'berries', effect: { berriesWeightMult: { goldseed: 2 } },
    goal: { kind: 'berriesPoints', target: 300 }, reward: [{ kind: 'color', id: 'cherry' }] },
  { id: 'song', requires: { unlock: 'minigame.echo' }, effect: { echoBonusSeeds: 5 },
    goal: { kind: 'whistle', target: 15 }, reward: [{ kind: 'acc', id: 'acc.head.note' }] },
  { id: 'pond', requires: { decor: 'bg.pond' }, effect: { decorChance: { 'bg.pond': 0.6 } },
    goal: { kind: 'observe', decor: 'bg.pond', target: 6 }, reward: [{ kind: 'acc', id: 'acc.head.lilypad' }] },
  { id: 'treasures', effect: { nestWeights: { seeds: 30, treasure: 60, food: 10 } },
    goal: { kind: 'nest', target: 5 }, reward: [{ kind: 'treasure', id: 'treasure.compass' }] },
  { id: 'treats', requires: { unlock: 'shop' }, effect: { treatPriceMult: 0.5 },
    goal: { kind: 'treat', target: 10 }, reward: [{ kind: 'color', id: 'lime' }] },
  { id: 'woods', requires: { decor: 'bg.woods' }, effect: { decorChance: { 'bg.woods': 0.6 } },
    goal: { kind: 'observe', decor: 'bg.woods', target: 6 }, reward: [{ kind: 'acc', id: 'acc.head.mushroom' }] },
  { id: 'games', requires: { unlock: 'minigame.hide' }, effect: { fullRewardsPerDay: 5 },
    goal: { kind: 'minigame', target: 15 }, reward: [{ kind: 'color', id: 'fuchsia' }] },
  { id: 'meadow', requires: { decor: 'bg.meadow' }, effect: { decorChance: { 'bg.meadow': 0.6 } },
    goal: { kind: 'observe', decor: 'bg.meadow', target: 6 }, reward: [{ kind: 'acc', id: 'acc.head.poppy' }] },
  { id: 'garden', requires: { unlock: 'planter' }, effect: { growthPerWater: 2 },
    goal: { kind: 'water', target: 5 }, reward: [{ kind: 'color', id: 'olive' }] },
  { id: 'cuddles', effect: { radiantThreshold: 65 },
    goal: { kind: 'pet', target: 75 }, reward: [{ kind: 'color', id: 'dustyrose' }] },
  { id: 'meetings', effect: { unseenMult: 5, nightChance: 0.2 },
    goal: { kind: 'observe', target: 12 }, reward: [{ kind: 'treasure', id: 'treasure.owlfeather' }] },
];
```

#### `src/data/sprites.js` et `src/core/placeholders/`

Toutes les entrées du tableau « Nouveaux sprites v1.1 » (§6), avec `group` / `prio` / `origin` indiqués. Le tag `wave` s'ajoute à `BIRD_ANIMS` (4 frames @ 140 ms, forward). Placeholders des 12 visiteurs (table `SPECIES` de `placeholders/visitors.js`) :

| Espèce | Couleurs de placeholder (silhouette du passereau générique) |
|---|---|
| greattit | ventre jaune `#f2d03c` + bande noire, tête noire, joues blanches, dos olive `#7a9a3c` |
| wren | tout brun roux `#9a6a3c`, queue dressée |
| longtailedtit | blanc et rose `#f0c8d0`, dos noir, queue très longue (6 px) |
| bullfinch | poitrine rose-rouge `#e0606a`, calotte noire, dos gris `#8a8a96` |
| starling | noir irisé `#2a2a3a` piqueté de blanc, bec jaune |
| brambling | poitrine orangée `#f0a040`, tête gris-noir, ventre blanc |
| fieldfare | tête grise `#8a92a0`, dos brun-roux `#8a5a3a`, poitrine tachetée |
| siskin | jaune-vert `#c8d040`, calotte noire |
| grebe | corps brun foncé `#5a3a2a`, joues rousses `#a0502a`, « flotte » (bas coupé) |
| greenwoodpecker | vert `#6a9a3a`, calotte rouge `#d03030`, plus grand (20 px) |
| blackcap | gris `#8a8a8a`, calotte noire |
| redstart | gris-noir `#3a3a40`, queue rousse `#d0603a` |

### 10.3 État sauvegardé et migration (`src/game/state.js`)

`SAVE_VERSION` : `1` → **`2`**. Nouveaux champs de `createState` (valeurs par défaut) :

```js
supplies: {},                      // id -> qté (item.bubbles, item.feast, seed.*)
owned: { /* … */ specials: [] },  // special.musicbox, special.birdhouse1..3
feederKind: 'seed',                // 'seed' | 'feast' (vaut pour feederUntil en cours)
planter: { plant: null, stage: 0, wateredOn: null }, // stage 0 semis … 3 épanouie ; wateredOn = dayKey
herbier: [],                       // ids de plantes déjà épanouies
display: [null, null],             // trésors exposés (place 2 utilisable dès display2)
weekly: { start: null, period: -1, theme: null, progress: 0, done: false, wins: {}, history: [] },
                                   // start = dayKey du niv. 6 ; wins: thème -> nb de réussites ; history: thèmes des périodes passées
medals: {},                        // jeu -> 'bronze' | 'silver' | 'gold' (la meilleure)
records: { berries: 0, echo: 0, hide: 0, berriesHard: 0, echoHard: 0, hideHard: 0, pairs: 0, pairsHard: 0 }, // paires : moins de coups, 0 = aucun
flags: { /* … */ concertSeen: false, v11Intro: true },  // v11Intro: true = rien à montrer (partie neuve)
settings: { sfx: 0.7, ambience: 0.3, music: 0.25, vibrate: true },
// letters[].kind accepte aussi 'level' (+ level) et 'days90'
```

**Migration v1 → v2** (fonction dans la table des migrations, appliquée avant `normalizeState`) :

1. **Ne jamais faire baisser un niveau** : `oldLevel` = niveau calculé avec les seuils v1 `[0, 40, 120, 240, 400, 600, 850, 1150, 1500, 1900]` ; `friendship = max(friendship, V2_LEVELS[oldLevel - 1])`.
2. **Niveaux gagnés par la migration** (nouveau niveau > `oldLevel`, possible au-delà de 2 550 points) : au premier chargement, `applyLevelUp` est joué pour chacun (popups, cadeaux, lettres), comme un passage de niveau normal.
3. `lettersSent` conservé tel quel (les lettres d'amitié déjà lues ne reviennent pas ; les suivantes partent après le niv. 20).
4. **Rattrapage des paliers « jours ensemble »** (une seule fois) : pour chaque palier v2 de `days ≤ days.count`, donner les objets uniques (`color`, `acc`, `perch`) non possédés, **sans** graines, trésors, aliments ni provisions (ex. Pêche pour une partie à 20 jours). Les paliers déjà franchis ne se rejouent pas.
5. **Carnet** : si `milestones` contient `daySpecies` (v1 = 15 espèces), le remplacer par `species15` (le titre Ornithologue est gardé ; la récompense des 27 espèces de jour sera donnée plus tard, le titre en double étant ignoré).
6. `weekly.start` = jour de jeu courant si le niveau (après l'étape 1) est ≥ 6, sinon `null`.
7. `flags.v11Intro = false` si `phase === 'play'` → popup « Du nouveau ! » au premier chargement (§10.5), avant les popups de niveau.
8. Le reste est rempli par `normalizeState` (valeurs par défaut ci-dessus).

### 10.4 Règles par module

| Module | Changements |
|---|---|
| `game/friendship.js` | `MAX_LEVEL` passe à 20 tout seul. `checkLetters` inchangé (lettres d'amitié après le niv. 20 ; le texte « Prochaine lettre » s'affiche dès le niv. 20). Popup de niveau : ajouter `shopNew: true` si un article de `catalog` a `level === niveau`. |
| `game/rewards.js` | Kind `supply` → `state.supplies[id] += qty`. Kind `special` pour `owns` (`OWNED_KEY.special = 'specials'`). `treasure` : `drawTreasure(state, rand, rarity?)` ne tire que dans `nest !== false`, rareté imposée si `rarity`, sinon poids de rareté habituels ; dans la rareté, poids ×`nest.unownedMult` pour les non possédés. `grantTreasure` : complétion **par étagère** (étagère 1 → teintes `source: 'collection'` ; étagère 2 → `treasureShelves[2]`). `addLetter`/`resolveLetter` : kinds `level` (texte `letters.levels.<n>`) et `days90` ; lettre `secret` : signature si `s.signed`. `describeReward` : `supply` → « {item} ×{qty} ». |
| `game/visitors.js` | **Chance** = max des valeurs applicables : 0,30 ; 0,45 et tirage toutes les 30 s si `days.count ≤ 14` ; 0,6 si mangeoire active (mélange ou festin) ; 0,6 dans le décor du Défi de décor en cours. **Poids** = rareté × `boost` saison × `unseenMult` (2,5, ou 5 pendant `meetings`) × `PLANTS[plante].attracts[id]` (si stade 3) × `birdhouseMult` (Verger, `special.birdhouse3` possédé, mésanges) × `weekly.visitorMult[id]` × `feast.rareMult` (rareté R, festin actif). **Nuit** : 0,08 (0,2 pendant `meetings`). **Point d'arrivée** : le point `birdhouse` s'ajoute aux 4 points pour les mésanges quand le nichoir est fini. Le visiteur garanti (rouge-gorge) et la garantie des hirondelles sont inchangés. Nouveau sélecteur pur `concertCast(state)` : les 4 espèces les plus observées (égalité : `firstSeen` le plus ancien), sans filtre de décor, de saison ni d'heure. |
| `game/days.js` | Nouvelle liste de paliers ; `DAYS_REPEAT` après 100. Palier avec `concert: true` : émettre `{ type: 'concert', cast }` **avant** les récompenses ; l'UI garde la lettre et les objets de la source `days90` jusqu'à la fin de la scène, puis met `flags.concertSeen = true`. Action `replayConcert` (Carnet → Souvenirs) : scène seule, sans récompense. |
| `game/calendar.js` | Occurrence `secret` : `gift` = lettre + `giftAccessory` + `s.gifts` ; `describe()` prend `fx` dans `occ.secret.fx` quand il existe. Sélecteur `getHello(state, now)` : `format(s.hello)` du secret actif, sinon `null` (l'UI remplace l'accueil). Ordre des popups d'événement : `secret` toujours en dernier. Événements `candlemas` et `spring` : données seulement. |
| `game/shop.js` | Onglets (ids inchangés, libellés au §10.5) : `treats` = `FOODS` + `SUPPLIES` ; `colors` ; `accessories` ; `decors` = `DECORS` + `PERCHES` + `SPECIALS`. `isForSale` : `supply` (`price > 0`), `special` (`price > 0`, non possédé, `requires` possédé — sinon masqué). Achat d'une provision : quantité 1-99 comme les aliments, `state.supplies`. Défi `treats` : prix des `TREATS` = `ceil(price × 0,5)` + étiquette. Le libellé « Seulement pendant… » prend le nom de l'événement. |
| `game/quests.js` | `targetFor` : rien de neuf (`mg_berries` garde la formule `perLevel`). `mg_pairs` : `params.moves = max(10, 16 − floor(niv / 4))`, cible 1. `matches` : `observe_species` (`kind 'observe'` et `data.visitor === params.species`), `mg_pairs` (`minigame` complète, `game 'pairs'`, `data.moves ≤ params.moves`), `water`, `cuddle`, `display`, `photo` (`kind === id`). Les envies de mini-jeu acceptent les deux modes (les événements `minigame` portent `game` = id de base + `mode` = `'normal'` ou `'hard'`). `mg_play` peut tirer `pairs`. |
| `game/minigame-rules.js` | `berriesSeeds` (divisor 7, max 16) ; `berriesHardSeeds` (8, 24) ; `echoSeeds` max 16, `echoHardSeeds` max 24 (+ `echoBonusSeeds` du défi `song`, ajoutés après le plafond) ; `hideSeeds` max 16, `hideHardSeeds` max 24 ; `pairsSeeds(moves, hard)` = `clamp(base − perMove × (moves − par), min, max)`. Plafond de parties pleines : `weeklyEffect.fullRewardsPerDay ?? 4`. Records par mode (`berriesHard`…, paires : `record = record === 0 ? moves : min(record, moves)`). |
| nid (trouvaille) | Poids : `weeklyEffect.nestWeights ?? nest.weights`. Trésor via `drawTreasure` (non possédés ×2). |
| humeur | Seuil Radieux = `weeklyEffect.radiantThreshold ?? 75`. |
| bain | Si `supplies['item.bubbles'] > 0` et que le bain a lieu (propreté < 90) : en consommer 1, +`bubbles.fun` entrain, événement `{ type: 'bath', bubbles: true }` (particules `fx.bubble`). Pastille « ×n » sur le bouton Bain. |
| mangeoire | `fillFeeder(kind)` : `'seed'` (20 graines) ou `'feast'` (consomme 1 `item.feast`, exige `feast` débloqué) ; remplace un remplissage en cours et relance 30 min ; `feederKind` mémorisé. |
| **nouveau** `game/weekly.js` | `currentPeriod(state, now)` = `floor((jour − start) / 7)` (jours de jeu calendaires, `dayKey`). À la première ouverture d'une nouvelle période : si la précédente n'est pas réussie → événement `weeklyEnded` (bandeau) ; choisir le thème (§4.14 : éligibles, jamais réussis dans l'ordre de `WEEKLY`, sinon le moins réussi ; éviter le thème précédent si possible) ; `progress = 0`, `done = false` ; événement `weeklyStart`. `progressWeekly(ctx, kind, data)` appelé aux mêmes endroits que `progressQuests` ; kinds : `observe` (+ `decor` courant ; `goal.species` limite aux espèces listées), `berriesPoints` (score de chaque partie complète de Pluie de baies, deux modes), `whistle`, `nest` (trouvaille récupérée), `treat` (repas avec un aliment autre que le Mélange), `minigame` (partie complète), `water`, `pet`. À `target` : récompense (1re fois : `reward` + `firstReward` ; sinon `repeatReward`), `wins[theme]++`, `done = true`, événement `weeklyDone`. `weeklyEffect(state, now)` : l'objet `effect` du thème en cours (ou `{}`), même après la réussite, jusqu'à la fin de la période. Sélecteur `getWeekly` (thème, effet, objectif, progression, jours restants). |
| **nouveau** `game/garden.js` | `sow(ctx, seedId)` (exige `planter`, consomme 1 sachet, `stage = 0`, remplace sans rembourser) ; `water(ctx)` (1 fois par `dayKey`, plante présente : `stage = min(3, stage + growthPerWater)` avec `growthPerWater` = 2 pendant `garden`, +2 entrain, progressions `water`) ; passage au stade 3 : si la plante n'est pas dans `herbier` → ajout, `planter.firstBloom`, et herbier complet (4) → `planter.complete` ; événement `bloom`. Sélecteur `getPlanter`. |
| **nouveau** `game/medals.js` | `checkMedals(ctx, result)` à chaque fin de partie complète : pour chaque palier atteint au-delà de la médaille actuelle (bronze < argent < or), donner les récompenses de **chaque** palier franchi (un or direct donne aussi bronze et argent) ; 4 ors → `allGold`. Événement `medal` par palier. |
| trésor exposé | Action `displayTreasure(slot, id)` (`id = null` pour ranger) (slot 1 dès `display`, slot 2 dès `display2`, trésor possédé, pas deux fois le même) ; progression `display`. |
| nichoir / boîte à musique | Achats `SPECIALS` ; la scène dessine `prop.birdhouse` au tag de la dernière étape possédée ; `special.musicbox` active le bus Musique. |
| photo | Côté UI/moteur (§4.13) ; à la réussite, action `photoTaken` → progression `photo`. |
| `core/audio.js` | Bus Musique (gain `settings.music`, ×0,5 en mini-jeu, coupé 22-7 h) ; générateur de phrases (§4.13) ; ambiance `window` ; 12 signatures. |
| moteur de scène | Jardinière et nichoir au z-order des props ; trésors exposés près du nid ; `particlesMaxY` ; `fx 'petalShower'` ; jusqu'à 4 visiteurs simultanés **pour la scène du concert uniquement** ; tours `combo` joués tag après tag. |
| `minigames/` | Nouveau `pairs.js` + `pairs-logic.js` (pur, testé : donne, retournements, coups, fin) ; modes Défi des 3 jeux = mêmes scènes paramétrées par `berriesHard` / `echoHard` / `hideHard` (+ cerise `mg.cherry`). Faces des paires : espèces vues (frame 0 de `idle`), puis trésors possédés, puis aliments ; tirage seedé par partie. |

**Tests unitaires à ajouter** (au minimum) : seuils et jours des 20 niveaux ; migration v1 → v2 (niveau jamais baissé, rattrapage des paliers sans graines, `daySpecies` → `species15`, `weekly.start`) ; `drawTreasure` (exclusifs jamais tirés, ×2 non possédés, `rarity`) ; complétion par étagère ; choix déterministe du thème hebdomadaire (dont thème inéligible décalé et thème non réussi qui revient) ; poids des visiteurs (plante, nichoir, défi, festin, bonus d'accueil) ; croissance de la jardinière (1 arrosage/jour, ×2 pendant `garden`, herbier) ; formules de graines des 8 modes ; médailles (or direct = 3 récompenses) ; prix −50 % arrondi supérieur ; secret (cadeaux, `fx`, `hello`, signature) ; `concertCast`.

### 10.5 Nouveaux textes (`src/data/texts.js`)

Ajouts et modifications, chaînes exactes. Rappel : `{e}`, `{masc|fém}`, `{Il}`… s'accordent avec **l'oiseau**, jamais avec la joueuse.

```js
play: {
  normal: 'Normal',
  hard: 'Défi',
  recordHard: 'Record Défi : {record}',
  medal: { bronze: 'Bronze', silver: 'Argent', gold: 'Or' },
},

minigames: {
  berries: { hardName: 'Averse', hardRules: 'Ça tombe dru ! Les cerises valent 3 points. Attention aux pommes de pin !' },
  echo: { hardName: 'Chœur', hardRules: "Des mélodies plus longues et plus rapides, jusqu'à la manche 14 !", hardWin: 'Quatorze manches ! Un vrai chœur !' },
  hide: { hardName: 'Grand cache-cache', hardRules: "Dix manches, plus de pots, des échanges plus rapides. Ouvre l'œil !" },
  pairs: {
    name: 'Jeu des paires',
    rules: 'Retourne les cartes deux par deux et retrouve toutes les paires. Prends ton temps !',
    hardName: 'Grand jeu',
    hardRules: 'Huit paires à retrouver. Rien ne presse !',
    hudLeft: '{found} / {total}',
    hudRight: '{moves} {moves:coup|coups}',
    end: 'Toutes les paires en {moves} coups !',
  },
  medal: {
    bronze: 'Médaille de bronze : {game} !',
    silver: "Médaille d'argent : {game} !",
    gold: "Médaille d'or : {game} !",
    allGold: "Les quatre médailles d'or ! Te voilà As des mini-jeux.",
  },
},

friendship: {
  inseparable: 'Inséparables',
  levelLetter: '{name} t\'a écrit une lettre.',
  shopNew: 'Nouveautés en boutique',
},

unlocks: {
  weekly: 'Le Défi de la semaine',
  feast: "Le Festin d'oiseaux (en boutique)",
  'minigame.pairs': 'Mini-jeu : Jeu des paires',
  planter: 'La jardinière (sachets de graines en boutique)',
  display: 'Exposer un trésor près du nid',
  'mode.berries': 'Pluie de baies : le mode Averse',
  'decor.bg.window': 'Le Rebord de fenêtre (en boutique)',
  'trick.concert': 'Tour : le Petit concert',
  'mode.echo': 'Chant en écho : le mode Chœur',
  photo: 'Le mode photo',
  'mode.hide': 'Cache-cache : le Grand cache-cache',
  'mode.pairs': 'Jeu des paires : le Grand jeu',
  birdhouse: 'Le nichoir (un grand projet, en boutique)',
  'trick.wave': 'Tour : le Salut',
  musicbox: 'La boîte à musique (en boutique)',
  display2: 'Une deuxième place pour exposer un trésor',
  'trick.finale': 'Tour : le Grand final',
  inseparable: 'Inséparables : couronne d\'or, teinte Clair de lune et titre',
},

rewards: { supply: '{item} ×{qty}' },

quests: {
  observe_species: 'Je voudrais revoir ce visiteur : {species} !',
  mg_pairs: 'Trouvons toutes les paires en {n} coups !',
  water: 'Tu arroses ma plante ?',
  cuddle: 'Un gros câlin ?',
  display: 'Montre-moi un trésor !',
  photo: 'Prends-moi en photo !',
},

weekly: {
  title: 'Défi de la semaine',
  start: 'Défi de la semaine : {theme} !',
  daysLeft: 'Encore {n} {n:jour|jours}',
  lastDay: 'Dernier jour !',
  progress: '{progress} / {target}',
  done: 'Défi réussi ! {name} a un cadeau pour toi.',
  doneBadge: 'Réussi !',
  ended: 'La semaine est finie ! Pas grave : ce défi reviendra.',
  souvenirs: 'Défis',
  notYet: 'Pas encore relevé',
  themes: {
    tits: { name: 'Semaine des mésanges', effect: 'Les mésanges viennent bien plus souvent au Verger, dans le Sous-bois et au Rebord de fenêtre.', goal: 'Observe {n} mésanges (bleue, charbonnière ou à longue queue).' },
    berries: { name: 'Semaine des baies', effect: 'Deux fois plus de graines dorées à la Pluie de baies.', goal: 'Fais {n} points en tout à la Pluie de baies.' },
    song: { name: 'Semaine du chant', effect: 'Chant en écho : +5 graines par partie.', goal: 'Siffle {n} fois avec {name}.' },
    pond: { name: 'Semaine de la mare', effect: 'Les visiteurs se bousculent à la mare.', goal: 'Observe {n} visiteurs à la mare.' },
    treasures: { name: 'Semaine des trésors', effect: 'Le nid cache bien plus souvent des trésors.', goal: 'Récupère {n} trouvailles du jour.' },
    treats: { name: 'Semaine gourmande', effect: 'Les friandises sont à moitié prix.', goal: 'Donne {n} friandises à {name}.' },
    woods: { name: 'Semaine du sous-bois', effect: 'Les visiteurs se bousculent dans le sous-bois.', goal: 'Observe {n} visiteurs dans le sous-bois.' },
    games: { name: 'Semaine des jeux', effect: 'Une partie récompensée de plus chaque jour.', goal: 'Termine {n} parties de mini-jeux.' },
    meadow: { name: 'Semaine de la prairie', effect: 'Les visiteurs se bousculent dans la prairie.', goal: 'Observe {n} visiteurs dans la prairie.' },
    garden: { name: 'Semaine du jardin', effect: 'Chaque arrosage fait pousser la plante deux fois plus vite.', goal: 'Arrose la jardinière {n} fois.' },
    cuddles: { name: 'Semaine des câlins', effect: '{name} devient {radieux|radieuse} plus facilement.', goal: 'Fais {n} caresses à {name}.' },
    meetings: { name: 'Semaine des rencontres', effect: 'Les oiseaux jamais vus viennent plus souvent. Et la nuit, la chouette rôde…', goal: 'Observe {n} visiteurs.' },
  },
},

garden: {
  title: 'Jardinière',
  empty: 'La jardinière est vide. Sème un sachet de graines !',
  sow: 'Semer',
  water: 'Arroser',
  watered: "Déjà arrosée aujourd'hui. À demain !",
  noSeeds: 'Pas de sachet de graines : il y en a en boutique.',
  replace: 'La plante actuelle sera remplacée. Semer quand même ?',
  stages: ['Semis', 'Jeune pousse', 'Bouton', 'Épanouie'],
  bloom: 'Ta plante est prête : {plant} ! Une nouvelle page dans l\'herbier.',
  attracts: 'Attire : {species}',
  herbierTitle: 'Herbier',
  herbierCount: '{n} / 4 plantes',
  herbierEmpty: 'Fais pousser une plante pour remplir cette page.',
  herbierComplete: "L'herbier est complet ! Te voilà Main verte.",
},

birdhouse: {
  step1: '{name} a apporté les planches. Le nichoir prend forme !',
  step2: 'Le toit est posé ! Encore un petit effort…',
  step3: 'Le nichoir est terminé ! Les mésanges vont adorer.',
  step: 'Étape {n} / 3',
},

feeder: {
  choose: 'Que mettre dans la mangeoire ?',
  feast: 'Festin (×{n})',
  feastFilled: 'Un festin dans la mangeoire ! Les oiseaux rares vont adorer.',
},

care: { bubbles: 'Un bain moussant ! {name} fait des bulles.' },

display: {
  button: 'Exposer près du nid',
  remove: 'Ranger',
  pickSlot: 'Quelle place ?',
  shown: 'Exposé près du nid',
},

photo: {
  button: 'Photo',
  saved: 'Photo enregistrée !',
  shared: 'Photo prête à partager !',
  error: "La photo n'a pas pu être enregistrée.",
},

concert: {
  intro: 'Pour vos 90 jours, les amis à plumes de {name} sont venus chanter !',
  replay: 'Revoir le Grand Concert',
},

intro: {
  title: 'Du nouveau !',
  text: "{name} a des surprises pour toi : un nouveau mini-jeu, des défis chaque semaine, de nouveaux oiseaux à découvrir… et bien d'autres choses encore !",
},

decorsAt: { 'bg.window': 'sur le rebord de la fenêtre' },

shop: {
  tabs: { treats: 'Provisions', colors: 'Teintes', accessories: 'Accessoires', decors: 'Décors & objets' }, // remplace
  eventOnly: 'Seulement pendant : {event}', // remplace
  discount: '−50 %',
  requiresPrevious: "D'abord l'étape précédente",
},

carnet: {
  tabs: { birds: 'Oiseaux', treasures: 'Trésors', herbier: 'Herbier', souvenirs: 'Souvenirs' }, // remplace
  backIn: 'Revient en {month}',
  visibleNow: '{n} espèces visibles en ce moment',
  milestones: {
    species15: '15 espèces ! +100 graines et un trésor.',
    species20: '20 espèces ! La teinte Opale est à toi.',
    species25: '25 espèces ! +200 graines et 2 festins.',
  },
  titles: { inseparable: 'Inséparables', ace: 'As des mini-jeux', greenthumb: 'Main verte', magpie: 'Pie collectionneuse' },
  treasureCount: '{n} / {total}', // remplace '{n} / 12'
  shelf1: 'Première étagère',
  shelf2: 'Deuxième étagère',
  shelf2Complete: 'Deuxième étagère complète ! Te voilà Pie collectionneuse.',
  souvenirs: {
    noLetters: 'Pas encore de lettre… la première arrive au niveau 11.', // remplace
    recordBerriesHard: 'Averse : {n} points',
    recordEchoHard: 'Chœur : manche {n}',
    recordHideHard: 'Grand cache-cache : {n} / 10',
    recordPairs: 'Jeu des paires : {n} coups',
    recordPairsHard: 'Grand jeu : {n} coups',
    medals: 'Médailles',
    challenges: 'Défis',
  },
},

events: {
  candlemas: { title: 'La Chandeleur', text: "C'est la Chandeleur ! {name} a fait sauter des crêpes… enfin, presque." },
  spring: { title: 'Premier jour du printemps', text: 'Le printemps est là ! Les pétales volent, et {name} a un sachet de graines pour toi.' },
},

options: { music: 'Musique', musicHint: 'Avec la boîte à musique' },
```

**Lettres** (`letters`) :

```js
letters: {
  list: [
    /* 12 textes v1.0 inchangés, puis : */
    "Ce matin, une mésange m'a demandé ton nom. Je lui ai dit que c'était un secret, mais que tu avais les doigts les plus doux du verger.",
    "J'ai essayé de compter les étoiles hier soir. Je me suis arrêté{e} à trois, parce que j'ai pensé à toi et j'ai perdu le fil.",
    "Le vent m'a décoiffé{e} toute la journée. Heureusement que tu viens me lisser les plumes du bout du doigt !",
    'Quand il pleut, je regarde les gouttes glisser sur les feuilles et je fais la course avec elles. Je gagne toujours. Enfin presque.',
    "Je t'ai gardé la plus belle graine de la journée. Bon… je l'ai mangée. Mais j'ai pensé très fort à toi en la mangeant.",
    "Merci d'être là aujourd'hui, et hier, et avant-hier. Chaque fois, c'est comme le premier jour.",
  ],
  levels: {
    11: "J'ai une surprise : j'ai rangé mes trésors préférés près du nid, pour que tu les voies chaque fois que tu passes. Tu peux choisir lequel on expose ! Moi, j'hésite entre tous.",
    12: "Il fait parfois froid dehors… alors j'ai repéré un rebord de fenêtre tout chaud, avec une tasse fumante et une vue sur le jardin. Les mésanges viennent toquer au carreau. On ira ensemble ?",
    13: "J'ai répété en cachette un petit concert rien que pour toi. Assieds-toi, ne bouge plus… voilà, tu es au premier rang. Applaudissements à la fin, s'il te plaît !",
    14: 'Tu sais quoi ? Je crois que je suis photogénique. Si tu veux, on fait des photos : je prendrai ma pose la plus élégante (ou la plus rigolote, à toi de voir).',
    15: "Je compte les jours avec toi sur le bout de mes plumes. Il y en a maintenant plus que de plumes ! Et j'ai un grand projet : construire un nichoir pour les mésanges du verger. Tu m'aides ?",
    16: "J'ai appris à te faire coucou de l'aile. Comme ça, même de loin, tu sauras que je pense à toi.",
    17: "Il y a une place libre à côté du nid… pour un deuxième trésor. Comme ça, il ne se sent pas seul. Comme moi, depuis que tu es là.",
    18: "Hier soir, la lune était si fine qu'on aurait dit une balançoire. Je me suis dit : et si on en faisait mon perchoir ? Je t'en ai gardé un petit bout.",
    19: "Pour le grand final, j'ai mis tous mes tours dans une seule danse. Si je me trompe, on dira que c'était exprès.",
    20: "Les mésanges m'ont appris un mot : « inséparables ». Ce sont des oiseaux qui ne se quittent jamais. Je crois que c'est nous. Pour fêter ça, je me suis fait une couronne d'or. Un oiseau aussi chanceux que moi, ça se couronne !",
  },
  days90:
    "Quatre-vingt-dix jours ! Tu te rappelles le premier ? J'étais un petit œuf tout froid dans l'herbe, et ta main m'a réchauffé{e}. Depuis, on a vu passer des nuages, des saisons et des chansons. Aujourd'hui, tous mes amis à plumes sont venus chanter pour toi. Ce médaillon, c'est pour qu'on se souvienne de tout ça. Merci, merci, merci.",
},
```

Noms d'objets, de teintes, d'espèces, de plantes et phrases de trésors : dans les fichiers de données (§10.2), pas dans `texts.js` (comme en v1.0).

### 10.6 Sprites

Liste complète au §6 « Nouveaux sprites v1.1 » : **53 ids + le tag d'oiseau `wave`** ; P1 : 0 (2 si sortie avant le 25/12 : `acc.head.catears`, `acc.head.xmasstar`), P2 : 22, P3 : 31. Chaque id doit avoir son peintre de placeholder avant d'être référencé (règle TECH.md : jouable à 100 % sans PNG). Seul grand format : `bg.window` (P2) ; `fg.window` est optionnel (P3).

### 10.7 Estimation de l'effort (hors pixel art)

| Domaine | Jours-dev | Détail |
|---|---|---|
| Logique et données (`src/game`, `src/data`) + tests | ≈ 12 | 20 niveaux + lettres 1 ; migration v2 1,5 ; récompenses (supply, rarity, étagères, lettres) 1 ; visiteurs (poids, accueil, festin, plantes, nichoir, `concertCast`) 1 ; Défi de la semaine 2 ; jardinière / herbier / nichoir 1,5 ; envies v1.1 0,5 ; médailles et records 0,5 ; saisie des données (teintes, objets, 12 espèces, textes) 1 ; tests 2 |
| Moteur, placeholders, audio | ≈ 10 | placeholders des 53 sprites + `wave` 6,5 ; audio (musique, ambiance `window`, 12 signatures) 1,5 ; scène du concert (4 visiteurs, script) 1 ; props, trésors exposés, particules d'intérieur, tours `combo` 0,5 ; photo 0,5 |
| UI (HTML) | ≈ 6 | Jouer (modes, records, médailles) ; Boutique (onglets, provisions, objets spéciaux, remise) ; Carnet (Herbier, 2 étagères, Exposer, médailles, défis, concert, « Revient en ») ; Envies + Défi ; panneaux Jardinière et Mangeoire ; popups (lettre de niveau, défi, médaille, floraison, « Du nouveau ! ») ; Options Musique |
| Mini-jeux | ≈ 5 | Jeu des paires 2,5 ; modes Défi des 3 jeux 2 ; branchement des médailles 0,5 |
| **Total** | **≈ 33** | Lot 1 (équilibrage) seul : ≈ 1 jour ; lots 1-2 (avec dates secrètes et 20 niveaux) : ≈ 5 jours. |
