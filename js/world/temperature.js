import { getLightingAtPoint } from "./lighting.js";

/**
 * Five gameplay thermal states with distinct visual colors.
 */
export const TEMP_STATES = Object.freeze({
  COLD: Object.freeze({ id: "COLD", label: "COLD", color: "#7ec8ff" }),
  COOLING: Object.freeze({ id: "COOLING", label: "COOLING", color: "#5ce1e6" }),
  OPTIMAL: Object.freeze({ id: "OPTIMAL", label: "OPTIMAL", color: "#72f5b4" }),
  HEATING: Object.freeze({ id: "HEATING", label: "HEATING", color: "#f5c156" }),
  OVERHEATED: Object.freeze({ id: "OVERHEATED", label: "OVERHEATED", color: "#ff5e57" }),
});

/**
 * Level-specific ambient thermal offset (deg/sec).
 * Higher levels introduce slightly stronger solar/eclipse extremes.
 */
const LEVEL_THERMAL_MULT = [1.0, 1.15, 1.3, 1.4, 1.55];

/**
 * Classifies a temperature value (0..100) and rate of change into
 * one of the five required thermal states.
 */
export function classifyTempState(temp, deltaPerSec = 0) {
  if (temp <= 25) return TEMP_STATES.COLD;
  if (temp >= 82) return TEMP_STATES.OVERHEATED;
  if (temp >= 42 && temp <= 60 && Math.abs(deltaPerSec) < 2.2) return TEMP_STATES.OPTIMAL;
  if (deltaPerSec > 0.6) return TEMP_STATES.HEATING;
  if (deltaPerSec < -0.6) return TEMP_STATES.COOLING;
  return TEMP_STATES.OPTIMAL;
}

/**
 * Updates the player's suit temperature from dynamic eclipse lighting
 * and level environmental conditions.
 */
export function updatePlayerTemperature(player, eclipse, level, dt, time = 0) {
  if (typeof player.temperature !== "number") player.temperature = 50;

  const mult = LEVEL_THERMAL_MULT[Math.max(0, Math.min(LEVEL_THERMAL_MULT.length - 1, (level | 0) - 1))];
  const light = getLightingAtPoint(player.x, player.y, eclipse, time);

  // Subtle ambient drift toward neutral in penumbra, stronger in umbra/corona
  const ambientDrift = light.thermalDelta * mult;
  player.tempDelta = ambientDrift;
  player.temperature = Math.max(0, Math.min(100, player.temperature + ambientDrift * dt));

  const thermal = classifyTempState(player.temperature, ambientDrift);
  player.tempState = thermal.id;
  player.tempColor = thermal.color;

  return thermal;
}
