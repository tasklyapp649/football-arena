# Foosball Arena (lot 1)
## Installation
1. Créez un dépôt GitHub public, déposez tous les fichiers à sa racine.
2. Settings > Pages > Deploy from a branch > main / root.
3. Ouvrez l'adresse https sur la tablette avec Chrome, puis menu ⋮ > Installer l'application.
4. Borne : activez l'épinglage d'application dans les réglages Android, sinon on sort de l'app librement.
Après une modification du code, augmentez le numéro `arena-v2` dans sw.js, puis fermez et rouvrez l'app.

## Test (à faire sur la tablette)
1. Démo, match 1c1 jusqu'à 3 : +1, −1, pause, validation. Classement : 1 victoire, diff. correcte.
2. Fermez l'app pendant un match et rouvrez : le score doit revenir.
3. Élimination à 3 joueurs : 1 exempté, puis finale, puis champion.
4. Championnat à 3 : 3 rencontres, 3 points par victoire.
5. Exportez, ajoutez un joueur, importez : le joueur disparaît.
6. Mode avion, fermez et rouvrez l'app.

## Non implémenté
Photos, filtres, poules + phases finales, tournois par équipes et personnalisés, classement des équipes, meilleurs buteurs dédié, trophées, mode organisateur verrouillé, animations avancées.
