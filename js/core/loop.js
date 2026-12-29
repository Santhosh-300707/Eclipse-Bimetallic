import { CONFIG } from "./config.js";

/**
 * Fixed-timestep game loop powered by requestAnimationFrame.
 */
export class GameLoop {
  constructor({ update, render, onFpsSample }) {
    this.update = update;
    this.render = render;
    this.onFpsSample = onFpsSample;

    this.rafId = null;
    this.running = false;
    this.lastTimestamp = 0;
    this.accumulator = 0;

    this._frameCount = 0;
    this._fpsTimer = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(timestamp) {
    if (!this.running) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;

    // Clamp dt to avoid spiral of death after tab switches
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DT);
    this.accumulator += dt;

    // FPS tracking
    this._frameCount += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      const fps = Math.round(this._frameCount / this._fpsTimer);
      if (typeof this.onFpsSample === "function") {
        this.onFpsSample(fps);
      }
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    // Fixed-timestep simulation updates
    while (this.accumulator >= CONFIG.FIXED_DT) {
      this.update(CONFIG.FIXED_DT);
      this.accumulator -= CONFIG.FIXED_DT;
    }

    const alpha = this.accumulator / CONFIG.FIXED_DT;
    this.render(alpha);

    this.rafId = requestAnimationFrame(this._tick);
  }
}
