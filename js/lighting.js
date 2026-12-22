(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;

  if (!Utils) {
    throw new Error('Utils must be loaded before lighting.js');
  }

  const WORLD_W = 1280;
  const WALKWAY_Y = 548;
  const DOME_CX = 640;
  const DOME_BASE_Y = 382;
  const DOME_RX = 546;
  const DOME_RY = 318;

  const LEVEL_LIGHT_CONFIGS = Utils.deepFreeze({
    1: { cycleDuration: 26, speed: 1.0, sunRadius: 115, penumbraWidth: 110, intensity: 1.0, umbraDepth: 0.52 },
    2: { cycleDuration: 22, speed: 1.1, sunRadius: 85, penumbraWidth: 95, intensity: 0.72, umbraDepth: 0.68 },
    3: { cycleDuration: 18, speed: 1.3, sunRadius: 135, penumbraWidth: 120, intensity: 1.18, umbraDepth: 0.42 },
    4: { cycleDuration: 16, speed: 1.4, sunRadius: 105, penumbraWidth: 100, intensity: 0.96, umbraDepth: 0.58 },
    5: { cycleDuration: 14, speed: 1.5, sunRadius: 150, penumbraWidth: 125, intensity: 1.24, umbraDepth: 0.48 }
  });

  const state = {
    levelNumber: 1,
    phaseTime: 0,
    sunX: DOME_CX,
    sunRadius: 115,
    penumbraWidth: 110,
    intensity: 1.0,
    umbraDepth: 0.52,
    cycleDuration: 26,
    speed: 1.0
  };

  function getConfigForLevel(levelNumber) {
    return LEVEL_LIGHT_CONFIGS[levelNumber] || LEVEL_LIGHT_CONFIGS[1];
  }

  function updateLighting(deltaSeconds, levelNumber) {
    const cfg = getConfigForLevel(levelNumber);
    state.levelNumber = levelNumber || state.levelNumber;
    state.cycleDuration = cfg.cycleDuration;
    state.speed = cfg.speed;
    state.sunRadius = cfg.sunRadius;
    state.penumbraWidth = cfg.penumbraWidth;
    state.intensity = cfg.intensity;
    state.umbraDepth = cfg.umbraDepth;

    const dt = Utils.isFiniteNumber(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
    state.phaseTime += dt * cfg.speed;

    // Predictable smooth sinusoidal sweep across the observatory chamber
    const omega = (Math.PI * 2) / cfg.cycleDuration;
    const sweepAmp = 340;
    state.sunX = DOME_CX + Math.sin(state.phaseTime * omega) * sweepAmp;
  }

  /**
   * Returns the dynamic lighting condition at world coordinate (x, y).
   * Zone values: 'SUNLIGHT' | 'PENUMBRA' | 'UMBRA'
   */
  function getLightingZone(x) {
    const dist = Math.abs(x - state.sunX);
    if (dist <= state.sunRadius) {
      const norm = 1 - dist / Math.max(1, state.sunRadius);
      return {
        zone: 'SUNLIGHT',
        intensity: Number((0.72 + norm * 0.28 * state.intensity).toFixed(2)),
        heatingRate: 1.6 // °C/s gentle solar heating factor
      };
    }

    if (dist <= state.sunRadius + state.penumbraWidth) {
      const norm = 1 - (dist - state.sunRadius) / Math.max(1, state.penumbraWidth);
      return {
        zone: 'PENUMBRA',
        intensity: Number((0.28 + norm * 0.44).toFixed(2)),
        heatingRate: 0.35 // °C/s moderate penumbra heating factor
      };
    }

    return {
      zone: 'UMBRA',
      intensity: Number((0.12 * (1 - state.umbraDepth * 0.35)).toFixed(2)),
      heatingRate: -0.75 // °C/s gentle cooling in deep shadow
    };
  }

  function drawDynamicLighting(ctx, elapsedTime) {
    if (!ctx) return;

    const sunX = state.sunX;
    const sunR = state.sunRadius;
    const penW = state.penumbraWidth;
    const shimmer = 0.92 + 0.08 * Math.sin(elapsedTime * 0.9);
    const sunLeft = sunX - sunR;
    const sunRight = sunX + sunR;
    const penLeft = sunLeft - penW;
    const penRight = sunRight + penW;

    ctx.save();

    // Clip all dynamic beams & shadows strictly inside the vaulted dome interior
    ctx.beginPath();
    ctx.ellipse(DOME_CX, DOME_BASE_Y, DOME_RX - 2, DOME_RY - 2, 0, Math.PI, 0, false);
    ctx.lineTo(DOME_CX + DOME_RX - 2, WALKWAY_Y + 6);
    ctx.lineTo(DOME_CX - DOME_RX + 2, WALKWAY_Y + 6);
    ctx.closePath();
    ctx.clip();

    // 1. Umbra deep shadow flanks (left & right outside penumbra)
    const umbraAlpha = Utils.clamp(state.umbraDepth * 0.56, 0.18, 0.48);
    ctx.fillStyle = 'rgba(7, 9, 22, ' + umbraAlpha.toFixed(3) + ')';
    if (penLeft > 80) {
      ctx.fillRect(80, 60, penLeft - 80, WALKWAY_Y - 58);
    }
    if (penRight < WORLD_W - 80) {
      ctx.fillRect(penRight, 60, WORLD_W - 80 - penRight, WALKWAY_Y - 58);
    }

    // 2. Penumbra smooth transition bands (purple → muted gold)
    const leftPenGrad = ctx.createLinearGradient(penLeft, 0, sunLeft, 0);
    leftPenGrad.addColorStop(0, 'rgba(7, 9, 22, ' + umbraAlpha.toFixed(3) + ')');
    leftPenGrad.addColorStop(0.65, 'rgba(92, 62, 126, ' + (0.14 * shimmer).toFixed(3) + ')');
    leftPenGrad.addColorStop(1, 'rgba(245, 199, 106, ' + (0.08 * state.intensity).toFixed(3) + ')');
    ctx.fillStyle = leftPenGrad;
    ctx.fillRect(penLeft, 60, penW, WALKWAY_Y - 58);

    const rightPenGrad = ctx.createLinearGradient(sunRight, 0, penRight, 0);
    rightPenGrad.addColorStop(0, 'rgba(245, 199, 106, ' + (0.08 * state.intensity).toFixed(3) + ')');
    rightPenGrad.addColorStop(0.35, 'rgba(92, 62, 126, ' + (0.14 * shimmer).toFixed(3) + ')');
    rightPenGrad.addColorStop(1, 'rgba(7, 9, 22, ' + umbraAlpha.toFixed(3) + ')');
    ctx.fillStyle = rightPenGrad;
    ctx.fillRect(sunRight, 60, penW, WALKWAY_Y - 58);

    // 3. Moving volumetric golden sunlight shaft
    const topX = DOME_CX + (sunX - DOME_CX) * 0.62;
    const beamGrad = ctx.createLinearGradient(topX, 64, sunX, WALKWAY_Y);
    beamGrad.addColorStop(0, 'rgba(245, 199, 106, ' + (0.3 * state.intensity * shimmer).toFixed(3) + ')');
    beamGrad.addColorStop(0.55, 'rgba(245, 199, 106, ' + (0.14 * state.intensity * shimmer).toFixed(3) + ')');
    beamGrad.addColorStop(1, 'rgba(245, 199, 106, ' + (0.07 * state.intensity * shimmer).toFixed(3) + ')');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(topX - sunR * 0.72, 64);
    ctx.lineTo(topX + sunR * 0.72, 64);
    ctx.lineTo(sunRight, WALKWAY_Y);
    ctx.lineTo(sunLeft, WALKWAY_Y);
    ctx.closePath();
    ctx.fill();

    // Floor bounce reflection pool beneath moving sunbeam
    const bounce = ctx.createRadialGradient(sunX, WALKWAY_Y + 2, 6, sunX, WALKWAY_Y + 2, sunR * 1.15);
    bounce.addColorStop(0, 'rgba(245, 199, 106, ' + (0.36 * state.intensity * shimmer).toFixed(3) + ')');
    bounce.addColorStop(1, 'rgba(245, 199, 106, 0)');
    ctx.fillStyle = bounce;
    ctx.beginPath();
    ctx.ellipse(sunX, WALKWAY_Y + 2, sunR * 1.15, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Crisp moving walkway indicator strip showing Sunlight & Penumbra span
    ctx.save();
    ctx.fillStyle = 'rgba(245, 199, 106, 0.34)';
    ctx.fillRect(Math.max(90, penLeft), WALKWAY_Y + 2, Math.min(WORLD_W - 90, penRight) - Math.max(90, penLeft), 3);
    ctx.fillStyle = 'rgba(245, 199, 106, 0.92)';
    ctx.fillRect(Math.max(90, sunLeft), WALKWAY_Y + 2, Math.min(WORLD_W - 90, sunRight) - Math.max(90, sunLeft), 3);
    ctx.restore();
  }

  function getState() {
    return { ...state };
  }

  namespace.Lighting = Object.freeze({
    updateLighting,
    getLightingZone,
    drawDynamicLighting,
    getConfigForLevel,
    getState
  });
})(window);
