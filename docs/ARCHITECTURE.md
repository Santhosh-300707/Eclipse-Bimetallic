# Architecture Specification — Phase 2

## Overview

**UMBRA – PENUMBRA: BIMETALLIC NETWORK** is a 2D HTML5 Canvas browser game designed around **exactly 5 playable levels**. Phase 1 established the core architecture; **Phase 2** builds the observatory-themed main menu UI, navigation panels, persistent preferences, local save awareness, and the five-level selection preview without implementing Phase 3+ gameplay.

## Module Architecture

Modules use strict-mode IIFEs attached to `window.UmbraPenumbra` for zero-dependency compatibility across both `file://` and HTTP hosting.

Load order (defined in `index.html`):

1. `js/utils.js` — pure helpers (math, validation, `deepFreeze`, DOM lookup, clamped DPR, seeded PRNG). *(Unchanged from Phase 1.)*
2. `js/config.js` — immutable constants, palette tokens, storage keys, default settings, canvas layout breakpoints, and Phase 2 state modes.
3. `js/levels.js` — validated, immutable registry of the 5 exact levels (`THE AWAKENING`, `SHADOW CHAMBER`, `SOLAR SHIFT`, `THE COMPLEX NETWORK`, `FINAL OBSERVATORY`).
4. `js/player.js` — player entity skeleton and no-op Phase 3+ update hook. *(Unchanged from Phase 1.)*
5. `js/gameState.js` — centralized pub-sub state manager with guarded `localStorage` persistence for `saveData` and `settings`.
6. `js/input.js` — keyboard, pointer, and blur/cleanup input manager. *(Unchanged from Phase 1.)*
7. `js/renderer.js` — DPR-aware HTML5 Canvas 2D observatory renderer (dome silhouette, telescope, open slit, golden volumetric sunlight beam, umbra/penumbra shading, starfield, floating dust motes, responsive readability scrim, and 5 orbital level markers).
8. `js/main.js` — application bootstrapper, `requestAnimationFrame` loop, menu navigation, dynamic 5-level card builder, settings switches, and clean teardown.

## State Modes (Phase 2)

| Mode | Purpose |
| --- | --- |
| `BOOT` | Initial state prior to module initialization. |
| `MAIN_MENU` | Editorial observatory main menu with title and 6 navigation buttons. |
| `LEVEL_SELECT` | Displays all 5 levels with locked/unlocked states and detail preview. |
| `HOW_TO_PLAY` | Concise objective, umbra/penumbra, and navigation overview. |
| `SETTINGS` | Persistent toggles for Sound Effects, Music, Animations, and Reset Settings. |
| `CREDITS` | Title, development phase info, and technology credits. |
| `SESSION_READY` | Confirms `NEW GAME` / `CONTINUE` session initialization (no fake gameplay). |

## Local Storage Keys

- `umbra_penumbra_settings_v1`: `{ soundEnabled, musicEnabled, animationsEnabled }`
- `umbra_penumbra_save_v1`: `{ currentLevel, unlockedLevels, startedAt }`

All storage reads/writes are wrapped in `try/catch` so restricted browsing contexts degrade gracefully.

## Phase Boundaries

- **Completed in Phase 1:** Directory layout, design tokens, modular architecture, DPR canvas loop, input/player/level foundations.
- **Completed in Phase 2:** Atmospheric observatory canvas background, futuristic main menu UI, all 6 working menu buttons/screens, 5-level preview with locked/unlocked states, persistent settings, responsive desktop/tablet/mobile layouts.
- **Deferred to Phase 3+:** Playable level geometry, player movement/physics, collision detection, light/shadow puzzles, audio playback assets, scoring, and progression unlocks.

