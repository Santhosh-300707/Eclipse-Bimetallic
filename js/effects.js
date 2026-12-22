(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;

  if (!Utils) {
    throw new Error('Utils must be loaded before effects.js');
  }

  const LEVEL_VFX_PROFILES = Utils.deepFreeze({
    1: { color: 'rgba(245, 199, 106, ', speed: 14, size: 2.0, alpha: 0.42 }, // Soft golden dust
    2: { color: 'rgba(176, 152, 232, ', speed: 18, size: 2.2, alpha: 0.38 }, // Cool purple shadow motes
    3: { color: 'rgba(249, 212, 128, ', speed: 22, size: 2.4, alpha: 0.50 }, // Warm solar energy
    4: { color: 'rgba(235, 199, 120, ', speed: 26, size: 2.1, alpha: 0.48 }, // Tech relay motes
    5: { color: 'rgba(255, 224, 150, ', speed: 28, size: 2.8, alpha: 0.58 }  // Cinematic convergence
  });

  const QUALITY_COUNTS = Object.freeze({
    high: 44,
    medium: 24,
    low: 10
  });

  const ambientParticles = [];
  const burstParticles = [];
  let initialized = false;

  function initParticles() {
    ambientParticles.length = 0;
    const rand = Utils.createSeededRandom(14002026);
    for (let i = 0; i < QUALITY_COUNTS.high; i += 1) {
      ambientParticles.push({
        x: 90 + rand() * 1100,
        y: 80 + rand() * 460,
        vy: -0.35 - rand() * 0.75,
        vx: (rand() - 0.5) * 0.35,
        phase: rand() * Math.PI * 2,
        r: 0.8 + rand() * 1.4,
        alpha: 0.25 + rand() * 0.55
      });
    }
    initialized = true;
  }

  function createAnimation(name, duration, loop) {
    return {
      name: name || 'default',
      duration: Utils.isFiniteNumber(duration) && duration > 0 ? duration : 1,
      loop: Boolean(loop),
      time: 0,
      playing: false,
      progress: 0
    };
  }

  function playAnimation(anim) {
    if (!anim) return;
    anim.playing = true;
  }

  function stopAnimation(anim) {
    if (!anim) return;
    anim.playing = false;
    anim.time = 0;
    anim.progress = 0;
  }

  function updateAnimation(anim, deltaSeconds) {
    if (!anim || !anim.playing) return 0;
    const dt = Utils.isFiniteNumber(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
    anim.time += dt;
    if (anim.loop) {
      anim.progress = (anim.time % anim.duration) / anim.duration;
    } else {
      anim.progress = Math.min(1, anim.time / anim.duration);
      if (anim.progress >= 1) anim.playing = false;
    }
    return anim.progress;
  }

  function blendAnimation(valueA, valueB, factor) {
    return Utils.lerp(valueA, valueB, Utils.clamp(factor, 0, 1));
  }

  function triggerBurst(x, y, hexColor, count) {
    const n = Utils.isFiniteNumber(count) ? Math.min(36, Math.max(4, count)) : 14;
    const col = hexColor || 'rgba(245, 199, 106, ';
    for (let i = 0; i < n; i += 1) {
      const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.3;
      const speed = 36 + Math.random() * 68;
      burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        r: 1.5 + Math.random() * 2.2,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        color: col
      });
    }
  }

  function updateParticleEffects(deltaSeconds, levelNumber, quality, reducedMotion) {
    if (!initialized) initParticles();
    if (reducedMotion) return;

    const dt = Utils.isFiniteNumber(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
    const profile = LEVEL_VFX_PROFILES[levelNumber] || LEVEL_VFX_PROFILES[1];
    const limit = QUALITY_COUNTS[quality] || QUALITY_COUNTS.high;

    for (let i = 0; i < limit && i < ambientParticles.length; i += 1) {
      const p = ambientParticles[i];
      p.x += p.vx * profile.speed * dt;
      p.y += p.vy * profile.speed * dt;
      if (p.y < 76) {
        p.y = 540;
        p.x = 100 + Math.random() * 1080;
      }
      if (p.x < 80) p.x = 1190;
      if (p.x > 1200) p.x = 90;
    }

    for (let j = burstParticles.length - 1; j >= 0; j -= 1) {
      const b = burstParticles[j];
      b.life -= dt;
      if (b.life <= 0) {
        burstParticles.splice(j, 1);
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.96;
        b.vy *= 0.96;
      }
    }
  }

  function renderVisualEffects(ctx, elapsedTime, levelNumber, quality, reducedMotion) {
    if (!ctx) return;
    if (!initialized) initParticles();

    const profile = LEVEL_VFX_PROFILES[levelNumber] || LEVEL_VFX_PROFILES[1];
    const limit = reducedMotion ? 8 : (QUALITY_COUNTS[quality] || QUALITY_COUNTS.high);

    ctx.save();
    for (let i = 0; i < limit && i < ambientParticles.length; i += 1) {
      const p = ambientParticles[i];
      const twinkle = reducedMotion ? 0.65 : (0.55 + 0.45 * Math.sin(elapsedTime * 1.8 + p.phase));
      const a = Utils.clamp(p.alpha * profile.alpha * twinkle * 1.35, 0.04, 0.72);
      ctx.fillStyle = profile.color + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (profile.size * 0.48), 0, Math.PI * 2);
      ctx.fill();
    }

    for (let j = 0; j < burstParticles.length; j += 1) {
      const b = burstParticles[j];
      const a = Utils.clamp(b.life / b.maxLife, 0, 1);
      ctx.fillStyle = b.color + (a * 0.9).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  namespace.Effects = Object.freeze({
    LEVEL_VFX_PROFILES,
    createAnimation,
    updateAnimation,
    playAnimation,
    stopAnimation,
    blendAnimation,
    triggerBurst,
    updateParticleEffects,
    renderVisualEffects
  });
})(window);
