(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;
  const Config = namespace.Config;

  if (!Utils || !Config) {
    throw new Error('Utils and Config must be loaded before player.js');
  }

  const VALID_STATES = new Set(['idle', 'walk', 'run', 'interact']);
  const VALID_FACING = new Set(['left', 'right']);

  const ANIMATION_FRAME_RATES = Object.freeze({
    idle: 1.0,
    walk: 7.5,
    run: 11.5,
    interact: 3.0
  });

  const ANIMATION_FRAME_COUNTS = Object.freeze({
    idle: 4,
    walk: 8,
    run: 8,
    interact: 4
  });

  const DEFAULT_WALKWAY_Y = 548;

  /**
   * Creates a structured player character entity anchored at bottom-center (x, y).
   * Phase 4 implements the original observatory explorer visual design and
   * delta-time animation system. Movement physics begin in Phase 5.
   */
  function createPlayer(initialSpawn) {
    const defaults = Config.PLAYER_DEFAULTS;
    const spawn = initialSpawn || { x: defaults.spawnX, y: DEFAULT_WALKWAY_Y };

    const entity = {
      x: Utils.isFiniteNumber(spawn.x) ? spawn.x : defaults.spawnX,
      y: Utils.isFiniteNumber(spawn.y) ? spawn.y : DEFAULT_WALKWAY_Y,
      width: defaults.width || 44,
      height: defaults.height || 72,
      walkSpeed: defaults.walkSpeed || 210,
      runSpeed: defaults.runSpeed || 345,
      speed: defaults.walkSpeed || 210,
      facing: 'right',
      animationState: 'idle',
      animationFrame: 0,
      animationTime: 0,
      interactTimer: 0,
      visible: true,
      vx: 0,
      vy: 0,
      active: false,
      stepParticleTimer: 0,
      particles: []
    };

    return entity;
  }

  function setPlayerAnimation(player, nextState) {
    if (!player || !VALID_STATES.has(nextState)) return false;
    if (player.animationState === nextState) return false;
    player.animationState = nextState;
    player.animationFrame = 0;
    player.animationTime = 0;
    return true;
  }

  function resetPlayerAnimation(player) {
    if (!player) return;
    player.animationState = 'idle';
    player.animationFrame = 0;
    player.animationTime = 0;
  }

  function setFacing(player, direction) {
    if (!player || !VALID_FACING.has(direction)) return false;
    player.facing = direction;
    return true;
  }

  function updatePlayerAnimation(player, deltaSeconds) {
    if (!player || !player.visible) return;
    const dt = Utils.isFiniteNumber(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
    player.animationTime += dt;

    const rate = ANIMATION_FRAME_RATES[player.animationState] || 1;
    const count = ANIMATION_FRAME_COUNTS[player.animationState] || 4;
    player.animationFrame = Math.floor(player.animationTime * rate) % count;
  }

  function getPose(player) {
    const t = player.animationTime;
    const state = player.animationState;

    if (state === 'walk') {
      const stride = Math.sin(t * 7.5);
      return {
        bobY: Math.abs(Math.cos(t * 7.5)) * -2.8,
        lean: 0.06,
        headTilt: Math.sin(t * 7.5) * 0.03,
        headBobY: Math.abs(Math.cos(t * 7.5)) * -1.4,
        leftLegAngle: stride * 0.42,
        rightLegAngle: -stride * 0.42,
        leftArmAngle: -stride * 0.36,
        rightArmAngle: stride * 0.36,
        glowPulse: 0.72 + 0.28 * Math.sin(t * 3.2),
        capeSway: Math.sin(t * 7.5) * 0.06
      };
    }

    if (state === 'run') {
      const stride = Math.sin(t * 11.5);
      return {
        bobY: Math.abs(Math.cos(t * 11.5)) * -4.2,
        lean: 0.14,
        headTilt: 0.05,
        headBobY: Math.abs(Math.cos(t * 11.5)) * -2,
        leftLegAngle: stride * 0.65,
        rightLegAngle: -stride * 0.65,
        leftArmAngle: -stride * 0.58,
        rightArmAngle: stride * 0.58,
        glowPulse: 0.8 + 0.2 * Math.sin(t * 5.0),
        capeSway: 0.1 + Math.sin(t * 11.5) * 0.08
      };
    }

    if (state === 'interact') {
      const reach = 0.5 + 0.5 * Math.sin(t * 3.0);
      return {
        bobY: Math.sin(t * 2.2) * -1.1,
        lean: 0.05,
        headTilt: 0.04,
        headBobY: Math.sin(t * 2.2) * -0.8,
        leftLegAngle: -0.05,
        rightLegAngle: 0.08,
        leftArmAngle: -0.1,
        rightArmAngle: -1.05 - reach * 0.22,
        glowPulse: 0.82 + 0.18 * Math.sin(t * 5.4),
        capeSway: Math.sin(t * 2.2) * 0.03
      };
    }

    // Default: refined breathing idle animation
    const breath = Math.sin(t * 2.1);
    const headDrift = Math.sin(t * 1.15);
    return {
      bobY: breath * -1.6,
      lean: 0,
      headTilt: headDrift * 0.035,
      headBobY: breath * -1.1,
      leftLegAngle: 0,
      rightLegAngle: 0,
      leftArmAngle: breath * 0.055,
      rightArmAngle: -breath * 0.055,
      glowPulse: 0.66 + 0.34 * (0.5 + 0.5 * Math.sin(t * 2.6)),
      capeSway: breath * 0.035
    };
  }

  function drawLeg(ctx, pivotX, pivotY, angle, isFront) {
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);

    // Leg trouser
    ctx.fillStyle = isFront ? '#221A40' : '#15112B';
    ctx.beginPath();
    ctx.roundRect(-4.5, 0, 9, 17, 3.5);
    ctx.fill();

    // Brass knee accent band
    ctx.fillStyle = isFront ? 'rgba(245, 199, 106, 0.5)' : 'rgba(245, 199, 106, 0.26)';
    ctx.fillRect(-4.5, 8, 9, 2);

    // Sturdy exploration boot
    ctx.fillStyle = isFront ? '#0E1224' : '#090C19';
    ctx.beginPath();
    ctx.roundRect(-5, 14, 13.5, 7.5, [2.5, 4.5, 2, 2]);
    ctx.fill();

    // Boot golden sole / toe highlight
    ctx.fillStyle = isFront ? 'rgba(245, 199, 106, 0.65)' : 'rgba(245, 199, 106, 0.3)';
    ctx.fillRect(-4.5, 20, 12.5, 1.5);

    ctx.restore();
  }

  function drawArm(ctx, pivotX, pivotY, angle, isFront) {
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);

    // Upper & lower sleeve
    ctx.fillStyle = isFront ? '#2A204C' : '#17122D';
    ctx.beginPath();
    ctx.roundRect(-4, -2, 8, 19, 3.8);
    ctx.fill();

    // Gold cuff ring
    ctx.fillStyle = isFront ? 'rgba(245, 199, 106, 0.72)' : 'rgba(245, 199, 106, 0.35)';
    ctx.fillRect(-4.2, 12, 8.4, 2.2);

    // Gloved hand
    ctx.fillStyle = isFront ? '#E5E7F0' : '#9AA0B0';
    ctx.beginPath();
    ctx.arc(0, 17.5, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders the original Observatory Explorer character on canvas.
   * Coordinates (player.x, player.y) denote the bottom-center foot contact point.
   */
  function triggerInteract(player) {
    if (!player) return;
    player.interactTimer = 0.55;
    setPlayerAnimation(player, 'interact');
  }

  function updateStepParticles(player, dt, moving, running) {
    // Update existing dust particles
    for (let i = player.particles.length - 1; i >= 0; i -= 1) {
      const p = player.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        player.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha = p.life / p.maxLife;
      }
    }

    if (!moving) {
      player.stepParticleTimer = 0;
      return;
    }

    player.stepParticleTimer -= dt;
    if (player.stepParticleTimer <= 0) {
      player.stepParticleTimer = running ? 0.11 : 0.2;
      const dir = player.facing === 'left' ? 1 : -1;
      player.particles.push({
        x: player.x + dir * 6,
        y: player.y - 2,
        vx: dir * (18 + Math.random() * 24),
        vy: -14 - Math.random() * 18,
        r: running ? 2.8 : 2.1,
        life: 0.36,
        maxLife: 0.36,
        alpha: 1
      });
    }
  }

  function resolveCollisions(player, bounds, obstacles) {
    const halfW = player.width * 0.42;
    const minX = (bounds && Utils.isFiniteNumber(bounds.minX) ? bounds.minX : 96) + halfW;
    const maxX = (bounds && Utils.isFiniteNumber(bounds.maxX) ? bounds.maxX : 1184) - halfW;
    const minY = bounds && Utils.isFiniteNumber(bounds.minY) ? bounds.minY : 408;
    const maxY = bounds && Utils.isFiniteNumber(bounds.maxY) ? bounds.maxY : DEFAULT_WALKWAY_Y;

    player.x = Utils.clamp(player.x, minX, maxX);
    player.y = Utils.clamp(player.y, minY, maxY);

    if (Array.isArray(obstacles)) {
      for (let i = 0; i < obstacles.length; i += 1) {
        const obs = obstacles[i];
        const pLeft = player.x - halfW;
        const pRight = player.x + halfW;
        const pTop = player.y - 16;
        const pBottom = player.y;

        if (
          pRight > obs.x &&
          pLeft < obs.x + obs.width &&
          pBottom > obs.y &&
          pTop < obs.y + obs.height
        ) {
          const overlapLeft = pRight - obs.x;
          const overlapRight = obs.x + obs.width - pLeft;
          if (overlapLeft < overlapRight) {
            player.x = obs.x - halfW;
          } else {
            player.x = obs.x + obs.width + halfW;
          }
        }
      }
    }
  }

  function updatePlayerMovement(player, deltaSeconds, inputSnapshot, bounds, obstacles) {
    if (!player || !player.visible) return;
    const dt = Utils.isFiniteNumber(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;

    if (player.interactTimer > 0) {
      player.interactTimer = Math.max(0, player.interactTimer - dt);
    }

    const movement = (inputSnapshot && inputSnapshot.movement) || { dx: 0, dy: 0 };
    const running = Boolean(inputSnapshot && inputSnapshot.running);
    const moving = movement.dx !== 0 || movement.dy !== 0;

    const targetSpeed = running ? player.runSpeed : player.walkSpeed;
    player.speed = targetSpeed;
    player.vx = movement.dx * targetSpeed;
    player.vy = movement.dy * targetSpeed;

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    resolveCollisions(player, bounds, obstacles);

    if (movement.dx < -0.05) {
      player.facing = 'left';
    } else if (movement.dx > 0.05) {
      player.facing = 'right';
    }

    if (moving) {
      player.interactTimer = 0;
      setPlayerAnimation(player, running ? 'run' : 'walk');
    } else if (player.interactTimer <= 0) {
      setPlayerAnimation(player, 'idle');
    }

    updateStepParticles(player, dt, moving, running);
    updatePlayerAnimation(player, dt);
  }

  function drawMovementParticles(ctx, player) {
    if (!player || !player.particles || player.particles.length === 0) return;
    ctx.save();
    for (let i = 0; i < player.particles.length; i += 1) {
      const p = player.particles[i];
      ctx.fillStyle = 'rgba(245, 199, 106, ' + (p.alpha * 0.55).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.65 + p.alpha * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayer(ctx, player) {
    if (!ctx || !player || !player.visible) return;

    drawMovementParticles(ctx, player);

    const pose = getPose(player);
    const dir = player.facing === 'left' ? -1 : 1;

    ctx.save();
    ctx.translate(player.x, player.y);

    // Soft elliptical grounded contact shadow on walkway floor
    const shadowScale = 1 - Math.abs(pose.bobY) * 0.03;
    const shadowGrad = ctx.createRadialGradient(0, 1, 2, 0, 1, 22 * shadowScale);
    shadowGrad.addColorStop(0, 'rgba(3, 5, 12, 0.62)');
    shadowGrad.addColorStop(1, 'rgba(3, 5, 12, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(0, 1, 22 * shadowScale, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Apply facing direction flip & subtle motion lean around feet
    ctx.scale(dir, 1);
    ctx.rotate(pose.lean);

    // Subtle ambient rim glow around explorer
    const aura = ctx.createRadialGradient(0, -38 + pose.bobY, 6, 0, -38 + pose.bobY, 44);
    aura.addColorStop(0, 'rgba(245, 199, 106, ' + (0.14 * pose.glowPulse).toFixed(3) + ')');
    aura.addColorStop(1, 'rgba(245, 199, 106, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -38 + pose.bobY, 44, 0, Math.PI * 2);
    ctx.fill();

    // 1. Back Arm
    drawArm(ctx, -6, -42 + pose.bobY, pose.leftArmAngle, false);

    // 2. Back Leg
    drawLeg(ctx, -5, -21 + pose.bobY * 0.35, pose.leftLegAngle, false);

    // 3. Scientific Backpack (behind torso on the back edge)
    ctx.save();
    ctx.translate(-12, -37 + pose.bobY);
    ctx.fillStyle = '#15122B';
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-7, -11, 12, 24, 4);
    ctx.fill();
    ctx.stroke();

    // Glowing amber energy vial inside backpack
    ctx.fillStyle = 'rgba(245, 199, 106, ' + (0.78 * pose.glowPulse).toFixed(3) + ')';
    ctx.beginPath();
    ctx.roundRect(-4.5, -6, 3.6, 13, 1.8);
    ctx.fill();
    ctx.restore();

    // 4. Front Leg
    drawLeg(ctx, 5, -21 + pose.bobY * 0.35, pose.rightLegAngle, true);

    // 5. Torso / Exploration Coat (Deep Navy & Dark Purple with Gold Trim)
    ctx.save();
    ctx.translate(0, pose.bobY);

    const coatGrad = ctx.createLinearGradient(-12, -46, 12, -18);
    coatGrad.addColorStop(0, '#2B2050');
    coatGrad.addColorStop(0.55, '#191636');
    coatGrad.addColorStop(1, '#0E1226');
    ctx.fillStyle = coatGrad;
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-10, -45);
    ctx.lineTo(10, -45);
    ctx.lineTo(13, -18);
    ctx.lineTo(-13, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Belt with golden buckle
    ctx.fillStyle = '#0B1020';
    ctx.fillRect(-11.5, -26, 23, 4.5);
    ctx.fillStyle = '#F5C76A';
    ctx.fillRect(0.5, -26.5, 6, 5.5);

    // Layered shoulder capelet / mantle
    ctx.save();
    ctx.rotate(pose.capeSway);
    const capeGrad = ctx.createLinearGradient(-14, -46, 14, -32);
    capeGrad.addColorStop(0, '#362660');
    capeGrad.addColorStop(1, '#1B1638');
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -46);
    ctx.lineTo(12, -46);
    ctx.lineTo(15, -34);
    ctx.quadraticCurveTo(0, -30, -16, -34);
    ctx.closePath();
    ctx.fill();

    // Golden mantle hem
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-15.5, -34);
    ctx.quadraticCurveTo(0, -30, 14.5, -34);
    ctx.stroke();
    ctx.restore();

    // Glowing bimetallic chest clasp
    ctx.fillStyle = 'rgba(245, 199, 106, ' + (0.9 * pose.glowPulse).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(4, -36, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // 6. Head & Observatory Helmet with Luminous Visor
    ctx.save();
    ctx.translate(0, -56 + pose.bobY + pose.headBobY);
    ctx.rotate(pose.headTilt);

    // Small brass sensor antenna with glowing tip
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7, -9);
    ctx.lineTo(-10.5, -18.5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(245, 199, 106, ' + (0.95 * pose.glowPulse).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(-10.5, -19.2, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Helmet outer shell
    const helmGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 15);
    helmGrad.addColorStop(0, '#322659');
    helmGrad.addColorStop(0.62, '#1A1636');
    helmGrad.addColorStop(1, '#0B1020');
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.68)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 13.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rounded arched explorer visor (facing right)
    const visorGrad = ctx.createLinearGradient(-1, -7, 13, 6);
    visorGrad.addColorStop(0, '#F5C76A');
    visorGrad.addColorStop(0.55, '#F5F5F7');
    visorGrad.addColorStop(1, '#D8DCE6');
    ctx.fillStyle = visorGrad;
    ctx.beginPath();
    ctx.roundRect(-1.5, -6.5, 13.5, 11.5, [4, 7, 6, 3]);
    ctx.fill();

    // Soft dark visor inner recess edge for depth
    ctx.strokeStyle = 'rgba(11, 16, 32, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Friendly specular visor glint
    ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.55 + 0.25 * pose.glowPulse).toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(6.2, -3.2, 3.2, 1.4, -0.32, 0, Math.PI * 2);
    ctx.fill();

    // Side brass ear-node
    ctx.fillStyle = '#0D1022';
    ctx.strokeStyle = 'rgba(245, 199, 106, 0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-5.5, 1.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // 7. Front Arm
    drawArm(ctx, 5, -42 + pose.bobY, pose.rightArmAngle, true);

    ctx.restore();
  }

  /**
   * Wrapper maintaining clean Phase 1 compatibility with main.js (`Player.create(...)`).
   */
  function createPlayerController(initialSpawn) {
    const model = createPlayer(initialSpawn);

    return Object.freeze({
      setPosition: function (x, y) {
        if (Utils.isFiniteNumber(x)) model.x = x;
        if (Utils.isFiniteNumber(y)) model.y = y;
      },
      reset: function (nextSpawn) {
        const target = nextSpawn || initialSpawn || { x: Config.PLAYER_DEFAULTS.spawnX, y: DEFAULT_WALKWAY_Y };
        model.x = Utils.isFiniteNumber(target.x) ? target.x : Config.PLAYER_DEFAULTS.spawnX;
        model.y = Utils.isFiniteNumber(target.y) ? target.y : DEFAULT_WALKWAY_Y;
        model.vx = 0;
        model.vy = 0;
        model.active = false;
        resetPlayerAnimation(model);
      },
      setAnimation: function (stateName) {
        return setPlayerAnimation(model, stateName);
      },
      resetAnimation: function () {
        resetPlayerAnimation(model);
      },
      setFacing: function (direction) {
        return setFacing(model, direction);
      },
      triggerInteract: function () {
        triggerInteract(model);
      },
      update: function (deltaSeconds, inputSnapshot, bounds, obstacles) {
        if (inputSnapshot && inputSnapshot.movement) {
          updatePlayerMovement(model, deltaSeconds, inputSnapshot, bounds, obstacles);
        } else {
          updatePlayerAnimation(model, deltaSeconds);
        }
      },
      draw: function (ctx) {
        drawPlayer(ctx, model);
      },
      getSnapshot: function () {
        return {
          ...model,
          particles: model.particles.slice()
        };
      }
    });
  }

  namespace.Player = Object.freeze({
    create: createPlayerController,
    createEntity: createPlayer,
    updatePlayerAnimation,
    updatePlayerMovement,
    triggerInteract,
    setPlayerAnimation,
    resetPlayerAnimation,
    setFacing,
    drawPlayer,
    WALKWAY_FLOOR_Y: DEFAULT_WALKWAY_Y
  });
})(window);
