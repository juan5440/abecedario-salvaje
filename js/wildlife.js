/* ============================================================
   ABECEDARIO SALVAJE · Fauna interactiva y obstáculos
   Presas que huyen, depredadores que persiguen y atacan,
   y obstáculos naturales que obligan a esquivar.
   ============================================================ */
(function () {
  'use strict';
  const AV = (window.AV = window.AV || {});
  const clamp = AV.clamp;
  const TAU = Math.PI * 2;

  const SPECIES = Object.freeze({
    deer: { name: 'Venado', dangerous: false, count: 5, speed: 8.2, color: 0xa67648, scale: 1.0, detect: 14 },
    rabbit: { name: 'Conejo', dangerous: false, count: 6, speed: 8.8, color: 0xb5a48b, scale: 0.55, detect: 12 },
    squirrel: { name: 'Ardilla', dangerous: false, count: 5, speed: 7.4, color: 0x9b5c2e, scale: 0.48, detect: 10 },
    wolf: { name: 'Lobo', dangerous: true, count: 5, speed: 6.3, damage: 12, color: 0x6c7175, scale: 1.05, detect: 19 },
    boar: { name: 'Jabalí', dangerous: true, count: 4, speed: 5.5, damage: 16, color: 0x4b382b, scale: 1.0, detect: 17 },
    snake: { name: 'Serpiente', dangerous: true, count: 5, speed: 4.7, damage: 9, color: 0x4b7a36, scale: 0.75, detect: 14 }
  });

  const W = {
    animals: [],
    obstacles: [],
    group: null,
    world: null,
    audio: null,
    ctx: null,
    ready: false,
    threat: 1,
    evadeDone: new WeakSet()
  };

  function std(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, metalness: 0 }, opts || {}));
  }

  function makeAnimal(spec, kind) {
    const def = SPECIES[kind];
    const g = new THREE.Group();
    const mat = std(def.color);
    const dark = std(0x241d17);
    const legs = [];
    const isSnake = kind === 'snake';

    if (isSnake) {
      const body = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.15, 6, 16), mat);
      body.rotation.x = Math.PI / 2;
      body.position.y = 0.16;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat);
      head.position.set(0, 0.25, 0.72);
      g.add(head);
      const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), dark);
      eye1.position.set(0.1, 0.32, 0.86); g.add(eye1);
      const eye2 = eye1.clone(); eye2.position.x = -0.1; g.add(eye2);
    } else {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat);
      body.scale.set(0.85, 0.78, 1.5);
      body.position.y = 0.72;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 9, 7), mat);
      head.position.set(0, 0.98, 0.72);
      g.add(head);
      const eyeGeo = new THREE.SphereGeometry(0.035, 5, 4);
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(eyeGeo, dark);
        e.position.set(s * 0.13, 1.04, 0.91);
        g.add(e);
      }
      if (kind === 'deer') {
        const antlerMat = std(0xd9c9a3);
        for (const s of [-1, 1]) {
          const a = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.55, 5), antlerMat);
          a.position.set(s * 0.14, 1.35, 0.68);
          a.rotation.z = -s * 0.35;
          g.add(a);
        }
      }
      if (kind === 'boar') {
        const tuskMat = std(0xeee4c8);
        for (const s of [-1, 1]) {
          const t = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 5), tuskMat);
          t.position.set(s * 0.12, 0.86, 0.94);
          t.rotation.x = 0.5;
          g.add(t);
        }
      }
      if (kind === 'squirrel') {
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mat);
        tail.scale.set(0.7, 1.5, 0.7);
        tail.position.set(0, 1.0, -0.65);
        tail.rotation.x = -0.4;
        g.add(tail);
      }
      const legGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.62, 6);
      for (const [lx, lz] of [[-0.26, 0.46], [0.26, 0.46], [-0.26, -0.46], [0.26, -0.46]]) {
        const pivot = new THREE.Group();
        pivot.position.set(lx, 0.62, lz);
        const leg = new THREE.Mesh(legGeo, mat);
        leg.position.y = -0.31;
        pivot.add(leg);
        g.add(pivot);
        legs.push(pivot);
      }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 5), mat);
      tail.position.set(0, 0.85, -0.82);
      tail.rotation.x = -1.1;
      g.add(tail);
    }
    g.scale.setScalar(def.scale);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
    g.userData.legs = legs;
    return g;
  }

  function placeAnimal(kind) {
    const def = SPECIES[kind];
    const world = W.world;
    const rng = AV.mulberry32(Math.floor(rngSeed()));
    function rngSeed() { return (W.animals.length + 1) * 7919 + kind.length * 131 + 17; }
    const nearShrine = def.dangerous && rng() < 0.75;
    const LET = AV.LETTERS;
    for (let tries = 0; tries < 400; tries++) {
      let x, z;
      if (nearShrine) {
        const d = LET[Math.floor(rng() * LET.length)];
        const a = rng() * TAU;
        const r = 22 + rng() * 26;
        x = d.x + Math.cos(a) * r;
        z = d.z + Math.sin(a) * r;
      } else {
        x = (rng() * 2 - 1) * (AV.WORLD.walkLimit - 25);
        z = (rng() * 2 - 1) * (AV.WORLD.walkLimit - 25);
      }
      if (!world.canStand(x, z) || world.collidesAt(x, z)) continue;
      if (Math.hypot(x - AV.CAMP.x, z - AV.CAMP.z) < 22) continue;
      let tooClose = false;
      for (const a of W.animals) if ((a.x - x) ** 2 + (a.z - z) ** 2 < 18 * 18) { tooClose = true; break; }
      if (tooClose) continue;
      const mesh = makeAnimal(null, kind);
      const y = world.walkHeight(x, z);
      mesh.position.set(x, y, z);
      W.group.add(mesh);
      const a = {
        kind, name: def.name, dangerous: def.dangerous, speed: def.speed, damage: def.damage || 0,
        baseDetect: def.detect, x, z, y, homeX: x, homeZ: z, yaw: rng() * TAU,
        state: 'wander', timer: 1 + rng() * 4, phase: rng() * TAU,
        cooldown: 0, mesh, legs: mesh.userData.legs
      };
      W.animals.push(a);
      return a;
    }
    return null;
  }

  function buildObstacles() {
    const world = W.world;
    const rng = AV.mulberry32(60613);
    const logMat = std(0x5b412b);
    const rockMat = std(0x7c7a72, { roughness: 1 });
    const thornMat = std(0x4b6b36);
    let placed = 0, guard = 0;
    while (placed < 48 && guard++ < 6000) {
      const x = (rng() * 2 - 1) * (AV.WORLD.walkLimit - 22);
      const z = (rng() * 2 - 1) * (AV.WORLD.walkLimit - 22);
      if (!world.canStand(x, z) || world.collidesAt(x, z)) continue;
      if (Math.hypot(x - AV.CAMP.x, z - AV.CAMP.z) < 22) continue;
      let nearShrine = false;
      for (const d of AV.LETTERS) if (Math.hypot(x - d.x, z - d.z) < 12) { nearShrine = true; break; }
      if (nearShrine) continue;
      const y = world.walkHeight(x, z);
      const kind = placed % 3;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rng() * TAU;
      let r = 1.5;
      if (kind === 0) { // tronco caído
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.2, 8), logMat);
        log.rotation.z = Math.PI / 2;
        log.position.y = 0.45;
        g.add(log);
        r = 1.8;
      } else if (kind === 1) { // peñasco
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), rockMat);
        rock.scale.set(1.2, 0.75, 1.1);
        rock.position.y = 0.6;
        g.add(rock);
        r = 1.35;
      } else { // matorral espinoso
        for (let k = 0; k < 4; k++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.3, 5), thornMat);
          spike.position.set((k - 1.5) * 0.42, 0.6, (k % 2) * 0.35 - 0.18);
          spike.rotation.z = (k - 1.5) * 0.18;
          g.add(spike);
        }
        r = 1.2;
      }
      g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      W.group.add(g);
      world.addCollider(x, z, r, 'obstacle');
      W.obstacles.push({ x, z, r, kind });
      placed++;
    }
  }

  function growl() { try { W.audio && W.audio.growl(); } catch (e) { /* nada */ } }
  function hiss() { try { W.audio && W.audio.hiss(); } catch (e) { /* nada */ } }

  function moveAnimal(a, vx, vz, speed, dt) {
    const len = Math.hypot(vx, vz) || 1;
    vx /= len; vz /= len;
    const step = speed * dt;
    const nx = a.x + vx * step, nz = a.z + vz * step;
    if (W.world.canStand(nx, nz) && !W.world.collidesAt(nx, nz)) {
      a.x = nx; a.z = nz;
      a.yaw = Math.atan2(vx, vz);
      a.y += (W.world.walkHeight(nx, nz) - a.y) * Math.min(1, dt * 10);
      return true;
    }
    a.yaw += 1.4 * dt;
    return false;
  }

  function update(dt, t, ctx) {
    if (!W.ready) return;
    const p = ctx.player;
    const pose = AV.Gameplay ? AV.Gameplay.getPose() : {};
    const night = AV.Atmosphere && AV.Atmosphere.isNight();
    const detectMult = night ? 1.35 : 1;
    const speedMult = night ? 1.18 : 1;
    const dmgMult = night ? 1.25 : 1;
    for (const a of W.animals) {
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      a.detect = (a.baseDetect || a.detect) * W.threat * detectMult;
      // La fogata ahuyenta a los depredadores en un radio amplio
      if (a.dangerous && AV.Gameplay && AV.Gameplay.isFireNear(a.x, a.z)) {
        a.state = 'flee'; a.timer = 2;
        moveAnimal(a, a.x - p.x, a.z - p.z, a.speed * 0.9, dt);
        a.mesh.position.set(a.x, a.y, a.z);
        a.mesh.rotation.y = a.yaw;
        continue;
      }
      a.cooldown = Math.max(0, a.cooldown - dt);
      a.timer -= dt;
      let speed = 0;

      // Esquiva activa: evadir a un depredador cercano durante la vuelta de esquiva.
      if (a.dangerous && pose.dodging && d < 4.4 && !W.evadeDone.has(a)) {
        W.evadeDone.add(a);
        AV.Gameplay.getState().stats.evades++;
        AV.Gameplay.addXp(12, 'Esquivaste al ' + a.name);
        a.state = 'stunned'; a.timer = 2.4;
        setTimeout(() => W.evadeDone.delete(a), 1400);
      }

      if (a.dangerous) {
        if (a.state === 'stunned' || a.state === 'flee') {
          speed = a.speed * 0.8;
          moveAnimal(a, a.x - p.x, a.z - p.z, speed, dt);
          if (a.timer <= 0) a.state = 'wander';
        } else if (d < a.detect) {
          a.state = 'chase';
          speed = a.speed * speedMult;
          moveAnimal(a, p.x - a.x, p.z - a.z, speed, dt);
          if (d < 3.8 && pose.invulnerable && !W.evadeDone.has(a)) {
            W.evadeDone.add(a);
            AV.Gameplay.getState().stats.evades++;
            AV.Gameplay.addXp(12, 'Esquivaste al ' + a.name);
            a.state = 'stunned'; a.timer = 2.4;
            setTimeout(() => W.evadeDone.delete(a), 1200);
          } else if (d < 2.1 && a.cooldown <= 0) {
            AV.Gameplay.takeDamage(Math.round(a.damage * dmgMult), a.name + (night ? ' nocturno' : ''));
            a.cooldown = 2.6;
            a.state = 'flee'; a.timer = 2.2;
          }
        } else {
          a.state = 'wander';
          if (a.timer <= 0) { a.yaw += (Math.sin(t + a.phase) > 0 ? 1 : -1) * 1.8; a.timer = 2 + Math.abs(Math.sin(t * 0.7 + a.phase)) * 3; }
          speed = 1.7;
          moveAnimal(a, Math.sin(a.yaw), Math.cos(a.yaw), speed, dt);
        }
        if (d < 8 && a.state === 'chase' && a.cooldown <= 0) growl();
      } else {
        if (d < a.detect) {
          a.state = 'flee';
          speed = a.speed;
          moveAnimal(a, a.x - p.x, a.z - p.z, speed, dt);
          if (a.timer <= 0) a.timer = 2.5;
        } else {
          a.state = 'wander';
          if (a.timer <= 0) { a.yaw += (Math.cos(t * 0.9 + a.phase) > 0 ? 1 : -1) * 1.5; a.timer = 2.5 + Math.abs(Math.cos(t + a.phase)) * 3.5; }
          speed = 1.6;
          moveAnimal(a, Math.sin(a.yaw), Math.cos(a.yaw), speed, dt);
        }
      }

      a.mesh.position.set(a.x, a.y, a.z);
      a.mesh.rotation.y = a.yaw;
      if (a.legs.length) {
        const swing = speed > 0.3 ? Math.sin(t * (speed > 4 ? 12 : 6) + a.phase) * (speed > 4 ? 0.7 : 0.35) : 0;
        a.legs[0].rotation.x = swing;
        a.legs[3].rotation.x = swing;
        a.legs[1].rotation.x = -swing;
        a.legs[2].rotation.x = -swing;
      }
    }
  }

  function onPlayerAttack(player) {
    if (!W.ready) return 0;
    let hits = 0;
    for (const a of W.animals) {
      if (!a.dangerous) continue;
      const d = Math.hypot(player.x - a.x, player.z - a.z);
      if (d > 3.6) continue;            // fuera de radio de ataque
      const ang = Math.atan2(a.x - player.x, a.z - player.z);
      if (Math.abs(AV.angleDelta(player.facing, ang)) > 1.3) continue; // fuera de ángulo
      // --- CAMBIO: el animal huye y NO inflige daño ---
      a.state = 'flee'; a.timer = 4;     // marcha directa alejándose
      a.cooldown = 3.0;                  // espera antes de volver a atacar
      hits++;
    }
    if (hits) {
      AV.Gameplay.getState().stats.animalsRepelled += hits;
      AV.Gameplay.addXp(15 * hits, 'Animal repelido');
      hiss();
    }
    return hits;
  }

  AV.Wildlife = {
    init(cfg) {
      W.world = cfg.world;
      W.audio = cfg.audio;
      W.ctx = cfg;
      if (W.group) cfg.scene.remove(W.group);
      W.group = new THREE.Group();
      W.group.name = 'fauna_interactiva';
      cfg.scene.add(W.group);
      W.animals = [];
      W.obstacles = [];
      for (const kind in SPECIES) {
        for (let i = 0; i < SPECIES[kind].count; i++) placeAnimal(kind);
      }
      buildObstacles();
      W.ready = true;
    },
    update, onPlayerAttack,
    setThreatLevel(v) { W.threat = clamp(v || 1, 1, 1.8); },
    getStats() {
      const byState = {};
      for (const a of W.animals) byState[a.state] = (byState[a.state] || 0) + 1;
      return { animals: W.animals.length, dangerous: W.animals.filter((a) => a.dangerous).length, obstacles: W.obstacles.length, byState };
    },
    getAnimals() { return W.animals; }
  };
})();
