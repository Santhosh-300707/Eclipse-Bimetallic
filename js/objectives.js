(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;

  if (!Utils) {
    throw new Error('Utils must be loaded before objectives.js');
  }

  const LEVEL_MISSIONS = Utils.deepFreeze({
    1: {
      title: 'The Awakening',
      objectives: [
        { id: 'l1-temp', title: 'Calibrate Thermal Range', desc: 'Bring a bimetallic latch into its optimal temperature range.', type: 'temperature' },
        { id: 'l1-latch', title: 'Activate First Latch', desc: 'Activate at least 1 circuit latch.', type: 'activate_latch', required: 1 }
      ]
    },
    2: {
      title: 'Shadow Chamber',
      objectives: [
        { id: 'l2-light', title: 'Observe Penumbra Zone', desc: 'Have a relay enter the PENUMBRA lighting zone.', type: 'lighting', targetZone: 'PENUMBRA' },
        { id: 'l2-latch', title: 'Energize Shadow Latches', desc: 'Activate at least 2 circuit latches.', type: 'activate_latch', required: 2 }
      ]
    },
    3: {
      title: 'Solar Shift',
      objectives: [
        { id: 'l3-align', title: 'Align Bimetallic Relays', desc: 'Achieve target alignment on all relays.', type: 'alignment' },
        { id: 'l3-latch', title: 'Activate All Latches', desc: 'Activate all circuit latches in the chamber.', type: 'activate_all' }
      ]
    },
    4: {
      title: 'The Complex Network',
      objectives: [
        { id: 'l4-net', title: 'Synchronize Network', desc: 'Connect all bimetallic relays simultaneously.', type: 'network' },
        { id: 'l4-latch', title: 'Lock All Circuit Latches', desc: 'Activate all circuit latches.', type: 'activate_all' }
      ]
    },
    5: {
      title: 'Final Observatory',
      objectives: [
        { id: 'l5-net', title: 'Grand Convergence', desc: 'Synchronize the entire observatory network.', type: 'network' },
        { id: 'l5-all', title: 'Activate Final Observatory', desc: 'Activate every circuit latch to complete the game.', type: 'activate_all' }
      ]
    }
  });

  function createObjective(cfg) {
    return {
      id: cfg.id,
      title: cfg.title,
      desc: cfg.desc,
      type: cfg.type,
      targetZone: cfg.targetZone || null,
      progress: 0,
      required: Utils.isFiniteNumber(cfg.required) ? cfg.required : 1,
      status: 'NOT_STARTED', // NOT_STARTED | IN_PROGRESS | COMPLETED | FAILED
      completed: false,
      completionMessage: cfg.title + ' completed.'
    };
  }

  function initializeLevelObjectives(levelNumber, network) {
    const mission = LEVEL_MISSIONS[levelNumber] || LEVEL_MISSIONS[1];
    const latchCount = (network && Array.isArray(network.components)) ? network.components.length : 1;

    return mission.objectives.map(function (obj) {
      const required = obj.type === 'activate_all' || obj.type === 'alignment'
        ? Math.max(1, latchCount)
        : (obj.required || 1);
      return createObjective({
        ...obj,
        required
      });
    });
  }

  function completeObjective(objective) {
    if (!objective) return;
    objective.progress = objective.required;
    objective.completed = true;
    objective.status = 'COMPLETED';
  }

  function checkObjectiveCompletion(objective) {
    return Boolean(objective && objective.completed);
  }

  function getObjectiveStatus(objective) {
    return objective ? objective.status : 'NOT_STARTED';
  }

  function updateObjectiveProgress(objectives, network, latches) {
    if (!Array.isArray(objectives) || !network) return;
    const comps = Array.isArray(network.components) ? network.components : [];
    const latchList = Array.isArray(latches) ? latches : [];
    const activatedCount = latchList.filter(function (l) {
      return l.status === 'ACTIVATED';
    }).length;
    const alignedCount = comps.filter(function (c) {
      return c.active;
    }).length;

    for (let i = 0; i < objectives.length; i += 1) {
      const obj = objectives[i];
      if (obj.completed) continue;

      let value = 0;
      if (obj.type === 'temperature') {
        value = comps.some(function (c) {
          return Math.abs(c.currentTemperature - c.targetTemperature) <= c.tempTolerance;
        }) ? 1 : 0;
      } else if (obj.type === 'lighting') {
        value = comps.some(function (c) {
          return c.lightZone === obj.targetZone;
        }) ? 1 : 0;
      } else if (obj.type === 'alignment') {
        value = alignedCount;
      } else if (obj.type === 'activate_latch' || obj.type === 'activate_all') {
        value = activatedCount;
      } else if (obj.type === 'network') {
        value = network.validation && network.validation.complete ? 1 : 0;
      }

      obj.progress = Math.min(obj.required, value);
      if (obj.progress >= obj.required) {
        completeObjective(obj);
      } else if (obj.progress > 0) {
        obj.status = 'IN_PROGRESS';
      }
    }
  }

  function getLevelCompletionStatus(objectives, network, latches) {
    const list = Array.isArray(objectives) ? objectives : [];
    const completedCount = list.filter(function (o) {
      return o.completed;
    }).length;
    const percent = list.length > 0 ? Math.round((completedCount / list.length) * 100) : 0;
    const allObjectivesDone = list.length > 0 && completedCount === list.length;
    const allLatchesActivated = Array.isArray(latches) && latches.length > 0 && latches.every(function (l) {
      return l.status === 'ACTIVATED';
    });

    return {
      completedCount,
      totalCount: list.length,
      percent,
      allObjectivesDone,
      allLatchesActivated,
      levelComplete: allObjectivesDone && allLatchesActivated
    };
  }

  function getMissionTitle(levelNumber) {
    const mission = LEVEL_MISSIONS[levelNumber] || LEVEL_MISSIONS[1];
    return mission.title;
  }

  namespace.Objectives = Object.freeze({
    LEVEL_MISSIONS,
    createObjective,
    initializeLevelObjectives,
    updateObjectiveProgress,
    completeObjective,
    checkObjectiveCompletion,
    getObjectiveStatus,
    getLevelCompletionStatus,
    getMissionTitle
  });
})(window);
