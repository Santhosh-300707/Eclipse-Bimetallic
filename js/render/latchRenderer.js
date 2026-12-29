import { LATCH_STATES } from "../world/latch.js";

const STATE_COLORS = {
  [LATCH_STATES.LOCKED]: "#6b7796",
  [LATCH_STATES.READY]: "#f5c156",
  [LATCH_STATES.ACTIVATING]: "#5ce1e6",
  [LATCH_STATES.ACTIVATED]: "#72f5b4",
  [LATCH_STATES.FAILED]: "#ff5e57",
};

/**
 * Renders the circuit latch console with state ring, activation progress,
 * and 4 validation pips (T = Temp, A = Alignment, L = Lighting, N = Network).
 */
export function drawCircuitLatch(ctx, latch, profile, time) {
  if (!latch) return;

  const color = STATE_COLORS[latch.state] || profile.accent;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);

  ctx.save();
  ctx.translate(latch.x, latch.y);

  // Soft outer glow
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, latch.radius * 1.9);
  glow.addColorStop(0, `${color}${latch.state === LATCH_STATES.READY ? "55" : "33"}`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, latch.radius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Housing body
  ctx.fillStyle = "rgba(8, 12, 28, 0.9)";
  ctx.strokeStyle = color;
  ctx.lineWidth = latch.state === LATCH_STATES.READY ? 2.5 + pulse : 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, latch.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Activation progress arc
  if (latch.state === LATCH_STATES.ACTIVATING || latch.state === LATCH_STATES.ACTIVATED) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, latch.radius - 7, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * latch.progress);
    ctx.stroke();
  }

  // State label inside latch
  ctx.fillStyle = color;
  ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(latch.state, 0, 3);

  // 4 validation indicator pips: T / A / L / N
  const pips = [
    { key: "T", ok: latch.conditions.temperature },
    { key: "A", ok: latch.conditions.alignment },
    { key: "L", ok: latch.conditions.lighting },
    { key: "N", ok: latch.conditions.network },
  ];
  const spacing = 22;
  const startX = -((pips.length - 1) * spacing) * 0.5;

  pips.forEach((pip, idx) => {
    const px = startX + idx * spacing;
    const py = latch.radius + 14;
    ctx.fillStyle = pip.ok ? "#72f5b4" : "rgba(255, 255, 255, 0.18)";
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pip.ok ? "#060812" : "#9ba5c4";
    ctx.font = 'bold 8px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(pip.key, px, py + 3);
  });

  // Interact prompt
  if (latch.inRange && latch.state === LATCH_STATES.READY) {
    ctx.fillStyle = "#f5c156";
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText("[SPACE] ACTIVATE", 0, -latch.radius - 10);
  }

  ctx.restore();
}
