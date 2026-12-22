(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;
  const Config = namespace.Config;
  const Player = namespace.Player;
  const BimetallicNetwork = namespace.BimetallicNetwork;
  const Lighting = namespace.Lighting;
  const CircuitLatch = namespace.CircuitLatch;
  const InteractiveObjects = namespace.InteractiveObjects;

  if (!Utils || !Config) {
    throw new Error('Utils and Config must be loaded before environment.js');
  }

  const WORLD_W = Config.CANVAS.logicalWidth; // 1280
  const WORLD_H = Config.CANVAS.logicalHeight; // 720
  const WALKWAY_Y = 548;
  const WALKWAY_H = 44;
  const DOME_CX = 640;
  const DOME_BASE_Y = 382;
  const DOME_RX = 546;
  const DOME_RY = 318;

  // Deterministic ambient data computed once for performance
  const STARS = (function buildStars() {
    const rand = Utils.createSeededRandom(300707);
    const list = [];
    for (let i = 0; i < 120; i += 1) {
      const bright = rand() > 0.88;
      list.push({
        x: 60 + rand() * (WORLD_W - 120),
        y: 36 + rand() * 440,
        r: bright ? 1.3 + rand() * 1.15 : 0.45 + rand() * 0.9,
        alpha: bright ? 0.55 + rand() * 0.35 : 0.16 + rand() * 0.42,
        speed: 0.4 + rand() * 1.15,
        phase: rand() * Math.PI * 2,
        warm: rand() > 0.65,
        bright
      });
    }
    return list;
  })();

  const MOTES = (function buildMotes() {
    const rand = Utils.createSeededRandom(918273);
    const list = [];
    for (let i = 0; i < 42; i += 1) {
      list.push({
        nx: rand(),
        ny: rand(),
        speedY: 0.008 + rand() * 0.016,
        swayAmp: 6 + rand() * 14,
        swaySpeed: 0.4 + rand() * 0.85,
        phase: rand() * Math.PI * 2,
        r: 0.8 + rand() * 1.9,
        alpha: 0.16 + rand() * 0.42
      });
    }
    return list;
  })();

  /**
   * Reusable visual environment configurations for all 5 levels.
   * Each entry controls atmosphere, planet scenery, skylight angle,
   * balconies/platforms, control panels, circuit latches, and lighting zones.
   */
  const LEVEL_ENVIRONMENTS = Utils.deepFreeze([
    {
      levelNumber: 1,
      id: 'level-01',
      name: 'THE AWAKENING',
      subtitle: 'Balanced Outer Observatory',
      skyTop: '#0A0F1F',
      skyMid: '#181434',
      skyBottom: '#211638',
      nebulaColor: 'rgba(84, 58, 132, 0.28)',
      sunIntensity: 0.95,
      umbraDepth: 0.56,
      skylight: { centerRatio: 0.52, width: 210, beamShift: 0 },
      planet: { x: 420, y: 205, radius: 46, ringTilt: -0.28, color: '#2F2352', rim: '#F5C76A', moonOffset: [74, -28] },
      balconies: {
        left: { x: 64, y: 386, width: 254, height: 22 },
        right: { x: 962, y: 386, width: 254, height: 22 }
      },
      platforms: [
        { x: 356, y: 468, width: 118, height: 16 },
        { x: 806, y: 468, width: 118, height: 16 }
      ],
      controlPanels: [
        { x: 205, y: 386, orientation: 'right' },
        { x: 1055, y: 386, orientation: 'left' }
      ],
      circuitLatches: [
        { x: 318, y: 504 },
        { x: 640, y: 506 },
        { x: 962, y: 504 }
      ],
      instruments: { left: 'armillary', right: 'telescope' },
      zones: [
        { type: 'umbra', x: 90, width: 320 },
        { type: 'penumbra', x: 410, width: 145 },
        { type: 'sunlight', x: 555, width: 185 },
        { type: 'penumbra', x: 740, width: 145 },
        { type: 'umbra', x: 885, width: 305 }
      ]
    },
    {
      levelNumber: 2,
      id: 'level-02',
      name: 'SHADOW CHAMBER',
      subtitle: 'Deep Umbra Dominance',
      skyTop: '#060914',
      skyMid: '#120E28',
      skyBottom: '#1C1232',
      nebulaColor: 'rgba(54, 34, 96, 0.34)',
      sunIntensity: 0.62,
      umbraDepth: 0.72,
      skylight: { centerRatio: 0.74, width: 148, beamShift: 45 },
      planet: { x: 520, y: 188, radius: 56, ringTilt: 0.22, color: '#1F183B', rim: '#C8A569', moonOffset: [-84, 24] },
      balconies: {
        left: { x: 64, y: 362, width: 272, height: 22 },
        right: { x: 944, y: 406, width: 272, height: 22 }
      },
      platforms: [
        { x: 378, y: 452, width: 108, height: 16 },
        { x: 586, y: 416, width: 112, height: 16 },
        { x: 792, y: 478, width: 112, height: 16 }
      ],
      controlPanels: [
        { x: 170, y: 362, orientation: 'right' },
        { x: 1090, y: 406, orientation: 'left' }
      ],
      circuitLatches: [
        { x: 248, y: 506 },
        { x: 516, y: 506 },
        { x: 760, y: 506 },
        { x: 1020, y: 506 }
      ],
      instruments: { left: 'barometer', right: 'armillary' },
      zones: [
        { type: 'umbra', x: 90, width: 690 },
        { type: 'penumbra', x: 780, width: 150 },
        { type: 'sunlight', x: 930, width: 120 },
        { type: 'penumbra', x: 1050, width: 140 }
      ]
    },
    {
      levelNumber: 3,
      id: 'level-03',
      name: 'SOLAR SHIFT',
      subtitle: 'Expanded Golden Aperture',
      skyTop: '#0E1226',
      skyMid: '#1F183C',
      skyBottom: '#2B1B42',
      nebulaColor: 'rgba(138, 98, 72, 0.24)',
      sunIntensity: 1.18,
      umbraDepth: 0.42,
      skylight: { centerRatio: 0.32, width: 240, beamShift: 120 },
      planet: { x: 840, y: 196, radius: 50, ringTilt: -0.35, color: '#392859', rim: '#F5C76A', moonOffset: [76, 22] },
      balconies: {
        left: { x: 64, y: 404, width: 242, height: 22 },
        right: { x: 974, y: 364, width: 242, height: 22 }
      },
      platforms: [
        { x: 344, y: 482, width: 122, height: 16 },
        { x: 618, y: 448, width: 136, height: 16 },
        { x: 826, y: 422, width: 112, height: 16 }
      ],
      controlPanels: [
        { x: 215, y: 404, orientation: 'right' },
        { x: 686, y: 448, orientation: 'left' },
        { x: 1090, y: 364, orientation: 'left' }
      ],
      circuitLatches: [
        { x: 392, y: 506 },
        { x: 686, y: 506 },
        { x: 944, y: 506 }
      ],
      instruments: { left: 'telescope', right: 'barometer' },
      zones: [
        { type: 'umbra', x: 90, width: 150 },
        { type: 'penumbra', x: 240, width: 110 },
        { type: 'sunlight', x: 350, width: 260 },
        { type: 'penumbra', x: 610, width: 170 },
        { type: 'sunlight', x: 780, width: 195 },
        { type: 'umbra', x: 975, width: 215 }
      ]
    },
    {
      levelNumber: 4,
      id: 'level-04',
      name: 'THE COMPLEX NETWORK',
      subtitle: 'Alternating Conduit Relay',
      skyTop: '#080C1C',
      skyMid: '#191436',
      skyBottom: '#23163D',
      nebulaColor: 'rgba(92, 54, 140, 0.3)',
      sunIntensity: 0.92,
      umbraDepth: 0.58,
      skylight: { centerRatio: 0.5, width: 225, beamShift: -36 },
      planet: { x: 640, y: 170, radius: 62, ringTilt: 0.16, color: '#271E47', rim: '#F5C76A', moonOffset: [-102, -16] },
      balconies: {
        left: { x: 64, y: 356, width: 260, height: 22 },
        right: { x: 956, y: 356, width: 260, height: 22 }
      },
      platforms: [
        { x: 344, y: 426, width: 102, height: 16 },
        { x: 486, y: 482, width: 102, height: 16 },
        { x: 692, y: 482, width: 102, height: 16 },
        { x: 834, y: 426, width: 102, height: 16 }
      ],
      controlPanels: [
        { x: 184, y: 356, orientation: 'right' },
        { x: 640, y: 548, orientation: 'center' },
        { x: 1096, y: 356, orientation: 'left' }
      ],
      circuitLatches: [
        { x: 260, y: 506 },
        { x: 454, y: 506 },
        { x: 640, y: 506 },
        { x: 826, y: 506 },
        { x: 1020, y: 506 }
      ],
      instruments: { left: 'armillary', right: 'armillary' },
      zones: [
        { type: 'umbra', x: 90, width: 165 },
        { type: 'sunlight', x: 255, width: 120 },
        { type: 'penumbra', x: 375, width: 115 },
        { type: 'umbra', x: 490, width: 105 },
        { type: 'sunlight', x: 595, width: 110 },
        { type: 'penumbra', x: 705, width: 115 },
        { type: 'umbra', x: 820, width: 120 },
        { type: 'sunlight', x: 940, width: 110 },
        { type: 'umbra', x: 1050, width: 140 }
      ]
    },
    {
      levelNumber: 5,
      id: 'level-05',
      name: 'FINAL OBSERVATORY',
      subtitle: 'Grand Zenith Convergence',
      skyTop: '#090D20',
      skyMid: '#1C1438',
      skyBottom: '#261844',
      nebulaColor: 'rgba(130, 86, 118, 0.3)',
      sunIntensity: 1.24,
      umbraDepth: 0.48,
      skylight: { centerRatio: 0.5, width: 270, beamShift: 0 },
      planet: { x: 640, y: 204, radius: 74, ringTilt: -0.18, color: '#241840', rim: '#F5C76A', moonOffset: [118, -30] },
      balconies: {
        left: { x: 64, y: 372, width: 266, height: 22 },
        right: { x: 950, y: 372, width: 266, height: 22 }
      },
      platforms: [
        { x: 368, y: 452, width: 120, height: 16 },
        { x: 572, y: 392, width: 136, height: 16 },
        { x: 792, y: 452, width: 120, height: 16 }
      ],
      controlPanels: [
        { x: 196, y: 372, orientation: 'right' },
        { x: 640, y: 392, orientation: 'center' },
        { x: 1084, y: 372, orientation: 'left' }
      ],
      circuitLatches: [
        { x: 240, y: 506 },
        { x: 430, y: 506 },
        { x: 640, y: 506 },
        { x: 850, y: 506 },
        { x: 1040, y: 506 }
      ],
      instruments: { left: 'telescope', right: 'telescope' },
      zones: [
        { type: 'umbra', x: 90, width: 195 },
        { type: 'penumbra', x: 285, width: 170 },
        { type: 'sunlight', x: 455, width: 370 },
        { type: 'penumbra', x: 825, width: 170 },
        { type: 'umbra', x: 995, width: 195 }
      ]
    }
  ]);

  // Smooth lighting state when transitioning between chambers
  const transition = {
    levelNumber: 1,
    sunIntensity: LEVEL_ENVIRONMENTS[0].sunIntensity,
    umbraDepth: LEVEL_ENVIRONMENTS[0].umbraDepth,
    beamShift: LEVEL_ENVIRONMENTS[0].skylight.beamShift
  };

  function getEnvironmentConfig(levelNumber) {
    const idx = Utils.clamp(Math.round(levelNumber) - 1, 0, LEVEL_ENVIRONMENTS.length - 1);
    return LEVEL_ENVIRONMENTS[idx];
  }

  function stepTransition(env) {
    const speed = 0.08;
    transition.sunIntensity = Utils.lerp(transition.sunIntensity, env.sunIntensity, speed);
    transition.umbraDepth = Utils.lerp(transition.umbraDepth, env.umbraDepth, speed);
    transition.beamShift = Utils.lerp(transition.beamShift, env.skylight.beamShift, speed);
    transition.levelNumber = env.levelNumber;
  }

  /* ------------------------------------------------------------------------
     1. BACKGROUND ASTRONOMICAL SCENERY
     ------------------------------------------------------------------------ */
  function drawBackground(ctx, env, elapsedTime, viewportW, viewportH) {
    // Full-viewport sky backdrop (ensures zero black bars on any aspect ratio)
    const outerGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
    outerGrad.addColorStop(0, env.skyTop);
    outerGrad.addColorStop(0.55, env.skyMid);
    outerGrad.addColorStop(1, env.skyBottom);
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, viewportW, viewportH);
  }

  function drawCosmicScenery(ctx, env, elapsedTime) {
    ctx.save();

    // Clip cosmic sky cleanly inside the vaulted dome interior
    ctx.beginPath();
    ctx.ellipse(DOME_CX, DOME_BASE_Y, DOME_RX, DOME_RY, 0, Math.PI, 0, false);
    ctx.lineTo(DOME_CX + DOME_RX, WALKWAY_Y);
    ctx.lineTo(DOME_CX - DOME_RX, WALKWAY_Y);
    ctx.closePath();
    ctx.clip();

    // Interior night-sky nebula haze
    const nebula = ctx.createRadialGradient(
      DOME_CX,
      210,
      40,
      DOME_CX,
      260,
      580
    );
    nebula.addColorStop(0, env.nebulaColor);
    nebula.addColorStop(0.55, 'rgba(33, 22, 56, 0.28)');
    nebula.addColorStop(1, 'rgba(11, 16, 32, 0.92)');
    ctx.fillStyle = nebula;
    ctx.fillRect(DOME_CX - DOME_RX, 40, DOME_RX * 2, WALKWAY_Y - 40);

    // Subtle distant celestial zodiacal arc
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(DOME_CX, 460, 620, 290, -0.06, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Multi-scale twinkling starfield
    for (let i = 0; i < STARS.length; i += 1) {
      const s = STARS[i];
      const twinkle = 0.68 + 0.32 * Math.sin(elapsedTime * s.speed + s.phase);
      const a = s.alpha * twinkle;
      if (s.bright) {
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4);
        g.addColorStop(0, s.warm ? 'rgba(245,199,106,' + (a * 0.4).toFixed(3) + ')' : 'rgba(245,245,247,' + (a * 0.34).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(11,16,32,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = s.warm
        ? 'rgba(245,199,106,' + a.toFixed(3) + ')'
        : 'rgba(245,245,247,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant ringed gas giant planet visible through dome glass
    const p = env.planet;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Back ring half
    ctx.save();
    ctx.rotate(p.ringTilt);
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.95, p.radius * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Planet glow halo
    const pHalo = ctx.createRadialGradient(0, 0, p.radius * 0.8, 0, 0, p.radius * 2.1);
    pHalo.addColorStop(0, 'rgba(245, 199, 106, 0.16)');
    pHalo.addColorStop(1, 'rgba(11, 16, 32, 0)');
    ctx.fillStyle = pHalo;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Planet body with umbra/penumbra crescent shading
    const pGrad = ctx.createRadialGradient(
      p.radius * 0.42,
      -p.radius * 0.36,
      p.radius * 0.1,
      -p.radius * 0.12,
      p.radius * 0.14,
      p.radius * 1.18
    );
    pGrad.addColorStop(0, '#4A3775');
    pGrad.addColorStop(0.58, p.color);
    pGrad.addColorStop(1, '#090C1B');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle sunlit crescent edge on planet
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius - 0.5, -Math.PI * 0.58, Math.PI * 0.28);
    ctx.stroke();

    // Front ring arc
    ctx.save();
    ctx.rotate(p.ringTilt);
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.34)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.95, p.radius * 0.42, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    // Small companion moon
    const mx = p.moonOffset[0];
    const my = p.moonOffset[1];
    const mr = 9;
    ctx.fillStyle = '#241B40';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.5)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(mx, my, mr - 0.4, -Math.PI * 0.65, Math.PI * 0.35);
    ctx.stroke();

    ctx.restore();

    // Distant horizon mountain ridge outside lower glass panes
    ctx.fillStyle = '#0D1023';
    ctx.beginPath();
    ctx.moveTo(80, WALKWAY_Y);
    ctx.lineTo(80, 488);
    ctx.quadraticCurveTo(260, 444, 420, 478);
    ctx.quadraticCurveTo(600, 426, 780, 468);
    ctx.quadraticCurveTo(960, 434, 1200, 486);
    ctx.lineTo(1200, WALKWAY_Y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     2. UPPER OBSERVATORY DOME STRUCTURE & GLASS WINDOWS
     ------------------------------------------------------------------------ */
  function drawObservatoryDome(ctx, env, elapsedTime) {
    ctx.save();

    // Outer vaulted stone/metallic chamber wall flanking the dome
    ctx.fillStyle = '#0A0D1B';
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_W, WORLD_H);
    ctx.ellipse(DOME_CX, DOME_BASE_Y, DOME_RX, DOME_RY, 0, Math.PI, 0, false);
    ctx.lineTo(DOME_CX + DOME_RX, WALKWAY_Y);
    ctx.lineTo(DOME_CX - DOME_RX, WALKWAY_Y);
    ctx.closePath();
    ctx.fill('evenodd');

    // Overhead background astrolabe gantry hanging subtly in the dome
    ctx.save();
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(DOME_CX, 224, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(DOME_CX, 224);
    ctx.rotate(elapsedTime * 0.045);
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.18)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([12, 16]);
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Vertical suspension rods holding astrolabe ring from zenith arch
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(DOME_CX - 62, 64);
    ctx.lineTo(DOME_CX - 62, 134);
    ctx.moveTo(DOME_CX + 62, 64);
    ctx.lineTo(DOME_CX + 62, 134);
    ctx.stroke();
    ctx.restore();

    // Glass observation window meridian ribs curving across the dome
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(DOME_CX, DOME_BASE_Y, DOME_RX, DOME_RY, 0, Math.PI, 0, false);
    ctx.closePath();
    ctx.clip();

    // Subtle glass sheen wash
    const glassSheen = ctx.createLinearGradient(DOME_CX - DOME_RX, 70, DOME_CX + DOME_RX, DOME_BASE_Y);
    glassSheen.addColorStop(0, 'rgba(245, 245, 247, 0.03)');
    glassSheen.addColorStop(0.5, 'rgba(245, 199, 106, 0.04)');
    glassSheen.addColorStop(1, 'rgba(245, 245, 247, 0.02)');
    ctx.fillStyle = glassSheen;
    ctx.fillRect(DOME_CX - DOME_RX, 60, DOME_RX * 2, DOME_RY + 10);

    // Sweeping vertical structural ribs
    const ribFactors = [-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78];
    ribFactors.forEach(function (f) {
      ctx.strokeStyle = 'rgba(18, 22, 42, 0.88)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(DOME_CX + DOME_RX * f * 0.18, DOME_BASE_Y - DOME_RY);
      ctx.quadraticCurveTo(DOME_CX + DOME_RX * f * 1.12, DOME_BASE_Y - DOME_RY * 0.52, DOME_CX + DOME_RX * f, DOME_BASE_Y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 199, 106, 0.18)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(DOME_CX + DOME_RX * f * 0.18, DOME_BASE_Y - DOME_RY);
      ctx.quadraticCurveTo(DOME_CX + DOME_RX * f * 1.12, DOME_BASE_Y - DOME_RY * 0.52, DOME_CX + DOME_RX * f, DOME_BASE_Y);
      ctx.stroke();
    });

    // Horizontal concentric ring purlins across dome glazing
    [0.28, 0.56, 0.82].forEach(function (ratio) {
      const y = DOME_BASE_Y - DOME_RY * ratio;
      const rx = Math.sqrt(Math.max(0, 1 - ratio * ratio)) * DOME_RX + 14;
      ctx.strokeStyle = 'rgba(16, 20, 38, 0.85)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(DOME_CX - rx, y);
      ctx.quadraticCurveTo(DOME_CX, y - 16, DOME_CX + rx, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 199, 106, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(DOME_CX - rx, y - 1);
      ctx.quadraticCurveTo(DOME_CX, y - 17, DOME_CX + rx, y - 1);
      ctx.stroke();
    });

    // Open golden skylight aperture at dome roof
    const skyCenterX = DOME_CX + (env.skylight.centerRatio - 0.5) * 760;
    const skyW = env.skylight.width;
    const aperGrad = ctx.createLinearGradient(skyCenterX, 58, skyCenterX, 140);
    aperGrad.addColorStop(0, 'rgba(245, 199, 106, 0.55)');
    aperGrad.addColorStop(1, 'rgba(245, 199, 106, 0)');
    ctx.fillStyle = aperGrad;
    ctx.fillRect(skyCenterX - skyW * 0.5, 58, skyW, 82);

    ctx.restore();

    // Heavy main steel & brass dome arch frame
    ctx.strokeStyle = '#1B1934';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.ellipse(DOME_CX, DOME_BASE_Y, DOME_RX + 4, DOME_RY + 4, 0, Math.PI, 0, false);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 199, 106, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(DOME_CX, DOME_BASE_Y, DOME_RX - 3, DOME_RY - 3, 0, Math.PI, 0, false);
    ctx.stroke();

    // Lower interior cornice ledge separating upper dome from lower wall windows
    ctx.fillStyle = '#14152B';
    ctx.fillRect(46, DOME_BASE_Y - 2, WORLD_W - 92, 12);
    ctx.fillStyle = 'rgba(245, 199, 106, 0.28)';
    ctx.fillRect(46, DOME_BASE_Y - 2, WORLD_W - 92, 1.5);

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     3. BALCONIES, RAILINGS & SIDE PLATFORMS
     ------------------------------------------------------------------------ */
  function drawSingleBalcony(ctx, b, side) {
    ctx.save();

    // Sculpted arched metallic support strut descending to walkway
    ctx.fillStyle = '#121329';
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.18)';
    ctx.lineWidth = 1.2;
    const strutX = side === 'left' ? b.x + b.width - 36 : b.x + 12;
    ctx.beginPath();
    ctx.moveTo(strutX, b.y + b.height);
    ctx.lineTo(strutX + 24, b.y + b.height);
    ctx.lineTo(strutX + (side === 'left' ? 8 : 16), WALKWAY_Y);
    ctx.lineTo(strutX + (side === 'left' ? -8 : 32), WALKWAY_Y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Under-balcony diagonal brace truss
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (side === 'left') {
      ctx.moveTo(b.x + 40, b.y + b.height);
      ctx.quadraticCurveTo(b.x + b.width * 0.48, b.y + 72, strutX + 4, b.y + 102);
    } else {
      ctx.moveTo(b.x + b.width - 40, b.y + b.height);
      ctx.quadraticCurveTo(b.x + b.width * 0.52, b.y + 72, strutX + 20, b.y + 102);
    }
    ctx.stroke();

    // Balcony railing (behind deck edge for clean readability)
    const railTop = b.y - 26;
    const railStart = b.x + 14;
    const railEnd = b.x + b.width - 14;
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.28)';
    ctx.lineWidth = 1.5;
    for (let rx = railStart; rx <= railEnd; rx += 28) {
      ctx.beginPath();
      ctx.moveTo(rx, railTop);
      ctx.lineTo(rx, b.y);
      ctx.stroke();
    }
    // Mid rail & brass top handrail
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.22)';
    ctx.beginPath();
    ctx.moveTo(railStart, b.y - 12);
    ctx.lineTo(railEnd, b.y - 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.56)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(railStart - 2, railTop);
    ctx.lineTo(railEnd + 2, railTop);
    ctx.stroke();

    // Main metallic deck slab
    const deckGrad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.height);
    deckGrad.addColorStop(0, '#2C254B');
    deckGrad.addColorStop(0.28, '#191731');
    deckGrad.addColorStop(1, '#0C0F1E');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.width, b.height, 4);
    ctx.fill();

    // Crisp gold upper trim line & subtle cyan/gold underside lip
    ctx.fillStyle = 'rgba(245, 199, 106, 0.52)';
    ctx.fillRect(b.x + 2, b.y, b.width - 4, 2);
    ctx.fillStyle = 'rgba(245, 199, 106, 0.14)';
    ctx.fillRect(b.x + 12, b.y + b.height - 2, b.width - 24, 1.5);

    ctx.restore();
  }

  function drawSidePlatform(ctx, plat) {
    ctx.save();

    // Subtle soft drop shadow beneath floating platform
    const shadow = ctx.createRadialGradient(
      plat.x + plat.width * 0.5,
      plat.y + plat.height + 6,
      4,
      plat.x + plat.width * 0.5,
      plat.y + plat.height + 6,
      plat.width * 0.55
    );
    shadow.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(plat.x - 10, plat.y + plat.height, plat.width + 20, 22);

    // Metallic bevelled platform slab
    const grad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
    grad.addColorStop(0, '#2A2348');
    grad.addColorStop(0.35, '#17152D');
    grad.addColorStop(1, '#0B0E1D');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(plat.x, plat.y, plat.width, plat.height, 4);
    ctx.fill();

    // Gold top contact edge
    ctx.fillStyle = 'rgba(245, 199, 106, 0.55)';
    ctx.fillRect(plat.x + 4, plat.y, plat.width - 8, 2);

    // Subtle underside stabilizer fins & glowing core node
    ctx.fillStyle = '#0D1022';
    ctx.beginPath();
    ctx.moveTo(plat.x + 16, plat.y + plat.height);
    ctx.lineTo(plat.x + plat.width - 16, plat.y + plat.height);
    ctx.lineTo(plat.x + plat.width - 28, plat.y + plat.height + 8);
    ctx.lineTo(plat.x + 28, plat.y + plat.height + 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(245, 199, 106, 0.42)';
    ctx.fillRect(plat.x + plat.width * 0.5 - 12, plat.y + plat.height + 2, 24, 2);

    ctx.restore();
  }

  function drawBalconies(ctx, env) {
    drawSingleBalcony(ctx, env.balconies.left, 'left');
    drawSingleBalcony(ctx, env.balconies.right, 'right');

    for (let i = 0; i < env.platforms.length; i += 1) {
      drawSidePlatform(ctx, env.platforms[i]);
    }
  }

  /* ------------------------------------------------------------------------
     4. WIDE CENTRAL WALKWAY & LOWER ATRIUM
     ------------------------------------------------------------------------ */
  function drawCentralWalkway(ctx, env, elapsedTime) {
    ctx.save();

    // Deep lower atrium background below walkway
    const lowerGrad = ctx.createLinearGradient(0, WALKWAY_Y + WALKWAY_H, 0, WORLD_H);
    lowerGrad.addColorStop(0, '#090C19');
    lowerGrad.addColorStop(1, '#050710');
    ctx.fillStyle = lowerGrad;
    ctx.fillRect(0, WALKWAY_Y + WALKWAY_H, WORLD_W, WORLD_H - (WALKWAY_Y + WALKWAY_H));

    // Distant arched lower-deck support vaults for layered depth
    ctx.fillStyle = '#0E1225';
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.1)';
    ctx.lineWidth = 1.5;
    for (let ax = 150; ax <= 1130; ax += 196) {
      ctx.beginPath();
      ctx.arc(ax, WORLD_H + 10, 74, Math.PI, 0, false);
      ctx.stroke();

      // Vertical heavy structural stanchions
      ctx.fillRect(ax - 12, WALKWAY_Y + WALKWAY_H, 24, WORLD_H - (WALKWAY_Y + WALKWAY_H));
    }

    // Main central walkway metallic slab
    const deckGrad = ctx.createLinearGradient(0, WALKWAY_Y, 0, WALKWAY_Y + WALKWAY_H);
    deckGrad.addColorStop(0, '#2B2449');
    deckGrad.addColorStop(0.18, '#1B1934');
    deckGrad.addColorStop(0.75, '#111226');
    deckGrad.addColorStop(1, '#080B16');
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, WALKWAY_Y, WORLD_W, WALKWAY_H);

    // Repeating geometric floor tile seams across walkway
    ctx.strokeStyle = 'rgba(245, 245, 247, 0.06)';
    ctx.lineWidth = 1;
    for (let tx = 40; tx < WORLD_W; tx += 64) {
      ctx.beginPath();
      ctx.moveTo(tx, WALKWAY_Y + 2);
      ctx.lineTo(tx, WALKWAY_Y + WALKWAY_H - 4);
      ctx.stroke();
    }

    // Subtle pulsing bimetallic power conduit channel inlaid inside walkway
    const pulse = 0.55 + 0.25 * Math.sin(elapsedTime * 1.4);
    ctx.fillStyle = 'rgba(11, 16, 32, 0.85)';
    ctx.fillRect(60, WALKWAY_Y + 18, WORLD_W - 120, 6);
    ctx.fillStyle = 'rgba(245, 199, 106, ' + (0.26 * pulse).toFixed(3) + ')';
    ctx.fillRect(90, WALKWAY_Y + 20, WORLD_W - 180, 2);

    // Crisp beveled floor top surface highlight
    ctx.fillStyle = 'rgba(245, 199, 106, 0.48)';
    ctx.fillRect(0, WALKWAY_Y, WORLD_W, 2);

    // Underside structural girder line
    ctx.fillStyle = 'rgba(167, 169, 181, 0.14)';
    ctx.fillRect(0, WALKWAY_Y + WALKWAY_H - 2, WORLD_W, 2);

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     5. ARCHITECTURAL DETAILS, CONTROL PANELS, LATCHES & INSTRUMENTS
     ------------------------------------------------------------------------ */
  function drawPillar(ctx, x, topY, bottomY, width) {
    ctx.save();
    const g = ctx.createLinearGradient(x, topY, x + width, topY);
    g.addColorStop(0, '#0D1020');
    g.addColorStop(0.32, '#221E3D');
    g.addColorStop(0.68, '#16152C');
    g.addColorStop(1, '#090C18');
    ctx.fillStyle = g;
    ctx.fillRect(x, topY, width, bottomY - topY);

    // Subtle vertical flute line
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + width * 0.5, topY + 12);
    ctx.lineTo(x + width * 0.5, bottomY - 12);
    ctx.stroke();

    // Brass collar rings at top and bottom capitals
    ctx.fillStyle = 'rgba(245, 199, 106, 0.36)';
    ctx.fillRect(x - 4, topY, width + 8, 5);
    ctx.fillRect(x - 3, bottomY - 8, width + 6, 4);
    ctx.fillStyle = '#14142A';
    ctx.fillRect(x - 4, bottomY - 4, width + 8, 4);
    ctx.restore();
  }

  function drawControlPanel(ctx, panel, elapsedTime) {
    const x = panel.x;
    const baseY = panel.y;
    const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 1.9 + x * 0.01);

    ctx.save();

    // Subtle floor aura beneath console
    const glow = ctx.createRadialGradient(x, baseY - 26, 4, x, baseY - 20, 42);
    glow.addColorStop(0, 'rgba(245, 199, 106, ' + (0.18 * pulse).toFixed(3) + ')');
    glow.addColorStop(1, 'rgba(245, 199, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, baseY - 24, 42, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted pedestal column
    ctx.fillStyle = '#17152F';
    ctx.beginPath();
    ctx.moveTo(x - 14, baseY);
    ctx.lineTo(x + 14, baseY);
    ctx.lineTo(x + 9, baseY - 34);
    ctx.lineTo(x - 9, baseY - 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Angled bimetallic console head
    ctx.fillStyle = '#251E44';
    ctx.beginPath();
    ctx.roundRect(x - 22, baseY - 48, 44, 18, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.62)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Miniature glowing diagnostic bar (representing Umbra/Penumbra balance)
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(x - 15, baseY - 43, 30, 8);
    ctx.fillStyle = 'rgba(245, 199, 106, ' + (0.85 * pulse).toFixed(3) + ')';
    ctx.fillRect(x - 13, baseY - 40, 12, 2);
    ctx.fillStyle = 'rgba(245, 245, 247, ' + (0.65 * pulse).toFixed(3) + ')';
    ctx.fillRect(x + 1, baseY - 40, 11, 2);

    ctx.restore();
  }

  function drawCircuitLatch(ctx, latch, elapsedTime) {
    const x = latch.x;
    const y = latch.y;
    const pulse = 0.6 + 0.4 * Math.sin(elapsedTime * 1.6 + x * 0.02);

    ctx.save();

    // Wall conduit line descending cleanly to the main walkway channel
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x, WALKWAY_Y + 18);
    ctx.stroke();

    // Concentric bimetallic latch socket
    ctx.fillStyle = '#0D1022';
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Opposing half-moon Umbra & Penumbra ring arcs
    ctx.strokeStyle = 'rgba(245, 199, 106, ' + (0.68 * pulse).toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 9.5, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 245, 247, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, 9.5, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    // Subtle center core indicator
    ctx.fillStyle = 'rgba(245, 199, 106, ' + (0.52 * pulse).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawInstrument(ctx, type, x, baseY, facingRight) {
    ctx.save();
    ctx.translate(x, baseY);
    if (!facingRight) ctx.scale(-1, 1);

    if (type === 'armillary') {
      // Brass tripod stand + concentric armillary sphere
      ctx.strokeStyle = 'rgba(245, 199, 106, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(0, -48);
      ctx.moveTo(-12, 0);
      ctx.lineTo(0, -20);
      ctx.lineTo(12, 0);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 199, 106, 0.52)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, -64, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -64, 17, 6.5, 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -64, 6.5, 17, -0.35, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#F5C76A';
      ctx.beginPath();
      ctx.arc(0, -64, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'telescope') {
      // Compact brass observatory sighting telescope
      ctx.strokeStyle = 'rgba(167, 169, 181, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(0, -34);
      ctx.lineTo(14, 0);
      ctx.stroke();

      ctx.save();
      ctx.translate(0, -38);
      ctx.rotate(-0.48);
      ctx.fillStyle = '#221C3E';
      ctx.beginPath();
      ctx.roundRect(-18, -5, 42, 10, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(245, 199, 106, 0.72)';
      ctx.fillRect(19, -6, 3.5, 12);
      ctx.fillRect(-4, -5.5, 2.5, 11);
      ctx.restore();
    } else if (type === 'barometer') {
      // Tall scientific celestial dial pillar
      ctx.fillStyle = '#18152F';
      ctx.beginPath();
      ctx.roundRect(-8, -62, 16, 62, [4, 4, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 199, 106, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#0B1020';
      ctx.beginPath();
      ctx.arc(0, -48, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 199, 106, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(6, -54);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawArchitecturalDetails(ctx, env, elapsedTime) {
    // Subtle outer hall paneling and structural tie beams grounding perimeter pillars
    ctx.save();
    ctx.fillStyle = '#0D1022';
    ctx.fillRect(0, 134, 96, 12);
    ctx.fillRect(WORLD_W - 96, 134, 96, 12);
    ctx.fillStyle = 'rgba(245, 199, 106, 0.2)';
    ctx.fillRect(0, 145, 96, 1);
    ctx.fillRect(WORLD_W - 96, 145, 96, 1);
    // Faint outer wall ribs flanking the dome hall
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 178, 30, 180);
    ctx.strokeRect(WORLD_W - 50, 178, 30, 180);
    ctx.restore();

    // Decorative perimeter metallic pillars flanking the observatory
    drawPillar(ctx, 64, 140, WALKWAY_Y, 26);
    drawPillar(ctx, WORLD_W - 90, 140, WALKWAY_Y, 26);

    // Subtle scientific wall panel recesses along lower chamber walls
    ctx.save();
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.1)';
    ctx.lineWidth = 1;
    for (let px = 140; px <= 1080; px += 196) {
      ctx.strokeRect(px, 466, 68, 70);
    }
    ctx.restore();

    // Decorative scientific instruments positioned neatly on balconies
    drawInstrument(ctx, env.instruments.left, env.balconies.left.x + 56, env.balconies.left.y, true);
    drawInstrument(ctx, env.instruments.right, env.balconies.right.x + env.balconies.right.width - 56, env.balconies.right.y, false);

    // Circuit latch sockets along the lower wall conduit line
    for (let i = 0; i < env.circuitLatches.length; i += 1) {
      drawCircuitLatch(ctx, env.circuitLatches[i], elapsedTime);
    }

    // Bimetallic control panel stations
    for (let i = 0; i < env.controlPanels.length; i += 1) {
      drawControlPanel(ctx, env.controlPanels[i], elapsedTime);
    }
  }

  /* ------------------------------------------------------------------------
     6. UMBRA, PENUMBRA & SUNLIGHT VISUAL ZONES
     ------------------------------------------------------------------------ */
  function drawLightingZones(ctx, env, elapsedTime) {
    const sunInt = transition.sunIntensity;
    const umbraDepth = transition.umbraDepth;
    const shimmer = 0.92 + 0.08 * Math.sin(elapsedTime * 0.55);

    ctx.save();

    // Clip all volumetric beams & shadow zones strictly inside the observatory dome interior
    ctx.beginPath();
    ctx.ellipse(DOME_CX, DOME_BASE_Y, DOME_RX - 2, DOME_RY - 2, 0, Math.PI, 0, false);
    ctx.lineTo(DOME_CX + DOME_RX - 2, WALKWAY_Y + 6);
    ctx.lineTo(DOME_CX - DOME_RX + 2, WALKWAY_Y + 6);
    ctx.closePath();
    ctx.clip();

    for (let i = 0; i < env.zones.length; i += 1) {
      const z = env.zones[i];
      const left = z.x;
      const right = z.x + z.width;
      const midX = left + z.width * 0.5;

      if (z.type === 'umbra') {
        // Deep navy & dark purple shadow column with softly feathered edges
        const uGrad = ctx.createLinearGradient(0, DOME_BASE_Y - 120, 0, WALKWAY_Y + 4);
        uGrad.addColorStop(0, 'rgba(6, 9, 22, 0)');
        uGrad.addColorStop(0.35, 'rgba(9, 10, 26, ' + (umbraDepth * 0.44).toFixed(3) + ')');
        uGrad.addColorStop(1, 'rgba(11, 10, 28, ' + (umbraDepth * 0.62).toFixed(3) + ')');
        ctx.fillStyle = uGrad;
        ctx.fillRect(left, DOME_BASE_Y - 120, z.width, WALKWAY_Y - (DOME_BASE_Y - 120) + 2);
      } else if (z.type === 'penumbra') {
        // Partial illumination: soft purple blending into muted gold with gentle horizontal feathering
        const pGrad = ctx.createLinearGradient(0, 120, 0, WALKWAY_Y + 4);
        pGrad.addColorStop(0, 'rgba(245, 199, 106, 0)');
        pGrad.addColorStop(0.45, 'rgba(92, 62, 126, ' + (0.14 * sunInt * shimmer).toFixed(3) + ')');
        pGrad.addColorStop(0.88, 'rgba(245, 199, 106, ' + (0.11 * sunInt * shimmer).toFixed(3) + ')');
        pGrad.addColorStop(1, 'rgba(245, 199, 106, ' + (0.04 * sunInt).toFixed(3) + ')');
        ctx.fillStyle = pGrad;
        ctx.fillRect(left, 120, z.width, WALKWAY_Y - 120);
      } else if (z.type === 'sunlight') {
        // Volumetric golden sunlight beam angling softly from dome skylight onto zone
        const topShift = transition.beamShift * 0.6;
        const topLeft = Utils.clamp(left + 18 + topShift, 120, WORLD_W - 160);
        const topRight = Utils.clamp(right - 18 + topShift, topLeft + 60, WORLD_W - 120);

        const beamGrad = ctx.createLinearGradient(midX + topShift, 64, midX, WALKWAY_Y);
        beamGrad.addColorStop(0, 'rgba(245, 199, 106, ' + (0.3 * sunInt * shimmer).toFixed(3) + ')');
        beamGrad.addColorStop(0.55, 'rgba(245, 199, 106, ' + (0.14 * sunInt * shimmer).toFixed(3) + ')');
        beamGrad.addColorStop(1, 'rgba(245, 199, 106, ' + (0.06 * sunInt * shimmer).toFixed(3) + ')');

        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(topLeft, 64);
        ctx.lineTo(topRight, 64);
        ctx.lineTo(right, WALKWAY_Y);
        ctx.lineTo(left, WALKWAY_Y);
        ctx.closePath();
        ctx.fill();

        // Warm golden floor bounce reflection pool
        const bounce = ctx.createRadialGradient(midX, WALKWAY_Y + 2, 6, midX, WALKWAY_Y + 2, z.width * 0.56);
        bounce.addColorStop(0, 'rgba(245, 199, 106, ' + (0.34 * sunInt * shimmer).toFixed(3) + ')');
        bounce.addColorStop(1, 'rgba(245, 199, 106, 0)');
        ctx.fillStyle = bounce;
        ctx.beginPath();
        ctx.ellipse(midX, WALKWAY_Y + 2, z.width * 0.56, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Unclipped crisp floor zone indicator strips inlaid along walkway surface
    ctx.save();
    for (let i = 0; i < env.zones.length; i += 1) {
      const z = env.zones[i];
      if (z.type === 'umbra') {
        ctx.fillStyle = 'rgba(33, 22, 56, 0.82)';
      } else if (z.type === 'penumbra') {
        ctx.fillStyle = 'rgba(245, 199, 106, 0.34)';
      } else {
        ctx.fillStyle = 'rgba(245, 199, 106, 0.9)';
      }
      ctx.fillRect(z.x + 4, WALKWAY_Y + 2, z.width - 8, 3);
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     7. ATMOSPHERE, FLOATING PARTICLES & VIGNETTE
     ------------------------------------------------------------------------ */
  function drawAtmosphere(ctx, env, elapsedTime) {
    const sunInt = transition.sunIntensity;
    ctx.save();

    // Subtle floating golden dust motes across the illuminated chamber
    for (let i = 0; i < MOTES.length; i += 1) {
      const m = MOTES[i];
      const yProgress = (m.ny - elapsedTime * m.speedY) % 1;
      const ny = yProgress < 0 ? yProgress + 1 : yProgress;
      const x = 100 + m.nx * (WORLD_W - 200) + Math.sin(elapsedTime * m.swaySpeed + m.phase) * m.swayAmp;
      const y = 110 + ny * (WALKWAY_Y - 125);
      const fade = Math.sin(ny * Math.PI);

      // Brighten particles gently if inside a sunlight zone
      let boost = 0.45;
      for (let z = 0; z < env.zones.length; z += 1) {
        const zone = env.zones[z];
        if (x >= zone.x && x <= zone.x + zone.width) {
          if (zone.type === 'sunlight') boost = 1.15 * sunInt;
          else if (zone.type === 'penumbra') boost = 0.72;
          break;
        }
      }

      const alpha = Utils.clamp(m.alpha * fade * boost, 0, 0.82);
      if (alpha <= 0.01) continue;

      ctx.fillStyle = 'rgba(245, 199, 106, ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft atmospheric depth vignette framing the observatory
    const vignette = ctx.createRadialGradient(
      WORLD_W * 0.5,
      WORLD_H * 0.48,
      360,
      WORLD_W * 0.5,
      WORLD_H * 0.5,
      780
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(5, 7, 16, 0.52)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     CAMERA, COLLISION & INTERACTION HELPERS (PHASE 5)
     ------------------------------------------------------------------------ */
  function getPlayableBounds() {
    return {
      minX: 96,
      maxX: WORLD_W - 96,
      minY: 486,
      maxY: WALKWAY_Y
    };
  }

  function getObstacles() {
    // Solid perimeter pillars flanking the observatory interior
    return [
      { x: 64, y: 140, width: 26, height: WALKWAY_Y - 140 },
      { x: WORLD_W - 90, y: 140, width: 26, height: WALKWAY_Y - 140 }
    ];
  }

  function getInteractables(levelNumber) {
    const env = getEnvironmentConfig(levelNumber);
    const items = [];

    env.controlPanels.forEach(function (panel, idx) {
      items.push({
        id: 'panel-' + (idx + 1),
        type: 'control_panel',
        name: 'Bimetallic Control Panel ' + Utils.padTwoDigits(idx + 1),
        hint: 'SPACE / Click',
        x: panel.x,
        y: panel.y - 28,
        radius: 68
      });
    });

    env.circuitLatches.forEach(function (latch, idx) {
      items.push({
        id: 'latch-' + (idx + 1),
        type: 'circuit_latch',
        name: 'Circuit Latch ' + Utils.padTwoDigits(idx + 1),
        hint: 'SPACE / Click',
        x: latch.x,
        y: latch.y,
        radius: 62
      });
    });

    return items;
  }

  function findNearestInteractable(levelNumber, x, y, maxRadius) {
    const items = getInteractables(levelNumber);
    let nearest = null;
    let bestDist = Utils.isFiniteNumber(maxRadius) ? maxRadius : 78;

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const dist = Math.hypot(x - item.x, y - 24 - item.y);
      const limit = Math.max(bestDist, item.radius);
      if (dist <= limit && dist < bestDist) {
        bestDist = dist;
        nearest = item;
      }
    }
    return nearest;
  }

  function getViewportTransform(viewportW, viewportH) {
    const scale = Math.min(viewportW / WORLD_W, viewportH / WORLD_H);
    const offsetX = (viewportW - WORLD_W * scale) * 0.5;
    const offsetY = (viewportH - WORLD_H * scale) * 0.5;
    return { scale, offsetX, offsetY };
  }

  function screenToWorld(screenX, screenY, viewportW, viewportH) {
    const t = getViewportTransform(viewportW, viewportH);
    return {
      x: (screenX - t.offsetX) / (t.scale || 1),
      y: (screenY - t.offsetY) / (t.scale || 1)
    };
  }

  function drawInteractionPrompt(ctx, interactable, elapsedTime) {
    if (!interactable) return;
    const bob = Math.sin(elapsedTime * 3.2) * 3;
    const x = interactable.x;
    const y = interactable.y - 60 + bob;

    ctx.save();

    // Subtle target ring around the interactive object
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(interactable.x, interactable.y, 24 + Math.sin(elapsedTime * 3.2) * 2.5, 0, Math.PI * 2);
    ctx.stroke();

    // Floating rounded pill showing object name & hint
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    const nameW = ctx.measureText(interactable.name).width;
    ctx.font = '500 10px "Cascadia Code", Consolas, monospace';
    const hintW = ctx.measureText(interactable.hint).width;
    const boxW = Math.max(nameW, hintW) + 28;
    const boxH = 38;

    ctx.fillStyle = 'rgba(11, 16, 32, 0.9)';
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - boxW * 0.5, y - boxH * 0.5, boxW, boxH, 9);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F5F5F7';
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(interactable.name, x, y - 7);
    ctx.fillStyle = '#F5C76A';
    ctx.font = '500 10px "Cascadia Code", Consolas, monospace';
    ctx.fillText(interactable.hint, x, y + 9);

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     PUBLIC RENDER ENTRYPOINT
     ------------------------------------------------------------------------ */
  function render(ctx, viewportW, viewportH, levelNumber, elapsedTime, animated, playerSnapshot, activeInteractable, networkState, selectedComponentId, interactiveObjects, selectedObjectId) {
    if (!ctx || viewportW === 0 || viewportH === 0) return;

    const env = getEnvironmentConfig(levelNumber);
    const renderTime = animated ? elapsedTime : 0;

    if (animated) {
      stepTransition(env);
    } else {
      transition.sunIntensity = env.sunIntensity;
      transition.umbraDepth = env.umbraDepth;
      transition.beamShift = env.skylight.beamShift;
      transition.levelNumber = env.levelNumber;
    }

    // 1. Edge-to-edge sky backdrop
    drawBackground(ctx, env, renderTime, viewportW, viewportH);

    // Compute uniform aspect-fit camera transform for the 1280x720 world
    const transform = getViewportTransform(viewportW, viewportH);

    ctx.save();
    ctx.translate(transform.offsetX, transform.offsetY);
    ctx.scale(transform.scale, transform.scale);

    // 2. Layered Observatory Interior Pipeline
    drawCosmicScenery(ctx, env, renderTime);
    drawObservatoryDome(ctx, env, renderTime);
    drawBalconies(ctx, env);
    drawCentralWalkway(ctx, env, renderTime);
    drawArchitecturalDetails(ctx, env, renderTime);
    if (BimetallicNetwork && networkState) {
      BimetallicNetwork.drawNetworkConnections(ctx, networkState, renderTime);
      for (let i = 0; i < networkState.components.length; i += 1) {
        const comp = networkState.components[i];
        BimetallicNetwork.drawBimetallicComponent(
          ctx,
          comp,
          renderTime,
          comp.id === selectedComponentId
        );
        if (CircuitLatch && Array.isArray(networkState.latches) && networkState.latches[i]) {
          CircuitLatch.drawLatchOverlay(ctx, networkState.latches[i], renderTime);
        }
      }
    }
    if (Lighting) {
      Lighting.drawDynamicLighting(ctx, renderTime);
    } else {
      drawLightingZones(ctx, env, renderTime);
    }
    if (InteractiveObjects && Array.isArray(interactiveObjects)) {
      for (let i = 0; i < interactiveObjects.length; i += 1) {
        const obj = interactiveObjects[i];
        InteractiveObjects.renderInteractiveObject(
          ctx,
          obj,
          renderTime,
          obj.id === selectedObjectId
        );
      }
    }
    if (Player && playerSnapshot) {
      Player.drawPlayer(ctx, playerSnapshot);
    }
    if (activeInteractable) {
      drawInteractionPrompt(ctx, activeInteractable, renderTime);
    }
    drawAtmosphere(ctx, env, renderTime);

    ctx.restore();
  }

  namespace.Environment = Object.freeze({
    WORLD_WIDTH: WORLD_W,
    WORLD_HEIGHT: WORLD_H,
    getConfig: getEnvironmentConfig,
    getAllConfigs: function () {
      return LEVEL_ENVIRONMENTS;
    },
    getPlayableBounds,
    getObstacles,
    getInteractables,
    findNearestInteractable,
    screenToWorld,
    render,
    // Individual layer helpers exposed for maintainability & future extensions
    drawBackground,
    drawObservatoryDome,
    drawBalconies,
    drawCentralWalkway,
    drawArchitecturalDetails,
    drawLightingZones,
    drawAtmosphere
  });
})(window);
