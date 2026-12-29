import { CONFIG } from "./config.js";

/**
 * Valid high-level game phases.
 */
export const GAME_MODES = Object.freeze({
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAMEOVER: "GAMEOVER",
});

/**
 * Creates a fresh initial game state object.
 */
export function createInitialState() {
  return {
    mode: GAME_MODES.MENU,
    time: 0,
    score: 0,
    zone: "PENUMBRA", // "UMBRA" | "PENUMBRA" | "CORONA"
    eclipse: {
      x: CONFIG.WORLD.WIDTH * 0.5,
      y: CONFIG.WORLD.HEIGHT * 0.5,
      umbraRadius: Math.min(CONFIG.WORLD.WIDTH, CONFIG.WORLD.HEIGHT) * CONFIG.ECLIPSE.UMBRA_RATIO,
      penumbraRadius: Math.min(CONFIG.WORLD.WIDTH, CONFIG.WORLD.HEIGHT) * CONFIG.ECLIPSE.PENUMBRA_RATIO,
    },
    player: {
      x: CONFIG.PLAYER.START_X,
      y: CONFIG.PLAYER.START_Y,
      vx: 0,
      vy: 0,
      radius: CONFIG.PLAYER.RADIUS,
      speed: CONFIG.PLAYER.SPEED,
    },
    debug: {
      fps: 0,
      showInfo: true,
    },
  };
}

/**
 * Resets run-specific state while preserving the current mode if specified.
 */
export function resetRunState(state, nextMode = GAME_MODES.PLAYING) {
  const fresh = createInitialState();
  state.mode = nextMode;
  state.time = fresh.time;
  state.score = fresh.score;
  state.zone = fresh.zone;
  state.eclipse = fresh.eclipse;
  state.player = fresh.player;
}

/**
 * Sets the game mode and invokes an optional change listener.
 */
export function setGameMode(state, mode, onModeChange) {
  if (state.mode === mode) return;
  state.mode = mode;
  if (typeof onModeChange === "function") {
    onModeChange(mode);
  }
}
