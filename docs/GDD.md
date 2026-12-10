# Wazo — Game Design Document

> Version 1.0 — proposition au PO. Contrat technique : [TECH.md](TECH.md) (canvas 180×320, 1 px d'asset = 1 px, oiseau recolorable par 4 zones, menus HTML, 100 % front, `localStorage`).
> Tous les chiffres sont des valeurs de départ, regroupés au §8 pour `src/data/`.

---

## 1. Pitch

**Un matin de vent, un œuf tombe du vieux pommier. Tu le réchauffes au creux de ta main, il éclot : c'est ton oiseau, tu lui donnes un nom.** Chaque jour, quelques minutes, tu le nourris, tu le baignes, tu le caresses du bout du doigt et tu siffles avec lui ; il te fait un peu plus confiance, apprend des tours et dépose des petits trésors dans son nid. Vous vous promenez ensemble au verger, au bord de la mare, en sous-bois ou dans la prairie, où de **vrais oiseaux sauvages** viennent vous rendre visite : tu les observes et tu les consignes dans ton carnet. Un jeu tout doux en pixel art, sans échec ni pression : juste un ami à plumes qui est content de te voir.

### Piliers

1. **Toujours content de te voir.** Rien ne se perd, rien ne meurt, personne ne part. L'absence n'est jamais punie : au pire il boude dix secondes, puis la fête des retrouvailles.
2. **Vivant au bout du doigt.** Chaque geste (toucher, frotter, glisser) déclenche une réaction animée et un petit cri. Il a une voix unique (tirée de son nom) et un plat préféré à découvrir.
3. **Le sien.** Son nom, ses couleurs zone par zone, ses accessoires, son perchoir, son décor. Il ressemble à ce qu'elle a imaginé.
4. **Les vrais oiseaux.** Les visiteurs sont de vraies espèces d'Europe, avec une anecdote exacte, qui suivent les vraies saisons : quand les hirondelles reviennent dehors, elles reviennent dans le jeu.

### Pourquoi elle reviendra chaque jour

Chaque jour, il y a **une trouvaille dans le nid** (graines, friandise ou trésor de collection) et **trois envies** nouvelles de l'oiseau. Tous les 3-4 jours, l'amitié monte d'un niveau et débloque quelque chose de visible (un tour, un mini-jeu, un décor, son propre chant). Le **carnet** se remplit lentement, avec des espèces rares et saisonnières qui donnent une raison de revenir dans des semaines. Le compteur **« Jours ensemble » ne se remet jamais à zéro** : chaque visite compte, sans culpabilité. Et le calendrier réel apporte des surprises : fêtes d'hiver, étoiles filantes d'août, et chaque mois l'« anniversaire » de l'oiseau.

---

## 2. Première session (onboarding, 5-7 min)

Tout est jouable sans lire : une main fantôme montre le geste attendu. Textes courts dans un bandeau HTML en haut.

| # | Écran | Ce qui se passe | Durée |
|---|---|---|---|
| 1 | Titre | Logo « Wazo » sur le Verger à l'aube. Bouton **Commencer**. | — |
| 2 | Prologue | Fondu sur l'herbe sous le pommier. « Cette nuit, le vent a soufflé fort sur le verger… » Un nid renversé, un petit œuf dans la mousse. « Un œuf est tombé. Il est encore tiède. » | 10 s |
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
| 0:40 | Bulle d'envie au-dessus de lui ; parchemin **Envies** (3). | Objectifs clairs |
| 1:00 | **Soins** : 2 repas (dont une friandise), un bain, une dizaine de caresses, siffler 2-3 fois. | Contact, tendresse |
| 4:00 | **Mini-jeux** : 3-4 parties d'1-1,5 min (les 4 premières rapportent plein pot). | Jeu, graines |
| 9:00 | **Balade** : changer de décor, remplir la mangeoire, observer 1-3 visiteurs. | Collection, nature |
| 11:00 | **Boutique / Style** : acheter et essayer une teinte ou un accessoire ; lire une page du carnet. | Personnalisation |
| 12:00 | Envies terminées : il bâille, bulle « Merci pour aujourd'hui ! » + aperçu de demain (« Demain : nouvelles envies… et qui sait, un visiteur rare à la mare ? »). Elle peut continuer librement. | Fin douce, envie de revenir |

Les plafonds journaliers (amitié, parties récompensées) sont **doux** : on peut continuer à jouer, les gains baissent simplement. C'est ce qui cale naturellement la session sur 10-15 min.

### 3.2 Rétention : première semaine (joueuse régulière ≈ 85 amitié/jour)

| Jour | Moment fort |
|---|---|
| 1 | Éclosion, nom, robe. Niveau 2 : Atelier de couleurs, Boutique, accessoires. Premier visiteur. |
| 2 | Niveau 3 : **première mue**, mini-jeu **Chant en écho**, la **Mare** devient achetable, la **mangeoire** apparaît. Palier « 2 jours » (30 graines). |
| 3 | Niveau 4 : premier tour, **la Danse**. Palier « 3 jours » : accessoire Petit nœud. |
| 5 | Niveau 5 : mini-jeu **Cache-cache**, le **Sous-bois** devient achetable. Palier : teinte Lavande. |
| 7 | Palier « 7 jours » : perchoir Balançoire. Environ 6-8 espèces au carnet. |

### 3.3 Premier mois

| Jour ≈ | Moment fort |
|---|---|
| 8 | Niveau 6 : tour **Révérence**, trésors rares plus fréquents. |
| 10 | Niveau 7 : **son chant à lui** (mélodie unique tirée de son nom), la **Prairie** devient achetable. Palier 10 jours. |
| 14 | Niveau 8 : tour **Pirouette**. Palier : Clochette (tinte quand il sautille). |
| 18 | Niveau 9 : **câlin** (appui long, il s'endort contre ton doigt). |
| 21 | Palier : teinte Lagon. Carnet ≈ 12 espèces ; il manque surtout les rares. |
| 23 | Niveau 10 « **Ami pour la vie** » : Médaille d'amitié, teinte Or, page certificat dans le carnet (nom + date d'éclosion). |
| 30 | Palier 30 jours : Couronne de pâquerettes + gâteau. **Premier moisiversaire.** |

Une joueuse moins assidue (≈ 55/jour) atteint le niveau 10 vers le jour 35 : rien n'est raté, tout arrive plus tard.

### 3.4 Au-delà d'un mois

- **Lettres de {Nom}** : après le niveau 10, tous les 250 points d'amitié, une petite lettre (texte tiré d'une liste) + 40 graines + 1 trésor.
- **Carnet saisonnier** : l'Hirondelle n'existe que d'avril à septembre, le Geai est plus fréquent à l'automne, le Roitelet en hiver, la Chouette ne sort que la nuit. Commencer en décembre, c'est attendre le printemps pour finir le carnet.
- **Événements datés** (§4.9) : fêtes d'hiver, Saint-Valentin, retour des hirondelles, étoiles filantes, fête des courges, anniversaire annuel de l'oiseau.
- **Jours ensemble** : un palier tous les 10 jours après 30 (50 graines + trésor), paliers spéciaux à 100 (teinte Aurore) et 365 jours.
- **Records** des mini-jeux et collection de trésors à compléter.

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
| Tours | Jouer → Tours | `dance` (niv. 4), `bow` (niv. 6), `spin` (niv. 8) | +3 entrain | 0 |
| Câlin | Appui long ≥ 2 s sur lui (niv. 9+) | Il se blottit (`pet` en boucle + `zzz`), ronronnement de trilles tant que le doigt reste | +1 entrain/s, max 10 | 0 |

