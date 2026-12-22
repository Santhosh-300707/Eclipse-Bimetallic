(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});

  const MUSIC_PROFILES = Object.freeze({
    menu: [110, 164.81, 220],         // A2 - E3 - A3 calm observatory
    'level-1': [130.81, 196.0, 261.63], // C3 - G3 - C4 The Awakening
    'level-2': [98.0, 146.83, 174.61],  // G2 - D3 - F3 Shadow Chamber
    'level-3': [146.83, 220.0, 293.66], // D3 - A3 - D4 Solar Shift
    'level-4': [123.47, 185.0, 246.94], // B2 - F#3 - B3 Complex Network
    'level-5': [110.0, 164.81, 246.94, 329.63], // Rich cinematic chord
    complete: [174.61, 220.0, 261.63, 349.23]
  });

  let ctx = null;
  let musicGain = null;
  let sfxGain = null;
  let activeOscs = [];
  let activeProfile = null;
  let isInitialized = false;
  let isPaused = false;

  const prefs = {
    musicEnabled: true,
    soundEnabled: true,
    musicVolume: 0.45,
    soundVolume: 0.65,
    muted: false
  };

  function getEffectiveMusicGain() {
    if (prefs.muted || !prefs.musicEnabled || isPaused) return 0;
    return Math.max(0, Math.min(1, prefs.musicVolume)) * 0.08;
  }

  function getEffectiveSfxGain() {
    if (prefs.muted || !prefs.soundEnabled) return 0;
    return Math.max(0, Math.min(1, prefs.soundVolume)) * 0.25;
  }

  function initializeAudio() {
    if (isInitialized) {
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return true;
    }

    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain.gain.value = getEffectiveMusicGain();
      sfxGain.gain.value = getEffectiveSfxGain();
      musicGain.connect(ctx.destination);
      sfxGain.connect(ctx.destination);
      isInitialized = true;
      return true;
    } catch (_err) {
      return false;
    }
  }

  function preloadAudioAssets() {
    // Procedural Web Audio synthesis requires no external files to download
    return true;
  }

  function stopBackgroundMusic() {
    activeOscs.forEach(function (osc) {
      try {
        osc.stop();
        osc.disconnect();
      } catch (_err) {}
    });
    activeOscs = [];
  }

  function playBackgroundMusic(profileName) {
    if (!initializeAudio() || !ctx || !musicGain) return;
    const key = MUSIC_PROFILES[profileName] ? profileName : 'menu';
    if (activeProfile === key && activeOscs.length > 0) {
      musicGain.gain.setTargetAtTime(getEffectiveMusicGain(), ctx.currentTime, 0.25);
      return;
    }

    stopBackgroundMusic();
    activeProfile = key;
    const freqs = MUSIC_PROFILES[key];

    freqs.forEach(function (freq, idx) {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 1) * 4;
      osc.connect(musicGain);
      osc.start();
      activeOscs.push(osc);
    });

    musicGain.gain.setTargetAtTime(getEffectiveMusicGain(), ctx.currentTime, 0.4);
  }

  function pauseBackgroundMusic() {
    isPaused = true;
    if (ctx && musicGain) {
      musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    }
  }

  function resumeBackgroundMusic() {
    isPaused = false;
    if (ctx && musicGain) {
      musicGain.gain.setTargetAtTime(getEffectiveMusicGain(), ctx.currentTime, 0.2);
    }
  }

  function playTone(freq, duration, type, volumeScale, slideTo) {
    if (!ctx || !sfxGain || getEffectiveSfxGain() <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(volumeScale || 0.6, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(env);
    env.connect(sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSoundEffect(name) {
    if (!isInitialized || !ctx || getEffectiveSfxGain() <= 0) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }

    switch (name) {
      case 'click':
        playTone(520, 0.08, 'sine', 0.45, 380);
        break;
      case 'switch':
        playTone(340, 0.11, 'triangle', 0.5, 510);
        break;
      case 'mirror':
        playTone(440, 0.12, 'sine', 0.4, 587);
        break;
      case 'interact':
        playTone(392, 0.1, 'sine', 0.45, 494);
        break;
      case 'latch_activate':
        playTone(261.63, 0.25, 'triangle', 0.6, 523.25);
        setTimeout(function () { playTone(659.25, 0.35, 'sine', 0.5, 783.99); }, 140);
        break;
      case 'stage_complete':
        playTone(440, 0.18, 'sine', 0.5);
        setTimeout(function () { playTone(554.37, 0.22, 'sine', 0.5); }, 90);
        setTimeout(function () { playTone(659.25, 0.32, 'sine', 0.55); }, 180);
        break;
      case 'level_complete':
        playTone(329.63, 0.2, 'triangle', 0.55);
        setTimeout(function () { playTone(440, 0.24, 'triangle', 0.55); }, 110);
        setTimeout(function () { playTone(659.25, 0.48, 'sine', 0.6); }, 220);
        break;
      case 'error':
        playTone(210, 0.18, 'sawtooth', 0.25, 145);
        break;
      default:
        playTone(440, 0.08, 'sine', 0.35);
    }
  }

  function applySettings(settings) {
    if (!settings) return;
    if (typeof settings.musicEnabled === 'boolean') prefs.musicEnabled = settings.musicEnabled;
    if (typeof settings.soundEnabled === 'boolean') prefs.soundEnabled = settings.soundEnabled;
    if (typeof settings.musicVolume === 'number') prefs.musicVolume = Math.max(0, Math.min(1, settings.musicVolume));
    if (typeof settings.soundVolume === 'number') prefs.soundVolume = Math.max(0, Math.min(1, settings.soundVolume));
    if (typeof settings.muted === 'boolean') prefs.muted = settings.muted;

    if (ctx && musicGain) {
      musicGain.gain.setTargetAtTime(getEffectiveMusicGain(), ctx.currentTime, 0.1);
    }
    if (ctx && sfxGain) {
      sfxGain.gain.setTargetAtTime(getEffectiveSfxGain(), ctx.currentTime, 0.05);
    }
  }

  function setMusicVolume(v) {
    applySettings({ musicVolume: v });
  }

  function setSoundVolume(v) {
    applySettings({ soundVolume: v });
  }

  function toggleMusic() {
    applySettings({ musicEnabled: !prefs.musicEnabled });
    return prefs.musicEnabled;
  }

  function toggleSound() {
    applySettings({ soundEnabled: !prefs.soundEnabled });
    return prefs.soundEnabled;
  }

  function toggleMute() {
    applySettings({ muted: !prefs.muted });
    return prefs.muted;
  }

  function cleanupAudio() {
    stopBackgroundMusic();
    if (ctx) {
      ctx.close().catch(function () {});
      ctx = null;
      musicGain = null;
      sfxGain = null;
      isInitialized = false;
    }
  }

  namespace.Audio = Object.freeze({
    MUSIC_PROFILES,
    initializeAudio,
    preloadAudioAssets,
    playBackgroundMusic,
    stopBackgroundMusic,
    pauseBackgroundMusic,
    resumeBackgroundMusic,
    playSoundEffect,
    applySettings,
    setMusicVolume,
    setSoundVolume,
    toggleMusic,
    toggleSound,
    toggleMute,
    cleanupAudio
  });
})(window);
