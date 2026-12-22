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
   * Architectural definitions for exactly 5 planned playable levels.
   * Level geometry, mechanisms, and objectives are intentionally empty in Phase 1.
   */
  const LEVEL_BLUEPRINTS = Utils.deepFreeze([
    {
      number: 1,
      id: 'level-01',
      code: 'NODE I',
      title: 'First Alignment',
      summary: 'Introductory network slot reserved for core movement and primary orientation.',
      status: 'pending',
      bounds: defaultBounds,
      spawn: { x: 240, y: 360 },
      entities: [],
      mechanisms: [],
      objectives: []
    },
    {
      number: 2,
      id: 'level-02',
      code: 'NODE II',
      title: 'Split Conduit',
      summary: 'Second network slot prepared for dual-path traversal and basic switching.',
      status: 'pending',
      bounds: defaultBounds,
      spawn: { x: 220, y: 500 },
      entities: [],
      mechanisms: [],
      objectives: []
    },
    {
      number: 3,
      id: 'level-03',
      code: 'NODE III',
      title: 'Thermal Bridge',
      summary: 'Third network slot structured for synchronized bimetallic relay interactions.',
      status: 'pending',
      bounds: defaultBounds,
      spawn: { x: 180, y: 360 },
      entities: [],
      mechanisms: [],
      objectives: []
    },
    {
      number: 4,
      id: 'level-04',
      code: 'NODE IV',
      title: 'Penumbra Relay',
      summary: 'Fourth network slot designed for multi-stage umbra and penumbra coordination.',
      status: 'pending',
      bounds: defaultBounds,
      spawn: { x: 200, y: 240 },
      entities: [],
      mechanisms: [],
      objectives: []
    },
    {
      number: 5,
      id: 'level-05',
      code: 'NODE V',
      title: 'Total Eclipse',
      summary: 'Final network slot reserved for the culminating full-network alignment.',
      status: 'pending',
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
