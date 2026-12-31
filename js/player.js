/* ============================================================
   ABECEDARIO SALVAJE · Personajes 3D
   Explorador (modelo articulado con animación procedural) y Búho.
   ============================================================ */
(function () {
  'use strict';
  const AV = (window.AV = window.AV || {});

  function material(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color: color, roughness: 0.86, metalness: 0.0
    }, opts || {}));
  }

  function part(geo, mat, x, y, z, parent) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }

  /**
   * Crea el explorador. El modelo mira hacia +Z.
   */
  AV.createExplorer = function () {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const mSkin = material(0xd8a27a, { roughness: 0.78 });
    const mVest = material(0x4d6047, { roughness: 0.95 });
    const mShirt = material(0xc68b4f, { roughness: 0.92 });
    const mPants = material(0x3d4a36, { roughness: 0.96 });
    const mBoot = material(0x3b2a1d, { roughness: 0.9 });
    const mLeather = material(0x6d4b2e, { roughness: 0.88 });
    const mLeatherLight = material(0x8a623c, { roughness: 0.88 });
    const mScarf = material(0xc24a2f, { roughness: 0.95 });
    const mRoll = material(0xb4482f, { roughness: 0.95 });
    const mHat = material(0x6a4c32, { roughness: 0.95 });
    const mBand = material(0x3f2b1b, { roughness: 0.9 });
    const mDark = material(0x1e1a16, { roughness: 0.55 });
    const mBrass = material(0xd8a84a, { roughness: 0.35, metalness: 0.75 });

    // Piernas (pivotes en la cadera)
    const legL = new THREE.Group();
    const legR = new THREE.Group();
    legL.position.set(-0.135, 0.9, 0);
    legR.position.set(0.135, 0.9, 0);
    rig.add(legL, legR);

    const legGeo = new THREE.CapsuleGeometry(0.108, 0.5, 4, 8);
    const bootGeo = new THREE.BoxGeometry(0.21, 0.22, 0.34);
    const soleGeo = new THREE.BoxGeometry(0.22, 0.05, 0.36);
    [legL, legR].forEach((leg) => {
      part(legGeo, mPants, 0, -0.34, 0, leg);
      const boot = part(bootGeo, mBoot, 0, -0.775, 0.055, leg);
      boot.geometry.computeBoundingBox();
      part(soleGeo, mDark, 0, -0.885, 0.06, leg);
      // Pequeño bolsillo lateral del pantalón
      part(new THREE.BoxGeometry(0.05, 0.16, 0.13), mPants, leg === legL ? -0.105 : 0.105, -0.35, 0.01, leg);
    });

    // Cadera / cinturón
    part(new THREE.CylinderGeometry(0.235, 0.24, 0.15, 14), mPants, 0, 0.98, 0, rig);
    const belt = part(new THREE.CylinderGeometry(0.245, 0.245, 0.075, 14), mLeather, 0, 1.065, 0, rig);
    belt.scale.z = 0.82;
    part(new THREE.BoxGeometry(0.075, 0.085, 0.035), mBrass, 0, 1.065, 0.205, rig);

    // Torso (chaleco)
    const torso = part(new THREE.CapsuleGeometry(0.225, 0.4, 4, 12), mVest, 0, 1.29, 0, rig);
    torso.scale.z = 0.8;
    // Cuello y pañoleta
    part(new THREE.CylinderGeometry(0.085, 0.095, 0.11, 10), mSkin, 0, 1.575, 0, rig);
    const scarf = part(new THREE.TorusGeometry(0.145, 0.052, 8, 18), mScarf, 0, 1.58, 0.01, rig);
    scarf.rotation.x = Math.PI / 2;
    // Punta de la pañoleta cayendo por el pecho
    const scarfTail = part(new THREE.ConeGeometry(0.075, 0.3, 6), mScarf, 0.06, 1.44, 0.19, rig);
    scarfTail.rotation.x = 0.22;
    scarfTail.rotation.z = -0.12;

    // Brazos (pivotes en los hombros)
    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(-0.29, 1.49, 0);
    armR.position.set(0.29, 1.49, 0);
    armL.rotation.z = -0.12;
    armR.rotation.z = 0.12;
    rig.add(armL, armR);

    const armGeo = new THREE.CapsuleGeometry(0.082, 0.46, 4, 8);
    const shoulderGeo = new THREE.SphereGeometry(0.115, 10, 8);
    const handGeo = new THREE.SphereGeometry(0.085, 10, 8);
    [armL, armR].forEach((arm) => {
      part(shoulderGeo, mShirt, 0, 0.0, 0, arm).scale.set(1.05, 0.95, 1);
      part(armGeo, mShirt, 0, -0.28, 0, arm);
      part(new THREE.CylinderGeometry(0.092, 0.088, 0.085, 10), mLeather, 0, -0.55, 0, arm);
      part(handGeo, mSkin, 0, -0.665, 0, arm);
    });

    // Machete del explorador (se desenvaina al atacar)
    const weapon = new THREE.Group();
    weapon.position.set(0, -0.67, 0.06);
    weapon.visible = false;
    armR.add(weapon);
    const mHandle = material(0x4a2e1a, { roughness: 0.9 });
    const mBlade = material(0xc8ccd0, { roughness: 0.28, metalness: 0.82 });
    part(new THREE.CylinderGeometry(0.032, 0.038, 0.2, 8), mHandle, 0, -0.05, 0, weapon);
    const blade = part(new THREE.BoxGeometry(0.055, 0.58, 0.018), mBlade, 0, -0.42, 0.02, weapon);
    blade.rotation.z = 0.04;
    const tip = part(new THREE.ConeGeometry(0.032, 0.12, 4), mBlade, 0, -0.76, 0.02, weapon);
    tip.rotation.z = Math.PI;
    part(new THREE.BoxGeometry(0.1, 0.028, 0.04), mBlade, 0, -0.16, 0.01, weapon);

    // Cabeza
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.73, 0);
    rig.add(headGroup);
    const head = part(new THREE.SphereGeometry(0.168, 18, 14), mSkin, 0, 0.01, 0, headGroup);
    head.scale.set(1, 1.05, 0.96);
    // Orejas
    const earGeo = new THREE.SphereGeometry(0.04, 8, 6);
    part(earGeo, mSkin, -0.163, 0.005, 0.0, headGroup);
    part(earGeo, mSkin, 0.163, 0.005, 0.0, headGroup);
    // Ojos y cejas
    const eyeGeo = new THREE.SphereGeometry(0.023, 8, 6);
    part(eyeGeo, mDark, -0.06, 0.035, 0.15, headGroup);
    part(eyeGeo, mDark, 0.06, 0.035, 0.15, headGroup);
    const browGeo = new THREE.BoxGeometry(0.065, 0.015, 0.016);
    part(browGeo, mBand, -0.06, 0.078, 0.153, headGroup).rotation.z = -0.1;
    part(browGeo, mBand, 0.06, 0.078, 0.153, headGroup).rotation.z = 0.1;
    // Nariz
    const nose = part(new THREE.SphereGeometry(0.033, 8, 6), mSkin, 0, -0.002, 0.168, headGroup);
    nose.scale.set(0.85, 1, 1.2);
    // Sonrisa
    const smile = part(new THREE.TorusGeometry(0.042, 0.008, 6, 10, Math.PI * 0.8), mDark, 0, -0.065, 0.148, headGroup);
    smile.rotation.z = Math.PI + 0.35;
    // Pelo asomando
    const hair = part(new THREE.SphereGeometry(0.168, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), mBand, 0, 0.028, -0.012, headGroup);
    hair.scale.set(1.02, 1.03, 1.0);

    // Sombrero explorador
    const brim = part(new THREE.CylinderGeometry(0.31, 0.355, 0.038, 20), mHat, 0, 0.135, 0.02, headGroup);
    brim.rotation.x = -0.055;
    const crown = part(new THREE.CylinderGeometry(0.185, 0.218, 0.18, 16), mHat, 0, 0.235, 0.0, headGroup);
    crown.scale.z = 0.94;
    const band = part(new THREE.CylinderGeometry(0.207, 0.222, 0.045, 16), mBand, 0, 0.168, 0.0, headGroup);
    band.scale.z = 0.94;
    const top = part(new THREE.CylinderGeometry(0.15, 0.185, 0.025, 16), mHat, 0, 0.33, 0.0, headGroup);
    top.scale.z = 0.94;
    // Pequeña pluma en la banda
    const feather = part(new THREE.ConeGeometry(0.035, 0.22, 5), mScarf, 0.2, 0.27, 0.03, headGroup);
    feather.rotation.z = -0.6;
    feather.rotation.x = 0.15;

    // Mochila
    const pack = new THREE.Group();
    pack.position.set(0, 1.3, -0.22);
    rig.add(pack);
    const packBody = part(new THREE.BoxGeometry(0.37, 0.44, 0.22), mLeather, 0, 0, 0, pack);
    packBody.geometry.computeBoundingBox();
    // Redondear visualmente con un par de piezas
    part(new THREE.CapsuleGeometry(0.11, 0.2, 3, 8), mLeather, 0, 0.18, 0.0, pack).rotation.z = Math.PI / 2;
    const flap = part(new THREE.BoxGeometry(0.385, 0.15, 0.245), mLeatherLight, 0, 0.155, 0.0, pack);
    flap.rotation.x = 0.06;
    part(new THREE.BoxGeometry(0.06, 0.09, 0.04), mBrass, 0, 0.06, -0.125, pack);
    // Petate enrollado arriba
    const bedroll = part(new THREE.CylinderGeometry(0.095, 0.095, 0.46, 12), mRoll, 0, 0.305, 0.0, pack);
    bedroll.rotation.z = Math.PI / 2;
    const rollEnd = new THREE.CylinderGeometry(0.1, 0.1, 0.035, 12);
    part(rollEnd, mLeatherLight, -0.235, 0.305, 0, pack).rotation.z = Math.PI / 2;
    part(rollEnd, mLeatherLight, 0.235, 0.305, 0, pack).rotation.z = Math.PI / 2;
    // Correas delante
    const strapGeo = new THREE.BoxGeometry(0.045, 0.42, 0.03);
    const strapL = part(strapGeo, mLeather, -0.17, 0.04, 0.19, rig);
    strapL.rotation.z = -0.08;
    strapL.rotation.x = -0.06;
    const strapR = part(strapGeo, mLeather, 0.17, 0.04, 0.19, rig);
    strapR.rotation.z = 0.08;
    strapR.rotation.x = -0.06;
    // Cantimplora
    const canteen = part(new THREE.CylinderGeometry(0.07, 0.07, 0.055, 12), mBrass, 0.235, 1.0, 0.03, rig);
    canteen.rotation.z = Math.PI / 2;
    part(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 12), mLeather, 0.235, 1.0, 0.03, rig).rotation.z = Math.PI / 2;

    group.scale.setScalar(0.94);

    const explorer = {
      group, rig, legL, legR, armL, armR, headGroup, torso, pack, weapon,
      phase: 0,
      blend: 0,
      lean: 0,
      update(dt, moving, speedRatio, sprinting, t, pose) {
        const targetBlend = moving ? 1 : 0;
        this.blend += (targetBlend - this.blend) * Math.min(1, dt * 10);
        const speed = sprinting ? 11.2 : 8.2;
        if (moving) this.phase += dt * speed * (0.72 + 0.28 * (speedRatio || 1));
        else this.phase += dt * 1.2;

        const amp = (sprinting ? 0.92 : 0.62) * this.blend;
        const s = Math.sin(this.phase);
        const c = Math.cos(this.phase);
        legL.rotation.x = s * amp;
        legR.rotation.x = -s * amp;
        armL.rotation.x = -s * amp * 0.82;
        armR.rotation.x = s * amp * 0.82;
        armL.rotation.z = -0.12 - this.blend * 0.05;
        armR.rotation.z = 0.12 + this.blend * 0.05;

        const bob = Math.abs(c) * 0.035 * this.blend;
        const breathe = Math.sin(t * 2.1) * 0.006 * (1 - this.blend);
        rig.position.y = bob + breathe;
        const targetLean = (moving ? (sprinting ? 0.13 : 0.055) : 0);
        this.lean += (targetLean - this.lean) * Math.min(1, dt * 7);
        rig.rotation.x = this.lean;
        rig.rotation.z = Math.sin(this.phase) * 0.018 * this.blend;
        // Cabeza atenta: mira ligeramente a los lados cuando está quieto
        if (!moving) {
          headGroup.rotation.y = Math.sin(t * 0.55) * 0.22 + Math.sin(t * 0.21 + 1.4) * 0.12;
          headGroup.rotation.x = Math.sin(t * 0.8) * 0.025;
        } else {
          headGroup.rotation.y += (0 - headGroup.rotation.y) * Math.min(1, dt * 5);
          headGroup.rotation.x += ((sprinting ? -0.05 : 0) - headGroup.rotation.x) * Math.min(1, dt * 5);
        }
        pack.rotation.z = Math.sin(this.phase) * 0.025 * this.blend;
        pack.position.y = 1.3 + Math.abs(c) * 0.012 * this.blend;

        // Posturas de acciones (FASE de jugabilidad ampliada)
        if (pose && (pose.crouching || pose.dodging || pose.attacking || pose.hurt || pose.dead)) {
          if (pose.crouching) {
            rig.position.y = -0.34 + bob * 0.35;
            rig.rotation.x = 0.42;
            legL.rotation.x = 0.85;
            legR.rotation.x = 0.85;
            armL.rotation.x = -0.45;
            armR.rotation.x = -0.45;
          }
          if (pose.dodging) {
            const u = 1 - (pose.dodgeProgress == null ? 0.5 : pose.dodgeProgress);
            rig.rotation.z = Math.sin(u * Math.PI * 2) * 0.85;
            rig.position.y -= 0.14;
          }
          if (pose.attacking) {
            const swing = 1 - (pose.attackProgress == null ? 0.5 : pose.attackProgress);
            weapon.visible = true;
            armR.rotation.x = -1.6 + swing * 1.5;
            armR.rotation.z = 0.35 - swing * 0.7;
            rig.rotation.y = 0.22 - swing * 0.4;
          } else {
            rig.rotation.y = 0;
            weapon.visible = false;
          }
          if (pose.hurt) rig.rotation.x = -0.28;
          if (pose.dead) {
            rig.position.y = -0.72;
            rig.rotation.x = -1.45;
            rig.rotation.z = 0.2;
          }
        }
      }
    };
    return explorer;
  };

  /**
   * Búho sabio del campamento (modelo estilizado pero naturalista).
   */
  AV.createOwl = function () {
    const group = new THREE.Group();
    const mBody = material(0x866745, { roughness: 0.96 });
    const mWing = material(0x5c4530, { roughness: 0.96 });
    const mChest = material(0xd6bd96, { roughness: 0.96 });
    const mFace = material(0xe2cba8, { roughness: 0.9 });
    const mEye = material(0xffc83d, { roughness: 0.3, emissive: 0x7a5200, emissiveIntensity: 0.6 });
    const mPupil = material(0x13110e, { roughness: 0.3 });
    const mBeak = material(0xd99a36, { roughness: 0.6 });
    const mFeet = material(0x9a7a45, { roughness: 0.9 });

    const body = part(new THREE.SphereGeometry(0.3, 16, 12), mBody, 0, 0.42, 0, group);
    body.scale.set(0.9, 1.15, 0.85);
    const chest = part(new THREE.SphereGeometry(0.24, 14, 10), mChest, 0, 0.37, 0.12, group);
    chest.scale.set(0.8, 1.05, 0.72);
    // Alas plegadas
    const wingGeo = new THREE.SphereGeometry(0.22, 12, 8);
    const wingL = part(wingGeo, mWing, -0.255, 0.43, -0.02, group);
    wingL.scale.set(0.38, 1.15, 0.75);
    const wingR = part(wingGeo, mWing, 0.255, 0.43, -0.02, group);
    wingR.scale.set(0.38, 1.15, 0.75);
    // Cola
    const tail = part(new THREE.ConeGeometry(0.14, 0.32, 8), mWing, 0, 0.18, -0.16, group);
    tail.rotation.x = 0.65;
    // Patas
    part(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 6), mFeet, -0.1, 0.07, 0.04, group);
    part(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 6), mFeet, 0.1, 0.07, 0.04, group);
    part(new THREE.BoxGeometry(0.12, 0.035, 0.2), mFeet, -0.1, 0.02, 0.09, group);
    part(new THREE.BoxGeometry(0.12, 0.035, 0.2), mFeet, 0.1, 0.02, 0.09, group);

    // Cabeza
    const head = new THREE.Group();
    head.position.set(0, 0.82, 0.02);
    group.add(head);
    const skull = part(new THREE.SphereGeometry(0.265, 18, 14), mBody, 0, 0, 0, head);
    skull.scale.set(1.06, 0.95, 0.95);
    // Disco facial
    const discGeo = new THREE.SphereGeometry(0.155, 14, 10);
    const discL = part(discGeo, mFace, -0.09, 0.015, 0.185, head);
    discL.scale.set(1, 1.08, 0.35);
    const discR = part(discGeo, mFace, 0.09, 0.015, 0.185, head);
    discR.scale.set(1, 1.08, 0.35);
    // Ojos
    const eyeGeo = new THREE.SphereGeometry(0.066, 12, 10);
    const eyeL = part(eyeGeo, mEye, -0.092, 0.035, 0.22, head);
    const eyeR = part(eyeGeo, mEye, 0.092, 0.035, 0.22, head);
    const pupilGeo = new THREE.SphereGeometry(0.033, 10, 8);
    const pupilL = part(pupilGeo, mPupil, -0.092, 0.035, 0.272, head);
    const pupilR = part(pupilGeo, mPupil, 0.092, 0.035, 0.272, head);
    const glintGeo = new THREE.SphereGeometry(0.01, 6, 5);
    part(glintGeo, mFace, -0.108, 0.052, 0.298, head);
    part(glintGeo, mFace, 0.076, 0.052, 0.298, head);
    // Ceño de sabiduría
    const browGeo = new THREE.BoxGeometry(0.12, 0.028, 0.03);
    const browL = part(browGeo, mWing, -0.1, 0.125, 0.225, head);
    browL.rotation.z = -0.35;
    browL.rotation.y = 0.25;
    const browR = part(browGeo, mWing, 0.1, 0.125, 0.225, head);
    browR.rotation.z = 0.35;
    browR.rotation.y = -0.25;
    // Pico
    const beak = part(new THREE.ConeGeometry(0.045, 0.13, 8), mBeak, 0, -0.04, 0.29, head);
    beak.rotation.x = Math.PI / 2 + 0.35;
    // Penachos (orejas plumosas)
    const tuftGeo = new THREE.ConeGeometry(0.055, 0.2, 7);
    const tuftL = part(tuftGeo, mWing, -0.17, 0.23, 0.0, head);
    tuftL.rotation.z = 0.42;
    const tuftR = part(tuftGeo, mWing, 0.17, 0.23, 0.0, head);
    tuftR.rotation.z = -0.42;

    return {
      group, head, wingL, wingR, eyeL, eyeR, pupilL, pupilR,
      update(t) {
        head.rotation.y = Math.sin(t * 0.7) * 0.28 + Math.sin(t * 0.23) * 0.12;
        head.rotation.x = Math.sin(t * 1.1) * 0.04;
        head.position.y = 0.82 + Math.sin(t * 1.8) * 0.008;
        // Parpadeo ocasional
        const blink = (Math.sin(t * 0.9) > 0.985) ? 0.12 : 1;
        eyeL.scale.y = blink;
        eyeR.scale.y = blink;
        pupilL.scale.y = blink;
        pupilR.scale.y = blink;
        wingL.rotation.z = 0.02 + Math.sin(t * 1.3) * 0.015;
        wingR.rotation.z = -0.02 - Math.sin(t * 1.3) * 0.015;
      }
    };
  };
})();