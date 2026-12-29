import { CONFIG } from "../core/config.js";

/**
 * Manages a responsive, HiDPI-aware HTML5 Canvas that preserves
 * the logical world coordinate space across any viewport size.
 */
export class ResponsiveCanvas {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = this.canvas.getContext("2d");

    this.viewWidth = window.innerWidth;
    this.viewHeight = window.innerHeight;
    this.dpr = 1;

    // Logical world transform (letterbox/cover math)
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this._onResize = this.resize.bind(this);
  }

  attach() {
    this.resize();
    window.addEventListener("resize", this._onResize);
  }

  detach() {
    window.removeEventListener("resize", this._onResize);
  }

  resize() {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;

    this.viewWidth = Math.max(1, width);
    this.viewHeight = Math.max(1, height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.viewWidth * this.dpr);
    this.canvas.height = Math.round(this.viewHeight * this.dpr);
    this.canvas.style.width = `${this.viewWidth}px`;
    this.canvas.style.height = `${this.viewHeight}px`;

    // Fit logical world cleanly inside the viewport
    const scaleX = this.viewWidth / CONFIG.WORLD.WIDTH;
    const scaleY = this.viewHeight / CONFIG.WORLD.HEIGHT;
    this.scale = Math.min(scaleX, scaleY);

    this.offsetX = (this.viewWidth - CONFIG.WORLD.WIDTH * this.scale) * 0.5;
    this.offsetY = (this.viewHeight - CONFIG.WORLD.HEIGHT * this.scale) * 0.5;
  }

  /**
   * Begins a full-viewport frame with DPR scaling applied.
   */
  beginFrame() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Enters the logical world coordinate space (1280x720 centered).
   */
  beginWorld() {
    this.ctx.save();
    this.ctx.translate(this.offsetX, this.offsetY);
    this.ctx.scale(this.scale, this.scale);
  }

  endWorld() {
    this.ctx.restore();
  }
}
