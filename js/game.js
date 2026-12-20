import { loadAllSprites, SPRITE_MANIFEST } from "./assets.js";
import { sound } from "./audio.js";

const W = 720;
const H = 880;
const HIGHSCORE_KEY = "galactic_invaders_dx_scores_v1";

const SHIP_CONFIGS = {
  white: {
    name: "X-1 VALKYRIE",
    frames: SPRITE_MANIFEST.playerWhite,
    projFrames: SPRITE_MANIFEST.projectiles.blue,
    speed: 415,
    fireRate: 0.16,
    heavy: false,
    startShield: false,
    drawW: 54,
    drawH: 74,
    superName: "LANZA ORBITAL",
  },
  green: {
    name: "G-2 VIPER",
    frames: SPRITE_MANIFEST.playerGreen,
    projFrames: SPRITE_MANIFEST.projectiles.fire,
    speed: 355,
    fireRate: 0.19,
    heavy: true,
    startShield: true,
    drawW: 58,
    drawH: 58,
    superName: "TORMENTA EMP",
  },
  nova: {
    name: "N-3 NOVA",
    frames: SPRITE_MANIFEST.playerNova,
    projFrames: SPRITE_MANIFEST.projectiles.gold,
    speed: 390,
    fireRate: 0.145,
    heavy: false,
    startShield: true,
    drawW: 70,
    drawH: 70,
    superName: "LLUVIA FOTÓNICA",
  },
};

const ENEMY_TYPES = {
  blue: {
    frames: ["enemy_blue_0", "enemy_blue_1", "enemy_blue_2", "enemy_blue_3"],
    diveFrame: "enemy_blue_4",
    hp: 1,
    score: 100,
    w: 44,
    h: 40,
    proj: "orb",
  },
  red: {
    frames: ["enemy_red_0", "enemy_red_1", "enemy_red_2", "enemy_red_3"],
    diveFrame: "enemy_red_4",
    hp: 2,
    score: 150,
    w: 46,
    h: 38,
    proj: "pinkSm",
  },
  hornet: {
    frames: ["enemy_hornet_0", "enemy_hornet_1", "enemy_hornet_2"],
    diveFrame: "enemy_hornet_4",
    hp: 2,
    score: 250,
    w: 48,
    h: 44,
    proj: "pink",
  },
  purple: {
    frames: ["enemy_purple_0", "enemy_purple_1"],
    diveFrame: "enemy_purple_1",
    hp: 3,
    score: 350,
    w: 50,
    h: 44,
    proj: "pink",
  },
  elite: {
    frames: ["enemy_elite_0", "enemy_elite_1"],
    diveFrame: "enemy_elite_1",
    hp: 4,
    score: 500,
    w: 52,
    h: 48,
    proj: "fire",
  },
  krait: {
    frames: ["enemy_krait_0.svg", "enemy_krait_1.svg"],
    diveFrame: "enemy_krait_1.svg",
    hp: 2,
    score: 240,
    w: 50,
    h: 42,
    proj: "acid",
    fireMode: "spread",
    fireCooldown: 0.92,
    explosion: "green",
  },
  glacier: {
    frames: ["enemy_glacier_0.svg", "enemy_glacier_1.svg"],
    diveFrame: "enemy_glacier_1.svg",
    hp: 3,
    score: 360,
    w: 50,
    h: 46,
    proj: "acid",
    fireMode: "aimed",
    fireCooldown: 1.25,
    explosion: "green",
  },
  wraith: {
    frames: ["enemy_wraith_0.svg", "enemy_wraith_1.svg"],
    diveFrame: "enemy_wraith_1.svg",
    hp: 4,
    score: 520,
    w: 54,
    h: 48,
    proj: "gold",
    fireMode: "aimed",
    fireCooldown: 1.65,
    explosion: "blue",
  },
  // --- Sector 3: Osario Estelar (secuaces del Cráneo Titán) ---
  calavera: {
    frames: ["enemy_calavera_0", "enemy_calavera_1", "enemy_calavera_2"],
    diveFrame: "enemy_calavera_2",
    hp: 2,
    score: 220,
    w: 46,
    h: 37,
    proj: "red",
    fireCooldown: 1.05,
    explosion: "fire",
  },
  hueso: {
    frames: ["enemy_hueso_0", "enemy_hueso_1"],
    diveFrame: "enemy_hueso_1",
    hp: 3,
    score: 330,
    w: 50,
    h: 41,
    proj: "red",
    fireMode: "spread",
    fireCooldown: 1.0,
    explosion: "fire",
  },
  segador: {
    frames: ["enemy_segador_0", "enemy_segador_1"],
    diveFrame: "enemy_segador_1",
    hp: 4,
    score: 520,
    w: 54,
    h: 44,
    proj: "red",
    fireMode: "aimed",
    fireCooldown: 1.45,
    explosion: "fire",
  },
};

// Sectores: 1 = Invasión, 2 = Nebulosa Xeno, 3 = Osario Estelar (se repiten cada 9 oleadas)
const SECTOR_NAMES = {
  1: { title: "SECTOR 1 · INVASIÓN", color: "#2ce6ff" },
  2: { title: "SECTOR 2 · NEBULOSA XENO", color: "#38f294" },
  3: { title: "SECTOR 3 · OSARIO ESTELAR", color: "#ff7a4a" },
};

function sectorForWave(waveNum) {
  return (Math.floor((waveNum - 1) / 3) % 3) + 1;
}

const PICKUP_DEFS = [
  { type: "power", sprite: SPRITE_MANIFEST.pickups.power, label: "+PODER DE ARMA", color: "#44b6ff", weight: 28 },
  { type: "speed", sprite: SPRITE_MANIFEST.pickups.speed, label: "+TURBO CADENCIA", color: "#38f294", weight: 25 },
  { type: "energy", sprite: SPRITE_MANIFEST.pickups.energy, label: "ESCUDO + EMP", color: "#5be7ff", weight: 22 },
  { type: "star", sprite: SPRITE_MANIFEST.pickups.star, label: "FIEBRE x2 + DRONES", color: "#ffd447", weight: 16 },
  { type: "heart", sprite: SPRITE_MANIFEST.pickups.heart, label: "+1 VIDA EXTRA", color: "#ff4e7a", weight: 9 },
];

class GalacticInvadersGame {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;

    this.ui = {
      score: document.getElementById("hudScore"),
      high: document.getElementById("hudHigh"),
      wave: document.getElementById("hudWave"),
      lives: document.getElementById("hudLives"),
      btnAuto: document.getElementById("btnAutoFire"),
      btnMusic: document.getElementById("btnMusic"),
      musicVol: document.getElementById("musicVol"),
      btnMute: document.getElementById("btnMute"),
      btnPause: document.getElementById("btnPause"),
      loading: document.getElementById("loadingOverlay"),
      loadProgress: document.getElementById("loadProgress"),
      menu: document.getElementById("menuOverlay"),
      pause: document.getElementById("pauseOverlay"),
      gameOver: document.getElementById("gameOverOverlay"),
      gameOverTitle: document.getElementById("gameOverTitle"),
      finalScore: document.getElementById("finalScore"),
      finalWave: document.getElementById("finalWave"),
      finalKills: document.getElementById("finalKills"),
      finalCombo: document.getElementById("finalCombo"),
      newRecordMsg: document.getElementById("newRecordMsg"),
      highScoresBox: document.getElementById("highScoresBox"),
      previewWhite: document.getElementById("previewWhite"),
      previewGreen: document.getElementById("previewGreen"),
      previewNova: document.getElementById("previewNova"),
      shipSelect: document.querySelector(".ship-select"),
    };

