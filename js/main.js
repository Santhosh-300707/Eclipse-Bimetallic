import { CONFIG } from "./core/config.js";
import { createInitialState, resetRunState, setGameMode, GAME_MODES } from "./core/state.js";
import { GameLoop } from "./core/loop.js";
import { InputHandler } from "./core/input.js";
import { ResponsiveCanvas } from "./render/canvas.js";
import { Renderer } from "./render/renderer.js";
import { updatePlayer } from "./entities/player.js";

/**
 * Determines which eclipse zone the player currently occupies.
 */
function detectZone(player, eclipse) {
  const dx = player.x - eclipse.x;
  const dy = player.y - eclipse.y;
  const dist = Math.hypot(dx, dy);

  if (dist <= eclipse.umbraRadius) return "UMBRA";
  if (dist <= eclipse.penumbraRadius) return "PENUMBRA";
  return "CORONA";
}

function bootstrap() {
  const canvasEl = document.getElementById("game-canvas");
  if (!canvasEl) {
    throw new Error("Missing #game-canvas element in DOM.");
  }

  // UI elements
  const hud = document.getElementById("hud");
  const hudPhase = document.getElementById("hud-phase");
  const hudScore = document.getElementById("hud-score");
  const overlayMenu = document.getElementById("overlay-menu");
  const overlayPause = document.getElementById("overlay-pause");
  const btnStart = document.getElementById("btn-start");
  const btnPause = document.getElementById("btn-pause");
  const btnResume = document.getElementById("btn-resume");
  const btnRestart = document.getElementById("btn-restart");

  // Core modules
  const state = createInitialState();
  const responsiveCanvas = new ResponsiveCanvas(canvasEl);
  const renderer = new Renderer(responsiveCanvas);
  const input = new InputHandler(canvasEl);

  function syncUI(mode) {
    const inMenu = mode === GAME_MODES.MENU;
    const isPaused = mode === GAME_MODES.PAUSED;

    overlayMenu.classList.toggle("visible", inMenu);
    overlayPause.classList.toggle("visible", isPaused);
    hud.classList.toggle("hidden", inMenu);
    hud.setAttribute("aria-hidden", String(inMenu));
  }

  function startGame() {
    resetRunState(state, GAME_MODES.PLAYING);
    syncUI(state.mode);
  }

  function togglePause() {
    if (state.mode === GAME_MODES.PLAYING) {
      setGameMode(state, GAME_MODES.PAUSED, syncUI);
    } else if (state.mode === GAME_MODES.PAUSED) {
      setGameMode(state, GAME_MODES.PLAYING, syncUI);
    }
  }

  // Wire UI buttons
  btnStart.addEventListener("click", startGame);
  btnPause.addEventListener("click", togglePause);
  btnResume.addEventListener("click", () => setGameMode(state, GAME_MODES.PLAYING, syncUI));
  btnRestart.addEventListener("click", startGame);

  // Wire keyboard actions
  input.onAction("Escape", togglePause);
  input.onAction("KeyP", togglePause);
  input.onAction("KeyR", () => {
    if (state.mode === GAME_MODES.PLAYING || state.mode === GAME_MODES.PAUSED) {
      startGame();
    }
  });

  // Simulation update
  function update(dt) {
    state.time += dt;

    // Gentle eclipse drift so the world feels alive even on the menu screen
    state.eclipse.x =
      CONFIG.WORLD.WIDTH * 0.5 + Math.cos(state.time * CONFIG.ECLIPSE.DRIFT_SPEED) * CONFIG.ECLIPSE.DRIFT_AMPLITUDE;
    state.eclipse.y =
      CONFIG.WORLD.HEIGHT * 0.5 + Math.sin(state.time * CONFIG.ECLIPSE.DRIFT_SPEED * 0.8) * (CONFIG.ECLIPSE.DRIFT_AMPLITUDE * 0.55);

    if (state.mode !== GAME_MODES.PLAYING) return;

    const move = input.getMoveVector();
    updatePlayer(state.player, move, dt);

    state.zone = detectZone(state.player, state.eclipse);
    if (state.zone === "PENUMBRA") {
      state.score += dt * 10;
    }

    hudPhase.textContent = state.zone;
    hudScore.textContent = String(Math.floor(state.score));
  }

  // Render frame
  function render() {
    renderer.render(state);
  }

  // Attach listeners & start loop
  responsiveCanvas.attach();
  input.attach();
  syncUI(state.mode);

  const loop = new GameLoop({
    update,
    render,
    onFpsSample: (fps) => {
      state.debug.fps = fps;
    },
  });
  loop.start();
}

document.addEventListener("DOMContentLoaded", bootstrap);
