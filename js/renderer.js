(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Config = namespace.Config;
  const Utils = namespace.Utils;
  const Levels = namespace.Levels;
  const Environment = namespace.Environment;

  if (!Config || !Utils || !Levels) {
    throw new Error('Config, Utils, and Levels must be loaded before renderer.js');
  }

  let canvas = null;
  let ctx = null;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let currentDpr = 1;
  let stars = [];
  let motes = [];

  function generateStars(count) {
    const rand = Utils.createSeededRandom(20261222);
    const items = [];
    for (let i = 0; i < count; i += 1) {
      const bright = rand() > 0.9;
      items.push({
        nx: rand(),
        ny: rand() * 0.84,
        radius: bright ? 1.25 + rand() * 1.15 : 0.45 + rand() * 0.95,
        baseAlpha: bright ? 0.55 + rand() * 0.35 : 0.14 + rand() * 0.38,
        twinkleSpeed: 0.4 + rand() * 1.1,
        twinklePhase: rand() * Math.PI * 2,
        warm: rand() > 0.68,
        bright
      });
    }
    return items;
  }

  function generateDustMotes(count) {
    const rand = Utils.createSeededRandom(733105);
    const items = [];
    for (let i = 0; i < count; i += 1) {
      items.push({
        beamOffset: (rand() - 0.5) * 0.92,
        progress: rand(),
        speed: 0.018 + rand() * 0.028,
        swayAmp: 4 + rand() * 11,
        swaySpeed: 0.45 + rand() * 0.9,
        swayPhase: rand() * Math.PI * 2,
        radius: 0.8 + rand() * 1.8,
        alpha: 0.18 + rand() * 0.48
      });
    }
    return items;
  }

  function init(canvasElement) {
    if (!canvasElement) {
      throw new Error('Renderer.init requires a valid canvas element');
    }
    const context = canvasElement.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Unable to acquire 2D rendering context');
    }

    canvas = canvasElement;
    ctx = context;
    stars = generateStars(110);
    motes = generateDustMotes(34);
    return resize();
  }

  function resize() {
    if (!canvas || !ctx) {
      return { width: 0, height: 0, dpr: 1 };
    }

    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || global.innerWidth));
    const height = Math.max(1, Math.round(rect.height || global.innerHeight));
    const dpr = Utils.getClampedDpr(Config.CANVAS.maxDpr);

    viewportWidth = width;
    viewportHeight = height;
    currentDpr = dpr;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    return { width, height, dpr };
  }

  function getLayoutMetrics(width, height) {
    const isSplitDesktop = width >= Config.CANVAS.desktopSplitBreakpoint;
    const domeCenterX = isSplitDesktop ? width * 0.68 : width * 0.5;
    const domeBaseY = height * (isSplitDesktop ? 0.8 : 0.84);
    const domeRadius = Utils.clamp(
      Math.min(width * (isSplitDesktop ? 0.25 : 0.4), height * 0.36),
      115,
      280
    );

    // Light source positioned cleanly below the top bar and right of dome zenith
    const sunX = domeCenterX + domeRadius * 0.88;
    const sunY = Math.max(height * 0.23, domeBaseY - domeRadius * 1.68);

    return {
      isSplitDesktop,
      domeCenterX,
      domeBaseY,
      domeRadius,
      sunX,
      sunY
    };
  }

  function drawSkyAndNebula(width, height, layout, elapsedTime) {
    const colors = Config.COLORS;
    const pulse = 0.92 + 0.08 * Math.sin(elapsedTime * 0.35);

    // Base twilight sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, colors.deepNavy);
    sky.addColorStop(0.56, colors.skyMid);
    sky.addColorStop(1, colors.darkPurple);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Soft atmospheric nebula bloom behind the dome
    const nebulaRadius = Math.max(width, height) * 0.62;
    const nebula = ctx.createRadialGradient(
      layout.domeCenterX,
      layout.domeBaseY - layout.domeRadius * 0.6,
      layout.domeRadius * 0.15,
      layout.domeCenterX,
      layout.domeBaseY - layout.domeRadius * 0.6,
      nebulaRadius
    );
    nebula.addColorStop(0, 'rgba(62, 41, 102, 0.42)');
    nebula.addColorStop(0.45, 'rgba(33, 22, 56, 0.28)');
    nebula.addColorStop(1, 'rgba(11, 16, 32, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, width, height);

    // Warm penumbra sky glow around the eclipse light source
    const glowRadius = layout.domeRadius * 2.55 * pulse;
    const sunGlow = ctx.createRadialGradient(
      layout.sunX,
      layout.sunY,
      layout.domeRadius * 0.08,
      layout.sunX,
      layout.sunY,
      glowRadius
    );
    sunGlow.addColorStop(0, 'rgba(245, 199, 106, 0.28)');
    sunGlow.addColorStop(0.24, 'rgba(245, 199, 106, 0.1)');
    sunGlow.addColorStop(0.62, 'rgba(33, 22, 56, 0.08)');
    sunGlow.addColorStop(1, 'rgba(11, 16, 32, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, width, height);
  }

  function drawStarfield(width, height, elapsedTime) {
    ctx.save();
    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      const twinkle = 0.68 + 0.32 * Math.sin(elapsedTime * star.twinkleSpeed + star.twinklePhase);
      const alpha = star.baseAlpha * twinkle;
      const x = star.nx * width;
      const y = star.ny * height;

      if (star.bright) {
        const halo = ctx.createRadialGradient(x, y, 0, x, y, star.radius * 4.5);
        halo.addColorStop(
          0,
          star.warm
            ? 'rgba(245, 199, 106, ' + (alpha * 0.42).toFixed(3) + ')'
            : 'rgba(245, 245, 247, ' + (alpha * 0.34).toFixed(3) + ')'
        );
        halo.addColorStop(1, 'rgba(11, 16, 32, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, star.radius * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = star.warm
        ? 'rgba(245, 199, 106, ' + alpha.toFixed(3) + ')'
        : 'rgba(245, 245, 247, ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCelestialEclipseAndRings(layout, elapsedTime, selectedLevel) {
    const cx = layout.domeCenterX;
    const cy = layout.domeBaseY - layout.domeRadius * 0.46;
    const r = layout.domeRadius;
    const sunR = Utils.clamp(r * 0.19, 24, 48);
    const totalLevels = Levels.getLevelCount();

    ctx.save();

    // Subtle astrolabe orbital ring behind the dome
    ctx.strokeStyle = Config.COLORS.ringMuted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.48, Math.PI * 1.05, Math.PI * 1.98);
    ctx.stroke();

    // Rotating dashed brass calibration arc
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(elapsedTime * 0.025);
    ctx.strokeStyle = Config.COLORS.ringGold;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([7, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 5 subtle orbital markers along the upper celestial arc representing the 5 levels
    for (let i = 0; i < totalLevels; i += 1) {
      const levelNum = i + 1;
      const angle = Utils.degToRad(-154 + i * 32);
      const nx = cx + Math.cos(angle) * (r * 1.48);
      const ny = cy + Math.sin(angle) * (r * 1.48);
      const active = levelNum === selectedLevel;

      if (active) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 2);
        ctx.strokeStyle = 'rgba(245, 199, 106, ' + (0.45 - pulse * 0.2).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(nx, ny, 9 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = active ? Config.COLORS.gold : 'rgba(11, 16, 32, 0.9)';
      ctx.strokeStyle = active ? Config.COLORS.softWhite : 'rgba(245, 199, 106, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(nx, ny, active ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Eclipse corona disc in the upper sky (source of golden penumbra light)
    const corona = ctx.createRadialGradient(
      layout.sunX,
      layout.sunY,
      sunR * 0.72,
      layout.sunX,
      layout.sunY,
      sunR * 2.4
    );
    corona.addColorStop(0, 'rgba(245, 199, 106, 0.85)');
    corona.addColorStop(0.28, 'rgba(245, 199, 106, 0.28)');
    corona.addColorStop(1, 'rgba(245, 199, 106, 0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(layout.sunX, layout.sunY, sunR * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Soft bright gold crescent rim
    ctx.fillStyle = Config.COLORS.gold;
    ctx.beginPath();
    ctx.arc(layout.sunX, layout.sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Umbra occulting shadow disc
    ctx.fillStyle = Config.COLORS.deepNavy;
    ctx.beginPath();
    ctx.arc(layout.sunX - sunR * 0.16, layout.sunY + sunR * 0.08, sunR * 0.89, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSunbeamAndMotes(layout, elapsedTime) {
    const cx = layout.domeCenterX;
    const baseY = layout.domeBaseY;
    const r = layout.domeRadius;

    // Aperture points near the top-right curve of the observatory dome
    const slitLeftX = cx + r * 0.06;
    const slitLeftY = baseY - r * 0.99;
    const slitRightX = cx + r * 0.42;
    const slitRightY = baseY - r * 0.9;

    // Beam expands down-left into the observatory chamber / horizon
    const beamTargetLeftX = cx - r * 1.08;
    const beamTargetRightX = cx + r * 0.08;
    const beamBottomY = baseY + r * 0.16;

    const shimmer = 0.88 + 0.12 * Math.sin(elapsedTime * 0.48);

    ctx.save();

    // Outer ambient sunlight cone from eclipse into dome slit
    const outerBeamGrad = ctx.createLinearGradient(
      layout.sunX,
      layout.sunY,
      (beamTargetLeftX + beamTargetRightX) * 0.5,
      beamBottomY
    );
    outerBeamGrad.addColorStop(0, 'rgba(245, 199, 106, ' + (0.2 * shimmer).toFixed(3) + ')');
    outerBeamGrad.addColorStop(0.35, 'rgba(245, 199, 106, ' + (0.14 * shimmer).toFixed(3) + ')');
    outerBeamGrad.addColorStop(0.76, 'rgba(245, 199, 106, ' + (0.06 * shimmer).toFixed(3) + ')');
    outerBeamGrad.addColorStop(1, 'rgba(245, 199, 106, 0)');

    ctx.fillStyle = outerBeamGrad;
    ctx.beginPath();
    ctx.moveTo(layout.sunX - 18, layout.sunY - 6);
    ctx.lineTo(layout.sunX + 22, layout.sunY + 14);
    ctx.lineTo(slitRightX + r * 0.06, slitRightY + r * 0.04);
    ctx.lineTo(slitLeftX - r * 0.04, slitLeftY);
    ctx.closePath();
    ctx.fill();

    // Warm volumetric beam entering through the open dome aperture
    const innerBeamGrad = ctx.createLinearGradient(
      (slitLeftX + slitRightX) * 0.5,
      slitLeftY,
      (beamTargetLeftX + beamTargetRightX) * 0.5,
      beamBottomY
    );
    innerBeamGrad.addColorStop(0, 'rgba(245, 199, 106, ' + (0.24 * shimmer).toFixed(3) + ')');
    innerBeamGrad.addColorStop(0.45, 'rgba(245, 199, 106, ' + (0.09 * shimmer).toFixed(3) + ')');
    innerBeamGrad.addColorStop(1, 'rgba(245, 199, 106, 0)');

    ctx.fillStyle = innerBeamGrad;
    ctx.beginPath();
    ctx.moveTo(slitLeftX, slitLeftY);
    ctx.lineTo(slitRightX, slitRightY);
    ctx.lineTo(beamTargetRightX, beamBottomY);
    ctx.lineTo(beamTargetLeftX, beamBottomY);
    ctx.closePath();
    ctx.fill();

    // Floating illuminated golden dust motes inside the beam
    for (let i = 0; i < motes.length; i += 1) {
      const m = motes[i];
      const t = (m.progress + elapsedTime * m.speed) % 1;
      const topX = Utils.lerp(slitLeftX, slitRightX, 0.5 + m.beamOffset * 0.5);
      const topY = Utils.lerp(slitLeftY, slitRightY, 0.5 + m.beamOffset * 0.5);
      const botX = Utils.lerp(beamTargetLeftX, beamTargetRightX, 0.5 + m.beamOffset * 0.5);
      const sway = Math.sin(elapsedTime * m.swaySpeed + m.swayPhase) * m.swayAmp;

      const x = Utils.lerp(topX, botX, t) + sway;
      const y = Utils.lerp(topY - 30, beamBottomY - 12, t);
      const fade = Math.sin(t * Math.PI);
      const alpha = m.alpha * fade * shimmer;

      if (alpha <= 0.01) continue;

      ctx.fillStyle = 'rgba(245, 199, 106, ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawObservatoryDome(width, height, layout) {
    const cx = layout.domeCenterX;
    const baseY = layout.domeBaseY;
    const r = layout.domeRadius;
    const colors = Config.COLORS;

    ctx.save();

    // Subtle curved horizon ridge extending across viewport
    ctx.fillStyle = '#090C19';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, baseY + r * 0.34);
    ctx.quadraticCurveTo(cx * 0.5, baseY + r * 0.14, cx, baseY + r * 0.18);
    ctx.quadraticCurveTo(cx + (width - cx) * 0.5, baseY + r * 0.22, width, baseY + r * 0.36);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Stylized brass-trimmed telescope rising slightly through the open slit
    ctx.save();
    ctx.translate(cx + r * 0.08, baseY - r * 0.45);
    ctx.rotate(Utils.degToRad(-52));

    const tubeLen = r * 0.9;
    const tubeW = r * 0.125;
    const tubeGrad = ctx.createLinearGradient(0, -tubeW * 0.5, 0, tubeW * 0.5);
    tubeGrad.addColorStop(0, '#F5C76A');
    tubeGrad.addColorStop(0.22, '#2B2244');
    tubeGrad.addColorStop(1, '#080B16');

    ctx.fillStyle = tubeGrad;
    ctx.beginPath();
    ctx.roundRect(-tubeLen * 0.2, -tubeW * 0.5, tubeLen, tubeW, 4);
    ctx.fill();

    // Golden objective ring band
    ctx.fillStyle = 'rgba(245, 199, 106, 0.72)';
    ctx.fillRect(tubeLen * 0.72, -tubeW * 0.58, 4, tubeW * 1.16);
    ctx.fillRect(tubeLen * 0.38, -tubeW * 0.54, 2.5, tubeW * 1.08);
    ctx.restore();

    // Main observatory dome silhouette (hemisphere)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, baseY, r, Math.PI, 0, false);
    ctx.closePath();
    ctx.clip();

    // Dome directional shading: golden penumbra on sunlit right arc, deep umbra left
    const domeGrad = ctx.createRadialGradient(
      cx + r * 0.52,
      baseY - r * 0.68,
      r * 0.08,
      cx - r * 0.15,
      baseY - r * 0.15,
      r * 1.38
    );
    domeGrad.addColorStop(0, '#2B2046');
    domeGrad.addColorStop(0.42, colors.domeMid);
    domeGrad.addColorStop(0.78, colors.domeDark);
    domeGrad.addColorStop(1, colors.domeUmbra);

    ctx.fillStyle = domeGrad;
    ctx.fillRect(cx - r, baseY - r, r * 2, r);

    // Architectural meridian ribs
    ctx.strokeStyle = colors.domeRib;
    ctx.lineWidth = 1.25;
    [-0.72, -0.36, 0, 0.36, 0.72].forEach(function (factor) {
      ctx.beginPath();
      ctx.moveTo(cx, baseY - r);
      ctx.quadraticCurveTo(cx + r * factor * 1.15, baseY - r * 0.48, cx + r * factor, baseY);
      ctx.stroke();
    });

    // Horizontal structural tension ring across dome
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.11)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - r * 0.36, r * 0.94, r * 0.14, 0, Math.PI, 0, true);
    ctx.stroke();

    // Recessed open slit cavity along the sunlit side
    ctx.fillStyle = 'rgba(245, 199, 106, 0.14)';
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.05, baseY - r);
    ctx.quadraticCurveTo(cx + r * 0.34, baseY - r * 0.58, cx + r * 0.4, baseY);
    ctx.lineTo(cx + r * 0.62, baseY);
    ctx.quadraticCurveTo(cx + r * 0.58, baseY - r * 0.54, cx + r * 0.42, baseY - r * 0.92);
    ctx.closePath();
    ctx.fill();

    // Subtle interior shadow rim left of slit
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.05, baseY - r);
    ctx.quadraticCurveTo(cx + r * 0.34, baseY - r * 0.58, cx + r * 0.4, baseY);
    ctx.stroke();

    ctx.restore();

    // Crisp sunlit rim highlight along upper-right curve of the dome
    const rimGrad = ctx.createLinearGradient(cx - r, baseY, cx + r, baseY - r);
    rimGrad.addColorStop(0, 'rgba(167, 169, 181, 0.08)');
    rimGrad.addColorStop(0.55, 'rgba(245, 199, 106, 0.38)');
    rimGrad.addColorStop(1, 'rgba(245, 199, 106, 0.78)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, baseY, r, Math.PI, 0, false);
    ctx.stroke();

    // Drum base / cylindrical observatory foundation beneath dome
    const drumW = r * 2.08;
    const drumH = Math.max(46, height - baseY + 4);
    const drumX = cx - drumW * 0.5;
    const drumGrad = ctx.createLinearGradient(drumX, baseY, drumX + drumW, baseY);
    drumGrad.addColorStop(0, '#070A14');
    drumGrad.addColorStop(0.6, '#121329');
    drumGrad.addColorStop(0.92, '#211638');
    drumGrad.addColorStop(1, '#121024');
    ctx.fillStyle = drumGrad;
    ctx.fillRect(drumX, baseY, drumW, drumH);

    // Subtle cornice / brass terrace trim line
    ctx.fillStyle = 'rgba(245, 199, 106, 0.34)';
    ctx.fillRect(drumX - 8, baseY, drumW + 16, 2);
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(drumX - 6, baseY + 2, drumW + 12, 8);
    ctx.fillStyle = 'rgba(245, 199, 106, 0.14)';
    ctx.fillRect(drumX - 6, baseY + 10, drumW + 12, 1);

    // Subtle illuminated observatory slit windows on the drum base
    const windowCount = 5;
    const winSpan = drumW * 0.76;
    const winStartX = cx - winSpan * 0.5;
    for (let i = 0; i < windowCount; i += 1) {
      const wx = winStartX + (i / (windowCount - 1)) * winSpan - 4;
      const wy = baseY + 26;
      const glow = i >= 2 ? 0.58 : 0.22;
      ctx.fillStyle = 'rgba(245, 199, 106, ' + glow + ')';
      ctx.beginPath();
      ctx.roundRect(wx, wy, 8, 22, [4, 4, 1, 1]);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawReadabilityScrim(width, height, layout) {
    ctx.save();

    if (layout.isSplitDesktop) {
      // Soft horizontal gradient scrim so left-aligned title & buttons remain razor-sharp
      const leftScrim = ctx.createLinearGradient(0, 0, width * 0.62, 0);
      leftScrim.addColorStop(0, 'rgba(7, 10, 22, 0.78)');
      leftScrim.addColorStop(0.58, 'rgba(11, 16, 32, 0.48)');
      leftScrim.addColorStop(1, 'rgba(11, 16, 32, 0)');
      ctx.fillStyle = leftScrim;
      ctx.fillRect(0, 0, width * 0.62, height);
    } else {
      // Centered radial darkening scrim for mobile / tablet readability
      const centerScrim = ctx.createRadialGradient(
        width * 0.5,
        height * 0.46,
        Math.min(width, height) * 0.08,
        width * 0.5,
        height * 0.46,
        Math.max(width, height) * 0.65
      );
      centerScrim.addColorStop(0, 'rgba(8, 11, 24, 0.62)');
      centerScrim.addColorStop(0.65, 'rgba(11, 16, 32, 0.42)');
      centerScrim.addColorStop(1, 'rgba(7, 10, 22, 0.68)');
      ctx.fillStyle = centerScrim;
      ctx.fillRect(0, 0, width, height);
    }

    // Subtle global edge vignette
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.36,
      width * 0.5,
      height * 0.5,
      Math.hypot(width, height) * 0.58
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(5, 7, 16, 0.54)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
  }

  function drawCornerBrackets(width, height) {
    const pad = width < 640 ? 10 : 16;
    const arm = width < 640 ? 12 : 18;

    ctx.save();
    ctx.strokeStyle = Config.COLORS.bracket;
    ctx.lineWidth = 1.2;
    ctx.beginPath();

    ctx.moveTo(pad, pad + arm);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + arm, pad);

    ctx.moveTo(width - pad - arm, pad);
    ctx.lineTo(width - pad, pad);
    ctx.lineTo(width - pad, pad + arm);

    ctx.moveTo(pad, height - pad - arm);
    ctx.lineTo(pad, height - pad);
    ctx.lineTo(pad + arm, height - pad);

    ctx.moveTo(width - pad - arm, height - pad);
    ctx.lineTo(width - pad, height - pad);
    ctx.lineTo(width - pad, height - pad - arm);

    ctx.stroke();
    ctx.restore();
  }

  function render(stateSnapshot, elapsedTime, playerSnapshot, activeInteractable, networkState, selectedComponentId, interactiveObjects, selectedObjectId) {
    if (!ctx || viewportWidth === 0 || viewportHeight === 0) return;

    const width = viewportWidth;
    const height = viewportHeight;
    const selectedLevel = stateSnapshot ? stateSnapshot.selectedLevel : 1;
    const animated = !stateSnapshot || !stateSnapshot.settings || stateSnapshot.settings.animationsEnabled;

    // Route interior observatory view to Environment renderer
    if (
      Environment &&
      stateSnapshot &&
      stateSnapshot.mode === Config.MODES.ENVIRONMENT_PREVIEW
    ) {
      Environment.render(ctx, width, height, selectedLevel, elapsedTime, animated, playerSnapshot, activeInteractable, networkState, selectedComponentId, interactiveObjects, selectedObjectId);
      return;
    }

    const renderTime = animated ? elapsedTime : 0;
    const layout = getLayoutMetrics(width, height);

    drawSkyAndNebula(width, height, layout, renderTime);
    drawStarfield(width, height, renderTime);
    drawSunbeamAndMotes(layout, renderTime);
    drawCelestialEclipseAndRings(layout, renderTime, selectedLevel);
    drawObservatoryDome(width, height, layout);
    drawReadabilityScrim(width, height, layout);
    drawCornerBrackets(width, height);
  }

  function getDimensions() {
    return {
      width: viewportWidth,
      height: viewportHeight,
      dpr: currentDpr
    };
  }

  namespace.Renderer = Object.freeze({
    init,
    resize,
    render,
    getDimensions
  });
})(window);
