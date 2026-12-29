import { ACHIEVEMENTS, loadSaveData, writeSaveData } from "../core/saveSystem.js";

const SAVE_KEY = "umbra_penumbra_save_v1";
const SETTINGS_KEY = "umbra_penumbra_settings_v1";

/**
 * Manages main menu navigation, sub-panels, level selection, and settings persistence.
 */
export class MenuController {
  constructor({ onNewGame, onContinue, onLaunchLevel, onSettingsChange }) {
    this.onNewGame = onNewGame;
    this.onContinue = onContinue;
    this.onLaunchLevel = onLaunchLevel;
    this.onSettingsChange = onSettingsChange;

    this.activePanel = "home";
    this.selectedLevel = 1;

    this.panels = {
      home: document.getElementById("menu-home"),
      levels: document.getElementById("menu-levels"),
      howToPlay: document.getElementById("menu-how-to-play"),
      settings: document.getElementById("menu-settings"),
      achievements: document.getElementById("menu-achievements"),
      credits: document.getElementById("menu-credits"),
    };

    this.btnNewGame = document.getElementById("btn-new-game");
    this.btnContinue = document.getElementById("btn-continue");
    this.continueMeta = document.getElementById("continue-meta");
    this.btnLevelSelect = document.getElementById("btn-level-select");
    this.btnHowToPlay = document.getElementById("btn-how-to-play");
    this.btnSettings = document.getElementById("btn-settings");
    this.btnAchievements = document.getElementById("btn-achievements");
    this.achievementsList = document.getElementById("achievements-list");
    this.statsSummary = document.getElementById("stats-summary");
    this.btnCredits = document.getElementById("btn-credits");
    this.btnLaunchLevel = document.getElementById("btn-launch-level");
    this.btnClearSave = document.getElementById("btn-clear-save");
    this.levelCards = Array.from(document.querySelectorAll(".level-card"));
    this.backButtons = Array.from(document.querySelectorAll("[data-back]"));

    this.settingSfx = document.getElementById("setting-sfx");
    this.settingMusic = document.getElementById("setting-music");
    this.settingDebug = document.getElementById("setting-debug");
    this.settingMute = document.getElementById("setting-mute");
    this.settingVolume = document.getElementById("setting-volume");

    this.settings = this.loadSettings();
    this._bindEvents();
    this.syncSettingsUI();
    this.refreshSaveState();
  }

  _bindEvents() {
    this.btnNewGame.addEventListener("click", () => {
      this.onNewGame(1);
    });

    this.btnContinue.addEventListener("click", () => {
      const save = this.loadSave();
      if (save) {
        this.onContinue(save);
      }
    });

    this.btnLevelSelect.addEventListener("click", () => this.showPanel("levels"));
    this.btnHowToPlay.addEventListener("click", () => this.showPanel("howToPlay"));
    this.btnSettings.addEventListener("click", () => this.showPanel("settings"));
    if (this.btnAchievements) {
      this.btnAchievements.addEventListener("click", () => {
        this.renderAchievements();
        this.showPanel("achievements");
      });
    }
    this.btnCredits.addEventListener("click", () => this.showPanel("credits"));

    this.backButtons.forEach((btn) => {
      btn.addEventListener("click", () => this.showPanel(btn.dataset.back || "home"));
    });

    this.levelCards.forEach((card) => {
      card.addEventListener("click", () => {
        if (card.disabled) return;
        const level = Number(card.dataset.level) || 1;
        this.selectedLevel = level;
        this.levelCards.forEach((c) => c.classList.toggle("selected", c === card));
      });
    });

    this.btnLaunchLevel.addEventListener("click", () => {
      this.onLaunchLevel(this.selectedLevel);
    });

    const handleSettingInput = () => {
      this.settings = {
        sfx: Boolean(this.settingSfx.checked),
        music: Boolean(this.settingMusic.checked),
        showDebug: Boolean(this.settingDebug.checked),
        muted: this.settingMute ? Boolean(this.settingMute.checked) : false,
        volume: this.settingVolume ? Number(this.settingVolume.value) / 100 : 0.7,
      };
      this.saveSettings(this.settings);
      if (typeof this.onSettingsChange === "function") {
        this.onSettingsChange(this.settings);
      }
    };

    this.settingSfx.addEventListener("change", handleSettingInput);
    this.settingMusic.addEventListener("change", handleSettingInput);
    this.settingDebug.addEventListener("change", handleSettingInput);
    if (this.settingMute) this.settingMute.addEventListener("change", handleSettingInput);
    if (this.settingVolume) this.settingVolume.addEventListener("input", handleSettingInput);

    this.btnClearSave.addEventListener("click", () => {
      this.clearSave();
      this.refreshSaveState();
    });
  }

