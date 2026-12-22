(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});

  /**
   * Restricts a numeric value to the inclusive range [min, max].
   * @param {number} value
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function clamp(value, min, max) {
    if (value < min) return min;
    if (value > max) return max;
    return value;
  }

  /**
   * Linearly interpolates between start and end by factor t.
   * @param {number} start
   * @param {number} end
   * @param {number} t
   * @returns {number}
   */
  function lerp(start, end, t) {
    return start + (end - start) * t;
  }

  /**
   * Converts degrees to radians.
   * @param {number} degrees
   * @returns {number}
   */
  function degToRad(degrees) {
    return (degrees * Math.PI) / 180;
  }

  /**
   * Checks whether a value is a finite number.
   * @param {*} value
   * @returns {boolean}
   */
  function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  /**
   * Recursively freezes an object graph to guard configuration and schemas.
   * @template T
   * @param {T} obj
   * @returns {T}
   */
  function deepFreeze(obj) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    Object.getOwnPropertyNames(obj).forEach(function (key) {
      const value = obj[key];
      if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
        deepFreeze(value);
      }
    });

    return Object.freeze(obj);
  }

  /**
   * Safe DOM lookup by element ID.
   * @param {string} id
   * @returns {HTMLElement|null}
   */
  function getElement(id) {
    return document.getElementById(id);
  }

  /**
   * Returns a clamped device pixel ratio for crisp, bounded canvas scaling.
   * @param {number} [maxDpr=2]
   * @returns {number}
   */
  function getClampedDpr(maxDpr) {
    const cap = isFiniteNumber(maxDpr) && maxDpr >= 1 ? maxDpr : 2;
    const raw = isFiniteNumber(global.devicePixelRatio) ? global.devicePixelRatio : 1;
    return clamp(raw, 1, cap);
  }

  /**
   * Deterministic pseudo-random generator (Mulberry32) for repeatable visual seeding.
   * @param {number} seed
   * @returns {function(): number}
   */
  function createSeededRandom(seed) {
    let state = seed >>> 0;
    return function next() {
      state += 0x6d2b79f5;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Zero-pads a positive integer to two digits (e.g., 1 -> "01").
   * @param {number} value
   * @returns {string}
   */
  function padTwoDigits(value) {
    return String(value).padStart(2, '0');
  }

  namespace.Utils = Object.freeze({
    clamp,
    lerp,
    degToRad,
    isFiniteNumber,
    deepFreeze,
    getElement,
    getClampedDpr,
    createSeededRandom,
    padTwoDigits
  });
})(window);
