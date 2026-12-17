window.ASSETS = {
  images: {},
  patterns: {},
  readyCount: 0,
  totalCount: 0,

  manifest: {
    // 10 машин + тюнингованная машина
    car_01_hatchback: 'assets/cars/car_01_hatchback.png',
    car_02_muscle: 'assets/cars/car_02_muscle.png',
    car_03_drift: 'assets/cars/car_03_drift.png',
    car_04_rally: 'assets/cars/car_04_rally.png',
    car_05_pickup: 'assets/cars/car_05_pickup.png',
    car_06_police: 'assets/cars/car_06_police.png',
    car_06_police_2: 'assets/cars/car_06_police_2.png',
    car_07_supercar: 'assets/cars/car_07_supercar.png',
    car_08_buggy: 'assets/cars/car_08_buggy.png',
    car_09_formula: 'assets/cars/car_09_formula.png',
    car_10_monster: 'assets/cars/car_10_monster.png',
    car_tuner: 'assets/cars/car_tuner.png',

    // 4 препятствия
    obs_cone: 'assets/obstacles/cone.png',
    obs_barrier: 'assets/obstacles/barrier.png',
    obs_tire: 'assets/obstacles/tire.png',
    obs_barrel: 'assets/obstacles/barrel.png',

    // 3 бонуса
    pk_money: 'assets/pickups/cash.png',
    pk_nitro: 'assets/pickups/nitro.png',
    pk_repair: 'assets/pickups/wrench.png',

    // 4 элемента трассы
    env_oil: 'assets/environment/oil.png',
    env_rocks: 'assets/environment/rocks.png',
    env_finish: 'assets/environment/finish.png',
    env_ramp: 'assets/environment/ramp.png',

    // 5 спрайтов ям/обрывов под каждый биом
    gap_forest: 'assets/environment/gap_forest.png',
    gap_desert: 'assets/environment/gap_desert.png',
    gap_winter: 'assets/environment/gap_winter.png',
    gap_city: 'assets/environment/gap_city.png',
    gap_volcano: 'assets/environment/gap_volcano.png',

    // 10 объектов декора по биомам (по 2 на каждый биом)
    dec_forest: 'assets/environment/tree_forest.png',
    dec_forest_2: 'assets/environment/rock_forest.png',
    dec_desert: 'assets/environment/cactus_desert.png',
    dec_desert_2: 'assets/environment/rock_desert.png',
    dec_winter: 'assets/environment/pine_winter.png',
    dec_winter_2: 'assets/environment/ice_winter.png',
    dec_city: 'assets/environment/building_city.png',
    dec_city_2: 'assets/environment/building_city_2.png',
    dec_volcano: 'assets/environment/volcano_rock.png',
    dec_volcano_2: 'assets/environment/lava_volcano.png',

    // 6 бесшовных текстур
    tex_road: 'assets/textures/road_asphalt.jpg',
    tex_forest: 'assets/textures/ground_forest.jpg',
    tex_desert: 'assets/textures/ground_desert.jpg',
    tex_winter: 'assets/textures/ground_winter.jpg',
    tex_city: 'assets/textures/ground_city.jpg',
    tex_volcano: 'assets/textures/ground_volcano.jpg',

    // UI
    ui_bg: 'assets/ui/menu_bg.jpg',
    ui_logo: 'assets/ui/logo.png'
  },

  init: function (onProgress, onAllLoaded) {
    var keys = Object.keys(this.manifest);
    this.totalCount = keys.length;
    this.readyCount = 0;
    var self = this;

    function handleOne(key) {
      self.readyCount++;
      if (onProgress) onProgress(self.readyCount, self.totalCount, key);
      if (self.readyCount >= self.totalCount && onAllLoaded) {
        onAllLoaded();
      }
    }

    keys.forEach(function (key) {
      var img = new Image();
      img.onload = function () { handleOne(key); };
      img.onerror = function () { handleOne(key); };
      img.src = self.manifest[key];
      self.images[key] = img;
    });
  },

  get: function (key) {
    var img = this.images[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  },

  getPattern: function (ctx, key) {
    if (this.patterns[key]) return this.patterns[key];
    var img = this.get(key);
    if (!img) return null;
    try {
      var pat = ctx.createPattern(img, 'repeat');
      this.patterns[key] = pat;
      return pat;
    } catch (e) {
      return null;
    }
  }
};