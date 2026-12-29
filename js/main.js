import { CONFIG } from "./core/config.js";
import { createInitialState, resetRunState, setGameMode, GAME_MODES } from "./core/state.js";
import { GameLoop } from "./core/loop.js";
import { InputHandler } from "./core/input.js";
import { ResponsiveCanvas } from "./render/canvas.js";
import { Renderer } from "./render/renderer.js";
import { updatePlayer } from "./entities/player.js";
import { MenuController } from "./ui/menu.js";
import { createBimetallicNetwork, updateBimetallicNetwork } from "./world/bimetallic.js";
import { updatePlayerTemperature } from "./world/temperature.js";
import { createCircuitLatch, updateCircuitLatch, LATCH_STATES } from "./world/latch.js";
import { evaluateObjectives, TOTAL_LEVELS } from "./world/objectives.js";
import { createPuzzleObjects, updatePuzzleObjects } from "./world/puzzleObjects.js";
import { evaluateAdvancedPuzzle } from "./world/advancedPuzzles.js";
import { AudioManager } from "./core/audio.js";
import { EffectsManager } from "./render/effects.js";
import { loadSaveData, evaluateAchievements } from "./core/saveSystem.js";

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
  const hudLevel = document.getElementById("hud-level");
  const overlayMenu = document.getElementById("overlay-menu");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayComplete = document.getElementById("overlay-complete");
  const completeEyebrow = document.getElementById("complete-eyebrow");
  const completeTitle = document.getElementById("complete-title");
  const completeScore = document.getElementById("complete-score");
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnCompleteReplay = document.getElementById("btn-complete-replay");
  const btnCompleteMenu = document.getElementById("btn-complete-menu");
  const btnPause = document.getElementById("btn-pause");
  const btnResume = document.getElementById("btn-resume");
  const btnRestart = document.getElementById("btn-restart");
  const btnPauseSettings = document.getElementById("btn-pause-settings");
  const btnMainMenu = document.getElementById("btn-main-menu");

  // Core modules
  const state = createInitialState();
  state.level = 1;
  const responsiveCanvas = new ResponsiveCanvas(canvasEl);
  const renderer = new Renderer(responsiveCanvas);
  const input = new InputHandler(canvasEl);
  const audio = new AudioManager();
  const effects = new EffectsManager(90);
  state.effects = effects;

  function syncUI(mode) {
    const inMenu = mode === GAME_MODES.MENU;
    const isPaused = mode === GAME_MODES.PAUSED;
    const isComplete = mode === "COMPLETE";

    overlayMenu.classList.toggle("visible", inMenu);
    overlayPause.classList.toggle("visible", isPaused);
    overlayComplete.classList.toggle("visible", isComplete);
    hud.classList.toggle("hidden", inMenu);
    hud.setAttribute("aria-hidden", String(inMenu));
    hudLevel.textContent = `LVL ${state.level}`;
  }

  function startLevel(level = 1, startingScore = 0) {
    state.level = level;
    resetRunState(state, GAME_MODES.PLAYING);
    state.network = createBimetallicNetwork(level);
    state.puzzleObjects = createPuzzleObjects(level);
    state.latch = createCircuitLatch(level);
    state.score = startingScore;
    effects.triggerTransition(`LEVEL ${level}`);
    hudScore.textContent = String(Math.floor(state.score));
    hudLevel.textContent = `LVL ${state.level}`;
    menu.saveProgress({ level: state.level, score: state.score });
    syncUI(state.mode);
  }

  function returnToMenu() {
    menu.saveProgress({ level: state.level, score: state.score });
    menu.showPanel("home");
    setGameMode(state, GAME_MODES.MENU, syncUI);
  }

  function togglePause() {
    if (state.mode === GAME_MODES.PLAYING) {
      menu.saveProgress({ level: state.level, score: state.score });
      setGameMode(state, GAME_MODES.PAUSED, syncUI);
    } else if (state.mode === GAME_MODES.PAUSED) {
      setGameMode(state, GAME_MODES.PLAYING, syncUI);
    }
  }

  const menu = new MenuController({
    onNewGame: (level) => startLevel(level, 0),
    onContinue: (save) => startLevel(save.level || 1, save.score || 0),
    onLaunchLevel: (level) => startLevel(level, 0),
    onSettingsChange: (settings) => {
      state.debug.showInfo = settings.showDebug;
      audio.applySettings(settings);
    },
  });

  state.debug.showInfo = menu.settings.showDebug;
  audio.applySettings(menu.settings);

  // Wire pause overlay buttons
  btnPause.addEventListener("click", togglePause);
  btnResume.addEventListener("click", () => setGameMode(state, GAME_MODES.PLAYING, syncUI));
  btnRestart.addEventListener("click", () => startLevel(state.level, 0));
  if (btnPauseSettings) {
    btnPauseSettings.addEventListener("click", () => {
      state.settingsFromPause = true;
      menu.showPanel("settings");
      overlayMenu.classList.add("visible");
      overlayPause.classList.remove("visible");
    });
  }
  const settingsBackBtn = document.querySelector("#menu-settings [data-back]");
  if (settingsBackBtn) {
    settingsBackBtn.addEventListener("click", () => {
      if (state.settingsFromPause) {
        state.settingsFromPause = false;
        overlayMenu.classList.remove("visible");
        overlayPause.classList.add("visible");
      }
    });
  }
  btnMainMenu.addEventListener("click", returnToMenu);
  btnNextLevel.addEventListener("click", () => {
    const next = Math.min(TOTAL_LEVELS, state.level + 1);
    startLevel(next, 0);
  });
  btnCompleteReplay.addEventListener("click", () => startLevel(state.level, 0));
  btnCompleteMenu.addEventListener("click", returnToMenu);

  // Wire keyboard actions
  input.onAction("Escape", () => {
    if (state.settingsFromPause) {
      state.settingsFromPause = false;
      overlayMenu.classList.remove("visible");
      overlayPause.classList.add("visible");
      menu.showPanel("home");
    } else if (state.mode === GAME_MODES.MENU) {
      menu.handleBack();
    } else {
      togglePause();
    }
  });
  input.onAction("KeyP", togglePause);
  input.onAction("KeyR", () => {
    if (state.mode === GAME_MODES.PLAYING || state.mode === GAME_MODES.PAUSED) {
      startLevel(state.level, 0);
    }
  });

  // Simulation update
  function update(dt) {
    state.time += dt;

    state.eclipse.x =
      CONFIG.WORLD.WIDTH * 0.5 + Math.cos(state.time * CONFIG.ECLIPSE.DRIFT_SPEED) * CONFIG.ECLIPSE.DRIFT_AMPLITUDE;
    state.eclipse.y =
      CONFIG.WORLD.HEIGHT * 0.5 + Math.sin(state.time * CONFIG.ECLIPSE.DRIFT_SPEED * 0.8) * (CONFIG.ECLIPSE.DRIFT_AMPLITUDE * 0.55);

    if (state.mode !== GAME_MODES.PLAYING) return;

    const move = input.getMoveVector();
    const interactPressed = input.consumeInteract();
    if (interactPressed) {
      audio.playInteract();
      effects.emitBurst(state.player.x, state.player.y, "#f5c156", 12, 110);
      effects.emitRing(state.player.x, state.player.y, "#f5c156", 68);
      const cur = loadSaveData() || { stats: { totalInteractions: 0, levelsCompleted: 0, bestScore: 0, totalScore: 0 }, achievements: [] };
      const stats = { ...cur.stats, totalInteractions: (cur.stats.totalInteractions || 0) + 1 };
      const achievements = evaluateAchievements({ ...cur, stats }, { networkComplete: Boolean(state.network?.complete) });
      menu.saveProgress({ level: state.level, score: state.score, stats, achievements });
    }
    effects.update(dt);
    updatePlayer(state.player, move, dt, {
      running: input.isRunning(),
      interactPressed,
    });

    updatePlayerTemperature(state.player, state.eclipse, state.level, dt, state.time);
    updatePuzzleObjects(state.puzzleObjects, state.player, state.network, dt, interactPressed);
    updateBimetallicNetwork(state.network, state.player, state.eclipse, dt, interactPressed, state.time);
    updateCircuitLatch(state.latch, state.player, state.network, state.eclipse, dt, interactPressed, state.time);

    state.advancedPuzzle = evaluateAdvancedPuzzle(
      state.level,
      state.player,
      state.network,
      state.puzzleObjects,
      state.latch
    );
    state.objectives = evaluateObjectives(state.level, state.network, state.latch, state.advancedPuzzle);

    if (state.latch && state.latch.state === LATCH_STATES.ACTIVATED && !state.latch._scored) {
      state.latch._scored = true;
      state.score += 250;
      audio.playLevelComplete();
      effects.emitBurst(state.latch.x, state.latch.y, "#72f5b4", 24, 170);
      effects.emitRing(state.latch.x, state.latch.y, "#72f5b4", 120);
      const isFinalLevel = state.level >= TOTAL_LEVELS;
      const nextUnlock = Math.min(TOTAL_LEVELS, state.level + 1);
      const cur = loadSaveData() || { stats: { totalInteractions: 0, levelsCompleted: 0, bestScore: 0, totalScore: 0 }, achievements: [] };
      const stats = {
        ...cur.stats,
        levelsCompleted: (cur.stats.levelsCompleted || 0) + 1,
        bestScore: Math.max(cur.stats.bestScore || 0, Math.floor(state.score)),
        totalScore: (cur.stats.totalScore || 0) + Math.floor(state.score),
      };
      const achievements = evaluateAchievements(
        { ...cur, stats, unlockedLevel: Math.max(cur.unlockedLevel || 1, nextUnlock) },
        { levelCompleted: state.level, networkComplete: true, allComplete: isFinalLevel }
      );
      menu.saveProgress({ level: state.level, score: state.score, unlockedLevel: nextUnlock, stats, achievements });

      completeEyebrow.textContent = isFinalLevel ? "ALL 5 LEVELS COMPLETE" : `LEVEL ${state.level} COMPLETE`;
      completeTitle.textContent = isFinalLevel ? "TOTALITY ACHIEVED" : "LEVEL CLEAR";
      completeScore.textContent = `Score: ${Math.floor(state.score)}`;
      btnNextLevel.style.display = isFinalLevel ? "none" : "inline-flex";
      setGameMode(state, "COMPLETE", syncUI);
    }

    state.zone = detectZone(state.player, state.eclipse);
    if (state.zone === "PENUMBRA") {
      state.score += dt * 10;
    }
    if (state.network && state.network.complete) {
      state.score += dt * 25;
    }

    hudPhase.textContent = state.zone;
    hudScore.textContent = String(Math.floor(state.score));
  }

  function render() {
    renderer.render(state);
  }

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

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
