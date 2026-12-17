/* V178_ROAD_SFX */
/* AUDIO_ENGINES_IMPACTS_EXPLOSIONS_V143 */
(function () {
  var STORAGE_SFX_KEY = 'spark_racer_sfx_v1';

  try {
    var savedS = localStorage.getItem(STORAGE_SFX_KEY);
    if (savedS === '0' && window.SDK) window.SDK.soundEnabled = false;
    else if (savedS === '1' && window.SDK) window.SDK.soundEnabled = true;
  } catch (e) {}

  // Профили двигателей оставлены без изменений (мягкий бас, без ВЧ)
  var ENGINE_PROFILES = {
    hatch:   { base: 64, span: 78, type: 'triangle', subRatio: 0.5, cutoff: 340, chopRate: 0,   chopDepth: 0,    gain: 0.0671 },
    street:  { base: 68, span: 88, type: 'triangle', subRatio: 0.5, cutoff: 380, chopRate: 0,   chopDepth: 0,    gain: 0.0671 },
    pickup:  { base: 46, span: 56, type: 'sawtooth', subRatio: 0.5, cutoff: 260, chopRate: 6,   chopDepth: 0.14, gain: 0.0756 },
    muscle:  { base: 50, span: 64, type: 'sawtooth', subRatio: 0.5, cutoff: 290, chopRate: 8,   chopDepth: 0.18, gain: 0.0756 },
    gt:      { base: 60, span: 84, type: 'sawtooth', subRatio: 0.5, cutoff: 360, chopRate: 0,   chopDepth: 0,    gain: 0.0683 },
    suv:     { base: 48, span: 60, type: 'sawtooth', subRatio: 0.5, cutoff: 275, chopRate: 7,   chopDepth: 0.14, gain: 0.0732 },
    armored: { base: 62, span: 92, type: 'triangle', subRatio: 0.5, cutoff: 410, chopRate: 0,   chopDepth: 0,    gain: 0.0659 },
    buggy:   { base: 44, span: 58, type: 'sawtooth', subRatio: 0.5, cutoff: 255, chopRate: 9,   chopDepth: 0.20, gain: 0.0781 },
    monster: { base: 36, span: 44, type: 'sawtooth', subRatio: 0.5, cutoff: 220, chopRate: 9.5, chopDepth: 0.34, gain: 0.0878 }
  };

  var AUDIO = {
    ctx: null,
    masterOut: null,
    noiseBuf: null,
    engOsc: null,
    engSub: null,
    engFilter: null,
    engGain: null,
    chopLfo: null,
    chopGain: null,
    engProfileKey: 'hatch',

    driftSrc: null,
    driftFilter: null,
    driftGain: null,

    brakeSrc: null,
    brakeFilter: null,
    brakeGain: null,

    lastCrashTs: 0,
    lastExplTs: 0,
    lastBoostTs: 0,
    lastOilTs: 0,
    lastWallTs: 0,
    lastVibTs: 0,

    /* AUDIO_AD_SUSPEND_V158 */
    isAllowed: function () {
      if (document.hidden) return false;
      if (window.SDK) {
        if (window.SDK.isPausedBySDK || window.SDK.isAdShowing) return false;
        if (window.SDK.sdkMutedAll || window.SDK.sdkMutedSfx) return false;
        if (window.SDK.soundEnabled === false) return false;
      }
      return true;
    },

    suspendForAd: function () {
      try {
        this.updateEngine(0, false, false);
        this.updateDrift(0, false);
        this.updateBrake(0, false);
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend();
        }
      } catch (e) {}
    },

    resumeFromAd: function () {
      try {
        if (this.isAllowed() && this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      } catch (e) {}
    },

    savePref: function (enabled) {
      try { localStorage.setItem(STORAGE_SFX_KEY, enabled ? '1' : '0'); } catch (e) {}
    },

    vibrate: function (pattern) {
      if (!this.isAllowed()) return;
      var now = performance.now();
      if (now - this.lastVibTs < 70) return;
      this.lastVibTs = now;
      try {
        if (navigator && typeof navigator.vibrate === 'function') {
          navigator.vibrate(pattern);
        }
      } catch (e) {}
    },

    ensureCtx: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { this.ctx = new AC(); } catch (e) { return null; }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (e) {}
      }
      if (this.ctx && !this.masterOut) {
        try {
          // Мягкий компрессор-лимитер: делает удары и взрывы громкими и плотными на телефонах без хрипа
          var comp = this.ctx.createDynamicsCompressor();
          comp.threshold.setValueAtTime(-12, this.ctx.currentTime);
          comp.knee.setValueAtTime(16, this.ctx.currentTime);
          comp.ratio.setValueAtTime(6, this.ctx.currentTime);
          comp.attack.setValueAtTime(0.004, this.ctx.currentTime);
          comp.release.setValueAtTime(0.14, this.ctx.currentTime);
          comp.connect(this.ctx.destination);
          this.masterOut = comp;
        } catch (e) {
          this.masterOut = this.ctx.destination;
        }
      }
      if (this.ctx && !this.noiseBuf) {
        var len = Math.floor(this.ctx.sampleRate * 1.5);
        var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        var data = buf.getChannelData(0);
        var lastOut = 0;
        for (var i = 0; i < len; i++) {
          // Тёплый низкочастотный шум без резкого шипения
          var white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.08 * white) / 1.08;
          data[i] = Math.max(-1, Math.min(1, lastOut * 2.8));
        }
        this.noiseBuf = buf;
      }
      return this.ctx;
    },

    getOut: function () {
      return this.masterOut || (this.ctx ? this.ctx.destination : null);
    },

    unlock: function () {
      this.ensureCtx();
      this.preloadCash();
    },

    ensureEngineNodes: function () {
      var ac = this.ensureCtx();
      if (!ac) return false;
      if (this.engOsc) return true;

      var now = ac.currentTime;
      this.engFilter = ac.createBiquadFilter();
      this.engFilter.type = 'lowpass';
      this.engFilter.frequency.setValueAtTime(300, now);
      this.engFilter.Q.setValueAtTime(1.2, now);

      this.engGain = ac.createGain();
      this.engGain.gain.setValueAtTime(0, now);

      this.engOsc = ac.createOscillator();
      this.engOsc.type = 'triangle';
      this.engOsc.frequency.setValueAtTime(60, now);

      this.engSub = ac.createOscillator();
      this.engSub.type = 'sine';
      this.engSub.frequency.setValueAtTime(30, now);

      var subGain = ac.createGain();
      subGain.gain.setValueAtTime(0.65, now);

      this.chopLfo = ac.createOscillator();
      this.chopLfo.type = 'sine';
      this.chopLfo.frequency.setValueAtTime(9, now);

      this.chopGain = ac.createGain();
      this.chopGain.gain.setValueAtTime(0, now);

      this.engOsc.connect(this.engFilter);
      this.engSub.connect(subGain);
      subGain.connect(this.engFilter);
      this.engFilter.connect(this.engGain);
      this.chopLfo.connect(this.chopGain);
      this.chopGain.connect(this.engGain.gain);
      this.engGain.connect(this.getOut());

      this.engOsc.start(now);
      this.engSub.start(now);
      this.chopLfo.start(now);
      return true;
    },

    updateEngine: function (speedRatio, usingNitro, active, bodyType) {
      if (!active || !this.isAllowed()) {
        if (this.engGain && this.ctx) {
          this.engGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
        }
        if (this.chopGain && this.ctx) {
          this.chopGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
        }
        this.updateDrift(0, false);
        this.updateBrake(0, false);
        return;
      }

      if (!this.ensureEngineNodes()) return;
      var ac = this.ctx;
      var now = ac.currentTime;
      var key = (bodyType && ENGINE_PROFILES[bodyType]) ? bodyType : this.engProfileKey;
      var prof = ENGINE_PROFILES[key] || ENGINE_PROFILES.hatch;

      if (key !== this.engProfileKey) {
        this.engProfileKey = key;
        try { this.engOsc.type = prof.type; } catch (e) {}
      }

      var r = Math.max(0, Math.min(1.35, Number(speedRatio) || 0));
      var nitroMul = usingNitro ? 1.18 : 1.0;
      var freq = (prof.base + r * prof.span) * nitroMul;
      var cutoff = Math.min(480, prof.cutoff + r * 145 + (usingNitro ? 75 : 0));
      var targetGain = prof.gain * (0.45 + Math.min(1, r) * 0.65) * (usingNitro ? 1.15 : 1.0);

      this.engOsc.frequency.setTargetAtTime(freq, now, 0.06);
      this.engSub.frequency.setTargetAtTime(freq * prof.subRatio, now, 0.06);
      this.engFilter.frequency.setTargetAtTime(cutoff, now, 0.07);
      this.engGain.gain.setTargetAtTime(targetGain, now, 0.08);

      if (prof.chopRate > 0) {
        var chopHz = prof.chopRate * (0.8 + r * 0.75);
        this.chopLfo.frequency.setTargetAtTime(chopHz, now, 0.08);
        this.chopGain.gain.setTargetAtTime(targetGain * prof.chopDepth, now, 0.08);
      } else {
        this.chopGain.gain.setTargetAtTime(0, now, 0.08);
      }
    },

    updateDrift: function (intensity, active) {
      if (!active || !intensity || intensity <= 0.02 || !this.isAllowed()) {
        if (this.driftGain && this.ctx) {
          this.driftGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
        }
        return;
      }
      var ac = this.ensureCtx();
      if (!ac || !this.noiseBuf) return;
      if (!this.driftSrc) {
        this.driftSrc = ac.createBufferSource();
        this.driftSrc.buffer = this.noiseBuf;
        this.driftSrc.loop = true;
        this.driftFilter = ac.createBiquadFilter();
        this.driftFilter.type = 'bandpass';
        this.driftFilter.frequency.setValueAtTime(340, ac.currentTime);
        this.driftFilter.Q.setValueAtTime(1.4, ac.currentTime);
        this.driftGain = ac.createGain();
        this.driftGain.gain.setValueAtTime(0, ac.currentTime);
        this.driftSrc.connect(this.driftFilter);
        this.driftFilter.connect(this.driftGain);
        this.driftGain.connect(this.getOut());
        this.driftSrc.start(ac.currentTime);
      }
      var v = Math.max(0, Math.min(1, intensity));
      this.driftFilter.frequency.setTargetAtTime(280 + v * 150, ac.currentTime, 0.06);
      this.driftGain.gain.setTargetAtTime(v * 0.0512, ac.currentTime, 0.06);
    },

    updateBrake: function (intensity, active) {
      if (!active || !intensity || intensity <= 0.02 || !this.isAllowed()) {
        if (this.brakeGain && this.ctx) {
          this.brakeGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
        }
        return;
      }
      var ac = this.ensureCtx();
      if (!ac || !this.noiseBuf) return;
      if (!this.brakeSrc) {
        this.brakeSrc = ac.createBufferSource();
        this.brakeSrc.buffer = this.noiseBuf;
        this.brakeSrc.loop = true;
        this.brakeFilter = ac.createBiquadFilter();
        this.brakeFilter.type = 'lowpass';
        this.brakeFilter.frequency.setValueAtTime(250, ac.currentTime);
        this.brakeFilter.Q.setValueAtTime(1.0, ac.currentTime);
        this.brakeGain = ac.createGain();
        this.brakeGain.gain.setValueAtTime(0, ac.currentTime);
        this.brakeSrc.connect(this.brakeFilter);
        this.brakeFilter.connect(this.brakeGain);
        this.brakeGain.connect(this.getOut());
        this.brakeSrc.start(ac.currentTime);
      }
      var v = Math.max(0, Math.min(1, intensity));
      this.brakeFilter.frequency.setTargetAtTime(190 + v * 130, ac.currentTime, 0.06);
      this.brakeGain.gain.setTargetAtTime(v * 0.0708, ac.currentTime, 0.05);
    },

    // Громкий и плотный звук удара (хорошо читается на динамиках телефонов, без ВЧ-визга)
    playCrash: function (intensity) {
      var lvl = Math.max(0.22, Math.min(1.0, Number(intensity) || 0.65));
      if (lvl >= 0.65) this.vibrate([36, 16, 24]);
      else if (lvl >= 0.35) this.vibrate(24);
      else this.vibrate(14);

      if (!this.isAllowed()) return;
      var nowMs = performance.now();
      if (nowMs - this.lastCrashTs < 55) return;
      this.lastCrashTs = nowMs;

      var ac = this.ensureCtx();
      if (!ac) return;
      var out = this.getOut();
      var now = ac.currentTime;

      // 1. Средне-низкий удар корпуса (220 -> 62 Гц — отлично слышно на телефоне)
      var osc = ac.createOscillator();
      var oGain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195 + lvl * 55, now);
      osc.frequency.exponentialRampToValueAtTime(56, now + 0.16 + lvl * 0.08);
      oGain.gain.setValueAtTime(0.001, now);
      oGain.gain.linearRampToValueAtTime(0.366 * lvl + 0.1708, now + 0.008);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.20 + lvl * 0.09);
      osc.connect(oGain);
      oGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.31);

      // 2. Нижний саб-толчок (для наушников и ПК)
      var sub = ac.createOscillator();
      var sGain = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(105, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.18);
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(0.2684 * lvl + 0.0976, now + 0.01);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      sub.connect(sGain);
      sGain.connect(out);
      sub.start(now);
      sub.stop(now + 0.23);

      // 3. Тёплый металлический хруст кузова (строго <= 760 Гц, без шипения)
      if (this.noiseBuf) {
        var ns = ac.createBufferSource();
        ns.buffer = this.noiseBuf;
        var bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(380 + lvl * 220, now);
        bp.Q.setValueAtTime(0.95, now);
        var lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(760, now);
        var nGain = ac.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.3904 * lvl + 0.1464, now + 0.008);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16 + lvl * 0.10);
        ns.connect(bp);
        bp.connect(lp);
        lp.connect(nGain);
        nGain.connect(out);
        ns.start(now, Math.random() * 0.5, 0.28);
      }
    },

    // Сочный, глубокий и тёплый взрыв бочки (без шипения и ВЧ, отлично слышен на телефоне)
    playBarrelExplosion: function () {
      this.vibrate([42, 18, 32]);
      if (!this.isAllowed()) return;
      var nowMs = performance.now();
      if (nowMs - this.lastExplTs < 70) return;
      this.lastExplTs = nowMs;

      var ac = this.ensureCtx();
      if (!ac) return;
      var out = this.getOut();
      var now = ac.currentTime;

      // 1. Основной «БУМ» (средне-низкий удар, читаемый на динамике телефона)
      var boom = ac.createOscillator();
      var bGain = ac.createGain();
      boom.type = 'triangle';
      boom.frequency.setValueAtTime(210, now);
      boom.frequency.exponentialRampToValueAtTime(42, now + 0.34);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.46, now + 0.012);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      boom.connect(bGain);
      bGain.connect(out);
      boom.start(now);
      boom.stop(now + 0.40);

      // 2. Глубокий тёплый гул взрывной волны (lowpass 540 -> 115 Гц, никакого шипения)
      if (this.noiseBuf) {
        var ns = ac.createBufferSource();
        ns.buffer = this.noiseBuf;
        var lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.setValueAtTime(1.3, now);
        lp.frequency.setValueAtTime(540, now);
        lp.frequency.exponentialRampToValueAtTime(115, now + 0.40);
        var nGain = ac.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.44, now + 0.014);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        ns.connect(lp);
        lp.connect(nGain);
        nGain.connect(out);
        ns.start(now, Math.random() * 0.4, 0.45);
      }

      // 3. Низкий раскат
      var sub = ac.createOscillator();
      var sGain = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(115, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
      sGain.gain.setValueAtTime(0.001, now);
      sGain.gain.linearRampToValueAtTime(0.28, now + 0.02);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      sub.connect(sGain);
      sGain.connect(out);
      sub.start(now);
      sub.stop(now + 0.47);
    },

    // Массивный глубокий взрыв машины (двойной раскат, без шипения и ВЧ)
    playCarExplosion: function (scale) {
      var sc = Math.max(0.6, Math.min(1.0, Number(scale) || 1.0));
      this.vibrate([55, 22, 42, 18, 28]);
      if (!this.isAllowed()) return;

      var ac = this.ensureCtx();
      if (!ac) return;
      var out = this.getOut();
      var now = ac.currentTime;

      // 1. Мощный первичный удар
      var osc1 = ac.createOscillator();
      var g1 = ac.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(185, now);
      osc1.frequency.exponentialRampToValueAtTime(34, now + 0.52);
      g1.gain.setValueAtTime(0.001, now);
      g1.gain.linearRampToValueAtTime(0.50 * sc, now + 0.014);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      osc1.connect(g1);
      g1.connect(out);
      osc1.start(now);
      osc1.stop(now + 0.58);

      // 2. Второй отголосок взрыва через 0.08 сек (создаёт эффект большого взрыва авто)
      var osc2 = ac.createOscillator();
      var g2 = ac.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(140, now + 0.08);
      osc2.frequency.exponentialRampToValueAtTime(38, now + 0.44);
      g2.gain.setValueAtTime(0.001, now + 0.08);
      g2.gain.linearRampToValueAtTime(0.34 * sc, now + 0.11);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc2.connect(g2);
      g2.connect(out);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.50);

      // 3. Глубокий раскатистый грохот (lowpass 460 -> 95 Гц — без резких ВЧ)
      if (this.noiseBuf) {
        var ns = ac.createBufferSource();
        ns.buffer = this.noiseBuf;
        var lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.Q.setValueAtTime(1.2, now);
        lp.frequency.setValueAtTime(460, now);
        lp.frequency.exponentialRampToValueAtTime(95, now + 0.58);
        var nGain = ac.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.48 * sc, now + 0.018);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
        ns.connect(lp);
        lp.connect(nGain);
        nGain.connect(out);
        ns.start(now, Math.random() * 0.35, 0.65);
      }
    },

    // Приятный мягкий и хорошо слышный на телефоне звук падения в пропасть
    playFall: function () {
      this.vibrate([20, 25, 16]);
      if (!this.isAllowed()) return;
      try {
        var ac = this.ensureCtx();
        if (!ac) return;
        var out = this.getOut();
        var now = ac.currentTime;
        var dur = 0.48;

        // 1. Читаемый на телефоне мягкий спад (310 -> 78 Гц, без писка)
        var osc = ac.createOscillator();
        var oGain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(310, now);
        osc.frequency.exponentialRampToValueAtTime(78, now + dur);

        oGain.gain.setValueAtTime(0.001, now);
        oGain.gain.linearRampToValueAtTime(0.24, now + 0.035);
        oGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        osc.connect(oGain);
        oGain.connect(out);
        osc.start(now);
        osc.stop(now + dur + 0.02);

        // 2. Тёплый поток воздуха вниз (lowpass 620 -> 140 Гц)
        if (this.noiseBuf) {
          var noise = ac.createBufferSource();
          noise.buffer = this.noiseBuf;
          var flt = ac.createBiquadFilter();
          flt.type = 'lowpass';
          flt.Q.setValueAtTime(1.1, now);
          flt.frequency.setValueAtTime(620, now);
          flt.frequency.exponentialRampToValueAtTime(140, now + dur);

          var nGain = ac.createGain();
          nGain.gain.setValueAtTime(0.001, now);
          nGain.gain.linearRampToValueAtTime(0.22, now + 0.05);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

          noise.connect(flt);
          flt.connect(nGain);
          nGain.connect(out);
          noise.start(now, Math.random() * 0.4, dur + 0.02);
        }
      } catch (e) {}
    },

    // Приятный низко-средний импульс на ускорителе (boost pad)
    playBoostPad: function () {
      if (!this.isAllowed()) return;
      var nowMs = performance.now();
      if (nowMs - this.lastBoostTs < 360) return;
      this.lastBoostTs = nowMs;
      var ac = this.ensureCtx();
      if (!ac) return;
      var out = this.getOut();
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(410, now + 0.16);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.1952, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.20);
    },

    // Мягкий глухой «шлёп» при заезде в масляное пятно
    playOilSlip: function () {
      if (!this.isAllowed()) return;
      var nowMs = performance.now();
      if (nowMs - this.lastOilTs < 420) return;
      this.lastOilTs = nowMs;
      var ac = this.ensureCtx();
      if (!ac) return;
      var out = this.getOut();
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.16);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.1952, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.20);
    },

    // Глухой «тук» при сильном касании отбойника трассы
    playWallBump: function () {
      this.vibrate(12);
      if (!this.isAllowed()) return;
      var nowMs = performance.now();
      if (nowMs - this.lastWallTs < 240) return;
      this.lastWallTs = nowMs;
      var ac = this.ensureCtx();
      if (!ac) return;
      var out = this.getOut();
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.2684, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.15);
    },

    // Мягкий низко-средний двойной «тук-тук» при нехватке денег (без ВЧ и без писка)
    /* DENIED_LOUD_V190 */
    playDenied: function () {
      this.vibrate(18);
      if (!this.isAllowed()) return;
      var ac = this.ensureCtx();
      if (!ac) return;
      var out = this.getOut();
      var now = ac.currentTime;
      var lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(640, now);
      lp.Q.setValueAtTime(0.95, now);
      lp.connect(out);

      var taps = [
        { t: 0.00,  f1: 205, f2: 158, dur: 0.095, vol: 0.42 },
        { t: 0.10,  f1: 156, f2: 112, dur: 0.125, vol: 0.48 }
      ];
      for (var i = 0; i < taps.length; i++) {
        var tp = taps[i];
        var osc = ac.createOscillator();
        var g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(tp.f1, now + tp.t);
        osc.frequency.exponentialRampToValueAtTime(tp.f2, now + tp.t + tp.dur);
        g.gain.setValueAtTime(0.001, now + tp.t);
        g.gain.linearRampToValueAtTime(tp.vol, now + tp.t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, now + tp.t + tp.dur);
        osc.connect(g);
        g.connect(lp);
        osc.start(now + tp.t);
        osc.stop(now + tp.t + tp.dur + 0.025);
      }
    },



    playClick: function () {
      if (!this.isAllowed()) return;
      var ac = this.ensureCtx();
      if (!ac) return;
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g);
      g.connect(this.getOut());
      osc.start(now);
      osc.stop(now + 0.055);
    },

    /* CASH_MP3_V175 */
    cashUrl: 'assets/audio/cash.wav',
    cashBuf: null,
    cashLoading: false,
    cashHtmlFallback: null,

    preloadCash: function () {
      if (this.cashBuf || this.cashLoading || !this.cashUrl) return;
      if (typeof location !== 'undefined' && location.protocol === 'file:') return;
      var ac = this.ensureCtx();
      if (!ac) return;
      this.cashLoading = true;
      var self = this;
      fetch(this.cashUrl)
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.arrayBuffer();
        })
        .then(function (ab) {
          return new Promise(function (resolve, reject) {
            var p = ac.decodeAudioData(ab, resolve, reject);
            if (p && typeof p.then === 'function') p.then(resolve, reject);
          });
        })
        .then(function (buf) {
          self.cashBuf = buf;
          self.cashLoading = false;
        })
        .catch(function () {
          self.cashLoading = false;
        });
    },

    /* CASH_VOL_V178_QUIET_NON_ROAD */
    lastCashTs: 0,

    playCash: function (vol) {
      if (!this.isAllowed()) return;
      var nowMs = performance.now();
      if (nowMs - this.lastCashTs < 70) return;
      this.lastCashTs = nowMs;

      var v = (typeof vol === 'number' && !isNaN(vol)) ? Math.max(0.04, Math.min(0.45, vol)) : 0.20;
      var ac = this.ensureCtx();

      if (ac && this.cashBuf) {
        try {
          var src = ac.createBufferSource();
          src.buffer = this.cashBuf;
          var g = ac.createGain();
          g.gain.setValueAtTime(v, ac.currentTime);
          src.connect(g);
          g.connect(this.getOut());
          src.start(0);
          return;
        } catch (e) {}
      }

      this.preloadCash();

      if (this.cashUrl) {
        try {
          var a = new Audio(this.cashUrl);
          a.volume = v;
          var pr = a.play();
          if (pr && typeof pr.catch === 'function') pr.catch(function () {});
          return;
        } catch (e) {}
      }

      if (!ac) return;
      var now = ac.currentTime;
      var notes = [520, 680];
      for (var i = 0; i < notes.length; i++) {
        var osc = ac.createOscillator();
        var gn = ac.createGain();
        osc.type = 'sine';
        var t0 = now + i * 0.065;
        osc.frequency.setValueAtTime(notes[i], t0);
        gn.gain.setValueAtTime(Math.min(0.06, v * 0.22), t0);
        gn.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
        osc.connect(gn);
        gn.connect(this.getOut());
        osc.start(t0);
        osc.stop(t0 + 0.17);
      }
    },

    /* PICKUP_LOUD_JUICY_V190 */
    lastPickupTs: 0,

    playPickup: function () {
      if (!this.isAllowed()) return;
      var nowMs = performance.now();
      if (nowMs - this.lastPickupTs < 50) return;
      this.lastPickupTs = nowMs;

      var ac = this.ensureCtx();
      if (!ac) return;
      var out = this.getOut();
      var now = ac.currentTime;

      var lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1180, now);
      lp.Q.setValueAtTime(0.85, now);
      lp.connect(out);

      // 1. Основной сочный тон бонуса (245 -> 390 Гц), уверенно слышен поверх мотора и музыки
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(245, now);
      osc.frequency.exponentialRampToValueAtTime(390, now + 0.12);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.76, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(g);
      g.connect(lp);
      osc.start(now);
      osc.stop(now + 0.21);

      // 2. Тёплая верхняя гармоника-перелив (490 -> 720 Гц, без резкого писка)
      var chime = ac.createOscillator();
      var cg = ac.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(490, now + 0.025);
      chime.frequency.exponentialRampToValueAtTime(720, now + 0.14);
      cg.gain.setValueAtTime(0.001, now + 0.025);
      cg.gain.linearRampToValueAtTime(0.38, now + 0.042);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      chime.connect(cg);
      cg.connect(lp);
      chime.start(now + 0.025);
      chime.stop(now + 0.20);

      // 3. Плотный низкий «пух» (130 -> 74 Гц)
      var thump = ac.createOscillator();
      var tg = ac.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(130, now);
      thump.frequency.exponentialRampToValueAtTime(74, now + 0.095);
      tg.gain.setValueAtTime(0.001, now);
      tg.gain.linearRampToValueAtTime(0.48, now + 0.012);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      thump.connect(tg);
      tg.connect(lp);
      thump.start(now);
      thump.stop(now + 0.14);
    },



    playJump: function () {
      if (!this.isAllowed()) return;
      var ac = this.ensureCtx();
      if (!ac) return;
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.18);
      g.gain.setValueAtTime(0.1464, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      osc.connect(g);
      g.connect(this.getOut());
      osc.start(now);
      osc.stop(now + 0.21);
    },

    playLand: function () {
      this.vibrate(18);
      if (!this.isAllowed()) return;
      var ac = this.ensureCtx();
      if (!ac) return;
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.14);
      g.gain.setValueAtTime(0.2196, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g);
      g.connect(this.getOut());
      osc.start(now);
      osc.stop(now + 0.16);
    },

    playNitroWhoosh: function () {
      this.vibrate(14);
      if (!this.isAllowed()) return;
      var ac = this.ensureCtx();
      if (!ac || !this.noiseBuf) return;
      var now = ac.currentTime;
      var ns = ac.createBufferSource();
      ns.buffer = this.noiseBuf;
      var flt = ac.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(240, now);
      flt.frequency.exponentialRampToValueAtTime(520, now + 0.22);
      flt.Q.setValueAtTime(1.2, now);
      var g = ac.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.1464, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      ns.connect(flt);
      flt.connect(g);
      g.connect(this.getOut());
      ns.start(now, 0, 0.30);
    },

    playBeep: function (isGo) {
      if (!this.isAllowed()) return;
      var ac = this.ensureCtx();
      if (!ac) return;
      var now = ac.currentTime;
      var osc = ac.createOscillator();
      var g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isGo ? 640 : 420, now);
      g.gain.setValueAtTime(0.1342, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.24 : 0.13));
      osc.connect(g);
      g.connect(this.getOut());
      osc.start(now);
      osc.stop(now + (isGo ? 0.25 : 0.14));
    },

    playFinish: function () {
      if (!this.isAllowed()) return;
      var ac = this.ensureCtx();
      if (!ac) return;
      var now = ac.currentTime;
      var notes = [440, 554, 659];
      for (var i = 0; i < notes.length; i++) {
        var osc = ac.createOscillator();
        var g = ac.createGain();
        osc.type = 'triangle';
        var t0 = now + i * 0.09;
        osc.frequency.setValueAtTime(notes[i], t0);
        g.gain.setValueAtTime(0.1342, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
        osc.connect(g);
        g.connect(this.getOut());
        osc.start(t0);
        osc.stop(t0 + 0.28);
      }
    }
  };

  window.AUDIO = AUDIO;
})();
