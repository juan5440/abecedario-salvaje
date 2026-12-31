/* ============================================================
   ABECEDARIO SALVAJE · Jugabilidad ampliada
   Acciones del personaje, supervivencia, recursos, inventario,
   misiones, niveles, minijuegos de letras y modo post-abecedario.
   ============================================================ */
(function () {
  'use strict';
  const AV = (window.AV = window.AV || {});
  const clamp = AV.clamp;
  const LET = AV.LETTERS;

  const ITEMS = Object.freeze({
    fruit: { name: 'Fruta del bosque', emoji: '🍎', desc: '+20 hambre, +6 sed', hunger: 20, thirst: 6, health: 0, energy: 4 },
    berry: { name: 'Bayas silvestres', emoji: '🫐', desc: '+12 hambre, +8 energía', hunger: 12, thirst: 0, health: 0, energy: 8 },
    water: { name: 'Agua de manantial', emoji: '💧', desc: '+38 sed', hunger: 0, thirst: 38, health: 0, energy: 0 },
    herb: { name: 'Hierba medicinal', emoji: '🌿', desc: '+22 vida', hunger: 0, thirst: 0, health: 22, energy: 0 },
    bandage: { name: 'Vendaje', emoji: '🩹', desc: '+45 vida (2 hierbas)', hunger: 0, thirst: 0, health: 45, energy: 0 },
    wood: { name: 'Leña', emoji: '🪵', desc: 'Para fogatas y antorchas', hunger: 0, thirst: 0, health: 0, energy: 0 },
    torch: { name: 'Antorcha', emoji: '🔥', desc: 'Ilumina la noche (T)', hunger: 0, thirst: 0, health: 0, energy: 0 }
  });

  const MISSIONS = Object.freeze([
    { id: 'forager', title: 'Recolector del valle', desc: 'Recoge 5 frutos, bayas, hierbas o aguas', goal: 5, stat: 'resources', xp: 40, points: 120, reward: { herb: 1 } },
    { id: 'runner', title: 'Paso ligero', desc: 'Recorre 120 m corriendo', goal: 120, stat: 'sprintMeters', xp: 40, points: 120, reward: { water: 1 } },
    { id: 'explorer', title: 'Cinco santuarios', desc: 'Encuentra 5 letras del abecedario', goal: 5, stat: 'letters', xp: 60, points: 200, reward: { bandage: 1 } },
    { id: 'evader', title: 'Esquivo en el bosque', desc: 'Esquiva 3 embestidas de animales peligrosos', goal: 3, stat: 'evades', xp: 70, points: 240, reward: { herb: 2 } },
    { id: 'survivor', title: 'Resistencia', desc: 'Esquiva 2 ataques y recoge 8 recursos', goal: 2, stat: 'dodges', xp: 50, points: 180, reward: { bandage: 1 } },
    { id: 'words', title: 'Maestro de palabras', desc: 'Forma 3 palabras en el modo post-abecedario', goal: 3, stat: 'words', xp: 90, points: 300, reward: { bandage: 2 } }
  ]);

  function defaultState() {
    return {
      health: 100, energy: 100, hunger: 100, thirst: 100,
      level: 1, xp: 0,
      inventory: { fruit: 1, berry: 0, water: 1, herb: 0, bandage: 0, wood: 3 },
      stats: {
        resources: 0, sprintMeters: 0, letters: 0, evades: 0, dodges: 0,
        attacks: 0, jumps: 0, hitsTaken: 0, animalsRepelled: 0, words: 0, deaths: 0
      },
      missionsDone: [],
      wordProgress: {},
      dead: false
    };
  }

  const G = {
    state: defaultState(),
    ready: false,
    scene: null,
    world: null,
    audio: null,
    notify: null,
    explorer: null,
    ctx: null,
    resources: [],
    resourceGroup: null,
    // Física de acciones
    jumpY: 0, jumpVel: 0,
    dodgeTimer: 0, dodgeCd: 0, invuln: 0,
    atkTimer: 0, atkCd: 0, hurtTimer: 0,
    crouching: false,
    keyCrouch: false,
    touchCrouch: false,
    sprintMeters: 0,
    modal: null,
    overlay: null,
    masterMode: false,
    challenge: null,
    torchLit: false,
    torchFuel: 0,
    torchLight: null,
    fire: null,
    shelter: null,
    hudEl: null,
    actEl: null,
    _acc: 0,
    _word: null
  };

  function xpNeeded(level) { return 100 + (level - 1) * 45; }
  function getRank() {
    const w = Object.keys(G.state.wordProgress).length;
    if (w >= 27 && G.state.level >= 8) return 'Leyenda del Valle';
    if (w >= 18) return 'Maestro del Abecedario';
    if (w >= 9 || G.state.level >= 5) return 'Guardabosques de Letras';
    if (w >= 1 || G.state.level >= 2) return 'Explorador de Palabras';
    return 'Aprendiz del Valle';
  }
  function onAlphabetComplete() {
    if (G.masterMode) return;
    G.masterMode = true;
    const b = document.getElementById('btn-master');
    if (b) b.classList.remove('hidden');
    addXp(200, null);
    notify('¡Abecedario completo! Ahora sube de nivel y forma palabras con cada letra 📖', 6000);
    saveGame();
  }

  function saveGame() {
    if (G.ctx && G.ctx.persist) G.ctx.persist();
  }

  function notify(text, ms) { if (G.notify) G.notify(text, ms || 2800); }
  function click() { try { G.audio && G.audio.click(); } catch (e) { /* nada */ } }

  function addXp(amount, reason) {
    G.state.xp += amount;
    let leveled = false;
    while (G.state.xp >= xpNeeded(G.state.level)) {
      G.state.xp -= xpNeeded(G.state.level);
      G.state.level++;
      leveled = true;
      G.state.health = 100;
      G.state.energy = 100;
    }
    if (leveled) {
      if (AV.Wildlife && AV.Wildlife.setThreatLevel) AV.Wildlife.setThreatLevel(1 + (G.state.level - 1) * 0.06);
      notify('¡Subiste al nivel ' + G.state.level + '! Vida y energía restauradas ✨', 4200);
    } else if (reason) {
      notify('+' + amount + ' XP · ' + reason, 1900);
    }
    checkMissions();
    saveGame();
    renderHud();
  }

  function addItem(type, n) {
    if (!(type in G.state.inventory)) return;
    G.state.inventory[type] += n;
    G.state.stats.resources += n;
    addXp(6, null);
    checkMissions();
    saveGame();
  }

  function checkMissions() {
    const s = G.state;
    for (const m of MISSIONS) {
      if (s.missionsDone.includes(m.id)) continue;
      let val;
      if (m.stat === 'letters') val = s.stats.letters;
      else if (m.stat === 'words') val = s.stats.words;
      else val = s.stats[m.stat] || 0;
      if (val >= m.goal) {
        s.missionsDone.push(m.id);
        s.xp += m.xp;
        if (G.ctx && G.ctx.addPoints) G.ctx.addPoints(m.points);
        for (const k in m.reward) s.inventory[k] = (s.inventory[k] || 0) + m.reward[k];
        notify('Misión completada: ' + m.title + ' (+' + m.xp + ' XP) 🏅', 4000);
      }
    }
  }

  // ------------------------------------------------------------------
  // Recursos del entorno
  // ------------------------------------------------------------------
  const RESOURCE_DEFS = [
    { type: 'fruit', label: 'Frutos del bosque', emoji: '🍎', count: 100, color: 0xe66b3a, respawn: 95 },
    { type: 'berry', label: 'Bayas silvestres', emoji: '🫐', count: 110, color: 0x7a5ab5, respawn: 85 },
    { type: 'herb', label: 'Hierba medicinal', emoji: '🌿', count: 130, color: 0x7dd67a, respawn: 110 },
    { type: 'water', label: 'Manantial', emoji: '💧', count: 50, color: 0x6ec8e0, respawn: 50 },
    { type: 'wood', label: 'Leña seca', emoji: '🪵', count: 150, color: 0x7c5735, respawn: 100 }
  ];

  function makeResourceMesh(def, x, y, z, rng) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const mat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.65, emissive: def.color, emissiveIntensity: 0.16 });
    if (def.type === 'wood') {
      const logMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 1 });
      for (let k = 0; k < 3; k++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.1, 7), logMat);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = (k - 1) * 0.35;
        log.position.set((k - 1) * 0.1, 0.16 + (k === 1 ? 0.22 : 0), (k - 1) * 0.18);
        g.add(log);
      }
    } else if (def.type === 'water') {
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.12, 14), mat);
      pool.position.y = 0.06;
      g.add(pool);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.09, 6, 18),
        new THREE.MeshStandardMaterial({ color: 0x8b7b5c, roughness: 1 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.06;
      g.add(ring);
    } else if (def.type === 'herb') {
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8d4c, roughness: 0.9 });
      for (let k = 0; k < 3; k++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 5), leafMat);
        leaf.position.set((k - 1) * 0.14, 0.28, (k % 2) * 0.12);
        leaf.rotation.z = (k - 1) * 0.28;
        g.add(leaf);
      }
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat);
      bud.position.y = 0.62;
      g.add(bud);
    } else {
      const bushMat = new THREE.MeshStandardMaterial({ color: def.type === 'fruit' ? 0x3f7a3d : 0x4b7a44, roughness: 0.95 });
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(def.type === 'fruit' ? 0.85 : 0.6, 1), bushMat);
      bush.position.y = 0.5;
      bush.scale.y = 0.7;
      g.add(bush);
      const n = def.type === 'fruit' ? 5 : 6;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rng() * 0.4;
        const r = 0.42 + rng() * 0.28;
        const berry = new THREE.Mesh(new THREE.SphereGeometry(def.type === 'fruit' ? 0.17 : 0.11, 7, 5), mat);
        berry.position.set(Math.cos(a) * r, 0.45 + rng() * 0.38, Math.sin(a) * r);
        g.add(berry);
      }
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = false; o.receiveShadow = true; });
    return g;
  }

  function buildResources() {
    if (G.resourceGroup) G.scene.remove(G.resourceGroup);
    G.resourceGroup = new THREE.Group();
    G.resourceGroup.name = 'recursos_interactivos';
    G.scene.add(G.resourceGroup);
    G.resources = [];
    const rng = AV.mulberry32(7331);
    const W = AV.WORLD;
    for (const def of RESOURCE_DEFS) {
      let placed = 0, guard = 0;
      while (placed < def.count && guard++ < 6000) {
        const x = (rng() * 2 - 1) * (W.walkLimit - 12);
        const z = (rng() * 2 - 1) * (W.walkLimit - 12);
        if (!G.world.canStand(x, z) || G.world.collidesAt(x, z)) continue;
        if (Math.hypot(x - AV.CAMP.x, z - AV.CAMP.z) < 14) continue;
        let tooClose = false;
        for (const r of G.resources) {
          if ((r.x - x) ** 2 + (r.z - z) ** 2 < 16 * 16) { tooClose = true; break; }
        }
        if (tooClose) continue;
        const y = G.world.walkHeight(x, z);
        const mesh = makeResourceMesh(def, x, y, z, rng);
        G.resourceGroup.add(mesh);
        G.resources.push({ type: def.type, label: def.label, emoji: def.emoji, x, y, z, mesh, respawn: def.respawn, timer: 0 });
        placed++;
      }
    }
  }

  // ------------------------------------------------------------------
  // HUD y paneles
  // ------------------------------------------------------------------
  function buildHud() {
    const hud = document.getElementById('hud');
    if (!hud || document.getElementById('survival-hud')) return;
    const surv = document.createElement('div');
    surv.id = 'survival-hud';
    surv.innerHTML =
      '<div class="surv-sky" id="surv-sky">☀ 07:30</div>' +
      '<div class="surv-head"><span class="surv-level" id="surv-level">NIVEL 1</span>' +
      '<div class="surv-xp"><i id="surv-xp-bar"></i></div></div>' +
      '<div class="surv-bars">' +
      '<div class="surv-row surv-hp"><span>Vida</span><div class="surv-track"><i id="bar-health"></i></div><b id="val-health">100</b></div>' +
      '<div class="surv-row surv-en"><span>Energía</span><div class="surv-track"><i id="bar-energy"></i></div><b id="val-energy">100</b></div>' +
      '<div class="surv-row surv-hu"><span>Hambre</span><div class="surv-track"><i id="bar-hunger"></i></div><b id="val-hunger">100</b></div>' +
      '<div class="surv-row surv-th"><span>Sed</span><div class="surv-track"><i id="bar-thirst"></i></div><b id="val-thirst">100</b></div>' +
      '</div><div class="surv-foot">' +
      '<button class="surv-btn" id="btn-inventory" type="button">Mochila (I)</button>' +
      '<button class="surv-btn" id="btn-missions" type="button">Misiones (L)</button>' +
      '<button class="surv-btn hidden" id="btn-master" type="button">Maestro 📖</button>' +
      '</div><div class="surv-foot">' +
      '<button class="surv-btn" id="btn-torch" type="button">Antorcha (T)</button>' +
      '<button class="surv-btn" id="btn-fire" type="button">Fogata (G)</button>' +
      '<button class="surv-btn" id="btn-sleep" type="button">Dormir (H)</button>' +
      '</div>';
    hud.appendChild(surv);

    const acts = document.createElement('div');
    acts.id = 'action-buttons';
    acts.innerHTML =
      '<button class="act-btn" id="btn-jump" type="button" title="Saltar (Espacio)"><span class="ico">⬆</span><span>Saltar</span></button>' +
      '<button class="act-btn" id="btn-crouch" type="button" title="Agacharse (C)"><span class="ico">⬇</span><span>Agachar</span></button>' +
      '<button class="act-btn" id="btn-dodge" type="button" title="Esquivar (Q)"><span class="ico">💨</span><span>Esquivar</span></button>' +
      '<button class="act-btn" id="btn-attack" type="button" title="Defenderse (F)"><span class="ico">🗡</span><span>Atacar</span></button>';
    hud.appendChild(acts);

    const ov = document.createElement('div');
    ov.id = 'gameplay-overlay';
    ov.className = 'hidden';
    ov.innerHTML = '<div class="gp-card" id="gp-card"></div>';
    document.body.appendChild(ov);

    G.hudEl = surv;
    G.actEl = acts;
    G.overlay = ov;
    surv.querySelector('#btn-inventory').addEventListener('click', () => openPanel('inventory'));
    surv.querySelector('#btn-missions').addEventListener('click', () => openPanel('missions'));
    const master = surv.querySelector('#btn-master');
    if (master) master.addEventListener('click', () => { G.modal ? closePanel() : openPanel('words'); });
    surv.querySelector('#btn-torch').addEventListener('click', () => toggleTorch());
    surv.querySelector('#btn-fire').addEventListener('click', () => lightCampfire());
    surv.querySelector('#btn-sleep').addEventListener('click', () => buildCampAndSleep());
    acts.querySelector('#btn-jump').addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
    const crouchBtn = acts.querySelector('#btn-crouch');
    let crouchPointer = null;
    crouchBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      crouchPointer = e.pointerId;
      try { crouchBtn.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      G.touchCrouch = true;
      crouchBtn.classList.add('active');
    });
    const endCrouch = (e) => {
      if (e && crouchPointer !== null && e.pointerId !== crouchPointer) return;
      crouchPointer = null;
      G.touchCrouch = false;
      crouchBtn.classList.remove('active');
    };
    crouchBtn.addEventListener('pointerup', endCrouch);
    crouchBtn.addEventListener('pointercancel', endCrouch);
    crouchBtn.addEventListener('lostpointercapture', endCrouch);
    acts.querySelector('#btn-dodge').addEventListener('pointerdown', (e) => { e.preventDefault(); dodge(); });
    acts.querySelector('#btn-attack').addEventListener('pointerdown', (e) => { e.preventDefault(); attack(); });
    ov.addEventListener('click', (e) => {
      if (e.target.id === 'gameplay-overlay' || e.target.closest('[data-gp-close]')) closePanel();
      const use = e.target.closest('[data-gp-use]');
      if (use) useItem(use.dataset.gpUse);
      const craft = e.target.closest('[data-gp-craft]');
      if (craft) craftBandage();
      if (e.target.closest('[data-gp-craft-torch]')) craftTorch();
      const tile = e.target.closest('[data-gp-tile]');
      if (tile) pickTile(Number(tile.dataset.gpTile));
      if (e.target.closest('[data-gp-challenge]')) startLetterChallenge();
      const ct = e.target.closest('[data-gp-ctile]');
      if (ct) answerChallenge(Number(ct.dataset.gpCtile));
    });
  }

  function renderHud() {
    if (!G.hudEl) return;
    const s = G.state;
    const set = (key, val) => {
      const bar = document.getElementById('bar-' + key);
      const label = document.getElementById('val-' + key);
      if (bar) bar.style.width = clamp(Math.round(val), 0, 100) + '%';
      if (label) label.textContent = Math.round(val);
    };
    set('health', s.health); set('energy', s.energy);
    set('hunger', s.hunger); set('thirst', s.thirst);
    const lvl = document.getElementById('surv-level');
    if (lvl) lvl.textContent = 'NIVEL ' + s.level;
    const xp = document.getElementById('surv-xp-bar');
    if (xp) xp.style.width = clamp((s.xp / xpNeeded(s.level)) * 100, 0, 100) + '%';
  }

  function openPanel(kind) {
    if (!G.overlay || !G.ctx || !G.ctx.isPlaying()) return;
    G.modal = kind;
    G.overlay.classList.remove('hidden');
    if (G.ctx.onModalChange) G.ctx.onModalChange(true);
    click();
    renderPanel();
  }

  function closePanel() {
    if (!G.modal) return;
    G.modal = null;
    G.overlay.classList.add('hidden');
    if (G.ctx.onModalChange) G.ctx.onModalChange(false);
    click();
  }

  function renderPanel() {
    const card = document.getElementById('gp-card');
    if (!card || !G.modal) return;
    const s = G.state;
    if (G.modal === 'inventory') {
      let html = '<div class="gp-head"><h2>🎒 Mochila del explorador</h2><button class="gp-close" data-gp-close type="button">Cerrar</button></div>';
      html += '<div class="gp-grid">';
      for (const k in ITEMS) {
        const it = ITEMS[k];
        const n = s.inventory[k] || 0;
        html += '<div class="gp-item"><span class="emoji">' + it.emoji + '</span><div class="info">' +
          '<strong>' + it.name + ' ×' + n + '</strong><small>' + it.desc + '</small></div>' +
          '<button class="gp-use" data-gp-use="' + k + '" ' + (n <= 0 ? 'disabled' : '') + '>Usar</button></div>';
      }
      html += '</div><p class="gp-note">Combina 2 hierbas para fabricar un vendaje: ' +
        '<button class="gp-use" data-gp-craft type="button" ' + ((s.inventory.herb || 0) < 2 ? 'disabled' : '') + '>Fabricar vendaje</button> ' +
        '<button class="gp-use" data-gp-craft-torch type="button" ' + ((s.inventory.wood || 0) < 2 || (s.inventory.herb || 0) < 1 ? 'disabled' : '') + '>Fabricar antorcha 🕯️ (2 leña + 1 hierba)</button></p>';
      html += '<p class="gp-note">Nivel ' + s.level + ' · ' + s.xp + '/' + xpNeeded(s.level) +
        ' XP · Vida ' + Math.round(s.health) + ' · Energía ' + Math.round(s.energy) + '</p>';
      card.innerHTML = html;
    } else if (G.modal === 'missions') {
      let html = '<div class="gp-head"><h2>🏅 Misiones y recompensas</h2><button class="gp-close" data-gp-close type="button">Cerrar</button></div>';
      for (const m of MISSIONS) {
        const done = s.missionsDone.includes(m.id);
        const val = Math.min(m.goal, s.stats[m.stat] || 0);
        html += '<div class="gp-mission' + (done ? ' done' : '') + '"><strong>' + (done ? '✓ ' : '○ ') + m.title +
          '</strong> — ' + m.desc + '<small>Progreso: ' + val + '/' + m.goal + ' · Recompensa: ' + m.xp + ' XP + ' + m.points + ' puntos</small></div>';
      }
      card.innerHTML = html;
    } else if (G.modal === 'words') {
      renderWordPanel(card);
    }
  }

  function useItem(k) {
    const it = ITEMS[k];
    if (!it || !(G.state.inventory[k] > 0)) return;
    G.state.inventory[k]--;
    G.state.hunger = clamp(G.state.hunger + it.hunger, 0, 100);
    G.state.thirst = clamp(G.state.thirst + it.thirst, 0, 100);
    G.state.health = clamp(G.state.health + it.health, 0, 100);
    G.state.energy = clamp(G.state.energy + it.energy, 0, 100);
    notify('Usaste ' + it.name + ' ' + it.emoji);
    click();
    saveGame();
    renderHud();
    renderPanel();
  }

  function craftBandage() {
    if (G.state.inventory.herb < 2) return;
    G.state.inventory.herb -= 2;
    G.state.inventory.bandage++;
    notify('Fabricaste un vendaje 🩹');
    click();
    saveGame();
    renderPanel();
  }

  // ------------------------------------------------------------------
  // Minijuego de formar palabras (post-abecedario)
  // ------------------------------------------------------------------
  function startWord(idx) {
    const d = LET[idx];
    if (!d) return false;
    const word = d.upper.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const tiles = word.split('');
    // Mezcla determinista por índice
    const rng = AV.mulberry32(900 + idx);
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = tiles[i]; tiles[i] = tiles[j]; tiles[j] = t;
    }
    G._word = { idx, target: word, tiles, picked: [], wrong: 0 };
    G.modal = 'words';
    G.overlay.classList.remove('hidden');
    if (G.ctx && G.ctx.onModalChange) G.ctx.onModalChange(true);
    renderPanel();
    return true;
  }

  function renderWordPanel(card) {
    let html = '<div class="gp-head"><h2>📖 Maestro de palabras</h2><button class="gp-close" data-gp-close type="button">Cerrar</button></div>';
    if (!G._word) {
      const solved = Object.keys(G.state.wordProgress).length;
      html += '<p>Completa el abecedario y luego forma una palabra con cada letra, esquivando a los animales peligrosos del valle.</p>';
      html += '<p class="gp-note">Palabras completadas: ' + solved + '/27 · Nivel ' + G.state.level + ' · Rango: ' + getRank() + '</p>';
      html += '<button class="gp-use" data-gp-challenge type="button">⚡ Reto contrarreloj de letras</button> ';
      html += '<button class="gp-use" data-gp-start-word="' + next + '" type="button">Formar palabra con ' + LET[next].letter + ' →</button>';
      const next = LET.findIndex((l) => !G.state.wordProgress[l.letter]);
      card.innerHTML = html;
      // Botón de inicio
      const b = card.querySelector('[data-gp-start-word]');
      if (b) b.addEventListener('click', () => startWord(Number(b.dataset.gpStartWord)));
      return;
    }
    const w = G._word;
    const d = LET[w.idx];
    html += '<p>Forma la palabra que empieza con <strong>' + d.letter + '</strong>: <em>' + d.word + '</em> (pista: ' + d.upper + ')</p>';
    html += '<div class="gp-word-result" id="gp-word-result">' + w.picked.join('') + (w.picked.length ? '▌' : '') + '</div>';
    html += '<div class="gp-word-row">';
    w.tiles.forEach((ch, i) => {
      html += '<button class="gp-tile' + (w.picked.includes(i) ? ' used' : '') + '" data-gp-tile="' + i + '" type="button">' + ch + '</button>';
    });
    html += '</div><div class="gp-feedback" id="gp-feedback"></div>';
    html += '<p class="gp-note">Errores: ' + w.wrong + ' · <button class="gp-use" data-gp-restart type="button">Reiniciar</button></p>';
    card.innerHTML = html;
    const rb = card.querySelector('[data-gp-restart]');
    if (rb) rb.addEventListener('click', () => startWord(w.idx));
  }

  function pickTile(i) {
    const w = G._word;
    if (!w || w.picked.includes(i)) return;
    const needed = w.target[w.picked.length];
    const fb = document.getElementById('gp-feedback');
    if (w.tiles[i] !== needed) {
      w.wrong++;
      w.picked = [];
      if (fb) fb.textContent = '¡Letra fuera de orden! Inténtalo de nuevo.';
      click();
      return;
    }
    w.picked.push(i);
    if (fb) fb.textContent = '';
    click();
    if (w.picked.length === w.target.length) {
      G.state.wordProgress[LET[w.idx].letter] = (G.state.wordProgress[LET[w.idx].letter] || 0) + 1;
      G.state.stats.words++;
      if (G.ctx && G.ctx.addPoints) G.ctx.addPoints(150);
      addXp(45, 'Palabra formada: ' + LET[w.idx].word);
      G._word = null;
      startWordNext();
    } else {
      renderPanel();
    }
  }

  function startWordNext() {
    const next = LET.findIndex((l) => !G.state.wordProgress[l.letter]);
    if (next >= 0) startWord(next);
    else {
      G.modal = 'words';
      startWord(0); // repasar palabras ya resueltas
      notify('¡Formaste las 27 palabras! Eres Maestro del Abecedario 🏆', 5000);
    }
  }

  // ------------------------------------------------------------------
  // Acciones del jugador
  // ------------------------------------------------------------------
  function jump() {
    if (!G.ready || G.state.dead || G.jumpY > 0.01 || G.jumpVel !== 0) return false;
    if (G.state.energy < 12) { notify('Sin energía para saltar ⚡', 1600); return false; }
    G.state.energy -= 12;
    G.jumpVel = 7.4;
    G.state.stats.jumps++;
    click();
    renderHud();
    return true;
  }

  function dodge() {
    if (!G.ready || G.state.dead || G.dodgeCd > 0) return false;
    if (G.state.energy < 16) { notify('Sin energía para esquivar ⚡', 1600); return false; }
    G.state.energy -= 16;
    G.dodgeTimer = 0.38;
    G.dodgeCd = 0.80;
    G.invuln = 0.58;
    G.state.stats.dodges++;
    checkMissions();
    click();
    renderHud();
    return true;
  }

  function attack() {
    if (!G.ready || G.state.dead || G.atkCd > 0) return false;
    if (G.state.energy < 6) return false;
    G.state.energy -= 6;
    G.atkTimer = 0.36;
    G.atkCd = 0.56;
    G.state.stats.attacks++;
    click();
    if (AV.Wildlife && AV.Wildlife.onPlayerAttack) AV.Wildlife.onPlayerAttack(G.ctx.player);
    renderHud();
    return true;
  }

  function onKey(code) {
    if (code === 'Space') return jump();
    if (code === 'KeyQ') return dodge();
    if (code === 'KeyF' || code === 'KeyX') return attack();
    if (code === 'KeyI') { G.modal ? closePanel() : openPanel('inventory'); return true; }
    if (code === 'KeyL') { G.modal ? closePanel() : openPanel('missions'); return true; }
    if (code === 'KeyT') { toggleTorch(); return true; }
    if (code === 'KeyG') { lightCampfire(); return true; }
    if (code === 'KeyH') { buildCampAndSleep(); return true; }
    if (code === 'KeyP' && G.modal) { startWordNext(); return true; }
    return false;
  }

  function getJumpOffset() { return Math.max(0, G.jumpY); }
  function setCrouch(on) { G.touchCrouch = !!on; }
  function setKeyCrouch(on) { G.keyCrouch = !!on; }
  function getPose() {
    return {
      crouching: (G.keyCrouch || G.touchCrouch) && G.jumpY <= 0.01,
      dodging: G.dodgeTimer > 0,
      dodgeProgress: G.dodgeTimer / 0.38,
      attacking: G.atkTimer > 0,
      attackProgress: G.atkTimer / 0.36,
      hurt: G.hurtTimer > 0,
      dead: G.state.dead,
      invulnerable: G.invuln > 0
    };
  }
  function getMoveModifiers(sprinting) {
    let mult = 1;
    if (G.dodgeTimer > 0) mult = 2.05;
    else if (G.crouching && G.jumpY <= 0.01) mult = 0.52;
    else if (sprinting && G.state.energy > 4) mult = 1.0;
    else mult = 0.82;
    return { speedMult: mult, sprintAllowed: sprinting && G.state.energy > 4 && G.dodgeTimer <= 0 };
  }

  function takeDamage(amount, source) {
    if (G.state.dead || G.invuln > 0) return false;
    G.state.health = clamp(G.state.health - amount, 0, 100);
    G.state.stats.hitsTaken++;
    G.invuln = 0.75;
    G.hurtTimer = 0.45;
    notify('¡' + (source || 'Peligo') + '! -' + amount + ' de vida ❤️', 2400);
    if (G.state.health <= 0) {
      G.state.dead = true;
      G.state.stats.deaths++;
      notify('Te desmayaste… despertando en el campamento 🏕️', 3600);
      setTimeout(respawn, 1400);
    }
    renderHud();
    saveGame();
    return true;
  }

  function respawn() {
    G.state.dead = false;
    G.state.health = 75;
    G.state.hunger = Math.max(40, G.state.hunger);
    G.state.thirst = Math.max(40, G.state.thirst);
    G.state.energy = 100;
    G.jumpY = 0; G.jumpVel = 0; G.dodgeTimer = 0; G.hurtTimer = 0; G.invuln = 1.5;
    if (G.ctx && G.ctx.respawn) G.ctx.respawn();
    renderHud();
    saveGame();
  }

  // ------------------------------------------------------------------
  // Interacción con recursos / campamento
  // ------------------------------------------------------------------
  function getInteraction() {
    if (!G.ready || G.state.dead) return null;
    const p = G.ctx.player;
    const camp = AV.CAMP;
    const dRiver = Math.abs(p.x - G.world.riverX(p.z)) - G.world.riverHalf(p.z);
    if (dRiver < 4.5 && !G.world.bridgeAt(p.x, p.z)) {
      return { label: 'Recoger agua del río', kind: 'river', text: '💧 Recoger agua del río' };
    }
    if (Math.hypot(p.x - camp.x, p.z - camp.z) < 6.2) {
      return { label: 'Descansar en la fogata', kind: 'camp', text: 'Descansar y curarse en la fogata' };
    }
    let best = null, bd = 4.6;
    for (const r of G.resources) {
      if (r.timer > 0) continue;
      const d = Math.hypot(p.x - r.x, p.z - r.z);
      if (d < bd) { bd = d; best = r; }
    }
    if (best) return { label: 'Recoger ' + best.label, kind: 'resource', resource: best, text: best.emoji + ' ' + best.label };
    return null;
  }

  function tryInteract() {
    const inter = getInteraction();
    if (!inter) return false;
    if (inter.kind === 'river') {
      G.state.thirst = clamp(G.state.thirst + 12, 0, 100);
      addItem('water', 1);
      notify('Recogiste agua fresca del río 💧', 2200);
      click();
      renderHud();
      return true;
    }
    if (inter.kind === 'camp') {
      G.state.health = 100; G.state.energy = 100;
      G.state.hunger = clamp(G.state.hunger + 10, 0, 100);
      notify('Descansaste junto a la fogata: vida y energía al máximo 🔥', 3000);
      click();
      renderHud();
      saveGame();
      return true;
    }
    const r = inter.resource;
    r.timer = r.respawn;
    r.mesh.visible = false;
    const qty = r.type === 'berry' ? 2 : 1;
    addItem(r.type, qty);
    notify('Recogiste ' + (qty > 1 ? qty + ' ' : '') + r.label + ' ' + r.emoji, 2200);
    click();
    return true;
  }

  // ------------------------------------------------------------------
  // Bucle por paso fijo
  // ------------------------------------------------------------------
  function update(dt, t, ctx) {
    if (!G.ready) return;
    G.ctx = ctx;
    const s = G.state;
    const playing = ctx.isPlaying && ctx.isPlaying();
    if (!playing || s.dead) return;

    // Física del salto
    if (G.jumpVel !== 0 || G.jumpY > 0) {
      G.jumpVel -= 18.5 * dt;
      G.jumpY += G.jumpVel * dt;
      if (G.jumpY <= 0) { G.jumpY = 0; G.jumpVel = 0; }
    }
    G.dodgeTimer = Math.max(0, G.dodgeTimer - dt);
    G.dodgeCd = Math.max(0, G.dodgeCd - dt);
    G.invuln = Math.max(0, G.invuln - dt);
    G.atkTimer = Math.max(0, G.atkTimer - dt);
    G.atkCd = Math.max(0, G.atkCd - dt);
    G.hurtTimer = Math.max(0, G.hurtTimer - dt);

    // Energía: correr consume, descansar recupera
    if (ctx.moving) {
      if (ctx.sprinting && s.energy > 0) {
        s.energy = clamp(s.energy - 8.5 * dt, 0, 100);
        G.sprintMeters += ctx.stepDist || 0;
        s.stats.sprintMeters += ctx.stepDist || 0;
      } else {
        s.energy = clamp(s.energy - 1.2 * dt, 0, 100);
      }
    } else {
      s.energy = clamp(s.energy + 15 * dt, 0, 100);
    }

    // Hambre y sed
    const rate = 1.0 + (s.level - 1) * 0.04;
    s.hunger = clamp(s.hunger - 0.22 * rate * dt, 0, 100);
    s.thirst = clamp(s.thirst - 0.32 * rate * dt, 0, 100);
    if (s.hunger <= 0 || s.thirst <= 0) {
      s.health = clamp(s.health - 2.2 * dt, 0, 100);
      if (s.health <= 0) { s.dead = true; s.stats.deaths++; setTimeout(respawn, 1400); }
    } else if (s.hunger > 65 && s.thirst > 65 && s.health < 100) {
      s.health = clamp(s.health + 0.35 * dt, 0, 100);
    }

    // Reaparición de recursos
    for (const r of G.resources) {
      if (r.timer > 0) {
        r.timer -= dt;
        if (r.timer <= 0) r.mesh.visible = true;
      }
    }

    if (G.challenge && G.modal === 'challenge') {
      G.challenge.time -= dt;
      if (G.challenge.time <= 0) {
        G.challenge = null;
        notify('¡Se acabó el tiempo! Inténtalo de nuevo ⏱️', 2600);
        closePanel();
      } else if (Math.floor(G.challenge.time * 2) !== Math.floor((G.challenge.time + dt) * 2)) {
        renderChallenge();
      }
    }
    updateFireTorch(dt, t);
    if (AV.Wildlife && AV.Wildlife.update) AV.Wildlife.update(dt, t, ctx);

    checkMissions();
    G._acc += dt;
    if (G._acc >= 0.2) { G._acc = 0; renderHud(); }
  }

  // ------------------------------------------------------------------
  // Inicialización y persistencia
  // ------------------------------------------------------------------
  // ------------------------------------------------------------------
  // Minijuego: reto contrarreloj de letras
  // ------------------------------------------------------------------
  function startLetterChallenge() {
    const rng = AV.mulberry32(Math.floor(performance.now()));
    const pool = LET.slice();
    const q = pool[Math.floor(rng() * pool.length)];
    const opts = [q.letter];
    while (opts.length < 6) {
      const c = pool[Math.floor(rng() * pool.length)].letter;
      if (!opts.includes(c)) opts.push(c);
    }
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = opts[i]; opts[i] = opts[j]; opts[j] = t;
    }
    G.challenge = { answer: q.letter, target: q.upper, opts, time: 18, correct: 0 };
    G.modal = 'challenge';
    G.overlay.classList.remove('hidden');
    if (G.ctx && G.ctx.onModalChange) G.ctx.onModalChange(true);
    renderChallenge();
  }

  function renderChallenge() {
    const c = G.challenge;
    const card = document.getElementById('gp-card');
    if (!c || !card) return;
    const html = '<div class="gp-head"><h2>⚡ Reto de letras</h2><button class="gp-close" data-gp-close type="button">Cerrar</button></div>' +
      '<p>¿Con qué letra empieza <strong>' + AV.escapeHtml(c.target) + '</strong>? Tienes ' + Math.ceil(c.time) + ' s.</p>' +
      '<p class="gp-note">Aciertos: ' + c.correct + ' · Pulsa la letra correcta antes de que se agote el tiempo.</p>' +
      '<div class="gp-word-row">' + c.opts.map((o, i) =>
        '<button class="gp-tile" data-gp-ctile="' + i + '" type="button">' + o + '</button>').join('') + '</div>';
    card.innerHTML = html;
  }

  function answerChallenge(i) {
    const c = G.challenge;
    if (!c || c.opts[i] == null) return;
    if (c.opts[i] === c.answer) {
      c.correct++;
      addXp(10, null);
      if (G.ctx && G.ctx.addPoints) G.ctx.addPoints(40);
      click();
      if (c.correct >= 5) {
        G.challenge = null;
        notify('¡Reto superado! 5 letras correctas ⚡', 3200);
        closePanel();
        return;
      }
      startLetterChallenge();
    } else {
      c.time = Math.max(0, c.time - 4);
      if (G.audio) try { G.audio.wrong(); } catch (e) { /* nada */ }
      renderChallenge();
    }
  }

  // ------------------------------------------------------------------
  // Antorcha, fogata y campamento nocturno
  // ------------------------------------------------------------------
  function craftTorch() {
    if ((G.state.inventory.wood || 0) < 2 || (G.state.inventory.herb || 0) < 1) {
      notify('Necesitas 2 leñas y 1 hierba para fabricar una antorcha 🕯️');
      return false;
    }
    G.state.inventory.wood -= 2;
    G.state.inventory.herb -= 1;
    G.state.inventory.torch = (G.state.inventory.torch || 0) + 1;
    notify('Fabricaste una antorcha 🕯️ · Pulsa T para encenderla', 3200);
    click(); saveGame(); renderPanel(); return true;
  }

  function toggleTorch() {
    if (!G.ready || G.state.dead) return false;
    if (G.torchLit) {
      G.torchLit = false;
      if (G.torchLight) G.torchLight.visible = false;
      notify('Apagaste la antorcha');
      return true;
    }
    if (G.torchFuel <= 0) {
      if ((G.state.inventory.torch || 0) <= 0) {
        notify('No tienes antorchas: fabrica una con 2 leña + 1 hierba 🔧', 3400);
        return false;
      }
      G.state.inventory.torch--;
      G.torchFuel = 150;
    }
    if (!G.torchLight) {
      G.torchLight = new THREE.PointLight(0xffa94d, 2.4, 22, 1.6);
      G.torchLight.castShadow = false;
      G.scene.add(G.torchLight);
    }
    G.torchLit = true;
    G.torchLight.visible = true;
    notify('¡Antorcha encendida! Ilumina la noche 🔥', 2600);
    click(); renderHud(); saveGame(); return true;
  }

  function lightCampfire() {
    if (!G.ready || G.state.dead) return false;
    if (G.fire && G.fire.timer > 0) { notify('Ya hay una fogata encendida 🔥'); return false; }
    if ((G.state.inventory.wood || 0) < 2) {
      notify('Necesitas 2 leñas para prender una fogata 🪵', 3000);
      return false;
    }
    G.state.inventory.wood -= 2;
    const p = G.ctx.player;
    const y = G.ctx.world.walkHeight(p.x, p.z);
    const g = new THREE.Group();
    g.position.set(p.x, y, p.z);
    const logMat = new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 1 });
    for (let k = 0; k < 4; k++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.2, 6), logMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = k * Math.PI / 4;
      log.position.y = 0.14;
      g.add(log);
    }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.95, 7),
      new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.9 }));
    flame.position.y = 0.55;
    g.add(flame);
    const light = new THREE.PointLight(0xff8c33, 3.2, 26, 1.5);
    light.position.set(p.x, y + 1.1, p.z);
    G.scene.add(g);
    G.scene.add(light);
    G.fire = { x: p.x, z: p.z, group: g, flame, light, timer: 130 };
    addXp(10, null);
    notify('¡Fogata encendida! Ahuyenta a los animales durante 2 min 🔥', 4000);
    click(); saveGame(); return true;
  }

  function isFireNear(x, z) {
    if (!G.fire || G.fire.timer <= 0) return false;
    return Math.hypot(x - G.fire.x, z - G.fire.z) < 19;
  }

  function buildCampAndSleep() {
    if (!G.ready || G.state.dead || !G.ctx || !G.ctx.isPlaying()) return false;
    const p = G.ctx.player;
    const nearCamp = Math.hypot(p.x - AV.CAMP.x, p.z - AV.CAMP.z) < 9;
    const nearFire = G.fire && G.fire.timer > 0 && Math.hypot(p.x - G.fire.x, p.z - G.fire.z) < 8;
    if (!nearCamp && !nearFire) {
      notify('Acércate a la fogata o al campamento para dormir 🏕️', 3000);
      return false;
    }
    const night = AV.Atmosphere ? AV.Atmosphere.isNight() : false;
    const rain = AV.Atmosphere ? AV.Atmosphere.isRaining() : false;
    if (!night && !rain) {
      notify('Solo puedes dormir de noche o durante la lluvia 🌙🌧️', 3200);
      return false;
    }
    // Armar tienda de campaña junto al fuego si aún no existe
    if (!G.shelter) {
      const g = new THREE.Group();
      const y = G.ctx.world.walkHeight(p.x, p.z);
      const canvas = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.3, 4),
        new THREE.MeshStandardMaterial({ color: 0x5d8a64, roughness: 0.95 }));
      canvas.rotation.y = Math.PI / 4;
      canvas.position.set(2.2, 1.15, 0);
      g.add(canvas);
      g.position.set(p.x, y, p.z);
      G.scene.add(g);
      G.shelter = g;
    } else {
      G.shelter.position.set(p.x, G.ctx.world.walkHeight(p.x, p.z), p.z);
    }
    if (AV.Atmosphere) AV.Atmosphere.advanceToDawn();
    G.state.health = clamp(G.state.health + 40, 0, 100);
    G.state.energy = 100;
    G.state.hunger = clamp(G.state.hunger + 15, 0, 100);
    G.state.thirst = clamp(G.state.thirst + 15, 0, 100);
    notify('Armaste el campamento y dormiste hasta el amanecer 🌅', 4500);
    click(); renderHud(); saveGame(); return true;
  }

  function updateFireTorch(dt, t) {
    // Antorcha
    if (G.torchLit) {
      G.torchFuel = Math.max(0, G.torchFuel - dt);
      if (G.torchFuel <= 0) {
        G.torchLit = false;
        if (G.torchLight) G.torchLight.visible = false;
        notify('Se apagó tu antorcha 🕯️', 2600);
      } else if (G.torchLight && G.ctx) {
        const p = G.ctx.player;
        G.torchLight.position.set(p.x, p.y + 1.5, p.z);
        G.torchLight.intensity = 2.2 + Math.sin(t * 13) * 0.2 + Math.sin(t * 7.3) * 0.15;
      }
    }
    // Fogata
    if (G.fire) {
      G.fire.timer -= dt;
      if (G.fire.timer <= 0) {
        G.scene.remove(G.fire.group);
        G.scene.remove(G.fire.light);
        G.fire = null;
        notify('La fogata se apagó 🔥', 2600);
      } else {
        G.fire.flame.scale.y = 0.9 + Math.sin(t * 9) * 0.12;
        G.fire.light.intensity = 2.8 + Math.sin(t * 11) * 0.35;
      }
    }
    // Indicador de hora / clima
    const el = document.getElementById('surv-sky');
    if (el && AV.Atmosphere) {
      const st = AV.Atmosphere.getState();
      el.textContent = (st.raining ? '🌧️' : st.night ? '🌙' : '☀') + ' ' + st.hour;
      el.classList.toggle('is-night', st.night);
    }
  }

  AV.Gameplay = {
    init(cfg) {
      G.scene = cfg.scene;
      G.world = cfg.world;
      G.audio = cfg.audio;
      G.notify = cfg.notify;
      G.ctx = cfg;
      G.ready = true;
      buildResources();
      buildHud();
      renderHud();
    },
    loadSave(raw) {
      const d = defaultState();
      if (raw && typeof raw === 'object') {
        for (const k of ['health', 'energy', 'hunger', 'thirst', 'level', 'xp']) {
          if (Number.isFinite(Number(raw[k]))) d[k] = clamp(Number(raw[k]), 0, k === 'level' ? 50 : 100);
        }
        if (raw.inventory) for (const k in d.inventory) d.inventory[k] = Math.max(0, Math.floor(Number(raw.inventory[k]) || 0));
        if (raw.stats) for (const k in d.stats) d.stats[k] = Math.max(0, Number(raw.stats[k]) || 0);
        if (Array.isArray(raw.missionsDone)) d.missionsDone = raw.missionsDone.filter((x) => typeof x === 'string');
        if (raw.wordProgress && typeof raw.wordProgress === 'object') d.wordProgress = Object.assign({}, raw.wordProgress);
      }
      G.state = d;
      G.state.dead = false;
      G.jumpY = 0; G.jumpVel = 0; G.dodgeTimer = 0; G.dodgeCd = 0; G.invuln = 0; G.hurtTimer = 0;
      renderHud();
    },
    serialize() {
      return JSON.parse(JSON.stringify({ ...G.state, dead: false }));
    },
    reset() { G.state = defaultState(); renderHud(); },
    update, onKey, jump, dodge, attack, takeDamage, respawn,
    getJumpOffset, getPose, setCrouch, setKeyCrouch, getMoveModifiers, getInteraction, tryInteract,
    addXp, addItem, checkMissions, notify,
    openPanel, closePanel, startWord, onAlphabetComplete, getRank,
    startLetterChallenge,
    renderHud,
    isModalOpen() { return !!G.modal; },
    getState() { return G.state; },
    getResources() { return G.resources; },
    isFireNear, toggleTorch, lightCampfire, buildCampAndSleep, craftTorch,
    getTorchState() {
      return { lit: G.torchLit, fuel: G.torchFuel, lightVisible: G.torchLight ? G.torchLight.visible : false };
    },
    getFire() { return G.fire; },
    getShelter() { return G.shelter; },
    getWeapon() { return G.ctx && G.ctx.explorer ? G.ctx.explorer.weapon : null; },
    getMissions() { return MISSIONS; },
    xpNeeded
  };
})();
