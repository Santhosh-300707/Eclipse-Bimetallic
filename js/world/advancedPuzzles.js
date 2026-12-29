import { LATCH_STATES } from "./latch.js";

/**
 * Evaluates multi-stage advanced puzzles across all 5 levels:
 * combining thermal balance, light reflection, shadow alignment,
 * and circuit synchronization.
 */
export function evaluateAdvancedPuzzle(level, player, network, puzzleObjects, latch) {
  const lightSwitch = puzzleObjects?.find((o) => o.type === "light_switch");
  const mirror = puzzleObjects?.find((o) => o.type === "mirror");
  const circuitSwitch = puzzleObjects?.find((o) => o.type === "circuit_switch");
  const receiver = puzzleObjects?.find((o) => o.type === "light_receiver");

  const tempBalanced =
    typeof player.temperature === "number"
      ? player.temperature > 25 && player.temperature < 82
      : true;
  const lightAligned = Boolean(lightSwitch?.active && mirror?.aligned);
  const receiverPowered = Boolean(receiver?.powered);
  const circuitSynced = Boolean(circuitSwitch?.active && network?.complete);
  const latchActivated = Boolean(latch && latch.state === LATCH_STATES.ACTIVATED);

  let stages = [];

  if (level <= 1) {
    stages = [
      { id: "s1", label: "Thermal Alignment (Nodes)", done: Boolean(network?.complete) },
      { id: "s2", label: "Activate Circuit Latch", done: latchActivated },
    ];
  } else if (level === 2) {
    stages = [
      { id: "s1", label: "Reflect Light (SW-L + MIR-1)", done: lightAligned },
      { id: "s2", label: "Shadow Sync (3 Nodes)", done: Boolean(network?.complete) },
      { id: "s3", label: "Activate Circuit Latch", done: latchActivated },
    ];
  } else if (level === 3) {
    stages = [
      { id: "s1", label: "Power Receiver (RCV-1)", done: receiverPowered },
      { id: "s2", label: "Thermal Balance (4 Nodes)", done: Boolean(network?.complete && tempBalanced) },
      { id: "s3", label: "Activate Circuit Latch", done: latchActivated },
    ];
  } else if (level === 4) {
    stages = [
      { id: "s1", label: "Light & Relay Sync (RCV-1)", done: receiverPowered },
      { id: "s2", label: "Parallel Circuit Sync", done: circuitSynced },
      { id: "s3", label: "Activate Circuit Latch", done: latchActivated },
    ];
  } else {
    stages = [
      { id: "s1", label: "Full Light Chain (RCV-1)", done: receiverPowered },
      { id: "s2", label: "5-Node Eclipse Sync", done: circuitSynced && tempBalanced },
      { id: "s3", label: "Apex Latch Activation", done: latchActivated },
    ];
  }

  const completedStages = stages.filter((s) => s.done).length;
  const firstIncomplete = stages.findIndex((s) => !s.done);
  const currentStage = firstIncomplete === -1 ? stages.length : firstIncomplete + 1;

  return {
    level,
    stages,
    currentStage,
    completedStages,
    totalStages: stages.length,
    allSolved: completedStages === stages.length,
  };
}
