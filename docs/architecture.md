# Architecture

```text
index.html
  └── src/main.ts
        ├── src/ui/controller.ts   # DOM, clavier, tactile, overlays
        ├── src/ui/renderer.ts     # Canvas et décors par thème
        └── src/engine/
              ├── game.ts          # physique et règles pures
              ├── levels.ts        # quatre grilles originales
              ├── input.ts         # clavier et contrôles virtuels
              └── types.ts         # contrats partagés
```

Le moteur n’importe ni `document`, ni `window`, ni Canvas. Les positions et les tuiles sont exprimées en unités de grille ; le renderer les convertit en pixels. Le contrôleur utilise un pas de temps fixe de 1/60 seconde pour garder une physique déterministe.

## Flux de jeu

```text
Input → InputManager → GameController → GameEngine
                                           ↓
                                    GameState immutable
                                           ↓
                                      CanvasRenderer + HUD
```

Les niveaux sont validés à la construction du moteur : dimensions, tuiles autorisées, spawn, sortie, diamants et patrouilles. Les instantanés retournés au renderer sont clones pour éviter toute mutation accidentelle.

## Boucle de vérification

```text
Validation structurelle → tests unitaires → parcours automatisé des 4 niveaux
                         → build → tests E2E desktop/mobile → image Docker
```
