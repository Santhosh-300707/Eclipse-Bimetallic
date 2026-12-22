# Architecture Specification — Phase 3

## Overview

**UMBRA – PENUMBRA: BIMETALLIC NETWORK** is a 2D HTML5 Canvas browser game designed around **exactly 5 playable levels**.

- **Phase 1:** Core architecture, design tokens, modular IIFE namespace (`window.UmbraPenumbra`), DPR canvas loop.
- **Phase 2:** Atmospheric exterior observatory canvas, futuristic main menu UI, 6 working navigation buttons, 5-level selector, persistent settings & save awareness.
- **Phase 3:** Detailed 2D interior observatory game environment module (`js/environment.js`) configurable for all 5 levels with distinct Umbra, Penumbra, and Sunlight visual zones. *(No player movement or gameplay mechanics yet.)*

## Module Load Order

1. `js/utils.js`
2. `js/config.js`
3. `js/levels.js`
4. `js/player.js`
5. `js/gameState.js`
6. `js/input.js`
7. `js/environment.js` *(Added in Phase 3)*
8. `js/renderer.js`
9. `js/main.js`

## Environment Rendering Pipeline (`js/environment.js`)

Logical world space is **`1280 × 720`**, aspect-fitted uniformly inside any viewport with an edge-to-edge sky backdrop so zero black bars appear and no key elements are cropped.

Layered functions:

1. `drawBackground()` — Full-viewport twilight gradient sky
2. `drawCosmicScenery()` — Clipped dome sky, starfield, ringed planet, moon, distant mountain horizon
3. `drawObservatoryDome()` — Vaulted arch framing, meridian glass ribs, hanging astrolabe gantry, open zenith skylight
4. `drawBalconies()` — Sculpted left/right balconies, brass railings, arched supports, side platforms
5. `drawCentralWalkway()` — Wide main corridor deck, tile seams, glowing bimetallic conduit, lower atrium arches
6. `drawArchitecturalDetails()` — Perimeter pillars, wall panel recesses, scientific instruments, bimetallic control panels, circuit latch sockets
7. `drawLightingZones()` — Smooth cross-faded **Umbra**, **Penumbra**, and **Sunlight** beams, floor bounce pools, and deck indicator strips
8. `drawAtmosphere()` — Drifting illuminated dust motes and soft edge vignette

## Reusable Level Environment Config Schema

Each of the 5 entries in `LEVEL_ENVIRONMENTS` specifies:

- `skyTop`, `skyMid`, `skyBottom`, `nebulaColor`
- `sunIntensity`, `umbraDepth`
- `skylight`: `{ centerRatio, width, beamShift }`
- `planet`: `{ x, y, radius, ringTilt, color, rim, moonOffset }`
- `balconies`: `{ left, right }`
- `platforms`: array of `{ x, y, width, height }`
- `controlPanels`: array of `{ x, y, orientation }`
- `circuitLatches`: array of `{ x, y }`
- `instruments`: `{ left, right }` (`'armillary' | 'telescope' | 'barometer'`)
- `zones`: array of `{ type: 'umbra'|'penumbra'|'sunlight', x, width }`

## Phase Boundaries

- **Included in Phase 3:** Full layered observatory interior, reusable 5-level configs, smooth lighting cross-fade transitions, minimal `ENVIRONMENT_PREVIEW` HUD.
- **Deferred to Phase 4+:** Player movement, jumping, collision physics, interactive control panel / latch gameplay, temperature simulation, audio playback, scoring, and level completion progression.
