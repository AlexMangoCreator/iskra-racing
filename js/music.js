/* MUSIC_WEBAUDIO_IOS_FIX_V142 */
(function () {
  var BASE_PATH = 'assets/audio/music/';
  var MENU_TRACK = 'menu_garage.mp3';
  var BIOME_TRACKS = {
    forest:  'biome_forest.mp3',
    desert:  'biome_desert.mp3',
    winter:  'biome_winter.mp3',
    city:    'biome_city.mp3',
    volcano: 'biome_volcano.mp3'
  };

  var MENU_VOL = 0.26;
  var RACE_VOL = 0.32;
  var STORAGE_MUSIC_KEY = 'spark_racer_music_v1';

  // Web Audio API на iOS автоматически уважает боковой физический переключатель беззвучного режима (Silent Switch)!
  var bufferCache = {};
  var loadingMap = {};
  var currentSource = null;
  var currentFile = null;
  var musicGain = null;
  var playToken = 0;

  // Фолбэк на <audio> только для локального file:// (где fetch заблокирован CORS)
  var fallbackPool = {};
  var fallbackAudio = null;
  var forceHtmlAudio = (typeof location !== 'undefined' && location.protocol === 'file:');

  var desiredFile = MENU_TRACK;
  var desiredVol = MENU_VOL;
  var isPausedByState = false;
  var unlocked = false;

  // Восстанавливаем сохранённое состояние тумблера музыки
  try {
    var savedM = localStorage.getItem(STORAGE_MUSIC_KEY);
    if (savedM === '0' && window.SDK) window.SDK.musicEnabled = false;
    else if (savedM === '1' && window.SDK) window.SDK.musicEnabled = true;
  } catch (e) {}

  function getAudioCtx() {
    if (window.AUDIO && window.AUDIO.ctx) return window.AUDIO.ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!window._sharedMusicCtx) {
      try { window._sharedMusicCtx = new AC(); } catch (e) { return null; }
    }
    return window._sharedMusicCtx;
  }

  function ensureGain(ctx) {
    if (!ctx) return null;
    if (!musicGain || musicGain.context !== ctx) {
      musicGain = ctx.createGain();
      musicGain.gain.setValueAtTime(0, ctx.currentTime);
      musicGain.connect(ctx.destination);
    }
    return musicGain;
  }

  /* MUSIC_AD_MUTE_V158 */
  function isSoundAllowed() {
    if (document.hidden) return false;
    if (isPausedByState) return false;
    if (window.SDK) {
      if (window.SDK.isPausedBySDK || window.SDK.isAdShowing) return false;
      if (window.SDK.sdkMutedAll || window.SDK.sdkMutedMusic) return false;
      if (window.SDK.musicEnabled === false) return false;
    }
    return true;
  }

  function stopAllImmediate() {
    playToken++;
    if (currentSource) {
      try { currentSource.stop(0); } catch (e) {}
      try { currentSource.disconnect(); } catch (e) {}
      currentSource = null;
      currentFile = null;
    }
    if (musicGain) {
      try {
        var now = musicGain.context.currentTime;
        musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setValueAtTime(0, now);
      } catch (e) {}
    }
    if (fallbackAudio) {
      try { fallbackAudio.pause(); } catch (e) {}
    }
    for (var k in fallbackPool) {
      if (fallbackPool[k] && !fallbackPool[k].paused) {
        try { fallbackPool[k].pause(); } catch (e) {}
      }
    }
  }

  function playHtmlFallback(file, vol) {
    if (!isSoundAllowed()) {
      stopAllImmediate();
      return;
    }
    if (!fallbackPool[file]) {
      var a = new Audio();
      a.loop = true;
      a.preload = 'auto';
      a.src = BASE_PATH + file;
      fallbackPool[file] = a;
    }
    var target = fallbackPool[file];
    if (fallbackAudio && fallbackAudio !== target) {
      try { fallbackAudio.pause(); fallbackAudio.currentTime = 0; } catch (e) {}
    }
    fallbackAudio = target;
    fallbackAudio.volume = vol;
    if (fallbackAudio.paused) {
      var p = fallbackAudio.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }
  }

  function loadBuffer(file, ctx, cb) {
    if (bufferCache[file]) {
      if (cb) cb(bufferCache[file]);
      return;
    }
    if (loadingMap[file]) {
      if (cb) loadingMap[file].push(cb);
      return;
    }
    loadingMap[file] = cb ? [cb] : [];
    fetch(BASE_PATH + file)
      .then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.arrayBuffer();
      })
      .then(function (arrBuf) {
        return new Promise(function (resolve, reject) {
          var p = ctx.decodeAudioData(arrBuf, resolve, reject);
          if (p && typeof p.then === 'function') p.then(resolve, reject);
        });
      })
      .then(function (audioBuf) {
        bufferCache[file] = audioBuf;
        var cbs = loadingMap[file] || [];
        delete loadingMap[file];
        for (var i = 0; i < cbs.length; i++) {
          try { cbs[i](audioBuf); } catch (e) {}
        }
      })
      .catch(function () {
        delete loadingMap[file];
        forceHtmlAudio = true;
        if (isSoundAllowed() && unlocked) {
          playHtmlFallback(desiredFile, desiredVol);
        }
      });
  }

  function startWebAudioTrack(file, vol) {
    var ctx = getAudioCtx();
    if (!ctx) {
      playHtmlFallback(file, vol);
      return;
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    var gain = ensureGain(ctx);
    if (!gain) return;

    if (currentSource && currentFile === file) {
      try {
        gain.gain.setTargetAtTime(vol, ctx.currentTime, 0.06);
      } catch (e) {}
      return;
    }

    stopAllImmediate();
    var myToken = ++playToken;
    loadBuffer(file, ctx, function (buf) {
      if (myToken !== playToken || !isSoundAllowed() || !unlocked) return;
      try {
        if (ctx.state === 'suspended') ctx.resume();
        var g = ensureGain(ctx);
        var src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(g);
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setValueAtTime(0.001, ctx.currentTime);
        g.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.18);
        src.start(0);
        currentSource = src;
        currentFile = file;
      } catch (e) {}
    });
  }

  function applyPlayback() {
    if (!isSoundAllowed()) {
      stopAllImmediate();
      return;
    }
    if (!unlocked) return;

    if (forceHtmlAudio) {
      playHtmlFallback(desiredFile, desiredVol);
    } else {
      startWebAudioTrack(desiredFile, desiredVol);
    }
  }

  function setMode(mode, biomeId) {
    if (mode === 'race') {
      desiredFile = BIOME_TRACKS[biomeId] || BIOME_TRACKS.forest;
      desiredVol = RACE_VOL;
    } else {
      desiredFile = MENU_TRACK;
      desiredVol = MENU_VOL;
    }
    applyPlayback();
  }

  function setPaused(paused) {
    isPausedByState = !!paused;
    if (isPausedByState) {
      stopAllImmediate();
    } else {
      applyPlayback();
    }
  }

  function savePref(enabled) {
    try { localStorage.setItem(STORAGE_MUSIC_KEY, enabled ? '1' : '0'); } catch (e) {}
  }

  function unlockAudio() {
    unlocked = true;
    if (document.hidden || (window.SDK && (window.SDK.isAdShowing || window.SDK.isPausedBySDK || window.SDK.sdkMutedAll))) {
      return;
    }
    if (window.AUDIO && window.AUDIO.unlock) {
      try { window.AUDIO.unlock(); } catch (e) {}
    }
    var ctx = getAudioCtx();
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    applyPlayback();
  }

  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAllImmediate();
    else applyPlayback();
  });
  window.addEventListener('pagehide', stopAllImmediate);
  window.addEventListener('blur', function () {
    if (document.hidden) stopAllImmediate();
  });

  setInterval(function () {
    if (!isSoundAllowed()) {
      if (currentSource || (fallbackAudio && !fallbackAudio.paused)) {
        stopAllImmediate();
      }
      return;
    }
    if (unlocked && !currentSource && !forceHtmlAudio) {
      applyPlayback();
    }
  }, 900);

  window.MUSIC = {
    setMode: setMode,
    setPaused: setPaused,
    refresh: applyPlayback,
    stop: stopAllImmediate,
    savePref: savePref
  };
})();
