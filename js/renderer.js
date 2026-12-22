(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Config = namespace.Config;
  const Utils = namespace.Utils;
  const Levels = namespace.Levels;

  if (!Config || !Utils || !Levels) {
    throw new Error('Config, Utils, and Levels must be loaded before renderer.js');
  }

  let canvas = null;
  let ctx = null;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let currentDpr = 1;
  let stars = [];

  function generateAmbientStars(count) {
    const rand = Utils.createSeededRandom(20261222);
    const items = [];
    for (let i = 0; i < count; i += 1) {
      items.push({
        nx: rand(),
        ny: rand(),
        radius: 0.65 + rand() * 1.35,
        baseAlpha: 0.16 + rand() * 0.42,
        twinkleSpeed: 0.45 + rand() * 1.15,
        twinklePhase: rand() * Math.PI * 2,
        warm: rand() > 0.72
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
    stars = generateAmbientStars(68);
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

  function drawBackdrop(width, height, centerX, centerY) {
    const colors = Config.COLORS;
    const maxRadius = Math.hypot(width, height) * 0.62;

    const bgGradient = ctx.createRadialGradient(
      centerX,
      centerY,
      maxRadius * 0.04,
      centerX,
      centerY,
      maxRadius
    );
    bgGradient.addColorStop(0, colors.darkPurple);
    bgGradient.addColorStop(0.55, '#13132B');
    bgGradient.addColorStop(1, colors.deepNavy);

    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);
  }

  function drawBlueprintGrid(width, height, centerX, centerY) {
    const colors = Config.COLORS;
    const cellSize = width < 640 ? 48 : 64;

    ctx.save();
    ctx.lineWidth = 1;

    // Minor architectural grid centered symmetrically
    ctx.strokeStyle = colors.gridLine;
    ctx.beginPath();
    for (let x = centerX % cellSize; x < width; x += cellSize) {
      const alignedX = Math.floor(x) + 0.5;
      ctx.moveTo(alignedX, 0);
      ctx.lineTo(alignedX, height);
    }
    for (let y = centerY % cellSize; y < height; y += cellSize) {
      const alignedY = Math.floor(y) + 0.5;
      ctx.moveTo(0, alignedY);
      ctx.lineTo(width, alignedY);
    }
    ctx.stroke();

    // Subtle primary axis crosshairs
    ctx.strokeStyle = colors.gridMajor;
    ctx.beginPath();
    ctx.moveTo(Math.floor(centerX) + 0.5, 0);
    ctx.lineTo(Math.floor(centerX) + 0.5, height);
    ctx.moveTo(0, Math.floor(centerY) + 0.5);
    ctx.lineTo(width, Math.floor(centerY) + 0.5);
    ctx.stroke();

    ctx.restore();
  }

  function drawStarlight(width, height, elapsedTime) {
    ctx.save();
    for (let i = 0; i < stars.length; i += 1) {
      const star = stars[i];
      const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * star.twinkleSpeed + star.twinklePhase);
      const alpha = star.baseAlpha * pulse;
      const x = star.nx * width;
      const y = star.ny * height;

      ctx.fillStyle = star.warm
        ? 'rgba(245, 199, 106, ' + alpha.toFixed(3) + ')'
        : 'rgba(245, 245, 247, ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEclipseNetwork(centerX, centerY, minDim, elapsedTime, selectedLevel) {
    const colors = Config.COLORS;
    const outerRadius = minDim * 0.34;
    const innerRingRadius = minDim * 0.245;
    const coreRadius = minDim * 0.145;
    const totalLevels = Levels.getLevelCount();

    ctx.save();

    // Soft penumbra corona halo
    const halo = ctx.createRadialGradient(
      centerX,
      centerY,
      coreRadius * 0.7,
      centerX,
      centerY,
      outerRadius * 1.28
    );
    halo.addColorStop(0, 'rgba(245, 199, 106, 0.22)');
    halo.addColorStop(0.38, 'rgba(245, 199, 106, 0.06)');
    halo.addColorStop(0.75, 'rgba(33, 22, 56, 0.16)');
    halo.addColorStop(1, 'rgba(11, 16, 32, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(centerX, centerY, outerRadius * 1.28, 0, Math.PI * 2);
    ctx.fill();

    // Outer orbital network ring
    ctx.strokeStyle = colors.ringMuted;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Slowly rotating dashed calibration arc
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(elapsedTime * 0.055);
    ctx.strokeStyle = colors.ringGold;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([10, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, innerRingRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Subtle secondary counter-rotating partial arcs
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(-elapsedTime * 0.038);
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, outerRadius * 0.86, 0.2, 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, outerRadius * 0.86, Math.PI + 0.2, Math.PI + 1.35);
    ctx.stroke();
    ctx.restore();

    // Compute and draw the 5 orbital level nodes
    const nodes = [];
    for (let i = 0; i < totalLevels; i += 1) {
      const levelNumber = i + 1;
      const angle = Utils.degToRad(-90 + i * (360 / totalLevels));
      const x = centerX + Math.cos(angle) * outerRadius;
      const y = centerY + Math.sin(angle) * outerRadius;
      nodes.push({ levelNumber, x, y, angle });
    }

    // Subtle connecting constellation chords between adjacent nodes
    ctx.strokeStyle = 'rgba(167, 169, 181, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < nodes.length; i += 1) {
      const curr = nodes[i];
      const next = nodes[(i + 1) % nodes.length];
      ctx.moveTo(curr.x, curr.y);
      ctx.lineTo(next.x, next.y);
    }
    ctx.stroke();

    // Active radial conduit from eclipse core to the selected blueprint node
    const activeNode = nodes[selectedLevel - 1] || nodes[0];
    if (activeNode) {
      const lineGrad = ctx.createLinearGradient(centerX, centerY, activeNode.x, activeNode.y);
      lineGrad.addColorStop(0, 'rgba(245, 199, 106, 0.08)');
      lineGrad.addColorStop(1, 'rgba(245, 199, 106, 0.72)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(activeNode.x, activeNode.y);
      ctx.stroke();
    }

    // Eclipse disc (Penumbra rim + Umbra shadow core)
    const penumbraRim = ctx.createRadialGradient(
      centerX - coreRadius * 0.28,
      centerY - coreRadius * 0.22,
      coreRadius * 0.2,
      centerX,
      centerY,
      coreRadius * 1.06
    );
    penumbraRim.addColorStop(0, colors.darkPurple);
    penumbraRim.addColorStop(0.84, colors.deepNavy);
    penumbraRim.addColorStop(1, 'rgba(245, 199, 106, 0.72)');

    ctx.fillStyle = penumbraRim;
    ctx.beginPath();
    ctx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle golden rim stroke
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.58)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Offset umbra interior shadow for unmistakable eclipse silhouette
    ctx.fillStyle = colors.deepNavy;
    ctx.beginPath();
    ctx.arc(
      centerX + coreRadius * 0.14,
      centerY - coreRadius * 0.06,
      coreRadius * 0.86,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Draw each of the 5 level markers cleanly
    const pulseWave = 0.5 + 0.5 * Math.sin(elapsedTime * 2.2);
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      const isSelected = node.levelNumber === selectedLevel;
      const nodeRadius = isSelected ? 8.5 : 5.5;

      if (isSelected) {
        const ringRadius = 15 + pulseWave * 5;
        ctx.strokeStyle = 'rgba(245, 199, 106, ' + (0.48 - pulseWave * 0.24).toFixed(3) + ')';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(node.x, node.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isSelected ? colors.gold : colors.nodeInactiveFill;
      ctx.strokeStyle = isSelected ? colors.softWhite : 'rgba(245, 199, 106, 0.55)';
      ctx.lineWidth = isSelected ? 1.5 : 1.2;
      ctx.beginPath();
      ctx.arc(node.x, node.y, nodeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle index label outside each orbital node
      const labelDist = outerRadius + 24;
      const lx = centerX + Math.cos(node.angle) * labelDist;
      const ly = centerY + Math.sin(node.angle) * labelDist;
      ctx.font = '600 10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isSelected ? colors.gold : 'rgba(167, 169, 181, 0.65)';
      ctx.fillText(Utils.padTwoDigits(node.levelNumber), lx, ly);
    }

    ctx.restore();
  }

  function drawCornerBrackets(width, height) {
    const pad = width < 640 ? 16 : 24;
    const arm = width < 640 ? 14 : 20;

    ctx.save();
    ctx.strokeStyle = Config.COLORS.bracket;
    ctx.lineWidth = 1.2;
    ctx.beginPath();

    // Top-left
    ctx.moveTo(pad, pad + arm);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + arm, pad);

    // Top-right
    ctx.moveTo(width - pad - arm, pad);
    ctx.lineTo(width - pad, pad);
    ctx.lineTo(width - pad, pad + arm);

    // Bottom-left
    ctx.moveTo(pad, height - pad - arm);
    ctx.lineTo(pad, height - pad);
    ctx.lineTo(pad + arm, height - pad);

    // Bottom-right
    ctx.moveTo(width - pad - arm, height - pad);
    ctx.lineTo(width - pad, height - pad);
    ctx.lineTo(width - pad, height - pad - arm);

    ctx.stroke();
    ctx.restore();
  }

  function render(stateSnapshot, elapsedTime) {
    if (!ctx || viewportWidth === 0 || viewportHeight === 0) return;

    const width = viewportWidth;
    const height = viewportHeight;
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    const minDim = Math.min(width, height);
    const selectedLevel = stateSnapshot ? stateSnapshot.selectedLevel : 1;

    drawBackdrop(width, height, centerX, centerY);
    drawBlueprintGrid(width, height, centerX, centerY);
    drawStarlight(width, height, elapsedTime);
    drawEclipseNetwork(centerX, centerY, minDim, elapsedTime, selectedLevel);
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
