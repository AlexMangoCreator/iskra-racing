(function () {
  var STORAGE_KEY = 'spark_racer_keybinds_v1';

  var DEFAULTS = {
    left:  ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    brake: ['KeyS', 'ArrowDown'],
    nitro: ['Space', 'ShiftLeft', 'ShiftRight'],
    pause: ['Escape']
  };

  var ACTIONS = [
    { key: 'left',  ru: 'Поворот влево',  en: 'Steer Left' },
    { key: 'right', ru: 'Поворот вправо', en: 'Steer Right' },
    { key: 'brake', ru: 'Тормоз',         en: 'Brake' },
    { key: 'nitro', ru: 'Нитро',          en: 'Nitro' },
    { key: 'pause', ru: 'Пауза',          en: 'Pause' }
  ];

  var binds = cloneDefaults();
  var listeningAction = null;

  function cloneDefaults() {
    return {
      left:  DEFAULTS.left.slice(),
      right: DEFAULTS.right.slice(),
      brake: DEFAULTS.brake.slice(),
      nitro: DEFAULTS.nitro.slice(),
      pause: DEFAULTS.pause.slice()
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      for (var k in DEFAULTS) {
        if (Array.isArray(parsed[k]) && parsed[k].length > 0) {
          binds[k] = parsed[k].slice();
        }
      }
    } catch (e) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(binds));
    } catch (e) {}
  }

  function formatKeyCode(code, isEn) {
    if (!code) return '?';
    if (code === 'ArrowLeft')  return '←';
    if (code === 'ArrowRight') return '→';
    if (code === 'ArrowUp')    return '↑';
    if (code === 'ArrowDown')  return '↓';
    if (code === 'Space')      return isEn ? 'Space' : 'Пробел';
    if (code === 'Escape')     return 'Esc';
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
    if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
    if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
    if (code === 'Enter')      return 'Enter';
    if (code.indexOf('Key') === 0) return code.slice(3);
    if (code.indexOf('Digit') === 0) return code.slice(5);
    return code;
  }

  function formatBindList(arr, isEn) {
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var lbl = formatKeyCode(arr[i], isEn);
      if (out.indexOf(lbl) === -1) out.push(lbl);
    }
    return out.join(' / ');
  }

  function isDown(keysMap, action) {
    var arr = binds[action];
    if (!arr) return false;
    for (var i = 0; i < arr.length; i++) {
      if (keysMap[arr[i]]) return true;
    }
    return false;
  }

  function isPauseKey(code) {
    var arr = binds.pause;
    if (!arr) return code === 'Escape';
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] === code) return true;
    }
    return false;
  }

  function isListening() {
    return listeningAction !== null;
  }

  function cancelListening() {
    listeningAction = null;
  }

  function resetDefaults() {
    listeningAction = null;
    binds = cloneDefaults();
    save();
    renderUI();
  }

  function updateStaticLabels() {
    var isEn = window.LANG && window.LANG.current === 'en';
    var btnOpen = document.getElementById('btnOpenControls');
    if (btnOpen) btnOpen.textContent = isEn ? 'CONTROLS' : 'УПРАВЛЕНИЕ';

    var title = document.getElementById('controlsTitle');
    if (title) title.textContent = isEn ? 'CONTROLS' : 'УПРАВЛЕНИЕ';

    var pcHead = document.getElementById('ctrlPcHead');
    if (pcHead) pcHead.textContent = isEn ? 'PC (click button to change key)' : 'ПК (нажми на кнопку, чтобы изменить)';

    var pcGas = document.getElementById('ctrlPcGasNote');
    if (pcGas) pcGas.textContent = isEn ? 'Gas: automatic (releases when braking)' : 'Газ: автоматический (отпускается при тормозе)';

    var mobHead = document.getElementById('ctrlMobHead');
    if (mobHead) mobHead.textContent = isEn ? 'Touch Controls' : 'Сенсорное управление';

    var mobDesc = document.getElementById('ctrlMobDesc');
    if (mobDesc) {
      mobDesc.innerHTML = isEn
        ? '<span><b>◀ / ▶</b> — Steer</span><span><b>BRAKE</b> — Brake</span><span><b>NITRO</b> — Boost</span><span><b>⏸</b> — Pause</span>'
        : '<span><b>◀ / ▶</b> — Поворот</span><span><b>ТОРМОЗ</b> — Тормоз</span><span><b>NITRO</b> — Ускорение</span><span><b>⏸</b> — Пауза</span>';
    }

    var btnReset = document.getElementById('btnResetControls');
    if (btnReset) btnReset.textContent = isEn ? 'Reset keys to default' : 'Сбросить клавиши';

    var btnBack = document.getElementById('btnControlsBack');
    if (btnBack) btnBack.textContent = isEn ? 'BACK' : 'НАЗАД';
  }

  function renderUI() {
    updateStaticLabels();
    var listEl = document.getElementById('keybindsList');
    if (!listEl) return;

    var isEn = window.LANG && window.LANG.current === 'en';
    listEl.innerHTML = '';

    for (var i = 0; i < ACTIONS.length; i++) {
      (function (act) {
        var row = document.createElement('div');
        row.className = 'keybind-row';

        var lbl = document.createElement('span');
        lbl.className = 'keybind-label';
        lbl.textContent = isEn ? act.en : act.ru;

        var btn = document.createElement('button');
        var isWait = (listeningAction === act.key);
        btn.className = 'btn btn-sm keybind-btn' + (isWait ? ' listening' : '');
        btn.textContent = isWait
          ? (isEn ? 'Press key...' : 'Нажми клавишу...')
          : formatBindList(binds[act.key], isEn);

        btn.addEventListener('click', function () {
          if (window.AUDIO) {
            try { window.AUDIO.unlock(); window.AUDIO.playClick(); } catch (e) {}
          }
          listeningAction = (listeningAction === act.key) ? null : act.key;
          renderUI();
        });

        row.appendChild(lbl);
        row.appendChild(btn);
        listEl.appendChild(row);
      })(ACTIONS[i]);
    }
  }

  window.addEventListener('keydown', function (e) {
    if (!listeningAction) return;
    e.preventDefault();
    e.stopPropagation();

    var code = e.code;
    if (!code || code === 'Unidentified') return;

    // Убираем эту клавишу у других действий, чтобы не было конфликтов
    for (var k in binds) {
      if (k !== listeningAction && Array.isArray(binds[k])) {
        var filtered = binds[k].filter(function (c) { return c !== code; });
        if (filtered.length > 0) binds[k] = filtered;
      }
    }

    binds[listeningAction] = [code];
    listeningAction = null;
    save();
    renderUI();
  }, true);

  window.addEventListener('DOMContentLoaded', function () {
    var btnReset = document.getElementById('btnResetControls');
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        if (window.AUDIO) {
          try { window.AUDIO.unlock(); window.AUDIO.playClick(); } catch (e) {}
        }
        resetDefaults();
      });
    }
    updateStaticLabels();
  });

  load();

  window.CONTROLS = {
    isDown: isDown,
    isPauseKey: isPauseKey,
    isListening: isListening,
    cancelListening: cancelListening,
    resetDefaults: resetDefaults,
    renderUI: renderUI,
    updateStaticLabels: updateStaticLabels
  };
})();
