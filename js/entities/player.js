import { CONFIG } from "../core/config.js";
import { getObservatoryPlatforms, resolvePlatformCollisions } from "../world/collisions.js";

const ACCEL = 14;       // Velocity blend speed when moving
const DECEL = 11;       // Smooth damping speed when stopping
const RUN_MULT = 1.55;  // Speed multiplier while holding Shift

const SOLID_PLATFORMS = getObservatoryPlatforms();

/**
 * Updates player velocity with smooth acceleration/deceleration,
 * animation state, facing direction, collision detection, and screen boundaries.
 */
export function updatePlayer(player, moveVector, dt, options = {}) {
  const { running = false, interactPressed = false } = options;

  // Ensure animation & collision fields exist
  if (typeof player.animTime !== "number") player.animTime = 0;
  if (typeof player.facing !== "number") player.facing = 1;
  if (typeof player.interactTimer !== "number") player.interactTimer = 0;
  if (!player.animState) player.animState = "idle";

  const isMoving = Math.hypot(moveVector.x, moveVector.y) > 0.05;
  const targetSpeed = player.speed * (isMoving && running ? RUN_MULT : 1.0);
  const targetVx = moveVector.x * targetSpeed;
  const targetVy = moveVector.y * targetSpeed;

  // Smooth interpolation (frame-rate independent exponential smoothing)
  const blend = 1 - Math.exp(-(isMoving ? ACCEL : DECEL) * dt);
  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;

  // Snap tiny residual drift to zero
  if (!isMoving && Math.hypot(player.vx, player.vy) < 4) {
    player.vx = 0;
    player.vy = 0;
  }

  // Integrate position
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Resolve collisions against solid observatory platforms
  player.collisions = resolvePlatformCollisions(player, SOLID_PLATFORMS);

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
  const actualSpeed = Math.hypot(player.vx, player.vy);
  if (player.interactTimer > 0) {
    player.animState = "interact";
    player.animTime += dt * 4.5;
  } else if (actualSpeed > player.speed * 1.15 && running) {
    player.animState = "run";
    player.animTime += dt * 11.5;
  } else if (actualSpeed > 18) {
    player.animState = "walk";
    player.animTime += dt * 6.5;
  } else {
    player.animState = "idle";
    player.animTime += dt * 2.4;
  }

  // Keep player strictly inside logical screen boundaries
  const minX = player.radius + 10;
  const maxX = CONFIG.WORLD.WIDTH - player.radius - 10;
  const minY = player.radius + 26;
  const maxY = CONFIG.WORLD.HEIGHT - player.radius - 16;

  if (player.x < minX) {
    player.x = minX;
    if (player.vx < 0) player.vx = 0;
  } else if (player.x > maxX) {
    player.x = maxX;
    if (player.vx > 0) player.vx = 0;
  }

  if (player.y < minY) {
    player.y = minY;
    if (player.vy < 0) player.vy = 0;
  } else if (player.y > maxY) {
    player.y = maxY;
    if (player.vy > 0) player.vy = 0;
  }
}
