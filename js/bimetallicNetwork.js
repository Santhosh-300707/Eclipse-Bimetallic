(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;

  if (!Utils) {
    throw new Error('Utils must be loaded before bimetallicNetwork.js');
  }

  /**
   * Reusable thermal & alignment difficulty profiles for all 5 levels.
   * Individual level layouts will consume these profiles in later phases.
   */
  const LEVEL_DIFFICULTY_PROFILES = Utils.deepFreeze({
    1: { level: 1, label: 'Easy · Basic Calibration', tempTolerance: 9, alignmentTolerance: 6.5, sensitivity: 0.45, requiredNodes: 2 },
    2: { level: 2, label: 'Easy-Med · Dual Alignment', tempTolerance: 7.5, alignmentTolerance: 5.5, sensitivity: 0.55, requiredNodes: 2 },
    3: { level: 3, label: 'Medium · Thermal Shift', tempTolerance: 6.5, alignmentTolerance: 4.8, sensitivity: 0.68, requiredNodes: 3 },
    4: { level: 4, label: 'Med-Hard · Interconnected Relay', tempTolerance: 5.5, alignmentTolerance: 4.0, sensitivity: 0.78, requiredNodes: 3 },
    5: { level: 5, label: 'Hard · Grand Convergence', tempTolerance: 4.5, alignmentTolerance: 3.5, sensitivity: 0.85, requiredNodes: 3 }
  });

  const DEFAULT_MIN_TEMP = 0;
  const DEFAULT_MAX_TEMP = 100;
  const DEFAULT_NEUTRAL_TEMP = 50;
  const DEFAULT_ENV_TEMP = 22;
  const MAX_BEND_DEGREES = 32;

  function clampTemperature(value, minTemp, maxTemp) {
    const min = Utils.isFiniteNumber(minTemp) ? minTemp : DEFAULT_MIN_TEMP;
    const max = Utils.isFiniteNumber(maxTemp) ? maxTemp : DEFAULT_MAX_TEMP;
    return Utils.clamp(Utils.isFiniteNumber(value) ? value : DEFAULT_ENV_TEMP, min, max);
  }

  function calculateHeatingRate(component, zoneInfo) {
    if (!zoneInfo) return 0;
    const base = Utils.isFiniteNumber(component && component.heatingRate) ? component.heatingRate : 2.2;
    const intensity = Utils.isFiniteNumber(zoneInfo.intensity) ? zoneInfo.intensity : 0.5;
    if (zoneInfo.zone === 'SUNLIGHT') return base * (0.75 + intensity * 0.65);
    if (zoneInfo.zone === 'PENUMBRA') return base * 0.32 * (0.6 + intensity * 0.6);
    return 0;
  }

  function calculateCoolingRate(component, zoneInfo) {
    if (!zoneInfo || zoneInfo.zone !== 'UMBRA') return 0;
    const base = Utils.isFiniteNumber(component && component.coolingRate) ? component.coolingRate : 1.35;
    const envTemp = Utils.isFiniteNumber(component && component.environmentalTemperature)
      ? component.environmentalTemperature
      : DEFAULT_ENV_TEMP;
    const diff = component.currentTemperature - envTemp;
    if (diff <= 0) return 0;
    // Smooth exponential-style cooling proportional to excess heat
    return Math.min(base * 1.4, base * (0.35 + diff / 45));
  }

  function getTemperatureState(component, deltaTemp) {
    if (!component) return 'COLD';
    const tol = Utils.isFiniteNumber(component.tempTolerance) ? component.tempTolerance : 6;
    const diff = component.currentTemperature - component.targetTemperature;
    if (Math.abs(diff) <= tol) return 'OPTIMAL';
    if (diff > tol) return deltaTemp < -0.001 ? 'COOLING' : 'OVERHEATED';
    return deltaTemp > 0.001 ? 'HEATING' : 'COLD';
  }

  /**
   * Mathematical model (simplified differential thermal expansion):
   *   bendingAngle = clamp((temperature - neutralTemp) * sensitivity, -MAX_BEND_DEGREES, MAX_BEND_DEGREES)
   *
   * Assumptions:
   * - Two bonded metallic layers expand linearly at different rates around neutralTemp (50°C).
   * - Positive delta bends clockwise (+°); negative delta bends counter-clockwise (-°).
   * - Output is clamped to [-32°, +32°] for visual stability and readable puzzle feedback.
   */
  function calculateThermalBending(temperature, neutralTemp, sensitivity) {
    const t = Utils.isFiniteNumber(temperature) ? temperature : DEFAULT_NEUTRAL_TEMP;
    const t0 = Utils.isFiniteNumber(neutralTemp) ? neutralTemp : DEFAULT_NEUTRAL_TEMP;
    const k = Utils.isFiniteNumber(sensitivity) ? sensitivity : 0.5;
    return Utils.clamp((t - t0) * k, -MAX_BEND_DEGREES, MAX_BEND_DEGREES);
  }

  function createBimetallicComponent(options) {
    const opts = options || {};
    const minTemperature = Utils.isFiniteNumber(opts.minTemperature) ? opts.minTemperature : DEFAULT_MIN_TEMP;
    const maxTemperature = Utils.isFiniteNumber(opts.maxTemperature) ? opts.maxTemperature : DEFAULT_MAX_TEMP;
    const neutralTemperature = Utils.isFiniteNumber(opts.neutralTemperature) ? opts.neutralTemperature : DEFAULT_NEUTRAL_TEMP;
    const sensitivity = Utils.isFiniteNumber(opts.sensitivity) ? opts.sensitivity : 0.5;
    const targetTemperature = Utils.clamp(
      Utils.isFiniteNumber(opts.targetTemperature) ? opts.targetTemperature : 68,
      minTemperature,
      maxTemperature
    );
    const currentTemperature = Utils.clamp(
      Utils.isFiniteNumber(opts.currentTemperature) ? opts.currentTemperature : 34,
      minTemperature,
      maxTemperature
    );
    const requiredAlignment = Utils.isFiniteNumber(opts.requiredAlignment)
      ? opts.requiredAlignment
      : calculateThermalBending(targetTemperature, neutralTemperature, sensitivity);

    const component = {
      id: opts.id || 'bm-node-1',
      name: opts.name || 'Bimetallic Relay',
      x: Utils.isFiniteNumber(opts.x) ? opts.x : 640,
      y: Utils.isFiniteNumber(opts.y) ? opts.y : 506,
      interactionRange: Utils.isFiniteNumber(opts.interactionRange) ? opts.interactionRange : 78,
      minTemperature,
      maxTemperature,
      neutralTemperature,
      sensitivity,
      tempTolerance: Utils.isFiniteNumber(opts.tempTolerance) ? opts.tempTolerance : 6,
      alignmentTolerance: Utils.isFiniteNumber(opts.alignmentTolerance) ? opts.alignmentTolerance : 4.5,
      initialTemperature: currentTemperature,
      environmentalTemperature: Utils.isFiniteNumber(opts.environmentalTemperature) ? opts.environmentalTemperature : DEFAULT_ENV_TEMP,
      heatingRate: Utils.isFiniteNumber(opts.heatingRate) ? opts.heatingRate : 2.2,
      coolingRate: Utils.isFiniteNumber(opts.coolingRate) ? opts.coolingRate : 1.35,
      currentTemperature,
      targetTemperature,
      currentAlignment: calculateThermalBending(currentTemperature, neutralTemperature, sensitivity),
      displayAlignment: calculateThermalBending(currentTemperature, neutralTemperature, sensitivity),
      requiredAlignment,
      active: false,
      connected: false,
      misaligned: false,
      thermalState: 'COLD', // COLD | HEATING | OPTIMAL | OVERHEATED | COOLING
      lightZone: 'UMBRA',
      status: 'INACTIVE', // INACTIVE | MISALIGNED | ACTIVE | CONNECTED
      dependencies: Array.isArray(opts.dependencies) ? opts.dependencies.slice() : []
    };

    refreshComponentState(component);
    return component;
  }

  function checkComponentAlignment(component) {
    if (!component) {
      return { tempOk: false, alignmentOk: false, tempError: 999, alignmentError: 999 };
    }
    const tempError = Math.abs(component.currentTemperature - component.targetTemperature);
    const alignmentError = Math.abs(component.currentAlignment - component.requiredAlignment);
    const tempOk = tempError <= component.tempTolerance;
    const alignmentOk = alignmentError <= component.alignmentTolerance;
    return { tempOk, alignmentOk, tempError, alignmentError };
  }

  function refreshComponentState(component) {
    component.currentAlignment = calculateThermalBending(
      component.currentTemperature,
      component.neutralTemperature,
      component.sensitivity
    );

    const check = checkComponentAlignment(component);
    const satisfied = check.tempOk && check.alignmentOk;

    component.active = satisfied;
    component.misaligned = !satisfied && Math.abs(component.currentTemperature - component.neutralTemperature) > 4;

    if (component.connected && satisfied) {
      component.status = 'CONNECTED';
    } else if (satisfied) {
      component.status = 'ACTIVE';
    } else if (component.misaligned) {
      component.status = 'MISALIGNED';
    } else {
      component.status = 'INACTIVE';
    }

    return component;
  }

  function setComponentTemperature(component, nextTemp) {
    if (!component || !Utils.isFiniteNumber(nextTemp)) return false;
    const clamped = Utils.clamp(nextTemp, component.minTemperature, component.maxTemperature);
    component.currentTemperature = Math.round(clamped * 10) / 10;
    refreshComponentState(component);
    return true;
  }

  function adjustComponentTemperature(component, delta) {
    if (!component || !Utils.isFiniteNumber(delta)) return false;
    return setComponentTemperature(component, component.currentTemperature + delta);
  }

  /**
   * Authoritative Phase 8 delta-time temperature update integrated directly
   * into the Phase 6 bimetallic thermal model.
   */
  function updateTemperature(component, zoneInfo, deltaSeconds) {
    if (!component || !zoneInfo || !Utils.isFiniteNumber(deltaSeconds)) return;
    const dt = Math.max(0, deltaSeconds);
    const prevTemp = component.currentTemperature;
    const heat = calculateHeatingRate(component, zoneInfo);
    const cool = calculateCoolingRate(component, zoneInfo);
    const netDelta = (heat - cool) * dt;

    component.currentTemperature = clampTemperature(
      prevTemp + netDelta,
      component.minTemperature,
      component.maxTemperature
    );
    component.lightZone = zoneInfo.zone;
    component.thermalState = getTemperatureState(component, component.currentTemperature - prevTemp);
    refreshComponentState(component);
  }

  function applyEnvironmentalHeating(component, zoneInfo, deltaSeconds) {
    return updateTemperature(component, zoneInfo, deltaSeconds);
  }

  function updateBimetallicComponent(component, deltaSeconds) {
    if (!component) return;
    const dt = Utils.isFiniteNumber(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
    const lerpFactor = Math.min(1, dt * 8);
    component.displayAlignment = Utils.lerp(component.displayAlignment, component.currentAlignment, lerpFactor);
  }

  function connectComponents(componentA, componentB) {
    if (!componentA || !componentB) return false;
    const established = componentA.active && componentB.active;
    return established;
  }

  function validateNetwork(components, connections) {
    const list = Array.isArray(components) ? components : [];
    const links = Array.isArray(connections) ? connections : [];
    const byId = new Map();

    list.forEach(function (c) {
      c.connected = false;
      byId.set(c.id, c);
      refreshComponentState(c);
    });

    const evaluatedLinks = [];
    let connectedLinksCount = 0;

    links.forEach(function (link) {
      const from = byId.get(link.from);
      const to = byId.get(link.to);
      const isConnected = connectComponents(from, to);
      if (isConnected) {
        from.connected = true;
        to.connected = true;
        connectedLinksCount += 1;
      }
      evaluatedLinks.push({
        from: link.from,
        to: link.to,
        connected: isConnected
      });
    });

    let activeCount = 0;
    let issues = [];
    list.forEach(function (c) {
      refreshComponentState(c);
      if (c.active) {
        activeCount += 1;
      } else {
        const chk = checkComponentAlignment(c);
        if (!chk.tempOk) {
          issues.push(c.name + ': adjust temperature');
        } else if (!chk.alignmentOk) {
          issues.push(c.name + ': align deflection');
        }
      }
    });

    const allActive = list.length > 0 && activeCount === list.length;
    const allLinksConnected = links.length === 0 || connectedLinksCount === links.length;
    const complete = allActive && allLinksConnected;

    return {
      complete,
      activeCount,
      totalCount: list.length,
      connectedLinksCount,
      totalLinksCount: links.length,
      links: evaluatedLinks,
      issues
    };
  }

  function buildNetworkForLevel(levelNumber, envConfig) {
    const profile = LEVEL_DIFFICULTY_PROFILES[levelNumber] || LEVEL_DIFFICULTY_PROFILES[1];
    const latches = (envConfig && Array.isArray(envConfig.circuitLatches)) ? envConfig.circuitLatches : [];
    const targetTemps = [72, 26, 80, 32, 76];
    const initialTemps = [42, 58, 48, 60, 44];

    const components = latches.map(function (latch, idx) {
      const targetTemp = targetTemps[idx % targetTemps.length];
      const startTemp = initialTemps[idx % initialTemps.length];
      return createBimetallicComponent({
        id: 'latch-' + (idx + 1),
        name: 'Circuit Latch ' + Utils.padTwoDigits(idx + 1),
        x: latch.x,
        y: latch.y,
        sensitivity: profile.sensitivity,
        tempTolerance: profile.tempTolerance,
        alignmentTolerance: profile.alignmentTolerance,
        currentTemperature: startTemp,
        targetTemperature: targetTemp,
        dependencies: idx > 0 ? ['latch-' + idx] : []
      });
    });

    const connections = [];
    for (let i = 0; i < components.length - 1; i += 1) {
      connections.push({ from: components[i].id, to: components[i + 1].id });
    }

    const validation = validateNetwork(components, connections);

    return {
      levelNumber,
      profile,
      components,
      connections,
      validation
    };
  }

  function getStatusColor(status) {
    if (status === 'CONNECTED') return '#F5C76A';
    if (status === 'ACTIVE') return '#E7D18F';
    if (status === 'MISALIGNED') return '#D9825B';
    return '#A7A9B5';
  }

  function drawNetworkConnections(ctx, network, elapsedTime) {
    if (!ctx || !network || !Array.isArray(network.components)) return;
    const byId = new Map();
    network.components.forEach(function (c) {
      byId.set(c.id, c);
    });

    const links = (network.validation && network.validation.links) || network.connections;
    const pulse = 0.6 + 0.4 * Math.sin(elapsedTime * 3.0);

    ctx.save();
    for (let i = 0; i < links.length; i += 1) {
      const link = links[i];
      const a = byId.get(link.from);
      const b = byId.get(link.to);
      if (!a || !b) continue;

      if (link.connected) {
        // Glowing active circuit line
        ctx.strokeStyle = 'rgba(245, 199, 106, ' + (0.35 + 0.35 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = '#F5C76A';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      } else {
        // Dim dashed unestablished conduit
        ctx.strokeStyle = 'rgba(167, 169, 181, 0.22)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  function drawBimetallicComponent(ctx, component, elapsedTime, isSelected) {
    if (!ctx || !component) return;
    const x = component.x;
    const y = component.y;
    const color = getStatusColor(component.status);
    const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * (component.status === 'MISALIGNED' ? 4.2 : 2.0));

    ctx.save();

    // Subtle glow behind active / connected / selected nodes
    if (component.status === 'ACTIVE' || component.status === 'CONNECTED' || isSelected) {
      const glow = ctx.createRadialGradient(x, y, 4, x, y, isSelected ? 34 : 26);
      glow.addColorStop(0, component.status === 'MISALIGNED' ? 'rgba(217, 130, 91, 0.28)' : 'rgba(245, 199, 106, ' + (0.28 * pulse).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(11, 16, 32, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, isSelected ? 34 : 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer metallic ring
    ctx.fillStyle = '#0D1022';
    ctx.strokeStyle = color;
    ctx.lineWidth = isSelected ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Live bimetallic bending needle / arc inside node
    const bendRad = Utils.degToRad(component.displayAlignment);
    ctx.save();
    ctx.translate(x, y + 8);
    ctx.rotate(bendRad);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0, -10, 0, -16);
    ctx.stroke();
    ctx.fillStyle = '#F5F5F7';
    ctx.beginPath();
    ctx.arc(0, -16, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tiny status tick below node
    ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = color;
    ctx.fillText(Math.round(component.currentTemperature) + '°', x, y + 20);

    ctx.restore();
  }

  namespace.BimetallicNetwork = Object.freeze({
    LEVEL_DIFFICULTY_PROFILES,
    calculateThermalBending,
    createBimetallicComponent,
    checkComponentAlignment,
    setComponentTemperature,
    adjustComponentTemperature,
    updateTemperature,
    calculateHeatingRate,
    calculateCoolingRate,
    getTemperatureState,
    clampTemperature,
    applyEnvironmentalHeating,
    updateBimetallicComponent,
    connectComponents,
    validateNetwork,
    buildNetworkForLevel,
    drawBimetallicComponent,
    drawNetworkConnections
  });
})(window);
