/* ============================================================
   ABECEDARIO SALVAJE · Ciclo día/noche, luna y lluvia
   Iluminación dinámica, cielo, luna visible, lluvia breve y
   factor de peligro nocturno para la fauna.
   ============================================================ */
(function () {
  'use strict';
  const AV = (window.AV = window.AV || {});
  const clamp = AV.clamp;
  const DAY_LENGTH = 1200;  // 10 min de día + 10 min de noche
  const RAIN_PERIOD = 420;  // 7 min de buen tiempo entre lluvias
  const RAIN_DURATION = 60; // ~1 min de lluvia
  const DROPS = 900;

  const A = {
    ready: false,
    scene: null,
    world: null,
    time: DAY_LENGTH * 0.31, // empieza por la mañana
    elapsed: 0,
    dayFactor: 1,
    nightFactor: 0,
    raining: false,
    rainLevel: 0,
    wasNight: false,
    manualRain: 0,
    onRainChange: null,
    onNightChange: null,
    moon: null,
    moonLight: null,
    rain: null,
    dropSeeds: [],
    _bg: new THREE.Color(),
    _sunCol: new THREE.Color(),
    _hemiCol: new THREE.Color(),
    _cDay: new THREE.Color(0xcad8e8),
    _cDusk: new THREE.Color(0xe8a56d),
    _cNight: new THREE.Color(0x0b1526),
    _sunDay: new THREE.Color(0xffe0b2),
    _sunDusk: new THREE.Color(0xff9c5a),
    _hemiDay: new THREE.Color(0xcbdcff),
    _hemiNight: new THREE.Color(0x2c3f66)
  };

  function makeGlow() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,252,230,0.95)');
    gr.addColorStop(0.35, 'rgba(230,238,255,0.35)');
    gr.addColorStop(1, 'rgba(180,205,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildMoon() {
    const group = new THREE.Group();
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(13, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0xf4f1df, fog: false })
    );
    group.add(moon);
    // Cráteres sutiles
    const craterMat = new THREE.MeshBasicMaterial({ color: 0xded9c4, fog: false });
    for (const [cx, cy, cz, r] of [[4, 3, 11.5, 2.4], [-5, -2, 11.2, 1.8], [1, -5, 11.8, 1.3]]) {
      const cr = new THREE.Mesh(new THREE.CircleGeometry(r, 12), craterMat);
      cr.position.set(cx, cy, cz);
      group.add(cr);
    }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeGlow(), color: 0xdce8ff, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    glow.scale.set(62, 62, 1);
    group.add(glow);
    group.visible = false;
    A.scene.add(group);
    A.moon = group;

    A.moonLight = new THREE.DirectionalLight(0x9fb8ff, 0);
    A.moonLight.castShadow = false;
    A.scene.add(A.moonLight);
  }

  function buildRain() {
    const pos = new Float32Array(DROPS * 6);
    const rng = AV.mulberry32(40404);
    A.dropSeeds = [];
    for (let i = 0; i < DROPS; i++) {
      A.dropSeeds.push({
        x: (rng() - 0.5) * 64, y: rng() * 28, z: (rng() - 0.5) * 64,
        speed: 24 + rng() * 10, len: 0.65 + rng() * 0.5
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xa9cbe2, transparent: true, opacity: 0.42, depthWrite: false });
    A.rain = new THREE.LineSegments(geo, mat);
    A.rain.frustumCulled = false;
    A.rain.visible = false;
    A.scene.add(A.rain);
  }

  function isNight() { return A.nightFactor > 0.5; }
  function isRaining() { return A.raining; }

  function updateRain(dt, focus) {
    const pos = A.rain.geometry.attributes.position.array;
    for (let i = 0; i < DROPS; i++) {
      const d = A.dropSeeds[i];
      d.y -= d.speed * dt;
      d.x += 2.5 * dt;
      if (d.y < 0) { d.y += 28; d.x = (Math.sin(i * 5.1 + A.elapsed) * 0.5) * 64; }
      if (d.x > 32) d.x -= 64;
      const k = i * 6;
      pos[k] = focus.x + d.x; pos[k + 1] = d.y; pos[k + 2] = focus.z + d.z;
      pos[k + 3] = focus.x + d.x - 0.15; pos[k + 4] = d.y + d.len; pos[k + 5] = focus.z + d.z;
    }
    A.rain.geometry.attributes.position.needsUpdate = true;
  }

  AV.Atmosphere = {
    init(cfg) {
      A.scene = cfg.scene;
      A.world = cfg.world;
      A.onRainChange = cfg.onRainChange || null;
      A.onNightChange = cfg.onNightChange || null;
      buildMoon();
      buildRain();
      A.ready = true;
    },
    update(dt, t, focus) {
      if (!A.ready) return;
      A.elapsed += dt;
      A.time = (A.time + dt) % DAY_LENGTH;
      const phase = A.time / DAY_LENGTH;
      const angle = (phase - 0.25) * Math.PI * 2;
      const sunY = Math.sin(angle);
      const sunXZ = Math.cos(angle);
      const day = clamp((sunY + 0.12) / 0.42, 0, 1);
      const night = 1 - day;
      const twilight = clamp(1 - Math.abs(sunY) / 0.28, 0, 1) * (sunY > -0.28 ? 1 : 0);
      A.dayFactor = day;
      A.nightFactor = night;
      const nowNight = night > 0.5;
      if (nowNight !== A.wasNight) {
        A.wasNight = nowNight;
        if (A.onNightChange) A.onNightChange(nowNight);
      }

      // Dirección del sol y de la luna (opuesta)
      const sd = A.world.sunDir;
      sd.set(0.58 * sunXZ, sunY, -0.5 * sunXZ).normalize();
      const mx = -sd.x * 300, my = Math.max(35, -sd.y * 260 + 80), mz = -sd.z * 300;
      A.moon.position.set((focus ? focus.x : 0) + mx, my, (focus ? focus.z : 0) + mz);
      A.moon.lookAt(focus ? focus.x : 0, my, focus ? focus.z : 0);
      A.moon.visible = night > 0.25;
      A.moonLight.position.set(mx * 0.4, my * 0.4, mz * 0.4);
      A.moonLight.intensity = 0.55 * night;

      // Lluvia breve periódica (o disparada manualmente)
      if (A.manualRain > 0) A.manualRain = Math.max(0, A.manualRain - dt);
      const cyclePos = A.elapsed % RAIN_PERIOD;
      const nowRaining = A.manualRain > 0 || (cyclePos > RAIN_PERIOD - RAIN_DURATION);
      if (nowRaining !== A.raining) {
        A.raining = nowRaining;
        if (A.onRainChange) A.onRainChange(A.raining);
      }
      const targetRain = A.raining ? 1 : 0;
      A.rainLevel += (targetRain - A.rainLevel) * Math.min(1, dt * 0.28);
      A.rain.visible = A.rainLevel > 0.02;
      A.rain.material.opacity = 0.42 * A.rainLevel;
      if (A.rain.visible && focus) updateRain(dt, focus);

      // Cielo, niebla y luces (transiciones suaves)
      const rainDim = 1 - 0.45 * A.rainLevel;
      A._bg.copy(A._cNight).lerp(A._cDay, day).lerp(A._cDusk, twilight * 0.55);
      A._bg.multiplyScalar(1 - 0.42 * A.rainLevel);
      A.scene.background = A._bg;
      A.scene.fog.color.copy(A._bg);
      A.scene.fog.density = 0.00145 + night * 0.0011 + 0.0018 * A.rainLevel;

      if (A.world.sun) {
        A.world.sun.intensity = Math.max(0.02, 3.9 * day * rainDim);
        A._sunCol.copy(A._sunDusk).lerp(A._sunDay, day);
        A.world.sun.color.copy(A._sunCol);
        A.world.sun.castShadow = day > 0.12;
      }
      if (A.world.hemi) {
        A.world.hemi.intensity = 0.18 + 1.25 * day * rainDim;
        A._hemiCol.copy(A._hemiNight).lerp(A._hemiDay, day);
        A.world.hemi.color.copy(A._hemiCol);
      }
    },
    isNight() { return A.nightFactor > 0.5; },
    isRaining() { return A.raining; },
    getState() {
      const phase = A.time / DAY_LENGTH;
      const hh = Math.floor(phase * 24);
      const mm = Math.floor((phase * 24 - hh) * 60);
      return {
        hour: String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'),
        phase: Math.round(phase * 100) / 100,
        dayFactor: Math.round(A.dayFactor * 100) / 100,
        night: isNight(),
        raining: isRaining(),
        rainIn: A.raining ? 0 : Math.round(Math.max(0, RAIN_PERIOD - (A.elapsed % RAIN_PERIOD))),
        moonVisible: A.moon ? A.moon.visible : false
      };
    },
    moonLight() { return A.moonLight; },
    getTiming() { return { dayLength: DAY_LENGTH, rainPeriod: RAIN_PERIOD, rainDuration: RAIN_DURATION, rainLevel: A.rainLevel }; },
    triggerRain(seconds) { A.manualRain = seconds || RAIN_DURATION; },
    advanceToDawn() {
      A.time = DAY_LENGTH * 0.28;
      A.manualRain = 0;
    },
    setTimeOfDay(phase) { A.time = ((phase % 1) + 1) % 1 * DAY_LENGTH; }
  };
})();
