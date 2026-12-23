(function () {
  var STORAGE_KEY = 'spark_racer_ach_v2';
  var PER_PAGE = 5;
  var MAX_STARS = 10;
  var STAR_MULTS = [1, 1.8, 2.8, 4.2, 6.0, 8.5, 12, 16, 22, 30];
  var currentPage = 0;

  var PAGE_TITLES_RU = [
    '1. Старт карьеры',
    '2. Уличный гонщик',
    '3. Мастер скорости',
    '4. Дорожный хаос',
    '5. Гаражный магнат',
    '6. Опытный хищник',
    '7. Экстрим и трюки',
    '8. Элита гаража',
    '9. Безумный максимум',
    '10. Легенды трасс',
    '11. Бесконечный вызов',
    '12. Кольцевой заезд',
    '13. Мастер дрифта',
    '14. Смертельный вызов',
    '15. Легенда Смертельного'
  ];
  var PAGE_TITLES_EN = [
    '1. Career Start',
    '2. Street Racer',
    '3. Speed Master',
    '4. Road Chaos',
    '5. Garage Tycoon',
    '6. Track Predator',
    '7. Stunts & Risk',
    '8. Garage Elite',
    '9. Mad Maximum',
    '10. Track Legends',
    '11. Endless Challenge',
    '12. Circuit Time Trial',
    '13. Drift Master',
    '14. Deadly Challenge',
    '15. Deadly Legend'
  ];

  // 50 достижений: от простых (стр. 1) к супер-достижениям (стр. 10)
  var LIST = [
    // --- СТРАНИЦА 1: Старт карьеры (Бронза) ---
    { id: 'race_1',   tier: 'bronze', icon: 'flag',   stat: 'races',         target: 1,    ru: 'Первый заезд',        descRu: 'Заверши 1 гонку',                  en: 'First Race',        descEn: 'Finish 1 race' },
    { id: 'win_1',    tier: 'bronze', icon: 'trophy', stat: 'wins',          target: 1,    ru: 'Вкус победы',         descRu: 'Приди 1-м в гонке',                en: 'First Victory',     descEn: 'Win 1 race' },
    { id: 'pk_15',    tier: 'bronze', icon: 'coin',   stat: 'pickups',       target: 15,   ru: 'Первые трофеи',       descRu: 'Подбери 15 бонусов на трассе',     en: 'First Loot',        descEn: 'Collect 15 pickups' },
    { id: 'obs_15',   tier: 'bronze', icon: 'fire',   stat: 'smashes',       target: 15,   ru: 'Пробойник',           descRu: 'Сбей 15 препятствий',              en: 'Breacher',          descEn: 'Smash 15 obstacles' },
    { id: 'jmp_5',    tier: 'bronze', icon: 'wing',   stat: 'jumps',         target: 5,    ru: 'Отрыв от земли',      descRu: 'Прыгни с трамплина 5 раз',         en: 'Liftoff',           descEn: 'Jump 5 ramps' },

    // --- СТРАНИЦА 2: Уличный гонщик (Бронза) ---
    { id: 'ov_10',    tier: 'bronze', icon: 'bolt',   stat: 'overtakes',     target: 10,   ru: 'Ловкий манёвр',       descRu: 'Соверши 10 обгонов',               en: 'Clean Pass',        descEn: 'Make 10 overtakes' },
    { id: 'ko_2',     tier: 'bronze', icon: 'skull',  stat: 'ko',            target: 2,    ru: 'Жёсткий контакт',     descRu: 'Уничтожь 2 соперников',            en: 'Hard Contact',      descEn: 'Wreck 2 rivals' },
    { id: 'pod_5',    tier: 'bronze', icon: 'medal',  stat: 'podiums',       target: 5,    ru: 'На подиуме',          descRu: 'Финишируй в топ-3 5 раз',          en: 'On the Podium',     descEn: 'Finish top-3 5 times' },
    { id: 'upg_3',    tier: 'bronze', icon: 'wrench', stat: 'upgradesTotal', target: 3,    ru: 'Первый тюнинг',       descRu: 'Купи 3 улучшения в гараже',        en: 'First Tuning',      descEn: 'Buy 3 upgrades' },
    { id: 'car_2',    tier: 'bronze', icon: 'car',    stat: 'carsOwned',     target: 2,    ru: 'Вторая тачка',        descRu: 'Имей 2 машины в гараже',           en: 'Second Ride',       descEn: 'Own 2 cars' },

    // --- СТРАНИЦА 3: Мастер скорости (Серебро — ужесточено) ---
    { id: 'race_10',  tier: 'silver', icon: 'flag',   stat: 'races',         target: 22,   ru: 'Закалённый пилот',    descRu: 'Заверши 22 гонки',                 en: 'Seasoned Driver',   descEn: 'Finish 22 races' },
    { id: 'win_5',    tier: 'silver', icon: 'trophy', stat: 'wins',          target: 12,   ru: 'Уверенный лидер',     descRu: 'Выиграй 12 гонок',                 en: 'Solid Leader',      descEn: 'Win 12 races' },
    { id: 'ov_30',    tier: 'silver', icon: 'bolt',   stat: 'overtakes',     target: 65,   ru: 'Мастер слипстрима',   descRu: 'Соверши 65 обгонов',               en: 'Slipstream Pro',    descEn: 'Make 65 overtakes' },
    { id: 'str_3',    tier: 'silver', icon: 'flame',  stat: 'bestStreak',    target: 4,    ru: 'Серия побед',         descRu: 'Выиграй 4 гонки подряд',           en: 'Win Streak',        descEn: 'Win 4 races in a row' },
    { id: 'rep_300',  tier: 'silver', icon: 'star',   stat: 'repTotal',      target: 550,  ru: 'Известное имя',       descRu: 'Набери 550 репутации',             en: 'Known Name',        descEn: 'Reach 550 reputation' },

    // --- СТРАНИЦА 4: Дорожный хаос (Серебро — ужесточено) ---
    { id: 'ko_8',     tier: 'silver', icon: 'skull',  stat: 'ko',            target: 18,   ru: 'Гроза трассы',        descRu: 'Уничтожь 18 соперников',           en: 'Track Menace',      descEn: 'Wreck 18 rivals' },
    { id: 'cop_1',    tier: 'silver', icon: 'badge',  stat: 'policeKo',      target: 3,    ru: 'Против закона',       descRu: 'Уничтожь 3 машины полиции',        en: 'Outlaw',            descEn: 'Wreck 3 police cars' },
    { id: 'obs_50',   tier: 'silver', icon: 'fire',   stat: 'smashes',       target: 110,  ru: 'Бульдозер',           descRu: 'Сбей 110 препятствий',             en: 'Bulldozer',         descEn: 'Smash 110 obstacles' },
    { id: 'jmp_20',   tier: 'silver', icon: 'wing',   stat: 'jumps',         target: 45,   ru: 'Каскадёр',            descRu: 'Прыгни с трамплина 45 раз',        en: 'Stuntman',          descEn: 'Jump 45 ramps' },
    { id: 'pk_60',    tier: 'silver', icon: 'coin',   stat: 'pickups',       target: 130,  ru: 'Охотник за лутом',    descRu: 'Подбери 130 бонусов',              en: 'Loot Hunter',       descEn: 'Collect 130 pickups' },

    // --- СТРАНИЦА 5: Гаражный магнат (Серебро — ужесточено) ---
    { id: 'car_4',    tier: 'silver', icon: 'car',    stat: 'carsOwned',     target: 5,    ru: 'Свой автопарк',       descRu: 'Имей 5 машин в гараже',           en: 'Car Fleet',         descEn: 'Own 5 cars' },
    { id: 'upg_7',    tier: 'silver', icon: 'wrench', stat: 'upgradesTotal', target: 15,   ru: 'Механик-профи',       descRu: 'Купи 15 улучшений в гараже',       en: 'Pro Mechanic',      descEn: 'Buy 15 upgrades' },
    { id: 'perf_2',   tier: 'silver', icon: 'shield', stat: 'perfectWins',   target: 5,    ru: 'Чистая езда',         descRu: '5 побед с HP не ниже 80%',         en: 'Clean Driving',     descEn: '5 wins with 80%+ HP' },
    { id: 'pod_15',   tier: 'silver', icon: 'medal',  stat: 'podiums',       target: 28,   ru: 'Стабильный ас',       descRu: 'Финишируй в топ-3 28 раз',         en: 'Consistent Ace',    descEn: 'Finish top-3 28 times' },
    { id: 'rep_700',  tier: 'silver', icon: 'star',   stat: 'repTotal',      target: 1100, ru: 'Уважаемый гонщик',    descRu: 'Набери 1100 репутации',            en: 'Respected Driver',  descEn: 'Reach 1100 reputation' },

    // --- СТРАНИЦА 6: Опытный хищник (Золото — сильно ужесточено) ---
    { id: 'race_25',  tier: 'gold',   icon: 'flag',   stat: 'races',         target: 60,   ru: 'Ветеран асфальта',    descRu: 'Заверши 60 гонок',                 en: 'Asphalt Veteran',   descEn: 'Finish 60 races' },
    { id: 'win_12',   tier: 'gold',   icon: 'trophy', stat: 'wins',          target: 32,   ru: 'Чемпион улиц',        descRu: 'Выиграй 32 гонки',                 en: 'Street Champion',   descEn: 'Win 32 races' },
    { id: 'ov_75',    tier: 'gold',   icon: 'bolt',   stat: 'overtakes',     target: 180,  ru: 'Неуловимый',          descRu: 'Соверши 180 обгонов',              en: 'Untouchable',       descEn: 'Make 180 overtakes' },
    { id: 'ko_20',    tier: 'gold',   icon: 'skull',  stat: 'ko',            target: 50,   ru: 'Разрушитель',         descRu: 'Уничтожь 50 соперников',           en: 'Destroyer',         descEn: 'Wreck 50 rivals' },
    { id: 'cop_3',    tier: 'gold',   icon: 'badge',  stat: 'policeKo',      target: 8,    ru: 'Гроза патрулей',      descRu: 'Уничтожь 8 машин полиции',        en: 'Patrol Bane',       descEn: 'Wreck 8 police cars' },

    // --- СТРАНИЦА 7: Экстрим и трюки (Золото — сильно ужесточено) ---
    { id: 'jmp_50',   tier: 'gold',   icon: 'wing',   stat: 'jumps',         target: 120,  ru: 'Покоритель неба',     descRu: 'Прыгни с трамплина 120 раз',       en: 'Sky Master',        descEn: 'Jump 120 ramps' },
    { id: 'obs_120',  tier: 'gold',   icon: 'fire',   stat: 'smashes',       target: 300,  ru: 'Крушитель преград',   descRu: 'Сбей 300 препятствий',             en: 'Obstacle Crusher',  descEn: 'Smash 300 obstacles' },
    { id: 'pk_150',   tier: 'gold',   icon: 'coin',   stat: 'pickups',       target: 350,  ru: 'Золотая жила',        descRu: 'Подбери 350 бонусов',              en: 'Gold Rush',         descEn: 'Collect 350 pickups' },
    { id: 'perf_5',   tier: 'gold',   icon: 'shield', stat: 'perfectWins',   target: 14,   ru: 'Безупречный ас',      descRu: '14 побед с HP не ниже 80%',        en: 'Flawless Ace',      descEn: '14 wins with 80%+ HP' },
    { id: 'str_5',    tier: 'gold',   icon: 'flame',  stat: 'bestStreak',    target: 7,    ru: 'Не остановить',       descRu: 'Выиграй 7 гонок подряд',           en: 'Unstoppable Run',   descEn: 'Win 7 races in a row' },

    // --- СТРАНИЦА 8: Элита гаража (Золото — сильно ужесточено) ---
    { id: 'car_7',    tier: 'gold',   icon: 'car',    stat: 'carsOwned',     target: 8,    ru: 'Коллекционер',        descRu: 'Имей 8 машин в гараже',            en: 'Collector',         descEn: 'Own 8 cars' },
    { id: 'upg_12',   tier: 'gold',   icon: 'wrench', stat: 'upgradesTotal', target: 35,   ru: 'Максимум мощи',       descRu: 'Купи 35 улучшений в гараже',       en: 'Max Power',         descEn: 'Buy 35 upgrades' },
    { id: 'pod_35',   tier: 'gold',   icon: 'medal',  stat: 'podiums',       target: 70,   ru: 'Король подиума',      descRu: 'Финишируй в топ-3 70 раз',         en: 'Podium King',       descEn: 'Finish top-3 70 times' },
    { id: 'rep_1400', tier: 'gold',   icon: 'star',   stat: 'repTotal',      target: 2200, ru: 'Звезда чемпионата',   descRu: 'Набери 2200 репутации',            en: 'Tour Star',         descEn: 'Reach 2200 reputation' },
    { id: 'cop_6',    tier: 'gold',   icon: 'badge',  stat: 'policeKo',      target: 14,   ru: 'Враг патрулей',       descRu: 'Уничтожь 14 машин полиции',        en: 'Patrol Hunter',     descEn: 'Wreck 14 police cars' },

    // --- СТРАНИЦА 9: Безумный максимум (Эпик) ---
    { id: 'race_50',  tier: 'epic',   icon: 'flag',   stat: 'races',         target: 120,  ru: 'Железный пилот',      descRu: 'Заверши 120 гонок',                en: 'Iron Pilot',        descEn: 'Finish 120 races' },
    { id: 'win_25',   tier: 'epic',   icon: 'trophy', stat: 'wins',          target: 65,   ru: 'Повелитель трасс',    descRu: 'Выиграй 65 гонок',                 en: 'Track Overlord',    descEn: 'Win 65 races' },
    { id: 'ko_45',    tier: 'epic',   icon: 'skull',  stat: 'ko',            target: 100,  ru: 'Машина хаоса',        descRu: 'Уничтожь 100 соперников',          en: 'Chaos Machine',     descEn: 'Wreck 100 rivals' },
    { id: 'ov_150',   tier: 'epic',   icon: 'bolt',   stat: 'overtakes',     target: 360,  ru: 'Призрак скорости',    descRu: 'Соверши 360 обгонов',              en: 'Speed Phantom',     descEn: 'Make 360 overtakes' },
    { id: 'obs_250',  tier: 'epic',   icon: 'fire',   stat: 'smashes',       target: 600,  ru: 'Стихийное бедствие',  descRu: 'Сбей 600 препятствий',             en: 'Force of Nature',   descEn: 'Smash 600 obstacles' },

    // --- СТРАНИЦА 10: Легенды трасс (Супер-достижения) ---
    { id: 'cop_12',   tier: 'legend', icon: 'badge',  stat: 'policeKo',      target: 25,   ru: 'Враг государства',    descRu: 'Уничтожь 25 машин полиции',        en: 'Most Wanted',       descEn: 'Wreck 25 police cars' },
    { id: 'perf_12',  tier: 'legend', icon: 'shield', stat: 'perfectWins',   target: 30,   ru: 'Неприкасаемый',       descRu: '30 побед с HP не ниже 80%',        en: 'Untouchable Ace',   descEn: '30 wins with 80%+ HP' },
    { id: 'upg_15',   tier: 'legend', icon: 'wrench', stat: 'upgradesTotal', target: 75,   ru: 'Абсолютный тюнинг',   descRu: 'Купи 75 улучшений в гараже',       en: 'Full Tuning',       descEn: 'Buy 75 upgrades' },
    { id: 'car_10',   tier: 'legend', icon: 'car',    stat: 'carsOwned',     target: 10,   ru: 'Полный гараж',        descRu: 'Собери все 10 машин',              en: 'Full Garage',       descEn: 'Own all 10 cars' },
    { id: 'win_50',   tier: 'legend', icon: 'crown',  stat: 'wins',          target: 120,  ru: 'Абсолютная легенда',  descRu: 'Выиграй 120 гонок',                en: 'Ultimate Legend',   descEn: 'Win 120 races' },

    // --- СТРАНИЦА 11: Бесконечный вызов (Сложность x2..x10) ---
    { id: 'diff_2',      tier: 'silver', icon: 'flame',  stat: 'maxDiffReached', target: 2,  ru: 'Новый уровень',       descRu: 'Открой сложность x2 на любой трассе', en: 'Next Level',       descEn: 'Unlock difficulty x2 on any track' },
    { id: 'diff_3',      tier: 'gold',   icon: 'trophy', stat: 'maxDiffReached', target: 3,  ru: 'Повелитель x3',       descRu: 'Дойди до сложности x3 на трассе',     en: 'Master of x3',     descEn: 'Reach difficulty x3 on any track' },
    { id: 'diff_5',      tier: 'gold',   icon: 'bolt',   stat: 'maxDiffReached', target: 5,  ru: 'Адский темп x5',      descRu: 'Дойди до сложности x5 на трассе',     en: 'Hell Pace x5',     descEn: 'Reach difficulty x5 on any track' },
    { id: 'diff_ups_10', tier: 'epic',   icon: 'star',   stat: 'diffUps',        target: 10, ru: 'Мастер престижа',     descRu: 'Повысь сложность трасс 10 раз',       en: 'Prestige Master',  descEn: 'Raise track difficulty 10 times' },
    { id: 'diff_10',     tier: 'legend', icon: 'crown',  stat: 'maxDiffReached', target: 10, ru: 'Бесконечная легенда', descRu: 'Дойди до сложности x10 на трассе',    en: 'Endless Legend',   descEn: 'Reach difficulty x10 on any track' },

    // --- СТРАНИЦА 12: Кольцевой заезд (Трек-день и рекорды времени) ---
    { id: 'circ_races_5', tier: 'bronze', icon: 'circuit',   stat: 'circuitRaces',  target: 5,    ru: 'Кольцевой пилот',     descRu: 'Заверши 5 кольцевых заездов',           en: 'Circuit Pilot',     descEn: 'Finish 5 circuit races' },
    { id: 'circ_med_5',   tier: 'silver', icon: 'stopwatch', stat: 'circuitMedals', target: 5,    ru: 'Борьба со временем',  descRu: 'Завоюй 5 медалей на кольце',            en: 'Against the Clock', descEn: 'Earn 5 circuit medals' },
    { id: 'time_rec_5',   tier: 'silver', icon: 'stopwatch', stat: 'timeRecords',   target: 5,    ru: 'Охотник за временем', descRu: 'Установи 5 рекордов времени',           en: 'Record Hunter',     descEn: 'Set 5 time records' },
    { id: 'circ_gold_5',  tier: 'gold',   icon: 'circuit',   stat: 'circuitGolds',  target: 5,    ru: 'Золотой стандарт',    descRu: 'Возьми 5 золотых медалей на кольце',    en: 'Gold Standard',     descEn: 'Win 5 Gold medals on circuit' },
    { id: 'circ_gold_15', tier: 'legend', icon: 'crown',     stat: 'circuitGolds',  target: 15,   ru: 'Король трек-дня',     descRu: 'Возьми 15 золотых медалей на кольце',   en: 'Track Day King',    descEn: 'Win 15 Gold medals on circuit' },

    // --- СТРАНИЦА 13: Мастер дрифта ---
    { id: 'drift_15',        tier: 'bronze', icon: 'drift', stat: 'drifts',    target: 15,   ru: 'Первый занос',       descRu: 'Выполни 15 серий дрифта',               en: 'First Slide',       descEn: 'Complete 15 drift chains' },
    { id: 'drift_cash_300',  tier: 'silver', icon: 'coin',  stat: 'driftCash', target: 300,  ru: 'Прибыльный занос',   descRu: 'Заработай 300$ дрифтом',                en: 'Paid to Slide',     descEn: 'Earn 300$ from drifting' },
    { id: 'drift_80',        tier: 'gold',   icon: 'drift', stat: 'drifts',    target: 80,   ru: 'Король поворотов',   descRu: 'Выполни 80 серий дрифта',               en: 'Corner King',       descEn: 'Complete 80 drift chains' },
    { id: 'drift_cash_1500', tier: 'epic',   icon: 'coin',  stat: 'driftCash', target: 1500, ru: 'Дрифт-магнат',       descRu: 'Заработай 1500$ дрифтом',               en: 'Drift Tycoon',      descEn: 'Earn 1500$ from drifting' },
    { id: 'drift_250',       tier: 'legend', icon: 'crown', stat: 'drifts',    target: 250,  ru: 'Легенда дрифта',     descRu: 'Выполни 250 серий дрифта',              en: 'Drift Legend',      descEn: 'Complete 250 drift chains' },
    /* DEADLY_ACHIEVEMENTS_V185 */
    { id: 'deadly_first',   tier: 'bronze', icon: 'fire',   stat: 'deadlyRaces',     target: 1,  ru: 'Вход в ад',           descRu: 'Финишируй в Смертельном режиме',           en: 'Into the Fire',   descEn: 'Finish a Deadly mode race' },
    { id: 'deadly_podium',  tier: 'bronze', icon: 'medal',  stat: 'deadlyPodiums',   target: 1,  ru: 'Выживший',            descRu: 'Войди в Топ-3 в Смертельном режиме',       en: 'Survivor',        descEn: 'Reach Top-3 in Deadly mode' },
    { id: 'deadly_win_1',   tier: 'silver', icon: 'skull',  stat: 'deadlyWins',      target: 1,  ru: 'Первая кровь',        descRu: 'Победи (1-е место) в Смертельном режиме',  en: 'First Blood',     descEn: 'Win 1st place in Deadly mode' },
    { id: 'deadly_win_5',   tier: 'gold',   icon: 'trophy', stat: 'deadlyWins',      target: 5,  ru: 'Охотник на элиту',    descRu: 'Одержи 5 побед в Смертельном режиме',      en: 'Elite Hunter',    descEn: 'Win 5 races in Deadly mode' },
    { id: 'deadly_ko_5',    tier: 'gold',   icon: 'bolt',   stat: 'deadlyKo',        target: 5,  ru: 'Гроза титанов',       descRu: 'Выбей 5 соперников в Смертельном режиме',  en: 'Titan Crusher',   descEn: 'KO 5 rivals in Deadly mode' },
    { id: 'heavy_cop_ko_1', tier: 'silver', icon: 'badge',  stat: 'heavyPoliceKo',   target: 1,  ru: 'Броня не спасёт',     descRu: 'Выбей тяжёлый пикап полиции (Полиция-2)',   en: 'Armor Breaker',   descEn: 'KO a heavy Police 2 pickup' },
    { id: 'heavy_cop_ko_5', tier: 'epic',   icon: 'badge',  stat: 'heavyPoliceKo',   target: 5,  ru: 'Охотник на пикапы',   descRu: 'Выбей 5 тяжёлых пикапов полиции',          en: 'Pickup Hunter',   descEn: 'KO 5 heavy Police 2 pickups' },
    { id: 'deadly_clean',   tier: 'epic',   icon: 'shield', stat: 'deadlyCleanWins', target: 1,  ru: 'Неуязвимый',          descRu: 'Победи в Смертельном режиме с ≥70% HP',    en: 'Untouchable',     descEn: 'Win Deadly mode with ≥70% HP' },
    { id: 'deadly_streak',  tier: 'epic',   icon: 'flame',  stat: 'deadlyStreak3',   target: 1,  ru: 'Серия смерти',        descRu: 'Одержи 3 победы подряд в Смертельном',     en: 'Deadly Streak',   descEn: 'Win 3 Deadly races in a row' },
    { id: 'deadly_win_15',  tier: 'legend', icon: 'crown',  stat: 'deadlyWins',      target: 15, ru: 'Король Смертельного', descRu: 'Одержи 15 побед в Смертельном режиме',     en: 'King of Deadly',  descEn: 'Win 15 races in Deadly mode' }
  ];

  var data = {
    stats: {
      races: 0, wins: 0, perfectWins: 0, podiums: 0,
      curStreak: 0, bestStreak: 0,
      ko: 0, policeKo: 0, overtakes: 0,
      jumps: 0, smashes: 0, pickups: 0,
      circuitRaces: 0, circuitMedals: 0, circuitGolds: 0,
      timeRecords: 0, drifts: 0, driftCash: 0,
      deadlyRaces: 0, deadlyPodiums: 0, deadlyWins: 0,
      deadlyKo: 0, heavyPoliceKo: 0, deadlyCleanWins: 0, deadlyStreak3: 0
    },
    unlocked: {},
    stars: {},
    claimedStars: {}
  };

  function load() {
    try {
      // Переносим старую статистику из v1, если игрок уже играл
      var raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('spark_racer_ach_v1');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.stats) {
          for (var k in data.stats) {
            if (typeof parsed.stats[k] === 'number') data.stats[k] = parsed.stats[k];
          }
        }
        if (parsed && parsed.unlocked) data.unlocked = parsed.unlocked;
        if (parsed && parsed.stars && typeof parsed.stars === 'object') data.stars = parsed.stars;
        if (parsed && parsed.claimedStars && typeof parsed.claimedStars === 'object') data.claimedStars = parsed.claimedStars;
      }
    } catch (e) {}
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  }

  function getStatValue(statKey) {
    var sd = window.SDK && window.SDK.saveData;
    if (statKey === 'carsOwned') {
      return (sd && sd.ownedCars) ? sd.ownedCars.length : 1;
    }
    if (statKey === 'maxDiffReached') {
      return (window.SDK && window.SDK.getMaxTrackDiff) ? window.SDK.getMaxTrackDiff() : 1;
    }
    if (statKey === 'diffUps') {
      return (window.SDK && window.SDK.getTotalDiffWins) ? window.SDK.getTotalDiffWins() : 0;
    }
    if (statKey === 'repTotal') {
      return (sd && typeof sd.rep === 'number') ? sd.rep : 0;
    }
    if (statKey === 'upgradesTotal') {
      if (window.SDK && window.SDK.getTotalUpgradesCount) return window.SDK.getTotalUpgradesCount();
      if (!sd || !sd.upgrades) return 0;
      return (sd.upgrades.speed || 0) + (sd.upgrades.hp || 0) + (sd.upgrades.nitro || 0);
    }
    return data.stats[statKey] || 0;
  }

  // --- Очередь уведомлений (держится 5 секунд, медаль хорошо видна) ---
  var toastQueue = [];
  var toastActive = false;
  var toastTimer1 = null;
  var toastTimer2 = null;

  function clearToast() {
    toastQueue = [];
    toastActive = false;
    if (toastTimer1) { clearTimeout(toastTimer1); toastTimer1 = null; }
    if (toastTimer2) { clearTimeout(toastTimer2); toastTimer2 = null; }
    var el = document.getElementById('achToast');
    if (el) el.className = 'ach-toast hidden';
  }

  function processToastQueue() {
    if (toastActive || toastQueue.length === 0) return;
    var ach = toastQueue.shift();
    var el = document.getElementById('achToast');
    if (!el) return;

    toastActive = true;
    var isEn = window.LANG && window.LANG.current === 'en';
    var title = isEn ? ach.en : ach.ru;
    var desc = isEn ? ach.descEn : ach.descRu;
    var label = isEn ? 'MEDAL' : 'МЕДАЛЬ';
    var cashPill = (ach.cash && ach.cash > 0)
      ? '<span class="ach-toast-cash">+' + ach.cash + '$</span>'
      : '';

    el.className = 'ach-toast tier-' + ach.tier;
    el.innerHTML =
      '<div class="ach-toast-medal">' + buildMedalSVG(ach.tier, ach.icon, true, 34) + '</div>' +
      '<div class="ach-toast-txt">' +
        '<div class="ach-toast-head"><b>' + label + '</b>' + cashPill + '</div>' +
        '<span class="ach-toast-title">' + title + '</span>' +
        '<span class="ach-toast-desc">' + desc + '</span>' +
      '</div>';

    if (typeof window._alignAchToast === 'function') {
      try { window._alignAchToast(); } catch (e) {}
    }

    if (window.AUDIO && window.AUDIO.playPickup) {
      try { window.AUDIO.playPickup(); } catch (e) {}
    }

    toastTimer1 = setTimeout(function () {
      el.classList.add('ach-toast-out');
      toastTimer2 = setTimeout(function () {
        el.className = 'ach-toast hidden';
        toastActive = false;
        processToastQueue();
      }, 280);
    }, 1850);
  }

  function enqueueToast(ach) {
    toastQueue.push(ach);
    processToastQueue();
  }

  // --- Отрисовка 2D монеты-медали с лентой, бликом и объёмом ---
  function buildMedalSVG(tier, icon, unlocked, sizePx) {
    var sz = sizePx || 56;
    // [основной металл, тёмный обод, светлый блик, центр монеты, лента, цвет иконки]
    var palettes = {
      bronze: ['#d68642', '#6b3610', '#ffd09c', '#b36625', '#8e2b2b', '#fff0d9'],
      silver: ['#cfd9e2', '#4c5b6b', '#ffffff', '#9aa8b8', '#225d94', '#ffffff'],
      gold:   ['#f6c424', '#8f5d00', '#fff7b0', '#d69908', '#b82424', '#fffbe0'],
      epic:   ['#b366ff', '#4b1682', '#f3d1ff', '#7b2fd1', '#d6306c', '#ffffff'],
      legend: ['#00e5ff', '#8f5d00', '#ffffff', '#f6c424', '#ff4757', '#ffffff']
    };
    var p = unlocked ? (palettes[tier] || palettes.bronze) : ['#3a424d', '#161a20', '#545f6e', '#262c34', '#2a3038', '#687484'];

    // Верхняя лента медали
    var ribbon =
      '<path d="M22 4 L32 16 L42 4 L36 4 L32 9 L28 4 Z" fill="' + p[4] + '" stroke="#0c1015" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="14" r="3.2" fill="' + p[0] + '" stroke="#0c1015" stroke-width="1.8"/>';

    // Внешняя форма монеты/медали по уровню
    var coinBase = '';
    if (tier === 'legend') {
      // Восьмиконечная звезда-орден + золотой круг
      coinBase =
        '<polygon points="32,12 38,18 48,17 47,27 54,34 47,41 48,51 38,50 32,57 26,50 16,51 17,41 10,34 17,27 16,17 26,18" fill="' + p[0] + '" stroke="#0c1015" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<circle cx="32" cy="35" r="18" fill="' + p[3] + '" stroke="' + p[1] + '" stroke-width="2.6"/>';
    } else if (tier === 'epic') {
      // Зубчатая монета-медаль
      coinBase =
        '<polygon points="32,13 39,17 47,19 49,27 53,35 49,43 47,51 39,53 32,57 25,53 17,51 15,43 11,35 15,27 17,19 25,17" fill="' + p[0] + '" stroke="#0c1015" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<circle cx="32" cy="35" r="16.5" fill="' + p[3] + '" stroke="' + p[1] + '" stroke-width="2.2"/>';
    } else if (tier === 'gold') {
      // Круглая золотая медаль с двойным кантом и заклёпками
      coinBase =
        '<circle cx="32" cy="35" r="22" fill="' + p[0] + '" stroke="#0c1015" stroke-width="2.6"/>' +
        '<circle cx="32" cy="35" r="17.5" fill="' + p[3] + '" stroke="' + p[1] + '" stroke-width="2.2"/>' +
        '<circle cx="32" cy="35" r="19.8" fill="none" stroke="' + p[2] + '" stroke-width="1.2" stroke-dasharray="3 4"/>';
    } else if (tier === 'silver') {
      // Серебряная монета-щит
      coinBase =
        '<circle cx="32" cy="35" r="21.5" fill="' + p[0] + '" stroke="#0c1015" stroke-width="2.6"/>' +
        '<circle cx="32" cy="35" r="16.5" fill="' + p[3] + '" stroke="' + p[1] + '" stroke-width="2"/>';
    } else {
      // Бронзовая чеканная монета
      coinBase =
        '<circle cx="32" cy="35" r="21" fill="' + p[0] + '" stroke="#0c1015" stroke-width="2.6"/>' +
        '<circle cx="32" cy="35" r="16" fill="' + p[3] + '" stroke="' + p[1] + '" stroke-width="2"/>';
    }

    // 2D-блик сверху монеты
    var shine = unlocked
      ? '<path d="M18 28 A16 16 0 0 1 42 22" fill="none" stroke="' + p[2] + '" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>'
      : '';

    // Центральная 2D-иконка
    var strokeC = unlocked ? '#0c1015' : '#181d24';
    var fillC = p[5];
    var ico = '';
    if (icon === 'trophy') {
      ico = '<path d="M24 25h16v6a8 8 0 0 1-16 0v-6zm8 14v5m-5 2h10" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2" stroke-linecap="round"/>';
    } else if (icon === 'crown') {
      ico = '<path d="M20 43 L22 28 L27 34 L32 25 L37 34 L42 28 L44 43 Z" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2" stroke-linejoin="round"/>';
    } else if (icon === 'skull') {
      ico = '<circle cx="32" cy="32" r="8.5" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2"/><rect x="27" y="39" width="10" height="5" rx="1" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="1.8"/><circle cx="28.8" cy="32" r="2" fill="' + strokeC + '"/><circle cx="35.2" cy="32" r="2" fill="' + strokeC + '"/>';
    } else if (icon === 'star' || icon === 'badge') {
      ico = '<polygon points="32,22 35.5,30 44,30.5 37.5,36 39.5,44.5 32,40 24.5,44.5 26.5,36 20,30.5 28.5,30" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2" stroke-linejoin="round"/>';
    } else if (icon === 'bolt') {
      ico = '<polygon points="34,22 23,37 31,37 29,48 41,33 33,33" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2" stroke-linejoin="round"/>';
    } else if (icon === 'shield') {
      ico = '<path d="M32 23 L42 27 L40 39 L32 46 L24 39 L22 27 Z" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2"/>';
    } else if (icon === 'wing') {
      ico = '<path d="M20 39 C22 29 31 25 44 25 C40 31 38 35 42 40 C34 38 28 40 20 44 Z" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2" stroke-linejoin="round"/>';
    } else if (icon === 'fire' || icon === 'flame') {
      ico = '<path d="M33 22 C34 28 25 30 25 37 C25 42 28 46 32 46 C37 46 40 42 40 37 C40 32 37 26 33 22 Z" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2"/>';
    } else if (icon === 'coin') {
      ico = '<circle cx="32" cy="35" r="9.5" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2"/><text x="32" y="39.5" text-anchor="middle" font-size="13" font-weight="900" fill="' + strokeC + '">$</text>';
    } else if (icon === 'car') {
      ico = '<rect x="21" y="32" width="22" height="9" rx="3" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2"/><path d="M24 32 L27 26 L37 26 L40 32 Z" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2"/><circle cx="26" cy="42" r="2.8" fill="' + strokeC + '"/><circle cx="38" cy="42" r="2.8" fill="' + strokeC + '"/>';
    } else if (icon === 'wrench') {
      ico = '<path d="M38 25a6 6 0 0 0-7 7l-7 7 3 3 7-7a6 6 0 0 0 7-7l-3 3-3-3 3-3z" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="1.8" stroke-linejoin="round"/>';
    } else if (icon === 'stopwatch') {
      ico = '<circle cx="32" cy="36" r="9.5" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2"/><path d="M29 24h6M32 24v2.5M32 36l4-4M32 36v-5" stroke="' + strokeC + '" stroke-width="2.1" stroke-linecap="round"/>';
    } else if (icon === 'drift') {
      ico = '<path d="M21 43 C23 34 31 35 33 27 C34 24 38 23 42 25" fill="none" stroke="' + strokeC + '" stroke-width="4.6" stroke-linecap="round"/><path d="M21 43 C23 34 31 35 33 27 C34 24 38 23 42 25" fill="none" stroke="' + fillC + '" stroke-width="2.2" stroke-linecap="round"/><path d="M27 45 C29 37 36 38 38 30 C39 28 42 27 44 28" fill="none" stroke="' + strokeC + '" stroke-width="4.2" stroke-linecap="round"/><path d="M27 45 C29 37 36 38 38 30 C39 28 42 27 44 28" fill="none" stroke="' + fillC + '" stroke-width="2" stroke-linecap="round"/>';
    } else if (icon === 'circuit') {
      ico = '<path d="M24 28 C24 23 40 23 40 29 C40 34 34 33 34 37 C34 41 42 42 38 45 C32 48 22 45 22 39 C22 34 28 35 28 31 C28 29 24 30 24 28 Z" fill="none" stroke="' + strokeC + '" stroke-width="5" stroke-linejoin="round"/><path d="M24 28 C24 23 40 23 40 29 C40 34 34 33 34 37 C34 41 42 42 38 45 C32 48 22 45 22 39 C22 34 28 35 28 31 C28 29 24 30 24 28 Z" fill="none" stroke="' + fillC + '" stroke-width="2.4" stroke-linejoin="round"/>';
    } else if (icon === 'medal') {
      ico = '<circle cx="32" cy="35" r="8" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2"/><text x="32" y="39" text-anchor="middle" font-size="11" font-weight="900" fill="' + strokeC + '">1</text>';
    } else {
      ico = '<path d="M25 24v22M25 25h15l-3 5 3 5H25" fill="' + fillC + '" stroke="' + strokeC + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
    }

    return '<svg class="ach-medal-svg" viewBox="0 0 64 64" width="' + sz + '" height="' + sz + '">' +
      ribbon + coinBase + shine + ico + '</svg>';
  }

  function getStarTarget(a, starLvl) {
    var lvl = Math.max(1, Math.min(MAX_STARS, starLvl || 1));
    var base = a.target || 1;
    if (a.stat === 'carsOwned') {
      if (base >= 10) return 10;
      return Math.min(10, Math.round(base + ((10 - base) * (lvl - 1)) / (MAX_STARS - 1)));
    }
    var prev = base;
    for (var k = 2; k <= lvl; k++) {
      var val = Math.max(prev + 1, Math.round(base * STAR_MULTS[k - 1]));
      if (a.stat === 'upgradesTotal') val = Math.min(150, val);
      prev = val;
    }
    return prev;
  }

  function calcEarnedStars(a) {
    var val = getStatValue(a.stat);
    var earned = 0;
    for (var lvl = 1; lvl <= MAX_STARS; lvl++) {
      if (val >= getStarTarget(a, lvl)) earned = lvl;
      else break;
    }
    var saved = (data.stars && data.stars[a.id]) ? Number(data.stars[a.id]) : (data.unlocked[a.id] ? 1 : 0);
    return Math.min(MAX_STARS, Math.max(earned, saved));
  }

  /* ACH_V201_POLISH_MARKER */
  /* ACH_V203_AUDIT_FIXES */
  function formatStarDesc(a, targetNum, isEn) {
    var raw = isEn ? a.descEn : a.descRu;
    var baseStr = String(a.target);
    var targStr = String(targetNum);
    if (targStr === baseStr) return raw;
    if (baseStr === '1' && /(?:1-м|1-е|1st)/i.test(raw)) {
      return raw + ' (\u00d7' + targStr + ')';
    }
    var numRe = new RegExp('(^|[^0-9x×-])' + baseStr + '(?![0-9%-]|st\\b|nd\\b|rd\\b|th\\b)', 'i');
    if (numRe.test(raw)) {
      return raw.replace(numRe, '$1' + targStr);
    }
    if (raw.indexOf(baseStr) !== -1) return raw.replace(baseStr, targStr);
    return raw + ' (\u00d7' + targStr + ')';
  }

  function buildStarsHTML(earned) {
    var html = '<div class="ach-stars-row">';
    for (var i = 1; i <= MAX_STARS; i++) {
      html += '<span class="ach-star' + (i <= earned ? ' on' : '') + '">★</span>';
    }
    html += '<span class="ach-star-badge">' + earned + '/' + MAX_STARS + '</span>';
    html += '</div>';
    return html;
  }


  /* ACH_CLAIM_REWARDS_V200_START */
  var TIER_BASE_REWARD = {
    bronze: 60,
    silver: 110,
    gold:   180,
    epic:   280,
    legend: 420
  };

  function getStarReward(tier, starLvl) {
    var base = TIER_BASE_REWARD[tier] || 60;
    var lvl = Math.max(1, Math.min(MAX_STARS, starLvl || 1));
    var raw = base * (1 + (lvl - 1) * 0.45);
    return Math.max(25, Math.round(raw / 5) * 5);
  }

  function getClaimedStars(id) {
    if (!data.claimedStars || typeof data.claimedStars !== 'object') data.claimedStars = {};
    var v = Number(data.claimedStars[id]) || 0;
    return Math.max(0, Math.min(MAX_STARS, v));
  }

  function getUnclaimedInfoForAch(a) {
    var earned = calcEarnedStars(a);
    var claimed = Math.min(earned, getClaimedStars(a.id));
    var pendingStars = Math.max(0, earned - claimed);
    var cash = 0;
    for (var lvl = claimed + 1; lvl <= earned; lvl++) {
      cash += getStarReward(a.tier, lvl);
    }
    return {
      earned: earned,
      claimed: claimed,
      pendingStars: pendingStars,
      cash: cash
    };
  }

  function getTotalUnclaimed() {
    var count = 0;
    var cash = 0;
    var firstPage = -1;
    for (var i = 0; i < LIST.length; i++) {
      var info = getUnclaimedInfoForAch(LIST[i]);
      if (info.pendingStars > 0 && info.cash > 0) {
        count += info.pendingStars;
        cash += info.cash;
        if (firstPage === -1) firstPage = Math.floor(i / PER_PAGE);
      }
    }
    return { count: count, cash: cash, firstPage: firstPage };
  }

  /* ACH_V202_INTEGRATED_BADGE_MARKER */
  var _lastBadgeKey = '';
  function syncMenuRewardBadge() {
    var badge = document.getElementById('achRewardBadge');
    var btn = document.getElementById('btnOpenAchievements');
    if (!badge) return;
    var sum = getTotalUnclaimed();
    var show = (sum.count > 0 && sum.cash > 0);
    var key = sum.count + '_' + sum.cash + '_' + (show ? 1 : 0);
    if (key === _lastBadgeKey && btn && btn.classList.contains('has-ach-badge') === show) return;
    _lastBadgeKey = key;
    if (show) {
      var cashLbl = sum.cash >= 10000
        ? ((sum.cash / 1000).toFixed(1).replace(/\.0$/, '') + 'k')
        : String(sum.cash);
      badge.textContent = '+' + cashLbl + '$';
      badge.classList.remove('hidden');
      if (btn) btn.classList.add('has-menu-badge', 'has-ach-badge');
    } else {
      badge.textContent = '';
      badge.classList.add('hidden');
      if (btn) btn.classList.remove('has-menu-badge', 'has-ach-badge');
    }
  }

  function refreshShopNewCarDotAfterClaim() {
    if (typeof window._syncShopNewCarBadge === 'function') {
      try { window._syncShopNewCarBadge(); return; } catch (e) {}
    }
    var sd = window.SDK && window.SDK.saveData;
    var cfg = window.CONFIG;
    var badge = document.getElementById('shopNewCarBadge');
    var btn = document.getElementById('btnOpenShop');
    if (!sd || !cfg || !cfg.CARS || !badge) return;
    var owned = Array.isArray(sd.ownedCars) ? sd.ownedCars : [];
    var money = Number(sd.money) || 0;
    var canBuyNew = false;
    for (var i = 0; i < cfg.CARS.length; i++) {
      var c = cfg.CARS[i];
      if (c && c.price > 0 && owned.indexOf(c.id) === -1 && money >= c.price) {
        canBuyNew = true;
        break;
      }
    }
    badge.classList.toggle('hidden', !canBuyNew);
    if (btn) {
      btn.classList.toggle('has-menu-badge', canBuyNew);
      btn.classList.toggle('has-shop-badge', canBuyNew);
    }
  }
  function creditAchCash(amount) {
    var cash = Math.max(0, Math.round(Number(amount) || 0));
    if (cash <= 0) return;
    if (window.SDK && window.SDK.saveData) {
      window.SDK.saveData.money = Math.max(0, Math.floor(Number(window.SDK.saveData.money) || 0)) + cash;
      if (typeof window.SDK.saveAll === 'function') {
        try { window.SDK.saveAll(); } catch (e) {}
      }
      var mStr = String(window.SDK.saveData.money);
      var moneyIds = ['menuMoney', 'careerMoney', 'shopMoney', 'circuitMoney'];
      for (var mi = 0; mi < moneyIds.length; mi++) {
        var mel = document.getElementById(moneyIds[mi]);
        if (mel) mel.textContent = mStr;
      }
      refreshShopNewCarDotAfterClaim();
    }
    if (window.AUDIO) {
      try {
        if (window.AUDIO.unlock) window.AUDIO.unlock();
        if (window.AUDIO.playCash) window.AUDIO.playCash(0.26);
        else if (window.AUDIO.playPickup) window.AUDIO.playPickup();
      } catch (e) {}
    }
  }

  function claimOne(achId) {
    if (!achId) return 0;
    var targetAch = null;
    for (var i = 0; i < LIST.length; i++) {
      if (LIST[i].id === achId) { targetAch = LIST[i]; break; }
    }
    if (!targetAch) return 0;
    var info = getUnclaimedInfoForAch(targetAch);
    if (info.pendingStars <= 0 || info.cash <= 0) return 0;
    if (!data.stars) data.stars = {};
    if (!data.claimedStars) data.claimedStars = {};
    data.stars[targetAch.id] = Math.max(Number(data.stars[targetAch.id]) || 0, info.earned);
    data.unlocked[targetAch.id] = true;
    data.claimedStars[targetAch.id] = info.earned;
    save();
    creditAchCash(info.cash);
    _lastBadgeKey = '';
    syncMenuRewardBadge();
    renderUI();
    return info.cash;
  }

  function claimAll() {
    if (!data.stars) data.stars = {};
    if (!data.claimedStars) data.claimedStars = {};
    var totalCash = 0;
    for (var i = 0; i < LIST.length; i++) {
      var a = LIST[i];
      var info = getUnclaimedInfoForAch(a);
      if (info.pendingStars > 0 && info.cash > 0) {
        data.stars[a.id] = Math.max(Number(data.stars[a.id]) || 0, info.earned);
        data.unlocked[a.id] = true;
        data.claimedStars[a.id] = info.earned;
        totalCash += info.cash;
      }
    }
    if (totalCash <= 0) return 0;
    save();
    creditAchCash(totalCash);
    _lastBadgeKey = '';
    syncMenuRewardBadge();
    renderUI();
    return totalCash;
  }

  function openSmartPage() {
    check(true);
    var sum = getTotalUnclaimed();
    if (sum.firstPage >= 0) {
      var start = currentPage * PER_PAGE;
      var end = Math.min(LIST.length, start + PER_PAGE);
      var hasOnCurrent = false;
      for (var i = start; i < end; i++) {
        if (getUnclaimedInfoForAch(LIST[i]).pendingStars > 0) {
          hasOnCurrent = true;
          break;
        }
      }
      if (!hasOnCurrent) currentPage = sum.firstPage;
    }
    renderUI(true);
  }
  /* ACH_CLAIM_REWARDS_V200_END */

  function check(silent) {
    if (!data.stars) data.stars = {};
    var changed = false;
    for (var i = 0; i < LIST.length; i++) {
      var a = LIST[i];
      var prev = data.stars[a.id] || (data.unlocked[a.id] ? 1 : 0);
      var now = calcEarnedStars(a);
      if (now > prev) {
        data.stars[a.id] = now;
        data.unlocked[a.id] = true;
        changed = true;
        if (!silent) {
          var toastCash = 0;
          for (var tLvl = prev + 1; tLvl <= now; tLvl++) toastCash += getStarReward(a.tier, tLvl);
          enqueueToast({
            tier: a.tier,
            icon: a.icon,
            cash: toastCash,
            ru: a.ru + ' (\u2605' + now + '/' + MAX_STARS + ')',
            en: a.en + ' (\u2605' + now + '/' + MAX_STARS + ')',
            descRu: formatStarDesc(a, getStarTarget(a, now), false),
            descEn: formatStarDesc(a, getStarTarget(a, now), true)
          });
        }
      }
    }
    if (changed) { save(); _lastBadgeKey = ''; }
    syncMenuRewardBadge();
  }

  function addStat(key, amount) {
    if (typeof data.stats[key] !== 'number') data.stats[key] = 0;
    data.stats[key] += (amount || 1);
    save();
    check();
  }

  function recordWinStreak(isWin) {
    if (isWin) {
      data.stats.curStreak = (data.stats.curStreak || 0) + 1;
      if (data.stats.curStreak > (data.stats.bestStreak || 0)) {
        data.stats.bestStreak = data.stats.curStreak;
      }
    } else {
      data.stats.curStreak = 0;
    }
    save();
    check();
  }

  function totalPages() {
    return Math.ceil(LIST.length / PER_PAGE);
  }

  function changePage(delta) {
    var tp = totalPages();
    currentPage = (currentPage + delta + tp) % tp;
    renderUI(true);
  }

  function renderUI(resetScroll) {
    check(true);
    syncMenuRewardBadge();
    var grid = document.getElementById('achievementsList');
    var counter = document.getElementById('achCounterText');
    var pageLbl = document.getElementById('achPageLabel');
    if (!grid) return;

    var isEn = window.LANG && window.LANG.current === 'en';
    var unlockedCount = 0;
    var totalStarsEarned = 0;
    var maxStarsAll = LIST.length * MAX_STARS;
    for (var k = 0; k < LIST.length; k++) {
      var stK = calcEarnedStars(LIST[k]);
      if (stK > 0) unlockedCount++;
      totalStarsEarned += stK;
    }

    if (counter) {
      counter.textContent = (isEn ? 'Medals: ' : '\u041c\u0435\u0434\u0430\u043b\u0438: ') + unlockedCount + ' / ' + LIST.length +
        '  \u2022  \u2605 ' + totalStarsEarned + ' / ' + maxStarsAll;
    }

    var claimBar = document.getElementById('achClaimBar');
    var claimSumEl = document.getElementById('achClaimSummary');
    var btnAll = document.getElementById('btnAchClaimAll');
    var unclaimed = getTotalUnclaimed();
    if (claimBar) {
      if (unclaimed.count > 0 && unclaimed.cash > 0) {
        claimBar.classList.remove('hidden');
        if (claimSumEl) {
          claimSumEl.textContent = (isEn ? 'Ready: +' : '\u0413\u043e\u0442\u043e\u0432\u043e: +') + unclaimed.cash + '$ (' + unclaimed.count + ')';
        }
        if (btnAll) {
          btnAll.textContent = isEn ? 'CLAIM ALL' : '\u0417\u0410\u0411\u0420\u0410\u0422\u042c \u0412\u0421\u0401';
          btnAll.onclick = function () { claimAll(); };
        }
      } else {
        claimBar.classList.add('hidden');
      }
    }

    if (pageLbl) {
      var pTitle = isEn ? PAGE_TITLES_EN[currentPage] : PAGE_TITLES_RU[currentPage];
      pageLbl.textContent = pTitle + '  (' + (currentPage + 1) + '/' + totalPages() + ')';
    }

    var _prevAchScrollTop = resetScroll ? 0 : (grid.scrollTop || 0);
    grid.innerHTML = '';
    var start = currentPage * PER_PAGE;
    var end = Math.min(LIST.length, start + PER_PAGE);

    for (var i = start; i < end; i++) {
      var a = LIST[i];
      var info = getUnclaimedInfoForAch(a);
      var starsEarned = info.earned;
      var isMaxed = starsEarned >= MAX_STARS;
      var nextLvl = isMaxed ? MAX_STARS : (starsEarned + 1);
      var nextTarget = getStarTarget(a, nextLvl);
      var nextReward = getStarReward(a.tier, nextLvl);
      var curVal = getStatValue(a.stat);
      var shownCur = isMaxed ? nextTarget : Math.min(nextTarget, curVal);
      var pct = isMaxed ? 100 : Math.min(100, Math.round((shownCur / Math.max(1, nextTarget)) * 100));
      var done = starsEarned > 0;
      var canClaim = info.pendingStars > 0 && info.cash > 0;

      var rightRewardHtml = '';
      if (canClaim) {
        rightRewardHtml =
          '<div class="ach-claim-row">' +
            '<button type="button" class="btn btn-sm btn-buy ach-claim-btn" data-ach-claim="' + a.id + '">' +
              (isEn ? 'CLAIM +' : '\u0417\u0410\u0411\u0420\u0410\u0422\u042c +') + info.cash + '$' +
            '</button>' +
          '</div>';
      } else if (!isMaxed) {
        rightRewardHtml =
          '<div class="ach-next-reward">' +
            (isEn ? 'Reward: +' : '\u041d\u0430\u0433\u0440\u0430\u0434\u0430: +') + nextReward + '$' +
          '</div>';
      } else {
        rightRewardHtml =
          '<div class="ach-next-reward ach-claimed-done">' +
            (isEn ? 'All rewards claimed \u2713' : '\u0412\u0441\u0435 \u043d\u0430\u0433\u0440\u0430\u0434\u044b \u043f\u043e\u043b\u0443\u0447\u0435\u043d\u044b \u2713') +
          '</div>';
      }

      var card = document.createElement('div');
      card.className = 'ach-card ' + (done ? 'unlocked tier-' + a.tier : 'locked') +
        (isMaxed ? ' max-stars' : '') + (canClaim ? ' ach-claimable' : '');
      card.innerHTML =
        '<div class="ach-ico-wrap">' + buildMedalSVG(a.tier, a.icon, done, 54) + '</div>' +
        '<div class="ach-body">' +
          '<div class="ach-title">' + (isEn ? a.en : a.ru) + '</div>' +
          buildStarsHTML(starsEarned) +
          '<div class="ach-desc">' + formatStarDesc(a, nextTarget, isEn) + '</div>' +
          '<div class="ach-prog-row">' +
            '<div class="ach-prog-bar"><div class="ach-prog-fill" style="width:' + pct + '%"></div></div>' +
            '<span class="ach-prog-num">' + shownCur + '/' + nextTarget + '</span>' +
          '</div>' +
          rightRewardHtml +
        '</div>';
      grid.appendChild(card);
    }

    var btns = grid.querySelectorAll('[data-ach-claim]');
    for (var bi = 0; bi < btns.length; bi++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          claimOne(btn.getAttribute('data-ach-claim'));
        });
      })(btns[bi]);
    }
    grid.scrollTop = resetScroll ? 0 : _prevAchScrollTop;
  }
  function reset() {
    data = {
      stats: {
        races: 0, wins: 0, perfectWins: 0, podiums: 0,
        curStreak: 0, bestStreak: 0,
        ko: 0, policeKo: 0, overtakes: 0,
        jumps: 0, smashes: 0, pickups: 0,
        circuitRaces: 0, circuitMedals: 0, circuitGolds: 0,
        timeRecords: 0, drifts: 0, driftCash: 0,
      deadlyRaces: 0, deadlyPodiums: 0, deadlyWins: 0,
      deadlyKo: 0, heavyPoliceKo: 0, deadlyCleanWins: 0, deadlyStreak3: 0
      },
      unlocked: {},
      stars: {},
    claimedStars: {}
    };
    currentPage = 0;
    clearToast();
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('spark_racer_ach_v1');
    } catch (e) {}
    save();
    _lastBadgeKey = '';
    syncMenuRewardBadge();
    renderUI();
  }

  /* ACH_CLOUD_SYNC_V192 */
  function exportData() {
    return {
      stats: Object.assign({}, data.stats),
      unlocked: Object.assign({}, data.unlocked),
      stars: Object.assign({}, data.stars),
      claimedStars: Object.assign({}, data.claimedStars || {})
    };
  }

  function resetLocalOnly() {
    for (var k in data.stats) {
      data.stats[k] = 0;
    }
    data.unlocked = {};
    data.stars = {};
    data.claimedStars = {};
    currentPage = 0;
    clearToast();
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('spark_racer_ach_v1');
    } catch (e) {}
    save();
    _lastBadgeKey = '';
    syncMenuRewardBadge();
  }

  function importData(incoming) {
    if (!incoming || typeof incoming !== 'object') {
      resetLocalOnly();
      return;
    }
    for (var k0 in data.stats) {
      data.stats[k0] = 0;
    }
    if (incoming.stats && typeof incoming.stats === 'object') {
      for (var k in data.stats) {
        if (typeof incoming.stats[k] === 'number' && !isNaN(incoming.stats[k])) {
          data.stats[k] = Math.max(0, incoming.stats[k]);
        }
      }
    }
    data.unlocked = (incoming.unlocked && typeof incoming.unlocked === 'object') ? Object.assign({}, incoming.unlocked) : {};
    data.stars = (incoming.stars && typeof incoming.stars === 'object') ? Object.assign({}, incoming.stars) : {};
    data.claimedStars = (incoming.claimedStars && typeof incoming.claimedStars === 'object') ? Object.assign({}, incoming.claimedStars) : {};
    _lastBadgeKey = '';
    save();
    check(true);
  }

  load();
  check(true);

  window.ACHIEVEMENTS = {
    list: LIST,
    addStat: addStat,
    recordWinStreak: recordWinStreak,
    check: check,
    changePage: changePage,
    clearToast: clearToast,
    reset: reset,
    renderUI: renderUI,
    exportData: exportData,
    importData: importData,
    claimOne: claimOne,
    claimAll: claimAll,
    getUnclaimedSummary: getTotalUnclaimed,
    syncRewardBadge: syncMenuRewardBadge,
    openSmartPage: openSmartPage,
    getStats: function () { return Object.assign({}, data.stats); },
    resetLocalOnly: resetLocalOnly
  };
})();


