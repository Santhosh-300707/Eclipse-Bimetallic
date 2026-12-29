import { CONFIG } from "../core/config.js";

/**
 * Generates deterministic star positions for the background sky.
 */
function createStarfield(count = 72) {
  const stars = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rand() * CONFIG.WORLD.WIDTH,
      y: rand() * CONFIG.WORLD.HEIGHT,
      size: 0.9 + rand() * 1.8,
      twinklePhase: rand() * Math.PI * 2,
    });
  }
  return stars;
}

/**
 * Modular 2D Canvas renderer for UMBRA-PENUMBRA.
 */
export class Renderer {
  constructor(responsiveCanvas) {
    this.rc = responsiveCanvas;
    this.stars = createStarfield(80);
  }

  render(state) {
    const { ctx, viewWidth, viewHeight } = this.rc;

    // 1. Full-viewport background fill
    this.rc.beginFrame();
    ctx.fillStyle = CONFIG.COLORS.VOID;
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    // 2. Logical world space
    this.rc.beginWorld();
    this._drawStars(ctx, state.time);
    this._drawGrid(ctx);
    this._drawEclipse(ctx, state.eclipse, state.time);
    this._drawWorldBounds(ctx);
    this._drawPlayer(ctx, state.player, state.zone);
    this._drawDebugInfo(ctx, state);
    this.rc.endWorld();
  }

  _drawStars(ctx, time) {
    for (const star of this.stars) {
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.4 + star.twinklePhase));
      ctx.fillStyle = `rgba(238, 243, 250, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawGrid(ctx) {
    const step = 80;
    ctx.strokeStyle = CONFIG.COLORS.GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = 0; x <= CONFIG.WORLD.WIDTH; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CONFIG.WORLD.HEIGHT);
    }
    for (let y = 0; y <= CONFIG.WORLD.HEIGHT; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(CONFIG.WORLD.WIDTH, y);
    }
    ctx.stroke();
  }

  _drawEclipse(ctx, eclipse, time) {
    const { x, y, umbraRadius, penumbraRadius } = eclipse;

    // Outer corona glow
    const corona = ctx.createRadialGradient(x, y, umbraRadius * 0.9, x, y, penumbraRadius * 1.38);
    corona.addColorStop(0, "rgba(245, 185, 66, 0.22)");
    corona.addColorStop(0.45, "rgba(217, 123, 74, 0.10)");
    corona.addColorStop(1, "rgba(7, 9, 15, 0)");

    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(x, y, penumbraRadius * 1.38, 0, Math.PI * 2);
    ctx.fill();

    // Penumbra ring
    ctx.fillStyle = "rgba(28, 38, 59, 0.45)";
    ctx.beginPath();
    ctx.arc(x, y, penumbraRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(217, 123, 74, 0.45)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(x, y, penumbraRadius, time * 0.12, time * 0.12 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Umbra core
    ctx.fillStyle = CONFIG.COLORS.UMBRA;
    ctx.beginPath();
    ctx.arc(x, y, umbraRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(245, 185, 66, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, umbraRadius, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawWorldBounds(ctx) {
    ctx.strokeStyle = "rgba(201, 214, 232, 0.14)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, CONFIG.WORLD.WIDTH - 2, CONFIG.WORLD.HEIGHT - 2);
  }

  _drawPlayer(ctx, player, zone) {
    const colorMap = {
      UMBRA: CONFIG.COLORS.SILVER,
      PENUMBRA: CONFIG.COLORS.CORONA_COPPER,
      CORONA: CONFIG.COLORS.CORONA_GOLD,
    };
    const coreColor = colorMap[zone] || CONFIG.COLORS.SILVER;

    // Soft halo
    ctx.fillStyle = `${coreColor}33`;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Bimetallic body
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Inner rim
    ctx.strokeStyle = "#07090f";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius * 0.56, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawDebugInfo(ctx, state) {
    if (!state.debug.showInfo) return;
    ctx.fillStyle = "rgba(201, 214, 232, 0.45)";
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`FPS: ${state.debug.fps}  |  ZONE: ${state.zone}  |  MODE: ${state.mode}`, 16, CONFIG.WORLD.HEIGHT - 16);
  }
}
