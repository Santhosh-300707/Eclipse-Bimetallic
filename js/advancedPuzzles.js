(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;

  if (!Utils) {
    throw new Error('Utils must be loaded before advancedPuzzles.js');
  }

  const STORAGE_KEY = 'umbra_penumbra_puzzles_v1';

  /**
   * Progressive multi-stage puzzle configurations for all 5 levels.
   * Reuses real state from BimetallicNetwork (P6), Lighting (P7/8),
   * CircuitLatch (P9), Objectives (P10), and InteractiveObjects (P11).
   */
  const LEVEL_PUZZLE_CONFIGS = Utils.deepFreeze({
    1: {
      id: 'puzzle-01',
      name: 'First Calibration',
      type: 'THERMAL_BALANCE',
      difficulty: 'Introductory',
      description: 'Bring a bimetallic relay into thermal range, then lock the first circuit latch.',
      maxHints: 3,
      stages: [
        {
          id: 'p1-s1',
          name: 'Thermal Equilibrium',
          condition: 'temperature_any',
          hint: 'Open a Circuit Latch panel and adjust temperature closer to its target.',
          strongHint: 'Click a latch (or press SPACE nearby) and drag the slider to match the target temperature.'
        },
        {
          id: 'p1-s2',
          name: 'Primary Latch Lock',
          condition: 'latch_activated_count',
          required: 1,
          hint: 'Activate at least 1 circuit latch once all its conditions are green.',
          strongHint: 'Click ACTIVATE LATCH inside the component panel when status reads READY.'
        }
      ]
    },
    2: {
      id: 'puzzle-02',
      name: 'Shadow & Reflection',
      type: 'LIGHT_REFLECTION',
      difficulty: 'Moderate',
      description: 'Align the reflector mirror and harness penumbra lighting to energize the chamber.',
      maxHints: 3,
      stages: [
        {
          id: 'p2-s1',
          name: 'Mirror Alignment',
          condition: 'mirror_aligned',
          hint: 'Rotate the Reflector Mirror until its golden beam hits the receiver.',
          strongHint: 'Approach the Reflector Mirror, press SPACE, and rotate until state reads CONFIGURED.'
        },
        {
          id: 'p2-s2',
          name: 'Optical Sensor Check',
          condition: 'receiver_lit',
          hint: 'Confirm the Light Receiver detects the beam.',
          strongHint: 'Wait for sunlight or keep the mirror aligned so the receiver shows BEAM HIT.'
        }
      ]
    },
    3: {
      id: 'puzzle-03',
      name: 'Solar Equilibrium',
      type: 'SHADOW_ALIGNMENT',
      difficulty: 'Challenging',
      description: 'Balance dynamic heating and cooling to align every relay in the chamber.',
      maxHints: 3,
      stages: [
        {
          id: 'p3-s1',
          name: 'Thermal Control Trim',
          condition: 'thermal_panel_used',
          hint: 'Interact with the Thermal Control Panel to trim temperature.',
          strongHint: 'Approach the Thermal Control Panel, press SPACE, and click Heat or Cool.'
        },
        {
          id: 'p3-s2',
          name: 'Full Relay Alignment',
          condition: 'all_relays_aligned',
          hint: 'Bring all bimetallic relays into their target alignment windows.',
          strongHint: 'Use the component sliders to align each latch inside its golden target bar.'
        }
      ]
    },
    4: {
      id: 'puzzle-04',
      name: 'Circuit Synchronization',
      type: 'CIRCUIT_SYNC',
      difficulty: 'Advanced',
      description: 'Close the circuit switches, synchronize the network, and lock all latches.',
      maxHints: 2,
      stages: [
        {
          id: 'p4-s1',
          name: 'Close Conduit Switches',
          condition: 'all_switches_on',
          hint: 'Enable all Circuit Control Switches on the walkway.',
          strongHint: 'Interact with both West and East Circuit Switches to turn them ON.'
        },
        {
          id: 'p4-s2',
          name: 'Network Synchronization',
          condition: 'network_complete',
          hint: 'Ensure all bimetallic relays are active and connected.',
          strongHint: 'Align every relay so glowing golden conduits link the entire network.'
        },
        {
          id: 'p4-s3',
          name: 'Lock All Latches',
          condition: 'all_latches_activated',
          hint: 'Activate every circuit latch in the observatory.',
          strongHint: 'Click ACTIVATE LATCH on each READY latch until all are ACTIVATED.'
        }
      ]
    },
    5: {
      id: 'puzzle-05',
      name: 'Grand Convergence',
      type: 'INTEGRATED_NETWORK',
      difficulty: 'Master',
      description: 'Combine reflection, switches, thermal balance, and full circuit activation.',
      maxHints: 2,
      stages: [
        {
          id: 'p5-s1',
          name: 'Optical Alignment',
          condition: 'mirror_aligned',
          hint: 'Align the Primary Reflector Mirror with the Observatory Receiver.',
          strongHint: 'Rotate the Primary Reflector Mirror until its state reads CONFIGURED.'
        },
        {
          id: 'p5-s2',
          name: 'Synchronize Observatory',
          condition: 'network_complete',
          hint: 'Align all bimetallic relays to complete the grand network.',
          strongHint: 'Match each relay temperature to its target to illuminate every conduit.'
        },
        {
          id: 'p5-s3',
          name: 'Final Observatory Lock',
          condition: 'all_latches_activated',
          hint: 'Activate every circuit latch to complete the game.',
          strongHint: 'Activate all READY latches inside their component control panels.'
        }
      ]
    }
  });

  function initializePuzzleStages(stageConfigs) {
    const list = Array.isArray(stageConfigs) ? stageConfigs : [];
    return list.map(function (st, idx) {
      return {
        id: st.id,
        name: st.name,
        condition: st.condition,
        required: Utils.isFiniteNumber(st.required) ? st.required : 1,
        hint: st.hint || 'Inspect the observatory mechanisms.',
        strongHint: st.strongHint || st.hint || '',
        status: idx === 0 ? 'AVAILABLE' : 'LOCKED',
        completed: false,
        progressText: 'Waiting'
      };
    });
  }

  function createAdvancedPuzzle(levelNumber) {
    const cfg = LEVEL_PUZZLE_CONFIGS[levelNumber] || LEVEL_PUZZLE_CONFIGS[1];
    const stages = initializePuzzleStages(cfg.stages);
    return {
      id: cfg.id,
      levelNumber,
      name: cfg.name,
      type: cfg.type,
      difficulty: cfg.difficulty,
      description: cfg.description,
      maxHints: cfg.maxHints,
      hintsUsed: 0,
      lastHint: '',
      stages,
      currentStageIndex: 0,
      status: 'IN_PROGRESS', // LOCKED | AVAILABLE | IN_PROGRESS | WAITING_FOR_CONDITION | STAGE_COMPLETED | COMPLETED | FAILED
      completed: false
    };
  }

  function checkPuzzleConditions(stage, context) {
    if (!stage || !context) return { met: false, text: 'Unavailable' };
    const net = context.network;
    const comps = (net && Array.isArray(net.components)) ? net.components : [];
    const latches = (net && Array.isArray(net.latches)) ? net.latches : [];
    const objs = (net && Array.isArray(net.interactiveObjects)) ? net.interactiveObjects : [];

    if (stage.condition === 'temperature_any') {
      const ok = comps.some(function (c) {
        return Math.abs(c.currentTemperature - c.targetTemperature) <= c.tempTolerance;
      });
      return { met: ok, text: ok ? 'Optimal range reached' : 'Adjust relay temperature' };
    }

    if (stage.condition === 'latch_activated_count') {
      const count = latches.filter(function (l) { return l.status === 'ACTIVATED'; }).length;
      const req = stage.required || 1;
      return { met: count >= req, text: count + ' / ' + req + ' latches active' };
    }

    if (stage.condition === 'mirror_aligned') {
      const mirrors = objs.filter(function (o) { return o.type === 'reflector_mirror'; });
      const ok = mirrors.length > 0 && mirrors.every(function (m) { return m.angleIndex === m.targetAngleIndex; });
      return { met: ok, text: ok ? 'Mirror aligned' : 'Rotate mirror to target' };
    }

    if (stage.condition === 'receiver_lit') {
      const recs = objs.filter(function (o) { return o.type === 'light_receiver'; });
      const ok = recs.length > 0 && recs.every(function (r) { return r.receivingLight; });
      return { met: ok, text: ok ? 'Beam hit verified' : 'Awaiting light beam' };
    }

    if (stage.condition === 'thermal_panel_used') {
      const panels = objs.filter(function (o) { return o.type === 'thermal_panel'; });
      const ok = panels.some(function (p) { return p.state === 'ACTIVE' || p.state === 'CONFIGURED'; });
      return { met: ok, text: ok ? 'Thermal trim applied' : 'Use Thermal Control Panel' };
    }

    if (stage.condition === 'all_relays_aligned') {
      const active = comps.filter(function (c) { return c.active; }).length;
      const ok = comps.length > 0 && active === comps.length;
      return { met: ok, text: active + ' / ' + comps.length + ' relays aligned' };
    }

    if (stage.condition === 'all_switches_on') {
      const switches = objs.filter(function (o) { return o.type === 'circuit_switch'; });
      const on = switches.filter(function (s) { return s.enabled; }).length;
      const ok = switches.length > 0 && on === switches.length;
      return { met: ok, text: on + ' / ' + switches.length + ' switches ON' };
    }

    if (stage.condition === 'network_complete') {
      const ok = Boolean(net && net.validation && net.validation.complete);
      return { met: ok, text: ok ? 'Network synchronized' : 'Complete relay connections' };
    }

    if (stage.condition === 'all_latches_activated') {
      const count = latches.filter(function (l) { return l.status === 'ACTIVATED'; }).length;
      const ok = latches.length > 0 && count === latches.length;
      return { met: ok, text: count + ' / ' + latches.length + ' latches activated' };
    }

    return { met: false, text: 'Pending condition' };
  }

  function validatePuzzleStage(puzzle, stageIndex, context) {
    if (!puzzle || !Array.isArray(puzzle.stages)) return { met: false, text: 'Invalid stage' };
    const stage = puzzle.stages[stageIndex];
    if (!stage) return { met: false, text: 'Missing stage' };
    return checkPuzzleConditions(stage, context);
  }

  function completePuzzleStage(puzzle, stageIndex) {
    if (!puzzle || !puzzle.stages[stageIndex]) return false;
    const stage = puzzle.stages[stageIndex];
    if (stage.completed) return false;
    stage.completed = true;
    stage.status = 'STAGE_COMPLETED';
    stage.progressText = 'Completed';

    const nextIdx = stageIndex + 1;
    if (nextIdx < puzzle.stages.length) {
      puzzle.currentStageIndex = nextIdx;
      puzzle.stages[nextIdx].status = 'AVAILABLE';
      puzzle.status = 'IN_PROGRESS';
    } else {
      completeAdvancedPuzzle(puzzle);
    }
    savePuzzleState(puzzle);
    return true;
  }

  function completeAdvancedPuzzle(puzzle) {
    if (!puzzle) return;
    puzzle.completed = true;
    puzzle.status = 'COMPLETED';
    savePuzzleState(puzzle);
  }

  function resetPuzzleStage(puzzle, stageIndex) {
    if (!puzzle || !puzzle.stages[stageIndex]) return false;
    const stage = puzzle.stages[stageIndex];
    stage.completed = false;
    stage.status = stageIndex === puzzle.currentStageIndex ? 'AVAILABLE' : 'LOCKED';
    stage.progressText = 'Waiting';
    puzzle.completed = false;
    puzzle.status = 'IN_PROGRESS';
    savePuzzleState(puzzle);
    return true;
  }

  function updatePuzzleStage(puzzle, context) {
    if (!puzzle || puzzle.completed) return null;
    const stage = puzzle.stages[puzzle.currentStageIndex];
    if (!stage || stage.completed) return null;

    const check = validatePuzzleStage(puzzle, puzzle.currentStageIndex, context);
    stage.progressText = check.text;

    if (check.met) {
      completePuzzleStage(puzzle, puzzle.currentStageIndex);
      return stage;
    }
    stage.status = 'WAITING_FOR_CONDITION';
    return null;
  }

  function requestHint(puzzle) {
    if (!puzzle) return '';
    if (puzzle.completed) return 'Puzzle already completed!';
    const stage = puzzle.stages[puzzle.currentStageIndex];
    if (!stage) return '';
    if (puzzle.hintsUsed >= puzzle.maxHints) {
      return 'No hints remaining for this puzzle.';
    }
    puzzle.hintsUsed += 1;
    puzzle.lastHint = puzzle.hintsUsed >= 2 ? stage.strongHint : stage.hint;
    savePuzzleState(puzzle);
    return puzzle.lastHint;
  }

  function savePuzzleState(puzzle) {
    if (!puzzle) return;
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      const store = raw ? JSON.parse(raw) : {};
      store[puzzle.id] = {
        currentStageIndex: puzzle.currentStageIndex,
        completed: puzzle.completed,
        hintsUsed: puzzle.hintsUsed,
        completedStageIds: puzzle.stages.filter(function (s) { return s.completed; }).map(function (s) { return s.id; })
      };
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_err) {
      // Ignore storage failures gracefully
    }
  }

  function restorePuzzleState(puzzle) {
    if (!puzzle) return puzzle;
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return puzzle;
      const store = JSON.parse(raw);
      const saved = store && store[puzzle.id];
      if (!saved || typeof saved !== 'object') return puzzle;

      const doneIds = Array.isArray(saved.completedStageIds) ? saved.completedStageIds : [];
      puzzle.stages.forEach(function (st) {
        if (doneIds.indexOf(st.id) !== -1) {
          st.completed = true;
          st.status = 'STAGE_COMPLETED';
          st.progressText = 'Completed';
        }
      });

      puzzle.hintsUsed = Utils.isFiniteNumber(saved.hintsUsed)
        ? Math.min(puzzle.maxHints, Math.max(0, saved.hintsUsed))
        : 0;
      puzzle.currentStageIndex = Utils.clamp(
        Utils.isFiniteNumber(saved.currentStageIndex) ? saved.currentStageIndex : 0,
        0,
        Math.max(0, puzzle.stages.length - 1)
      );
      if (saved.completed) {
        puzzle.completed = true;
        puzzle.status = 'COMPLETED';
      } else if (puzzle.stages[puzzle.currentStageIndex]) {
        puzzle.stages[puzzle.currentStageIndex].status = 'AVAILABLE';
      }
    } catch (_err) {
      // Ignore corrupted data safely
    }
    return puzzle;
  }

  namespace.AdvancedPuzzles = Object.freeze({
    LEVEL_PUZZLE_CONFIGS,
    createAdvancedPuzzle,
    initializePuzzleStages,
    updatePuzzleStage,
    validatePuzzleStage,
    checkPuzzleConditions,
    completePuzzleStage,
    completeAdvancedPuzzle,
    resetPuzzleStage,
    requestHint,
    savePuzzleState,
    restorePuzzleState
  });
})(window);