**Vie autonome** (toutes les 4-8 s au repos, tirage pondéré) : `blink` 35 %, regarder de l'autre côté (miroir) 20 %, `preen` 20 %, sautiller vers un point du sol 15 % (s'il est au sol), `sing` 10 % (si Radieux). La nuit : `yawn` puis `sleep`. Quand un visiteur est là, il se tourne vers lui et pépie.

### 4.3 Amitié

Points cumulés, niveaux 1 à 10. Le bonus Radieux ×1,2 s'applique aux caresses, repas, bain, siffler, plume.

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
| **Total max** | **≈ 103** (+ ~10 Radieux) | |

| Niv. | Seuil cumulé | Jour ≈ | Débloque |
|---|---|---|---|
| 1 | 0 | 1 | Caresser, nourrir, bain, siffler, plume, mini-jeu **Pluie de baies**, Verger |
| 2 | 40 | 1 | **Atelier de couleurs** (4 zones), **Boutique**, accessoires, il vient vers ton doigt |
| 3 | 120 | 2 | **Première mue**, mini-jeu **Chant en écho**, Mare achetable, **mangeoire** |
| 4 | 240 | 3 | Tour **Danse** |
| 5 | 400 | 5 | Mini-jeu **Cache-cache**, Sous-bois achetable |
| 6 | 600 | 8 | Tour **Révérence**, trésors rares ×1,5 dans le nid |
| 7 | 850 | 10 | **Son chant** (mélodie unique), Prairie achetable |
| 8 | 1150 | 14 | Tour **Pirouette** |
| 9 | 1500 | 18 | **Câlin** |
| 10 | 1900 | 23 | « Ami pour la vie » : Médaille d'amitié, teinte Or, certificat |
| 10+ | +250 | — | Lettre de {Nom} + 40 graines + 1 trésor (répétable) |

Passage de niveau : popup HTML (cœur + niveau + ce qui est débloqué) et jingle.

### 4.4 Mini-jeux

