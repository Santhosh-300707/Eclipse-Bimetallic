import { CONFIG } from "../core/config.js";

/**
 * Updates player velocity, position, and world boundary clamping.
 */
export function updatePlayer(player, moveVector, dt) {
  player.vx = moveVector.x * player.speed;
  player.vy = moveVector.y * player.speed;

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Keep player inside logical world bounds
  const minX = player.radius;
  const maxX = CONFIG.WORLD.WIDTH - player.radius;
  const minY = player.radius;
  const maxY = CONFIG.WORLD.HEIGHT - player.radius;

  if (player.x < minX) player.x = minX;
  if (player.x > maxX) player.x = maxX;
  if (player.y < minY) player.y = minY;
  if (player.y > maxY) player.y = maxY;
}
