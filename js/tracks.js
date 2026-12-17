(function () {
  var BIOMES = [
    {
      id: 'forest',
      nameRu: 'Лес',
      nameEn: 'Forest',
      driftGrip: 0.90,
      diffMult: 0.88,
      isNight: false,
      theme: { bg: '#1e4222', border: '#7b242c', road: '#3b4048', line: '#dfe6e9', obs: '#e67e22', decor1: '#145a32', decor2: '#27ae60' }
    },
    {
      id: 'desert',
      nameRu: 'Пустыня',
      nameEn: 'Desert',
      driftGrip: 0.88,
      diffMult: 0.94,
      isNight: false,
      theme: { bg: '#c49a5a', border: '#d35400', road: '#5c4d3c', line: '#f5e6ca', obs: '#7f8c8d', decor1: '#2d6a4f', decor2: '#a67c52' }
    },
    {
      id: 'winter',
      nameRu: 'Зима',
      nameEn: 'Winter',
      driftGrip: 0.80,
      diffMult: 0.98,
      isNight: false,
      theme: { bg: '#d6eaf8', border: '#2980b9', road: '#4a5568', line: '#ffffff', obs: '#c0392b', decor1: '#1b4f72', decor2: '#ebf5fb' }
    },
    {
      id: 'city',
      nameRu: 'Город',
      nameEn: 'City',
      driftGrip: 0.91,
      diffMult: 1.03,
      isNight: true,
      theme: { bg: '#121620', border: '#00d2d3', road: '#222834', line: '#feca57', obs: '#ff6b6b', decor1: '#2c3e50', decor2: '#f1c40f' }
    },
    {
      id: 'volcano',
      nameRu: 'Вулкан',
      nameEn: 'Volcano',
      driftGrip: 0.87,
      diffMult: 1.08,
      isNight: true,
      theme: { bg: '#2b1414', border: '#ff4757', road: '#332929', line: '#ffa502', obs: '#ff6348', decor1: '#ff4757', decor2: '#574b4b' }
    }
  ];

  var TRACK_LIST = [];
  var repReqs = [
    0, 35, 75, 120,
    170, 230, 295, 365,
    440, 520, 610, 700,
    800, 910, 1020, 1140,
    1270, 1410, 1560, 1720
  ];

  for (var b = 0; b < BIOMES.length; b++) {
    var biome = BIOMES[b];
    for (var stage = 0; stage < 4; stage++) {
      var idx = b * 4 + stage;
      TRACK_LIST.push({
        index: idx,
        biomeIndex: b,
        biome: biome,
        stageNum: stage + 1,
        nameRu: biome.nameRu + ' — Трасса ' + (stage + 1),
        nameEn: biome.nameEn + ' — Track ' + (stage + 1),
        reqRep: repReqs[idx],
        roadWidth: Math.max(285, 355 - b * 10 - stage * 4),
        lengthSegments: 10 + b * 2 + stage,
        distKm: (1.5 + b * 0.55 + stage * 0.15).toFixed(1),
        /* YANDEX_ECON_V208 */ rewardMult: Number((1 + b * 0.70 + b * b * 0.22 + stage * 0.15).toFixed(2)),
        curviness: 260 + b * 55 + stage * 45,
        obsStep: Math.max(15, 28 - b * 2 - stage),
        seed: (idx + 1) * 137
      });
    }
  }

  function seededRand(seed) {
    var x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  }

  window.TRACKS = {
    biomes: BIOMES,
    list: TRACK_LIST,

    buildCircuitTrack: function (seedNum, isDaily) {
      var seed = Number(seedNum) || 20260101;
      function crand(k) {
        var v = Math.sin(seed * 0.0173 + k * 78.233) * 43758.5453;
        return v - Math.floor(v);
      }

      // /* SMOOTH_CORNERS_V131 */ Математически гладкая замкнутая кривая без резких внутренних углов
      var N = 220;
      var baseR = 1420 + crand(1) * 180;
      var s2 = crand(10) > 0.5 ? 1 : -1;
      var s3 = crand(11) > 0.5 ? 1 : -1;
      var s4 = crand(12) > 0.5 ? 1 : -1;
      var a2 = s2 * (230 + crand(2) * 170);
      var p2 = crand(3) * Math.PI * 2;
      var a3 = s3 * (140 + crand(4) * 110);
      var p3 = crand(5) * Math.PI * 2;
      var a4 = s4 * (55 + crand(6) * 55);
      var p4 = crand(7) * Math.PI * 2;
      var stretchX = 1.14 + (crand(8) - 0.5) * 0.22;
      var stretchY = 0.90 + (crand(9) - 0.5) * 0.18;

      var pts = [];
      for (var i = 0; i < N; i++) {
        var th = (i / N) * Math.PI * 2;
        var rad = baseR
          + a2 * Math.cos(2 * th + p2)
          + a3 * Math.cos(3 * th + p3)
          + a4 * Math.cos(4 * th + p4);
        if (rad < 760) rad = 760;
        pts.push({
          x: Math.cos(th) * rad * stretchX,
          y: Math.sin(th) * rad * stretchY,
          dist: 0
        });
      }

      // Жёсткий контроль минимального радиуса поворота (>= 380px), чтобы внутренний край дороги никогда не складывался в острый угол
      var minTurnR = 380;
      for (var rp = 0; rp < 45; rp++) {
        var relaxed = [];
        var movedAny = false;
        for (var j = 0; j < N; j++) {
          var pPrev = pts[(j - 1 + N) % N];
          var pCur = pts[j];
          var pNxt = pts[(j + 1) % N];
          var v1x = pCur.x - pPrev.x;
          var v1y = pCur.y - pPrev.y;
          var v2x = pNxt.x - pCur.x;
          var v2y = pNxt.y - pCur.y;
          var l1 = Math.hypot(v1x, v1y);
          var l2 = Math.hypot(v2x, v2y);
          var segLen = (l1 + l2) * 0.5;
          var cross = v1x * v2y - v1y * v2x;
          var dot = v1x * v2x + v1y * v2y;
          var dAng = Math.abs(Math.atan2(cross, dot));
          var maxAng = segLen / minTurnR;
          if (dAng > maxAng && dAng > 0.001) {
            var blend = Math.min(0.45, ((dAng - maxAng) / dAng) * 0.55);
            var midX = (pPrev.x + pNxt.x) * 0.5;
            var midY = (pPrev.y + pNxt.y) * 0.5;
            relaxed.push({
              x: pCur.x + (midX - pCur.x) * blend,
              y: pCur.y + (midY - pCur.y) * blend,
              dist: 0
            });
            movedAny = true;
          } else {
            relaxed.push({ x: pCur.x, y: pCur.y, dist: 0 });
          }
        }
        pts = relaxed;
        if (!movedAny) break;
      }

      // Финальное мягкое 3-проходное сглаживание
      for (var pass = 0; pass < 3; pass++) {
        var nextPts = [];
        for (var j2 = 0; j2 < N; j2++) {
          var prev = pts[(j2 - 1 + N) % N];
          var cur = pts[j2];
          var nxt = pts[(j2 + 1) % N];
          nextPts.push({
            x: prev.x * 0.22 + cur.x * 0.56 + nxt.x * 0.22,
            y: prev.y * 0.22 + cur.y * 0.56 + nxt.y * 0.22,
            dist: 0
          });
        }
        pts = nextPts;
      }

      var totalLoopDist = 0;
      for (var k = 1; k < N; k++) {
        totalLoopDist += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
        pts[k].dist = totalLoopDist;
      }
      var closeSegDist = Math.hypot(pts[0].x - pts[N - 1].x, pts[0].y - pts[N - 1].y);
      totalLoopDist += closeSegDist;

      var roadW = 340;
      var circuitBiome = {
        id: 'forest',
        nameRu: 'Кольцо',
        nameEn: 'Circuit',
        driftGrip: 0.90,
        diffMult: 1.0,
        isNight: false,
        theme: {
          bg: '#234a26',
          border: '#c0392b',
          road: '#3b4048',
          line: '#ecf0f1',
          obs: '#e67e22',
          decor1: '#1e6e34',
          decor2: '#2ecc71'
        }
      };

      return {
        index: -1,
        isCircuit: true,
        isDaily: !!isDaily,
        circuitSeed: seed,
        totalLaps: 3,
        loopDist: totalLoopDist,
        stageNum: 1,
        hasRain: false,
        hasSnow: false,
        surfacePatches: [],
        biome: circuitBiome,
        diffLevel: 1,
        repMult: 1,
        distKm: ((totalLoopDist * 3) / 1400).toFixed(1),
        rewardMult: 1,
        roadWidth: roadW,
        halfWidth: roadW / 2,
        theme: circuitBiome.theme,
        points: pts,
        obstacles: [],
        gaps: [],
        hills: [],
        ramps: [],
        boostPads: [],
        hazards: [],
        pickups: [],
        decor: [],
        finishIndex: 0,
        finishDist: totalLoopDist * 3,
        totalDist: totalLoopDist * 3
      };
    },

    buildTrack: function (index, diffLevel) {
      /* ENDLESS_DIFF_V80 */
      var raw = TRACK_LIST[index] || TRACK_LIST[0];
      var diff = (typeof diffLevel === 'number' && diffLevel >= 1)
        ? Math.floor(diffLevel)
        : ((window.SDK && window.SDK.getTrackDiff) ? window.SDK.getTrackDiff(raw.index) : 1);

      var extraSegs = Math.min(18, Math.round((diff - 1) * 2.5));
      var totalLenSegs = raw.lengthSegments + extraSegs;
      var scaledDistKm = (Number(raw.distKm) * (1 + Math.min(1.6, (diff - 1) * 0.22))).toFixed(1);
      var scaledRewardMult = Number((raw.rewardMult * (1 + (diff - 1) * 0.18)).toFixed(2));
      var scaledRepMult = Number((1 + (diff - 1) * 0.15).toFixed(2));
      var scaledObsStep = Math.max(10, raw.obsStep - Math.min(6, diff - 1));

      var pts = [{ x: 0, y: 0 }, { x: 0, y: -620 }];

      var curX = 0;
      var curY = -620;
      for (var i = 2; i <= totalLenSegs; i++) {
        var r = seededRand(raw.seed + i * 31);
        var dir = (i % 2 === 0) ? 1 : -1;
        var shift = dir * (raw.curviness * (0.35 + r * 0.45));
        curX = Math.max(-750, Math.min(750, curX + shift));
        curY -= 860 + Math.floor(seededRand(raw.seed + i * 17) * 220);
        pts.push({ x: curX, y: curY });
      }
      pts.push({ x: curX, y: curY - 750 });

      var smooth = [];
      var steps = 16;
      for (var j = 0; j < pts.length - 1; j++) {
        var p0 = pts[Math.max(0, j - 1)];
        var p1 = pts[j];
        var p2 = pts[j + 1];
        var p3 = pts[Math.min(pts.length - 1, j + 2)];

        for (var s = 0; s < steps; s++) {
          var t = s / steps;
          var t2 = t * t;
          var t3 = t2 * t;
          var x = 0.5 * (
            (2 * p1.x) + (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3
          );
          var y = 0.5 * (
            (2 * p1.y) + (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3
          );
          smooth.push({ x: x, y: y, dist: 0 });
        }
      }
      smooth.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y, dist: 0 });

      var finishIndex = smooth.length - 1;
      var lastPt = smooth[finishIndex];
      var prevPt = smooth[finishIndex - 1];
      var fAng = Math.atan2(lastPt.y - prevPt.y, lastPt.x - prevPt.x);
      for (var rStep = 1; rStep <= 8; rStep++) {
        smooth.push({
          x: lastPt.x + Math.cos(fAng) * (rStep * 50),
          y: lastPt.y + Math.sin(fAng) * (rStep * 50),
          dist: 0
        });
      }

      // /* CAREER_SMOOTH_CORNERS_V131 */ Защита от острых внутренних углов на крутых изгибах Карьеры
      var cMinR = raw.roadWidth * 0.5 + 150;
      for (var crp = 0; crp < 24; crp++) {
        var cMoved = false;
        var cCopy = smooth.map(function (ptItem) { return { x: ptItem.x, y: ptItem.y, dist: 0 }; });
        for (var ci = 4; ci < finishIndex - 4; ci++) {
          var cp0 = smooth[ci - 1];
          var cp1 = smooth[ci];
          var cp2 = smooth[ci + 1];
          var cv1x = cp1.x - cp0.x, cv1y = cp1.y - cp0.y;
          var cv2x = cp2.x - cp1.x, cv2y = cp2.y - cp1.y;
          var cSeg = (Math.hypot(cv1x, cv1y) + Math.hypot(cv2x, cv2y)) * 0.5;
          var cAng = Math.abs(Math.atan2(cv1x * cv2y - cv1y * cv2x, cv1x * cv2x + cv1y * cv2y));
          var cMax = cSeg / cMinR;
          if (cAng > cMax && cAng > 0.001) {
            var cBlend = Math.min(0.42, ((cAng - cMax) / cAng) * 0.5);
            cCopy[ci].x = cp1.x + ((cp0.x + cp2.x) * 0.5 - cp1.x) * cBlend;
            cCopy[ci].y = cp1.y + ((cp0.y + cp2.y) * 0.5 - cp1.y) * cBlend;
            cMoved = true;
          }
        }
        smooth = cCopy;
        if (!cMoved) break;
      }

      var totalDist = 0;
      for (var k = 1; k < smooth.length; k++) {
        totalDist += Math.hypot(smooth[k].x - smooth[k - 1].x, smooth[k].y - smooth[k - 1].y);
        smooth[k].dist = totalDist;
      }
      var finishDist = smooth[finishIndex].dist;

      // Обрывы + трамплины + ускорители (в Вулкане — кипящие лавовые разломы)
      var gaps = [];
      var hills = [];
      var ramps = [];
      var boostPads = [];
      var gapSegments = {};

      var gapStep = 48;
      for (var g = 34; g < finishIndex - 22; g += gapStep) {
        var gapLen = 4;
        var gPt = smooth[g];
        var gNext = smooth[g + 1];
        var gAng = Math.atan2(gNext.y - gPt.y, gNext.x - gPt.x);
        gaps.push({
          startSeg: g,
          endSeg: g + gapLen,
          x: smooth[g + 2].x,
          y: smooth[g + 2].y,
          angle: gAng,
          isLava: raw.biome.id === 'volcano'
        });
        // Широкая чистая зона вокруг обрыва — ни один предмет не появится в яме или на самом краю
        for (var gs = g - 7; gs <= g + gapLen + 6; gs++) gapSegments[gs] = true;

        var rSeg = g - 2;
        var rPt = smooth[rSeg];
        var rNext = smooth[rSeg + 1];
        ramps.push({
          seg: rSeg,
          x: rPt.x,
          y: rPt.y,
          angle: Math.atan2(rNext.y - rPt.y, rNext.x - rPt.x),
          width: raw.roadWidth * 0.56,
          len: 54
        });

        var bpSeg = g - 7;
        if (bpSeg > 8) {
          var bpPt = smooth[bpSeg];
          var bpNext = smooth[bpSeg + 1];
          boostPads.push({
            x: bpPt.x,
            y: bpPt.y,
            angle: Math.atan2(bpNext.y - bpPt.y, bpNext.x - bpPt.x),
            r: 30
          });
        }
      }





      // Препятствия (cone, tire, barrier, barrel)
      var obstacles = [];
      var obsPool = ['cone', 'tire', 'barrier', 'barrel'];

      for (var m = 22; m < finishIndex - 12; m += scaledObsStep) {
        if (gapSegments[m]) continue;
        var pt = smooth[m];
        var next = smooth[m + 1];
        var ang = Math.atan2(next.y - pt.y, next.x - pt.x);
        var nx = -Math.sin(ang);
        var ny = Math.cos(ang);
        var side = (seededRand(raw.seed + m) > 0.5) ? 1 : -1;
        var pickIdx = Math.floor(seededRand(raw.seed + m * 7) * obsPool.length);
        var kind = obsPool[pickIdx];

        if (kind === 'cone') {
          // Ставим 2 или 3 небольших конуса аккуратным рядом — весело разлетаются при таране
          var coneCount = (seededRand(raw.seed + m * 13) > 0.45) ? 3 : 2;
          var cfx = Math.cos(ang), cfy = Math.sin(ang);
          var baseLat = side * (raw.roadWidth * 0.22);
          for (var ci = 0; ci < coneCount; ci++) {
            var cOff = (ci - (coneCount - 1) * 0.5) * 34;
            obstacles.push({
              x: pt.x + nx * (baseLat + cOff * 0.35) + cfx * cOff,
              y: pt.y + ny * (baseLat + cOff * 0.35) + cfy * cOff,
              angle: ang,
              r: 12,
              kind: 'cone',
              vx: 0,
              vy: 0,
              vAngle: 0,
              flying: false,
              life: 1.0,
              destroyed: false
            });
          }
        } else {
          obstacles.push({
            x: pt.x + nx * side * (raw.roadWidth * 0.24),
            y: pt.y + ny * side * (raw.roadWidth * 0.24),
            angle: kind === 'barrier' ? (ang + Math.PI / 2) : (kind === 'barrel' ? (seededRand(raw.seed + m * 11) - 0.5) * 0.32 : ang),
            r: kind === 'barrier' ? 24 : 20,
            kind: kind,
            vx: 0,
            vy: 0,
            vAngle: 0,
            flying: false,
            life: 1.0,
            destroyed: false
          });
        }
      }

      // Зоны окружения: масло (oil) и камни (rocks)
      var hazards = [];
      for (var h = 15; h < finishIndex - 12; h += 28) {
        if (gapSegments[h]) continue;
        var hpt = smooth[h];
        var hnext = smooth[h + 1];
        var hang = Math.atan2(hnext.y - hpt.y, hnext.x - hpt.x);
        var hnx = -Math.sin(hang);
        var hny = Math.cos(hang);
        var hside = (h % 2 === 0) ? 1 : -1;
        var hazKind = (seededRand(raw.seed + h * 19) > 0.5) ? 'oil' : 'rocks';
        hazards.push({
          x: hpt.x + hnx * hside * (raw.roadWidth * 0.22),
          y: hpt.y + hny * hside * (raw.roadWidth * 0.22),
          angle: hazKind === 'oil' ? (seededRand(raw.seed + h * 3) - 0.5) * 0.44 : (seededRand(raw.seed + h * 3) - 0.5) * 0.60,
          r: hazKind === 'rocks' ? 38 : 34,
          kind: hazKind
        });
      }

      // Бонусы на трассе (money, nitro, repair) — строгая защита от слияния с препятствиями и ловушками
      var pickups = [];
      var types = ['money', 'nitro', 'repair'];
      function isPickupSpotFree(px, py) {
        var i, o, h, r, bp, pk;
        for (i = 0; i < obstacles.length; i++) {
          o = obstacles[i];
          if (Math.hypot(px - o.x, py - o.y) < 125) return false;
        }
        for (i = 0; i < hazards.length; i++) {
          h = hazards[i];
          if (Math.hypot(px - h.x, py - h.y) < 120) return false;
        }
        for (i = 0; i < ramps.length; i++) {
          r = ramps[i];
          if (Math.hypot(px - r.x, py - r.y) < 130) return false;
        }
        for (i = 0; i < boostPads.length; i++) {
          bp = boostPads[i];
          if (Math.hypot(px - bp.x, py - bp.y) < 105) return false;
        }
        for (i = 0; i < pickups.length; i++) {
          pk = pickups[i];
          if (Math.hypot(px - pk.x, py - pk.y) < 110) return false;
        }
        return true;
      }

      for (var p = 18; p < finishIndex - 10; p += 20) {
        if (gapSegments[p]) continue;
        var bside = (p % 40 === 18) ? -1 : 1;
        var placedPk = false;
        var segOffsets = [0, 3, -3, 6];
        var laneMults = [bside * 0.22, -bside * 0.22, 0];

        for (var so = 0; so < segOffsets.length && !placedPk; so++) {
          var trySeg = p + segOffsets[so];
          if (trySeg < 12 || trySeg >= finishIndex - 10 || gapSegments[trySeg]) continue;
          var bpt = smooth[trySeg];
          var bnext = smooth[trySeg + 1];
          var bang = Math.atan2(bnext.y - bpt.y, bnext.x - bpt.x);
          var bnx = -Math.sin(bang);
          var bny = Math.cos(bang);

          for (var lm = 0; lm < laneMults.length; lm++) {
            var candX = bpt.x + bnx * (raw.roadWidth * laneMults[lm]);
            var candY = bpt.y + bny * (raw.roadWidth * laneMults[lm]);
            if (isPickupSpotFree(candX, candY)) {
              pickups.push({
                x: candX,
                y: candY,
                r: 22,
                type: types[(p / 20 | 0) % types.length],
                phase: seededRand(raw.seed + p) * Math.PI * 2,
                collected: false
              });
              placedPk = true;
              break;
            }
          }
        }
      }

      // Декор вдоль дороги: /* ENV_DESIGNER_3LAYERS_V78 */ анти-наложение, шахматный ритм, мега-скалы
      var decor = [];
      var bid = raw.biome.id;
      var isCity = (bid === 'city');
      function decHash(n, m) {
        var v = Math.sin(n * 127.1 + m * 311.7 + raw.seed * 74.7) * 43758.5453;
        return v - Math.floor(v);
      }

      // Проверка, что объект не залезает НИ НА ОДИН изгиб дороги и не накладывается на другие объекты
      function isClearOfRoad(x, y, size, layer) {
        var edgeMult = (layer === 0) ? 0.40 : 0.46;
        var minClear = raw.roadWidth * 0.5 + size * edgeMult + 26;
        var minClearSq = minClear * minClear;
        var quickLim = minClear + 220;
        for (var si = 0; si < smooth.length - 1; si++) {
          var a = smooth[si];
          if (Math.abs(x - a.x) > quickLim && Math.abs(y - a.y) > quickLim) continue;
          var b = smooth[si + 1];
          var abx = b.x - a.x;
          var aby = b.y - a.y;
          var lenSq = abx * abx + aby * aby;
          var t = lenSq > 0 ? ((x - a.x) * abx + (y - a.y) * aby) / lenSq : 0;
          if (t < 0) t = 0;
          else if (t > 1) t = 1;
          var px = a.x + abx * t;
          var py = a.y + aby * t;
          var dx = x - px;
          var dy = y - py;
          if (dx * dx + dy * dy < minClearSq) return false;
        }
        return true;
      }

      function canPlace(x, y, size, padMult, layer) {
        if (!isClearOfRoad(x, y, size, layer)) return false;
        var rNew = size * (padMult || 0.44);
        for (var ci = 0; ci < decor.length; ci++) {
          var ex = decor[ci];
          var rEx = ex.size * (ex.padMult || 0.44);
          var minDist = rNew + rEx;
          var dx = x - ex.x;
          var dy = y - ex.y;
          if (dx * dx + dy * dy < minDist * minDist) return false;
        }
        return true;
      }

      if (isCity) {
        var lastCarSide = 0;
        var dc = 4;
        while (dc < smooth.length - 5) {
          var cpt = smooth[dc];
          var cnext = smooth[dc + 1];
          var cang = Math.atan2(cnext.y - cpt.y, cnext.x - cpt.x);
          var cfx = Math.cos(cang), cfy = Math.sin(cang);
          var cnx = -cfy, cny = cfx;

          [-1, 1].forEach(function (side, sIdx) {
            var h1 = decHash(dc, sIdx + 1);
            var h2 = decHash(dc + 5, sIdx + 9);
            var h3 = decHash(dc + 13, sIdx + 3);
            var h4 = decHash(dc + 19, sIdx + 7);

            // Слой 2: Здания (4 варианта) + прикреплённые трубы/провода
            var bSize = 230 + Math.pow(h2, 1.1) * 145;
            var distOut = raw.roadWidth / 2 + bSize * 0.54 + 42 + h1 * 48;
            var alongShift = (h3 - 0.5) * 90;
            var bx = cpt.x + cnx * side * distOut + cfx * alongShift;
            var by = cpt.y + cny * side * distOut + cfy * alongShift;

            var bKey = null;
            var bVar = 0;
            if (h4 < 0.25) { bKey = null; bVar = 0; }
            else if (h4 < 0.50) { bKey = null; bVar = 1; }
            else if (h4 < 0.75) { bKey = 'env_city_building_3'; bVar = 0; }
            else { bKey = 'env_city_building_4'; bVar = 1; }

            var wantsCar = (decHash(dc + 23, sIdx + 14) > 0.85) && (lastCarSide !== side);
            var wantsPipes = !wantsCar && (decHash(dc + 8, sIdx + 2) > 0.35);

            if (canPlace(bx, by, bSize, 0.44)) {
              decor.push({
                x: bx,
                y: by,
                size: bSize,
                angle: cang + Math.PI / 2,
                variant: bVar,
                layer: 2,
                spriteKey: bKey,
                hasPipes: wantsPipes,
                pipeSide: -side,
                pipeSeed: decHash(dc + 17, sIdx + 6),
                padMult: 0.44
              });
            }

            // Заброшенные машины: редко, НЕ напротив друг друга, НЕ на дороге и БЕЗ труб рядом
            if (wantsCar) {
              var isAcid = (decHash(dc + 29, sIdx + 4) > 0.55);
              var carDist = raw.roadWidth / 2 + 128 + h1 * 55;
              var carAlong = (h3 > 0.5 ? 1 : -1) * (bSize * 0.58 + 38);
              var cx = cpt.x + cnx * side * carDist + cfx * carAlong;
              var cy = cpt.y + cny * side * carDist + cfy * carAlong;
              if (canPlace(cx, cy, 125, 0.48)) {
                lastCarSide = side;
                decor.push({
                  x: cx,
                  y: cy,
                  size: isAcid ? 114 : 118,
                  angle: cang + (h2 - 0.5) * 0.6,
                  variant: 1,
                  layer: 1,
                  spriteKey: isAcid ? 'env_city_toxic' : 'env_city_container',
                  padMult: 0.48
                });
              }
            }

            // Металлолом/шины — реже и крупнее, в стороне от дороги
            if (!wantsCar && decHash(dc + 3, sIdx + 11) > 0.72) {
              var scrapDist = raw.roadWidth / 2 + 86 + decHash(dc + 2, sIdx + 4) * 55;
              var sx = cpt.x + cnx * side * scrapDist - cfx * 70;
              var sy = cpt.y + cny * side * scrapDist - cfy * 70;
              if (canPlace(sx, sy, 130, 0.45)) {
                decor.push({
                  x: sx,
                  y: sy,
                  size: 118 + h2 * 38,
                  angle: 0,
                  variant: 1,
                  layer: 1,
                  spriteKey: 'env_city_scrap',
                  padMult: 0.45
                });
              }
            }
          });
          dc += 10 + Math.floor(decHash(dc, 31) * 4);
        }
      } else {
        var slotIdx = 0;
        var d = 3;
        while (d < smooth.length - 5) {
          slotIdx++;
          // Шахматный порядок (лево / право)
          var side = (slotIdx % 2 === 0) ? 1 : -1;

          var dpt = smooth[d];
          var dnext = smooth[d + 1];
          var dang = Math.atan2(dnext.y - dpt.y, dnext.x - dpt.x);
          var fx = Math.cos(dang), fy = Math.sin(dang);
          var dnx = -fy, dny = fx;

          var rDist  = decHash(d, 2);
          var rSize  = decHash(d, 3);
          var rAlong = (decHash(d, 4) - 0.5) * 95;
          var rType  = decHash(d, 5);
          var rNear  = decHash(d, 6);

          // === 1. ЛЕС ===
          if (bid === 'forest') {
            if (rType < 0.54) {
              // Деревья кучками, но с воздухом между ними (не слипаются)
              var fDist = raw.roadWidth / 2 + 125 + rDist * 175;
              var fpx = dpt.x + dnx * side * fDist + fx * rAlong;
              var fpy = dpt.y + dny * side * fDist + fy * rAlong;
              var clusterCnt = (rSize > 0.42) ? (2 + Math.floor(decHash(d, 15) * 2)) : 1;
              for (var cl = 0; cl < clusterCnt; cl++) {
                var cAng = decHash(d + cl * 7, 16) * Math.PI * 2;
                var cRad = (cl === 0) ? 0 : (78 + decHash(d + cl * 5, 17) * 65);
                var tx = fpx + Math.cos(cAng) * cRad;
                var ty = fpy + Math.sin(cAng) * cRad;
                var tSz = 115 + decHash(d + cl * 9, 19) * 85;
                if (canPlace(tx, ty, tSz, 0.36)) {
                  decor.push({
                    x: tx,
                    y: ty,
                    size: tSz,
                    angle: 0,
                    variant: 0,
                    layer: 2,
                    spriteKey: (decHash(d + cl * 3, 18) > 0.45) ? 'tree_forest_2' : null,
                    padMult: 0.36
                  });
                }
              }
            } else {
              // Одиночные крупные и СУПЕР-крупные скалы (rock_forest и env_forest_boulder)
              var isMegaRock = (rSize > 0.48);
              var fRockSz = isMegaRock ? (275 + decHash(d, 20) * 115) : (155 + rSize * 70);
              var fRockDist = raw.roadWidth / 2 + fRockSz * 0.46 + 48 + rDist * 130;
              var rx = dpt.x + dnx * side * fRockDist + fx * rAlong;
              var ry = dpt.y + dny * side * fRockDist + fy * rAlong;
              if (canPlace(rx, ry, fRockSz, 0.48)) {
                decor.push({
                  x: rx,
                  y: ry,
                  size: fRockSz,
                  angle: 0,
                  variant: 1,
                  layer: 2,
                  spriteKey: (rType > 0.76) ? 'env_forest_boulder' : null,
                  padMult: 0.48
                });
              }
            }

            // Обочина леса: брёвна и очень редкие заброшенные авто
            if (rNear > 0.965) {
              var bx = dpt.x + dnx * side * (raw.roadWidth / 2 + 86) - fx * 30;
              var by = dpt.y + dny * side * (raw.roadWidth / 2 + 86) - fy * 30;
              if (canPlace(bx, by, 115, 0.50)) {
                decor.push({
                  x: bx, y: by, size: 108,
                  angle: dang + (decHash(d, 10) - 0.5) * 0.5,
                  variant: 1, layer: 1, spriteKey: 'env_forest_bush', padMult: 0.50
                });
              }
            } else if (rNear > 0.74) {
              var lx = dpt.x + dnx * side * (raw.roadWidth / 2 + 62 + decHash(d, 7) * 40) - fx * 30;
              var ly = dpt.y + dny * side * (raw.roadWidth / 2 + 62 + decHash(d, 7) * 40) - fy * 30;
              if (canPlace(lx, ly, 95, 0.46)) {
                decor.push({
                  x: lx, y: ly, size: 88 + decHash(d, 8) * 32,
                  angle: 0, variant: 1, layer: 1, spriteKey: 'env_forest_log', padMult: 0.46
                });
              }
            }

          // === 2. ПУСТЫНЯ ===
          } else if (bid === 'desert') {
            if (rType < 0.44) {
              // Пальмы: строго в шахматном порядке, БЕЗ поворота, далеко от скал и друг от друга
              var pSz = 130 + rSize * 85;
              var pDist = raw.roadWidth / 2 + pSz * 0.45 + 42 + rDist * 135;
              var ppx = dpt.x + dnx * side * pDist + fx * rAlong;
              var ppy = dpt.y + dny * side * pDist + fy * rAlong;
              if (canPlace(ppx, ppy, pSz, 0.58)) {
                decor.push({
                  x: ppx, y: ppy, size: pSz,
                  angle: 0, variant: 0, layer: 2, spriteKey: 'env_desert_palm', padMult: 0.58
                });
              }
            } else if (rType < 0.84) {
              // Огромные скалы rock_desert (рваный размер, без мелочи)
              var isMegaDes = (rSize > 0.45);
              var dRockSz = isMegaDes ? (285 + decHash(d, 22) * 140) : (165 + rSize * 75);
              var dRockDist = raw.roadWidth / 2 + dRockSz * 0.46 + 44 + rDist * 130;
              var drx = dpt.x + dnx * side * dRockDist + fx * rAlong;
              var dry = dpt.y + dny * side * dRockDist + fy * rAlong;
              if (canPlace(drx, dry, dRockSz, 0.52)) {
                decor.push({
                  x: drx, y: dry, size: dRockSz,
                  angle: 0, variant: 1, layer: 2, spriteKey: null, padMult: 0.52
                });
              }
            } else {
              // Кактусы
              var cSz = 105 + rSize * 45;
              var cx = dpt.x + dnx * side * (raw.roadWidth / 2 + 95 + rDist * 135) + fx * rAlong;
              var cy = dpt.y + dny * side * (raw.roadWidth / 2 + 95 + rDist * 135) + fy * rAlong;
              if (canPlace(cx, cy, cSz, 0.50)) {
                decor.push({
                  x: cx, y: cy, size: cSz,
                  angle: 0, variant: 0, layer: 2, spriteKey: null, padMult: 0.50
                });
              }
            }

            // Ящики и бочки — редко
            if (rNear > 0.86) {
              var crx = dpt.x + dnx * side * (raw.roadWidth / 2 + 66 + decHash(d, 7) * 35) - fx * 30;
              var cry = dpt.y + dny * side * (raw.roadWidth / 2 + 66 + decHash(d, 7) * 35) - fy * 30;
              if (canPlace(crx, cry, 95, 0.50)) {
                decor.push({
                  x: crx, y: cry, size: 88 + decHash(d, 8) * 26,
                  angle: 0, variant: 1, layer: 1, spriteKey: 'env_desert_crates', padMult: 0.50
                });
              }
            }

            // Скелеты — очень редко
            if (decHash(d, 11) > 0.94) {
              var skx = dpt.x + dnx * (-side) * (raw.roadWidth / 2 + 88 + decHash(d, 12) * 100);
              var sky = dpt.y + dny * (-side) * (raw.roadWidth / 2 + 88 + decHash(d, 12) * 100);
              if (canPlace(skx, sky, 110, 0.52)) {
                decor.push({
                  x: skx, y: sky, size: 96 + decHash(d, 13) * 30,
                  angle: 0, variant: 1, layer: 0, spriteKey: 'env_desert_skeleton', padMult: 0.52
                });
              }
            }

          // === 3. ЗИМА ===
          } else if (bid === 'winter') {
            if (rType < 0.52) {
              var wSz = 122 + rSize * 88;
              var wx = dpt.x + dnx * side * (raw.roadWidth / 2 + 115 + rDist * 165) + fx * rAlong;
              var wy = dpt.y + dny * side * (raw.roadWidth / 2 + 115 + rDist * 165) + fy * rAlong;
              if (canPlace(wx, wy, wSz, 0.44)) {
                decor.push({
                  x: wx, y: wy, size: wSz,
                  angle: 0, variant: 0, layer: 2,
                  spriteKey: (rType < 0.28) ? 'env_winter_pine_big' : null,
                  padMult: 0.44
                });
              }
            } else {
              // Огромные заснеженные скалы (до пол-экрана 440px — едешь среди гор!) + средние
              var isMegaIce = (rSize > 0.45);
              var iceSz = isMegaIce ? (290 + decHash(d, 23) * 150) : (140 + rSize * 70);
              var iceDist = raw.roadWidth / 2 + iceSz * 0.46 + 44 + rDist * 125;
              var ix = dpt.x + dnx * side * iceDist + fx * rAlong;
              var iy = dpt.y + dny * side * iceDist + fy * rAlong;
              if (canPlace(ix, iy, iceSz, 0.48)) {
                decor.push({
                  x: ix, y: iy, size: iceSz,
                  angle: 0, variant: 1, layer: 2, spriteKey: null, padMult: 0.48
                });
              }
            }

            if (rNear > 0.96) {
              var wcx = dpt.x + dnx * side * (raw.roadWidth / 2 + 82) - fx * 25;
              var wcy = dpt.y + dny * side * (raw.roadWidth / 2 + 82) - fy * 25;
              if (canPlace(wcx, wcy, 115, 0.50)) {
                decor.push({
                  x: wcx, y: wcy, size: 108,
                  angle: dang + (decHash(d, 10) - 0.5) * 0.5,
                  variant: 1, layer: 1, spriteKey: 'env_winter_ice', padMult: 0.50
                });
              }
            } else if (rNear > 0.82) {
              var fnSz = 160 + decHash(d, 8) * 55;
              var fnx = dpt.x + dnx * side * (raw.roadWidth / 2 + 78 + decHash(d, 7) * 28) - fx * 25;
              var fny = dpt.y + dny * side * (raw.roadWidth / 2 + 78 + decHash(d, 7) * 28) - fy * 25;
              if (canPlace(fnx, fny, fnSz, 0.46)) {
                decor.push({
                  x: fnx, y: fny, size: fnSz,
                  angle: dang, variant: 1, layer: 1, spriteKey: 'env_winter_fence', padMult: 0.46
                });
              }
            }

          // === 4. ВУЛКАН ===
          } else if (bid === 'volcano') {
            if (rType < 0.58) {
              var isMegaVolc = (rSize > 0.46);
              var vRockSz = isMegaVolc ? (255 + decHash(d, 26) * 135) : (135 + rSize * 65);
              var vDist = raw.roadWidth / 2 + vRockSz * 0.46 + 44 + rDist * 135;
              var vx = dpt.x + dnx * side * vDist + fx * rAlong;
              var vy = dpt.y + dny * side * vDist + fy * rAlong;
              if (canPlace(vx, vy, vRockSz, 0.52)) {
                decor.push({
                  x: vx, y: vy, size: vRockSz,
                  angle: 0, variant: 1, layer: 2,
                  spriteKey: (rType < 0.30) ? 'env_volcano_magma_rock' : null,
                  padMult: 0.52
                });
              }
            } else {
              // Лавовые кратеры — строго без наложения друг на друга (маленький больше не тонет под большим!)
              var isBigCrater = (rSize > 0.52);
              var crSz = isBigCrater ? (210 + decHash(d, 27) * 105) : (120 + rSize * 45);
              var crDist = raw.roadWidth / 2 + crSz * 0.48 + 46 + rDist * 140;
              var crx = dpt.x + dnx * side * crDist + fx * rAlong;
              var cry = dpt.y + dny * side * crDist + fy * rAlong;
              if (canPlace(crx, cry, crSz, 0.56)) {
                decor.push({
                  x: crx, y: cry, size: crSz,
                  angle: 0, variant: 0, layer: 0, spriteKey: 'env_volcano_crater', padMult: 0.56
                });
              }
            }

            if (rNear > 0.94) {
              var rux = dpt.x + dnx * side * (raw.roadWidth / 2 + 82) - fx * 25;
              var ruy = dpt.y + dny * side * (raw.roadWidth / 2 + 82) - fy * 25;
              if (canPlace(rux, ruy, 120, 0.50)) {
                decor.push({
                  x: rux, y: ruy, size: 112 + decHash(d, 8) * 18,
                  angle: dang + (decHash(d, 10) - 0.5) * 0.5,
                  variant: 1, layer: 1, spriteKey: 'env_volcano_ruins', padMult: 0.50
                });
              }
            }
          }

          // Рваный живой шаг по трассе (убирает одинаковый ритм!)
          d += 2 + Math.floor(decHash(d, 37) * 3);
        }
      }




      // Процедурные покрытия дороги (лужи, гололёд, песок) с рваным ритмом и разными размерами
      var surfacePatches = [];
      var hasRain = (raw.biome.id === 'city' && raw.stageNum >= 2);
      var hasSnow = (raw.biome.id === 'winter');
      var patchKind = hasRain ? 'puddle' : (hasSnow ? 'ice' : (raw.biome.id === 'desert' ? 'sand' : null));

      if (patchKind) {
        var sp = 14;
        var spIdx = 0;
        while (sp < finishIndex - 10) {
          spIdx++;
          var rStep = seededRand(raw.seed + sp * 29 + spIdx * 11);
          var rSide = seededRand(raw.seed + sp * 41 + spIdx * 7);
          var rSize = seededRand(raw.seed + sp * 53 + spIdx * 13);
          var rAng  = seededRand(raw.seed + sp * 67 + spIdx * 17);
          if (!gapSegments[sp]) {
            var spt = smooth[sp];
            var snext = smooth[sp + 1];
            var sang = Math.atan2(snext.y - spt.y, snext.x - spt.x);
            var snx = -Math.sin(sang);
            var sny = Math.cos(sang);
            var latOffset = (rSide - 0.5) * (raw.roadWidth * 0.54);
            var baseR = patchKind === 'sand' ? (54 + rSize * 42) : (patchKind === 'puddle' ? (24 + rSize * 40) : (36 + rSize * 28));
            surfacePatches.push({
              x: spt.x + snx * latOffset,
              y: spt.y + sny * latOffset,
              r: baseR,
              angle: sang + (rAng - 0.5) * 1.4,
              kind: patchKind,
              variant: spIdx % 4
            });
          }
          // Неравномерный живой шаг между участками
          sp += 7 + Math.floor(rStep * 13);
        }
      }

      /* CUSTOM_DECOR_OVERRIDE_V79 */
      // Функция сдвигает объект в сторону от ближайшего изгиба дороги, если он краем залезает на асфальт
      function pushOffRoad(it) {
        if (isClearOfRoad(it.x, it.y, it.size, it.layer)) return it;
        var bestSeg = 0;
        var bestD = Infinity;
        for (var si = 0; si < smooth.length - 1; si++) {
          var dNow = Math.hypot(it.x - smooth[si].x, it.y - smooth[si].y);
          if (dNow < bestD) { bestD = dNow; bestSeg = si; }
        }
        var sp0 = smooth[bestSeg];
        var dx = it.x - sp0.x;
        var dy = it.y - sp0.y;
        var len = Math.hypot(dx, dy);
        if (len < 1) {
          var sp1 = smooth[Math.min(smooth.length - 1, bestSeg + 1)];
          var ang = Math.atan2(sp1.y - sp0.y, sp1.x - sp0.x);
          dx = -Math.sin(ang); dy = Math.cos(ang); len = 1;
        }
        var ux = dx / len, uy = dy / len;
        for (var step = 20; step <= 420; step += 20) {
          var nx = it.x + ux * step;
          var ny = it.y + uy * step;
          if (isClearOfRoad(nx, ny, it.size, it.layer)) {
            it.x = Math.round(nx);
            it.y = Math.round(ny);
            return it;
          }
        }
        return null;
      }

      if (window.CUSTOM_DECOR && Array.isArray(window.CUSTOM_DECOR[raw.index])) {
        var baseDecor = [];
        var rawCustom = window.CUSTOM_DECOR[raw.index];
        for (var bi = 0; bi < rawCustom.length; bi++) {
          var it = rawCustom[bi];
          var obj = {
            x: it.x, y: it.y, size: it.size, angle: it.angle || 0,
            variant: it.variant || 0, layer: (typeof it.layer === 'number') ? it.layer : 2,
            spriteKey: it.spriteKey || null,
            hasPipes: !!it.hasPipes, pipeSide: it.pipeSide || 1, pipeSeed: it.pipeSeed || 0.5,
            padMult: 0.44
          };
          var safeObj = pushOffRoad(obj);
          if (safeObj) baseDecor.push(safeObj);
        }

        if (diff <= 1) {
          decor = baseDecor;
        } else {
          // Циклируем ручной декор на удлинённый участок с жёсткой защитой от дороги и наложений
          var origFinishSeg = Math.min(finishIndex - 2, (raw.lengthSegments + 1) * 16);
          var mapped = [];
          for (var mi = 0; mi < baseDecor.length; mi++) {
            var itm = baseDecor[mi];
            var bSeg = 0;
            var bDist = Infinity;
            for (var si = 0; si <= origFinishSeg; si++) {
              var dd = Math.hypot(itm.x - smooth[si].x, itm.y - smooth[si].y);
              if (dd < bDist) { bDist = dd; bSeg = si; }
            }
            var sp0 = smooth[bSeg];
            var sp1 = smooth[Math.min(smooth.length - 1, bSeg + 1)];
            var sAng = Math.atan2(sp1.y - sp0.y, sp1.x - sp0.x);
            var snx = -Math.sin(sAng), sny = Math.cos(sAng);
            var lat = (itm.x - sp0.x) * snx + (itm.y - sp0.y) * sny;
            mapped.push({ item: itm, seg: bSeg, lat: lat });
          }

          decor = baseDecor.slice();
          var cycleSpan = Math.max(32, origFinishSeg - 8);
          for (var offsetSeg = cycleSpan; offsetSeg < smooth.length - 6; offsetSeg += cycleSpan) {
            for (var ci = 0; ci < mapped.length; ci++) {
              var mObj = mapped[ci];
              var targetSeg = mObj.seg + offsetSeg;
              if (targetSeg >= smooth.length - 4) continue;
              var tp0 = smooth[targetSeg];
              var tp1 = smooth[Math.min(smooth.length - 1, targetSeg + 1)];
              var tAng = Math.atan2(tp1.y - tp0.y, tp1.x - tp0.x);
              var tnx = -Math.sin(tAng), tny = Math.cos(tAng);
              var src = mObj.item;

              var latSign = (mObj.lat >= 0) ? 1 : -1;
              var shifts = [0, 60, 120, 180, 240];
              for (var shI = 0; shI < shifts.length; shI++) {
                var tryLat = mObj.lat + latSign * shifts[shI];
                var candX = tp0.x + tnx * tryLat;
                var candY = tp0.y + tny * tryLat;
                if (canPlace(candX, candY, src.size, 0.44, src.layer)) {
                  decor.push({
                    x: candX,
                    y: candY,
                    size: src.size,
                    angle: src.angle,
                    variant: src.variant,
                    layer: src.layer,
                    spriteKey: src.spriteKey,
                    hasPipes: src.hasPipes,
                    pipeSide: src.pipeSide,
                    pipeSeed: src.pipeSeed,
                    padMult: 0.44
                  });
                  break;
                }
              }
            }
          }
        }
      }

      return {
        index: raw.index,
        stageNum: raw.stageNum,
        hasRain: hasRain,
        hasSnow: hasSnow,
        surfacePatches: surfacePatches,
        biome: raw.biome,
        diffLevel: diff,
        repMult: scaledRepMult,
        distKm: scaledDistKm,
        rewardMult: scaledRewardMult,
        roadWidth: raw.roadWidth,
        halfWidth: raw.roadWidth / 2,
        theme: raw.biome.theme,
        points: smooth,
        obstacles: obstacles,
        gaps: gaps,
        hills: hills,
        ramps: ramps,
        boostPads: boostPads,
        hazards: hazards,
        pickups: pickups,
        decor: decor,
        finishIndex: finishIndex,
        finishDist: finishDist,
        totalDist: totalDist
      };
    }
  };
})();