import { CONFIG } from "../core/config.js";

/**
 * Lightweight, capped particle, energy-ring, and cinematic level-transition manager.
 * Designed for smooth 60 FPS performance without garbage-collection spikes.
 */
export class EffectsManager {
  constructor(maxParticles = 90) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.rings = [];
    this.transition = {
      active: false,
      timer: 0,
      duration: 0.75,
      title: "",
    };
  }

  /**
   * Spawns a burst of glowing energy particles at (x, y).
   */
  emitBurst(x, y, color = "#f5c156", count = 12, speed = 110) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const mag = speed * (0.45 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.35,
        size: 1.8 + Math.random() * 2.4,
        color,
      });
    }
  }

  /**
   * Spawns an expanding energy shockwave ring.
   */
  emitRing(x, y, color = "#f5c156", maxRadius = 80) {
    if (this.rings.length > 8) this.rings.shift();
    this.rings.push({
      x,
      y,
      color,
      life: 0,
      maxLife: 0.5,
      maxRadius,
    });
  }

  /**
   * Triggers a cinematic level transition flash.
   */
  triggerTransition(title = "") {
    this.transition.active = true;
    this.transition.timer = 0;
    this.transition.title = title;
  }

  update(dt) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    // Update rings
    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
      }
    }

    // Update cinematic transition
    if (this.transition.active) {
      this.transition.timer += dt;
      if (this.transition.timer >= this.transition.duration) {
        this.transition.active = false;
      }
    }
  }

  draw(ctx) {
    ctx.save();

    // Energy rings
    for (const r of this.rings) {
      const t = r.life / r.maxLife;
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, 1 - t) * 0.75;
      ctx.lineWidth = 2.5 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 12 + r.maxRadius * t, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Particles
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    // Cinematic level transition overlay
    if (this.transition.active) {
      const t = this.transition.timer / this.transition.duration;
      const alpha = Math.sin(t * Math.PI) * 0.75;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#060812";
      ctx.fillRect(0, 0, CONFIG.WORLD.WIDTH, CONFIG.WORLD.HEIGHT);

      if (this.transition.title) {
        ctx.fillStyle = "#f5c156";
        ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.fillText(this.transition.title, CONFIG.WORLD.WIDTH * 0.5, CONFIG.WORLD.HEIGHT * 0.5);
        ctx.textAlign = "left";
      }
    }

    ctx.restore();
  }
}
