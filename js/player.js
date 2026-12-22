(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;
  const Config = namespace.Config;

  if (!Utils || !Config) {
    throw new Error('Utils and Config must be loaded before player.js');
  }

  /**
   * Player entity architectural skeleton.
   * Phase 1 holds validated data structures and lifecycle hooks only;
   * movement physics and bimetallic interactions begin in Phase 2.
   */
  function createPlayer(initialSpawn) {
    const defaults = Config.PLAYER_DEFAULTS;
    const spawn = initialSpawn || { x: defaults.spawnX, y: defaults.spawnY };

    const entity = {
      x: Utils.isFiniteNumber(spawn.x) ? spawn.x : defaults.spawnX,
      y: Utils.isFiniteNumber(spawn.y) ? spawn.y : defaults.spawnY,
      width: defaults.width,
      height: defaults.height,
      vx: 0,
      vy: 0,
      active: false
    };

    function setPosition(x, y) {
      if (Utils.isFiniteNumber(x)) entity.x = x;
      if (Utils.isFiniteNumber(y)) entity.y = y;
    }

    function reset(nextSpawn) {
      const target = nextSpawn || spawn;
      entity.x = Utils.isFiniteNumber(target.x) ? target.x : defaults.spawnX;
      entity.y = Utils.isFiniteNumber(target.y) ? target.y : defaults.spawnY;
      entity.vx = 0;
      entity.vy = 0;
      entity.active = false;
    }

    /**
     * Phase 2 lifecycle hook for player simulation.
     * Intentionally performs no fake movement in Phase 1.
     */
    function update(_deltaSeconds, _inputSnapshot, _bounds) {
      // Deferred to Phase 2.
    }

    function getSnapshot() {
      return {
        x: entity.x,
        y: entity.y,
        width: entity.width,
        height: entity.height,
        vx: entity.vx,
        vy: entity.vy,
        active: entity.active
      };
    }

    return Object.freeze({
      setPosition,
      reset,
      update,
      getSnapshot
    });
  }

  namespace.Player = Object.freeze({
    create: createPlayer
  });
})(window);
