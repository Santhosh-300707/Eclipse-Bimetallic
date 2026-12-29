import { CONFIG } from "../core/config.js";

/**
 * Computes the dynamic eclipse lighting state at any world coordinate.
 * Connects directly to the bimetallic temperature system.
 */
export function getLightingAtPoint(x, y, eclipse, time = 0) {
  const dx = x - eclipse.x;
  const dy = y - eclipse.y;
  const dist = Math.hypot(dx, dy);

  // Subtle dynamic sunlight shimmer
  const shimmer = 0.04 * Math.sin(time * 1.3 + x * 0.01);

  if (dist <= eclipse.umbraRadius) {
    // Deep umbra shadow: cold & dark
    const depth = 1 - dist / Math.max(1, eclipse.umbraRadius);
    const intensity = Math.max(0.05, 0.22 - depth * 0.14 + shimmer);
    return {
      zone: "UMBRA",
      intensity,
      thermalDelta: -(4.5 + depth * 4.0), // deg/sec cooling
    };
  }

  if (dist <= eclipse.penumbraRadius) {
    // Penumbra transition ring: smooth gradient between shadow and sunlight
    const t = (dist - eclipse.umbraRadius) / Math.max(1, eclipse.penumbraRadius - eclipse.umbraRadius);
    const intensity = Math.min(0.82, Math.max(0.22, 0.22 + t * 0.6 + shimmer));
    return {
      zone: "PENUMBRA",
      intensity,
      thermalDelta: (t - 0.5) * 3.0, // mild cool inside, mild warm outside
    };
  }

  // Direct corona sunlight: bright & hot
  const coronaBoost = Math.min(0.18, (dist - eclipse.penumbraRadius) / (CONFIG.WORLD.WIDTH * 0.5) * 0.18);
  const intensity = Math.min(1, 0.82 + coronaBoost + shimmer);
  return {
    zone: "CORONA",
    intensity,
    thermalDelta: 5.5 + coronaBoost * 18, // deg/sec heating
  };
}

/**
 * Computes the moving sunlight beam angle from the observatory dome slit.
 */
export function getDynamicSunBeam(time = 0) {
  const W = CONFIG.WORLD.WIDTH;
  const H = CONFIG.WORLD.HEIGHT;
  const sway = Math.sin(time * 0.28) * 32;
  return {
    sourceX: W * 0.5 + sway,
    sourceY: 0,
    targetX: W * 0.5 + sway * 1.8,
    targetY: H,
    spreadTop: 120,
    spreadBottom: 420,
  };
}