Communs aux trois : fond = **décor courant assombri de 25 %** (aucun décor dédié), écran de résultat HTML (score, record, graines, **Rejouer** / **Retour**), bouton pause. **Partie complète** = +25 entrain, −5 satiété, +5 amitié. Les **4 premières parties complètes du jour** (tous jeux confondus) rapportent 100 % des graines, les suivantes 25 % (arrondi inférieur, min. 1) avec le message « {Nom} fatigue un peu, mais on peut jouer pour le plaisir ! ». Abandon = aucun gain, aucune perte.

#### A. Pluie de baies (niv. 1) — adresse, glisser

- **But** : attraper au bec ce qui tombe du pommier pendant **60 s**.
- **Contrôle** : glisser le doigt n'importe où ; l'oiseau (pieds à y = 290) suit le x du doigt (lissage `x += (cible − x) × min(1, 12·dt)`, vitesse max 240 px/s). Zone d'attrape : 20×12 px sur le haut du corps.
- **Objets** (apparaissent à y = −12, x aléatoire 12-168) :

| Objet | Proba | Effet |
|---|---|---|
| Framboise | 45 % | +1 |
| Myrtille | 30 % | +1 |
| Graine dorée | 5 % | +5, étincelles |
| Feuille | 10 % | rien (elle virevolte, décor) |
| Pomme de pin | 10 % | étourdi 0,8 s (`dizzy`, ne bouge plus), **aucune perte de points** |

- **Difficulté** (t en s) : vitesse de chute `45 + 55·t/60` px/s (±10 %) ; intervalle d'apparition `0,9 − 0,45·t/60` s.
- **Série** : tous les 10 fruits d'affilée, +5 bonus. Un fruit raté remet la série à 0 (rien d'autre).
- **Graines** = `min(30, floor(score / 3))`. Score typique 40-55 → 13-18 graines.

#### B. Chant en écho (niv. 3) — mémoire, sons

- **But** : répéter les mélodies de l'oiseau, de plus en plus longues.
- **Écran** : oiseau sur son perchoir en haut (pieds à y = 110). 4 fleurs 32×32 (zone de tap 40×40) en carré : centres (50,190) (130,190) (50,260) (130,260). Notes pentatoniques : rouge Do5 523 Hz, jaune Ré5 587 Hz, bleue Mi5 659 Hz, violette Sol5 784 Hz.
- **Déroulé** : manche r = séquence de r + 1 notes (on rejoue la précédente + 1 note). L'oiseau chante (`sing`), chaque fleur s'illumine 70 % de la durée de note. Puis elle tape. **Pas de limite de temps.**
- **Tempo** : durée de note `max(300, 600 − 25·(r − 1))` ms. Fin victorieuse à la manche 12.
- **Erreur** : la 1re est un **joker** (« Oups ! On la refait ensemble ? », même séquence rejouée). La 2e termine la partie gentiment : « On a chanté {n} notes ensemble ! »
- **Graines** = `min(30, floor(2,5 × manches réussies))`. Manche 6 typique → 15.

#### C. Cache-cache (niv. 5) — attention, tap

- **But** : retrouver sous quel pot de terre cuite il s'est caché, **8 manches**.
- **Écran** : pots 32×32 alignés à y = 220, espacés régulièrement. Il saute dans un pot (0,8 s), les pots se ferment et s'échangent par paires (trajectoire en arc), puis elle tape un pot.

| Manches | Pots | Échanges | Durée d'un échange |
|---|---|---|---|
| 1-3 | 3 | 3 + r | `max(220, 450 − 30·r)` ms |
| 4-6 | 4 | 3 + r | idem |
| 7-8 | 5 | 3 + r | idem |

- **Bon pot** : il jaillit (`happy`, « piou ! »). **Mauvais pot** : il y a un escargot ou une feuille dessous, et l'oiseau sort du bon pot en riant (trille). Jamais d'échec bloquant, la manche suivante démarre.
- **Graines** = 3 par pot trouvé + 6 si 8/8 (max 30). 6/8 typique → 18.

### 4.5 Économie : les graines

Une seule monnaie, les **graines** (icône `ui.seed`). Départ : 50 graines + 2 framboises.

| Source | Gain | Fréquence |
|---|---|---|
| Trouvaille du jour (50 % des cas) | 10-25 | 1/jour |
| Envie accomplie | 10 | 3/jour |
| Les 3 envies faites | 20 + 1 friandise | 1/jour |
| Mini-jeu | ≈ 12-30 | 4 parties pleines/jour |
| Visiteur : 1re observation d'une espèce | 20 | 16 fois en tout |
| Visiteur : 3e observation (tampon) | 10 | 16 fois en tout |
| Visiteur : observation suivante | 3 | max 5/jour |
| Paliers jours ensemble, carnet, lettres, retrouvailles | variable | ponctuel |

**Revenu estimé** : 120-150 graines/jour (joueuse régulière). **Catalogue permanent** ≈ 3 500 graines + consommables ≈ 30/jour : tout est acquis en 4-5 semaines, au rythme des niveaux.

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