  showPanel(name) {
    if (!this.panels[name]) return;
    this.activePanel = name;
    Object.entries(this.panels).forEach(([key, el]) => {
      el.classList.toggle("active", key === name);
    });
  }

  /**
   * Handles Escape while in the menu; returns true if it navigated back from a sub-panel.
   */
  handleBack() {
    if (this.activePanel !== "home") {
      this.showPanel("home");
      return true;
    }
    return false;
  }

  loadSave() {
    return loadSaveData();
  }

  saveProgress({ level, score, unlockedLevel, stats, achievements }) {
    writeSaveData({
      level,
      score: Math.floor(score),
      unlockedLevel,
      stats,
      achievements,
    });
    this.refreshSaveState();
  }

  renderAchievements() {
    if (!this.achievementsList) return;
    const data = this.loadSave() || {
      stats: { levelsCompleted: 0, bestScore: 0, totalInteractions: 0 },
      achievements: [],
    };
    const unlockedSet = new Set(data.achievements || []);

    if (this.statsSummary) {
      const s = data.stats || {};
      this.statsSummary.textContent =
        `Levels Cleared: ${s.levelsCompleted || 0}  •  Best Score: ${Math.floor(s.bestScore || 0)}  •  Interactions: ${s.totalInteractions || 0}`;
    }

    this.achievementsList.innerHTML = ACHIEVEMENTS.map((ach) => {
      const done = unlockedSet.has(ach.id);
      return `<div class="info-item" style="opacity:${done ? 1 : 0.52}; border-color:${done ? "rgba(114,245,180,0.45)" : ""}">
        <span class="info-key" style="color:${done ? "#72f5b4" : ""}">${done ? "✓" : "○"} ${ach.title}</span>
        <span class="info-desc">${ach.desc}</span>
      </div>`;
    }).join("");
  }

  clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  refreshSaveState() {
    const save = this.loadSave();
    const unlocked = save && Number.isFinite(save.unlockedLevel) ? save.unlockedLevel : 1;

    this.levelCards.forEach((card) => {
      const lvl = Number(card.dataset.level) || 1;
      card.disabled = lvl > unlocked;
    });

    if (save && Number.isFinite(save.level)) {
      this.btnContinue.disabled = false;
      this.continueMeta.textContent = `LVL ${save.level} • ${Math.floor(save.score || 0)}`;
    } else {
      this.btnContinue.disabled = true;
      this.continueMeta.textContent = "NO SAVE";
    }
  }

  loadSettings() {
    const defaults = { sfx: true, music: true, showDebug: true, muted: false, volume: 0.7 };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
      return defaults;
    }
  }

  saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }

  syncSettingsUI() {
    this.settingSfx.checked = this.settings.sfx;
    this.settingMusic.checked = this.settings.music;
    this.settingDebug.checked = this.settings.showDebug;
    if (this.settingMute) this.settingMute.checked = Boolean(this.settings.muted);
    if (this.settingVolume) this.settingVolume.value = String(Math.round((this.settings.volume ?? 0.7) * 100));
  }
}
