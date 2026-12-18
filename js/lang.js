window.LANG = {
  current: 'ru',
  dict: {
    ru: {
      title: 'ИСКРА: ОПАСНЫЕ ГОНКИ',
      loading: 'Загрузка... ',
      controls: 'ПК: WASD / Стрелки, Пробел — Нитро, Esc — Пауза. Телефон: кнопки на экране.',
      careerBtn: 'КАРЬЕРА',
      circuitBtn: 'КОЛЬЦЕВОЙ ЗАЕЗД',
      achievementsBtn: 'ДОСТИЖЕНИЯ',
      shopBtn: 'МАГАЗИН И ТЮНИНГ',
      leaderboardBtn: 'ПРОФИЛЬ ГОНЩИКА',
      settingsBtn: 'НАСТРОЙКИ',
      careerTitle: 'КАРЬЕРА: ВЫБОР ТРАССЫ',
      shopTitle: 'ГАРАЖ И ТЮНИНГ',
      settingsTitle: 'НАСТРОЙКИ',
      pauseTitle: 'ПАУЗА',
      resume: 'ПРОДОЛЖИТЬ',
      tuningSection: 'Тюнинг',
      statSpeed: 'Скорость',
      statHp: 'Прочность',
      statRam: 'Таран',
      statNitro: 'Нитро',
      monsterPerk: '💥 Сносит бочки и камни без урона!',
      back: 'НАЗАД',
      place: 'Место',
      dist: 'Финиш',
      gas: 'ГАЗ',
      brake: 'ТОРМОЗ',
      repairAd: 'Починить',
      x2Ad: '▶ x2 Деньги (реклама)',
      restart: 'ЗАНОВО',
      menu: 'В МЕНЮ',
      go: 'СТАРТ',
      needRep: 'Нужно ',
      buy: 'Купить за ',
      select: 'Выбрать машину',
      selected: 'Выбрано ✓',
      maxLvl: 'МАКС',
      upgSpeed: 'Двигатель (Скорость)',
      upgHp: 'Прочность',
      upgNitro: 'Нитро (Ускорение)',
      langLabel: 'Язык: Русский',
      soundOn: 'Звук: ВКЛ',
      soundOff: 'Звук: ВЫКЛ',
      touchOn: 'Кнопки на экране: ВКЛ',
      touchOff: 'Кнопки на экране: ВЫКЛ',
      resetSave: 'Сбросить прогресс',
      winTitle: 'ПОБЕДА!',
      finishTitle: 'ФИНИШ!',
      wreckTitle: 'МАШИНА РАЗБИТА',
      yourPlace: 'Твоё место: ',
      earned: 'Заработано: ',
      goWord: 'ВПЕРЁД!',
      rotateTitle: 'ПОВЕРНИТЕ ЭКРАН',
      rotateDesc: 'Для игры держите телефон вертикально'
    },
    en: {
      title: 'SPARK RACER',
      loading: 'Loading... ',
      controls: 'PC: WASD / Arrows, Space — Nitro, Esc — Pause. Mobile: on-screen controls.',
      careerBtn: 'CAREER',
      circuitBtn: 'CIRCUIT RACE',
      achievementsBtn: 'ACHIEVEMENTS',
      shopBtn: 'SHOP & TUNING',
      leaderboardBtn: 'DRIVER PROFILE',
      settingsBtn: 'SETTINGS',
      careerTitle: 'CAREER: SELECT TRACK',
      shopTitle: 'GARAGE & TUNING',
      settingsTitle: 'SETTINGS',
      pauseTitle: 'PAUSED',
      resume: 'RESUME',
      tuningSection: 'Tuning',
      statSpeed: 'Speed',
      statHp: 'Armor',
      statRam: 'Ram',
      statNitro: 'Nitro',
      monsterPerk: '💥 Smashes obstacles with zero damage!',
      back: 'BACK',
      place: 'Place',
      dist: 'Finish',
      gas: 'GAS',
      brake: 'BRAKE',
      repairAd: 'Repair',
      x2Ad: '▶ x2 Money (Ad)',
      restart: 'RESTART',
      menu: 'MENU',
      go: 'RACE',
      needRep: 'Need ',
      buy: 'Buy for ',
      select: 'Select Car',
      selected: 'Selected ✓',
      maxLvl: 'MAX',
      upgSpeed: 'Engine (Speed)',
      upgHp: 'Armor (HP)',
      upgNitro: 'Nitro (Boost)',
      langLabel: 'Language: English',
      soundOn: 'Sound: ON',
      soundOff: 'Sound: OFF',
      touchOn: 'On-screen controls: ON',
      touchOff: 'On-screen controls: OFF',
      resetSave: 'Reset progress',
      winTitle: 'VICTORY!',
      finishTitle: 'FINISH!',
      wreckTitle: 'CAR WRECKED',
      yourPlace: 'Your place: ',
      earned: 'Earned: ',
      goWord: 'GO!',
      rotateTitle: 'ROTATE YOUR DEVICE',
      rotateDesc: 'Please hold your phone vertically to play'
    }
  },

  /* LANG_SDK_PRIORITY_V174 */
  setLanguage: function (code, isManual, fromSDK) {
    var norm = (code && String(code).toLowerCase().indexOf('ru') === 0) ? 'ru' : 'en';
    if (fromSDK) {
      this.current = norm;
      try { localStorage.setItem('spark_racer_lang', this.current); } catch (e) {}
    } else if (isManual) {
      this.current = norm;
      try { localStorage.setItem('spark_racer_lang', this.current); } catch (e) {}
    } else {
      var saved = null;
      try { saved = localStorage.getItem('spark_racer_lang'); } catch (e) {}
      if (saved === 'ru' || saved === 'en') {
        this.current = saved;
      } else {
        this.current = norm;
      }
    }
    try {
      if (document && document.documentElement) {
        document.documentElement.lang = this.current;
      }
    } catch (e) {}
    this.applyToDOM();
  },

  t: function (key) {
    var pack = this.dict[this.current] || this.dict.en;
    return pack[key] || key;
  },

  applyToDOM: function () {
    var map = {
      controlsHint: 'controls',
      btnOpenCareer: 'careerBtn',
      btnOpenCircuit: 'circuitBtn',
      btnOpenAchievements: 'achievementsBtn',
      btnOpenShop: 'shopBtn',
      btnOpenLeaderboard: 'leaderboardBtn',
      btnOpenSettings: 'settingsBtn',
      careerTitle: 'careerTitle',
      shopTitle: 'shopTitle',
      settingsTitle: 'settingsTitle',
      pauseTitle: 'pauseTitle',
      btnPauseResume: 'resume',
      btnPauseRestart: 'restart',
      btnPauseMenu: 'menu',
      lblTuningSection: 'tuningSection',
      lblStatSpeed: 'statSpeed',
      lblStatHp: 'statHp',
      lblStatRam: 'statRam',
      lblStatNitro: 'statNitro',
      btnCareerBack: 'back',
      btnShopBack: 'back',
      btnSettingsBack: 'back',
      achTitle: 'achievementsBtn',
      btnAchBack: 'back',
      lblPlace: 'place',
      lblDist: 'dist',
      btnGas: 'gas',
      btnRepairAd: 'repairAd',
      btnX2Ad: 'x2Ad',
      btnRestart: 'restart',
      btnResultMenu: 'menu',
      btnToggleLang: 'langLabel',
      btnResetSave: 'resetSave',
      rotateTitle: 'rotateTitle',
      rotateDesc: 'rotateDesc'
    };
    for (var id in map) {
      var el = document.getElementById(id);
      if (!el) continue;
      if (id === 'btnOpenLeaderboard') {
        var svgEl = el.querySelector('svg');
        if (svgEl) {
          el.innerHTML = svgEl.outerHTML + ' ' + this.t(map[id]);
          continue;
        }
      }
      /* LANG_EMBEDDED_BADGE_V202 */
      var lblSpan = el.querySelector('.menu-btn-label');
      if (lblSpan) {
        lblSpan.textContent = this.t(map[id]);
        continue;
      }
      el.textContent = this.t(map[id]);
    }
    var qLang = document.getElementById('btnQuickLang');
    if (qLang) {
      if (this.current === 'ru') {
        qLang.innerHTML = '<svg width="18" height="12" viewBox="0 0 18 12"><rect width="18" height="4" fill="#fff"/><rect y="4" width="18" height="4" fill="#0039a6"/><rect y="8" width="18" height="4" fill="#d52b1e"/></svg><span>RU</span>';
      } else {
        qLang.innerHTML = '<svg width="18" height="12" viewBox="0 0 18 12"><rect width="18" height="12" fill="#012169"/><path d="M0,0 L18,12 M18,0 L0,12" stroke="#fff" stroke-width="2.2"/><path d="M0,0 L18,12 M18,0 L0,12" stroke="#C8102E" stroke-width="1"/><path d="M9,0 V12 M0,6 H18" stroke="#fff" stroke-width="3.2"/><path d="M9,0 V12 M0,6 H18" stroke="#C8102E" stroke-width="1.8"/></svg><span>EN</span>';
      }
    }
        /* YANDEX_LOADER_I18N_V208 */
    var lTxt = document.getElementById('loaderText');
    if (lTxt) {
      var pm = String(lTxt.textContent || '').match(/(\d+%)/);
      lTxt.textContent = this.t('loading') + (pm ? pm[1] : '0%');
    }
    var brakeLbl = document.querySelector('#btnBrake .btn-label-stroke');
    if (brakeLbl) brakeLbl.textContent = this.t('brake');
    /* A11Y_LANG_V192 */
    var _pBtn = document.getElementById('btnPause');
    if (_pBtn) _pBtn.title = this.current === 'en' ? 'Pause' : 'Пауза';
    var _lBtn = document.getElementById('btnLeft');
    if (_lBtn) _lBtn.setAttribute('aria-label', this.current === 'en' ? 'Left' : 'Влево');
    var _rBtn = document.getElementById('btnRight');
    if (_rBtn) _rBtn.setAttribute('aria-label', this.current === 'en' ? 'Right' : 'Вправо');
    if (window.CONTROLS && window.CONTROLS.updateStaticLabels) {
      window.CONTROLS.updateStaticLabels();
    }
  }
};
