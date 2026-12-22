(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;
  const Config = namespace.Config;

  if (!Utils || !Config) {
    throw new Error('Utils and Config must be loaded before levels.js');
  }

  const defaultBounds = {
    width: Config.CANVAS.logicalWidth,
    height: Config.CANVAS.logicalHeight
  };

  /**
   * Authoritative registry for exactly 5 playable levels.
   * Phase 2 defines the exact level identities and unlock defaults;
   * playable geometry, entities, and objectives arrive in Phase 3+.
   */
  const LEVEL_BLUEPRINTS = Utils.deepFreeze([
    {
      number: 1,
      id: 'level-01',
      code: 'LEVEL 01',
      title: 'THE AWAKENING',
      summary: 'Enter the outer observatory and establish your first alignment between light and shadow.',
      status: 'unlocked_preview',
      defaultUnlocked: true,
      bounds: defaultBounds,
      spawn: { x: 240, y: 360 },
      entities: [],
      mechanisms: [],
      objectives: []
    },
    {
      number: 2,
      id: 'level-02',
      code: 'LEVEL 02',
      title: 'SHADOW CHAMBER',
      summary: 'Navigate deep umbra corridors where obscured paths demand careful spatial timing.',
      status: 'locked',
      defaultUnlocked: false,
      bounds: defaultBounds,
      spawn: { x: 220, y: 500 },
      entities: [],
      mechanisms: [],
      objectives: []
    },
    {
      number: 3,
      id: 'level-03',
      code: 'LEVEL 03',
      title: 'SOLAR SHIFT',
      summary: 'Harness rotating apertures to redirect golden penumbra beams across bimetallic relays.',
      status: 'locked',
      defaultUnlocked: false,
      bounds: defaultBounds,
      spawn: { x: 180, y: 360 },
      entities: [],
      mechanisms: [],
      objectives: []
    },
    {
      number: 4,
      id: 'level-04',
      code: 'LEVEL 04',
      title: 'THE COMPLEX NETWORK',
      summary: 'Synchronize interconnected conduits spanning opposing shadow and sunlight zones.',
      status: 'locked',
      defaultUnlocked: false,
      bounds: defaultBounds,
      spawn: { x: 200, y: 240 },
      entities: [],
      mechanisms: [],
      objectives: []
    },
    {
      number: 5,
      id: 'level-05',
      code: 'LEVEL 05',
      title: 'FINAL OBSERVATORY',
      summary: 'Complete the grand zenith alignment inside the inner dome of the bimetallic network.',
      status: 'locked',
      defaultUnlocked: false,
      bounds: defaultBounds,
      spawn: { x: 640, y: 580 },
      entities: [],
      mechanisms: [],
      objectives: []
    }
  ]);

  if (LEVEL_BLUEPRINTS.length !== Config.TOTAL_LEVELS) {
    throw new Error(
      'Level registry mismatch: expected exactly ' +
        Config.TOTAL_LEVELS +
        ' levels, found ' +
        LEVEL_BLUEPRINTS.length
    );
  }

  function getLevelCount() {
    return LEVEL_BLUEPRINTS.length;
  }

  function isValidLevelNumber(levelNumber) {
    return (
      Number.isInteger(levelNumber) &&
      levelNumber >= 1 &&
      levelNumber <= LEVEL_BLUEPRINTS.length
    );
  }

  function getAllLevels() {
    return LEVEL_BLUEPRINTS;
  }

  function getLevelByNumber(levelNumber) {
    if (!isValidLevelNumber(levelNumber)) {
      return null;
    }
    return LEVEL_BLUEPRINTS[levelNumber - 1];
  }

  namespace.Levels = Object.freeze({
    getLevelCount,
    isValidLevelNumber,
    getAllLevels,
    getLevelByNumber
  });
})(window);
