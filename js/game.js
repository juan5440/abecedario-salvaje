/* ============================================================
   ABECEDARIO SALVAJE · Lógica del juego
   Exploración 3D, cámara, controles táctiles y de teclado,
   lecciones, retos, mapa, diario, guardado y PWA.
   ============================================================ */
(function () {
  'use strict';
  const AV = window.AV;
  const LET = AV.LETTERS;
  const WF = AV.WORLD;
  const CAMP = AV.CAMP;
  const $ = (id) => document.getElementById(id);
  const SAVE_KEY = 'abecedario-salvaje-v1';
  const SPAWN = { x: CAMP.x - 1.2, z: CAMP.z + 6.9 };
  const SPAWN_YAW = Math.PI;
  const DEFAULT_PITCH = 0.34;
  const TAU = Math.PI * 2;

  // ------------------------------------------------------------------
  // Estado general
  // ------------------------------------------------------------------
  let renderer = null, scene = null, camera = null, world = null, explorer = null, audio = null;
  let mapBase = null, mapBaseBuilt = false;
  let estado = 'cargando'; // cargando | menu | jugando | modal
  let modalType = null;
  let lessonCtx = null;
  let lessonUnlockTick = null;
  let lessonSafetyTimer = null;
  let quiz = null;
  let howtoReturn = 'menu';
  let confirmCb = null, confirmReturn = 'menu';
  let save = null;
  let settings = defaultSettings();
  let installPrompt = null;
  let isTouch = false;

  const player = { x: SPAWN.x, z: SPAWN.z, y: 0, facing: SPAWN_YAW };
  let camYaw = SPAWN_YAW, camPitch = DEFAULT_PITCH, camDist = 6.6;
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  let stepAccum = 0;
  let lastZone = -1;
  let riverProx = 0;
  let uiAcc = 0, saveAcc = 0, mapAcc = 0;
  let toastTimer = null, zoneTimer = null;
  let menuCamSnap = true;
  const menuFocus = { x: CAMP.x, y: 0, z: CAMP.z };
  const playFocus = { x: SPAWN.x, y: 0, z: SPAWN.z };

  const input = {
    keys: {},
    joy: { x: 0, y: 0 },
    joyPointer: null,
    sprintKey: false,
    sprintBtn: false,
    sprintPointer: null,
    camPointer: null,
    camLastX: 0,
    camLastY: 0,
    camLastTime: 0
  };

  const ui = {
    hud: $('hud'),
    missionCard: $('mission-card'),
    missionLetter: $('mission-letter'),
    missionEyebrow: $('mission-eyebrow'),
    missionTitle: $('mission-title'),
    missionSite: $('mission-site'),
    missionDistance: $('mission-distance'),
    missionSubSep: document.querySelector('#mission-sub .sep'),
    missionCount: $('mission-count'),
    missionBar: $('mission-bar'),
    pointsChip: $('points-chip'),
    pointsValue: $('points-value'),
    minimapBtn: $('minimap-btn'),
    minimap: $('minimap'),
    btnPause: $('btn-pause'),
    zoneBanner: $('zone-banner'),
    zoneKicker: $('zone-kicker'),
    zoneName: $('zone-name'),
    interactionHint: $('interaction-hint'),
    interactionText: $('interaction-text'),
    joystick: $('joystick'),
    joystickKnob: $('joystick-knob'),
    btnJournal: $('btn-journal'),
    btnMap: $('btn-map'),
    btnSprint: $('btn-sprint'),
    btnInteract: $('btn-interact'),
    interactLabel: $('interact-label'),
    toast: $('toast'),
    loadingScreen: $('loading-screen'),
    loadingFill: $('loading-fill'),
    loadingLabel: $('loading-label'),
    menuScreen: $('menu-screen'),
    btnContinue: $('btn-continue'),
    continueLabel: $('continue-label'),
    btnNew: $('btn-new'),
    btnNewLabel: $('btn-new-label'),
    btnNewSub: $('btn-new-sub'),
    btnHowto: $('btn-howto'),
    btnInstallMenu: $('btn-install-menu'),
    modalRoot: $('modal-root'),
    modal: $('modal'),
    fatal: $('fatal'),
    fatalText: $('fatal-text')
  };

  // ------------------------------------------------------------------
  // Utilidades
  // ------------------------------------------------------------------
  function defaultSettings() {
    return { sound: true, voice: true, quality: 'auto' };
  }
  function defaultSave(prevSettings) {
    return {
      version: 1,
      collected: 0,
      points: 0,
      quizDone: 0,
      quizCorrect: 0,
      quizQuestions: 0,
      time: 0,
      finished: false,
      player: { x: SPAWN.x, z: SPAWN.z, camYaw: SPAWN_YAW, camPitch: DEFAULT_PITCH },
      settings: Object.assign(defaultSettings(), prevSettings || {}),
      gameplay: AV.Gameplay ? AV.Gameplay.serialize() : null
    };
  }
  function fmtNum(n) {
    return String(Math.max(0, Math.round(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function fmtDist(m) {
    if (m >= 1000) return (m / 1000).toFixed(1).replace('.', ',') + ' km';
    return Math.max(1, Math.round(m)) + ' m';
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + 'h ' + String(m).padStart(2, '0') + 'm';
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function defaultCamDist() {
    return (window.innerWidth < 620 && window.innerHeight > window.innerWidth) ? 7.2 : 6.6;
  }
  function safe(fn, fallback) {
    try { return fn(); } catch (e) { return fallback; }
  }

  function setLoading(pct, label) {
    if (ui.loadingFill) ui.loadingFill.style.width = Math.max(4, Math.min(100, pct)) + '%';
    if (label && ui.loadingLabel) ui.loadingLabel.textContent = label;
  }
  function showFatal(msg) {
    ui.loadingScreen.classList.add('hidden');
    ui.menuScreen.classList.add('hidden');
    ui.fatal.classList.remove('hidden');
    if (msg && ui.fatalText) ui.fatalText.textContent = msg;
  }

  // ------------------------------------------------------------------
  // Guardado
  // ------------------------------------------------------------------
  function sanitizeSave(raw) {
    if (!raw || typeof raw !== 'object' || raw.version !== 1) return null;
    const s = defaultSave(raw.settings);
    s.settings = Object.assign(defaultSettings(), raw.settings || {});
    if (!['auto', 'high', 'medium', 'low'].includes(s.settings.quality)) s.settings.quality = 'auto';
    s.settings.sound = raw.settings && typeof raw.settings.sound === 'boolean' ? raw.settings.sound : true;
    s.settings.voice = raw.settings && typeof raw.settings.voice === 'boolean' ? raw.settings.voice : true;
    s.collected = AV.clamp(Math.floor(Number(raw.collected) || 0), 0, 27);
    s.points = Math.max(0, Math.floor(Number(raw.points) || 0));
    s.quizDone = AV.clamp(Math.floor(Number(raw.quizDone) || 0), 0, 5);
    s.quizCorrect = Math.max(0, Math.floor(Number(raw.quizCorrect) || 0));
    s.quizQuestions = Math.max(0, Math.floor(Number(raw.quizQuestions) || 0));
    s.time = Math.max(0, Number(raw.time) || 0);
    s.finished = !!raw.finished && s.collected >= 27;
    const rp = raw.player || {};
    s.player.x = Number.isFinite(Number(rp.x)) ? Number(rp.x) : SPAWN.x;
    s.player.z = Number.isFinite(Number(rp.z)) ? Number(rp.z) : SPAWN.z;
    s.player.camYaw = Number.isFinite(Number(rp.camYaw)) ? Number(rp.camYaw) : SPAWN_YAW;
    s.player.camPitch = AV.clamp(Number.isFinite(Number(rp.camPitch)) ? Number(rp.camPitch) : DEFAULT_PITCH, -0.08, 0.98);
    s.gameplay = AV.Gameplay ? AV.Gameplay.serialize() : null;
    return s;
  }
  function readSave() {
    return safe(() => {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return sanitizeSave(JSON.parse(raw));
    }, null);
  }
  function persist() {
    if (!save) return;
    save.player.x = player.x;
    save.player.z = player.z;
    save.player.camYaw = camYaw;
    save.player.camPitch = camPitch;
    save.settings = Object.assign(save.settings || {}, settings);
    if (AV.Gameplay) save.gameplay = AV.Gameplay.serialize();
    safe(() => window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)));
  }

  function applyAudioSettings() {
    if (!audio) return;
    audio.setMuted(!settings.sound);
    audio.setVoice(!!settings.voice);
  }

  // ------------------------------------------------------------------
  // Cámara
  // ------------------------------------------------------------------
  function computeDesiredCamera(out) {
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    let x = camTarget.x - fx * cp * camDist;
    let z = camTarget.z - fz * cp * camDist;
    let y = camTarget.y + sp * camDist + 0.35;
    x = AV.clamp(x, -880, 880);
    z = AV.clamp(z, -880, 880);
    const minY = world.terrainHeight(x, z) + 0.72;
    if (y < minY) y = minY;
    out.set(x, y, z);
    return out;
  }
  const _desired = new THREE.Vector3();
  const _target = new THREE.Vector3();
  function snapCamera() {
    if (!world) return;
    _target.set(player.x, player.y + 1.55, player.z);
    camTarget.copy(_target);
    computeDesiredCamera(_desired);
    camPos.copy(_desired);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
  }
  function updateGameCamera(dt) {
    _target.set(player.x, player.y + 1.55, player.z);
    camTarget.lerp(_target, 1 - Math.exp(-dt * 10));
    computeDesiredCamera(_desired);
    camPos.lerp(_desired, 1 - Math.exp(-dt * 11));
    const minY = world.terrainHeight(camPos.x, camPos.z) + 0.68;
    if (camPos.y < minY) camPos.y = minY;
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
  }
  function updateMenuCamera(dt, t, snap) {
    if (!camera) return;
    menuFocus.y = world.campY;
    const a = 0.58 + Math.sin(t * 0.055) * 0.36;
    const rad = 24.5 + Math.sin(t * 0.041 + 1) * 2.0;
    const dx = CAMP.x + Math.sin(a) * rad * 0.94;
    const dz = CAMP.z + Math.cos(a) * rad;
    const dy = world.campY + 8.6 + Math.sin(t * 0.12) * 0.45;
    if (snap || menuCamSnap) {
      camPos.set(dx, dy, dz);
      menuCamSnap = false;
    } else {
      camPos.x += (dx - camPos.x) * Math.min(1, dt * 2.2);
      camPos.y += (dy - camPos.y) * Math.min(1, dt * 2.2);
      camPos.z += (dz - camPos.z) * Math.min(1, dt * 2.2);
    }
    camTarget.set(CAMP.x - 2.2 + Math.sin(t * 0.07) * 2.4, world.campY + 3.4, CAMP.z - 9.5);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
  }

  // ------------------------------------------------------------------
  // Pantallas y HUD
  // ------------------------------------------------------------------
  function setHudVisible(v) {
    ui.hud.classList.toggle('hidden', !v);
    ui.hud.setAttribute('aria-hidden', v ? 'false' : 'true');
    if (!v) {
      ui.interactionHint.classList.add('hidden');
      ui.zoneBanner.classList.remove('show');
    }
  }
  function showZone(kicker, name) {
    ui.zoneKicker.textContent = kicker;
    ui.zoneName.textContent = name;
    ui.zoneBanner.classList.add('show');
    clearTimeout(zoneTimer);
    zoneTimer = setTimeout(() => ui.zoneBanner.classList.remove('show'), 3400);
  }
  function notify(text, ms) {
    ui.toast.textContent = text;
    ui.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove('show'), ms || 3000);
  }
  function updatePoints(bump) {
    ui.pointsValue.textContent = fmtNum(save ? save.points : 0);
    if (bump) {
      ui.pointsChip.classList.remove('bump');
      void ui.pointsChip.offsetWidth;
      ui.pointsChip.classList.add('bump');
    }
  }
  function updateHudStatic() {
    if (!save) return;
    const idx = save.collected;
    updatePoints(false);
    ui.missionCount.textContent = idx + '/27';
    ui.missionBar.style.width = ((idx / 27) * 100).toFixed(1) + '%';
    if (idx < 27) {
      const d = LET[idx];
      ui.missionLetter.textContent = d.letter;
      ui.missionLetter.classList.remove('complete');
      ui.missionEyebrow.textContent = 'MISIÓN ACTUAL';
      ui.missionTitle.textContent = 'Encuentra la letra ' + d.letter;
      ui.missionSite.textContent = d.site;
      ui.missionSubSep.style.display = '';
      ui.missionDistance.style.display = '';
      ui.btnInteract.classList.remove('hidden');
    } else {
      ui.missionLetter.textContent = '★';
      ui.missionLetter.classList.add('complete');
      ui.missionEyebrow.textContent = 'EXPEDICIÓN COMPLETADA';
      ui.missionTitle.textContent = '¡Abecedario completo!';
      ui.missionSite.textContent = 'Explora el valle libremente';
      ui.missionSubSep.style.display = 'none';
      ui.missionDistance.style.display = 'none';
      ui.btnInteract.classList.add('hidden');
      ui.interactionHint.classList.add('hidden');
    }
  }
  function updateHudDynamic(force) {
    if (!save || !world) return;
    if (save.collected < 27) {
      const d = LET[save.collected];
      ui.missionDistance.textContent = fmtDist(Math.hypot(player.x - d.x, player.z - d.z));
      ui.missionSite.textContent = d.site;
    }
    drawMinimap();
  }
  function updateMenuUI() {
    const hasProgress = !!(save && (save.collected > 0 || save.finished || save.time > 5));
    ui.btnContinue.classList.toggle('hidden', !hasProgress);
    if (hasProgress) {
      ui.continueLabel.textContent = save.finished
        ? '27 de 27 letras · Explora libremente'
        : save.collected + ' de 27 letras · ' + fmtNum(save.points) + ' ✦';
      ui.btnNewLabel.textContent = 'Nueva expedición';
      ui.btnNewSub.textContent = save.collected > 0 ? 'Empezar de cero' : 'Nueva partida';
      ui.btnNew.classList.remove('btn-primary');
      ui.btnNew.classList.add('btn-ghost');
    } else {
      ui.btnNewLabel.textContent = 'Comenzar expedición';
      ui.btnNewSub.textContent = 'Nueva partida';
      ui.btnNew.classList.add('btn-primary');
      ui.btnNew.classList.remove('btn-ghost');
    }
    refreshInstallButtons();
  }
  function refreshInstallButtons() {
    const show = !!installPrompt && !isStandalone();
    ui.btnInstallMenu.classList.toggle('hidden', !show);
  }
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function hideModalDom() {
    ui.modalRoot.classList.add('hidden');
    ui.modalRoot.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    ui.modal.innerHTML = '';
    modalType = null;
  }
  function closeModalToGame() {
    hideModalDom();
    lessonCtx = null;
    quiz = null;
    estado = 'jugando';
    clearInputs();
    if (audio) { audio.stopVoice(); audio.close(); }
    if (ui.zoneBanner) ui.zoneBanner.classList.remove('show');
    setHudVisible(true);
    ui.hud.setAttribute('aria-hidden', 'false');
    ui.modalRoot.classList.add('hidden');
    updateHudStatic();
    updateHudDynamic(true);
  }
  function hideMenuAndPlay() {
    ui.menuScreen.classList.add('leaving');
    setTimeout(() => {
      if (estado !== 'menu') {
        ui.menuScreen.classList.add('hidden');
        ui.menuScreen.classList.remove('leaving');
      }
    }, 480);
    document.body.classList.remove('modal-open', 'is-loading');
    setHudVisible(true);
  }

  // ------------------------------------------------------------------
  // Entrar al menú / iniciar / continuar
  // ------------------------------------------------------------------
  function applyVersionLabels() {
    const v = AV.VERSION ? AV.VERSION.string : '1.0.0';
    if (location.protocol === 'file:') {
      const dl = document.getElementById('btn-download-apk');
      const doc = document.getElementById('btn-manual');
      if (dl) dl.classList.add('hidden');
      if (doc) doc.classList.add('hidden');
    }
    for (const id of ['menu-version', 'loading-version', 'pause-version']) {
      const el = document.getElementById(id);
      if (el) el.textContent = 'v' + v;
    }
  }
  function enterMenu(snap) {
    estado = 'menu';
    clearInputs();
    hideModalDom();
    lessonCtx = null;
    quiz = null;
    if (audio) audio.stopVoice();
    ui.menuScreen.classList.remove('hidden', 'leaving');
    ui.loadingScreen.classList.add('hidden');
    if (explorer) explorer.group.visible = false;
    setHudVisible(false);
    document.body.classList.remove('modal-open', 'is-loading');
    applyVersionLabels();
    updateMenuUI();
    menuCamSnap = snap !== false;
    updateMenuCamera(0.016, performance.now() / 1000, true);
  }

  function startNewGame() {
    if (!world) return;
    audio.init(); audio.resume();
    const prev = Object.assign(defaultSettings(), settings || {});
    save = defaultSave(prev);
    if (AV.Gameplay) AV.Gameplay.reset();
    settings = save.settings;
    applyAudioSettings();
    player.x = SPAWN.x; player.z = SPAWN.z; player.facing = SPAWN_YAW;
    player.y = world.walkHeight(player.x, player.z);
    camYaw = SPAWN_YAW; camPitch = DEFAULT_PITCH; camDist = defaultCamDist();
    stepAccum = 0; lastZone = -1; uiAcc = 0; saveAcc = 0;
    explorer.group.visible = true;
    explorer.phase = 0; explorer.blend = 0; explorer.lean = 0;
    explorer.group.position.set(player.x, player.y, player.z);
    explorer.group.rotation.y = player.facing;
    world.setActiveLetter(0);
    hideModalDom();
    lessonCtx = null; quiz = null;
    estado = 'jugando';
    updateHudStatic(); updateHudDynamic(true);
    snapCamera();
    clearInputs();
    hideMenuAndPlay();
    audio.open();
    persist();
    setTimeout(() => {
      if (estado === 'jugando' || estado === 'modal') showZone('RESERVA NATURAL', 'Valle de las Letras');
    }, 620);
    setTimeout(() => {
      if (estado === 'jugando' && save && save.collected === 0) {
        notify(isTouch ? 'Mueve el joystick y sigue el haz dorado ✦' : 'Muévete con W A S D y sigue el haz dorado ✦', 4400);
      }
    }, 4400);
  }

  function continueGame() {
    if (!world) return;
    if (!save) { startNewGame(); return; }
    audio.init(); audio.resume();
    settings = save.settings || defaultSettings();
    if (AV.Gameplay) {
      AV.Gameplay.loadSave(save.gameplay);
      if (save.collected >= 27) AV.Gameplay.onAlphabetComplete();
    }
    applyAudioSettings();
    let px = save.player.x, pz = save.player.z;
    if (!Number.isFinite(px) || !Number.isFinite(pz) || !world.canStand(px, pz) || world.collidesAt(px, pz)) {
      px = SPAWN.x; pz = SPAWN.z;
    }
    player.x = px; player.z = pz;
    player.y = world.walkHeight(px, pz);
    camYaw = Number.isFinite(save.player.camYaw) ? save.player.camYaw : SPAWN_YAW;
    camPitch = AV.clamp(Number.isFinite(save.player.camPitch) ? save.player.camPitch : DEFAULT_PITCH, -0.08, 0.98);
    camDist = defaultCamDist();
    player.facing = camYaw;
    stepAccum = 0; lastZone = -1; uiAcc = 0; saveAcc = 0;
    explorer.group.visible = true;
    explorer.phase = 0; explorer.blend = 0; explorer.lean = 0;
    explorer.group.position.set(player.x, player.y, player.z);
    explorer.group.rotation.y = player.facing;
    const activeIdx = save.collected < 27 ? save.collected : -1;
    world.setActiveLetter(activeIdx);
    hideModalDom();
    lessonCtx = null; quiz = null;
    estado = 'jugando';
    updateHudStatic(); updateHudDynamic(true);
    snapCamera();
    clearInputs();
    hideMenuAndPlay();
    audio.open();
    if (save.collected >= 27 && !save.finished) {
      setTimeout(() => {
        if (estado === 'jugando') {
          save.finished = true;
          persist();
          openFinal();
        }
      }, 750);
    } else {
      setTimeout(() => {
        if (estado === 'jugando') {
          if (!maybeQuiz()) {
            if (save.collected > 0 && save.collected < 27) {
              const d = LET[save.collected];
              notify('Siguiente letra: ' + d.letter + ' · ' + d.site + ' ✦', 3200);
            }
          }
        }
      }, 700);
    }
    persist();
  }

  // ------------------------------------------------------------------
  // Mapa: base en caché, minimapa y mapa completo
  // ------------------------------------------------------------------
  function buildMapBase() {
    if (mapBaseBuilt) return;
    const S = 1024, cells = 144;
    const low = document.createElement('canvas');
    low.width = cells; low.height = cells;
    const lctx = low.getContext('2d');
    const img = lctx.createImageData(cells, cells);
    function palette(h) {
      if (h < 1.12) return [34, 82, 94];
      if (h < 8) { const t = (h - 1.12) / 6.88; return [Math.round(50 + t * 22), Math.round(94 + t * 16), Math.round(64 + t * 8)]; }
      if (h < 18) { const t = (h - 8) / 10; return [Math.round(72 + t * 52), Math.round(110 + t * 12), Math.round(72 + t * 8)]; }
      if (h < 34) { const t = (h - 18) / 16; return [Math.round(124 + t * 18), Math.round(122 - t * 6), Math.round(80 + t * 35)]; }
      if (h < 52) { const t = (h - 34) / 18; return [Math.round(142 - t * 36), Math.round(116 - t * 35), Math.round(115 - t * 30)]; }
      const t = AV.clamp((h - 52) / 14, 0, 1);
      return [Math.round(106 + t * 118), Math.round(81 + t * 140), Math.round(85 + t * 137)];
    }
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const wx = ((x + 0.5) / cells) * WF.size - WF.half;
        const wz = ((y + 0.5) / cells) * WF.size - WF.half;
        const h = world.terrainHeight(wx, wz);
        let c = palette(h);
        if (h >= 1.12) {
          const nw = world.terrainHeight(wx - 5, wz - 5);
          const se = world.terrainHeight(wx + 5, wz + 5);
          let shade = AV.clamp(1 - (nw - se) * 0.055, 0.82, 1.16);
          // Luz cálida en laderas que miran al norte/oeste
          const rough = fbmMap(wx, wz);
          shade *= 0.95 + rough * 0.1;
          c = c.map((v) => Math.min(255, Math.round(v * shade)));
        }
        const o = (y * cells + x) * 4;
        img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
    }
    lctx.putImageData(img, 0, 0);
    const base = document.createElement('canvas');
    base.width = S; base.height = S;
    const ctx = base.getContext('2d');
    ctx.fillStyle = '#12261a';
    ctx.fillRect(0, 0, S, S);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(low, 0, 0, S, S);

    const mapX = (x) => ((x + WF.half) / WF.size) * S;
    const mapY = (z) => ((z + WF.half) / WF.size) * S;
    const wScale = S / WF.size;

    // Río dibujado con trazo suave para mejorar la silueta
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const riverPath = () => {
      ctx.beginPath();
      for (let z = -WF.half; z <= WF.half; z += 4) {
        const px = mapX(world.riverX(z)), py = mapY(z);
        if (z === -WF.half) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    };
    riverPath();
    ctx.strokeStyle = 'rgba(15, 46, 48, 0.85)';
    ctx.lineWidth = (2 * 13.2) * wScale;
    ctx.stroke();
    riverPath();
    ctx.strokeStyle = 'rgba(40, 103, 114, 0.95)';
    ctx.lineWidth = (2 * 11.4) * wScale;
    ctx.stroke();
    riverPath();
    ctx.strokeStyle = 'rgba(108, 182, 176, 0.34)';
    ctx.lineWidth = 3.4 * wScale;
    ctx.stroke();

    // Puentes
    world.bridges.forEach((b) => {
      const cx = mapX(b.rx), cy = mapY(b.z);
      const w = (2 * b.half) * wScale, h = 5.4 * wScale;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#c58f50';
      ctx.strokeStyle = '#4d331d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const rr = 6;
      ctx.moveTo(-w / 2 + rr, -h / 2);
      ctx.lineTo(w / 2 - rr, -h / 2); ctx.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr);
      ctx.lineTo(w / 2, h / 2 - rr); ctx.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2);
      ctx.lineTo(-w / 2 + rr, h / 2); ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr);
      ctx.lineTo(-w / 2, -h / 2 + rr); ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(70, 44, 22, 0.5)';
      ctx.lineWidth = 1.5;
      for (let k = -2; k <= 2; k++) {
        if (k === 0) continue;
        ctx.beginPath(); ctx.moveTo((k / 5.5) * (w / 2), -h / 2 + 2); ctx.lineTo((k / 5.5) * (w / 2), h / 2 - 2); ctx.stroke();
      }
      ctx.restore();
    });

    // Viñeta sutil para centrar la mirada
    const vg = ctx.createRadialGradient(S / 2, S / 2, S * 0.35, S / 2, S / 2, S * 0.75);
    vg.addColorStop(0, 'rgba(4, 12, 8, 0)');
    vg.addColorStop(1, 'rgba(4, 12, 8, 0.48)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, S, S);

    mapBase = base;
    mapBaseBuilt = true;
  }
  function fbmMap(x, z) {
    // Ruido barato y determinista para dar textura al mapa.
    const a = Math.sin(x * 0.043 + z * 0.019) * 0.5 + 0.5;
    const b = Math.sin(x * 0.012 - z * 0.031 + 1.7) * 0.5 + 0.5;
    return a * 0.55 + b * 0.45;
  }

  function mapXYWorld(x, z, size, pad) {
    return [size / 2 + (x / WF.half) * (size / 2 - pad), size / 2 + (z / WF.half) * (size / 2 - pad)];
  }
  function drawPill(ctx, text, x, y, opts) {
    ctx.save();
    ctx.font = opts.font;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 18, h = opts.h || 26;
    ctx.fillStyle = opts.bg || 'rgba(7, 18, 12, 0.82)';
    ctx.strokeStyle = opts.stroke || 'rgba(255, 220, 160, 0.28)';
    ctx.lineWidth = 1.5;
    const rx = x - w / 2, ry = y - h / 2, r = h / 2;
    ctx.beginPath();
    ctx.moveTo(rx + r, ry); ctx.lineTo(rx + w - r, ry); ctx.arc(rx + w - r, ry + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(rx + r, ry + h); ctx.arc(rx + r, ry + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = opts.color || '#f7eedc';
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }
  function drawTent(ctx, x, y, size, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = fill || '#8fd0c2';
    ctx.strokeStyle = stroke || '#0a1a12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -size); ctx.lineTo(size, size * 0.72); ctx.lineTo(-size, size * 0.72); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(0, size * 0.72); ctx.stroke();
    ctx.restore();
  }
  function drawArrowPlayer(ctx, x, y, rot, size) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 6;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0a1a12'; ctx.lineWidth = Math.max(1.5, size * 0.16);
    ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.72, size * 0.78); ctx.lineTo(0, size * 0.42); ctx.lineTo(-size * 0.72, size * 0.78); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawMinimap() {
    if (!mapBase || !ui.minimap || !world) return;
    const ctx = ui.minimap.getContext('2d');
    const S = ui.minimap.width; // 288
    const R = 66; // radio del mundo visible en metros
    const half = S / 2;
    const scale = half / R;
    const t = performance.now() / 1000;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = '#12261a';
    ctx.fillRect(0, 0, S, S);
    // Recorte del mapa base alrededor del jugador
    const baseSize = 1024;
    const srcPerMeter = baseSize / WF.size;
    const sx = (player.x - R + WF.half) * srcPerMeter;
    const sy = (player.z - R + WF.half) * srcPerMeter;
    const sw = 2 * R * srcPerMeter;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(mapBase, sx, sy, sw, sw, 0, 0, S, S);

    const toMap = (x, z) => [half + (x - player.x) * scale, half + (z - player.z) * scale];
    const active = save && save.collected < 27 ? save.collected : -1;

    // Cono de visión
    const camAng = Math.atan2(Math.cos(camYaw), Math.sin(camYaw));
    ctx.save();
    ctx.translate(half, half);
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 112);
    grad.addColorStop(0, 'rgba(255, 244, 214, 0.24)');
    grad.addColorStop(1, 'rgba(255, 244, 214, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 112, camAng - 0.5, camAng + 0.5); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Santuarios ya conseguidos
    if (save) {
      const doneCount = save.collected >= 27 ? 27 : save.collected;
      for (let i = 0; i < doneCount; i++) {
        if (i === active) continue;
        const d = LET[i];
        const dx = d.x - player.x, dz = d.z - player.z;
        if (Math.hypot(dx, dz) < R * 0.94) {
          const p = toMap(d.x, d.z);
          ctx.fillStyle = '#f3d999';
          ctx.strokeStyle = 'rgba(8, 20, 14, 0.85)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, TAU); ctx.fill(); ctx.stroke();
        }
      }
    }
    // Campamento
    {
      const distC = Math.hypot(CAMP.x - player.x, CAMP.z - player.z);
      if (distC < R * 0.94) {
        const p = toMap(CAMP.x, CAMP.z);
        ctx.fillStyle = 'rgba(8, 20, 14, 0.85)';
        ctx.beginPath(); ctx.arc(p[0], p[1], 13, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(143, 208, 194, 0.7)'; ctx.lineWidth = 2; ctx.stroke();
        drawTent(ctx, p[0], p[1] + 1, 7, '#8fd0c2', '#0a1a12');
      } else {
        // Indicador del campamento en el borde
        const ang = Math.atan2(CAMP.z - player.z, CAMP.x - player.x);
        const px = half + Math.cos(ang) * half * 0.86, py = half + Math.sin(ang) * half * 0.86;
        ctx.fillStyle = 'rgba(8, 20, 14, 0.8)';
        ctx.beginPath(); ctx.arc(px, py, 11, 0, TAU); ctx.fill();
        drawTent(ctx, px, py + 1, 5.5, '#8fd0c2', '#0a1a12');
      }
    }
    // Objetivo actual
    if (active >= 0) {
      const d = LET[active];
      const dx = d.x - player.x, dz = d.z - player.z;
      const dist = Math.hypot(dx, dz);
      let px, py, edge = false;
      if (dist < R * 0.8) {
        const p = toMap(d.x, d.z); px = p[0]; py = p[1];
      } else {
        const ang = Math.atan2(dz, dx);
        px = half + Math.cos(ang) * half * 0.78; py = half + Math.sin(ang) * half * 0.78;
        edge = true;
      }
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
      ctx.save();
      if (!edge) {
        ctx.strokeStyle = 'rgba(255, 205, 105, ' + (0.25 + pulse * 0.35) + ')';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(px, py, 20 + pulse * 9, 0, TAU); ctx.stroke();
      }
      // Pico direccional si está fuera de vista
      if (edge) {
        const ang = Math.atan2(dz, dx);
        ctx.translate(px, py); ctx.rotate(ang);
        ctx.fillStyle = '#ffc85c';
        ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(13, -8); ctx.lineTo(13, 8); ctx.closePath(); ctx.fill();
        ctx.rotate(-ang);
        ctx.translate(-px, -py);
      }
      const g = ctx.createRadialGradient(px - 6, py - 7, 2, px, py, 23);
      g.addColorStop(0, '#fff2c7'); g.addColorStop(0.55, '#ffc85c'); g.addColorStop(1, '#d88f27');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(px, py, 21, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#2b1a04';
      ctx.font = '900 24px Cinzel, Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(d.letter, px, py + 2);
      ctx.restore();
    }
    // Jugador en el centro
    const pAng = Math.PI - player.facing;
    drawArrowPlayer(ctx, half, half, pAng, 13);
    // Brillo superior
    const topG = ctx.createLinearGradient(0, 0, 0, 50);
    topG.addColorStop(0, 'rgba(4, 12, 8, 0.4)'); topG.addColorStop(1, 'rgba(4, 12, 8, 0)');
    ctx.fillStyle = topG; ctx.fillRect(0, 0, S, 50);
  }

  function drawBigMap() {
    if (!mapBase || !world) return;
    const canvas = $('bigmap');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const S = canvas.width; // 1024
    const PAD = 58;
    ctx.clearRect(0, 0, S, S);
    ctx.drawImage(mapBase, 0, 0, S, S);
    const mp = (x, z) => mapXYWorld(x, z, S, PAD);
    const active = save && save.collected < 27 ? save.collected : -1;
    const doneCount = save ? (save.collected >= 27 ? 27 : save.collected) : 0;

    // Caminos y senderos decorativos entre campamento y primeros santuarios (punteado)
    if (save && active >= 0) {
      const d = LET[active];
      const pp = mp(player.x, player.z), tp = mp(d.x, d.z);
      ctx.save();
      ctx.setLineDash([9, 11]);
      ctx.strokeStyle = 'rgba(255, 210, 120, 0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pp[0], pp[1]); ctx.lineTo(tp[0], tp[1]); ctx.stroke();
      ctx.restore();
    }

    // Santuarios futuros
    for (let i = 0; i < 27; i++) {
      if (i < doneCount || i === active) continue;
      const p = mp(LET[i].x, LET[i].z);
      ctx.save();
      ctx.fillStyle = 'rgba(7, 18, 12, 0.62)';
      ctx.strokeStyle = 'rgba(247, 238, 220, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(p[0], p[1], 16, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(247, 238, 220, 0.6)';
      ctx.font = '700 20px Cinzel, Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', p[0], p[1] + 1);
      ctx.restore();
    }
    // Santuarios conseguidos
    for (let i = 0; i < doneCount; i++) {
      if (i === active) continue;
      const d = LET[i];
      const p = mp(d.x, d.z);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8;
      ctx.fillStyle = '#f1d693';
      ctx.strokeStyle = 'rgba(8, 20, 14, 0.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p[0], p[1], 21, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#3a2508';
      ctx.font = '900 25px Cinzel, Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(d.letter, p[0], p[1] + 2);
      ctx.restore();
    }
    // Campamento
    {
      const p = mp(CAMP.x, CAMP.z);
      ctx.save();
      ctx.fillStyle = 'rgba(8, 20, 14, 0.88)';
      ctx.strokeStyle = '#8fd0c2'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(p[0], p[1], 26, 0, TAU); ctx.fill(); ctx.stroke();
      drawTent(ctx, p[0], p[1] + 3, 14, '#8fd0c2', '#0a1a12');
      ctx.restore();
      drawPill(ctx, 'Campamento base', p[0], p[1] + 54, {
        font: '700 23px "Nunito Sans", sans-serif', bg: 'rgba(7, 18, 12, 0.82)', color: '#bfeee4', stroke: 'rgba(143, 208, 194, 0.32)', h: 32
      });
    }
    // Objetivo actual con halo
    if (active >= 0) {
      const d = LET[active];
      const p = mp(d.x, d.z);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 205, 105, 0.4)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p[0], p[1], 52, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 205, 105, 0.2)';
      ctx.beginPath(); ctx.arc(p[0], p[1], 68, 0, TAU); ctx.stroke();
      const g = ctx.createRadialGradient(p[0] - 9, p[1] - 11, 3, p[0], p[1], 36);
      g.addColorStop(0, '#fff2c7'); g.addColorStop(0.55, '#ffc85c'); g.addColorStop(1, '#d88f27');
      ctx.fillStyle = g; ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(p[0], p[1], 34, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#2b1a04';
      ctx.font = '900 42px Cinzel, Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(d.letter, p[0], p[1] + 3);
      ctx.restore();
      // Etiqueta del santuario (arriba o abajo según el borde)
      const above = p[1] > 180;
      const ly = above ? p[1] - 68 : p[1] + 68;
      drawPill(ctx, d.site, AV.clamp(p[0], 160, S - 160), ly, {
        font: '700 25px "Nunito Sans", sans-serif', bg: 'rgba(7, 18, 12, 0.88)', color: '#ffe3a6', stroke: 'rgba(255, 205, 110, 0.4)', h: 36
      });
    }
    // Jugador
    {
      const p = mp(player.x, player.z);
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(p[0], p[1], 23, 0, TAU); ctx.fill();
      ctx.restore();
      drawArrowPlayer(ctx, p[0], p[1], Math.PI - player.facing, 22);
    }
    // Rosa de los vientos
    {
      const cx = S - 78, cy = 78;
      ctx.save();
      ctx.fillStyle = 'rgba(7, 18, 12, 0.72)';
      ctx.strokeStyle = 'rgba(255, 220, 160, 0.32)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 42, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffc85c';
      ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx - 8, cy); ctx.lineTo(cx + 8, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(247,238,220,0.5)';
      ctx.beginPath(); ctx.moveTo(cx, cy + 26); ctx.lineTo(cx - 7, cy); ctx.lineTo(cx + 7, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe3a6'; ctx.font = '900 18px "Nunito Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, cy - 20);
      ctx.restore();
    }
  }

  function mapHTML() {
    let missionHTML;
    if (save.collected < 27) {
      const d = LET[save.collected];
      const dist = Math.hypot(player.x - d.x, player.z - d.z);
      missionHTML = '<div class="mini-letter">' + d.letter + '</div><div><strong>Encuentra la letra ' + d.letter + '</strong><span>' + d.site + ' · ' + fmtDist(dist) + '</span></div>';
    } else {
      missionHTML = '<div class="mini-letter">★</div><div><strong>¡Abecedario completo!</strong><span>Explora el valle libremente</span></div>';
    }
    return `
      <div class="modal-head">
        <div><span class="eyebrow">MAPA DEL VALLE</span><h2 class="modal-title">Reserva Valle de las Letras</h2></div>
        <button class="modal-close" data-action="close-modal" aria-label="Cerrar mapa">✕</button>
      </div>
      <div class="map-layout">
        <div class="map-wrap"><canvas id="bigmap" width="1024" height="1024" aria-label="Mapa del valle con santuarios y puentes"></canvas></div>
        <div class="map-side">
          <div class="map-mission">${missionHTML}</div>
          <ul class="map-legend">
            <li><span class="legend-dot you"></span>Tú</li>
            <li><span class="legend-dot"></span>Letra actual</li>
            <li><span class="legend-dot collected"></span>Letra lograda</li>
            <li><span class="legend-dot future"></span>Por descubrir</li>
            <li><span class="legend-dot camp"></span>Campamento</li>
            <li><span class="legend-bridge"></span>Puente</li>
            <li><span class="legend-water"></span>Río</li>
          </ul>
          <p class="map-tip">El río no se puede cruzar a pie: usa los puentes de madera. La letra dorada marca tu próxima parada; el punto blanco eres tú.</p>
          <button class="btn btn-primary" data-action="close-modal">Volver a la expedición</button>
        </div>
      </div>`;
  }
  function openMap() {
    if (!save || !mapBaseBuilt) return;
    if (audio) { audio.init(); audio.resume(); audio.open(); }
    showModal('map', mapHTML(), 'map-modal');
    drawBigMap();
  }

  // ------------------------------------------------------------------
  // Modales genéricos
  // ------------------------------------------------------------------
  function showModal(type, html, cls) {
    clearInputs();
    if (audio) { audio.stopVoice(); }
    modalType = type;
    estado = 'modal';
    ui.modal.className = 'modal-card ' + (cls || '');
    ui.modal.innerHTML = html;
    ui.modalRoot.classList.remove('hidden');
    ui.modalRoot.setAttribute('aria-hidden', 'false');
    ui.modal.setAttribute('tabindex', '-1');
    document.body.classList.add('modal-open');
    ui.hud.setAttribute('aria-hidden', 'true');
    ui.zoneBanner.classList.remove('show');
    ui.toast.classList.remove('show');
    ui.modal.scrollTop = 0;
    requestAnimationFrame(() => { try { ui.modal.focus({ preventScroll: true }); } catch (e) { /* nada */ } });
  }

  function modalRootClick(e) {
    const btn = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!btn || !ui.modalRoot.contains(btn)) return;
    if (btn.disabled) return;
    const action = btn.dataset.action;
    handleModalAction(action, btn, e);
  }
  function modalRootInput(e) { /* reservado */ }

  // ------------------------------------------------------------------
  // Lección de letra
  // ------------------------------------------------------------------
  function speakLesson(idx, onEnd) {
    const d = LET[idx];
    if (!d) return;
    audio.speak('Letra ' + d.name + ': ' + d.word + '. ' + d.fact, { rate: 0.92, onEnd: onEnd });
  }
  function lessonHTML(idx, isNew) {
    const d = LET[idx];
    const chars = Array.from(d.upper);
    const first = chars[0], rest = chars.slice(1).join('');
    let small = '';
    if (isNew) {
      if (idx === 26) small = '¡Completa la expedición!';
      else if ((idx + 1) % 5 === 0) small = 'Después: Reto del Búho 🦉';
      else small = 'Siguiente: letra ' + LET[idx + 1].letter + ' · ' + LET[idx + 1].site;
    }
    return `
      <div class="lesson-top">
        <span class="pill">${isNew ? 'Letra ' + (idx + 1) + ' de 27' : 'Repaso · Letra ' + (idx + 1) + ' de 27'}</span>
        <div class="lesson-top-right">
          ${isNew ? '<span class="pill lesson-discovered">✦ Letra descubierta</span>' : '<span class="pill">Mi diario</span>'}
          ${isNew ? '' : '<button class="modal-close" data-action="lesson-continue" aria-label="Volver">✕</button>'}
        </div>
      </div>
      <div class="lesson-hero">
        <div class="lesson-glyph" aria-hidden="true">
          <span class="glyph-upper">${d.letter}</span>
          <span class="glyph-lower">${d.lower}</span>
          <span class="glyph-name">Se llama <b>«${d.name}»</b></span>
        </div>
        <div class="lesson-body">
          <div class="lesson-word">
            <div class="emoji-badge" aria-hidden="true">${d.emoji}</div>
            <div class="word-block">
              <span class="word-label">${d.letter} de</span>
              <strong class="word-title"><span class="hl">${first}</span>${rest}</strong>
            </div>
          </div>
          <p class="fact">${d.fact}</p>
          <div class="lesson-tools">
            <button class="btn btn-listen" data-action="speak">🔊 Escuchar</button>
            <span class="lesson-site">${isNew ? 'Santuario: ' + d.site : 'Letra descubierta en ' + d.site}</span>
          </div>
        </div>
      </div>
      <div class="lesson-actions">
        <button class="btn btn-primary btn-stack" data-action="lesson-continue" id="lesson-continue-btn" ${isNew ? 'disabled' : 'data-autofocus'}>
          <span class="btn-main" id="lesson-continue-label">${isNew ? 'Escuchando la explicación…' : 'Volver'}</span>
          ${isNew && small ? '<small>' + small + '</small>' : ''}
        </button>
      </div>`;
  }
  function clearLessonTimers() {
    if (lessonUnlockTick) { clearInterval(lessonUnlockTick); lessonUnlockTick = null; }
    if (lessonSafetyTimer) { clearTimeout(lessonSafetyTimer); lessonSafetyTimer = null; }
  }
  function unlockLesson() {
    if (!lessonCtx || !lessonCtx.isNew || !lessonCtx.locked) return;
    lessonCtx.locked = false;
    lessonCtx.speechDone = true;
    clearLessonTimers();
    const btn = document.getElementById('lesson-continue-btn');
    const label = document.getElementById('lesson-continue-label');
    if (btn) { btn.disabled = false; btn.removeAttribute('aria-disabled'); }
    if (label) label.textContent = 'Lo aprendí · Continuar →';
  }
  function lockLessonExplanation(idx) {
    lessonCtx.locked = true;
    lessonCtx.speechDone = !settings.voice;
    lessonCtx.startedAt = performance.now();
    const minMs = 6000;
    const btn = document.getElementById('lesson-continue-btn');
    const label = document.getElementById('lesson-continue-label');
    if (btn) { btn.disabled = true; btn.setAttribute('aria-disabled', 'true'); }
    clearLessonTimers();
    const update = () => {
      if (!lessonCtx || lessonCtx.idx !== idx || !lessonCtx.locked) { clearLessonTimers(); return; }
      const elapsed = performance.now() - lessonCtx.startedAt;
      if (elapsed >= minMs && lessonCtx.speechDone) { unlockLesson(); return; }
      if (label) {
        const left = Math.max(1, Math.ceil((minMs - elapsed) / 1000));
        label.textContent = 'Escuchando la explicación… (' + left + 's)';
      }
    };
    lessonUnlockTick = setInterval(update, 250);
    // Si el navegador no dispara onend de voz, liberar de todos modos tras 14 s.
    lessonSafetyTimer = setTimeout(() => unlockLesson(), 14000);
  }
  function showLesson(idx, opts) {
    opts = opts || {};
    const isNew = !!opts.isNew;
    const returnTo = opts.returnTo || null;
    lessonCtx = { idx: idx, isNew: isNew, returnTo: returnTo, locked: false, speechDone: true };
    showModal('lesson', lessonHTML(idx, isNew), 'lesson');
    if (isNew) {
      lockLessonExplanation(idx);
      setTimeout(() => {
        if (modalType === 'lesson' && lessonCtx && lessonCtx.idx === idx) {
          speakLesson(idx, () => { if (lessonCtx && lessonCtx.idx === idx) lessonCtx.speechDone = true; });
        }
      }, 430);
    }
  }
  function openReview(idx) {
    if (!save || idx < 0 || idx >= save.collected) return;
    showLesson(idx, { isNew: false, returnTo: 'journal' });
  }
  function lessonContinue() {
    if (!lessonCtx) return;
    if (lessonCtx.isNew && lessonCtx.locked) {
      notify('Termina de escuchar la explicación antes de continuar 🔒', 2200);
      return;
    }
    const ctx = lessonCtx;
    clearLessonTimers();
    if (audio) audio.stopVoice();
    if (!ctx.isNew) {
      lessonCtx = null;
      if (ctx.returnTo === 'journal') { showJournal(); }
      else { closeModalToGame(); }
      return;
    }
    lessonCtx = null;
    if (save.collected >= 27) {
      save.finished = true;
      persist();
      updateHudStatic();
      openFinal();
      return;
    }
    world.setActiveLetter(save.collected);
    lastZone = -1;
    persist();
    closeModalToGame();
    setTimeout(() => {
      if (estado !== 'jugando' || !save) return;
      if (!maybeQuiz()) {
        if (save.collected < 27) {
          const d = LET[save.collected];
          notify('Siguiente parada: letra ' + d.letter + ' · ' + d.site + ' ✦', 3000);
        }
      }
    }, 420);
  }
  function collectCurrent() {
    if (!save || estado !== 'jugando' || save.collected >= 27) return;
    const idx = save.collected;
    const d = LET[idx];
    if (Math.hypot(player.x - d.x, player.z - d.z) >= 6.4) return;
    save.collected++;
    save.points += 100;
    if (save.collected >= 27 && AV.Gameplay) AV.Gameplay.onAlphabetComplete();
    if (AV.Gameplay) {
      AV.Gameplay.getState().stats.letters = save.collected;
      AV.Gameplay.addXp(50, null);
      AV.Gameplay.checkMissions();
    }
    lastZone = idx;
    if (audio) { audio.init(); audio.resume(); audio.collect(); }
    world.collectBurst(idx);
    updateHudStatic();
    ui.pointsChip.classList.remove('bump'); void ui.pointsChip.offsetWidth; ui.pointsChip.classList.add('bump');
    ui.interactionHint.classList.add('hidden');
    ui.btnInteract.classList.remove('ready');
    ui.btnInteract.classList.add('idle');
    ui.zoneBanner.classList.remove('show');
    persist();
    showLesson(idx, { isNew: true });
  }
  function tryInteract() {
    if (estado !== 'jugando' || !save) return;
    if (audio) { audio.init(); audio.resume(); }
    if (AV.Gameplay && AV.Gameplay.tryInteract()) return;
    if (audio) { audio.init(); audio.resume(); }
    if (save.collected >= 27) {
      notify('¡Ya encontraste todas las letras! Explora o repasa tu diario ✦', 2800);
      return;
    }
    const d = LET[save.collected];
    const dist = Math.hypot(player.x - d.x, player.z - d.z);
    if (dist < 6.4) {
      collectCurrent();
    } else {
      notify('Sigue el haz dorado hasta el santuario de la ' + d.letter + ' (' + fmtDist(dist) + ') ✦', 2600);
    }
  }

  // ------------------------------------------------------------------
  // Diario
  // ------------------------------------------------------------------
  function journalHTML() {
    const done = save.collected;
    const chips = LET.map((d, i) => {
      if (i < done) {
        return `<button class="letter-chip found" data-action="journal-letter" data-index="${i}" aria-label="Repasar la letra ${d.letter}, de ${d.word}">
          <span class="chip-letter">${d.letter}</span><span class="chip-word">${d.word}</span></button>`;
      }
      if (i === done && done < 27) {
        return `<div class="letter-chip current" aria-label="Próxima letra: ${d.letter}">
          <span class="chip-letter">${d.letter}</span><span class="chip-word">próxima</span></div>`;
      }
      return `<div class="letter-chip locked" aria-hidden="true"><span class="chip-letter">·</span><span class="chip-word">?</span></div>`;
    }).join('');
    return `
      <div class="modal-head">
        <div><span class="eyebrow">MI DIARIO DE CAMPO</span><h2 class="modal-title">Las 27 letras</h2></div>
        <button class="modal-close" data-action="close-modal" aria-label="Cerrar diario">✕</button>
      </div>
      <p class="modal-sub">Toca una letra descubierta para escuchar cómo se llama y repasar su palabra y su dato curioso.</p>
      <div class="journal-progress" style="margin-top:10px"><span>Progreso: <strong>${done} de 27</strong></span><span>·</span><span>Puntos: <strong>${fmtNum(save.points)} ✦</strong></span></div>
      <div class="journal-grid">${chips}</div>
      <p class="journal-tip">Cada letra guarda una palabra y un dato curioso. La letra marcada en verde azulado es tu próxima parada.</p>`;
  }
  function showJournal() {
    if (!save) return;
    showModal('journal', journalHTML(), 'journal');
  }

  // ------------------------------------------------------------------
  // Reto del Búho
  // ------------------------------------------------------------------
  function maybeQuiz() {
    if (!save || estado !== 'jugando') return false;
    if (save.collected >= 27) return false;
    const need = Math.min(5, Math.floor(save.collected / 5));
    if (need <= save.quizDone) return false;
    openQuiz();
    return true;
  }
  function openQuiz() {
    if (!save) return;
    const g = Math.min(4, Math.max(0, save.quizDone));
    const pool = [g * 5, g * 5 + 1, g * 5 + 2, g * 5 + 3, g * 5 + 4];
    const chosen = shuffle(pool.slice()).slice(0, 3);
    const questions = chosen.map((idx) => {
      const others = pool.filter((p) => p !== idx);
      shuffle(others);
      const options = shuffle([idx, others[0], others[1]]);
      return { idx: idx, options: options, status: 'open', firstTry: true, wrongCount: 0, pts: 0 };
    });
    quiz = { group: g, questions: questions, qIndex: 0, pointsEarned: 0, firstTryCount: 0 };
    showModal('quiz', quizHTML(), 'quiz');
    if (audio) { audio.init(); audio.resume(); audio.quizStart(); }
    speakQuizWordSoon();
  }
  function speakQuizWordSoon() {
    setTimeout(() => {
      if (modalType === 'quiz' && quiz) {
        const q = quiz.questions[quiz.qIndex];
        if (q && q.status !== 'done' && audio) audio.speak(LET[q.idx].word, { rate: 0.82, pitch: 1.0 });
      }
    }, 520);
  }
  function quizHTML() {
    const q = quiz.questions[quiz.qIndex];
    const d = LET[q.idx];
    const rest = Array.from(d.upper).slice(1).join('');
    const dots = quiz.questions.map((qq, i) => {
      const cls = i < quiz.qIndex || (i === quiz.qIndex && qq.status === 'done') ? 'done' : (i === quiz.qIndex ? 'now' : '');
      return '<span class="quiz-dot ' + cls + '"></span>';
    }).join('');
    const options = q.options.map((n) => {
      const good = q.status === 'done' && n === q.idx;
      return `<button class="quiz-option${good ? ' correct' : ''}" data-action="quiz-answer" data-index="${n}" ${q.status === 'done' ? 'disabled' : ''} aria-label="Letra ${LET[n].letter}">${LET[n].letter}</button>`;
    }).join('');
    let feedback = '', fbClass = '';
    if (q.status === 'done') {
      fbClass = 'good';
      feedback = '¡Muy bien! <strong>' + d.letter + ' de ' + d.word + '</strong>. +' + q.pts + ' ✦' + (q.firstTry ? '' : ' ¡Lo lograste!');
    }
    const last = quiz.qIndex === quiz.questions.length - 1;
    return `
      <div class="quiz-top">
        <span class="pill">🦉 Reto del Búho</span>
        <div class="quiz-steps" aria-label="Pregunta ${quiz.qIndex + 1} de ${quiz.questions.length}">${dots}</div>
      </div>
      <div class="quiz-hero">
        <div class="owl-avatar" aria-hidden="true">🦉</div>
        <div>
          <h2 class="quiz-question">¿Con qué letra empieza?</h2>
          <p class="quiz-hint">Pregunta ${quiz.qIndex + 1} de ${quiz.questions.length} · Mira el dibujo y elige la letra correcta.</p>
        </div>
      </div>
      <div class="quiz-card">
        <div class="quiz-emoji" aria-hidden="true">${d.emoji}</div>
        <div class="quiz-word" aria-label="Palabra con la primera letra oculta"><span class="quiz-blank">${d.letter}</span>${rest}</div>
        <button class="btn btn-listen" data-action="quiz-speak">🔊 Escuchar la palabra</button>
      </div>
      <div class="quiz-options" role="group" aria-label="Opciones de letra">${options}</div>
      <div class="quiz-feedback ${fbClass}" id="quiz-feedback" aria-live="polite">${feedback || 'Toca una de las tres letras.'}</div>
      <div class="quiz-actions">
        <button class="btn btn-primary ${q.status === 'done' ? '' : 'hidden'}" id="quiz-next-btn" data-action="quiz-next">${last ? 'Terminar reto ✓' : 'Siguiente →'}</button>
      </div>`;
  }
  function quizAnswer(letterIdx) {
    if (!quiz || modalType !== 'quiz') return;
    const q = quiz.questions[quiz.qIndex];
    if (!q || q.status === 'done') return;
    const d = LET[q.idx];
    if (letterIdx === q.idx) {
      q.status = 'done';
      const pts = q.firstTry ? 60 : 25;
      q.pts = pts;
      save.points += pts;
      if (q.firstTry) save.quizCorrect++;
      save.quizQuestions++;
      quiz.pointsEarned += pts;
      if (q.firstTry) quiz.firstTryCount++;
      if (audio) { audio.correct(); audio.speak('¡Muy bien! ' + d.letter + ' de ' + d.word + '.', { rate: 0.94, pitch: 1.08 }); }
      ui.modal.querySelectorAll('.quiz-option').forEach((b) => {
        b.disabled = true;
        if (Number(b.dataset.index) === q.idx) b.classList.add('correct');
      });
      const fb = $('quiz-feedback');
      if (fb) {
        fb.className = 'quiz-feedback good';
        fb.innerHTML = '¡Muy bien! <strong>' + d.letter + ' de ' + d.word + '</strong>. +' + pts + ' ✦' + (q.firstTry ? '' : ' ¡Lo lograste!');
      }
      const next = $('quiz-next-btn');
      if (next) next.classList.remove('hidden');
      updatePoints(false);
      persist();
    } else {
      q.firstTry = false;
      q.wrongCount = (q.wrongCount || 0) + 1;
      if (audio) { audio.wrong(); audio.speak('Casi. ' + d.letter + ' de ' + d.word + '.', { rate: 0.9 }); }
      const btn = ui.modal.querySelector('.quiz-option[data-index="' + letterIdx + '"]');
      if (btn) { if (!btn.classList.contains('wrong')) { btn.classList.add('wrong'); } btn.disabled = true; }
      const fb = $('quiz-feedback');
      if (fb) {
        fb.className = 'quiz-feedback bad';
        fb.innerHTML = 'Casi… <strong>' + d.upper + '</strong> empieza con la letra <strong>' + d.letter + '</strong>. ¡Inténtalo otra vez!';
      }
    }
  }
  function quizNext() {
    if (!quiz || modalType !== 'quiz') return;
    const q = quiz.questions[quiz.qIndex];
    if (!q || q.status !== 'done') return;
    if (quiz.qIndex < quiz.questions.length - 1) {
      quiz.qIndex++;
      if (audio) { audio.stopVoice(); audio.open(); }
      ui.modal.className = 'modal-card quiz';
      ui.modal.innerHTML = quizHTML();
      ui.modal.scrollTop = 0;
      speakQuizWordSoon();
      return;
    }
    finishQuiz();
  }
  function finishQuiz() {
    if (!quiz) return;
    const info = quiz;
    if (audio) audio.quizComplete();
    const bonus = 100;
    save.points += bonus;
    save.quizDone = Math.min(5, info.group + 1);
    quiz = null;
    persist();
    closeModalToGame();
    updatePoints(true);
    setTimeout(() => {
      if (estado === 'jugando') notify('¡Reto del Búho superado! +' + (info.pointsEarned + bonus) + ' ✦', 3400);
    }, 420);
  }

  // ------------------------------------------------------------------
  // Final
  // ------------------------------------------------------------------
  function computeAccuracy() {
    if (!save || !save.quizQuestions) return 100;
    return Math.round((save.quizCorrect / save.quizQuestions) * 100);
  }
  function finalHTML() {
    const acc = computeAccuracy();
    const rank = acc >= 90 ? 'Naturalista experto' : (acc >= 70 ? 'Explorador curioso' : 'Aprendiz del valle');
    const letters = LET.map((d) => '<span title="' + d.word + '">' + d.letter + '</span>').join('');
    return `
      <p class="kicker final-kicker">EXPEDICIÓN COMPLETADA</p>
      <h2 class="final-title">¡Encontraste las <span>27 letras</span>!</h2>
      <p class="final-text">El valle de las letras vuelve a brillar gracias a ti. Aprendiste una palabra nueva por cada letra y superaste los retos del Búho. Tu título: <strong>${rank}</strong>.</p>
      <div class="final-medal" aria-hidden="true"><strong>27</strong><span>Letras</span></div>
      <div class="final-stats">
        <div class="stat"><strong>27/27</strong><span>Letras</span></div>
        <div class="stat"><strong>${fmtNum(save.points)} ✦</strong><span>Puntos</span></div>
        <div class="stat"><strong>${acc}%</strong><span>Aciertos</span></div>
        <div class="stat"><strong>${fmtTime(save.time)}</strong><span>Tiempo</span></div>
      </div>
      <div class="final-alphabet" aria-label="Las 27 letras del abecedario español">${letters}</div>
      <div class="final-actions">
        <button class="btn btn-primary btn-stack" data-action="final-explore" data-autofocus><span class="btn-main">Seguir explorando</span><small>El valle es todo tuyo</small></button>
        <button class="btn btn-ghost" data-action="final-menu">Volver al inicio</button>
        <button class="btn btn-ghost" data-action="final-new">Nueva expedición</button>
      </div>`;
  }
  function openFinal(silent) {
    if (!save) return;
    showModal('final', finalHTML(), 'final');
    if (audio && !silent) { audio.init(); audio.resume(); audio.victory(); }
  }

  // ------------------------------------------------------------------
  // Pausa, ajustes, cómo se juega y confirmaciones
  // ------------------------------------------------------------------
  const QUALITY_LABELS = { auto: 'Automática', high: 'Alta', medium: 'Media', low: 'Rendimiento' };
  const QUALITY_ORDER = ['auto', 'high', 'medium', 'low'];
  function pauseHTML() {
    const quality = QUALITY_LABELS[settings.quality] || 'Automática';
    return `
      <div class="modal-head">
        <div><span class="eyebrow">EXPEDICIÓN EN PAUSA</span><h2 class="modal-title">Un respiro en el camino</h2></div>
        <button class="modal-close" data-action="resume" aria-label="Cerrar y continuar">✕</button>
      </div>
      <div class="pause-stats">
        <div class="stat"><strong>${save.collected}/27</strong><span>Letras</span></div>
        <div class="stat"><strong>${fmtNum(save.points)} ✦</strong><span>Puntos</span></div>
        <div class="stat"><strong>${fmtTime(save.time)}</strong><span>Tiempo</span></div>
      </div>
      <div class="pause-actions">
        <button class="btn btn-primary" data-action="resume" data-autofocus>Continuar expedición</button>
        <div class="settings-row">
          <button class="toggle-btn ${settings.sound ? '' : 'off'}" data-action="toggle-sound" aria-pressed="${settings.sound}"><span>🔊 Sonido</span><span class="state">${settings.sound ? 'Sí' : 'No'}</span></button>
          <button class="toggle-btn ${settings.voice ? '' : 'off'}" data-action="toggle-voice" aria-pressed="${settings.voice}"><span>🗣️ Voz guía</span><span class="state">${settings.voice ? 'Sí' : 'No'}</span></button>
        </div>
        <button class="quality-btn" data-action="cycle-quality"><span>Calidad gráfica</span><b>${quality}</b></button>
        <div class="pause-grid">
          <button class="btn btn-ghost" data-action="open-howto">Cómo se juega</button>
          <button class="btn btn-ghost" data-action="open-journal-pause">Mi diario</button>
        </div>
        ${save.finished ? '<button class="btn btn-ghost" data-action="show-final">🏆 Ver ceremonia final</button>' : ''}
        ${installPrompt && !isStandalone() ? '<button class="btn btn-ghost" data-action="install-app">📲 Instalar aplicación</button>' : ''}
        <div class="pause-grid">
          <button class="btn btn-ghost" data-action="pause-menu">Volver al inicio</button>
          <button class="btn btn-danger" data-action="ask-restart">Nueva expedición</button>
        </div>
      </div>
      <p class="pause-note">El progreso se guarda automáticamente en este dispositivo. Puedes cerrar el juego y continuar después.</p>`;
  }
  function openPause() {
    if (!save || !world) return;
    if (audio) { audio.init(); audio.resume(); audio.open(); }
    showModal('pause', pauseHTML(), 'pause');
  }
  function rerenderModalKeepFocus(type) {
    if (type === 'pause') {
      ui.modal.className = 'modal-card pause';
      ui.modal.innerHTML = pauseHTML();
      ui.modal.scrollTop = 0;
    }
  }
  function toggleSound() {
    if (!save) return;
    settings.sound = !settings.sound;
    save.settings = Object.assign(save.settings || {}, settings);
    applyAudioSettings();
    if (audio) { audio.init(); audio.resume(); if (settings.sound) audio.click(); }
    persist();
    rerenderModalKeepFocus('pause');
  }
  function toggleVoice() {
    if (!save) return;
    settings.voice = !settings.voice;
    save.settings = Object.assign(save.settings || {}, settings);
    applyAudioSettings();
    if (audio) { if (settings.voice) { audio.init(); audio.resume(); audio.speak('Voz guía activada.', { rate: 0.95 }); } else { audio.stopVoice(); } }
    persist();
    rerenderModalKeepFocus('pause');
  }
  function cycleQuality() {
    if (!save) return;
    const i = QUALITY_ORDER.indexOf(settings.quality);
    settings.quality = QUALITY_ORDER[(i + 1) % QUALITY_ORDER.length];
    save.settings = Object.assign(save.settings || {}, settings);
    if (world) world.applyQuality(settings.quality);
    if (audio) { audio.init(); audio.click(); }
    persist();
    rerenderModalKeepFocus('pause');
  }
  function howtoHTML() {
    return `
      <div class="modal-head">
        <div><span class="eyebrow">GUÍA DE CAMPO</span><h2 class="modal-title">Cómo se juega</h2></div>
        <button class="modal-close" data-action="howto-close" aria-label="Cerrar guía">✕</button>
      </div>
      <ol class="howto-list">
        <li class="howto-step"><span class="howto-num">1</span><div><strong>Explora el valle</strong><p>Muévete con el joystick (o <span class="key-inline">W</span><span class="key-inline">A</span><span class="key-inline">S</span><span class="key-inline">D</span> / flechas). Arrastra la pantalla o el ratón para mirar alrededor. Mantén pulsado el botón Correr (o <span class="key-inline">Shift</span>) para ir más rápido.</p></div></li>
        <li class="howto-step"><span class="howto-num">2</span><div><strong>Sigue la luz dorada</strong><p>Cada letra te espera en un santuario. Oriéntate con el haz de luz, la flecha del minimapa y el mapa completo <span class="key-inline">M</span>. La distancia a la próxima letra siempre está a la vista.</p></div></li>
        <li class="howto-step"><span class="howto-num">3</span><div><strong>Recoge y aprende cada letra</strong><p>Al llegar al santuario activo, pulsa <strong>Recoger</strong> (o <span class="key-inline">E</span>). Escucha cómo se llama la letra, su palabra y su dato curioso. Puedes repetir el audio con «Escuchar».</p></div></li>
        <li class="howto-step"><span class="howto-num">4</span><div><strong>Supera al Búho Sabio</strong><p>Cada 5 letras el Búho te hará 3 preguntas: ¿con qué letra empieza cada palabra? Si fallas, puedes intentarlo otra vez y aprender la respuesta.</p></div></li>
        <li class="howto-step"><span class="howto-num">5</span><div><strong>Cruza el río por los puentes</strong><p>El río no se puede vadear. Busca los tres puentes de madera para pasar de una orilla a otra y alcanzar todos los santuarios.</p></div></li>
        <li class="howto-step"><span class="howto-num">6</span><div><strong>Completa las 27 letras</strong><p>El objetivo es reunir de la A a la Z las 27 letras del español, incluida la Ñ. Repasa tu diario <span class="key-inline">J</span> cuando quieras. El progreso se guarda automáticamente.</p></div></li>
      </ol>
      <div class="lesson-actions" style="margin-top:0">
        <button class="btn btn-primary" data-action="howto-close" data-autofocus>Entendido, ¡a explorar!</button>
      </div>`;
  }
  function openHowto(returnTo) {
    howtoReturn = returnTo || 'menu';
    if (audio) { audio.init(); audio.resume(); audio.open(); }
    showModal('howto', howtoHTML(), 'howto');
  }
  function closeHowto() {
    if (howtoReturn === 'pause') { openPause(); return; }
    hideModalDom();
    lessonCtx = null; quiz = null;
    estado = 'menu';
    document.body.classList.remove('modal-open');
    setHudVisible(false);
    updateMenuUI();
  }
  function openConfirm(opts) {
    confirmCb = opts.onConfirm || null;
    confirmReturn = opts.returnTo || 'menu';
    const html = `
      <div class="confirm-icon" aria-hidden="true">${opts.icon || '🧭'}</div>
      <h2 class="modal-title">${opts.title}</h2>
      <p class="modal-sub">${opts.text}</p>
      <div class="confirm-actions">
        <button class="btn btn-ghost" data-action="confirm-no" data-autofocus>${opts.cancelLabel || 'Cancelar'}</button>
        <button class="btn btn-primary" data-action="confirm-yes">${opts.confirmLabel || 'Sí, continuar'}</button>
      </div>`;
    showModal('confirm', html, 'confirm');
  }
  function cancelConfirm() {
    const ret = confirmReturn;
    confirmCb = null;
    if (ret === 'pause') { openPause(); }
    else if (ret === 'final') { openFinal(true); }
    else { hideModalDom(); estado = 'menu'; document.body.classList.remove('modal-open'); setHudVisible(false); updateMenuUI(); }
  }
  function confirmYes() {
    const cb = confirmCb;
    confirmCb = null;
    if (typeof cb === 'function') cb();
  }
  function askRestart() {
    openConfirm({
      icon: '🧭', title: '¿Nueva expedición?',
      text: 'Se borrarán las ' + save.collected + ' letras conseguidas, tus puntos y los retos superados. Las 27 letras volverán a estar perdidas por el valle.',
      confirmLabel: 'Sí, empezar de nuevo', cancelLabel: 'Seguir con mi partida', returnTo: 'pause',
      onConfirm: () => startNewGame()
    });
  }

  // ------------------------------------------------------------------
  // Acciones de los modales
  // ------------------------------------------------------------------
  function handleModalAction(action, btn, ev) {
    switch (action) {
      case 'speak':
        if (lessonCtx && audio) {
          audio.init(); audio.resume();
          if (lessonCtx.isNew) lockLessonExplanation(lessonCtx.idx);
          speakLesson(lessonCtx.idx, () => { if (lessonCtx) lessonCtx.speechDone = true; });
        }
        break;
      case 'lesson-continue':
        lessonContinue();
        break;
      case 'quiz-speak':
        if (quiz && audio) { audio.init(); audio.resume(); audio.speak(LET[quiz.questions[quiz.qIndex].idx].word, { rate: 0.82 }); }
        break;
      case 'quiz-answer':
        if (audio) { audio.init(); audio.resume(); }
        quizAnswer(Number(btn.dataset.index));
        break;
      case 'quiz-next':
        quizNext();
        break;
      case 'close-modal':
        closeModalToGame();
        break;
      case 'journal-letter':
        if (audio) { audio.init(); audio.resume(); audio.click(); }
        openReview(Number(btn.dataset.index));
        break;
      case 'resume':
        closeModalToGame();
        break;
      case 'toggle-sound':
        toggleSound();
        break;
      case 'toggle-voice':
        toggleVoice();
        break;
      case 'cycle-quality':
        cycleQuality();
        break;
      case 'open-howto':
        openHowto('pause');
        break;
      case 'howto-close':
        closeHowto();
        break;
      case 'open-journal-pause':
        showJournal();
        break;
      case 'show-final':
        openFinal();
        break;
      case 'install-app':
        triggerInstall();
        break;
      case 'pause-menu':
        persist();
        enterMenu(false);
        break;
      case 'ask-restart':
        askRestart();
        break;
      case 'confirm-yes':
        confirmYes();
        break;
      case 'confirm-no':
        cancelConfirm();
        break;
      case 'final-explore':
        save.finished = true;
        persist();
        closeModalToGame();
        updateHudStatic();
        updateHudDynamic(true);
        setTimeout(() => { if (estado === 'jugando') notify('Explora el valle libremente ✦', 3200); }, 350);
        break;
      case 'final-menu':
        save.finished = true;
        persist();
        enterMenu(false);
        break;
      case 'final-new':
        openConfirm({
          icon: '🧭', title: '¿Nueva expedición?',
          text: 'Se borrará tu abecedario completo, tus puntos y tus tiempos. Podrás volver a vivir la expedición desde el principio.',
          confirmLabel: 'Sí, empezar de nuevo', cancelLabel: 'Volver a la ceremonia', returnTo: 'final',
          onConfirm: () => startNewGame()
        });
        break;
      default:
        break;
    }
  }

  // ------------------------------------------------------------------
  // Entrada: teclado, joystick, cámara
  // ------------------------------------------------------------------
  function resetJoystickUI() {
    input.joy.x = 0; input.joy.y = 0;
    ui.joystick.classList.remove('active');
    ui.joystick.style.setProperty('--jx', '0px');
    ui.joystick.style.setProperty('--jy', '0px');
  }
  function clearInputs() {
    input.keys = {};
    input.sprintKey = false;
    input.sprintBtn = false;
    input.camPointer = null;
    input.joyPointer = null;
    input.sprintPointer = null;
    resetJoystickUI();
    ui.btnSprint.classList.remove('active');
    const canvas = renderer ? renderer.domElement : null;
    if (canvas) canvas.style.cursor = '';
  }
  function updateJoystickFromPointer(e) {
    const r = ui.joystick.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const max = r.width * 0.32;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    ui.joystick.style.setProperty('--jx', dx.toFixed(1) + 'px');
    ui.joystick.style.setProperty('--jy', dy.toFixed(1) + 'px');
    input.joy.x = dx / max;
    input.joy.y = dy / max;
  }
  function bindJoystick() {
    ui.joystick.addEventListener('pointerdown', (e) => {
      if (estado !== 'jugando' || input.joyPointer !== null) return;
      input.joyPointer = e.pointerId;
      ui.joystick.setPointerCapture(e.pointerId);
      ui.joystick.classList.add('active');
      updateJoystickFromPointer(e);
      if (audio) { audio.init(); audio.resume(); }
      e.preventDefault();
    });
    ui.joystick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== input.joyPointer) return;
      updateJoystickFromPointer(e);
      e.preventDefault();
    });
    const endJoy = (e) => {
      if (e.pointerId !== input.joyPointer) return;
      input.joyPointer = null;
      resetJoystickUI();
    };
    ui.joystick.addEventListener('pointerup', endJoy);
    ui.joystick.addEventListener('pointercancel', endJoy);
    ui.joystick.addEventListener('lostpointercapture', endJoy);
  }
  function bindSprintButton() {
    const down = (e) => {
      if (estado !== 'jugando') return;
      if (audio) { audio.init(); audio.resume(); }
      input.sprintBtn = true;
      input.sprintPointer = e.pointerId;
      ui.btnSprint.classList.add('active');
      try { ui.btnSprint.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      if (audio) { audio.init(); audio.resume(); }
      e.preventDefault();
    };
    const up = (e) => {
      if (e.pointerId !== input.sprintPointer) return;
      input.sprintBtn = false;
      input.sprintPointer = null;
      ui.btnSprint.classList.remove('active');
    };
    ui.btnSprint.addEventListener('pointerdown', down);
    ui.btnSprint.addEventListener('pointerup', up);
    ui.btnSprint.addEventListener('pointercancel', up);
    ui.btnSprint.addEventListener('lostpointercapture', up);
  }
  function bindCameraDrag() {
    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', (e) => {
      if (estado !== 'jugando') return;
      if (input.camPointer !== null) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      input.camPointer = e.pointerId;
      input.camLastX = e.clientX; input.camLastY = e.clientY;
      input.camLastTime = performance.now();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      canvas.style.cursor = 'grabbing';
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== input.camPointer) return;
      const dx = e.clientX - input.camLastX, dy = e.clientY - input.camLastY;
      input.camLastX = e.clientX; input.camLastY = e.clientY;
      const sens = e.pointerType === 'touch' ? 0.0052 : 0.0044;
      camYaw -= dx * sens;
      camPitch = AV.clamp(camPitch + dy * (e.pointerType === 'touch' ? 0.0042 : 0.0036), -0.08, 0.98);
      input.camLastTime = performance.now();
    });
    const endCam = (e) => {
      if (e.pointerId !== input.camPointer) return;
      input.camPointer = null;
      canvas.style.cursor = '';
    };
    canvas.addEventListener('pointerup', endCam);
    canvas.addEventListener('pointercancel', endCam);
    canvas.addEventListener('lostpointercapture', endCam);
    canvas.addEventListener('wheel', (e) => {
      if (estado !== 'jugando') return;
      e.preventDefault();
      camDist = AV.clamp(camDist + e.deltaY * 0.0024, 4.4, 10);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function handleKeyDown(e) {
    const code = e.code;
    if (estado === 'jugando') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
      if (AV.Gameplay && AV.Gameplay.onKey(code)) return;
      input.keys[code] = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight') input.sprintKey = true;
      if (code === 'KeyE' && !e.repeat) tryInteract();
      else if (code === 'KeyM' && !e.repeat) openMap();
      else if (code === 'KeyJ' && !e.repeat) showJournal();
      else if (code === 'Escape' && !e.repeat) openPause();
      if (audio) audio.resume();
      return;
    }
    if (estado === 'modal') {
      if (code === 'Escape') { e.preventDefault(); handleEscape(); return; }
      if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Numpad1' || code === 'Numpad2' || code === 'Numpad3') {
        if (modalType === 'quiz' && quiz) {
          const n = Number(code.slice(-1));
          const q = quiz.questions[quiz.qIndex];
          if (q && q.status !== 'done' && q.options[n - 1] != null) { e.preventDefault(); quizAnswer(q.options[n - 1]); }
        }
        return;
      }
      if (code === 'Enter' || code === 'Space') {
        if (modalType === 'quiz' || modalType === 'final') {
          const b = ui.modal.querySelector('[data-autofocus]') || ui.modal.querySelector('[data-action="quiz-next"]:not(.hidden)') || ui.modal.querySelector('.btn-primary:not(.hidden)');
          if (b && !b.disabled) { e.preventDefault(); b.click(); }
        }
      }
    }
  }
  function handleKeyUp(e) {
    input.keys[e.code] = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprintKey = false;
  }
  function handleEscape() {
    if (AV.Gameplay && AV.Gameplay.isModalOpen()) { AV.Gameplay.closePanel(); return; }
    if (estado === 'jugando') { openPause(); return; }
    if (estado !== 'modal') return;
    if (modalType === 'pause' || modalType === 'map' || modalType === 'journal') { closeModalToGame(); }
    else if (modalType === 'howto') { closeHowto(); }
    else if (modalType === 'confirm') { cancelConfirm(); }
    // Las lecciones, el quiz y la ceremonia final no se cierran con Escape
  }

  // ------------------------------------------------------------------
  // Actualización del jugador
  // ------------------------------------------------------------------
  function tryStep(dx, dz) {
    const nx = player.x + dx, nz = player.z + dz;
    if (!world.canStand(nx, nz) || world.collidesAt(nx, nz)) return false;
    player.x = nx; player.z = nz;
    return true;
  }
  function movePlayer(dx, dz) {
    const total = Math.hypot(dx, dz);
    if (total <= 0) return;
    const steps = Math.max(1, Math.ceil(total / 0.28));
    const sx = dx / steps, sz = dz / steps;
    for (let i = 0; i < steps; i++) {
      if (tryStep(sx, sz)) continue;
      if (tryStep(sx, 0)) continue;
      if (tryStep(0, sz)) continue;
      break;
    }
  }
  function updateProximity(dt, t) {
    const gpInt = AV.Gameplay ? AV.Gameplay.getInteraction() : null;
    if (gpInt) {
      ui.btnInteract.classList.remove('hidden');
      ui.interactionHint.classList.remove('hidden');
      ui.interactionText.textContent = gpInt.text;
      ui.btnInteract.classList.add('ready');
      ui.btnInteract.classList.remove('idle');
      ui.interactLabel.textContent = gpInt.label;
      return;
    }
    if (save.collected >= 27) {
      ui.interactionHint.classList.add('hidden');
      ui.btnInteract.classList.add('hidden');
      ui.btnInteract.classList.remove('ready');
      return;
    }
    const d = LET[save.collected];
    const dist = Math.hypot(player.x - d.x, player.z - d.z);
    if (dist < 16.5 && lastZone !== save.collected) {
      lastZone = save.collected;
      showZone('SANTUARIO', d.site);
    }
    ui.btnInteract.classList.remove('hidden');
    if (dist < 6.4) {
      ui.interactionHint.classList.remove('hidden');
      ui.interactionText.textContent = 'Recoger la letra ' + d.letter + ' · ' + d.site;
      ui.btnInteract.classList.add('ready');
      ui.btnInteract.classList.remove('idle');
      ui.interactLabel.textContent = 'Recoger';
    } else {
      ui.interactionHint.classList.add('hidden');
      ui.btnInteract.classList.remove('ready');
      ui.btnInteract.classList.add('idle');
      ui.interactLabel.textContent = 'Buscar';
    }
  }
  function updatePlaying(dt, t) {
    const k = input.keys;
    let ix = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    let iz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    // Un pequeño margen evita que un joystick mal calibrado haga caminar solo.
    const jx = Math.abs(input.joy.x) < 0.1 ? 0 : input.joy.x;
    const jy = Math.abs(input.joy.y) < 0.1 ? 0 : input.joy.y;
    ix += jx; iz += -jy;
    let mag = Math.hypot(ix, iz);
    if (mag > 1) { ix /= mag; iz /= mag; mag = 1; }
    if (mag < 0.12) { ix = 0; iz = 0; mag = 0; }
    let sprinting = (input.sprintKey || input.sprintBtn) && mag > 0.1;
    const gp = AV.Gameplay;
    if (gp) {
      const mods = gp.getMoveModifiers(sprinting);
      sprinting = mods.sprintAllowed;
      var gpSpeedMult = mods.speedMult;
    } else var gpSpeedMult = 1;
    if (gp) gp.setKeyCrouch(!!(input.keys.KeyC || input.keys.ControlLeft));
    const speed = sprinting ? 9.6 : 6.25;

    if (mag > 0) {
      const fwdX = Math.sin(camYaw), fwdZ = Math.cos(camYaw);
      const rightX = -Math.cos(camYaw), rightZ = Math.sin(camYaw);
      let dirX = fwdX * iz + rightX * ix;
      let dirZ = fwdZ * iz + rightZ * ix;
      const len = Math.hypot(dirX, dirZ) || 1;
      dirX /= len; dirZ /= len;
      const step = speed * dt * mag * gpSpeedMult;
      movePlayer(dirX * step, dirZ * step);
      const targetFacing = Math.atan2(dirX, dirZ);
      player.facing = AV.lerpAngle(player.facing, targetFacing, 1 - Math.exp(-dt * 11));
      explorer.group.rotation.y = player.facing;
      stepAccum += step;
      const stride = sprinting ? 2.6 : 2.0;
      if (stepAccum >= stride) { stepAccum = 0; if (audio) audio.step(sprinting); }
      explorer.update(dt, true, mag * (sprinting ? 1 : 0.8), sprinting, t, gp ? gp.getPose() : null);
    } else {
      stepAccum = 0;
      explorer.update(dt, false, 0, sprinting, t, gp ? gp.getPose() : null);
    }

    const jumpOff = gp ? gp.getJumpOffset() : 0;
    const gy = world.walkHeight(player.x, player.z) + jumpOff;
    if (jumpOff > 0.01 || Math.abs(gy - player.y) > 2.2) player.y = gy;
    else player.y += (gy - player.y) * Math.min(1, dt * 15);
    explorer.group.position.set(player.x, player.y, player.z);
    playFocus.x = player.x; playFocus.y = player.y; playFocus.z = player.z;

    if (gp) gp.update(dt, t, {
      player: player, world: world, explorer: explorer, audio: audio,
      stepDist: mag > 0 ? speed * dt * mag * gpSpeedMult : 0,
      moving: mag > 0, sprinting: sprinting,
      isPlaying: () => estado === 'jugando' && !gp.isModalOpen(),
      onModalChange: (open) => { if (open) { estado = 'modal'; clearInputs(); } else { estado = 'jugando'; clearInputs(); } },
      addPoints: (pts) => { if (save) { save.points += pts; updatePoints(true); } },
      persist: persist,
      respawn: () => { player.x = SPAWN.x; player.z = SPAWN.z; player.y = world.walkHeight(player.x, player.z); explorer.group.position.set(player.x, player.y, player.z); snapCamera(); }
    });
    updateGameCamera(dt);
    updateProximity(dt, t);

    // Tiempo de expedición y guardado periódico
    save.time += dt;
    saveAcc += dt;
    if (saveAcc >= 6) { saveAcc = 0; persist(); }

    // Río: volumen del agua según cercanía
    const dRiver = Math.abs(player.x - world.riverX(player.z)) - world.riverHalf(player.z);
    riverProx = AV.clamp(1 - Math.max(0, dRiver) / 26, 0, 1);

    // Actualización ligera de distancia y minimapa (10 Hz)
    uiAcc += dt;
    if (uiAcc >= 0.1) {
      uiAcc = 0;
      updateHudDynamic(false);
    }
  }

  // ------------------------------------------------------------------
  // Instalación PWA y service worker
  // ------------------------------------------------------------------
  function triggerInstall() {
    if (isStandalone()) { notify('Ya estás usando la aplicación instalada ✦'); return; }
    if (!installPrompt) {
      notify('Para instalarla, abre el menú de Chrome (⋮) y elige «Instalar aplicación» o «Añadir a pantalla de inicio».', 5200);
      return;
    }
    const p = installPrompt;
    installPrompt = null;
    refreshInstallButtons();
    safe(() => p.prompt());
    if (p.userChoice) {
      p.userChoice.then((res) => {
        if (res && res.outcome === 'accepted') notify('¡Aplicación instalada! Ya puedes abrirla desde tu inicio ✦', 3600);
      }).catch(() => {});
    }
  }
  function bindPWA() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      installPrompt = e;
      refreshInstallButtons();
      if (modalType === 'pause') rerenderModalKeepFocus('pause');
    });
    window.addEventListener('appinstalled', () => {
      installPrompt = null;
      refreshInstallButtons();
      if (modalType === 'pause') rerenderModalKeepFocus('pause');
      notify('¡Aplicación instalada! ✦', 3200);
    });
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  // ------------------------------------------------------------------
  // Enlaces de interfaz
  // ------------------------------------------------------------------
  function bindUI() {
    // Menú
    ui.btnContinue.addEventListener('click', () => {
      if (audio) { audio.init(); audio.resume(); audio.click(); }
      continueGame();
    });
    ui.btnNew.addEventListener('click', () => {
      if (audio) { audio.init(); audio.resume(); audio.click(); }
      const hasProgress = !!(save && (save.collected > 0 || save.finished || save.time > 5));
      if (hasProgress) {
        openConfirm({
          icon: '🧭', title: '¿Nueva expedición?',
          text: 'Ya tienes ' + save.collected + ' de 27 letras y ' + fmtNum(save.points) + ' puntos. Si empiezas de nuevo, se borrará ese progreso.',
          confirmLabel: 'Sí, empezar de nuevo', cancelLabel: 'Conservar mi partida', returnTo: 'menu',
          onConfirm: () => startNewGame()
        });
      } else {
        startNewGame();
      }
    });
    ui.btnHowto.addEventListener('click', () => {
      if (audio) { audio.init(); audio.resume(); }
      openHowto('menu');
    });
    ui.btnInstallMenu.addEventListener('click', () => {
      if (audio) { audio.init(); audio.resume(); }
      triggerInstall();
    });

    // HUD
    ui.btnPause.addEventListener('click', () => { if (estado === 'jugando') openPause(); });
    ui.minimapBtn.addEventListener('click', () => { if (estado === 'jugando') openMap(); });
    ui.btnMap.addEventListener('click', () => { if (estado === 'jugando') openMap(); });
    ui.btnJournal.addEventListener('click', () => { if (estado === 'jugando') showJournal(); });
    ui.btnInteract.addEventListener('click', () => { tryInteract(); });
    bindSprintButton();
    bindJoystick();

    // Modales
    ui.modalRoot.addEventListener('click', modalRootClick);
    ui.modalRoot.addEventListener('pointerdown', (e) => {
      // Un toque en el fondo de los modales informativos también los cierra.
      if (e.target && e.target.id === 'modal-backdrop') {
        if (modalType === 'map' || modalType === 'journal' || modalType === 'pause' || modalType === 'howto') handleEscape();
        else if (modalType === 'confirm') cancelConfirm();
      }
    });

    // Teclado y ventana
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', () => { clearInputs(); });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 120));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearInputs();
        if (estado === 'jugando' || estado === 'modal') persist();
      }
    });
    window.addEventListener('pagehide', () => { if (save) persist(); });
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && !document.body.classList.contains('is-touch')) {
        document.body.classList.add('is-touch');
      }
      if (audio) { audio.init(); audio.resume(); }
    }, { passive: true, capture: true });
  }

  function onResize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (world) world.applyQuality(settings.quality || 'auto');
    if (estado === 'jugando') updateGameCamera(0.016);
  }

  // ------------------------------------------------------------------
  // Bucle principal
  // ------------------------------------------------------------------
  let lastFrame = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!world || !camera) return;
    const dt = Math.min(0.05, Math.max(0.001, lastFrame ? (now - lastFrame) / 1000 : 0.016));
    lastFrame = now;
    const t = now / 1000;

    if (estado === 'jugando') {
      updatePlaying(dt, t);
      world.update(dt, t, playFocus, camera);
      if (audio) audio.updateAmbience(dt, riverProx, false);
    } else if (estado === 'menu') {
      updateMenuCamera(dt, t, false);
      world.update(dt, t, menuFocus, camera);
      if (audio) audio.updateAmbience(dt, 0.25, true);
    } else {
      const fx = (save && (estado === 'modal')) ? playFocus : playFocus;
      world.update(dt, t, fx, camera);
      if (audio) audio.updateAmbience(dt, riverProx, true);
      if (modalType === 'map' && mapBaseBuilt) { /* mapa estático */ }
    }
    if (AV.Atmosphere) AV.Atmosphere.update(dt, t, estado === 'menu' ? menuFocus : playFocus);
        renderer.render(scene, camera);
  }

  // ------------------------------------------------------------------
  // API de pruebas / depuración (no afecta la jugabilidad)
  // ------------------------------------------------------------------
  function createDebug() {
    return {
      state() {
        return {
          estado: estado, modalType: modalType, collected: save ? save.collected : null,
          points: save ? save.points : null, quizDone: save ? save.quizDone : null,
          quizCorrect: save ? save.quizCorrect : null, quizQuestions: save ? save.quizQuestions : null,
          finished: save ? save.finished : null, player: { x: player.x, y: player.y, z: player.z, facing: player.facing },
          camYaw: camYaw, camPitch: camPitch, zone: lastZone, quiz: quiz ? { qIndex: quiz.qIndex, group: quiz.group, q: quiz.questions[quiz.qIndex] } : null,
          lesson: lessonCtx ? { idx: lessonCtx.idx, isNew: lessonCtx.isNew } : null
        };
      },
      getWorld() { return world; },
      gameplay() { return AV.Gameplay ? AV.Gameplay.getState() : null; },
      startNew() { startNewGame(); },
      continueGame() { continueGame(); },
      enterMenu() { enterMenu(false); },
      teleport(x, z) { player.x = x; player.z = z; player.y = world.walkHeight(x, z); explorer.group.position.set(player.x, player.y, player.z); snapCamera(); },
      teleportToActive() {
        if (!save || save.collected >= 27) return false;
        const d = LET[save.collected];
        let best = null;
        for (let k = 0; k < 24; k++) {
          const a = k * (TAU / 24) + 0.13;
          const r = 6.0;
          const nx = d.x + Math.cos(a) * r, nz = d.z + Math.sin(a) * r;
          if (world.canStand(nx, nz) && !world.collidesAt(nx, nz)) { best = [nx, nz]; break; }
        }
        if (!best) best = [d.x + 6.0, d.z];
        player.x = best[0]; player.z = best[1]; player.y = world.walkHeight(player.x, player.z);
        explorer.group.position.set(player.x, player.y, player.z);
        camYaw = Math.atan2(d.x - player.x, d.z - player.z); player.facing = camYaw;
        snapCamera();
        return true;
      },
      interact() { tryInteract(); },
      lessonContinue() { lessonContinue(); },
      finishLesson() { unlockLesson(); lessonContinue(); },
      quizAnswerCorrect() { if (quiz && quiz.questions[quiz.qIndex]) { quizAnswer(quiz.questions[quiz.qIndex].idx); return true; } return false; },
      quizAnswerWrong() {
        if (!quiz) return false;
        const q = quiz.questions[quiz.qIndex];
        const wrong = q.options.find((n) => n !== q.idx);
        quizAnswer(wrong);
        return true;
      },
      quizNext() { quizNext(); },
      openMap() { openMap(); },
      openJournal() { showJournal(); },
      openPause() { openPause(); },
      resume() { closeModalToGame(); },
      handleEscape() { handleEscape(); },
      key(code, down) { const fake = { code: code, preventDefault() {}, repeat: false }; if (down === false) handleKeyUp(fake); else handleKeyDown(fake); },
      setCam(yaw, pitch) { camYaw = yaw; if (pitch != null) camPitch = pitch; snapCamera(); },
      interactAndCloseLesson() { tryInteract(); if (modalType === 'lesson') lessonContinue(); },
      debugState: { input: input, worldReady: !!world }
    };
  }

  // ------------------------------------------------------------------
  // Arranque
  // ------------------------------------------------------------------
  async function init() {
    isTouch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0 || ('ontouchstart' in window && window.innerWidth < 1200);
    if (isTouch) document.body.classList.add('is-touch');

    save = readSave();
    settings = save ? save.settings : defaultSettings();

    // Renderizador y cámara
    const canvas = document.createElement('canvas');
    canvas.id = 'game-canvas';
    canvas.setAttribute('aria-label', 'Valle de las letras en 3D');
    $('game-root').appendChild(canvas);
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (err) {
      showFatal('Tu navegador o dispositivo no pudo iniciar WebGL. Prueba con Chrome actualizado en Android o en tu computadora.');
      throw err;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 900);
    camera.position.set(CAMP.x + 10, world ? world.campY + 10 : 15, CAMP.z + 20);

    audio = new AV.AudioEngine();
    applyAudioSettings();

    bindUI();
    bindCameraDrag();
    bindPWA();

    setLoading(6, 'Levantando el valle…');
    // Esperar a las fuentes para que las letras 3D y los rótulos se dibujen con su tipografía.
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready.catch(() => {}), new Promise((res) => setTimeout(res, 1600))]);
    }
    world = await AV.buildWorld(renderer, settings.quality, (pct, label) => setLoading(pct, label));
    scene = world.scene;
    setLoading(95, 'Dibujando el mapa…');
    await new Promise((res) => requestAnimationFrame(() => res()));
    world.applyQuality(settings.quality);
    buildMapBase();

    explorer = AV.createExplorer();
    explorer.group.visible = false;
    scene.add(explorer.group);

    if (AV.Gameplay) {
      AV.Gameplay.init({
        scene: scene, world: world, audio: audio, notify: notify,
        persist: persist,
        addPoints: (pts) => { if (save) { save.points += pts; updatePoints(true); } }
      });
      if (save) AV.Gameplay.loadSave(save.gameplay);
    }
    if (AV.Wildlife) AV.Wildlife.init({ scene: scene, world: world, audio: audio });
    if (AV.Atmosphere) AV.Atmosphere.init({
      scene: scene, world: world,
      onRainChange: (raining) => {
        if (raining && AV.Gameplay) AV.Gameplay.notify('¡Empieza a llover! Busca refugio o arma un campamento 🌧️', 4200);
      },
      onNightChange: (night) => {
        if (night && AV.Gameplay) AV.Gameplay.notify('¡Cae la noche! Enciende una antorcha (T) o una fogata (G) 🌙🔥', 4600);
      }
    });

    // Posición inicial válida para la cámara del menú
    player.x = SPAWN.x; player.z = SPAWN.z; player.y = world.walkHeight(player.x, player.z);
    camYaw = SPAWN_YAW; camPitch = DEFAULT_PITCH; camDist = defaultCamDist();

    setLoading(100, '¡Todo listo para explorar!');
    enterMenu(true);
    setTimeout(() => {
      ui.loadingScreen.classList.add('leaving');
      setTimeout(() => ui.loadingScreen.classList.add('hidden'), 560);
    }, 420);

    window.__AVGAME = createDebug();
    window.__AV = AV;
    lastFrame = 0;
    requestAnimationFrame(frame);
  }

  init().catch((err) => {
    console.error('Error al iniciar Abecedario Salvaje:', err);
    if (!ui.fatal.classList.contains('hidden')) return;
    showFatal('Ocurrió un problema al preparar la aventura. Recarga la página o prueba con Chrome actualizado.');
  });
})();