const SAVE_KEY = "umbra_penumbra_save_v1";

/**
 * Core achievements tracked across gameplay sessions.
 */
export const ACHIEVEMENTS = Object.freeze([
  Object.freeze({ id: "first_step", title: "FIRST LIGHT", desc: "Complete Level 1" }),
  Object.freeze({ id: "tuner", title: "THERMAL TUNER", desc: "Perform 5+ interactions" }),
  Object.freeze({ id: "network_master", title: "CIRCUIT SYNC", desc: "Power a full bimetallic network" }),
  Object.freeze({ id: "score_500", title: "SOLAR SCHOLAR", desc: "Reach 500 total score" }),
  Object.freeze({ id: "totality", title: "TOTALITY", desc: "Complete all 5 levels" }),
]);

function defaultData() {
  return {
    level: 1,
    score: 0,
    unlockedLevel: 1,
    stats: {
      levelsCompleted: 0,
      totalScore: 0,
      totalInteractions: 0,
      bestScore: 0,
    },
    achievements: [],
    updatedAt: Date.now(),
  };
}

/**
 * Safely loads and normalizes save data without corrupting legacy saves.
 */
export function loadSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const base = defaultData();
    return {
      ...base,
      ...parsed,
      unlockedLevel: Math.max(1, Math.min(5, Number(parsed.unlockedLevel) || Number(parsed.level) || 1)),
      stats: {
        ...base.stats,
        ...(parsed.stats && typeof parsed.stats === "object" ? parsed.stats : {}),
      },
      achievements: Array.isArray(parsed.achievements) ? [...new Set(parsed.achievements)] : [],
    };
  } catch {
    return null;
  }
}

/**
 * Merges and persists save data safely.
 */
export function writeSaveData(partial = {}) {
  const existing = loadSaveData() || defaultData();
  const next = {
    ...existing,
    ...partial,
    unlockedLevel: Math.max(
      existing.unlockedLevel,
      Math.min(5, Number(partial.unlockedLevel) || existing.unlockedLevel)
    ),
    stats: {
      ...existing.stats,
      ...(partial.stats || {}),
    },
    achievements: Array.isArray(partial.achievements)
      ? [...new Set([...existing.achievements, ...partial.achievements])]
      : existing.achievements,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private browsing errors
  }
  return next;
}

/**
 * Evaluates which achievements should be unlocked given current stats/flags.
 */
export function evaluateAchievements(data, flags = {}) {
  const unlocked = new Set(data.achievements || []);

  if (flags.levelCompleted >= 1 || data.stats.levelsCompleted >= 1) unlocked.add("first_step");
  if (data.stats.totalInteractions >= 5) unlocked.add("tuner");
  if (flags.networkComplete) unlocked.add("network_master");
  if (data.stats.totalScore >= 500 || data.stats.bestScore >= 500) unlocked.add("score_500");
  if (flags.allComplete || data.unlockedLevel >= 5 && data.stats.levelsCompleted >= 5) {
    unlocked.add("totality");
  }

  return Array.from(unlocked);
}
