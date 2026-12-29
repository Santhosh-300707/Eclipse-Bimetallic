/**
 * Handles keyboard and pointer input with clean state polling.
 */
export class InputHandler {
  constructor(targetElement = window) {
    this.targetElement = targetElement;
    this.keys = new Set();
    this.pointer = {
      x: 0,
      y: 0,
      active: false,
    };

    this._actionCallbacks = new Map();
    this._interactQueued = false;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
  }

  attach() {
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
    this.targetElement.addEventListener("pointermove", this._onPointerMove);
    this.targetElement.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointerup", this._onPointerUp);
  }

  detach() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    this.targetElement.removeEventListener("pointermove", this._onPointerMove);
    this.targetElement.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("pointerup", this._onPointerUp);
  }

  /**
   * Register a one-shot callback for a key code (e.g. "Escape", "KeyP", "KeyR").
   */
  onAction(code, callback) {
    this._actionCallbacks.set(code, callback);
  }

  /**
   * Returns a normalized 2D movement vector from WASD / Arrow keys.
   */
  getMoveVector() {
    let x = 0;
    let y = 0;

    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }

    return { x, y };
  }

  /**
   * Returns true when Shift is held to run.
   */
  isRunning() {
    return this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
  }

  /**
   * Returns true when E or Space is pressed to interact.
   */
  isInteracting() {
    return this.keys.has("KeyE") || this.keys.has("Space");
  }

  /**
   * Returns true once per fresh Space or E press (edge-triggered).
   */
  consumeInteract() {
    if (this._interactQueued) {
      this._interactQueued = false;
      return true;
    }
    return false;
  }

  _onKeyDown(event) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }

    const isFreshPress = !this.keys.has(event.code);
    this.keys.add(event.code);

    if (isFreshPress && (event.code === "Space" || event.code === "KeyE")) {
      this._interactQueued = true;
    }

    if (isFreshPress && this._actionCallbacks.has(event.code)) {
      this._actionCallbacks.get(event.code)();
    }
  }

  _onKeyUp(event) {
    this.keys.delete(event.code);
  }

  _onBlur() {
    this.keys.clear();
    this.pointer.active = false;
  }

  _onPointerMove(event) {
    this.pointer.x = event.clientX;
    this.pointer.y = event.clientY;
  }

  _onPointerDown(event) {
    this.pointer.x = event.clientX;
    this.pointer.y = event.clientY;
    this.pointer.active = true;
  }

  _onPointerUp() {
    this.pointer.active = false;
  }
}
