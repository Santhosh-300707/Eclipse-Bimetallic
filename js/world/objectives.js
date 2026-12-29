import { LATCH_STATES } from "./latch.js";

export const TOTAL_LEVELS = 5;

export const LEVEL_TITLES = Object.freeze({
  1: "THE AWAKENING",
  2: "SHADOW CHAMBER",
  3: "SOLAR SHIFT",
  4: "THE COMPLEX NETWORK",
  5: "FINAL OBSERVATORY",
});

/**
 * Computes live objective status for the current level.
 */
export function evaluateObjectives(level, network, latch, advancedPuzzle = null) {
  const totalNodes = network ? network.totalCount : 0;
  const alignedNodes = network ? network.nodes.filter((n) => n.aligned).length : 0;
  const activeNodes = network ? network.activeCount : 0;

  const alignDone = totalNodes > 0 && alignedNodes === totalNodes;
  const networkDone = Boolean(network && network.complete);
  const latchDone = Boolean(latch && latch.state === LATCH_STATES.ACTIVATED);

  const items = advancedPuzzle && Array.isArray(advancedPuzzle.stages)
    ? advancedPuzzle.stages.map((s) => ({ id: s.id, label: s.label, done: s.done }))
    : [
        {
          id: "align",
          label: `Align bimetallic strips (${alignedNodes}/${totalNodes})`,
          done: alignDone,
        },
        {
          id: "network",
          label: `Power full network (${activeNodes}/${totalNodes})`,
          done: networkDone,
        },
        {
          id: "latch",
          label: "Activate circuit latch",
          done: latchDone,
        },
      ];

  const completedCount = items.filter((item) => item.done).length;
  return {
    level,
    title: LEVEL_TITLES[level] || `LEVEL ${level}`,
    items,
    completedCount,
    totalCount: items.length,
    allComplete: advancedPuzzle ? advancedPuzzle.allSolved : latchDone && networkDone,
  };
}
