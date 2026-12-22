(function (global) {
  'use strict';

  const namespace = (global.UmbraPenumbra = global.UmbraPenumbra || {});
  const Utils = namespace.Utils;
  const Config = namespace.Config;
  const Levels = namespace.Levels;
  const Player = namespace.Player;
  const GameState = namespace.GameState;
  const Input = namespace.Input;
  const Renderer = namespace.Renderer;

  if (!Utils || !Config || !Levels || !Player || !GameState || !Input || !Renderer) {
    throw new Error('All core UmbraPenumbra modules must be loaded before main.js');
  }

  const dom = {};
  let playerInstance = null;
  let rafId = null;
  let lastTimestamp = 0;
  let elapsedRenderTime = 0;
  let fpsFrameCounter = 0;
  let fpsSampleStart = 0;
  let unsubscribeState = null;
  let resizeRafId = null;

  function cacheElements() {
    dom.app = Utils.getElement('app');
    dom.canvas = Utils.getElement(Config.CANVAS.elementId);
    dom.statusLabel = Utils.getElement('status-label');
    dom.btnBrandHome = Utils.getElement('btn-brand-home');
    dom.btnLevelsNav = Utils.getElement('btn-levels-nav');
    dom.btnPauseToggle = Utils.getElement('btn-pause-toggle');
    dom.btnOpenLevels = Utils.getElement('btn-open-levels');
    dom.btnInspectCanvas = Utils.getElement('btn-inspect-canvas');
    dom.btnCloseLevels = Utils.getElement('btn-close-levels');
    dom.btnShowTitle = Utils.getElement('btn-show-title');
    dom.titlePanel = Utils.getElement('title-panel');
    dom.levelsPanel = Utils.getElement('levels-panel');
    dom.levelsGrid = Utils.getElement('levels-grid');
    dom.canvasViewPill = Utils.getElement('canvas-view-pill');
    dom.pauseBanner = Utils.getElement('pause-banner');
    dom.detailCode = Utils.getElement('detail-code');
    dom.detailStatus = Utils.getElement('detail-status');
    dom.detailTitle = Utils.getElement('detail-title');
    dom.detailSummary = Utils.getElement('detail-summary');
    dom.viewportReadout = Utils.getElement('viewport-readout');
    dom.fpsReadout = Utils.getElement('fps-readout');
    dom.activeNodeReadout = Utils.getElement('active-node-readout');
  }

  function setPanelVisibility(element, visible) {
    if (!element) return;
    if (visible) {
      element.hidden = false;
      requestAnimationFrame(function () {
        element.classList.remove('is-hidden');
      });
    } else {
      element.classList.add('is-hidden');
      element.hidden = true;
    }
  }

  function buildLevelBlueprintCards() {
    if (!dom.levelsGrid) return;
    const levels = Levels.getAllLevels();
    const fragment = document.createDocumentFragment();

    levels.forEach(function (level) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'level-slot';
      button.setAttribute('role', 'option');
      button.setAttribute('data-level-number', String(level.number));
      button.setAttribute('aria-selected', 'false');

      const topRow = document.createElement('span');
      topRow.className = 'level-slot-top';

      const indexLabel = document.createElement('span');
      indexLabel.className = 'level-slot-index';
      indexLabel.textContent = Utils.padTwoDigits(level.number);

      const dot = document.createElement('span');
      dot.className = 'level-slot-dot';
      dot.setAttribute('aria-hidden', 'true');

      topRow.appendChild(indexLabel);
      topRow.appendChild(dot);

      const titleLabel = document.createElement('span');
      titleLabel.className = 'level-slot-title';
      titleLabel.textContent = level.title;

      const stateLabel = document.createElement('span');
      stateLabel.className = 'level-slot-state';
      stateLabel.textContent = 'Phase 2';

      button.appendChild(topRow);
      button.appendChild(titleLabel);
      button.appendChild(stateLabel);

      button.addEventListener('click', function () {
        GameState.selectLevel(level.number);
      });

      fragment.appendChild(button);
    });

    dom.levelsGrid.innerHTML = '';
    dom.levelsGrid.appendChild(fragment);
  }

  function syncUi(snapshot) {
    if (!dom.app) return;

    dom.app.dataset.mode = snapshot.mode;
    dom.app.dataset.paused = String(snapshot.paused);

    const isTitle = snapshot.mode === Config.MODES.TITLE;
    const isLevelSelect = snapshot.mode === Config.MODES.LEVEL_SELECT;
    const isCanvasView = snapshot.mode === Config.MODES.CANVAS_VIEW;

    setPanelVisibility(dom.titlePanel, isTitle);
    setPanelVisibility(dom.levelsPanel, isLevelSelect);
    setPanelVisibility(dom.canvasViewPill, isCanvasView);
    setPanelVisibility(dom.pauseBanner, snapshot.paused);

    if (dom.btnLevelsNav) {
      dom.btnLevelsNav.setAttribute('aria-expanded', String(isLevelSelect));
    }

    if (dom.btnPauseToggle) {
      dom.btnPauseToggle.textContent = snapshot.paused ? 'Resume' : 'Pause';
      dom.btnPauseToggle.setAttribute('aria-pressed', String(snapshot.paused));
    }

    if (dom.statusLabel) {
      dom.statusLabel.textContent = snapshot.paused ? 'Loop Paused' : 'Phase 1 Active';
    }

    // Highlight active blueprint card and populate detail panel
    const activeLevel = Levels.getLevelByNumber(snapshot.selectedLevel);
    if (dom.levelsGrid) {
      const cards = dom.levelsGrid.querySelectorAll('.level-slot');
      cards.forEach(function (card) {
        const number = Number(card.getAttribute('data-level-number'));
        const selected = number === snapshot.selectedLevel;
        card.classList.toggle('is-selected', selected);
        card.setAttribute('aria-selected', String(selected));
      });
    }

    if (activeLevel) {
      if (dom.detailCode) dom.detailCode.textContent = activeLevel.code;
      if (dom.detailStatus) dom.detailStatus.textContent = 'Pending Phase 2';
      if (dom.detailTitle) dom.detailTitle.textContent = activeLevel.title;
      if (dom.detailSummary) dom.detailSummary.textContent = activeLevel.summary;
      if (dom.activeNodeReadout) {
        dom.activeNodeReadout.textContent = 'Active Blueprint: ' + activeLevel.code;
      }
    }

    if (dom.viewportReadout && snapshot.viewport.width > 0) {
      const dprLabel = Number.isInteger(snapshot.viewport.dpr)
        ? String(snapshot.viewport.dpr)
        : snapshot.viewport.dpr.toFixed(1);
      dom.viewportReadout.textContent =
        'Canvas ' + snapshot.viewport.width + ' × ' + snapshot.viewport.height + ' · ' + dprLabel + 'x';
    }

    if (dom.fpsReadout) {
      dom.fpsReadout.textContent = snapshot.paused
        ? 'PAUSED'
        : snapshot.metrics.fps > 0
          ? snapshot.metrics.fps + ' FPS'
          : '-- FPS';
    }
  }

  function handleKeyAction(code) {
    const snapshot = GameState.getSnapshot();

    if (code === 'KeyP' || code === 'Escape') {
      if (code === 'Escape' && snapshot.mode === Config.MODES.LEVEL_SELECT && !snapshot.paused) {
        GameState.setMode(Config.MODES.TITLE);
        return;
      }
      GameState.togglePaused();
      return;
    }

    if (code === 'KeyL') {
      GameState.setMode(
        snapshot.mode === Config.MODES.LEVEL_SELECT
          ? Config.MODES.TITLE
          : Config.MODES.LEVEL_SELECT
      );
      return;
    }

    if (snapshot.mode === Config.MODES.LEVEL_SELECT) {
      if (code === 'ArrowRight' || code === 'ArrowDown') {
        GameState.stepSelectedLevel(1);
      } else if (code === 'ArrowLeft' || code === 'ArrowUp') {
        GameState.stepSelectedLevel(-1);
      }
    }
  }

  function bindUiEvents() {
    if (dom.btnBrandHome) {
      dom.btnBrandHome.addEventListener('click', function () {
        GameState.setMode(Config.MODES.TITLE);
      });
    }

    if (dom.btnLevelsNav) {
      dom.btnLevelsNav.addEventListener('click', function () {
        const current = GameState.getSnapshot().mode;
        GameState.setMode(
          current === Config.MODES.LEVEL_SELECT
            ? Config.MODES.TITLE
            : Config.MODES.LEVEL_SELECT
        );
      });
    }

    if (dom.btnOpenLevels) {
      dom.btnOpenLevels.addEventListener('click', function () {
        GameState.setMode(Config.MODES.LEVEL_SELECT);
      });
    }

    if (dom.btnCloseLevels) {
      dom.btnCloseLevels.addEventListener('click', function () {
        GameState.setMode(Config.MODES.TITLE);
      });
    }

    if (dom.btnInspectCanvas) {
      dom.btnInspectCanvas.addEventListener('click', function () {
        GameState.setMode(Config.MODES.CANVAS_VIEW);
      });
    }

    if (dom.btnShowTitle) {
      dom.btnShowTitle.addEventListener('click', function () {
        GameState.setMode(Config.MODES.TITLE);
      });
    }

    if (dom.btnPauseToggle) {
      dom.btnPauseToggle.addEventListener('click', function () {
        GameState.togglePaused();
      });
    }
  }

  function handleResize() {
    if (resizeRafId !== null) return;
    resizeRafId = requestAnimationFrame(function () {
      resizeRafId = null;
      const dims = Renderer.resize();
      GameState.updateViewport(dims.width, dims.height, dims.dpr);
      Renderer.render(GameState.getSnapshot(), elapsedRenderTime);
    });
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      lastTimestamp = 0;
    }
  }

  function renderFrame(timestamp) {
    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
      fpsSampleStart = timestamp;
    }

    const rawDelta = (timestamp - lastTimestamp) / 1000;
    const deltaSeconds = Utils.clamp(rawDelta, 0, Config.LOOP.maxDeltaSeconds);
    lastTimestamp = timestamp;

    const snapshot = GameState.getSnapshot();

    if (!snapshot.paused) {
      elapsedRenderTime += deltaSeconds;

      // Architectural update hook (no-op in Phase 1)
      if (playerInstance) {
        playerInstance.update(deltaSeconds, Input.getSnapshot(), {
          width: Config.CANVAS.logicalWidth,
          height: Config.CANVAS.logicalHeight
        });
      }

      GameState.recordFrame(deltaSeconds, elapsedRenderTime);
      Renderer.render(snapshot, elapsedRenderTime);

      fpsFrameCounter += 1;
      const elapsedSampleMs = timestamp - fpsSampleStart;
      if (elapsedSampleMs >= Config.LOOP.metricsSampleIntervalMs) {
        GameState.setFps((fpsFrameCounter * 1000) / elapsedSampleMs);
        fpsFrameCounter = 0;
        fpsSampleStart = timestamp;
      }
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function init() {
    cacheElements();

    if (!dom.canvas) {
      throw new Error('Missing required #game-canvas element in index.html');
    }

    buildLevelBlueprintCards();

    const firstLevel = Levels.getLevelByNumber(1);
    playerInstance = Player.create(firstLevel ? firstLevel.spawn : undefined);

    const dims = Renderer.init(dom.canvas);
    GameState.updateViewport(dims.width, dims.height, dims.dpr);

    Input.init(dom.canvas, { onKeyAction: handleKeyAction });
    bindUiEvents();

    unsubscribeState = GameState.subscribe(function (snapshot) {
      syncUi(snapshot);
      // Ensure canvas immediately reflects selected blueprint node even when paused
      if (snapshot.paused) {
        Renderer.render(snapshot, elapsedRenderTime);
      }
    });

    GameState.markInitialized();
    syncUi(GameState.getSnapshot());
    Renderer.render(GameState.getSnapshot(), elapsedRenderTime);

    global.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    lastTimestamp = 0;
    fpsFrameCounter = 0;
    fpsSampleStart = 0;
    rafId = requestAnimationFrame(renderFrame);
  }

  function destroy() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (resizeRafId !== null) {
      cancelAnimationFrame(resizeRafId);
      resizeRafId = null;
    }
    if (typeof unsubscribeState === 'function') {
      unsubscribeState();
      unsubscribeState = null;
    }
    Input.destroy();
    global.removeEventListener('resize', handleResize);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }

  namespace.App = Object.freeze({
    init,
    destroy
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
