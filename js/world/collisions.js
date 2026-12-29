import { CONFIG } from "../core/config.js";

/**
 * Returns the solid platform rectangles in the observatory environment
 * matching the visual layout in ObservatoryRenderer.
 */
export function getObservatoryPlatforms() {
  const W = CONFIG.WORLD.WIDTH;
  const H = CONFIG.WORLD.HEIGHT;

  return [
    { id: "left-mid", x: W * 0.08, y: H * 0.62, w: 200, h: 18 },
    { id: "right-mid", x: W * 0.76, y: H * 0.62, w: 200, h: 18 },
    { id: "left-high", x: W * 0.14, y: H * 0.44, w: 150, h: 14 },
    { id: "right-high", x: W * 0.74, y: H * 0.44, w: 150, h: 14 },
    { id: "center-low", x: W * 0.39, y: H * 0.70, w: 280, h: 16 },
  ];
}

/**
 * Resolves circle-vs-AABB collisions for the player against solid rectangles.
 * Returns an array of ids the player collided with this tick.
 */
export function resolvePlatformCollisions(player, rects) {
  const hits = [];
  const r = player.radius;

  for (const rect of rects) {
    const closestX = Math.max(rect.x, Math.min(player.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(player.y, rect.y + rect.h));

    const dx = player.x - closestX;
    const dy = player.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < r * r) {
      hits.push(rect.id);
      const dist = Math.sqrt(distSq);

      if (dist > 0.0001) {
        const overlap = r - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        player.x += nx * overlap;
        player.y += ny * overlap;

        // Remove velocity component pushing into the surface
        const vn = player.vx * nx + player.vy * ny;
        if (vn < 0) {
          player.vx -= vn * nx;
          player.vy -= vn * ny;
        }
      } else {
        // Fallback if center is strictly inside rectangle
        player.y = rect.y - r;
        if (player.vy > 0) player.vy = 0;
      }
    }
  }

  return hits;
}
