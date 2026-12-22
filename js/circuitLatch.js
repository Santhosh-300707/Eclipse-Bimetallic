(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;
  const BimetallicNetwork = namespace.BimetallicNetwork;

  if (!Utils || !BimetallicNetwork) {
    throw new Error('Utils and BimetallicNetwork must be loaded before circuitLatch.js');
  }

  const ACTIVATION_DURATION = 1.25; // seconds

  /**
   * Reusable level latch requirement templates for all 5 levels.
   * Actual level layouts consume these in Phase 10.
   */
  const LEVEL_LATCH_PRESETS = Utils.deepFreeze({
    1: { requiredLightZone: 'ANY', requireNetworkComplete: false },
    2: { requiredLightZone: 'PENUMBRA', requireNetworkComplete: false },
    3: { requiredLightZone: 'SUNLIGHT', requireNetworkComplete: false },
    4: { requiredLightZone: 'ANY', requireNetworkComplete: true },
    5: { requiredLightZone: 'SUNLIGHT', requireNetworkComplete: true }
  });

  function createCircuitLatch(component, levelNumber) {
    const preset = LEVEL_LATCH_PRESETS[levelNumber] || LEVEL_LATCH_PRESETS[1];
    return {
      id: component.id,
      name: component.name,
      x: component.x,
      y: component.y,
      requiredTempRange: {
        min: Math.round(component.targetTemperature - component.tempTolerance),
        max: Math.round(component.targetTemperature + component.tempTolerance)
      },
      requiredAlignment: component.requiredAlignment,
      requiredLightZone: preset.requiredLightZone,
      requireNetworkComplete: preset.requireNetworkComplete,
      connectedComponentIds: [component.id],
      status: 'LOCKED', // LOCKED | READY | ACTIVATING | ACTIVATED | FAILED
      activationProgress: 0,
      lastValidation: null
    };
  }

  function buildLatchesForNetwork(network, levelNumber) {
    if (!network || !Array.isArray(network.components)) return [];
    return network.components.map(function (comp) {
      return createCircuitLatch(comp, levelNumber);
    });
  }

  function checkTemperatureRequirement(component) {
    const chk = BimetallicNetwork.checkComponentAlignment(component);
    return chk.tempOk;
  }

  function checkAlignmentRequirement(component) {
    const chk = BimetallicNetwork.checkComponentAlignment(component);
    return chk.alignmentOk;
  }

  function checkLightingRequirement(latch, lightZone) {
    if (!latch || latch.requiredLightZone === 'ANY') return true;
    return lightZone === latch.requiredLightZone;
  }

  function checkNetworkRequirement(latch, network) {
    if (!latch || !latch.requireNetworkComplete) return true;
    return Boolean(network && network.validation && network.validation.complete);
  }

  function validateLatchRequirements(latch, component, lightZone, network) {
    const tempOk = checkTemperatureRequirement(component);
    const alignOk = checkAlignmentRequirement(component);
    const lightOk = checkLightingRequirement(latch, lightZone);
    const networkOk = checkNetworkRequirement(latch, network);
    const allMet = tempOk && alignOk && lightOk && networkOk;

    return {
      tempOk,
      alignOk,
      lightOk,
      networkOk,
      allMet
    };
  }

  function getLatchFeedback(latch, validation) {
    if (!latch) return '';
    if (latch.status === 'ACTIVATED') return 'Circuit latch activated and locked online.';
    if (latch.status === 'ACTIVATING') {
      return 'Energizing circuit... ' + Math.round(latch.activationProgress * 100) + '%';
    }
    if (!validation) return 'Inspect requirements to activate.';
    if (validation.allMet) return 'All requirements satisfied. Ready to activate.';

    const missing = [];
    if (!validation.tempOk) missing.push('temperature');
    if (!validation.alignOk) missing.push('alignment');
    if (!validation.lightOk) missing.push('lighting (' + latch.requiredLightZone + ')');
    if (!validation.networkOk) missing.push('connected network');
    return 'Adjust ' + missing.join(', ') + ' to unlock activation.';
  }

  function activateCircuitLatch(latch) {
    if (!latch) return false;
    if (latch.status !== 'READY') return false;
    latch.status = 'ACTIVATING';
    latch.activationProgress = 0;
    return true;
  }

  function updateLatchStatus(latch, component, lightZone, network, deltaSeconds) {
    if (!latch || !component) return;
    if (latch.status === 'ACTIVATED') {
      latch.lastValidation = { tempOk: true, alignOk: true, lightOk: true, networkOk: true, allMet: true };
      return;
    }

    const dt = Utils.isFiniteNumber(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
    if (latch.status === 'ACTIVATING') {
      latch.activationProgress = Math.min(1, latch.activationProgress + dt / ACTIVATION_DURATION);
      if (latch.activationProgress >= 1) {
        latch.status = 'ACTIVATED';
      }
      return;
    }

    const validation = validateLatchRequirements(latch, component, lightZone, network);
    latch.lastValidation = validation;
    latch.status = validation.allMet ? 'READY' : 'LOCKED';
  }

  function drawLatchOverlay(ctx, latch, elapsedTime) {
    if (!ctx || !latch) return;
    if (latch.status !== 'ACTIVATING' && latch.status !== 'ACTIVATED') return;

    const x = latch.x;
    const y = latch.y;
    const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 4.0);

    ctx.save();
    if (latch.status === 'ACTIVATING') {
      // Expanding golden activation ring
      ctx.strokeStyle = 'rgba(245, 199, 106, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 22, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * latch.activationProgress);
      ctx.stroke();
    } else if (latch.status === 'ACTIVATED') {
      // Steady glowing activated halo + outer brass ring
      const glow = ctx.createRadialGradient(x, y, 8, x, y, 36);
      glow.addColorStop(0, 'rgba(245, 199, 106, ' + (0.38 * pulse).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(245, 199, 106, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(245, 199, 106, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y, 21, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  namespace.CircuitLatch = Object.freeze({
    LEVEL_LATCH_PRESETS,
    createCircuitLatch,
    buildLatchesForNetwork,
    checkTemperatureRequirement,
    checkAlignmentRequirement,
    checkLightingRequirement,
    checkNetworkRequirement,
    validateLatchRequirements,
    getLatchFeedback,
    activateCircuitLatch,
    updateLatchStatus,
    drawLatchOverlay
  });
})(window);
