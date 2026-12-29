/**
 * Renders the 5 interactive puzzle objects:
 * light switch, reflector mirror, thermal panel, circuit switch, and light receiver.
 */
export function drawPuzzleObjects(ctx, objects, profile, time) {
  if (!Array.isArray(objects)) return;

  const lightSwitch = objects.find((o) => o.type === "light_switch");
  const mirror = objects.find((o) => o.type === "mirror");
  const receiver = objects.find((o) => o.type === "light_receiver");

  // Draw light beam from switch -> mirror (-> receiver when aligned)
  if (lightSwitch && lightSwitch.active && mirror) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 218, 118, 0.72)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lightSwitch.x, lightSwitch.y);
    ctx.lineTo(mirror.x, mirror.y);
    ctx.stroke();

    if (mirror.aligned && receiver) {
      ctx.strokeStyle = "rgba(114, 245, 180, 0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(mirror.x, mirror.y);
      ctx.lineTo(receiver.x, receiver.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const obj of objects) {
    ctx.save();
    ctx.translate(obj.x, obj.y);

    const isLit = Boolean(obj.active || obj.aligned || obj.powered);
    const stroke = obj.powered
      ? "#72f5b4"
      : obj.active || obj.aligned
        ? profile.accent
        : "#6b7796";

    // Base housing
    ctx.fillStyle = "rgba(10, 14, 28, 0.88)";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = isLit ? 2.8 : 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, obj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Type-specific glyph
    if (obj.type === "light_switch") {
      ctx.fillStyle = obj.active ? "#ffd36e" : "#4b5570";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.type === "mirror") {
      ctx.save();
      ctx.rotate((obj.angle * Math.PI) / 4);
      ctx.strokeStyle = obj.aligned ? "#72f5b4" : "#c9d6e8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.restore();
    } else if (obj.type === "thermal_panel") {
      const color = obj.mode === "HEAT" ? "#ff9152" : "#7ec8ff";
      ctx.fillStyle = obj.active ? color : "rgba(255,255,255,0.2)";
      ctx.fillRect(-10, -10, 20, 20);
      if (obj.active) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 4);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.3 + pulse * 0.3;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, obj.radius + 8 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else if (obj.type === "circuit_switch") {
      ctx.strokeStyle = obj.active ? "#5ce1e6" : "#6b7796";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(obj.active ? 10 : -2, obj.active ? -6 : -8);
      ctx.stroke();
    } else if (obj.type === "light_receiver") {
      ctx.fillStyle = obj.powered ? "#72f5b4" : "#25304d";
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(11, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-11, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Compact label below
    ctx.fillStyle = "rgba(240, 245, 255, 0.7)";
    ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(obj.id, 0, obj.radius + 14);

    // Interact prompt
    if (obj.inRange && obj.type !== "light_receiver") {
      ctx.fillStyle = profile.accent;
      ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
      ctx.fillText("[SPACE]", 0, -obj.radius - 8);
    }

    ctx.restore();
  }
}
