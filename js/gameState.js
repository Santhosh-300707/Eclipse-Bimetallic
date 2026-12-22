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
  const VALID_SETTINGS = new Set(Object.keys(Config.DEFAULT_SETTINGS));

  function readStorage(key) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_error) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_error) {
      return false;
    }
  }

  function loadSettings() {
    const defaults = Config.DEFAULT_SETTINGS;
    const saved = readStorage(Config.STORAGE_KEYS.settings);
    if (!saved || typeof saved !== 'object') {
      return { ...defaults };
    }
    return {
      soundEnabled: typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : defaults.soundEnabled,
      musicEnabled: typeof saved.musicEnabled === 'boolean' ? saved.musicEnabled : defaults.musicEnabled,
      animationsEnabled: typeof saved.animationsEnabled === 'boolean' ? saved.animationsEnabled : defaults.animationsEnabled,
      musicVolume: Utils.isFiniteNumber(saved.musicVolume) ? Utils.clamp(saved.musicVolume, 0, 1) : defaults.musicVolume,
      soundVolume: Utils.isFiniteNumber(saved.soundVolume) ? Utils.clamp(saved.soundVolume, 0, 1) : defaults.soundVolume,
      muted: typeof saved.muted === 'boolean' ? saved.muted : defaults.muted,
      effectsQuality: ['high', 'medium', 'low'].indexOf(saved.effectsQuality) !== -1 ? saved.effectsQuality : defaults.effectsQuality,
      reducedMotion: typeof saved.reducedMotion === 'boolean' ? saved.reducedMotion : defaults.reducedMotion,
      particlesEnabled: typeof saved.particlesEnabled === 'boolean' ? saved.particlesEnabled : defaults.particlesEnabled,
      interactionHints: typeof saved.interactionHints === 'boolean' ? saved.interactionHints : defaults.interactionHints,
      showObjectives: typeof saved.showObjectives === 'boolean' ? saved.showObjectives : defaults.showObjectives,
      gameplayAssist: typeof saved.gameplayAssist === 'boolean' ? saved.gameplayAssist : defaults.gameplayAssist
    };
  }

  function loadSaveData() {
    const saved = readStorage(Config.STORAGE_KEYS.saveData);
    if (!saved || typeof saved !== 'object') {
      return null;
    }
    const levelNumber = Levels.isValidLevelNumber(saved.currentLevel) ? saved.currentLevel : 1;
    const unlockedCount = Levels.isValidLevelNumber(saved.unlockedLevels)
      ? saved.unlockedLevels
      : 1;
    const completedLevels = Array.isArray(saved.completedLevels)
      ? saved.completedLevels.filter(function (n) { return Levels.isValidLevelNumber(n); })
      : [];
    const levelStats = (saved.levelStats && typeof saved.levelStats === 'object')
      ? saved.levelStats
      : {};
    return {
      currentLevel: levelNumber,
      unlockedLevels: unlockedCount,
      completedLevels,
      levelStats,
      gameCompleted: Boolean(saved.gameCompleted),
      startedAt: typeof saved.startedAt === 'string' ? saved.startedAt : new Date().toISOString()
    };
  }

  function createInitialState() {
    const saveData = loadSaveData();
    const settings = loadSettings();

    return {
      mode: Config.MODES.BOOT,
      returnMode: Config.MODES.MAIN_MENU,
      paused: false,
      initialized: false,
      selectedLevel: saveData ? saveData.currentLevel : 1,
      totalLevels: Levels.getLevelCount(),
      sessionSource: null, // 'new' | 'continue' | null
      saveData,
      settings,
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
      }
    };
  }

  const state = createInitialState();
  const listeners = new Set();

  function getUnlockedLevelCount() {
    return state.saveData ? state.saveData.unlockedLevels : 1;
  }

  function isLevelUnlocked(levelNumber) {
    if (!Levels.isValidLevelNumber(levelNumber)) return false;
    return levelNumber <= getUnlockedLevelCount();
  }

  function hasSaveData() {
    return state.saveData !== null;
  }

  function getSnapshot() {
    return {
      mode: state.mode,
      returnMode: state.returnMode,
      paused: state.paused,
      initialized: state.initialized,
      selectedLevel: state.selectedLevel,
      totalLevels: state.totalLevels,
      sessionSource: state.sessionSource,
      hasSave: state.saveData !== null,
      saveData: state.saveData ? { ...state.saveData } : null,
      unlockedLevels: getUnlockedLevelCount(),
      settings: { ...state.settings },
      viewport: { ...state.viewport },
      metrics: { ...state.metrics }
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
    state.mode = Config.MODES.MAIN_MENU;
    notify('initialized');
  }

  function setMode(nextMode, returnMode) {
    if (!VALID_MODES.has(nextMode)) {
      return false;
    }
    if (returnMode && VALID_MODES.has(returnMode)) {
      state.returnMode = returnMode;
    }
    if (state.mode === nextMode) {
      return false;
    }
    state.mode = nextMode;
    notify('mode');
    return true;
  }

  function startNewGame() {
    const freshSave = {
      currentLevel: 1,
      unlockedLevels: 1,
      completedLevels: [],
      levelStats: {},
      gameCompleted: false,
      startedAt: new Date().toISOString()
    };
    state.saveData = freshSave;
    state.selectedLevel = 1;
    state.sessionSource = 'new';
    writeStorage(Config.STORAGE_KEYS.saveData, freshSave);
    state.mode = Config.MODES.SESSION_READY;
    notify('newGame');
    return true;
  }

  function isLevelCompleted(levelNumber) {
    if (!state.saveData || !Array.isArray(state.saveData.completedLevels)) return false;
    return state.saveData.completedLevels.includes(levelNumber);
  }

  function completeLevel(levelNumber, stats) {
    if (!Levels.isValidLevelNumber(levelNumber)) return false;
    if (!state.saveData) {
      state.saveData = {
        currentLevel: levelNumber,
        unlockedLevels: levelNumber,
        completedLevels: [],
        levelStats: {},
        gameCompleted: false,
        startedAt: new Date().toISOString()
      };
    }
    if (!Array.isArray(state.saveData.completedLevels)) {
      state.saveData.completedLevels = [];
    }
    if (!state.saveData.completedLevels.includes(levelNumber)) {
      state.saveData.completedLevels.push(levelNumber);
    }
    if (stats && typeof stats === 'object') {
      state.saveData.levelStats[String(levelNumber)] = { ...stats };
    }
    const nextLevel = Math.min(Levels.getLevelCount(), levelNumber + 1);
    state.saveData.unlockedLevels = Math.max(state.saveData.unlockedLevels || 1, nextLevel);
    state.saveData.currentLevel = nextLevel;
    if (levelNumber === Levels.getLevelCount()) {
      state.saveData.gameCompleted = true;
    }
    writeStorage(Config.STORAGE_KEYS.saveData, state.saveData);
    notify('levelCompleted');
    return true;
  }

  function continueGame() {
    if (!state.saveData) {
      return false;
    }
    state.selectedLevel = state.saveData.currentLevel;
    state.sessionSource = 'continue';
    state.mode = Config.MODES.SESSION_READY;
    notify('continueGame');
    return true;
  }

  function updateSetting(key, value) {
    if (!VALID_SETTINGS.has(key)) {
      return false;
    }
    let normalized;
    if (typeof Config.DEFAULT_SETTINGS[key] === 'number') {
      normalized = Utils.clamp(Number(value), 0, 1);
    } else if (typeof Config.DEFAULT_SETTINGS[key] === 'string') {
      normalized = String(value);
    } else {
      normalized = Boolean(value);
    }
    if (state.settings[key] === normalized) {
      return false;
    }
    state.settings[key] = normalized;
    writeStorage(Config.STORAGE_KEYS.settings, state.settings);
    notify('settings');
    return true;
  }

  function resetSettings() {
    state.settings = { ...Config.DEFAULT_SETTINGS };
    writeStorage(Config.STORAGE_KEYS.settings, state.settings);
    notify('settingsReset');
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
    const next = (((state.selectedLevel - 1 + delta) % count) + count) % count + 1;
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
    startNewGame,
    continueGame,
    completeLevel,
    isLevelCompleted,
    hasSaveData,
    isLevelUnlocked,
    updateSetting,
    resetSettings,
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
