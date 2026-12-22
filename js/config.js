(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;

  if (!Utils) {
    throw new Error('UmbraPenumbra.Utils must be loaded before config.js');
  }

  const Config = Utils.deepFreeze({
    TITLE: 'UMBRA – PENUMBRA',
    SUBTITLE: 'BIMETALLIC NETWORK',
    VERSION: '1.7.0',
    PHASE: 17,
    TOTAL_LEVELS: 5,

    CANVAS: {
      elementId: 'game-canvas',
      logicalWidth: 1280,
      logicalHeight: 720,
      maxDpr: 2,
      compactBreakpoint: 640,
      desktopSplitBreakpoint: 980
    },

    LOOP: {
      maxDeltaSeconds: 0.05,
      metricsSampleIntervalMs: 500
    },

    STORAGE_KEYS: {
      settings: 'umbra_penumbra_settings_v1',
      saveData: 'umbra_penumbra_save_v1'
    },

    DEFAULT_SETTINGS: {
      soundEnabled: true,
      musicEnabled: true,
      animationsEnabled: true,
      musicVolume: 0.45,
      soundVolume: 0.65,
      muted: false,
      effectsQuality: 'high',
      reducedMotion: false,
      particlesEnabled: true,
      interactionHints: true,
      showObjectives: true,
      gameplayAssist: true
    },

    COLORS: {
      deepNavy: '#0B1020',
      darkPurple: '#211638',
      gold: '#F5C76A',
      softWhite: '#F5F5F7',
      mutedGrey: '#A7A9B5',

      // Derived translucent tokens for observatory canvas rendering
      skyMid: '#13112B',
      horizonMist: 'rgba(33, 22, 56, 0.72)',
      domeDark: '#0C0F1E',
      domeMid: '#17142C',
      domeUmbra: '#070A16',
      domeRim: 'rgba(245, 199, 106, 0.42)',
      domeRib: 'rgba(167, 169, 181, 0.14)',
      ringMuted: 'rgba(167, 169, 181, 0.16)',
      ringGold: 'rgba(245, 199, 106, 0.28)',
      bracket: 'rgba(245, 199, 106, 0.24)'
    },

    MODES: {
      BOOT: 'BOOT',
      MAIN_MENU: 'MAIN_MENU',
      LEVEL_SELECT: 'LEVEL_SELECT',
      HOW_TO_PLAY: 'HOW_TO_PLAY',
      SETTINGS: 'SETTINGS',
      CREDITS: 'CREDITS',
      STATS: 'STATS',
      SESSION_READY: 'SESSION_READY',
      ENVIRONMENT_PREVIEW: 'ENVIRONMENT_PREVIEW'
    },

    // Structural player defaults prepared for movement & interaction
    PLAYER_DEFAULTS: {
      width: 44,
      height: 72,
      spawnX: 580,
      spawnY: 548,
      walkSpeed: 210,
      runSpeed: 345,
      interactRadius: 78
    }
  });

  namespace.Config = Config;
})(window);
