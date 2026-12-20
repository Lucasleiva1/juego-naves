export const SPRITE_MANIFEST = {
  playerWhite: ["player_white_0", "player_white_1", "player_white_2"],
  playerGreen: ["player_green_0", "player_green_1", "player_green_2"],
  playerNova: ["player_nova_0.svg", "player_nova_1.svg", "player_nova_2.svg"],
  boss: ["boss_0", "boss_1", "boss_2"],
  enemies: {
    blue: ["enemy_blue_0", "enemy_blue_1", "enemy_blue_2", "enemy_blue_3", "enemy_blue_4"],
    red: ["enemy_red_0", "enemy_red_1", "enemy_red_2", "enemy_red_3", "enemy_red_4"],
    hornet: ["enemy_hornet_0", "enemy_hornet_1", "enemy_hornet_2", "enemy_hornet_3", "enemy_hornet_4"],
    purple: ["enemy_purple_0", "enemy_purple_1"],
    elite: ["enemy_elite_0", "enemy_elite_1"],
    krait: ["enemy_krait_0.svg", "enemy_krait_1.svg"],
    glacier: ["enemy_glacier_0.svg", "enemy_glacier_1.svg"],
    wraith: ["enemy_wraith_0.svg", "enemy_wraith_1.svg"],
    calavera: ["enemy_calavera_0", "enemy_calavera_1", "enemy_calavera_2"],
    hueso: ["enemy_hueso_0", "enemy_hueso_1"],
    segador: ["enemy_segador_0", "enemy_segador_1"],
  },
  projectiles: {
    blue: ["proj_blue_0", "proj_blue_1", "proj_blue_2"],
    fire: ["proj_fire_0", "proj_fire_1", "proj_fire_2"],
    orb: ["proj_orb_0", "proj_orb_1", "proj_orb_2"],
    pink: ["proj_pink_0", "proj_pink_1", "proj_pink_2"],
    pinkSm: ["proj_pink_sm_0", "proj_pink_sm_1", "proj_pink_sm_2"],
    acid: ["proj2_acid_0", "proj2_acid_1"],
    gold: ["proj2_gold_0", "proj2_gold_1"],
    red: ["proj_red_0", "proj_red_1"],
  },
  explosions: {
    fire: ["exp_fire_0", "exp_fire_1", "exp_fire_2", "exp_fire_3", "exp_fire_4"],
    blue: ["exp_blue_0", "exp_blue_1", "exp_blue_2", "exp_blue_3", "exp_blue_4", "exp_blue_5", "exp_blue_6"],
    spark: ["exp_spark_0", "exp_spark_1", "exp_spark_2", "exp_spark_3"],
    green: ["exp2_green_0", "exp2_green_1", "exp2_green_2", "exp2_green_3"],
  },
  pickups: {
    power: "pickup_power",
    speed: "pickup_speed",
    heart: "pickup_heart",
    energy: "pickup_energy",
    star: "pickup_star",
  },
  hud: {
    life: "life_icon",
    miniShip: ["mini_ship_0", "mini_ship_1", "mini_ship_2"],
    wing: ["wing_icon_0", "wing_icon_1"],
  },
};

function collectAllNames() {
  const names = new Set();
  const walk = (val) => {
    if (typeof val === "string") names.add(val);
    else if (Array.isArray(val)) val.forEach(walk);
    else if (val && typeof val === "object") Object.values(val).forEach(walk);
  };
  walk(SPRITE_MANIFEST);
  return [...names];
}

export async function loadAllSprites(onProgress) {
  const names = collectAllNames();
  const cache = {};
  let loaded = 0;

  await Promise.all(
    names.map(
      (name) =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            cache[name] = img;
            loaded++;
            if (onProgress) onProgress(loaded / names.length);
            resolve();
          };
          img.onerror = () => reject(new Error(`No se pudo cargar sprite: ${name}`));
          img.src = `assets/sprites/${name.includes(".") ? name : `${name}.png`}`;
        })
    )
  );

  return cache;
}
