# Game Design Document — UMBRA – PENUMBRA: BIMETALLIC NETWORK

## 1. Game Concept & Genre
**UMBRA – PENUMBRA: BIMETALLIC NETWORK** is a 2D sci-fi puzzle-adventure game set inside a futuristic astronomical observatory. Players guide an observatory explorer across five interconnected chambers, manipulating light, shadow, temperature, and mechanical switches to synchronize bimetallic relays and activate circuit latches.

## 2. Core Gameplay Loop
1. **Explore:** Move across the observatory walkway (`W/A/S/D` or Arrow keys; `Shift` to run).
2. **Observe Lighting:** Track the sweeping **Sunlight**, **Penumbra**, and **Umbra** zones.
3. **Manipulate Mechanisms:** Rotate reflector mirrors, toggle light/circuit switches, and trim thermal panels (`Space` or Click).
4. **Calibrate & Lock:** Bring bimetallic relays into their target temperature and deflection alignment, then activate the circuit latches.
5. **Progress:** Complete all mandatory objectives to unlock the next chamber.

## 3. Mechanics
- **Lighting Mechanics:** A sinusoidal solar beam sweeps across the dome, creating **SUNLIGHT** (strong heating), **PENUMBRA** (moderate warming), and **UMBRA** (gradual cooling).
- **Temperature & Bimetallic Mechanics:** Differential thermal expansion bends each relay (`clamp((T - 50) * k, -32°, +32°)`). Relays must match their target temperature and alignment tolerances to connect.

## 4. Five-Level Progression
1. **LEVEL 01 – THE AWAKENING** *(Easy)* — Introductory thermal calibration and first latch activation.
2. **LEVEL 02 – SHADOW CHAMBER** *(Easy–Medium)* — Reflector mirror alignment and light receiver activation.
3. **LEVEL 03 – SOLAR SHIFT** *(Medium)* — Dynamic solar heating/cooling balance across multiple relays.
4. **LEVEL 04 – THE COMPLEX NETWORK** *(Medium–Hard)* — Dual circuit switches and full network synchronization.
5. **LEVEL 05 – FINAL OBSERVATORY** *(Hard)* — Integrated finale combining all mechanics.
