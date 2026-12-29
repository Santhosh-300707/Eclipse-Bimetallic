/**
 * Renders the original futuristic explorer character with
 * idle, walk, run, and interact animations.
 */
export function drawExplorer(ctx, player, zone, profile) {
  const animState = player.animState || "idle";
  const t = player.animTime || 0;
  const facing = player.facing || 1;

  const zoneAccentMap = {
    UMBRA: "#e6eeff",
    PENUMBRA: profile.accent,
    CORONA: "#ffd36e",
  };
  const accent = zoneAccentMap[zone] || profile.accent;

  // Animation parameters per state
  let bobY = 0;
  let lean = 0;
  let legSwing = 0;
  let armSwing = 0;
  let scarfWave = Math.sin(t) * 4;
  let showThruster = false;

  if (animState === "idle") {
    bobY = Math.sin(t) * 2.5;
    scarfWave = Math.sin(t * 1.1) * 5;
  } else if (animState === "walk") {
    bobY = Math.abs(Math.sin(t)) * -3.5;
    lean = 0.08;
    legSwing = Math.sin(t) * 0.45;
    armSwing = -Math.sin(t) * 0.38;
    scarfWave = Math.sin(t * 1.6) * 8;
  } else if (animState === "run") {
    bobY = Math.abs(Math.sin(t)) * -5.5;
    lean = 0.22;
    legSwing = Math.sin(t) * 0.78;
    armSwing = -Math.sin(t) * 0.68;
    scarfWave = Math.sin(t * 2.2) * 12;
    showThruster = true;
  } else if (animState === "interact") {
    bobY = -2 + Math.sin(t) * 1.5;
    lean = 0.1;
    armSwing = -0.95;
    scarfWave = Math.sin(t) * 6;
  }

  ctx.save();
  ctx.translate(player.x, player.y + bobY);

  // Expanding energy ring during interact animation
  if (animState === "interact") {
    const progress = 1 - (player.interactTimer || 0) / 0.55;
    const ringRadius = 18 + progress * 48;
    const ringAlpha = Math.max(0, 1 - progress) * 0.85;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = ringAlpha;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(facing * 14, -4, ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Flip horizontally based on facing direction
  ctx.scale(facing, 1);

  // Soft ground/ambient halo behind character
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 40);
  halo.addColorStop(0, `${accent}33`);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(lean);

  // Flowing eclipse scarf / cape
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.quadraticCurveTo(-24, -10 + scarfWave * 0.5, -34, 2 + scarfWave);
  ctx.quadraticCurveTo(-20, 8 + scarfWave * 0.4, -6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Run thruster flame
  if (showThruster) {
    ctx.fillStyle = "#ffd36e";
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(-28 - Math.random() * 8, 2);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Back leg
  ctx.save();
  ctx.translate(-3, 8);
  ctx.rotate(-legSwing);
  ctx.fillStyle = "#161f38";
  ctx.fillRect(-4, 0, 8, 16);
  ctx.fillStyle = accent;
  ctx.fillRect(-4, 13, 9, 3);
  ctx.restore();

  // Back arm
  ctx.save();
  ctx.translate(-6, -7);
  ctx.rotate(-armSwing);
  ctx.fillStyle = "#1e2948";
  ctx.fillRect(-3, 0, 6, 14);
  ctx.restore();

  // Backpack / Eclipse core pack
  ctx.fillStyle = "#101629";
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-14, -11, 8, 18, 3);
  ctx.fill();
  ctx.stroke();

  // Torso (bimetallic suit)
  ctx.fillStyle = "#222f52";
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-8, -12, 16, 22, 5);
  ctx.fill();
  ctx.stroke();

  // Chest core emblem
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(1, -2, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Front leg
  ctx.save();
  ctx.translate(3, 8);
  ctx.rotate(legSwing);
  ctx.fillStyle = "#2c3b66";
  ctx.fillRect(-4, 0, 8, 16);
  ctx.fillStyle = "#f7f9ff";
  ctx.fillRect(-4, 13, 10, 3);
  ctx.restore();

  // Helmet / Head
  ctx.fillStyle = "#f2f5ff";
  ctx.strokeStyle = "#11172b";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -21, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing futuristic visor
  ctx.fillStyle = "#0b1024";
  ctx.beginPath();
  ctx.roundRect(1, -25, 10, 7, 3);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(3, -23.5, 7, 3.5, 1.5);
  ctx.fill();

  // Front arm (reaches out during interact)
  ctx.save();
  ctx.translate(6, -7);
  ctx.rotate(armSwing);
  ctx.fillStyle = "#354678";
  ctx.fillRect(-3, 0, 6, 15);
  // Glowing glove tip on interact
  ctx.fillStyle = animState === "interact" ? accent : "#f7f9ff";
  ctx.beginPath();
  ctx.arc(0, 15, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}
