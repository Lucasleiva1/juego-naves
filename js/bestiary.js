/* BESTIARIO — Lógica de la página (tarjetas, ficha, simulador y aprobaciones) */
(function () {
  "use strict";

  const DATA = window.BESTIARY_DATA || { entries: [], ammo: [] };
  const SPRITE_DIR = "assets/sprites/";
  const STORAGE_KEY = "galactic_invaders_bestiary_v1";

  const entries = DATA.entries;
  const ammo = DATA.ammo;
  const ammoById = {};
  for (const a of ammo) ammoById[a.id] = a;

  const $ = (sel) => document.querySelector(sel);

  const ZOOMS = [1, 1.5, 2];
  const BG_MODES = ["sector", "space", "checker"];
  const BG_LABELS = { sector: "FONDO: SECTOR", space: "FONDO: ESPACIO", checker: "FONDO: CUADROS" };

  // Sprites extra para la simulación de tus naves (drones de práctica y explosiones)
  const DRONE_FRAMES = ["enemy_blue_0.png", "enemy_blue_1.png", "enemy_blue_2.png", "enemy_blue_3.png"];
  const EXP_FIRE_FRAMES = ["exp_fire_0.png", "exp_fire_1.png", "exp_fire_2.png", "exp_fire_3.png", "exp_fire_4.png"];
  const EXP_BLUE_FRAMES = ["exp_blue_0.png", "exp_blue_1.png", "exp_blue_2.png", "exp_blue_3.png", "exp_blue_4.png", "exp_blue_5.png", "exp_blue_6.png"];
  const EXP_GREEN_FRAMES = ["exp2_green_0.png", "exp2_green_1.png", "exp2_green_2.png", "exp2_green_3.png"];

  // ===================== ESTADO =====================

  const state = {
    tab: "todos",
    verdicts: loadVerdicts(),
    detail: null,
    detailMode: "portrait",
    detailZoom: 0,
    detailBg: "sector",
    detailTier: 1,
  };

  function loadVerdicts() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch (err) {
      return {};
    }
  }

  function saveVerdicts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.verdicts));
    } catch (err) {
      /* sin almacenamiento disponible: la decisión vale solo para esta sesión */
    }
  }

  // Estado de una entrada: "game" | "approved" | "rejected" | "pending"
  function verdictOf(entry) {
    if (entry.status === "game") return "game";
    const v = state.verdicts[entry.id];
    return v === "approved" || v === "rejected" ? v : "pending";
  }

  function kindLabel(entry) {
    if (entry.kind === "jefe") return "JEFE";
    if (entry.kind === "nave") return "TU NAVE";
    return "SECUAZ";
  }

  function isShip(entry) {
    return !!entry && entry.kind === "nave";
  }

  function shipsForSector(sector) {
    return entries.filter(
      (e) =>
        e.status === "game" &&
        e.kind === "nave" &&
        (Array.isArray(e.sectors) ? e.sectors : [e.sector]).map(Number).includes(Number(sector))
    );
  }

  // Agrupa las criaturas por sector: cada grupo lleva su jefe y sus secuaces
  function groupBySector(list) {
    const map = new Map();
    for (const e of list) {
      const s = Number(e.sector) || 0;
      if (!map.has(s)) map.set(s, []);
      map.get(s).push(e);
    }
    return [...map.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([sector, items]) => ({
        sector,
        items,
        jefes: items.filter((e) => e.kind === "jefe"),
        secuaces: items.filter((e) => e.kind === "enemigo"),
        naves: items.filter((e) => e.kind === "nave"),
      }));
  }

  function bossOfSector(sector) {
    return entries.find((e) => e.status === "game" && e.kind === "jefe" && Number(e.sector) === Number(sector)) || null;
  }

  function spriteUrl(file) {
    return SPRITE_DIR + file;
  }

  // ===================== IMÁGENES =====================

  const imgCache = new Map();

  function getImg(file) {
    let img = imgCache.get(file);
    if (!img) {
      img = new Image();
      img.src = spriteUrl(file);
      imgCache.set(file, img);
    }
    return img;
  }

  function imgReady(img) {
    return !!img && img.complete && img.naturalWidth > 0;
  }

  function preload(files) {
    const list = [...new Set(files.filter(Boolean))];
    return Promise.all(
      list.map(
        (file) =>
          new Promise((resolve) => {
            const img = getImg(file);
            if (imgReady(img)) return resolve();
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
          })
      )
    );
  }

  function spriteStackHTML(frames, pixel, alt) {
    const imgs = frames
      .map(
        (f, i) =>
          `<img src="${spriteUrl(f)}" alt="${i === 0 ? alt : ""}" class="${i === 0 ? "" : "off"}" draggable="false">`
      )
      .join("");
    return `<span class="sprite-stack${pixel ? " pixel" : ""}">${imgs}</span>`;
  }

  // ===================== RESUMEN Y PESTAÑAS =====================

  function renderHeader() {
    const creatures = entries.filter((e) => e.status === "game" && e.kind !== "nave");
    const ships = entries.filter((e) => e.status === "game" && e.kind === "nave");
    const cands = entries.filter((e) => e.status === "candidate");
    let approved = 0;
    let rejected = 0;
    let pending = 0;
    for (const c of cands) {
      const v = verdictOf(c);
      if (v === "approved") approved++;
      else if (v === "rejected") rejected++;
      else pending++;
    }
    let html = `<span class="sum-chip game">EN EL JUEGO <b>${creatures.length}</b></span>`;
    html += `<span class="sum-chip ships">TUS NAVES <b>${ships.length}</b></span>`;
    if (cands.length) {
      html += `<span class="sum-chip pending">SIN REVISAR <b>${pending}</b></span>`;
      html += `<span class="sum-chip approved">APROBADAS <b>${approved}</b></span>`;
      html += `<span class="sum-chip rejected">RECHAZADAS <b>${rejected}</b></span>`;
    }
    $("#summary").innerHTML = html;
    $("#btnExport").hidden = cands.length === 0;
  }

  function renderTabs() {
    const gameEntries = entries.filter((e) => e.status === "game");
    const cands = entries.filter((e) => e.status === "candidate");
    const pending = cands.filter((c) => verdictOf(c) === "pending").length;
    const tabs = [
      { id: "todos", label: "TODOS", count: gameEntries.length },
      { id: "jefes", label: "JEFES", count: gameEntries.filter((e) => e.kind === "jefe").length },
      { id: "secuaces", label: "SECUACES", count: gameEntries.filter((e) => e.kind === "enemigo").length },
      { id: "naves", label: "NAVES", count: gameEntries.filter((e) => e.kind === "nave").length },
      { id: "propuestas", label: "PROPUESTAS", count: cands.length, cls: "proposals", pending },
      { id: "municion", label: "MUNICIÓN", count: ammo.length },
    ];
    $("#tabs").innerHTML = tabs
      .map((t) => {
        const cls = ["tab-btn"];
        if (t.cls) cls.push(t.cls);
        if (t.pending > 0) cls.push("has-pending");
        if (state.tab === t.id) cls.push("active");
        return `<button type="button" role="tab" aria-selected="${state.tab === t.id}" class="${cls.join(" ")}" data-tab="${t.id}">${t.label}<span class="count">${t.count}</span></button>`;
      })
      .join("");
  }

  // ===================== TARJETAS =====================

  function sectionHTML(cls, title, sub, list) {
    return `<section class="section ${cls}">
      <div class="section-head">
        <h2 class="section-title"><span class="mark"></span>${title}</h2>
        <span class="section-sub">${sub}</span>
      </div>
      <div class="grid">${list.map(cardHTML).join("")}</div>
    </section>`;
  }

  function roleBlockHTML(role, label, items) {
    return `<div class="role-block role-${role}">
      <div class="role-title"><span class="mark"></span><span>${label}</span><span class="role-count">${items.length}</span></div>
      <div class="grid">${items.map(cardHTML).join("")}</div>
    </div>`;
  }

  // Bloque de un sector: su jefe, sus secuaces y tus naves, en filas separadas
  function sectorGroupHTML(group, opts) {
    opts = opts || {};
    const { sector, jefes, secuaces } = group;
    const naves = opts.showShips ? shipsForSector(sector) : group.naves || [];
    const all = [...jefes, ...secuaces, ...naves];
    const boss = bossOfSector(sector);
    const title = (jefes[0] && jefes[0].name) || (boss && boss.name) || (secuaces[0] && secuaces[0].sectorName) || `SECTOR ${sector}`;
    const sectorName =
      (secuaces[0] && secuaces[0].sectorName) ||
      (jefes[0] && jefes[0].sectorName) ||
      (naves[0] && naves[0].sectorName) ||
      (boss && boss.sectorName) ||
      "";
    const meta = [sectorName.toUpperCase()];
    if (opts.proposals) {
      meta.push(`${all.length} ${all.length === 1 ? "PROPUESTA" : "PROPUESTAS"}`);
    } else {
      if (jefes.length) meta.push(`${jefes.length} ${jefes.length === 1 ? "JEFE" : "JEFES"}`);
      if (secuaces.length) meta.push(`${secuaces.length} ${secuaces.length === 1 ? "SECUAZ" : "SECUACES"}`);
      if (naves.length) meta.push(`${naves.length} ${naves.length === 1 ? "NAVE" : "NAVES"}`);
    }

    let body = "";
    if (jefes.length) body += roleBlockHTML("jefe", jefes.length === 1 ? "JEFE" : "JEFES", jefes);
    if (secuaces.length) body += roleBlockHTML("secuaces", secuaces.length === 1 ? "SECUAZ" : "SECUACES", secuaces);
    if (naves.length) body += roleBlockHTML("naves", naves.length === 1 ? "TU NAVE" : "TUS NAVES", naves);

    return `<div class="sector-group sg-${Number(sector) || 1}">
      <div class="sector-head">
        <span class="sector-tag">SECTOR ${sector}</span>
        <h2 class="sector-name">${title}</h2>
        <span class="sector-meta">${meta.filter(Boolean).join(" · ")}</span>
      </div>
      ${body}
    </div>`;
  }

  function cardHTML(e) {
    const v = verdictOf(e);
    const cand = e.status === "candidate";
    let ribbon = "";
    if (cand) {
      if (v === "approved") ribbon = `<span class="card-ribbon approved">APROBADA</span>`;
      else if (v === "rejected") ribbon = `<span class="card-ribbon rejected">RECHAZADA</span>`;
      else ribbon = `<span class="card-ribbon">PROPUESTA NUEVA</span>`;
    }
    const pill =
      v === "game"
        ? `<span class="pill pill-game">EN EL JUEGO</span>`
        : v === "approved"
          ? `<span class="pill pill-approved">APROBADO</span>`
          : v === "rejected"
            ? `<span class="pill pill-rejected">RECHAZADO</span>`
            : `<span class="pill pill-pending">SIN REVISAR</span>`;
    let meta;
    if (e.kind === "jefe") meta = e.waves;
    else if (e.kind === "nave") meta = `SÚPER: ${e.superName}`;
    else meta = `VIDA ${e.stats[0][1]} · ${e.stats[1][1]} PTS`;
    const kicker = e.kind === "nave" ? `TU NAVE · ${e.sectorLabel || "SECTOR " + e.sector}` : `${kindLabel(e)} · SECTOR ${e.sector}`;
    return `<button type="button" class="card${cand ? " card-candidate" : ""}${v === "rejected" ? " card-rejected" : ""}" data-id="${e.id}" aria-label="Ver ficha de ${e.name}">
      <div class="card-stage stage-s${e.sector || 1}">
        ${ribbon}
        ${spriteStackHTML(e.frames, e.pixel, e.name)}
      </div>
      <div class="card-body">
        <span class="card-kicker" style="color:${e.accent || "var(--text-dim)"}">${kicker}</span>
        <span class="card-name">${e.name}</span>
        <span class="card-meta">${meta}</span>
        <span class="card-foot">${pill}<span class="card-zoom">VER FICHA ▸</span></span>
      </div>
    </button>`;
  }

  function ammoCardHTML(a) {
    return `<div class="ammo-card">
      <div class="ammo-stage">${spriteStackHTML(a.frames, a.pixel, a.name)}</div>
      <div class="ammo-body">
        <span class="ammo-name">${a.name}</span>
        <span class="ammo-used">Lo usan: ${a.usedBy}</span>
      </div>
    </div>`;
  }

  function renderContent() {
    const wrap = $("#content");
    const callout = $("#callout");
    const tab = state.tab;
    const gameEntries = entries.filter((e) => e.status === "game");
    const cands = entries.filter((e) => e.status === "candidate");
    const pending = cands.filter((c) => verdictOf(c) === "pending").length;

    if (tab === "municion") {
      callout.hidden = true;
      wrap.innerHTML = `<section class="section">
        <div class="section-head">
          <h2 class="section-title"><span class="mark"></span>MUNICIÓN</h2>
          <span class="section-sub">PROYECTILES DE TUS NAVES, JEFES Y SECUACES</span>
        </div>
        <div class="grid grid-ammo">${ammo.map(ammoCardHTML).join("")}</div>
      </section>`;
      return;
    }

    if (tab === "propuestas") {
      callout.hidden = true;
      if (!cands.length) {
        wrap.innerHTML = `<div class="empty-state">
          <h2>NO HAY PROPUESTAS NUEVAS POR AHORA</h2>
          <p>Acá van a aparecer los jefes, secuaces y naves nuevos <b>antes</b> de entrar al juego: los vas a poder ver en grande, probar en vuelo y decidir si los aprobás o los rechazás.</p>
          <p class="empty-small">Cada propuesta aparece en el bloque de su sector: el jefe arriba, sus secuaces al medio y las naves abajo. Cuando aprobás una, se integra al juego y se suma a la lista de JEFES, SECUACES o NAVES.</p>
        </div>`;
        return;
      }
      const rank = { pending: 0, approved: 1, rejected: 2 };
      const ordered = [...cands].sort((a, b) => rank[verdictOf(a)] - rank[verdictOf(b)]);
      const groups = groupBySector(ordered);
      wrap.innerHTML = `<section class="section s-propuestas">
        <div class="section-head">
          <h2 class="section-title"><span class="mark"></span>PROPUESTAS NUEVAS</h2>
          <span class="section-sub">PARA REVISAR ANTES DE ENTRAR AL JUEGO</span>
        </div>
        ${groups.map((g) => sectorGroupHTML(g, { proposals: true })).join("")}
      </section>`;
      return;
    }

    if (tab === "jefes") {
      callout.hidden = true;
      const jefes = gameEntries.filter((e) => e.kind === "jefe");
      wrap.innerHTML = sectionHTML("s-jefes", "JEFES", `${jefes.length} · UNO POR SECTOR`, jefes);
      return;
    }

    if (tab === "secuaces") {
      callout.hidden = true;
      const secuaces = gameEntries.filter((e) => e.kind === "enemigo");
      const groups = groupBySector(secuaces);
      wrap.innerHTML = `<section class="section s-enemigos">
        <div class="section-head">
          <h2 class="section-title"><span class="mark"></span>SECUACES</h2>
          <span class="section-sub">${secuaces.length} · AGRUPADOS POR JEFE Y SECTOR</span>
        </div>
        ${groups.map((g) => sectorGroupHTML(g)).join("")}
      </section>`;
      return;
    }

    if (tab === "naves") {
      callout.hidden = true;
      const naves = gameEntries.filter((e) => e.kind === "nave");
      wrap.innerHTML = sectionHTML("s-naves", "TUS NAVES", `${naves.length} · CON SUS PODERES Y SU SECTOR`, naves);
      return;
    }

    // TODOS: cada sector con su jefe, sus secuaces y tus naves
    const groups = groupBySector(gameEntries.filter((e) => e.kind !== "nave"));
    wrap.innerHTML = groups.map((g) => sectorGroupHTML(g, { showShips: true })).join("");

    if (pending > 0) {
      callout.hidden = false;
      callout.innerHTML = `<span><b>${pending}</b> ${pending === 1 ? "propuesta nueva espera" : "propuestas nuevas esperan"} tu revisión: aprobala o rechazala.</span><button type="button" class="callout-btn" id="goProposals">VER PROPUESTAS →</button>`;
    } else {
      callout.hidden = true;
    }
  }

  function renderAll() {
    renderHeader();
    renderTabs();
    renderContent();
  }

  // ===================== FICHA DETALLADA =====================

  const overlay = $("#detailOverlay");
  const panel = $("#detailPanel");
  const canvas = $("#detailCanvas");
  const ctx = canvas.getContext("2d");

  function renderDetailInfo() {
    const e = state.detail;
    const isCand = e.status === "candidate";
    const stats = (e.stats || [])
      .map(([k, v]) => `<div class="stat-box"><span class="stat-label">${k}</span><span class="stat-val">${v}</span></div>`)
      .join("");
    const moves = (e.moves || []).map((m) => `<li>${m}</li>`).join("");
    const notes = (e.notes || []).length
      ? `<h3 class="detail-h">DATOS EXTRA</h3><ul class="detail-list">${e.notes.map((n) => `<li>${n}</li>`).join("")}</ul>`
      : "";
    const kicker = isShip(e)
      ? `${isCand ? "PROPUESTA · " : ""}${kindLabel(e)} · ${e.sectorLabel || "SECTOR " + e.sector}${e.sectorName ? " · " + e.sectorName.toUpperCase() : ""}`
      : `${isCand ? "PROPUESTA · " : ""}${kindLabel(e)} · SECTOR ${e.sector} · ${(e.sectorName || "").toUpperCase()}`;
    $("#detailInfo").innerHTML = `
      <div class="detail-kicker" style="color:${e.accent || "var(--border-neon)"}">${kicker}</div>
      <h2 id="detailName" class="detail-name">${e.name}</h2>
      <p class="detail-desc">${e.desc}</p>
      <div class="stat-grid">${stats}</div>
      <h3 class="detail-h">${e.movesTitle || "COMPORTAMIENTO"}</h3>
      <ul class="detail-list">${moves}</ul>
      ${notes}
      <div id="verdictSlot"></div>`;
    renderVerdict();
  }

  function renderVerdict() {
    const e = state.detail;
    const slot = $("#verdictSlot");
    if (!e || !slot) return;

    if (e.status === "game") {
      const extra = isShip(e)
        ? `Tu nave de combate · ${e.where}.`
        : `Ya está integrado al juego · ${e.waves}${String(e.waves).endsWith("…") ? "" : "."}`;
      slot.innerHTML = `<div class="verdict-box in-game">
        <div class="verdict-title"><span>EN EL JUEGO</span><span class="pill pill-game">APROBADO</span></div>
        <p class="verdict-text">${extra}</p>
      </div>`;
      return;
    }

    const v = verdictOf(e);
    const cls = v === "approved" ? "approved" : v === "rejected" ? "rejected" : "pending";
    const title =
      v === "approved" ? "PROPUESTA APROBADA" : v === "rejected" ? "PROPUESTA RECHAZADA" : "REVISIÓN DE LA PROPUESTA";
    const text =
      v === "approved"
        ? `¡Aprobada! Queda lista para integrarse al juego: cuando se sume, pasa a la lista de ${e.kind === "jefe" ? "JEFES" : e.kind === "nave" ? "NAVES" : "SECUACES"}.`
        : v === "rejected"
          ? "Rechazada: no entra al juego. Podés cambiar la decisión cuando quieras."
          : "Miralá en grande, probala en vuelo y decidí: ¿entra al juego o no?";
    const pill =
      v === "approved"
        ? `<span class="pill pill-approved">APROBADO</span>`
        : v === "rejected"
          ? `<span class="pill pill-rejected">RECHAZADO</span>`
          : `<span class="pill pill-pending">SIN REVISAR</span>`;
    slot.innerHTML = `<div class="verdict-box ${cls}">
      <div class="verdict-title"><span>${title}</span>${pill}</div>
      <p class="verdict-text">${text}</p>
      <div class="verdict-actions">
        <button type="button" class="btn-approve${v === "approved" ? " current" : ""}" data-verdict="approved">APROBAR</button>
        <button type="button" class="btn-reject${v === "rejected" ? " current" : ""}" data-verdict="rejected">RECHAZAR</button>
        <button type="button" class="btn-pending${v === "pending" ? " current" : ""}" data-verdict="pending">SIN REVISAR</button>
      </div>
      <p class="verdict-hint">Enter aprueba · Esc cierra</p>
    </div>`;
  }

  function setVerdict(entry, verdict) {
    if (!entry || entry.status !== "candidate") return;
    if (verdict === "pending") delete state.verdicts[entry.id];
    else state.verdicts[entry.id] = verdict;
    saveVerdicts();
    renderHeader();
    renderTabs();
    renderContent();
    if (state.detail && state.detail.id === entry.id) renderVerdict();
  }

  function openDetail(entry) {
    if (!entry) return;
    state.detail = entry;
    state.detailMode = "portrait";
    state.detailZoom = 0;
    state.detailBg = "sector";
    state.detailTier = 1;
    resetSim();
    resetShipSim();

    panel.classList.toggle("candidate", entry.status === "candidate");
    panel.classList.toggle("game-entry", entry.status === "game");
    renderDetailInfo();
    syncTools();

    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    panel.scrollTop = 0;

    const files = [...entry.frames];
    if (isShip(entry)) files.push(...DRONE_FRAMES, ...EXP_FIRE_FRAMES, ...EXP_BLUE_FRAMES, ...EXP_GREEN_FRAMES);
    else files.push("player_nova_0.svg");
    for (const k of entry.shots || []) if (ammoById[k]) files.push(...ammoById[k].frames);
    if (entry.flight) {
      for (const sh of entry.flight.shots || []) if (ammoById[sh.key]) files.push(...ammoById[sh.key].frames);
      if (entry.flight.burst && ammoById[entry.flight.burst.key]) files.push(...ammoById[entry.flight.burst.key].frames);
    }
    preload(files);

    panel.focus({ preventScroll: true });
    startLoop();
  }

  function closeDetail() {
    if (!state.detail) return;
    state.detail = null;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    stopLoop();
  }

  function syncTools() {
    document.querySelectorAll("[data-mode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === state.detailMode);
    });
    const portrait = state.detailMode === "portrait";
    const ship = isShip(state.detail);
    $("#zoomLabel").textContent = "×" + ZOOMS[state.detailZoom];
    $("#zoomMinus").disabled = !portrait || state.detailZoom === 0;
    $("#zoomPlus").disabled = !portrait || state.detailZoom === ZOOMS.length - 1;
    $("#shipTools").hidden = !ship;
    const superBtn = $("#btnSuper");
    if (ship) {
      superBtn.textContent = `SÚPER: ${state.detail.superName}`;
      document.querySelectorAll("[data-tier]").forEach((b) => {
        const on = Number(b.dataset.tier) === state.detailTier;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      syncSuperButton();
    } else {
      superBtn.disabled = true;
    }
    $("#bgCycle").textContent = BG_LABELS[state.detailBg];
    updateCaption();
  }

  function updateCaption() {
    const e = state.detail;
    if (!e) return;
    let txt;
    if (state.detailMode === "flight") {
      if (isShip(e)) {
        txt = `EN VUELO · ARMA NV. ${state.detailTier} · SÚPER: ${e.superName} (BOTÓN SÚPER) · DRONES DE PRÁCTICA ARRIBA`;
      } else {
        txt = "SIMULACIÓN DE VUELO · SE MUEVE Y DISPARA COMO EN EL JUEGO · LA NAVE NOVA DEL PIE ES DE REFERENCIA";
      }
    } else {
      txt = `RETRATO · TAMAÑO EN EL JUEGO: ${e.w} × ${e.h} PX · ZOOM ×${ZOOMS[state.detailZoom]}`;
    }
    if (state.detailBg === "checker") txt += " · CUADROS = FONDO TRANSPARENTE";
    $("#stageCaption").textContent = txt;
  }

  // ===================== ESCENA (CANVAS) =====================

  const SCENE_W = 620;
  const SCENE_H = 360;

  function setupCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(SCENE_W * dpr);
    canvas.height = Math.round(SCENE_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Estrellas fijas (siempre las mismas)
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(20261220);
  const STARS = Array.from({ length: 85 }, () => ({
    x: rnd() * SCENE_W,
    y: rnd() * SCENE_H,
    r: rnd() < 0.78 ? 1 : 1.7,
    a: 0.25 + rnd() * 0.6,
    tw: rnd() * 6.28,
  }));

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return "44, 230, 255";
    const n = parseInt(m[1], 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  }

  function drawBackground(bg, sector, t) {
    if (bg === "checker") {
      const s = 16;
      for (let y = 0; y < SCENE_H; y += s) {
        for (let x = 0; x < SCENE_W; x += s) {
          ctx.fillStyle = ((x / s + y / s) & 1) === 0 ? "#232a44" : "#161c30";
          ctx.fillRect(x, y, s, s);
        }
      }
      return;
    }

    let stops;
    if (bg === "sector") {
      if (sector === 3) stops = ["#14050f", "#200a1b", "#2c1024"];
      else if (sector === 2) stops = ["#041214", "#061b24", "#0b1a2e"];
      else stops = ["#040714", "#070d24", "#0b112c"];
    } else {
      stops = ["#02030a", "#050818", "#0a0f26"];
    }
    const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
    g.addColorStop(0, stops[0]);
    g.addColorStop(0.55, stops[1]);
    g.addColorStop(1, stops[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    if (bg === "sector") {
      const col = sector === 3 ? "214, 40, 58" : sector === 2 ? "22, 165, 130" : "62, 34, 130";
      const neb = ctx.createRadialGradient(SCENE_W * 0.25, SCENE_H * 0.3, 10, SCENE_W * 0.25, SCENE_H * 0.3, 250);
      neb.addColorStop(0, `rgba(${col}, ${sector === 3 ? 0.3 : 0.26})`);
      neb.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      if (sector === 3) {
        const neb2 = ctx.createRadialGradient(SCENE_W * 0.82, SCENE_H * 0.62, 10, SCENE_W * 0.82, SCENE_H * 0.62, 220);
        neb2.addColorStop(0, "rgba(120, 36, 150, 0.2)");
        neb2.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      }
    }

    for (const s of STARS) {
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t * 1.5 + s.tw));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
  }

  function drawSprite(img, cx, cy, w, h, pixel) {
    if (!imgReady(img)) return;
    ctx.save();
    ctx.imageSmoothingEnabled = !pixel;
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    ctx.restore();
  }

  function frameAt(files, t, fps) {
    if (!files || !files.length) return null;
    return getImg(files[Math.floor(t * (fps || 5)) % files.length]);
  }

  function drawPortrait(e, t) {
    const fitW = SCENE_W * 0.84;
    const fitH = SCENE_H * 0.84;
    let base = Math.min(fitW / e.w, fitH / e.h);
    if (e.pixel) base = Math.max(1, Math.floor(base));
    const scale = base * ZOOMS[state.detailZoom];
    const w = e.w * scale;
    const h = e.h * scale;
    const cx = SCENE_W / 2;
    const cy = SCENE_H / 2 + Math.sin(t * 2.2) * 3;

    const rgb = hexToRgb(e.accent || "#2ce6ff");
    const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.62);
    halo.addColorStop(0, `rgba(${rgb}, 0.24)`);
    halo.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    drawSprite(frameAt(e.frames, t, 5), cx, cy, w, h, e.pixel);
  }

  // --- Simulación de vuelo ---
  const sim = { x: SCENE_W / 2, dir: 1, side: 1, fireT: 0.5, burstT: 1.8, bullets: [], flash: 0 };

  function resetSim() {
    sim.x = SCENE_W / 2;
    sim.dir = 1;
    sim.side = 1;
    sim.fireT = 0.55;
    sim.burstT = 1.9;
    sim.bullets = [];
    sim.flash = 0;
  }

  function spawnBullet(x, y, vx, vy, key) {
    sim.bullets.push({ x, y, vx, vy, key, t: 0 });
    if (sim.bullets.length > 80) sim.bullets.shift();
  }

  function drawFlight(e, dt, t) {
    const scaleF = Math.min(1.2, 200 / e.h);
    const w = e.w * scaleF;
    const h = e.h * scaleF;
    const margin = 26;
    const left = margin + w / 2;
    const right = SCENE_W - margin - w / 2;

    sim.x += sim.dir * 86 * dt;
    if (sim.x >= right) {
      sim.x = right;
      sim.dir = -1;
    } else if (sim.x <= left) {
      sim.x = left;
      sim.dir = 1;
    }
    const cy = 20 + h / 2 + Math.sin(t * 2.4) * 4;

    // Nave del jugador (referencia de tamaño)
    const px = SCENE_W / 2;
    const py = SCENE_H - 38 + Math.sin(t * 3) * 2;
    sim.flash = Math.max(0, sim.flash - dt);
    const glowR = 46 + sim.flash * 240;
    const pg = ctx.createRadialGradient(px, py + 14, 2, px, py + 14, glowR);
    pg.addColorStop(0, sim.flash > 0 ? "rgba(255, 255, 255, 0.85)" : "rgba(44, 230, 255, 0.42)");
    pg.addColorStop(1, "rgba(44, 230, 255, 0)");
    ctx.fillStyle = pg;
    ctx.fillRect(px - glowR, py - 34, glowR * 2, 86 + glowR);
    drawSprite(getImg("player_nova_0.svg"), px, py, 56, 56, false);

    // Disparos del bicho
    const fx = e.flight || {};
    sim.fireT -= dt;
    if (sim.fireT <= 0) {
      sim.fireT = fx.every || 0.92;
      if (fx.shots && fx.shots.length) {
        if (fx.sideAlternate) sim.side = -(sim.side || 1);
        const side = fx.sideAlternate ? sim.side : 1;
        const k = 215 / 320;
        for (const sh of fx.shots) {
          const bx = sim.x + sh.dx * scaleF * (fx.sideAlternate ? side : 1);
          const by = cy + sh.dy * scaleF;
          if (sh.aim) {
            const dx = px - bx;
            const dy = py - by;
            const len = Math.hypot(dx, dy) || 1;
            spawnBullet(bx, by, (dx / len) * 185, (dy / len) * 185, sh.key);
          } else {
            spawnBullet(bx, by, (sh.vx || 0) * side * k, 200, sh.key);
          }
        }
      } else {
        const key = (e.shots && e.shots[0]) || "pink";
        const bx = sim.x;
        const by = cy + h * 0.44;
        const sp = 190;
        if (e.fireMode === "spread") {
          for (const a of [-0.4, 0, 0.4]) spawnBullet(bx, by, Math.sin(a) * sp, Math.cos(a) * sp, key);
        } else if (e.fireMode === "aimed") {
          const dx = px - bx;
          const dy = py - by;
          const len = Math.hypot(dx, dy) || 1;
          spawnBullet(bx, by, (dx / len) * sp, (dy / len) * sp, key);
        } else {
          spawnBullet(bx, by, 0, sp, key);
        }
      }
    }

    sim.burstT -= dt;
    if (fx.burst && sim.burstT <= 0) {
      sim.burstT = fx.burst.every || 3.4;
      const n = fx.burst.count || 6;
      const spread = fx.burst.spread || 0.56;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 0.22 + (Math.PI * spread * i) / (n - 1);
        spawnBullet(sim.x, cy + (fx.burst.dy || 40) * scaleF, Math.cos(a) * 150, Math.sin(a) * 150, fx.burst.key);
      }
    }

    // Bicho
    drawSprite(frameAt(e.frames, t, 5), sim.x, cy, w, h, e.pixel);

    // Balas
    for (let i = sim.bullets.length - 1; i >= 0; i--) {
      const b = sim.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.t += dt;
      if (b.y > SCENE_H + 26 || b.y < -26 || b.x < -26 || b.x > SCENE_W + 26) {
        sim.bullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(b.x - px, b.y - py) < 22) {
        sim.bullets.splice(i, 1);
        sim.flash = 0.16;
        continue;
      }
      const a = ammoById[b.key];
      const files = a ? a.frames : [];
      if (files.length) {
        const img = getImg(files[Math.floor(b.t * 9) % files.length]);
        const bw = b.key === "red" ? 12 : 11;
        const bh = b.key === "red" ? 21 : 19;
        drawSprite(img, b.x, b.y, bw, bh, a.pixel);
      }
    }
  }

  // --- Simulación de tus naves (disparos reales, niveles de arma 1–4 y súper) ---
  const shipSim = {
    px: SCENE_W / 2,
    py: SCENE_H - 54,
    dir: 1,
    fireT: 0.3,
    bullets: [],
    drones: [],
    explosions: [],
    sparks: [],
    flash: 0,
    shock: 0,
    shockR: 0,
    shockRgb: "91, 231, 255",
    banner: null,
    superCd: 0,
    glow: 0,
    shield: false,
  };

  function resetShipSim() {
    const e = state.detail;
    shipSim.px = SCENE_W / 2;
    shipSim.py = SCENE_H - 54;
    shipSim.dir = 1;
    shipSim.fireT = 0.3;
    shipSim.bullets = [];
    shipSim.explosions = [];
    shipSim.sparks = [];
    shipSim.flash = 0;
    shipSim.shock = 0;
    shipSim.shockR = 0;
    shipSim.banner = null;
    shipSim.superCd = 0;
    shipSim.glow = 0;
    shipSim.shield = !!(e && e.shield);
    shipSim.drones = [];
    const spots = [84, 197, 310, 423, 536];
    const hps = [3, 5, 4, 5, 3];
    for (let i = 0; i < spots.length; i++) {
      shipSim.drones.push({
        baseX: spots[i],
        baseY: i % 2 === 0 ? 82 : 114,
        x: spots[i],
        y: 90,
        w: 42,
        h: 38,
        hp: hps[i],
        maxHp: hps[i],
        dead: false,
        respawn: 0,
        phase: i * 1.7,
        hit: 0,
      });
    }
    syncSuperButton();
  }

  function syncSuperButton() {
    const btn = $("#btnSuper");
    if (!btn || !state.detail) return;
    const cooling = shipSim.superCd > 0;
    btn.classList.toggle("cooling", cooling);
    btn.disabled = state.detailMode !== "flight" || cooling;
  }

  function shipBanner(text, sub, color) {
    shipSim.banner = { text, sub, color, timer: 1.5 };
  }

  function addExplosion(x, y, frames, size, dur) {
    shipSim.explosions.push({ x, y, frames, size, dur: dur || 0.062, t: 0 });
  }

  function addSparks(x, y, rgb, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 110;
      shipSim.sparks.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.22 + Math.random() * 0.18,
        max: 0.4,
        rgb,
        size: 1.5 + Math.random() * 2,
      });
    }
  }

  function damageDrone(d, dmg, hx, hy) {
    if (d.dead) return;
    d.hp -= dmg;
    d.hit = 0.12;
    if (d.hp <= 0) {
      d.dead = true;
      d.respawn = 1.25;
      addExplosion(d.x, d.y, EXP_FIRE_FRAMES, 66);
      addSparks(d.x, d.y, "255, 180, 90", 7);
    } else {
      addSparks(hx != null ? hx : d.x, hy != null ? hy : d.y, "99, 236, 255", 4);
    }
  }

  function fireShipSuper() {
    const e = state.detail;
    if (!e || !isShip(e) || state.detailMode !== "flight" || shipSim.superCd > 0) return;
    shipSim.superCd = 1.8;
    const py = shipSim.py;

    if (e.id === "ship_white") {
      shipBanner("SÚPER VALKYRIE", "LANZA ORBITAL", "#43eaff");
      shipSim.flash = 0.55;
      shipSim.shock = 1;
      shipSim.shockR = 330;
      shipSim.shockRgb = "67, 234, 255";
      addExplosion(SCENE_W / 2, SCENE_H * 0.42, EXP_BLUE_FRAMES, 330, 0.06);
      for (const d of shipSim.drones) damageDrone(d, 999, d.x, d.y);
    } else if (e.id === "ship_green") {
      shipBanner("SÚPER VIPER", "TORMENTA EMP", "#38f294");
      shipSim.shield = true;
      shipSim.glow = 1;
      shipSim.shock = 1;
      shipSim.shockR = 210;
      shipSim.shockRgb = "56, 242, 148";
      addExplosion(shipSim.px, py, EXP_GREEN_FRAMES, 190, 0.065);
      for (const d of shipSim.drones) damageDrone(d, 3, d.x, d.y);
    } else {
      shipBanner("SÚPER NOVA", "LLUVIA FOTÓNICA", "#ffd447");
      shipSim.glow = 1;
      const bolts = 9;
      const speed = 468;
      for (let i = 0; i < bolts; i++) {
        const angle = -0.62 + (i * 1.24) / (bolts - 1);
        shipSim.bullets.push({
          x: shipSim.px,
          y: py - 24,
          vx: Math.sin(angle) * speed,
          vy: -Math.cos(angle) * speed,
          w: 19,
          h: 34,
          dmg: 6,
          big: true,
          key: "gold",
          anim: Math.random() * 2,
        });
      }
      addExplosion(shipSim.px, py, EXP_GREEN_FRAMES, 150, 0.065);
      addSparks(shipSim.px, py - 10, "255, 212, 71", 10);
    }
    syncSuperButton();
  }

  // Mismos disparos que _firePlayerWeapons de game.js (velocidad ajustada al tamaño del lienzo)
  function fireShipWeapons(e) {
    const cfg = e.flight || {};
    const heavy = !!cfg.heavy;
    const tier = state.detailTier;
    const dmg = heavy ? 1.5 : 1;
    const key = (e.shots && e.shots[0]) || "blue";
    const px = shipSim.px;
    const py = shipSim.py;
    const V = 0.5;
    const shoot = (ox, oy, vx, vy, big) => {
      shipSim.bullets.push({
        x: px + ox,
        y: py + oy,
        vx: vx * V,
        vy: vy * V,
        w: big ? 16 : 12,
        h: big ? 30 : 24,
        dmg: big ? dmg + 0.5 : dmg,
        big: !!big,
        key,
        anim: Math.random() * 2,
      });
    };

    if (tier === 1) {
      if (heavy) {
        shoot(-13, -18, 0, -720, false);
        shoot(13, -18, 0, -720, false);
      } else {
        shoot(0, -28, 0, -790, true);
      }
    } else if (tier === 2) {
      shoot(-14, -18, 0, -790, false);
      shoot(14, -18, 0, -790, false);
    } else if (tier === 3) {
      shoot(0, -30, 0, -820, true);
      shoot(-18, -14, -85, -770, false);
      shoot(18, -14, 85, -770, false);
    } else {
      shoot(-10, -28, 0, -840, true);
      shoot(10, -28, 0, -840, true);
      shoot(-24, -12, -135, -760, false);
      shoot(24, -12, 135, -760, false);
    }
    if (shipSim.bullets.length > 160) shipSim.bullets.splice(0, shipSim.bullets.length - 160);
  }

  function drawShipFlight(e, dt, t) {
    const w = e.w || 54;
    const h = e.h || 74;
    const frames = e.frames || [];
    const cfg = e.flight || {};

    // Vaivén suave de la nave
    const left = 48;
    const right = SCENE_W - 48;
    shipSim.px += shipSim.dir * 92 * dt;
    if (shipSim.px >= right) {
      shipSim.px = right;
      shipSim.dir = -1;
    } else if (shipSim.px <= left) {
      shipSim.px = left;
      shipSim.dir = 1;
    }
    const px = shipSim.px;
    const py = shipSim.py;

    if (shipSim.superCd > 0) {
      shipSim.superCd = Math.max(0, shipSim.superCd - dt);
      if (shipSim.superCd === 0) syncSuperButton();
    }
    if (shipSim.glow > 0) shipSim.glow = Math.max(0, shipSim.glow - dt * 2.4);
    if (shipSim.flash > 0) shipSim.flash = Math.max(0, shipSim.flash - dt);
    if (shipSim.shock > 0) shipSim.shock = Math.max(0, shipSim.shock - dt * 1.8);

    // Drones de práctica arriba
    for (const d of shipSim.drones) {
      if (d.dead) {
        d.respawn -= dt;
        if (d.respawn <= 0) {
          d.dead = false;
          d.hp = d.maxHp;
          d.x = d.baseX;
          d.y = d.baseY;
          d.hit = 0;
        }
        continue;
      }
      d.x = d.baseX + Math.sin(t * 0.85 + d.phase) * 24;
      d.y = d.baseY + Math.cos(t * 1.5 + d.phase) * 7;
      if (d.hit > 0) d.hit = Math.max(0, d.hit - dt);
    }

    // Disparo automático con la cadencia real de la nave
    shipSim.fireT -= dt;
    if (shipSim.fireT <= 0) {
      fireShipWeapons(e);
      shipSim.fireT = cfg.fireRate || 0.16;
    }

    // Balas: movimiento y choque contra los drones
    for (let i = shipSim.bullets.length - 1; i >= 0; i--) {
      const b = shipSim.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.anim += dt * 16;
      if (b.y < -40 || b.x < -30 || b.x > SCENE_W + 30) {
        shipSim.bullets.splice(i, 1);
        continue;
      }
      let hit = false;
      for (const d of shipSim.drones) {
        if (d.dead) continue;
        if (Math.abs(b.x - d.x) < (b.w + d.w) * 0.45 && Math.abs(b.y - d.y) < (b.h + d.h) * 0.45) {
          damageDrone(d, b.dmg, b.x, b.y);
          hit = true;
          break;
        }
      }
      if (hit) shipSim.bullets.splice(i, 1);
    }

    // Explosiones, chispas y cartel del súper
    for (let i = shipSim.explosions.length - 1; i >= 0; i--) {
      const ex = shipSim.explosions[i];
      ex.t += dt;
      if (Math.floor(ex.t / ex.dur) >= ex.frames.length) shipSim.explosions.splice(i, 1);
    }
    for (let i = shipSim.sparks.length - 1; i >= 0; i--) {
      const s = shipSim.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.98;
      s.vy *= 0.98;
      s.life -= dt;
      if (s.life <= 0) shipSim.sparks.splice(i, 1);
    }
    if (shipSim.banner) {
      shipSim.banner.timer -= dt;
      if (shipSim.banner.timer <= 0) shipSim.banner = null;
    }

    // ---- Dibujo ----
    for (const d of shipSim.drones) {
      if (d.dead) continue;
      if (d.hit > 0) {
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 60);
      }
      drawSprite(frameAt(DRONE_FRAMES, t, 6), d.x, d.y, d.w, d.h, false);
      if (d.hit > 0) ctx.restore();
      const bw = 34;
      ctx.fillStyle = "rgba(4, 10, 24, 0.85)";
      ctx.fillRect(d.x - bw / 2, d.y + d.h / 2 + 4, bw, 4);
      ctx.fillStyle = d.hp <= 1 ? "#ff5a4a" : "#38f294";
      ctx.fillRect(d.x - bw / 2 + 1, d.y + d.h / 2 + 5, (bw - 2) * Math.max(0, d.hp / d.maxHp), 2);
    }

    // Halo de la nave
    const rgbS = hexToRgb(e.accent || "#2ce6ff");
    const halo = ctx.createRadialGradient(px, py + 10, 4, px, py + 10, 66 + shipSim.glow * 90);
    halo.addColorStop(0, `rgba(${rgbS}, ${0.28 + shipSim.glow * 0.45})`);
    halo.addColorStop(1, `rgba(${rgbS}, 0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(px - 180, py - 160, 360, 250);

    // Nave del jugador con sus frames reales
    drawSprite(frameAt(frames, t, 12), px, py, w, h, false);

    // Escudo
    if (shipSim.shield) {
      ctx.save();
      ctx.strokeStyle = "rgba(91, 231, 255, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "#5be7ff";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(px, py, 40 + Math.sin(t * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Balas de la nave
    for (const b of shipSim.bullets) {
      const a = ammoById[b.key];
      const files = (a && a.frames) || [];
      if (!files.length) continue;
      const img = getImg(files[Math.floor(b.anim) % files.length]);
      drawSprite(img, b.x, b.y, b.w, b.h, false);
    }

    // Explosiones
    for (const ex of shipSim.explosions) {
      const idx = Math.floor(ex.t / ex.dur);
      if (idx >= ex.frames.length) continue;
      drawSprite(getImg(ex.frames[idx]), ex.x, ex.y, ex.size, ex.size, false);
    }

    // Onda expansiva del súper
    if (shipSim.shock > 0) {
      const k = 1 - shipSim.shock;
      ctx.save();
      ctx.strokeStyle = `rgba(${shipSim.shockRgb}, ${shipSim.shock * 0.8})`;
      ctx.lineWidth = 3 + shipSim.shock * 3;
      ctx.beginPath();
      ctx.arc(SCENE_W / 2, SCENE_H * 0.45, 20 + k * shipSim.shockR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Chispas
    for (const s of shipSim.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillStyle = `rgb(${s.rgb})`;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Destello de la Lanza Orbital
    if (shipSim.flash > 0) {
      ctx.fillStyle = `rgba(210, 245, 255, ${Math.min(0.55, shipSim.flash * 1.1)})`;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    }

    // Cartel del súper
    if (shipSim.banner) {
      const b = shipSim.banner;
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.timer * 2.6);
      ctx.textAlign = "center";
      ctx.font = '13px "Press Start 2P", Consolas, monospace';
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 14;
      ctx.fillText(b.text, SCENE_W / 2, 32);
      ctx.shadowBlur = 0;
      ctx.font = '9px "Press Start 2P", Consolas, monospace';
      ctx.fillStyle = "#f4f7ff";
      ctx.fillText(b.sub, SCENE_W / 2, 52);
      ctx.restore();
    }

    // Indicadores
    ctx.save();
    ctx.font = '8px "Press Start 2P", Consolas, monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(180, 215, 255, 0.85)";
    ctx.fillText(`ARMA NV.${state.detailTier}`, 12, SCENE_H - 12);
    ctx.textAlign = "right";
    ctx.fillStyle = shipSim.superCd > 0 ? "rgba(180, 215, 255, 0.45)" : e.accent || "#2ce6ff";
    ctx.fillText(shipSim.superCd > 0 ? "SÚPER CARGANDO" : "SÚPER LISTO", SCENE_W - 12, SCENE_H - 12);
    ctx.restore();
  }

  let animHandle = null;
  let lastTs = 0;
  let sceneT = 0;

  function startLoop() {
    stopLoop();
    lastTs = performance.now();
    const step = (ts) => {
      if (!state.detail) {
        animHandle = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      sceneT += dt;
      drawScene(dt);
      animHandle = requestAnimationFrame(step);
    };
    animHandle = requestAnimationFrame(step);
  }

  function stopLoop() {
    if (animHandle) {
      cancelAnimationFrame(animHandle);
      animHandle = null;
    }
  }

  function drawScene(dt) {
    const e = state.detail;
    if (!e) return;
    drawBackground(state.detailBg, e.sector, sceneT);
    if (state.detailMode === "flight") {
      if (isShip(e)) drawShipFlight(e, dt, sceneT);
      else drawFlight(e, dt, sceneT);
    } else {
      drawPortrait(e, sceneT);
    }
  }

  // ===================== EVENTOS =====================

  function exportDecisions() {
    const cands = entries.filter((e) => e.status === "candidate");
    const names = { approved: "aprobado", rejected: "rechazado", pending: "pendiente" };
    const payload = {
      juego: "Galactic Invaders DX",
      fecha: new Date().toISOString().slice(0, 10),
      propuestas: cands.map((e) => ({ id: e.id, nombre: e.name, tipo: e.kind, estado: names[verdictOf(e)] })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bestiario-decisiones.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function bindEvents() {
    $("#tabs").addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-tab]");
      if (!btn) return;
      state.tab = btn.dataset.tab;
      renderTabs();
      renderContent();
    });

    $("#content").addEventListener("click", (ev) => {
      const card = ev.target.closest(".card");
      if (!card) return;
      openDetail(entries.find((e) => e.id === card.dataset.id));
    });

    $("#callout").addEventListener("click", (ev) => {
      if (ev.target.closest("#goProposals")) {
        state.tab = "propuestas";
        renderTabs();
        renderContent();
      }
    });

    $("#btnExport").addEventListener("click", exportDecisions);

    $("#detailClose").addEventListener("click", closeDetail);
    overlay.addEventListener("mousedown", (ev) => {
      if (ev.target === overlay) closeDetail();
    });

    $("#detailInfo").addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-verdict]");
      if (!btn || !state.detail) return;
      setVerdict(state.detail, btn.dataset.verdict);
    });

    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.detailMode = btn.dataset.mode;
        if (state.detailMode === "flight") {
          resetSim();
          resetShipSim();
        }
        syncTools();
      });
    });

    document.querySelectorAll("[data-tier]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.detailTier = Math.min(4, Math.max(1, Number(btn.dataset.tier) || 1));
        syncTools();
      });
    });

    $("#btnSuper").addEventListener("click", fireShipSuper);
    $("#zoomMinus").addEventListener("click", () => {
      state.detailZoom = Math.max(0, state.detailZoom - 1);
      syncTools();
    });
    $("#zoomPlus").addEventListener("click", () => {
      state.detailZoom = Math.min(ZOOMS.length - 1, state.detailZoom + 1);
      syncTools();
    });
    $("#bgCycle").addEventListener("click", () => {
      const i = BG_MODES.indexOf(state.detailBg);
      state.detailBg = BG_MODES[(i + 1) % BG_MODES.length];
      syncTools();
    });

    document.addEventListener("keydown", (ev) => {
      if (!state.detail) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeDetail();
      } else if (ev.key === "Enter") {
        const active = document.activeElement;
        if (active && active.tagName === "BUTTON") return; // que actúe el botón enfocado
        ev.preventDefault();
        if (state.detail.status === "candidate") setVerdict(state.detail, "approved");
        else closeDetail();
      }
    });

    window.addEventListener("storage", (ev) => {
      if (ev.key !== STORAGE_KEY) return;
      state.verdicts = loadVerdicts();
      renderAll();
      if (state.detail) renderVerdict();
    });
  }

  // Animación de frames de las tarjetas
  function startCardTicker() {
    setInterval(() => {
      document.querySelectorAll(".sprite-stack").forEach((stack) => {
        const imgs = stack.children;
        if (imgs.length < 2) return;
        const cur = Math.min(imgs.length - 1, Number(stack.dataset.i || 0));
        const next = (cur + 1) % imgs.length;
        stack.dataset.i = String(next);
        imgs[cur].classList.add("off");
        imgs[next].classList.remove("off");
      });
    }, 250);
  }

  function init() {
    setupCanvas();
    const cands = entries.filter((e) => e.status === "candidate");
    state.tab = cands.some((c) => verdictOf(c) === "pending") ? "propuestas" : "todos";
    bindEvents();
    renderAll();
    startCardTicker();
  }

  init();
})();
