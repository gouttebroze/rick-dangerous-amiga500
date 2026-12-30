# Rick Dangerous · Amiga 500

1) **RTFD**
2) [cliquez ici pour jouer à Rick Dangerous](https://gouttebroze.github.io/rick-dangerous-amiga500/) 

## Présentation de ce jeu culte, où le joueur incarne un **chasseur de nazis** nommé **Rick Dangerous**

**Rick Dangerous** est un jeu vidéo développé par **Core Design** et édité par **Rainbird Software** en **1989**. 

Premier jeu original et premier succès de Core Design, Rick Dangerous est sorti sur **Amiga 500, Amstrad CPC, Atari ST, Commodore 64, DOS et ZX Spectrum**. Le jeu a acquis un statut culte et de nombreuses versions amateurs, portages, clones et remakes, (tel que cette modeste version) ont vu le jour par la suite.

- **Genre**: Jeu de Plates-Formes / "Die and retry" 
- **Nom / pseudo du hero**: Rick Dangerous 
- **Profession**: chasseur de nazis
- **Caractéristique**: jeu reconnue pour sa difficulté

C'est un jeu de plates-formes au graphisme « cartoon » dans lequel le joueur incarne Rick Dangerous, une sorte d'Indiana Jones à la recherche de la tribu perdue des Goolus en Amazonie. Mais son avion s'écrase, et c'est là que le jeu commence. L'action se passe en 1945.

Une réinterprétation de jeu de plateforme écrite en **TypeScript**, avec **Vite** et **Canvas**. Le moteur de jeu est indépendant du DOM et peut être testé isolément.

## Système de jeu

Rick Dangerous, chasseur de nazis, progresse dans des lieux divers (caverne, pyramide égyptienne, château médiéval occupé par des Nazis…) dont il doit déjouer les pièges. Les contrôles sont simples : la direction haut permet de sauter ou de grimper, bas de se baisser et diagonale-bas de ramper.

Le bouton associé à une direction permet d’utiliser l’arsenal de Rick en maintenant "contrôle" appuyé en même temps : haut pour tirer une balle, bas pour poser une bombe et gauche ou droite pour frapper avec un bâton (ce qui a pour effet de paralyser ses ennemis un bref instant).

Une caractéristique universellement reconnue par les fans du jeu est sa difficulté. En effet, les niveaux fourmillent de pièges souvent dissimulés ou pratiquement impossibles à éviter (herses s’abattant sans prévenir, pics cachés par le scrolling vertical, flèches empoisonnées jaillissant d’un seul coup…). De plus, il n'y a qu'une quantité très limitée de vies, et lorsque toutes celles-ci sont épuisées le joueur doit recommencer le niveau depuis le début. De même, la quantité de bombes et de balles dont dispose Rick diminue très vite. On récupère des munitions dans des caisses. Le personnage réapparaît donc après chaque mort normalement au dernier checkpoint.

La progression oblige non seulement à avoir de bons réflexes, mais aussi à procéder par essai/erreur jusqu’à connaître par cœur la disposition des pièges du niveau.

## Réinterprétation codée en TypeScript

Une réinterprétation de jeu de plateforme écrite en **TypeScript**, avec **Vite** et **Canvas**. Le moteur de jeu est indépendant du DOM et peut être testé isolément.

## Fonctionnalités

- Quatre régions dans l’ordre demandé : **South America**, **Egypt**, **Schwarzendumpf Castle** et **Missile Base**.
- Niveaux originaux inspirés du gameplay et des décors de 1989, avec sauts, trous, pièges, ennemis, diamants et sorties.
- Moteur pur : collisions, gravité, vies, score, pause, progression et victoire.
- Rendu Canvas pixel art dessiné par le code, sans images ou sons externes.
- Clavier, boutons tactiles, sélecteur de niveau et interface responsive.
- Tests unitaires, parcours automatisé des quatre niveaux et tests E2E Playwright desktop/mobile.
- Image Docker et déploiement continu vers GitHub Pages.

> **Référence ADF** : l’image fournie a été inspectée pour confirmer le disque Amiga et les quatre régions. Cette version n’est ni une émulation ni une copie des cartes, sprites ou du code 68000 d’origine. Voir [docs/adf-source.md](docs/adf-source.md).

## Installation et lancement

```bash
npm install
npm run dev
```

Ouvrez l’URL affichée par Vite. Pour une version de production :

```bash
npm run build
npm run preview
```

## Commandes

| Action | Clavier | Tactile |
| --- | --- | --- |
| Marcher | Flèches ou WASD | Boutons ← / → |
| Sauter | Espace, flèche haut ou W | Bouton SAUT |
| Pause / reprise | P ou Échap | Bouton Pause |
| Recommencer | R | Bouton Recommencer |

Récupère tous les diamants avant d’atteindre la sortie. Les diamants ont une légère aspiration verticale pour rester faciles à collecter pendant les sauts.

## Vérifications

| Commande | Description |
| --- | --- |
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | Analyse ESLint |
| `npm run test` | Tests unitaires Vitest, dont les parcours des quatre niveaux |
| `npm run test:e2e` | Tests Playwright desktop et mobile |
| `npm run build` | Typage et build de production |
| `npm run test:all` | Typage, lint, tests unitaires et build |

## Docker

```bash
docker build -t rick-dangerous-amiga .
docker run --rm -p 8080:80 rick-dangerous-amiga
```

La page est alors disponible sur `http://localhost:8080`.

## GitHub Actions et GitHub Pages

Le workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) exécute le typage, le lint, les tests unitaires, le build, les tests E2E, l’audit npm et la construction de l’image Docker. Sur une poussée hors pull request, il publie `dist` avec GitHub Pages.

Pour activer le déploiement :

1. Créer un dépôt GitHub nommé `rick-dangerous-amiga` et y pousser la branche `main`.
2. Dans **Settings → Pages → Build and deployment**, choisir **GitHub Actions** si ce n’est pas déjà fait.
3. Vérifier que le run Actions est en succès et ouvrir l’URL Pages indiquée par GitHub.

Aucun secret n’est nécessaire pour ce site statique.

## Documentation

- [Architecture](docs/architecture.md)
- [Source ADF et périmètre](docs/adf-source.md)
- [Étapes d’implémentation](docs/implementation.md)
