import { CONFIG } from "../core/config.js";
import { getDynamicSunBeam } from "../world/lighting.js";

/**
 * Renders dynamic sunlight beams, soft penumbra falloff,
 * and deep umbra shadow masking across the observatory.
 */
export function drawDynamicLighting(ctx, eclipse, profile, time) {
  const W = CONFIG.WORLD.WIDTH;
  const H = CONFIG.WORLD.HEIGHT;
  const beam = getDynamicSunBeam(time);

  ctx.save();

  // 1. Dynamic diagonal sunlight cone from the dome aperture
  const sunGrad = ctx.createLinearGradient(beam.sourceX, 0, beam.targetX, H);
  sunGrad.addColorStop(0, profile.lightShaft);
  sunGrad.addColorStop(0.55, "rgba(255, 224, 150, 0.05)");
  sunGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.moveTo(beam.sourceX - beam.spreadTop, 0);
  ctx.lineTo(beam.sourceX + beam.spreadTop, 0);
  ctx.lineTo(beam.targetX + beam.spreadBottom, H);
  ctx.lineTo(beam.targetX - beam.spreadBottom, H);
  ctx.closePath();
  ctx.fill();

  // 2. Ambient shadow veil outside the penumbra (gives strong contrast to light zones)
  const veil = ctx.createRadialGradient(
    eclipse.x,
    eclipse.y,
    eclipse.umbraRadius * 0.6,
    eclipse.x,
    eclipse.y,
    eclipse.penumbraRadius * 1.9
  );
  veil.addColorStop(0, "rgba(4, 6, 16, 0.56)");     // Deep umbra core shadow
  veil.addColorStop(0.38, "rgba(10, 14, 30, 0.24)"); // Penumbra transition
  veil.addColorStop(0.72, "rgba(245, 193, 86, 0.06)"); // Warm corona sunlight edge
  veil.addColorStop(1, "rgba(255, 214, 130, 0.02)");

  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, W, H);

  ctx.restore();
}
