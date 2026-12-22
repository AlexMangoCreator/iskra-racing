window.CONFIG = {
  CARS: [
    // Баланс: Ле-Ман самый быстрый (680), внедорожники/монстр крепче и мощнее в таране, но медленнее по максималке
    { id: 'hatch',   tier: 0, bodyType: 'hatch',   sprite: 'car_01_hatchback', nameRu: 'Красный Хэтчбек', nameEn: 'Red Hatchback',   color: '#e74c3c', price: 0,     maxSpeed: 400, maxHp: 90,  ramMult: 1.00, smashObstacles: false },
    { id: 'street',  tier: 1, bodyType: 'street',  sprite: 'car_03_drift',     nameRu: 'Дрифт-Купе',      nameEn: 'Drift Coupe',     color: '#3498db', price: 1200,   maxSpeed: 450, maxHp: 100, ramMult: 1.05, smashObstacles: false },
    { id: 'pickup',  tier: 2, bodyType: 'pickup',  sprite: 'car_05_pickup',    nameRu: 'Бронепикап',      nameEn: 'Armored Pickup',  color: '#2ecc71', price: 3500,  maxSpeed: 460, maxHp: 175, ramMult: 1.45, smashObstacles: false },
    { id: 'muscle',  tier: 3, bodyType: 'muscle',  sprite: 'car_02_muscle',    nameRu: 'Маслкар V8',      nameEn: 'Muscle V8',       color: '#f1c40f', price: 7000,  maxSpeed: 510, maxHp: 150, ramMult: 1.35, smashObstacles: false },
    { id: 'police',  tier: 4, bodyType: 'gt',      sprite: 'car_tuner',        nameRu: 'Карбон RS',       nameEn: 'Carbon RS',       color: '#a32638', price: 12000,  maxSpeed: 570, maxHp: 140, ramMult: 1.25, smashObstacles: false },
    { id: 'suv',     tier: 5, bodyType: 'suv',     sprite: 'car_04_rally',     nameRu: 'Ралли-Болид',     nameEn: 'Rally Racer',     color: '#e67e22', price: 18500,  maxSpeed: 550, maxHp: 215, ramMult: 1.60, smashObstacles: false },
    { id: 'gt',      tier: 6, bodyType: 'gt',      sprite: 'car_07_supercar',  nameRu: 'Суперкар GT',     nameEn: 'Supercar GT',     color: '#9b59b6', price: 27000,  maxSpeed: 625, maxHp: 155, ramMult: 1.30, smashObstacles: false },
    { id: 'armored', tier: 7, bodyType: 'armored', sprite: 'car_09_formula',   nameRu: 'Прототип Ле-Ман', nameEn: 'Le Mans Proto',   color: '#ff4757', price: 38000, maxSpeed: 680, maxHp: 170, ramMult: 1.30, smashObstacles: false },
    { id: 'buggy',   tier: 8, bodyType: 'buggy',   sprite: 'car_08_buggy',     nameRu: 'Песчаный Хищник', nameEn: 'Sand Predator',   color: '#ff6b4a', price: 52000, maxSpeed: 540, maxHp: 265, ramMult: 1.90, smashObstacles: false },
    { id: 'monster', tier: 9, bodyType: 'monster', sprite: 'car_10_monster',   nameRu: 'Монстр-Трак',     nameEn: 'Monster Truck',   color: '#f1c40f', price: 83000, maxSpeed: 510, maxHp: 370, ramMult: 2.40, smashObstacles: true }
  ],

  /* YANDEX_ECON_V208 */
  UPGRADES: {
    MAX_LEVEL: 5,
    speed: { basePrice: 180, stepPrice: 180, bonusPerLvl: 14 },
    hp:    { basePrice: 150, stepPrice: 150, bonusPerLvl: 18 },
    nitro: { basePrice: 160, stepPrice: 160, bonusPerLvl: 22 }
  },

  REPAIR: {
    MIN_HP_RATIO_TO_RACE: 0.20,
    SEVERE_HP_RATIO: 0.20,
    BASE_FULL_COST: 30,
    TIER_FULL_COST: 20
  },

  PLAYER: {
    ACCEL: 485,
    BRAKE: 540,
    FRICTION: 1.5,
    TURN_SPEED: 2.85,
    DRIFT_GRIP: 0.84,
    NITRO_BONUS: 195,
    NITRO_DRAIN: 38,
    NITRO_REGEN: 15,
    CRIT_HP_RATIO: 0.25,
    CRIT_SPEED_MULT: 0.80
  },

  BOTS: {
    COUNT: 3,
    CRIT_SPEED_MULT: 0.55,
    COLORS: ['#3498db', '#9b59b6', '#f1c40f', '#1abc9c', '#e67e22', '#e84393', '#00cec9']
  },

  COMBAT: {
    CAR_RADIUS: 34,
    MIN_IMPACT_SPEED: 85,
    DAMAGE_MULT: 0.14,
    NITRO_DAMAGE_BONUS: 1.8,
    BOUNCE_FORCE: 230
  },

  CAMERA: {
    LOOK_AHEAD: 0.22,
    SMOOTHNESS: 7.0,
    PLAYER_SCREEN_Y: 0.70,
    WIDE_ZOOM: 1.35,
    PORTRAIT_ZOOM: 1.05,
    SPEED_ZOOM_OUT: 0.12
  },

  PICKUPS: {
    MONEY_AMOUNT: 25,
    REPAIR_AMOUNT: 35,
    NITRO_AMOUNT: 50
  },

  ECONOMY: {
    PLACE_MONEY: [220, 110, 45, 0, 0],
    PLACE_REP:   [50,  25,  10, 0, 0],
    KO_BOT_MONEY: 40,
    KO_BOT_REP: 15
  },

  ADS: {
    USE_PRELOADER: false,              // Не показываем preloader на старте, чтобы не ухудшать удержание новых игроков
    USE_FULLSCREEN_ON_END: true,
    USE_STICKY_BANNER: false,
    FULLSCREEN_UNLOCK_REP: 0,
    FULLSCREEN_MIN_RACES_BETWEEN: 1,   // По рекомендации Пикабу Игр: показывать fullscreen не чаще раза в 2 завершённых заезда
    FULLSCREEN_COOLDOWN_SEC: 120,      // Интервал в 120 сек также контролируется Пикабу Игры SDK (canShow)
    POST_REWARDED_GRACE_SEC: 25        // Мягкая пауза 25 сек после Rewarded (x2 / ремонт), чтобы не показывать 2 рекламы подряд
  }
};
