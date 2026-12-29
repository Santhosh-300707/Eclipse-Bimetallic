/**
 * Renders interactive bimetallic nodes, thermal bending strips,
 * target alignment indicators, connection conduits, and interact prompts.
 */
export function drawBimetallicNetwork(ctx, network, profile, time) {
  if (!network || !Array.isArray(network.nodes)) return;

  const nodeMap = new Map(network.nodes.map((n) => [n.id, n]));

  // 1. Draw conduits/connections first
  for (const node of network.nodes) {
    for (const targetId of node.connectsTo) {
      const target = nodeMap.get(targetId);
      if (!target) continue;

      const isPowered = node.active && target.active;
      ctx.save();
      ctx.strokeStyle = isPowered ? profile.accent : "rgba(200, 212, 240, 0.22)";
      ctx.lineWidth = isPowered ? 4 : 2;
      if (!isPowered) {
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -time * 18;
      }

      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // 2. Draw each bimetallic node
  for (const node of network.nodes) {
    const tempRatio = node.temperature / 100;
    const coldColor = "#7ec8ff";
    const hotColor = "#ff9152";
    const statusColor = node.active ? "#ffd36e" : node.aligned ? "#72f5b4" : "#9ba5c4";

    ctx.save();
    ctx.translate(node.x, node.y);

    // Outer status ring
    ctx.fillStyle = "rgba(10, 14, 28, 0.85)";
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = node.active ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Target alignment bracket
    ctx.save();
    ctx.rotate(node.targetAngle);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(22, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Physical bimetallic strip bending with temperature
    ctx.save();
    ctx.rotate(node.bendAngle);
    // Cold layer (silver/blue)
    ctx.fillStyle = coldColor;
    ctx.fillRect(-20, -5, 40, 5);
    // Hot layer (copper/gold)
    ctx.fillStyle = hotColor;
    ctx.fillRect(-20, 0, 40, 5);
    ctx.restore();

    // Center pivot pin
    ctx.fillStyle = node.active ? "#ffd36e" : "#f7f9ff";
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Temperature bar beneath node
    const barW = 46;
    const barH = 5;
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fillRect(-barW * 0.5, node.radius + 8, barW, barH);
    ctx.fillStyle = tempRatio > 0.55 ? hotColor : tempRatio < 0.45 ? coldColor : "#f5c156";
    ctx.fillRect(-barW * 0.5, node.radius + 8, barW * tempRatio, barH);

    // Node ID label
    ctx.fillStyle = "rgba(240, 245, 255, 0.72)";
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(node.id, 0, -node.radius - 8);

    // Interact prompt when player is nearby
    if (node.inRange && !node.aligned) {
      ctx.fillStyle = profile.accent;
      ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
      ctx.fillText("[SPACE] TUNE", 0, node.radius + 26);
    }

    ctx.restore();
  }
}
