(function () {
  // === ЗАПЕЧЁННЫЕ ПРОЦЕДУРНЫЕ ТЕКСТУРЫ (СОЗДАЮТСЯ 1 РАЗ — 60 FPS) ===
  var puddleTex = [];
  var iceTex = [];
  var sandTex = [];
  var tumbleTex = [];
  var initialized = false;

  // Плавный скруглённый контур без острых углов (квадратичные кривые Безье)
  function makeSmoothBlobPath(ctx, cx, cy, rx, ry, seed, wobble) {
    var pts = 12;
    var wAmt = (typeof wobble === 'number') ? wobble : 0.14;
    var verts = [];
    for (var i = 0; i < pts; i++) {
      var a = (i / pts) * Math.PI * 2;
      var n = 0.88 + wAmt * Math.sin(a * 2 + seed) + (wAmt * 0.65) * Math.cos(a * 3 - seed * 1.4);
      verts.push({
        x: cx + Math.cos(a) * rx * n,
        y: cy + Math.sin(a) * ry * n
      });
    }
    ctx.beginPath();
    var last = verts[pts - 1];
    var first = verts[0];
    ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
    for (var j = 0; j < pts; j++) {
      var cur = verts[j];
      var nxt = verts[(j + 1) % pts];
      ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + nxt.x) * 0.5, (cur.y + nxt.y) * 0.5);
    }
    ctx.closePath();
  }

  function bakeTextures() {
    if (initialized) return;
    initialized = true;

    // 1. Лужи на асфальте: плавные полукруглые края + мягкое отражение (4 варианта)
    for (var p = 0; p < 4; p++) {
      var pc = document.createElement('canvas');
      pc.width = 160; pc.height = 160;
      var pctx = pc.getContext('2d');
      var seed = 1.1 + p * 1.9;
      var rx = (p % 2 === 0) ? 58 : 50;
      var ry = (p % 2 === 0) ? 44 : 48;

      // Мокрый тёмный ореол вокруг лужи
      makeSmoothBlobPath(pctx, 80, 80, rx + 8, ry + 7, seed, 0.10);
      pctx.fillStyle = 'rgba(8, 12, 18, 0.36)';
      pctx.fill();

      // Основное зеркало лужи
      pctx.save();
      makeSmoothBlobPath(pctx, 80, 80, rx, ry, seed, 0.10);
      pctx.clip();
      var pGrad = pctx.createRadialGradient(72, 70, 6, 80, 80, Math.max(rx, ry) + 6);
      pGrad.addColorStop(0, 'rgba(34, 66, 98, 0.80)');
      pGrad.addColorStop(0.65, 'rgba(20, 38, 60, 0.82)');
      pGrad.addColorStop(1, 'rgba(14, 26, 42, 0.55)');
      pctx.fillStyle = pGrad;
      pctx.fillRect(0, 0, 160, 160);

      // Мягкие блики отражения ночного города
      pctx.fillStyle = 'rgba(115, 220, 255, 0.24)';
      pctx.beginPath();
      pctx.ellipse(66, 62, 26, 8, -0.35, 0, Math.PI * 2);
      pctx.fill();

      pctx.fillStyle = 'rgba(255, 210, 120, 0.16)';
      pctx.beginPath();
      pctx.ellipse(94, 92, 20, 6, -0.35, 0, Math.PI * 2);
      pctx.fill();

      // Мягкий блик по краю воды
      pctx.strokeStyle = 'rgba(185, 235, 255, 0.30)';
      pctx.lineWidth = 2.0;
      makeSmoothBlobPath(pctx, 80, 80, rx - 2, ry - 2, seed, 0.10);
      pctx.stroke();
      pctx.restore();

      puddleTex.push(pc);
    }

    // 2. Гололёд на трассе (3 варианта: скруглённый глянцевый лёд + трещины)
    for (var ic = 0; ic < 3; ic++) {
      var icc = document.createElement('canvas');
      icc.width = 152; icc.height = 152;
      var ictx = icc.getContext('2d');
      var iseed = 4.1 + ic * 2.1;

      ictx.save();
      makeSmoothBlobPath(ictx, 76, 76, 56, 42, iseed, 0.12);
      ictx.clip();
      var iGrad = ictx.createLinearGradient(20, 25, 130, 125);
      iGrad.addColorStop(0, 'rgba(190, 238, 255, 0.56)');
      iGrad.addColorStop(0.5, 'rgba(125, 205, 245, 0.44)');
      iGrad.addColorStop(1, 'rgba(225, 248, 255, 0.58)');
      ictx.fillStyle = iGrad;
      ictx.fillRect(0, 0, 152, 152);

      ictx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ictx.beginPath();
      ictx.moveTo(28, 62); ictx.lineTo(98, 28); ictx.lineTo(112, 40); ictx.lineTo(42, 76);
      ictx.closePath();
      ictx.fill();

      ictx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ictx.lineWidth = 1.6;
      ictx.beginPath();
      ictx.moveTo(48, 56); ictx.lineTo(72, 70); ictx.lineTo(96, 62);
      ictx.moveTo(72, 70); ictx.lineTo(66, 94);
      ictx.stroke();
      ictx.restore();

      makeSmoothBlobPath(ictx, 76, 76, 56, 42, iseed, 0.12);
      ictx.strokeStyle = 'rgba(215, 245, 255, 0.48)';
      ictx.lineWidth = 2.2;
      ictx.stroke();

      iceTex.push(icc);
    }

    // 3. Песчаные наносы в пустыне: мягкая прозрачность и рваный живой ритм полос (3 варианта)
    for (var s = 0; s < 3; s++) {
      var sc = document.createElement('canvas');
      sc.width = 200; sc.height = 200;
      var sctx = sc.getContext('2d');
      var sseed = 7.2 + s * 2.3;

      sctx.save();
      makeSmoothBlobPath(sctx, 100, 100, 82, 64, sseed, 0.13);
      sctx.clip();

      // Более воздушный полупрозрачный песок с плавным исчезновением к краям
      var sGrad = sctx.createRadialGradient(100, 100, 12, 100, 100, 86);
      sGrad.addColorStop(0.0, 'rgba(218, 174, 104, 0.50)');
      sGrad.addColorStop(0.45, 'rgba(206, 160, 90, 0.34)');
      sGrad.addColorStop(0.78, 'rgba(194, 146, 76, 0.12)');
      sGrad.addColorStop(1.0, 'rgba(194, 146, 76, 0.0)');
      sctx.fillStyle = sGrad;
      sctx.fillRect(0, 0, 200, 200);

      // Неравномерные песчаные волны разной длины, толщины, наклона и интервала
      var ripplePresets = [
        [
          { y: -30, x1: 58, x2: 126, bend: -7, lw: 2.2, a: 0.24 },
          { y: -11, x1: 38, x2: 152, bend: 6,  lw: 3.1, a: 0.28 },
          { y: 12,  x1: 62, x2: 144, bend: -5, lw: 1.9, a: 0.20 },
          { y: 31,  x1: 48, x2: 118, bend: 4,  lw: 2.5, a: 0.22 }
        ],
        [
          { y: -26, x1: 44, x2: 112, bend: 5,  lw: 2.0, a: 0.22 },
          { y: -4,  x1: 66, x2: 160, bend: -8, lw: 3.4, a: 0.26 },
          { y: 18,  x1: 40, x2: 128, bend: 7,  lw: 2.2, a: 0.24 },
          { y: 36,  x1: 74, x2: 146, bend: -4, lw: 1.7, a: 0.18 }
        ],
        [
          { y: -34, x1: 68, x2: 148, bend: -6, lw: 1.8, a: 0.20 },
          { y: -16, x1: 42, x2: 118, bend: 4,  lw: 2.8, a: 0.25 },
          { y: 4,   x1: 54, x2: 158, bend: -7, lw: 3.0, a: 0.27 },
          { y: 24,  x1: 46, x2: 108, bend: 5,  lw: 2.1, a: 0.21 }
        ]
      ];
      var lines = ripplePresets[s % ripplePresets.length];
      for (var li = 0; li < lines.length; li++) {
        var ln = lines[li];
        sctx.strokeStyle = 'rgba(248, 224, 172, ' + ln.a + ')';
        sctx.lineWidth = ln.lw;
        sctx.lineCap = 'round';
        sctx.beginPath();
        sctx.moveTo(ln.x1, 100 + ln.y);
        sctx.quadraticCurveTo((ln.x1 + ln.x2) * 0.5, 100 + ln.y + ln.bend, ln.x2, 100 + ln.y + (li % 2 === 0 ? 3 : -3));
        sctx.stroke();
      }
      sctx.restore();
      sandTex.push(sc);
    }

    // 4. Рисованные катышки перекати-поле для пустыни (2 варианта)
    for (var t = 0; t < 2; t++) {
      var tc = document.createElement('canvas');
      tc.width = 72; tc.height = 72;
      var tctx = tc.getContext('2d');
      var cx = 36, cy = 36;

      tctx.fillStyle = t === 0 ? 'rgba(150, 108, 56, 0.45)' : 'rgba(136, 98, 50, 0.45)';
      tctx.beginPath();
      tctx.arc(cx, cy, 22, 0, Math.PI * 2);
      tctx.fill();

      var cols = ['#5d3e1e', '#8c6230', '#b88a4a', '#3d2712'];
      for (var b = 0; b < 18; b++) {
        var a1 = (b / 18) * Math.PI * 2 + t * 0.5;
        var a2 = a1 + 1.4 + (b % 3) * 0.45;
        var r1 = 8 + (b * 7) % 16;
        var r2 = 14 + (b * 11) % 14;
        tctx.strokeStyle = cols[b % cols.length];
        tctx.lineWidth = (b % 3 === 0) ? 2.4 : 1.6;
        tctx.beginPath();
        tctx.moveTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
        tctx.quadraticCurveTo(
          cx + Math.cos(a1 + 0.7) * (r2 + 5),
          cy + Math.sin(a1 + 0.7) * (r2 + 5),
          cx + Math.cos(a2) * r2,
          cy + Math.sin(a2) * r2
        );
        tctx.stroke();
      }
      tumbleTex.push(tc);
    }
  }

  // === ПУЛЫ ЧАСТИЦ ПОГОДЫ (0 АЛЛОКАЦИЙ В КАДРЕ) ===
  var mode = 'none'; // 'desert' | 'rain' | 'snow' | 'none'
  var rainDrops = [];
  var rainRipples = [];
  var snowFlakes = [];
  var tumbleweeds = [];

  function initForTrack(track, viewW, viewH) {
    bakeTextures();
    rainDrops = [];
    rainRipples = [];
    snowFlakes = [];
    tumbleweeds = [];
    mode = 'none';
    if (!track || !track.biome) return;

    var w = viewW || 500;
    var h = viewH || 800;
    var bid = track.biome.id;
    if (bid === 'desert') {
      mode = 'desert';
      for (var i = 0; i < 6; i++) {
        tumbleweeds.push({
          x: 0, y: 0,
          vx: 85 + Math.random() * 65,
          vy: 25 + Math.random() * 40,
          rot: Math.random() * Math.PI * 2,
          vRot: 3.5 + Math.random() * 3.5,
          bouncePhase: Math.random() * Math.PI * 2,
          size: 36 + Math.random() * 24,
          variant: i % 2,
          active: false
        });
      }
    } else if (track.hasRain) {
      mode = 'rain';
      // Короткие капли с лёгким перспективным падением (вид сверху)
      for (var r = 0; r < 46; r++) {
        rainDrops.push({
          x: Math.random() * w,
          y: Math.random() * h,
          life: Math.random() * 0.45,
          maxLife: 0.25 + Math.random() * 0.25,
          len: 7 + Math.random() * 7
        });
      }
      // Круги-брызги на асфальте от капель дождя (вид сверху)
      for (var rp = 0; rp < 18; rp++) {
        rainRipples.push({
          x: Math.random() * w,
          y: Math.random() * h,
          age: Math.random() * 0.55,
          maxAge: 0.40 + Math.random() * 0.25,
          maxR: 6 + Math.random() * 8
        });
      }
    } else if (track.hasSnow) {
      mode = 'snow';
      for (var s = 0; s < 52; s++) {
        snowFlakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.6 + Math.random() * 3.4,
          spdY: 55 + Math.random() * 75,
          sway: Math.random() * Math.PI * 2,
          swaySpd: 1.5 + Math.random() * 2.2
        });
      }
    }
  }

  function update(dt, cam, viewW, viewH) {
    if (mode === 'rain') {
      var cx = viewW * 0.5;
      var cy = viewH * 0.5;
      for (var r = 0; r < rainDrops.length; r++) {
        var d = rainDrops[r];
        d.life += dt;
        // Капля стремительно летит к центру/вниз (эффект падения сверху вглубь кадра)
        var dx = (cx - d.x) * 0.45;
        var dy = (cy - d.y) * 0.45 + 260;
        d.x += dx * dt;
        d.y += dy * dt;
        if (d.life >= d.maxLife || d.y > viewH + 15) {
          d.x = Math.random() * viewW;
          d.y = Math.random() * viewH;
          d.life = 0;
          d.maxLife = 0.22 + Math.random() * 0.22;
        }
      }
      for (var rp = 0; rp < rainRipples.length; rp++) {
        var p = rainRipples[rp];
        p.age += dt;
        p.y += 140 * dt; // лёгкое смещение с движением камеры
        if (p.age >= p.maxAge || p.y > viewH + 15) {
          p.x = Math.random() * viewW;
          p.y = Math.random() * viewH;
          p.age = 0;
          p.maxAge = 0.38 + Math.random() * 0.24;
          p.maxR = 6 + Math.random() * 8;
        }
      }
    } else if (mode === 'snow') {
      for (var s = 0; s < snowFlakes.length; s++) {
        var f = snowFlakes[s];
        f.sway += f.swaySpd * dt;
        f.x += Math.sin(f.sway) * 28 * dt - 12 * dt;
        f.y += f.spdY * dt;
        if (f.y > viewH + 10) {
          f.y = -10;
          f.x = Math.random() * viewW;
        }
        if (f.x < -10) f.x = viewW + 10;
        else if (f.x > viewW + 10) f.x = -10;
      }
    } else if (mode === 'desert' && cam) {
      var spanX = (viewW / (cam.zoom || 0.85)) * 0.72 + 120;
      var spanY = (viewH / (cam.zoom || 0.85)) * 0.85 + 140;
      for (var i = 0; i < tumbleweeds.length; i++) {
        var tw = tumbleweeds[i];
        if (!tw.active || tw.x > cam.x + spanX || tw.y > cam.y + spanY || tw.y < cam.y - spanY * 1.35) {
          tw.active = true;
          tw.x = cam.x - spanX * (0.85 + Math.random() * 0.4);
          tw.y = cam.y - spanY * (0.2 + Math.random() * 0.9);
        }
        tw.x += tw.vx * dt;
        tw.y += tw.vy * dt;
        tw.rot += tw.vRot * dt;
        tw.bouncePhase += dt * 7.5;
      }
    }
  }

  function drawSurfacePatches(ctx, track, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    if (!track || !track.surfacePatches || !track.surfacePatches.length) return;
    bakeTextures();
    var list = track.surfacePatches;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p.x < viewMinX - 180 || p.x > viewMaxX + 180 || p.y < viewMinY - 180 || p.y > viewMaxY + 180) continue;
      var arr = p.kind === 'puddle' ? puddleTex : (p.kind === 'ice' ? iceTex : sandTex);
      var tex = arr[p.variant % arr.length];
      if (!tex) continue;
      var sz = p.r * (p.kind === 'sand' ? 2.7 : 2.55);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.drawImage(tex, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
  }

  function drawWorldEffects(ctx, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    if (mode !== 'desert' || !tumbleweeds.length) return;
    bakeTextures();
    for (var i = 0; i < tumbleweeds.length; i++) {
      var tw = tumbleweeds[i];
      if (!tw.active) continue;
      if (tw.x < viewMinX - 80 || tw.x > viewMaxX + 80 || tw.y < viewMinY - 80 || tw.y > viewMaxY + 80) continue;
      var hop = Math.abs(Math.sin(tw.bouncePhase)) * 10;
      var tex = tumbleTex[tw.variant % tumbleTex.length];
      if (!tex) continue;

      ctx.fillStyle = 'rgba(40, 26, 10, 0.24)';
      ctx.beginPath();
      ctx.ellipse(tw.x + 4, tw.y + tw.size * 0.34, tw.size * 0.36, tw.size * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(tw.x, tw.y - hop);
      ctx.rotate(tw.rot);
      ctx.drawImage(tex, -tw.size / 2, -tw.size / 2, tw.size, tw.size);
      ctx.restore();
    }
  }

  function drawScreenEffects(ctx, viewW, viewH) {
    if (mode === 'rain') {
      var cx = viewW * 0.5;
      var cy = viewH * 0.5;
      ctx.save();
      // 1. Короткие капли, летящие сверху вниз в перспективу
      ctx.strokeStyle = 'rgba(185, 225, 255, 0.30)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (var r = 0; r < rainDrops.length; r++) {
        var d = rainDrops[r];
        var nx = (cx - d.x) * 0.025;
        var ny = (cy - d.y) * 0.025 + d.len;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + nx, d.y + ny);
      }
      ctx.stroke();

      // 2. Расходящиеся круги-брызги на земле (вид сверху)
      ctx.lineWidth = 1.1;
      for (var rp = 0; rp < rainRipples.length; rp++) {
        var p = rainRipples[rp];
        var t = p.age / p.maxAge;
        var rad = 1.5 + t * p.maxR;
        ctx.strokeStyle = 'rgba(195, 235, 255, ' + ((1 - t) * 0.34).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (mode === 'snow' && snowFlakes.length) {
      ctx.save();
      ctx.fillStyle = 'rgba(245, 252, 255, 0.78)';
      ctx.beginPath();
      for (var s = 0; s < snowFlakes.length; s++) {
        var f = snowFlakes[s];
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    }
  }

  window.WEATHER = {
    initForTrack: initForTrack,
    update: update,
    drawSurfacePatches: drawSurfacePatches,
    drawWorldEffects: drawWorldEffects,
    drawScreenEffects: drawScreenEffects
  };
})();
