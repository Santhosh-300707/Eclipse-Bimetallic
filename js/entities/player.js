import { CONFIG } from "../core/config.js";

/**
 * Updates player velocity, position, animation state, facing direction,
 * and interaction timer.
 */
export function updatePlayer(player, moveVector, dt, options = {}) {
  const { running = false, interactPressed = false } = options;

  // Ensure animation properties exist on any freshly reset player state
  if (typeof player.animTime !== "number") player.animTime = 0;
  if (typeof player.facing !== "number") player.facing = 1;
  if (typeof player.interactTimer !== "number") player.interactTimer = 0;
  if (!player.animState) player.animState = "idle";

  const isMoving = Math.hypot(moveVector.x, moveVector.y) > 0.05;
  const speedMult = isMoving && running ? 1.55 : 1.0;

  player.vx = moveVector.x * player.speed * speedMult;
  player.vy = moveVector.y * player.speed * speedMult;

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Horizontal facing direction
  if (moveVector.x > 0.05) player.facing = 1;
  else if (moveVector.x < -0.05) player.facing = -1;

  // Trigger interact animation pulse
  if (interactPressed && player.interactTimer <= 0) {
    player.interactTimer = 0.55;
  }

  if (player.interactTimer > 0) {
    player.interactTimer = Math.max(0, player.interactTimer - dt);
  }

  // Determine active animation state
  if (player.interactTimer > 0) {
    player.animState = "interact";
    player.animTime += dt * 4.5;
  } else if (isMoving && running) {
    player.animState = "run";
    player.animTime += dt * 11.5;
  } else if (isMoving) {
    player.animState = "walk";
    player.animTime += dt * 6.5;
  } else {
    player.animState = "idle";
    player.animTime += dt * 2.4;
  }

  // Keep player inside logical world bounds
  const minX = player.radius + 10;
  const maxX = CONFIG.WORLD.WIDTH - player.radius - 10;
  const minY = player.radius + 20;
  const maxY = CONFIG.WORLD.HEIGHT - player.radius - 10;

  if (player.x < minX) player.x = minX;
  if (player.x > maxX) player.x = maxX;
  if (player.y < minY) player.y = minY;
  if (player.y > maxY) player.y = maxY;
}
