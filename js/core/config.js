/**
 * Centralized game configuration for UMBRA-PENUMBRA.
 */
export const CONFIG = Object.freeze({
  TITLE: "UMBRA-PENUMBRA",
  TARGET_FPS: 60,
  FIXED_DT: 1 / 60,
  MAX_DT: 0.1,

  // Logical reference world dimensions (scaled responsively to any viewport)
  WORLD: Object.freeze({
    WIDTH: 1280,
    HEIGHT: 720,
  }),

  // Player defaults
  PLAYER: Object.freeze({
    RADIUS: 18,
    SPEED: 310,
    FRICTION: 0.86,
    START_X: 640,
    START_Y: 360,
  }),

  // Eclipse visual parameters
  ECLIPSE: Object.freeze({
    UMBRA_RATIO: 0.24,      // Inner total shadow radius relative to min(width, height)
    PENUMBRA_RATIO: 0.42,   // Outer partial shadow radius relative to min(width, height)
    DRIFT_SPEED: 0.35,      // Subtle orbital drift speed
    DRIFT_AMPLITUDE: 38,    // Drift radius in logical pixels
  }),

  // Theme palette
  COLORS: Object.freeze({
    VOID: "#07090f",
    UMBRA: "#0d111a",
    PENUMBRA: "#1c263b",
    CORONA_GOLD: "#f5b942",
    CORONA_COPPER: "#d97b4a",
    SILVER: "#c9d6e8",
    GRID: "rgba(201, 214, 232, 0.05)",
    STAR: "rgba(238, 243, 250, 0.65)",
  }),
});
