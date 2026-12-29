import { CONFIG } from "../core/config.js";

/**
 * Procedural starfield generator with deterministic layout.
 */
function createStars(count = 110) {
  const stars = [];
  let seed = 7331;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rand() * CONFIG.WORLD.WIDTH,
      y: rand() * CONFIG.WORLD.HEIGHT * 0.72,
      size: 0.7 + rand() * 2.0,
      phase: rand() * Math.PI * 2,
      speed: 0.8 + rand() * 1.6,
    });
  }
  return stars;
}

/**
 * Renders the futuristic observatory architecture:
 * sky gradient, nebula haze, twinkling stars, arched windows,
 * curved dome with aperture slit, volumetric light shafts,
 * elevated walkways, and bimetallic platforms.
 */
export class ObservatoryRenderer {
  constructor() {
    this.stars = createStars(110);
  }

  drawBackdrop(ctx, profile, time) {
    const W = CONFIG.WORLD.WIDTH;
    const H = CONFIG.WORLD.HEIGHT;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, profile.skyTop);
    sky.addColorStop(1, profile.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Nebula glow behind the dome aperture
    const nebula = ctx.createRadialGradient(W * 0.5, H * 0.28, 30, W * 0.5, H * 0.32, W * 0.52);
    nebula.addColorStop(0, profile.nebulaColor);
    nebula.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (const star of this.stars) {
      const alpha = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(time * star.speed + star.phase));
      ctx.fillStyle = profile.starTint.replace(/[\d.]+\)$/, `${alpha.toFixed(3)})`);
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawArchitecture(ctx, profile, time) {
    const W = CONFIG.WORLD.WIDTH;
    const H = CONFIG.WORLD.HEIGHT;

    // 1. Volumetric light shafts streaming through the dome slit
    this._drawLightShafts(ctx, profile, W, H, time);

    // 2. Curved observatory dome & ribs
    this._drawDome(ctx, profile, W, H);

    // 3. Panoramic arched observation windows along the horizon wall
    this._drawWindows(ctx, profile, W, H);

    // 4. Lower metallic walkway deck with railings
    this._drawWalkways(ctx, profile, W, H);

    // 5. Elevated bimetallic platforms
    this._drawPlatforms(ctx, profile, W, H);
  }

  _drawLightShafts(ctx, profile, W, H, time) {
    const sway = Math.sin(time * 0.28) * 18;
    const topLeft = W * 0.42 + sway;
    const topRight = W * 0.58 + sway;

    const grad = ctx.createLinearGradient(W * 0.5, 0, W * 0.5, H * 0.9);
    grad.addColorStop(0, profile.lightShaft);
    grad.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(topLeft, 0);
    ctx.lineTo(topRight, 0);
    ctx.lineTo(W * 0.78 + sway * 1.6, H);
    ctx.lineTo(W * 0.22 + sway * 1.6, H);
    ctx.closePath();
    ctx.fill();
  }

  _drawDome(ctx, profile, W, H) {
    ctx.save();

    // Left dome shell
    ctx.fillStyle = profile.domeFill;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W * 0.34, 0);
    ctx.quadraticCurveTo(W * 0.22, H * 0.22, 0, H * 0.46);
    ctx.closePath();
    ctx.fill();

    // Right dome shell
    ctx.beginPath();
    ctx.moveTo(W, 0);
    ctx.lineTo(W * 0.66, 0);
    ctx.quadraticCurveTo(W * 0.78, H * 0.22, W, H * 0.46);
    ctx.closePath();
    ctx.fill();

    // Dome structural ribs
    ctx.strokeStyle = profile.domeRib;
    ctx.lineWidth = 2;

    const ribOffsets = [0.22, 0.28, 0.34];
    for (const r of ribOffsets) {
      ctx.beginPath();
      ctx.moveTo(W * r, 0);
      ctx.quadraticCurveTo(W * (r - 0.1), H * 0.2, 0, H * (0.28 + (0.34 - r) * 1.4));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(W * (1 - r), 0);
      ctx.quadraticCurveTo(W * (1 - r + 0.1), H * 0.2, W, H * (0.28 + (0.34 - r) * 1.4));
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawWindows(ctx, profile, W, H) {
    const windowTop = H * 0.48;
    const windowBottom = H * 0.78;
    const panelCount = 5;
    const gap = 22;
    const marginX = 56;
    const totalWidth = W - marginX * 2;
    const panelWidth = (totalWidth - gap * (panelCount - 1)) / panelCount;

    for (let i = 0; i < panelCount; i += 1) {
      const x = marginX + i * (panelWidth + gap);
      const radius = 26;

      ctx.fillStyle = profile.windowTint;
      ctx.strokeStyle = profile.domeRib;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(x, windowBottom);
      ctx.lineTo(x, windowTop + radius);
      ctx.quadraticCurveTo(x, windowTop, x + radius, windowTop);
      ctx.lineTo(x + panelWidth - radius, windowTop);
      ctx.quadraticCurveTo(x + panelWidth, windowTop, x + panelWidth, windowTop + radius);
      ctx.lineTo(x + panelWidth, windowBottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawWalkways(ctx, profile, W, H) {
    const deckY = H * 0.78;
    const deckH = H - deckY;

    // Main observatory floor walkway
    ctx.fillStyle = profile.walkwayColor;
    ctx.fillRect(0, deckY, W, deckH);

    // Top illuminated trim line
    ctx.fillStyle = profile.platformTrim;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, deckY, W, 3);
    ctx.globalAlpha = 1;

    // Perspective floor seams
    ctx.strokeStyle = profile.domeRib;
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i += 1) {
      const topX = (W / 8) * i;
      const bottomX = W * 0.5 + (topX - W * 0.5) * 1.45;
      ctx.beginPath();
      ctx.moveTo(topX, deckY);
      ctx.lineTo(bottomX, H);
      ctx.stroke();
    }

    // Minimalist glass railing posts
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 2;
    const railY = deckY - 28;
    ctx.beginPath();
    ctx.moveTo(0, railY);
    ctx.lineTo(W, railY);
    ctx.stroke();

    for (let x = 80; x < W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, deckY);
      ctx.lineTo(x, railY);
      ctx.stroke();
    }
  }

  _drawPlatforms(ctx, profile, W, H) {
    const platforms = [
      { x: W * 0.08, y: H * 0.62, w: 200, h: 18 },
      { x: W * 0.76, y: H * 0.62, w: 200, h: 18 },
      { x: W * 0.14, y: H * 0.44, w: 150, h: 14 },
      { x: W * 0.74, y: H * 0.44, w: 150, h: 14 },
      { x: W * 0.39, y: H * 0.70, w: 280, h: 16 },
    ];

    for (const p of platforms) {
      // Soft under-glow
      ctx.fillStyle = profile.lightShaft;
      ctx.fillRect(p.x + 12, p.y + p.h, p.w - 24, 16);

      // Platform side bevel
      ctx.fillStyle = profile.platformSide;
      ctx.fillRect(p.x, p.y + 4, p.w, p.h);

      // Platform top surface
      ctx.fillStyle = profile.platformTop;
      ctx.fillRect(p.x, p.y, p.w, 8);

      // Luminous front trim
      ctx.fillStyle = profile.platformTrim;
      ctx.fillRect(p.x, p.y, p.w, 2.5);
    }
  }
}
