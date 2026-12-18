# Food trucks — jeu sur le seuil de rentabilité (MSDGN, dossier 5)

Jeu en équipes, une journée de festival par manche. Hébergé avec GitHub Pages, données partagées en direct avec Firebase Realtime Database (projet `foodtrucks-simulation`, chemin `games/<code>`).

- `prof.html` : écran du professeur (création ou reprise d'une partie, chronomètres, événements, résultats, classements, export CSV)
- `equipe.html` : page de l'équipe (un téléphone par équipe, saisie limitée à une fenêtre chronométrée)
- `ft-model.js` : règles et calculs (les règles du marché sont cachées aux élèves)
- `ft-core.js` : configuration Firebase et outils

## 🎄 La Hotte aux bonnes affaires (dossier `hotte/`)

Jeu individuel de Noël : chaque élève doit offrir 3 cadeaux en payant le moins possible (gain = valeur pour lui − prix payé). Prix dynamiques selon le stock et la date (5 dates de J-21 à J-1, avec une carte événement aléatoire à chaque date). Palmarès : Père Noël des bonnes affaires, Lutin économe, Chasseur de promos, Grinch.
- `hotte/prof.html` : création, calendrier, direct, palmarès et notions
- `hotte/index.html` : page élève (code + prénom)
- Données Firebase sous `hotte/<code>` (règles dans `firebase_rules.json`)

## 🛖 Le Chalet du marché de Noël (dossier `chalet/`)

Jeu par équipes (3 à 10) : 6 jours (19 → 24 décembre), chaque équipe fixe ses prix et sa prévision de ventes. Le 24 au soir, le stock restant est perdu. Classements : résultat (marge cumulée − coût du stock invendu) et prévisions.
- `chalet/prof.html` : création, ouverture des jours (chrono 2 min, boutons −30 s et +30 s), résultats, classements, palmarès
- `chalet/equipe.html` : page équipe
- `chalet/ch-model.js` : règles (cachées aux élèves)
- Données Firebase sous `chalet/<code>`

## 🎁 Quiz « Les prix de Noël » (dossier `quiz/`)

15 questions (constats ONDES, Hotte, Chalet + dossier 5 « Les politiques tarifaires »), 30 s par question, correction et notion à retenir après chaque question. Test noté : nom et prénom obligatoires, pas de classement. Export Excel (.xlsx : Résultats, Questions, Détail) depuis l'écran professeur.
- `quiz/prof.html`, `quiz/eleve.html`, `quiz/quiz-data.js` (questions modifiables), `quiz/xlsx.mini.min.js` (SheetJS, export)
- Données Firebase sous `quiz/<code>`

## 🎄 Accueil des jeux de Noël (dossier `noel/`)
Page d'accueil avec une vignette par activité (Hotte, Chalet, Quiz), les boutons « Écran professeur » et « Page élève », et un champ pour rejoindre une partie avec un code. Adresse : `/noel/`.
