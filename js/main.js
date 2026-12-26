(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;
  const Config = namespace.Config;
  const Levels = namespace.Levels;
  const Environment = namespace.Environment;
  const Lighting = namespace.Lighting;
  const BimetallicNetwork = namespace.BimetallicNetwork;
  const CircuitLatch = namespace.CircuitLatch;
  const Objectives = namespace.Objectives;
  const InteractiveObjects = namespace.InteractiveObjects;
  const AdvancedPuzzles = namespace.AdvancedPuzzles;
  const Player = namespace.Player;
  const GameState = namespace.GameState;
  const SaveSystem = namespace.SaveSystem;
  const Input = namespace.Input;
  const AudioMgr = namespace.Audio;
  const Renderer = namespace.Renderer;

  if (!Utils || !Config || !Levels || !Player || !GameState || !Input || !Renderer) {
    throw new Error('All core UmbraPenumbra modules must be loaded before main.js');
  }

  const dom = {};
  let playerInstance = null;
  let rafId = null;
  let resizeRafId = null;
  let toastTimeoutId = null;
  let achTimeoutId = null;
  let lastTimestamp = 0;
  let elapsedRenderTime = 0;
  let unsubscribeState = null;
  let activeNetwork = null;
  let selectedComponentId = null;
  let selectedObjectId = null;
  let puzzlePanelOpen = false;
  let levelElapsedSeconds = 0;
  let levelCompletionShown = false;
  let fullSaveData = null;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function createSvgIcon(unlocked) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.7');
    svg.setAttribute('aria-hidden', 'true');

    if (unlocked) {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', '10');
      circle.setAttribute('cy', '10');
      circle.setAttribute('r', '5.2');
      svg.appendChild(circle);

      const core = document.createElementNS(SVG_NS, 'circle');
      core.setAttribute('cx', '10');
      core.setAttribute('cy', '10');
      core.setAttribute('r', '1.8');
      core.setAttribute('fill', 'currentColor');
      core.setAttribute('stroke', 'none');
      svg.appendChild(core);
    } else {
      const body = document.createElementNS(SVG_NS, 'rect');
      body.setAttribute('x', '5');
      body.setAttribute('y', '9');
      body.setAttribute('width', '10');
      body.setAttribute('height', '7.5');
      body.setAttribute('rx', '1.6');
      svg.appendChild(body);

      const shackle = document.createElementNS(SVG_NS, 'path');
      shackle.setAttribute('d', 'M7.2 9V6.8a2.8 2.8 0 0 1 5.6 0V9');
      svg.appendChild(shackle);
    }

    return svg;
  }

  function cacheElements() {
    dom.app = Utils.getElement('app');
    dom.canvas = Utils.getElement(Config.CANVAS.elementId);
    dom.statusLabel = Utils.getElement('status-label');
    dom.btnBrandHome = Utils.getElement('btn-brand-home');
    dom.btnPauseToggle = Utils.getElement('btn-pause-toggle');
    dom.pauseBtnText = Utils.getElement('pause-btn-text');

    // Menu buttons
    dom.btnNewGame = Utils.getElement('btn-new-game');
    dom.newGameConfirmBox = Utils.getElement('newgame-confirm-box');
    dom.btnConfirmNewGame = Utils.getElement('btn-confirm-newgame');
    dom.btnCancelNewGame = Utils.getElement('btn-cancel-newgame');
    dom.btnContinue = Utils.getElement('btn-continue');
    dom.continueMeta = Utils.getElement('continue-meta');
    dom.btnLevelSelect = Utils.getElement('btn-level-select');
    dom.btnHowToPlay = Utils.getElement('btn-how-to-play');
    dom.btnSettings = Utils.getElement('btn-settings');
    dom.btnCredits = Utils.getElement('btn-credits');
    dom.btnStats = Utils.getElement('btn-stats');

    // Panels
    dom.mainMenuPanel = Utils.getElement('main-menu-panel');
    dom.levelsPanel = Utils.getElement('levels-panel');
    dom.howToPlayPanel = Utils.getElement('how-to-play-panel');
    dom.settingsPanel = Utils.getElement('settings-panel');
    dom.creditsPanel = Utils.getElement('credits-panel');
    dom.statsPanel = Utils.getElement('stats-panel');
    dom.sessionPanel = Utils.getElement('session-panel');

    // Level select elements
    dom.levelsGrid = Utils.getElement('levels-grid');
    dom.detailCode = Utils.getElement('detail-code');
    dom.detailBadge = Utils.getElement('detail-badge');
    dom.detailTitle = Utils.getElement('detail-title');
    dom.detailSummary = Utils.getElement('detail-summary');
    dom.detailHint = Utils.getElement('detail-hint');

    // Settings elements
    dom.toggleSound = Utils.getElement('toggle-sound');
    dom.toggleMusic = Utils.getElement('toggle-music');
    dom.toggleAnimations = Utils.getElement('toggle-animations');
    dom.sliderMusicVol = Utils.getElement('slider-music-vol');
    dom.musicVolValue = Utils.getElement('music-vol-value');
    dom.sliderSoundVol = Utils.getElement('slider-sound-vol');
    dom.soundVolValue = Utils.getElement('sound-vol-value');
    dom.toggleMute = Utils.getElement('toggle-mute');
    dom.btnVfxHigh = Utils.getElement('btn-vfx-high');
    dom.btnVfxMedium = Utils.getElement('btn-vfx-medium');
    dom.btnVfxLow = Utils.getElement('btn-vfx-low');
    dom.toggleReducedMotion = Utils.getElement('toggle-reduced-motion');
    dom.toggleParticles = Utils.getElement('toggle-particles');
    dom.toggleHints = Utils.getElement('toggle-hints');
    dom.toggleShowObj = Utils.getElement('toggle-show-obj');
    dom.toggleAssist = Utils.getElement('toggle-assist');
    dom.btnResetSettings = Utils.getElement('btn-reset-settings');

    // Phase 15 Pause Menu elements
    dom.pauseMenuModal = Utils.getElement('pause-menu-modal');
    dom.pauseLevelLabel = Utils.getElement('pause-level-label');
    dom.btnPauseResume = Utils.getElement('btn-pause-resume');
    dom.btnPauseRestart = Utils.getElement('btn-pause-restart');
    dom.restartConfirmBox = Utils.getElement('restart-confirm-box');
    dom.btnConfirmRestart = Utils.getElement('btn-confirm-restart');
    dom.btnCancelRestart = Utils.getElement('btn-cancel-restart');
    dom.btnPauseSettings = Utils.getElement('btn-pause-settings');
    dom.btnPauseHowto = Utils.getElement('btn-pause-howto');
    dom.btnPauseMainmenu = Utils.getElement('btn-pause-mainmenu');

    // Phase 16 Statistics, Achievements & Save Management elements
    dom.saveStatusPill = Utils.getElement('save-status-pill');
    dom.achToast = Utils.getElement('achievement-toast');
    dom.achToastTitle = Utils.getElement('ach-toast-title');
    dom.achToastDesc = Utils.getElement('ach-toast-desc');
    dom.recPlaytime = Utils.getElement('rec-playtime');
    dom.recLevels = Utils.getElement('rec-levels');
    dom.recObjectives = Utils.getElement('rec-objectives');
    dom.recLatches = Utils.getElement('rec-latches');
    dom.recPuzzles = Utils.getElement('rec-puzzles');
    dom.recAchievements = Utils.getElement('rec-achievements');
    dom.achievementsList = Utils.getElement('achievements-list');
    dom.saveLastTime = Utils.getElement('save-last-time');
    dom.saveCompletionPct = Utils.getElement('save-completion-pct');
    dom.btnExportSave = Utils.getElement('btn-export-save');
    dom.btnImportSave = Utils.getElement('btn-import-save');
    dom.inputImportSave = Utils.getElement('input-import-save');
    dom.btnDeleteSave = Utils.getElement('btn-delete-save');

    // Phase 18 Loading Overlay
    dom.loadingOverlay = Utils.getElement('loading-overlay');
    dom.loadingLevelTitle = Utils.getElement('loading-level-title');
    dom.loadingProgressFill = Utils.getElement('loading-progress-fill');
    dom.loadingMessage = Utils.getElement('loading-message');
    dom.settingsFeedback = Utils.getElement('settings-feedback');

    // Session panel elements
    dom.sessionEyebrow = Utils.getElement('session-eyebrow');
    dom.sessionHeading = Utils.getElement('session-heading');
    dom.sessionLevelTitle = Utils.getElement('session-level-title');
    dom.sessionCopy = Utils.getElement('session-copy');
    dom.sessionUnlockedCount = Utils.getElement('session-unlocked-count');
    dom.btnSessionLevels = Utils.getElement('btn-session-levels');
    dom.btnEnterObservatory = Utils.getElement('btn-enter-observatory');
    dom.btnPreviewChamber = Utils.getElement('btn-preview-chamber');

    // Environment preview HUD elements
    dom.envHud = Utils.getElement('environment-hud');
    dom.btnEnvBack = Utils.getElement('btn-env-back');
    dom.envLevelCode = Utils.getElement('env-level-code');
    dom.envLevelName = Utils.getElement('env-level-name');
    dom.envLevelSubtitle = Utils.getElement('env-level-subtitle');
    dom.envSwitcher = Utils.getElement('env-switcher');

    // Phase 6 Component Control Panel elements
    dom.compPanel = Utils.getElement('component-panel');
    dom.btnCloseComp = Utils.getElement('btn-close-comp');
    dom.compNetworkStatus = Utils.getElement('comp-network-status');
    dom.compName = Utils.getElement('comp-name');
    dom.compTempValue = Utils.getElement('comp-temp-value');
    dom.compTargetValue = Utils.getElement('comp-target-value');
    dom.compThermalState = Utils.getElement('comp-thermal-state');
    dom.compLightZone = Utils.getElement('comp-light-zone');
    dom.compGaugeText = Utils.getElement('comp-gauge-text');
    dom.compGaugeFill = Utils.getElement('comp-gauge-fill');
    dom.compGaugeTarget = Utils.getElement('comp-gauge-target');
    dom.compStatusBadge = Utils.getElement('comp-status-badge');
    dom.compConnBadge = Utils.getElement('comp-conn-badge');
    dom.compTempSlider = Utils.getElement('comp-temp-slider');
    dom.btnTempDec = Utils.getElement('btn-temp-dec');
    dom.btnTempInc = Utils.getElement('btn-temp-inc');
    dom.compAlignText = Utils.getElement('comp-align-text');
    dom.compAlignTarget = Utils.getElement('comp-align-target');
    dom.compAlignMarker = Utils.getElement('comp-align-marker');
    dom.compFeedback = Utils.getElement('comp-feedback');
    dom.latchStatusBadge = Utils.getElement('latch-status-badge');
    dom.latchReqText = Utils.getElement('latch-req-text');
    dom.btnActivateLatch = Utils.getElement('btn-activate-latch');

    // Phase 10 Objective Panel & Level Completion Modal
    dom.objPanel = Utils.getElement('objective-panel');
    dom.objMissionTitle = Utils.getElement('obj-mission-title');
    dom.objProgressText = Utils.getElement('obj-progress-text');
    dom.objProgressFill = Utils.getElement('obj-progress-fill');
    dom.objList = Utils.getElement('obj-list');
    dom.btnToggleObjectives = Utils.getElement('btn-toggle-objectives');
    dom.completeModal = Utils.getElement('level-complete-modal');
    dom.completeEyebrow = Utils.getElement('complete-eyebrow');
    dom.completeTitle = Utils.getElement('complete-title');
    dom.completeLevelName = Utils.getElement('complete-level-name');
    dom.statObjectives = Utils.getElement('stat-objectives');
    dom.statLatches = Utils.getElement('stat-latches');
    dom.statTime = Utils.getElement('stat-time');
    dom.statPercent = Utils.getElement('stat-percent');
    dom.btnNextLevel = Utils.getElement('btn-next-level');
    dom.btnCompleteMenu = Utils.getElement('btn-complete-menu');

    // Phase 11 Interactive Object Panel elements
    dom.objCtrlPanel = Utils.getElement('object-panel');
    dom.btnCloseObj = Utils.getElement('btn-close-obj');
    dom.objPanelType = Utils.getElement('obj-panel-type');
    dom.objPanelName = Utils.getElement('obj-panel-name');
    dom.objPanelDesc = Utils.getElement('obj-panel-desc');
    dom.objPanelState = Utils.getElement('obj-panel-state');
    dom.objPanelInfo = Utils.getElement('obj-panel-info');
    dom.objPanelActions = Utils.getElement('obj-panel-actions');
    dom.objPanelFeedback = Utils.getElement('obj-panel-feedback');

    // Phase 12 Advanced Puzzle Panel elements
    dom.btnOpenPuzzle = Utils.getElement('btn-open-puzzle');
    dom.puzzlePanel = Utils.getElement('puzzle-panel');
    dom.btnClosePuzzle = Utils.getElement('btn-close-puzzle');
    dom.puzDifficulty = Utils.getElement('puz-difficulty');
    dom.puzTitle = Utils.getElement('puz-title');
    dom.puzDesc = Utils.getElement('puz-desc');
    dom.puzStageLabel = Utils.getElement('puz-stage-label');
    dom.puzStatusBadge = Utils.getElement('puz-status-badge');
    dom.puzStagesList = Utils.getElement('puz-stages-list');
    dom.puzHintText = Utils.getElement('puz-hint-text');
    dom.btnPuzzleHint = Utils.getElement('btn-puzzle-hint');

    // Feedback / footer
    dom.toastMessage = Utils.getElement('toast-message');
    dom.pauseBanner = Utils.getElement('pause-banner');
    dom.viewportReadout = Utils.getElement('viewport-readout');
  }

  function showLevelTransition(levelNumber, onDone) {
    if (!dom.loadingOverlay) {
      if (onDone) onDone();
      return;
    }
    const info = Levels.getLevelByNumber(levelNumber);
    if (dom.loadingLevelTitle && info) {
      dom.loadingLevelTitle.textContent = info.code + ' – ' + info.title;
    }
    if (dom.loadingMessage) {
      dom.loadingMessage.textContent = 'Calibrating observatory optics...';
    }
    if (dom.loadingProgressFill) {
      dom.loadingProgressFill.style.width = '35%';
    }
    setPanelVisible(dom.loadingOverlay, true);
    global.setTimeout(function () {
      if (dom.loadingProgressFill) dom.loadingProgressFill.style.width = '100%';
    }, 80);
    global.setTimeout(function () {
      setPanelVisible(dom.loadingOverlay, false);
      if (onDone) onDone();
    }, 360);
  }

  function showToast(message) {
    if (!dom.toastMessage) return;

    if (toastTimeoutId !== null) {
      global.clearTimeout(toastTimeoutId);
      toastTimeoutId = null;
    }

    dom.toastMessage.textContent = message;
    dom.toastMessage.hidden = false;
    requestAnimationFrame(function () {
      dom.toastMessage.classList.remove('is-hidden');
    });

    toastTimeoutId = global.setTimeout(function () {
      dom.toastMessage.classList.add('is-hidden');
      dom.toastMessage.hidden = true;
      toastTimeoutId = null;
    }, 2200);
  }

  function setPanelVisible(element, visible) {
    if (!element) return;
    if (visible) {
      element.hidden = false;
      requestAnimationFrame(function () {
        element.classList.remove('is-hidden');
      });
    } else {
      element.classList.add('is-hidden');
      element.hidden = true;
    }
  }

  function buildLevelCards() {
    if (!dom.levelsGrid) return;
    const levels = Levels.getAllLevels();
    const fragment = document.createDocumentFragment();

    levels.forEach(function (level) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card';
      card.setAttribute('role', 'option');
      card.setAttribute('data-level-number', String(level.number));
      card.setAttribute('aria-selected', 'false');

      const topRow = document.createElement('span');
      topRow.className = 'level-card-top';

      const numSpan = document.createElement('span');
      numSpan.className = 'level-num';
      numSpan.textContent = Utils.padTwoDigits(level.number);

      const iconWrap = document.createElement('span');
      iconWrap.className = 'level-icon';
      iconWrap.appendChild(createSvgIcon(level.defaultUnlocked));

      topRow.appendChild(numSpan);
      topRow.appendChild(iconWrap);

      const titleSpan = document.createElement('span');
      titleSpan.className = 'level-card-title';
      titleSpan.textContent = level.title;

      const badgeSpan = document.createElement('span');
      badgeSpan.className = 'level-badge';
      badgeSpan.textContent = level.defaultUnlocked ? 'Unlocked' : 'Locked';

      card.appendChild(topRow);
      card.appendChild(titleSpan);
      card.appendChild(badgeSpan);

      card.addEventListener('click', function () {
        GameState.selectLevel(level.number);
      });

      fragment.appendChild(card);
    });

    dom.levelsGrid.innerHTML = '';
    dom.levelsGrid.appendChild(fragment);
  }

  function buildEnvironmentSwitcher() {
    if (!dom.envSwitcher) return;
    const levels = Levels.getAllLevels();
    const fragment = document.createDocumentFragment();

    levels.forEach(function (level) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'env-pill-btn';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('data-env-level', String(level.number));
      btn.setAttribute('aria-label', 'Preview ' + level.code + ' ' + level.title);
      btn.textContent = Utils.padTwoDigits(level.number);
      btn.addEventListener('click', function () {
        GameState.selectLevel(level.number);
      });
      fragment.appendChild(btn);
    });

    dom.envSwitcher.innerHTML = '';
    dom.envSwitcher.appendChild(fragment);
  }

  function syncSwitch(buttonEl, enabled) {
    if (!buttonEl) return;
    buttonEl.setAttribute('aria-checked', String(enabled));
    const textEl = buttonEl.querySelector('.switch-text');
    if (textEl) {
      textEl.textContent = enabled ? 'On' : 'Off';
    }
  }

  function syncUi(snapshot) {
    if (!dom.app) return;

    const modes = Config.MODES;
    dom.app.dataset.mode = snapshot.mode;
    dom.app.dataset.paused = String(snapshot.paused);
    dom.app.dataset.animations = snapshot.settings.animationsEnabled ? 'on' : 'off';

    // Panel visibility
    setPanelVisible(dom.mainMenuPanel, snapshot.mode === modes.MAIN_MENU);
    setPanelVisible(dom.levelsPanel, snapshot.mode === modes.LEVEL_SELECT);
    setPanelVisible(dom.howToPlayPanel, snapshot.mode === modes.HOW_TO_PLAY);
    setPanelVisible(dom.settingsPanel, snapshot.mode === modes.SETTINGS);
    setPanelVisible(dom.creditsPanel, snapshot.mode === modes.CREDITS);
    setPanelVisible(dom.statsPanel, snapshot.mode === modes.STATS);
    setPanelVisible(dom.sessionPanel, snapshot.mode === modes.SESSION_READY);
    setPanelVisible(dom.envHud, snapshot.mode === modes.ENVIRONMENT_PREVIEW);
    setPanelVisible(
      dom.pauseMenuModal,
      snapshot.mode === modes.ENVIRONMENT_PREVIEW && snapshot.paused
    );
    setPanelVisible(
      dom.pauseBanner,
      snapshot.paused && snapshot.mode !== modes.ENVIRONMENT_PREVIEW
    );

    if (dom.pauseLevelLabel) {
      const lvlInfo = Levels.getLevelByNumber(snapshot.selectedLevel);
      if (lvlInfo) dom.pauseLevelLabel.textContent = lvlInfo.code + ' – ' + lvlInfo.title;
    }

    // Pause button & top status pill
    if (dom.btnPauseToggle) {
      dom.btnPauseToggle.setAttribute('aria-pressed', String(snapshot.paused));
      dom.btnPauseToggle.setAttribute(
        'aria-label',
        snapshot.paused ? 'Resume background animation' : 'Pause background animation'
      );
    }
    if (dom.pauseBtnText) {
      dom.pauseBtnText.textContent = snapshot.paused ? 'Resume' : 'Pause';
    }
    if (dom.statusLabel) {
      if (snapshot.paused) {
        dom.statusLabel.textContent = 'Motion Paused';
      } else if (snapshot.mode === modes.ENVIRONMENT_PREVIEW) {
        dom.statusLabel.textContent = 'Observatory View';
      } else if (!snapshot.settings.animationsEnabled) {
        dom.statusLabel.textContent = 'Static Mode';
      } else {
        dom.statusLabel.textContent = 'Phase 03 Build';
      }
    }

    // CONTINUE button state
    if (dom.btnContinue) {
      const canContinue = snapshot.hasSave;
      dom.btnContinue.disabled = !canContinue;
      dom.btnContinue.setAttribute('aria-disabled', String(!canContinue));
      if (dom.continueMeta) {
        dom.continueMeta.textContent = canContinue
          ? 'LVL ' + Utils.padTwoDigits(snapshot.saveData.currentLevel)
          : 'No Save';
      }
    }

    // Level select cards & active detail
    if (dom.levelsGrid) {
      const cards = dom.levelsGrid.querySelectorAll('.level-card');
      cards.forEach(function (card) {
        const levelNum = Number(card.getAttribute('data-level-number'));
        const unlocked = GameState.isLevelUnlocked(levelNum);
        const selected = levelNum === snapshot.selectedLevel;

        card.classList.toggle('is-selected', selected);
        card.classList.toggle('is-locked', !unlocked);
        card.setAttribute('aria-selected', String(selected));

        const iconWrap = card.querySelector('.level-icon');
        if (iconWrap && iconWrap.dataset.unlocked !== String(unlocked)) {
          iconWrap.innerHTML = '';
          iconWrap.appendChild(createSvgIcon(unlocked));
          iconWrap.dataset.unlocked = String(unlocked);
        }

        const badge = card.querySelector('.level-badge');
        if (badge) {
          const completed = GameState.isLevelCompleted(levelNum);
          badge.classList.toggle('is-completed', completed);
          badge.classList.toggle('is-unlocked', unlocked && !completed);
          badge.textContent = completed ? 'Completed' : unlocked ? 'Unlocked' : 'Locked';
        }
      });
    }

    const activeLevel = Levels.getLevelByNumber(snapshot.selectedLevel);
    if (activeLevel) {
      const activeUnlocked = GameState.isLevelUnlocked(activeLevel.number);
      if (dom.detailCode) dom.detailCode.textContent = activeLevel.code;
      if (dom.detailTitle) dom.detailTitle.textContent = activeLevel.title;
      if (dom.detailSummary) dom.detailSummary.textContent = activeLevel.summary;
      if (dom.detailBadge) {
        dom.detailBadge.classList.toggle('is-unlocked', activeUnlocked);
        dom.detailBadge.textContent = activeUnlocked ? 'Unlocked' : 'Locked';
      }
      if (dom.detailHint) {
        dom.detailHint.textContent = activeUnlocked
          ? 'Visual selection preview — click Preview Chamber to inspect the observatory interior. Gameplay begins in Phase 4.'
          : 'Locked chamber — click Preview Chamber to inspect its environment layout. Gameplay begins in Phase 4.';
      }
    }

    // Settings switches & audio sliders
    syncSwitch(dom.toggleSound, snapshot.settings.soundEnabled);
    syncSwitch(dom.toggleMusic, snapshot.settings.musicEnabled);
    syncSwitch(dom.toggleAnimations, snapshot.settings.animationsEnabled);
    syncSwitch(dom.toggleMute, Boolean(snapshot.settings.muted));
    syncSwitch(dom.toggleReducedMotion, Boolean(snapshot.settings.reducedMotion));
    syncSwitch(dom.toggleParticles, snapshot.settings.particlesEnabled !== false);
    syncSwitch(dom.toggleHints, snapshot.settings.interactionHints !== false);
    syncSwitch(dom.toggleShowObj, snapshot.settings.showObjectives !== false);
    syncSwitch(dom.toggleAssist, snapshot.settings.gameplayAssist !== false);

    [dom.btnVfxHigh, dom.btnVfxMedium, dom.btnVfxLow].forEach(function (btn) {
      if (!btn) return;
      btn.classList.toggle('is-active', btn.dataset.quality === (snapshot.settings.effectsQuality || 'high'));
    });

    if (dom.objPanel) {
      dom.objPanel.style.display = snapshot.settings.showObjectives === false ? 'none' : '';
    }
    if (dom.app) {
      dom.app.dataset.animations = (snapshot.settings.animationsEnabled && !snapshot.settings.reducedMotion) ? 'on' : 'off';
    }
    if (dom.sliderMusicVol) dom.sliderMusicVol.value = String(Math.round((snapshot.settings.musicVolume || 0.45) * 100));
    if (dom.musicVolValue) dom.musicVolValue.textContent = Math.round((snapshot.settings.musicVolume || 0.45) * 100) + '%';
    if (dom.sliderSoundVol) dom.sliderSoundVol.value = String(Math.round((snapshot.settings.soundVolume || 0.65) * 100));
    if (dom.soundVolValue) dom.soundVolValue.textContent = Math.round((snapshot.settings.soundVolume || 0.65) * 100) + '%';
    if (AudioMgr) {
      AudioMgr.applySettings(snapshot.settings);
      if (snapshot.paused) AudioMgr.pauseBackgroundMusic();
      else AudioMgr.resumeBackgroundMusic();
    }

    // Session Ready view
    if (snapshot.mode === modes.SESSION_READY && activeLevel) {
      const isContinue = snapshot.sessionSource === 'continue';
      if (dom.sessionEyebrow) {
        dom.sessionEyebrow.textContent = isContinue
          ? 'Saved Session Loaded'
          : 'New Session Initialized';
      }
      if (dom.sessionHeading) dom.sessionHeading.textContent = activeLevel.code;
      if (dom.sessionLevelTitle) dom.sessionLevelTitle.textContent = activeLevel.title;
      if (dom.sessionCopy) {
        dom.sessionCopy.textContent = isContinue
          ? 'Your saved progress has been restored at ' +
            activeLevel.code +
            ' (' +
            activeLevel.title +
            '). Enter Observatory Preview to inspect the chamber. Gameplay mechanics begin in Phase 4.'
          : 'A new game session and local progress save have been initialized at Level 01. Enter Observatory Preview to inspect the chamber. Gameplay mechanics begin in Phase 4.';
      }
      if (dom.sessionUnlockedCount) {
        dom.sessionUnlockedCount.textContent =
          snapshot.unlockedLevels + ' of ' + snapshot.totalLevels + ' Unlocked';
      }
    }

    // Environment Preview HUD state
    if (snapshot.mode === modes.ENVIRONMENT_PREVIEW) {
      ensureNetworkForLevel(snapshot.selectedLevel);
    }
    syncComponentPanel();
    if (Environment) {
      const envConfig = Environment.getConfig(snapshot.selectedLevel);
      if (envConfig) {
        if (dom.envLevelCode) dom.envLevelCode.textContent = 'LEVEL ' + Utils.padTwoDigits(envConfig.levelNumber);
        if (dom.envLevelName) dom.envLevelName.textContent = envConfig.name;
        if (dom.envLevelSubtitle) dom.envLevelSubtitle.textContent = envConfig.subtitle;
      }
    }
    if (dom.envSwitcher) {
      const pills = dom.envSwitcher.querySelectorAll('.env-pill-btn');
      pills.forEach(function (pill) {
        const num = Number(pill.getAttribute('data-env-level'));
        const active = num === snapshot.selectedLevel;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-selected', String(active));
      });
    }

    // Viewport footer telemetry
    if (dom.viewportReadout && snapshot.viewport.width > 0) {
      const dprLabel = Number.isInteger(snapshot.viewport.dpr)
        ? String(snapshot.viewport.dpr)
        : snapshot.viewport.dpr.toFixed(1);
      dom.viewportReadout.textContent =
        'Canvas ' + snapshot.viewport.width + ' × ' + snapshot.viewport.height + ' · ' + dprLabel + 'x';
    }
  }

  function ensureNetworkForLevel(levelNumber) {
    if (!BimetallicNetwork || !Environment) return null;
    if (!activeNetwork || activeNetwork.levelNumber !== levelNumber) {
      activeNetwork = BimetallicNetwork.buildNetworkForLevel(
        levelNumber,
        Environment.getConfig(levelNumber)
      );
      if (CircuitLatch && activeNetwork) {
        activeNetwork.latches = CircuitLatch.buildLatchesForNetwork(activeNetwork, levelNumber);
      }
      if (Objectives && activeNetwork) {
        activeNetwork.objectives = Objectives.initializeLevelObjectives(levelNumber, activeNetwork);
      }
      if (InteractiveObjects && activeNetwork) {
        activeNetwork.interactiveObjects = InteractiveObjects.buildObjectsForLevel(levelNumber);
      }
      if (AdvancedPuzzles && activeNetwork) {
        activeNetwork.puzzle = AdvancedPuzzles.restorePuzzleState(
          AdvancedPuzzles.createAdvancedPuzzle(levelNumber)
        );
      }
      levelElapsedSeconds = 0;
      levelCompletionShown = false;
      selectedComponentId = null;
      selectedObjectId = null;
      if (playerInstance) {
        const lvlCfg = Levels.getLevelByNumber(levelNumber);
        const spawnX = (lvlCfg && lvlCfg.spawn && Utils.isFiniteNumber(lvlCfg.spawn.x)) ? lvlCfg.spawn.x : 580;
        playerInstance.reset({ x: spawnX, y: Player.WALKWAY_FLOOR_Y });
      }
    }
    return activeNetwork;
  }

  function getSelectedComponent() {
    if (!activeNetwork || !selectedComponentId) return null;
    for (let i = 0; i < activeNetwork.components.length; i += 1) {
      if (activeNetwork.components[i].id === selectedComponentId) {
        return activeNetwork.components[i];
      }
    }
    return null;
  }

  function syncComponentPanel() {
    if (!dom.compPanel) return;
    const snapshot = GameState.getSnapshot();
    const comp = getSelectedComponent();
    const show = snapshot.mode === Config.MODES.ENVIRONMENT_PREVIEW && Boolean(comp);
    setPanelVisible(dom.compPanel, show);
    if (!show || !comp || !activeNetwork) return;

    const validation = activeNetwork.validation;
    if (dom.compNetworkStatus) {
      dom.compNetworkStatus.textContent = validation && validation.complete
        ? 'Network Aligned (' + validation.activeCount + '/' + validation.totalCount + ')'
        : 'Network Active (' + (validation ? validation.activeCount : 0) + '/' + (validation ? validation.totalCount : 0) + ')';
    }
    if (dom.compName) dom.compName.textContent = comp.name;
    if (dom.compTempValue) dom.compTempValue.textContent = Math.round(comp.currentTemperature) + '°C';
    if (dom.compTargetValue) dom.compTargetValue.textContent = Math.round(comp.targetTemperature) + '°C';
    if (dom.compTempSlider) dom.compTempSlider.value = String(Math.round(comp.currentTemperature));

    if (dom.compThermalState) {
      dom.compThermalState.textContent = comp.thermalState || 'COLD';
      dom.compThermalState.className = 'comp-badge';
      if (comp.thermalState === 'OPTIMAL') dom.compThermalState.classList.add('is-active');
      else if (comp.thermalState === 'HEATING') dom.compThermalState.classList.add('is-heating');
      else if (comp.thermalState === 'OVERHEATED') dom.compThermalState.classList.add('is-misaligned');
      else if (comp.thermalState === 'COOLING') dom.compThermalState.classList.add('is-cooling');
      else dom.compThermalState.classList.add('is-cold');
    }
    if (dom.compLightZone) {
      dom.compLightZone.textContent = comp.lightZone || 'UMBRA';
      dom.compLightZone.className = 'comp-badge';
      if (comp.lightZone === 'SUNLIGHT') dom.compLightZone.classList.add('is-sunlight');
      else if (comp.lightZone === 'PENUMBRA') dom.compLightZone.classList.add('is-penumbra');
      else dom.compLightZone.classList.add('is-cold');
    }
    if (dom.compGaugeText) {
      dom.compGaugeText.textContent = comp.currentTemperature.toFixed(1) + '°C';
    }
    if (dom.compGaugeFill) {
      const span = Math.max(1, comp.maxTemperature - comp.minTemperature);
      const pct = Utils.clamp(((comp.currentTemperature - comp.minTemperature) / span) * 100, 0, 100);
      dom.compGaugeFill.style.width = pct.toFixed(1) + '%';
    }
    if (dom.compGaugeTarget) {
      const span = Math.max(1, comp.maxTemperature - comp.minTemperature);
      const tPct = Utils.clamp(((comp.targetTemperature - comp.minTemperature) / span) * 100, 0, 100);
      dom.compGaugeTarget.style.left = tPct.toFixed(1) + '%';
    }

    if (dom.compStatusBadge) {
      dom.compStatusBadge.textContent = comp.status;
      dom.compStatusBadge.className = 'comp-badge';
      if (comp.status === 'CONNECTED' || comp.status === 'ACTIVE') {
        dom.compStatusBadge.classList.add('is-active');
      } else if (comp.status === 'MISALIGNED') {
        dom.compStatusBadge.classList.add('is-misaligned');
      }
    }
    if (dom.compConnBadge) {
      dom.compConnBadge.textContent = comp.connected ? 'CONNECTED' : 'DISCONNECTED';
      dom.compConnBadge.className = 'comp-badge' + (comp.connected ? ' is-connected' : '');
    }

    if (dom.compAlignText) {
      dom.compAlignText.textContent =
        comp.currentAlignment.toFixed(1) + '° / ' + comp.requiredAlignment.toFixed(1) + '°';
    }
    if (dom.compAlignMarker) {
      const pct = Utils.clamp(50 + (comp.currentAlignment / 32) * 50, 4, 96);
      dom.compAlignMarker.style.left = pct.toFixed(1) + '%';
    }
    if (dom.compAlignTarget) {
      const tPct = Utils.clamp(50 + (comp.requiredAlignment / 32) * 50, 8, 92);
      dom.compAlignTarget.style.left = tPct.toFixed(1) + '%';
    }

    if (dom.compFeedback) {
      const chk = BimetallicNetwork.checkComponentAlignment(comp);
      if (validation && validation.complete) {
        dom.compFeedback.textContent = 'All bimetallic relays aligned! Network synchronized.';
      } else if (chk.tempOk && chk.alignmentOk) {
        dom.compFeedback.textContent = 'Relay aligned. Align remaining latches to connect circuit.';
      } else if (comp.currentTemperature < comp.targetTemperature) {
        dom.compFeedback.textContent = 'Increase temperature to bend relay toward target.';
      } else {
        dom.compFeedback.textContent = 'Decrease temperature to bend relay toward target.';
      }
    }

    // Phase 9 Circuit Latch activation controls
    if (CircuitLatch && Array.isArray(activeNetwork.latches)) {
      const latch = activeNetwork.latches.find(function (l) {
        return l.id === comp.id;
      });
      if (latch) {
        if (dom.latchStatusBadge) {
          dom.latchStatusBadge.textContent = latch.status;
          dom.latchStatusBadge.className = 'comp-badge';
          if (latch.status === 'ACTIVATED' || latch.status === 'READY' || latch.status === 'ACTIVATING') {
            dom.latchStatusBadge.classList.add('is-active');
          }
        }
        if (dom.latchReqText) {
          dom.latchReqText.textContent =
            'Light: ' + latch.requiredLightZone + (latch.requireNetworkComplete ? ' · Net' : '');
        }
        if (dom.btnActivateLatch) {
          const canActivate = latch.status === 'READY';
          dom.btnActivateLatch.disabled = !canActivate;
          const lbl = dom.btnActivateLatch.querySelector('.menu-btn-label');
          if (lbl) {
            if (latch.status === 'ACTIVATED') lbl.textContent = 'ACTIVATED';
            else if (latch.status === 'ACTIVATING') lbl.textContent = 'ACTIVATING...';
            else lbl.textContent = 'ACTIVATE LATCH';
          }
        }
        if (dom.compFeedback) {
          dom.compFeedback.textContent = CircuitLatch.getLatchFeedback(latch, latch.lastValidation);
        }
      }
    }
  }

  function applyTemperatureChange(nextTemp) {
    const comp = getSelectedComponent();
    if (!comp || !activeNetwork || !BimetallicNetwork) return;
    BimetallicNetwork.setComponentTemperature(comp, nextTemp);
    const wasComplete = activeNetwork.validation && activeNetwork.validation.complete;
    activeNetwork.validation = BimetallicNetwork.validateNetwork(
      activeNetwork.components,
      activeNetwork.connections
    );
    if (!wasComplete && activeNetwork.validation.complete) {
      showToast('Bimetallic Network Synchronized!');
    }
    syncComponentPanel();
    renderCurrentFrame();
  }

  function openInteractablePanel(item) {
    if (!item || !activeNetwork) return;
    const exists = activeNetwork.components.some(function (c) {
      return c.id === item.id;
    });
    if (exists) {
      selectedComponentId = item.id;
      syncComponentPanel();
      renderCurrentFrame();
    } else {
      showToast(item.name + ' inspected');
    }
  }

  function getSelectedObject() {
    if (!activeNetwork || !selectedObjectId || !Array.isArray(activeNetwork.interactiveObjects)) {
      return null;
    }
    for (let i = 0; i < activeNetwork.interactiveObjects.length; i += 1) {
      if (activeNetwork.interactiveObjects[i].id === selectedObjectId) {
        return activeNetwork.interactiveObjects[i];
      }
    }
    return null;
  }

  function syncPuzzlePanel() {
    if (!dom.puzzlePanel || !AdvancedPuzzles) return;
    const snapshot = GameState.getSnapshot();
    const puz = activeNetwork ? activeNetwork.puzzle : null;
    const show = snapshot.mode === Config.MODES.ENVIRONMENT_PREVIEW && puzzlePanelOpen && Boolean(puz);
    setPanelVisible(dom.puzzlePanel, show);
    if (!show || !puz) return;

    if (dom.puzDifficulty) dom.puzDifficulty.textContent = puz.difficulty;
    if (dom.puzTitle) dom.puzTitle.textContent = puz.name;
    if (dom.puzDesc) dom.puzDesc.textContent = puz.description;
    if (dom.puzStageLabel) {
      const stageNum = Math.min(puz.currentStageIndex + 1, puz.stages.length);
      dom.puzStageLabel.textContent = 'Stage ' + stageNum + ' / ' + puz.stages.length;
    }
    if (dom.puzStatusBadge) {
      dom.puzStatusBadge.textContent = puz.status;
      dom.puzStatusBadge.className = 'comp-badge' + (puz.completed ? ' is-active' : '');
    }
    if (dom.puzStagesList) {
      const frag = document.createDocumentFragment();
      puz.stages.forEach(function (st, idx) {
        const li = document.createElement('li');
        li.className = 'obj-item' + (st.completed ? ' is-done' : '');

        const check = document.createElement('span');
        check.className = 'obj-check';
        check.textContent = st.completed ? '✓' : String(idx + 1);

        const text = document.createElement('span');
        text.textContent = st.name + ' — ' + (st.completed ? 'Done' : st.status === 'LOCKED' ? 'Locked' : st.progressText);

        li.appendChild(check);
        li.appendChild(text);
        frag.appendChild(li);
      });
      dom.puzStagesList.innerHTML = '';
      dom.puzStagesList.appendChild(frag);
    }
    if (dom.puzHintText && puz.lastHint) {
      dom.puzHintText.textContent = puz.lastHint;
    }
    if (dom.btnPuzzleHint) {
      const left = Math.max(0, puz.maxHints - puz.hintsUsed);
      dom.btnPuzzleHint.textContent = left > 0 ? 'Hint (' + left + ' left)' : 'No Hints Left';
      dom.btnPuzzleHint.disabled = left === 0 || puz.completed;
    }
  }

  function syncObjectPanel() {
    if (!dom.objCtrlPanel || !InteractiveObjects) return;
    const snapshot = GameState.getSnapshot();
    const obj = getSelectedObject();
    const show = snapshot.mode === Config.MODES.ENVIRONMENT_PREVIEW && Boolean(obj);
    setPanelVisible(dom.objCtrlPanel, show);
    if (!show || !obj) return;

    if (dom.objPanelType) dom.objPanelType.textContent = obj.type.replace('_', ' ');
    if (dom.objPanelName) dom.objPanelName.textContent = obj.name;
    if (dom.objPanelDesc) dom.objPanelDesc.textContent = obj.description;
    if (dom.objPanelState) {
      dom.objPanelState.textContent = obj.state;
      dom.objPanelState.className = 'comp-badge';
      if (obj.state === 'ACTIVE' || obj.state === 'CONFIGURED') {
        dom.objPanelState.classList.add('is-active');
      } else if (obj.state === 'INCORRECT') {
        dom.objPanelState.classList.add('is-misaligned');
      }
    }
    if (dom.objPanelInfo) {
      if (obj.type === 'reflector_mirror') {
        dom.objPanelInfo.textContent = InteractiveObjects.getMirrorAngleDeg(obj) + '°';
      } else if (obj.type === 'light_receiver') {
        dom.objPanelInfo.textContent = obj.receivingLight ? 'BEAM HIT' : 'NO BEAM';
      } else if (obj.type === 'thermal_panel' && activeNetwork && activeNetwork.components.length > 0) {
        dom.objPanelInfo.textContent = Math.round(activeNetwork.components[0].currentTemperature) + '°C';
      } else {
        dom.objPanelInfo.textContent = obj.enabled ? 'ENABLED' : 'OFFLINE';
      }
    }
    if (dom.objPanelFeedback && obj.lastActionMessage) {
      dom.objPanelFeedback.textContent = obj.lastActionMessage;
    }

    if (dom.objPanelActions) {
      dom.objPanelActions.innerHTML = '';
      const actions = [];
      if (obj.type === 'reflector_mirror') {
        actions.push({ label: 'Rotate CCW', key: 'rotate_ccw' });
        actions.push({ label: 'Rotate CW', key: 'rotate_cw' });
      } else if (obj.type === 'thermal_panel') {
        actions.push({ label: 'Cool −6°C', key: 'cool' });
        actions.push({ label: 'Heat +6°C', key: 'heat' });
      } else if (obj.type === 'light_receiver') {
        actions.push({ label: 'Check Beam', key: 'check' });
      } else {
        actions.push({ label: obj.enabled ? 'Turn Off' : 'Turn On', key: 'toggle' });
      }

      actions.forEach(function (act) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'obj-action-btn';
        btn.textContent = act.label;
        btn.addEventListener('click', function () {
          const check = InteractiveObjects.validateObjectInteraction(obj, playerInstance ? playerInstance.getSnapshot() : null);
          if (!check.valid) {
            showToast(check.reason);
            return;
          }
          const res = InteractiveObjects.interactWithObject(obj, act.key, {
            network: activeNetwork,
            lighting: Lighting
          });
          if (AudioMgr) {
            if (obj.type === 'reflector_mirror') AudioMgr.playSoundEffect('mirror');
            else if (obj.type === 'light_switch' || obj.type === 'circuit_switch') AudioMgr.playSoundEffect('switch');
            else AudioMgr.playSoundEffect('interact');
          }
          showToast(res.message);
          syncObjectPanel();
          if (selectedComponentId) syncComponentPanel();
          renderCurrentFrame();
        });
        dom.objPanelActions.appendChild(btn);
      });
    }
  }

  function openObjectPanel(obj) {
    if (!obj) return;
    selectedComponentId = null;
    selectedObjectId = obj.id;
    syncComponentPanel();
    syncObjectPanel();
    renderCurrentFrame();
  }

  function handleCanvasClick(screenX, screenY) {
    const snapshot = GameState.getSnapshot();
    if (snapshot.mode !== Config.MODES.ENVIRONMENT_PREVIEW || snapshot.paused) return;
    if (!Environment || !playerInstance) return;

    ensureNetworkForLevel(snapshot.selectedLevel);

    const dims = Renderer.getDimensions();
    const worldPt = Environment.screenToWorld(screenX, screenY, dims.width, dims.height);
    const pSnap = playerInstance.getSnapshot();

    // Check Phase 11 interactive objects first
    if (InteractiveObjects && activeNetwork && Array.isArray(activeNetwork.interactiveObjects)) {
      for (let j = 0; j < activeNetwork.interactiveObjects.length; j += 1) {
        const obj = activeNetwork.interactiveObjects[j];
        if (Math.hypot(worldPt.x - obj.x, worldPt.y - (obj.y - 16)) <= 34) {
          const check = InteractiveObjects.validateObjectInteraction(obj, pSnap);
          if (check.valid) {
            playerInstance.triggerInteract();
            openObjectPanel(obj);
          } else {
            showToast(check.reason);
          }
          return;
        }
      }
    }

    const items = Environment.getInteractables(snapshot.selectedLevel);

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (Math.hypot(worldPt.x - item.x, worldPt.y - item.y) <= 38) {
        const distToPlayer = Math.hypot(pSnap.x - item.x, pSnap.y - 24 - item.y);
        if (distToPlayer <= Math.max(Config.PLAYER_DEFAULTS.interactRadius, item.radius + 36)) {
          playerInstance.triggerInteract();
          openInteractablePanel(item);
        } else {
          showToast('Move closer to ' + item.name);
        }
        return;
      }
    }
  }

  function handleKeyAction(code) {
    const snapshot = GameState.getSnapshot();
    const modes = Config.MODES;

    if (code === 'Escape') {
      if (snapshot.mode === modes.ENVIRONMENT_PREVIEW) {
        if (dom.restartConfirmBox) setPanelVisible(dom.restartConfirmBox, false);
        GameState.togglePaused();
        return;
      }
      if (snapshot.mode === modes.SETTINGS || snapshot.mode === modes.HOW_TO_PLAY) {
        GameState.setMode(snapshot.returnMode || modes.MAIN_MENU);
        return;
      }
      if (snapshot.mode !== modes.MAIN_MENU) {
        GameState.setMode(modes.MAIN_MENU);
        return;
      }
      GameState.togglePaused();
      return;
    }

    if (code === 'KeyP') {
      GameState.togglePaused();
      return;
    }

    if (code === 'Space' && snapshot.mode === modes.ENVIRONMENT_PREVIEW && !snapshot.paused) {
      if (Environment && playerInstance) {
        ensureNetworkForLevel(snapshot.selectedLevel);
        const pSnap = playerInstance.getSnapshot();

        // Check nearest Phase 11 interactive object
        const nearbyObj = (InteractiveObjects && activeNetwork && Array.isArray(activeNetwork.interactiveObjects))
          ? InteractiveObjects.detectNearbyObject(activeNetwork.interactiveObjects, pSnap, 80)
          : null;

        const nearestLatch = Environment.findNearestInteractable(
          snapshot.selectedLevel,
          pSnap.x,
          pSnap.y,
          Config.PLAYER_DEFAULTS.interactRadius
        );

        // Pick whichever valid target is closest
        const objDist = nearbyObj ? Math.hypot(pSnap.x - nearbyObj.x, pSnap.y - nearbyObj.y) : Infinity;
        const latchDist = nearestLatch ? Math.hypot(pSnap.x - nearestLatch.x, pSnap.y - nearestLatch.y) : Infinity;

        if (nearbyObj && objDist <= latchDist) {
          playerInstance.triggerInteract();
          openObjectPanel(nearbyObj);
        } else if (nearestLatch) {
          selectedObjectId = null;
          syncObjectPanel();
          playerInstance.triggerInteract();
          openInteractablePanel(nearestLatch);
        } else {
          playerInstance.triggerInteract();
          showToast('No interactive object in range');
        }
      }
      return;
    }

    if (snapshot.mode === modes.LEVEL_SELECT) {
      if (code === 'ArrowRight' || code === 'ArrowDown') {
        GameState.stepSelectedLevel(1);
      } else if (code === 'ArrowLeft' || code === 'ArrowUp') {
        GameState.stepSelectedLevel(-1);
      }
    }
  }

  function bindUiEvents() {
    const modes = Config.MODES;

    if (dom.btnBrandHome) {
      dom.btnBrandHome.addEventListener('click', function () {
        GameState.setMode(modes.MAIN_MENU);
      });
    }

    if (dom.btnPauseToggle) {
      dom.btnPauseToggle.addEventListener('click', function () {
        GameState.togglePaused();
      });
    }

    // Main menu buttons
    if (dom.btnNewGame) {
      dom.btnNewGame.addEventListener('click', function () {
        if (GameState.hasSaveData() && dom.newGameConfirmBox) {
          setPanelVisible(dom.newGameConfirmBox, true);
        } else {
          GameState.startNewGame();
          showToast('New session initialized at Level 01');
        }
      });
    }

    if (dom.btnConfirmNewGame) {
      dom.btnConfirmNewGame.addEventListener('click', function () {
        if (dom.newGameConfirmBox) setPanelVisible(dom.newGameConfirmBox, false);
        GameState.startNewGame();
        showToast('New session initialized at Level 01');
      });
    }

    if (dom.btnCancelNewGame) {
      dom.btnCancelNewGame.addEventListener('click', function () {
        if (dom.newGameConfirmBox) setPanelVisible(dom.newGameConfirmBox, false);
      });
    }

    if (dom.btnContinue) {
      dom.btnContinue.addEventListener('click', function () {
        if (GameState.continueGame()) {
          showToast('Saved progress resumed');
        }
      });
    }

    if (dom.btnLevelSelect) {
      dom.btnLevelSelect.addEventListener('click', function () {
        GameState.setMode(modes.LEVEL_SELECT, modes.MAIN_MENU);
      });
    }

    if (dom.btnHowToPlay) {
      dom.btnHowToPlay.addEventListener('click', function () {
        GameState.setMode(modes.HOW_TO_PLAY, modes.MAIN_MENU);
      });
    }

    if (dom.btnSettings) {
      dom.btnSettings.addEventListener('click', function () {
        GameState.setMode(modes.SETTINGS, modes.MAIN_MENU);
      });
    }

    if (dom.btnCredits) {
      dom.btnCredits.addEventListener('click', function () {
        GameState.setMode(modes.CREDITS, modes.MAIN_MENU);
      });
    }

    if (dom.btnStats) {
      dom.btnStats.addEventListener('click', function () {
        syncStatsPanel();
        GameState.setMode(modes.STATS, modes.MAIN_MENU);
      });
    }

    // Generic close/back buttons
    const closeButtons = document.querySelectorAll('[data-action="close-panel"]');
    closeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        const snap = GameState.getSnapshot();
        const target = snap.returnMode || modes.MAIN_MENU;
        GameState.setMode(target, modes.MAIN_MENU);
      });
    });

    if (dom.btnSessionLevels) {
      dom.btnSessionLevels.addEventListener('click', function () {
        GameState.setMode(modes.LEVEL_SELECT);
      });
    }

    if (dom.btnEnterObservatory) {
      dom.btnEnterObservatory.addEventListener('click', function () {
        const lvl = GameState.getSnapshot().selectedLevel;
        showLevelTransition(lvl, function () {
          GameState.setMode(modes.ENVIRONMENT_PREVIEW);
        });
      });
    }

    if (dom.btnPreviewChamber) {
      dom.btnPreviewChamber.addEventListener('click', function () {
        const lvl = GameState.getSnapshot().selectedLevel;
        showLevelTransition(lvl, function () {
          GameState.setMode(modes.ENVIRONMENT_PREVIEW);
        });
      });
    }

    if (dom.btnEnvBack) {
      dom.btnEnvBack.addEventListener('click', function () {
        selectedComponentId = null;
        GameState.setMode(modes.MAIN_MENU);
      });
    }

    if (dom.btnCloseComp) {
      dom.btnCloseComp.addEventListener('click', function () {
        selectedComponentId = null;
        syncComponentPanel();
        renderCurrentFrame();
      });
    }

    if (dom.btnCloseObj) {
      dom.btnCloseObj.addEventListener('click', function () {
        selectedObjectId = null;
        syncObjectPanel();
        renderCurrentFrame();
      });
    }

    if (dom.btnOpenPuzzle) {
      dom.btnOpenPuzzle.addEventListener('click', function () {
        puzzlePanelOpen = !puzzlePanelOpen;
        syncPuzzlePanel();
      });
    }

    if (dom.btnClosePuzzle) {
      dom.btnClosePuzzle.addEventListener('click', function () {
        puzzlePanelOpen = false;
        syncPuzzlePanel();
      });
    }

    if (dom.btnPuzzleHint) {
      dom.btnPuzzleHint.addEventListener('click', function () {
        if (!activeNetwork || !activeNetwork.puzzle || !AdvancedPuzzles) return;
        const msg = AdvancedPuzzles.requestHint(activeNetwork.puzzle);
        if (msg) showToast(msg);
        syncPuzzlePanel();
      });
    }

    if (dom.compTempSlider) {
      dom.compTempSlider.addEventListener('input', function () {
        applyTemperatureChange(Number(dom.compTempSlider.value));
      });
    }

    if (dom.btnTempDec) {
      dom.btnTempDec.addEventListener('click', function () {
        const comp = getSelectedComponent();
        if (comp) applyTemperatureChange(comp.currentTemperature - 4);
      });
    }

    if (dom.btnTempInc) {
      dom.btnTempInc.addEventListener('click', function () {
        const comp = getSelectedComponent();
        if (comp) applyTemperatureChange(comp.currentTemperature + 4);
      });
    }

    if (dom.btnActivateLatch) {
      dom.btnActivateLatch.addEventListener('click', function () {
        const comp = getSelectedComponent();
        if (!comp || !activeNetwork || !CircuitLatch || !Array.isArray(activeNetwork.latches)) return;
        const latch = activeNetwork.latches.find(function (l) {
          return l.id === comp.id;
        });
        if (latch && CircuitLatch.activateCircuitLatch(latch)) {
          if (AudioMgr) AudioMgr.playSoundEffect('latch_activate');
          showToast('Activating ' + latch.name + '...');
          syncComponentPanel();
        }
      });
    }

    if (dom.btnToggleObjectives && dom.objPanel) {
      dom.btnToggleObjectives.addEventListener('click', function () {
        const collapsed = dom.objPanel.classList.toggle('is-collapsed');
        dom.btnToggleObjectives.textContent = collapsed ? '+' : '−';
      });
    }

    if (dom.btnNextLevel) {
      dom.btnNextLevel.addEventListener('click', function () {
        setPanelVisible(dom.completeModal, false);
        const cur = GameState.getSnapshot().selectedLevel;
        const nextLevel = cur + 1;
        if (cur < Levels.getLevelCount()) {
          GameState.setPaused(false);
          GameState.selectLevel(nextLevel);
          activeNetwork = null;
          ensureNetworkForLevel(nextLevel);
          syncComponentPanel();
          syncObjectPanel();
          syncPuzzlePanel();
          syncObjectivesPanel();
          if (AudioMgr) AudioMgr.playBackgroundMusic('level-' + nextLevel);
          renderCurrentFrame();
        } else {
          GameState.setPaused(false);
          GameState.setMode(modes.MAIN_MENU, modes.MAIN_MENU);
          if (AudioMgr) AudioMgr.playBackgroundMusic('menu');
        }
      });
    }

    if (dom.btnCompleteMenu) {
      dom.btnCompleteMenu.addEventListener('click', function () {
        setPanelVisible(dom.completeModal, false);
        GameState.setMode(modes.MAIN_MENU);
      });
    }

    // Settings toggles
    if (dom.toggleSound) {
      dom.toggleSound.addEventListener('click', function () {
        const next = !GameState.getSnapshot().settings.soundEnabled;
        GameState.updateSetting('soundEnabled', next);
        if (dom.settingsFeedback) {
          dom.settingsFeedback.textContent = 'Sound Effects turned ' + (next ? 'On.' : 'Off.');
        }
      });
    }

    if (dom.toggleMusic) {
      dom.toggleMusic.addEventListener('click', function () {
        const next = !GameState.getSnapshot().settings.musicEnabled;
        GameState.updateSetting('musicEnabled', next);
        if (dom.settingsFeedback) {
          dom.settingsFeedback.textContent = 'Music turned ' + (next ? 'On.' : 'Off.');
        }
      });
    }

    if (dom.toggleAnimations) {
      dom.toggleAnimations.addEventListener('click', function () {
        const next = !GameState.getSnapshot().settings.animationsEnabled;
        GameState.updateSetting('animationsEnabled', next);
        if (dom.settingsFeedback) {
          dom.settingsFeedback.textContent = 'Animations turned ' + (next ? 'On.' : 'Off.');
        }
        Renderer.render(GameState.getSnapshot(), elapsedRenderTime);
      });
    }

    if (dom.btnResetSettings) {
      dom.btnResetSettings.addEventListener('click', function () {
        GameState.resetSettings();
        if (dom.settingsFeedback) {
          dom.settingsFeedback.textContent = 'All settings restored to defaults.';
        }
        showToast('Settings reset to defaults');
        Renderer.render(GameState.getSnapshot(), elapsedRenderTime);
      });
    }

    if (dom.sliderMusicVol) {
      dom.sliderMusicVol.addEventListener('input', function () {
        const val = Number(dom.sliderMusicVol.value) / 100;
        GameState.updateSetting('musicVolume', val);
      });
    }

    if (dom.sliderSoundVol) {
      dom.sliderSoundVol.addEventListener('input', function () {
        const val = Number(dom.sliderSoundVol.value) / 100;
        GameState.updateSetting('soundVolume', val);
        if (AudioMgr) AudioMgr.playSoundEffect('click');
      });
    }

    if (dom.toggleMute) {
      dom.toggleMute.addEventListener('click', function () {
        const next = !GameState.getSnapshot().settings.muted;
        GameState.updateSetting('muted', next);
        if (dom.settingsFeedback) {
          dom.settingsFeedback.textContent = next ? 'All audio muted.' : 'Audio unmuted.';
        }
      });
    }

    [dom.btnVfxHigh, dom.btnVfxMedium, dom.btnVfxLow].forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener('click', function () {
        GameState.updateSetting('effectsQuality', btn.dataset.quality);
        showToast('Visual quality: ' + btn.dataset.quality.toUpperCase());
      });
    });

    if (dom.toggleReducedMotion) {
      dom.toggleReducedMotion.addEventListener('click', function () {
        const next = !GameState.getSnapshot().settings.reducedMotion;
        GameState.updateSetting('reducedMotion', next);
      });
    }

    if (dom.toggleParticles) {
      dom.toggleParticles.addEventListener('click', function () {
        const next = !(GameState.getSnapshot().settings.particlesEnabled !== false);
        GameState.updateSetting('particlesEnabled', next);
      });
    }

    if (dom.toggleHints) {
      dom.toggleHints.addEventListener('click', function () {
        const next = !(GameState.getSnapshot().settings.interactionHints !== false);
        GameState.updateSetting('interactionHints', next);
      });
    }

    if (dom.toggleShowObj) {
      dom.toggleShowObj.addEventListener('click', function () {
        const next = !(GameState.getSnapshot().settings.showObjectives !== false);
        GameState.updateSetting('showObjectives', next);
      });
    }

    if (dom.toggleAssist) {
      dom.toggleAssist.addEventListener('click', function () {
        const next = !(GameState.getSnapshot().settings.gameplayAssist !== false);
        GameState.updateSetting('gameplayAssist', next);
      });
    }

    // Phase 15 Pause Menu Actions
    if (dom.btnPauseResume) {
      dom.btnPauseResume.addEventListener('click', function () {
        if (dom.restartConfirmBox) setPanelVisible(dom.restartConfirmBox, false);
        GameState.setPaused(false);
      });
    }

    if (dom.btnPauseRestart) {
      dom.btnPauseRestart.addEventListener('click', function () {
        if (dom.restartConfirmBox) setPanelVisible(dom.restartConfirmBox, true);
      });
    }

    if (dom.btnCancelRestart) {
      dom.btnCancelRestart.addEventListener('click', function () {
        if (dom.restartConfirmBox) setPanelVisible(dom.restartConfirmBox, false);
      });
    }

    if (dom.btnConfirmRestart) {
      dom.btnConfirmRestart.addEventListener('click', function () {
        const lvl = GameState.getSnapshot().selectedLevel;
        activeNetwork = null;
        selectedComponentId = null;
        selectedObjectId = null;
        ensureNetworkForLevel(lvl);
        if (playerInstance) {
          playerInstance.reset({ x: 580, y: Player.WALKWAY_FLOOR_Y });
        }
        syncComponentPanel();
        syncObjectPanel();
        syncObjectivesPanel();
        if (dom.restartConfirmBox) setPanelVisible(dom.restartConfirmBox, false);
        GameState.setPaused(false);
        showToast('Level ' + Utils.padTwoDigits(lvl) + ' restarted');
        renderCurrentFrame();
      });
    }

    if (dom.btnPauseSettings) {
      dom.btnPauseSettings.addEventListener('click', function () {
        GameState.setMode(modes.SETTINGS, modes.ENVIRONMENT_PREVIEW);
      });
    }

    if (dom.btnPauseHowto) {
      dom.btnPauseHowto.addEventListener('click', function () {
        GameState.setMode(modes.HOW_TO_PLAY, modes.ENVIRONMENT_PREVIEW);
      });
    }

    if (dom.btnPauseMainmenu) {
      dom.btnPauseMainmenu.addEventListener('click', function () {
        selectedComponentId = null;
        selectedObjectId = null;
        puzzlePanelOpen = false;
        if (dom.restartConfirmBox) setPanelVisible(dom.restartConfirmBox, false);
        performAutoSave();
        GameState.setPaused(false);
        GameState.setMode(modes.MAIN_MENU, modes.MAIN_MENU);
        if (AudioMgr) AudioMgr.playBackgroundMusic('menu');
      });
    }

    if (dom.btnExportSave) {
      dom.btnExportSave.addEventListener('click', function () {
        if (!SaveSystem) return;
        const json = SaveSystem.exportSaveData();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'umbra-penumbra-save.json';
        a.click();
        URL.revokeObjectURL(url);
        showToast('Save exported as JSON');
      });
    }

    if (dom.btnImportSave && dom.inputImportSave) {
      dom.btnImportSave.addEventListener('click', function () {
        dom.inputImportSave.click();
      });
      dom.inputImportSave.addEventListener('change', function () {
        const file = dom.inputImportSave.files && dom.inputImportSave.files[0];
        if (!file || !SaveSystem) return;
        const reader = new FileReader();
        reader.onload = function () {
          const res = SaveSystem.importSaveData(String(reader.result || ''));
          if (res.ok) {
            fullSaveData = res.data;
            SaveSystem.restoreGameState(res.data, GameState);
            syncStatsPanel();
            showToast('Save imported successfully');
          } else {
            showToast(res.reason || 'Invalid save file');
          }
        };
        reader.readAsText(file);
        dom.inputImportSave.value = '';
      });
    }

    if (dom.btnDeleteSave) {
      dom.btnDeleteSave.addEventListener('click', function () {
        if (!SaveSystem) return;
        SaveSystem.deleteSaveData();
        fullSaveData = SaveSystem.createSaveData();
        syncStatsPanel();
        showToast('Save data cleared');
      });
    }

    // Unlock Web Audio cleanly after first user interaction
    function unlockAudioOnce() {
      if (AudioMgr) {
        AudioMgr.initializeAudio();
        AudioMgr.applySettings(GameState.getSnapshot().settings);
        const snap = GameState.getSnapshot();
        AudioMgr.playBackgroundMusic(
          snap.mode === modes.ENVIRONMENT_PREVIEW ? 'level-' + snap.selectedLevel : 'menu'
        );
      }
      global.removeEventListener('pointerdown', unlockAudioOnce);
      global.removeEventListener('keydown', unlockAudioOnce);
    }
    global.addEventListener('pointerdown', unlockAudioOnce, { once: true });
    global.addEventListener('keydown', unlockAudioOnce, { once: true });
  }

  function getActiveInteractable(snapshot, playerSnapshot) {
    if (!Environment || !playerSnapshot || snapshot.mode !== Config.MODES.ENVIRONMENT_PREVIEW) {
      return null;
    }
    return Environment.findNearestInteractable(
      snapshot.selectedLevel,
      playerSnapshot.x,
      playerSnapshot.y,
      Config.PLAYER_DEFAULTS.interactRadius
    );
  }

  function showAchievementToast(ach) {
    if (!dom.achToast || !ach) return;
    if (achTimeoutId !== null) {
      global.clearTimeout(achTimeoutId);
      achTimeoutId = null;
    }
    if (dom.achToastTitle) dom.achToastTitle.textContent = ach.title;
    if (dom.achToastDesc) dom.achToastDesc.textContent = ach.desc;
    if (AudioMgr) AudioMgr.playSoundEffect('stage_complete');
    setPanelVisible(dom.achToast, true);
    achTimeoutId = global.setTimeout(function () {
      setPanelVisible(dom.achToast, false);
      achTimeoutId = null;
    }, 3200);
  }

  function performAutoSave() {
    if (!SaveSystem) return;
    if (dom.saveStatusPill) dom.saveStatusPill.textContent = 'SAVING...';
    if (!fullSaveData) {
      fullSaveData = SaveSystem.loadGame() || SaveSystem.createSaveData();
    }
    const snap = GameState.getSnapshot();
    fullSaveData.currentLevel = snap.selectedLevel;
    fullSaveData.unlockedLevels = snap.unlockedLevels;
    fullSaveData.completedLevels = (snap.saveData && Array.isArray(snap.saveData.completedLevels))
      ? snap.saveData.completedLevels.slice()
      : fullSaveData.completedLevels;
    fullSaveData.settings = { ...snap.settings };

    const unlockedList = SaveSystem.checkAchievementConditions(fullSaveData);
    const res = SaveSystem.saveGame(fullSaveData);
    if (dom.saveStatusPill) {
      dom.saveStatusPill.textContent = res.ok ? 'SAVED' : 'SAVE FAILED';
    }
    if (unlockedList.length > 0) {
      showAchievementToast(unlockedList[0]);
    }
  }

  function syncStatsPanel() {
    if (!SaveSystem) return;
    const data = fullSaveData || SaveSystem.loadGame() || SaveSystem.createSaveData();
    const st = data.stats || {};
    const totalSec = Math.round(st.totalPlaytimeSeconds || 0);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;

    if (dom.recPlaytime) dom.recPlaytime.textContent = mins + 'm ' + secs + 's';
    if (dom.recLevels) dom.recLevels.textContent = (data.completedLevels ? data.completedLevels.length : 0) + ' / ' + Config.TOTAL_LEVELS;
    if (dom.recObjectives) dom.recObjectives.textContent = String(st.objectivesCompleted || 0);
    if (dom.recLatches) dom.recLatches.textContent = String(st.latchesActivated || 0);
    if (dom.recPuzzles) dom.recPuzzles.textContent = String(st.puzzlesCompleted || 0);

    const achs = Array.isArray(data.achievements) ? data.achievements : [];
    const unlockedCount = achs.filter(function (a) { return a.unlocked; }).length;
    if (dom.recAchievements) dom.recAchievements.textContent = unlockedCount + ' / ' + achs.length;

    if (dom.achievementsList) {
      const frag = document.createDocumentFragment();
      achs.forEach(function (a) {
        const li = document.createElement('li');
        li.className = 'ach-card' + (a.unlocked ? ' is-unlocked' : '');
        const t = document.createElement('span');
        t.className = 'ach-card-title';
        t.textContent = (a.unlocked ? '★ ' : '○ ') + a.title;
        const d = document.createElement('span');
        d.className = 'ach-card-desc';
        d.textContent = a.desc;
        li.appendChild(t);
        li.appendChild(d);
        frag.appendChild(li);
      });
      dom.achievementsList.innerHTML = '';
      dom.achievementsList.appendChild(frag);
    }

    if (dom.saveLastTime) {
      dom.saveLastTime.textContent = data.savedAt
        ? 'Last Saved: ' + new Date(data.savedAt).toLocaleString()
        : 'Last Saved: Never';
    }
    if (dom.saveCompletionPct) {
      const pct = Math.round(((data.completedLevels ? data.completedLevels.length : 0) / Config.TOTAL_LEVELS) * 100);
      dom.saveCompletionPct.textContent = 'Overall Completion: ' + pct + '%';
    }
  }

  function syncObjectivesPanel() {
    if (!Objectives || !activeNetwork || !Array.isArray(activeNetwork.objectives)) return;
    const status = Objectives.getLevelCompletionStatus(
      activeNetwork.objectives,
      activeNetwork,
      activeNetwork.latches
    );

    if (dom.objMissionTitle) {
      dom.objMissionTitle.textContent = Objectives.getMissionTitle(activeNetwork.levelNumber);
    }
    if (dom.objProgressText) {
      dom.objProgressText.textContent = status.percent + '% Complete (' + status.completedCount + '/' + status.totalCount + ')';
    }
    if (dom.objProgressFill) {
      dom.objProgressFill.style.width = status.percent + '%';
    }
    if (dom.objList) {
      const frag = document.createDocumentFragment();
      activeNetwork.objectives.forEach(function (obj) {
        const li = document.createElement('li');
        li.className = 'obj-item' + (obj.completed ? ' is-done' : '');

        const check = document.createElement('span');
        check.className = 'obj-check';
        check.textContent = obj.completed ? '✓' : '';

        const text = document.createElement('span');
        text.textContent = obj.title + ' (' + obj.progress + '/' + obj.required + ')';

        li.appendChild(check);
        li.appendChild(text);
        frag.appendChild(li);
      });
      dom.objList.innerHTML = '';
      dom.objList.appendChild(frag);
    }

    if (status.levelComplete && !levelCompletionShown) {
      levelCompletionShown = true;
      const lvl = activeNetwork.levelNumber;
      const stats = {
        objectivesCompleted: status.completedCount,
        totalObjectives: status.totalCount,
        latchesActivated: (activeNetwork.latches || []).filter(function (l) { return l.status === 'ACTIVATED'; }).length,
        timeSeconds: Math.round(levelElapsedSeconds),
        percent: status.percent
      };
      GameState.completeLevel(lvl, stats);
      if (fullSaveData && fullSaveData.stats) {
        fullSaveData.stats.levelsCompleted = (fullSaveData.stats.levelsCompleted || 0) + 1;
        fullSaveData.stats.objectivesCompleted = (fullSaveData.stats.objectivesCompleted || 0) + stats.objectivesCompleted;
        fullSaveData.stats.puzzlesCompleted = (fullSaveData.stats.puzzlesCompleted || 0) + 1;
        if (lvl >= Levels.getLevelCount()) {
          fullSaveData.stats.completedSessions = (fullSaveData.stats.completedSessions || 0) + 1;
        }
      }
      performAutoSave();

      const levelInfo = Levels.getLevelByNumber(lvl);
      const isFinal = lvl >= Levels.getLevelCount();
      if (dom.completeEyebrow) dom.completeEyebrow.textContent = isFinal ? 'Observatory Restored' : 'Chamber Synchronized';
      if (dom.completeTitle) dom.completeTitle.textContent = isFinal ? 'GAME COMPLETE' : 'LEVEL COMPLETE';
      if (dom.completeLevelName && levelInfo) dom.completeLevelName.textContent = levelInfo.code + ' – ' + levelInfo.title;
      if (dom.statObjectives) dom.statObjectives.textContent = stats.objectivesCompleted + ' / ' + stats.totalObjectives;
      if (dom.statLatches) dom.statLatches.textContent = String(stats.latchesActivated);
      if (dom.statTime) dom.statTime.textContent = stats.timeSeconds + 's';
      if (dom.statPercent) dom.statPercent.textContent = stats.percent + '%';
      if (dom.btnNextLevel) {
        const lbl = dom.btnNextLevel.querySelector('.menu-btn-label');
        if (lbl) lbl.textContent = isFinal ? 'FINISH' : 'NEXT LEVEL';
      }
      setPanelVisible(dom.completeModal, true);
    }
  }

  function renderCurrentFrame() {
    const snapshot = GameState.getSnapshot();
    const net = snapshot.mode === Config.MODES.ENVIRONMENT_PREVIEW
      ? ensureNetworkForLevel(snapshot.selectedLevel)
      : null;
    const playerSnapshot = playerInstance ? playerInstance.getSnapshot() : null;
    const activeInteractable = getActiveInteractable(snapshot, playerSnapshot);
    const objs = net && Array.isArray(net.interactiveObjects) ? net.interactiveObjects : null;
    Renderer.render(snapshot, elapsedRenderTime, playerSnapshot, activeInteractable, net, selectedComponentId, objs, selectedObjectId);
  }

  function handleResize() {
    if (resizeRafId !== null) return;
    resizeRafId = requestAnimationFrame(function () {
      resizeRafId = null;
      const dims = Renderer.resize();
      GameState.updateViewport(dims.width, dims.height, dims.dpr);
      renderCurrentFrame();
    });
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      lastTimestamp = 0;
    }
  }

  function renderFrame(timestamp) {
    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }

    const rawDelta = (timestamp - lastTimestamp) / 1000;
    const deltaSeconds = Utils.clamp(rawDelta, 0, Config.LOOP.maxDeltaSeconds);
    lastTimestamp = timestamp;

    const snapshot = GameState.getSnapshot();

    if (!snapshot.paused && snapshot.settings.animationsEnabled) {
      elapsedRenderTime += deltaSeconds;

      // Update real-time player movement in observatory view; idle-animate elsewhere
      if (playerInstance) {
        if (snapshot.mode === Config.MODES.ENVIRONMENT_PREVIEW && Environment) {
          playerInstance.update(
            deltaSeconds,
            Input.getSnapshot(),
            Environment.getPlayableBounds(),
            Environment.getObstacles()
          );
        } else {
          playerInstance.update(deltaSeconds);
        }
      }

      let net = null;
      if (snapshot.mode === Config.MODES.ENVIRONMENT_PREVIEW) {
        if (Lighting) {
          Lighting.updateLighting(deltaSeconds, snapshot.selectedLevel);
        }
        if (BimetallicNetwork) {
          net = ensureNetworkForLevel(snapshot.selectedLevel);
          if (net) {
            for (let i = 0; i < net.components.length; i += 1) {
              const comp = net.components[i];
              if (Lighting) {
                const zoneInfo = Lighting.getLightingZone(comp.x, comp.y);
                BimetallicNetwork.updateTemperature(comp, zoneInfo, deltaSeconds);
              }
              BimetallicNetwork.updateBimetallicComponent(comp, deltaSeconds);
            }
            net.validation = BimetallicNetwork.validateNetwork(net.components, net.connections);
            if (CircuitLatch && Array.isArray(net.latches)) {
              for (let i = 0; i < net.latches.length; i += 1) {
                const latch = net.latches[i];
                const comp = net.components[i];
                const prevStatus = latch.status;
                CircuitLatch.updateLatchStatus(latch, comp, comp.lightZone || 'UMBRA', net, deltaSeconds);
                if (prevStatus === 'ACTIVATING' && latch.status === 'ACTIVATED') {
                  if (fullSaveData && fullSaveData.stats) {
                    fullSaveData.stats.latchesActivated = (fullSaveData.stats.latchesActivated || 0) + 1;
                  }
                  performAutoSave();
                  showToast(latch.name + ' Activated!');
                }
              }
            }
            if (InteractiveObjects && Array.isArray(net.interactiveObjects)) {
              for (let k = 0; k < net.interactiveObjects.length; k += 1) {
                InteractiveObjects.updateInteractiveObject(
                  net.interactiveObjects[k],
                  deltaSeconds,
                  net.interactiveObjects,
                  Lighting
                );
              }
            }
            if (Objectives && Array.isArray(net.objectives)) {
              levelElapsedSeconds += deltaSeconds;
              if (fullSaveData && fullSaveData.stats) {
                fullSaveData.stats.totalPlaytimeSeconds += deltaSeconds;
              }
              Objectives.updateObjectiveProgress(net.objectives, net, net.latches);
              syncObjectivesPanel();
            }
            if (selectedComponentId) {
              syncComponentPanel();
            }
            if (AdvancedPuzzles && net.puzzle) {
              const completedStage = AdvancedPuzzles.updatePuzzleStage(net.puzzle, { network: net });
              if (completedStage) {
                if (AudioMgr) AudioMgr.playSoundEffect('stage_complete');
                showToast('Stage complete: ' + completedStage.name);
                if (net.puzzle.completed) {
                  if (AudioMgr) AudioMgr.playSoundEffect('level_complete');
                  showToast('Puzzle Complete: ' + net.puzzle.name + '!');
                }
              }
              if (puzzlePanelOpen) {
                syncPuzzlePanel();
              }
            }
            if (selectedObjectId) {
              syncObjectPanel();
            }
          }
        }
      }

      const playerSnapshot = playerInstance ? playerInstance.getSnapshot() : null;
      const activeInteractable = getActiveInteractable(snapshot, playerSnapshot);
      const objs = net && Array.isArray(net.interactiveObjects) ? net.interactiveObjects : null;
      GameState.recordFrame(deltaSeconds, elapsedRenderTime);
      Renderer.render(snapshot, elapsedRenderTime, playerSnapshot, activeInteractable, net, selectedComponentId, objs, selectedObjectId);
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function init() {
    cacheElements();

    if (!dom.canvas) {
      throw new Error('Missing required #game-canvas element in index.html');
    }

    buildLevelCards();
    buildEnvironmentSwitcher();

    // Place the observatory explorer on the open central walkway (y = 548)
    playerInstance = Player.create({ x: 580, y: Player.WALKWAY_FLOOR_Y });

    const dims = Renderer.init(dom.canvas);
    GameState.updateViewport(dims.width, dims.height, dims.dpr);

    Input.init(dom.canvas, {
      onKeyAction: handleKeyAction,
      onPointerClick: handleCanvasClick
    });
    bindUiEvents();

    unsubscribeState = GameState.subscribe(function (snapshot) {
      syncUi(snapshot);
      if (snapshot.paused || !snapshot.settings.animationsEnabled) {
        renderCurrentFrame();
      }
    });

    if (SaveSystem) {
      fullSaveData = SaveSystem.loadGame() || SaveSystem.createSaveData();
      SaveSystem.restoreGameState(fullSaveData, GameState);
    }

    GameState.markInitialized();
    syncUi(GameState.getSnapshot());
    renderCurrentFrame();

    global.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    lastTimestamp = 0;
    rafId = requestAnimationFrame(renderFrame);
  }

  function destroy() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (resizeRafId !== null) {
      cancelAnimationFrame(resizeRafId);
      resizeRafId = null;
    }
    if (toastTimeoutId !== null) {
      global.clearTimeout(toastTimeoutId);
      toastTimeoutId = null;
    }
    if (typeof unsubscribeState === 'function') {
      unsubscribeState();
      unsubscribeState = null;
    }
    Input.destroy();
    global.removeEventListener('resize', handleResize);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }

  namespace.App = Object.freeze({
    init,
    destroy
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
