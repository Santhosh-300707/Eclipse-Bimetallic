# Architecture Specification — Phase 1

## Overview

**UMBRA–PENUMBRA: BIMETALLIC NETWORK** is a 2D HTML5 Canvas browser game designed around **exactly 5 playable levels**. Phase 1 establishes the project structure, design system, rendering loop, responsive viewport pipeline, central state management, input capture, and modular data schemas without implementing Phase 2+ gameplay mechanics.

## Module Architecture

Modules use strict-mode IIFEs attached to the single `window.UmbraPenumbra` namespace rather than ES modules (`type="module"`). This eliminates `file://` CORS failures when opening `index.html` locally while remaining clean, dependency-free, and compatible with static HTTP hosting (such as GitHub Pages).

Load order (defined in `index.html`):

1. `js/utils.js` — pure helpers (math, validation, `deepFreeze`, DOM lookup, DPR clamping).
2. `js/config.js` — immutable constants, design palette tokens, canvas reference dimensions, loop clamps, game modes, and Phase 2+ player defaults.
3. `js/levels.js` — validated, immutable registry of the 5 level slots (`NODE I` – `NODE V`).
4. `js/player.js` — player entity data model and lifecycle skeleton (`create`, `reset`, `setPosition`, `update`, `getSnapshot`).
5. `js/gameState.js` — central state container with subscriber notifications and transition guards.
6. `js/input.js` — keyboard, pointer, and visibility/resize input manager with listener cleanup.
7. `js/renderer.js` — DPR-aware HTML5 Canvas 2D renderer with fitted logical coordinate space (`1280 × 720`).
8. `js/main.js` — application bootstrapper, `requestAnimationFrame` loop, UI event binding, and clean teardown.

## State Modes (Phase 1)

| Mode | Purpose |
| --- | --- |
| `BOOT` | Initial state prior to module initialization. |
| `TITLE` | Displays the hero title card over the live eclipse canvas. |
| `LEVEL_SELECT` | Displays the 5-level architecture blueprint selector and highlights the active node on canvas. |
| `CANVAS_VIEW` | Minimizes center cards so the full responsive canvas can be inspected unobstructed. |

Pause state (`paused: boolean`) operates orthogonally so the render loop can be paused or resumed from any interactive mode via the UI button or `P` / `Escape`.

## Five-Level Schema

Every entry in `js/levels.js` conforms to:

```js
{
  number: 1..5,
  id: 'level-01'..'level-05',
  code: 'NODE I'..'NODE V',
  title: string,
  summary: string,
  status: 'pending', // Phase 1 scaffold; becomes playable in Phase 2+
  bounds: { width, height },
  spawn: { x, y },
  entities: [],
  mechanisms: [],
  objectives: []
}
```

## Phase Boundaries

- **Included in Phase 1:** Directory layout, design tokens, responsive UI shell, DPR canvas loop, state/input/player/level foundations, initial verification, Git commit.
- **Deferred to Phase 2+:** Player movement/physics, collision detection, bimetallic mechanics, puzzles, level objectives, scoring, audio assets, and win/loss flows.
