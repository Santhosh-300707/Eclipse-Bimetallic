(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});

  const pressedKeys = new Set();
  const pointer = {
    x: 0,
    y: 0,
    normalizedX: 0.5,
    normalizedY: 0.5,
    isInside: false,
    isDown: false
  };

  let targetElement = null;
  let callbacks = {};
  let initialized = false;

  const NAVIGATION_KEYS = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space'
  ]);

  function handleKeyDown(event) {
    const code = event.code;
    const isRepeat = event.repeat;

    if (NAVIGATION_KEYS.has(code) && document.activeElement === targetElement) {
      event.preventDefault();
    }

    pressedKeys.add(code);

    if (!isRepeat && typeof callbacks.onKeyAction === 'function') {
      callbacks.onKeyAction(code, event);
    }
  }

  function handleKeyUp(event) {
    pressedKeys.delete(event.code);
  }

  function handleWindowBlur() {
    pressedKeys.clear();
    pointer.isDown = false;
  }

  function updatePointerCoords(event) {
    if (!targetElement) return;
    const rect = targetElement.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.normalizedX = Math.max(0, Math.min(1, pointer.x / width));
    pointer.normalizedY = Math.max(0, Math.min(1, pointer.y / height));
    pointer.isInside = true;
  }

  function handlePointerMove(event) {
    updatePointerCoords(event);
  }

  function handlePointerDown(event) {
    updatePointerCoords(event);
    pointer.isDown = true;
  }

  function handlePointerUp() {
    pointer.isDown = false;
  }

  function handlePointerLeave() {
    pointer.isInside = false;
    pointer.isDown = false;
  }

  function init(canvasElement, options) {
    if (initialized) {
      destroy();
    }

    targetElement = canvasElement || null;
    callbacks = options || {};

    global.addEventListener('keydown', handleKeyDown);
    global.addEventListener('keyup', handleKeyUp);
    global.addEventListener('blur', handleWindowBlur);

    if (targetElement) {
      targetElement.addEventListener('pointermove', handlePointerMove, { passive: true });
      targetElement.addEventListener('pointerdown', handlePointerDown, { passive: true });
      targetElement.addEventListener('pointerup', handlePointerUp, { passive: true });
      targetElement.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    }

    initialized = true;
  }

  function destroy() {
    if (!initialized) return;

    global.removeEventListener('keydown', handleKeyDown);
    global.removeEventListener('keyup', handleKeyUp);
    global.removeEventListener('blur', handleWindowBlur);

    if (targetElement) {
      targetElement.removeEventListener('pointermove', handlePointerMove);
      targetElement.removeEventListener('pointerdown', handlePointerDown);
      targetElement.removeEventListener('pointerup', handlePointerUp);
      targetElement.removeEventListener('pointerleave', handlePointerLeave);
    }

    pressedKeys.clear();
    pointer.isInside = false;
    pointer.isDown = false;
    targetElement = null;
    callbacks = {};
    initialized = false;
  }

  function isKeyDown(code) {
    return pressedKeys.has(code);
  }

  function getSnapshot() {
    return {
      pressedKeys: Array.from(pressedKeys),
      pointer: { ...pointer }
    };
  }

  namespace.Input = Object.freeze({
    init,
    destroy,
    isKeyDown,
    getSnapshot
  });
})(window);
