/* STORY_CASH_QUIET_V178 */
(function () {
  var SEEN_KEY = 'spark_racer_story_tracks_v2';
  var seenTracks = {};
  try {
    var raw = localStorage.getItem(SEEN_KEY);
    if (raw) seenTracks = JSON.parse(raw) || {};
  } catch (e) {}

  function saveSeen() {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(seenTracks)); } catch (e) {}
  }

  // 5 персонажей, по 5 уникальных фраз на каждого (всего 25 фраз)
  var CHARS = {
    forest: {
      img: 'assets/chars/char_forest.png',
      color: '#2ecc71',
      nameRu: 'Ника «Искра»', roleRu: 'Механик и напарница',
      nameEn: 'Nika "Spark"', roleEn: 'Mechanic & Partner',
      linesRu: [
        'Слушай, знаю — этот хэтчбек пока еле тянет, я собрала его из того, что было. Но не переживай! Пара побед — и мы возьмём Дрифт-Купе, там уже начнётся настоящий драйв. Забирай Топ-3, и мы в игре!',
        'Неплохо для начала! Но дальше дорога уже и камней больше. Держи руль мягче и не забывай про нитро на прямых.',
        'Слышал? Местные гонщики уже болтают про тебя. Впереди злые повороты — используй дрифт, чтобы не улететь в отбойник!',
        'Финал лесного этапа! Если возьмёшь тут подиум, нам откроется дорога в Пустыню. Жми в пол, напарник!',
        'Ты реально король этих лесов! Двигатель шепчет, шины горят — покажи им мастер-класс!'
      ],
      linesEn: [
        'I know — this hatchback is slow for now, I bolted it together from scrap. Do not worry! A couple of wins and we will grab the Drift Coupe — that is where the real speed begins. Take Top-3 and we are in!',
        'Nice start! Road gets tighter ahead with more rocks. Keep steering smooth and hit nitro on the straights.',
        'Word travels fast — locals are talking about you. Sharp turns ahead, use your drift to stay off the walls!',
        'Forest finale! Land on the podium here and the Desert opens up. Floor it, partner!',
        'You really own these woods! Engine purring, tires burning — show them how it is done!'
      ]
    },
    desert: {
      img: 'assets/chars/char_desert.png',
      color: '#e67e22',
      nameRu: 'Джек «Пыльный»', roleRu: 'Рейдер каньонов',
      nameEn: 'Dusty Jack', roleEn: 'Canyon Raider',
      linesRu: [
        'Ого, свежая кровь в каньонах! Здесь не любят неженок — если кто-то мешает на полосе, просто отправь его в отбойник.',
        'Выжил в первом заезде? Уважаю. Но дальше обрывы шире — жми нитро прямо перед трамплином, иначе останешься в песках!',
        'Жара под сорок, мотор кипит, а соперники злые как черти. Самое время проверить, насколько крепкая у тебя броня!',
        'Последний рывок по каньонам! Победишь здесь — и даже мои ребята снимут перед тобой шляпу. Погнали!',
        'Пыль столбом, рёв моторов — ты стал своим в пустыне. Разнеси эту трассу в щепки!'
      ],
      linesEn: [
        'Fresh blood in the canyons! We do not play nice here — if someone blocks your lane, put them in the wall.',
        'Survived the first run? Respect. Gaps get wider ahead — hit nitro right before the ramp!',
        'Scorching heat, boiling engine, and ruthless rivals. Time to test how tough your armor really is!',
        'Final push through the canyons! Win here and even my crew will tip their hats. Let us roll!',
        'Dust flying, engines roaring — you belong in the desert now. Tear this track apart!'
      ]
    },
    winter: {
      img: 'assets/chars/char_winter.png',
      color: '#3498db',
      nameRu: 'Инга «Вьюга»', roleRu: 'Королева дрифта',
      nameEn: 'Inga "Blizzard"', roleEn: 'Drift Queen',
      linesRu: [
        'Думаешь, раз прошёл пустыню, то и здесь справишься? Лёд любит мягкий руль и холодную голову. Посмотрим, как быстро тебя развернёт.',
        'А ты быстро учишься! Но на этой трассе повороты круче, а сцепление хуже. Лови занос заранее, не жди чуда.',
        'Снег заметает следы проигравших. Не жми тормоз в панике — здесь побеждает тот, кто скользит красивее всех.',
        'Финал зимней серии. Если удержишься на льду и придёшь в Топ-3 — признаю, ты настоящий мастер дрифта!',
        'Мороз крепчает, а ты только разогреваешься. Покажи северный характер!'
      ],
      linesEn: [
        'Think surviving the desert makes you ready for this? Ice demands a soft touch and a cool head.',
        'Fast learner! Turns get sharper and grip drops ahead. Catch your drift early.',
        'Snow buries the losers. Do not slam the brakes in panic — the smoothest drifter wins here.',
        'Winter finale. Stay on the ice and finish Top-3, and I will call you a true drift master!',
        'Frost bites harder, yet you are just warming up. Show that northern grit!'
      ]
    },
    city: {
      img: 'assets/chars/char_city.png',
      color: '#00d2d3',
      nameRu: 'Шериф Маркус', roleRu: 'Глава перехватчиков',
      nameEn: 'Sheriff Marcus', roleEn: 'Interceptor Chief',
      linesRu: [
        'Так это ты тот самый лихач? В моём городе ночные гонки заканчиваются в кювете. Мои ребята уже выставили блокпост!',
        'Прорвался через первый кордон? Не радуйся раньше времени. Я вывел на трассу быстрые перехватчики — теперь не уйдёшь.',
        'Всем постам, подозреваемый снова на трассе! Никаких поблажек — прижимайте его к обочине на следующем повороте!',
        'Упрямый ты гонщик, признаю — мало кто проходил мои кордоны так чисто. Но если не возьмём тебя сейчас, впереди тебя ждут трассы куда жёстче. Держись — мы всё ещё на хвосте!',
        'Сирены воют на весь квартал, а ты всё ещё на ходу. Посмотрим, надолго ли тебя хватит!'
      ],
      linesEn: [
        'So you are the hotshot? Street races in my city end in a ditch. My boys already set up a roadblock!',
        'Broke through the first cordon? Do not celebrate yet — fast interceptors are on your tail now.',
        'All units, suspect is back on the road! No mercy — force him to the curb at the next corner!',
        'Stubborn driver, I will give you that — few break through my cordons this clean. If we do not catch you tonight, the tracks ahead will be even rougher. Stay sharp — we are still on your tail!',
        'Sirens screaming across the block and you are still rolling. Let us see how long you last!'
      ]
    },
    volcano: {
      img: 'assets/chars/char_volcano.png',
      color: '#ff4757',
      nameRu: 'Виктор «Барон»', roleRu: 'Чемпион лиги',
      nameEn: 'Viktor "Baron"', roleEn: 'League Champion',
      linesRu: [
        'Неплохо, парень. Ты добрался до моей территории. Внизу кипит лава, соперники не знают жалости. Удиви меня!',
        'Первый жар ты выдержал. Но здесь асфальт плавится под шинами, а ошибка стоит всей гонки. Не моргай!',
        'Ты всё ближе к моей короне. Но мои лучшие пилоты просто так тебя не пропустят — готовься к жёсткой драке!',
        'Финал чемпионата «Искра: Боевые Гонки»! Победишь здесь — и твоё имя навсегда станет легендой. Газ в пол!',
        'Даже вулкан не может тебя остановить. Покажи, кто здесь абсолютный чемпион!'
      ],
      linesEn: [
        'Not bad, kid. You made it to my turf. Boiling lava below, ruthless rivals beside you. Impress me!',
        'You handled the first heat. Asphalt melts here and one mistake ends your run. Do not blink!',
        'Getting closer to my crown. My top drivers will not let you pass easily — brace for a fight!',
        'The Spark Racer finale! Win here and your name becomes legend forever. Full throttle!',
        'Not even a volcano can stop you. Show everyone who the ultimate champion is!'
      ]
    }
  };

  function makeFallbackAvatar(color, letter) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '"/><stop offset="1" stop-color="#141920"/></linearGradient></defs>' +
      '<rect width="120" height="120" rx="14" fill="url(#g)" stroke="#090c10" stroke-width="5"/>' +
      '<circle cx="60" cy="44" r="22" fill="#f1f2f6" stroke="#090c10" stroke-width="4"/>' +
      '<path d="M24 112 C24 80 96 80 96 112 Z" fill="#2f3542" stroke="#090c10" stroke-width="4"/>' +
      '<text x="60" y="52" text-anchor="middle" font-family="Arial" font-weight="900" font-size="24" fill="#141920">' + letter + '</text>' +
      '</svg>'
    );
  }

  var activeCallback = null;

  function closeStory() {
    var ov = document.getElementById('storyOverlay');
    if (ov) ov.classList.add('hidden');
    var cb = activeCallback;
    activeCallback = null;
    if (cb) cb();
  }

  function showBeforeRace(biomeId, trackIndex, onDone) {
    var ov = document.getElementById('storyOverlay');
    var ch = CHARS[biomeId] || CHARS.forest;
    var trackKey = 't_' + trackIndex;

    // Если игрок уже запускал эту трассу раньше — герой больше не говорит
    if (!ov || !ch || seenTracks[trackKey]) {
      if (onDone) onDone();
      return false;
    }

    seenTracks[trackKey] = true;
    saveSeen();

    var stageIdx = (typeof trackIndex === 'number' && trackIndex >= 0) ? (trackIndex % 4) : 0;
    var isEn = window.LANG && window.LANG.current === 'en';
    var pool = isEn ? ch.linesEn : ch.linesRu;
    var text = pool[Math.min(stageIdx, pool.length - 1)] || pool[0];

    var imgEl = document.getElementById('storyAvatar');
    var nameEl = document.getElementById('storyName');
    var roleEl = document.getElementById('storyRole');
    var textEl = document.getElementById('storyText');
    var btnEl = document.getElementById('btnStorySkip');

    if (imgEl) {
      imgEl.onerror = function () {
        imgEl.onerror = null;
        imgEl.src = makeFallbackAvatar(ch.color, (isEn ? ch.nameEn : ch.nameRu).charAt(0));
      };
      imgEl.src = ch.img;
    }
    if (nameEl) {
      nameEl.textContent = isEn ? ch.nameEn : ch.nameRu;
      nameEl.style.color = ch.color;
    }
    if (roleEl) roleEl.textContent = isEn ? ch.roleEn : ch.roleRu;
    if (textEl) textEl.textContent = text;
    if (btnEl) btnEl.textContent = isEn ? "LET'S GO! ▶" : 'ПОЕХАЛИ! ▶';

    activeCallback = onDone;
    ov.classList.remove('hidden');
    return true;
  }

  window.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('btnStorySkip');
    var ov = document.getElementById('storyOverlay');
    if (btn) btn.addEventListener('click', function (e) { e.stopPropagation(); closeStory(); });
    if (ov) ov.addEventListener('click', function () { closeStory(); });
  });
  window.addEventListener('keydown', function (e) {
    if (activeCallback && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) {
      e.preventDefault();
      closeStory();
    }
  });

  var coinCtx = null;
  function playCashSound() {
    if (window.AUDIO && window.AUDIO.isAllowed && !window.AUDIO.isAllowed()) return;
    if (window.SDK && !window.SDK.soundEnabled) return;
    try {
      var shared = (window.AUDIO && window.AUDIO.ctx) ? window.AUDIO.ctx : null;
      if (shared) {
        coinCtx = shared;
      } else {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!coinCtx) coinCtx = new AC();
      }
      if (coinCtx.state === 'suspended') coinCtx.resume();
      var now = coinCtx.currentTime;
      var notes = [
        { t: 0.00, f1: 640, f2: 720, vol: 0.0413, dur: 0.09 },
        { t: 0.05, f1: 790, f2: 860, vol: 0.0358, dur: 0.10 },
        { t: 0.11, f1: 920, f2: 980, vol: 0.0303, dur: 0.12 }
      ];
      for (var i = 0; i < notes.length; i++) {
        var n = notes[i];
        var osc = coinCtx.createOscillator();
        var gain = coinCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f1, now + n.t);
        osc.frequency.exponentialRampToValueAtTime(n.f2, now + n.t + n.dur * 0.6);
        gain.gain.setValueAtTime(0.001, now + n.t);
        gain.gain.linearRampToValueAtTime(n.vol, now + n.t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.dur);
        osc.connect(gain);
        gain.connect(coinCtx.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.dur + 0.02);
      }
    } catch (e) {}
  }

  function spawnComboCoins() {}

  function resetStory() {
    seenTracks = {};
    try { localStorage.removeItem(SEEN_KEY); } catch (e) {}
  }

  window.STORY = {
    showBeforeRace: showBeforeRace,
    playCashSound: playCashSound,
    spawnComboCoins: spawnComboCoins,
    reset: resetStory
  };
})();
