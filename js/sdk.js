/* PIKABU_SDK_V1 — Официальная интеграция «Искра: Боевые Гонки» для Пикабу Игр (PkbSDK) */
window.SDK = {
  pkbSdk: null,
  player: null,
  isReady: false,
  isPausedBySDK: false,
  isAdShowing: false,
  sdkMutedAll: false,
  sdkMutedSfx: false,
  sdkMutedMusic: false,
  soundEnabled: true,
  musicEnabled: true,
  showTouchControls: true, /* PIKABU_TOUCH_DEFAULT_ON_V213 */
  onPauseCallback: null,
  onResumeCallback: null,

  _inGameplay: false,
  _initStarted: false,
  _scriptLoaded: false,
  _scriptFailed: false,
  _gameStartedSent: false,
  _loaderDoneFlag: false,
  _visBound: false,
  _eventsBound: false,
  _antiCtxBound: false,
  _isPlatformPaused: false,
  _racesSinceFullscreen: 0,
  _lastFullscreenTime: 0,
  _lastRewardedTime: 0,
  _lastAdTime: 0,
  _pendingRoundEndAd: null,
  _adTransitionLock: false,
  _rewardedAvailable: false,
  _preloaderAttempted: false,

  _STORAGE_KEY: 'iskra_save_v1',
  _LOCAL_SAVE_KEY: 'ram_sprint_save_v3',
  _cloudSyncTimer: null,
  _cloudSyncDirty: false,
  _cloudNeedsFlush: false, /* PIKABU_CLOUD_SYNC_V218 */
  _lastCloudSyncAt: 0,
  _lastSyncedJson: '',
  _pendingSyncJson: '',
  _CLOUD_SYNC_MIN_GAP_MS: 5000,
  _CLOUD_SYNC_DEBOUNCE_MS: 2000,
  _revisionConflictShown: false,

  saveData: {
    money: 0,
    rep: 0,
    ownedCars: ['hatch'],
    selectedCar: 'hatch',
    upgrades: { speed: 0, hp: 0, nitro: 0 },
    carUpgrades: {},
    carHp: {},
    trackDifficulty: {},
    ownedSkins: {},
    selectedSkins: {},
    trackBestTimes: {},
    circuitData: {},
    circuitHistory: [],
    dailyReward: null,
    ach: null
  },

  _makeFreshSaveData: function () {
    return {
      money: 0,
      rep: 0,
      ownedCars: ['hatch'],
      selectedCar: 'hatch',
      upgrades: { speed: 0, hp: 0, nitro: 0 },
      carUpgrades: {},
      carHp: {},
      trackDifficulty: {},
      ownedSkins: {},
      selectedSkins: {},
      trackBestTimes: {},
      circuitData: {},
      circuitHistory: [],
      dailyReward: null,
      ach: null
    };
  },

  getNowMs: function () {
    if (this.pkbSdk && typeof this.pkbSdk.serverTime === 'number' && this.pkbSdk.serverTime > 0) {
      return this.pkbSdk.serverTime;
    }
    return Date.now();
  },

  getTrackBestTime: function (trackIdx) {
    if (!this.saveData.trackBestTimes) this.saveData.trackBestTimes = {};
    var v = Number(this.saveData.trackBestTimes[trackIdx]);
    return (v && v > 0) ? v : 0;
  },

  updateTrackBestTime: function (trackIdx, sec) {
    if (!sec || sec <= 0) return false;
    if (!this.saveData.trackBestTimes) this.saveData.trackBestTimes = {};
    var prev = Number(this.saveData.trackBestTimes[trackIdx]) || 0;
    if (!prev || sec < prev) {
      this.saveData.trackBestTimes[trackIdx] = Number(sec.toFixed(2));
      return true;
    }
    return false;
  },

  addCircuitHistory: function (seedNum, isDaily) {
    if (!Array.isArray(this.saveData.circuitHistory)) this.saveData.circuitHistory = [];
    if (isDaily) return;
    var num = Number(seedNum);
    if (!num) return;
    var arr = this.saveData.circuitHistory.filter(function (v) { return Number(v) !== num; });
    arr.unshift(num);
    if (arr.length > 10) arr.length = 10;
    this.saveData.circuitHistory = arr;
    if (this.saveData.circuitData && typeof this.saveData.circuitData === 'object') {
      var dNow = new Date(this.getNowMs());
      var todayKey = 'daily_' + (dNow.getFullYear() * 10000 + (dNow.getMonth() + 1) * 100 + dNow.getDate());
      var keep = {};
      keep[todayKey] = true;
      for (var ki = 0; ki < arr.length; ki++) keep['custom_' + arr[ki]] = true;
      for (var ck in this.saveData.circuitData) {
        if (!keep[ck]) delete this.saveData.circuitData[ck];
      }
    }
  },

  getCircuitEntry: function (seedKey) {
    if (!this.saveData.circuitData) this.saveData.circuitData = {};
    var e = this.saveData.circuitData[seedKey];
    if (!e || typeof e !== 'object') {
      e = { bestTime: 0, medals: 0 };
      this.saveData.circuitData[seedKey] = e;
    }
    return e;
  },

  getCarSkin: function (carId) {
    if (!this.saveData.selectedSkins) this.saveData.selectedSkins = {};
    return this.saveData.selectedSkins[carId] || 'stock';
  },

  setCarSkin: function (carId, skinId) {
    if (!this.saveData.selectedSkins) this.saveData.selectedSkins = {};
    this.saveData.selectedSkins[carId] = skinId || 'stock';
  },

  isSkinOwned: function (carId, skinId) {
    if (!skinId || skinId === 'stock') return true;
    if (!this.saveData.ownedSkins) this.saveData.ownedSkins = {};
    var arr = this.saveData.ownedSkins[carId];
    return Array.isArray(arr) && arr.indexOf(skinId) !== -1;
  },

  unlockSkin: function (carId, skinId) {
    if (!this.saveData.ownedSkins) this.saveData.ownedSkins = {};
    if (!Array.isArray(this.saveData.ownedSkins[carId])) this.saveData.ownedSkins[carId] = [];
    if (this.saveData.ownedSkins[carId].indexOf(skinId) === -1) {
      this.saveData.ownedSkins[carId].push(skinId);
    }
  },

  getTrackDiff: function (trackIdx) {
    if (!this.saveData.trackDifficulty) this.saveData.trackDifficulty = {};
    var v = Number(this.saveData.trackDifficulty[trackIdx]);
    return (v && v >= 1) ? Math.floor(v) : 1;
  },

  incTrackDiff: function (trackIdx) {
    if (!this.saveData.trackDifficulty) this.saveData.trackDifficulty = {};
    var next = this.getTrackDiff(trackIdx) + 1;
    this.saveData.trackDifficulty[trackIdx] = next;
    return next;
  },

  getMaxTrackDiff: function () {
    var map = this.saveData.trackDifficulty || {};
    var best = 1;
    for (var k in map) {
      var v = Number(map[k]) || 1;
      if (v > best) best = v;
    }
    return best;
  },

  getTotalDiffWins: function () {
    var map = this.saveData.trackDifficulty || {};
    var sum = 0;
    for (var k in map) {
      var v = Number(map[k]) || 1;
      if (v > 1) sum += (v - 1);
    }
    return sum;
  },

  getCarUpgrades: function (carId) {
    if (!this.saveData.carUpgrades) this.saveData.carUpgrades = {};
    var u = this.saveData.carUpgrades[carId];
    if (!u) {
      u = { speed: 0, hp: 0, nitro: 0 };
      this.saveData.carUpgrades[carId] = u;
    }
    return u;
  },

  getTotalUpgradesCount: function () {
    var total = 0;
    var map = this.saveData.carUpgrades || {};
    for (var k in map) {
      if (map[k]) {
        total += (Number(map[k].speed) || 0) + (Number(map[k].hp) || 0) + (Number(map[k].nitro) || 0);
      }
    }
    return total;
  },

  getCarMaxHp: function (carCfg) {
    var u = this.getCarUpgrades(carCfg.id);
    return carCfg.maxHp + (u.hp || 0) * window.CONFIG.UPGRADES.hp.bonusPerLvl;
  },

  getCarHp: function (carCfg) {
    if (!this.saveData.carHp) this.saveData.carHp = {};
    var maxHp = this.getCarMaxHp(carCfg);
    if (typeof this.saveData.carHp[carCfg.id] !== 'number') {
      return maxHp;
    }
    return Math.max(0, Math.min(maxHp, Math.round(this.saveData.carHp[carCfg.id])));
  },

  setCarHp: function (carId, hp) {
    if (!this.saveData.carHp) this.saveData.carHp = {};
    this.saveData.carHp[carId] = Math.max(0, Math.round(hp));
  },

  getRepairCost: function (carCfg) {
    var maxHp = this.getCarMaxHp(carCfg);
    var curHp = this.getCarHp(carCfg);
    if (curHp >= maxHp) return 0;
    var missingRatio = (maxHp - curHp) / maxHp;
    var rCfg = window.CONFIG.REPAIR || { BASE_FULL_COST: 30, TIER_FULL_COST: 20 };
    var fullCost = rCfg.BASE_FULL_COST + (carCfg.tier || 0) * rCfg.TIER_FULL_COST;
    return Math.max(5, Math.round(fullCost * missingRatio));
  },

  mergeSave: function (parsed) {
    if (!parsed || typeof parsed !== 'object') return;
    if (typeof parsed.money === 'number' && !isNaN(parsed.money)) this.saveData.money = Math.max(0, Math.floor(parsed.money));
    if (typeof parsed.rep === 'number' && !isNaN(parsed.rep)) this.saveData.rep = Math.max(0, Math.floor(parsed.rep));
    if (Array.isArray(parsed.ownedCars) && parsed.ownedCars.length > 0) {
      this.saveData.ownedCars = parsed.ownedCars.map(function (c) { return c === 'starter' ? 'hatch' : c; });
      if (this.saveData.ownedCars.indexOf('hatch') === -1) this.saveData.ownedCars.unshift('hatch');
    }
    if (typeof parsed.selectedCar === 'string') {
      this.saveData.selectedCar = parsed.selectedCar === 'starter' ? 'hatch' : parsed.selectedCar;
    }
    if (parsed.upgrades) {
      this.saveData.upgrades.speed = Number(parsed.upgrades.speed) || 0;
      this.saveData.upgrades.hp = Number(parsed.upgrades.hp) || 0;
      this.saveData.upgrades.nitro = Number(parsed.upgrades.nitro) || 0;
    }
    if (parsed.carUpgrades && typeof parsed.carUpgrades === 'object') {
      this.saveData.carUpgrades = parsed.carUpgrades;
    } else if (parsed.upgrades) {
      var migId = this.saveData.selectedCar || 'hatch';
      this.saveData.carUpgrades = {};
      this.saveData.carUpgrades[migId] = {
        speed: Number(parsed.upgrades.speed) || 0,
        hp: Number(parsed.upgrades.hp) || 0,
        nitro: Number(parsed.upgrades.nitro) || 0
      };
    }
    if (parsed.carHp && typeof parsed.carHp === 'object') {
      this.saveData.carHp = parsed.carHp;
    }
    if (parsed.trackDifficulty && typeof parsed.trackDifficulty === 'object') {
      this.saveData.trackDifficulty = parsed.trackDifficulty;
    }
    if (parsed.ownedSkins && typeof parsed.ownedSkins === 'object') {
      this.saveData.ownedSkins = parsed.ownedSkins;
    }
    if (parsed.selectedSkins && typeof parsed.selectedSkins === 'object') {
      this.saveData.selectedSkins = parsed.selectedSkins;
    }
    if (parsed.trackBestTimes && typeof parsed.trackBestTimes === 'object') {
      this.saveData.trackBestTimes = parsed.trackBestTimes;
    }
    if (parsed.circuitData && typeof parsed.circuitData === 'object') {
      this.saveData.circuitData = parsed.circuitData;
    }
    if (Array.isArray(parsed.circuitHistory)) {
      this.saveData.circuitHistory = parsed.circuitHistory.slice(0, 10);
    }
  },

  _loadLocalSave: function () {
    try {
      var saved = localStorage.getItem(this._LOCAL_SAVE_KEY) || localStorage.getItem('ram_sprint_save_v2');
      if (saved) this.mergeSave(JSON.parse(saved));
    } catch (e) {}
  },

  _applyLoadedCloudData: function (cloudObj) {
    if (cloudObj && typeof cloudObj === 'object' && Object.keys(cloudObj).length > 0) {
      this.saveData = this._makeFreshSaveData();
      var achLoaded = false;
      try {
        this.mergeSave(cloudObj);
        if (cloudObj.ach && window.ACHIEVEMENTS && typeof window.ACHIEVEMENTS.importData === 'function') {
          window.ACHIEVEMENTS.importData(cloudObj.ach);
          achLoaded = true;
        }
        if (cloudObj.dailyReward && typeof cloudObj.dailyReward === 'object') {
          this.saveData.dailyReward = cloudObj.dailyReward;
          try { localStorage.setItem('spark_racer_daily_v1', JSON.stringify(cloudObj.dailyReward)); } catch (e) {}
        }
        if (cloudObj.storyTracks && typeof cloudObj.storyTracks === 'object') {
          try { localStorage.setItem('spark_racer_story_tracks_v2', JSON.stringify(cloudObj.storyTracks)); } catch (e) {}
        }
        if (cloudObj.diffStorySeen && typeof cloudObj.diffStorySeen === 'object') {
          try { localStorage.setItem('spark_racer_diff_story_seen_v1', JSON.stringify(cloudObj.diffStorySeen)); } catch (e) {}
        }
        if (cloudObj.nikaAffordSeen && typeof cloudObj.nikaAffordSeen === 'object') {
          try { localStorage.setItem('spark_racer_nika_afford_seen_v1', JSON.stringify(cloudObj.nikaAffordSeen)); } catch (e) {}
        }
      } catch (e) {}

      if (!achLoaded && window.ACHIEVEMENTS && typeof window.ACHIEVEMENTS.resetLocalOnly === 'function') {
        window.ACHIEVEMENTS.resetLocalOnly();
      }
      try { localStorage.setItem(this._LOCAL_SAVE_KEY, JSON.stringify(this.saveData)); } catch (e) {}
    } else {
      this._loadLocalSave();
      // Если в облаке пусто, записываем туда локальный прогресс ТОЛЬКО если игрок уже что-то наиграл (не пустой нулевой сейв)
      if (this.pkbSdk && this.pkbSdk.storage && this._hasMeaningfulProgress()) {
        try {
          this.pkbSdk.storage.set(this._STORAGE_KEY, this._buildCloudPayload());
          this._cloudNeedsFlush = true;
        } catch (e) {}
      }
    }

    try { this._lastSyncedJson = JSON.stringify(this.saveData); } catch (e) {}
    if (window.ACHIEVEMENTS) {
      if (typeof window.ACHIEVEMENTS.check === 'function') window.ACHIEVEMENTS.check(true);
      if (typeof window.ACHIEVEMENTS.syncRewardBadge === 'function') window.ACHIEVEMENTS.syncRewardBadge();
    }
  },

  _hasMeaningfulProgress: function () {
    var d = this.saveData;
    if (!d || typeof d !== 'object') return false;
    if ((Number(d.money) || 0) > 0) return true;
    if ((Number(d.rep) || 0) > 0) return true;
    if (Array.isArray(d.ownedCars) && d.ownedCars.length > 1) return true;
    if (d.selectedCar && d.selectedCar !== 'hatch') return true;
    if (this.getTotalUpgradesCount() > 0) return true;
    if (d.trackDifficulty && Object.keys(d.trackDifficulty).length > 0) return true;
    if (d.ownedSkins && Object.keys(d.ownedSkins).length > 0) return true;
    if (d.trackBestTimes && Object.keys(d.trackBestTimes).length > 0) return true;
    if (d.circuitData && Object.keys(d.circuitData).length > 0) return true;
    if (d.dailyReward && typeof d.dailyReward === 'object') return true;
    if (d.ach && typeof d.ach === 'object') {
      if (d.ach.unlocked && Object.keys(d.ach.unlocked).length > 0) return true;
      if (d.ach.stats && (Number(d.ach.stats.races) || 0) > 0) return true;
    }
    if (window.ACHIEVEMENTS && typeof window.ACHIEVEMENTS.exportData === 'function') {
      try {
        var curAch = window.ACHIEVEMENTS.exportData();
        if (curAch && curAch.unlocked && Object.keys(curAch.unlocked).length > 0) return true;
        if (curAch && curAch.stats && (Number(curAch.stats.races) || 0) > 0) return true;
      } catch (e) {}
    }
    return false;
  },

  _syncAfterAuth: function () {
    if (!this.pkbSdk) return;
    this.player = this.pkbSdk.player || this.player;
    if (!this._isPlayerAuthorized()) return;
    var cloudObj = null;
    try {
      if (this.pkbSdk.storage && typeof this.pkbSdk.storage.get === 'function') {
        cloudObj = this.pkbSdk.storage.get(this._STORAGE_KEY);
      }
    } catch (e) {}
    if (cloudObj && typeof cloudObj === 'object' && Object.keys(cloudObj).length > 0) {
      this._applyLoadedCloudData(cloudObj);
    } else if (this._hasMeaningfulProgress()) {
      this.saveAll(true, true);
    }
  },

  _buildCloudPayload: function () {
    var copy = JSON.parse(JSON.stringify(this.saveData));
    if (!copy.ach && window.ACHIEVEMENTS && typeof window.ACHIEVEMENTS.exportData === 'function') {
      try { copy.ach = window.ACHIEVEMENTS.exportData(); } catch (e) {}
    }
    try {
      var stRaw = localStorage.getItem('spark_racer_story_tracks_v2');
      if (stRaw) copy.storyTracks = JSON.parse(stRaw);
    } catch (e) {}
    try {
      var dsRaw = localStorage.getItem('spark_racer_diff_story_seen_v1');
      if (dsRaw) copy.diffStorySeen = JSON.parse(dsRaw);
    } catch (e) {}
    try {
      var naRaw = localStorage.getItem('spark_racer_nika_afford_seen_v1');
      if (naRaw) copy.nikaAffordSeen = JSON.parse(naRaw);
    } catch (e) {}
    return copy;
  },

  notifyGameReady: function () {
    this._loaderDoneFlag = true;
    this._trySendGameStarted();
  },

  _trySendGameStarted: async function () {
    if (this._gameStartedSent) return;
    if (!this.pkbSdk || !this._loaderDoneFlag) return;
    this._gameStartedSent = true;

    // Необязательный preloader-баннер (только если явно включён в CONFIG.ADS.USE_PRELOADER, строго ДО gameStarted)
    var usePreloader = Boolean(window.CONFIG && window.CONFIG.ADS && window.CONFIG.ADS.USE_PRELOADER);
    if (usePreloader && !this._preloaderAttempted && this.pkbSdk.ads && this.pkbSdk.ads.preloader) {
      this._preloaderAttempted = true;
      try {
        if (this.pkbSdk.ads.preloader.isSupported) {
          var canPre = await this.pkbSdk.ads.preloader.canShow();
          if (canPre) {
            this._enterAdState();
            try {
              await this.pkbSdk.ads.preloader.show();
            } finally {
              this._exitAdState();
            }
          }
        }
      } catch (e) {
        this._exitAdState();
      }
    }

    try {
      if (typeof this.pkbSdk.gameStarted === 'function') {
        this.pkbSdk.gameStarted();
      }
      this.refreshRewardedAvailability();
    } catch (e) {}
  },

  _TOUCH_PREF_KEY: 'spark_racer_touch_v1',

  saveTouchPref: function (enabled) {
    try { localStorage.setItem(this._TOUCH_PREF_KEY, enabled ? '1' : '0'); } catch (e) {}
  },

  _detectTouchDevice: function () {
    /* PIKABU_TOUCH_DEFAULT_ON_V213: кнопки на экране ВКЛ по умолчанию на всех устройствах */
    var enabled = true;
    try {
      var saved = localStorage.getItem(this._TOUCH_PREF_KEY);
      if (saved === '0') enabled = false;
      else if (saved === '1') enabled = true;
    } catch (e) {}
    this.showTouchControls = enabled;
  },

  _showRevisionConflictModal: function () {
    if (this._revisionConflictShown) return;
    this._revisionConflictShown = true;
    var ov = document.getElementById('hcInfoModalOverlay');
    var tEl = document.getElementById('hcInfoTitle');
    var bEl = document.getElementById('hcInfoBody');
    var cBtn = document.getElementById('btnHcInfoClose');
    var isRu = !window.LANG || window.LANG.current === 'ru';
    if (!ov || !tEl || !bEl) return;

    tEl.textContent = isRu ? 'ОБНОВЛЕНИЕ ПРОГРЕССА' : 'PROGRESS SYNC';
    bEl.innerHTML =
      '<div class="ya-auth-box">' +
        '<div class="ya-auth-hint">' +
          (isRu
            ? 'Прогресс был изменён в другой вкладке или на другом устройстве. Перезагрузите страницу, чтобы загрузить актуальное сохранение.'
            : 'Progress was updated in another tab or device. Reload the page to load your latest save.') +
        '</div>' +
        '<button id="btnPkbReloadConflict" type="button" class="btn btn-sm btn-primary ya-auth-btn">' +
          (isRu ? 'ПЕРЕЗАГРУЗИТЬ' : 'RELOAD') +
        '</button>' +
      '</div>';
    if (cBtn) cBtn.textContent = isRu ? 'ПОЗЖЕ' : 'LATER';
    ov.classList.remove('hidden');

    var rBtn = document.getElementById('btnPkbReloadConflict');
    if (rBtn) {
      rBtn.addEventListener('click', function () {
        window.location.reload();
      });
    }
  },

  refreshRewardedAvailability: async function (allowShowBtn) {
    if (!this.pkbSdk || !this.pkbSdk.ads || !this.pkbSdk.ads.rewarded) {
      this._rewardedAvailable = false;
      try {
        var btnX2Off = document.getElementById('btnX2Ad');
        if (btnX2Off) btnX2Off.classList.add('hidden');
      } catch (e) {}
      return false;
    }
    try {
      if (!this.pkbSdk.ads.rewarded.isSupported) {
        this._rewardedAvailable = false;
      } else {
        this._rewardedAvailable = Boolean(await this.pkbSdk.ads.rewarded.canShow());
      }
    } catch (e) {
      this._rewardedAvailable = false;
    }
    try {
      var btnX2 = document.getElementById('btnX2Ad');
      if (btnX2) {
        if (!this._rewardedAvailable) {
          btnX2.classList.add('hidden');
        } else if (allowShowBtn) {
          var resOv = document.getElementById('resultOverlay');
          if (resOv && !resOv.classList.contains('hidden')) {
            btnX2.classList.remove('hidden');
            if (typeof window._fitActiveOverlayNow === 'function') window._fitActiveOverlayNow();
          }
        }
      }
    } catch (e) {}
    return this._rewardedAvailable;
  },

  onScriptLoaded: function () {
    this._scriptLoaded = true;
    this.initPikabu();
  },

  onScriptError: function () {
    this._scriptFailed = true;
    this.initLocalFallback();
  },

  initLocalFallback: function () {
    if (this.isReady) return;
    this._rewardedAvailable = false;
    this._loadLocalSave();
    this._detectTouchDevice();
    if (window.LANG) {
      window.LANG.setLanguage('ru', false, false);
    }
    this.isReady = true;
    this.bindVisibilityEvents();
    this._bindAntiContextEvents();
    if (window.ACHIEVEMENTS) {
      if (typeof window.ACHIEVEMENTS.check === 'function') window.ACHIEVEMENTS.check(true);
      if (typeof window.ACHIEVEMENTS.syncRewardBadge === 'function') window.ACHIEVEMENTS.syncRewardBadge();
    }
    if (window.GAME && window.GAME.onSDKReady) window.GAME.onSDKReady();
  },

  initPikabu: async function () {
    if (this._initStarted) return;
    this._initStarted = true;
    this._bindAntiContextEvents();
    this.bindVisibilityEvents();
    this._detectTouchDevice();

    // Русский интерфейс по умолчанию (требование Пикабу Игр)
    if (window.LANG) {
      window.LANG.setLanguage('ru', false, false);
    }

    if (typeof window.PkbSDK === 'undefined' || typeof window.PkbSDK.init !== 'function') {
      this.initLocalFallback();
      return;
    }

    try {
      var initPromise = window.PkbSDK.init();
      var timeoutPromise = new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error('PkbSDK init timeout')); }, 10000);
      });
      var sdk = await Promise.race([initPromise, timeoutPromise]);
      if (!sdk) throw new Error('Empty PkbSDK');
      this.pkbSdk = sdk;
      this.player = sdk.player || null;
      var self = this;

      if (!this._eventsBound && typeof sdk.on === 'function') {
        this._eventsBound = true;
        sdk.on('userAuthorized', function (user) {
          self.player = sdk.player || user || self.player;
          self._syncAfterAuth();
          try {
            var ov = document.getElementById('hcInfoModalOverlay');
            if (ov && !ov.classList.contains('hidden') && document.getElementById('btnPkbAuthSignIn')) {
              self.openLeaderboard();
            }
          } catch (e) {}
          if (window.GAME && window.GAME.onSDKReady) window.GAME.onSDKReady();
        });

        sdk.on('storageSaveError', function (reason) {
          if (reason === 'REVISION_CONFLICT') {
            self._showRevisionConflictModal();
          } else {
            console.warn('Pikabu storageSaveError:', reason);
          }
        });
      }

      // Облачные сохранения (обязательны для Пикабу Игр)
      try {
        if (sdk.storage && typeof sdk.storage.get === 'function') {
          var cloudObj = sdk.storage.get(this._STORAGE_KEY);
          this._applyLoadedCloudData(cloudObj);
        } else {
          this._loadLocalSave();
        }
      } catch (e) {
        this._loadLocalSave();
      }

      this.isReady = true;
      await this._trySendGameStarted();
      await this.refreshRewardedAvailability();
      if (window.GAME && window.GAME.onSDKReady) window.GAME.onSDKReady();
    } catch (err) {
      this.pkbSdk = null;
      this.initLocalFallback();
    }
  },

  _bindAntiContextEvents: function () {
    if (this._antiCtxBound) return;
    this._antiCtxBound = true;
    window.addEventListener('contextmenu', function (e) { e.preventDefault(); }, false);
    window.addEventListener('selectstart', function (e) { e.preventDefault(); }, false);
    window.addEventListener('dragstart', function (e) { e.preventDefault(); }, false);
  },

  bindVisibilityEvents: function () {
    if (this._visBound) return;
    this._visBound = true;
    var self = this;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        self.flushCloudSync(true, true);
        self.handlePause();
      } else {
        if (!self.isAdShowing && !self._isPlatformPaused) self.handleResume();
      }
    });
    window.addEventListener('blur', function () {
      self.flushCloudSync(true, true);
      self.handlePause();
    });
    window.addEventListener('focus', function () {
      if (!document.hidden && !self.isAdShowing && !self._isPlatformPaused) self.handleResume();
    });
    window.addEventListener('pagehide', function () {
      self.flushCloudSync(true, true);
    });
  },

  handlePause: function () {
    this.isPausedBySDK = true;
    if (window.AUDIO && window.AUDIO.suspendForAd) window.AUDIO.suspendForAd();
    else if (window.AUDIO && window.AUDIO.updateEngine) window.AUDIO.updateEngine(0, false, false);
    if (window.MUSIC && window.MUSIC.setPaused) window.MUSIC.setPaused(true);
    if (typeof this.onPauseCallback === 'function') {
      try { this.onPauseCallback(); } catch (e) {}
    }
  },

  handleResume: function () {
    this.isPausedBySDK = false;
    if (typeof this.onResumeCallback === 'function') {
      try { this.onResumeCallback(); } catch (e) {}
    }
    if (!this.isAdShowing && !this._isPlatformPaused) {
      if (window.AUDIO && window.AUDIO.resumeFromAd) window.AUDIO.resumeFromAd();
      if (window.MUSIC && window.MUSIC.setPaused) window.MUSIC.setPaused(false);
    }
  },

  _enterAdState: function () {
    this.isAdShowing = true;
    this.handlePause();
  },

  _exitAdState: function () {
    this.isAdShowing = false;
    if (!this._isPlatformPaused && !document.hidden) {
      this.handleResume();
    }
  },

  isGameplayActive: function () {
    if (this._inGameplay) return true;
    var hud = document.getElementById('hud');
    var res = document.getElementById('resultOverlay');
    var menu = document.getElementById('menuOverlay');
    var pause = document.getElementById('pauseOverlay');
    return !!(
      hud && !hud.classList.contains('hidden') &&
      (!res || res.classList.contains('hidden')) &&
      (!menu || menu.classList.contains('hidden')) &&
      (!pause || pause.classList.contains('hidden'))
    );
  },

  gameplayStart: function () {
    this._inGameplay = true;
  },

  gameplayStop: function () {
    this._inGameplay = false;
  },

  _execCloudSync: function (flushNow) {
    if (this._cloudSyncTimer) {
      clearTimeout(this._cloudSyncTimer);
      this._cloudSyncTimer = null;
    }
    var needSet = this._cloudSyncDirty;
    var needFlush = Boolean(flushNow && (this._cloudSyncDirty || this._cloudNeedsFlush));
    if (!needSet && !needFlush) return;

    var payloadJson = this._pendingSyncJson || JSON.stringify(this.saveData);
    this._cloudSyncDirty = false;
    if (payloadJson === this._lastSyncedJson && !needFlush) return;

    this._lastSyncedJson = payloadJson;
    this._lastCloudSyncAt = Date.now();

    if (this.pkbSdk && this.pkbSdk.storage) {
      try {
        if (needSet) {
          var payloadObj = this._buildCloudPayload();
          this.pkbSdk.storage.set(this._STORAGE_KEY, payloadObj);
          this._cloudNeedsFlush = true;
        }
        if (flushNow && typeof this.pkbSdk.storage.flush === 'function') {
          this._cloudNeedsFlush = false;
          var self = this;
          this.pkbSdk.storage.flush().then(function (res) {
            if (res && !res.success && res.reason) {
              if (res.reason === 'REVISION_CONFLICT') {
                self._showRevisionConflictModal();
              } else {
                console.warn('Pikabu storage.flush:', res.reason);
              }
            }
          }).catch(function () {});
        }
      } catch (e) {}
    } else {
      this._cloudNeedsFlush = false;
    }
  },

  flushCloudSync: function (force, immediateNow) {
    if (!this._cloudSyncDirty && !(force && this._cloudNeedsFlush)) return;
    if (immediateNow) {
      this._execCloudSync(true);
      return;
    }
    var now = Date.now();
    var elapsed = now - (this._lastCloudSyncAt || 0);
    if (force && elapsed >= 1500) {
      this._execCloudSync(true);
      return;
    }
    if (elapsed >= this._CLOUD_SYNC_MIN_GAP_MS) {
      this._execCloudSync(true);
      return;
    }
    var waitMs = Math.max(400, this._CLOUD_SYNC_MIN_GAP_MS - elapsed);
    if (this._cloudSyncTimer) clearTimeout(this._cloudSyncTimer);
    var self = this;
    this._cloudSyncTimer = setTimeout(function () {
      self._execCloudSync(true);
    }, waitMs);
  },

  saveAll: function (immediate, force) {
    if (window.ACHIEVEMENTS && typeof window.ACHIEVEMENTS.exportData === 'function') {
      try { this.saveData.ach = window.ACHIEVEMENTS.exportData(); } catch (e) {}
    }
    try {
      var rawDaily = localStorage.getItem('spark_racer_daily_v1');
      if (rawDaily) this.saveData.dailyReward = JSON.parse(rawDaily);
      else this.saveData.dailyReward = null;
    } catch (e) {}

    var jsonStr = JSON.stringify(this.saveData);
    try { localStorage.setItem(this._LOCAL_SAVE_KEY, jsonStr); } catch (e) {}

    // Сразу обновляем локальный снимок внутри sdk.storage (синхронно)
    if (this.pkbSdk && this.pkbSdk.storage && typeof this.pkbSdk.storage.set === 'function') {
      try {
        this.pkbSdk.storage.set(this._STORAGE_KEY, this._buildCloudPayload());
        this._cloudNeedsFlush = true;
      } catch (e) {}
    }

    if (jsonStr === this._lastSyncedJson && !force) {
      if ((immediate || force) && this._cloudNeedsFlush) {
        this.flushCloudSync(true, Boolean(force));
      }
      return;
    }
    this._pendingSyncJson = jsonStr;
    this._cloudSyncDirty = true;

    if (force || immediate) {
      this.flushCloudSync(true, Boolean(force));
      return;
    }

    var now = Date.now();
    var elapsed = now - (this._lastCloudSyncAt || 0);
    var delay = Math.max(this._CLOUD_SYNC_DEBOUNCE_MS, Math.max(0, this._CLOUD_SYNC_MIN_GAP_MS - elapsed));
    if (this._cloudSyncTimer) clearTimeout(this._cloudSyncTimer);
    var self = this;
    this._cloudSyncTimer = setTimeout(function () {
      self._execCloudSync(true);
    }, delay);
  },

  resetProgress: function () {
    this.saveData = this._makeFreshSaveData();
    try {
      localStorage.removeItem(this._LOCAL_SAVE_KEY);
      localStorage.removeItem('ram_sprint_save_v2');
      localStorage.removeItem('spark_racer_story_tracks_v2');
      localStorage.removeItem('spark_racer_diff_story_seen_v1');
      localStorage.removeItem('spark_racer_ach_v2');
      localStorage.removeItem('spark_racer_ach_v1');
      localStorage.removeItem('spark_racer_circ_gen_v1');
      localStorage.removeItem('spark_racer_daily_v1');
      localStorage.removeItem('spark_racer_nika_afford_seen_v1');
    } catch (e) {}
    if (window.STORY && window.STORY.reset) window.STORY.reset();
    if (window.ACHIEVEMENTS && window.ACHIEVEMENTS.reset) window.ACHIEVEMENTS.reset();
    this._racesSinceFullscreen = 0;
    this._lastAdTime = 0;
    this._lastFullscreenTime = 0;
    this._lastRewardedTime = 0;
    this._lastSyncedJson = '';
    if (this.pkbSdk && this.pkbSdk.storage && typeof this.pkbSdk.storage.remove === 'function') {
      try { this.pkbSdk.storage.remove(this._STORAGE_KEY); } catch (e) {}
    }
    this.saveAll(true, true);
  },

  isRewardedAvailable: function () {
    if (this.pkbSdk && this.pkbSdk.ads && this.pkbSdk.ads.rewarded) {
      return Boolean(this.pkbSdk.ads.rewarded.isSupported && this._rewardedAvailable);
    }
    return false;
  },

  showRewarded: async function (onReward) {
    if (this.isAdShowing || this._adTransitionLock) return false;

    if (this.pkbSdk && this.pkbSdk.ads && this.pkbSdk.ads.rewarded) {
      try {
        if (!this.pkbSdk.ads.rewarded.isSupported) {
          this._rewardedAvailable = false;
          return false;
        }
        var canShow = await this.pkbSdk.ads.rewarded.canShow();
        if (!canShow) {
          this._rewardedAvailable = false;
          var btnX2Hide = document.getElementById('btnX2Ad');
          if (btnX2Hide) btnX2Hide.classList.add('hidden');
          return false;
        }

        this._adTransitionLock = true;
        this._enterAdState();
        var result = null;
        try {
          result = await this.pkbSdk.ads.rewarded.show();
        } finally {
          this._exitAdState();
          this._adTransitionLock = false;
        }

        this.refreshRewardedAvailability();

        if (result && result.reward === true && result.rendered !== false) {
          this._lastRewardedTime = Date.now();
          this._lastAdTime = this._lastRewardedTime;
          if (typeof onReward === 'function') {
            try { onReward(); } catch (e) {}
          }
          return true;
        }
        if (result && !result.rendered) {
          console.warn('Rewarded ad not rendered:', result.reason);
        }
        return false;
      } catch (e) {
        this._exitAdState();
        this._adTransitionLock = false;
        return false;
      }
    }

    // Если Пикабу SDK недоступен (например, заблокирован AdBlock), награда без рекламы не выдаётся
    this._rewardedAvailable = false;
    return false;
  },

  queueRoundEndAd: function (ctx) {
    this._racesSinceFullscreen = (this._racesSinceFullscreen || 0) + 1;
    this._pendingRoundEndAd = {
      reason: (ctx && ctx.reason) ? ctx.reason : 'FINISH',
      mode: (ctx && ctx.mode) ? ctx.mode : 'CAREER',
      biomeIndex: (ctx && typeof ctx.biomeIndex === 'number') ? ctx.biomeIndex : -1
    };
  },

  clearPendingRoundEndAd: function () {
    this._pendingRoundEndAd = null;
  },

  onRoundEndAd: async function () {
    if (this.isAdShowing) return false;
    var adsCfg = (window.CONFIG && window.CONFIG.ADS) ? window.CONFIG.ADS : null;
    if (!adsCfg || !adsCfg.USE_FULLSCREEN_ON_END) return false;

    var minRaces = (typeof adsCfg.FULLSCREEN_MIN_RACES_BETWEEN === 'number' && adsCfg.FULLSCREEN_MIN_RACES_BETWEEN > 0)
      ? adsCfg.FULLSCREEN_MIN_RACES_BETWEEN
      : 1;
    if ((this._racesSinceFullscreen || 0) < minRaces) {
      return false;
    }

    var nowTs = Date.now();
    var rewGraceSec = (typeof adsCfg.POST_REWARDED_GRACE_SEC === 'number') ? adsCfg.POST_REWARDED_GRACE_SEC : 25;
    if (rewGraceSec > 0 && this._lastRewardedTime && (nowTs - this._lastRewardedTime) < rewGraceSec * 1000) {
      return false;
    }

    if (this.pkbSdk && this.pkbSdk.ads && this.pkbSdk.ads.fullscreen) {
      try {
        if (!this.pkbSdk.ads.fullscreen.isSupported) return false;
        var canShow = await this.pkbSdk.ads.fullscreen.canShow();
        if (!canShow) return false;

        this.gameplayStop();
        this._enterAdState();
        var result = null;
        try {
          result = await this.pkbSdk.ads.fullscreen.show();
        } finally {
          this._exitAdState();
        }

        if (result && result.rendered) {
          this._lastFullscreenTime = Date.now();
          this._lastAdTime = this._lastFullscreenTime;
          this._racesSinceFullscreen = 0;
          return true;
        }
        if (result && !result.rendered) {
          console.warn('Fullscreen ad not rendered:', result.reason);
        }
        return false;
      } catch (e) {
        this._exitAdState();
        return false;
      }
    }

    return false;
  },

  showFullscreenAd: async function (afterFn, ctx) {
    if (this._adTransitionLock || this.isAdShowing) return;
    this._adTransitionLock = true;
    var adCtx = ctx || this._pendingRoundEndAd || { reason: 'TRANSITION', mode: 'CAREER', biomeIndex: -1 };
    this._pendingRoundEndAd = null;
    try {
      await this.onRoundEndAd(adCtx);
    } catch (e) {
    } finally {
      this._adTransitionLock = false;
    }
    if (typeof afterFn === 'function') {
      try { afterFn(); } catch (e) {}
    }
  },

  flushPendingRoundEndAd: async function (afterFn, ctx) {
    return this.showFullscreenAd(afterFn, ctx);
  },

  _isPlayerAuthorized: function () {
    try {
      if (this.pkbSdk && this.pkbSdk.player) {
        return Boolean(this.pkbSdk.player.isAuthorized);
      }
    } catch (e) {}
    return false;
  },

  _escapeHtml: function (str) {
    return String(str || '')
      .split('&').join('&amp;')
      .split('<').join('&lt;')
      .split('>').join('&gt;')
      .split('"').join('&quot;')
      .split("'").join('&#39;');
  },

  openLeaderboard: async function () {
    var ov = document.getElementById('hcInfoModalOverlay');
    var tEl = document.getElementById('hcInfoTitle');
    var bEl = document.getElementById('hcInfoBody');
    var cBtn = document.getElementById('btnHcInfoClose');
    var isRu = !window.LANG || window.LANG.current === 'ru';
    if (!ov || !tEl || !bEl) return;

    tEl.textContent = isRu ? 'ПРОФИЛЬ ГОНЩИКА' : 'DRIVER PROFILE';
    if (cBtn) cBtn.textContent = isRu ? 'ПОНЯТНО' : 'GOT IT';

    var myRep = Math.floor(Number(this.saveData.rep) || 0);
    var myMoney = Math.floor(Number(this.saveData.money) || 0);
    var ownedCnt = Array.isArray(this.saveData.ownedCars) ? this.saveData.ownedCars.length : 1;
    var totalCars = (window.CONFIG && Array.isArray(window.CONFIG.CARS)) ? window.CONFIG.CARS.length : 10;

    var unlockedTracks = 0;
    if (window.TRACKS && Array.isArray(window.TRACKS.list)) {
      for (var ti = 0; ti < window.TRACKS.list.length; ti++) {
        if (myRep >= (window.TRACKS.list[ti].reqRep || 0)) unlockedTracks++;
      }
    }
    var totalTracks = (window.TRACKS && Array.isArray(window.TRACKS.list)) ? window.TRACKS.list.length : 20;

    var isAuth = this._isPlayerAuthorized();
    var pName = (this.pkbSdk && this.pkbSdk.player && this.pkbSdk.player.name)
      ? this.pkbSdk.player.name
      : (isRu ? 'Гость Пикабу' : 'Guest Driver');
    var pAvatar = (this.pkbSdk && this.pkbSdk.player && this.pkbSdk.player.avatar) ? this.pkbSdk.player.avatar : '';

    var html = '';
    if (this.pkbSdk) {
      html += '<div class="info-modal-row" style="align-items:center;gap:10px;">';
      html += '<span class="info-row-label" style="display:flex;align-items:center;gap:8px;">';
      if (pAvatar) {
        html += '<img src="' + this._escapeHtml(pAvatar) + '" alt="" style="width:28px;height:28px;border-radius:50%;object-fit:cover;border:1px solid #f5c84c;">';
      }
      html += '<b>' + this._escapeHtml(pName) + '</b></span>';
      html += '<span class="info-row-val ' + (isAuth ? '' : 'val-blue') + '">' +
        (isAuth ? (isRu ? 'Пикабу ✓' : 'Pikabu ✓') : (isRu ? 'Гость' : 'Guest')) +
        '</span></div>';
    }

    html +=
      '<div class="info-modal-row"><span class="info-row-label">' + (isRu ? 'Репутация' : 'Reputation') + '</span><span class="info-row-val">' + myRep + '</span></div>' +
      '<div class="info-modal-row"><span class="info-row-label">' + (isRu ? 'Деньги' : 'Cash') + '</span><span class="info-row-val val-blue">' + myMoney + '$</span></div>' +
      '<div class="info-modal-row"><span class="info-row-label">' + (isRu ? 'Машины в гараже' : 'Cars owned') + '</span><span class="info-row-val">' + ownedCnt + ' / ' + totalCars + '</span></div>' +
      '<div class="info-modal-row"><span class="info-row-label">' + (isRu ? 'Открыто трасс' : 'Tracks unlocked') + '</span><span class="info-row-val">' + unlockedTracks + ' / ' + totalTracks + '</span></div>';

    if (this.pkbSdk && !isAuth && this.pkbSdk.auth && typeof this.pkbSdk.auth.openAuthDialog === 'function') {
      html +=
        '<div class="ya-auth-box">' +
          '<div class="ya-auth-hint">' +
            (isRu
              ? 'Войдите в аккаунт Пикабу, чтобы сохранять прогресс в облаке и продолжать игру с любого устройства.'
              : 'Sign in with your Pikabu account to sync your progress across devices.') +
          '</div>' +
          '<button id="btnPkbAuthSignIn" type="button" class="btn btn-sm btn-buy ya-auth-btn">' +
            (isRu ? 'ВОЙТИ ЧЕРЕЗ ПИКАБУ' : 'SIGN IN WITH PIKABU') +
          '</button>' +
        '</div>';
    }

    bEl.innerHTML = html;
    ov.classList.remove('hidden');

    var self = this;
    var authBtn = document.getElementById('btnPkbAuthSignIn');
    if (authBtn && self.pkbSdk && self.pkbSdk.auth && typeof self.pkbSdk.auth.openAuthDialog === 'function') {
      authBtn.addEventListener('click', async function () {
        self._isPlatformPaused = true;
        self.handlePause();
        try {
          await self.pkbSdk.auth.openAuthDialog();
        } catch (e) {
        } finally {
          self._isPlatformPaused = false;
          if (!self.isAdShowing && !document.hidden) {
            self.handleResume();
          }
        }
        self.player = self.pkbSdk.player || self.player;
        if (self.pkbSdk.player && self.pkbSdk.player.isAuthorized) {
          self._syncAfterAuth();
          if (window.GAME && window.GAME.onSDKReady) window.GAME.onSDKReady();
          self.openLeaderboard();
        }
      });
    }
  }
};

// Запуск инициализации Пикабу Игры SDK (с безопасным fallback вне платформы)
(function () {
  if (typeof window.PkbSDK !== 'undefined' && typeof window.PkbSDK.init === 'function') {
    window.SDK.initPikabu();
  } else {
    window.addEventListener('DOMContentLoaded', function () {
      if (typeof window.PkbSDK !== 'undefined' && typeof window.PkbSDK.init === 'function') {
        window.SDK.initPikabu();
      }
    });
    window.addEventListener('load', function () {
      setTimeout(function () {
        if (!window.SDK.isReady && !window.SDK._initStarted) {
          if (typeof window.PkbSDK !== 'undefined' && typeof window.PkbSDK.init === 'function') {
            window.SDK.initPikabu();
          } else {
            window.SDK.initLocalFallback();
          }
        }
      }, 2500);
    });
  }
})();
