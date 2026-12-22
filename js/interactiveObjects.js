(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;

  if (!Utils) {
    throw new Error('Utils must be loaded before interactiveObjects.js');
  }

  // Controlled rotation angles for Reflector Mirrors (degrees, 0 = right, 90 = down, 180 = left, -45 = up-right)
  const MIRROR_ANGLES = Object.freeze([-20, 0, 22, 45]);

  /**
   * Reusable interactive object factory.
   * Types: 'light_switch' | 'reflector_mirror' | 'thermal_panel' | 'circuit_switch' | 'light_receiver'
   */
  function createInteractiveObject(options) {
    const opts = options || {};
    return {
      id: opts.id || 'obj-1',
      name: opts.name || 'Mechanism',
      type: opts.type || 'circuit_switch',
      description: opts.description || 'Observatory mechanism.',
      x: Utils.isFiniteNumber(opts.x) ? opts.x : 400,
      y: Utils.isFiniteNumber(opts.y) ? opts.y : 520,
      width: Utils.isFiniteNumber(opts.width) ? opts.width : 36,
      height: Utils.isFiniteNumber(opts.height) ? opts.height : 48,
      interactionRange: Utils.isFiniteNumber(opts.interactionRange) ? opts.interactionRange : 78,
      state: opts.state || 'INACTIVE', // INACTIVE | ACTIVE | CONFIGURED | INCORRECT
      requiredInteraction: opts.requiredInteraction || 'toggle',
      associatedObjectiveId: opts.associatedObjectiveId || null,
      associatedLatchId: opts.associatedLatchId || null,
      targetAngleIndex: Utils.isFiniteNumber(opts.targetAngleIndex) ? opts.targetAngleIndex : 1,
      angleIndex: Utils.isFiniteNumber(opts.angleIndex) ? opts.angleIndex : 0,
      targetReceiverId: opts.targetReceiverId || null,
      beamLength: Utils.isFiniteNumber(opts.beamLength) ? opts.beamLength : 240,
      enabled: Boolean(opts.enabled),
      animTime: 0,
      receivingLight: false,
      lastActionMessage: ''
    };
  }

  function changeObjectState(obj, nextState) {
    if (!obj) return false;
    const valid = ['INACTIVE', 'ACTIVE', 'CONFIGURED', 'INCORRECT'];
    if (valid.indexOf(nextState) === -1) return false;
    obj.state = nextState;
    return true;
  }

  function validateObjectInteraction(obj, playerSnapshot) {
    if (!obj || !playerSnapshot) return { valid: false, reason: 'Unavailable' };
    const dist = Math.hypot(playerSnapshot.x - obj.x, (playerSnapshot.y - 24) - obj.y);
    if (dist > obj.interactionRange + 24) {
      return { valid: false, reason: 'Move closer to ' + obj.name };
    }
    return { valid: true, reason: '' };
  }

  function detectNearbyObject(objects, playerSnapshot, maxRange) {
    if (!Array.isArray(objects) || !playerSnapshot) return null;
    let closest = null;
    let bestDist = Utils.isFiniteNumber(maxRange) ? maxRange : 82;

    for (let i = 0; i < objects.length; i += 1) {
      const obj = objects[i];
      const limit = Math.max(bestDist, obj.interactionRange || 78);
      const dist = Math.hypot(playerSnapshot.x - obj.x, (playerSnapshot.y - 24) - obj.y);
      if (dist <= limit && dist < bestDist) {
        bestDist = dist;
        closest = obj;
      }
    }
    return closest;
  }

  function getMirrorAngleDeg(obj) {
    if (!obj || obj.type !== 'reflector_mirror') return 0;
    const idx = ((obj.angleIndex % MIRROR_ANGLES.length) + MIRROR_ANGLES.length) % MIRROR_ANGLES.length;
    return MIRROR_ANGLES[idx];
  }

  function getMirrorBeamEnd(obj) {
    const rad = Utils.degToRad(getMirrorAngleDeg(obj));
    const len = obj.beamLength || 240;
    return {
      x: obj.x + Math.cos(rad) * len,
      y: (obj.y - 16) + Math.sin(rad) * len
    };
  }

  /**
   * Executes a real state change for an interactive object.
   * Returns { changed, message }.
   */
  function interactWithObject(obj, action, context) {
    if (!obj) return { changed: false, message: 'No object selected.' };
    const ctx = context || {};

    if (obj.type === 'light_switch') {
      obj.enabled = !obj.enabled;
      changeObjectState(obj, obj.enabled ? 'ACTIVE' : 'INACTIVE');
      obj.lastActionMessage = obj.enabled
        ? 'Auxiliary observatory light beam engaged.'
        : 'Auxiliary light beam turned off.';
      return { changed: true, message: obj.lastActionMessage };
    }

    if (obj.type === 'reflector_mirror') {
      const step = action === 'rotate_ccw' ? -1 : 1;
      obj.angleIndex = (obj.angleIndex + step + MIRROR_ANGLES.length) % MIRROR_ANGLES.length;
      const aligned = obj.angleIndex === obj.targetAngleIndex;
      changeObjectState(obj, aligned ? 'CONFIGURED' : 'INCORRECT');
      obj.lastActionMessage = aligned
        ? 'Mirror aligned at ' + getMirrorAngleDeg(obj) + '° — beam aimed at receiver.'
        : 'Mirror rotated to ' + getMirrorAngleDeg(obj) + '°.';
      return { changed: true, message: obj.lastActionMessage };
    }

    if (obj.type === 'circuit_switch') {
      obj.enabled = !obj.enabled;
      changeObjectState(obj, obj.enabled ? 'ACTIVE' : 'INACTIVE');
      obj.lastActionMessage = obj.enabled
        ? 'Circuit conduit closed and energized.'
        : 'Circuit conduit isolated.';
      return { changed: true, message: obj.lastActionMessage };
    }

    if (obj.type === 'thermal_panel') {
      const delta = action === 'cool' ? -6 : 6;
      if (ctx.network && Array.isArray(ctx.network.components) && ctx.network.components.length > 0 && namespace.BimetallicNetwork) {
        const comp = ctx.network.components[0];
        namespace.BimetallicNetwork.adjustComponentTemperature(comp, delta);
        const tempOk = Math.abs(comp.currentTemperature - comp.targetTemperature) <= comp.tempTolerance;
        changeObjectState(obj, tempOk ? 'CONFIGURED' : 'ACTIVE');
        obj.lastActionMessage = 'Adjusted ' + comp.name + ' to ' + Math.round(comp.currentTemperature) + '°C.';
        return { changed: true, message: obj.lastActionMessage };
      }
      changeObjectState(obj, 'ACTIVE');
      return { changed: true, message: 'Thermal trim applied.' };
    }

    if (obj.type === 'light_receiver') {
      if (obj.receivingLight) {
        changeObjectState(obj, 'CONFIGURED');
        obj.lastActionMessage = 'Light beam verified at receiver sensor.';
        return { changed: true, message: obj.lastActionMessage };
      }
      changeObjectState(obj, 'INCORRECT');
      obj.lastActionMessage = 'No light beam reaching receiver. Adjust mirror or lighting.';
      return { changed: false, message: obj.lastActionMessage };
    }

    return { changed: false, message: 'Unsupported mechanism.' };
  }

  function updateInteractiveObject(obj, deltaSeconds, allObjects, lightingModule) {
    if (!obj) return;
    const dt = Utils.isFiniteNumber(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
    obj.animTime += dt;

    if (obj.type === 'light_receiver') {
      let lit = false;

      // 1. Check direct dynamic sunlight from Phase 7 lighting system
      if (lightingModule && typeof lightingModule.getLightingZone === 'function') {
        const z = lightingModule.getLightingZone(obj.x, obj.y);
        if (z && z.zone === 'SUNLIGHT') {
          lit = true;
        }
      }

      // 2. Check reflected beam from any Reflector Mirror in the level
      if (!lit && Array.isArray(allObjects)) {
        for (let i = 0; i < allObjects.length; i += 1) {
          const m = allObjects[i];
          if (m.type === 'reflector_mirror' && m.angleIndex === m.targetAngleIndex) {
            if (!m.targetReceiverId || m.targetReceiverId === obj.id) {
              lit = true;
              break;
            }
          }
        }
      }

      obj.receivingLight = lit;
      if (lit) {
        obj.state = 'CONFIGURED';
      } else if (obj.state === 'CONFIGURED') {
        obj.state = 'INACTIVE';
      }
    }
  }

  function getStatusColor(state) {
    if (state === 'CONFIGURED' || state === 'ACTIVE') return '#F5C76A';
    if (state === 'INCORRECT') return '#D9825B';
    return '#A7A9B5';
  }

  function renderInteractiveObject(ctx, obj, elapsedTime, isSelected) {
    if (!ctx || !obj) return;
    const x = obj.x;
    const y = obj.y;
    const color = getStatusColor(obj.state);
    const isOn = obj.state === 'ACTIVE' || obj.state === 'CONFIGURED';
    const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 3.0);

    ctx.save();

    // Subtle selection reticle
    if (isSelected) {
      ctx.strokeStyle = 'rgba(245, 199, 106, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(x, y - 16, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Soft glow when active/configured
    if (isOn) {
      const glow = ctx.createRadialGradient(x, y - 16, 4, x, y - 16, 30);
      glow.addColorStop(0, 'rgba(245, 199, 106, ' + (0.28 * pulse).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(11, 16, 32, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 16, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    if (obj.type === 'reflector_mirror') {
      // Draw simulated reflected beam first
      const end = getMirrorBeamEnd(obj);
      const beamGrad = ctx.createLinearGradient(x, y - 16, end.x, end.y);
      beamGrad.addColorStop(0, isOn ? 'rgba(245, 199, 106, 0.65)' : 'rgba(245, 199, 106, 0.24)');
      beamGrad.addColorStop(1, 'rgba(245, 199, 106, 0)');
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = isOn ? 4.5 : 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y - 16);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();

      // Mirror stand
      ctx.fillStyle = '#15122B';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.fillRect(x - 4, y - 14, 8, 16);
      ctx.strokeRect(x - 4, y - 14, 8, 16);

      // Rotatable mirror disc
      ctx.save();
      ctx.translate(x, y - 16);
      ctx.rotate(Utils.degToRad(getMirrorAngleDeg(obj) + 90));
      ctx.fillStyle = '#251E44';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-16, -4, 32, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (obj.type === 'light_receiver') {
      // Pedestal + sensor dish
      ctx.fillStyle = '#14132B';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x - 11, y - 10, 22, 12, 3);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y - 20, 12, 0, Math.PI * 2);
      ctx.fillStyle = isOn ? 'rgba(245, 199, 106, 0.35)' : '#0B1020';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner symbol (diamond when lit, hollow ring when off)
      ctx.fillStyle = isOn ? '#F5C76A' : '#A7A9B5';
      if (isOn) {
        ctx.beginPath();
        ctx.moveTo(x, y - 26);
        ctx.lineTo(x + 6, y - 20);
        ctx.lineTo(x, y - 14);
        ctx.lineTo(x - 6, y - 20);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y - 20, 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (obj.type === 'light_switch' || obj.type === 'circuit_switch') {
      // Upright switch housing
      ctx.fillStyle = '#17152F';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x - 12, y - 34, 24, 34, 5);
      ctx.fill();
      ctx.stroke();

      // Mechanical lever (up when ON, down when OFF)
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 17);
      ctx.lineTo(x, isOn ? y - 29 : y - 5);
      ctx.stroke();

      ctx.fillStyle = isOn ? '#F5C76A' : '#A7A9B5';
      ctx.beginPath();
      ctx.arc(x, isOn ? y - 29 : y - 5, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (obj.type === 'thermal_panel') {
      // Compact pedestal console
      ctx.fillStyle = '#191636';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x - 16, y - 34, 32, 34, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0B1020';
      ctx.fillRect(x - 11, y - 28, 22, 12);
      ctx.fillStyle = color;
      ctx.fillRect(x - 9, y - 24, isOn ? 18 : 8, 4);
    }

    // Small crisp non-colour label glyph beneath object
    ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = color;
    const tag = obj.state === 'CONFIGURED' ? '✓ OK'
      : obj.state === 'ACTIVE' ? '● ON'
      : obj.state === 'INCORRECT' ? '! ADJ'
      : '○ OFF';
    ctx.fillText(tag, x, y + 6);

    ctx.restore();
  }

  /**
   * Reusable interactive object layouts prepared for all 5 levels.
   */
  function buildObjectsForLevel(levelNumber) {
    if (levelNumber === 1) {
      return [
        createInteractiveObject({
          id: 'l1-switch-1',
          name: 'Circuit Control Switch',
          type: 'circuit_switch',
          description: 'Enables or isolates the primary observatory circuit conduit.',
          x: 228,
          y: 548,
          associatedObjectiveId: 'l1-latch'
        }),
        createInteractiveObject({
          id: 'l1-receiver-1',
          name: 'Light Receiver',
          type: 'light_receiver',
          description: 'Detects golden sunlight reaching the central walkway sensor.',
          x: 740,
          y: 548
        })
      ];
    }

    if (levelNumber === 2) {
      return [
        createInteractiveObject({
          id: 'l2-light-1',
          name: 'Light Control Switch',
          type: 'light_switch',
          description: 'Toggles the auxiliary observatory aperture light.',
          x: 210,
          y: 548
        }),
        createInteractiveObject({
          id: 'l2-mirror-1',
          name: 'Reflector Mirror',
          type: 'reflector_mirror',
          description: 'Rotate to direct the golden beam onto the Light Receiver.',
          x: 420,
          y: 548,
          targetAngleIndex: 1,
          targetReceiverId: 'l2-receiver-1',
          beamLength: 260
        }),
        createInteractiveObject({
          id: 'l2-receiver-1',
          name: 'Shadow Chamber Receiver',
          type: 'light_receiver',
          description: 'Activates when illuminated by sunlight or the reflected beam.',
          x: 680,
          y: 548
        })
      ];
    }

    if (levelNumber === 3) {
      return [
        createInteractiveObject({
          id: 'l3-thermal-1',
          name: 'Thermal Control Panel',
          type: 'thermal_panel',
          description: 'Fine-tune temperature inside the existing bimetallic thermal model.',
          x: 260,
          y: 548
        }),
        createInteractiveObject({
          id: 'l3-receiver-1',
          name: 'Solar Shift Receiver',
          type: 'light_receiver',
          description: 'Monitors direct solar alignment across the walkway.',
          x: 840,
          y: 548
        })
      ];
    }

    if (levelNumber === 4) {
      return [
        createInteractiveObject({
          id: 'l4-switch-1',
          name: 'West Circuit Switch',
          type: 'circuit_switch',
          description: 'Controls the western relay conduit link.',
          x: 196,
          y: 548
        }),
        createInteractiveObject({
          id: 'l4-mirror-1',
          name: 'Relay Mirror',
          type: 'reflector_mirror',
          description: 'Align mirror angle to energize the east receiver.',
          x: 520,
          y: 548,
          targetAngleIndex: 1,
          targetReceiverId: 'l4-receiver-1',
          beamLength: 250
        }),
        createInteractiveObject({
          id: 'l4-receiver-1',
          name: 'Network Light Receiver',
          type: 'light_receiver',
          description: 'Verifies optical alignment for the interconnected network.',
          x: 770,
          y: 548
        }),
        createInteractiveObject({
          id: 'l4-switch-2',
          name: 'East Circuit Switch',
          type: 'circuit_switch',
          description: 'Controls the eastern relay conduit link.',
          x: 1084,
          y: 548
        })
      ];
    }

    // Level 5: Final Observatory — all 5 mechanism types
    return [
      createInteractiveObject({
        id: 'l5-light-1',
        name: 'Zenith Light Switch',
        type: 'light_switch',
        description: 'Engages the grand zenith auxiliary beam.',
        x: 170,
        y: 548
      }),
      createInteractiveObject({
        id: 'l5-mirror-1',
        name: 'Primary Reflector Mirror',
        type: 'reflector_mirror',
        description: 'Rotate to aim the golden beam at the final receiver.',
        x: 370,
        y: 548,
        targetAngleIndex: 1,
        targetReceiverId: 'l5-receiver-1',
        beamLength: 280
      }),
      createInteractiveObject({
        id: 'l5-receiver-1',
        name: 'Observatory Light Receiver',
        type: 'light_receiver',
        description: 'Final optical sensor for the observatory convergence.',
        x: 650,
        y: 548
      }),
      createInteractiveObject({
        id: 'l5-thermal-1',
        name: 'Master Thermal Panel',
        type: 'thermal_panel',
        description: 'Trim thermal balance on the observatory network.',
        x: 890,
        y: 548
      }),
      createInteractiveObject({
        id: 'l5-switch-1',
        name: 'Master Circuit Switch',
        type: 'circuit_switch',
        description: 'Final circuit interlock for the observatory.',
        x: 1090,
        y: 548
      })
    ];
  }

  namespace.InteractiveObjects = Object.freeze({
    MIRROR_ANGLES,
    createInteractiveObject,
    updateInteractiveObject,
    renderInteractiveObject,
    detectNearbyObject,
    interactWithObject,
    changeObjectState,
    validateObjectInteraction,
    getMirrorAngleDeg,
    buildObjectsForLevel
  });
})(window);
