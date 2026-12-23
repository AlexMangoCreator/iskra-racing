(function () {
  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas.getContext('2d', { alpha: false });
  var C = window.CONFIG;

  var state = 'MENU'; // MENU | COUNTDOWN | PLAYING | RESULT
  var paused = false;
  var userPaused = false;
  var landscapePaused = false;
  var lastTime = 0;
  var shakeTime = 0;
  var shakePower = 10;
  var countdownTimer = 0;
  var lastCountNum = 4;

  var selectedBiomeIndex = 0;
  var selectedTrackIndex = 0;
  /* DEADLY_POLICE2_V164 */
  var careerHardcore = false;
  var careerMode = 'standard'; // 'standard' | 'hardcore' | 'deadly'
  var deadlyWinStreak = 0;
  var raceMode = 'CAREER'; // CAREER | CIRCUIT
  var raceElapsedTime = 0;
  var circuitSeed = 0;
  var circuitIsDaily = true;
  var circuitTargets = null;
  var circuitMinimapBase = null;
  var circuitBounds = null;
  var shopCarIndex = 0;
  var shopActiveTab = 'overview';
  var track = null;

  var roundEarnedMoney = 0;
  var roundDriftMoney = 0;
  var roundPickupMoney = 0;
  var roundKoMoney = 0;
  var roundTrickMoney = 0;
  var lastFinishCtx = null;
  var roundEarnedRep = 0;
  /* ANTI_AFK_GUARD_V205 */
  var raceActiveInputTime = 0;
  var raceInputPresses = 0;
  var _prevRaceAnyInput = false;
  var raceIdleTimer = 0;
  var raceSameSigTime = 0;
  var _prevCtrlSig = 0;
  var raceSectorMask = 0;
  var raceSectorTime = [0, 0, 0, 0];
  var raceWallGrindTotal = 0;
  var _afkWarnStateKey = '';

  function syncAfkWarnHud(show) {
    var el = document.getElementById('afkWarnHud');
    if (!el && show) {
      var hudHost = document.getElementById('hud');
      if (hudHost) {
        el = document.createElement('div');
        el.id = 'afkWarnHud';
        el.className = 'afk-warn-hud hidden';
        el.setAttribute('aria-live', 'polite');
        hudHost.appendChild(el);
      }
    }
    if (!el) return;
    var isEn = !!(window.LANG && window.LANG.current === 'en');
    var key = (show ? '1' : '0') + '_' + (isEn ? 'en' : 'ru');
    if (key === _afkWarnStateKey) return;
    _afkWarnStateKey = key;
    if (show) {
      el.textContent = isEn ? 'STEER YOUR CAR!' : '\u0423\u041f\u0420\u0410\u0412\u041b\u042f\u0419 \u041c\u0410\u0428\u0418\u041d\u041e\u0419!';
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  function resetRaceAfkTrack() {
    raceActiveInputTime = 0;
    raceInputPresses = 0;
    _prevRaceAnyInput = false;
    raceIdleTimer = 0;
    raceSameSigTime = 0;
    _prevCtrlSig = 0;
    raceSectorMask = 0;
    raceSectorTime = [0, 0, 0, 0];
    raceWallGrindTotal = 0;
    _afkWarnStateKey = '';
    syncAfkWarnHud(false);
  }

  function countActiveRaceSectors() {
    var m = raceSectorMask | 0;
    return ((m & 1) ? 1 : 0) + ((m & 2) ? 1 : 0) + ((m & 4) ? 1 : 0) + ((m & 8) ? 1 : 0);
  }

  function isRaceAfk(place) {
    var activeSectors = countActiveRaceSectors();
    if (activeSectors < 2) return true;
    var minTime = Math.min(1.6, Math.max(0.75, raceElapsedTime * 0.06));
    if (raceActiveInputTime < minTime && raceInputPresses < 4) return true;
    if (typeof place === 'number' && place >= 4 && activeSectors < 3 && raceActiveInputTime < Math.min(2.8, raceElapsedTime * 0.11)) {
      return true;
    }
    if (raceElapsedTime >= 12 && raceWallGrindTotal > raceElapsedTime * 0.52 && raceActiveInputTime < raceElapsedTime * 0.14) {
      return true;
    }
    return false;
  }
  var x2Used = false;
  var raceFinishOrder = 0;

  var keys = {};
  var uiCtrl = { left: false, right: false, gas: false, brake: false, nitro: false };

  var cam = { x: 0, y: 0, zoom: 0.85 };
  var player = null;
  var bots = [];
  var particles = [];
  var skidMarks = [];
  var floatTexts = [];
  var comboCount = 0;
  var comboTimer = 0;
  var comboMaxTime = 3.4;
  var comboLastActionTime = 0;
  var playerStartMarkerTimer = 0;

  function alignRepBadge() {
    var hudEl = document.getElementById('hud');
    var moneyEl = document.querySelector('.money-plate');
    var repEl = document.querySelector('.rep-mini-badge');
    if (!hudEl || !moneyEl || !repEl) return;
    var hr = hudEl.getBoundingClientRect();
    var mr = moneyEl.getBoundingClientRect();
    if (mr.width <= 0) return;
    var rw = repEl.offsetWidth || 78;
    repEl.style.left = Math.round(mr.right - hr.left - rw) + 'px';
    repEl.style.top = Math.round(mr.bottom - hr.top + 6) + 'px';
    repEl.style.right = 'auto';
  }

  /* GAME_V202_BADGE_AND_TOAST_SYNC */
  function alignAchToast() {
    var toastEl = document.getElementById('achToast');
    if (!toastEl) return;
    var vw = document.documentElement.clientWidth || window.innerWidth || 360;
    var vh = document.documentElement.clientHeight || window.innerHeight || 640;
    var gameW = (vw <= 540) ? vw : Math.min(vw, Math.round(vh * 0.64));
    if (canvas && canvas.width > 0 && canvas.width <= vw) {
      gameW = Math.min(gameW, canvas.width);
    }
    var hudEl = document.getElementById('hud');
    var hudVisible = !!(hudEl && !hudEl.classList.contains('hidden'));
    if (hudVisible) {
      var hr = hudEl.getBoundingClientRect();
      if (hr.width > 0 && hr.width <= vw) {
        gameW = Math.min(gameW, Math.round(hr.width));
      }
    }
    var sideMargin = Math.max(0, Math.floor((vw - gameW) / 2));
    var rightOffset = sideMargin + 8;
    var maxW = Math.max(168, Math.min(232, gameW - 18));

    var topOffset = (vw <= 520) ? 84 : 102;
    if (hudVisible) {
      var mmEl = document.getElementById('circuitMinimap');
      if (mmEl && !mmEl.classList.contains('hidden')) {
        var mmr = mmEl.getBoundingClientRect();
        if (mmr.height > 0) topOffset = Math.max(topOffset, Math.round(mmr.bottom + 8));
        else topOffset = 206;
      } else {
        var repEl = document.querySelector('.rep-mini-badge');
        if (repEl) {
          var rr = repEl.getBoundingClientRect();
          if (rr.height > 0) topOffset = Math.max(topOffset, Math.round(rr.bottom + 8));
        }
      }
    } else {
      topOffset = 14;
    }

    toastEl.style.setProperty('left', 'auto', 'important');
    toastEl.style.setProperty('right', rightOffset + 'px', 'important');
    toastEl.style.setProperty('top', topOffset + 'px', 'important');
    toastEl.style.setProperty('max-width', maxW + 'px', 'important');
  }
  window._alignAchToast = alignAchToast;

  (function watchAchToastPos() {
    var toastEl = document.getElementById('achToast');
    if (!toastEl || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      if (!toastEl.classList.contains('hidden')) alignAchToast();
    });
    obs.observe(toastEl, { attributes: true, attributeFilter: ['class'], childList: true });
  })();

  function registerCombo(labelRu, labelEn, wx, wy) {
    if (state !== 'PLAYING' || !player || player.wrecked) return;
    var now = performance.now();
    if (now - comboLastActionTime < 1150) return;
    comboLastActionTime = now;

    comboCount++;
    comboTimer = comboMaxTime;

    if (comboCount < 3) return;

    // Скромная сбалансированная награда: x2=+5$, x3=+10$, ..., макс +30$ за шаг
    var bonus = Math.min(30, 5 + (comboCount - 3) * 5);
    roundTrickMoney += bonus;
    roundEarnedMoney += bonus;

    var isEn = window.LANG && window.LANG.current === 'en';
    var actText = isEn ? labelEn : labelRu;

    var hudEl = document.getElementById('comboHud');
    var multEl = document.getElementById('comboMult');
    var bonEl = document.getElementById('comboBonus');
    var actEl = document.getElementById('comboAction');
    if (hudEl && multEl && bonEl && actEl) {
      multEl.textContent = 'COMBO x' + comboCount;
      bonEl.textContent = '+' + bonus + '$';
      actEl.textContent = actText;
      hudEl.classList.remove('hidden', 'pop');
      void hudEl.offsetWidth;
      hudEl.classList.add('pop');
      if (window.STORY && window.STORY.playCashSound) {
        window.STORY.playCashSound();
      } else {
        playCashSound(0.18);
      }
    }
    if (typeof wx === 'number' && typeof wy === 'number') {
      addFloatText(wx, wy - 28, 'x' + comboCount + ' +' + bonus + '$', '#ffd447');
    }
  }

  // Прелоадер всех спрайтов и текстур
  var loaderHidden = false;
  /* PRELOAD_SKINS_AND_SHOP_WATCH_V143 */
  function preloadAllActiveSkins() {
    if (!C || !C.CARS || !window.SDK) return;
    for (var i = 0; i < C.CARS.length; i++) {
      var cObj = C.CARS[i];
      var sk = window.SDK.getCarSkin ? window.SDK.getCarSkin(cObj.id) : 'stock';
      if (sk && sk !== 'stock') {
        getLazyCarSprite(cObj.id + '_' + sk);
      }
    }
  }

  function hideLoader() {
    if (loaderHidden) return;
    loaderHidden = true;
    var el = document.getElementById('loaderOverlay');
    if (el) el.classList.add('hidden');
    if (window.SDK && typeof window.SDK.notifyGameReady === 'function') window.SDK.notifyGameReady();
    setTimeout(preloadAllActiveSkins, 120);
    setTimeout(function () { if (state === 'MENU') checkAndShowDailyReward(); }, 250);
  }

  if (window.ASSETS) {
    window.ASSETS.init(
      function (loaded, total) {
        var pct = Math.min(100, Math.round((loaded / total) * 100));
        var bar = document.getElementById('loaderBarFill');
        var txt = document.getElementById('loaderText');
        if (bar) bar.style.width = pct + '%';
        if (txt) txt.textContent = (window.LANG ? window.LANG.t('loading') : 'Загрузка... ') + pct + '%';

        var shopOv = document.getElementById('shopOverlay');
        if (shopOv && !shopOv.classList.contains('hidden')) {
          renderShopUI();
        }
      },
      function () {
        setTimeout(hideLoader, 180);
      }
    );
    setTimeout(hideLoader, 3000);
  } else {
    hideLoader();
  }

  /* SAFARI_RESIZE_V156 */
  /* VIEWPORT_FRAME_METRICS_V203 */
  function getGameBaseZoom() {
    var cw = (canvas && canvas.width > 0) ? canvas.width : window.innerWidth;
    var k = 0.82;
    if (cw <= 350) k = 0.64;
    else if (cw <= 430) k = 0.69;
    else if (cw <= 520) k = 0.75;
    return C.CAMERA.PORTRAIT_ZOOM * k;
  }

  function syncFrameMetricAttrs(w, vh) {
    var rootEl = document.documentElement;
    if (!rootEl) return;
    var gw = (w <= 360) ? 'xs' : (w <= 430 ? 'sm' : (w <= 520 ? 'md' : 'lg'));
    var gh = (vh <= 540) ? 'xs' : (vh <= 660 ? 'sm' : (vh <= 760 ? 'md' : 'lg'));
    rootEl.setAttribute('data-gw', gw);
    rootEl.setAttribute('data-gh', gh);
    rootEl.style.setProperty('--gw', w + 'px');
    rootEl.style.setProperty('--gh', vh + 'px');
  }

  /* YANDEX_STICKY_RESIZE_V208 */
  function resize() {
    var dw = document.documentElement.clientWidth || window.innerWidth;
    var dh = document.documentElement.clientHeight || window.innerHeight;
    var vw = (window.visualViewport && window.visualViewport.width) ? Math.min(dw, Math.round(window.visualViewport.width)) : dw;
    var vh = (window.visualViewport && window.visualViewport.height) ? Math.min(dh, Math.round(window.visualViewport.height)) : dh;
    var w = (vw <= 540) ? vw : Math.min(vw, Math.round(vh * 0.64));
    canvas.width = Math.max(1, w);
    canvas.height = Math.max(1, vh);
    canvas.style.width = w + 'px';
    canvas.style.height = vh + 'px';
    document.documentElement.style.setProperty('--app-h', vh + 'px');
    document.documentElement.style.setProperty('--app-w', vw + 'px');
    syncFrameMetricAttrs(w, vh);
    if (typeof fitActiveOverlayPanels === 'function') requestAnimationFrame(fitActiveOverlayPanels);
  }

  /* PIKABU_AUTOFIT_NO_SCROLL_V211: Авто-подгонка ВСЕХ видимых оверлеев и модалок на всех устройствах (0 скроллов!) */
  function fitActiveOverlayPanels() {
    var vw = (window.visualViewport && window.visualViewport.width)
      ? Math.round(window.visualViewport.width)
      : (document.documentElement.clientWidth || window.innerWidth || 420);
    var vh = (window.visualViewport && window.visualViewport.height)
      ? Math.round(window.visualViewport.height)
      : (document.documentElement.clientHeight || window.innerHeight || 720);
    var frameW = (vw <= 540) ? vw : Math.min(vw, Math.round(vh * 0.64));
    var availW = Math.max(240, frameW - 16);
    var availH = Math.max(240, vh - 14);

    var allOvs = document.querySelectorAll('.overlay');
    for (var hi = 0; hi < allOvs.length; hi++) {
      if (allOvs[hi].classList.contains('hidden')) {
        var hp = allOvs[hi].querySelector('.panel');
        if (hp) { hp.style.transform = ''; hp.style.marginTop = ''; hp.style.marginBottom = ''; }
      }
    }

    var overlays = document.querySelectorAll('.overlay:not(.hidden)');
    for (var i = 0; i < overlays.length; i++) {
      var ov = overlays[i];
      var cs = window.getComputedStyle ? window.getComputedStyle(ov) : null;
      if (cs && cs.display === 'none') continue;
      var panel = ov.querySelector(':scope > .panel') || ov.querySelector('.panel');
      if (!panel) continue;

      panel.style.transform = '';
      panel.style.marginTop = '';
      panel.style.marginBottom = '';

      if (ov.id === 'achievementsOverlay') continue;
      if (ov.id === 'resultOverlay') {
        var podWrap = document.getElementById('resultPodiumWrap');
        var podH = (podWrap && !podWrap.classList.contains('hidden')) ? (podWrap.offsetHeight + 8) : 0;
        var panelH = panel.scrollHeight;
        var panelW = panel.scrollWidth;
        var maxPanelH = Math.max(190, availH - podH);
        var scH = (panelH > maxPanelH && panelH > 0) ? (maxPanelH / panelH) : 1;
        var scW = (panelW > availW && panelW > 0) ? (availW / panelW) : 1;
        var sc = Math.max(0.42, Math.min(1, scH, scW));
        if (sc < 0.998) {
          panel.style.transform = 'scale(' + sc.toFixed(4) + ')';
          var shrinkPx = Math.round(panelH * (1 - sc) * 0.5);
          panel.style.marginTop = (-shrinkPx) + 'px';
          panel.style.marginBottom = (-shrinkPx) + 'px';
        }
      } else {
        var ph = panel.scrollHeight;
        var pw = panel.scrollWidth;
        var sH = (ph > availH && ph > 0) ? (availH / ph) : 1;
        var sW = (pw > availW && pw > 0) ? (availW / pw) : 1;
        var s = Math.max(0.42, Math.min(1, sH, sW));
        if (s < 0.998) {
          panel.style.transform = 'scale(' + s.toFixed(4) + ')';
        }
      }
    }

    var loaderOv = document.getElementById('loaderOverlay');
    if (loaderOv && !loaderOv.classList.contains('hidden')) {
      var lb = loaderOv.querySelector('.loader-box');
      if (lb) {
        lb.style.transform = '';
        var lbh = lb.scrollHeight;
        if (lbh > availH && lbh > 0) {
          lb.style.transform = 'scale(' + Math.max(0.50, availH / lbh).toFixed(4) + ')';
        }
      }
    }

    var storyOv = document.getElementById('storyOverlay');
    if (storyOv && !storyOv.classList.contains('hidden')) {
      var sb = storyOv.querySelector('.story-box');
      if (sb) {
        sb.style.transform = '';
        var sbh = sb.scrollHeight;
        var maxStoryH = Math.max(170, availH - 120);
        if (sbh > maxStoryH && sbh > 0) {
          sb.style.transform = 'scale(' + Math.max(0.52, maxStoryH / sbh).toFixed(4) + ')';
        }
      }
    }
  }
  window._fitActiveOverlayNow = fitActiveOverlayPanels;

  (function _bindAutoFitObserverV211() {
    var _fitRaf = 0;
    function scheduleFit() {
      if (_fitRaf) return;
      _fitRaf = requestAnimationFrame(function () {
        _fitRaf = 0;
        fitActiveOverlayPanels();
      });
    }
    if (typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var t = muts[i].target;
          if (!t || !t.nodeType) continue;
          if (t.classList && t.classList.contains('overlay')) {
            if (!t.classList.contains('hidden')) { scheduleFit(); return; }
          } else if (t.closest && t.closest('.overlay:not(.hidden)')) {
            scheduleFit(); return;
          }
        }
      });
      var startObs = function () {
        if (document.body) {
          obs.observe(document.body, {
            attributes: true,
            attributeFilter: ['class'],
            childList: true,
            subtree: true
          });
          scheduleFit();
        }
      };
      if (document.body) startObs();
      else document.addEventListener('DOMContentLoaded', startObs);
    }
    window.addEventListener('orientationchange', function () {
      setTimeout(scheduleFit, 120);
      setTimeout(scheduleFit, 350);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleFit);
    }
  })();

  /* PORTRAIT_ROTATE_GUARD_V173 */
  function isMobileLandscapeNow() {
    var vw = (window.visualViewport && window.visualViewport.width) ? Math.round(window.visualViewport.width) : window.innerWidth;
    var vh = (window.visualViewport && window.visualViewport.height) ? Math.round(window.visualViewport.height) : window.innerHeight;
    return (vw > vh && vh <= 500 && vw <= 1050);
  }

  function updateRotateOverlayState() {
    var ov = document.getElementById('rotateOverlay');
    if (!ov) return;
    var needRotate = isMobileLandscapeNow();
    if (needRotate) {
      if (window.LANG) {
        var rt = document.getElementById('rotateTitle');
        var rd = document.getElementById('rotateDesc');
        if (rt) rt.textContent = window.LANG.t('rotateTitle');
        if (rd) rd.textContent = window.LANG.t('rotateDesc');
      }
      ov.classList.remove('hidden');
      if (!landscapePaused) {
        landscapePaused = true;
        if (state === 'PLAYING' || state === 'COUNTDOWN') {
          paused = true;
          if (window.AUDIO && window.AUDIO.suspendForAd) window.AUDIO.suspendForAd();
          else if (window.AUDIO && window.AUDIO.updateEngine) window.AUDIO.updateEngine(0, false, false);
          if (window.MUSIC && window.MUSIC.setPaused) window.MUSIC.setPaused(true);
          if (state === 'PLAYING' && window.SDK && window.SDK.gameplayStop) window.SDK.gameplayStop();
        }
      }
    } else {
      ov.classList.add('hidden');
      if (landscapePaused) {
        landscapePaused = false;
        var sdkBlocked = !!(window.SDK && (window.SDK.isPausedBySDK || window.SDK.isAdShowing));
        if (!userPaused && !sdkBlocked) {
          paused = false;
          lastTime = performance.now();
          if (window.AUDIO && window.AUDIO.resumeFromAd) window.AUDIO.resumeFromAd();
          if (window.MUSIC && window.MUSIC.setPaused) window.MUSIC.setPaused(false);
          if (state === 'PLAYING' && window.SDK && window.SDK.gameplayStart) window.SDK.gameplayStart();
        }
      }
    }
  }

  function onViewportMetricsChanged() {
    resize();
    alignRepBadge();
    alignAchToast();
    updateRotateOverlayState();
  }

  window.addEventListener('resize', onViewportMetricsChanged);
  window.addEventListener('orientationchange', function () {
    setTimeout(onViewportMetricsChanged, 150);
  });
  if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
    window.visualViewport.addEventListener('resize', onViewportMetricsChanged);
  }
  window.addEventListener('load', onViewportMetricsChanged);
  try {
    if (screen && screen.orientation && typeof screen.orientation.lock === 'function') {
      screen.orientation.lock('portrait').catch(function () {});
    }
  } catch (e) {}
  onViewportMetricsChanged();

  function playCashSound(vol) {
    if (window.AUDIO && window.AUDIO.playCash) {
      window.AUDIO.unlock();
      window.AUDIO.playCash(vol);
    }
  }

  function playUiClick() {
    if (window.AUDIO) {
      window.AUDIO.unlock();
      window.AUDIO.playClick();
    }
  }

  function getSelectedCarConfig() {
    var id = window.SDK.saveData.selectedCar;
    for (var i = 0; i < C.CARS.length; i++) {
      if (C.CARS[i].id === id) return C.CARS[i];
    }
    return C.CARS[0];
  }

  // Отрисовка машины (PNG-спрайт + ночные фары + затемнение если разбита)
  function drawSafeRoundRect(targetCtx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    targetCtx.beginPath();
    targetCtx.moveTo(x + rr, y);
    targetCtx.lineTo(x + w - rr, y);
    targetCtx.quadraticCurveTo(x + w, y, x + w, y + rr);
    targetCtx.lineTo(x + w, y + h - rr);
    targetCtx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    targetCtx.lineTo(x + rr, y + h);
    targetCtx.quadraticCurveTo(x, y + h, x, y + h - rr);
    targetCtx.lineTo(x, y + rr);
    targetCtx.quadraticCurveTo(x, y, x + rr, y);
    targetCtx.closePath();
  }

  // Кэш перекрашенных и разбитых спрайтов машин (убирает тяжёлый ctx.filter каждый кадр)

  // Процедурные повреждения кузова («коцки»): 3 стадии, кэшируются 1 раз в памяти
  var carDamageCache = {};
  function getCarDamageOverlay(stage) {
    if (carDamageCache[stage]) return carDamageCache[stage];
    var c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    var g = c.getContext('2d');
    g.lineCap = 'round';
    g.lineJoin = 'round';

    function scratch(x1, y1, x2, y2, w) {
      g.strokeStyle = 'rgba(10, 12, 16, 0.72)';
      g.lineWidth = w + 0.9;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = 'rgba(215, 226, 238, 0.62)';
      g.lineWidth = Math.max(0.7, w * 0.65);
      g.beginPath(); g.moveTo(x1 + 0.8, y1 + 0.8); g.lineTo(x2 + 0.8, y2 + 0.8); g.stroke();
    }

    function dent(x, y, rx, ry, rot) {
      g.save();
      g.translate(x, y);
      g.rotate(rot || 0);
      var gr = g.createRadialGradient(-rx * 0.2, -ry * 0.2, 1, 0, 0, Math.max(rx, ry));
      gr.addColorStop(0, 'rgba(8, 10, 14, 0.68)');
      gr.addColorStop(0.65, 'rgba(20, 24, 30, 0.36)');
      gr.addColorStop(1, 'rgba(20, 24, 30, 0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(235, 242, 250, 0.34)';
      g.lineWidth = 1.1;
      g.beginPath(); g.arc(0, 0, Math.min(rx, ry) * 0.82, 0.3, 2.2); g.stroke();
      g.restore();
    }

    function dirtSpot(x, y, rx, ry, rot, alpha) {
      g.save();
      g.translate(x, y);
      g.rotate(rot || 0);
      var gr = g.createRadialGradient(0, 0, 1, 0, 0, Math.max(rx, ry));
      gr.addColorStop(0, 'rgba(48, 34, 20, ' + alpha + ')');
      gr.addColorStop(0.6, 'rgba(38, 28, 18, ' + (alpha * 0.55) + ')');
      gr.addColorStop(1, 'rgba(38, 28, 18, 0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    // Стадия 1 (<80% HP): первые брызги грязи по бортам + лёгкие царапины и сколы
    dirtSpot(58, 56, 7, 11, 0.2, 0.42);
    dirtSpot(102, 102, 7, 12, -0.25, 0.42);
    dirtSpot(74, 116, 10, 6, 0.1, 0.36);
    if (stage >= 2) {
      dirtSpot(56, 94, 9, 14, 0.15, 0.56);
      dirtSpot(103, 60, 8, 13, -0.2, 0.54);
      dirtSpot(82, 42, 13, 8, 0.1, 0.46);
    }
    if (stage >= 3) {
      dirtSpot(62, 46, 12, 10, 0.3, 0.65);
      dirtSpot(98, 80, 11, 15, -0.15, 0.65);
      dirtSpot(80, 110, 16, 10, 0, 0.58);
    }
    scratch(64, 42, 74, 52, 1.3);
    scratch(93, 46, 86, 56, 1.2);
    scratch(58, 72, 65, 84, 1.1);
    scratch(98, 92, 91, 106, 1.2);
    dent(66, 48, 5, 3.5, 0.4);

    // Стадия 2 (<55% HP): вмятины, глубокие борозды, первые трещины стекла и лёгкая копоть
    if (stage >= 2) {
      dent(92, 50, 7, 5, -0.5);
      dent(62, 102, 6.5, 4.5, 0.3);
      scratch(70, 38, 86, 54, 1.6);
      scratch(96, 68, 84, 82, 1.5);
      scratch(60, 88, 73, 98, 1.4);
      // Трещины на лобовом стекле
      g.strokeStyle = 'rgba(225, 244, 255, 0.68)';
      g.lineWidth = 1.0;
      g.beginPath();
      g.moveTo(72, 64); g.lineTo(79, 69); g.lineTo(75, 74);
      g.moveTo(79, 69); g.lineTo(86, 67);
      g.stroke();
      // Лёгкая копоть спереди
      var s1 = g.createRadialGradient(80, 44, 2, 80, 44, 18);
      s1.addColorStop(0, 'rgba(12, 10, 10, 0.45)');
      s1.addColorStop(1, 'rgba(12, 10, 10, 0)');
      g.fillStyle = s1;
      g.beginPath(); g.arc(80, 44, 18, 0, Math.PI * 2); g.fill();
    }

    // Стадия 3 (<30% HP): сильные боевые повреждения, паутина трещин и гарь на капоте
    if (stage >= 3) {
      dent(78, 44, 10, 7, 0.15);
      dent(94, 86, 8, 5.5, -0.4);
      dent(64, 66, 7.5, 5, 0.6);
      scratch(61, 40, 95, 58, 1.9);
      scratch(97, 54, 64, 78, 1.6);
      scratch(62, 108, 94, 118, 1.7);
      // Паутина трещин на стекле
      g.strokeStyle = 'rgba(235, 248, 255, 0.82)';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(79, 69); g.lineTo(89, 73);
      g.moveTo(79, 69); g.lineTo(71, 72);
      g.moveTo(79, 69); g.lineTo(82, 62);
      g.stroke();
      // Густая гарь у двигателя
      var s2 = g.createRadialGradient(80, 48, 4, 80, 48, 26);
      s2.addColorStop(0, 'rgba(10, 8, 8, 0.72)');
      s2.addColorStop(0.55, 'rgba(28, 18, 12, 0.36)');
      s2.addColorStop(1, 'rgba(10, 8, 8, 0)');
      g.fillStyle = s2;
      g.beginPath(); g.arc(80, 48, 26, 0, Math.PI * 2); g.fill();
    }

    carDamageCache[stage] = c;
    return c;
  }

  var carSpriteCache = {};
  function getCachedCarSprite(img, spriteKey, hueShift, wrecked, drawSize) {
    if (!wrecked && !hueShift) return img;
    var key = spriteKey + '_' + (hueShift || 0) + '_' + (wrecked ? 1 : 0) + '_' + drawSize;
    if (carSpriteCache[key]) return carSpriteCache[key];
    var c = document.createElement('canvas');
    c.width = drawSize;
    c.height = drawSize;
    var cctx = c.getContext('2d');
    if (wrecked) cctx.filter = 'grayscale(100%) brightness(45%)';
    else if (hueShift) cctx.filter = 'hue-rotate(' + hueShift + 'deg) saturate(1.15)';
    cctx.drawImage(img, 0, 0, drawSize, drawSize);
    cctx.filter = 'none';
    carSpriteCache[key] = c;
    return c;
  }

  // Асинхронный кэш новых PNG окружения (включая tree_forest_2 и доп. здания города)
  var envPropSprites = {};
  (function () {
    var keys = [
      'tree_forest_2',
      'env_forest_bush', 'env_forest_log', 'env_forest_boulder',
      'env_desert_palm', 'env_desert_skeleton', 'env_desert_crates',
      'env_winter_ice', 'env_winter_fence', 'env_winter_pine_big',
      'env_city_toxic', 'env_city_container', 'env_city_scrap',
      'env_volcano_crater', 'env_volcano_ruins', 'env_volcano_magma_rock'
    ];
    for (var i = 0; i < keys.length; i++) {
      (function (k) {
        var im = new Image();
        im.onload = function () { envPropSprites[k] = im; };
        im.src = 'assets/environment/' + k + '.png';
      })(keys[i]);
    }
  })();

  // Ленивый кэш картинок 3/4 и винилов (грузится по требованию — 0% нагрузки при старте)
  var lazyCarSprites = {};
  var CAR_SKINS_DEF = [
    { id: 'stock', ru: 'Сток',     en: 'Stock',    dot: '#bdc3c7', priceMult: 0 },
    { id: 'skin1', ru: 'Спорт',    en: 'Sport',    dot: '#00e5ff', priceMult: 1 },
    { id: 'skin2', ru: 'Граффити', en: 'Graffiti', dot: '#ff9f1a', priceMult: 1.6 }
  ];

  function getSkinPrice(carCfg, skinDef) {
    if (!skinDef || skinDef.id === 'stock') return 0;
    var base = 260 + (carCfg.tier || 0) * 240;
    return Math.round((base * skinDef.priceMult) / 10) * 10;
  }

  function getLazyCarSprite(key, onReady) {
    if (!key) return null;
    var entry = lazyCarSprites[key];
    if (entry) {
      if (entry.loaded) return entry.img;
      if (onReady && entry.callbacks && entry.callbacks.indexOf(onReady) === -1) {
        entry.callbacks.push(onReady);
      }
      return null;
    }
    var url = 'assets/cars/skins/' + key + '.png';
    var im = new Image();
    entry = { img: im, loaded: false, failed: false, callbacks: onReady ? [onReady] : [] };
    lazyCarSprites[key] = entry;
    im.onload = function () {
      entry.loaded = true;
      var cbs = entry.callbacks.slice();
      entry.callbacks.length = 0;
      for (var ci = 0; ci < cbs.length; ci++) {
        try { cbs[ci](); } catch (e) {}
      }
    };
    im.onerror = function () {
      entry.failed = true;
      entry.callbacks.length = 0;
    };
    im.src = url;
    return null;
  }

  /* SHOP_FEEDBACK_V169 */
  var shopNoticeTimer = 0;
  function playUiDenied() {
    if (window.AUDIO && window.AUDIO.playDenied) {
      window.AUDIO.unlock();
      window.AUDIO.playDenied();
    }
  }

  function showShopDenied(msg, triggerEl, flashMoney) {
    playUiDenied();
    if (triggerEl && triggerEl.classList) {
      triggerEl.classList.remove('shop-shake');
      void triggerEl.offsetWidth;
      triggerEl.classList.add('shop-shake');
      setTimeout(function () {
        if (triggerEl && triggerEl.classList) triggerEl.classList.remove('shop-shake');
      }, 360);
    }
    if (flashMoney) {
      var smEl = document.getElementById('shopMoney');
      var smWrap = smEl ? smEl.parentNode : null;
      if (smWrap && smWrap.classList) {
        smWrap.classList.remove('money-flash-warn');
        void smWrap.offsetWidth;
        smWrap.classList.add('money-flash-warn');
        setTimeout(function () {
          if (smWrap && smWrap.classList) smWrap.classList.remove('money-flash-warn');
        }, 480);
      }
    }
    var shopPanel = document.querySelector('#shopOverlay .panel');
    if (!shopPanel) return;
    var toast = document.getElementById('shopNoticeToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'shopNoticeToast';
      toast.className = 'shop-notice-toast hidden';
      shopPanel.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.remove('hidden', 'pop');
    void toast.offsetWidth;
    toast.classList.add('pop');
    if (shopNoticeTimer) clearTimeout(shopNoticeTimer);
    shopNoticeTimer = setTimeout(function () {
      if (toast) toast.classList.add('hidden');
      shopNoticeTimer = 0;
    }, 1850);
  }

  // === ПРОЦЕДУРНЫЙ НЕОН ИГРОКА (0% НАГРУЗКИ НА FPS — КЭШ 1 РАЗ) ===
  var CAR_NEON_COLORS = {
    // 10 стоковых машин
    car_01_hatchback: '255, 68, 34',
    car_02_muscle:    '255, 210, 20',
    car_03_drift:     '0, 168, 255',
    car_04_rally:     '255, 118, 20',
    car_05_pickup:    '120, 235, 35',
    car_tuner:        '255, 35, 85',
    car_07_supercar:  '195, 65, 255',
    car_08_buggy:     '255, 110, 20',
    car_09_formula:   '255, 45, 55',
    car_10_monster:   '255, 195, 20',

    // 20 скинов (винилов)
    hatch_skin1:   '255, 48, 48',
    hatch_skin2:   '57, 255, 20',
    street_skin1:  '0, 235, 255',
    street_skin2:  '255, 40, 210',
    pickup_skin1:  '255, 145, 30',
    pickup_skin2:  '255, 215, 25',
    muscle_skin1:  '215, 235, 255',
    muscle_skin2:  '255, 125, 20',
    police_skin1:  '255, 200, 45',
    police_skin2:  '0, 235, 255',
    suv_skin1:     '45, 155, 255',
    suv_skin2:     '255, 45, 55',
    gt_skin1:      '255, 198, 30',
    gt_skin2:      '255, 35, 195',
    armored_skin1: '20, 150, 255',
    armored_skin2: '255, 50, 20',
    buggy_skin1:   '125, 255, 25',
    buggy_skin2:   '255, 65, 20',
    monster_skin1: '40, 150, 255',
    monster_skin2: '255, 70, 18'
  };

  var neonTexCache = {};
  function getNeonTex(rgbStr) {
    if (neonTexCache[rgbStr]) return neonTexCache[rgbStr];
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 96;
    var gctx = c.getContext('2d');
    gctx.save();
    gctx.translate(64, 48);
    gctx.scale(1.22, 0.88);
    var g = gctx.createRadialGradient(0, 0, 14, 0, 0, 50);
    g.addColorStop(0.00, 'rgba(' + rgbStr + ', 0.46)');
    g.addColorStop(0.45, 'rgba(' + rgbStr + ', 0.24)');
    g.addColorStop(0.75, 'rgba(' + rgbStr + ', 0.07)');
    g.addColorStop(1.00, 'rgba(' + rgbStr + ', 0)');
    gctx.fillStyle = g;
    gctx.beginPath();
    gctx.arc(0, 0, 50, 0, Math.PI * 2);
    gctx.fill();
    gctx.restore();
    neonTexCache[rgbStr] = c;
    return c;
  }

  // Рисованная ржаво-жёлтая металлическая стрелка с заклёпками над машиной игрока на старте
  function drawStartPlayerArrow(px, py) {
    var now = performance.now() * 0.001;
    var alpha = 1;
    if (state === 'PLAYING') {
      if (playerStartMarkerTimer <= 0) return;
      if (playerStartMarkerTimer < 0.65) alpha = Math.max(0, playerStartMarkerTimer / 0.65);
    }
    var bob = Math.sin(now * 8.5) * 7;
    var blink = 0.74 + 0.26 * Math.sin(now * 14);
    var yBase = py - 96 + bob;

    ctx.save();
    ctx.translate(px, yBase);
    ctx.globalAlpha = alpha * blink;

    // Мягкий ореол за стрелкой
    var gTex = getGlowTex('255, 195, 40', 0.45);
    ctx.drawImage(gTex, -38, -36, 76, 76);

    // Силуэт массивной стрелки вниз
    ctx.beginPath();
    ctx.moveTo(-12, -28);
    ctx.lineTo(12, -28);
    ctx.lineTo(12, -4);
    ctx.lineTo(24, -4);
    ctx.lineTo(0, 22);
    ctx.lineTo(-24, -4);
    ctx.lineTo(-12, -4);
    ctx.closePath();

    // Потёртый жёлто-охристый металл
    var gr = ctx.createLinearGradient(-22, -28, 22, 22);
    gr.addColorStop(0.0, '#d8a82e');
    gr.addColorStop(0.45, '#f2c94c');
    gr.addColorStop(0.8, '#b57b1c');
    gr.addColorStop(1.0, '#7c4814');
    ctx.fillStyle = gr;
    ctx.fill();

    // Пятна ржавчины и грязи внутри контура
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(110, 44, 14, 0.55)';
    ctx.beginPath(); ctx.arc(-11, -18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13, 2, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-4, 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20, 12, 6, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9, -12); ctx.lineTo(8, -5);
    ctx.moveTo(6, 5); ctx.lineTo(-7, 11);
    ctx.stroke();
    ctx.restore();

    // Тёмный комиксный контур
    ctx.strokeStyle = '#110d0a';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 3 металлических гвоздя / заклёпки
    var rivets = [[0, -21], [-12, -1], [12, -1]];
    for (var ri = 0; ri < rivets.length; ri++) {
      var rx = rivets[ri][0], ry = rivets[ri][1];
      ctx.fillStyle = '#4c5661';
      ctx.strokeStyle = '#0e1116';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rx, ry, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(rx - 0.8, ry - 0.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Кэш мягких свечений (ауры бонусов и мигалки полиции — без createRadialGradient каждый кадр)
  var glowTexCache = {};
  function getGlowTex(rgbStr, maxAlpha) {
    var key = rgbStr + '_' + maxAlpha;
    if (glowTexCache[key]) return glowTexCache[key];
    var c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    var gctx = c.getContext('2d');
    var g = gctx.createRadialGradient(32, 32, 3, 32, 32, 30);
    g.addColorStop(0, 'rgba(' + rgbStr + ',' + maxAlpha + ')');
    g.addColorStop(0.55, 'rgba(' + rgbStr + ',' + (maxAlpha * 0.35) + ')');
    g.addColorStop(1, 'rgba(' + rgbStr + ',0)');
    gctx.fillStyle = g;
    gctx.beginPath();
    gctx.arc(32, 32, 30, 0, Math.PI * 2);
    gctx.fill();
    glowTexCache[key] = c;
    return c;
  }

  // Кэш запечённого паттерна земли с дымкой (1 проход вместо 3)
  var bakedGroundPats = {};
  function getBakedGroundPattern(targetCtx, biomeId) {
    if (bakedGroundPats[biomeId]) return bakedGroundPats[biomeId];
    var img = window.ASSETS ? window.ASSETS.get('tex_' + biomeId) : null;
    if (!img) return null;
    try {
      var w = img.naturalWidth || 256;
      var h = img.naturalHeight || 256;
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var gctx = c.getContext('2d');
      gctx.drawImage(img, 0, 0, w, h);
      gctx.fillStyle = 'rgba(12, 18, 24, 0.34)';
      gctx.fillRect(0, 0, w, h);
      var pat = targetCtx.createPattern(c, 'repeat');
      bakedGroundPats[biomeId] = pat;
      return pat;
    } catch (e) {
      return null;
    }
  }

  function renderCarModel(targetCtx, bodyType, spriteKey, color, hpRatio, wrecked, isNight, hueShift, steerRad, wheelPhase, hideShadow) {
    var isMonster = bodyType === 'monster';
    var w = isMonster ? 50 : (bodyType === 'armored' || bodyType === 'pickup' ? 48 : 44);
    var h = isMonster ? 32 : (bodyType === 'suv' || bodyType === 'armored' ? 28 : 26);
    var steer = steerRad || 0;
    var spin = wheelPhase || 0;

    // 1. Кэшированная мягкая тень
    var shRx = isMonster ? 94 : 76;
    var shRy = isMonster ? 70 : 50;
    if (!window._carShadowTex) {
      var sc = document.createElement('canvas');
      sc.width = 128; sc.height = 128;
      var sctx = sc.getContext('2d');
      var sg = sctx.createRadialGradient(64, 64, 14, 64, 64, 62);
      sg.addColorStop(0.00, 'rgba(0, 0, 0, 0.78)');
      sg.addColorStop(0.45, 'rgba(0, 0, 0, 0.46)');
      sg.addColorStop(0.76, 'rgba(0, 0, 0, 0.14)');
      sg.addColorStop(1.00, 'rgba(0, 0, 0, 0)');
      sctx.fillStyle = sg;
      sctx.beginPath();
      sctx.arc(64, 64, 62, 0, Math.PI * 2);
      sctx.fill();
      window._carShadowTex = sc;
    }
    if (!hideShadow) targetCtx.drawImage(window._carShadowTex, -shRx, -shRy, shRx * 2, shRy * 2);

    if (isNight && !wrecked) {
      if (!window._headlightTex) {
        var hc = document.createElement('canvas');
        hc.width = 170; hc.height = 110;
        var hctx = hc.getContext('2d');
        var hg = hctx.createLinearGradient(0, 55, 165, 55);
        hg.addColorStop(0, 'rgba(255, 250, 200, 0.36)');
        hg.addColorStop(1, 'rgba(255, 250, 200, 0)');
        hctx.fillStyle = hg;
        hctx.beginPath();
        hctx.moveTo(0, 42);
        hctx.lineTo(165, 4);
        hctx.lineTo(165, 106);
        hctx.lineTo(0, 68);
        hctx.closePath();
        hctx.fill();
        window._headlightTex = hc;
      }
      targetCtx.drawImage(window._headlightTex, w / 2, -55);
    }

    // 2.0. Колёса Песчаного Хищника (buggy) — без тяжёлого clip() для 60 FPS
    if (bodyType === 'buggy') {
      targetCtx.strokeStyle = '#252c36';
      targetCtx.lineWidth = 5;
      targetCtx.beginPath();
      targetCtx.moveTo(39, -30); targetCtx.lineTo(39, 30);
      targetCtx.moveTo(-42, -30); targetCtx.lineTo(-42, 30);
      targetCtx.stroke();

      var bLen = 34;
      var bWid = 16;
      var bWheels = [
        { x: 39,  y: -33, front: true },
        { x: 39,  y: 33,  front: true },
        { x: -42, y: -33, front: false },
        { x: -42, y: 33,  front: false }
      ];
      var bShift = (spin % 9);

      for (var bi = 0; bi < bWheels.length; bi++) {
        var bw = bWheels[bi];
        targetCtx.save();
        targetCtx.translate(bw.x, bw.y);
        if (bw.front) targetCtx.rotate(steer * 0.44);

        targetCtx.fillStyle = wrecked ? '#242424' : '#181c22';
        targetCtx.strokeStyle = '#090b0f';
        targetCtx.lineWidth = 2.2;
        drawSafeRoundRect(targetCtx, -bLen / 2, -bWid / 2, bLen, bWid, 5);
        targetCtx.fill();
        targetCtx.stroke();

        // Протектор рисуется строго внутри границ шины (без clip!)
        targetCtx.strokeStyle = wrecked ? '#3a3a3a' : '#3d4654';
        targetCtx.lineWidth = 2.8;
        targetCtx.beginPath();
        for (var bpx = -bLen / 2 + 4 + (bShift % 9) * 0.65; bpx <= bLen / 2 - 5; bpx += 8) {
          targetCtx.moveTo(bpx - 2, -bWid / 2 + 3);
          targetCtx.lineTo(bpx + 2, 0);
          targetCtx.lineTo(bpx - 2, bWid / 2 - 3);
        }
        targetCtx.stroke();

        targetCtx.fillStyle = 'rgba(255, 255, 255, 0.13)';
        targetCtx.fillRect(-bLen / 2 + 3, -bWid / 2 + 1.5, bLen - 6, 2.8);
        targetCtx.restore();
      }
    }

    // 2. Колёса Монстр-Трака (monster) — без тяжёлого clip() для 60 FPS
    if (isMonster) {
      targetCtx.strokeStyle = '#2c3440';
      targetCtx.lineWidth = 6;
      targetCtx.beginPath();
      targetCtx.moveTo(38, -44); targetCtx.lineTo(38, 44);
      targetCtx.moveTo(-42, -44); targetCtx.lineTo(-42, 44);
      targetCtx.stroke();

      var whLen = 52;
      var whWid = 32;
      var wheels = [
        { x: 38,  y: -50, front: true },
        { x: 38,  y: 50,  front: true },
        { x: -42, y: -50, front: false },
        { x: -42, y: 50,  front: false }
      ];
      var mShift = (spin % 11);

      for (var wi = 0; wi < wheels.length; wi++) {
        var wh = wheels[wi];
        targetCtx.save();
        targetCtx.translate(wh.x, wh.y);
        if (wh.front) targetCtx.rotate(steer * 0.42);

        targetCtx.fillStyle = wrecked ? '#242424' : '#1b1f26';
        targetCtx.strokeStyle = '#090b0f';
        targetCtx.lineWidth = 2.6;
        drawSafeRoundRect(targetCtx, -whLen / 2, -whWid / 2, whLen, whWid, 7);
        targetCtx.fill();
        targetCtx.stroke();

        // V-протектор строго внутри покрышки (без clip!)
        targetCtx.strokeStyle = wrecked ? '#3b3b3b' : '#3a424f';
        targetCtx.lineWidth = 3.8;
        targetCtx.beginPath();
        for (var px = -whLen / 2 + 6 + (mShift % 11) * 0.7; px <= whLen / 2 - 7; px += 11) {
          targetCtx.moveTo(px - 3.5, -whWid / 2 + 4);
          targetCtx.lineTo(px + 3, 0);
          targetCtx.lineTo(px - 3.5, whWid / 2 - 4);
        }
        targetCtx.stroke();

        targetCtx.fillStyle = 'rgba(255, 255, 255, 0.10)';
        targetCtx.fillRect(-whLen / 2 + 5, -whWid / 2 + 2, whLen - 10, 4.5);
        targetCtx.restore();
      }
    }

    /* SKIN_FALLBACK_V142 */
    var img = (window.ASSETS ? window.ASSETS.get(spriteKey) : null) || getLazyCarSprite(spriteKey);
    if (!img && spriteKey === 'car_06_police_2') {
      if (!window._police2ImgObj) {
        window._police2ImgObj = { img: new Image(), loaded: false };
        window._police2ImgObj.img.onload = function () { window._police2ImgObj.loaded = true; };
        window._police2ImgObj.img.src = 'assets/cars/car_06_police_2.png';
      }
      img = window._police2ImgObj.loaded ? window._police2ImgObj.img : (window.ASSETS ? window.ASSETS.get('car_06_police') : null);
    }
    if (!img && spriteKey && spriteKey.indexOf('_skin') !== -1 && C && C.CARS) {
      var baseIdFb = spriteKey.split('_skin')[0];
      for (var fi = 0; fi < C.CARS.length; fi++) {
        if (C.CARS[fi].id === baseIdFb) {
          img = window.ASSETS ? window.ASSETS.get(C.CARS[fi].sprite) : null;
          break;
        }
      }
    }
    if (img) {
      var drawSize = isMonster ? 182 : (spriteKey === 'car_06_police_2' ? 174 : 160);
      var readyImg = getCachedCarSprite(img, spriteKey, hueShift, wrecked, drawSize);
      targetCtx.save();
      targetCtx.rotate(Math.PI / 2);
      targetCtx.drawImage(readyImg, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      if (typeof hpRatio === 'number' && (wrecked || hpRatio < 0.80)) {
        var dmgStage = (wrecked || hpRatio < 0.30) ? 3 : (hpRatio < 0.55 ? 2 : 1);
        var dmgTex = getCarDamageOverlay(dmgStage);
        targetCtx.drawImage(dmgTex, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      }
      targetCtx.restore();
      return;
    }

    /* NO_SQUARE_FALLBACK_V143 */
    if (targetCtx && targetCtx.canvas && targetCtx.canvas.id === 'carPreviewCanvas') {
      var spinA = (performance.now() * 0.006) % (Math.PI * 2);
      targetCtx.save();
      targetCtx.strokeStyle = 'rgba(245, 200, 76, 0.85)';
      targetCtx.lineWidth = 3.5;
      targetCtx.lineCap = 'round';
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 18, spinA, spinA + Math.PI * 1.25);
      targetCtx.stroke();
      targetCtx.restore();
      return;
    }
    var anyCarImg = null;
    if (window.ASSETS && C && C.CARS) {
      for (var ei = 0; ei < C.CARS.length; ei++) {
        anyCarImg = window.ASSETS.get(C.CARS[ei].sprite);
        if (anyCarImg) break;
      }
    }
    if (anyCarImg) {
      var fbSz = isMonster ? 182 : 160;
      targetCtx.save();
      targetCtx.rotate(Math.PI / 2);
      targetCtx.drawImage(anyCarImg, -fbSz / 2, -fbSz / 2, fbSz, fbSz);
      targetCtx.restore();
      return;
    }
  }

  function showOverlay(id) {
    ['menuOverlay', 'careerOverlay', 'circuitOverlay', 'shopOverlay', 'achievementsOverlay', 'settingsOverlay', 'controlsOverlay', 'pauseOverlay', 'resultOverlay', 'repairModalOverlay', 'careerModeModalOverlay', 'hcInfoModalOverlay', 'confirmSkinOverlay', 'confirmResetOverlay', 'dailyRewardOverlay', 'carBuyCongratsOverlay', 'nikaAffordOverlay'].forEach(function (ov) {
      var el = document.getElementById(ov);
      if (el) el.classList.toggle('hidden', ov !== id);
    });
    if (id && id !== 'pauseOverlay') {
      document.getElementById('hud').classList.add('hidden');
      document.getElementById('countdownOverlay').classList.add('hidden');
      updateAllStatsUI();
      if (window.AUDIO) window.AUDIO.updateEngine(0, false, false);
      if (id !== 'resultOverlay' && window.ACHIEVEMENTS && window.ACHIEVEMENTS.clearToast) {
        window.ACHIEVEMENTS.clearToast();
      }
      if (id === 'menuOverlay' && window.SDK && typeof window.SDK.flushCloudSync === 'function') {
        window.SDK.flushCloudSync(false);
      }
    }
    if (typeof fitActiveOverlayPanels === 'function') requestAnimationFrame(fitActiveOverlayPanels);
  }

  function updateAllStatsUI() {
    var m = window.SDK.saveData.money;
    var r = window.SDK.saveData.rep;
    ['menuMoney', 'careerMoney', 'shopMoney', 'circuitMoney'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = m;
    });
    ['menuRep', 'careerRep', 'shopRep', 'circuitRep'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = r;
    });
    if (window.ACHIEVEMENTS && window.ACHIEVEMENTS.syncRewardBadge) window.ACHIEVEMENTS.syncRewardBadge();
    if (typeof window._syncShopNewCarBadge === 'function') window._syncShopNewCarBadge();
  }

  function updateTouchVisibility() {
    var tc = document.getElementById('touchControls');
    if (tc) tc.classList.toggle('hidden', !window.SDK.showTouchControls);
  }

  function openPauseMenu() {
    if (state !== 'PLAYING' || userPaused) return;
    resetAllInputs();
    userPaused = true;
    paused = true;
    if (window.AUDIO) window.AUDIO.updateEngine(0, false, false);
    window.SDK.gameplayStop();
    document.getElementById('pauseOverlay').classList.remove('hidden');
  }

  function resumeFromPause() {
    if (!userPaused) return;
    userPaused = false;
    paused = window.SDK.isPausedBySDK || landscapePaused;
    lastTime = performance.now();
    document.getElementById('pauseOverlay').classList.add('hidden');
    window.SDK.gameplayStart();
  }

  /* REPAIR_GATE_20_DIRECT_V198 */
  var pendingRepairCar = null;
  var pendingRepairOnDone = null;

  function resetAllInputs() {
    /* RESET_INPUTS_SAFE_V199 */
    for (var k in keys) {
      if (Object.prototype.hasOwnProperty.call(keys, k)) keys[k] = false;
    }
    uiCtrl.left = false;
    uiCtrl.right = false;
    uiCtrl.gas = false;
    uiCtrl.brake = false;
    uiCtrl.nitro = false;
    raceIdleTimer = Math.min(raceIdleTimer, 1.5);
    raceSameSigTime = 0;
    syncAfkWarnHud(false);
    var hcClr = window._hudCache;
    if (hcClr) {
      if (hcClr.btnLeft) hcClr.btnLeft.classList.remove('pressed');
      if (hcClr.btnRight) hcClr.btnRight.classList.remove('pressed');
      if (hcClr.btnBrake) hcClr.btnBrake.classList.remove('pressed');
      if (hcClr.btnNitro) {
        hcClr.btnNitro.classList.remove('pressed', 'nitro-latched');
      }
      if (hcClr.st) {
        hcClr.st.pL = false;
        hcClr.st.pR = false;
        hcClr.st.pB = false;
        hcClr.st.pN = false;
        hcClr.st.nLatch = false;
      }
    }
  }

  function openGarageForRepair(carCfg) {
    var ovRep = document.getElementById('repairModalOverlay');
    if (ovRep) ovRep.classList.add('hidden');
    resetAllInputs();
    userPaused = false;
    paused = false;
    state = 'MENU';
    if (window.SDK && typeof window.SDK.gameplayStop === 'function') {
      try { window.SDK.gameplayStop(); } catch (e) {}
    }
    var targetCar = carCfg || getSelectedCarConfig();
    if (targetCar && typeof targetCar.tier === 'number') {
      shopCarIndex = targetCar.tier;
    }
    shopActiveTab = 'tuning';
    renderShopUI();
    showOverlay('shopOverlay');
  }

  function getCarRepairState(carCfg) {
    var car = carCfg || getSelectedCarConfig();
    if (!car || !window.SDK) {
      return { car: car, curHp: 100, maxHp: 100, ratio: 1, pct: 100, needsRepair: false, isSevere: false, cost: 0 };
    }
    var maxHp = Math.max(1, window.SDK.getCarMaxHp(car));
    var curHp = window.SDK.getCarHp(car);
    var ratio = curHp / maxHp;
    var pct = curHp <= 0 ? 0 : Math.max(1, Math.min(100, Math.round(ratio * 100)));
    var minR = (C.REPAIR && typeof C.REPAIR.MIN_HP_RATIO_TO_RACE === 'number') ? C.REPAIR.MIN_HP_RATIO_TO_RACE : 0.20;
    var sevR = (C.REPAIR && typeof C.REPAIR.SEVERE_HP_RATIO === 'number') ? C.REPAIR.SEVERE_HP_RATIO : 0.20;
    return {
      car: car,
      curHp: curHp,
      maxHp: maxHp,
      ratio: ratio,
      pct: pct,
      needsRepair: ratio < minR,
      isSevere: ratio < sevR,
      cost: window.SDK.getRepairCost(car)
    };
  }

  function openRepairModal(carCfg, hpRatio, onAfterRepair) {
    var st = getCarRepairState(carCfg);
    var car = st.car || getSelectedCarConfig();
    pendingRepairCar = car;
    pendingRepairOnDone = (typeof onAfterRepair === 'function') ? onAfterRepair : null;

    var ov = document.getElementById('repairModalOverlay');
    if (!ov) {
      openGarageForRepair(car);
      return;
    }
    var isRu = !window.LANG || window.LANG.current === 'ru';
    var pct = st.pct;
    var cost = st.cost;
    var carName = isRu ? car.nameRu : car.nameEn;
    var canPayRepair = (window.SDK && window.SDK.saveData && (Number(window.SDK.saveData.money) || 0) >= cost);

    var tEl = document.getElementById('repairModalTitle');
    var dEl = document.getElementById('repairModalDesc');
    var bNow = document.getElementById('btnRepairModalNow');
    var bGar = document.getElementById('btnRepairModalGarage');
    var bCls = document.getElementById('btnRepairModalClose');

    if (tEl) tEl.textContent = isRu ? 'КРИТИЧЕСКИЙ ИЗНОС' : 'CRITICAL DAMAGE';
    if (dEl) {
      if (canPayRepair) {
        dEl.textContent = isRu
          ? (carName + ' сильно разбита (' + pct + '% HP — ниже 20%). Почини её в гараже (-' + cost + '$) или выбери другое авто.')
          : (carName + ' is critically damaged (' + pct + '% HP — below 20%). Repair it in the garage (-' + cost + '$) or select another car.');
      } else {
        dEl.textContent = isRu
          ? (carName + ' сильно разбита (' + pct + '% HP — ниже 20%). Подлатай её в гараже бесплатно (50% HP) или восстанови 100% за рекламу.')
          : (carName + ' is critically damaged (' + pct + '% HP — below 20%). Patch it for free (50% HP) in the garage or restore 100% via Ad.');
      }
    }
    if (bNow) bNow.classList.add('hidden');
    if (bGar) bGar.textContent = isRu ? 'В ГАРАЖ • РЕМОНТ' : 'GARAGE • REPAIR';
    if (bCls) bCls.textContent = isRu ? 'НАЗАД' : 'BACK';

    ov.classList.remove('hidden');
  }

  function performQuickModalRepair() {
    if (window.SDK && (window.SDK.isAdShowing || window.SDK._adTransitionLock)) return;
    var st = getCarRepairState(pendingRepairCar || getSelectedCarConfig());
    var car = st.car;
    if (!car || !window.SDK) return;
    var finishQuickRepair = function () {
      window.SDK.setCarHp(car.id, st.maxHp);
      window.SDK.saveAll();
      updateAllStatsUI();
      var ov = document.getElementById('repairModalOverlay');
      if (ov) ov.classList.add('hidden');
      if (typeof syncResultRepairButton === 'function') syncResultRepairButton();
      var carOv = document.getElementById('careerOverlay');
      if (carOv && !carOv.classList.contains('hidden')) renderCareerUI();
      var shOv = document.getElementById('shopOverlay');
      if (shOv && !shOv.classList.contains('hidden')) renderShopUI();
      var cb = pendingRepairOnDone;
      pendingRepairOnDone = null;
      if (typeof cb === 'function') cb();
    };
    if (!st.needsRepair) {
      finishQuickRepair();
      return;
    }
    var money = Number(window.SDK.saveData.money) || 0;
    if (money >= st.cost) {
      playCashSound();
      window.SDK.saveData.money = Math.max(0, Math.round(money - st.cost));
      finishQuickRepair();
    } else {
      // п. 4.5.2: бесплатный аварийный ремонт до 50% HP без обязательной рекламы
      playUiClick();
      window.SDK.setCarHp(car.id, Math.max(st.curHp, Math.round(st.maxHp * 0.5)));
      window.SDK.saveAll();
      updateAllStatsUI();
      var ovQ = document.getElementById('repairModalOverlay');
      if (ovQ) ovQ.classList.add('hidden');
      var cbQ = pendingRepairOnDone;
      pendingRepairOnDone = null;
      if (typeof cbQ === 'function') cbQ();
    }
  }

  var btnRepNowInit = document.getElementById('btnRepairModalNow');
  if (btnRepNowInit && !btnRepNowInit._v194Bound) {
    btnRepNowInit._v194Bound = true;
    btnRepNowInit.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      performQuickModalRepair();
    });
  }

  var pendingCareerModeTrack = null;
  var pendingCareerModeCar = null;

  function syncCareerModeModalCards() {
    var cStd = document.getElementById('modeCardStd');
    var cHc = document.getElementById('modeCardHc');
    var cDeadly = document.getElementById('modeCardDeadly');
    if (cStd) cStd.classList.toggle('active-std', careerMode === 'standard');
    if (cHc) cHc.classList.toggle('active-hc', careerMode === 'hardcore');
    if (cDeadly) cDeadly.classList.toggle('active-deadly', careerMode === 'deadly');
  }

  function openCareerModeModal(tr, carCfg) {
    var ov = document.getElementById('careerModeModalOverlay');
    if (!ov) {
      careerMode = 'standard';
      careerHardcore = false;
      selectedTrackIndex = tr.index;
      var _skFb = (window.SDK && window.SDK.getCarSkin) ? window.SDK.getCarSkin(carCfg.id) : 'stock';
      ensureRaceAssetsReady(carCfg, _skFb, tr.biome ? tr.biome.id : 'forest', function () { startRace(); });
      return;
    }

    pendingCareerModeTrack = tr;
    pendingCareerModeCar = carCfg;
    careerMode = 'standard';
    careerHardcore = false;

    var isRu = !window.LANG || window.LANG.current === 'ru';
    var tDiff = (window.SDK && window.SDK.getTrackDiff) ? window.SDK.getTrackDiff(tr.index) : 1;
    var baseMult = Number(((tr.rewardMult || 1) * (1 + (tDiff - 1) * 0.18)).toFixed(2));
    var stdPrize = Math.round(C.ECONOMY.PLACE_MONEY[0] * baseMult);
    var hcPrize = Math.round(C.ECONOMY.PLACE_MONEY[0] * baseMult * 1.35);
    var deadlyPrize = Math.round(C.ECONOMY.PLACE_MONEY[0] * baseMult * 1.50);

    var rawTitle = isRu ? tr.nameRu : tr.nameEn;
    var cleanTitle = rawTitle.replace(/\s*[—–-]\s*(Трасса|Track)\s*/i, ' ');

    var badgeEl = document.getElementById('modeModalTrackBadge');
    var titleEl = document.getElementById('modeModalTitle');
    var stdTitleEl = document.getElementById('modeCardStdTitle');
    var stdPrizeEl = document.getElementById('modeCardStdPrize');
    var stdDescEl = document.getElementById('modeCardStdDesc');
    var hcTitleEl = document.getElementById('modeCardHcTitle');
    var hcPrizeEl = document.getElementById('modeCardHcPrize');
    var hcDescEl = document.getElementById('modeCardHcDesc');
    var dTitleEl = document.getElementById('modeCardDeadlyTitle');
    var dPrizeEl = document.getElementById('modeCardDeadlyPrize');
    var dDescEl = document.getElementById('modeCardDeadlyDesc');
    var btnStartEl = document.getElementById('btnModeModalStart');
    var btnBackEl = document.getElementById('btnModeModalBack');

    if (badgeEl) badgeEl.textContent = cleanTitle + ' • x' + tDiff;
    if (titleEl) titleEl.textContent = isRu ? 'ВЫБОР РЕЖИМА' : 'SELECT MODE';
    if (stdTitleEl) stdTitleEl.textContent = isRu ? 'СТАНДАРТ' : 'STANDARD';
    if (stdPrizeEl) stdPrizeEl.textContent = (isRu ? '1-е: +' : '1st: +') + stdPrize + '$';
    if (stdDescEl) {
      stdDescEl.textContent = isRu
        ? 'Обычный заезд • 3 соперника • За участие (4+): +50$'
        : 'Normal race • 3 rivals • Participation (4th+): +50$';
    }
    if (hcTitleEl) hcTitleEl.textContent = isRu ? 'ХАРДКОР' : 'HARDCORE';
    if (hcPrizeEl) hcPrizeEl.textContent = (isRu ? '1-е: +' : '1st: +') + hcPrize + '$';
    if (hcDescEl) {
      hcDescEl.textContent = isRu
        ? '+3 соперника • +1 блокпост • +35% $ за Топ-3 (4+: 0$)'
        : '+3 rivals • +1 roadblock • +35% $ for Top-3 (4th+: 0$)';
    }
    if (dTitleEl) dTitleEl.textContent = isRu ? 'СМЕРТЕЛЬНЫЙ' : 'DEADLY';
    if (dPrizeEl) dPrizeEl.textContent = (isRu ? '1-е: +' : '1st: +') + deadlyPrize + '$';
    if (dDescEl) {
      dDescEl.textContent = isRu
        ? 'Авто через класс выше • Частый Нитро • +2 поста • +50% $ (4+: 0$)'
        : 'Cars +2 tiers higher • Frequent Nitro • +2 posts • +50% $ (4th+: 0$)';
    }
    if (btnStartEl) btnStartEl.textContent = isRu ? 'ПОЕХАЛИ!' : 'RACE!';
    if (btnBackEl) btnBackEl.textContent = isRu ? 'НАЗАД' : 'BACK';

    syncCareerModeModalCards();
    ov.classList.remove('hidden');
  }

  (function bindCareerModeModal() {
    var ov = document.getElementById('careerModeModalOverlay');
    var cStd = document.getElementById('modeCardStd');
    var cHc = document.getElementById('modeCardHc');
    var cDeadly = document.getElementById('modeCardDeadly');
    var bHelp = document.getElementById('btnModeModalHcHelp');
    var bDeadlyHelp = document.getElementById('btnModeModalDeadlyHelp');
    var bStart = document.getElementById('btnModeModalStart');
    var bBack = document.getElementById('btnModeModalBack');

    if (cStd) {
      cStd.addEventListener('click', function () {
        if (careerMode === 'standard') return;
        playUiClick();
        careerMode = 'standard';
        careerHardcore = false;
        syncCareerModeModalCards();
      });
    }
    if (cHc) {
      cHc.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('#btnModeModalHcHelp')) return;
        if (careerMode === 'hardcore') return;
        playUiClick();
        careerMode = 'hardcore';
        careerHardcore = true;
        syncCareerModeModalCards();
      });
    }
    if (cDeadly) {
      cDeadly.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('#btnModeModalDeadlyHelp')) return;
        if (careerMode === 'deadly') return;
        playUiClick();
        careerMode = 'deadly';
        careerHardcore = true;
        syncCareerModeModalCards();
      });
    }
    if (bHelp) {
      bHelp.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        playUiClick();
        var isRuH = !window.LANG || window.LANG.current === 'ru';
        openInfoModal(
          isRuH ? 'РЕЖИМ ХАРДКОР' : 'HARDCORE MODE',
          isRuH
            ? [
                { label: 'Соперники на трассе', val: '+3 авто', cls: 'val-red' },
                { label: 'Блокпосты полиции', val: '+1 пост', cls: 'val-blue' },
                { label: 'Награда за Топ-3', val: '+35% $', cls: '' },
                { label: '4-е место и ниже', val: '0$ за место', cls: 'val-red' }
              ]
            : [
                { label: 'Rivals on track', val: '+3 cars', cls: 'val-red' },
                { label: 'Police roadblocks', val: '+1 post', cls: 'val-blue' },
                { label: 'Top-3 cash reward', val: '+35% $', cls: '' },
                { label: '4th place & lower', val: '0$ place prize', cls: 'val-red' }
              ]
        );
      });
    }
    if (bDeadlyHelp) {
      bDeadlyHelp.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        playUiClick();
        var isRuD = !window.LANG || window.LANG.current === 'ru';
        openInfoModal(
          isRuD ? 'РЕЖИМ СМЕРТЕЛЬНЫЙ' : 'DEADLY MODE',
          isRuD
            ? [
                { label: 'Класс соперников', val: '+2 класса выше', cls: 'val-red' },
                { label: 'ИИ и Нитро', val: 'Макс. агрессия', cls: 'val-red' },
                { label: 'Блокпосты полиции', val: '+2 поста + Пикап', cls: 'val-blue' },
                { label: 'Награда за Топ-3', val: '+50% $ / +25% реп.', cls: '' },
                { label: '4-е место и ниже', val: '0$ за место', cls: 'val-red' }
              ]
            : [
                { label: 'Rival car class', val: '+2 tiers higher', cls: 'val-red' },
                { label: 'AI & Nitro', val: 'Max aggression', cls: 'val-red' },
                { label: 'Police roadblocks', val: '+2 posts + Pickup', cls: 'val-blue' },
                { label: 'Top-3 reward', val: '+50% $ / +25% REP', cls: '' },
                { label: '4th place & lower', val: '0$ place prize', cls: 'val-red' }
              ]
        );
      });
    }
    if (bStart) {
      bStart.addEventListener('click', function () {
        playUiClick();
        if (ov) ov.classList.add('hidden');
        var tr = pendingCareerModeTrack;
        var carCfg = pendingCareerModeCar || getSelectedCarConfig();
        if (!tr) return;
        /* MODE_START_REPAIR_CHECK_V194 */
        var _mRep = getCarRepairState(carCfg);
        if (_mRep.needsRepair) {
          openRepairModal(_mRep.car, _mRep.ratio);
          return;
        }
        selectedTrackIndex = tr.index;
        var _skC = (window.SDK && window.SDK.getCarSkin) ? window.SDK.getCarSkin(carCfg.id) : 'stock';
        ensureRaceAssetsReady(carCfg, _skC, tr.biome ? tr.biome.id : 'forest', function () { startRace(); });
      });
    }
    if (bBack) {
      bBack.addEventListener('click', function () {
        playUiClick();
        if (ov) ov.classList.add('hidden');
      });
    }
    if (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) {
          playUiClick();
          ov.classList.add('hidden');
        }
      });
    }
  })();

  function renderCareerUI() {
    var tabsEl = document.getElementById('biomeTabs');
    tabsEl.innerHTML = '';
    var isRu = window.LANG.current === 'ru';

    window.TRACKS.biomes.forEach(function (b, bIdx) {
      var tab = document.createElement('button');
      tab.className = 'biome-tab' + (bIdx === selectedBiomeIndex ? ' active' : '');
      tab.textContent = isRu ? b.nameRu : b.nameEn;
      tab.addEventListener('click', function () {
        playUiClick();
        selectedBiomeIndex = bIdx;
        renderCareerUI();
      });
      tabsEl.appendChild(tab);
    });

    /* careerModeToggle перенесён в модальное окно при нажатии СТАРТ */

    var listEl = document.getElementById('tracksList');
    listEl.innerHTML = '';
    var rep = window.SDK.saveData.rep;

    // Проверяем состояние выбранной машины перед выездом
    var curCar = getSelectedCarConfig();
    var maxHp = window.SDK.getCarMaxHp(curCar);
    var curHp = window.SDK.getCarHp(curCar);
    var hpRatio = maxHp > 0 ? (curHp / maxHp) : 1;
    var minRatio = (C.REPAIR && C.REPAIR.MIN_HP_RATIO_TO_RACE) ? C.REPAIR.MIN_HP_RATIO_TO_RACE : 0.20;
    var needsRepair = hpRatio < minRatio;

    var startIdx = selectedBiomeIndex * 4;
    for (var i = startIdx; i < startIdx + 4; i++) {
      (function (tr) {
        var unlocked = rep >= tr.reqRep;
        var card = document.createElement('div');
        card.className = 'card-item' + (unlocked ? '' : ' locked');

        var info = document.createElement('div');
        info.className = 'card-info';
        var tDiff = (window.SDK && window.SDK.getTrackDiff) ? window.SDK.getTrackDiff(tr.index) : 1;
        var dRewardMult = Number(((tr.rewardMult || 1) * (1 + (tDiff - 1) * 0.18)).toFixed(2));
        var dDistKm = (Number(tr.distKm || 1.8) * (1 + Math.min(1.6, (tDiff - 1) * 0.22))).toFixed(1);
        var firstPrize = Math.round(C.ECONOMY.PLACE_MONEY[0] * dRewardMult);
        var distLabel = dDistKm + (isRu ? ' км' : ' km');
        var prizeLabel = (isRu ? '1-е: +' : '1st: +') + firstPrize + '$';
        var rawTitle = isRu ? tr.nameRu : tr.nameEn;
        var cleanTitle = rawTitle.replace(/\s*[—–-]\s*(Трасса|Track)\s*/i, ' ');
        var diffCls = (tDiff > 1) ? 'track-diff-badge diff-high' : 'track-diff-badge diff-x1';
        var diffBadge = '<span class="' + diffCls + '">x' + tDiff + '</span>';
        /* CAREER_LOCKED_TRACK_WARN_V197 */
        var repUnitShort = isRu ? ' реп.' : ' REP';
        var subLine = unlocked
          ? '<span class="track-meta-dist">' + distLabel + '</span> <span class="track-meta-dot">•</span> <span class="track-meta-prize">' + prizeLabel + '</span>'
          : window.LANG.t('needRep') + tr.reqRep + repUnitShort + ' <span class="track-meta-dot">•</span> <span class="track-meta-dist">' + distLabel + '</span>';
        info.innerHTML =
          '<div class="card-title career-track-title"><span>' + cleanTitle + '</span>' + diffBadge + '</div>' +
          '<div class="card-sub">' + subLine + '</div>';

        var btn = document.createElement('button');
        if (!unlocked) {
          btn.className = 'btn btn-sm btn-disabled career-lock-btn';
          btn.textContent = '🔒 ' + tr.reqRep;
          var showLockedTrackNotice = function (ev) {
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            playUiDenied();
            if (btn && btn.classList) {
              btn.classList.remove('shop-shake');
              void btn.offsetWidth;
              btn.classList.add('shop-shake');
              setTimeout(function () {
                if (btn && btn.classList) btn.classList.remove('shop-shake');
              }, 360);
            }
            var crEl = document.getElementById('careerRep');
            var crWrap = crEl ? crEl.parentNode : null;
            if (crWrap && crWrap.classList) {
              crWrap.classList.remove('money-flash-warn');
              void crWrap.offsetWidth;
              crWrap.classList.add('money-flash-warn');
              setTimeout(function () {
                if (crWrap && crWrap.classList) crWrap.classList.remove('money-flash-warn');
              }, 480);
            }
            var curRepNow = Math.max(0, Math.floor(Number(window.SDK.saveData.rep) || 0));
            var lackRep = Math.max(1, tr.reqRep - curRepNow);
            openInfoModal(
              isRu ? 'ТРАССА ЗАКРЫТА' : 'TRACK LOCKED',
              isRu
                ? [
                    { label: 'Недостаточно репутации', val: 'Не хватает +' + lackRep, cls: 'val-red' },
                    { label: 'Трасса', val: cleanTitle, cls: 'val-blue' },
                    { label: 'Нужно репутации', val: tr.reqRep + ' реп.', cls: '' },
                    { label: 'Твоя репутация', val: curRepNow + ' реп.', cls: 'val-blue' },
                    { label: 'Как заработать', val: 'Топ-3 и нокауты', cls: '' }
                  ]
                : [
                    { label: 'Not enough reputation', val: 'Need +' + lackRep + ' more', cls: 'val-red' },
                    { label: 'Track', val: cleanTitle, cls: 'val-blue' },
                    { label: 'Required REP', val: tr.reqRep + ' REP', cls: '' },
                    { label: 'Your REP', val: curRepNow + ' REP', cls: 'val-blue' },
                    { label: 'How to earn', val: 'Top-3 & KOs', cls: '' }
                  ]
            );
          };
          btn.addEventListener('click', showLockedTrackNotice);
          card.addEventListener('click', showLockedTrackNotice);
        } else {
          btn.className = 'btn btn-sm btn-ok';
          btn.textContent = window.LANG.t('go');
          btn.addEventListener('click', function () {
            playUiClick();
            if (needsRepair) {
              openRepairModal(curCar, hpRatio);
            } else {
              openCareerModeModal(tr, curCar);
            }
          });
        }

        card.appendChild(info);
        card.appendChild(btn);
        listEl.appendChild(card);
      })(window.TRACKS.list[i]);
    }
  }

  function renderShopUI() {
    var data = window.SDK.saveData;
    var isRu = window.LANG.current === 'ru';
    var car = C.CARS[shopCarIndex] || C.CARS[0];
    var owned = data.ownedCars.indexOf(car.id) !== -1;
    var selected = data.selectedCar === car.id;
    var carUpg = window.SDK.getCarUpgrades(car.id);

    var effSpeed = car.maxSpeed + (owned ? (carUpg.speed || 0) * C.UPGRADES.speed.bonusPerLvl : 0);
    var effMaxHp = car.maxHp + (owned ? (carUpg.hp || 0) * C.UPGRADES.hp.bonusPerLvl : 0);
    var effNitro = C.PLAYER.NITRO_BONUS + (owned ? (carUpg.nitro || 0) * C.UPGRADES.nitro.bonusPerLvl : 0);
    var curHp = owned ? window.SDK.getCarHp(car) : effMaxHp;
    var hpPct = effMaxHp > 0 ? (curHp <= 0 ? 0 : Math.max(1, Math.min(100, Math.round((curHp / effMaxHp) * 100)))) : 100;
    var minRatio = (C.REPAIR && C.REPAIR.MIN_HP_RATIO_TO_RACE) ? C.REPAIR.MIN_HP_RATIO_TO_RACE : 0.20;

    document.getElementById('carTierBadge').textContent = (shopCarIndex + 1) + ' / ' + C.CARS.length;
    document.getElementById('carNameTitle').textContent = isRu ? car.nameRu : car.nameEn;
    document.getElementById('carNameTitle').style.color = car.color;

    var perkEl = document.getElementById('carPerkText');
    if (owned && curHp < effMaxHp * minRatio) {
      perkEl.textContent = isRu ? '⚠️ Требуется ремонт перед гонкой!' : '⚠️ Repair required before racing!';
      perkEl.style.color = '#ff6b6b';
    } else if (car.smashObstacles) {
      perkEl.textContent = window.LANG.t('monsterPerk');
      perkEl.style.color = '';
    } else {
      perkEl.innerHTML = '&nbsp;';
      perkEl.style.color = '';
    }

    var activeSkin = (window.SDK && window.SDK.getCarSkin) ? window.SDK.getCarSkin(car.id) : 'stock';
    if (activeSkin !== 'stock' && (!owned || (window.SDK.isSkinOwned && !window.SDK.isSkinOwned(car.id, activeSkin)))) activeSkin = 'stock';
    var previewSpriteKey = (activeSkin !== 'stock') ? (car.id + '_' + activeSkin) : car.sprite;

    if (activeSkin !== 'stock') {
      getLazyCarSprite(previewSpriteKey, function () {
        var shopOvNow = document.getElementById('shopOverlay');
        if (shopOvNow && !shopOvNow.classList.contains('hidden')) renderShopUI();
      });
    }

    var pCanvas = document.getElementById('carPreviewCanvas');
    var pCtx = pCanvas.getContext('2d');
    var prevScale = (car.bodyType === 'monster') ? 1.16 : (car.bodyType === 'buggy' ? 1.34 : 1.48);
    var isWreckPrev = (owned && curHp <= 0);
    var hpRatioPrev = hpPct / 100;

    function drawGarageCarFrame() {
      pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      pCtx.save();
      pCtx.translate(pCanvas.width / 2, pCanvas.height / 2);
      pCtx.scale(prevScale, prevScale);
      renderCarModel(pCtx, car.bodyType, previewSpriteKey, car.color, hpRatioPrev, isWreckPrev, false);
      pCtx.restore();
    }

    drawGarageCarFrame();
    if (window._shopSpriteWaitTimer) {
      clearInterval(window._shopSpriteWaitTimer);
      window._shopSpriteWaitTimer = 0;
    }
    var _hasMainCarSprite = !!(window.ASSETS && window.ASSETS.get(car.sprite));
    if (!_hasMainCarSprite) {
      var _watchCarId = car.id;
      var _watchStart = performance.now();
      window._shopSpriteWaitTimer = setInterval(function () {
        var ovCh = document.getElementById('shopOverlay');
        if (!ovCh || ovCh.classList.contains('hidden') || (C.CARS[shopCarIndex] && C.CARS[shopCarIndex].id !== _watchCarId) || (performance.now() - _watchStart > 4000)) {
          clearInterval(window._shopSpriteWaitTimer);
          window._shopSpriteWaitTimer = 0;
          return;
        }
        drawGarageCarFrame();
        if (window.ASSETS && window.ASSETS.get(car.sprite)) {
          clearInterval(window._shopSpriteWaitTimer);
          window._shopSpriteWaitTimer = 0;
          renderShopUI();
        }
      }, 80);
    }

    // Лёгкий анимированный дым в гараже при HP < 50% (автостоп при выходе или ремонте — 0% влияния на гонку)
    if (window._garageSmokeRaf) {
      cancelAnimationFrame(window._garageSmokeRaf);
      window._garageSmokeRaf = 0;
    }
    if (owned && hpRatioPrev < 0.50) {
      var gSmoke = [];
      var gSpawnCd = 0;
      var gLastTs = performance.now();
      var hoodOffsetX = (car.bodyType === 'monster') ? 46 : 40;
      var tickGarageSmoke = function (ts) {
        var shopOvCheck = document.getElementById('shopOverlay');
        if (!shopOvCheck || shopOvCheck.classList.contains('hidden')) {
          window._garageSmokeRaf = 0;
          return;
        }
        var gdt = Math.min(0.05, (ts - gLastTs) / 1000);
        gLastTs = ts;
        gSpawnCd -= gdt;
        if (gSpawnCd <= 0 && gSmoke.length < 9) {
          gSpawnCd = (hpRatioPrev < 0.25) ? 0.14 : 0.22;
          gSmoke.push({
            x: pCanvas.width / 2 + hoodOffsetX + (Math.random() - 0.5) * 10,
            y: pCanvas.height / 2 + (Math.random() - 0.5) * 8,
            vx: 6 + Math.random() * 14,
            vy: -(16 + Math.random() * 14),
            size: 10 + Math.random() * 5,
            life: 0.9 + Math.random() * 0.4,
            maxLife: 1.3
          });
        }
        drawGarageCarFrame();
        for (var gi = gSmoke.length - 1; gi >= 0; gi--) {
          var gp = gSmoke[gi];
          gp.x += gp.vx * gdt;
          gp.y += gp.vy * gdt;
          gp.size += 18 * gdt;
          gp.life -= gdt;
          if (gp.life <= 0) {
            gSmoke.splice(gi, 1);
            continue;
          }
          pCtx.save();
          pCtx.globalAlpha = Math.max(0, (gp.life / gp.maxLife) * 0.72);
          pCtx.drawImage(smokeTexDark, gp.x - gp.size, gp.y - gp.size, gp.size * 2, gp.size * 2);
          pCtx.restore();
        }
        window._garageSmokeRaf = requestAnimationFrame(tickGarageSmoke);
      };
      window._garageSmokeRaf = requestAnimationFrame(tickGarageSmoke);
    }

    var tabOvBtn = document.getElementById('btnShopTabOverview');
    var tabTnBtn = document.getElementById('btnShopTabTuning');
    var paneOv = document.getElementById('shopTabOverview');
    var paneTn = document.getElementById('shopTabTuning');
    var repDot = document.getElementById('shopRepairDot');
    if (tabOvBtn) {
      tabOvBtn.textContent = isRu ? 'ОБЗОР' : 'OVERVIEW';
      tabOvBtn.classList.toggle('active', shopActiveTab === 'overview');
    }
    if (tabTnBtn) {
      var needsRepDot = (owned && curHp < effMaxHp * minRatio);
      var canAffordUpgDot = false;
      if (owned && !needsRepDot && C && C.UPGRADES) {
        var _uKeys = ['speed', 'hp', 'nitro'];
        var _uMax = C.UPGRADES.MAX_LEVEL || 5;
        var _uMult = 1 + ((car.price || 0) / 14000);
        for (var _ui = 0; _ui < _uKeys.length; _ui++) {
          var _uk = _uKeys[_ui];
          var _uCfg = C.UPGRADES[_uk];
          var _uLvl = (carUpg && carUpg[_uk]) ? carUpg[_uk] : 0;
          if (_uCfg && _uLvl < _uMax) {
            var _uPrice = Math.round(((_uCfg.basePrice + _uLvl * _uCfg.stepPrice) * _uMult) / 10) * 10;
            if ((data.money || 0) >= _uPrice) { canAffordUpgDot = true; break; }
          }
        }
      }
      var dotHtml = '<span id="shopRepairDot" class="shop-tab-dot' + (needsRepDot ? '' : ' hidden') + '">!</span>' +
        '<span id="shopUpgDot" class="shop-tab-dot shop-upg-dot' + (canAffordUpgDot ? '' : ' hidden') + '">+</span>';
      tabTnBtn.innerHTML = (isRu ? '\u0422\u042e\u041d\u0418\u041d\u0413 ' : 'TUNING ') + dotHtml;
      tabTnBtn.classList.toggle('active', shopActiveTab === 'tuning');
    }
    if (paneOv) paneOv.classList.toggle('hidden', shopActiveTab !== 'overview');
    if (paneTn) paneTn.classList.toggle('hidden', shopActiveTab !== 'tuning');
    var lblSkins = document.getElementById('lblSkinsTitle');
    if (lblSkins) lblSkins.textContent = isRu ? 'ВИНИЛЫ (ОКРАСКА)' : 'VINYLS (PAINT)';

    var skinsRow = document.getElementById('carSkinsRow');
    if (skinsRow) {
      skinsRow.innerHTML = '';
      CAR_SKINS_DEF.forEach(function (sk) {
        var isOwnedSk = window.SDK.isSkinOwned(car.id, sk.id);
        var isCurSk = (activeSkin === sk.id);
        var skPrice = getSkinPrice(car, sk);

        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'skin-chip' + (isCurSk ? ' active' : '') + (!owned && sk.id !== 'stock' ? ' locked-car' : '');
        var label = isRu ? sk.ru : sk.en;
        var subHtml = isCurSk
          ? ('<span class="skin-owned-tag">' + (isRu ? 'Выбрано' : 'Active') + '</span>')
          : (isOwnedSk
              ? ('<span class="skin-owned-tag">' + (isRu ? 'Открыто' : 'Owned') + '</span>')
              : ('<span class="skin-price">' + skPrice + '$</span>'));

        chip.innerHTML =
          '<span class="skin-chip-top"><span class="skin-dot" style="background:' + sk.dot + '"></span>' + label + '</span>' +
          subHtml;

        chip.addEventListener('click', function () {
          if (!owned && sk.id !== 'stock') {
            showShopDenied(isRu ? 'Сначала купи эту машину!' : 'Buy this car first!', chip, false);
            return;
          }
          if (isOwnedSk) {
            playUiClick();
            window.SDK.setCarSkin(car.id, sk.id);
            window.SDK.saveAll();
            renderShopUI();
          } else if (data.money >= skPrice) {
            playUiClick();
            openSkinConfirmModal(car, sk, skPrice);
          } else {
            var lackSk = Math.max(1, Math.round(skPrice - data.money));
            showShopDenied(isRu ? ('Не хватает ' + lackSk + '$!') : ('Need ' + lackSk + '$ more!'), chip, true);
          }
        });
        skinsRow.appendChild(chip);
      });
    }

    document.getElementById('statBarSpeed').style.width = Math.min(100, (effSpeed / 760) * 100) + '%';
    document.getElementById('statValSpeed').textContent = effSpeed;
    document.getElementById('statBarHp').style.width = Math.min(100, (effMaxHp / 460) * 100) + '%';
    document.getElementById('statValHp').textContent = effMaxHp;
    document.getElementById('statBarRam').style.width = Math.min(100, (car.ramMult / 2.5) * 100) + '%';
    document.getElementById('statValRam').textContent = 'x' + car.ramMult;

    var nitroBarEl = document.getElementById('statBarNitro');
    var nitroValEl = document.getElementById('statValNitro');
    if (nitroBarEl && nitroValEl) {
      nitroBarEl.style.width = Math.min(100, (effNitro / 320) * 100) + '%';
      nitroValEl.textContent = '+' + effNitro;
    }

    var btnAct = document.getElementById('btnCarAction');
    btnAct.onclick = null;
    if (selected) {
      btnAct.className = 'btn btn-disabled';
      btnAct.style.width = '100%';
      btnAct.textContent = window.LANG.t('selected');
    } else if (owned) {
      btnAct.className = 'btn btn-primary';
      btnAct.style.width = '100%';
      btnAct.textContent = window.LANG.t('select');
      btnAct.onclick = function () {
        playUiClick();
        data.selectedCar = car.id;
        window.SDK.saveAll();
        renderShopUI();
      };
    } else {
      var canBuy = data.money >= car.price;
      btnAct.className = 'btn ' + (canBuy ? 'btn-buy' : 'btn-disabled');
      btnAct.style.width = '100%';
      btnAct.textContent = window.LANG.t('buy') + car.price + '$';
      if (canBuy) {
        btnAct.onclick = function () {
          if (data.money < car.price || data.ownedCars.indexOf(car.id) !== -1) return;
          playCashSound();
          data.money = Math.max(0, Math.round(data.money - car.price));
          data.ownedCars.push(car.id);
          data.selectedCar = car.id;
          /* CLOUD_ACH_CAR_BUY_V199 */
          window.SDK.setCarHp(car.id, window.SDK.getCarMaxHp(car));
          if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.check();
          window.SDK.saveAll();
          updateAllStatsUI();
          renderShopUI();
          showNikaCarCongrats(car);
        };
      } else {
        btnAct.classList.add('btn-need-cash');
        btnAct.onclick = function () {
          var lackCar = Math.max(1, Math.round(car.price - data.money));
          showShopDenied(isRu ? ('Не хватает ' + lackCar + '$!') : ('Need ' + lackCar + '$ more!'), btnAct, true);
        };
      }
    }

    var upgEl = document.getElementById('upgradesList');
    upgEl.innerHTML = '';

    // Карточка ремонта ВСЕГДА отображается в списке (панель никогда не сужается и не прыгает)
    var isDamaged = owned && curHp < effMaxHp;
    var isCrit = owned && curHp < effMaxHp * minRatio;
    var repCard = document.createElement('div');
    repCard.className = 'card-item repair-card' + (!owned ? ' locked' : (isCrit ? ' critical' : (isDamaged ? ' damaged' : ' healthy')));

    var barCol = hpPct >= 90 ? '#2ecc71' : (hpPct >= 50 ? '#f1c40f' : '#e74c3c');
    var repInfo = document.createElement('div');
    repInfo.className = 'card-info';
    repInfo.innerHTML =
      '<div class="card-title">' + (isRu ? 'Ремонт кузова' : 'Car Repair') + ' (' + hpPct + '% HP)</div>' +
      '<div class="repair-bar-wrap"><div class="repair-bar-fill" style="width:' + hpPct + '%;background:' + barCol + ';"></div></div>';

    var repBtn = document.createElement('button');
    if (!owned) {
      repBtn.className = 'btn btn-sm btn-disabled btn-need-cash';
      repBtn.textContent = isRu ? 'Купи авто' : 'Locked';
      repBtn.addEventListener('click', function () {
        showShopDenied(isRu ? 'Сначала купи эту машину!' : 'Buy this car first!', repBtn, false);
      });
    } else if (!isDamaged) {
      repBtn.className = 'btn btn-sm btn-disabled';
      repBtn.textContent = isRu ? 'Целая ✓' : '100% ✓';
    } else {
      var repairCost = window.SDK.getRepairCost(car);
      var _canAdRep = !window.SDK.isRewardedAvailable || window.SDK.isRewardedAvailable();
      if (data.money >= repairCost && _canAdRep) {
        var repDualWrap = document.createElement('div');
        repDualWrap.className = 'ya-rep-dual';

        repBtn.className = 'btn btn-sm btn-ok';
        repBtn.textContent = (isRu ? 'Починить ' : 'Repair ') + repairCost + '$';
        repBtn.addEventListener('click', function () {
          if (repairCost <= 0 || data.money < repairCost) return;
          playCashSound();
          data.money = Math.max(0, Math.round(data.money - repairCost));
          window.SDK.setCarHp(car.id, effMaxHp);
          window.SDK.saveAll();
          updateAllStatsUI();
          renderShopUI();
        });
        repDualWrap.appendChild(repBtn);

        var adRepBtn = document.createElement('button');
        adRepBtn.type = 'button';
        adRepBtn.className = 'btn btn-sm btn-ad';
        adRepBtn.textContent = isRu ? '▶ 100% (рекл.)' : '▶ 100% (Ad)';
        adRepBtn.addEventListener('click', function () {
          if (window.SDK && window.SDK.isAdShowing) return;
          playUiClick();
          window.SDK.showRewarded(function () {
            window.SDK.setCarHp(car.id, effMaxHp);
            window.SDK.saveAll();
            updateAllStatsUI();
            renderShopUI();
          });
        });
        repDualWrap.appendChild(adRepBtn);
        repBtn = repDualWrap;
      } else if (data.money >= repairCost) {
        repBtn.className = 'btn btn-sm btn-ok';
        repBtn.textContent = (isRu ? 'Починить ' : 'Repair ') + repairCost + '$';
        repBtn.addEventListener('click', function () {
          if (repairCost <= 0 || data.money < repairCost) return;
          playCashSound();
          data.money = Math.max(0, Math.round(data.money - repairCost));
          window.SDK.setCarHp(car.id, effMaxHp);
          window.SDK.saveAll();
          updateAllStatsUI();
          renderShopUI();
        });
      } else if (_canAdRep) {
        /* YANDEX_RULE_452_REPAIR_V208: RV даёт бонусные 100% HP, но продолжить игру можно бесплатно (50% HP) */
        var repBtnWrap = document.createElement('div');
        repBtnWrap.className = 'ya-rep-dual';

        repBtn.className = 'btn btn-sm btn-ad';
        repBtn.textContent = isRu ? '▶ 100% (рекл.)' : '▶ 100% (Ad)';
        repBtn.addEventListener('click', function () {
          if (window.SDK && window.SDK.isAdShowing) return;
          playUiClick();
          window.SDK.showRewarded(function () {
            window.SDK.setCarHp(car.id, effMaxHp);
            window.SDK.saveAll();
            updateAllStatsUI();
            renderShopUI();
          });
        });
        repBtnWrap.appendChild(repBtn);

        if (curHp < Math.round(effMaxHp * 0.5)) {
          var freePatchBtn = document.createElement('button');
          freePatchBtn.type = 'button';
          freePatchBtn.className = 'btn btn-sm btn-ok ya-free-patch-btn';
          freePatchBtn.textContent = isRu ? '50% (0$)' : '50% (Free)';
          freePatchBtn.addEventListener('click', function () {
            playUiClick();
            window.SDK.setCarHp(car.id, Math.max(curHp, Math.round(effMaxHp * 0.5)));
            window.SDK.saveAll();
            updateAllStatsUI();
            renderShopUI();
          });
          repBtnWrap.appendChild(freePatchBtn);
        }
        repBtn = repBtnWrap;
      } else {
        repBtn.className = 'btn btn-sm btn-ok';
        repBtn.textContent = isRu ? 'Починить 0$' : 'Repair 0$';
        repBtn.addEventListener('click', function () {
          playUiClick();
          window.SDK.setCarHp(car.id, effMaxHp);
          window.SDK.saveAll();
          updateAllStatsUI();
          renderShopUI();
        });
      }
    }

    repCard.appendChild(repInfo);
    if (repBtn && !repBtn.parentNode) repCard.appendChild(repBtn);
    upgEl.appendChild(repCard);

    // Тюнинг: доступен ТОЛЬКО для купленной машины /* UPG_PROGRESS_BARS_V190 */
    [
      { key: 'speed', titleKey: 'upgSpeed', barCls: 'upg-speed', baseVal: car.maxSpeed, prefix: '' },
      { key: 'hp',    titleKey: 'upgHp',    barCls: 'upg-hp',    baseVal: car.maxHp,    prefix: '' },
      { key: 'nitro', titleKey: 'upgNitro', barCls: 'upg-nitro', baseVal: C.PLAYER.NITRO_BONUS, prefix: '+' }
    ].forEach(function (u) {
      var lvl = owned ? (carUpg[u.key] || 0) : 0;
      var cfg = C.UPGRADES[u.key];
      var maxLvl = C.UPGRADES.MAX_LEVEL;
      var isMax = lvl >= maxLvl;
      var carPriceMult = 1 + ((car.price || 0) / 14000);
      var price = Math.round(((cfg.basePrice + lvl * cfg.stepPrice) * carPriceMult) / 10) * 10;
      var curStatVal = u.baseVal + lvl * cfg.bonusPerLvl;
      var justUpg = !!(window._lastUpgFlash && window._lastUpgFlash.carId === car.id && window._lastUpgFlash.key === u.key && (performance.now() - window._lastUpgFlash.ts) < 650);

      var card = document.createElement('div');
      card.className = 'card-item upg-card ' + u.barCls + (owned ? '' : ' locked') + (justUpg ? ' upg-card-flash' : '');

      var segsHtml = '';
      for (var si = 1; si <= maxLvl; si++) {
        var segFilled = owned && si <= lvl;
        var segJust = justUpg && si === lvl;
        segsHtml += '<span class="upg-seg' + (segFilled ? ' filled' : '') + (segJust ? ' just-filled' : '') + '"></span>';
      }

      var statDeltaHtml = (!owned)
        ? ''
        : (isMax
            ? ('<span class="upg-stat-val">' + u.prefix + curStatVal + ' <i class="upg-max-tag">MAX</i></span>')
            : ('<span class="upg-stat-val">' + u.prefix + curStatVal + ' <i class="upg-next-delta">+' + cfg.bonusPerLvl + '</i></span>'));

      var subLeft = owned ? ((isRu ? 'Ур. ' : 'Lvl ') + lvl + ' / ' + maxLvl) : (isRu ? 'Сначала купи машину' : 'Buy car first');

      var info = document.createElement('div');
      info.className = 'card-info upg-card-info';
      info.innerHTML =
        '<div class="card-title">' + window.LANG.t(u.titleKey) + '</div>' +
        '<div class="upg-meta-row"><span class="card-sub">' + subLeft + '</span>' + statDeltaHtml + '</div>' +
        '<div class="upg-bar-track" aria-hidden="true">' + segsHtml + '</div>';

      var btn = document.createElement('button');
      if (!owned) {
        btn.className = 'btn btn-sm btn-disabled btn-need-cash';
        btn.textContent = isRu ? 'Купи авто' : 'Locked';
        btn.addEventListener('click', function () {
          showShopDenied(isRu ? 'Сначала купи эту машину!' : 'Buy this car first!', btn, false);
        });
      } else if (isMax) {
        btn.className = 'btn btn-sm btn-disabled';
        btn.textContent = window.LANG.t('maxLvl');
      } else {
        var canBuyUpg = data.money >= price;
        btn.className = 'btn btn-sm ' + (canBuyUpg ? 'btn-buy' : 'btn-disabled btn-need-cash');
        btn.textContent = price + '$';
        if (canBuyUpg) {
          btn.addEventListener('click', function () {
            if (data.money < price || (carUpg[u.key] || 0) >= maxLvl) return;
            playCashSound();
            data.money = Math.max(0, Math.round(data.money - price));
            carUpg[u.key] = (carUpg[u.key] || 0) + 1;
            if (u.key === 'hp') {
              window.SDK.setCarHp(car.id, window.SDK.getCarHp(car) + cfg.bonusPerLvl);
            }
            /* CLOUD_ACH_UPG_BUY_V199 */
            window._lastUpgFlash = { carId: car.id, key: u.key, ts: performance.now() };
            if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.check();
            window.SDK.saveAll();
            updateAllStatsUI();
            renderShopUI();
          });
        } else {
          btn.addEventListener('click', function () {
            var lackUpg = Math.max(1, Math.round(price - data.money));
            showShopDenied(isRu ? ('Не хватает ' + lackUpg + '$!') : ('Need ' + lackUpg + '$ more!'), btn, true);
          });
        }
      }

      card.appendChild(info);
      card.appendChild(btn);
      upgEl.appendChild(card);
    });
  }

  function createCar(x, y, angle, carCfg, customColor, isPlayer, maxSpeed, maxHp) {
    return {
      x: x, y: y, vx: 0, vy: 0, angle: angle,
      bodyType: carCfg.bodyType,
      sprite: carCfg.sprite,
      color: customColor || carCfg.color,
      smashObstacles: !!carCfg.smashObstacles,
      isPlayer: isPlayer,
      maxSpeed: maxSpeed, maxHp: maxHp, hp: maxHp,
      ramMult: carCfg.ramMult || 1,
      nitro: 100, usingNitro: false,
      segIndex: 0, progress: 0, rawDist: 0, finishRank: 0,
      wrecked: false, finished: false,
      z: 0, vz: 0, airRewarded: false,
      fallingTimer: 0, respawnSeg: 0, respawnBlink: 0,
      smokeTimer: 0, lastSkidX: null, lastSkidY: null
    };
  }

  function addFloatText(x, y, text, color) {
    floatTexts.push({ x: x, y: y, text: text, color: color, life: 1.0, maxLife: 1.0 });
  }

  function triggerShake(duration, power) {
    shakeTime = Math.max(shakeTime, duration);
    shakePower = Math.max(shakePower, power || 10);
  }

  // Гарантированное разведение конусов и препятствий, чтобы они не заходили друг на друга
  function separateTrackObstacles(tr) {
    if (!tr || !tr.obstacles || tr.obstacles.length < 2 || !tr.points || tr.points.length < 2) return;
    var obs = tr.obstacles;
    var pts = tr.points;
    var maxLat = Math.max(40, (tr.halfWidth || 160) - 36);

    function clampToRoad(o) {
      var bestI = 0, bestD2 = Infinity, bestPx = o.x, bestPy = o.y;
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        var abx = b.x - a.x, aby = b.y - a.y;
        var l2 = abx * abx + aby * aby;
        var t = l2 > 0 ? ((o.x - a.x) * abx + (o.y - a.y) * aby) / l2 : 0;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        var px = a.x + abx * t, py = a.y + aby * t;
        var d2 = (o.x - px) * (o.x - px) + (o.y - py) * (o.y - py);
        if (d2 < bestD2) { bestD2 = d2; bestI = i; bestPx = px; bestPy = py; }
      }
      var d = Math.sqrt(bestD2);
      if (d > maxLat && d > 0.001) {
        o.x = bestPx + ((o.x - bestPx) / d) * maxLat;
        o.y = bestPy + ((o.y - bestPy) / d) * maxLat;
      }
      return bestI;
    }

    for (var pass = 0; pass < 6; pass++) {
      var movedAny = false;
      for (var i = 0; i < obs.length; i++) {
        var a = obs[i];
        if (a.destroyed) continue;
        for (var j = i + 1; j < obs.length; j++) {
          var b = obs[j];
          if (b.destroyed) continue;
          var minD = (a.kind === 'cone' && b.kind === 'cone')
            ? 68
            : ((a.kind === 'cone' || b.kind === 'cone') ? 88 : 92);
          var dx = b.x - a.x;
          var dy = b.y - a.y;
          var d = Math.hypot(dx, dy);
          if (d < minD) {
            movedAny = true;
            var nx, ny;
            if (d < 0.01) {
              var ang = (i * 1.7 + j * 2.3);
              nx = Math.cos(ang);
              ny = Math.sin(ang);
            } else {
              nx = dx / d;
              ny = dy / d;
            }
            var push = (minD - d) * 0.54;
            a.x -= nx * push; a.y -= ny * push;
            b.x += nx * push; b.y += ny * push;
            clampToRoad(a);
            clampToRoad(b);
          }
        }
      }
      if (!movedAny) break;
    }

    // Финальная страховка: если после прижатия к краю два конуса всё равно ближе 58px — смещаем вдоль дороги
    for (var k = 0; k < obs.length; k++) {
      var ok = obs[k];
      if (ok.destroyed) continue;
      for (var m = k + 1; m < obs.length; m++) {
        var om = obs[m];
        if (om.destroyed) continue;
        var minSafe = (ok.kind === 'cone' && om.kind === 'cone') ? 58 : 74;
        if (Math.hypot(om.x - ok.x, om.y - ok.y) < minSafe) {
          var segI = clampToRoad(om);
          var pA = pts[segI], pB = pts[Math.min(pts.length - 1, segI + 1)];
          var tang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
          om.x += Math.cos(tang) * 72;
          om.y += Math.sin(tang) * 72;
          clampToRoad(om);
        }
      }
    }
  }

  /* RACE_ASSET_PRELOAD_V142 */
  var _raceWaitActive = false;
  function ensureRaceAssetsReady(carCfg, skinKey, biomeId, onReady) {
    if (_raceWaitActive) return;
    var needKeys = [];
    if (carCfg && carCfg.sprite) needKeys.push(carCfg.sprite);
    if (carCfg && C && C.CARS) {
      var bt = carCfg.tier || 0;
      var bTiers = [Math.max(0, bt - 1), bt, Math.min(C.CARS.length - 1, bt + 1)];
      for (var bi = 0; bi < bTiers.length; bi++) {
        var bSp = C.CARS[bTiers[bi]] && C.CARS[bTiers[bi]].sprite;
        if (bSp && needKeys.indexOf(bSp) === -1) needKeys.push(bSp);
      }
    }
    needKeys.push('tex_road');
    if (biomeId) needKeys.push('tex_' + biomeId);

    var skinPending = (skinKey && skinKey !== 'stock' && carCfg)
      ? (carCfg.id + '_' + skinKey)
      : null;

    function allLoaded() {
      if (window.ASSETS && window.ASSETS.get) {
        for (var i = 0; i < needKeys.length; i++) {
          if (!window.ASSETS.get(needKeys[i])) return false;
        }
      }
      if (skinPending && !getLazyCarSprite(skinPending)) return false;
      return true;
    }

    if (allLoaded()) {
      onReady();
      return;
    }

    _raceWaitActive = true;
    if (skinPending) getLazyCarSprite(skinPending);

    var badge = document.getElementById('raceWaitBadge');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'raceWaitBadge';
      badge.className = 'race-wait-badge';
      document.body.appendChild(badge);
    }
    var isRuW = !window.LANG || window.LANG.current === 'ru';
    badge.textContent = isRuW ? 'Загрузка трассы...' : 'Loading track...';
    badge.classList.remove('hidden');

    var startTs = performance.now();
    var timer = setInterval(function () {
      if (allLoaded() || (performance.now() - startTs >= 2500)) {
        clearInterval(timer);
        _raceWaitActive = false;
        if (badge) badge.classList.add('hidden');
        onReady();
      }
    }, 60);
  }

  function startRace() {
    var carCfg = getSelectedCarConfig();
    var upg = window.SDK.getCarUpgrades(carCfg.id);
    var pMaxSpeed = carCfg.maxSpeed + (upg.speed || 0) * C.UPGRADES.speed.bonusPerLvl;
    var pMaxHp = carCfg.maxHp + (upg.hp || 0) * C.UPGRADES.hp.bonusPerLvl;
    var startHp = window.SDK.getCarHp(carCfg);
    /* START_RACE_REPAIR_GUARD_V194 */
    var startRepSt = getCarRepairState(carCfg);
    if (startRepSt.needsRepair) {
      openRepairModal(startRepSt.car, startRepSt.ratio);
      return;
    }

    raceMode = 'CAREER';
    raceElapsedTime = 0;
    var mmEl = document.getElementById('circuitMinimap');
    if (mmEl) mmEl.classList.add('hidden');
    var lPl = document.getElementById('lblPlace');
    var lDs = document.getElementById('lblDist');
    if (lPl) lPl.textContent = window.LANG.t('place');
    if (lDs) lDs.textContent = window.LANG.t('dist');
    track = window.TRACKS.buildTrack(selectedTrackIndex);
    if (window.MUSIC && track && track.biome) window.MUSIC.setMode('race', track.biome.id);
    separateTrackObstacles(track);
    particles = [];
    skidMarks = [];
    floatTexts = [];
    roundEarnedMoney = 0;
    roundDriftMoney = 0;
    roundPickupMoney = 0;
    roundKoMoney = 0;
    roundTrickMoney = 0;
    roundEarnedRep = 0;
    resetRaceAfkTrack();
    x2Used = false;
    raceFinishOrder = 0;
    shakeTime = 0;
    shakePower = 10;
    userPaused = false;
    paused = false;
    resetAllInputs();
    uiCtrl.nitro = false;

    /* START_GRID_FIXED_V137 */
    function getStartPose(targetDist) {
      var pts = track.points;
      var maxD = Math.max(80, track.finishDist - 400);
      var d = Math.max(60, Math.min(maxD, targetDist));
      var seg = 0;
      for (var si = 0; si < pts.length - 2; si++) {
        if (pts[si + 1].dist >= d) {
          seg = si;
          break;
        }
        seg = si;
      }
      var pa = pts[seg];
      var pb = pts[seg + 1];
      var segSpan = Math.max(0.001, pb.dist - pa.dist);
      var tFrac = Math.max(0, Math.min(1, (d - pa.dist) / segSpan));
      var px = pa.x + (pb.x - pa.x) * tFrac;
      var py = pa.y + (pb.y - pa.y) * tFrac;
      var ang = Math.atan2(pb.y - pa.y, pb.x - pa.x);
      var fx0 = Math.cos(ang);
      var fy0 = Math.sin(ang);
      return { x: px, y: py, angle: ang, nx: -fy0, ny: fx0, seg: seg, dist: d };
    }

    var sideOff = Math.min(68, Math.max(48, track.halfWidth - 52));
    var grid = [
      { side: -sideOff, back: 0 },
      { side:  sideOff, back: 95 },
      { side: -sideOff, back: 195 },
      { side:  sideOff, back: 290 },
      { side: -sideOff, back: 390 },
      { side:  sideOff, back: 485 },
      { side: -sideOff, back: 585 }
    ];

    var isDeadlyMode = (careerMode === 'deadly');
    var isHcOrDeadly = (careerMode === 'hardcore' || isDeadlyMode);
    var totalBots = C.BOTS.COUNT + (isHcOrDeadly ? 3 : 0);
    // Игрок всегда стартует из середины пелотона (3-й из 4 в Стандарте, 4-й из 7 в Хардкоре)
    var playerSlot = Math.max(1, Math.min(totalBots - 1, Math.floor((totalBots + 1) / 2)));
    var leadDist = grid[Math.min(grid.length - 1, totalBots)].back + 75;

    // Очищаем зону стартовой решётки от камней, масла и препятствий
    var gridPoses = [];
    for (var gi0 = 0; gi0 <= totalBots && gi0 < grid.length; gi0++) {
      gridPoses.push(getStartPose(leadDist - grid[gi0].back));
    }
    function isInStartZone(obj) {
      for (var zi = 0; zi < gridPoses.length; zi++) {
        if (Math.hypot(obj.x - gridPoses[zi].x, obj.y - gridPoses[zi].y) < 165) return true;
      }
      return false;
    }
    if (track.obstacles) track.obstacles = track.obstacles.filter(function (o) { return !isInStartZone(o); });
    if (track.hazards) track.hazards = track.hazards.filter(function (h) { return !isInStartZone(h); });

    var pPose = gridPoses[playerSlot];
    player = createCar(
      pPose.x + pPose.nx * grid[playerSlot].side,
      pPose.y + pPose.ny * grid[playerSlot].side,
      pPose.angle, carCfg, carCfg.color, true, pMaxSpeed, pMaxHp
    );
    player.segIndex = pPose.seg;
    player.rawDist = pPose.dist;
    player.progress = Math.min(1, pPose.dist / track.finishDist);
    player.hp = startHp;
    var pSkinNow = (window.SDK && window.SDK.getCarSkin) ? window.SDK.getCarSkin(carCfg.id) : 'stock';
    if (pSkinNow && pSkinNow !== 'stock' && (!window.SDK.isSkinOwned || window.SDK.isSkinOwned(carCfg.id, pSkinNow))) {
      player.sprite = carCfg.id + '_' + pSkinNow;
      getLazyCarSprite(player.sprite);
    }

    cam.x = player.x;
    cam.y = player.y;
    cam.zoom = getGameBaseZoom();

    /* BOT_SCALING_BALANCED_V190 */
    bots = [];
    var t = carCfg.tier;
    var bIdxNow = (track && track.biome) ? (['forest','desert','winter','city','volcano'].indexOf(track.biome.id)) : 0;
    if (bIdxNow < 0) bIdxNow = 0;
    var nextTier = Math.min(C.CARS.length - 1, t + 1);
    var deadlyTier = Math.min(C.CARS.length - 1, t + 2);
    var deadlyTiers = [deadlyTier, deadlyTier, nextTier];
    var diffMult = track.biome.diffMult;
    var trDiff = (track && track.diffLevel) ? track.diffLevel : 1;
    var stageNumNow = (track && track.stageNum) ? track.stageNum : 1;
    var isCompetitiveTrack = isDeadlyMode || (bIdxNow >= 1) || (bIdxNow === 0 && stageNumNow >= 4) || (trDiff >= 3);

    // В Лесу/Пустыне/Зиме/Городе соперники твоего же уровня (t),
    // иногда 1 соперник на 1 класс выше. В Вулкане — на 1 класс выше.
    var aceChance = 0;
    if (!isDeadlyMode && bIdxNow < 4 && t < C.CARS.length - 1) {
      if (bIdxNow === 0) aceChance = (stageNumNow >= 4 || trDiff >= 3) ? 0.20 : 0;
      else if (bIdxNow === 1) aceChance = 0.35;
      else if (bIdxNow === 2) aceChance = 0.55;
      else if (bIdxNow === 3) aceChance = 0.75;
    }
    var hasAceBot = (aceChance > 0 && Math.random() < aceChance);
    var aceBotIdx = hasAceBot ? (totalBots - 1) : -1;
    var laneSlots = [-0.46, 0, 0.46, -0.26, 0.26, 0];

    var playerSpdUpgGain = Math.max(0, pMaxSpeed - carCfg.maxSpeed);
    var playerHpUpgGain = Math.max(0, pMaxHp - carCfg.maxHp);

    for (var i = 0; i < totalBots; i++) {
      var bTier;
      if (isDeadlyMode) {
        bTier = deadlyTiers[i % deadlyTiers.length];
      } else if (bIdxNow === 4) {
        bTier = nextTier;
      } else {
        bTier = (i === aceBotIdx) ? nextTier : t;
      }
      var bCfg = C.CARS[bTier];
      var botSlotIdx = (i < playerSlot) ? i : (i + 1);
      var slot = grid[botSlotIdx];
      var bPose = gridPoses[botSlotIdx] || getStartPose(leadDist - slot.back);
      var bx = bPose.x + bPose.nx * slot.side;
      var by = bPose.y + bPose.ny * slot.side;

      // Соперники тоже подтягиваются при тюнинге игрока, но чуть слабее (60% скорости, 55% прочности),
      // чтобы у игрока всегда оставалась ощутимая, но честная фора.
      var stockSpd = carCfg.maxSpeed;
      var tierScale = (bIdxNow === 0 && stageNumNow >= 4)
        ? 0.92
        : [0.89, 0.94, 0.96, 0.98, 1.02][bIdxNow];
      var refSpeed;
      if (isDeadlyMode) {
        var effDeadlyBase = stockSpd + playerSpdUpgGain * 0.75;
        refSpeed = Math.max(bCfg.maxSpeed * diffMult * 0.98, effDeadlyBase * Math.max(1.03, tierScale + 0.04));
        refSpeed = Math.min(refSpeed, effDeadlyBase * 1.10);
      } else if (bIdxNow === 4) {
        var effVolcanoBase = stockSpd + playerSpdUpgGain * 0.68;
        refSpeed = Math.max(bCfg.maxSpeed * 0.96, effVolcanoBase * tierScale);
        refSpeed = Math.min(refSpeed, effVolcanoBase * (tierScale + 0.045));
      } else {
        var isAceNow = (bTier > t);
        var effStdBase = stockSpd + playerSpdUpgGain * 0.60;
        var targetK = tierScale + (isAceNow ? 0.025 : 0);
        var maxCapK = tierScale + (isAceNow ? 0.05 : 0.03);
        refSpeed = Math.max(bCfg.maxSpeed * (diffMult * 0.95), effStdBase * targetK);
        refSpeed = Math.min(refSpeed, effStdBase * maxCapK);
      }

      var diffSpdBoost = 1 + Math.min(0.22, (trDiff - 1) * 0.025);
      var diffHpBoost = 1 + Math.min(0.32, (trDiff - 1) * 0.04);
      var biomeHpMult = (bIdxNow === 0 && stageNumNow >= 4)
        ? 0.79
        : [0.76, 0.82, 0.86, 0.90, 0.94][bIdxNow];
      var spreadBase = isDeadlyMode ? 0.96 : (0.92 + bIdxNow * 0.008);
      var spreadStep = isDeadlyMode ? 0.024 : 0.022;
      var bSpeed = refSpeed * (spreadBase + (i % 4) * spreadStep) * diffSpdBoost;
      var hpSpread = [0.95, 1.00, 1.05][i % 3];
      var deadlyHpMult = isDeadlyMode ? 1.14 : 1.0;
      var hpBaseStock = Math.min(bCfg.maxHp, Math.round(Math.max(carCfg.maxHp, 100) * (isDeadlyMode ? 1.25 : 1.15)));
      var hpBaseRef = hpBaseStock + Math.round(playerHpUpgGain * (isDeadlyMode ? 0.65 : 0.55));
      var botMaxHp = Math.max(65, Math.round(hpBaseRef * biomeHpMult * hpSpread * diffHpBoost * deadlyHpMult));
      var bColor = C.BOTS.COLORS[(selectedTrackIndex * 3 + i) % C.BOTS.COLORS.length];
      var botCar = createCar(bx, by, bPose.angle, bCfg, bColor, false, bSpeed, botMaxHp);
      botCar.tier = bCfg.tier || 0;
      botCar.baseMaxSpeed = bSpeed;
      botCar.isCompetitiveBot = isCompetitiveTrack;
      botCar.isDeadlyBot = isDeadlyMode;
      botCar.laneOffset = laneSlots[i % laneSlots.length] * track.halfWidth;
      botCar.laneTimer = 2.6 + (i % 3) * 1.4;
      if (isDeadlyMode) botCar.ramMult = Number(((botCar.ramMult || 1) * 1.12).toFixed(2));
      botCar.hueShift = [70, 165, 255, 35, 120, 210][(selectedTrackIndex + i) % 6];
      botCar.segIndex = bPose.seg;
      botCar.rawDist = bPose.dist;
      botCar.progress = Math.min(1, bPose.dist / track.finishDist);
      bots.push(botCar);
      if (i === 0 && track && track.points && track.points.length > 36) {
        var biomeId = (track.biome && track.biome.id) ? track.biome.id : '';
        var isCityOrVolcano = (biomeId === 'city' || biomeId === 'volcano');
        var curTrDiff = (track && track.diffLevel) ? track.diffLevel : 1;
        var isForestHard = (biomeId === 'forest' && curTrDiff >= 5);
        // Обычный режим: 1 блок полиции (Лес/Пустыня/Зима), 2 блока начиная с Города (+ Вулкан).
        // Хардкор: +1 пост, Смертельный: +2 поста.
        var basePostCnt = isCityOrVolcano ? 2 : 1;
        var modePostBonus = isDeadlyMode ? 2 : (careerMode === 'hardcore' ? 1 : 0);
        var totalPostCnt = Math.min(5, basePostCnt + modePostBonus);
        var postFractions = totalPostCnt === 1
          ? [0.36]
          : (totalPostCnt === 2
              ? [0.28, 0.68]
              : (totalPostCnt === 3
                  ? [0.22, 0.52, 0.78]
                  : (totalPostCnt === 4
                      ? [0.18, 0.40, 0.62, 0.82]
                      : [0.16, 0.33, 0.50, 0.67, 0.84])));

        // Находим спрайт полиции один раз
        var copSprite = 'car_06_police';
        var copBody = 'sedan';
        if (typeof CARS !== 'undefined' && Array.isArray(CARS)) {
          for (var ci = 0; ci < CARS.length; ci++) {
            var cItem = CARS[ci];
            if (/police|полиц|cop/i.test((cItem.id || '') + ' ' + (cItem.name || '') + ' ' + (cItem.sprite || ''))) {
              copSprite = cItem.sprite || copSprite;
              copBody = cItem.bodyType || copBody;
              break;
            }
          }
        }
        if (window.ASSETS && window.ASSETS.images && !window.ASSETS.images[copSprite]) {
          var aKeys = Object.keys(window.ASSETS.images);
          for (var ak = 0; ak < aKeys.length; ak++) {
            if (/police|cop/i.test(aKeys[ak])) { copSprite = aKeys[ak]; break; }
          }
        }

        function isNearGap(segIdx) {
          if (!track.gaps || !track.gaps.length) return false;
          for (var gi = 0; gi < track.gaps.length; gi++) {
            var g = track.gaps[gi];
            if (segIdx >= g.startSeg - 9 && segIdx <= g.endSeg + 9) return true;
          }
          return false;
        }

        var usedSegs = [];
        for (var pf = 0; pf < postFractions.length; pf++) {
          var postSeg = Math.max(18, Math.min(track.points.length - 16, Math.floor(track.points.length * postFractions[pf])));
          var shiftDir = (pf === 0) ? 1 : -1;
          var guard = 0;
          while (guard < 24 && (isNearGap(postSeg) || usedSegs.some(function (us) { return Math.abs(us - postSeg) < 18; }))) {
            postSeg = Math.max(18, Math.min(track.points.length - 16, postSeg + shiftDir));
            guard++;
          }
          usedSegs.push(postSeg);

          var pPt = track.points[postSeg];
          var pNext = track.points[Math.min(track.points.length - 1, postSeg + 1)];
          var pAng = Math.atan2(pNext.y - pPt.y, pNext.x - pPt.x);
          var pNx = -Math.sin(pAng), pNy = Math.cos(pAng);

          // Очищаем зону 175px вокруг блокпоста от камней, масла, бонусов и лишних препятствий
          var clearR = 175;
          if (track.obstacles) {
            track.obstacles = track.obstacles.filter(function (o) {
              return Math.hypot(o.x - pPt.x, o.y - pPt.y) > clearR;
            });
          }
          if (track.hazards) {
            track.hazards = track.hazards.filter(function (h) {
              return Math.hypot(h.x - pPt.x, h.y - pPt.y) > clearR;
            });
          }
          if (track.pickups) {
            track.pickups = track.pickups.filter(function (pk) {
              return Math.hypot(pk.x - pPt.x, pk.y - pPt.y) > clearR;
            });
          }
          if (track.boostPads) {
            track.boostPads = track.boostPads.filter(function (bp) {
              return Math.hypot(bp.x - pPt.x, bp.y - pPt.y) > clearR;
            });
          }

          // 3 ровных барьера блокпоста в линию поперёк дороги
          if (track.obstacles) {
            for (var bo = -1; bo <= 1; bo++) {
              track.obstacles.push({
                x: pPt.x + pNx * (bo * (track.roadWidth * 0.28)),
                y: pPt.y + pNy * (bo * (track.roadWidth * 0.28)),
                angle: pAng + Math.PI / 2,
                kind: 'barrier',
                r: 24,
                hp: 999,
                destroyed: false,
                flying: false,
                vx: 0,
                vy: 0,
                vAngle: 0,
                hitCd: 0
              });
            }
          }

          // Патрульная машина у каждого блокпоста; со 2-го поста в Городе/Вулкане (и в Смертельном) — тяжёлый пикап car_06_police_2
          var sideSign = (pf % 2 === 0) ? 1 : -1;
          var isForestSoft = (biomeId === 'forest' && curTrDiff < 5 && !isDeadlyMode);
          var isHeavyPickupPost = (pf >= 1) && (biomeId === 'city' || biomeId === 'volcano' || isDeadlyMode);
          /* COP_ARMOR_NERF_V206 */
          var copHpRefBase = Math.min(155, carCfg.maxHp) + Math.round(playerHpUpgGain * 0.22);
          var baseCopHp = isForestSoft
            ? (44 + Math.min(12, (curTrDiff - 1) * 3))
            : ((biomeId === 'volcano') ? 80 : ((biomeId === 'city') ? 72 : ((biomeId === 'winter') ? 64 : 56)));
          var copScaleByBiome = (biomeId === 'volcano') ? 0.60 : ((biomeId === 'city') ? 0.56 : ((biomeId === 'winter') ? 0.52 : 0.48));
          var copHp = isForestSoft
            ? Math.round(baseCopHp + playerHpUpgGain * 0.15)
            : Math.min(Math.max(baseCopHp, Math.round(copHpRefBase * copScaleByBiome)), 104);
          var copRam = isForestSoft
            ? (0.68 + Math.min(0.14, (curTrDiff - 1) * 0.035))
            : ((biomeId === 'volcano') ? 1.12 : ((biomeId === 'city') ? 1.08 : ((biomeId === 'winter') ? 1.02 : 0.96)));
          var copSpdMult = isForestSoft
            ? (0.87 + Math.min(0.06, (curTrDiff - 1) * 0.02))
            : ((biomeId === 'volcano') ? 1.04 : ((biomeId === 'city') ? 1.01 : ((biomeId === 'winter') ? 0.98 : 0.95)));
          var curCopSprite = copSprite;
          var curCopBody = copBody;
          if (isHeavyPickupPost) {
            curCopSprite = 'car_06_police_2';
            curCopBody = 'pickup';
            copHp = Math.round(copHp * 1.24);
            copRam = Number((copRam * 1.10).toFixed(2));
            copSpdMult = Number((copSpdMult * 1.04).toFixed(3));
          }
          var copCfg = { bodyType: curCopBody, sprite: curCopSprite, maxHp: copHp, ramMult: copRam };
          var copX = pPt.x + pNx * (track.roadWidth * 0.42 * sideSign) - Math.cos(pAng) * 74;
          var copY = pPt.y + pNy * (track.roadWidth * 0.42 * sideSign) - Math.sin(pAng) * 74;
          var copRefSpd = carCfg.maxSpeed + playerSpdUpgGain * 0.45;
          var copSpeed = copRefSpd * copSpdMult;
          var copCar = createCar(copX, copY, pAng, copCfg, '#1e272e', false, copSpeed, copHp);
          copCar.isPolice = true;
          copCar.isHeavyPolice = isHeavyPickupPost;
          copCar.gentlePolice = isForestSoft;
          copCar.hardPolice = (isHeavyPickupPost || isDeadlyMode || biomeId === 'winter' || biomeId === 'city' || biomeId === 'volcano' || isForestHard);
          copCar.chasing = false;
          copCar.postSeg = postSeg;
          copCar.alerted = false;
          copCar.baseMaxSpeed = copSpeed;
          copCar.rawDist = (pPt && typeof pPt.dist === 'number') ? pPt.dist : 0;
          copCar.postX = copX;
          copCar.postY = copY;
          copCar.postAng = pAng;
          copCar.segIndex = postSeg;
          copCar.hueShift = 0;
          bots.push(copCar);
        }
      }
    }

    showOverlay(null);
    var startCountdownNow = function () {
      state = 'COUNTDOWN';
      countdownTimer = 2.6;
      lastCountNum = 4;
      var cdOv = document.getElementById('countdownOverlay');
      if (cdOv) cdOv.classList.remove('hidden');
    };
    var trDiffNow = (track && track.diffLevel) ? track.diffLevel : 1;
    if (trDiffNow > 1 && track && track.biome && showDiffStoryIfNew(track.biome.id, selectedTrackIndex, trDiffNow, startCountdownNow)) {
      state = 'STORY';
      countdownTimer = 2.6;
      lastCountNum = 4;
    } else if (trDiffNow <= 1 && window.STORY && track && track.biome) {
      state = 'STORY';
      countdownTimer = 2.6;
      lastCountNum = 4;
      window.STORY.showBeforeRace(track.biome.id, selectedTrackIndex, startCountdownNow);
    } else {
      state = 'COUNTDOWN';
      countdownTimer = 2.6;
      lastCountNum = 4;
    }
    comboCount = 0;
    comboTimer = 0;
    playerStartMarkerTimer = 2.6;
    var cHudStart = document.getElementById('comboHud');
    if (cHudStart) cHudStart.classList.add('hidden');
    var hudElNow = document.getElementById('hud');
    if (hudElNow) {
      hudElNow.setAttribute('data-biome', (track && track.biome && track.biome.id) ? track.biome.id : 'forest');
      hudElNow.classList.remove('hidden');
    }
    (function initHudImmediate() {
      var hpP = player.hp <= 0 ? 0 : Math.max(1, Math.min(100, Math.round((player.hp / player.maxHp) * 100)));
      var elPl = document.getElementById('valPlace');
      var elDs = document.getElementById('valDist');
      var elDb = document.getElementById('distBar');
      var elMn = document.getElementById('valMoney');
      var elRp = document.getElementById('valRep');
      var elHb = document.getElementById('hpBar');
      var elHt = document.getElementById('hpText');
      var elNb = document.getElementById('nitroBar');
      if (elPl) elPl.textContent = getPlayerPlace() + '/' + getTotalRacers();
      if (elDs) elDs.textContent = '0%';
      if (elDb) elDb.style.width = '0%';
      if (elMn) elMn.textContent = window.SDK.saveData.money;
      if (elRp) elRp.textContent = window.SDK.saveData.rep;
      if (elHb) {
        elHb.style.width = hpP + '%';
        elHb.style.background = hpP > 50 ? '#2ecc71' : (hpP > 25 ? '#f1c40f' : '#e74c3c');
      }
      if (elHt) elHt.textContent = 'HP ' + hpP + '%';
      if (elNb) elNb.style.width = '100%';
      if (window._hudCache && window._hudCache.st) window._hudCache.st = {};
    })();
    requestAnimationFrame(alignRepBadge);
    if (state === 'COUNTDOWN') document.getElementById('countdownOverlay').classList.remove('hidden');
    updateTouchVisibility();
    if (window.WEATHER) window.WEATHER.initForTrack(track, canvas.width, canvas.height);
  }

  function getTotalRacers() {
    var cnt = 1;
    for (var i = 0; i < bots.length; i++) {
      if (!bots[i].isPolice) cnt++;
    }
    return cnt;
  }

  function getPlayerPlace() {
    if (player.finished && player.finishRank > 0) return player.finishRank;
    var place = 1;
    for (var i = 0; i < bots.length; i++) {
      var bot = bots[i];
      if (bot.wrecked || bot.isPolice) continue;
      if (bot.finished || bot.rawDist > player.rawDist) place++;
    }
    return place;
  }

  function renderFinishSummary(cfg) {
    lastFinishCtx = cfg;
    var isEn = window.LANG && window.LANG.current === 'en';
    var placeEl = document.getElementById('resultPlace');
    var descEl = document.getElementById('resultDesc');
    if (placeEl) placeEl.textContent = '';

    var rows = [];
    if (cfg.mode === 'CAREER' && !cfg.isWreck) {
      rows.push({
        label: isEn ? 'Place' : 'Место',
        val: cfg.place + ' / ' + cfg.totalRacers,
        cls: cfg.place <= 3 ? 'gold' : ''
      });
    }
    if (cfg.mode === 'CIRCUIT' && !cfg.isWreck && cfg.timeSec > 0) {
      var recPill = cfg.isNewRec ? (' <span class="res-pill">' + (isEn ? 'RECORD' : 'РЕКОРД') + '</span>') : '';
      rows.push({
        label: isEn ? 'Time' : 'Время',
        val: formatRaceTime(cfg.timeSec) + recPill,
        cls: 'cyan'
      });
    }
    if (cfg.mode === 'CAREER' && !cfg.isWreck && typeof cfg.placeMoney === 'number') {
      var pPrizeLbl = cfg.place <= 3
        ? (isEn ? 'Podium prize' : 'Приз за место')
        : (cfg.placeMoney > 0 ? (isEn ? 'Participation' : 'За участие') : (isEn ? 'Place prize (Top-3 only)' : 'Приз за место (Топ-3)'));
      rows.push({
        label: pPrizeLbl,
        val: cfg.placeMoney > 0 ? ('+' + cfg.placeMoney + '$') : '0$',
        cls: cfg.placeMoney > 0 ? 'gold' : 'muted'
      });
    }
    if (cfg.mode === 'CIRCUIT' && !cfg.isWreck && cfg.medalMoney > 0) {
      rows.push({
        label: isEn ? 'Medal / Record' : 'Медаль / Рекорд',
        val: '+' + cfg.medalMoney + '$',
        cls: 'gold'
      });
    }
    if (!cfg.isWreck && cfg.pickupMoney > 0) {
      rows.push({
        label: isEn ? 'Track pickups' : 'Собрано на трассе',
        val: '+' + cfg.pickupMoney + '$',
        cls: 'gold'
      });
    }
    if (!cfg.isWreck && cfg.koMoney > 0) {
      rows.push({
        label: isEn ? 'Takedowns (KO)' : 'За нокауты (KO)',
        val: '+' + cfg.koMoney + '$',
        cls: 'gold'
      });
    }
    if (!cfg.isWreck && cfg.trickMoney > 0) {
      rows.push({
        label: isEn ? 'Combo & Jumps' : 'Комбо и прыжки',
        val: '+' + cfg.trickMoney + '$',
        cls: 'cyan'
      });
    }
    if (!cfg.isWreck && cfg.driftMoney > 0) {
      rows.push({
        label: isEn ? 'Drift bonus' : 'За дрифт',
        val: '+' + cfg.driftMoney + '$',
        cls: 'cyan'
      });
    }

    /* AUTO_REPAIR_SUMMARY_V198 */
    if (!cfg.isWreck && cfg.autoRepairCost > 0) {
      var fromPctTxt = (typeof cfg.autoRepairFromPct === 'number') ? (' (' + cfg.autoRepairFromPct + '% → 100%)') : '';
      rows.push({
        label: (isEn ? 'Body repair' : 'Ремонт кузова') + fromPctTxt,
        val: '-' + cfg.autoRepairCost + '$',
        cls: 'red'
      });
    }

    var netBase = (typeof cfg.netMoney === 'number') ? cfg.netMoney : cfg.totalMoney;
    var totalMoney = cfg.x2 ? (Math.max(0, netBase) * 2) : netBase;
    var repWord = isEn ? ' REP' : ' реп.';
    var totalValStr = '';
    var totalCls = 'muted';
    if (totalMoney !== 0 || cfg.totalRep > 0) {
      var parts = [];
      if (totalMoney > 0) parts.push('+' + totalMoney + '$' + (cfg.x2 ? ' (x2)' : ''));
      else if (totalMoney < 0) parts.push(totalMoney + '$');
      if (cfg.totalRep > 0) parts.push('+' + cfg.totalRep + repWord);
      totalValStr = parts.join(' / ');
      totalCls = (totalMoney > 0 || cfg.totalRep > 0) ? 'gold' : 'red';
    } else if (cfg.emptyHint) {
      totalValStr = cfg.emptyHint;
    } else {
      totalValStr = '0$';
    }

    rows.push({
      label: isEn ? 'Total' : 'Итого',
      val: totalValStr,
      cls: totalCls,
      isTotal: true
    });

    var html = '<div class="result-summary-card">' + rows.map(function (r) {
      return '<div class="res-row' + (r.isTotal ? ' res-total' : '') + '">' +
        '<span>' + r.label + '</span>' +
        '<span class="res-val ' + (r.cls || '') + '">' + r.val + '</span>' +
      '</div>';
    }).join('') + '</div>';

    if (cfg.isAfk) {
      html += '<div class="res-afk-banner">' +
        (isEn
          ? 'No steering input detected \u2022 Take the wheel to earn rewards!'
          : '\u041d\u0435\u0442 \u0443\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u044f \u0432 \u0437\u0430\u0435\u0437\u0434\u0435 \u2022 \u0423\u043f\u0440\u0430\u0432\u043b\u044f\u0439 \u043c\u0430\u0448\u0438\u043d\u043e\u0439, \u0447\u0442\u043e\u0431\u044b \u043f\u043e\u043b\u0443\u0447\u0430\u0442\u044c \u043d\u0430\u0433\u0440\u0430\u0434\u044b!') +
      '</div>';
    }

    if (!cfg.isWreck && cfg.needsGarageRepair) {
      var critP = (typeof cfg.critHpPct === 'number') ? cfg.critHpPct : 0;
      html += '<div class="res-damage-banner">' +
        (isEn
          ? ('⚠️ Critical damage (' + critP + '% HP — below 20%) • repair in garage')
          : ('⚠️ Критический износ (' + critP + '% HP — ниже 20%) • нужен ремонт в гараже')) +
      '</div>';
    }

    if (cfg.unlockedDiff && cfg.unlockedDiff > 1) {
      html += '<div class="res-unlock-banner">' +
        (isEn ? ('Unlocked difficulty x' + cfg.unlockedDiff + '!') : ('Открыта сложность x' + cfg.unlockedDiff + '!')) +
      '</div>';
    }
    if (cfg.nextGoalText) {
      html += '<div class="res-unlock-banner">' + cfg.nextGoalText + '</div>';
    }

    if (descEl) descEl.innerHTML = html;
    if (typeof fitActiveOverlayPanels === 'function') requestAnimationFrame(fitActiveOverlayPanels);
  }

  function finishRace(reason) {
    if (state !== 'PLAYING') return;
    state = 'RESULT';
    userPaused = false;
    window.SDK.gameplayStop();
    window.AUDIO.updateEngine(0, false, false);
    if (reason !== 'WRECK') window.AUDIO.playFinish();

    var place = getPlayerPlace();
    var titleKey = 'finishTitle';
    var trackMult = (track && track.rewardMult) ? track.rewardMult : 1;
    var isEn = window.LANG && window.LANG.current === 'en';
    var repWord = isEn ? ' REP' : ' репутация';

    var placeMoneyAward = 0;
    var isDeadlyFin = (careerMode === 'deadly');
    var isHardFin = (careerMode === 'hardcore' || isDeadlyFin);
    syncAfkWarnHud(false);
    var isAfkFin = (reason !== 'WRECK' && isRaceAfk(place));
    if (reason === 'WRECK' || isAfkFin) {
      if (reason === 'WRECK') titleKey = 'wreckTitle';
      roundEarnedMoney = 0;
      roundDriftMoney = 0;
      roundPickupMoney = 0;
      roundKoMoney = 0;
      roundTrickMoney = 0;
      roundEarnedRep = 0;
      if (isDeadlyFin) deadlyWinStreak = 0;
    } else {
      if (window.ACHIEVEMENTS) {
        window.ACHIEVEMENTS.addStat('races', 1);
        if (place <= 3) window.ACHIEVEMENTS.addStat('podiums', 1);
        window.ACHIEVEMENTS.recordWinStreak(place === 1);
        if (place === 1) {
          window.ACHIEVEMENTS.addStat('wins', 1);
          if (player && player.hp / player.maxHp >= 0.8) window.ACHIEVEMENTS.addStat('perfectWins', 1);
        }
        if (isDeadlyFin) {
          window.ACHIEVEMENTS.addStat('deadlyRaces', 1);
          if (place <= 3) window.ACHIEVEMENTS.addStat('deadlyPodiums', 1);
          if (place === 1) {
            window.ACHIEVEMENTS.addStat('deadlyWins', 1);
            deadlyWinStreak++;
            if (deadlyWinStreak >= 3) window.ACHIEVEMENTS.addStat('deadlyStreak3', 1);
            if (player && player.hp / player.maxHp >= 0.70) window.ACHIEVEMENTS.addStat('deadlyCleanWins', 1);
          } else {
            deadlyWinStreak = 0;
          }
        }
      }
      if (place === 1) titleKey = 'winTitle';

      var unlockedNextDiff = 0;
      if (place === 1 && window.SDK && window.SDK.incTrackDiff) {
        unlockedNextDiff = window.SDK.incTrackDiff(selectedTrackIndex);
      }
      var repMult = (track && track.repMult) ? track.repMult : 1;
      var modeMoneyMult = isDeadlyFin ? 1.50 : (careerMode === 'hardcore' ? 1.35 : 1.0);
      var modeRepMult = isDeadlyFin ? 1.25 : 1.0;
      if (place <= 3) {
        var idx = place - 1;
        placeMoneyAward = Math.round(C.ECONOMY.PLACE_MONEY[idx] * trackMult * modeMoneyMult);
        roundEarnedMoney += placeMoneyAward;
        roundEarnedRep += Math.round(C.ECONOMY.PLACE_REP[idx] * repMult * modeRepMult);
      } else {
        // На Хардкоре и Смертельном 4+ место строго 0$ за место (остаются только собранные бонусы/дрифт).
        // На Стандарте — символические +50$ за участие.
        if (!isHardFin) {
          placeMoneyAward = 50;
          roundEarnedMoney += placeMoneyAward;
        } else {
          placeMoneyAward = 0;
        }
      }
    }

    /* AUTO_REPAIR_FINISH_V198 */
    resetAllInputs();
    var finCar = getSelectedCarConfig();
    var wasWreck = (reason === 'WRECK');
    var prevMoneyBeforeFin = Math.max(0, Math.round(Number(window.SDK.saveData.money) || 0));
    var grossRaceMoney = wasWreck
      ? 0
      : Math.max(0, Math.round(placeMoneyAward + roundPickupMoney + roundKoMoney + roundTrickMoney + roundDriftMoney));

    var finMaxHp = Math.max(1, window.SDK.getCarMaxHp(finCar));
    var minRaceHpRatio = (C.REPAIR && typeof C.REPAIR.MIN_HP_RATIO_TO_RACE === 'number') ? C.REPAIR.MIN_HP_RATIO_TO_RACE : 0.20;
    var finHpRaw = wasWreck
      ? finMaxHp
      : (player ? Math.max(1, Math.round(player.hp)) : window.SDK.getCarHp(finCar));
    var finHpRatio = finHpRaw / finMaxHp;
    var finHpPct = finHpRaw <= 0 ? 0 : Math.max(1, Math.min(100, Math.round(finHpRatio * 100)));
    var needsGarageRepair = (!wasWreck && finHpRatio < minRaceHpRatio);

    var autoRepairCost = 0;
    var finHpToSave = finHpRaw;
    if (!wasWreck && !isAfkFin && !needsGarageRepair && finHpRaw < finMaxHp) {
      var rCfgFin = C.REPAIR || { BASE_FULL_COST: 30, TIER_FULL_COST: 20 };
      var fullRepFin = rCfgFin.BASE_FULL_COST + (finCar.tier || 0) * rCfgFin.TIER_FULL_COST;
      var rawRepCost = Math.max(5, Math.round(fullRepFin * ((finMaxHp - finHpRaw) / finMaxHp)));
      var availForRep = prevMoneyBeforeFin + grossRaceMoney;
      autoRepairCost = Math.max(0, Math.min(availForRep, rawRepCost));
      finHpToSave = finMaxHp;
    }

    var netRaceMoney = grossRaceMoney - autoRepairCost;
    roundEarnedMoney = Math.max(0, netRaceMoney);

    /* TRACK_UNLOCK_BANNER_V195 */
    var prevRepBeforeFin = Number(window.SDK.saveData.rep) || 0;
    window.SDK.saveData.money = Math.max(0, Math.round(prevMoneyBeforeFin + netRaceMoney));
    window.SDK.saveData.rep = Math.max(0, Math.round(prevRepBeforeFin + roundEarnedRep));
    var newlyUnlockedTrackMsg = '';
    if (roundEarnedRep > 0 && window.TRACKS && Array.isArray(window.TRACKS.list)) {
      for (var uti = 0; uti < window.TRACKS.list.length; uti++) {
        var utr = window.TRACKS.list[uti];
        if (utr && utr.reqRep > prevRepBeforeFin && utr.reqRep <= window.SDK.saveData.rep) {
          var uClean = (isEn ? utr.nameEn : utr.nameRu).replace(/\s*[—–-]\s*(Трасса|Track)\s*/i, ' ');
          newlyUnlockedTrackMsg = (isEn ? 'New track unlocked: ' : 'Открыта новая трасса: ') + uClean + '!';
          if (typeof utr.biomeIndex === 'number') selectedBiomeIndex = utr.biomeIndex;
        }
      }
    }
    /* ACH_CLOUD_ORDER_V197 */
    window.SDK.setCarHp(finCar.id, finHpToSave);
    if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.check();
    window.SDK.saveAll(true);

    showOverlay('resultOverlay');
    if (typeof renderResultPodium === 'function') renderResultPodium((reason === 'WRECK' || isAfkFin) ? 0 : place);
    document.getElementById('resultTitle').textContent = window.LANG.t(titleKey);
    renderFinishSummary({
      mode: 'CAREER',
      isWreck: reason === 'WRECK',
      isAfk: isAfkFin,
      place: place,
      totalRacers: getTotalRacers(),
      timeSec: 0,
      isNewRec: false,
      placeMoney: placeMoneyAward,
      pickupMoney: roundPickupMoney,
      koMoney: roundKoMoney,
      trickMoney: roundTrickMoney,
      driftMoney: roundDriftMoney,
      autoRepairCost: autoRepairCost,
      autoRepairFromPct: finHpPct,
      netMoney: netRaceMoney,
      needsGarageRepair: needsGarageRepair,
      critHpPct: finHpPct,
      totalMoney: roundEarnedMoney,
      totalRep: roundEarnedRep,
      unlockedDiff: (typeof unlockedNextDiff !== 'undefined' && unlockedNextDiff > 1) ? unlockedNextDiff : 0,
      nextGoalText: newlyUnlockedTrackMsg,
      emptyHint: (reason !== 'WRECK' && place >= 4) ? (isEn ? (isHardFin ? 'Top-3 only (0$)' : 'Finish Top-3!') : (isHardFin ? 'Только Топ-3 (0$)' : 'Войди в Топ-3!')) : '',
      x2: false
    });
    /* X2_AVAIL_CAREER_V192 */
    var btnX2 = document.getElementById('btnX2Ad');
    var _canX2Career = roundEarnedMoney > 0 && reason !== 'WRECK' && (!window.SDK || !window.SDK.isRewardedAvailable || window.SDK.isRewardedAvailable());
    if (_canX2Career) btnX2.classList.remove('hidden');
    else btnX2.classList.add('hidden');
    if (window.SDK && typeof window.SDK.refreshRewardedAvailability === 'function') {
      window.SDK.refreshRewardedAvailability(roundEarnedMoney > 0 && reason !== 'WRECK' && !x2Used);
    }

    window._lastRaceWasWreck = wasWreck;

    var _finBiomeIdx = (track && track.biome && track.biome.id)
      ? ['forest', 'desert', 'winter', 'city', 'volcano'].indexOf(track.biome.id)
      : 0;
    if (typeof syncResultRepairButton === 'function') syncResultRepairButton();
    if (window.SDK.queueRoundEndAd) window.SDK.queueRoundEndAd({ reason: reason, mode: 'CAREER', biomeIndex: _finBiomeIdx });
  }

  // Процедурные мягкие спрайты дыма (создаются 1 раз в памяти — 0 лагов)
  function createSmokeSprite(r, g, b) {
    var c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    var gctx = c.getContext('2d');
    var blobs = [
      { x: 32, y: 32, rad: 22, a: 0.45 },
      { x: 24, y: 28, rad: 15, a: 0.32 },
      { x: 40, y: 30, rad: 16, a: 0.30 },
      { x: 32, y: 40, rad: 15, a: 0.28 }
    ];
    for (var i = 0; i < blobs.length; i++) {
      var bl = blobs[i];
      var gr = gctx.createRadialGradient(bl.x, bl.y, 2, bl.x, bl.y, bl.rad);
      gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',' + bl.a + ')');
      gr.addColorStop(0.55, 'rgba(' + r + ',' + g + ',' + b + ',' + (bl.a * 0.45) + ')');
      gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
      gctx.fillStyle = gr;
      gctx.beginPath();
      gctx.arc(bl.x, bl.y, bl.rad, 0, Math.PI * 2);
      gctx.fill();
    }
    return c;
  }
  var smokeTexLight = createSmokeSprite(232, 238, 245);
  var smokeTexDark  = createSmokeSprite(42, 46, 52);

  function spawnSmoke(x, y, kind, vxBase, vyBase) {
    if (particles.length > 42) return;
    var isDark = (kind === 'damage');
    var a = Math.random() * Math.PI * 2;
    var spd = isDark ? (14 + Math.random() * 24) : (10 + Math.random() * 22);
    var life = isDark ? (0.65 + Math.random() * 0.35) : (0.42 + Math.random() * 0.25);
    particles.push({
      isSmoke: true,
      smokeKind: kind,
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: (vxBase || 0) * 0.18 + Math.cos(a) * spd,
      vy: (vyBase || 0) * 0.18 + Math.sin(a) * spd,
      size: isDark ? (14 + Math.random() * 6) : (11 + Math.random() * 5),
      grow: isDark ? 34 : 26,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 2.4,
      life: life,
      maxLife: life
    });
  }

  function spawnParticles(x, y, color, count, speed, size, life) {
    if (particles.length >= 150) return;
    if (particles.length > 95 && count > 6) count = Math.ceil(count * 0.5);
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var s = Math.random() * speed;
      particles.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        color: color, size: size * (0.6 + Math.random() * 0.8),
        life: life, maxLife: life
      });
    }
  }

  function keepOnSprintTrack(car) {
    var pts = track.points;
    if (track.isCircuit) {
      var n = pts.length;
      var bestDistSqC = Infinity;
      var bestProjXC = car.x, bestProjYC = car.y;
      var bestSegC = car.segIndex, bestTC = 0;
      for (var off = -10; off <= 14; off++) {
        var idxA = (car.segIndex + off + n) % n;
        var idxB = (idxA + 1) % n;
        var pa = pts[idxA], pb = pts[idxB];
        var abxC = pb.x - pa.x, abyC = pb.y - pa.y;
        var lSqC = abxC * abxC + abyC * abyC;
        var tC = lSqC > 0 ? ((car.x - pa.x) * abxC + (car.y - pa.y) * abyC) / lSqC : 0;
        if (tC < 0) tC = 0; else if (tC > 1) tC = 1;
        var pxC = pa.x + abxC * tC, pyC = pa.y + abyC * tC;
        var dSqC = (car.x - pxC) * (car.x - pxC) + (car.y - pyC) * (car.y - pyC);
        if (dSqC < bestDistSqC) {
          bestDistSqC = dSqC; bestProjXC = pxC; bestProjYC = pyC; bestSegC = idxA; bestTC = tC;
        }
      }
      var prevSegC = car.segIndex;
      car.segIndex = bestSegC;

      if (bestSegC > n * 0.25 && bestSegC < n * 0.50) car.cp1 = true;
      if (car.cp1 && bestSegC > n * 0.58 && bestSegC < n * 0.85) car.cp2 = true;

      // Пересечение линии старт/финиш после прохождения круга
      if (prevSegC > n * 0.82 && bestSegC < n * 0.18 && car.cp1 && car.cp2) {
        car.cp1 = false;
        car.cp2 = false;
        car.lap = (car.lap || 1) + 1;
        if (car.lap > track.totalLaps) {
          car.finished = true;
          finishCircuitRace();
          return;
        } else {
          var isRuLap = !window.LANG || window.LANG.current === 'ru';
          var lapMsg = (car.lap === track.totalLaps)
            ? (isRuLap ? 'ФИНАЛЬНЫЙ КРУГ!' : 'FINAL LAP!')
            : ((isRuLap ? 'КРУГ ' : 'LAP ') + car.lap + '/' + track.totalLaps);
          addFloatText(car.x, car.y - 26, lapMsg, '#ffd447');
          if (window.AUDIO && window.AUDIO.playPickup) window.AUDIO.playPickup();
        }
      }

      var curLapFrac = (bestSegC + bestTC) / n;
      car.progress = Math.min(1, ((car.lap || 1) - 1 + curLapFrac) / track.totalLaps);
      car.rawDist = car.progress * track.finishDist;

      /* WALL_ESCAPE_V162: мягкое скольжение вдоль борта (Кольцо) */
      var maxOffC = track.halfWidth - C.COMBAT.CAR_RADIUS;
      var distCC = Math.sqrt(bestDistSqC);
      if (distCC > maxOffC && distCC > 0.001) {
        var nxC = (car.x - bestProjXC) / distCC;
        var nyC = (car.y - bestProjYC) / distCC;
        car.x = bestProjXC + nxC * maxOffC;
        car.y = bestProjYC + nyC * maxOffC;
        car.wallContactTimer = 0.22;
        car.wallNx = nxC;
        car.wallNy = nyC;
        var pCurC = pts[bestSegC];
        var pNxtC = pts[(bestSegC + 1) % n];
        var roadAngC = Math.atan2(pNxtC.y - pCurC.y, pNxtC.x - pCurC.x);
        var intoWallC = Math.cos(car.angle) * nxC + Math.sin(car.angle) * nyC;
        if (intoWallC > 0.08 && !(car.isPlayer && raceIdleTimer >= 5.5)) {
          var diffRoadC = Math.atan2(Math.sin(roadAngC - car.angle), Math.cos(roadAngC - car.angle));
          car.angle += diffRoadC * Math.min(0.22, 0.09 + intoWallC * 0.09);
        }
        var vnC = car.vx * nxC + car.vy * nyC;
        if (vnC > 0) {
          var bounceC = vnC > 90 ? 1.12 : 1.02;
          car.vx -= nxC * vnC * bounceC;
          car.vy -= nyC * vnC * bounceC;
          var dampC = vnC > 90 ? 0.95 : 0.992;
          car.vx *= dampC;
          car.vy *= dampC;
          if (vnC > 70) { spawnParticles(car.x, car.y, '#f1c40f', 3, 90, 3, 0.2); if (car.isPlayer && vnC > 105 && window.AUDIO && window.AUDIO.playWallBump) window.AUDIO.playWallBump(); }
        }
      }
      return;
    }
    var startI = Math.max(0, car.segIndex - 6);
    var endI = Math.min(pts.length - 2, car.segIndex + 12);

    var bestDistSq = Infinity;
    var bestProjX = car.x;
    var bestProjY = car.y;
    var bestSeg = car.segIndex;
    var bestT = 0;

    for (var i = startI; i <= endI; i++) {
      var a = pts[i];
      var b = pts[i + 1];
      var abx = b.x - a.x;
      var aby = b.y - a.y;
      var lenSq = abx * abx + aby * aby;
      var t = lenSq > 0 ? ((car.x - a.x) * abx + (car.y - a.y) * aby) / lenSq : 0;
      if (t < 0) t = 0;
      if (t > 1) t = 1;

      var px = a.x + abx * t;
      var py = a.y + aby * t;
      var dSq = (car.x - px) * (car.x - px) + (car.y - py) * (car.y - py);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestProjX = px;
        bestProjY = py;
        bestSeg = i;
        bestT = t;
      }
    }

    car.segIndex = bestSeg;
    var curDist = pts[bestSeg].dist + (pts[bestSeg + 1].dist - pts[bestSeg].dist) * bestT;
    car.rawDist = curDist;
    car.progress = Math.min(1, curDist / track.finishDist);

    /* WALL_ESCAPE_V162: мягкое скольжение вдоль борта (Карьера) */
    var maxOffset = track.halfWidth - C.COMBAT.CAR_RADIUS;
    var distFromCenter = Math.sqrt(bestDistSq);

    if (distFromCenter > maxOffset && distFromCenter > 0.001) {
      var nx = (car.x - bestProjX) / distFromCenter;
      var ny = (car.y - bestProjY) / distFromCenter;
      car.x = bestProjX + nx * maxOffset;
      car.y = bestProjY + ny * maxOffset;
      car.wallContactTimer = 0.22;
      car.wallNx = nx;
      car.wallNy = ny;
      var pCurS = pts[bestSeg];
      var pNxtS = pts[Math.min(pts.length - 1, bestSeg + 1)];
      var roadAngS = Math.atan2(pNxtS.y - pCurS.y, pNxtS.x - pCurS.x);
      var intoWallS = Math.cos(car.angle) * nx + Math.sin(car.angle) * ny;
      if (intoWallS > 0.08 && !(car.isPlayer && raceIdleTimer >= 5.5)) {
        var diffRoadS = Math.atan2(Math.sin(roadAngS - car.angle), Math.cos(roadAngS - car.angle));
        car.angle += diffRoadS * Math.min(0.22, 0.09 + intoWallS * 0.09);
      }

      var vn = car.vx * nx + car.vy * ny;
      if (vn > 0) {
        var bounceS = vn > 90 ? 1.12 : 1.02;
        car.vx -= nx * vn * bounceS;
        car.vy -= ny * vn * bounceS;
        var dampS = vn > 90 ? 0.95 : 0.992;
        car.vx *= dampS;
        car.vy *= dampS;
        if (vn > 70) { spawnParticles(car.x, car.y, '#f1c40f', 3, 90, 3, 0.2); if (car.isPlayer && vn > 105 && window.AUDIO && window.AUDIO.playWallBump) window.AUDIO.playWallBump(); }
      }
    }

    if (curDist >= track.finishDist && !car.finished && !car.isPolice) {
      car.finished = true;
      raceFinishOrder++;
      car.finishRank = raceFinishOrder;
      if (car.isPlayer) finishRace('FINISH');
    }
  }

  function updateCarPhysics(car, dt, steer, gas, brake, useNitro) {
    if (car.respawnBlink > 0) {
      car.respawnBlink = Math.max(0, car.respawnBlink - dt);
      if (car.respawnBlink <= 0) car.landGrace = Math.max(car.landGrace || 0, 0.75);
    }
    if (car.landGrace > 0) {
      car.landGrace = Math.max(0, car.landGrace - dt);
    }

    if (car.fallingTimer > 0) {
      car.fallingTimer -= dt;
      car.vx *= Math.pow(0.03, dt);
      car.vy *= Math.pow(0.03, dt);
      car.x += car.vx * dt;
      car.y += car.vy * dt;
      if (car.fallGap) {
        var fg = car.fallGap;
        var frx = car.x - fg.cx;
        var fry = car.y - fg.cy;
        var falong = frx * fg.fx + fry * fg.fy;
        if (falong > fg.halfLen) {
          var ex1 = falong - fg.halfLen;
          car.x -= fg.fx * ex1;
          car.y -= fg.fy * ex1;
        } else if (falong < -fg.halfLen) {
          var ex2 = falong + fg.halfLen;
          car.x -= fg.fx * ex2;
          car.y -= fg.fy * ex2;
        }
      }
      /* RAMP_GAP_FIX_V161: честный респаун без форы и телепорта вперёд */
      if (car.fallingTimer <= 0) {
        car.fallGap = null;
        car.airLaunchSpeed = 0;
        var baseIdx = Math.min(track.finishIndex - 2, car.respawnSeg);
        var maxLat = Math.max(24, track.halfWidth - 46);
        var latStep = Math.min(68, maxLat);
        var candSlots = [
          { segOff: 0, lat: 0 },
          { segOff: 0, lat: -latStep },
          { segOff: 0, lat: latStep },
          { segOff: 0, lat: -latStep * 0.5 },
          { segOff: 0, lat: latStep * 0.5 }
        ];
        var allCarsR = [player].concat(bots);
        var bestSlot = null;
        var bestMinD = -1;
        for (var cs = 0; cs < candSlots.length; cs++) {
          var sIdx = Math.min(track.finishIndex - 2, baseIdx + candSlots[cs].segOff);
          var pA = track.points[sIdx];
          var pB = track.points[sIdx + 1];
          var sAng = Math.atan2(pB.y - pA.y, pB.x - pA.x);
          var sNx = -Math.sin(sAng), sNy = Math.cos(sAng);
          var cx = pA.x + sNx * candSlots[cs].lat;
          var cy = pA.y + sNy * candSlots[cs].lat;
          var nearest = Infinity;
          for (var ac = 0; ac < allCarsR.length; ac++) {
            var oc = allCarsR[ac];
            if (!oc || oc === car || oc.wrecked || oc.fallingTimer > 0) continue;
            var dOc = Math.hypot(oc.x - cx, oc.y - cy);
            if (dOc < nearest) nearest = dOc;
          }
          if (nearest >= 105) {
            bestSlot = { x: cx, y: cy, angle: sAng, seg: sIdx };
            break;
          }
          if (nearest > bestMinD) {
            bestMinD = nearest;
            bestSlot = { x: cx, y: cy, angle: sAng, seg: sIdx };
          }
        }
        car.x = bestSlot.x;
        car.y = bestSlot.y;
        car.angle = bestSlot.angle;
        car.vx = Math.cos(bestSlot.angle) * 55;
        car.vy = Math.sin(bestSlot.angle) * 55;
        car.z = 0;
        car.vz = 0;
        car.segIndex = bestSlot.seg;
        car.rawDist = track.points[bestSlot.seg].dist;
        car.progress = Math.min(1, car.rawDist / track.finishDist);
        car.respawnBlink = 2.0;
        car.landGrace = 0.75;
      }
      return;
    }

    if (car.wrecked) {
      car.vx *= Math.pow(0.2, dt);
      car.vy *= Math.pow(0.2, dt);
      car.x += car.vx * dt;
      car.y += car.vy * dt;
      return;
    }

    if (car.z > 0 || car.vz > 0) {
      car.z += car.vz * dt;
      car.vz -= 700 * dt;
      if (car.z <= 0) {
        car.z = 0;
        car.vz = 0;
        car.airLaunchSpeed = 0;
        car.landGrace = Math.max(car.landGrace || 0, 0.55);
        if (car.isPlayer && window.AUDIO && window.AUDIO.playLand) window.AUDIO.playLand();
        if (car.isPlayer && car.airRewarded) {
          car.airRewarded = false;
          var airBonus = 30;
          roundTrickMoney += airBonus;
          roundEarnedMoney += airBonus;
          addFloatText(car.x, car.y - 20, ((window.LANG && window.LANG.current === 'en') ? 'AIR TIME! +' : 'В ВОЗДУХЕ! +') + airBonus + '$', '#f1c40f');
        }
      }
    }

    var hpRatio = car.hp / car.maxHp;
    var speedMult = (hpRatio <= C.PLAYER.CRIT_HP_RATIO)
      ? (car.isPlayer ? C.PLAYER.CRIT_SPEED_MULT : C.BOTS.CRIT_SPEED_MULT)
      : 1;

    var wasUsingNitro = !!car.usingNitro;
    car.usingNitro = false;
    var curMaxSpeed = car.maxSpeed * speedMult;
    var curAccel = C.PLAYER.ACCEL;
    var nitroBonus = C.PLAYER.NITRO_BONUS + (car.isPlayer ? (window.SDK.getCarUpgrades(getSelectedCarConfig().id).nitro || 0) * C.UPGRADES.nitro.bonusPerLvl : 0);

    /* TOUCH_NITRO_PHYS_V198 */
    var canBurnNitro = (car.nitro > 5 || (wasUsingNitro && car.nitro > 0) || (car.isPlayer && uiCtrl.nitro && car.nitro > 0));
    if (useNitro && canBurnNitro && gas > 0) {
      car.usingNitro = true;
      if (car.isPlayer && !wasUsingNitro && window.AUDIO && window.AUDIO.playNitroWhoosh) {
        window.AUDIO.playNitroWhoosh();
      }
      curMaxSpeed += nitroBonus;
      curAccel *= 1.7;
      car.nitro = Math.max(0, car.nitro - C.PLAYER.NITRO_DRAIN * dt);
      if (Math.random() < 0.35 && particles.length < 65) {
        var exX = car.x - Math.cos(car.angle) * 44;
        var exY = car.y - Math.sin(car.angle) * 44;
        spawnParticles(exX, exY, '#00e5ff', 1, 45, 3.2, 0.16);
      }
    } else if (!(car.isPlayer && uiCtrl.nitro)) {
      car.nitro = Math.min(100, car.nitro + C.PLAYER.NITRO_REGEN * dt);
    }

    if (car.wallContactTimer > 0) {
      car.wallContactTimer = Math.max(0, car.wallContactTimer - dt);
    }
    var nearWall = car.wallContactTimer > 0;
    if (car.isPlayer && nearWall && Math.abs(steer) < 0.1) {
      car.wallGrindTime = (car.wallGrindTime || 0) + dt;
      if (state === 'PLAYING' && !car.wrecked) raceWallGrindTotal += dt;
      if (car.wallGrindTime > 0.65) {
        curMaxSpeed *= 0.48;
      }
    } else {
      car.wallGrindTime = 0;
    }

    // Передний привод: плавный угол передних колёс + быстрый отклик при выруливании от борта
    var curSteer = steer;
    if (car.isPlayer) {
      var steerLerpRate = nearWall ? 10.0 : 5.2;
      car.steerAngle = (car.steerAngle || 0) + (steer - (car.steerAngle || 0)) * Math.min(1, dt * steerLerpRate);
      curSteer = car.steerAngle * 0.72;
    }

    var speed = Math.hypot(car.vx, car.vy);
    if (speed > 20 || nearWall) {
      var fx0 = Math.cos(car.angle);
      var fy0 = Math.sin(car.angle);
      var fwdVel0 = car.vx * fx0 + car.vy * fy0;
      var dirSign = (fwdVel0 < -5) ? -1 : 1;
      var fwdFactor = nearWall ? Math.max(0.78, Math.min(1, speed / 170)) : Math.min(1, speed / 170);
      var turnMult = car.isPlayer ? 0.62 : 1.0;
      var steeringAwayFromWall = false;
      if (nearWall && Math.abs(steer) > 0.1) {
        var wnx = car.wallNx || 0;
        var wny = car.wallNy || 0;
        var curInto = fx0 * wnx + fy0 * wny;
        var testAng = car.angle + steer * dirSign * 0.15;
        var nxtInto = Math.cos(testAng) * wnx + Math.sin(testAng) * wny;
        if (nxtInto < curInto) {
          steeringAwayFromWall = true;
          turnMult = car.isPlayer ? 1.05 : 1.25;
        }
      }
      car.angle += curSteer * dirSign * C.PLAYER.TURN_SPEED * turnMult * dt * fwdFactor;
      if (steeringAwayFromWall) {
        car.vx -= (car.wallNx || 0) * 145 * dt;
        car.vy -= (car.wallNy || 0) * 145 * dt;
      } else if (car.isPlayer && gas > 0 && fwdVel0 > 10) {
        var pull = curSteer * fwdFactor * 75 * dt;
        car.vx += -Math.sin(car.angle) * pull;
        car.vy += Math.cos(car.angle) * pull;
      }
    }

    var fx = Math.cos(car.angle);
    var fy = Math.sin(car.angle);

    if (car.z <= 2) {
      if (gas > 0) { car.vx += fx * curAccel * gas * dt; car.vy += fy * curAccel * gas * dt; }
      if (brake > 0) { car.vx -= fx * C.PLAYER.BRAKE * dt; car.vy -= fy * C.PLAYER.BRAKE * dt; }
    }

    var forwardVel = car.vx * fx + car.vy * fy;
    var sideX = -fy;
    var sideY = fx;
    var sideVel = car.vx * sideX + car.vy * sideY;

    if (car.z <= 2 && (Math.abs(sideVel) > 55 || (brake > 0 && speed > 180))) {
      var rx = car.x - fx * 16;
      var ry = car.y - fy * 16;
      if (car.lastSkidX !== null) {
        var sdx = rx - car.lastSkidX, sdy = ry - car.lastSkidY;
        if (sdx * sdx + sdy * sdy >= 100) {
          skidMarks.push({
            x1: car.lastSkidX + sideX * 10, y1: car.lastSkidY + sideY * 10,
            x2: rx + sideX * 10, y2: ry + sideY * 10
          });
          skidMarks.push({
            x1: car.lastSkidX - sideX * 10, y1: car.lastSkidY - sideY * 10,
            x2: rx - sideX * 10, y2: ry - sideY * 10
          });
          if (skidMarks.length > 110) skidMarks.splice(0, 2);
          car.lastSkidX = rx;
          car.lastSkidY = ry;
        }
      } else {
        car.lastSkidX = rx;
        car.lastSkidY = ry;
      }
      // Оптимизированный дым дрифта (чередуем колёса — красиво и без просадок FPS)
      if (Math.random() < 0.34) {
        car._smokeSide = (car._smokeSide || 1) * -1;
        var wheelOff = (car.bodyType === 'monster') ? 26 : 14;
        spawnSmoke(rx + sideX * wheelOff * car._smokeSide, ry + sideY * wheelOff * car._smokeSide, 'drift', -car.vx * 0.12, -car.vy * 0.12);
      }
      // Сбалансированное начисление за дрифт (без хака: +4$/+6$ с лимитом за заезд)
      if (car.isPlayer && state === 'PLAYING' && Math.abs(sideVel) > 68 && speed > 145 && !(car.wallContactTimer > 0 && Math.abs(steer) < 0.1)) {
        car.driftAcc = (car.driftAcc || 0) + dt;
        if (car.driftAcc >= 0.85) {
          car.driftAcc = 0;
          var maxDriftCap = (track && track.isCircuit) ? 65 : 50;
          var stepCash = (Math.abs(sideVel) > 130) ? 6 : 4;
          var addCash = Math.max(0, Math.min(stepCash, maxDriftCap - roundDriftMoney));
          if (window.ACHIEVEMENTS) {
            window.ACHIEVEMENTS.addStat('drifts', 1);
            if (addCash > 0) window.ACHIEVEMENTS.addStat('driftCash', addCash);
          }
          if (addCash > 0) {
            roundDriftMoney += addCash;
            roundEarnedMoney += addCash;
            var isEnDr = window.LANG && window.LANG.current === 'en';
            addFloatText(car.x, car.y - 24, (isEnDr ? 'DRIFT +' : 'ДРИФТ +') + addCash + '$', '#00e5ff');
          }
        }
      }
    } else {
      car.lastSkidX = null;
      car.lastSkidY = null;
      if (car.driftAcc) car.driftAcc = Math.max(0, car.driftAcc - dt * 1.5);
    }

    // Управляемый дрифт: при повороте заднюю ось слегка несёт
    /* WEATHER_PHYSICS_V58 */
    var baseGrip = track ? track.biome.driftGrip : C.PLAYER.DRIFT_GRIP;
    if (track && car.z <= 2) {
      if (track.biome.id === 'desert') {
        baseGrip *= 0.91;
        if (gas > 0 && speed > 40 && speed < curMaxSpeed * 0.75) {
          forwardVel *= (1 - 0.14 * dt); // лёгкая пробуксовка на песке
          if (Math.random() < 0.18 && particles.length < 52) {
            spawnParticles(car.x - fx * 22, car.y - fy * 22, '#d8b272', 1, 55, 3.2, 0.28);
          }
        }
      } else if (track.hasRain) {
        baseGrip *= 0.83; // мокрый асфальт в городе — сильнее занос
      }
      if (track.surfacePatches && track.surfacePatches.length) {
        for (var spI = 0; spI < track.surfacePatches.length; spI++) {
          var sp = track.surfacePatches[spI];
          var sdx = car.x - sp.x, sdy = car.y - sp.y;
          var sLim = sp.r + 22;
          if (sdx * sdx + sdy * sdy < sLim * sLim) {
            if (sp.kind === 'ice') {
              baseGrip *= 0.36; // гололёд — резкое скольжение
            } else if (sp.kind === 'puddle') {
              baseGrip *= 0.60; // лужа — аквапланирование + брызги
              if (speed > 110 && Math.random() < 0.35 && particles.length < 56) {
                spawnParticles(car.x - fx * 16, car.y - fy * 16, '#9edcff', 2, 95, 2.8, 0.24);
              }
            } else if (sp.kind === 'sand') {
              baseGrip *= 0.76; // песчаный нанос — сильнее пробуксовка
              forwardVel *= (1 - 0.32 * dt);
              if (speed > 70 && Math.random() < 0.32 && particles.length < 56) {
                spawnParticles(car.x - fx * 20, car.y - fy * 20, '#e3be7e', 2, 75, 3.5, 0.30);
              }
            }
            break;
          }
        }
      }
    }
    if (car.z <= 2) {
      var grip = (car.isPlayer && Math.abs(curSteer) > 0.15) ? baseGrip * 0.52 : baseGrip * 0.85;
      sideVel *= Math.pow(1 - grip, dt * 8);
      forwardVel *= Math.max(0, 1 - C.PLAYER.FRICTION * dt * (gas > 0.5 ? 0.25 : 1));
    }

    /* VOLCANO_HILLS_PHYSICS_V67 */
    car.hillZ = 0;
    if (track && track.hills && track.hills.length && car.fallingTimer <= 0) {
      var activeHill = null;
      for (var hi = 0; hi < track.hills.length; hi++) {
        var hObj = track.hills[hi];
        if (car.segIndex >= hObj.startSeg && car.segIndex <= hObj.endSeg) {
          activeHill = hObj;
          break;
        }
      }
      if (activeHill) {
        var stp = activeHill.steepness || 1.0;
        if (car.segIndex <= activeHill.crestSeg) {
          // Крутой подъём вверх
          var upSpan = Math.max(1, activeHill.crestSeg - activeHill.startSeg);
          var uProg = Math.max(0, Math.min(1, (car.segIndex - activeHill.startSeg) / upSpan));
          car.hillZ = Math.sin(uProg * Math.PI * 0.5) * 46 * stp;
          if (forwardVel > 90) {
            forwardVel -= 135 * stp * dt;
          }
          // Отрыв с вершины горки на высокой скорости
          if (car.segIndex >= activeHill.crestSeg - 1 && speed > 195 && car.z <= 4 && car.vz <= 15) {
            car.vz = 215 + speed * 0.30;
            car.z = 5;
            car.airRewarded = true;
            if (car.isPlayer && window.AUDIO) {
              window.AUDIO.playJump();
            }
          }
        } else {
          // Сверхкрутой спуск вниз («американские горки»)
          var dnSpan = Math.max(1, activeHill.endSeg - activeHill.crestSeg);
          var dProg = Math.max(0, Math.min(1, (car.segIndex - activeHill.crestSeg) / dnSpan));
          car.hillZ = Math.cos(dProg * Math.PI * 0.5) * 46 * stp - Math.sin(dProg * Math.PI) * 16;
          forwardVel += 290 * stp * dt;
          curMaxSpeed *= (1 + 0.16 * stp);
        }
      }
    }

    var effMaxSpd = (car.z > 2 && car.airLaunchSpeed) ? Math.max(curMaxSpeed, car.airLaunchSpeed) : curMaxSpeed;
    if (forwardVel > effMaxSpd) forwardVel = effMaxSpd;
    if (forwardVel < -140) forwardVel = -140;

    car.vx = fx * forwardVel + sideX * sideVel;
    car.vy = fy * forwardVel + sideY * sideVel;

    car.x += car.vx * dt;
    car.y += car.vy * dt;
    var moveDist = Math.hypot(car.vx * dt, car.vy * dt);
    if (!car.wrecked && moveDist > 0.05) {
      car.wheelSpin = ((car.wheelSpin || 0) + moveDist * 0.14) % 18;
    }

    keepOnSprintTrack(car);

    if (hpRatio < 0.35) {
      car.smokeTimer -= dt;
      if (car.smokeTimer <= 0) {
        car.smokeTimer = hpRatio < 0.2 ? 0.055 : 0.085;
        var hoodX = car.x + Math.cos(car.angle) * 18;
        var hoodY = car.y + Math.sin(car.angle) * 18;
        spawnSmoke(hoodX, hoodY, 'damage', -car.vx * 0.12, -car.vy * 0.12);
        if (hpRatio < 0.22 && Math.random() < 0.28) {
          spawnParticles(hoodX, hoodY, '#ff9f1a', 1, 65, 3, 0.25);
        }
      }
    }
  }

  function handleCollisions(dt) {
 var all = [player].concat(bots);
 var CAR_R = 34;
 var i, j, u, v;
 function getCarR(car) {
   if (!car) return 34;
   if (car.bodyType === 'monster') return 60;
   if (car.bodyType === 'buggy') return 40;
   return 34;
 }
 function getCarHalfLen(car) {
   if (!car) return 42;
   if (car.bodyType === 'monster') return 50;
   if (car.bodyType === 'buggy') return 46;
   return 42;
 }
 function capsule(car) {
   var fx = Math.cos(car.angle), fy = Math.sin(car.angle);
   var hl = getCarHalfLen(car);
   return [
     [car.x + fx * hl, car.y + fy * hl],
     [car.x, car.y],
     [car.x - fx * hl, car.y - fy * hl]
   ];
 }
 for (i = 0; i < all.length; i++) {
   if (all[i].bumpCd > 0) all[i].bumpCd = Math.max(0, all[i].bumpCd - dt);
   if (all[i].ramStun > 0) all[i].ramStun = Math.max(0, all[i].ramStun - dt);
   if (all[i].oilCd > 0) all[i].oilCd = Math.max(0, all[i].oilCd - dt);
   if (all[i].rampCd > 0) all[i].rampCd = Math.max(0, all[i].rampCd - dt);
 }
 for (i = 0; i < track.obstacles.length; i++) {
   if (track.obstacles[i].hitCd > 0) track.obstacles[i].hitCd = Math.max(0, track.obstacles[i].hitCd - dt);
 }
 for (i = 0; i < track.hazards.length; i++) {
   if (track.hazards[i].hitCd > 0) track.hazards[i].hitCd = Math.max(0, track.hazards[i].hitCd - dt);
 }
 /* WRECK_SOLID_BARRIER_V154 */
 for (i = 0; i < all.length; i++) {
   var a = all[i];
   if (a.fallingTimer > 0 || a.z > 15 || a.respawnBlink > 0) continue;
   for (j = i + 1; j < all.length; j++) {
     var b = all[j];
     if (b.fallingTimer > 0 || b.z > 15 || b.respawnBlink > 0) continue;
     /* FPS_BROADPHASE_V163: быстрый фильтр далёких машин */
     var minD = getCarR(a) + getCarR(b);
     var roughCarD = minD + 110;
     if (Math.abs(a.x - b.x) > roughCarD || Math.abs(a.y - b.y) > roughCarD) continue;
     var pa = capsule(a), pb = capsule(b);
     var best = minD, bx = 0, by = 0, hit = false, hx = 0, hy = 0;
     for (u = 0; u < 3; u++) {
       for (v = 0; v < 3; v++) {
         var dx = pb[v][0] - pa[u][0], dy = pb[v][1] - pa[u][1];
         var d = Math.hypot(dx, dy);
         if (d < best) { best = d; bx = dx; by = dy; hit = true; hx = (pa[u][0] + pb[v][0]) * 0.5; hy = (pa[u][1] + pb[v][1]) * 0.5; }
       }
     }
     if (!hit) continue;
     var nx = best > 0.001 ? bx / best : 1;
     var ny = best > 0.001 ? by / best : 0;
     if (a.wrecked || b.wrecked) {
       var overlapW = (minD - best) + 0.6;
       if (a.wrecked && b.wrecked) {
         a.x -= nx * overlapW * 0.5; a.y -= ny * overlapW * 0.5;
         b.x += nx * overlapW * 0.5; b.y += ny * overlapW * 0.5;
         continue;
       }
       var wrk = a.wrecked ? a : b;
       var alv = a.wrecked ? b : a;
       var dirToAlv = (alv === b) ? 1 : -1;
       var pushWrkRatio = alv.smashObstacles ? 0.62 : 0.24;
       var pushAlvRatio = 1 - pushWrkRatio;
       alv.x += nx * dirToAlv * overlapW * pushAlvRatio;
       alv.y += ny * dirToAlv * overlapW * pushAlvRatio;
       wrk.x -= nx * dirToAlv * overlapW * pushWrkRatio;
       wrk.y -= ny * dirToAlv * overlapW * pushWrkRatio;

       var vnW = (alv.vx - wrk.vx) * (nx * dirToAlv) + (alv.vy - wrk.vy) * (ny * dirToAlv);
       if (vnW < 0) {
         var impW = -vnW;
         var bounceAlv = alv.smashObstacles ? Math.min(115, impW * 0.32) : Math.min(220, Math.max(85, impW * 0.68));
         var shoveWrk = alv.smashObstacles ? Math.min(260, Math.max(120, impW * 0.72)) : Math.min(130, impW * 0.34);
         alv.vx = alv.vx * (alv.smashObstacles ? 0.88 : 0.74) + nx * dirToAlv * bounceAlv;
         alv.vy = alv.vy * (alv.smashObstacles ? 0.88 : 0.74) + ny * dirToAlv * bounceAlv;
         wrk.vx -= nx * dirToAlv * shoveWrk;
         wrk.vy -= ny * dirToAlv * shoveWrk;

         if (alv.bumpCd <= 0 && impW > 65) {
           alv.bumpCd = 0.65;
           spawnParticles(hx, hy, '#ffd166', 7, 165, 3.6, 0.28);
           spawnParticles(hx, hy, '#ff6b35', 4, 120, 3.0, 0.22);
           if (!alv.smashObstacles) {
             applyDamage(alv, alv.isPlayer ? Math.min(5, Math.max(2, impW * 0.018)) : Math.min(7, Math.max(3, impW * 0.024)), null);
           }
           if (alv.isPlayer) {
             triggerShake(0.12, alv.smashObstacles ? 5 : 8);
             window.AUDIO.playCrash(Math.max(0.35, Math.min(0.80, impW / 260)));
           }
         }
       }
       continue;
     }
     var softSep = (a.landGrace > 0 || b.landGrace > 0);
     var sep = softSep ? Math.min(10, (minD - best) * 0.28 + 0.5) : ((minD - best) * 0.5 + 0.5);
     a.x -= nx * sep; a.y -= ny * sep;
     b.x += nx * sep; b.y += ny * sep;
     if (softSep) {
       a.vx -= nx * 28; a.vy -= ny * 28;
       b.vx += nx * 28; b.vy += ny * 28;
       continue;
     }
     if (a.bumpCd > 0 || b.bumpCd > 0) continue;
     var relSpeed = Math.hypot(a.vx - b.vx, a.vy - b.vy);
     var isCop = !!(a.isPolice || b.isPolice);
     if (relSpeed < (isCop ? 40 : C.COMBAT.MIN_IMPACT_SPEED)) continue;
     spawnParticles(hx, hy, '#ffd166', isCop ? 14 : 9, 190, 4, 0.32);
     spawnParticles(hx, hy, '#ff6b35', 5, 140, 3, 0.25);
     if (isCop) {
       var cop = a.isPolice ? a : b;
       var oth = a.isPolice ? b : a;
       var s = (cop === a) ? 1 : -1;
       cop.vx = cop.vx * 0.22 - nx * s * 300;
       cop.vy = cop.vy * 0.22 - ny * s * 300;
       oth.vx = oth.vx * 0.85 + nx * s * 170;
       oth.vy = oth.vy * 0.85 + ny * s * 170;
       cop.bumpCd = 1.35; cop.ramStun = 1.5;
       oth.bumpCd = 1.35;
       if (oth.isPlayer) {
         /* POLICE_PLAYER_EDGE_V206 */
         var copHitDmg = (14.5 + Math.min(10.0, relSpeed * 0.035)) * oth.ramMult * (oth.usingNitro ? 1.55 : 1);
         applyDamage(oth, 6.0 * cop.ramMult, cop);
         applyDamage(cop, copHitDmg, oth);
         triggerShake(0.2, 12); window.AUDIO.playCrash(0.8);
       } else {
         applyDamage(oth, 3.2 * cop.ramMult, cop);
         applyDamage(cop, 5.5 * oth.ramMult, oth);
       }
     } else if (!a.isPlayer && !b.isPlayer) {
       var bSpdA = Math.hypot(a.vx, a.vy), bSpdB = Math.hypot(b.vx, b.vy);
       a.vx = a.vx * 0.78 - nx * 130; a.vy = a.vy * 0.78 - ny * 130;
       b.vx = b.vx * 0.78 + nx * 130; b.vy = b.vy * 0.78 + ny * 130;
       a.bumpCd = 1.20; b.bumpCd = 1.20;
       a.botRamTimer = 0; b.botRamTimer = 0;
       var heavyBotFight = ((a.tier || 0) >= 2 && (b.tier || 0) >= 2);
       var bDmgScale = heavyBotFight ? 0.58 : 0.18;
       var bBaseDmg = relSpeed * C.COMBAT.DAMAGE_MULT * 0.6 * bDmgScale;
       var bDmgA = bBaseDmg * b.ramMult;
       var bDmgB = bBaseDmg * a.ramMult;
       if (bSpdA > bSpdB) bDmgA *= 0.55; else bDmgB *= 0.55;
       applyDamage(a, bDmgA, b);
       applyDamage(b, bDmgB, a);
     } else {
       /* COMBAT_PLAYER_EDGE_V196: при таране и столкновениях у игрока тратится меньше HP, чем у соперников */
       var spdA = Math.hypot(a.vx, a.vy), spdB = Math.hypot(b.vx, b.vy);
       a.vx = a.vx * 0.5 - nx * 200; a.vy = a.vy * 0.5 - ny * 200;
       b.vx = b.vx * 0.5 + nx * 200; b.vy = b.vy * 0.5 + ny * 200;
       a.bumpCd = 1.35; b.bumpCd = 1.35;
       var baseDmg = relSpeed * C.COMBAT.DAMAGE_MULT * 0.6;
       var dmgA = baseDmg * b.ramMult * (b.usingNitro ? C.COMBAT.NITRO_DAMAGE_BONUS : 1);
       var dmgB = baseDmg * a.ramMult * (a.usingNitro ? C.COMBAT.NITRO_DAMAGE_BONUS : 1);
       if (a.isPlayer) {
         if (spdA >= spdB) {
           dmgA *= 0.50 * 0.72;
           dmgB *= 1.15;
         } else {
           dmgA *= 0.72 * 0.72;
           dmgB *= 0.68 * 1.15;
         }
       } else if (b.isPlayer) {
         if (spdB >= spdA) {
           dmgB *= 0.50 * 0.72;
           dmgA *= 1.15;
         } else {
           dmgB *= 0.72 * 0.72;
           dmgA *= 0.68 * 1.15;
         }
       } else {
         if (spdA > spdB) dmgA *= 0.5; else dmgB *= 0.5;
       }
       applyDamage(a, dmgA, b);
       applyDamage(b, dmgB, a);
       triggerShake(0.16, 10); window.AUDIO.playCrash(Math.max(0.65, Math.min(1.0, relSpeed / 250)));
     }
   }
 }
 for (var c = 0; c < all.length; c++) {
   var car = all[c];
   if (car.wrecked || car.fallingTimer > 0) continue;
   if (car.z <= 2) {
     for (var bp = 0; bp < track.boostPads.length; bp++) {
       var pad = track.boostPads[bp];
       if (Math.abs(car.x - pad.x) > 85 || Math.abs(car.y - pad.y) > 85) continue;
       if (Math.hypot(car.x - pad.x, car.y - pad.y) < CAR_R + pad.r) {
         car.vx += Math.cos(car.angle) * 28;
         car.vy += Math.sin(car.angle) * 28;
         if (car.isPlayer) { spawnParticles(car.x, car.y, '#00d2d3', 1, 60, 4, 0.2); if (window.AUDIO && window.AUDIO.playBoostPad) window.AUDIO.playBoostPad(); }
       }
     }
     for (var rm = 0; rm < track.ramps.length; rm++) {
       var ramp = track.ramps[rm];
        if (car.rampCd > 0) break;
        if (Math.abs(car.x - ramp.x) > 160 || Math.abs(car.y - ramp.y) > 160) continue;
       var rfx = Math.cos(ramp.angle);
       var rfy = Math.sin(ramp.angle);
       var rnx = -rfy;
       var rny = rfx;
       var drx = car.x - ramp.x;
       var dry = car.y - ramp.y;
       var alongR = drx * rfx + dry * rfy;
       var acrossR = drx * rnx + dry * rny;
       if (alongR >= -32 && alongR <= 46 && Math.abs(acrossR) <= ramp.width * 0.62) {
         var spd = Math.hypot(car.vx, car.vy);
         if (spd > 65) {
           // Гарантированный перелёт для любой машины без нитро (даже базового Хэтчбека и при низком HP)
           var launchSpd = Math.max(spd, 425);
           if (spd < launchSpd) {
             car.vx = rfx * launchSpd;
             car.vy = rfy * launchSpd;
           } else {
             car.vx = car.vx * 0.72 + rfx * launchSpd * 0.28;
             car.vy = car.vy * 0.72 + rfy * launchSpd * 0.28;
           }
           var angDiffR = Math.atan2(Math.sin(ramp.angle - car.angle), Math.cos(ramp.angle - car.angle));
           car.angle += angDiffR * 0.38;
           car.airLaunchSpeed = launchSpd;
           car.vz = Math.max(460, 360 + launchSpd * 0.28);
           car.z = 5;
           car.rampCd = 0.45;
           car.airRewarded = true;
           if (car.isPlayer) { window.AUDIO.playJump(); registerCombo('ПРЫЖОК!', 'JUMP!', car.x, car.y); if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.addStat('jumps', 1); }
         }
       }
     }
   }
   for (var gp = 0; gp < track.gaps.length; gp++) {
     var gap = track.gaps[gp];
     var gPts = track.points;
     var gpS = gPts[gap.startSeg];
     var gpE = gPts[gap.endSeg];
     if (!gpS || !gpE) continue;
     var gcx = (gpS.x + gpE.x) * 0.5;
     var gcy = (gpS.y + gpE.y) * 0.5;
      if (Math.abs(car.x - gcx) > 450 || Math.abs(car.y - gcy) > 450) continue;
     var gdx = gpE.x - gpS.x;
     var gdy = gpE.y - gpS.y;
     var gLen = Math.hypot(gdx, gdy);
     if (gLen < 10) continue;
     var gfx = gdx / gLen;
     var gfy = gdy / gLen;
     var gnx = -gfy;
     var gny = gfx;
     var rx = car.x - gcx;
     var ry = car.y - gcy;
     var along = rx * gfx + ry * gfy;
     var across = rx * gnx + ry * gny;
     var boxHalfLen = Math.max(12, gLen * 0.5 - 28);
     var boxHalfW = track.halfWidth + 10;
     // Строгий бокс ямы: падаем ТОЛЬКО если центр машины реально внутри пропасти (никогда на асфальте)
     if (Math.abs(along) < boxHalfLen && Math.abs(across) < boxHalfW) {
       if (car.z <= 4 && car.respawnBlink <= 0) {
         var fallDur = 1.35;
         car.fallingTimer = fallDur;
         car.fallDuration = fallDur;
         car.respawnSeg = gap.endSeg + 1;
         car.fallGap = { cx: gcx, cy: gcy, fx: gfx, fy: gfy, halfLen: Math.max(10, gLen * 0.5 - 24) };
         car.vx *= 0.22;
         car.vy *= 0.22;
         car.airLaunchSpeed = 0;
         var fallDmg = Math.max(8, Math.round(car.maxHp * 0.12));
         applyDamage(car, fallDmg, null);
         if (car.isPlayer && !car.wrecked) {
           window.AUDIO.playFall();
           addFloatText(car.x, car.y, ((window.LANG && window.LANG.current === 'en') ? 'OOPS! -' : 'ОЙ! -') + fallDmg + ' HP', '#e74c3c');
         }
       }
     }
   }
   if (car.z <= 2 && car.respawnBlink <= 0) {
     for (var hz = 0; hz < track.hazards.length; hz++) {
       var haz = track.hazards[hz];
       if (Math.abs(car.x - haz.x) > 95 || Math.abs(car.y - haz.y) > 95) continue;
       var hRad = haz.kind === 'rocks' ? 46 : 40;
       if (Math.hypot(car.x - haz.x, car.y - haz.y) < CAR_R + hRad) {
         if (haz.kind === 'oil') {
           if (!car.oilCd || car.oilCd <= 0) {
             car.oilCd = 1.6;
             var slipDir = (Math.random() > 0.5 ? 1 : -1);
             car.angle += slipDir * (car.isPlayer ? 0.24 : 0.14);
             car.vx += -Math.sin(car.angle) * slipDir * 42;
             car.vy += Math.cos(car.angle) * slipDir * 42;
             if (car.isPlayer) { spawnParticles(car.x, car.y, '#2f3542', 4, 70, 3.2, 0.28); if (window.AUDIO && window.AUDIO.playOilSlip) window.AUDIO.playOilSlip(); }
           }
         } else {
           car.vx *= 0.94; car.vy *= 0.94;
           if (!haz.hitCd || haz.hitCd <= 0) {
             haz.hitCd = 0.5;
             spawnParticles(car.x, car.y, '#a68b6c', 5, 90, 4, 0.3);
             if (car.isPlayer) { triggerShake(0.08, 5); applyDamage(car, 4, null); window.AUDIO.playCrash(0.25); }
           }
         }
       }
     }
   }
   if (car.z > 12 || car.respawnBlink > 0) continue;
   var pc = capsule(car);
   for (var o = 0; o < track.obstacles.length; o++) {
     var obs = track.obstacles[o];
     if (obs.destroyed) continue;
     if (Math.abs(obs.x - car.x) > 165 || Math.abs(obs.y - car.y) > 165) continue;
     var od = Infinity, onx = 1, ony = 0, minO = 0;
     if (obs.kind === 'barrier') {
       /* BARRIER_OBB_COLLISION_V139 */
       var bHalfW = 62;
       var bHalfH = 22;
       minO = (car.bodyType === 'monster') ? 44 : (car.bodyType === 'buggy' ? 36 : 30);
       var cosB = Math.cos(obs.angle);
       var sinB = Math.sin(obs.angle);
       for (u = 0; u < 3; u++) {
         var rlx = pc[u][0] - obs.x;
         var rly = pc[u][1] - obs.y;
         var lx = rlx * cosB + rly * sinB;
         var ly = -rlx * sinB + rly * cosB;
         var cxB = Math.max(-bHalfW, Math.min(bHalfW, lx));
         var cyB = Math.max(-bHalfH, Math.min(bHalfH, ly));
         var dlx = lx - cxB;
         var dly = ly - cyB;
         var dB = Math.hypot(dlx, dly);
         if (dB < od) {
           od = dB;
           if (dB > 0.001) {
             var wnx = -(dlx * cosB - dly * sinB);
             var wny = -(dlx * sinB + dly * cosB);
             onx = wnx / dB;
             ony = wny / dB;
           } else {
             var exX = (Math.abs(ly) / bHalfH >= Math.abs(lx) / bHalfW) ? 0 : (lx >= 0 ? -1 : 1);
             var exY = (Math.abs(ly) / bHalfH >= Math.abs(lx) / bHalfW) ? (ly >= 0 ? -1 : 1) : 0;
             onx = exX * cosB - exY * sinB;
             ony = exX * sinB + exY * cosB;
           }
         }
       }
     } else {
       var oRad = obs.kind === 'barrel' ? 36 : (obs.kind === 'tire' ? 34 : 16);
       minO = getCarR(car) + oRad;
       for (u = 0; u < 3; u++) {
         var ddx = obs.x - pc[u][0], ddy = obs.y - pc[u][1];
         var dd = Math.hypot(ddx, ddy);
         if (dd < od) { od = dd; onx = dd > 0.001 ? ddx / dd : 1; ony = dd > 0.001 ? ddy / dd : 0; }
       }
     }
     if (od >= minO) continue;
     var osep = minO - od;
     obs.x += onx * osep * 0.7; obs.y += ony * osep * 0.7;
     car.x -= onx * osep * 0.3; car.y -= ony * osep * 0.3;
     if (obs.hitCd > 0) continue;
     obs.hitCd = (obs.kind === 'barrier') ? 0.95 : 0.3;
     var carSpd = Math.hypot(car.vx, car.vy);
     obs.flying = true;
     if (car.isPlayer) { if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.addStat('smashes', 1); registerCombo('ТАРАН!', 'SMASH!', obs.x, obs.y); }
     if (obs.kind === 'barrier') {
       var bFly = Math.min(340, Math.max(185, carSpd * 0.72));
       obs.vx = onx * bFly + car.vx * 0.24;
       obs.vy = ony * bFly + car.vy * 0.24;
       obs.vAngle = (Math.random() > 0.5 ? 1 : -1) * (2.2 + Math.random() * 2.2);
     } else {
       var fly = Math.max(220, carSpd * 1.35);
       obs.vx = onx * fly + car.vx * 0.35;
       obs.vy = ony * fly + car.vy * 0.35;
       obs.vAngle = (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 7);
     }
     if (car.smashObstacles) {
       spawnParticles(obs.x, obs.y, '#ff9f43', 12, 200, 6, 0.45);
       if (car.isPlayer) { triggerShake(0.08, 6); window.AUDIO.playCrash(0.35); addFloatText(obs.x, obs.y, ((window.LANG && window.LANG.current === 'en') ? 'SMASH!' : 'СНОС!'), '#f1c40f'); }
     } else if (obs.kind === 'cone') {
       car.vx *= 0.97; car.vy *= 0.97;
       spawnParticles(obs.x, obs.y, '#ff7f50', 4, 110, 4, 0.25);
       if (car.isPlayer) window.AUDIO.playCrash(0.15);
     } else if (obs.kind === 'tire') {
       car.vx *= car.isPlayer ? 0.90 : 0.94; car.vy *= car.isPlayer ? 0.90 : 0.94;
       applyDamage(car, car.isPlayer ? 4 : 1.5, null);
       spawnParticles(obs.x, obs.y, '#555555', 5, 110, 4, 0.3);
       if (car.isPlayer) { triggerShake(0.08, 5); window.AUDIO.playCrash(0.3); }
     } else if (obs.kind === 'barrier') {
       car.vx *= car.isPlayer ? 0.88 : 0.92; car.vy *= car.isPlayer ? 0.88 : 0.92;
       applyDamage(car, car.isPlayer ? 5 : 2.0, null);
       spawnParticles(obs.x, obs.y, '#ff6b6b', 8, 150, 5, 0.35);
       if (car.isPlayer) { triggerShake(0.14, 9); window.AUDIO.playCrash(0.55); }
     } else if (obs.kind === 'barrel') {
       obs.destroyed = true;
       car.vx *= car.isPlayer ? 0.76 : 0.85; car.vy *= car.isPlayer ? 0.76 : 0.85;
       applyDamage(car, car.isPlayer ? 12 : 4.5, null);
       spawnParticles(obs.x, obs.y, '#ff4757', 16, 230, 8, 0.5);
       spawnParticles(obs.x, obs.y, '#ffa502', 12, 180, 6, 0.45);
       spawnParticles(obs.x, obs.y, '#2f3542', 8, 120, 9, 0.6);
       if (car.isPlayer) { triggerShake(0.24, 15); if (window.AUDIO && window.AUDIO.playBarrelExplosion) window.AUDIO.playBarrelExplosion(); else window.AUDIO.playCrash(0.95); addFloatText(obs.x, obs.y - 10, 'BOOM!', '#ff4757'); }
     }
   }
 }
 /* FAIR_PICKUP_HITBOX_V200 */
 if (!player.wrecked && track && track.pickups && track.pickups.length) {
   var pkCos = Math.cos(player.angle);
   var pkSin = Math.sin(player.angle);
   var pkHalfL = (typeof getCarHalfLen === 'function' ? getCarHalfLen(player) : 44) + 8;
   var pkHalfW = (typeof getCarR === 'function' ? getCarR(player) : CAR_R) + 5;
   var pkSpdSq = player.vx * player.vx + player.vy * player.vy;
   var pkUseMid = pkSpdSq > 160000;
   var pkHalfDt = (dt || 0.016) * 0.5;
   var pkMidX = pkUseMid ? (player.x - player.vx * pkHalfDt) : player.x;
   var pkMidY = pkUseMid ? (player.y - player.vy * pkHalfDt) : player.y;
   for (var pkI = 0; pkI < track.pickups.length; pkI++) {
     var pk = track.pickups[pkI];
     if (pk.collected) continue;
     var pdx = pk.x - player.x;
     var pdy = pk.y - player.y;
     if (pdx > 155 || pdx < -155 || pdy > 155 || pdy < -155) continue;
     var pkGrabR = (pk.r || 22) + 12;
     var pkGrabR2 = pkGrabR * pkGrabR;
     var lx = pdx * pkCos + pdy * pkSin;
     var ly = -pdx * pkSin + pdy * pkCos;
     var clx = lx < -pkHalfL ? -pkHalfL : (lx > pkHalfL ? pkHalfL : lx);
     var cly = ly < -pkHalfW ? -pkHalfW : (ly > pkHalfW ? pkHalfW : ly);
     var ddx = lx - clx;
     var ddy = ly - cly;
     var hitPickup = (ddx * ddx + ddy * ddy) <= pkGrabR2;
     if (!hitPickup && pkUseMid) {
       var mdx = pk.x - pkMidX;
       var mdy = pk.y - pkMidY;
       var mlx = mdx * pkCos + mdy * pkSin;
       var mly = -mdx * pkSin + mdy * pkCos;
       var mclx = mlx < -pkHalfL ? -pkHalfL : (mlx > pkHalfL ? pkHalfL : mlx);
       var mcly = mly < -pkHalfW ? -pkHalfW : (mly > pkHalfW ? pkHalfW : mly);
       var mddx = mlx - mclx;
       var mddy = mly - mcly;
       hitPickup = (mddx * mddx + mddy * mddy) <= pkGrabR2;
     }
     if (hitPickup) {
       pk.collected = true;
       if (window.AUDIO) { if (window.AUDIO.unlock) window.AUDIO.unlock(); if (window.AUDIO.playPickup) window.AUDIO.playPickup(); }
       if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.addStat('pickups', 1);
       if (pk.type === 'money') {
         var bonusM = Math.round(C.PICKUPS.MONEY_AMOUNT * (1 + getSelectedCarConfig().tier * 0.2));
         roundPickupMoney += bonusM;
         roundEarnedMoney += bonusM;
         addFloatText(pk.x, pk.y, '+' + bonusM + '$', '#2ecc71');
         spawnParticles(pk.x, pk.y, '#2ecc71', 10, 140, 4, 0.4);
       } else if (pk.type === 'repair') {
         player.hp = Math.min(player.maxHp, player.hp + C.PICKUPS.REPAIR_AMOUNT);
         addFloatText(pk.x, pk.y, '+' + C.PICKUPS.REPAIR_AMOUNT + ' HP', '#f39c12');
         spawnParticles(pk.x, pk.y, '#f39c12', 10, 140, 4, 0.4);
       } else if (pk.type === 'nitro') {
         player.nitro = Math.min(100, player.nitro + C.PICKUPS.NITRO_AMOUNT);
         addFloatText(pk.x, pk.y, '+NITRO!', '#00d2d3');
         spawnParticles(pk.x, pk.y, '#00d2d3', 10, 140, 4, 0.4);
       }
     }
   }
 }
}
/* STRICT_ZERO_HP_V196 */
function applyDamage(target, dmg, attacker) {
    if (!target || target.wrecked) return;
    var cleanDmg = Math.max(0, Number(dmg) || 0);
    if (cleanDmg <= 0) return;
    target.hp = Math.max(0, target.hp - cleanDmg);
    if (target.hp < 0.5) {
      target.hp = 0;
    }
    if (target.hp <= 0) {
      target.hp = 0;
      target.wrecked = true;
      if (target.isPlayer) {
        var hcZero = window._hudCache;
        if (hcZero && hcZero.hpBar) {
          hcZero.hpBar.style.width = '0%';
          hcZero.hpBar.style.background = '#e74c3c';
        }
        if (hcZero && hcZero.hpText) hcZero.hpText.textContent = 'HP 0%';
        if (hcZero && hcZero.st) hcZero.st.hp = 0;
      }
      spawnParticles(target.x, target.y, '#e67e22', 20, 220, 9, 0.8);
      if (window.AUDIO && window.AUDIO.playCarExplosion) {
        window.AUDIO.playCarExplosion(target.isPlayer ? 1.0 : 0.85);
      }
      triggerShake(target.isPlayer ? 0.28 : 0.16, target.isPlayer ? 15 : 9);
      if (target.isPlayer) {
        finishRace('WRECK');
      } else if (attacker && attacker.isPlayer) {
        var koMoney = Math.round(C.ECONOMY.KO_BOT_MONEY * (1 + getSelectedCarConfig().tier * 0.25));
        roundKoMoney += koMoney;
        roundEarnedMoney += koMoney;
        roundEarnedRep += C.ECONOMY.KO_BOT_REP;
        addFloatText(target.x, target.y - 20, 'KO! +' + koMoney + '$', '#f1c40f'); registerCombo('НОКАУТ!', 'TAKEDOWN!', target.x, target.y);
        if (window.ACHIEVEMENTS) { window.ACHIEVEMENTS.addStat('ko', 1); if (target.isPolice) window.ACHIEVEMENTS.addStat('policeKo', 1); if (target.isHeavyPolice) window.ACHIEVEMENTS.addStat('heavyPoliceKo', 1); if (careerMode === 'deadly') window.ACHIEVEMENTS.addStat('deadlyKo', 1); }
      }
    }
  }

  /* POLICE_CHASE_2STAGE_V193 */
  function updatePoliceAI(cop, dt) {
    if (cop.wrecked || cop.fallingTimer > 0) {
      updateCarPhysics(cop, dt, 0, 0, 0, false);
      return;
    }
    var pts = (track && track.points) ? track.points : null;
    if (!cop.baseMaxSpeed) cop.baseMaxSpeed = cop.maxSpeed;
    var postDist = (pts && pts[cop.postSeg]) ? (pts[cop.postSeg].dist || 0) : (cop.rawDist || 0);

    // Фаза 0: стоит на посту и следит за трассой
    if (!cop.alerted && !cop.chasing) {
      cop.x = cop.postX;
      cop.y = cop.postY;
      cop.angle = cop.postAng;
      cop.vx = 0;
      cop.vy = 0;
      cop.rawDist = postDist;
      var d0 = Math.hypot(player.x - cop.x, player.y - cop.y);
      var alertDist = cop.hardPolice ? 560 : (cop.gentlePolice ? 480 : 520);
      // Как только игрок приближается в поле зрения — мигалки включаются и патруль начинает плавно трогаться!
      if (player.segIndex >= cop.postSeg - 7 || d0 < alertDist) {
        cop.alerted = true;
        cop.maxSpeed = cop.baseMaxSpeed * 0.44;
        var rollSpd = cop.hardPolice ? 110 : 90;
        cop.vx = Math.cos(cop.angle) * rollSpd;
        cop.vy = Math.sin(cop.angle) * rollSpd;
      }
      return;
    }

    // Определяем ось дороги впереди копа, чтобы никогда не ехать поперёк в бочину
    var lookIdx = pts ? Math.min(pts.length - 1, (cop.segIndex || 0) + 5) : 0;
    var prevIdx = Math.max(0, lookIdx - 1);
    var roadPt = pts ? pts[lookIdx] : { x: player.x, y: player.y };
    var roadAng = (pts && lookIdx > prevIdx)
      ? Math.atan2(roadPt.y - pts[prevIdx].y, roadPt.x - pts[prevIdx].x)
      : cop.angle;
    var rnx = -Math.sin(roadAng);
    var rny = Math.cos(roadAng);
    var maxLat = track ? Math.max(24, track.halfWidth - 44) : 110;

    // Фаза 1: мигалки уже горят, коп потихоньку едет по СВОЕЙ обочине, беря игрока на заметку
    if (!cop.chasing) {
      if (typeof cop.postLat !== 'number') {
        cop.postLat = (cop.x - roadPt.x) * rnx + (cop.y - roadPt.y) * rny;
      }
      // Как только игрок поравнялся или начал обгонять — переходим в активную погоню!
      if (player.rawDist >= (cop.rawDist || postDist) - 35 || player.segIndex >= cop.postSeg) {
        cop.chasing = true;
        cop.mergeTimer = 0.35;
        cop.maxSpeed = cop.baseMaxSpeed;
        var curSpd = Math.hypot(cop.vx, cop.vy);
        var boostSpd = cop.baseMaxSpeed * (cop.hardPolice ? 0.64 : (cop.gentlePolice ? 0.50 : 0.56));
        if (curSpd < boostSpd) {
          cop.vx = Math.cos(cop.angle) * boostSpd;
          cop.vy = Math.sin(cop.angle) * boostSpd;
        }
      } else {
        cop.maxSpeed = cop.baseMaxSpeed * 0.44;
        var holdLat = Math.max(-maxLat, Math.min(maxLat, cop.postLat));
        var hx = roadPt.x + rnx * holdLat;
        var hy = roadPt.y + rny * holdLat;
        var ha = Math.atan2(hy - cop.y, hx - cop.x);
        var hDiff = Math.atan2(Math.sin(ha - cop.angle), Math.cos(ha - cop.angle));
        var hSt = Math.max(-1, Math.min(1, hDiff * 1.9));
        updateCarPhysics(cop, dt, hSt, player.wrecked ? 0 : 1, 0, false);
        return;
      }
    }

    // Фаза 2: активная погоня — догоняем игрока вдоль дороги и пытаемся бортовать сбоку!
    if (cop.mergeTimer > 0) cop.mergeTimer = Math.max(0, cop.mergeTimer - dt);

    var distGap = player.rawDist - cop.rawDist;
    var chasePace = 1.0;
    if (!player.wrecked && distGap > 110) {
      chasePace = 1 + Math.min(cop.hardPolice ? 0.08 : 0.05, (distGap - 110) / 1400);
    }
    cop.maxSpeed = cop.baseMaxSpeed * chasePace;

    var desiredLat = 0;
    if (cop.mergeTimer > 0) {
      var curLat = (cop.x - roadPt.x) * rnx + (cop.y - roadPt.y) * rny;
      desiredLat = curLat * 0.72;
    } else {
      var pLat = (player.x - roadPt.x) * rnx + (player.y - roadPt.y) * rny;
      var cLat = (cop.x - roadPt.x) * rnx + (cop.y - roadPt.y) * rny;
      if (Math.abs(distGap) < 120 && cop.ramStun <= 0) {
        desiredLat = pLat + (pLat >= cLat ? 24 : -24);
      } else {
        desiredLat = pLat;
      }
    }
    if (desiredLat > maxLat) desiredLat = maxLat;
    else if (desiredLat < -maxLat) desiredLat = -maxLat;

    var tx = roadPt.x + rnx * desiredLat;
    var ty = roadPt.y + rny * desiredLat;
    var ta = Math.atan2(ty - cop.y, tx - cop.x);
    var diff = Math.atan2(Math.sin(ta - cop.angle), Math.cos(ta - cop.angle));
    var gain = cop.ramStun > 0 ? 1.15 : (cop.mergeTimer > 0 ? 1.85 : (cop.hardPolice ? 2.4 : (cop.gentlePolice ? 1.8 : 2.15)));
    var st = Math.max(-1, Math.min(1, diff * gain));
    var copUseNitro = !!cop.hardPolice && cop.mergeTimer <= 0 && !player.wrecked && cop.nitro > 25 && Math.abs(diff) < 0.30 && (distGap > 60);
    updateCarPhysics(cop, dt, st, player.wrecked ? 0 : 1, 0, copUseNitro);
  }
function update(dt) {
    if (paused) return;

    if (state === 'COUNTDOWN') {
      countdownTimer -= dt;
      var num = Math.ceil(countdownTimer);
      var cdEl = document.getElementById('countdownText');
      if (num > 0 && num !== lastCountNum) {
        lastCountNum = num;
        cdEl.textContent = String(num);
        cdEl.style.color = '#f1c40f';
        window.AUDIO.playBeep(false);
      } else if (countdownTimer <= 0) {
        state = 'PLAYING';
        cdEl.textContent = window.LANG.t('goWord');
        cdEl.style.color = '#2ecc71';
        window.AUDIO.playBeep(true);
        window.SDK.gameplayStart();
        setTimeout(function () {
          document.getElementById('countdownOverlay').classList.add('hidden');
        }, 550);
      }
      return;
    }

    if (state !== 'PLAYING') return;
    raceElapsedTime += dt;

    var steer = 0;
    var kLeft  = window.CONTROLS ? window.CONTROLS.isDown(keys, 'left')  : (keys['ArrowLeft'] || keys['KeyA']);
    var kRight = window.CONTROLS ? window.CONTROLS.isDown(keys, 'right') : (keys['ArrowRight'] || keys['KeyD']);
    var kBrake = window.CONTROLS ? window.CONTROLS.isDown(keys, 'brake') : (keys['ArrowDown'] || keys['KeyS']);
    var kNitro = window.CONTROLS ? window.CONTROLS.isDown(keys, 'nitro') : (keys['Space'] || keys['ShiftLeft'] || keys['ShiftRight']);
    if (kLeft || uiCtrl.left) steer -= 1;
    if (kRight || uiCtrl.right) steer += 1;

    var brake = (kBrake || uiCtrl.brake) ? 1 : 0;
    var _ctrlSigNow = (steer < 0 ? 1 : (steer > 0 ? 2 : 0)) | (brake > 0 ? 4 : 0) | (kNitro ? 8 : 0) | (uiCtrl.nitro ? 16 : 0);
    var _anyCtrlNow = (_ctrlSigNow !== 0);
    if (_anyCtrlNow && _ctrlSigNow === _prevCtrlSig) {
      raceSameSigTime += dt;
    } else {
      raceSameSigTime = 0;
    }
    var _freshCtrlNow = _anyCtrlNow && (raceSameSigTime <= 5.0);
    if (_freshCtrlNow) {
      raceIdleTimer = 0;
      raceActiveInputTime += dt;
      if (!_prevRaceAnyInput || _ctrlSigNow !== _prevCtrlSig) raceInputPresses++;
      if (player) {
        var _secI = Math.max(0, Math.min(3, Math.floor((player.progress || 0) * 4)));
        raceSectorTime[_secI] += dt;
        if (raceSectorTime[_secI] >= 0.08 || !_prevRaceAnyInput || _ctrlSigNow !== _prevCtrlSig) {
          raceSectorMask |= (1 << _secI);
        }
      }
    } else if (player && !player.wrecked && !(player.fallingTimer > 0)) {
      raceIdleTimer += dt;
    }
    _prevRaceAnyInput = _anyCtrlNow;
    _prevCtrlSig = _ctrlSigNow;
    var _afkWarnNow = (raceIdleTimer >= 5.5 && player && !player.wrecked && !(player.fallingTimer > 0));
    syncAfkWarnHud(_afkWarnNow);
    var gas = brake ? 0 : 1;
    if (gas > 0 && raceIdleTimer >= 5.5) {
      gas = Math.max(0, 1 - (raceIdleTimer - 5.5) / 2.0);
    }
    /* TOUCH_NITRO_LATCH_V198 */
    if (player && (player.wrecked || player.nitro <= 0.05)) {
      if (player.nitro <= 0.05) player.nitro = 0;
      uiCtrl.nitro = false;
    }
    var nitro = kNitro || uiCtrl.nitro;

    if (!window._hudCache) {
      window._hudCache = {
        btnLeft: document.getElementById('btnLeft'),
        btnRight: document.getElementById('btnRight'),
        btnBrake: document.getElementById('btnBrake'),
        btnNitro: document.getElementById('btnNitro'),
        hpBar: document.getElementById('hpBar'),
        hpText: document.getElementById('hpText'),
        nitroBar: document.getElementById('nitroBar'),
        valMoney: document.getElementById('valMoney'),
        valRep: document.getElementById('valRep'),
        valPlace: document.getElementById('valPlace'),
        valDist: document.getElementById('valDist'),
        distBar: document.getElementById('distBar'),
        st: {}
      };
    }
    var hc = window._hudCache, hst = hc.st;
    var pL = steer < 0, pR = steer > 0, pB = brake > 0, pN = !!nitro, nLatch = !!uiCtrl.nitro;
    if (hst.pL !== pL) { hst.pL = pL; if (hc.btnLeft) hc.btnLeft.classList.toggle('pressed', pL); }
    if (hst.pR !== pR) { hst.pR = pR; if (hc.btnRight) hc.btnRight.classList.toggle('pressed', pR); }
    if (hst.pB !== pB) { hst.pB = pB; if (hc.btnBrake) hc.btnBrake.classList.toggle('pressed', pB); }
    if (hst.pN !== pN) { hst.pN = pN; if (hc.btnNitro) hc.btnNitro.classList.toggle('pressed', pN); }
    if (hst.nLatch !== nLatch) { hst.nLatch = nLatch; if (hc.btnNitro) hc.btnNitro.classList.toggle('nitro-latched', nLatch); }
    var nEmpty = !nLatch && !!(player && player.nitro <= 5);
    if (hst.nEmpty !== nEmpty) { hst.nEmpty = nEmpty; if (hc.btnNitro) hc.btnNitro.classList.toggle('nitro-empty', nEmpty); }

    updateCarPhysics(player, dt, steer, gas, brake, nitro);
    if (player && (player.wrecked || player.nitro <= 0.05)) {
      if (player.nitro <= 0.05) player.nitro = 0;
      uiCtrl.nitro = false;
      if (hst.nLatch !== false) {
        hst.nLatch = false;
        if (hc.btnNitro) hc.btnNitro.classList.remove('nitro-latched');
      }
      if (!kNitro && hst.pN !== false) {
        hst.pN = false;
        if (hc.btnNitro) hc.btnNitro.classList.remove('pressed');
      }
    }

    var pts = track.points;
    var maxBotLat = Math.max(24, track.halfWidth - 48);
    var obsList = track.obstacles || [];
    var rampList = track.ramps || [];
    for (var i = 0; i < bots.length; i++) {
      var bot = bots[i];
      if (bot.isPolice) {
        updatePoliceAI(bot, dt);
        continue;
      }
      if (bot.wrecked || bot.fallingTimer > 0) {
        updateCarPhysics(bot, dt, 0, 0, 0, false);
        continue;
      }

      // Плавная смена полосы каждые 3.2-6 сек
      bot.laneTimer = (bot.laneTimer || 3.2) - dt;
      if (bot.laneTimer <= 0) {
        bot.laneTimer = 3.2 + Math.random() * 2.8;
        var pickLanes = [-0.46, -0.22, 0, 0.22, 0.46];
        bot.laneOffset = pickLanes[Math.floor(Math.random() * pickLanes.length)] * track.halfWidth;
      }

      // Если впереди трамплин — выравниваемся строго по центру, чтобы не упасть в яму
      var nearRampAhead = false;
      for (var ri = 0; ri < rampList.length; ri++) {
        var rSegDiff = rampList[ri].seg - bot.segIndex;
        if (rSegDiff >= -1 && rSegDiff <= 10) {
          nearRampAhead = true;
          break;
        }
      }

      var bfx = Math.cos(bot.angle);
      var bfy = Math.sin(bot.angle);
      var bnx = -bfy;
      var bny = bfx;
      var avoidLat = 0;

      if (!nearRampAhead) {
        // Объезд препятствий (бочки, барьеры, шины)
        for (var oi = 0; oi < obsList.length; oi++) {
          var ob = obsList[oi];
          if (ob.destroyed || ob.kind === 'cone') continue;
          var odx = ob.x - bot.x;
          var ody = ob.y - bot.y;
          if (odx > 250 || odx < -250 || ody > 250 || ody < -250) continue;
          var fwdO = odx * bfx + ody * bfy;
          if (fwdO < 15 || fwdO > 240) continue;
          var latO = odx * bnx + ody * bny;
          if (Math.abs(latO) < 64) {
            var pushO = (1 - fwdO / 245) * 115;
            avoidLat += (latO >= 0 ? -pushO : pushO);
          }
        }
        // Объезд разбитых машин и периодический взаимный таран ботов (с Бронепикапа редко, с Маслкара V8+ регулярно)
        /* BOT_VS_BOT_RAM_V191 */
        var bTierNow = (typeof bot.tier === 'number') ? bot.tier : 0;
        var canBotRam = (bTierNow >= 2) && !bot.finished && (bot.ramStun || 0) <= 0;
        if (canBotRam) {
          if (typeof bot.botRamCd !== 'number') {
            bot.botRamCd = (bTierNow === 2) ? (9.0 + Math.random() * 6.0) : (4.2 + Math.random() * 3.8);
          }
          if (bot.botRamTimer > 0) {
            bot.botRamTimer = Math.max(0, bot.botRamTimer - dt);
          } else {
            bot.botRamCd -= dt;
            if (bot.botRamCd <= 0) {
              var ramRoll = (bTierNow === 2) ? 0.35 : 0.72;
              if (Math.random() < ramRoll) {
                bot.botRamTimer = (bTierNow === 2) ? 1.15 : 1.55;
              }
              bot.botRamCd = (bTierNow === 2) ? (10.5 + Math.random() * 5.5) : (5.0 + Math.random() * 3.8);
            }
          }
        } else {
          bot.botRamTimer = 0;
        }
        var ramTargetLat = null;
        var ramTargetBestD = 9999;

        for (var bi = 0; bi < bots.length; bi++) {
          if (bi === i) continue;
          var other = bots[bi];
          if (other.fallingTimer > 0) continue;
          var bdx = other.x - bot.x;
          var bdy = other.y - bot.y;
          if (bdx > 235 || bdx < -235 || bdy > 235 || bdy < -235) continue;
          var fwdB = bdx * bfx + bdy * bfy;
          var latB = bdx * bnx + bdy * bny;
          if (other.wrecked) {
            if (fwdB > 12 && fwdB < 230 && Math.abs(latB) < 70) {
              var pushW = (1 - fwdB / 235) * 125;
              avoidLat += (latB >= 0 ? -pushW : pushW);
            }
          } else if (!other.isPolice) {
            var oTierNow = (typeof other.tier === 'number') ? other.tier : 0;
            if (bot.botRamTimer > 0 && oTierNow >= 2 && fwdB > -45 && fwdB < 125 && Math.abs(latB) < 135) {
              var dToOther = Math.abs(fwdB) + Math.abs(latB);
              if (dToOther < ramTargetBestD) {
                ramTargetBestD = dToOther;
                ramTargetLat = latB;
              }
            } else if (fwdB > -25 && fwdB < 135 && Math.abs(latB) < 62) {
              var pushB = (1 - Math.abs(latB) / 65) * 62;
              avoidLat += (latB >= 0 ? -pushB : pushB);
            }
          }
        }
        if (ramTargetLat !== null) {
          var ramPull = Math.min(92, Math.abs(ramTargetLat) + 34);
          avoidLat += (ramTargetLat >= 0 ? ramPull : -ramPull);
        }
      }

      var desiredLat = nearRampAhead ? 0 : ((bot.laneOffset || 0) + avoidLat);
      if (desiredLat > maxBotLat) desiredLat = maxBotLat;
      else if (desiredLat < -maxBotLat) desiredLat = -maxBotLat;

      var lookIdx = Math.min(pts.length - 1, bot.segIndex + 5);
      var prevLook = Math.max(0, lookIdx - 1);
      var target = pts[lookIdx];
      var rAng = (lookIdx > prevLook)
        ? Math.atan2(target.y - pts[prevLook].y, target.x - pts[prevLook].x)
        : bot.angle;
      var tx = target.x + (-Math.sin(rAng)) * desiredLat;
      var ty = target.y + Math.cos(rAng) * desiredLat;

      var targetAngle = Math.atan2(ty - bot.y, tx - bot.x);
      var diff = targetAngle - bot.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      var botSteer = Math.max(-1, Math.min(1, diff * 2.75));

      // Мягкий соревновательный темп (аркадный rubberbanding) на трассах с Леса-4 и выше
      if (bot.baseMaxSpeed && bot.isCompetitiveBot && !bot.finished && player && !player.wrecked) {
        var distGap = player.rawDist - bot.rawDist;
        var paceMult = 1.0;
        if (distGap > 380) {
          paceMult = 1 + Math.min(bot.isDeadlyBot ? 0.08 : 0.05, (distGap - 380) / 3600);
        } else if (distGap < -520) {
          paceMult = 1 - Math.min(0.06, (-distGap - 520) / 4500);
        }
        bot.maxSpeed = bot.baseMaxSpeed * paceMult;
      }

      var bHard = !!bot.isDeadlyBot || !!bot.isCompetitiveBot;
      if (bot.isDeadlyBot && !bot.usingNitro) bot.nitro = Math.min(100, bot.nitro + 9 * dt);
      var botUseNitro = !bot.finished && bHard && (
        (nearRampAhead && bot.nitro > 16 && Math.abs(diff) < 0.25) ||
        (bot.isDeadlyBot
          ? (Math.abs(diff) < 0.34 && bot.nitro > 14 && (player.rawDist > bot.rawDist - 360))
          : (Math.abs(diff) < 0.26 && bot.nitro > 20 && (player.rawDist > bot.rawDist - 260)))
      );
      updateCarPhysics(bot, dt, botSteer, bot.finished ? 0 : 1, 0, botUseNitro);
    }

    handleCollisions(dt);

    for (var o = 0; o < track.obstacles.length; o++) {
      var obs = track.obstacles[o];
      if (obs.destroyed) continue;
      if (obs.falling) {
        obs.fallTimer -= dt;
        obs.x += obs.vx * dt;
        obs.y += obs.vy * dt;
        obs.vx *= Math.pow(0.18, dt);
        obs.vy *= Math.pow(0.18, dt);
        obs.angle += (obs.vAngle || 4) * dt;
        if (obs.fallTimer <= 0) {
          obs.destroyed = true;
          if (obs.fallInLava && particles.length < 62) {
            spawnParticles(obs.x, obs.y, '#ff9f1a', 6, 110, 3.5, 0.35);
            spawnParticles(obs.x, obs.y, '#fff275', 4, 80, 2.5, 0.25);
          }
        }
        continue;
      }
      if (obs.flying) {
        obs.x += obs.vx * dt;
        obs.y += obs.vy * dt;
        var linDamp = (obs.kind === 'barrier') ? 0.08 : 0.3;
        var angDamp = (obs.kind === 'barrier') ? 0.06 : 0.25;
        obs.vx *= Math.pow(linDamp, dt);
        obs.vy *= Math.pow(linDamp, dt);
        obs.vAngle *= Math.pow(angDamp, dt);
        obs.angle += obs.vAngle * dt;
        if (track.gaps && track.gaps.length) {
          var gapHitR = track.roadWidth * 0.56;
          for (var og = 0; og < track.gaps.length; og++) {
            var gItem = track.gaps[og];
            if (Math.hypot(obs.x - gItem.x, obs.y - gItem.y) < gapHitR) {
              obs.falling = true;
              obs.fallTimer = 0.65;
              obs.fallInLava = !!gItem.isLava;
              obs.vx *= 0.35;
              obs.vy *= 0.35;
              break;
            }
          }
        }
        if (!obs.falling && Math.hypot(obs.vx, obs.vy) < 6 && Math.abs(obs.vAngle) < 0.08) {
          obs.vx = 0; obs.vy = 0; obs.vAngle = 0; obs.flying = false;
        }
      }
    }

    if (state !== 'PLAYING') {
      if (window.AUDIO) window.AUDIO.updateEngine(0, false, false);
      return;
    }
    var pSpeed = Math.hypot(player.vx, player.vy);
    var speedRatio = Math.min(1.3, pSpeed / player.maxSpeed);
    window.AUDIO.updateEngine(speedRatio, player.usingNitro, true, player.bodyType);
    if (window.AUDIO.updateBrake) {
      var brakeInt = (brake > 0 && player.z <= 2 && !player.wrecked && pSpeed > 70) ? Math.min(1, pSpeed / 320) : 0;
      window.AUDIO.updateBrake(brakeInt, true);
    }
    if (window.AUDIO.updateDrift) {
      var pSideVel = Math.abs(-Math.sin(player.angle) * player.vx + Math.cos(player.angle) * player.vy);
      var driftInt = (player.z <= 2 && !player.wrecked && pSpeed > 115 && pSideVel > 55)
        ? Math.min(1, (pSideVel - 50) / 145)
        : 0;
      window.AUDIO.updateDrift(driftInt, true);
    }

    var lookK = (track && track.isCircuit) ? 0.30 : C.CAMERA.LOOK_AHEAD;
    var targetCamX = player.x + player.vx * lookK;
    var targetCamY = player.y + player.vy * lookK;
    var baseZoom = getGameBaseZoom();
    var targetZoom = baseZoom - Math.min(1, speedRatio) * C.CAMERA.SPEED_ZOOM_OUT;
    var camLerp = Math.min(1, dt * C.CAMERA.SMOOTHNESS);
    cam.x += (targetCamX - cam.x) * camLerp;
    cam.y += (targetCamY - cam.y) * camLerp;
    cam.zoom += (targetZoom - cam.zoom) * (dt * 3);

    var _smokeDamp = Math.pow(0.25, dt);
    for (var p = particles.length - 1; p >= 0; p--) {
      var pt = particles[p];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
      if (pt.isSmoke) {
        pt.size += pt.grow * dt;
        pt.rot += pt.vRot * dt;
        pt.vx *= _smokeDamp;
        pt.vy *= _smokeDamp;
      }
      if (pt.life <= 0) { var _lp = particles.pop(); if (p < particles.length) particles[p] = _lp; }
    }
    for (var f = floatTexts.length - 1; f >= 0; f--) {
      var ft = floatTexts[f];
      ft.y -= 45 * dt; ft.life -= dt;
      if (ft.life <= 0) { var _lf = floatTexts.pop(); if (f < floatTexts.length) floatTexts[f] = _lf; }
    }
    if (comboTimer > 0) {
      comboTimer = Math.max(0, comboTimer - dt);
      var _cPct = Math.round((comboTimer / comboMaxTime) * 100);
      if (window._lastComboPct !== _cPct) {
        window._lastComboPct = _cPct;
        var cFill = window._comboFillEl || (window._comboFillEl = document.getElementById('comboTimerFill'));
        if (cFill) cFill.style.width = _cPct + '%';
      }
      if (comboTimer <= 0) {
        comboCount = 0;
        var cHudEnd = document.getElementById('comboHud');
        if (cHudEnd) cHudEnd.classList.add('hidden');
      }
    }
    if (window.WEATHER) window.WEATHER.update(dt, cam, canvas.width, canvas.height);
    if (playerStartMarkerTimer > 0) playerStartMarkerTimer = Math.max(0, playerStartMarkerTimer - dt);
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime <= 0) shakePower = 10;
    }

    /* STRICT_HUD_HP_V196 */
    if (state === 'PLAYING' && player && !player.wrecked && player.hp < 0.5) {
      applyDamage(player, 1, null);
      return;
    }
    var hpPct = (!player || player.wrecked || player.hp <= 0) ? 0 : Math.max(1, Math.min(100, Math.round((player.hp / player.maxHp) * 100)));
    var distPct = Math.round(player.progress * 100);
    var nitroPct = Math.round(player.nitro);
    var curMoney = window.SDK.saveData.money + roundEarnedMoney;
    var curRep = window.SDK.saveData.rep + roundEarnedRep;
    var curPlaceNow = getPlayerPlace();
    if (typeof player._lastPlace === 'number' && curPlaceNow < player._lastPlace) {
      if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.addStat('overtakes', player._lastPlace - curPlaceNow);
      registerCombo('ОБГОН!', 'OVERTAKE!', player.x, player.y);
    }
    player._lastPlace = curPlaceNow;

    if (hst.hp !== hpPct) {
      hst.hp = hpPct;
      if (hc.hpBar) {
        hc.hpBar.style.width = hpPct + '%';
        hc.hpBar.style.background = hpPct > 50 ? '#2ecc71' : (hpPct > 25 ? '#f1c40f' : '#e74c3c');
      }
      if (hc.hpText) hc.hpText.textContent = 'HP ' + hpPct + '%';
    }
    if (hst.nitro !== nitroPct) {
      hst.nitro = nitroPct;
      if (hc.nitroBar) hc.nitroBar.style.width = nitroPct + '%';
    }
    if (hst.money !== curMoney) {
      hst.money = curMoney;
      if (hc.valMoney) hc.valMoney.textContent = curMoney;
    }
    if (hst.rep !== curRep) {
      hst.rep = curRep;
      if (hc.valRep) hc.valRep.textContent = curRep;
    }
    if (track && track.isCircuit) {
      var lapStr = Math.min(track.totalLaps, player.lap || 1) + '/' + track.totalLaps;
      if (hst.place !== lapStr) {
        hst.place = lapStr;
        if (hc.valPlace) hc.valPlace.textContent = lapStr;
      }
      var tStr = formatRaceTime(raceElapsedTime);
      if (hst.timeStr !== tStr) {
        hst.timeStr = tStr;
        if (hc.valDist) hc.valDist.textContent = tStr;
      }
      if (hst.dist !== distPct) {
        hst.dist = distPct;
        if (hc.distBar) hc.distBar.style.width = distPct + '%';
      }
    } else {
      var placeStr = curPlaceNow + '/' + getTotalRacers();
      if (hst.place !== placeStr) {
        hst.place = placeStr;
        if (hc.valPlace) hc.valPlace.textContent = placeStr;
      }
      if (hst.dist !== distPct) {
        hst.dist = distPct;
        if (hc.valDist) hc.valDist.textContent = distPct + '%';
        if (hc.distBar) hc.distBar.style.width = distPct + '%';
      }
    }

  }

  function drawSprintTrack(viewMinX, viewMaxX, viewMinY, viewMaxY) {
    var pts = track.points;
    var theme = track.theme;
    var nowSec = performance.now() * 0.001;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Многослойная рисованная дорога (в кольце — замкнутый контур без швов)
    var segStart = Math.max(0, player.segIndex - 12);
    var segEnd = Math.min(pts.length - 1, player.segIndex + 28);

    ctx.beginPath();
    if (track.isCircuit) {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var ci = 1; ci < pts.length; ci++) ctx.lineTo(pts[ci].x, pts[ci].y);
      ctx.closePath();
    } else {
      if (segStart === 0) {
        var sAng = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
        ctx.moveTo(pts[0].x - Math.cos(sAng) * 1000, pts[0].y - Math.sin(sAng) * 1000);
        ctx.lineTo(pts[0].x, pts[0].y);
      } else {
        ctx.moveTo(pts[segStart].x, pts[segStart].y);
      }
      for (var i = segStart + 1; i <= segEnd; i++) ctx.lineTo(pts[i].x, pts[i].y);
      if (segEnd === pts.length - 1) {
        var eLast = pts[pts.length - 1];
        var ePrev = pts[pts.length - 2];
        var eAng = Math.atan2(eLast.y - ePrev.y, eLast.x - ePrev.x);
        ctx.lineTo(eLast.x + Math.cos(eAng) * 1000, eLast.y + Math.sin(eAng) * 1000);
      }
    }

    // Тематическая обочина под дорогой (склеивает асфальт с лесом/пустыней/снегом)
    var bIdSh = (track.biome && track.biome.id) ? track.biome.id : 'forest';
    var shoulderCol = bIdSh === 'forest' ? 'rgba(98, 72, 46, 0.58)'
      : (bIdSh === 'desert' ? 'rgba(176, 128, 68, 0.52)'
      : (bIdSh === 'winter' ? 'rgba(215, 238, 255, 0.45)'
      : (bIdSh === 'volcano' ? 'rgba(42, 20, 16, 0.65)' : 'rgba(18, 24, 34, 0.55)')));
    ctx.strokeStyle = shoulderCol;
    ctx.lineWidth = track.roadWidth + 54;
    ctx.stroke();

    // Мягкая тень/обочина
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = track.roadWidth + 40;
    ctx.stroke();

    // Чёткий тёмный комиксный контур
    ctx.strokeStyle = '#10141c';
    ctx.lineWidth = track.roadWidth + 24;
    ctx.stroke();

    // Единое точное смещение штрихов: в кольце всегда 0, в Карьере — строго по длине пути
    var dashOff = track.isCircuit ? 0 : ((segStart === 0) ? -1000 : pts[segStart].dist);

    // Гоночные поребрики (белая база + статичный цветной пунктир)
    ctx.strokeStyle = '#f1f2f6';
    ctx.lineWidth = track.roadWidth + 16;
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([26, 26]);
    ctx.lineDashOffset = dashOff;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = track.roadWidth + 16;
    ctx.stroke();
    ctx.restore();

    // Текстура асфальта
    var roadPat = window.ASSETS ? window.ASSETS.getPattern(ctx, 'tex_road') : null;
    ctx.strokeStyle = roadPat || theme.road;
    ctx.lineWidth = track.roadWidth;
    ctx.stroke();

    // Центральная разметка (идеально привязана к асфальту без шевеления)
    ctx.save();
    ctx.setLineDash([28, 28]);
    ctx.lineDashOffset = dashOff;
    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Следы от шин (только видимые + быстрый lineCap='butt')
    if (skidMarks.length > 0) {
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(15, 15, 15, 0.40)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (var s = 0; s < skidMarks.length; s++) {
        var sk = skidMarks[s];
        if (sk.y1 < viewMinY && sk.y2 < viewMinY) continue;
        if (sk.y1 > viewMaxY && sk.y2 > viewMaxY) continue;
        if (sk.x1 < viewMinX && sk.x2 < viewMinX) continue;
        if (sk.x1 > viewMaxX && sk.x2 > viewMaxX) continue;
        ctx.moveTo(sk.x1, sk.y1);
        ctx.lineTo(sk.x2, sk.y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (window.WEATHER) window.WEATHER.drawSurfacePatches(ctx, track, viewMinX, viewMaxX, viewMinY, viewMaxY);

    /* VOLCANO_HILLS_DRAW_V67 */
    if (track.hills && track.hills.length) {
      for (var vh = 0; vh < track.hills.length; vh++) {
        var hill = track.hills[vh];
        if (hill.y < viewMinY - 480 || hill.y > viewMaxY + 480) continue;

        // 1. Тень эстакады на подъёме (от startSeg до crestSeg)
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[hill.startSeg].x + 22, pts[hill.startSeg].y + 26);
        for (var hs1 = hill.startSeg + 1; hs1 <= hill.crestSeg; hs1++) {
          ctx.lineTo(pts[hs1].x + 22, pts[hs1].y + 26);
        }
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.lineWidth = track.roadWidth + 34;
        ctx.stroke();

        // Раскалённые борта подъёма
        ctx.beginPath();
        ctx.moveTo(pts[hill.startSeg].x, pts[hill.startSeg].y);
        for (var hs2 = hill.startSeg + 1; hs2 <= hill.crestSeg; hs2++) {
          ctx.lineTo(pts[hs2].x, pts[hs2].y);
        }
        ctx.strokeStyle = 'rgba(255, 120, 30, 0.34)';
        ctx.lineWidth = track.roadWidth + 14;
        ctx.stroke();

        // 2. Глубокий каньон-жёлоб на резком спуске (от crestSeg до endSeg)
        ctx.beginPath();
        ctx.moveTo(pts[hill.crestSeg].x, pts[hill.crestSeg].y);
        for (var ds1 = hill.crestSeg + 1; ds1 <= hill.endSeg; ds1++) {
          ctx.lineTo(pts[ds1].x, pts[ds1].y);
        }
        ctx.strokeStyle = 'rgba(8, 4, 4, 0.44)';
        ctx.lineWidth = track.roadWidth - 8;
        ctx.stroke();

        // 3. Стрелки уклона на асфальте: ▲ вверх на подъём, ▼ вниз на резкий спуск
        ctx.strokeStyle = 'rgba(255, 195, 75, 0.46)';
        ctx.lineWidth = 3.2;
        var halfCh = track.halfWidth * 0.48;
        for (var cs = hill.startSeg + 1; cs < hill.endSeg; cs++) {
          var cpt = pts[cs];
          var cnxt = pts[Math.min(pts.length - 1, cs + 1)];
          var cang = Math.atan2(cnxt.y - cpt.y, cnxt.x - cpt.x);
          var isUp = (cs < hill.crestSeg);
          var dirMul = isUp ? 1 : -1;

          ctx.save();
          ctx.translate(cpt.x, cpt.y);
          ctx.rotate(cang);
          ctx.strokeStyle = isUp ? 'rgba(255, 200, 80, 0.44)' : 'rgba(255, 95, 65, 0.52)';
          ctx.beginPath();
          ctx.moveTo(-8 * dirMul, -halfCh);
          ctx.lineTo(10 * dirMul, 0);
          ctx.lineTo(-8 * dirMul, halfCh);
          ctx.stroke();
          ctx.restore();
        }

        // 4. Светящаяся линия перегиба (вершина горки)
        var peakPt = pts[hill.crestSeg];
        var peakNxt = pts[Math.min(pts.length - 1, hill.crestSeg + 1)];
        var peakAng = Math.atan2(peakNxt.y - peakPt.y, peakNxt.x - peakPt.x);
        ctx.save();
        ctx.translate(peakPt.x, peakPt.y);
        ctx.rotate(peakAng);
        ctx.strokeStyle = '#ffd447';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(0, -track.halfWidth + 4);
        ctx.lineTo(0, track.halfWidth - 4);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }
    }

    // Обрывы / ямы (2D PNG-спрайт ямы ПОД процедурными рваными краями, арматурой и жёлтыми полосами)
    var gapBiomeId = (track.biome && track.biome.id) ? track.biome.id : 'forest';
    var gapSprite = window.ASSETS ? window.ASSETS.get('gap_' + gapBiomeId) : null;
    for (var g = 0; g < track.gaps.length; g++) {
      var gap = track.gaps[g];
      if (gap.y < viewMinY - 280 || gap.y > viewMaxY + 280) continue;
      var pS = pts[gap.startSeg];
      var pE = pts[gap.endSeg];
      var gcx = (pS.x + pE.x) * 0.5;
      var gcy = (pS.y + pE.y) * 0.5;
      var gAng = Math.atan2(pE.y - pS.y, pE.x - pS.x);
      var gLen = Math.hypot(pE.x - pS.x, pE.y - pS.y) + 8;
      var gW = track.roadWidth + 22;
      var halfW = track.roadWidth / 2 + 12;

      // 0. Мягкое процедурное затемнение вокруг ямы (кэшируется 1 раз)
      if (!window._gapDarkTex) {
        var gdc = document.createElement('canvas');
        gdc.width = 128; gdc.height = 128;
        var gdctx = gdc.getContext('2d');
        var gdg = gdctx.createRadialGradient(64, 64, 24, 64, 64, 64);
        gdg.addColorStop(0.00, 'rgba(0, 0, 0, 0.56)');
        gdg.addColorStop(0.62, 'rgba(0, 0, 0, 0.30)');
        gdg.addColorStop(1.00, 'rgba(0, 0, 0, 0)');
        gdctx.fillStyle = gdg;
        gdctx.fillRect(0, 0, 128, 128);
        window._gapDarkTex = gdc;
      }
      ctx.save();
      ctx.translate(gcx, gcy);
      ctx.rotate(gAng + Math.PI / 2);
      ctx.drawImage(window._gapDarkTex, -(gW + 54) / 2, -(gLen + 46) / 2, gW + 54, gLen + 46);
      ctx.restore();

      // 1. Нижний слой: картинка ямы (обрезаем верхний/нижний чужой асфальт спрайта, берём центр ямы)
      if (gapSprite) {
        var sw = gapSprite.naturalWidth || gapSprite.width || 384;
        var sh = gapSprite.naturalHeight || gapSprite.height || 384;
        var cropY = Math.floor(sh * 0.19);
        var cropH = Math.floor(sh * 0.62);
        ctx.save();
        ctx.translate(gcx, gcy);
        ctx.rotate(gAng + Math.PI / 2);
        ctx.drawImage(gapSprite, 0, cropY, sw, cropH, -gW / 2, -gLen / 2, gW, gLen);
        ctx.restore();
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pS.x, pS.y);
        for (var gs = gap.startSeg + 1; gs <= gap.endSeg; gs++) ctx.lineTo(pts[gs].x, pts[gs].y);
        ctx.strokeStyle = gap.isLava ? '#b82500' : '#0b0e13';
        ctx.lineWidth = track.roadWidth + 16;
        ctx.lineCap = 'butt';
        ctx.stroke();
        ctx.restore();
      }

      // 2. Верхний слой: процедурные жёлтые полосы, рваный край асфальта и торчащая арматура
      var edges = [
        { pt: pts[gap.startSeg], next: pts[gap.startSeg + 1], dir: 1 },
        { pt: pts[gap.endSeg], next: pts[Math.min(pts.length - 1, gap.endSeg + 1)], dir: -1 }
      ];
      for (var ei = 0; ei < edges.length; ei++) {
        var ed = edges[ei];
        var eAng = Math.atan2(ed.next.y - ed.pt.y, ed.next.x - ed.pt.x);
        ctx.save();
        ctx.translate(ed.pt.x, ed.pt.y);
        ctx.rotate(eAng);

        // Предупреждающая жёлто-чёрная полоса перед разломом
        var stripX = ed.dir === 1 ? -14 : 6;
        ctx.fillStyle = '#d4a017';
        ctx.fillRect(stripX, -halfW + 10, 8, (halfW - 10) * 2);
        ctx.fillStyle = '#14171c';
        for (var sy = -halfW + 12; sy < halfW - 14; sy += 22) {
          ctx.fillRect(stripX, sy, 8, 11);
        }

        // Рваный край сломанного асфальта (зубцы внутрь ямы)
        ctx.beginPath();
        ctx.moveTo(ed.dir * -4, -halfW);
        var teeth = 11;
        for (var ti = 0; ti <= teeth; ti++) {
          var ty = -halfW + (ti / teeth) * (halfW * 2);
          var jag = ((ti % 2 === 0) ? 10 : -2) + ((ti * 7 + g * 3) % 5);
          ctx.lineTo(ed.dir * jag, ty);
        }
        ctx.lineTo(ed.dir * -4, halfW);
        ctx.closePath();
        ctx.fillStyle = '#2d323b';
        ctx.fill();
        ctx.strokeStyle = '#090b0f';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Торчащая арматура (палки) из бетона
        var rIdx = 0;
        for (var ri = -halfW + 18; ri < halfW - 16; ri += 28) {
          rIdx++;
          var seed = Math.sin(rIdx * 91.7 + g * 17.3 + ei * 43.1) * 43758.5453;
          var frac = seed - Math.floor(seed);
          var rLen = 7 + frac * 24;
          var rSkew = (frac - 0.5) * 14;
          ctx.strokeStyle = (rIdx % 2 === 0) ? '#7f8c8d' : '#57606f';
          ctx.lineWidth = 1.4 + (frac * 1.8);
          ctx.beginPath();
          ctx.moveTo(ed.dir * 3, ri);
          ctx.lineTo(ed.dir * rLen, ri + rSkew);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (gap.isLava && state === 'PLAYING' && Math.random() < 0.14 && particles.length < 52) {
        var spX = gcx + (Math.random() - 0.5) * track.roadWidth * 0.85;
        var spY = gcy + (Math.random() - 0.5) * 110;
        spawnParticles(spX, spY, Math.random() > 0.4 ? '#ffae00' : '#fff3a0', 1, 55, 2.8, 0.45);
      }
    }

    // Ускорители
    for (var bp = 0; bp < track.boostPads.length; bp++) {
      var pad = track.boostPads[bp];
      if (pad.x < viewMinX || pad.x > viewMaxX || pad.y < viewMinY || pad.y > viewMaxY) continue;
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(pad.angle);
      ctx.fillStyle = 'rgba(0, 210, 211, 0.28)';
      ctx.fillRect(-26, -26, 52, 52);
      ctx.strokeStyle = '#00d2d3';
      ctx.lineWidth = 4;
      for (var ch = -12; ch <= 12; ch += 12) {
        ctx.beginPath();
        ctx.moveTo(ch - 6, -14);
        ctx.lineTo(ch + 6, 0);
        ctx.lineTo(ch - 6, 14);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Трамплины (ramp.png)
    var rampImg = window.ASSETS ? window.ASSETS.get('env_ramp') : null;
    for (var rm = 0; rm < track.ramps.length; rm++) {
      var ramp = track.ramps[rm];
      if (ramp.x < viewMinX || ramp.x > viewMaxX || ramp.y < viewMinY || ramp.y > viewMaxY) continue;
      ctx.save();
      ctx.translate(ramp.x, ramp.y);
      ctx.rotate(ramp.angle);
      if (rampImg) {
        ctx.rotate(Math.PI / 2);
        var aspect = rampImg.naturalWidth / rampImg.naturalHeight;
        var rH = ramp.width * 1.55;
        var rW = rH * aspect;
        ctx.drawImage(rampImg, -rW / 2, -rH / 2, rW, rH);
      } else {
        ctx.fillStyle = '#e67e22';
        ctx.fillRect(-ramp.len / 2, -ramp.width / 2, ramp.len, ramp.width);
        ctx.strokeStyle = '#f1c40f';
        ctx.lineWidth = 3;
        ctx.strokeRect(-ramp.len / 2, -ramp.width / 2, ramp.len, ramp.width);
      }
      ctx.restore();
    }

    // Масло (oil.png) и камни (rocks.png)
    for (var hz = 0; hz < track.hazards.length; hz++) {
      var haz = track.hazards[hz];
      if (haz.x < viewMinX || haz.x > viewMaxX || haz.y < viewMinY || haz.y > viewMaxY) continue;
      var hImg = window.ASSETS ? window.ASSETS.get(haz.kind === 'oil' ? 'env_oil' : 'env_rocks') : null;
      ctx.save();
      ctx.translate(haz.x, haz.y);
      ctx.rotate(haz.angle || 0);
      if (hImg) {
        var hSize = haz.kind === 'rocks' ? 152 : 136;
        ctx.drawImage(hImg, -hSize / 2, -hSize / 2, hSize, hSize);
      } else {
        ctx.fillStyle = haz.kind === 'oil' ? 'rgba(15, 15, 20, 0.82)' : 'rgba(130, 110, 90, 0.75)';
        ctx.beginPath();
        ctx.arc(0, 0, haz.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Финишная черта (finish.png)
    var last = pts[track.finishIndex];
    var prev = pts[(track.finishIndex - 1 + pts.length) % pts.length];
    var fAngle = Math.atan2(last.y - prev.y, last.x - prev.x);
    var fImg = window.ASSETS ? window.ASSETS.get('env_finish') : null;
    ctx.save();
    ctx.translate(last.x, last.y);
    ctx.rotate(fAngle);
    if (fImg) {
      ctx.rotate(Math.PI / 2);
      var fSize = track.roadWidth + 36;
      ctx.drawImage(fImg, -fSize / 2, -fSize / 2, fSize, fSize);
    } else {
      var half = track.halfWidth;
      for (var y = -half; y < half; y += 24) {
        ctx.fillStyle = (Math.floor((y + half) / 24) % 2 === 0) ? '#ffffff' : '#111111';
        ctx.fillRect(-10, y, 20, 24);
      }
    }
    ctx.restore();

    // Бонусы (в ночном городе рисуются поверх темноты с яркой неоновой подсветкой)
    if (!(track.biome && track.biome.id === 'city')) {
      drawTrackPickups(viewMinX, viewMaxX, viewMinY, viewMaxY, false);
    }
    // Препятствия (cone, tire, barrier, barrel)
    for (var o = 0; o < track.obstacles.length; o++) {
      var obs = track.obstacles[o];
      if (obs.destroyed || obs.x < viewMinX || obs.x > viewMaxX || obs.y < viewMinY || obs.y > viewMaxY) continue;
      ctx.save();
      ctx.translate(obs.x, obs.y);
      ctx.rotate(obs.angle);
      if (obs.falling) {
        var fScale = Math.max(0.12, (obs.fallTimer || 0) / 0.65);
        ctx.scale(fScale, fScale);
        ctx.globalAlpha = Math.min(1, fScale * 1.35);
      }
   

      var obsKey = 'obs_' + obs.kind;
      var obsImg = window.ASSETS ? window.ASSETS.get(obsKey) : null;
      if (obsImg) {
        var oSize = obs.kind === 'barrier' ? 168 : (obs.kind === 'cone' ? 62 : 118);
        ctx.drawImage(obsImg, -oSize / 2, -oSize / 2, oSize, oSize);
      } else {
        ctx.fillStyle = theme.obs;
        ctx.beginPath();
        ctx.arc(0, 0, obs.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Декор вдоль дороги в 3 слоя: 0 (земля) -> 1 (обочина) -> 2 (крупные объекты)
    var decImg1 = window.ASSETS ? window.ASSETS.get('dec_' + track.biome.id) : null;
    var decImg2 = window.ASSETS ? window.ASSETS.get('dec_' + track.biome.id + '_2') : null;

    function drawBuildingPipes(dec) {
      var half = dec.size * 0.44;
      var dir = dec.pipeSide || 1;
      var seed = dec.pipeSeed || 0.5;
      var style = Math.floor(seed * 3);
      var pLen = 36 + seed * 32;
      ctx.save();
      ctx.translate(dec.x, dec.y);
      if (dec.angle) ctx.rotate(dec.angle);

      // Трубы начинаются глубоко под крышей (half * 0.45), чтобы гарантированно стыковаться со стеной
      var startX = dir * (half * 0.45);
      var endX = dir * (half + pLen);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (style === 0) {
        // Вариант 1: две толстые трубы с коленом + тонкий кабель
        var ys = [-half * 0.36, -half * 0.12];
        for (var i = 0; i < ys.length; i++) {
          ctx.strokeStyle = '#0b0e14';
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(startX, ys[i]);
          ctx.lineTo(endX, ys[i]);
          if (i === 0) ctx.lineTo(endX, ys[i] + 24);
          ctx.stroke();
          ctx.strokeStyle = '#5c6b7a';
          ctx.lineWidth = 5;
          ctx.stroke();
        }
      } else if (style === 1) {
        // Вариант 2: изогнутые провода/кабели от стены
        var cys = [-half * 0.25, half * 0.18];
        for (var j = 0; j < cys.length; j++) {
          ctx.strokeStyle = '#0b0e14';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(startX, cys[j]);
          ctx.quadraticCurveTo(dir * (half + pLen * 0.5), cys[j] + (j === 0 ? -18 : 20), endX, cys[j] + (j === 0 ? 8 : -8));
          ctx.stroke();
          ctx.strokeStyle = (j === 0) ? '#2b3a4a' : '#7f4f24';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
      } else {
        // Вариант 3: одна магистральная труба с вентилем + кабель
        ctx.strokeStyle = '#0b0e14';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(endX, 0);
        ctx.stroke();
        ctx.strokeStyle = '#6b5b4e';
        ctx.lineWidth = 6.5;
        ctx.stroke();

        ctx.strokeStyle = '#0b0e14';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(startX, half * 0.30);
        ctx.lineTo(dir * (half + pLen * 0.8), half * 0.30);
        ctx.stroke();
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawSingleDecor(dec) {
      if (dec.hasPipes) drawBuildingPipes(dec);
      var customImg = (dec.spriteKey && envPropSprites[dec.spriteKey]) ? envPropSprites[dec.spriteKey] : null;
      var curDecImg = customImg || (dec.variant ? (decImg2 || decImg1) : decImg1);
      ctx.save();
      ctx.translate(dec.x, dec.y);
      if (curDecImg) {
        if (dec.layer !== 0) {
          if (!window._decorShadowTex) {
            var dsc = document.createElement('canvas');
            dsc.width = 128; dsc.height = 128;
            var dsctx = dsc.getContext('2d');
            var dsg = dsctx.createRadialGradient(64, 64, 10, 64, 64, 62);
            dsg.addColorStop(0.00, 'rgba(0, 0, 0, 0.44)');
            dsg.addColorStop(0.48, 'rgba(0, 0, 0, 0.24)');
            dsg.addColorStop(0.78, 'rgba(0, 0, 0, 0.07)');
            dsg.addColorStop(1.00, 'rgba(0, 0, 0, 0)');
            dsctx.fillStyle = dsg;
            dsctx.beginPath();
            dsctx.arc(64, 64, 62, 0, Math.PI * 2);
            dsctx.fill();
            window._decorShadowTex = dsc;
          }
          var shR = dec.size * 0.54;
          ctx.drawImage(window._decorShadowTex, 8 - shR, 10 - shR, shR * 2, shR * 2);
        }
        if (dec.angle) ctx.rotate(dec.angle);
        ctx.globalAlpha = (dec.layer === 0) ? 0.90 : 0.95;
        ctx.drawImage(curDecImg, -dec.size / 2, -dec.size / 2, dec.size, dec.size);
      } else {
        ctx.fillStyle = dec.variant ? theme.decor1 : theme.decor2;
        ctx.beginPath();
        ctx.arc(0, 0, dec.size * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* SINGLE_PASS_DECOR_V200 */
    var _dl0 = window._v200Dec0 || (window._v200Dec0 = []);
    var _dl1 = window._v200Dec1 || (window._v200Dec1 = []);
    var _dl2 = window._v200Dec2 || (window._v200Dec2 = []);
    _dl0.length = 0; _dl1.length = 0; _dl2.length = 0;
    var _dMinX = viewMinX - 130, _dMaxX = viewMaxX + 130, _dMinY = viewMinY - 130, _dMaxY = viewMaxY + 130;
    for (var dI = 0; dI < track.decor.length; dI++) {
      var decItem = track.decor[dI];
      if (decItem.x < _dMinX || decItem.x > _dMaxX || decItem.y < _dMinY || decItem.y > _dMaxY) continue;
      var dLayer = (typeof decItem.layer === 'number') ? decItem.layer : (decItem.variant ? 1 : 2);
      if (dLayer === 0) _dl0.push(decItem);
      else if (dLayer === 1) _dl1.push(decItem);
      else _dl2.push(decItem);
    }
    for (var _i0 = 0; _i0 < _dl0.length; _i0++) drawSingleDecor(_dl0[_i0]);
    for (var _i1 = 0; _i1 < _dl1.length; _i1++) drawSingleDecor(_dl1[_i1]);
    for (var _i2 = 0; _i2 < _dl2.length; _i2++) drawSingleDecor(_dl2[_i2]);
  }

  function drawTrackPickups(viewMinX, viewMaxX, viewMinY, viewMaxY, isCityNight) {
    if (!track || !track.pickups || !track.pickups.length) return;
    var nowSec = performance.now() * 0.001;
    for (var b = 0; b < track.pickups.length; b++) {
      var pk = track.pickups[b];
      if (pk.collected || pk.x < viewMinX || pk.x > viewMaxX || pk.y < viewMinY || pk.y > viewMaxY) continue;

      var wave = Math.sin(nowSec * 5.2 + (pk.phase || 0));
      var pulseScale = 1.02 + wave * 0.12;
      var wobble = Math.sin(nowSec * 3.1 + (pk.phase || 0)) * 0.09;
      var glowColor = isCityNight
        ? (pk.type === 'money' ? '46, 255, 130' : (pk.type === 'nitro' ? '0, 235, 255' : '255, 185, 35'))
        : (pk.type === 'money' ? '46, 204, 113' : (pk.type === 'nitro' ? '0, 210, 211' : '243, 156, 18'));

      ctx.save();
      ctx.translate(pk.x, pk.y);

      if (isCityNight) {
        // Яркое неоновое свечение только в ночном Городе (видно издалека в темноте)
        ctx.globalCompositeOperation = 'lighter';
        var nightOuterR = 64 * pulseScale;
        var nightTex = getGlowTex(glowColor, 0.88);
        ctx.drawImage(nightTex, -nightOuterR, -nightOuterR, nightOuterR * 2, nightOuterR * 2);
        var coreR = 34 * pulseScale;
        var coreTex = getGlowTex('255, 255, 255', 0.42);
        ctx.drawImage(coreTex, -coreR, -coreR, coreR * 2, coreR * 2);
        ctx.globalCompositeOperation = 'source-over';

        ctx.strokeStyle = 'rgba(' + glowColor + ', ' + (0.78 + wave * 0.20) + ')';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, 32 * pulseScale, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        var auraR = 38 * pulseScale;
        var auraTex = getGlowTex(glowColor, 0.55);
        ctx.drawImage(auraTex, -auraR, -auraR, auraR * 2, auraR * 2);

        ctx.strokeStyle = 'rgba(' + glowColor + ', ' + (0.45 + wave * 0.25) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 28 * pulseScale, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.scale(pulseScale, pulseScale);
      ctx.rotate(wobble);

      var pkKey = pk.type === 'money' ? 'pk_money' : (pk.type === 'nitro' ? 'pk_nitro' : 'pk_repair');
      var pkImg = window.ASSETS ? window.ASSETS.get(pkKey) : null;
      if (pkImg) {
        var pkSize = 110;
        ctx.drawImage(pkImg, -pkSize / 2, -pkSize / 2, pkSize, pkSize);
      } else {
        ctx.fillStyle = 'rgb(' + glowColor + ')';
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawCar(car) {
 ctx.save();
 ctx.translate(car.x, car.y);
 ctx.rotate(car.angle);
 if (car.respawnBlink > 0) {
   ctx.globalAlpha = (Math.floor(car.respawnBlink * 12) % 2 === 0) ? 0.35 : 0.8;
 }
 var scale = 1;
 if (car.fallingTimer > 0) {
   scale = Math.max(0.15, car.fallingTimer / (car.fallDuration || 1.35));
 } else if ((car.z + (car.hillZ || 0)) !== 0) {
   var totalElev = (car.z || 0) + (car.hillZ || 0);
   scale = Math.max(0.84, Math.min(1.65, 1 + totalElev * 0.0042));
 }
 ctx.scale(scale, scale);
 if (car.usingNitro && !car.wrecked) {
   var flick = 0.85 + Math.random() * 0.42;
   var flameLen = (car.bodyType === 'monster' ? 56 : 46) * flick;
   var exBack = (car.bodyType === 'monster' ? -52 : -44);
   var pipes = [-11, 11];
   for (var np = 0; np < pipes.length; np++) {
     var py = pipes[np];
     // Внешнее неоново-голубое пламя
     ctx.fillStyle = 'rgba(0, 210, 255, 0.78)';
     ctx.beginPath();
     ctx.moveTo(exBack, py - 6.5);
     ctx.lineTo(exBack - flameLen, py);
     ctx.lineTo(exBack, py + 6.5);
     ctx.closePath();
     ctx.fill();
     // Внутреннее бело-горячее ядро
     ctx.fillStyle = 'rgba(235, 252, 255, 0.95)';
     ctx.beginPath();
     ctx.moveTo(exBack, py - 3.2);
     ctx.lineTo(exBack - flameLen * 0.58, py);
     ctx.lineTo(exBack, py + 3.2);
     ctx.closePath();
     ctx.fill();
   }
 }
 if (car.isPlayer && !car.wrecked && car.fallingTimer <= 0) {
   var neonRgb = CAR_NEON_COLORS[car.sprite] || '0, 210, 255';
   var nTex = getNeonTex(neonRgb);
   var nW = (car.bodyType === 'monster') ? 215 : 178;
   var nH = (car.bodyType === 'monster') ? 168 : 122;
   ctx.save();
   ctx.globalAlpha = (track && track.biome && track.biome.isNight) ? 0.68 : 0.42;
   ctx.drawImage(nTex, -nW / 2, -nH / 2, nW, nH);
   ctx.restore();
 }
 renderCarModel(ctx, car.bodyType, car.sprite, car.color, car.hp / car.maxHp, car.wrecked, track && track.biome.isNight, car.hueShift || 0, car.steerAngle || 0, car.wheelSpin || 0, !!car.isPlayer);
 if (car.isPolice && (car.chasing || car.alerted) && !car.wrecked) {
   var flash = Math.floor(performance.now() / 130) % 2 === 0;
   var texR = getGlowTex('255, 45, 45', 0.82);
   var texB = getGlowTex('45, 130, 255', 0.82);
   ctx.drawImage(flash ? texR : texB, -6 - 28, -12 - 28, 56, 56);
   ctx.drawImage(flash ? texB : texR, -6 - 28,  12 - 28, 56, 56);
 }
 ctx.restore();
 if (!car.isPlayer && !car.wrecked) {
   if (!window._hpBarRedTex) {
     var mkBar = function (c1, c2) {
       var bc = document.createElement('canvas');
       bc.width = 48; bc.height = 7;
       var bctx = bc.getContext('2d');
       var bg = bctx.createLinearGradient(0, 0, 48, 0);
       bg.addColorStop(0, c1);
       bg.addColorStop(1, c2);
       bctx.fillStyle = bg;
       bctx.fillRect(0, 0, 48, 7);
       bctx.fillStyle = 'rgba(255,255,255,0.28)';
       bctx.fillRect(0, 0, 48, 2);
       return bc;
     };
     window._hpBarRedTex = mkBar('#c0392b', '#ff7675');
     window._hpBarBlueTex = mkBar('#1e6fb8', '#48dbfb');
   }
   var hpW = 48, hpH = 7;
   var hpX = Math.round(car.x - hpW / 2);
   var hpY = Math.round(car.y - 59);
   var fillW = Math.max(0, Math.round(hpW * (car.hp / car.maxHp)));
   ctx.fillStyle = '#0b0e14';
   ctx.fillRect(hpX - 2, hpY - 2, hpW + 4, hpH + 4);
   ctx.fillStyle = '#232b36';
   ctx.fillRect(hpX, hpY, hpW, hpH);
   if (fillW > 0) {
     var bTex = car.isPolice ? window._hpBarBlueTex : window._hpBarRedTex;
     ctx.drawImage(bTex, 0, 0, fillW, hpH, hpX, hpY, fillW, hpH);
   }
   ctx.strokeStyle = 'rgba(220, 235, 250, 0.45)';
   ctx.lineWidth = 1;
   ctx.strokeRect(hpX - 1.5, hpY - 1.5, hpW + 3, hpH + 3);
 }
}
function render() {
    /* YANDEX_PERF_V209 */
    if (state === 'MENU') return;
    if (document.hidden || (window.SDK && (window.SDK.isAdShowing || window.SDK._isPlatformPaused))) return;
    var bg = track ? track.theme.bg : '#12161d';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!player || !track) return;

    ctx.save();
    var sx = shakeTime > 0 ? (Math.random() - 0.5) * shakePower : 0;
    var sy = shakeTime > 0 ? (Math.random() - 0.5) * shakePower : 0;

    var screenYRatio = (track && track.isCircuit) ? 0.50 : C.CAMERA.PLAYER_SCREEN_Y;
    ctx.translate(canvas.width / 2 + sx, canvas.height * screenYRatio + sy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // Видимые границы мира в координатах камеры
    var halfW = (canvas.width / 2) / cam.zoom + 180;
    var topH = (canvas.height * screenYRatio) / cam.zoom + 180;
    var botH = (canvas.height * (1 - screenYRatio)) / cam.zoom + 180;
    var viewMinX = cam.x - halfW;
    var viewMaxX = cam.x + halfW;
    var viewMinY = cam.y - topH;
    var viewMaxY = cam.y + botH;

    // Запечённая бесшовная текстура земли (1 проход вместо 3 — максимум FPS)
    var groundPat = getBakedGroundPattern(ctx, track.biome.id);
    if (groundPat) {
      var gScale = 0.85;
      ctx.save();
      ctx.scale(gScale, gScale);
      ctx.fillStyle = groundPat;
      ctx.fillRect(
        viewMinX / gScale,
        viewMinY / gScale,
        (viewMaxX - viewMinX) / gScale,
        (viewMaxY - viewMinY) / gScale
      );
      ctx.restore();
    }

    drawSprintTrack(viewMinX, viewMaxX, viewMinY, viewMaxY);

    if (track && track.biome && track.biome.id === 'city') {
      ctx.fillStyle = 'rgba(4, 9, 22, 0.32)';
      ctx.fillRect(viewMinX - 80, viewMinY - 80, (viewMaxX - viewMinX) + 160, (viewMaxY - viewMinY) + 160);
      drawTrackPickups(viewMinX, viewMaxX, viewMinY, viewMaxY, true);
    }
    for (var i = 0; i < bots.length; i++) if (bots[i].wrecked) drawCar(bots[i]);
    for (var i = 0; i < bots.length; i++) if (!bots[i].wrecked) drawCar(bots[i]);
    drawCar(player);
    if (state === 'COUNTDOWN' || (state === 'PLAYING' && playerStartMarkerTimer > 0)) {
      drawStartPlayerArrow(player.x, player.y);
    }

    for (var p = particles.length - 1; p >= 0; p--) {
      var pt = particles[p];
      if (pt.x < viewMinX || pt.x > viewMaxX || pt.y < viewMinY || pt.y > viewMaxY) continue;
      var a = Math.max(0, pt.life / pt.maxLife);
      if (pt.isSmoke) {
        ctx.globalAlpha = a * (pt.smokeKind === 'damage' ? 0.82 : 0.55);
        var sImg = (pt.smokeKind === 'damage') ? smokeTexDark : smokeTexLight;
        var dSz = pt.size * 2;
        ctx.drawImage(sImg, pt.x - pt.size, pt.y - pt.size, dSz, dSz);
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        if (pt.size <= 4.2) {
          var psz = pt.size * 1.9;
          ctx.fillRect(pt.x - pt.size, pt.y - pt.size, psz, psz);
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;

    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    for (var f = 0; f < floatTexts.length; f++) {
      var ft = floatTexts[f];
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    if (window.WEATHER) window.WEATHER.drawWorldEffects(ctx, viewMinX, viewMaxX, viewMinY, viewMaxY);
    ctx.restore();
    if (window.WEATHER) window.WEATHER.drawScreenEffects(ctx, canvas.width, canvas.height);
    if (track && track.isCircuit) drawCircuitMinimap();
  }

  function loop(ts) {
    var dt = Math.max(0, Math.min(0.05, (ts - lastTime) / 1000));
    lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', function (e) {
    if (window.CONTROLS && window.CONTROLS.isListening()) return;
    keys[e.code] = true;
    var isPause = window.CONTROLS ? window.CONTROLS.isPauseKey(e.code) : (e.code === 'Escape');
    if (isPause && state === 'PLAYING') {
      if (userPaused) resumeFromPause();
      else openPauseMenu();
    }
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });

  function bindCtrlButton(id, prop) {
    var el = document.getElementById(id);
    if (!el) return;
    var down = function (e) {
      e.preventDefault();
      if (window.AUDIO) window.AUDIO.unlock();
      uiCtrl[prop] = true;
      el.classList.add('pressed');
    };
    var up = function (e) {
      e.preventDefault();
      if (e.targetTouches && e.targetTouches.length > 0) return;
      uiCtrl[prop] = false;
      el.classList.remove('pressed');
    };
    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
    el.addEventListener('mousedown', down);
    el.addEventListener('mouseup', up);
    el.addEventListener('mouseleave', up);
  }

  bindCtrlButton('btnLeft', 'left');
  bindCtrlButton('btnRight', 'right');
  bindCtrlButton('btnGas', 'gas');
  bindCtrlButton('btnBrake', 'brake');
  /* TOUCH_NITRO_LATCH_V198: одно нажатие активирует нитро до полного нуля — повторные тапы не выключают */
  (function bindNitroLatch() {
    var el = document.getElementById('btnNitro');
    if (!el) return;
    var lastTouchTs = 0;
    var activate = function (e) {
      if (e && e.type === 'mousedown' && (performance.now() - lastTouchTs < 550)) return;
      if (e && e.type === 'touchstart') lastTouchTs = performance.now();
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      if (window.AUDIO) window.AUDIO.unlock();
      if (state !== 'PLAYING' || paused || !player || player.wrecked) return;
      if (uiCtrl.nitro) return; // Уже активно — повторные нажатия игнорируем, пока нитро не выгорит до 0%
      if (player.nitro > 5) {
        uiCtrl.nitro = true;
        el.classList.add('pressed', 'nitro-latched');
        el.classList.remove('nitro-empty');
      }
    };
    el.addEventListener('touchstart', activate, { passive: false });
    el.addEventListener('mousedown', activate);
  })();
  window.addEventListener('blur', resetAllInputs);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) resetAllInputs();
  });

  document.getElementById('btnPrevCar').addEventListener('click', function () {
    playUiClick();
    shopCarIndex = (shopCarIndex - 1 + C.CARS.length) % C.CARS.length;
    renderShopUI();
  });
  document.getElementById('btnNextCar').addEventListener('click', function () {
    playUiClick();
    shopCarIndex = (shopCarIndex + 1) % C.CARS.length;
    renderShopUI();
  });

  // === ФОРМАТ ВРЕМЕНИ (MM:SS.d) И МОДУЛЬ КОЛЬЦЕВОГО ЗАЕЗДА (ТРЕК-ДЕНЬ) ===
  function formatRaceTime(sec) {
    var sVal = Math.max(0, Number(sec) || 0);
    var mins = Math.floor(sVal / 60);
    var rem = sVal - mins * 60;
    var whole = Math.floor(rem);
    var tenths = Math.floor((rem - whole) * 10);
    return String(mins).padStart(2, '0') + ':' + String(whole).padStart(2, '0') + '.' + tenths;
  }

  function getDailyCircuitSeed() {
    var nowMs = (window.SDK && typeof window.SDK.getNowMs === 'function') ? window.SDK.getNowMs() : Date.now();
    var d = new Date(nowMs);
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  function computeCircuitTargets(trObj, carCfg, isDaily) {
    var totalD = trObj.loopDist * trObj.totalLaps;
    var baseSpd = Math.max(330, carCfg.maxSpeed || 350);
    // Золото требует хорошей траектории, нитро и/или тюнинга
    var goldSec = Number((totalD / (baseSpd * 0.90)).toFixed(1));
    var silverSec = Number((goldSec * 1.14).toFixed(1));
    var bronzeSec = Number((goldSec * 1.30).toFixed(1));
    var mult = isDaily ? 1.0 : 0.45;
    return {
      bronze: { time: bronzeSec, reward: Math.round(120 * mult / 10) * 10 },
      silver: { time: silverSec, reward: Math.round(220 * mult / 10) * 10 },
      gold:   { time: goldSec,   reward: Math.round(380 * mult / 10) * 10 }
    };
  }

  function renderCircuitPreviewCanvas(trObj) {
    var c = document.getElementById('circuitPreviewCanvas');
    if (!c || !trObj || !trObj.points) return;
    var g = c.getContext('2d');
    var W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    var pts = trObj.points;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < pts.length; i++) {
      if (pts[i].x < minX) minX = pts[i].x;
      if (pts[i].x > maxX) maxX = pts[i].x;
      if (pts[i].y < minY) minY = pts[i].y;
      if (pts[i].y > maxY) maxY = pts[i].y;
    }
    var pad = 16;
    var sc = Math.min((W - pad * 2) / Math.max(1, maxX - minX), (H - pad * 2) / Math.max(1, maxY - minY));
    var ox = W * 0.5 - ((minX + maxX) * 0.5) * sc;
    var oy = H * 0.5 - ((minY + maxY) * 0.5) * sc;

    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pts[0].x * sc + ox, pts[0].y * sc + oy);
    for (var j = 1; j < pts.length; j++) g.lineTo(pts[j].x * sc + ox, pts[j].y * sc + oy);
    g.closePath();
    g.strokeStyle = '#0d1218';
    g.lineWidth = 13;
    g.stroke();
    g.strokeStyle = '#5c6a78';
    g.lineWidth = 8.5;
    g.stroke();
    g.strokeStyle = '#ffd447';
    g.setLineDash([5, 5]);
    g.lineWidth = 1.6;
    g.stroke();
    g.setLineDash([]);

    // Точка старта/финиша
    var sx = pts[0].x * sc + ox;
    var sy = pts[0].y * sc + oy;
    g.fillStyle = '#2ecc71';
    g.strokeStyle = '#0b1015';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(sx, sy, 5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  }

  var CIRCUIT_DAILY_GEN_LIMIT = 5;
  var CIRCUIT_GEN_KEY = 'spark_racer_circ_gen_v1';

  function getCircuitGenLeft() {
    var today = String(getDailyCircuitSeed());
    try {
      var raw = JSON.parse(localStorage.getItem(CIRCUIT_GEN_KEY) || '{}') || {};
      if (raw.date === today && typeof raw.left === 'number') {
        return Math.max(0, Math.min(CIRCUIT_DAILY_GEN_LIMIT, raw.left));
      }
    } catch (e) {}
    return CIRCUIT_DAILY_GEN_LIMIT;
  }

  function spendCircuitGen() {
    var left = getCircuitGenLeft();
    if (left <= 0) return false;
    var today = String(getDailyCircuitSeed());
    try {
      localStorage.setItem(CIRCUIT_GEN_KEY, JSON.stringify({ date: today, left: left - 1 }));
    } catch (e) {}
    return true;
  }

  function renderCircuitUI() {
    if (!circuitSeed) {
      circuitSeed = getDailyCircuitSeed();
      circuitIsDaily = true;
    }
    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    var carCfg = getSelectedCarConfig();
    var previewTrack = window.TRACKS.buildCircuitTrack(circuitSeed, circuitIsDaily);
    circuitTargets = computeCircuitTargets(previewTrack, carCfg, circuitIsDaily);

    var seedKey = (circuitIsDaily ? 'daily_' : 'custom_') + circuitSeed;
    var rec = window.SDK.getCircuitEntry(seedKey);

    var tagEl = document.getElementById('circuitModeTag');
    var titleEl = document.getElementById('circuitTitle');
    var nameEl = document.getElementById('circuitTrackName');
    var bestEl = document.getElementById('circuitBestTime');
    var startBtn = document.getElementById('btnCircuitStart');
    var newBtn = document.getElementById('btnCircuitNewTrack');
    var backBtn = document.getElementById('btnCircuitBack');

    if (tagEl) tagEl.textContent = circuitIsDaily ? (isRuNow ? 'ТРЕК-ДЕНЬ' : 'TRACK OF THE DAY') : (isRuNow ? 'СЛУЧАЙНОЕ КОЛЬЦО' : 'CUSTOM CIRCUIT');
    if (titleEl) titleEl.textContent = isRuNow ? 'КОЛЬЦЕВОЙ ЗАЕЗД' : 'CIRCUIT TIME TRIAL';
    if (nameEl) {
      nameEl.textContent = (circuitIsDaily ? (isRuNow ? 'Трек дня' : 'Daily Track') : (isRuNow ? 'Трасса #' + (circuitSeed % 999) : 'Track #' + (circuitSeed % 999))) +
        ' • ' + previewTrack.distKm + (isRuNow ? ' км' : ' km');
    }
    if (bestEl) {
      bestEl.textContent = (isRuNow ? 'Рекорд: ' : 'Best: ') + (rec.bestTime > 0 ? formatRaceTime(rec.bestTime) : '—');
    }
    if (startBtn) startBtn.textContent = isRuNow ? 'СТАРТ (3 КРУГА)' : 'START (3 LAPS)';
    if (newBtn) {
      var genLeft = getCircuitGenLeft();
      if (genLeft > 0) {
        newBtn.className = 'btn btn-shop';
        newBtn.textContent = (isRuNow ? 'НОВАЯ ТРАССА (' : 'NEW TRACK (') + genLeft + '/' + CIRCUIT_DAILY_GEN_LIMIT + ')';
      } else {
        newBtn.className = 'btn btn-disabled';
        newBtn.textContent = isRuNow ? 'ЛИМИТ НА СЕГОДНЯ' : 'DAILY LIMIT';
      }
    }
    if (backBtn) backBtn.textContent = isRuNow ? 'НАЗАД' : 'BACK';

    renderCircuitPreviewCanvas(previewTrack);

    var mBox = document.getElementById('circuitMedalsBox');
    if (mBox) {
      var tiers = [
        { lvl: 1, key: 'bronze', ru: 'БРОНЗА', en: 'BRONZE', col: '#d68642' },
        { lvl: 2, key: 'silver', ru: 'СЕРЕБРО', en: 'SILVER', col: '#cfd9e2' },
        { lvl: 3, key: 'gold',   ru: 'ЗОЛОТО', en: 'GOLD',   col: '#ffd84d' }
      ];
      mBox.innerHTML = tiers.map(function (tObj) {
        var tg = circuitTargets[tObj.key];
        var done = (rec.medals || 0) >= tObj.lvl;
        var svg = '<svg viewBox="0 0 28 28" width="24" height="24">' +
          '<circle cx="14" cy="14" r="10.5" fill="' + (done ? tObj.col : '#2a333d') + '" stroke="#0d1117" stroke-width="2.2"/>' +
          '<circle cx="14" cy="14" r="6.5" fill="none" stroke="' + (done ? '#ffffff' : '#556372') + '" stroke-width="1.3" opacity="0.7"/>' +
          '</svg>';
        return '<div class="circuit-medal-card' + (done ? ' earned' : '') + '">' +
          svg +
          '<span class="cm-name">' + (isRuNow ? tObj.ru : tObj.en) + '</span>' +
          '<span class="cm-time">' + formatRaceTime(tg.time) + '</span>' +
          '<span class="cm-reward">' + (done ? (isRuNow ? 'ВЗЯТО ✓' : 'DONE ✓') : ('+' + tg.reward + '$')) + '</span>' +
        '</div>';
      }).join('');
    }
    updateAllStatsUI();
    var cmEl = document.getElementById('circuitMoney');
    var crEl = document.getElementById('circuitRep');
    if (cmEl) cmEl.textContent = window.SDK.saveData.money;
    if (crEl) crEl.textContent = window.SDK.saveData.rep;
  }

  function buildCircuitMinimapCache() {
    if (!track || !track.isCircuit || !track.points) return;
    var pts = track.points;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < pts.length; i++) {
      if (pts[i].x < minX) minX = pts[i].x;
      if (pts[i].x > maxX) maxX = pts[i].x;
      if (pts[i].y < minY) minY = pts[i].y;
      if (pts[i].y > maxY) maxY = pts[i].y;
    }
    var sz = 92, pad = 10;
    var sc = Math.min((sz - pad * 2) / Math.max(1, maxX - minX), (sz - pad * 2) / Math.max(1, maxY - minY));
    var ox = sz * 0.5 - ((minX + maxX) * 0.5) * sc;
    var oy = sz * 0.5 - ((minY + maxY) * 0.5) * sc;
    circuitBounds = { sc: sc, ox: ox, oy: oy };

    var c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    var g = c.getContext('2d');
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(pts[0].x * sc + ox, pts[0].y * sc + oy);
    for (var j = 1; j < pts.length; j++) g.lineTo(pts[j].x * sc + ox, pts[j].y * sc + oy);
    g.closePath();
    g.strokeStyle = 'rgba(200, 220, 240, 0.72)';
    g.lineWidth = 4;
    g.stroke();

    // Линия старта
    g.fillStyle = '#2ecc71';
    g.beginPath();
    g.arc(pts[0].x * sc + ox, pts[0].y * sc + oy, 3, 0, Math.PI * 2);
    g.fill();
    circuitMinimapBase = c;
  }

  function drawCircuitMinimap() {
    var mm = document.getElementById('circuitMinimap');
    if (!mm || mm.classList.contains('hidden') || !circuitMinimapBase || !circuitBounds || !player) return;
    var g = mm.getContext('2d');
    g.clearRect(0, 0, mm.width, mm.height);
    g.drawImage(circuitMinimapBase, 0, 0);
    var px = player.x * circuitBounds.sc + circuitBounds.ox;
    var py = player.y * circuitBounds.sc + circuitBounds.oy;
    g.fillStyle = '#ffd447';
    g.strokeStyle = '#0a0e13';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(px, py, 4.2, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  function startCircuitRace(seedNum, isDaily) {
    /* CIRCUIT_REPAIR_GUARD_V194 */
    var _cRepSt = getCarRepairState();
    if (_cRepSt.needsRepair) {
      openRepairModal(_cRepSt.car, _cRepSt.ratio);
      return;
    }
    raceMode = 'CIRCUIT';
    raceElapsedTime = 0;
    circuitSeed = seedNum || getDailyCircuitSeed();
    circuitIsDaily = !!isDaily;
    window._lastRaceWasWreck = false;

    track = window.TRACKS.buildCircuitTrack(circuitSeed, circuitIsDaily);
    var carCfg = getSelectedCarConfig();
    var upg = window.SDK.getCarUpgrades(carCfg.id);
    var pMaxSpeed = carCfg.maxSpeed + (upg.speed || 0) * C.UPGRADES.speed.bonusPerLvl;
    var pMaxHp = carCfg.maxHp + (upg.hp || 0) * C.UPGRADES.hp.bonusPerLvl;
    circuitTargets = computeCircuitTargets(track, carCfg, circuitIsDaily);

    particles = [];
    skidMarks = [];
    floatTexts = [];
    roundEarnedMoney = 0;
    roundDriftMoney = 0;
    roundPickupMoney = 0;
    roundKoMoney = 0;
    roundTrickMoney = 0;
    roundEarnedRep = 0;
    resetRaceAfkTrack();
    x2Used = false;
    raceFinishOrder = 0;
    shakeTime = 0;
    shakePower = 10;
    userPaused = false;
    paused = false;
    resetAllInputs();
    uiCtrl.nitro = false;
    bots = [];

    var p0 = track.points[0];
    var p1 = track.points[2];
    var startAngle = Math.atan2(p1.y - p0.y, p1.x - p0.x);

    player = createCar(p0.x, p0.y, startAngle, carCfg, carCfg.color, true, pMaxSpeed, pMaxHp);
    player.hp = pMaxHp;
    player.lap = 1;
    player.cp1 = false;
    player.cp2 = false;
    var pSkinNow = (window.SDK && window.SDK.getCarSkin) ? window.SDK.getCarSkin(carCfg.id) : 'stock';
    if (pSkinNow && pSkinNow !== 'stock' && (!window.SDK.isSkinOwned || window.SDK.isSkinOwned(carCfg.id, pSkinNow))) {
      player.sprite = carCfg.id + '_' + pSkinNow;
      getLazyCarSprite(player.sprite);
    }

    cam.x = player.x;
    cam.y = player.y;
    cam.zoom = C.CAMERA.PORTRAIT_ZOOM * 0.80;

    buildCircuitMinimapCache();
    showOverlay(null);
    state = 'COUNTDOWN';
    countdownTimer = 2.6;
    lastCountNum = 4;
    comboCount = 0;
    comboTimer = 0;
    playerStartMarkerTimer = 2.4;

    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    var lPl = document.getElementById('lblPlace');
    var lDs = document.getElementById('lblDist');
    if (lPl) lPl.textContent = isRuNow ? 'Круг' : 'Lap';
    if (lDs) lDs.textContent = isRuNow ? 'Время' : 'Time';

    var cHudStart = document.getElementById('comboHud');
    if (cHudStart) cHudStart.classList.add('hidden');
    var hudElNow = document.getElementById('hud');
    if (hudElNow) {
      hudElNow.setAttribute('data-biome', (track && track.biome && track.biome.id) ? track.biome.id : 'forest');
      hudElNow.classList.remove('hidden');
    }
    var mmEl = document.getElementById('circuitMinimap');
    if (mmEl) mmEl.classList.remove('hidden');

    var elPl = document.getElementById('valPlace');
    var elDs = document.getElementById('valDist');
    var elDb = document.getElementById('distBar');
    var elMn = document.getElementById('valMoney');
    var elRp = document.getElementById('valRep');
    var elHb = document.getElementById('hpBar');
    var elHt = document.getElementById('hpText');
    var elNb = document.getElementById('nitroBar');
    if (elPl) elPl.textContent = '1/' + track.totalLaps;
    if (elDs) elDs.textContent = '00:00.0';
    if (elDb) elDb.style.width = '0%';
    if (elMn) elMn.textContent = window.SDK.saveData.money;
    if (elRp) elRp.textContent = window.SDK.saveData.rep;
    if (elHb) { elHb.style.width = '100%'; elHb.style.background = '#2ecc71'; }
    if (elHt) elHt.textContent = 'HP 100%';
    if (elNb) elNb.style.width = '100%';
    if (window._hudCache && window._hudCache.st) window._hudCache.st = {};

    requestAnimationFrame(alignRepBadge);
    document.getElementById('countdownOverlay').classList.remove('hidden');
    updateTouchVisibility();
    if (window.WEATHER) window.WEATHER.initForTrack(track, canvas.width, canvas.height);
  }

  function finishCircuitRace() {
    if (state !== 'PLAYING') return;
    resetAllInputs();
    state = 'RESULT';
    userPaused = false;
    window.SDK.gameplayStop();
    window.AUDIO.updateEngine(0, false, false);
    window.AUDIO.playFinish();

    var mmEl = document.getElementById('circuitMinimap');
    if (mmEl) mmEl.classList.add('hidden');

    var isEn = window.LANG && window.LANG.current === 'en';
    var finSec = Number(raceElapsedTime.toFixed(2));
    syncAfkWarnHud(false);
    var isAfkCirc = isRaceAfk(0);
    var seedKey = (circuitIsDaily ? 'daily_' : 'custom_') + circuitSeed;
    var rec = window.SDK.getCircuitEntry(seedKey);
    var prevMedals = rec.medals || 0;
    var isNewRec = (!isAfkCirc && finSec > 0 && (!rec.bestTime || finSec < rec.bestTime));
    if (isNewRec) rec.bestTime = finSec;

    var earnedLvl = 0;
    if (!isAfkCirc && circuitTargets && finSec > 0) {
      if (finSec <= circuitTargets.gold.time) earnedLvl = 3;
      else if (finSec <= circuitTargets.silver.time) earnedLvl = 2;
      else if (finSec <= circuitTargets.bronze.time) earnedLvl = 1;
    }

    var cashReward = 0;
    if (earnedLvl > prevMedals && circuitTargets) {
      if (prevMedals < 1 && earnedLvl >= 1) cashReward += circuitTargets.bronze.reward;
      if (prevMedals < 2 && earnedLvl >= 2) cashReward += circuitTargets.silver.reward;
      if (prevMedals < 3 && earnedLvl >= 3) cashReward += circuitTargets.gold.reward;
      rec.medals = earnedLvl;
    } else if (isNewRec) {
      cashReward = 30;
    }

    // Явно фиксируем рекорд и историю трасс в saveData
    window.SDK.saveData.circuitData[seedKey] = {
      bestTime: rec.bestTime || finSec,
      medals: Math.max(prevMedals, rec.medals || 0)
    };
    if (window.SDK.addCircuitHistory) window.SDK.addCircuitHistory(circuitSeed, circuitIsDaily);

    roundEarnedMoney = Math.max(0, Math.round(cashReward + roundDriftMoney + roundPickupMoney + roundKoMoney + roundTrickMoney));
    roundEarnedRep = (earnedLvl > prevMedals) ? (earnedLvl * 10) : 0;
    if (isAfkCirc) {
      cashReward = 0;
      roundDriftMoney = 0;
      roundPickupMoney = 0;
      roundKoMoney = 0;
      roundTrickMoney = 0;
      roundEarnedMoney = 0;
      roundEarnedRep = 0;
    }

    if (roundEarnedMoney > 0) playCashSound();
    /* ACH_CIRCUIT_CLOUD_ORDER_V197 */
    window.SDK.saveData.money = Math.max(0, Math.round((Number(window.SDK.saveData.money) || 0) + roundEarnedMoney));
    window.SDK.saveData.rep = Math.max(0, Math.round((Number(window.SDK.saveData.rep) || 0) + roundEarnedRep));

    if (!isAfkCirc && window.ACHIEVEMENTS) {
      window.ACHIEVEMENTS.addStat('circuitRaces', 1);
      if (isNewRec) window.ACHIEVEMENTS.addStat('timeRecords', 1);
      if (earnedLvl > prevMedals) {
        window.ACHIEVEMENTS.addStat('circuitMedals', earnedLvl - prevMedals);
        if (earnedLvl === 3 && prevMedals < 3) window.ACHIEVEMENTS.addStat('circuitGolds', 1);
      }
      window.ACHIEVEMENTS.check();
    }
    window.SDK.saveAll(true);

    showOverlay('resultOverlay');
    var podiumPlace = (earnedLvl === 3) ? 1 : (earnedLvl === 2 ? 2 : (earnedLvl === 1 ? 3 : 0));
    if (typeof renderResultPodium === 'function') renderResultPodium(podiumPlace);

    var medalNamesRu = ['', 'БРОНЗА!', 'СЕРЕБРО!', 'ЗОЛОТО!'];
    var medalNamesEn = ['', 'BRONZE!', 'SILVER!', 'GOLD!'];
    document.getElementById('resultTitle').textContent = earnedLvl > 0
      ? (isEn ? medalNamesEn[earnedLvl] : medalNamesRu[earnedLvl])
      : (isEn ? 'FINISH!' : 'ФИНИШ!');

    var nextGoalMsg = '';
    if (earnedLvl < 3 && circuitTargets) {
      var nextGoal = (earnedLvl < 1) ? circuitTargets.bronze.time : (earnedLvl < 2 ? circuitTargets.silver.time : circuitTargets.gold.time);
      nextGoalMsg = isEn
        ? ('Beat ' + formatRaceTime(nextGoal) + ' for the next medal!')
        : ('Побей ' + formatRaceTime(nextGoal) + ' для следующей медали!');
    }

    renderFinishSummary({
      mode: 'CIRCUIT',
      isWreck: false,
      isAfk: isAfkCirc,
      timeSec: finSec,
      isNewRec: isNewRec,
      medalMoney: cashReward,
      pickupMoney: roundPickupMoney,
      koMoney: roundKoMoney,
      trickMoney: roundTrickMoney,
      driftMoney: roundDriftMoney,
      totalMoney: roundEarnedMoney,
      totalRep: roundEarnedRep,
      nextGoalText: nextGoalMsg,
      x2: false
    });
    /* X2_AVAIL_CIRCUIT_V192 */
    var btnX2 = document.getElementById('btnX2Ad');
    var _canX2Circ = roundEarnedMoney > 0 && (!window.SDK || !window.SDK.isRewardedAvailable || window.SDK.isRewardedAvailable());
    if (_canX2Circ) btnX2.classList.remove('hidden');
    else btnX2.classList.add('hidden');
    if (window.SDK && typeof window.SDK.refreshRewardedAvailability === 'function') {
      window.SDK.refreshRewardedAvailability(roundEarnedMoney > 0 && !x2Used);
    }

    var btnRest = document.getElementById('btnRestart');
    if (btnRest) {
      btnRest.textContent = window.LANG.t('restart');
      btnRest.className = 'btn btn-primary';
    }
    if (typeof syncResultRepairButton === 'function') syncResultRepairButton();
    if (window.SDK.queueRoundEndAd) window.SDK.queueRoundEndAd({ reason: 'FINISH', mode: 'CIRCUIT', biomeIndex: -1 });
  }

  function getAllCircuitSlots() {
    var list = [{ seed: getDailyCircuitSeed(), isDaily: true }];
    var hist = (window.SDK && window.SDK.saveData && Array.isArray(window.SDK.saveData.circuitHistory))
      ? window.SDK.saveData.circuitHistory
      : [];
    for (var hi = 0; hi < hist.length; hi++) {
      var sn = Number(hist[hi]);
      if (sn) list.push({ seed: sn, isDaily: false });
    }
    return list;
  }

  function stepCircuitSlot(delta) {
    var slots = getAllCircuitSlots();
    if (slots.length <= 1) return;
    var curIdx = 0;
    for (var i = 0; i < slots.length; i++) {
      if (slots[i].isDaily === circuitIsDaily && slots[i].seed === circuitSeed) {
        curIdx = i;
        break;
      }
    }
    var nextIdx = (curIdx + delta + slots.length) % slots.length;
    circuitSeed = slots[nextIdx].seed;
    circuitIsDaily = slots[nextIdx].isDaily;
    renderCircuitUI();
  }

  var btnOpenCircuitEl = document.getElementById('btnOpenCircuit');
  if (btnOpenCircuitEl) {
    btnOpenCircuitEl.addEventListener('click', function () {
      playUiClick();
      if (!circuitSeed) {
        circuitSeed = getDailyCircuitSeed();
        circuitIsDaily = true;
      }
      renderCircuitUI();
      showOverlay('circuitOverlay');
    });
  }
  var btnCircuitPrevEl = document.getElementById('btnCircuitPrev');
  if (btnCircuitPrevEl) {
    btnCircuitPrevEl.addEventListener('click', function () {
      playUiClick();
      stepCircuitSlot(-1);
    });
  }
  var btnCircuitNextEl = document.getElementById('btnCircuitNext');
  if (btnCircuitNextEl) {
    btnCircuitNextEl.addEventListener('click', function () {
      playUiClick();
      stepCircuitSlot(1);
    });
  }
  var btnCircuitStartEl = document.getElementById('btnCircuitStart');
  if (btnCircuitStartEl) {
    btnCircuitStartEl.addEventListener('click', function () {
      playUiClick();
      var _cCar = getSelectedCarConfig();
      var _cRepChk = getCarRepairState(_cCar);
      if (_cRepChk.needsRepair) { openRepairModal(_cRepChk.car, _cRepChk.ratio); return; }
      var _cSk = (window.SDK && window.SDK.getCarSkin) ? window.SDK.getCarSkin(_cCar.id) : 'stock';
      ensureRaceAssetsReady(_cCar, _cSk, 'forest', function () { startCircuitRace(circuitSeed, circuitIsDaily); });
    });
  }
  var btnCircuitNewEl = document.getElementById('btnCircuitNewTrack');
  if (btnCircuitNewEl) {
    btnCircuitNewEl.addEventListener('click', function () {
      if (getCircuitGenLeft() <= 0) return;
      playUiClick();
      if (!spendCircuitGen()) return;
      circuitSeed = Math.floor(100000 + Math.random() * 899999);
      circuitIsDaily = false;
      if (window.SDK && window.SDK.addCircuitHistory) {
        window.SDK.addCircuitHistory(circuitSeed, false);
        window.SDK.saveAll();
      }
      renderCircuitUI();
    });
  }
  var btnCircuitBackEl = document.getElementById('btnCircuitBack');
  if (btnCircuitBackEl) {
    btnCircuitBackEl.addEventListener('click', function () {
      playUiClick();
      showOverlay('menuOverlay');
    });
  }

  document.getElementById('btnOpenCareer').addEventListener('click', function () {
    playUiClick();
    careerMode = 'standard';
    careerHardcore = false;
    renderCareerUI();
    showOverlay('careerOverlay');
  });
  document.getElementById('btnOpenShop').addEventListener('click', function () {
    /* SHOP_TAB_SMART_V199 */
    playUiClick();
    var selCarNow = getSelectedCarConfig();
    shopCarIndex = selCarNow.tier;
    var selRepSt = getCarRepairState(selCarNow);
    shopActiveTab = selRepSt.needsRepair ? 'tuning' : 'overview';
    renderShopUI();
    showOverlay('shopOverlay');
  });
  function getMusicBtnLabel() {
    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    var on = !(window.SDK && window.SDK.musicEnabled === false);
    return isRuNow ? ('Музыка: ' + (on ? 'ВКЛ' : 'ВЫКЛ')) : ('Music: ' + (on ? 'ON' : 'OFF'));
  }

  var btnToggleMusicEl = document.getElementById('btnToggleMusic');
  if (btnToggleMusicEl) {
    btnToggleMusicEl.addEventListener('click', function () {
      window.SDK.musicEnabled = !(window.SDK.musicEnabled !== false);
      playUiClick();
      btnToggleMusicEl.textContent = getMusicBtnLabel();
      if (window.MUSIC) {
        if (window.MUSIC.savePref) window.MUSIC.savePref(window.SDK.musicEnabled);
        if (!window.SDK.musicEnabled && window.MUSIC.stop) window.MUSIC.stop();
        if (window.MUSIC.setPaused) window.MUSIC.setPaused(!window.SDK.musicEnabled);
      }
    });
  }

  // === ПОДТВЕРЖДЕНИЕ ПОКУПКИ ОКРАСКИ (ВИНИЛА) ===
  var pendingSkinPurchase = null;
  function openSkinConfirmModal(carObj, skObj, priceVal) {
    var ov = document.getElementById('confirmSkinOverlay');
    if (!ov) return;
    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    pendingSkinPurchase = { car: carObj, sk: skObj, price: priceVal };
    var tEl = document.getElementById('confirmSkinTitle');
    var dEl = document.getElementById('confirmSkinDesc');
    var yBtn = document.getElementById('btnConfirmSkinYes');
    var nBtn = document.getElementById('btnConfirmSkinNo');
    var skName = isRuNow ? skObj.ru : skObj.en;
    var cName = isRuNow ? carObj.nameRu : carObj.nameEn;
    if (tEl) tEl.textContent = isRuNow ? 'ПОКУПКА ОКРАСКИ' : 'BUY PAINT';
    if (dEl) {
      dEl.textContent = isRuNow
        ? ('Купить окраску «' + skName + '» для ' + cName + ' за ' + priceVal + '$?')
        : ('Buy "' + skName + '" paint for ' + cName + ' for ' + priceVal + '$?');
    }
    if (yBtn) yBtn.textContent = isRuNow ? ('КУПИТЬ (' + priceVal + '$)') : ('BUY (' + priceVal + '$)');
    if (nBtn) nBtn.textContent = isRuNow ? 'ОТМЕНА' : 'CANCEL';
    ov.classList.remove('hidden');
  }

  (function bindSkinConfirm() {
    var ov = document.getElementById('confirmSkinOverlay');
    var yBtn = document.getElementById('btnConfirmSkinYes');
    var nBtn = document.getElementById('btnConfirmSkinNo');
    if (yBtn) {
      yBtn.addEventListener('click', function () {
        if (!pendingSkinPurchase) return;
        var p = pendingSkinPurchase;
        pendingSkinPurchase = null;
        if (ov) ov.classList.add('hidden');
        if (window.SDK.saveData.money >= p.price && !window.SDK.isSkinOwned(p.car.id, p.sk.id)) {
          playCashSound();
          window.SDK.saveData.money = Math.max(0, Math.round(window.SDK.saveData.money - p.price));
          window.SDK.unlockSkin(p.car.id, p.sk.id);
          window.SDK.setCarSkin(p.car.id, p.sk.id);
          window.SDK.saveAll();
          updateAllStatsUI();
          renderShopUI();
        }
      });
    }
    if (nBtn) {
      nBtn.addEventListener('click', function () {
        playUiClick();
        pendingSkinPurchase = null;
        if (ov) ov.classList.add('hidden');
      });
    }
    if (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) {
          pendingSkinPurchase = null;
          ov.classList.add('hidden');
        }
      });
    }
  })();

  // === РЕПЛИКИ ПЕРСОНАЖЕЙ ПРИ ПОВЫШЕНИИ СЛОЖНОСТИ (x2, x3, x4...) ===
  /* DIFF_STORY_UNIFIED_V191 */
  var DIFF_STORY_CHARS = {
    forest:  { ruName: 'Ника «Искра»',  enName: 'Nika "Spark"',    ruRole: 'Механик и напарница', enRole: 'Mechanic & Partner', avatar: 'assets/chars/char_forest.png' },
    desert:  { ruName: 'Джек «Пыльный»', enName: 'Dusty Jack',      ruRole: 'Рейдер каньонов',     enRole: 'Canyon Raider',      avatar: 'assets/chars/char_desert.png' },
    winter:  { ruName: 'Инга «Вьюга»',  enName: 'Inga "Blizzard"', ruRole: 'Королева дрифта',     enRole: 'Drift Queen',        avatar: 'assets/chars/char_winter.png' },
    city:    { ruName: 'Шериф Маркус',  enName: 'Sheriff Marcus',  ruRole: 'Глава перехватчиков', enRole: 'Interceptor Chief',  avatar: 'assets/chars/char_city.png' },
    volcano: { ruName: 'Виктор «Барон»', enName: 'Viktor "Baron"', ruRole: 'Чемпион лиги',        enRole: 'League Champion',    avatar: 'assets/chars/char_volcano.png' }
  };

  var DIFF_STORY_LINES = {
    forest: {
      ru: [
        'Сложность x{d}! Трасса стала длиннее, а соперники злее — не жалей нитро на прямых!',
        'Ого, уже x{d}! Лес шуток не прощает: держи дистанцию от копов и режь повороты!',
        'Уровень x{d} — серьёзная заявка! Я подкрутила твой движок, теперь дело за тобой!',
        'На x{d} здесь ездят только профи. Береги кузов и собирай бонусы на обочине!',
        'Сложность x{d}! Покажи этому лесу, кто тут настоящий король грунтовки!'
      ],
      en: [
        'Difficulty x{d}! Longer track and tougher rivals — burn that nitro on the straights!',
        'Whoa, x{d} already! Watch out for police roadblocks and nail every forest corner!',
        'Level x{d} is no joke! I tuned your ride — now go crush them!',
        'Only pros survive x{d} here. Save your hull and grab every pickup!',
        'Difficulty x{d}! Show these woods who rules the dirt!'
      ]
    },
    desert: {
      ru: [
        'Хех, сложность x{d}! Песок горячий, а гонщики голодные — вдави газ в пол!',
        'Уже x{d}? В каньонах выживает тот, кто не боится тарана и пыли в глаза!',
        'Сложность x{d} — каньон стал длиннее, а награда жирнее. Забери своё золото!',
        'На x{d} тут настоящее пекло! Не зевай перед трамплинами, рви вперёд!',
        'Уровень x{d}! Пусть соперники глотают пыль из-под твоих колёс!'
      ],
      en: [
        'Heh, difficulty x{d}! Hot sand and hungry rivals — floor it!',
        'Already x{d}? Only the toughest survive the canyon heat!',
        'Difficulty x{d} — longer canyon, bigger cash. Go take what is yours!',
        'It is pure inferno on x{d}! Nail every ramp and push hard!',
        'Level x{d}! Make them eat your dust!'
      ]
    },
    winter: {
      ru: [
        'Сложность x{d}. Лёд стал ещё коварнее — держи угол в дрифте и не паникуй.',
        'Уровень x{d}… Холодный расчёт и точный руль принесут тебе победу на этом льду.',
        'Уже x{d}! Соперники ускорились, но в заносе тебе нет равных. Вперёд!',
        'Сложность x{d}: длинный ледяной серпантин. Используй нитро только на выходе!',
        'На x{d} метель не щадит слабых. Докажи, что холод тебе нипочём!'
      ],
      en: [
        'Difficulty x{d}. The ice is even slicker — hold your drift and stay calm.',
        'Level x{d}... Cold focus and clean steering will win this frozen track.',
        'Already x{d}! Rivals are faster, but nobody drifts like you. Go!',
        'Difficulty x{d}: a longer icy run. Hit nitro only out of the corners!',
        'The blizzard shows no mercy on x{d}. Prove the cold cannot stop you!'
      ]
    },
    city: {
      ru: [
        'Уровень x{d} — я поднял на ноги весь отдел! Блокпосты усилены, так что сегодня тебе просто так не уйти.',
        'Снова на моих улицах, и уже на x{d}? Мои перехватчики стали быстрее — посмотрим, как долго удержишь отрыв!',
        'Внимание всем экипажам, нарушитель вышел на x{d}! Перекрыть проспект и прижать его к обочине!',
        'Признаю, на x{d} ты держишься достойно — большинство давно бы стояли на штрафстоянке. Но погоня ещё не окончена!',
        'Сложность x{d}! Если сумеешь уйти от моих патрулей и сейчас — снимаю фуражку, дальше тебя ждут испытания похлеще.'
      ],
      en: [
        'Level x{d} — I put the whole precinct on alert! Roadblocks are reinforced, you are not getting away easy tonight.',
        'Back on my streets at x{d}? My interceptors got faster — let us see how long you can hold the lead!',
        'All units, suspect is pushing x{d}! Seal the avenue and force him to the curb!',
        'I will admit it, holding up at x{d} takes skill — most would be in the impound by now. Still, the chase is not over!',
        'Difficulty x{d}! If you outrun my patrols even now, hats off — tougher roads await you ahead.'
      ]
    },
    volcano: {
      ru: [
        'Сложность x{d}! Лава кипит сильнее, а мои гонщики злее — посмотрим, чего ты стоишь!',
        'Уровень x{d} в кальдере! Здесь проверяют не только мотор, но и стальные нервы!',
        'Уже x{d}?! Ты снова лезешь за моей короной — проверь, выдержит ли твоя броня!',
        'На x{d} промедление равно поражению. Перелетай разломы на полном газу, если смелый!',
        'Сложность x{d}! Пройди сквозь этот огонь — и я лично признаю тебя достойным соперником!'
      ],
      en: [
        'Difficulty x{d}! Lava boils hotter and my crew hits harder — show me what you are made of!',
        'Level x{d} in the caldera! This tests both your engine and your steel nerves!',
        'Already x{d}?! Coming after my crown again — let us see if your armor holds!',
        'Hesitation means defeat on x{d}. Fly over the lava gaps at full throttle if you dare!',
        'Difficulty x{d}! Survive this fire and I will personally call you a worthy rival!'
      ]
    }
  };

  /* DIFF_STORY_SAFE_CLOSE_V195 */
  function showDiffStoryIfNew(biomeId, trIdx, diffVal, onDone) {
    var storeKey = 'spark_racer_diff_story_seen_v1';
    var seen = {};
    try { seen = JSON.parse(localStorage.getItem(storeKey) || '{}') || {}; } catch (e) { seen = {}; }
    var tag = trIdx + '_x' + diffVal;
    if (seen[tag]) return false;
    seen[tag] = true;
    try { localStorage.setItem(storeKey, JSON.stringify(seen)); } catch (e) {}

    var ov = document.getElementById('storyOverlay');
    var av = document.getElementById('storyAvatar');
    var nm = document.getElementById('storyName');
    var rl = document.getElementById('storyRole');
    var tx = document.getElementById('storyText');
    var sk = document.getElementById('btnStorySkip');
    if (!ov || !tx || !sk) return false;

    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    var ch = DIFF_STORY_CHARS[biomeId] || DIFF_STORY_CHARS.forest;
    var charColors = { forest: '#2ecc71', desert: '#e67e22', winter: '#3498db', city: '#00d2d3', volcano: '#ff4757' };
    var pool = (DIFF_STORY_LINES[biomeId] || DIFF_STORY_LINES.forest)[isRuNow ? 'ru' : 'en'];
    var line = pool[(diffVal - 2 + trIdx) % pool.length].replace('{d}', String(diffVal));

    if (av) av.src = ch.avatar;
    if (nm) {
      nm.textContent = isRuNow ? ch.ruName : ch.enName;
      nm.style.color = charColors[biomeId] || '#2ecc71';
    }
    if (rl) rl.textContent = isRuNow ? ch.ruRole : ch.enRole;
    tx.textContent = line;
    sk.textContent = isRuNow ? 'ПОЕХАЛИ! ▶' : "LET'S GO! ▶";

    ov.classList.remove('hidden');
    var finished = false;
    var closeStory = function (e) {
      if (finished) return;
      if (e && e.type === 'keydown') {
        if (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'Escape') return;
        e.preventDefault();
      }
      if (e && typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      finished = true;
      playUiClick();
      ov.classList.add('hidden');
      sk.removeEventListener('click', closeStory, true);
      ov.removeEventListener('click', closeStory, true);
      window.removeEventListener('keydown', closeStory, true);
      if (onDone) onDone();
    };
    sk.addEventListener('click', closeStory, true);
    ov.addEventListener('click', closeStory, true);
    window.addEventListener('keydown', closeStory, true);
    return true;
  }


  // === NIKA_CAR_BUY_CONGRATS_V147 ===
  var NIKA_CAR_QUOTES = {
    street: {
      ru: 'Ого, Дрифт-Купе! Поздравляю! Наконец-то можно входить в повороты боком, а не с закрытыми глазами. Соперники будут глотать дым от твоих шин!',
      en: 'Whoa, the Drift Coupe! Congrats! Now you can slide through corners sideways like a pro. Rivals are about to eat your tire smoke!'
    },
    pickup: {
      ru: 'Бронепикап — выбор тех, кто не любит уступать дорогу! Я сама усилила ему бампер: тарань смело, пусть соперники ищут новый автосервис!',
      en: 'Armored Pickup — built for drivers who never yield! I reinforced that bumper myself: ram freely and send your rivals straight to the scrapyard!'
    },
    muscle: {
      ru: 'Ух, Маслкар V8! Слышишь этот рык? Когда я его заводила, у меня в гараже гаечные ключи со стен попадали. Жми на газ и покажи им мощь!',
      en: 'Ooh, the Muscle V8! Hear that roar? Tools literally fell off my garage wall when I fired it up. Floor it and show them real power!'
    },
    police: {
      ru: 'Карбон RS — лёгкий, дерзкий и быстрый как молния! С таким кузовом ты пролетишь мимо патрулей раньше, чем они успеют включить мигалки!',
      en: 'Carbon RS — lightweight, fierce, and fast as lightning! With this chassis, you will fly past police patrols before they even flip the sirens!'
    },
    suv: {
      ru: 'Ралли-Болид в твоём гараже! Песок, лёд, кочки — ему вообще всё равно. Поздравляю, теперь любая трасса для тебя как ровный автобан!',
      en: 'The Rally Racer is yours! Sand, ice, bumps — it does not care at all. Congrats, every rough track just turned into a smooth highway for you!'
    },
    gt: {
      ru: 'Суперкар GT?! Ничего себе апгрейд! Я еле удержалась, чтобы не прокатиться на нём самой. Береги краску… ну, или хотя бы финишируй первым!',
      en: 'Supercar GT?! Now that is an upgrade! I barely stopped myself from taking it for a spin. Try not to scratch the paint... or at least finish first!'
    },
    armored: {
      ru: 'Прототип Ле-Ман — самый быстрый зверь в моём гараже! Пристегнись покрепче: на нитро эта пуля буквально рвёт время и пространство!',
      en: 'Le Mans Proto — the fastest beast in my garage! Buckle up tight: hit nitro and this rocket practically bends time and space!'
    },
    buggy: {
      ru: 'Песчаный Хищник — чистый адреналин на огромных колёсах! Броня как у танка, таран как у носорога. Соперникам сегодня точно не позавидуешь!',
      en: 'Sand Predator — pure adrenaline on massive wheels! Tank-grade armor and a rhino ram. Your rivals are going to have a very rough day!'
    },
    monster: {
      ru: 'МОНСТР-ТРАК?! Ты сделал это, легенда! Бочки, барьеры, соперники — дави всё подряд без единой царапины. Теперь ты абсолютный король трасс!',
      en: 'THE MONSTER TRUCK?! You actually did it, legend! Barrels, barriers, rivals — crush everything with zero damage. You are the undisputed king of the road!'
    }
  };

  function showNikaCarCongrats(carCfg) {
    var ov = document.getElementById('carBuyCongratsOverlay');
    if (!ov || !carCfg) return;
    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    var q = NIKA_CAR_QUOTES[carCfg.id];
    var carName = isRuNow ? carCfg.nameRu : carCfg.nameEn;
    var text = q
      ? (isRuNow ? q.ru : q.en)
      : (isRuNow
          ? ('Поздравляю с покупкой ' + carName + '! Я уже всё проверила — жми на газ и забирай золото!')
          : ('Congrats on buying ' + carName + '! I checked every bolt — hit the gas and take the gold!'));

    var badgeEl = document.getElementById('nikaCongratsBadge');
    var nameEl = document.getElementById('nikaCongratsName');
    var roleEl = document.getElementById('nikaCongratsRole');
    var carEl = document.getElementById('nikaCongratsCarTitle');
    var txtEl = document.getElementById('nikaCongratsText');
    var btnEl = document.getElementById('btnNikaCongratsOk');

    if (badgeEl) badgeEl.textContent = isRuNow ? 'НОВАЯ ТАЧКА!' : 'NEW RIDE!';
    if (nameEl) nameEl.textContent = isRuNow ? 'Ника «Искра»' : 'Nika "Spark"';
    if (roleEl) roleEl.textContent = isRuNow ? 'Главный механик' : 'Chief Mechanic';
    if (carEl) {
      carEl.textContent = carName;
      carEl.style.color = carCfg.color || '#f5c84c';
    }
    if (txtEl) txtEl.textContent = text;
    if (btnEl) btnEl.textContent = isRuNow ? 'ПОНЯТНО!' : 'GOT IT!';

    ov.classList.remove('hidden');
  }

  (function bindNikaCongrats() {
    var ov = document.getElementById('carBuyCongratsOverlay');
    var btn = document.getElementById('btnNikaCongratsOk');
    var closeIt = function () {
      playUiClick();
      if (ov) ov.classList.add('hidden');
    };
    if (btn) btn.addEventListener('click', closeIt);
    if (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) closeIt();
      });
    }
  })();
  // === /NIKA_CAR_BUY_CONGRATS_V147 ===

  // === ЕЖЕДНЕВНАЯ НАГРАДА (DAILY REWARD) ===
  var DAILY_STORAGE_KEY = 'spark_racer_daily_v1';
  var pendingDailyReward = null;

  function getTodayKey() {
    var nowMs = (window.SDK && typeof window.SDK.getNowMs === 'function') ? window.SDK.getNowMs() : Date.now();
    var d = new Date(nowMs);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function getYesterdayKey() {
    var nowMs = (window.SDK && typeof window.SDK.getNowMs === 'function') ? window.SDK.getNowMs() : Date.now();
    var d = new Date(nowMs - 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function checkAndShowDailyReward() {
    var ov = document.getElementById('dailyRewardOverlay');
    if (!ov) return;
    var today = getTodayKey();
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(DAILY_STORAGE_KEY) || '{}') || {}; } catch (e) { saved = {}; }
    if (saved.lastClaimDate === today) return;

    var streak = (saved.lastClaimDate === getYesterdayKey()) ? ((saved.streak || 1) + 1) : 1;
    var dayCap = Math.min(7, streak);
    var minAmt = 100 + (dayCap - 1) * 70;
    var maxAmt = minAmt + 80;
    var amount = Math.round((minAmt + Math.random() * (maxAmt - minAmt)) / 10) * 10;

    pendingDailyReward = { today: today, streak: streak, amount: amount };
    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    var badgeEl = document.getElementById('dailyDayBadge');
    var titleEl = document.getElementById('dailyTitle');
    var amtEl = document.getElementById('dailyAmountText');
    var hintEl = document.getElementById('dailyHintText');
    var btnEl = document.getElementById('btnClaimDaily');

    if (badgeEl) badgeEl.textContent = (isRuNow ? 'ДЕНЬ ' : 'DAY ') + streak;
    if (titleEl) titleEl.textContent = isRuNow ? 'ЕЖЕДНЕВНАЯ НАГРАДА' : 'DAILY REWARD';
    if (amtEl) amtEl.textContent = '+' + amount + '$';
    if (hintEl) {
      hintEl.textContent = isRuNow
        ? 'Заходи завтра — награда станет ещё выше!'
        : 'Come back tomorrow for an even bigger reward!';
    }
    if (btnEl) btnEl.textContent = isRuNow ? 'ЗАБРАТЬ' : 'CLAIM';
    ov.classList.remove('hidden');
  }

  (function bindDailyReward() {
    var btn = document.getElementById('btnClaimDaily');
    var ov = document.getElementById('dailyRewardOverlay');
    if (btn) {
      btn.addEventListener('click', function () {
        if (!pendingDailyReward) {
          if (ov) ov.classList.add('hidden');
          return;
        }
        /* DAILY_CLOUD_ORDER_V195 */
        playCashSound();
        window.SDK.saveData.money = Math.max(0, Math.round((Number(window.SDK.saveData.money) || 0) + pendingDailyReward.amount));
        try {
          localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify({
            lastClaimDate: pendingDailyReward.today,
            streak: pendingDailyReward.streak
          }));
        } catch (e) {}
        window.SDK.saveAll(true);
        pendingDailyReward = null;
        updateAllStatsUI();
        if (ov) ov.classList.add('hidden');
      });
    }
  })();

  function openInfoModal(titleText, rows) {
    var ov = document.getElementById('hcInfoModalOverlay');
    var tEl = document.getElementById('hcInfoTitle');
    var bEl = document.getElementById('hcInfoBody');
    var cBtn = document.getElementById('btnHcInfoClose');
    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    if (tEl) tEl.textContent = titleText;
    if (bEl) {
      bEl.innerHTML = rows.map(function (r) {
        return '<div class="info-modal-row">' +
          '<span class="info-row-label">' + r.label + '</span>' +
          '<span class="info-row-val ' + (r.cls || '') + '">' + r.val + '</span>' +
        '</div>';
      }).join('');
    }
    if (cBtn) cBtn.textContent = isRuNow ? 'ПОНЯТНО' : 'GOT IT';
    if (ov) ov.classList.remove('hidden');
  }

  // Клики по Деньгам ($) и Репутации (Кубок) в меню, Карьере и Гараже
  document.addEventListener('click', function (e) {
    var sp = e.target && e.target.closest ? e.target.closest('.menu-stats > span') : null;
    if (!sp) return;
    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    if (sp.querySelector('#menuMoney, #careerMoney, #shopMoney, #circuitMoney')) {
      playUiClick();
      openInfoModal(
        isRuNow ? 'ДЕНЬГИ ($)' : 'CASH ($)',
        isRuNow
          ? [
              { label: 'Покупка новых машин', val: '10 моделей', cls: '' },
              { label: 'Тюнинг в гараже', val: 'Скорость / HP / Нитро', cls: 'val-blue' },
              { label: 'Ремонт и винилы', val: 'Кузов и окраска', cls: '' }
            ]
          : [
              { label: 'Buy new cars', val: '10 models', cls: '' },
              { label: 'Garage tuning', val: 'Speed / HP / Nitro', cls: 'val-blue' },
              { label: 'Repair & vinyls', val: 'Body & paint', cls: '' }
            ]
      );
    } else if (sp.querySelector('#menuRep, #careerRep, #shopRep, #circuitRep')) {
      playUiClick();
      openInfoModal(
        isRuNow ? 'РЕПУТАЦИЯ' : 'REPUTATION',
        isRuNow
          ? [
              { label: 'Открытие трасс', val: '5 локаций', cls: 'val-blue' },
              { label: 'Рейтинг игроков', val: 'Топ лидеров', cls: '' },
              { label: 'Как заработать', val: 'Топ-3 и нокауты', cls: 'val-red' }
            ]
          : [
              { label: 'Unlock tracks', val: '5 locations', cls: 'val-blue' },
              { label: 'Leaderboard', val: 'Global rank', cls: '' },
              { label: 'How to earn', val: 'Top-3 & KOs', cls: 'val-red' }
            ]
      );
    }
  });

  var btnHcCloseEl = document.getElementById('btnHcInfoClose');
  var hcOvEl = document.getElementById('hcInfoModalOverlay');
  if (btnHcCloseEl && hcOvEl) {
    btnHcCloseEl.addEventListener('click', function () {
      playUiClick();
      hcOvEl.classList.add('hidden');
    });
    hcOvEl.addEventListener('click', function (e) {
      if (e.target === hcOvEl) hcOvEl.classList.add('hidden');
    });
  }

  document.getElementById('btnOpenSettings').addEventListener('click', function () {
    playUiClick();
    document.getElementById('btnToggleSound').textContent =
      window.LANG.t(window.SDK.soundEnabled ? 'soundOn' : 'soundOff');
    var mBtn = document.getElementById('btnToggleMusic');
    if (mBtn && typeof getMusicBtnLabel === 'function') mBtn.textContent = getMusicBtnLabel();
    document.getElementById('btnToggleTouch').textContent =
      window.LANG.t(window.SDK.showTouchControls ? 'touchOn' : 'touchOff');
    showOverlay('settingsOverlay');
  });

  var btnAch = document.getElementById('btnOpenAchievements');
  if (btnAch) {
    btnAch.addEventListener('click', function () {
      playUiClick();
      if (window.ACHIEVEMENTS) { if (window.ACHIEVEMENTS.openSmartPage) window.ACHIEVEMENTS.openSmartPage(); else window.ACHIEVEMENTS.renderUI(); }
      showOverlay('achievementsOverlay');
    });
  }
  var btnAchPrev = document.getElementById('btnAchPrev');
  if (btnAchPrev) {
    btnAchPrev.addEventListener('click', function () {
      playUiClick();
      if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.changePage(-1);
    });
  }
  var btnAchNext = document.getElementById('btnAchNext');
  if (btnAchNext) {
    btnAchNext.addEventListener('click', function () {
      playUiClick();
      if (window.ACHIEVEMENTS) window.ACHIEVEMENTS.changePage(1);
    });
  }
    var btnAchBack = document.getElementById('btnAchBack');
  if (btnAchBack) {
    btnAchBack.addEventListener('click', function () { playUiClick(); showOverlay('menuOverlay'); });
  }

  var btnLb = document.getElementById('btnOpenLeaderboard');
  if (btnLb) {
    btnLb.addEventListener('click', function () {
      playUiClick();
      window.SDK.openLeaderboard();
    });
  }

  // Кнопки паузы
  document.getElementById('btnPause').addEventListener('click', function () {
    playUiClick();
    openPauseMenu();
  });
  document.getElementById('btnPauseResume').addEventListener('click', function () {
    playUiClick();
    resumeFromPause();
  });
  /* PAUSE_AND_RESULT_ADS_REPAIR_V194 */
  document.getElementById('btnPauseRestart').addEventListener('click', function () {
    if (window.SDK && (window.SDK.isAdShowing || window.SDK._adTransitionLock)) return;
    playUiClick();
    var repSt = getCarRepairState();
    if (repSt.needsRepair) {
      openRepairModal(repSt.car, repSt.ratio);
      return;
    }
    var doRestart = function () {
      if (raceMode === 'CIRCUIT') startCircuitRace(circuitSeed, circuitIsDaily);
      else startRace();
    };
    window.SDK.gameplayStop();
    if (window.SDK && typeof window.SDK.showFullscreenAd === 'function') {
      window.SDK.showFullscreenAd(doRestart, { reason: 'PAUSE_RESTART', mode: raceMode });
    } else {
      doRestart();
    }
  });
  document.getElementById('btnPauseMenu').addEventListener('click', function () {
    if (window.SDK && (window.SDK.isAdShowing || window.SDK._adTransitionLock)) return;
    playUiClick();
    var goMenu = function () {
      userPaused = false;
      paused = false;
      state = 'MENU';
      showOverlay('menuOverlay');
    };
    window.SDK.gameplayStop();
    if (window.SDK && typeof window.SDK.showFullscreenAd === 'function') {
      window.SDK.showFullscreenAd(goMenu, { reason: 'PAUSE_MENU', mode: raceMode });
    } else {
      goMenu();
    }
  });

  document.getElementById('btnCareerBack').addEventListener('click', function () { playUiClick(); showOverlay('menuOverlay'); });
  document.getElementById('btnShopBack').addEventListener('click', function () { playUiClick(); showOverlay('menuOverlay'); });
  document.getElementById('btnSettingsBack').addEventListener('click', function () { playUiClick(); showOverlay('menuOverlay'); });
  var btnOpenCtrl = document.getElementById('btnOpenControls');
  if (btnOpenCtrl) {
    btnOpenCtrl.addEventListener('click', function () {
      playUiClick();
      if (window.CONTROLS) window.CONTROLS.renderUI();
      showOverlay('controlsOverlay');
    });
  }
  var btnCtrlBack = document.getElementById('btnControlsBack');
  if (btnCtrlBack) {
    btnCtrlBack.addEventListener('click', function () {
      playUiClick();
      if (window.CONTROLS) window.CONTROLS.cancelListening();
      showOverlay('settingsOverlay');
    });
  }
  /* RESULT_AD_TRANSITION_V194 */
  document.getElementById('btnResultMenu').addEventListener('click', function () {
    if (window.SDK && (window.SDK.isAdShowing || window.SDK._adTransitionLock)) return;
    playUiClick();
    var goMenu = function () {
      state = 'MENU';
      showOverlay('menuOverlay');
    };
    if (window.SDK && typeof window.SDK.showFullscreenAd === 'function') {
      window.SDK.showFullscreenAd(goMenu, { reason: 'RESULT_MENU', mode: raceMode });
    } else {
      goMenu();
    }
  });
  document.getElementById('btnRestart').addEventListener('click', function () {
    if (window.SDK && (window.SDK.isAdShowing || window.SDK._adTransitionLock)) return;
    playUiClick();
    var repSt = getCarRepairState();
    if (repSt.needsRepair) {
      // < 20% HP: сразу в Гараж на вкладку Тюнинг/Ремонт без лишних модальных окон!
      openGarageForRepair(repSt.car);
      return;
    }
    var doRestart = function () {
      if (raceMode === 'CIRCUIT') startCircuitRace(circuitSeed, circuitIsDaily);
      else startRace();
    };
    if (window.SDK && typeof window.SDK.showFullscreenAd === 'function') {
      window.SDK.showFullscreenAd(doRestart, { reason: 'RESULT_RESTART', mode: raceMode });
    } else {
      doRestart();
    }
  });

  var btnQuickLangEl = document.getElementById('btnQuickLang');
  if (btnQuickLangEl) {
    btnQuickLangEl.addEventListener('click', function () {
      playUiClick();
      window.LANG.setLanguage(window.LANG.current === 'ru' ? 'en' : 'ru', true);
      if (window.GAME && window.GAME.onSDKReady) window.GAME.onSDKReady();
    });
  }
  document.getElementById('btnToggleLang').addEventListener('click', function () {
    playUiClick();
    window.LANG.setLanguage(window.LANG.current === 'ru' ? 'en' : 'ru', true);
    if (window.CONTROLS) window.CONTROLS.updateStaticLabels();
    document.getElementById('btnToggleSound').textContent =
      window.LANG.t(window.SDK.soundEnabled ? 'soundOn' : 'soundOff');
    var mBtn = document.getElementById('btnToggleMusic');
    if (mBtn && typeof getMusicBtnLabel === 'function') mBtn.textContent = getMusicBtnLabel();
    document.getElementById('btnToggleTouch').textContent =
      window.LANG.t(window.SDK.showTouchControls ? 'touchOn' : 'touchOff');
    if (window.GAME && window.GAME.onSDKReady) window.GAME.onSDKReady();
  });
  document.getElementById('btnToggleSound').addEventListener('click', function () {
    window.SDK.soundEnabled = !window.SDK.soundEnabled;
    if (window.AUDIO) { if (window.AUDIO.savePref) window.AUDIO.savePref(window.SDK.soundEnabled); if (!window.SDK.soundEnabled) window.AUDIO.updateEngine(0, false, false); }
    playUiClick();
    document.getElementById('btnToggleSound').textContent =
      window.LANG.t(window.SDK.soundEnabled ? 'soundOn' : 'soundOff');
    var mBtn = document.getElementById('btnToggleMusic');
    if (mBtn && typeof getMusicBtnLabel === 'function') mBtn.textContent = getMusicBtnLabel();
  });
  document.getElementById('btnToggleTouch').addEventListener('click', function () {
    playUiClick();
    window.SDK.showTouchControls = !window.SDK.showTouchControls;
    if (window.SDK && typeof window.SDK.saveTouchPref === 'function') window.SDK.saveTouchPref(window.SDK.showTouchControls);
    updateTouchVisibility();
    document.getElementById('btnToggleTouch').textContent =
      window.LANG.t(window.SDK.showTouchControls ? 'touchOn' : 'touchOff');
  });
  var btnShopTabOvEl = document.getElementById('btnShopTabOverview');
  var btnShopTabTnEl = document.getElementById('btnShopTabTuning');
  if (btnShopTabOvEl) {
    btnShopTabOvEl.addEventListener('click', function () {
      if (shopActiveTab === 'overview') return;
      playUiClick();
      shopActiveTab = 'overview';
      renderShopUI();
    });
  }
  if (btnShopTabTnEl) {
    btnShopTabTnEl.addEventListener('click', function () {
      if (shopActiveTab === 'tuning') return;
      playUiClick();
      shopActiveTab = 'tuning';
      renderShopUI();
    });
  }

  document.getElementById('btnResetSave').addEventListener('click', function () {
    playUiClick();
    var ov = document.getElementById('confirmResetOverlay');
    if (!ov) {
      window.SDK.resetProgress();
        deadlyWinStreak = 0;
      updateAllStatsUI();
      return;
    }
    var isRuNow = !window.LANG || window.LANG.current === 'ru';
    var tEl = document.getElementById('confirmResetTitle');
    var dEl = document.getElementById('confirmResetDesc');
    var yBtn = document.getElementById('btnConfirmResetYes');
    var nBtn = document.getElementById('btnConfirmResetNo');
    if (tEl) tEl.textContent = isRuNow ? 'СБРОС ПРОГРЕССА' : 'RESET PROGRESS';
    if (dEl) {
      dEl.textContent = isRuNow
        ? 'Вы точно хотите сбросить весь прогресс? Все машины, деньги и репутация будут удалены.'
        : 'Are you sure you want to reset all progress? All cars, cash and reputation will be lost.';
    }
    if (yBtn) yBtn.textContent = isRuNow ? 'ДА, СБРОСИТЬ' : 'YES, RESET';
    if (nBtn) nBtn.textContent = isRuNow ? 'ОТМЕНА' : 'CANCEL';
    ov.classList.remove('hidden');
  });

  (function bindResetConfirm() {
    var ov = document.getElementById('confirmResetOverlay');
    var yBtn = document.getElementById('btnConfirmResetYes');
    var nBtn = document.getElementById('btnConfirmResetNo');
    if (yBtn) {
      yBtn.addEventListener('click', function () {
        playUiClick();
        if (ov) ov.classList.add('hidden');
        window.SDK.resetProgress();
        /* RESET_STATE_V156 */
        circuitSeed = getDailyCircuitSeed();
        circuitIsDaily = true;
        selectedBiomeIndex = 0;
        selectedTrackIndex = 0;
        shopCarIndex = 0;
        updateAllStatsUI();
      });
    }
    if (nBtn) {
      nBtn.addEventListener('click', function () {
        playUiClick();
        if (ov) ov.classList.add('hidden');
      });
    }
    if (ov) {
      ov.addEventListener('click', function (e) {
        if (e.target === ov) ov.classList.add('hidden');
      });
    }
  })();

  /* RESULT_DIRECT_GARAGE_V198 */
  function syncResultRepairButton() {
    var btnRest = document.getElementById('btnRestart');
    var oldRep = document.getElementById('btnResultRepair');
    if (oldRep) oldRep.classList.add('hidden');
    if (!btnRest) return;
    var isRu = !window.LANG || window.LANG.current === 'ru';
    var st = getCarRepairState();
    if (!st.needsRepair) {
      btnRest.textContent = window.LANG.t('restart');
      btnRest.className = 'btn btn-primary';
      return;
    }
    btnRest.textContent = isRu
      ? ('В ГАРАЖ • РЕМОНТ (' + st.pct + '% HP)')
      : ('GARAGE • REPAIR (' + st.pct + '% HP)');
    btnRest.className = 'btn btn-buy btn-result-garage';
  }

  document.getElementById('btnX2Ad').addEventListener('click', function () {
    if (x2Used || state !== 'RESULT' || roundEarnedMoney <= 0 || (window.SDK && window.SDK.isAdShowing)) return;
    playUiClick();
    var addAmount = Math.max(0, Math.round(roundEarnedMoney));
    window.SDK.showRewarded(function () {
      if (x2Used || addAmount <= 0) return;
      x2Used = true;
      playCashSound();
      window.SDK.saveData.money = Math.max(0, Math.round((Number(window.SDK.saveData.money) || 0) + addAmount));
      window.SDK.saveAll(true);
      updateAllStatsUI();
      document.getElementById('btnX2Ad').classList.add('hidden');
      if (typeof syncResultRepairButton === 'function') syncResultRepairButton();
      if (lastFinishCtx) {
        lastFinishCtx.x2 = true;
        renderFinishSummary(lastFinishCtx);
      }
    });
  });

  window.SDK.onPauseCallback = function () {
    /* SDK_PAUSE_RESET_INPUTS_V199 */
    resetAllInputs();
    paused = true;
    if (state === 'PLAYING' && window.SDK && window.SDK.gameplayStop) window.SDK.gameplayStop();
    if (window.AUDIO && window.AUDIO.suspendForAd) window.AUDIO.suspendForAd();
    if (window.MUSIC && window.MUSIC.setPaused) window.MUSIC.setPaused(true);
  };
  window.SDK.onResumeCallback = function () {
    if (window.AUDIO && window.AUDIO.resumeFromAd) window.AUDIO.resumeFromAd();
    if (!userPaused && !landscapePaused) {
      paused = false;
      lastTime = performance.now();
      if (window.MUSIC && window.MUSIC.setPaused) window.MUSIC.setPaused(false);
      if (state === 'PLAYING' && window.SDK && window.SDK.gameplayStart) window.SDK.gameplayStart();
    }
  };

  /* GAME_LANG_REFRESH_V174 */
  window.GAME = {
    onSDKReady: function () {
      window.LANG.applyToDOM();
      updateAllStatsUI();
      updateTouchVisibility();
      var isVis = function (id) {
        var el = document.getElementById(id);
        return !!(el && !el.classList.contains('hidden'));
      };
      if (isVis('careerOverlay')) renderCareerUI();
      if (isVis('shopOverlay')) renderShopUI();
      if (isVis('circuitOverlay')) renderCircuitUI();
      if (isVis('achievementsOverlay') && window.ACHIEVEMENTS) {
        window.ACHIEVEMENTS.renderUI();
        if (window.ACHIEVEMENTS.syncTabsUI) window.ACHIEVEMENTS.syncTabsUI();
      }
      if (isVis('controlsOverlay') && window.CONTROLS) window.CONTROLS.renderUI();
      if (isVis('settingsOverlay')) {
        var sBtn = document.getElementById('btnToggleSound');
        if (sBtn) sBtn.textContent = window.LANG.t(window.SDK.soundEnabled ? 'soundOn' : 'soundOff');
        var mBtn = document.getElementById('btnToggleMusic');
        if (mBtn && typeof getMusicBtnLabel === 'function') mBtn.textContent = getMusicBtnLabel();
        var tBtn = document.getElementById('btnToggleTouch');
        if (tBtn) tBtn.textContent = window.LANG.t(window.SDK.showTouchControls ? 'touchOn' : 'touchOff');
      }
      if (isVis('resultOverlay') && lastFinishCtx) {
        renderFinishSummary(lastFinishCtx);
        if (typeof syncResultRepairButton === 'function') syncResultRepairButton();
      }
      if (isVis('dailyRewardOverlay') && pendingDailyReward) {
        var isRuDr = !window.LANG || window.LANG.current === 'ru';
        var bDr = document.getElementById('dailyDayBadge');
        var tDr = document.getElementById('dailyTitle');
        var hDr = document.getElementById('dailyHintText');
        var btnDr = document.getElementById('btnClaimDaily');
        if (bDr) bDr.textContent = (isRuDr ? 'ДЕНЬ ' : 'DAY ') + pendingDailyReward.streak;
        if (tDr) tDr.textContent = isRuDr ? 'ЕЖЕДНЕВНАЯ НАГРАДА' : 'DAILY REWARD';
        if (hDr) hDr.textContent = isRuDr ? 'Заходи завтра — награда станет ещё выше!' : 'Come back tomorrow for an even bigger reward!';
        if (btnDr) btnDr.textContent = isRuDr ? 'ЗАБРАТЬ' : 'CLAIM';
      }
      if (typeof updateRotateOverlayState === 'function') updateRotateOverlayState();
    }
  };

  requestAnimationFrame(loop);

// === REPAIR_MODAL_BUTTONS_V52 ===
(function () {
  function hideRepairModal() {
    var ov = document.getElementById('repairModalOverlay');
    if (ov) ov.classList.add('hidden');
  }

  function goToGarageFromRepairModal() {
    hideRepairModal();
    if (typeof playUiClick === 'function') {
      try { playUiClick(); } catch (e) {}
    }
    try {
      /* GARAGE_STATE_RESET_V195 */
      if (typeof userPaused !== 'undefined') userPaused = false;
      if (typeof paused !== 'undefined') paused = false;
      if (typeof state !== 'undefined') state = 'MENU';
      if (window.SDK && typeof window.SDK.gameplayStop === 'function') {
        try { window.SDK.gameplayStop(); } catch (e) {}
      }
      var cur = (typeof getSelectedCarConfig === 'function') ? getSelectedCarConfig() : null;
      if (cur && typeof shopCarIndex !== 'undefined') {
        shopCarIndex = cur.tier || 0;
      }
      if (typeof shopActiveTab !== 'undefined') {
        shopActiveTab = 'tuning';
      }
      if (typeof renderShopUI === 'function') renderShopUI();
      if (typeof showOverlay === 'function') {
        showOverlay('shopOverlay');
      } else {
        var shopOv = document.getElementById('shopOverlay');
        if (shopOv) shopOv.classList.remove('hidden');
      }
    } catch (e) {
      var shopOvFallback = document.getElementById('shopOverlay');
      if (shopOvFallback) shopOvFallback.classList.remove('hidden');
    }
  }

  function bindDirect() {
    var bGar = document.getElementById('btnRepairModalGarage');
    var bCls = document.getElementById('btnRepairModalClose');
    var ov = document.getElementById('repairModalOverlay');

    if (bGar && !bGar._v52Bound) {
      bGar._v52Bound = true;
      bGar.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        goToGarageFromRepairModal();
      });
    }
    if (bCls && !bCls._v52Bound) {
      bCls._v52Bound = true;
      bCls.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof playUiClick === 'function') {
          try { playUiClick(); } catch (err) {}
        }
        hideRepairModal();
      });
    }
    if (ov && !ov._v52Bound) {
      ov._v52Bound = true;
      ov.addEventListener('click', function (e) {
        if (e.target === ov) {
          hideRepairModal();
        }
      });
    }
  }

  // Надёжное делегирование кликов на уровне документа (работает даже при перерисовке DOM)
  if (!window._repairModalDocDelegated) {
    window._repairModalDocDelegated = true;
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target) return;
      if (target.closest && target.closest('#btnRepairModalGarage')) {
        e.preventDefault();
        e.stopPropagation();
        goToGarageFromRepairModal();
        return;
      }
      if (target.closest && target.closest('#btnRepairModalClose')) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof playUiClick === 'function') {
          try { playUiClick(); } catch (err) {}
        }
        hideRepairModal();
        return;
      }
      if (target.id === 'repairModalOverlay') {
        hideRepairModal();
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindDirect);
  } else {
    bindDirect();
  }
})();


// === REPAIR_ONLY_ON_FINISH_V54 (DISABLED_IN_V194: handled cleanly by btnRestart + repair gate) ===


// === MUSIC_INTEGRATION_V56 ===
(function () {
  function syncMusicWithGameState() {
    if (!window.MUSIC) return;
    if ((window.SDK && (window.SDK.musicEnabled === false || window.SDK.isPausedBySDK)) || paused) {
      try { window.MUSIC.setPaused(true); } catch (e) {}
      return;
    }
    try {
      if (typeof state !== 'undefined') {
        if (state === 'PLAYING' || state === 'COUNTDOWN') {
          var bId = (typeof track !== 'undefined' && track && track.biome && track.biome.id)
            ? track.biome.id
            : 'forest';
          window.MUSIC.setMode('race', bId);
          window.MUSIC.setPaused(false);
          return;
        }
        if (state === 'PAUSED') {
          window.MUSIC.setPaused(true);
          return;
        }
      }
      window.MUSIC.setMode('menu');
      window.MUSIC.setPaused(false);
    } catch (e) {}
  }

  setInterval(syncMusicWithGameState, 350);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncMusicWithGameState);
  } else {
    syncMusicWithGameState();
  }
})();


// === RESULT_PODIUM_V62 ===
function renderResultPodium(place) {
  var wrap = document.getElementById('resultPodiumWrap');
  var c = document.getElementById('resultPodiumCanvas');
  if (!wrap || !c) return;

  if (!place || place < 1 || place > 3) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');
  var pctx = c.getContext('2d');
  var W = c.width;
  var H = c.height;
  pctx.clearRect(0, 0, W, H);

  var baseY = 220;
  // Классический олимпийский/гоночный подиум: 2 (слева), 1 (центр), 3 (справа)
  var steps = [
    { rank: 2, x: 46,  w: 92, h: 58, numCol: '#dfe6e9', tint: 'rgba(210, 230, 248, 0.34)' },
    { rank: 1, x: 144, w: 92, h: 82, numCol: '#ffd447', tint: 'rgba(255, 224, 120, 0.36)' },
    { rank: 3, x: 242, w: 92, h: 44, numCol: '#e59855', tint: 'rgba(235, 165, 105, 0.30)' }
  ];

  // 1. Общая мягкая тень под пьедесталом
  var shGrad = pctx.createRadialGradient(W / 2, baseY + 3, 18, W / 2, baseY + 3, 162);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  shGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.25)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  pctx.fillStyle = shGrad;
  pctx.beginPath();
  pctx.ellipse(W / 2, baseY + 3, 162, 12, 0, 0, Math.PI * 2);
  pctx.fill();

  // 2. Рисуем стеклянные ступени (сначала боковые 2 и 3, затем центральную 1 поверх)
  var drawOrder = [steps[0], steps[2], steps[1]];
  for (var i = 0; i < drawOrder.length; i++) {
    var st = drawOrder[i];
    var topY = baseY - st.h;
    var isWinStep = (st.rank === place);
    var bevel = 9;

    // Верхняя стеклянная грань (3D-фаска)
    pctx.beginPath();
    pctx.moveTo(st.x + 6, topY - bevel);
    pctx.lineTo(st.x + st.w - 6, topY - bevel);
    pctx.lineTo(st.x + st.w, topY);
    pctx.lineTo(st.x, topY);
    pctx.closePath();
    pctx.fillStyle = isWinStep ? st.tint : 'rgba(185, 228, 255, 0.22)';
    pctx.fill();
    pctx.strokeStyle = 'rgba(225, 246, 255, 0.55)';
    pctx.lineWidth = 1.4;
    pctx.stroke();

    // Лицевая стеклянная панель
    var gFront = pctx.createLinearGradient(st.x, topY, st.x, baseY);
    if (isWinStep) {
      gFront.addColorStop(0, 'rgba(200, 238, 255, 0.36)');
      gFront.addColorStop(0.5, 'rgba(95, 165, 215, 0.24)');
      gFront.addColorStop(1, 'rgba(30, 62, 95, 0.38)');
    } else {
      gFront.addColorStop(0, 'rgba(165, 212, 245, 0.22)');
      gFront.addColorStop(0.5, 'rgba(70, 125, 170, 0.16)');
      gFront.addColorStop(1, 'rgba(20, 42, 66, 0.30)');
    }
    pctx.fillStyle = gFront;
    pctx.fillRect(st.x, topY, st.w, st.h);

    // Диагональный стеклянный блик (разный ритм на каждой ступени)
    pctx.save();
    pctx.beginPath();
    pctx.rect(st.x, topY, st.w, st.h);
    pctx.clip();
    pctx.fillStyle = isWinStep ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.14)';
    var slOff = (st.rank === 1) ? 14 : (st.rank === 2 ? 6 : 22);
    pctx.beginPath();
    pctx.moveTo(st.x + slOff, topY);
    pctx.lineTo(st.x + slOff + 22, topY);
    pctx.lineTo(st.x + slOff - 8, baseY);
    pctx.lineTo(st.x + slOff - 24, baseY);
    pctx.closePath();
    pctx.fill();
    pctx.restore();

    // Чёткий 2D-контур + внутренний ледяной блик
    pctx.strokeStyle = 'rgba(10, 18, 28, 0.85)';
    pctx.lineWidth = 2.4;
    pctx.strokeRect(st.x, topY, st.w, st.h);

    pctx.strokeStyle = isWinStep ? 'rgba(235, 250, 255, 0.68)' : 'rgba(195, 232, 255, 0.35)';
    pctx.lineWidth = 1.2;
    pctx.strokeRect(st.x + 2, topY + 2, st.w - 4, st.h - 4);

    // Цифра места на ступени
    pctx.font = '900 ' + (st.rank === 1 ? '32px' : '24px') + ' "Exo 2", Arial, sans-serif';
    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    var numY = topY + st.h * 0.54;
    pctx.lineWidth = 4;
    pctx.strokeStyle = 'rgba(10, 16, 24, 0.85)';
    pctx.strokeText(String(st.rank), st.x + st.w / 2, numY);
    pctx.fillStyle = isWinStep ? st.numCol : 'rgba(215, 232, 245, 0.55)';
    pctx.fillText(String(st.rank), st.x + st.w / 2, numY);
  }

  // 3. Отрисовка кубка на нужной ступени
  var winStep = (place === 1) ? steps[1] : (place === 2 ? steps[0] : steps[2]);
  var cupX = winStep.x + winStep.w / 2;
  var cupBaseY = baseY - winStep.h - 4;
  drawVictoryTrophy(pctx, cupX, cupBaseY, place);
}

function drawVictoryTrophy(ctx, cx, baseY, place) {
  var sc = (place === 1) ? 1.0 : (place === 2 ? 0.84 : 0.72);
  // Ровная тонкая обводка, одинаковая в пикселях на всех 3 кубках
  var lwMain = 1.2 / sc;
  var lwFine = 0.9 / sc;

  var palettes = {
    1: {
      outline: '#160d02',
      shadow: '#5e3400',
      deep: '#9e5c00',
      mid: '#e8a317',
      bright: '#ffd84d',
      spec: '#fffbe0',
      rimIn: '#4a2600',
      glow: '255, 208, 64',
      plinthTop: '#2c3340',
      plinthDark: '#12161d',
      plate: '#ffcf40'
    },
    2: {
      outline: '#0d131a',
      shadow: '#3b4856',
      deep: '#6c7c8c',
      mid: '#b8c6d4',
      bright: '#e8f1f8',
      spec: '#ffffff',
      rimIn: '#2c3642',
      glow: '195, 228, 255',
      plinthTop: '#262d38',
      plinthDark: '#10141b',
      plate: '#d6e2ec'
    },
    3: {
      outline: '#1a0b04',
      shadow: '#4a1f08',
      deep: '#853c12',
      mid: '#c97132',
      bright: '#f0a663',
      spec: '#ffe6c7',
      rimIn: '#381504',
      glow: '232, 138, 68',
      plinthTop: '#2a2420',
      plinthDark: '#13100e',
      plate: '#d98543'
    }
  };
  var p = palettes[place] || palettes[1];

  function rRect(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
  }

  ctx.save();
  ctx.translate(cx, baseY);

  // 1. Мягкое ореольное свечение за кубком
  var gRad = (place === 1 ? 66 : 54) * sc;
  var glow = ctx.createRadialGradient(0, -48 * sc, 5, 0, -48 * sc, gRad);
  glow.addColorStop(0.0, 'rgba(' + p.glow + ', ' + (place === 1 ? '0.45' : '0.32') + ')');
  glow.addColorStop(0.55, 'rgba(' + p.glow + ', 0.14)');
  glow.addColorStop(1.0, 'rgba(' + p.glow + ', 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -48 * sc, gRad, 0, Math.PI * 2);
  ctx.fill();

  // 2. Контактная падающая тень на стеклянной ступени
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(2 * sc, 1.5, 27 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(sc, sc);

  // Металлические градиенты
  var metGrad = ctx.createLinearGradient(-28, 0, 28, 0);
  metGrad.addColorStop(0.00, p.shadow);
  metGrad.addColorStop(0.18, p.mid);
  metGrad.addColorStop(0.36, p.spec);
  metGrad.addColorStop(0.54, p.bright);
  metGrad.addColorStop(0.78, p.deep);
  metGrad.addColorStop(1.00, p.shadow);

  var stemGrad = ctx.createLinearGradient(-16, 0, 16, 0);
  stemGrad.addColorStop(0.00, p.shadow);
  stemGrad.addColorStop(0.30, p.bright);
  stemGrad.addColorStop(0.45, p.spec);
  stemGrad.addColorStop(0.72, p.deep);
  stemGrad.addColorStop(1.00, p.shadow);

  // 3. Постамент
  var plinthGrad = ctx.createLinearGradient(-24, -18, 24, 0);
  plinthGrad.addColorStop(0, p.plinthDark);
  plinthGrad.addColorStop(0.35, p.plinthTop);
  plinthGrad.addColorStop(1, p.plinthDark);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  rRect(-24, -10, 48, 10, 2.5);
  ctx.fillStyle = plinthGrad;
  ctx.fill();
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = lwMain;
  ctx.stroke();

  var topPlinthH = (place === 1) ? 9 : 7;
  var topPlinthY = -10 - topPlinthH + 1;
  rRect(-19, topPlinthY, 38, topPlinthH, 2);
  ctx.fillStyle = plinthGrad;
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = lwFine;
  ctx.beginPath();
  ctx.moveTo(-17, topPlinthY + 1.5);
  ctx.lineTo(17, topPlinthY + 1.5);
  ctx.stroke();

  rRect(-11, -8, 22, 5.5, 1.2);
  ctx.fillStyle = p.plate;
  ctx.fill();
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = lwFine;
  ctx.stroke();

  var footY = topPlinthY;

  // 4. Ручки кубка (ровный металлический объём без пересвета слева)
  function drawHandles() {
    ctx.save();
    var metalW = 4.2;
    var outerW = metalW + lwMain * 1.8;
    for (var side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(side, 1);

      ctx.beginPath();
      if (place === 1) {
        ctx.moveTo(22, -79);
        ctx.bezierCurveTo(38, -86, 44, -67, 34, -53);
        ctx.bezierCurveTo(28, -45, 22, -46, 15, -42);
      } else if (place === 2) {
        ctx.moveTo(20, -73);
        ctx.bezierCurveTo(36, -72, 36, -47, 15, -43);
      } else {
        ctx.moveTo(20, -68);
        ctx.lineTo(31, -63);
        ctx.quadraticCurveTo(33, -50, 15, -43);
      }

      // Тёмный ровный контур
      ctx.strokeStyle = p.outline;
      ctx.lineWidth = outerW;
      ctx.stroke();

      // Сбалансированный металлический градиент (без слепящего белого)
      var hGrad = ctx.createLinearGradient(14, -84, 38, -42);
      if (side === -1) {
        hGrad.addColorStop(0.0, p.bright);
        hGrad.addColorStop(0.55, p.mid);
        hGrad.addColorStop(1.0, p.deep);
      } else {
        hGrad.addColorStop(0.0, p.mid);
        hGrad.addColorStop(0.55, p.deep);
        hGrad.addColorStop(1.0, p.shadow);
      }
      ctx.strokeStyle = hGrad;
      ctx.lineWidth = metalW;
      ctx.stroke();

      // Мягкий тонкий блик только на верхнем изгибе ручки
      ctx.beginPath();
      if (place === 1) {
        ctx.moveTo(23, -79);
        ctx.quadraticCurveTo(34, -82, 37, -70);
      } else if (place === 2) {
        ctx.moveTo(21, -73);
        ctx.quadraticCurveTo(31, -72, 32, -61);
      } else {
        ctx.moveTo(21, -68);
        ctx.lineTo(29, -64);
      }
      ctx.strokeStyle = (side === -1) ? 'rgba(255, 255, 255, 0.48)' : 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }
  drawHandles();

  // 5. Точёная ножка с декоративным кольцом
  ctx.fillStyle = stemGrad;
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = lwMain;

  ctx.beginPath();
  ctx.moveTo(-15, footY);
  ctx.quadraticCurveTo(-13, footY - 6, -6, footY - 8);
  ctx.lineTo(6, footY - 8);
  ctx.quadraticCurveTo(13, footY - 6, 15, footY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-5.5, footY - 8);
  ctx.quadraticCurveTo(-3.5, footY - 16, -6.5, footY - 23);
  ctx.lineTo(6.5, footY - 23);
  ctx.quadraticCurveTo(3.5, footY - 16, 5.5, footY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, footY - 15, 7.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = metGrad;
  ctx.fill();
  ctx.stroke();

  // 6. Силуэт чаши кубка
  var rimY = (place === 1) ? -86 : (place === 2 ? -80 : -74);
  var rimRx = (place === 1) ? 27 : (place === 2 ? 23 : 22);
  var bowlBotY = footY - 22;

  ctx.beginPath();
  if (place === 1) {
    ctx.moveTo(-rimRx, rimY);
    ctx.bezierCurveTo(-rimRx + 3, rimY + 14, -22, -52, -16, -44);
    ctx.quadraticCurveTo(-10, -37, -7, bowlBotY);
    ctx.lineTo(7, bowlBotY);
    ctx.quadraticCurveTo(10, -37, 16, -44);
    ctx.bezierCurveTo(22, -52, rimRx - 3, rimY + 14, rimRx, rimY);
  } else if (place === 2) {
    ctx.moveTo(-rimRx, rimY);
    ctx.bezierCurveTo(-rimRx, -58, -17, -43, -7, bowlBotY);
    ctx.lineTo(7, bowlBotY);
    ctx.bezierCurveTo(17, -43, rimRx, -58, rimRx, rimY);
  } else {
    ctx.moveTo(-rimRx, rimY);
    ctx.quadraticCurveTo(-rimRx - 1, -52, -14, -42);
    ctx.lineTo(-7, bowlBotY);
    ctx.lineTo(7, bowlBotY);
    ctx.lineTo(14, -42);
    ctx.quadraticCurveTo(rimRx + 1, -52, rimRx, rimY);
  }
  ctx.closePath();

  ctx.fillStyle = metGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(rimRx * 0.72, (rimY + bowlBotY) * 0.5, rimRx * 0.55, 36, 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(rimRx - 4, rimY + 6);
  ctx.quadraticCurveTo(rimRx - 7, -52, 9, bowlBotY - 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.moveTo(-rimRx * 0.52, rimY + 5);
  ctx.lineTo(-rimRx * 0.26, rimY + 5);
  ctx.quadraticCurveTo(-rimRx * 0.22, -56, -5, bowlBotY - 4);
  ctx.lineTo(-10, bowlBotY - 4);
  ctx.quadraticCurveTo(-rimRx * 0.45, -56, -rimRx * 0.52, rimY + 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.beginPath();
  ctx.moveTo(-rimRx * 0.14, rimY + 6);
  ctx.lineTo(-rimRx * 0.06, rimY + 6);
  ctx.lineTo(-2, bowlBotY - 5);
  ctx.lineTo(-4, bowlBotY - 5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-rimRx, rimY + 9);
  ctx.quadraticCurveTo(0, rimY + 13, rimRx, rimY + 9);
  ctx.stroke();

  ctx.restore();

  // Ровный тонкий контур чаши
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = lwMain;
  ctx.stroke();

  // 7. Верхний ободок и глубина чаши
  ctx.beginPath();
  ctx.ellipse(0, rimY, rimRx, 4.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.bright;
  ctx.fill();
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = lwMain;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, rimY + 0.5, rimRx - 4.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.rimIn;
  ctx.fill();

  // 8. Центральная эмблема на чаше
  var embY = (place === 1) ? -61 : (place === 2 ? -57 : -54);
  if (place === 1) {
    ctx.fillStyle = p.deep;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = lwFine;
    ctx.beginPath();
    ctx.arc(0, embY, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.spec;
    ctx.strokeStyle = p.shadow;
    ctx.lineWidth = lwFine;
    ctx.beginPath();
    for (var k = 0; k < 10; k++) {
      var a = (k * Math.PI / 5) - Math.PI / 2;
      var r = (k % 2 === 0) ? 8.5 : 3.8;
      var sx = Math.cos(a) * r;
      var sy = embY + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = p.deep;
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = lwFine;
    ctx.beginPath();
    ctx.arc(0, embY, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 11px "Exo 2", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.spec;
    ctx.fillText(String(place), 0, embY + 0.5);
  }

  // 9. Искры блеска
  var sparks = (place === 1)
    ? [{ x: -25, y: rimY - 2, r: 7 }, { x: 27, y: -64, r: 5.5 }, { x: -12, y: -44, r: 4 }]
    : (place === 2
      ? [{ x: -21, y: rimY - 1, r: 5.5 }, { x: 22, y: -58, r: 4 }]
      : [{ x: -19, y: rimY - 1, r: 4.5 }]);

  ctx.fillStyle = '#ffffff';
  for (var sp = 0; sp < sparks.length; sp++) {
    var sk = sparks[sp];
    ctx.beginPath();
    ctx.moveTo(sk.x, sk.y - sk.r);
    ctx.quadraticCurveTo(sk.x, sk.y, sk.x + sk.r, sk.y);
    ctx.quadraticCurveTo(sk.x, sk.y, sk.x, sk.y + sk.r);
    ctx.quadraticCurveTo(sk.x, sk.y, sk.x - sk.r, sk.y);
    ctx.quadraticCurveTo(sk.x, sk.y, sk.x, sk.y - sk.r);
    ctx.fill();
  }

  ctx.restore();
}

})();

/* NIKA_AFFORD_HINT_V186_START */
(function () {
  var SEEN_KEY = 'spark_racer_nika_afford_seen_v1';
  var currentTargetCar = null;
  var checkTimer = null;

  function loadSeen() {
    try {
      var raw = localStorage.getItem(SEEN_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function saveSeen(obj) {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(obj || {})); } catch (e) {}
  }

  function resetSeen() {
    try { localStorage.removeItem(SEEN_KEY); } catch (e) {}
    currentTargetCar = null;
  }

  // Возвращает самую лучшую НЕКУПЛЕННУЮ машину, на которую реально хватает денег
  function getBestAffordableUnownedCar() {
    var cfg = window.CONFIG && Array.isArray(window.CONFIG.CARS) ? window.CONFIG.CARS : [];
    var sd = window.SDK && window.SDK.saveData ? window.SDK.saveData : null;
    if (!sd || cfg.length === 0) return null;

    var money = Number(sd.money) || 0;
    var owned = Array.isArray(sd.ownedCars) ? sd.ownedCars : ['hatch'];
    var best = null;

    for (var i = 0; i < cfg.length; i++) {
      var car = cfg[i];
      if (!car || !car.id) continue;
      var price = Number(car.price) || 0;
      if (price <= 0) continue;
      // Жёсткая проверка: если машина уже есть в гараже — никогда не предлагаем
      if (owned.indexOf(car.id) !== -1) continue;
      if (money >= price) {
        if (!best || (car.tier || 0) > (best.tier || 0)) {
          best = car;
        }
      }
    }
    return best;
  }

  function syncShopBadge() {
    var badge = document.getElementById('shopNewCarBadge');
    var btn = document.getElementById('btnOpenShop');
    if (!badge) return;
    var show = !!getBestAffordableUnownedCar();
    badge.classList.toggle('hidden', !show);
    if (btn) {
      btn.classList.toggle('has-menu-badge', show);
      btn.classList.toggle('has-shop-badge', show);
    }
  }
  window._syncShopNewCarBadge = syncShopBadge;

  function isAnyBlockingModalOpen() {
    var ids = [
      'dailyRewardOverlay',
      'carBuyCongratsOverlay',
      'repairModalOverlay',
      'careerModeModalOverlay',
      'hcInfoModalOverlay',
      'confirmSkinOverlay',
      'confirmResetOverlay',
      'nikaAffordOverlay',
      'loaderOverlay',
      'storyOverlay'
    ];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && !el.classList.contains('hidden')) return true;
    }
    if (window.SDK && window.SDK.isAdShowing) return true;
    return false;
  }

  function showAffordModal(car) {
    var ov = document.getElementById('nikaAffordOverlay');
    if (!ov || !car) return;

    // Повторная жёсткая проверка прямо перед показом
    var sd = window.SDK && window.SDK.saveData ? window.SDK.saveData : null;
    if (!sd) return;
    var owned = Array.isArray(sd.ownedCars) ? sd.ownedCars : ['hatch'];
    var money = Number(sd.money) || 0;
    if (owned.indexOf(car.id) !== -1 || money < (Number(car.price) || 0)) return;

    var seen = loadSeen();
    if (seen[car.id]) return;

    // Сразу помечаем как показанную — строго 1 раз на машину, никакого спама
    seen[car.id] = 1;
    saveSeen(seen);
    currentTargetCar = car;

    var isRu = !window.LANG || window.LANG.current === 'ru';
    var carName = isRu ? car.nameRu : car.nameEn;

    var badgeEl = document.getElementById('nikaAffordBadge');
    var nameEl = document.getElementById('nikaAffordName');
    var roleEl = document.getElementById('nikaAffordRole');
    var carEl = document.getElementById('nikaAffordCarTitle');
    var txtEl = document.getElementById('nikaAffordText');
    var btnGarage = document.getElementById('btnNikaAffordGarage');
    var btnLater = document.getElementById('btnNikaAffordLater');

    if (badgeEl) badgeEl.textContent = isRu ? 'ХВАТАЕТ НА НОВУЮ ТАЧКУ!' : 'NEW CAR AVAILABLE!';
    if (nameEl) nameEl.textContent = isRu ? 'Ника «Искра»' : 'Nika "Spark"';
    if (roleEl) roleEl.textContent = isRu ? 'Главный механик' : 'Chief Mechanic';
    if (carEl) {
      carEl.textContent = carName + ' • ' + car.price + '$';
      carEl.style.color = car.color || '#f5c84c';
    }
    if (txtEl) {
      txtEl.textContent = isRu
        ? ('Эй, глянь на счёт! У тебя уже хватает на «' + carName + '» — я её уже отполировала в гараже. Заходи присмотреть, пора пересаживаться на что-то посерьёзнее!')
        : ('Hey, check your balance! You can already afford "' + carName + '" — I polished it up in the garage. Drop by and take a look, time to upgrade!');
    }
    if (btnGarage) btnGarage.textContent = isRu ? 'В ГАРАЖ' : 'TO GARAGE';
    if (btnLater) btnLater.textContent = isRu ? 'ПОЗЖЕ' : 'LATER';

    ov.classList.remove('hidden');
  }

  function maybeShowAffordHint() {
    syncShopBadge();
    var menuEl = document.getElementById('menuOverlay');
    if (!menuEl || menuEl.classList.contains('hidden')) return;
    if (isAnyBlockingModalOpen()) return;

    var best = getBestAffordableUnownedCar();
    if (!best) return;

    var seen = loadSeen();
    if (seen[best.id]) return;

    showAffordModal(best);
  }

  function scheduleCheck(delayMs) {
    if (checkTimer) clearTimeout(checkTimer);
    checkTimer = setTimeout(function () {
      checkTimer = null;
      maybeShowAffordHint();
    }, delayMs || 260);
  }

  function openShopAtCar(car) {
    var ov = document.getElementById('nikaAffordOverlay');
    if (ov) ov.classList.add('hidden');
    var btnShop = document.getElementById('btnOpenShop');
    if (btnShop) btnShop.click();

    if (!car || !window.CONFIG || !Array.isArray(window.CONFIG.CARS)) return;
    var total = window.CONFIG.CARS.length;
    var targetIdx = -1;
    for (var i = 0; i < total; i++) {
      if (window.CONFIG.CARS[i].id === car.id) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) return;

    var expectedBadge = (targetIdx + 1) + ' / ' + total;
    var badgeEl = document.getElementById('carTierBadge');
    var nextBtn = document.getElementById('btnNextCar');
    if (!badgeEl || !nextBtn) return;

    for (var step = 0; step < total; step++) {
      if ((badgeEl.textContent || '').trim() === expectedBadge) break;
      nextBtn.click();
    }
  }

  function bindNikaAfford() {
    var ov = document.getElementById('nikaAffordOverlay');
    var btnGarage = document.getElementById('btnNikaAffordGarage');
    var btnLater = document.getElementById('btnNikaAffordLater');

    if (btnGarage && !btnGarage._v186Bound) {
      btnGarage._v186Bound = true;
      btnGarage.addEventListener('click', function () {
        if (window.AUDIO) { try { window.AUDIO.unlock(); window.AUDIO.playClick(); } catch (e) {} }
        openShopAtCar(currentTargetCar);
      });
    }

    var closeLater = function () {
      if (window.AUDIO) { try { window.AUDIO.unlock(); window.AUDIO.playClick(); } catch (e) {} }
      if (ov) ov.classList.add('hidden');
    };

    if (btnLater && !btnLater._v186Bound) {
      btnLater._v186Bound = true;
      btnLater.addEventListener('click', closeLater);
    }

    if (ov && !ov._v186Bound) {
      ov._v186Bound = true;
      ov.addEventListener('click', function (e) {
        if (e.target === ov) closeLater();
      });
    }

    var btnResetYes = document.getElementById('btnConfirmResetYes');
    if (btnResetYes && !btnResetYes._v186AffordResetBound) {
      btnResetYes._v186AffordResetBound = true;
      btnResetYes.addEventListener('click', function () {
        resetSeen();
        setTimeout(syncShopBadge, 120);
      });
    }

    var menuEl = document.getElementById('menuOverlay');
    if (menuEl && typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function () {
        if (!menuEl.classList.contains('hidden')) {
          scheduleCheck(280);
        } else {
          syncShopBadge();
        }
      });
      obs.observe(menuEl, { attributes: true, attributeFilter: ['class'] });
    }

    var dailyEl = document.getElementById('dailyRewardOverlay');
    if (dailyEl && typeof MutationObserver !== 'undefined') {
      var dObs = new MutationObserver(function () {
        if (dailyEl.classList.contains('hidden')) {
          scheduleCheck(320);
        }
      });
      dObs.observe(dailyEl, { attributes: true, attributeFilter: ['class'] });
    }

    var shopBack = document.getElementById('btnShopBack');
    if (shopBack && !shopBack._v186Bound) {
      shopBack._v186Bound = true;
      shopBack.addEventListener('click', function () {
        setTimeout(syncShopBadge, 60);
      });
    }

    setTimeout(syncShopBadge, 400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindNikaAfford);
  } else {
    bindNikaAfford();
  }
})();
/* NIKA_AFFORD_HINT_V186_END */

/* === PIKABU_SHOP_RV_SYNC_V212_START === */
(function () {
  function bindShopRvRefresh() {
    var btnShop = document.getElementById('btnOpenShop');
    if (!btnShop || btnShop._pkbRvSyncV212) return;
    btnShop._pkbRvSyncV212 = true;
    btnShop.addEventListener('click', function () {
      if (!window.SDK || typeof window.SDK.refreshRewardedAvailability !== 'function') return;
      var prev = window.SDK.isRewardedAvailable ? window.SDK.isRewardedAvailable() : false;
      window.SDK.refreshRewardedAvailability(false).then(function (nowAvail) {
        var shopOv = document.getElementById('shopOverlay');
        if (nowAvail !== prev && shopOv && !shopOv.classList.contains('hidden')) {
          if (window.GAME && typeof window.GAME.onSDKReady === 'function') {
            window.GAME.onSDKReady();
          }
        }
      }).catch(function () {});
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindShopRvRefresh);
  else bindShopRvRefresh();
})();
/* === PIKABU_SHOP_RV_SYNC_V212_END === */

/* === PIKABU_NO_SCROLL_INPUT_GUARD_V214_START === */
(function () {
  if (window._pkbNoScrollGuardV214) return;
  window._pkbNoScrollGuardV214 = true;

  var blockKeys = { Space: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, PageUp: 1, PageDown: 1 };
  window.addEventListener('keydown', function (e) {
    if (window.CONTROLS && window.CONTROLS.isListening && window.CONTROLS.isListening()) return;
    if (blockKeys[e.code]) {
      e.preventDefault();
    }
  }, { passive: false });

  window.addEventListener('wheel', function (e) {
    var scroller = (e.target && e.target.closest) ? e.target.closest('#achievementsList, #achStatsList') : null;
    if (scroller && scroller.scrollHeight > scroller.clientHeight + 1) {
      var dy = e.deltaY || 0;
      var atTop = scroller.scrollTop <= 0;
      var atBot = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
      if ((dy < 0 && !atTop) || (dy > 0 && !atBot)) {
        return;
      }
    }
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('scroll', function () {
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      try { window.scrollTo(0, 0); } catch (e) {}
    }
  }, { passive: true });
})();
/* === PIKABU_NO_SCROLL_INPUT_GUARD_V214_END === */