/* ACH_STATS_TAB_V167_START */
(function () {
  var achActiveTab = 'medals';

  function readAchStats() {
    if (window.ACHIEVEMENTS && typeof window.ACHIEVEMENTS.getStats === 'function') {
      try {
        var gs = window.ACHIEVEMENTS.getStats();
        if (gs && typeof gs === 'object') return gs;
      } catch (e) {}
    }
    try {
      var raw = localStorage.getItem('spark_racer_ach_v2') || localStorage.getItem('spark_racer_ach_v1');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.stats && typeof parsed.stats === 'object') return parsed.stats;
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return {};
  }

  function renderAchStatsTab() {
    var listEl = document.getElementById('achStatsList');
    if (!listEl) return;
    var isRu = !window.LANG || window.LANG.current === 'ru';
    var st = readAchStats();
    var sd = (window.SDK && window.SDK.saveData) ? window.SDK.saveData : {};

    var races = Number(st.races) || 0;
    var wins = Number(st.wins) || 0;
    var winRate = races > 0 ? Math.round((wins / races) * 100) + '%' : '0%';
    var podiums = Number(st.podiums) || 0;
    var perfectWins = Number(st.perfectWins) || 0;
    var ko = Number(st.ko) || 0;
    var policeKo = Number(st.policeKo) || 0;
    var heavyPoliceKo = Number(st.heavyPoliceKo) || 0;
    var overtakes = Number(st.overtakes) || 0;
    var jumps = Number(st.jumps) || 0;
    var smashes = Number(st.smashes) || 0;
    var drifts = Number(st.drifts) || 0;
    var driftCash = Number(st.driftCash) || 0;
    var pickups = Number(st.pickups) || 0;
    var deadlyRaces = Number(st.deadlyRaces) || 0;
    var deadlyWins = Number(st.deadlyWins) || 0;
    var circuitRaces = Number(st.circuitRaces) || 0;
    var circuitGolds = Number(st.circuitGolds) || 0;
    var ownedCars = Array.isArray(sd.ownedCars) ? sd.ownedCars.length : 1;
    var totalCars = (window.CONFIG && window.CONFIG.CARS) ? window.CONFIG.CARS.length : 10;
    var maxDiff = (window.SDK && window.SDK.getMaxTrackDiff) ? window.SDK.getMaxTrackDiff() : 1;
    var totalUpg = (window.SDK && window.SDK.getTotalUpgradesCount) ? window.SDK.getTotalUpgradesCount() : 0;

    var rows = [
      { ru: 'Всего заездов (Карьера)', en: 'Total races (Career)', val: String(races), cls: '' },
      { ru: 'Побед (1-е место)', en: 'Wins (1st place)', val: wins + ' (' + winRate + ')', cls: 'gold' },
      { ru: 'Подиумов (Топ-3)', en: 'Podiums (Top-3)', val: String(podiums), cls: '' },
      { ru: 'Чистых побед (≥80% HP)', en: 'Clean wins (≥80% HP)', val: String(perfectWins), cls: '' },
      { ru: 'Уничтожено соперников (KO)', en: 'Rivals wrecked (KO)', val: String(ko), cls: 'red' },
      { ru: 'Уничтожено полиции', en: 'Police wrecked', val: String(policeKo), cls: 'blue' },
      { ru: 'Тяжёлых пикапов полиции выбито', en: 'Police 2 pickups KO', val: String(heavyPoliceKo), cls: 'blue' },
      { ru: 'Обгонов на трассе', en: 'Overtakes', val: String(overtakes), cls: '' },
      { ru: 'Дрифтов / доход с дрифта', en: 'Drifts / drift cash', val: drifts + ' / +' + driftCash + '$', cls: 'gold' },
      { ru: 'Прыжков с трамплинов', en: 'Ramp jumps', val: String(jumps), cls: '' },
      { ru: 'Снесено препятствий', en: 'Obstacles smashed', val: String(smashes), cls: '' },
      { ru: 'Собрано бонусов', en: 'Pickups collected', val: String(pickups), cls: '' },
      { ru: 'Смертельный: заезды / победы', en: 'Deadly: races / wins', val: deadlyRaces + ' / ' + deadlyWins, cls: 'red' },
      { ru: 'Кольцо: заезды / золото', en: 'Circuit: races / golds', val: circuitRaces + ' / ' + circuitGolds, cls: 'gold' },
      { ru: 'Гараж: авто / тюнинг / макс. x', en: 'Garage: cars / tuning / max x', val: ownedCars + '/' + totalCars + ' • ' + totalUpg + ' • x' + maxDiff, cls: '' }
    ];

    listEl.innerHTML = rows.map(function (r) {
      return '<div class="ach-stat-row">' +
        '<span class="ach-stat-label">' + (isRu ? r.ru : r.en) + '</span>' +
        '<span class="ach-stat-val ' + (r.cls || '') + '">' + r.val + '</span>' +
      '</div>';
    }).join('');
  }

  function syncAchTabsUI() {
    var isRu = !window.LANG || window.LANG.current === 'ru';
    var bMed = document.getElementById('btnAchTabMedals');
    var bSt = document.getElementById('btnAchTabStats');
    var pMed = document.getElementById('achTabMedalsPane');
    var pSt = document.getElementById('achTabStatsPane');
    if (bMed) {
      bMed.textContent = isRu ? 'МЕДАЛИ' : 'MEDALS';
      bMed.classList.toggle('active', achActiveTab === 'medals');
    }
    if (bSt) {
      bSt.textContent = isRu ? 'СТАТИСТИКА' : 'STATS';
      bSt.classList.toggle('active', achActiveTab === 'stats');
    }
    if (pMed) pMed.classList.toggle('hidden', achActiveTab !== 'medals');
    if (pSt) pSt.classList.toggle('hidden', achActiveTab !== 'stats');
    if (achActiveTab === 'stats') {
      renderAchStatsTab();
      var _stEl = document.getElementById('achStatsList');
      if (_stEl) _stEl.scrollTop = 0;
    }
  }

  function bindAchTabs() {
    var bMed = document.getElementById('btnAchTabMedals');
    var bSt = document.getElementById('btnAchTabStats');
    var bOpen = document.getElementById('btnOpenAchievements');
    if (bMed && !bMed._v167Bound) {
      bMed._v167Bound = true;
      bMed.addEventListener('click', function () {
        if (achActiveTab === 'medals') return;
        if (window.AUDIO) { try { window.AUDIO.unlock(); window.AUDIO.playClick(); } catch (e) {} }
        achActiveTab = 'medals';
        syncAchTabsUI();
        if (window.ACHIEVEMENTS && window.ACHIEVEMENTS.syncRewardBadge) window.ACHIEVEMENTS.syncRewardBadge();
      });
    }
    if (bSt && !bSt._v167Bound) {
      bSt._v167Bound = true;
      bSt.addEventListener('click', function () {
        if (achActiveTab === 'stats') return;
        if (window.AUDIO) { try { window.AUDIO.unlock(); window.AUDIO.playClick(); } catch (e) {} }
        achActiveTab = 'stats';
        syncAchTabsUI();
      });
    }
    if (bOpen && !bOpen._v167StatsBound) {
      bOpen._v167StatsBound = true;
      bOpen.addEventListener('click', function () {
        achActiveTab = 'medals';
        syncAchTabsUI();
      });
    }
    syncAchTabsUI();
  }

  if (window.ACHIEVEMENTS) {
    window.ACHIEVEMENTS.renderStatsUI = renderAchStatsTab;
    window.ACHIEVEMENTS.syncTabsUI = syncAchTabsUI;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindAchTabs);
  } else {
    bindAchTabs();
  }
})();
/* ACH_STATS_TAB_V167_END */

/* ACH_BADGE_BOOT_V200 */
(function () {
  function _bootAchBadge() {
    if (window.ACHIEVEMENTS && window.ACHIEVEMENTS.syncRewardBadge) {
      window.ACHIEVEMENTS.syncRewardBadge();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootAchBadge);
  else _bootAchBadge();
  setTimeout(_bootAchBadge, 450);
})();
