# Technical Documentation — UMBRA – PENUMBRA: BIMETALLIC NETWORK

## 1. Application Architecture
The application uses a zero-dependency, modular IIFE pattern attached to `window.UmbraPenumbra` so it runs cleanly over both `file://` and HTTP static hosting.

### Module Load Order (`index.html`)
1. `js/utils.js` — Math, clamping, `deepFreeze`, DOM lookup, DPR clamping, seeded PRNG.
2. `js/config.js` — Immutable constants, palette tokens, modes, and default settings (`v1.0.0`).
3. `js/levels.js` — Validated 5-level registry.
4. `js/player.js` — Explorer entity, delta-time movement, collisions, and procedural Canvas animations.
5. `js/gameState.js` — Pub-sub central state manager and `localStorage` persistence.
6. `js/saveSystem.js` — Versioned full save/export/import, player statistics, and 7-achievement tracker.
7. `js/input.js` — Keyboard (WASD/Arrows/Shift/Space/Esc/P) and pointer input with diagonal normalization.
8. `js/audio.js` — Procedural Web Audio API synthesizer for level ambience and SFX.
9. `js/lighting.js` — Sinusoidal sunlight/penumbra/umbra simulation and `getLightingZone(x, y)`.
10. `js/bimetallicNetwork.js` — Differential thermal expansion model, relay states, and network validation.
11. `js/circuitLatch.js` — Latch state machine (`LOCKED` → `READY` → `ACTIVATING` → `ACTIVATED`).
12. `js/objectives.js` — Level mission objectives and completion evaluator.
13. `js/interactiveObjects.js` — 5 environmental mechanism types and proximity detection.
14. `js/advancedPuzzles.js` — Multi-stage puzzle engine with hint system and state persistence.
15. `js/effects.js` — Quality-scaled atmospheric particles and burst effects.
16. `js/environment.js` — Layered `1280 × 720` aspect-fitted observatory renderer.
17. `js/renderer.js` — DPR-aware Canvas 2D coordinator.
18. `js/main.js` — `requestAnimationFrame` loop, UI binding, and lifecycle management.

## 2. Rendering & Game Loop
- **Logical World:** `1280 × 720` uniformly aspect-fitted inside any viewport with DPR clamped to `2`.
- **Delta Time:** Clamped to `0.05s` max per frame to prevent physics/thermal jumps on tab switch.
