# Food trucks — jeu sur le seuil de rentabilité (MSDGN, dossier 5)

Jeu en équipes, une journée de festival par manche. Hébergé avec GitHub Pages, données partagées en direct avec Firebase Realtime Database (projet `foodtrucks-simulation`, chemin `games/<code>`).

- `prof.html` : écran du professeur (création ou reprise d'une partie, chronomètres, événements, résultats, classements, export CSV)
- `equipe.html` : page de l'équipe (un téléphone par équipe, saisie limitée à une fenêtre chronométrée)
- `ft-model.js` : règles et calculs (les règles du marché sont cachées aux élèves)
- `ft-core.js` : configuration Firebase et outils

## 🎄 La Hotte aux bonnes affaires (dossier `hotte/`)

Jeu individuel de Noël : chaque élève doit offrir 3 cadeaux en payant le moins possible (gain = valeur pour lui − prix payé). Prix dynamiques selon le stock et la date (J-23 à J-1). Palmarès : Père Noël des bonnes affaires, Lutin économe, Chasseur de promos, Grinch.
- `hotte/prof.html` : création, calendrier, direct, palmarès et notions
- `hotte/index.html` : page élève (code + prénom)
- Données Firebase sous `hotte/<code>` (règles dans `firebase_rules.json`)
