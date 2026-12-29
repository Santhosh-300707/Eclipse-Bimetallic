import { CONFIG } from "../core/config.js";
import { getEnvironmentProfile } from "../world/environments.js";
import { ObservatoryRenderer } from "./observatory.js";

/**
 * Modular 2D Canvas renderer for UMBRA-PENUMBRA.
 * Combines the futuristic observatory environment with the eclipse zones and entities.
 */
export class Renderer {
  constructor(responsiveCanvas) {
    this.rc = responsiveCanvas;
    this.observatory = new ObservatoryRenderer();
  }

  render(state) {
    const { ctx, viewWidth, viewHeight } = this.rc;
    const profile = getEnvironmentProfile(state.level || 1);

    // 1. Full-viewport outer fill matching active environment sky
    this.rc.beginFrame();
    ctx.fillStyle = profile.skyTop;
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    // 2. Logical 1280x720 world space
    this.rc.beginWorld();
    this.observatory.drawBackdrop(ctx, profile, state.time);
    this.observatory.drawArchitecture(ctx, profile, state.time);
    this._drawEclipse(ctx, state.eclipse, state.time, profile);
    this._drawWorldBounds(ctx, profile);
    this._drawPlayer(ctx, state.player, state.zone, profile);
    this._drawDebugInfo(ctx, state, profile);
    this.rc.endWorld();
  }

  _drawEclipse(ctx, eclipse, time, profile) {
    const { x, y, umbraRadius, penumbraRadius } = eclipse;

    // Outer corona glow
    const corona = ctx.createRadialGradient(x, y, umbraRadius * 0.9, x, y, penumbraRadius * 1.38);
    corona.addColorStop(0, profile.lightShaft);
    corona.addColorStop(0.5, profile.nebulaColor);
    corona.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(x, y, penumbraRadius * 1.38, 0, Math.PI * 2);
    ctx.fill();

    // Penumbra ring
    ctx.fillStyle = "rgba(18, 24, 46, 0.36)";
    ctx.beginPath();
    ctx.arc(x, y, penumbraRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = profile.domeRib;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(x, y, penumbraRadius, time * 0.12, time * 0.12 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Umbra core
    ctx.fillStyle = profile.skyTop;
    ctx.beginPath();
    ctx.arc(x, y, umbraRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = profile.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, umbraRadius, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawWorldBounds(ctx, profile) {
    ctx.strokeStyle = profile.domeRib;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, CONFIG.WORLD.WIDTH - 2, CONFIG.WORLD.HEIGHT - 2);
  }

  _drawPlayer(ctx, player, zone, profile) {
    const colorMap = {
      UMBRA: "#e6eeff",
      PENUMBRA: profile.accent,
      CORONA: "#ffd36e",
    };
    const coreColor = colorMap[zone] || profile.accent;

    // Soft halo
    ctx.fillStyle = `${coreColor}33`;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius * 1.75, 0, Math.PI * 2);
    ctx.fill();

    // Bimetallic body
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Inner rim
    ctx.strokeStyle = "#060812";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius * 0.56, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawDebugInfo(ctx, state, profile) {
    if (!state.debug.showInfo) return;
    ctx.fillStyle = "rgba(240, 245, 255, 0.55)";
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `FPS: ${state.debug.fps}  |  LVL ${state.level}: ${profile.name}  |  ZONE: ${state.zone}  |  MODE: ${state.mode}`,
      18,
      CONFIG.WORLD.HEIGHT - 16
    );
  }
}
