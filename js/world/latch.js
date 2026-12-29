import { CONFIG } from "../core/config.js";
import { getLightingAtPoint } from "./lighting.js";

/**
 * Valid circuit latch states.
 */
export const LATCH_STATES = Object.freeze({
  LOCKED: "LOCKED",
  READY: "READY",
  ACTIVATING: "ACTIVATING",
  ACTIVATED: "ACTIVATED",
  FAILED: "FAILED",
});

/**
 * Creates a fresh circuit latch positioned in the observatory.
 */
export function createCircuitLatch(level = 1) {
  return {
    id: `LATCH-${level}`,
    x: CONFIG.WORLD.WIDTH * 0.5,
    y: CONFIG.WORLD.HEIGHT * 0.24,
    radius: 36,
    state: LATCH_STATES.LOCKED,
    progress: 0,       // 0..1 while ACTIVATING
    failTimer: 0,      // cooldown after FAILED
    inRange: false,
    conditions: {
      temperature: false,
      alignment: false,
      lighting: false,
      network: false,
    },
  };
}

/**
 * Evaluates temperature, alignment, lighting, and network conditions,
 * and drives the LOCKED -> READY -> ACTIVATING -> ACTIVATED / FAILED state machine.
 */
export function updateCircuitLatch(latch, player, network, eclipse, dt, interactPressed, time = 0) {
  if (!latch || !network) return;

  // Validate all 4 conditions
  const tempOk =
    typeof player.temperature === "number"
      ? player.temperature > 25 && player.temperature < 82
      : true;
  const alignmentOk = network.nodes.every((n) => n.aligned);
  const light = getLightingAtPoint(latch.x, latch.y, eclipse, time);
  const lightingOk = light.zone !== "UMBRA";
  const networkOk = Boolean(network.complete);

  latch.conditions.temperature = tempOk;
  latch.conditions.alignment = alignmentOk;
  latch.conditions.lighting = lightingOk;
  latch.conditions.network = networkOk;

  const allValid = tempOk && alignmentOk && lightingOk && networkOk;

  // Player interaction range
  const distPlayer = Math.hypot(player.x - latch.x, player.y - latch.y);
  latch.inRange = distPlayer <= latch.radius + player.radius + 54;

  // Already permanently activated for this level
  if (latch.state === LATCH_STATES.ACTIVATED) {
    latch.progress = 1;
    return;
  }

  // Handle FAILED cooldown
  if (latch.state === LATCH_STATES.FAILED) {
    latch.failTimer = Math.max(0, latch.failTimer - dt);
    if (latch.failTimer <= 0) {
      latch.state = allValid ? LATCH_STATES.READY : LATCH_STATES.LOCKED;
      latch.progress = 0;
    }
    return;
  }

  // Handle ACTIVATING charge cycle
  if (latch.state === LATCH_STATES.ACTIVATING) {
    if (!allValid) {
      latch.state = LATCH_STATES.FAILED;
      latch.failTimer = 1.1;
      latch.progress = 0;
      return;
    }
    latch.progress = Math.min(1, latch.progress + dt * 0.9);
    if (latch.progress >= 1) {
      latch.state = LATCH_STATES.ACTIVATED;
    }
    return;
  }

  // LOCKED <-> READY transitions
  if (allValid) {
    latch.state = LATCH_STATES.READY;
    if (latch.inRange && interactPressed) {
      latch.state = LATCH_STATES.ACTIVATING;
      latch.progress = 0;
    }
  } else {
    latch.state = LATCH_STATES.LOCKED;
    if (latch.inRange && interactPressed) {
      latch.state = LATCH_STATES.FAILED;
      latch.failTimer = 0.85;
      latch.progress = 0;
    }
  }
}
