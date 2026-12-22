(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Config = namespace.Config;
  const Levels = namespace.Levels;
  const Utils = namespace.Utils;

  if (!Config || !Levels || !Utils) {
    throw new Error('Config, Levels, and Utils must be loaded before gameState.js');
  }

  const VALID_MODES = new Set(Object.values(Config.MODES));

  function createInitialState() {
    const levelProgress = Levels.getAllLevels().map(function (level) {
      return {
        levelNumber: level.number,
        id: level.id,
        status: level.status
      };
    });

    return {
      mode: Config.MODES.BOOT,
      paused: false,
      initialized: false,
      selectedLevel: 1,
      totalLevels: Levels.getLevelCount(),
      viewport: {
        width: 0,
        height: 0,
        dpr: 1,
        isCompact: false
      },
      metrics: {
        fps: 0,
        deltaTime: 0,
        elapsedTime: 0,
        frameCount: 0
      },
      levelProgress
    };
  }

  const state = createInitialState();
  const listeners = new Set();

  function getSnapshot() {
    return {
      mode: state.mode,
      paused: state.paused,
      initialized: state.initialized,
      selectedLevel: state.selectedLevel,
      totalLevels: state.totalLevels,
      viewport: { ...state.viewport },
      metrics: { ...state.metrics },
      levelProgress: state.levelProgress.map(function (entry) {
        return { ...entry };
      })
    };
  }

  function notify(reason) {
    const snapshot = getSnapshot();
    listeners.forEach(function (listener) {
      listener(snapshot, reason);
    });
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('GameState.subscribe expects a function listener');
    }
    listeners.add(listener);
    return function unsubscribe() {
      listeners.delete(listener);
    };
  }

  function markInitialized() {
    if (state.initialized) return;
    state.initialized = true;
    state.mode = Config.MODES.TITLE;
    notify('initialized');
  }

  function setMode(nextMode) {
    if (!VALID_MODES.has(nextMode) || state.mode === nextMode) {
      return false;
    }
    state.mode = nextMode;
    notify('mode');
    return true;
  }

  function setPaused(shouldPause) {
    const normalized = Boolean(shouldPause);
    if (state.paused === normalized) {
      return false;
    }
    state.paused = normalized;
    notify('pause');
    return true;
  }

  function togglePaused() {
    return setPaused(!state.paused);
  }

  function selectLevel(levelNumber) {
    if (!Levels.isValidLevelNumber(levelNumber) || state.selectedLevel === levelNumber) {
      return false;
    }
    state.selectedLevel = levelNumber;
    notify('selectedLevel');
    return true;
  }

  function stepSelectedLevel(delta) {
    const count = state.totalLevels;
    const next = ((state.selectedLevel - 1 + delta) % count + count) % count + 1;
    return selectLevel(next);
  }

  function updateViewport(width, height, dpr) {
    const safeWidth = Math.max(0, Math.round(width));
    const safeHeight = Math.max(0, Math.round(height));
    const safeDpr = Utils.isFiniteNumber(dpr) ? dpr : 1;
    const isCompact = safeWidth <= Config.CANVAS.compactBreakpoint;

    if (
      state.viewport.width === safeWidth &&
      state.viewport.height === safeHeight &&
      state.viewport.dpr === safeDpr
    ) {
      return false;
    }

    state.viewport.width = safeWidth;
    state.viewport.height = safeHeight;
    state.viewport.dpr = safeDpr;
    state.viewport.isCompact = isCompact;
    notify('viewport');
    return true;
  }

  /**
   * Updates live render-loop metrics without broadcasting noisy DOM updates
   * on every animation frame.
   */
  function recordFrame(deltaTime, elapsedTime) {
    state.metrics.deltaTime = deltaTime;
    state.metrics.elapsedTime = elapsedTime;
    state.metrics.frameCount += 1;
  }

  function setFps(fps) {
    const rounded = Math.max(0, Math.round(fps));
    if (state.metrics.fps === rounded) return;
    state.metrics.fps = rounded;
    notify('metrics');
  }

  function reset() {
    const fresh = createInitialState();
    Object.assign(state, fresh);
    notify('reset');
  }

  namespace.GameState = Object.freeze({
    getSnapshot,
    subscribe,
    markInitialized,
    setMode,
    setPaused,
    togglePaused,
    selectLevel,
    stepSelectedLevel,
    updateViewport,
    recordFrame,
    setFps,
    reset
  });
})(window);
