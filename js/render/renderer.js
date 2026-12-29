import { CONFIG } from "../core/config.js";
import { getEnvironmentProfile } from "../world/environments.js";
import { ObservatoryRenderer } from "./observatory.js";
import { drawExplorer } from "./playerRenderer.js";
import { drawBimetallicNetwork } from "./bimetallicRenderer.js";
import { drawDynamicLighting } from "./lightingRenderer.js";
import { drawCircuitLatch } from "./latchRenderer.js";
import { drawPuzzleObjects } from "./puzzleRenderer.js";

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
    drawDynamicLighting(ctx, state.eclipse, profile, state.time);
    this._drawEclipse(ctx, state.eclipse, state.time, profile);
    drawBimetallicNetwork(ctx, state.network, profile, state.time);
    drawPuzzleObjects(ctx, state.puzzleObjects, profile, state.time);
    drawCircuitLatch(ctx, state.latch, profile, state.time);
    this._drawWorldBounds(ctx, profile);
    this._drawPlayer(ctx, state.player, state.zone, profile);
    if (state.effects) state.effects.draw(ctx);
    this._drawTemperatureGauge(ctx, state.player);
    this._drawObjectives(ctx, state.objectives);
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
    drawExplorer(ctx, player, zone, profile);
  }

  _drawTemperatureGauge(ctx, player) {
    const temp = typeof player.temperature === "number" ? player.temperature : 50;
    const stateLabel = player.tempState || "OPTIMAL";
    const color = player.tempColor || "#72f5b4";

    const x = 18;
    const y = CONFIG.WORLD.HEIGHT - 68;
    const barW = 190;
    const barH = 10;

    ctx.save();
    ctx.fillStyle = "rgba(8, 12, 26, 0.78)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 8, y - 22, barW + 16, 44, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`TEMP: ${Math.round(temp)}°  •  ${stateLabel}`, x, y - 7);

    // Track
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(x, y, barW, barH);

    // Fill
    ctx.fillStyle = color;
    ctx.fillRect(x, y, barW * (temp / 100), barH);
    ctx.restore();
  }

  _drawObjectives(ctx, objectives) {
    if (!objectives || !Array.isArray(objectives.items)) return;

    const x = 18;
    const y = 78;
    const panelW = 248;
    const panelH = 28 + objectives.items.length * 22;

    ctx.save();
    ctx.fillStyle = "rgba(8, 12, 26, 0.78)";
    ctx.strokeStyle = objectives.allComplete ? "#72f5b4" : "rgba(245, 193, 86, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, panelW, panelH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f5c156";
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`OBJECTIVES  (${objectives.completedCount}/${objectives.totalCount})`, x + 12, y + 18);

    objectives.items.forEach((item, idx) => {
      const rowY = y + 38 + idx * 22;
      ctx.fillStyle = item.done ? "#72f5b4" : "#cbd5f5";
      ctx.font = '11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${item.done ? "✓" : "○"}  ${item.label}`, x + 12, rowY);
    });

    ctx.restore();
  }

  _drawDebugInfo(ctx, state, profile) {
    if (!state.debug.showInfo) return;
    ctx.fillStyle = "rgba(240, 245, 255, 0.55)";
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      `FPS: ${state.debug.fps}  |  LVL ${state.level}: ${profile.name}  |  ZONE: ${state.zone}  |  ANIM: ${state.player.animState || "idle"}  |  MODE: ${state.mode}`,
      18,
      CONFIG.WORLD.HEIGHT - 16
    );
  }
}
