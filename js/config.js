(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;

  if (!Utils) {
    throw new Error('UmbraPenumbra.Utils must be loaded before config.js');
  }

  const Config = Utils.deepFreeze({
    TITLE: 'UMBRA–PENUMBRA',
    SUBTITLE: 'BIMETALLIC NETWORK',
    VERSION: '0.1.0',
    PHASE: 1,
    TOTAL_LEVELS: 5,

    CANVAS: {
      elementId: 'game-canvas',
      logicalWidth: 1280,
      logicalHeight: 720,
      maxDpr: 2,
      compactBreakpoint: 640
    },

    LOOP: {
      maxDeltaSeconds: 0.05,
      metricsSampleIntervalMs: 500
    },

    COLORS: {
      deepNavy: '#0B1020',
      darkPurple: '#211638',
      gold: '#F5C76A',
      softWhite: '#F5F5F7',
      mutedGrey: '#A7A9B5',

      // Derived translucent tokens for canvas rendering
      gridLine: 'rgba(167, 169, 181, 0.06)',
      gridMajor: 'rgba(245, 199, 106, 0.09)',
      ringMuted: 'rgba(167, 169, 181, 0.22)',
      ringGold: 'rgba(245, 199, 106, 0.36)',
      goldGlowStrong: 'rgba(245, 199, 106, 0.55)',
      goldGlowSoft: 'rgba(245, 199, 106, 0.14)',
      purpleGlow: 'rgba(33, 22, 56, 0.85)',
      nodeInactiveFill: 'rgba(11, 16, 32, 0.88)',
      starlight: 'rgba(245, 245, 247, 0.55)',
      bracket: 'rgba(245, 199, 106, 0.32)'
    },

    MODES: {
      BOOT: 'BOOT',
      TITLE: 'TITLE',
      LEVEL_SELECT: 'LEVEL_SELECT',
      CANVAS_VIEW: 'CANVAS_VIEW'
    },

    // Structural player defaults prepared for Phase 2 implementation
    PLAYER_DEFAULTS: {
      width: 32,
      height: 32,
      spawnX: 640,
      spawnY: 360
    }
  });

  namespace.Config = Config;
})(window);
