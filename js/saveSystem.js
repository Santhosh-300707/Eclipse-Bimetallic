(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;
  const Config = namespace.Config;

  if (!Utils || !Config) {
    throw new Error('Utils and Config must be loaded before saveSystem.js');
  }

  const SAVE_VERSION = 1;
  const STORAGE_KEY = 'umbra_penumbra_full_save_v1';

  const ACHIEVEMENT_DEFS = Utils.deepFreeze([
    { id: 'FIRST_CONNECTION', title: 'FIRST CONNECTION', desc: 'Activate the first circuit latch.' },
    { id: 'LIGHT_SEEKER', title: 'LIGHT SEEKER', desc: 'Complete a lighting-based puzzle.' },
    { id: 'THERMAL_EXPERT', title: 'THERMAL EXPERT', desc: 'Complete a thermal balance puzzle.' },
    { id: 'NETWORK_ENGINEER', title: 'NETWORK ENGINEER', desc: 'Complete the interconnected network challenge.' },
    { id: 'PUZZLE_MASTER', title: 'PUZZLE MASTER', desc: 'Complete all mandatory objectives in one level.' },
    { id: 'FIVE_STEPS_FORWARD', title: 'FIVE STEPS FORWARD', desc: 'Complete all five levels.' },
    { id: 'PERFECT_OBSERVATORY', title: 'PERFECT OBSERVATORY', desc: 'Complete all five levels without a failed activation attempt.' }
  ]);

  function createAchievement(def) {
    return {
      id: def.id,
      title: def.title,
      desc: def.desc,
      unlocked: false,
      unlockedAt: null
    };
  }

  function createDefaultStats() {
    return {
      totalPlaytimeSeconds: 0,
      levelsCompleted: 0,
      objectivesCompleted: 0,
      latchesActivated: 0,
      puzzlesCompleted: 0,
      failedAttempts: 0,
      totalAttempts: 0,
      hintsUsed: 0,
      completedSessions: 0
    };
  }

  function createSaveData(overrides) {
    const base = {
      version: SAVE_VERSION,
      savedAt: new Date().toISOString(),
      currentLevel: 1,
      unlockedLevels: 1,
      completedLevels: [],
      completedObjectives: [],
      activatedLatches: [],
      puzzleProgress: {},
      objectStates: {},
      stats: createDefaultStats(),
      achievements: ACHIEVEMENT_DEFS.map(createAchievement),
      settings: { ...Config.DEFAULT_SETTINGS }
    };
    return Object.assign(base, overrides || {});
  }

  function validateSaveData(data) {
    if (!data || typeof data !== 'object') return false;
    if (data.version !== SAVE_VERSION) return false;
    if (!Utils.isFiniteNumber(data.currentLevel) || data.currentLevel < 1) {
      return false;
    }
    if (!Utils.isFiniteNumber(data.unlockedLevels) || data.unlockedLevels < 1) {
      return false;
    }
    if (!Array.isArray(data.completedLevels)) return false;
    if (!data.stats || typeof data.stats !== 'object') return false;
    return true;
  }

  function sanitizeSaveData(data) {
    if (!data || typeof data !== 'object') return null;
    data.currentLevel = Utils.clamp(Math.round(data.currentLevel), 1, Config.TOTAL_LEVELS);
    data.unlockedLevels = Utils.clamp(Math.round(data.unlockedLevels), 1, Config.TOTAL_LEVELS);
    data.completedLevels = data.completedLevels.filter(function (n) {
      return Number.isInteger(n) && n >= 1 && n <= Config.TOTAL_LEVELS;
    });
    return data;
  }

  function loadGame() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!validateSaveData(parsed)) return null;
      return sanitizeSaveData(parsed);
    } catch (_err) {
      return null;
    }
  }

  function saveGame(data) {
    try {
      const payload = createSaveData(data);
      payload.savedAt = new Date().toISOString();
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return { ok: true, savedAt: payload.savedAt };
    } catch (_err) {
      return { ok: false, savedAt: null };
    }
  }

  function restoreGameState(data, gameStateModule) {
    if (!validateSaveData(data) || !gameStateModule) return false;
    if (data.settings && typeof data.settings === 'object') {
      Object.keys(Config.DEFAULT_SETTINGS).forEach(function (k) {
        if (k in data.settings) {
          gameStateModule.updateSetting(k, data.settings[k]);
        }
      });
    }
    const targetLevel = Math.min(data.currentLevel, data.unlockedLevels);
    gameStateModule.selectLevel(targetLevel);
    return true;
  }

  function deleteSaveData() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function exportSaveData() {
    const data = loadGame() || createSaveData();
    return JSON.stringify(data, null, 2);
  }

  function importSaveData(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (!validateSaveData(parsed)) {
        return { ok: false, reason: 'Invalid or incompatible save format.' };
      }
      const res = saveGame(parsed);
      return res.ok ? { ok: true, data: parsed } : { ok: false, reason: 'Storage write failed.' };
    } catch (_err) {
      return { ok: false, reason: 'Malformed JSON save file.' };
    }
  }

  function getLastSaveTime() {
    const data = loadGame();
    return data && data.savedAt ? data.savedAt : null;
  }

  function unlockAchievement(saveData, id) {
    if (!saveData || !Array.isArray(saveData.achievements)) return null;
    const ach = saveData.achievements.find(function (a) { return a.id === id; });
    if (!ach || ach.unlocked) return null;
    ach.unlocked = true;
    ach.unlockedAt = new Date().toISOString();
    return ach;
  }

  function checkAchievementConditions(saveData) {
    if (!saveData) return [];
    const newlyUnlocked = [];
    const stats = saveData.stats || createDefaultStats();
    const completed = Array.isArray(saveData.completedLevels) ? saveData.completedLevels : [];

    function tryUnlock(id, cond) {
      if (cond) {
        const res = unlockAchievement(saveData, id);
        if (res) newlyUnlocked.push(res);
      }
    }

    tryUnlock('FIRST_CONNECTION', stats.latchesActivated >= 1);
    tryUnlock('LIGHT_SEEKER', completed.indexOf(2) !== -1 || stats.puzzlesCompleted >= 2);
    tryUnlock('THERMAL_EXPERT', completed.indexOf(1) !== -1 || completed.indexOf(3) !== -1);
    tryUnlock('NETWORK_ENGINEER', completed.indexOf(3) !== -1);
    tryUnlock('PUZZLE_MASTER', completed.length >= 1);
    tryUnlock('FIVE_STEPS_FORWARD', completed.length >= Config.TOTAL_LEVELS);
    tryUnlock('PERFECT_OBSERVATORY', completed.length >= Config.TOTAL_LEVELS && stats.failedAttempts === 0);

    return newlyUnlocked;
  }

  function updateAchievementProgress(saveData) {
    return checkAchievementConditions(saveData);
  }

  function getUnlockedAchievements(saveData) {
    if (!saveData || !Array.isArray(saveData.achievements)) return [];
    return saveData.achievements.filter(function (a) { return a.unlocked; });
  }

  function saveAchievements(saveData) {
    return saveGame(saveData);
  }

  namespace.SaveSystem = Object.freeze({
    SAVE_VERSION,
    STORAGE_KEY,
    ACHIEVEMENT_DEFS,
    createSaveData,
    validateSaveData,
    saveGame,
    loadGame,
    restoreGameState,
    deleteSaveData,
    exportSaveData,
    importSaveData,
    getLastSaveTime,
    createAchievement,
    checkAchievementConditions,
    unlockAchievement,
    updateAchievementProgress,
    getUnlockedAchievements,
    saveAchievements
  });
})(window);