**Plat préféré** : une des 4 friandises (tirée à l'éclosion). Entrain ×2 et amitié ×2. La première fois qu'elle donne une autre friandise : « Il aime bien… mais il rêve d'autre chose. » Une fois trouvé, il est noté dans le carnet (Souvenirs).

**Mangeoire** (offerte au niv. 3, posée dans chaque décor) : la remplir coûte **20 graines** et double la chance de visiteurs pendant **30 min** réelles (minuteur affiché sur l'icône).

**Boutique** : onglets Friandises / Teintes / Accessoires / Décors & perchoirs. Les objets verrouillés sont visibles, grisés, avec « Niveau N ». Achat = confirmation en un tap (pas d'achat accidentel : bouton « Acheter — 120 » puis « Confirmer »).

### 4.6 Personnalisation

#### Robes de départ (onboarding)

| Robe | Plumage (`body`) | Ailes/queue (`wing`) | Ventre (`belly`) | Crête/joues (`accent`) |
|---|---|---|---|---|
| Rouge-gorge | Noisette | Noisette | Abricot | Abricot |
| Mésange | Mousse | Myosotis | Bouton-d'or | Neige |
| Canari | Bouton-d'or | Bouton-d'or | Neige | Abricot |
| Rêve bleu | Myosotis | Nuit | Neige | Rose dragée |

#### Nuancier : 21 teintes (clair / moyen / sombre)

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
| Lagon | `#a8ece4` | `#40bab2` | `#227c7a` | 21 jours ensemble |
| Aurore | `#ffd0e8` | `#c890f0` | `#6070d0` | 100 jours ensemble |
| Givre | `#f2fbff` | `#bfe3f2` | `#7aaccc` | Boutique 120, fêtes d'hiver seulement |
| Or | `#fff2a8` | `#e8c040` | `#a8801c` | Amitié niv. 10 |
| Nacre | `#fffaf2` | `#f0dce4` | `#b8a2bc` | Collection de trésors complète |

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

Un objet gagné en double (ex. pâquerettes) est converti en 50 graines.

**Ancrage** : chaque frame de l'oiseau a un point « tête » et un point « cou » ; l'accessoire y est dessiné (centre bas du 16×16), miroir compris. Proposition technique : un **pixel marqueur** de couleur réservée dans chaque frame (`#00ff00` tête, `#00ffff` cou), lu une fois au chargement puis effacé. *Validé par le PM : voir TECH.md, « Pixels marqueurs d'ancrage ».*

#### Décors (180×320) et perchoirs

| Décor | id | Ambiance | Obtention |
|---|---|---|---|
| Le Verger | `bg.orchard` | Vieux pommier à gauche (nid dans la fourche), herbe haute, clôture de bois, trèfle | Départ |
| La Mare | `bg.pond` | Nénuphars, roseaux, petit ponton, reflets | Niv. 3, 250 |
| Le Sous-bois | `bg.woods` | Bouleaux et chênes, fougères, champignons, rais de lumière, souche moussue | Niv. 5, 450 |
| La Prairie | `bg.meadow` | Coquelicots, bleuets, ciel immense, colline, piquet de clôture | Niv. 7, 700 |

Composition commune : ciel 0-120, plan moyen 120-220, sol 220-320 ; zones « calmes » sous le HUD (0-20 et 292-320). Chaque décor déclare dans `src/data/decors.js` : point du perchoir, ligne de sol (y, x min, x max), nid, vasque, mangeoire, 4 points d'arrivée des visiteurs, son d'ambiance. Exemple Verger : perchoir (104,176), sol y = 276 pour x ∈ [24,156], nid (40,132), vasque (132,280), mangeoire (156,200), visiteurs (30,276) (70,170) (150,240) (120,276).

| Perchoir | id | Obtention |
|---|---|---|
| Branche de pommier | `perch.branch` | Départ |
| Bûche moussue | `perch.log` | Boutique 150, niv. 2 |
| Anneau de corde | `perch.ring` | Boutique 200, niv. 4 (balance de 1 px en pingpong) |
| Balançoire | `perch.swing` | 7 jours ensemble (balance de 1 px en pingpong) |

Le perchoir choisi est global et posé au point perchoir du décor courant.

**Noms suggérés** (bouton « Une idée ? ») : Pépin, Plume, Noisette, Grelot, Pistache, Mirabelle, Biscotte, Caramel, Zéphyr, Praline, Brindille, Pompon, Cachou, Moka, Tilleul, Filou.

### 4.7 Carnet d'oiseaux : les visiteurs sauvages

**Apparition** : dans la scène principale, toutes les **45 s**, tirage avec **25 %** de chance (50 % si mangeoire pleine) qu'un visiteur arrive (`fly`) sur un des 4 points du décor. Un seul visiteur à la fois. Il reste **25-45 s** (`idle`, `hop` entre points), puis repart. Pas de visiteur pendant un mini-jeu.

**Choix de l'espèce** : parmi les espèces éligibles (décor courant, mois, période), pondération Commun 60 / Peu commun 30 / Rare 10, ×1,5 si l'espèce n'a jamais été observée. De nuit (22-7 h), seule la Chouette peut venir (8 % par tirage, tous décors).

**Observer** : garder le doigt **1,2 s** sur le visiteur (un anneau se remplit ; il ne s'envole jamais pendant l'appui). Première observation : page du carnet + 20 graines + bandeau « Nouvelle espèce ! ». 3e observation : tampon « plume » + 10 graines. Ensuite +3 graines (max 5/jour).

**Paliers** : 5 espèces → 50 graines ; 10 espèces → Jumelles ; les 15 espèces de jour → 150 graines et titre « Ornithologue ». La Chouette est une page secrète (silhouette « ??? » jusqu'à la rencontre).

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

Pondération par décor : un même oiseau garde sa rareté partout, sauf la Sittelle (PC au Verger). Chaque décor a au moins 4 espèces : Verger 6, Mare 4, Sous-bois 7, Prairie 7.

### 4.8 Trouvailles et trésors

Une **trouvaille par jour de jeu** dans le nid (le nid brille, sprite `prop.nest:full`).

| Tirage | Proba | Contenu |
|---|---|---|
| Graines | 50 % | 10-25 (uniforme) |
| Trésor | 40 % | Commun 60 / Peu commun 30 / Rare 10 (Rare 15 dès le niv. 6) ; doublon → +10 graines |
| Friandise | 10 % | Une des 4 friandises au hasard |

**12 trésors** (`treasure.*`, 16×16) : Galet tout rond, Gland verni, Coquille d'escargot, Brindille fourchue (C) ; Bouton nacré, Bille de verre, Ruban rouge, Plume de geai, Dé à coudre (PC) ; Verre de mer poli, Trèfle à quatre feuilles, Petite clé dorée (R). Collection complète → teinte Nacre. Vitrine « Boîte à trésors » dans le carnet, avec une phrase de l'oiseau par objet (« Je l'ai trouvé près de la clôture ! »).

### 4.9 Envies du jour, calendrier, événements

#### Envies du jour

3 envies par jour de jeu, tirées par un RNG seedé par `hash(graineSauvegarde + jourDeJeu)` (recharger la page ne les change pas). 3 types distincts parmi les éligibles, au plus une envie de mini-jeu. Récompense : **10 graines + 10 amitié** chacune ; les 3 → **20 graines + 1 friandise**. Elles ne s'accumulent pas d'un jour à l'autre (pas de dette).

| id | Texte (bulle de l'oiseau) | Condition | Niv. min |
|---|---|---|---|
| `feed_any` | « J'ai un petit creux… » | 2 repas | 1 |
| `feed_treat` | « J'ai envie de {friandise} ! » | Donner cette friandise | 2 |
| `bath` | « Un bain, s'il te plaît ! » | 1 bain | 1 |
| `pet` | « Des câlins ! » | 10 caresses | 1 |
| `whistle` | « On chante ? » | Siffler 3 fois | 1 |
| `feather` | « Joue avec moi ! » | 1 partie de plume | 1 |
| `mg_play` | « On joue à {mini-jeu} ? » | 1 partie complète | selon le jeu |
| `mg_berries` | « Je parie qu'on fait {N} points ! » | Pluie de baies ≥ N, N = min(55, 25 + 3 × niv.) | 1 |
| `mg_echo` | « Chantons jusqu'à la manche {N} ! » | Chant en écho : N = min(9, 4 + floor(niv. / 2)) | 3 |
| `mg_hide` | « Trouve-moi {N} fois ! » | Cache-cache ≥ N (5, ou 6 dès le niv. 7) | 5 |
| `walk` | « Emmène-moi à {décor} ! » | Aller dans un autre décor possédé | dès 2 décors |
| `observe` | « Regarde, des visiteurs ! » | Observer 2 visiteurs | 1 |
| `wear` | « Mets-moi {accessoire} ! » | Équiper un accessoire possédé | dès 1 accessoire |
| `feeder` | « Tu remplis la mangeoire ? » | Remplir la mangeoire | 3 |
| `trick` | « Regarde ce que je sais faire ! » | Faire faire {tour} | 4 |

#### Jours ensemble (cumulés, jamais remis à zéro)

| Jours | Cadeau | | Jours | Cadeau |
|---|---|---|---|---|
| 2 | 30 graines | | 14 | Clochette |
| 3 | Petit nœud | | 21 | Teinte Lagon |
| 5 | Teinte Lavande | | 30 | Couronne de pâquerettes + gâteau |
| 7 | Balançoire | | 40, 50, 60… | 50 graines + 1 trésor |
| 10 | 80 graines + 1 trésor | | 100 / 365 | Teinte Aurore / lettre spéciale + 200 graines |

Écran Calendrier : grille du mois avec une petite plume sur chaque jour joué (aucune case « ratée » marquée).

#### Saisons (procédural, dates fixes)

| Saison | Dates | Effet visuel |
|---|---|---|
| Printemps | 20/03-20/06 | Pétales roses (1 particule / 2 s) |
| Été | 21/06-21/09 | Lucioles au crépuscule (19-23 h) |
| Automne | 22/09-20/12 | Feuilles mortes (1 / 1,5 s), voile chaud |
| Hiver | 21/12-19/03 | Flocons un jour sur deux (tirage seedé par jour), voile froid |

#### Événements datés (données dans `src/data/events.js`, cadeau réclamable une fois par an)

| id | Nom | Dates | Contenu |
|---|---|---|---|
| `winter` | Fêtes d'hiver | 15/12 → 02/01 | Guirlande lumineuse en haut du décor (`fx.garland`), flocons garantis, cadeau Couronne de houx ; en boutique : teinte Givre, Biscuit cannelle |
| `valentine` | Fête des cœurs | 12/02 → 14/02 | Cœurs flottants, cadeau Nœud cœur |
| `swallows` | Retour des hirondelles | 01/04 → 15/04 | Hirondelle garantie au 1er passage Mare ou Prairie de la période, cadeau Couronne de pâquerettes |
| `perseids` | Nuit des étoiles filantes | 10/08 → 14/08, 21-2 h | Une étoile filante toutes les 15-30 s ; la toucher = un vœu, +5 graines (max 10/nuit) |
| `pumpkins` | Fête des courges | 25/10 → 02/11 | Courge posée au sol (`prop.pumpkin`), cadeau Chapeau citrouille |
| `birthday` | Anniversaire de {Nom} | Date d'éclosion, chaque année | Gâteau, Chapeau de fête, 50 graines, bandeau « {Nom} a {n} an(s) ! » |
| `monthly` | Moisiversaire | Même jour du mois que l'éclosion (dernier jour du mois si absent) | Gâteau, bulle « Ça fait {n} mois qu'on se connaît ! » |
| `secret` | Date(s) du PO | À définir | Message personnel du PO (voir §9) |

Popup à la première ouverture pendant l'événement. Les objets d'événement restent acquis pour toujours.

### 4.10 Ambiance sonore (WebAudio synthétisé, placeholder)

- Démarrage de l'`AudioContext` au premier geste. Deux bus : **Sons** (défaut 0,7) et **Ambiance** (défaut 0,3), réglables et coupables dans Options. Vibration courte optionnelle (`navigator.vibrate(10)`, ignorée là où non supportée).
- **Voix de l'oiseau** : hauteur de base `f0 = 2200 + (hash(nom) % 800)` Hz. « Piou » = sinus glissant de `f0 × 1,3` à `f0` en 90 ms (attaque 5 ms). Pépiement = 2-4 « tsip » montants de 50 ms espacés de 90-160 ms. Joie = trille de 6 notes de 50 ms. Bouderie = un « tsip » grave (`f0 × 0,7`). **Son chant** (niv. 7) : 8 notes sur la gamme pentatonique de `f0`, rythme et ordre tirés du hash du nom, identiques pour toujours.
- **Signatures des visiteurs** (approximations, pas des enregistrements) : paramètres par espèce dans `visitors.js` (`{ wave, notes, pattern }`). Exemples : Merle = sinus flûté grave (1 200-1 800 Hz) ; Pic = rafale de bruit, 15 coups/s pendant 1 s ; Chouette = « hou » sinus 400 Hz avec vibrato + « kiwitt » montant ; Alouette = trille continue de 3 s.
- **Ambiances par décor** (boucles génératives très douces) : Verger = brise (bruit filtré passe-bas 400 Hz, LFO lent) ; Mare = brise + « plics » aléatoires (sinus 800-1 200 Hz, toutes les 1-3 s) ; Sous-bois = froissement de feuilles (bruit passe-bande 2 kHz) ; Prairie = vent + grillons en été (impulsions 4,5 kHz). Nuit : grillons partout.
- **Interface** : clic doux (sinus 600 Hz, 30 ms), achat (2 notes montantes), niveau d'amitié (arpège Do-Mi-Sol-Do), graines gagnées (petits « tic »).
- Pas de musique dans le MVP (ambiances + sons suffisent, voir roadmap).

### 4.11 État sauvegardé (pour les devs)

`version`, `seed`, `createdAt` (éclosion), `bird` {`name`, `palette` {body, wing, belly, accent}, `equip` {head, neck}, `favoriteFood`, `molted`}, `needs` {satiety, clean, fun}, `lastTick`, `friendship`, `seeds`, `foods` {id: qté}, `owned` {teintes, acc, decors, perches}, `decor`, `perch`, `carnet` {espèce: {count, firstSeen}}, `treasures` [], `days` {count, lastDayKey, played: [dayKeys]}, `daily` {dayKey, quests, questDone, caps, fullGames, nestClaimed}, `records` {berries, echo, hide}, `feederUntil`, `events` {id: annéeRéclamée}, `settings` {sfx, ambience, vibrate}.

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
| **E6 Jouer** | Panneau : Plume, Tours (liste), 3 mini-jeux (record, verrou « Niveau N ») | Lancer |
| **E7 Mini-jeu** | Canvas plein ; HUD : score à gauche, temps/manche à droite | Pause (Reprendre / Quitter) ; résultat : Rejouer / Retour |
| **E8 Balade** | Cartes de décors : vignette = recadrage 60×60 du décor (pas de mise à l'échelle), espèces déjà vues ici, prix/verrou | Y aller, Acheter |
| **E9 Style** | Panneau bas (45 % de l'écran), oiseau visible au-dessus ; onglets Couleurs (zone puis teinte) / Accessoires (tête, cou, aucun) / Perchoir | Onglets, Retirer, Fermer |
| **E10 Boutique** | Onglets Friandises / Teintes / Accessoires / Décors & perchoirs, solde | Acheter → Confirmer |
| **E11 Carnet** | Onglets Oiseaux (grille 4 colonnes, silhouettes pour les non vues) / Trésors / Souvenirs (jours ensemble, calendrier, plat préféré, records, certificat, lettres) | Page espèce : Écouter, ◀ ▶ |
| **E12 Envies** | 3 envies + barre de progression, bonus des 3 | Fermer |
| **E13 Options** | Sons, Ambiance, Vibrations ; Sauvegarde : Exporter (texte à copier), Importer (coller) ; Renommer l'oiseau ; conseil « Ajouter à l'écran d'accueil » ; Crédits ; Recommencer (double confirmation, avec rappel d'exporter) | — |
| **Popups** | Niveau d'amitié, nouvelle espèce, trouvaille, retrouvailles, palier jours ensemble, événement, mue | OK |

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

Total 68 frames (P1 : 33). Pieds au point (24,46) de la frame.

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

---

## 7. Périmètre

### MVP (à coder maintenant)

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

### Plus tard (roadmap)

1. **Mode photo** : capture du canvas à ×4 en PNG, partage via Web Share API (peu coûteux, fort effet « je montre mon oiseau »).
2. **Météo du jour** seedée (soleil, nuages, pluie/neige) influençant visiteurs et envies.
3. Décors supplémentaires : Rebord de fenêtre (cosy, intérieur), Bord de mer, Jardin d'hiver ; variantes saisonnières des décors.
4. **Jardinage** : planter des fleurs/arbustes qui attirent certaines espèces (lien carnet).
5. Nouvelles espèces (Mésange charbonnière, Rougequeue noir, Étourneau, Grive musicienne, Tourterelle turque…) et vrai bouton « Écouter » avec chants plus fidèles.
6. Il imite ton sifflement (micro + détection de hauteur), plus de tours, mini-jeu « Vol plané ».
7. Musique générative douce (boîte à musique pentatonique).
8. Un compagnon pour {Nom} (deuxième oiseau), décoration du nid.

---

## 8. Tableau de réglage (`src/data/tuning.js` sauf mention)

| Clé | Valeur | Unité / note |
|---|---|---|
| `time.dayRolloverHour` | 4 | h locale |
| `time.periods` | aube 7, jour 9, crépuscule 19, nuit 22 | h de début |
| `time.tint.dawn` / `.dusk` / `.night` | `#ffc8a0` α0,15 / `#ff9060` α0,18 / `#102040` α0,45 | voile sur la scène |
| `time.sleepIdleSec` | 60 | s sans interaction la nuit |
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
| `friendship.levels` | 0, 40, 120, 240, 400, 600, 850, 1150, 1500, 1900 | cumulés |
| `friendship.letterEvery` / `letterGift` | 250 / 40 graines + 1 trésor | après niv. 10 |
| `friendship.gain` | visite 5, caresse 1, repas 3, bain 8, siffler 2, plume 3, mini-jeu 5, envie 10 | |
| `friendship.dailyCap` | caresses 15, repas 3, bain 1, siffler 5, plume 2, mini-jeux 4 | |
| `friendship.favoriteFoodMult` | 2 | |
| `onboarding.hatchHoldSec` / `friendshipAtEnd` | 3 / 40 | |
| `start.seeds` / `start.foods` | 50 / framboises ×2 | |
| `minigame.fullRewardsPerDay` / `reducedMult` | 4 / 0,25 | |
| `minigame.reward` | entrain +25, satiété −5, amitié +5 | partie complète |
| `berries.durationSec` | 60 | |
| `berries.fallSpeed` | 45 → 100 | px/s, ±10 % |
| `berries.spawnInterval` | 0,9 → 0,45 | s |
| `berries.weights` | framboise 45, myrtille 30, dorée 5, feuille 10, pomme de pin 10 | |
| `berries.points` | fruit 1, dorée 5, série de 10 → +5 | |
| `berries.stunSec` / `followLerp` / `maxSpeed` | 0,8 / 12 / 240 | |
| `berries.seeds` | min(30, floor(score / 3)) | |
| `echo.notesHz` | 523, 587, 659, 784 | |
| `echo.noteMs` | max(300, 600 − 25 × (r − 1)) | |
| `echo.maxRounds` / `jokers` | 12 / 1 | |
| `echo.seeds` | min(30, floor(2,5 × manches)) | |
| `hide.rounds` | 8 | |
| `hide.pots` | 3 (r1-3), 4 (r4-6), 5 (r7-8) | |
| `hide.swaps` / `swapMs` | 3 + r / max(220, 450 − 30 × r) | |
| `hide.seeds` | 3 par trouvaille, +6 si 8/8 | |
| `visitor.checkSec` / `chance` / `feederChance` | 45 / 0,25 / 0,50 | |
| `visitor.staySec` | 25-45 | |
| `visitor.holdSec` | 1,2 | |
| `visitor.rarityWeights` | C 60, PC 30, R 10 | |
| `visitor.unseenMult` | 1,5 | |
| `visitor.nightChance` | 0,08 | chouette seule |
| `visitor.seeds` | 1re 20, 3e 10, suivantes 3 (max 5/jour) | |
| `carnet.milestones` | 5 → 50 graines, 10 → Jumelles, 15 → 150 graines + titre | |
| `feeder.cost` / `feeder.durationMin` | 20 / 30 | |
| `nest.weights` | graines 50, trésor 40, friandise 10 | |
| `nest.seedRange` | 10-25 | |
| `nest.treasureRarity` | C 60, PC 30, R 10 (R 15 dès niv. 6) | |
| `nest.duplicateSeeds` | 10 | |
| `quests.perDay` / `reward` / `allBonus` | 3 / 10 graines + 10 amitié / 20 graines + 1 friandise | |
| `duplicateItemSeeds` | 50 | objet gagné en double |
| `audio.sfx` / `audio.ambience` | 0,7 / 0,3 | volumes par défaut |
| `audio.voiceBaseHz` | 2200 + hash(nom) % 800 | |
| `name.maxLen` | 12 | |
| `ui.pricesConfirm` | true | double tap pour acheter |

Tables de contenu : `colors.js` (teintes §4.6, robes), `items.js` (aliments §4.5, accessoires §4.6, trésors §4.8), `decors.js` (décors, perchoirs, points de scène), `visitors.js` (§4.7 : décors, rareté, mois, période, anecdote, signature sonore), `quests.js` (§4.9), `events.js` (§4.9), `unlocks.js` (niveaux §4.3, jours ensemble §4.9), `texts.js` (tous les textes affichés, noms suggérés, lettres).

---

## 9. Questions pour le PO

> **Décisions provisoires du PM** (codées par défaut, modifiables d'une ligne dans `src/data/`) : tout le MVP est codé ; choix Il/Elle proposé au moment du nom ; Rouge-gorge en premier visiteur et robes du §4.6 ; `src/data/secrets.js` livré vide, prêt à recevoir dates et messages ; rythme et bascule à 4 h conservés.

1. **Date de sortie : est-ce un cadeau de Noël ?** Nous sommes le 10 décembre. Si oui, je recommande une **version « cadeau » le 24 décembre** limitée au cœur (onboarding, soins, amitié, Pluie de baies, Verger + Mare, 8 espèces, événement Fêtes d'hiver déjà actif), puis le reste du MVP en mises à jour : chaque ajout devient une petite surprise pour elle.
2. **A-t-elle un oiseau préféré ?** Je recommande de garder un petit passereau rond imaginaire (recolorable sur 4 zones), et d'utiliser son espèce préférée pour une **robe de départ dédiée** et pour le **premier visiteur garanti** à la place du Rouge-gorge.
3. **« Il » ou « elle » ?** Je recommande de **proposer le choix au moment du nom** (Il / Elle), avec des textes rédigés pour limiter les accords (petit coût : un gabarit `{il}` dans `texts.js`).
4. **Une ou plusieurs dates secrètes ?** (son anniversaire, votre rencontre, votre mariage). Je recommande **oui** : ce jour-là, l'oiseau apporte une lettre avec **votre message personnel** et un accessoire unique. Il me faut les dates et le texte, qui restent dans le code et que vous seul connaissez.
5. **Rythme et horaires** : déblocages étalés sur ~3-4 semaines, journée qui bascule à 4 h, oiseau somnolent mais jouable la nuit. Je recommande de **garder ce rythme** ; si elle joue surtout le soir au lit, confirmez-le pour que la nuit reste agréable (voile sombre doux, chouette en bonus).