    this.sprites = {};
    this.state = "loading"; // loading | menu | playing | paused | gameover
    this.selectedShip = "white";
    this.selectedSector = 1;
    this.autoFire = true;
    this.keys = {};
    this.touchInput = { left: false, right: false, fire: false };
    this.pointerActive = false;
    this.pointerTargetX = null;

    this.stars = this._createStars();
    this.highScores = this._loadHighScores();
    this.lastTime = 0;

    this._resetRunState();
    this._syncAudioUI();
    this._bindEvents();
  }

  async init() {
    try {
      this.sprites = await loadAllSprites((p) => {
        this.ui.loadProgress.style.width = `${Math.round(p * 100)}%`;
      });
      this._populatePreviews();
      this._renderHighScores();
      this._setOverlay("menu");
      this.state = "menu";
      requestAnimationFrame((t) => this._loop(t));
    } catch (err) {
      console.error(err);
      this.ui.loading.querySelector(".subtitle").textContent = "ERROR AL CARGAR SPRITES";
    }
  }

  _populatePreviews() {
    const wImg = this.sprites["player_white_0"].cloneNode();
    const gImg = this.sprites["player_green_0"].cloneNode();
    const nImg = this.sprites["player_nova_0.svg"].cloneNode();
    this.ui.previewWhite.replaceChildren(wImg);
    this.ui.previewGreen.replaceChildren(gImg);
    this.ui.previewNova.replaceChildren(nImg);
    this._updateLivesHUD();
  }

  _createStars() {
    const layers = [
      { count: 55, speed: 24, size: 1.5, alpha: 0.45 },
      { count: 35, speed: 58, size: 2.2, alpha: 0.72 },
      { count: 18, speed: 110, size: 2.8, alpha: 0.95 },
    ];
    const stars = [];
    for (const layer of layers) {
      for (let i = 0; i < layer.count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          speed: layer.speed,
          size: layer.size,
          alpha: layer.alpha,
          twinkle: Math.random() * Math.PI * 2,
        });
      }
    }
    return stars;
  }

  _loadHighScores() {
    try {
      const raw = localStorage.getItem(HIGHSCORE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  _saveHighScore(score, wave) {
    const prevTop = this.highScores[0]?.score || 0;
    const isNewRecord = score > 0 && score > prevTop;
    if (score > 0) {
      this.highScores.push({ score, wave, ship: this.selectedShip });
      this.highScores.sort((a, b) => b.score - a.score);
      this.highScores = this.highScores.slice(0, 5);
      try {
        localStorage.setItem(HIGHSCORE_KEY, JSON.stringify(this.highScores));
      } catch {
        // Ignore storage errors
      }
    }
    this._renderHighScores();
    return isNewRecord;
  }

  _renderHighScores() {
    const top = this.highScores[0]?.score || 0;
    this.ui.high.textContent = String(top).padStart(6, "0");
    if (this.highScores.length === 0) {
      this.ui.highScoresBox.innerHTML = `<div class="hs-title">RÉCORDS LOCALES</div><div>Sin partidas registradas aún</div>`;
      return;
    }
    const items = this.highScores
      .slice(0, 3)
      .map((entry, idx) => `<span>#${idx + 1} ${entry.score} (OL.${entry.wave})</span>`)
      .join("");
    this.ui.highScoresBox.innerHTML = `<div class="hs-title">TOP PILOTOS</div><div class="hs-list">${items}</div>`;
  }

  _bindEvents() {
    window.addEventListener("keydown", (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", " "].includes(e.key) || e.code === "Numpad0") {
        e.preventDefault();
      }
      this.keys[e.code] = true;
      sound.unlock();

      if (!e.repeat && (e.code === "Space" || e.code === "Numpad0")) {
        this._tryUseSuper();
      }

      if (e.code === "KeyP" || e.code === "Escape") {
        if (this.state === "playing") this.pauseGame();
        else if (this.state === "paused") this.resumeGame();
      } else if (e.code === "KeyM") {
        this._toggleMute();
      } else if (e.code === "KeyN") {
        this._toggleMusic();
      } else if (e.code === "KeyF") {
        this._toggleAutoFire();
      } else if (e.code === "Enter" && (this.state === "menu" || this.state === "gameover")) {
        this.startNewRun();
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    document.querySelectorAll(".ship-card").forEach((card) => {
      card.addEventListener("click", () => {
        sound.unlock();
        document.querySelectorAll(".ship-card").forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
        this.selectedShip = card.dataset.ship;
        this._syncShipCards();
        sound.enemyHit();
      });
    });

    document.querySelectorAll(".sector-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        sound.unlock();
        document.querySelectorAll(".sector-btn").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        this.selectedSector = Number(btn.dataset.sector) || 1;
        if (this.selectedSector > 1) this.selectedShip = "nova";
        this._syncShipCards();
        sound.enemyHit();
      });
    });

    document.getElementById("btnStart").addEventListener("click", () => {
      sound.unlock();
      this.startNewRun();
    });
    document.getElementById("btnResume").addEventListener("click", () => this.resumeGame());
    document.getElementById("btnQuit").addEventListener("click", () => this.goToMenu());
    document.getElementById("btnRetry").addEventListener("click", () => this.startNewRun());
    document.getElementById("btnBackMenu").addEventListener("click", () => this.goToMenu());

    this.ui.btnPause.addEventListener("click", () => {
      if (this.state === "playing") this.pauseGame();
      else if (this.state === "paused") this.resumeGame();
    });
    this.ui.btnMute.addEventListener("click", () => this._toggleMute());
    this.ui.btnMusic.addEventListener("click", () => this._toggleMusic());
    this.ui.musicVol.addEventListener("input", (e) => {
      sound.unlock();
      sound.setMusicVolume(Number(e.target.value) / 100);
      this._syncAudioUI();
    });
    this.ui.btnAuto.addEventListener("click", () => this._toggleAutoFire());

    // Pointer / Touch drag on canvas
    const setPointerPos = (clientX) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerTargetX = ((clientX - rect.left) / rect.width) * W;
    };
    this.canvas.addEventListener("pointerdown", (e) => {
      sound.unlock();
      if (this.state !== "playing") return;
      this.pointerActive = true;
      setPointerPos(e.clientX);
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.pointerActive) return;
      setPointerPos(e.clientX);
    });
    window.addEventListener("pointerup", () => {
      this.pointerActive = false;
      this.pointerTargetX = null;
    });

    // Mobile touch buttons
    const bindHold = (el, key) => {
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        sound.unlock();
        this.touchInput[key] = true;
      });
      const release = () => {
        this.touchInput[key] = false;
      };
      el.addEventListener("pointerup", release);
      el.addEventListener("pointercancel", release);
      el.addEventListener("pointerleave", release);
    };
    bindHold(document.getElementById("touchLeft"), "left");
    bindHold(document.getElementById("touchRight"), "right");
    bindHold(document.getElementById("touchFire"), "fire");
  }

  _syncShipCards() {
    this.ui.shipSelect.dataset.sector = String(this.selectedSector);
    document.querySelectorAll(".ship-card").forEach((card) => {
      const selected = card.dataset.ship === this.selectedShip;
      card.disabled = this.selectedSector > 1 && !selected;
      card.classList.toggle("selected", selected);
      card.setAttribute("aria-pressed", String(selected));
    });
  }

  _syncAudioUI() {
    this.ui.btnMute.textContent = sound.muted ? "🔇" : "🔊";
    this.ui.btnMute.classList.toggle("active", !sound.muted);

    const musicOn = sound.musicEnabled && !sound.muted && sound.musicVolume > 0;
    this.ui.btnMusic.classList.toggle("active", musicOn);
    this.ui.btnMusic.textContent = sound.musicEnabled ? "🎵" : "🚫";
    this.ui.musicVol.value = String(Math.round(sound.musicVolume * 100));
  }

  _toggleMute() {
    sound.toggleMute();
    this._syncAudioUI();
  }

  _toggleMusic() {
    sound.toggleMusic();
    this._syncAudioUI();
  }

  _toggleAutoFire() {
    this.autoFire = !this.autoFire;
    this.ui.btnAuto.classList.toggle("active", this.autoFire);
  }

  _setOverlay(name) {
    ["loading", "menu", "pause", "gameOver"].forEach((key) => {
      this.ui[key].classList.toggle("active", key === name);
    });
  }

  _resetRunState() {
    const cfg = SHIP_CONFIGS[this.activeShip || this.selectedShip];
    this.player = {
      x: W / 2,
      y: H - 72,
      w: cfg.drawW,
      h: cfg.drawH,
      lives: 3,
      weaponTier: 1,
      speedTimer: 0,
      shield: cfg.startShield,
      feverTimer: 0,
      invulnTimer: 0,
      fireCooldown: 0,
      animTimer: 0,
      superCharge: 0,
    };
    this.score = 0;
    this.wave = 1;
    this.kills = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.comboTimer = 0;

    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.pickups = [];
    this.explosions = [];
    this.popups = [];
    this.particles = [];
    this.bunkers = this._createBunkers();
    this.boss = null;

    this.formationDir = 1;
    this.formationSpeed = 48;
    this.diveCooldown = 2.6;
    this.enemyFireCooldown = 1.0;

    this.banner = { text: "", sub: "", timer: 0, color: "#2ce6ff" };
    this.shake = 0;
    this.warpBoost = 0;
    this.waveClearDelay = 0;
  }

  _createBunkers() {
    // 3 classic Space Invaders cyber-barriers eroded block-by-block
    const bunkers = [];
    const positions = [W * 0.2, W * 0.5, W * 0.8];
    const cell = 8;
    const cols = 11;
    const rows = 6;
    const shape = [
      "00111111100",
      "01111111110",
      "11111111111",
      "11111111111",
      "11100000111",
      "11000000011",
    ];
    for (const cx of positions) {
      const startX = cx - (cols * cell) / 2;
      const startY = H - 178;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (shape[r][c] === "1") {
            bunkers.push({
              x: startX + c * cell + cell / 2,
              y: startY + r * cell + cell / 2,
              w: cell,
              h: cell,
              hp: 2,
            });
          }
        }
      }
    }
    return bunkers;
  }

  startNewRun() {
    sound.unlock();
    this.activeShip = this.selectedSector > 1 ? "nova" : this.selectedShip;
    this._resetRunState();
    const startWave = this.selectedSector === 3 ? 7 : this.selectedSector === 2 ? 4 : 1;
    if (this.selectedSector === 2) {
      this.player.weaponTier = 2;
    } else if (this.selectedSector === 3) {
      this.player.weaponTier = 3;
    }
    this._spawnWave(startWave);
    this._updateHUD();
    this._setOverlay(null);
    this.state = "playing";
  }

  pauseGame() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this._setOverlay("pause");
  }

  resumeGame() {
    if (this.state !== "paused") return;
    this.state = "playing";
    this._setOverlay(null);
    this.lastTime = performance.now();
  }

  goToMenu() {
    this.state = "menu";
    this._setOverlay("menu");
  }

  _spawnWave(waveNum) {
    this.wave = waveNum;
    this.enemies = [];
    this.enemyBullets = [];
    this.boss = null;
    this.warpBoost = 1.1;

    // Repair bunkers slightly each wave
    if (waveNum > 1 && this.bunkers.length < 40) {
      this.bunkers = this._createBunkers();
    }

    const sector = sectorForWave(waveNum);
    const isBossWave = waveNum % 3 === 0;
    sound.setBossMusic(isBossWave);
    if (isBossWave) {
      const tier = Math.floor(waveNum / 3);
      const bossKind = sector === 1 ? 0 : sector === 2 ? 1 : 2;
      const isLeviathan = bossKind === 1;
      const isTitan = bossKind === 2;
      const baseHp = 48 + tier * 36;
      const maxHp = isTitan ? Math.round(baseHp * 1.3) : baseHp;
      const size = isTitan ? { w: 300, h: 288 } : isLeviathan ? { w: 236, h: 184 } : { w: 220, h: 140 };
      this.boss = {
        x: W / 2,
        y: isTitan ? -160 : -110,
        targetY: isTitan ? 172 : 165,
        w: size.w,
        h: size.h,
        hp: maxHp,
        maxHp,
        vx: (isTitan ? 92 : 110) + tier * (isTitan ? 16 : 20),
        fireTimer: 1.2,
        burstTimer: 3.4,
        summonTimer: 5.5,
        hitFlash: 0,
        phase: 1,
        tier,
        kind: bossKind,
        volleySide: 1,
        volleyCount: 0,
      };
      sound.bossWarning();
      this._showBanner(
        `¡ALERTA OLEADA ${waveNum}!`,
        isTitan ? "CRÁNEO TITÁN DETECTADO" : isLeviathan ? "LEVIATÁN XENO DETECTADO" : "NAVE NODRIZA DETECTADA",
        isTitan ? "#ff4e4e" : isLeviathan ? "#38f294" : "#ff3e7f",
        2.8
      );
      return;
    }

    // Classic Space Invaders grid using our alien types!
    const cols = Math.min(9, 7 + Math.floor(waveNum / 2));
    const rowsPlan = this._getWaveRows(waveNum);
    const cellW = 62;
    const cellH = 54;
    const startX = (W - (cols - 1) * cellW) / 2;
    const startY = 96;

    rowsPlan.forEach((typeKey, rIdx) => {
      const def = ENEMY_TYPES[typeKey];
      const bonusHp = waveNum >= 5 ? 1 : 0;
      for (let cIdx = 0; cIdx < cols; cIdx++) {
        const homeX = startX + cIdx * cellW;
        const homeY = startY + rIdx * cellH;
        this.enemies.push({
          type: typeKey,
          x: homeX,
          y: homeY - 220 - rIdx * 24,
          homeX,
          homeY,
          w: def.w,
          h: def.h,
          hp: def.hp + bonusHp,
          maxHp: def.hp + bonusHp,
          score: def.score,
          animSeed: (rIdx * 3 + cIdx) * 0.25,
          hitFlash: 0,
          diving: false,
          divePhase: 0,
          diveVx: 0,
          diveVy: 0,
          entering: true,
        });
      }
    });

    this.formationDir = 1;
    this.formationSpeed = 42 + waveNum * 8;
    this.diveCooldown = Math.max(1.2, 3.0 - waveNum * 0.18);
    this.enemyFireCooldown = Math.max(0.45, 1.15 - waveNum * 0.08);
    const sectorInfo = SECTOR_NAMES[sector] || SECTOR_NAMES[1];
    this._showBanner(`OLEADA ${String(waveNum).padStart(2, "0")}`, sectorInfo.title, sectorInfo.color, 2.2);
  }

  _getWaveRows(waveNum) {
    const sector = sectorForWave(waveNum);
    if (sector === 3) {
      if (waveNum === 7) return ["segador", "hueso", "hueso", "calavera", "calavera"];
      return ["segador", "segador", "hueso", "hueso", "calavera"];
    }
    if (sector === 2) {
      if (waveNum === 4) return ["wraith", "glacier", "glacier", "krait", "krait"];
      if (waveNum % 3 === 1) return ["glacier", "wraith", "krait", "glacier", "krait"];
      return ["wraith", "wraith", "glacier", "krait", "krait"];
    }
    if (waveNum === 1) return ["hornet", "red", "red", "blue", "blue"];
    if (waveNum === 2) return ["purple", "hornet", "red", "blue", "blue"];
    return ["elite", "elite", "purple", "hornet", "red"];
  }

  _showBanner(text, sub, color = "#2ce6ff", duration = 2.0) {
    this.banner = { text, sub, color, timer: duration };
  }

  _updateHUD() {
    this.ui.score.textContent = String(this.score).padStart(6, "0");
    this.ui.wave.textContent = String(this.wave).padStart(2, "0");
    const top = Math.max(this.score, this.highScores[0]?.score || 0);
    this.ui.high.textContent = String(top).padStart(6, "0");
    this._updateLivesHUD();
  }

  _chargeSuper(amount) {
    if (this.player.superCharge >= 100) return;
    this.player.superCharge = Math.min(100, this.player.superCharge + amount);
  }

  _tryUseSuper() {
    if (this.state !== "playing" || this.player.superCharge < 100) return false;

    const p = this.player;
    const ship = this.activeShip || this.selectedShip;
    p.superCharge = 0;

    if (ship === "white") {
      this._showBanner("SUPER VALKYRIE", "LANZA ORBITAL", "#43eaff", 1.6);
      this.enemyBullets = [];
      this._spawnExplosion(W / 2, H * 0.46, "blue", 560);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const enemy = this.enemies[i];
        this.suppressSuperCharge = true;
        this._damageEnemy(i, 999, enemy.x, enemy.y);
      }
      this.suppressSuperCharge = false;
      if (this.boss) this._damageBoss(18, this.boss.x, this.boss.y);
      this.shake = 14;
    } else if (ship === "green") {
      this._showBanner("SUPER VIPER", "TORMENTA EMP", "#38f294", 1.6);
      this.enemyBullets = [];
      p.shield = true;
      this._spawnExplosion(p.x, p.y, "green", 330);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const enemy = this.enemies[i];
        this.suppressSuperCharge = true;
        this._damageEnemy(i, 3, enemy.x, enemy.y);
      }
      this.suppressSuperCharge = false;
      if (this.boss) this._damageBoss(28, this.boss.x, this.boss.y);
      this.shake = 10;
    } else {
      this._showBanner("SUPER NOVA", "LLUVIA FOTÓNICA", "#ffd447", 1.6);
      const cfg = SHIP_CONFIGS.nova;
      const bolts = Array.from({ length: 9 }, (_, index) => -0.62 + (index * 1.24) / 8);
      for (const angle of bolts) {
        const speed = 720;
        this.bullets.push({
          x: p.x,
          y: p.y - 24,
          vx: Math.sin(angle) * speed,
          vy: -Math.cos(angle) * speed,
          w: 19,
          h: 34,
          dmg: 6,
          frames: cfg.projFrames,
          anim: Math.random(),
        });
      }
      this._spawnExplosion(p.x, p.y, "green", 230);
      this.shake = 8;
    }

    return true;
  }

  _updateLivesHUD() {
    if (!this.sprites[SPRITE_MANIFEST.hud.life]) return;
    this.ui.lives.innerHTML = "";
    for (let i = 0; i < Math.max(0, this.player.lives); i++) {
      const icon = this.sprites[SPRITE_MANIFEST.hud.life].cloneNode();
      this.ui.lives.appendChild(icon);
    }
  }

  _loop(timestamp) {
    if (!this.lastTime) this.lastTime = timestamp;
    const dt = Math.min(0.035, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    if (this.state === "playing") {
      this._update(dt);
    } else {
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);
      this._updateStars(dt * 0.4);
      if (this.state === "gameover") {
        this._updateExplosions(dt);
        this._updateParticles(dt);
        this._updatePopups(dt);
      }
    }
    this._render();
    requestAnimationFrame((t) => this._loop(t));
  }

  _updateStars(dt) {
    const mult = this.warpBoost > 0 ? 4.5 : 1;
    if (this.warpBoost > 0) this.warpBoost = Math.max(0, this.warpBoost - dt);
    for (const s of this.stars) {
      s.y += s.speed * mult * dt;
      s.twinkle += dt * 3;
      if (s.y > H) {
        s.y = -4;
        s.x = Math.random() * W;
      }
    }
  }

  _update(dt) {
    this._updateStars(dt);

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.banner.timer > 0) this.banner.timer = Math.max(0, this.banner.timer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    this._updatePlayer(dt);
    this._updateBullets(dt);
    this._updateEnemies(dt);
    this._updateBoss(dt);
    this._updateEnemyBullets(dt);
    this._updatePickups(dt);
    this._updateExplosions(dt);
    this._updateParticles(dt);
    this._updatePopups(dt);

    // Check wave completion
    if (this.waveClearDelay > 0) {
      this.waveClearDelay -= dt;
      if (this.waveClearDelay <= 0) {
        this._spawnWave(this.wave + 1);
      }
    } else if (this.enemies.length === 0 && !this.boss) {
      sound.waveClear();
      this.score += 500 * this.wave;
      this._chargeSuper(6);
      this._addPopup(W / 2, H / 2 - 40, `¡OLEADA SUPERADA! +${500 * this.wave}`, "#38f294");
      this._updateHUD();
      this.waveClearDelay = 1.6;
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    const cfg = SHIP_CONFIGS[this.activeShip || this.selectedShip];
    p.animTimer += dt;
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.speedTimer > 0) p.speedTimer = Math.max(0, p.speedTimer - dt);
    if (p.feverTimer > 0) p.feverTimer = Math.max(0, p.feverTimer - dt);
    if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);

    const speedBonus = p.speedTimer > 0 ? 1.32 : 1;
    const moveSpeed = cfg.speed * speedBonus;

    let moveX = 0;
    let moveY = 0;
    if (this.keys["ArrowLeft"] || this.keys["KeyA"] || this.touchInput.left) moveX -= 1;
    if (this.keys["ArrowRight"] || this.keys["KeyD"] || this.touchInput.right) moveX += 1;
    if (this.keys["ArrowUp"] || this.keys["KeyW"]) moveY -= 1;
    if (this.keys["ArrowDown"] || this.keys["KeyS"]) moveY += 1;

    if (this.pointerActive && this.pointerTargetX !== null) {
      const dx = this.pointerTargetX - p.x;
      if (Math.abs(dx) > 4) {
        p.x += Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * 1.45 * dt);
      }
    } else {
      p.x += moveX * moveSpeed * dt;
    }
    p.y += moveY * (moveSpeed * 0.72) * dt;

    p.x = Math.max(p.w / 2 + 12, Math.min(W - p.w / 2 - 12, p.x));
    p.y = Math.max(H - 155, Math.min(H - 44, p.y));

    const wantsFire =
      this.autoFire ||
      this.keys["Space"] ||
      this.keys["KeyZ"] ||
      this.touchInput.fire ||
      this.pointerActive;

    if (wantsFire && p.fireCooldown <= 0) {
      this._firePlayerWeapons();
      const rateMult = p.speedTimer > 0 ? 0.68 : 1;
      p.fireCooldown = cfg.fireRate * rateMult;
    }
  }

  _firePlayerWeapons() {
    const p = this.player;
    const cfg = SHIP_CONFIGS[this.activeShip || this.selectedShip];
    const tier = p.weaponTier;
    const dmg = cfg.heavy ? 1.5 : 1;

    const spawnShot = (ox, oy, vx, vy, big = false) => {
      this.bullets.push({
        x: p.x + ox,
        y: p.y + oy,
        vx,
        vy,
        w: big ? 16 : 12,
        h: big ? 30 : 24,
        dmg: big ? dmg + 0.5 : dmg,
        frames: cfg.projFrames,
        anim: Math.random(),
      });
    };

    if (tier === 1) {
      if (cfg.heavy) {
        spawnShot(-13, -18, 0, -720);
        spawnShot(13, -18, 0, -720);
      } else {
        spawnShot(0, -28, 0, -790, true);
      }
    } else if (tier === 2) {
      spawnShot(-14, -18, 0, -790);
      spawnShot(14, -18, 0, -790);
    } else if (tier === 3) {
      spawnShot(0, -30, 0, -820, true);
      spawnShot(-18, -14, -85, -770);
      spawnShot(18, -14, 85, -770);
    } else {
      spawnShot(-10, -28, 0, -840, true);
      spawnShot(10, -28, 0, -840, true);
      spawnShot(-24, -12, -135, -760);
      spawnShot(24, -12, 135, -760);
    }

    // Mini wingman drones fire during Fever mode!
    if (p.feverTimer > 0) {
      spawnShot(-42, -6, 0, -760);
      spawnShot(42, -6, 0, -760);
    }

    sound.shoot(cfg.heavy);
  }

  _updateBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.anim += dt * 16;

      if (b.y < -40 || b.x < -30 || b.x > W + 30) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Hit boss
      if (this.boss && this._rectOverlap(b, this.boss, this.boss.kind === 2 ? 0.84 : 0.88)) {
        this.bullets.splice(i, 1);
        this._damageBoss(b.dmg, b.x, b.y);
        continue;
      }

      // Hit enemies
      let hit = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (this._rectOverlap(b, e, 0.9)) {
          this.bullets.splice(i, 1);
          this._damageEnemy(j, b.dmg, b.x, b.y);
          hit = true;
          break;
        }
      }
      if (hit) continue;
    }
  }

  _damageEnemy(index, dmg, hx, hy) {
    const e = this.enemies[index];
    e.hp -= dmg;
    e.hitFlash = 0.1;
    this._spawnSparkParticles(hx, hy, "#63ecff", 4);

    if (e.hp <= 0) {
      this.enemies.splice(index, 1);
      this.kills++;
      this.combo = Math.min(8, this.combo + 1);
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboTimer = 2.4;

      const feverMult = this.player.feverTimer > 0 ? 2 : 1;
      const gained = Math.round(e.score * (1 + (this.combo - 1) * 0.15) * feverMult);
      this.score += gained;
      if (!this.suppressSuperCharge) this._chargeSuper(Math.min(16, 8 + Math.floor(e.score / 200)));
      this._addPopup(e.x, e.y - 10, `+${gained}`, feverMult > 1 ? "#ffd447" : "#ffffff");
      const expKind =
        ENEMY_TYPES[e.type].explosion || (e.type === "elite" || e.type === "purple" ? "blue" : "fire");
      this._spawnExplosion(e.x, e.y, expKind, 66);
      sound.explosion(false);

      // Drop chance (higher for elites/commanders or diving enemies)
      const dropChance =
        e.type === "wraith" || e.type === "elite" || e.type === "segador"
          ? 0.45
          : e.type === "glacier" || e.type === "purple" || e.type === "hueso"
            ? 0.3
            : e.diving
              ? 0.25
              : 0.11;
      if (Math.random() < dropChance) {
        this._spawnPickup(e.x, e.y);
      }
      this._updateHUD();
    } else {
      sound.enemyHit();
    }
  }

  _damageBoss(dmg, hx, hy) {
    const boss = this.boss;
    if (!boss) return;
    if (!this.suppressSuperCharge) this._chargeSuper(Math.max(1, Math.round(dmg * 0.35)));
    boss.hp -= dmg;
    boss.hitFlash = 0.08;
    this._spawnSparkParticles(hx, hy, "#ffaa44", 5);

    if (boss.hp <= boss.maxHp * 0.6 && boss.phase === 1) {
      boss.phase = 2;
      const sub = boss.kind === 2 ? "EL OSARIO DESPIERTA A SUS HUESOS" : "LA NODRIZA LIBERA DRONES";
      this._showBanner("¡FASE 2!", sub, "#ffd447", 1.8);
      this._spawnBossEscorts(2);
    } else if (boss.hp <= boss.maxHp * 0.3 && boss.phase === 2) {
      boss.phase = 3;
      const sub = boss.kind === 2 ? "CRÁNEO TITÁN EN FURIA" : "NÚCLEO CRÍTICO";
      this._showBanner("¡SOBRECARGA!", sub, "#ff3e7f", 1.8);
      this._spawnBossEscorts(3);
    }

    if (boss.hp <= 0) {
      const bx = boss.x;
      const by = boss.y;
      const bossKind = boss.kind;
      const bonus = (bossKind === 2 ? 3000 : 2500) * boss.tier;
      this.boss = null;
      this.kills += 5;
      this.score += bonus;
      this.shake = bossKind === 2 ? 24 : 18;
      this._addPopup(bx, by, `¡JEFE DESTRUIDO! +${bonus}`, "#ffd447");
      const spreadX = bossKind === 2 ? 210 : 140;
      const spreadY = bossKind === 2 ? 150 : 90;
      for (let k = 0; k < (bossKind === 2 ? 8 : 5); k++) {
        const ox = (Math.random() - 0.5) * spreadX;
        const oy = (Math.random() - 0.5) * spreadY;
        const expType = bossKind === 1 ? "green" : k % 2 === 0 ? "fire" : "blue";
        this._spawnExplosion(bx + ox, by + oy, expType, 115);
      }
      this._spawnExplosion(bx, by, bossKind === 1 ? "green" : "spark", bossKind === 2 ? 165 : 135);
      sound.explosion(true);
      this._spawnPickup(bx - 30, by);
      this._spawnPickup(bx + 30, by, "heart");
      this._updateHUD();
    } else {
      sound.enemyHit();
    }
  }

  _spawnBossEscorts(count) {
    const bossKind = this.boss ? this.boss.kind : 0;
    const titanTypes = ["calavera", "hueso", "segador"];
    for (let i = 0; i < count; i++) {
      const typeKey = bossKind === 2
        ? titanTypes[i % titanTypes.length]
        : bossKind === 1
          ? i % 2 === 0 ? "glacier" : "krait"
          : i % 2 === 0 ? "hornet" : "blue";
      const def = ENEMY_TYPES[typeKey];
      const angle = (i - (count - 1) / 2) * 110;
      this.enemies.push({
        type: typeKey,
        x: W / 2 + angle,
        y: -40,
        homeX: W / 2 + angle,
        homeY: bossKind === 2 ? 300 : 250,
        w: def.w,
        h: def.h,
        hp: def.hp,
        maxHp: def.hp,
        score: def.score,
        animSeed: i * 0.4,
        hitFlash: 0,
        diving: false,
        divePhase: 0,
        diveVx: 0,
        diveVy: 0,
        entering: true,
      });
    }
  }

  _updateBoss(dt) {
    const boss = this.boss;
    if (!boss) return;

    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);

    if (boss.y < boss.targetY) {
      boss.y += 120 * dt;
      return;
    }

    const speedScale = boss.phase === 3 ? 1.55 : boss.phase === 2 ? 1.25 : 1;
    boss.x += boss.vx * speedScale * dt;
    if (boss.x < boss.w / 2 + 24) {
      boss.x = boss.w / 2 + 24;
      boss.vx = Math.abs(boss.vx);
    } else if (boss.x > W - boss.w / 2 - 24) {
      boss.x = W - boss.w / 2 - 24;
      boss.vx = -Math.abs(boss.vx);
    }

    boss.fireTimer -= dt;
    if (boss.fireTimer <= 0) {
      const interval = boss.phase === 3 ? 0.55 : boss.phase === 2 ? 0.78 : 1.05;
      boss.fireTimer = interval;
      if (boss.kind === 2) {
        // Cráneo Titán: andanada alterna de los 3 cañones de un costado + rayos de los ojos
        boss.volleySide = -(boss.volleySide || 1);
        const side = boss.volleySide;
        const muzzles = [
          [137, 24, 58],
          [115, 30, 16],
          [88, 33, -26],
        ];
        const boltSpeed = boss.phase === 3 ? 345 : 320;
        for (const [ox, oy, spread] of muzzles) {
          const vx = side * (spread + (boss.phase === 3 ? 8 : 0));
          this._spawnEnemyBullet(boss.x + side * ox, boss.y + oy, vx, boltSpeed, "red");
        }
        boss.volleyCount = (boss.volleyCount || 0) + 1;
        if (boss.volleyCount % 2 === 0) {
          const eyeSpeed = boss.phase === 3 ? 330 : 285;
          for (const ex of [-20, 20]) {
            const sx = boss.x + ex;
            const sy = boss.y - 9;
            const dx = this.player.x - sx;
            const dy = this.player.y - sy;
            const len = Math.hypot(dx, dy) || 1;
            this._spawnEnemyBullet(sx, sy, (dx / len) * eyeSpeed, (dy / len) * eyeSpeed, "red");
          }
        }
      } else if (boss.kind === 1) {
        // Leviathan twin acid plasma cannons + aimed gold core shot
        this._spawnEnemyBullet(boss.x - 68, boss.y + 56, 0, 360, "acid");
        this._spawnEnemyBullet(boss.x + 68, boss.y + 56, 0, 360, "acid");
        const dx = this.player.x - boss.x;
        const dy = this.player.y - boss.y;
        const len = Math.hypot(dx, dy) || 1;
        this._spawnEnemyBullet(boss.x, boss.y + 48, (dx / len) * 310, (dy / len) * 310, "gold");
      } else {
        // Twin pink wing lasers
        this._spawnEnemyBullet(boss.x - 62, boss.y + 42, 0, 340, "pink");
        this._spawnEnemyBullet(boss.x + 62, boss.y + 42, 0, 340, "pink");
        // Center aimed bolt
        const dx = this.player.x - boss.x;
        const dy = this.player.y - boss.y;
        const len = Math.hypot(dx, dy) || 1;
        this._spawnEnemyBullet(boss.x, boss.y + 52, (dx / len) * 290, (dy / len) * 290, "fire");
      }
    }

    boss.burstTimer -= dt;
    if (boss.burstTimer <= 0) {
      boss.burstTimer = boss.phase === 3 ? 2.4 : 3.5;
      const count = boss.kind === 2 ? (boss.phase === 3 ? 11 : boss.phase === 2 ? 9 : 7) : boss.phase === 3 ? 9 : 6;
      const burstKind = boss.kind === 2 ? "red" : boss.kind === 1 ? "gold" : "orb";
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 0.22 + (Math.PI * 0.56 * i) / (count - 1);
        this._spawnEnemyBullet(boss.x, boss.y + (boss.kind === 2 ? 52 : 38), Math.cos(a) * 240, Math.sin(a) * 240, burstKind);
      }
    }

    if (boss.phase >= 2) {
      boss.summonTimer -= dt;
      if (boss.summonTimer <= 0 && this.enemies.length < 4) {
        boss.summonTimer = 7.5;
        this._spawnBossEscorts(2);
      }
    }
  }

  _updateEnemies(dt) {
    if (this.enemies.length === 0) return;

    // Speed scales dynamically as fewer enemies remain (authentic Space Invaders feel!)
    const ratio = Math.max(0.15, this.enemies.length / 45);
    const dynamicSpeed = (this.formationSpeed / Math.sqrt(ratio)) * (this.boss ? 0.75 : 1);

    // Check formation bounds among non-diving enemies
    let hitEdge = false;
    const gridEnemies = this.enemies.filter((e) => !e.diving && !e.entering);
    for (const e of gridEnemies) {
      const nextX = e.homeX + this.formationDir * dynamicSpeed * dt;
      if (nextX < 38 || nextX > W - 38) {
        hitEdge = true;
        break;
      }
    }

    const stepDown = hitEdge && !this.boss ? 16 : 0;
    if (hitEdge) this.formationDir *= -1;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.animSeed += dt * 4.5;

      if (e.entering) {
        e.y += 280 * dt;
        if (e.y >= e.homeY) {
          e.y = e.homeY;
          e.entering = false;
        }
        continue;
      }

      if (!e.diving) {
        e.homeX += this.formationDir * dynamicSpeed * dt;
        e.homeY += stepDown;
        e.x = e.homeX;
        e.y = e.homeY + Math.sin(e.animSeed * 1.4) * 3;

        // If invaders descend all the way to the player line, instant breach!
        if (e.y + e.h / 2 >= this.player.y - 16) {
          this._damagePlayer(true);
          return;
        }
      } else {
        e.divePhase += dt;
        e.x += e.diveVx * dt + Math.sin(e.divePhase * 6) * 90 * dt;
        e.y += e.diveVy * dt;
        e.x = Math.max(30, Math.min(W - 30, e.x));

        // Dive shooter burst
        if (Math.random() < dt * 1.1 && e.y < H * 0.65) {
          this._spawnEnemyBullet(e.x, e.y + 18, 0, 320, ENEMY_TYPES[e.type].proj);
        }

        if (e.y > H + 50) {
          e.diving = false;
          e.y = -40;
          e.entering = true;
        }
      }

      // Collision with player
      if (this._rectOverlap(e, this.player, 0.72)) {
        this._spawnExplosion(e.x, e.y, "fire", 60);
        this.enemies.splice(i, 1);
        this._damagePlayer(false);
        continue;
      }

      // Erode bunkers if invaders march through them
      for (let bIdx = this.bunkers.length - 1; bIdx >= 0; bIdx--) {
        if (this._rectOverlap(e, this.bunkers[bIdx], 1.0)) {
          this.bunkers.splice(bIdx, 1);
        }
      }
    }

    // Trigger occasional Galaga-style dive attack from Wave 2+ (or when few left)
    if (this.wave >= 2 && !this.boss && gridEnemies.length > 0) {
      this.diveCooldown -= dt;
      if (this.diveCooldown <= 0) {
        this.diveCooldown = Math.max(1.2, 3.3 - this.wave * 0.2);
        const diver = gridEnemies[Math.floor(Math.random() * gridEnemies.length)];
        diver.diving = true;
        diver.divePhase = 0;
        const dx = this.player.x - diver.x;
        diver.diveVx = Math.max(-140, Math.min(140, dx * 0.45));
        diver.diveVy = 220 + this.wave * 14;
      }
    }

    // Regular formation fire
    this.enemyFireCooldown -= dt;
    if (this.enemyFireCooldown <= 0 && gridEnemies.length > 0) {
      const shooter = gridEnemies[Math.floor(Math.random() * gridEnemies.length)];
      const def = ENEMY_TYPES[shooter.type];
      this.enemyFireCooldown = def.fireCooldown || Math.max(0.38, 1.1 - this.wave * 0.08);
      const shotSpeed = 270 + this.wave * 14;
      if (def.fireMode === "spread") {
        this._spawnEnemyBullet(shooter.x - 9, shooter.y + 16, -92, shotSpeed, def.proj);
        this._spawnEnemyBullet(shooter.x + 9, shooter.y + 16, 92, shotSpeed, def.proj);
      } else if (def.fireMode === "aimed") {
        const dx = this.player.x - shooter.x;
        const dy = this.player.y - shooter.y;
        const length = Math.hypot(dx, dy) || 1;
        const aimSpeed = def.proj === "gold" ? shotSpeed * 0.82 : shotSpeed;
        this._spawnEnemyBullet(
          shooter.x,
          shooter.y + 18,
          (dx / length) * aimSpeed,
          (dy / length) * aimSpeed,
          def.proj
        );
      } else {
        this._spawnEnemyBullet(shooter.x, shooter.y + 18, 0, shotSpeed, def.proj);
      }
    }
  }

  _spawnEnemyBullet(x, y, vx, vy, kind) {
    this.enemyBullets.push({
      x,
      y,
      vx,
      vy,
      w: kind === "orb" ? 13 : kind === "red" ? 15 : 14,
      h: kind === "orb" ? 18 : kind === "red" ? 27 : 24,
      frames: SPRITE_MANIFEST.projectiles[kind] || SPRITE_MANIFEST.projectiles.pinkSm,
      anim: 0,
    });
  }

  _updateEnemyBullets(dt) {
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.enemyBullets[i];
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      eb.anim += dt * 12;

      if (eb.y > H + 40 || eb.y < -40 || eb.x < -40 || eb.x > W + 40) {
        this.enemyBullets.splice(i, 1);
        continue;
      }

      // Check bunkers
      let hitBunker = false;
      for (let bIdx = this.bunkers.length - 1; bIdx >= 0; bIdx--) {
        const blk = this.bunkers[bIdx];
        if (this._rectOverlap(eb, blk, 1.0)) {
          blk.hp--;
          this._spawnSparkParticles(eb.x, eb.y, "#38f294", 3);
          if (blk.hp <= 0) this.bunkers.splice(bIdx, 1);
          this.enemyBullets.splice(i, 1);
          hitBunker = true;
          break;
        }
      }
      if (hitBunker) continue;

      // Check player
      if (this._rectOverlap(eb, this.player, 0.65)) {
        this.enemyBullets.splice(i, 1);
        this._damagePlayer(false);
      }
    }
  }

  _damagePlayer(breach) {
    const p = this.player;
    if (p.invulnTimer > 0 && !breach) return;

    if (p.shield && !breach) {
      p.shield = false;
      p.invulnTimer = 1.4;
      this.shake = 7;
      sound.shieldBlock();
      this._spawnExplosion(p.x, p.y, "blue", 110);
      this._addPopup(p.x, p.y - 36, "¡ESCUDO ROTO!", "#5be7ff");
      return;
    }

    p.lives--;
    p.weaponTier = Math.max(1, p.weaponTier - 1);
    p.invulnTimer = 2.0;
    this.combo = 1;
    this.shake = 14;
    sound.playerHit();
    this._spawnExplosion(p.x, p.y, "spark", 96);
    this._updateHUD();

    if (p.lives <= 0 || breach) {
      this._triggerGameOver(breach ? "INVASIÓN COMPLETADA" : "NAVE DESTRUIDA");
    }
  }

  _triggerGameOver(title) {
    sound.setBossMusic(false);
    sound.gameOver();
    this.shake = 0;
    this.state = "gameover";
    const isNew = this._saveHighScore(this.score, this.wave);
    this.ui.gameOverTitle.textContent = title;
    this.ui.finalScore.textContent = this.score;
    this.ui.finalWave.textContent = this.wave;
    this.ui.finalKills.textContent = this.kills;
    this.ui.finalCombo.textContent = `x${this.maxCombo}`;
    this.ui.newRecordMsg.classList.toggle("hidden", !isNew);
    this._setOverlay("gameOver");
  }

  _spawnPickup(x, y, forcedType = null) {
    let chosen;
    if (forcedType) {
      chosen = PICKUP_DEFS.find((d) => d.type === forcedType) || PICKUP_DEFS[0];
    } else {
      const total = PICKUP_DEFS.reduce((acc, d) => acc + d.weight, 0);
      let r = Math.random() * total;
      chosen = PICKUP_DEFS[0];
      for (const def of PICKUP_DEFS) {
        r -= def.weight;
        if (r <= 0) {
          chosen = def;
          break;
        }
      }
    }
    this.pickups.push({
      x,
      y,
      vy: 145,
      w: 34,
      h: 34,
      bob: Math.random() * Math.PI * 2,
      ...chosen,
    });
  }

  _updatePickups(dt) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.y += pk.vy * dt;
      pk.bob += dt * 6;
      if (pk.y > H + 40) {
        this.pickups.splice(i, 1);
        continue;
      }
      if (this._rectOverlap(pk, this.player, 1.05)) {
        this._applyPickup(pk);
        this.pickups.splice(i, 1);
      }
    }
  }

  _applyPickup(pk) {
    const p = this.player;
    sound.powerUp();
    this._addPopup(pk.x, pk.y - 12, pk.label, pk.color);

    if (pk.type === "power") {
      if (p.weaponTier < 4) {
        p.weaponTier++;
      } else {
        this.score += 500;
        this._addPopup(p.x, p.y - 45, "+500 ARMA MAX", "#ffd447");
      }
    } else if (pk.type === "speed") {
      p.speedTimer = 12;
    } else if (pk.type === "heart") {
      if (p.lives < 5) {
        p.lives++;
      } else {
        this.score += 1000;
        this._addPopup(p.x, p.y - 45, "+1000 VIDA LLENA", "#ff4e7a");
      }
    } else if (pk.type === "energy") {
      p.shield = true;
      // EMP wave clears nearby enemy bullets!
      this.enemyBullets = this.enemyBullets.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) > 250);
      this._spawnExplosion(p.x, p.y, "blue", 170);
    } else if (pk.type === "star") {
      p.feverTimer = 12;
      this.score += 300;
    }
    this._updateHUD();
  }

  _spawnExplosion(x, y, kind = "fire", size = 72) {
    const frames = SPRITE_MANIFEST.explosions[kind];
    this.explosions.push({
      x,
      y,
      size,
      frames,
      frameIndex: 0,
      timer: 0,
      frameDuration: kind === "blue" ? 0.055 : 0.065,
    });
  }

  _updateExplosions(dt) {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.timer += dt;
      if (ex.timer >= ex.frameDuration) {
        ex.timer = 0;
        ex.frameIndex++;
        if (ex.frameIndex >= ex.frames.length) {
          this.explosions.splice(i, 1);
        }
      }
    }
  }

  _spawnSparkParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.45,
        color,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  _addPopup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 1.0 });
  }

  _updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 34 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  _rectOverlap(a, b, shrink = 1) {
    const aw = (a.w * shrink) / 2;
    const ah = (a.h * shrink) / 2;
    const bw = (b.w * shrink) / 2;
    const bh = (b.h * shrink) / 2;
    return Math.abs(a.x - b.x) < aw + bw && Math.abs(a.y - b.y) < ah + bh;
  }

  _render() {
    const ctx = this.ctx;
    ctx.fillStyle = "#040714";
    ctx.fillRect(0, 0, W, H);
    ctx.save();

    if (this.shake > 0) {
      const sx = (Math.random() - 0.5) * this.shake;
      const sy = (Math.random() - 0.5) * this.shake;
      ctx.translate(sx, sy);
    }

    // Deep Space Backdrop + Sector Nebula
    const bgSector = sectorForWave(this.wave);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    if (bgSector === 3) {
      bgGrad.addColorStop(0, "#14050f");
      bgGrad.addColorStop(0.55, "#200a1b");
      bgGrad.addColorStop(1, "#2c1024");
    } else if (bgSector === 2) {
      bgGrad.addColorStop(0, "#041214");
      bgGrad.addColorStop(0.55, "#061b24");
      bgGrad.addColorStop(1, "#0b1a2e");
    } else {
      bgGrad.addColorStop(0, "#040714");
      bgGrad.addColorStop(0.55, "#070d24");
      bgGrad.addColorStop(1, "#0b112c");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Nebula glow
    const neb = ctx.createRadialGradient(W * 0.25, H * 0.3, 10, W * 0.25, H * 0.3, 280);
    neb.addColorStop(
      0,
      bgSector === 3 ? "rgba(214, 40, 58, 0.2)" : bgSector === 2 ? "rgba(22, 165, 130, 0.2)" : "rgba(62, 34, 130, 0.18)"
    );
    neb.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);
    if (bgSector === 3) {
      const neb2 = ctx.createRadialGradient(W * 0.82, H * 0.62, 10, W * 0.82, H * 0.62, 240);
      neb2.addColorStop(0, "rgba(120, 36, 150, 0.14)");
      neb2.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, W, H);
    }

    // Stars
    for (const s of this.stars) {
      const tw = 0.65 + 0.35 * Math.sin(s.twinkle);
      ctx.fillStyle = `rgba(215, 235, 255, ${s.alpha * tw})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }

    if (this.state === "loading") {
      ctx.restore();
      return;
    }

    // Bunkers
    for (const blk of this.bunkers) {
      ctx.fillStyle = blk.hp === 2 ? "#38f294" : "#1fa66c";
      ctx.fillRect(blk.x - blk.w / 2, blk.y - blk.h / 2, blk.w - 1, blk.h - 1);
    }

    // Pickups
    for (const pk of this.pickups) {
      const img = this.sprites[pk.sprite];
      if (!img) continue;
      ctx.save();
      ctx.translate(pk.x, pk.y + Math.sin(pk.bob) * 4);
      ctx.shadowColor = pk.color;
      ctx.shadowBlur = 12;
      ctx.drawImage(img, -pk.w / 2, -pk.h / 2, pk.w, pk.h);
      ctx.restore();
    }

    // Enemies
    for (const e of this.enemies) {
      const def = ENEMY_TYPES[e.type];
      const spriteName = e.diving
        ? def.diveFrame
        : def.frames[Math.floor(e.animSeed) % def.frames.length];
      const img = this.sprites[spriteName];
      if (!img) continue;
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.hitFlash > 0) ctx.filter = "brightness(2.4)";
      ctx.drawImage(img, -e.w / 2, -e.h / 2, e.w, e.h);
      ctx.restore();
    }

    // Boss
    if (this.boss) {
      const b = this.boss;
      const img = this.sprites[SPRITE_MANIFEST.boss[b.kind || 0]];
      if (img) {
        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.hitFlash > 0) ctx.filter = "brightness(2.1)";
        ctx.drawImage(img, -b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      }
      // Boss HP bar
      const barW = 360;
      const barX = (W - barW) / 2;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(barX - 2, 16, barW + 4, 14);
      ctx.fillStyle = b.kind === 2 ? "#ff3b3b" : b.kind === 1 ? "#38f294" : "#ff3e7f";
      ctx.fillRect(barX, 18, barW * Math.max(0, b.hp / b.maxHp), 10);
      ctx.strokeStyle = "#ffd447";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(barX - 2, 16, barW + 4, 14);
    }

    // Player & Wingmen
    if (this.state === "playing" || this.state === "paused") {
      this._renderPlayer(ctx);
    }

    // Bullets
    for (const b of this.bullets) {
      const img = this.sprites[b.frames[Math.floor(b.anim) % b.frames.length]];
      if (img) ctx.drawImage(img, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    }
    for (const eb of this.enemyBullets) {
      const img = this.sprites[eb.frames[Math.floor(eb.anim) % eb.frames.length]];
      if (img) ctx.drawImage(img, eb.x - eb.w / 2, eb.y - eb.h / 2, eb.w, eb.h);
    }

    // Explosions
    for (const ex of this.explosions) {
      const img = this.sprites[ex.frames[ex.frameIndex]];
      if (img) ctx.drawImage(img, ex.x - ex.size / 2, ex.y - ex.size / 2, ex.size, ex.size);
    }

    // Spark particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // Floating popups
    ctx.font = 'bold 11px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    for (const pop of this.popups) {
      ctx.globalAlpha = Math.min(1, pop.life * 1.4);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    // Active status pills inside canvas bottom-left
    this._renderStatusBar(ctx);

    // Wave / Boss Banner
    if (this.banner.timer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.banner.timer * 1.8);
      ctx.fillStyle = "rgba(6, 10, 26, 0.78)";
      ctx.fillRect(0, H * 0.4 - 46, W, 92);
      ctx.textAlign = "center";
      ctx.font = '20px "Press Start 2P", monospace';
      ctx.fillStyle = this.banner.color;
      ctx.fillText(this.banner.text, W / 2, H * 0.4 - 4);
      ctx.font = '11px "Press Start 2P", monospace';
      ctx.fillStyle = "#f4f7ff";
      ctx.fillText(this.banner.sub, W / 2, H * 0.4 + 26);
      ctx.restore();
    }

    ctx.restore();
  }

  _renderPlayer(ctx) {
    const p = this.player;
    const cfg = SHIP_CONFIGS[this.activeShip || this.selectedShip];

    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
      return;
    }

    // Mini wingman drones during Fever mode
    if (p.feverTimer > 0) {
      const wingL = this.sprites[SPRITE_MANIFEST.hud.wing[0]];
      const wingR = this.sprites[SPRITE_MANIFEST.hud.wing[1]];
      const bob = Math.sin(p.animTimer * 10) * 3;
      if (wingL) ctx.drawImage(wingL, p.x - 54, p.y - 10 + bob, 24, 24);
      if (wingR) ctx.drawImage(wingR, p.x + 30, p.y - 10 + bob, 24, 24);
    }

    const frameIdx = Math.floor(p.animTimer * 12) % cfg.frames.length;
    const img = this.sprites[cfg.frames[frameIdx]];
    if (img) {
      ctx.drawImage(img, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
    }

    if (p.shield) {
      ctx.save();
      ctx.strokeStyle = "rgba(91, 231, 255, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "#5be7ff";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 40 + Math.sin(p.animTimer * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _renderStatusBar(ctx) {
    const p = this.player;
    const cfg = SHIP_CONFIGS[this.activeShip || this.selectedShip];
    ctx.save();
    const charge = Math.max(0, Math.min(100, p.superCharge || 0));
    const ready = charge >= 100;
    const superColor = this.activeShip === "green" ? "#38f294" : this.activeShip === "nova" ? "#ffd447" : "#43eaff";
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = ready ? superColor : "rgba(180, 215, 255, 0.92)";
    ctx.fillText(`SUPER ${cfg.superName} ${Math.floor(charge)}%`, 14, H - 38);
    ctx.fillStyle = "rgba(4, 10, 24, 0.94)";
    ctx.fillRect(14, H - 30, 142, 7);
    ctx.fillStyle = ready && Math.sin(performance.now() / 120) > 0 ? "#fff0a0" : superColor;
    ctx.fillRect(15, H - 29, 140 * (charge / 100), 5);
    ctx.strokeStyle = "rgba(160, 220, 255, 0.68)";
    ctx.lineWidth = 1;
    ctx.strokeRect(14, H - 30, 142, 7);
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillStyle = ready ? superColor : "rgba(180, 215, 255, 0.72)";
    ctx.fillText(ready ? "ESPACIO / NUM 0 · LISTA" : "ESPACIO / NUM 0", 166, H - 23);

    ctx.font = '10px "Press Start 2P", monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(180, 215, 255, 0.85)";
    ctx.fillText(`ARMA NV.${p.weaponTier}`, 14, H - 14);

    let ox = 152;
    if (p.speedTimer > 0) {
      ctx.fillStyle = "#38f294";
      ctx.fillText(`TURBO ${Math.ceil(p.speedTimer)}s`, ox, H - 14);
      ox += 116;
    }
    if (p.feverTimer > 0) {
      ctx.fillStyle = "#ffd447";
      ctx.fillText(`FIEBRE x2 ${Math.ceil(p.feverTimer)}s`, ox, H - 14);
    }
    if (this.combo > 1) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#ff85b3";
      ctx.fillText(`COMBO x${this.combo}`, W - 14, H - 14);
    }
    ctx.restore();
  }
}

const game = new GalacticInvadersGame();
game.init();
