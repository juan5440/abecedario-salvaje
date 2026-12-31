/* ============================================================
   ABECEDARIO SALVAJE · Mundo 3D
   Valle abierto generado por código: relieve, río, puentes,
   bosque, campamento, santuarios de letras y efectos.
   ============================================================ */
(function () {
  'use strict';
  const AV = window.AV;
  const TAU = Math.PI * 2;
  const LET = AV.LETTERS;
  const WF = AV.WORLD;
  const CAMP = AV.CAMP;

  // ------------------------------------------------------------------
  // Ruido y relieve
  // ------------------------------------------------------------------
  function hash2(ix, iz, seed) {
    let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, z, seed) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
    const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
    return AV.lerp(AV.lerp(a, b, ux), AV.lerp(c, d, ux), uz);
  }
  function fbm(x, z, oct, seed) {
    let amp = 0.5, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < oct; i++) {
      sum += amp * vnoise(x * freq, z * freq, (seed || 3) + i * 17);
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return sum / norm;
  }

  function riverX(z) {
    return 82 * Math.sin(z * 0.0045) + 33 * Math.sin(z * 0.012 + 0.7);
  }
  function riverHalf(z) {
    return 11 + 1.5 * Math.sin(z * 0.025 + 0.8);
  }

  const BRIDGES = AV.BRIDGE_Z.map((z, i) => ({
    id: i,
    z: z,
    rx: riverX(z),
    half: AV.BRIDGE_HALF,
    hw: riverHalf(z),
    name: ['Puente del Sur', 'Puente Esmeralda', 'Puente del Norte'][i]
  }));

  function rawBase(x, z) {
    const edgeM = Math.max(Math.abs(x), Math.abs(z));
    const e = Math.max(0, (edgeM - 670) / 230);
    const rx = riverX(z);
    const d = Math.abs(x - rx);
    const hw = riverHalf(z);

    let h = 3.0 + fbm(x * 0.0031 + 7.3, z * 0.0031 - 2.1, 4, 5) * 6.8
              + fbm(x * 0.0115 - 4.2, z * 0.0115 + 8.8, 2, 29) * 1.15;
    h += AV.smoothstep(40, 360, d) * 2.4;

    if (e > 0) {
      const rough = fbm(x * 0.008 + 31, z * 0.008 - 17, 3, 41);
      h += e * e * 34 + e * 7 * (rough - 0.25) + e * e * e * 13;
    }

    const t = AV.smoothstep(hw, hw + 14, d);
    h = AV.lerp(-1.15, h, t);

    for (let i = 0; i < BRIDGES.length; i++) {
      const b = BRIDGES[i];
      const dz = Math.abs(z - b.z);
      const dxb = Math.abs(x - b.rx);
      if (dz < 11 && dxb > b.hw + 2 && dxb < 62) {
        const corridor = (1 - AV.smoothstep(5, 11, dz))
          * (1 - AV.smoothstep(44, 60, dxb))
          * AV.smoothstep(b.hw + 4, b.hw + 11, dxb);
        if (corridor > 0) h = AV.lerp(h, 3.2, corridor);
      }
    }
    return h;
  }

  const siteY = LET.map((l) => rawBase(l.x, l.z));
  const campY = rawBase(CAMP.x, CAMP.z);

  function terrainHeight(x, z) {
    let h = rawBase(x, z);
    const dcx = x - CAMP.x, dcz = z - CAMP.z;
    const dc = Math.hypot(dcx, dcz);
    if (dc < WF.campBlendR) {
      const k = 1 - AV.smoothstep(WF.campFlatR, WF.campBlendR, dc);
      h = AV.lerp(h, campY, k);
    }
    for (let i = 0; i < LET.length; i++) {
      const dx = x - LET[i].x;
      if (dx > WF.shrineBlendR || dx < -WF.shrineBlendR) continue;
      const dz = z - LET[i].z;
      if (dz > WF.shrineBlendR || dz < -WF.shrineBlendR) continue;
      const ds = Math.hypot(dx, dz);
      if (ds < WF.shrineBlendR) {
        const k = 1 - AV.smoothstep(WF.shrineFlatR, WF.shrineBlendR, ds);
        h = AV.lerp(h, siteY[i], k);
      }
    }
    return h;
  }

  function bridgeAt(x, z) {
    for (let i = 0; i < BRIDGES.length; i++) {
      const b = BRIDGES[i];
      if (Math.abs(z - b.z) <= 3 && Math.abs(x - b.rx) <= b.half) return b;
    }
    return null;
  }
  function bridgeSurface(b, x) {
    const u = AV.clamp((x - b.rx) / b.half, -1, 1);
    return 3.2 + 0.2 * (1 - u * u);
  }
  function platformAdd(x, z) {
    let add = 0;
    for (let i = 0; i < LET.length; i++) {
      const dx = x - LET[i].x;
      if (dx > 5.8 || dx < -5.8) continue;
      const dz = z - LET[i].z;
      if (dz > 5.8 || dz < -5.8) continue;
      const ds = Math.hypot(dx, dz);
      if (ds < 4.6) return 0.52;
      if (ds < 5.65) add = 0.16;
    }
    return add;
  }
  function walkHeight(x, z) {
    const b = bridgeAt(x, z);
    if (b) return bridgeSurface(b, x);
    return terrainHeight(x, z) + platformAdd(x, z);
  }

  // ------------------------------------------------------------------
  // Utilidades de escena
  // ------------------------------------------------------------------
  function std(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color: color, roughness: 0.9, metalness: 0.0
    }, opts || {}));
  }
  function canvasPair(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { canvas: c, ctx: c.getContext('2d') };
  }
  function addBox(parent, w, h, d, mat, x, y, z, cast, receive) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = cast !== false;
    m.receiveShadow = receive !== false;
    parent.add(m);
    return m;
  }
  function addCyl(parent, rt, rb, h, seg, mat, x, y, z, cast) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = cast !== false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function ropeBetween(parent, a, b, mat, radius) {
    const from = new THREE.Vector3(a[0], a[1], a[2]);
    const to = new THREE.Vector3(b[0], b[1], b[2]);
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius || 0.018, radius || 0.018, len, 5), mat);
    m.position.copy(from).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ------------------------------------------------------------------
  // Texturas procedurales
  // ------------------------------------------------------------------
  function makeGroundDetail() {
    const { canvas, ctx } = canvasPair(256, 256);
    ctx.fillStyle = '#ece9df';
    ctx.fillRect(0, 0, 256, 256);
    let seed = 1234567;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * 256, y = rnd() * 256;
      const dark = rnd() < 0.6;
      ctx.fillStyle = dark
        ? 'rgba(52,64,40,' + (0.035 + rnd() * 0.11).toFixed(3) + ')'
        : 'rgba(255,255,240,' + (0.04 + rnd() * 0.1).toFixed(3) + ')';
      const r = 0.5 + rnd() * 2.2;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.5 + rnd()), rnd() * 3, 0, TAU);
      ctx.fill();
      if (i % 9 === 0) {
        ctx.strokeStyle = 'rgba(48,72,38,0.13)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 8, y - 3 - rnd() * 6);
        ctx.stroke();
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(56, 56);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeGlowTexture() {
    const { canvas, ctx } = canvasPair(128, 128);
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,244,205,1)');
    g.addColorStop(0.22, 'rgba(255,214,120,0.85)');
    g.addColorStop(0.52, 'rgba(255,175,60,0.32)');
    g.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeSparkTexture() {
    const { canvas, ctx } = canvasPair(64, 64);
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(0.28, 'rgba(255,224,140,0.95)');
    g.addColorStop(0.62, 'rgba(255,170,50,0.35)');
    g.addColorStop(1, 'rgba(255,140,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeFlameTexture() {
    const { canvas, ctx } = canvasPair(128, 128);
    const g = ctx.createRadialGradient(64, 78, 2, 64, 68, 60);
    g.addColorStop(0, 'rgba(255,250,220,0.98)');
    g.addColorStop(0.25, 'rgba(255,205,90,0.9)');
    g.addColorStop(0.55, 'rgba(255,120,30,0.55)');
    g.addColorStop(1, 'rgba(255,70,10,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(64, 8);
    ctx.bezierCurveTo(98, 52, 108, 92, 64, 120);
    ctx.bezierCurveTo(22, 94, 32, 56, 64, 8);
    ctx.fill();
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeCloudTexture() {
    const { canvas, ctx } = canvasPair(512, 256);
    const rnd = AV.mulberry32(81723);
    ctx.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 26; i++) {
      const px = 110 + rnd() * 292;
      const py = 122 + (rnd() - 0.5) * 58;
      const pr = 38 + rnd() * 62;
      const g = ctx.createRadialGradient(px, py, 1, px, py, pr);
      g.addColorStop(0, 'rgba(255,250,244,0.55)');
      g.addColorStop(0.45, 'rgba(255,240,225,0.3)');
      g.addColorStop(1, 'rgba(255,235,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.45, pr * 0.72, 0, 0, TAU);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeLetterTexture(ch) {
    const { canvas, ctx } = canvasPair(320, 320);
    ctx.clearRect(0, 0, 320, 320);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Halo circular suave
    const halo = ctx.createRadialGradient(160, 160, 20, 160, 160, 150);
    halo.addColorStop(0, 'rgba(255,210,110,0.34)');
    halo.addColorStop(0.55, 'rgba(255,180,70,0.13)');
    halo.addColorStop(1, 'rgba(255,160,40,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 320, 320);
    // Letra con resplandor
    ctx.font = '900 218px Cinzel, "Times New Roman", Georgia, serif';
    ctx.shadowColor = 'rgba(255,164,36,0.95)';
    ctx.shadowBlur = 34;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(84,38,4,0.72)';
    ctx.lineWidth = 10;
    ctx.strokeText(ch, 160, 176);
    const grad = ctx.createLinearGradient(0, 70, 0, 260);
    grad.addColorStop(0, '#fff8d8');
    grad.addColorStop(0.42, '#ffd96a');
    grad.addColorStop(0.8, '#f0a52b');
    grad.addColorStop(1, '#c87812');
    ctx.fillStyle = grad;
    ctx.fillText(ch, 160, 176);
    // Brillo superior
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,235,0.65)';
    ctx.lineWidth = 2.2;
    ctx.strokeText(ch, 160, 176);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  function makeRuneTexture() {
    const { canvas, ctx } = canvasPair(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 168px Cinzel, Georgia, serif';
    ctx.shadowColor = 'rgba(120,222,198,0.9)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = 'rgba(140,224,203,0.88)';
    ctx.fillText('?', 128, 138);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(160,238,218,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 128, 104, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 128, 110, 0.35, 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 128, 110, 0.35 + Math.PI, 1.25 + Math.PI);
    ctx.stroke();
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function makeSignTexture() {
    const { canvas, ctx } = canvasPair(768, 256);
    // Madera
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#805a35');
    g.addColorStop(0.5, '#6d4a29');
    g.addColorStop(1, '#5a3c20');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 768, 256);
    const rnd = AV.mulberry32(4411);
    for (let i = 0; i < 70; i++) {
      const y = rnd() * 256;
      ctx.strokeStyle = 'rgba(40,22,8,' + (0.05 + rnd() * 0.1).toFixed(3) + ')';
      ctx.lineWidth = 1 + rnd() * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(220, y + (rnd() - 0.5) * 14, 520, y + (rnd() - 0.5) * 14, 768, y + (rnd() - 0.5) * 8);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(35,20,8,0.85)';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 754, 242);
    ctx.strokeStyle = 'rgba(255,225,170,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, 724, 212);
    // Texto
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f7e6c4';
    ctx.shadowColor = 'rgba(20,10,2,0.8)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    ctx.font = '700 62px Cinzel, Georgia, serif';
    ctx.fillText('VALLE DE LAS LETRAS', 384, 102);
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = '#e7c482';
    ctx.font = '700 27px "Nunito Sans", "Trebuchet MS", sans-serif';
    ctx.fillText('RESERVA NATURAL  ·  CAMPAMENTO BASE', 384, 172);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  function resolveQuality(mode) {
    let q = mode || 'auto';
    if (q === 'auto') {
      const cores = navigator.hardwareConcurrency || 4;
      const mem = navigator.deviceMemory || 4;
      q = (cores <= 4 || mem <= 4) ? 'medium' : 'high';
    }
    if (q === 'high') return { id: 'high', pixelRatio: Math.min(window.devicePixelRatio || 1, 2), shadow: 2048, segs: 250, grass: 5200, trees: 2200, flowers: 360 };
    if (q === 'low') return { id: 'low', pixelRatio: Math.min(window.devicePixelRatio || 1, 1.2), shadow: 1024, segs: 180, grass: 2900, trees: 1400, flowers: 230 };
    return { id: 'medium', pixelRatio: Math.min(window.devicePixelRatio || 1, 1.55), shadow: 1536, segs: 220, grass: 4000, trees: 1800, flowers: 300 };
  }

  // ------------------------------------------------------------------
  // Construcción del mundo
  // ------------------------------------------------------------------
  AV.buildWorld = async function (renderer, qualityMode, onProgress) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xd9c3a3);
    scene.fog = new THREE.FogExp2(0xe4cba6, 0.00155);
    const q = resolveQuality(qualityMode);

    const world = {
      scene: scene,
      quality: q,
      bridges: BRIDGES,
      siteY: siteY,
      campY: campY,
      riverX: riverX,
      riverHalf: riverHalf,
      terrainHeight: terrainHeight,
      rawBase: rawBase,
      walkHeight: walkHeight,
      bridgeAt: bridgeAt,
      active: -2,
      stations: null
    };

    // Rejilla de colisiones (celdas de 6 m)
    const grid = new Map();
    function addCollider(x, z, r, kind) {
      const cx = Math.floor(x / 6), cz = Math.floor(z / 6);
      const key = cx + '|' + cz;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push({ x: x, z: z, r: r, kind: kind || '' });
    }
    function collidesAt(x, z) {
      const cx = Math.floor(x / 6), cz = Math.floor(z / 6);
      for (let ix = cx - 1; ix <= cx + 1; ix++) {
        for (let iz = cz - 1; iz <= cz + 1; iz++) {
          const arr = grid.get(ix + '|' + iz);
          if (!arr) continue;
          for (let k = 0; k < arr.length; k++) {
            const c = arr[k];
            const rr = c.r + 0.42;
            const dx = x - c.x, dz = z - c.z;
            if (dx * dx + dz * dz < rr * rr) return true;
          }
        }
      }
      return false;
    }
    function isWaterAt(x, z) {
      if (bridgeAt(x, z)) return false;
      const d = Math.abs(x - riverX(z));
      if (d < riverHalf(z) + 3.1) return true;
      return terrainHeight(x, z) < WF.waterY + 0.24;
    }
    function slopeAt(x, z) {
      const s = 0.8;
      const sx = (terrainHeight(x + s, z) - terrainHeight(x - s, z)) / (2 * s);
      const sz = (terrainHeight(x, z + s) - terrainHeight(x, z - s)) / (2 * s);
      return Math.hypot(sx, sz);
    }
    function canStand(x, z) {
      if (Math.abs(x) > WF.walkLimit || Math.abs(z) > WF.walkLimit) return false;
      if (bridgeAt(x, z)) return true;
      if (isWaterAt(x, z)) return false;
      return slopeAt(x, z) <= 0.55;
    }
    world.addCollider = addCollider;
    world.collidesAt = collidesAt;
    world.isWaterAt = isWaterAt;
    world.slopeAt = slopeAt;
    world.canStand = canStand;

    const sunDir = new THREE.Vector3(-0.58, 0.45, -0.5).normalize();
    world.sunDir = sunDir;

    const tick = () => new Promise((res) => requestAnimationFrame(() => res()));
    const report = async (pct, label) => {
      if (onProgress) onProgress(pct, label);
      await tick();
    };

    // ---------- 1. Terreno ----------
    await report(8, 'Levantando el valle…');
    const detailTex = makeGroundDetail();
    {
      const geo = new THREE.PlaneGeometry(WF.size, WF.size, q.segs, q.segs);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const col = new THREE.Color();
      const tmp = new THREE.Color();
      const C = {
        gDark: new THREE.Color(0x497b3f),
        gMid: new THREE.Color(0x6e9d51),
        gLight: new THREE.Color(0x96b967),
        dry: new THREE.Color(0xb1ac66),
        rock: new THREE.Color(0x948e81),
        rockLight: new THREE.Color(0xb0a99c),
        rockDark: new THREE.Color(0x706c65),
        sand: new THREE.Color(0xc3ae84),
        dirt: new THREE.Color(0x9c8461),
        snow: new THREE.Color(0xf0f2f1)
      };
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const h = terrainHeight(x, z);
        pos.setY(i, h);
        const slope = slopeAt(x, z);
        const rx = riverX(z), dRiver = Math.abs(x - rx), hw = riverHalf(z);
        const n1 = fbm(x * 0.022 + 12, z * 0.022 - 3, 3, 77);
        const n2 = fbm(x * 0.071 - 8, z * 0.071 + 5, 2, 91);

        col.copy(C.gDark).lerp(C.gLight, AV.smoothstep(0.3, 0.72, n1));
        col.lerp(C.gMid, 0.38 * AV.smoothstep(0.38, 0.8, n2));
        col.lerp(C.dry, 0.34 * AV.smoothstep(0.55, 0.9, n2) * AV.smoothstep(0.4, 0.85, n1));

        // Ribera de arena y canto rodado
        const bank = (1 - AV.smoothstep(hw + 2.0, hw + 7.2, dRiver)) * (0.62 + 0.38 * n2);
        col.lerp(C.sand, AV.clamp(bank, 0, 0.9));

        // Roca en pendientes y montañas del borde
        const edgeM = Math.max(Math.abs(x), Math.abs(z));
        let rocki = AV.smoothstep(0.62, 1.05, slope);
        rocki = Math.max(rocki, AV.smoothstep(280, 340, edgeM) * 0.86 * AV.smoothstep(8, 20, h));
        rocki = Math.max(rocki, AV.smoothstep(22, 34, h) * 0.55);
        tmp.copy(n2 > 0.5 ? C.rock : C.rockLight);
        col.lerp(tmp, AV.clamp(rocki, 0, 0.94));
        if (h > 36) col.lerp(C.rockDark, AV.smoothstep(36, 49, h) * 0.42);
        if (h > 43) col.lerp(C.snow, AV.smoothstep(45, 57, h) * (1 - AV.smoothstep(0.95, 1.5, slope)) * 0.86);

        // Claros de tierra en santuarios y campamento
        for (let s = 0; s < LET.length; s++) {
          const sdx = x - LET[s].x;
          if (sdx > 9.2 || sdx < -9.2) continue;
          const sdz = z - LET[s].z;
          if (sdz > 9.2 || sdz < -9.2) continue;
          const ds = Math.hypot(sdx, sdz);
          if (ds < 9.2) col.lerp(C.dirt, (1 - AV.smoothstep(5.2, 9.2, ds)) * 0.74);
        }
        const dc = Math.hypot(x - CAMP.x, z - CAMP.z);
        if (dc < 15.5) col.lerp(C.dirt, (1 - AV.smoothstep(9.5, 15.5, dc)) * 0.52);

        const v = 0.93 + 0.14 * hash2(Math.floor(x * 3.1), Math.floor(z * 2.7), 13);
        col.multiplyScalar(v);
        colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        map: detailTex, vertexColors: true, roughness: 1.0, metalness: 0.0
      });
      const terrain = new THREE.Mesh(geo, mat);
      terrain.receiveShadow = true;
      terrain.castShadow = false;
      terrain.name = 'terreno';
      scene.add(terrain);
      world.terrain = terrain;
    }

    // Cielo, luces y montañas lejanas
    await report(22, 'Pintando el cielo…');
    const glowTex = makeGlowTexture();
    const sparkTex = makeSparkTexture();
    {
      const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uTop: { value: new THREE.Color(0x2c6cb6) },
          uHorizon: { value: new THREE.Color(0xffd09a) },
          uBottom: { value: new THREE.Color(0xb9aa90) },
          uSunDir: { value: sunDir.clone() },
          uSunColor: { value: new THREE.Color(0xffd28f) }
        },
        vertexShader: [
          'varying vec3 vWorld;',
          'void main(){',
          '  vec4 wp = modelMatrix * vec4(position, 1.0);',
          '  vWorld = wp.xyz - cameraPosition;',
          '  gl_Position = projectionMatrix * viewMatrix * wp;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime; uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom; uniform vec3 uSunDir; uniform vec3 uSunColor;',
          'varying vec3 vWorld;',
          'void main(){',
          '  vec3 d = normalize(vWorld);',
          '  float h = clamp(d.y, -1.0, 1.0);',
          '  vec3 col = mix(uHorizon, uTop, pow(smoothstep(0.0, 0.8, max(h, 0.0)), 0.72));',
          '  col = mix(col, uBottom, smoothstep(0.0, -0.35, h));',
          '  vec3 sd = normalize(uSunDir);',
          '  float s = max(dot(d, sd), 0.0);',
          '  float az = max(dot(normalize(vec2(d.x, d.z) + 1e-5), normalize(vec2(sd.x, sd.z))), 0.0);',
          '  float warm = pow(az, 4.0) * pow(1.0 - clamp(h, 0.0, 1.0), 3.5);',
          '  col += vec3(1.0, 0.52, 0.24) * warm * 0.28;',
          '  col += uSunColor * (pow(s, 1400.0) * 9.0 + pow(s, 60.0) * 0.55 + pow(s, 6.0) * 0.14);',
          '  gl_FragColor = vec4(col, 1.0);',
          '  #include <tonemapping_fragment>',
          '  #include <colorspace_fragment>',
          '}'
        ].join('\n')
      });
      const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 40, 24), skyMat);
      sky.frustumCulled = false;
      sky.renderOrder = -10;
      scene.add(sky);
      world.sky = sky;
      world.skyMat = skyMat;

      // Luces
      const hemi = new THREE.HemisphereLight(0xcbdcff, 0x816b48, 1.35);
      world.hemi = hemi;
      scene.add(hemi);
      const sun = new THREE.DirectionalLight(0xffdcae, 3.9);
      sun.castShadow = true;
      sun.shadow.mapSize.set(q.shadow, q.shadow);
      sun.shadow.camera.left = -52;
      sun.shadow.camera.right = 52;
      sun.shadow.camera.top = 52;
      sun.shadow.camera.bottom = -52;
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 240;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.06;
      scene.add(sun);
      scene.add(sun.target);
      world.sun = sun;
      world.hemi = hemi;

      // Nubes (sprites)
      const cloudTex = makeCloudTexture();
      const cloudMat = new THREE.SpriteMaterial({
        map: cloudTex, color: 0xffe9d6, transparent: true, opacity: 0.78,
        depthWrite: false, fog: false, toneMapped: false
      });
      const clouds = [];
      const rngC = AV.mulberry32(9901);
      for (let i = 0; i < 16; i++) {
        const s = new THREE.Sprite(cloudMat);
        const ang = rngC() * TAU;
        const rad = 140 + rngC() * 300;
        s.position.set(Math.cos(ang) * rad, 82 + rngC() * 95, Math.sin(ang) * rad);
        const w = 70 + rngC() * 85;
        s.scale.set(w, w * (0.36 + rngC() * 0.12), 1);
        s.material.rotation = (rngC() - 0.5) * 0.18;
        s.userData.speed = 0.5 + rngC() * 1.1;
        clouds.push(s);
        scene.add(s);
      }
      world.clouds = clouds;

      // Montañas lejanas con niebla
      const rngM = AV.mulberry32(77123);
      const farGroup = new THREE.Group();
      const mCols = [0x6b7c8b, 0x768795, 0x81919d, 0x657584];
      for (let i = 0; i < 26; i++) {
        const ang = (i / 26) * TAU + (rngM() - 0.5) * 0.16;
        const rad = 315 + rngM() * 120;
        const H = 100 + rngM() * 135;
        const R = 58 + rngM() * 58;
        const mat = std(mCols[i % mCols.length], { roughness: 1, flatShading: true });
        const peak = new THREE.Mesh(new THREE.ConeGeometry(R, H, 7, 3), mat);
        peak.position.set(Math.cos(ang) * rad, -10 + H * 0.5, Math.sin(ang) * rad);
        peak.rotation.y = rngM() * TAU;
        peak.scale.z = 0.8 + rngM() * 0.5;
        farGroup.add(peak);
        if (H > 142) {
          const capH = H * 0.27;
          const cap = new THREE.Mesh(
            new THREE.ConeGeometry(R * 0.30, capH, 7, 1),
            std(0xdde3e5, { roughness: 1, flatShading: true })
          );
          cap.position.set(peak.position.x, -10 + H - capH * 0.5 + 0.5, peak.position.z);
          cap.rotation.y = peak.rotation.y;
          cap.scale.z = peak.scale.z;
          farGroup.add(cap);
        }
      }
      farGroup.name = 'montanas-lejanas';
      scene.add(farGroup);
    }

    // ---------- 2. Río ----------
    await report(32, 'Haciendo fluir el río…');
    const waterUniforms = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x1f5662) },
      uShallow: { value: new THREE.Color(0x4a9c94) },
      uSky: { value: new THREE.Color(0xd5e0e3) },
      uSunColor: { value: new THREE.Color(0xffe2ad) },
      uFogColor: { value: new THREE.Color(0xe4cba6) },
      uFogDensity: { value: 0.00155 }
    };
    {
      const rows = 190;
      const positions = new Float32Array(rows * 2 * 3);
      const uvs = new Float32Array(rows * 2 * 2);
      const indices = [];
      for (let i = 0; i < rows; i++) {
        const z = -WF.half - 2 + (i / (rows - 1)) * (WF.size + 4);
        const rx = riverX(z);
        const edge = riverHalf(z) + 5.3;
        const o = i * 6;
        positions[o] = rx - edge; positions[o + 1] = WF.waterY; positions[o + 2] = z;
        positions[o + 3] = rx + edge; positions[o + 4] = WF.waterY; positions[o + 5] = z;
        const uo = i * 4;
        uvs[uo] = 0; uvs[uo + 1] = i / 8; uvs[uo + 2] = 1; uvs[uo + 3] = i / 8;
        if (i < rows - 1) {
          const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: waterUniforms,
        vertexShader: [
          'uniform float uTime;',
          'varying vec3 vWorldPos; varying vec2 vUv; varying float vFogDepth;',
          'void main(){',
          '  vUv = uv;',
          '  vec3 p = position;',
          '  p.y += sin(p.x * 0.42 + uTime * 1.25) * 0.045 + cos(p.z * 0.33 - uTime * 1.05) * 0.04;',
          '  vec4 wp = modelMatrix * vec4(p, 1.0);',
          '  vWorldPos = wp.xyz;',
          '  vec4 mv = viewMatrix * wp;',
          '  vFogDepth = -mv.z;',
          '  gl_Position = projectionMatrix * mv;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uSunColor; uniform vec3 uFogColor; uniform float uFogDensity;',
          'varying vec3 vWorldPos; varying vec2 vUv; varying float vFogDepth;',
          'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float noise(vec2 p){',
          '  vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);',
          '  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y);',
          '}',
          'void main(){',
          '  vec2 uv = vWorldPos.xz;',
          '  float n1 = noise(uv * 0.42 + vec2(uTime * 0.16, uTime * 0.09));',
          '  float n2 = noise(uv * 1.15 - vec2(uTime * 0.24, uTime * 0.19));',
          '  float n3 = noise(uv * 2.6 + vec2(uTime * 0.35, -uTime * 0.22));',
          '  float ripple = smoothstep(0.58, 0.84, n1 * 0.62 + n2 * 0.50);',
          '  vec3 viewDir = normalize(cameraPosition - vWorldPos);',
          '  float fres = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 2.4);',
          '  vec3 col = mix(uDeep, uShallow, smoothstep(0.25, 0.8, n1));',
          '  col = mix(col, uSky, clamp(fres * 0.78 + 0.06, 0.0, 0.82));',
          '  col += uSunColor * ripple * (0.35 + n3 * 0.5);',
          '  float edge = abs(vUv.x * 2.0 - 1.0);',
          '  float foamBand = smoothstep(0.80, 0.985, edge);',
          '  float foam = foamBand * smoothstep(0.42, 0.78, n2 * 0.6 + n3 * 0.5);',
          '  col = mix(col, vec3(0.82, 0.89, 0.88), foam * 0.6);',
          '  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);',
          '  col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));',
          '  gl_FragColor = vec4(col, 0.94);',
          '  #include <tonemapping_fragment>',
          '  #include <colorspace_fragment>',
          '}'
        ].join('\n')
      });
      const water = new THREE.Mesh(geo, mat);
      water.renderOrder = 1;
      water.name = 'rio';
      scene.add(water);
      world.water = water;
    }

    // ---------- 3. Puentes ----------
    await report(42, 'Tendiendo los puentes…');
    {
      const bridgeGroup = new THREE.Group();
      bridgeGroup.name = 'puentes';
      scene.add(bridgeGroup);
      const rng = AV.mulberry32(31415);
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const plankGeo = new THREE.BoxGeometry(0.44, 0.08, 4.2);
      const plankMat = std(0xffffff, { roughness: 0.92 });
      const plankPer = 74;
      const planks = new THREE.InstancedMesh(plankGeo, plankMat, BRIDGES.length * plankPer);
      planks.castShadow = true; planks.receiveShadow = true;
      let pi = 0;
      BRIDGES.forEach((b) => {
        for (let i = 0; i < plankPer; i++) {
          const u = (i + 0.5) / plankPer;
          const dx = -b.half + u * 2 * b.half;
          const surf = bridgeSurface(b, b.rx + dx);
          dummy.position.set(b.rx + dx, surf - 0.042, b.z);
          dummy.rotation.set(0, (rng() - 0.5) * 0.025, (rng() - 0.5) * 0.012);
          dummy.scale.set(1, 1, 0.985 + rng() * 0.03);
          dummy.updateMatrix();
          planks.setMatrixAt(pi, dummy.matrix);
          col.setHSL(0.078 + rng() * 0.02, 0.34 + rng() * 0.1, 0.34 + rng() * 0.1);
          planks.setColorAt(pi, col);
          pi++;
        }
      });
      planks.instanceMatrix.needsUpdate = true;
      if (planks.instanceColor) planks.instanceColor.needsUpdate = true;
      bridgeGroup.add(planks);

      // Largueros, postes y barandales
      const beamGeo = new THREE.BoxGeometry(1, 1, 1);
      const woodMat = std(0xffffff, { roughness: 0.93 });
      const nSeg = 8, nPostSeg = 10, nPosts = nPostSeg + 1;
      const beams = new THREE.InstancedMesh(beamGeo, woodMat, BRIDGES.length * 2 * nSeg);
      const posts = new THREE.InstancedMesh(beamGeo, woodMat, BRIDGES.length * 2 * nPosts);
      const railsTop = new THREE.InstancedMesh(beamGeo, woodMat, BRIDGES.length * 2 * nPostSeg);
      const railsMid = new THREE.InstancedMesh(beamGeo, woodMat, BRIDGES.length * 2 * nPostSeg);
      [beams, posts, railsTop, railsMid].forEach((m) => { m.castShadow = true; m.receiveShadow = true; bridgeGroup.add(m); });

      let bi = 0, poI = 0, rtI = 0, rmI = 0;
      const setInst = (mesh, idx, x, y, z, sx, sy, sz, rz, colHex, lightVar) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, rz || 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        col.setHex(colHex).multiplyScalar(lightVar);
        mesh.setColorAt(idx, col);
      };
      BRIDGES.forEach((b) => {
        const sideZ = 1.76;
        // Largueros
        for (let side = -1; side <= 1; side += 2) {
          for (let s = 0; s < nSeg; s++) {
            const u0 = s / nSeg, u1 = (s + 1) / nSeg;
            const x0 = -b.half + u0 * 2 * b.half, x1 = -b.half + u1 * 2 * b.half;
            const xm = (x0 + x1) * 0.5;
            const y0 = bridgeSurface(b, b.rx + x0), y1 = bridgeSurface(b, b.rx + x1);
            const segLen = Math.hypot(x1 - x0, y1 - y0);
            setInst(beams, bi++, b.rx + xm, (y0 + y1) * 0.5 - 0.21, b.z + side * sideZ,
              segLen + 0.06, 0.24, 0.22, Math.atan2(y1 - y0, x1 - x0), 0x6b4a2c, 0.92 + rng() * 0.14);
          }
        }
        // Postes
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 0; i < nPosts; i++) {
            const u = i / nPostSeg;
            const dx = -b.half + u * 2 * b.half;
            const surf = bridgeSurface(b, b.rx + dx);
            setInst(posts, poI++, b.rx + dx, surf + 0.5, b.z + side * 1.95,
              0.15, 1.1, 0.15, 0, 0x7a5634, 0.9 + rng() * 0.16);
          }
        }
        // Barandales superior e intermedio
        for (let side = -1; side <= 1; side += 2) {
          for (let s = 0; s < nPostSeg; s++) {
            const u0 = s / nPostSeg, u1 = (s + 1) / nPostSeg;
            const ax = -b.half + u0 * 2 * b.half, bx = -b.half + u1 * 2 * b.half;
            const ay = bridgeSurface(b, b.rx + ax), by = bridgeSurface(b, b.rx + bx);
            const yMid = (ay + by) * 0.5;
            const rz = Math.atan2(by - ay, bx - ax);
            const segLen = Math.hypot(bx - ax, by - ay);
            setInst(railsTop, rtI++, b.rx + (ax + bx) * 0.5, yMid + 1.0, b.z + side * 1.95,
              segLen + 0.08, 0.095, 0.13, rz, 0x8a623b, 0.9 + rng() * 0.15);
            setInst(railsMid, rmI++, b.rx + (ax + bx) * 0.5, yMid + 0.56, b.z + side * 1.95,
              segLen + 0.04, 0.065, 0.09, rz, 0x775331, 0.9 + rng() * 0.14);
          }
        }
      });
      [beams, posts, railsTop, railsMid].forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      });

      // Estribos de piedra y faroles en las cabeceras
      const stoneMat = std(0x7e7b72, { roughness: 0.97, flatShading: true });
      const lampMat = std(0xffd58a, { roughness: 0.4, emissive: 0x9c6413, emissiveIntensity: 1.3 });
      const lampPostMat = std(0x5c4128, { roughness: 0.95 });
      BRIDGES.forEach((b) => {
        [-1, 1].forEach((side) => {
          const ab = addBox(bridgeGroup, 2.6, 1.1, 5.6, stoneMat, b.rx + side * (b.half + 1.25), 2.72, b.z, true, true);
          ab.rotation.y = 0.02 * side;
          [-1, 1].forEach((zs) => {
            const px = b.rx + side * (b.half + 1.25);
            const pz = b.z + zs * 2.55;
            addBox(bridgeGroup, 0.16, 1.9, 0.16, lampPostMat, px, 3.75, pz, true, true);
            addBox(bridgeGroup, 0.3, 0.34, 0.3, lampMat, px, 4.82, pz, false, false);
            addBox(bridgeGroup, 0.38, 0.08, 0.38, lampPostMat, px, 5.02, pz, true, true);
          });
        });
      });
      world.bridgeGroup = bridgeGroup;
    }

    // ---------- 4. Vegetación ----------
    await report(54, 'Plantando el bosque…');
    {
      const rng = AV.mulberry32(90210);
      const veg = new THREE.Group();
      veg.name = 'vegetacion';
      scene.add(veg);
      const treeGrid = new Map();
      const nearTree = (x, z, dist) => {
        const cx = Math.floor(x / 4), cz = Math.floor(z / 4);
        for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
          const arr = treeGrid.get(ix + '|' + iz);
          if (arr) for (const t of arr) if (Math.hypot(t.x - x, t.z - z) < dist) return true;
        }
        return false;
      };
      const addTreeGrid = (x, z) => {
        const cx = Math.floor(x / 4), cz = Math.floor(z / 4), key = cx + '|' + cz;
        if (!treeGrid.has(key)) treeGrid.set(key, []);
        treeGrid.get(key).push({ x: x, z: z });
      };
      const treeFree = (x, z, margin) => {
        for (let i = 0; i < LET.length; i++) {
          if (Math.hypot(x - LET[i].x, z - LET[i].z) < margin) return false;
        }
        if (Math.hypot(x - CAMP.x, z - CAMP.z) < 24) return false;
        for (const b of BRIDGES) {
          if (Math.abs(z - b.z) < 10 && Math.abs(x - b.rx) < 44) return false;
        }
        return true;
      };

      const trees = [];
      let tries = 0;
      while (trees.length < q.trees && tries < 110000) {
        tries++;
        const x = (rng() * 2 - 1) * 835, z = (rng() * 2 - 1) * 835;
        if (Math.abs(x) > 825 || Math.abs(z) > 825) continue;
        const h = terrainHeight(x, z);
        if (h < WF.waterY + 1.3) continue;
        const rx = riverX(z);
        if (Math.abs(x - rx) < riverHalf(z) + 5.2) continue;
        if (!treeFree(x, z, 13.8)) continue;
        if (slopeAt(x, z) > 0.82) continue;
        if (h > 34) continue;
        const forest = fbm(x * 0.008 + 70, z * 0.008 - 40, 3, 55);
        let chance = 0.24 + AV.smoothstep(0.36, 0.64, forest) * 1.15;
        if (rng() > chance) continue;
        if (nearTree(x, z, 3.2)) continue;
        const s = 0.82 + rng() * 0.66;
        const type = rng() < (h > 11 ? 0.72 : 0.44) ? 0 : 1; // 0 conífera, 1 frondoso
        const tree = { x: x, z: z, y: h - 0.12, s: s, rot: rng() * TAU, type: type, hue: rng() };
        trees.push(tree);
        addTreeGrid(x, z);
        addCollider(x, z, 0.46 * s + 0.14, 'tree');
      }

      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const conifers = trees.filter((t) => t.type === 0);
      const broad = trees.filter((t) => t.type === 1);

      // --- Coníferas ---
      if (conifers.length) {
        const trunkGeo = new THREE.CylinderGeometry(0.22, 0.46, 5.6, 6);
        trunkGeo.translate(0, 2.8, 0);
        const trunkMat = std(0x6a5039, { roughness: 1 });
        const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, conifers.length);
        trunks.castShadow = true; trunks.receiveShadow = true; veg.add(trunks);
        const layerDefs = [
          { r: 2.65, h: 3.6, y: 4.15, c: 0x3d7246 },
          { r: 2.18, h: 3.2, y: 5.95, c: 0x467f4d },
          { r: 1.70, h: 2.8, y: 7.55, c: 0x508b54 },
          { r: 1.18, h: 2.4, y: 9.0, c: 0x5b995b },
          { r: 0.70, h: 2.0, y: 10.35, c: 0x67a562 }
        ];
        const layers = layerDefs.map((ld) => {
          const g = new THREE.ConeGeometry(ld.r, ld.h, 8, 1, false);
          g.translate(0, ld.y, 0);
          const mat = std(0xffffff, { roughness: 0.96, flatShading: true });
          const mesh = new THREE.InstancedMesh(g, mat, conifers.length);
          mesh.castShadow = true; mesh.receiveShadow = true;
          veg.add(mesh);
          return { mesh: mesh, def: ld };
        });
        conifers.forEach((t, i) => {
          const s = t.s;
          dummy.position.set(t.x, t.y, t.z);
          dummy.rotation.set(0, t.rot, 0);
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          trunks.setMatrixAt(i, dummy.matrix);
          layers.forEach((L, li) => {
            dummy.position.set(t.x, t.y, t.z);
            dummy.rotation.set(0, t.rot + li * 0.42, 0);
            dummy.scale.set(s * (0.96 + li * 0.012), s, s * (0.96 + li * 0.012));
            dummy.updateMatrix();
            L.mesh.setMatrixAt(i, dummy.matrix);
            const variation = 0.86 + t.hue * 0.24 + li * 0.018;
            col.setHex(L.def.c).multiplyScalar(variation);
            L.mesh.setColorAt(i, col);
          });
        });
        trunks.instanceMatrix.needsUpdate = true;
        layers.forEach((L) => {
          L.mesh.instanceMatrix.needsUpdate = true;
          if (L.mesh.instanceColor) L.mesh.instanceColor.needsUpdate = true;
        });
      }

      // --- Frondosos ---
      if (broad.length) {
        const trunkGeo = new THREE.CylinderGeometry(0.28, 0.56, 5.3, 7);
        trunkGeo.translate(0, 2.65, 0);
        const trunkMat = std(0x71563e, { roughness: 1 });
        const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, broad.length);
        trunks.castShadow = true; trunks.receiveShadow = true; veg.add(trunks);
        // Una rama extra
        const branchGeo = new THREE.CylinderGeometry(0.1, 0.2, 2.6, 5);
        branchGeo.translate(0, 1.3, 0);
        const branches = new THREE.InstancedMesh(branchGeo, trunkMat, broad.length);
        branches.castShadow = true; branches.receiveShadow = true; veg.add(branches);
        const blobDefs = [
          { c: [0.0, 6.5, 0.0], s: [2.85, 2.35, 2.85], col: 0x5c8e45 },
          { c: [-1.65, 5.65, 0.85], s: [1.95, 1.7, 1.95], col: 0x6a9b4d },
          { c: [1.55, 5.85, -0.75], s: [2.05, 1.8, 2.05], col: 0x54833e },
          { c: [0.35, 7.85, 0.15], s: [1.75, 1.55, 1.75], col: 0x79a959 },
          { c: [-0.7, 5.5, -1.55], s: [1.65, 1.45, 1.65], col: 0x609348 }
        ];
        const layerGeo = new THREE.IcosahedronGeometry(1, 1);
        const layers = blobDefs.map((bd) => {
          const mat = std(0xffffff, { roughness: 0.96, flatShading: true });
          const mesh = new THREE.InstancedMesh(layerGeo, mat, broad.length);
          mesh.castShadow = true; mesh.receiveShadow = true;
          veg.add(mesh);
          return { mesh: mesh, def: bd };
        });
        broad.forEach((t, i) => {
          const s = t.s;
          dummy.position.set(t.x, t.y, t.z);
          dummy.rotation.set(0, t.rot, 0);
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          trunks.setMatrixAt(i, dummy.matrix);
          dummy.position.set(t.x, t.y + 4.5 * s, t.z);
          dummy.rotation.set(0, t.rot + 0.5, 1.02);
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          branches.setMatrixAt(i, dummy.matrix);
          layers.forEach((L, li) => {
            const d = L.def;
            const wob = Math.sin(t.rot * 3 + li) * 0.08;
            dummy.position.set(t.x + (d.c[0] + wob) * s, t.y + d.c[1] * s, t.z + (d.c[2] - wob) * s);
            dummy.rotation.set(t.rot * 0.7 + li, t.rot + li * 0.8, li * 0.3);
            dummy.scale.set(d.s[0] * s, d.s[1] * s, d.s[2] * s);
            dummy.updateMatrix();
            L.mesh.setMatrixAt(i, dummy.matrix);
            const variation = 0.85 + t.hue * 0.26 + li * 0.012;
            col.setHex(d.col).multiplyScalar(variation);
            L.mesh.setColorAt(i, col);
          });
        });
        trunks.instanceMatrix.needsUpdate = true;
        branches.instanceMatrix.needsUpdate = true;
        layers.forEach((L) => {
          L.mesh.instanceMatrix.needsUpdate = true;
          if (L.mesh.instanceColor) L.mesh.instanceColor.needsUpdate = true;
        });
      }
      world.treeCount = trees.length;

      // --- Arbustos ---
      {
        const count = 150;
        const geo = new THREE.IcosahedronGeometry(1, 0);
        const mat = std(0xffffff, { roughness: 0.97, flatShading: true });
        const mesh = new THREE.InstancedMesh(geo, mat, count);
        mesh.receiveShadow = true; mesh.castShadow = false; veg.add(mesh);
        const bushCols = [0x3f6a38, 0x4c7a3f, 0x5a8748, 0x6b934e, 0x4a7140];
        let placed = 0, guard = 0;
        while (placed < count && guard++ < 3000) {
          const x = (rng() * 2 - 1) * 820, z = (rng() * 2 - 1) * 820;
          if (!treeFree(x, z, 10.5)) continue;
          const h = terrainHeight(x, z);
          if (h < WF.waterY + 1.0 || Math.abs(x - riverX(z)) < riverHalf(z) + 4.4) continue;
          if (slopeAt(x, z) > 0.85) continue;
          const sx = 0.55 + rng() * 0.7, sy = 0.42 + rng() * 0.42, sz = 0.55 + rng() * 0.7;
          dummy.position.set(x, h + sy * 0.55, z);
          dummy.rotation.set(0, rng() * TAU, 0);
          dummy.scale.set(sx, sy, sz);
          dummy.updateMatrix();
          mesh.setMatrixAt(placed, dummy.matrix);
          col.setHex(bushCols[Math.floor(rng() * bushCols.length)]).multiplyScalar(0.86 + rng() * 0.25);
          mesh.setColorAt(placed, col);
          placed++;
        }
        mesh.count = placed;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      // --- Rocas ---
      {
        const count = 135;
        const geo = new THREE.DodecahedronGeometry(1, 0);
        const mat = std(0xffffff, { roughness: 0.97, flatShading: true });
        const mesh = new THREE.InstancedMesh(geo, mat, count);
        mesh.castShadow = true; mesh.receiveShadow = true; veg.add(mesh);
        let placed = 0, guard = 0;
        while (placed < count && guard++ < 18000) {
          let x, z, nearRiver = rng() < 0.42;
          if (nearRiver) {
            z = (rng() * 2 - 1) * 815;
            const side = rng() < 0.5 ? -1 : 1;
            x = riverX(z) + side * (riverHalf(z) + 4.8 + rng() * 6.5);
          } else {
            x = (rng() * 2 - 1) * 815; z = (rng() * 2 - 1) * 815;
          }
          if (!treeFree(x, z, 9.5)) continue;
          const h = terrainHeight(x, z);
          if (h < WF.waterY + 1.0) continue;
          let s;
          if (nearRiver) s = 0.35 + rng() * 1.15;
          else s = 0.35 + rng() * 1.35;
          const sy = s * (0.55 + rng() * 0.35);
          dummy.position.set(x, h + sy * 0.32, z);
          dummy.rotation.set(rng() * 0.7, rng() * TAU, rng() * 0.7);
          dummy.scale.set(s * (0.8 + rng() * 0.4), sy, s * (0.8 + rng() * 0.4));
          dummy.updateMatrix();
          mesh.setMatrixAt(placed, dummy.matrix);
          const shade = 0.40 + rng() * 0.18;
          col.setHSL(0.09, 0.06, shade);
          mesh.setColorAt(placed, col);
          if (s > 0.95 && !nearTree(x, z, 0.1)) addCollider(x, z, s * 0.72, 'rock');
          placed++;
        }
        mesh.count = placed;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      // --- Hierba (matas) ---
      {
        const tuftGeo = new THREE.ConeGeometry(0.085, 0.78, 4, 1, false);
        tuftGeo.translate(0, 0.39, 0);
        const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const mesh = new THREE.InstancedMesh(tuftGeo, mat, q.grass);
        mesh.castShadow = false; mesh.receiveShadow = false; veg.add(mesh);
        const grassCols = [0x6f9a4a, 0x7fa650, 0x8fae58, 0x9da85a, 0x628d43, 0xb0ad61];
        let placed = 0, guard = 0;
        while (placed < q.grass && guard++ < 38000) {
          const x = (rng() * 2 - 1) * 815, z = (rng() * 2 - 1) * 815;
          if (!treeFree(x, z, 7.5)) continue;
          const h = terrainHeight(x, z);
          if (h < WF.waterY + 0.85 || slopeAt(x, z) > 0.9) continue;
          if (platformAdd(x, z) > 0) continue;
          const s = 0.7 + rng() * 0.95;
          dummy.position.set(x, h - 0.02, z);
          dummy.rotation.set(0, rng() * TAU, (rng() - 0.5) * 0.22);
          dummy.scale.set(s, s * (0.75 + rng() * 0.55), s);
          dummy.updateMatrix();
          mesh.setMatrixAt(placed, dummy.matrix);
          col.setHex(grassCols[Math.floor(rng() * grassCols.length)]).multiplyScalar(0.85 + rng() * 0.25);
          mesh.setColorAt(placed, col);
          placed++;
        }
        mesh.count = placed;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      // --- Juncos y carrizos en la orilla ---
      {
        const count = 240;
        const geo = new THREE.ConeGeometry(0.038, 1.25, 4, 1, false);
        geo.translate(0, 0.625, 0);
        const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const mesh = new THREE.InstancedMesh(geo, mat, count);
        mesh.castShadow = false; veg.add(mesh);
        const reedCols = [0x8a9d52, 0x9ca95a, 0x7d944c, 0xb0a765];
        let placed = 0, guard = 0;
        while (placed < count && guard++ < 5000) {
          const z = (rng() * 2 - 1) * 815;
          const b = BRIDGES.find((br) => Math.abs(z - br.z) < 5.5);
          if (b) continue;
          const side = rng() < 0.5 ? -1 : 1;
          const edgeOffset = riverHalf(z) + 3.4 + rng() * 2.4;
          const x = riverX(z) + side * edgeOffset;
          const h = terrainHeight(x, z);
          if (h < WF.waterY - 0.15 || h > WF.waterY + 1.7) continue;
          const s = 0.65 + rng() * 0.95;
          dummy.position.set(x, Math.max(h, WF.waterY - 0.15), z);
          dummy.rotation.set((rng() - 0.5) * 0.25, rng() * TAU, (rng() - 0.5) * 0.25);
          dummy.scale.set(s, s * (0.7 + rng() * 0.7), s);
          dummy.updateMatrix();
          mesh.setMatrixAt(placed, dummy.matrix);
          col.setHex(reedCols[Math.floor(rng() * reedCols.length)]).multiplyScalar(0.85 + rng() * 0.25);
          mesh.setColorAt(placed, col);
          placed++;
        }
        mesh.count = placed;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      // --- Flores silvestres ---
      {
        const stemGeo = new THREE.CylinderGeometry(0.012, 0.018, 0.36, 5);
        stemGeo.translate(0, 0.18, 0);
        const headGeo = new THREE.IcosahedronGeometry(0.09, 0);
        const matS = new THREE.MeshLambertMaterial({ color: 0x5f8744 });
        const matH = new THREE.MeshLambertMaterial({ color: 0xffffff });
        const stems = new THREE.InstancedMesh(stemGeo, matS, q.flowers);
        const heads = new THREE.InstancedMesh(headGeo, matH, q.flowers);
        stems.castShadow = false; heads.castShadow = false;
        veg.add(stems, heads);
        const flowerCols = [0xf7f0dd, 0xf4d56a, 0xe98eae, 0xb99ce8, 0xea6f55, 0xf6b24e];
        let placed = 0, guard = 0;
        while (placed < q.flowers && guard++ < 6000) {
          const x = (rng() * 2 - 1) * 815, z = (rng() * 2 - 1) * 815;
          if (!treeFree(x, z, 8)) continue;
          const h = terrainHeight(x, z);
          if (h < WF.waterY + 1.1 || slopeAt(x, z) > 0.8) continue;
          if (Math.abs(x - riverX(z)) < riverHalf(z) + 4.2) continue;
          const s = 0.75 + rng() * 0.8;
          const hx = x + (rng() - 0.5) * 0.2, hz = z + (rng() - 0.5) * 0.2;
          dummy.position.set(x, h, z);
          dummy.rotation.set((rng() - 0.5) * 0.25, rng() * TAU, (rng() - 0.5) * 0.25);
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          stems.setMatrixAt(placed, dummy.matrix);
          dummy.position.set(hx, h + 0.37 * s, hz);
          dummy.rotation.set(rng(), rng() * TAU, rng());
          dummy.scale.set(s * (0.8 + rng() * 0.5), s * (0.55 + rng() * 0.3), s * (0.8 + rng() * 0.5));
          dummy.updateMatrix();
          heads.setMatrixAt(placed, dummy.matrix);
          col.setHex(flowerCols[Math.floor(rng() * flowerCols.length)]).multiplyScalar(0.9 + rng() * 0.12);
          heads.setColorAt(placed, col);
          placed++;
        }
        stems.count = placed; heads.count = placed;
        stems.instanceMatrix.needsUpdate = true;
        heads.instanceMatrix.needsUpdate = true;
        if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
      }
    }

    // ---------- 5. Campamento ----------
    await report(68, 'Montando el campamento…');
    const flames = [];
    let fireLight = null;
    let owl = null;
    {
      const camp = new THREE.Group();
      camp.name = 'campamento';
      camp.position.set(CAMP.x, campY, CAMP.z);
      scene.add(camp);
      world.camp = camp;
      const wood = std(0x6b4a2e, { roughness: 0.94 });
      const woodDark = std(0x4d3420, { roughness: 0.95 });
      const stone = std(0x8a857a, { roughness: 0.97, flatShading: true });

      // Fogata
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        const r = i % 2 ? 0.86 : 0.78;
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21 + (i % 3) * 0.035, 0), stone);
        st.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r);
        st.rotation.set(i * 0.7, i * 1.3, i * 0.4);
        st.scale.y = 0.72;
        st.castShadow = true; st.receiveShadow = true;
        camp.add(st);
      }
      const logGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.15, 7);
      for (let i = 0; i < 4; i++) {
        const l = new THREE.Mesh(logGeo, woodDark);
        const a = i * (Math.PI / 4) + 0.3;
        l.position.set(Math.cos(a) * 0.16, 0.17, Math.sin(a) * 0.16);
        l.rotation.set(Math.PI / 2 - 0.32, a, 0.2 * (i % 2 ? 1 : -1));
        l.castShadow = true; l.receiveShadow = true;
        camp.add(l);
      }
      // Llamas (sprites aditivos)
      const flameTex = makeFlameTexture();
      for (let i = 0; i < 3; i++) {
        const fm = new THREE.SpriteMaterial({
          map: flameTex, color: i === 1 ? 0xffd47a : 0xff9a3d, transparent: true, opacity: 0.95,
          blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
        });
        const s = new THREE.Sprite(fm);
        s.position.set((i - 1) * 0.11, 0.55 + i * 0.08, (i % 2 ? 0.05 : -0.06));
        s.scale.set(0.9, 1.5, 1);
        s.userData = { phase: i * 2.1, baseX: (i - 1) * 0.11, baseY: 0.58 + i * 0.07, baseZ: (i % 2 ? 0.05 : -0.06), idx: i };
        camp.add(s);
        flames.push(s);
      }
      // Chispas
      const sparkCount = 18;
      const sPos = new Float32Array(sparkCount * 3);
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      const sMat = new THREE.PointsMaterial({
        map: sparkTex, color: 0xffc46b, size: 0.22, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false
      });
      const embers = new THREE.Points(sGeo, sMat);
      embers.frustumCulled = false;
      camp.add(embers);
      world.embers = embers;
      world.emberData = Array.from({ length: sparkCount }, () => ({ phase: Math.random(), a: Math.random() * TAU, r: 0.15 + Math.random() * 0.55, sp: 0.35 + Math.random() * 0.7 }));
      fireLight = new THREE.PointLight(0xff9a50, 32, 16, 2);
      fireLight.position.set(0, 1.3, 0);
      camp.add(fireLight);

      // Troncos para sentarse
      [0.45, 2.6, 4.5].forEach((a) => {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 1.9, 9), wood);
        const r = 2.45;
        log.position.set(Math.cos(a) * r, 0.31, Math.sin(a) * r);
        log.rotation.set(0, -a, Math.PI / 2);
        log.castShadow = true; log.receiveShadow = true;
        camp.add(log);
        addCollider(CAMP.x + Math.cos(a) * r, CAMP.z + Math.sin(a) * r, 0.75, 'log');
      });

      // Carpa (prisma triangular con detalles)
      const makeTent = (lx, lz, W, D, H, color, lineColor) => {
        const A = [-W / 2, H, 0], B = [W / 2, H, 0];
        const C = [-W / 2, 0, D / 2], D2 = [W / 2, 0, D / 2];
        const E = [-W / 2, 0, -D / 2], F = [W / 2, 0, -D / 2];
        const faces = [
          D2, C, A, D2, A, B,      // techo lado +Z
          E, F, B, E, B, A,        // techo lado -Z
          A, C, E,                 // extremo -X
          F, D2, B                 // extremo +X
        ];
        const pos = new Float32Array(faces.length * 3);
        faces.forEach((p, i) => { pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.computeVertexNormals();
        const tentMat = std(color, { roughness: 0.98, side: THREE.DoubleSide });
        const tg = new THREE.Group();
        tg.position.set(lx, 0.02, lz);
        const dx = -lx, dz = -lz;
        const rot = Math.atan2(-dz, dx) + (lx < 0 ? 0.25 : -0.2);
        tg.rotation.y = rot;
        const body = new THREE.Mesh(geo, tentMat);
        body.castShadow = true; body.receiveShadow = true;
        tg.add(body);
        // Puerta oscura en el extremo +X
        const doorGeo = new THREE.BufferGeometry();
        const dd = 0.62;
        const doorPts = [F, [-W / 2, 0, -D / 2 + 0.35]];
        // triángulo pequeño centrado en el extremo +X
        const doorVerts = new Float32Array([
          W / 2 + 0.012, 0.02, D / 2 - 0.35,
          W / 2 + 0.012, 0.02, -D / 2 + 0.35,
          W / 2 + 0.012, H * 0.66, 0
        ]);
        doorGeo.setAttribute('position', new THREE.BufferAttribute(doorVerts, 3));
        doorGeo.computeVertexNormals();
        const door = new THREE.Mesh(doorGeo, std(0x2f2a21, { roughness: 1, side: THREE.DoubleSide }));
        tg.add(door);
        // Poste de cumbrera y cuerdas
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, W + 0.7, 6), woodDark);
        pole.rotation.z = Math.PI / 2;
        pole.position.set(0, H + 0.04, 0);
        pole.castShadow = true;
        tg.add(pole);
        const ropeMat = std(lineColor || 0xb7a382, { roughness: 1 });
        const pegMat = woodDark;
        [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
          const px = sx * (W / 2 + 0.95), pz = sz * (D / 2 + 0.55);
          ropeBetween(tg, [sx * (W / 2 + 0.2), H + 0.04, 0], [px, 0.03, pz], ropeMat, 0.016);
          addCyl(tg, 0.04, 0.055, 0.34, 6, pegMat, px, 0.14, pz, true).rotation.x = sz * 0.25;
        });
        camp.add(tg);
        // Colisiones aproximadas
        const dirX = Math.cos(rot), dirZ = -Math.sin(rot);
        [-1.15, 0, 1.15].forEach((off) => {
          addCollider(CAMP.x + lx + dirX * off, CAMP.z + lz + dirZ * off, 1.38, 'tent');
        });
      };
      makeTent(-5.9, 2.9, 3.9, 3.0, 2.3, 0xc9b58e, 0xa89572);
      makeTent(5.2, -3.6, 4.2, 3.1, 2.35, 0x77805d, 0x9a9d7c);

      // Cajas de madera
      const crate = (lx, lz, s, rot) => {
        const g = new THREE.Group();
        g.position.set(lx, 0, lz); g.rotation.y = rot || 0;
        addBox(g, s, s, s, std(0x9a7343, { roughness: 0.95 }), 0, s * 0.5, 0, true, true);
        const edgeMat = std(0x6e4f2c, { roughness: 0.95 });
        [[-s * 0.5, 0, -s * 0.5], [s * 0.5, 0, -s * 0.5], [-s * 0.5, 0, s * 0.5], [s * 0.5, 0, s * 0.5]].forEach(([ex, , ez]) => {
          addBox(g, 0.08, s + 0.04, 0.08, edgeMat, ex, s * 0.5, ez, true, true);
        });
        addBox(g, s + 0.05, 0.08, 0.08, edgeMat, 0, s * 0.72, s * 0.5, true, true);
        addBox(g, s + 0.05, 0.08, 0.08, edgeMat, 0, s * 0.72, -s * 0.5, true, true);
        addBox(g, s + 0.05, 0.08, 0.08, edgeMat, 0, s * 0.28, s * 0.5, true, true);
        camp.add(g);
        addCollider(CAMP.x + lx, CAMP.z + lz, s * 0.72, 'crate');
        return g;
      };
      crate(4.25, 2.25, 0.85, 0.25);
      crate(4.38, 2.32, 0.58, 0.7).position.y = 0.85;
      crate(-4.55, 5.55, 0.72, -0.3);

      // Cartel de la reserva
      {
        const signG = new THREE.Group();
        signG.position.set(3.35, 0, 4.8);
        const postM = std(0x5d4127, { roughness: 0.95 });
        addCyl(signG, 0.08, 0.1, 2.45, 7, postM, -1.35, 1.22, 0, true);
        addCyl(signG, 0.08, 0.1, 2.45, 7, postM, 1.35, 1.22, 0, true);
        const boardMat = std(0x7b5631, { roughness: 0.9 });
        addBox(signG, 3.6, 1.22, 0.12, boardMat, 0, 1.75, 0.08, true, true);
        const signTex = makeSignTexture();
        const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85, metalness: 0 });
        const face = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 1.16), signMat);
        face.position.set(0, 1.75, 0.145);
        signG.add(face);
        const roof = addBox(signG, 3.85, 0.09, 0.55, postM, 0, 2.44, 0.06, true, true);
        roof.rotation.x = -0.12;
        camp.add(signG);
        addCollider(CAMP.x + 3.35 - 1.35, CAMP.z + 4.8, 0.35, 'post');
        addCollider(CAMP.x + 3.35 + 1.35, CAMP.z + 4.8, 0.35, 'post');
      }

      // Búho sabio sobre su percha
      {
        const post = new THREE.Group();
        post.position.set(-3.0, 0, -3.5);
        addCyl(post, 0.11, 0.16, 2.3, 8, wood, 0, 1.15, 0, true);
        addCyl(post, 0.32, 0.32, 0.1, 10, woodDark, 0, 2.32, 0, true);
        camp.add(post);
        addCollider(CAMP.x - 3.0, CAMP.z - 3.5, 0.5, 'post');
        const ow = AV.createOwl();
        ow.group.position.set(CAMP.x - 3.0, campY + 2.38, CAMP.z - 3.5);
        ow.group.rotation.y = 0.45;
        ow.group.scale.setScalar(1.2);
        scene.add(ow.group);
        owl = ow;
      }
    }

    // ---------- 6. Santuarios ----------
    await report(82, 'Despertando los santuarios…');
    const stations = [];
    const goldMat = std(0xe9b94e, { metalness: 0.75, roughness: 0.3, emissive: 0x7a4a08, emissiveIntensity: 0.6 });
    const stoneBaseMat = std(0x8a8377, { roughness: 0.97 });
    const stoneTopMat = std(0x9d9586, { roughness: 0.94 });
    const stoneDarkMat = std(0x6d6a62, { roughness: 0.97 });
    {
      const runeTex = makeRuneTexture();
      LET.forEach((d, i) => {
        const y0 = siteY[i];
        const g = new THREE.Group();
        g.position.set(d.x, y0, d.z);
        g.rotation.y = i * 0.58 + 0.2;
        scene.add(g);

        const step = addCyl(g, 5.65, 5.85, 0.34, 12, stoneBaseMat, 0, -0.01, 0, true);
        step.receiveShadow = true;
        addCyl(g, 4.55, 4.7, 0.5, 12, stoneTopMat, 0, 0.27, 0, true);
        // Greca / anillo decorativo en el borde
        const deco = new THREE.Mesh(new THREE.TorusGeometry(4.48, 0.055, 6, 40), goldMat);
        deco.rotation.x = Math.PI / 2;
        deco.position.y = 0.535;
        g.add(deco);

        // Pedestal central
        addCyl(g, 1.15, 1.36, 0.52, 10, stoneDarkMat, 0, 0.78, 0, true);
        addCyl(g, 1.3, 1.3, 0.13, 10, stoneTopMat, 0, 1.08, 0, true);
        addCyl(g, 0.78, 0.92, 0.32, 10, stoneBaseMat, 0, 1.3, 0, true);
        const pedestalRune = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({
          map: runeTex, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false
        }));
        pedestalRune.rotation.x = -Math.PI / 2;
        pedestalRune.position.set(0, 1.465, 0);
        g.add(pedestalRune);
        addCollider(d.x, d.z, 1.5, 'pedestal');

        // Cuatro pilares
        [[2.65, 2.65], [-2.65, 2.65], [2.65, -2.65], [-2.65, -2.65]].forEach(([px, pz]) => {
          addBox(g, 0.82, 0.28, 0.82, stoneDarkMat, px, 0.66, pz, true, true);
          addBox(g, 0.58, 2.55, 0.58, stoneTopMat, px, 2.06, pz, true, true);
          addBox(g, 0.84, 0.26, 0.84, stoneDarkMat, px, 3.38, pz, true, true);
          addBox(g, 0.68, 0.12, 0.68, stoneTopMat, px, 3.57, pz, true, true);
          // Símbolo dorado en la cara exterior de algunos pilares
          const capGold = addBox(g, 0.72, 0.06, 0.72, goldMat, px, 3.52, pz, false, false);
          capGold.castShadow = false;
          // Colisión del pilar en coordenadas de mundo
          const cos = Math.cos(g.rotation.y), sin = Math.sin(g.rotation.y);
          const wx = px * cos + pz * sin;
          const wz = -px * sin + pz * cos;
          addCollider(d.x + wx, d.z + wz, 0.5, 'pillar');
        });

        // Letra flotante
        const letterTex = makeLetterTexture(d.letter);
        const letterMat = new THREE.MeshBasicMaterial({
          map: letterTex, transparent: true, depthWrite: false, toneMapped: false,
          side: THREE.DoubleSide, opacity: 1
        });
        const letter = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3), letterMat);
        letter.position.set(0, 4.75, 0);
        letter.renderOrder = 6;
        letter.visible = false;
        g.add(letter);

        const haloMat = new THREE.SpriteMaterial({
          map: glowTex, color: 0xffd27a, transparent: true, opacity: 0.62,
          blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false
        });
        const halo = new THREE.Sprite(haloMat);
        halo.position.set(0, 4.75, 0);
        halo.scale.set(6.6, 6.6, 1);
        halo.visible = false;
        g.add(halo);

        // Anillos giratorios
        const ringPivot = new THREE.Group();
        ringPivot.position.set(0, 4.75, 0);
        const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.06, 8, 44), goldMat);
        ringA.rotation.x = 1.18; ringA.rotation.z = 0.25;
        const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.038, 8, 52), goldMat);
        ringB.rotation.x = 1.92; ringB.rotation.z = 0.7;
        ringPivot.add(ringA, ringB);
        ringPivot.visible = false;
        g.add(ringPivot);

        // Fragmentos dorados orbitando
        const shards = [];
        for (let k = 0; k < 4; k++) {
          const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 - k * 0.015, 0), goldMat);
          m.visible = false;
          g.add(m);
          shards.push(m);
        }

        // Marca de santuario sellado
        const runeMat = new THREE.MeshBasicMaterial({
          map: runeTex, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, side: THREE.DoubleSide
        });
        const rune = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.85), runeMat);
        rune.position.set(0, 3.9, 0);
        rune.visible = true;
        g.add(rune);

        stations.push({
          i: i, data: d, group: g, letter: letter, halo: halo, haloMat: haloMat,
          ringPivot: ringPivot, ringA: ringA, ringB: ringB, shards: shards, rune: rune
        });
      });

      // Haz de luz del santuario activo
      const beamMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xffc35c) } },
        vertexShader: [
          'varying vec2 vUv;',
          'void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime; uniform vec3 uColor; varying vec2 vUv;',
          'void main(){',
          '  float a = pow(max(sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265), 0.0), 1.15);',
          '  float bands = 0.72 + 0.28 * sin(vUv.x * 25.0 + uTime * 0.7) * sin(vUv.y * 18.0 - uTime * 0.9);',
          '  gl_FragColor = vec4(uColor * (1.15 + 0.25 * sin(uTime * 2.2)), a * 0.44 * bands);',
          '}'
        ].join('\n')
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.5, 52, 18, 1, true), beamMat);
      beam.renderOrder = 4;
      beam.visible = false;
      beam.frustumCulled = false;
      scene.add(beam);
      world.beam = beam;
      world.beamMat = beamMat;

      const targetLight = new THREE.PointLight(0xffc978, 40, 28, 2);
      targetLight.position.set(0, 5, 0);
      scene.add(targetLight);
      world.targetLight = targetLight;

      // Partículas del santuario activo
      const pCount = 58;
      const pPos = new Float32Array(pCount * 3);
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      const pMat = new THREE.PointsMaterial({
        map: sparkTex, color: 0xffd486, size: 0.34, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false
      });
      const orbPts = new THREE.Points(pGeo, pMat);
      orbPts.frustumCulled = false;
      orbPts.visible = false;
      scene.add(orbPts);
      world.orbPts = orbPts;
      world.orbData = Array.from({ length: pCount }, (_, k) => ({
        a: (k / pCount) * TAU + Math.random() * 0.7,
        r: 1.3 + Math.random() * 1.9,
        sp: 0.25 + Math.random() * 0.55,
        ph: Math.random(),
        y0: 0.4 + Math.random() * 1.2
      }));

      // Estallido al recoger una letra
      const bCount = 90;
      const bPos = new Float32Array(bCount * 3);
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
      const bMat = new THREE.PointsMaterial({
        map: sparkTex, color: 0xffd786, size: 0.6, transparent: true, opacity: 1,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false
      });
      const burst = new THREE.Points(bGeo, bMat);
      burst.frustumCulled = false;
      burst.visible = false;
      scene.add(burst);
      world.burst = { points: burst, pos: bPos, vel: new Float32Array(bCount * 3), life: 0, max: 1.25, count: bCount };
    }
    world.stations = stations;

    // Polvo / motas de luz alrededor del jugador
    {
      const N = 130;
      const pos = new Float32Array(N * 3);
      const seeds = [];
      const rngD = AV.mulberry32(60606);
      for (let i = 0; i < N; i++) {
        pos[i * 3] = (rngD() * 2 - 1) * 13;
        pos[i * 3 + 1] = 0.5 + rngD() * 6.5;
        pos[i * 3 + 2] = (rngD() * 2 - 1) * 13;
        seeds.push({ ph: rngD() * TAU, sp: 0.2 + rngD() * 0.5, x: pos[i * 3], y: pos[i * 3 + 1], z: pos[i * 3 + 2] });
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        map: sparkTex, color: 0xffe3ad, size: 0.13, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false
      });
      const motes = new THREE.Points(geo, mat);
      motes.frustumCulled = false;
      scene.add(motes);
      world.motes = { points: motes, seeds: seeds, pos: pos };
    }

    // ------------------------------------------------------------------
    // Métodos de mundo
    // ------------------------------------------------------------------
    world.setActiveLetter = function (idx) {
      world.active = idx;
      stations.forEach((s) => {
        const active = s.i === idx;
        const future = idx >= 0 && s.i > idx;
        s.letter.visible = active;
        s.halo.visible = active;
        s.ringPivot.visible = active;
        s.rune.visible = future;
        s.shards.forEach((m) => { m.visible = active; });
        s.letter.material.opacity = 1;
        s.letter.scale.setScalar(1);
        s.letter.rotation.set(0, 0, 0);
      });
      if (idx >= 0 && stations[idx]) {
        const s = stations[idx];
        world.beam.visible = true;
        world.beam.position.set(s.data.x, siteY[idx] + 26, s.data.z);
        world.targetLight.position.set(s.data.x, siteY[idx] + 5.2, s.data.z);
        world.targetLight.visible = true;
        world.orbPts.visible = true;
      } else {
        world.beam.visible = false;
        world.targetLight.visible = false;
        world.orbPts.visible = false;
      }
    };

    world.collectBurst = function (idx) {
      // Oculta la letra y lanza una explosión de luz dorada.
      stations.forEach((s) => {
        s.letter.visible = false; s.halo.visible = false; s.ringPivot.visible = false;
        s.shards.forEach((m) => { m.visible = false; });
        s.rune.visible = false;
      });
      world.beam.visible = false;
      world.targetLight.visible = false;
      world.orbPts.visible = false;
      world.active = -1;
      const orig = new THREE.Vector3(LET[idx].x, siteY[idx] + 4.7, LET[idx].z);
      const b = world.burst;
      for (let i = 0; i < b.count; i++) {
        b.pos[i * 3] = orig.x + (Math.random() - 0.5) * 0.6;
        b.pos[i * 3 + 1] = orig.y + (Math.random() - 0.5) * 0.6;
        b.pos[i * 3 + 2] = orig.z + (Math.random() - 0.5) * 0.6;
        const a = Math.random() * TAU;
        const elev = Math.random() * Math.PI * 0.75 - 0.15;
        const sp = 2.2 + Math.random() * 5.2;
        b.vel[i * 3] = Math.cos(a) * Math.cos(elev) * sp;
        b.vel[i * 3 + 1] = Math.sin(elev) * sp + 1.6;
        b.vel[i * 3 + 2] = Math.sin(a) * Math.cos(elev) * sp;
      }
      b.life = b.max;
      b.points.visible = true;
      b.points.material.opacity = 1;
      b.points.geometry.attributes.position.needsUpdate = true;
    };

    world.update = function (dt, t, playerPos, camera) {
      waterUniforms.uTime.value = t;
      world.skyMat.uniforms.uTime.value = t;
      world.sky.position.copy(camera.position);
      world.beamMat.uniforms.uTime.value = t;

      // Nubes
      for (let i = 0; i < world.clouds.length; i++) {
        const c = world.clouds[i];
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 520) c.position.x = -520;
      }

      // Sombras junto al jugador
      const tx = playerPos.x, tz = playerPos.z;
      world.sun.target.position.set(tx, playerPos.y + 1, tz);
      world.sun.position.set(tx + sunDir.x * 110, playerPos.y + 1 + sunDir.y * 110, tz + sunDir.z * 110);
      world.sun.target.updateMatrixWorld();

      // Búho
      if (owl) owl.update(t);

      // Fogata
      for (let i = 0; i < flames.length; i++) {
        const f = flames[i], ud = f.userData;
        const flick = 0.82 + 0.2 * Math.sin(t * 9.5 + ud.phase) + 0.09 * Math.sin(t * 17.3 + ud.phase * 2.2);
        f.scale.set(0.82 * flick + 0.12, 1.35 * flick + 0.25, 1);
        f.position.x = ud.baseX + Math.sin(t * 7.2 + ud.phase) * 0.04;
        f.position.y = ud.baseY + Math.sin(t * 8.4 + ud.phase * 1.7) * 0.06;
        f.material.opacity = 0.78 + 0.2 * Math.sin(t * 11 + ud.phase);
      }
      if (fireLight) fireLight.intensity = 26 + Math.sin(t * 9.1) * 5 + Math.sin(t * 15.7) * 3;
      if (world.embers) {
        const arr = world.embers.geometry.attributes.position.array;
        for (let k = 0; k < world.emberData.length; k++) {
          const e = world.emberData[k];
          const ph = (t * (0.35 + e.sp * 0.1) + e.phase) % 1;
          arr[k * 3] = Math.cos(e.a + t * 0.6) * e.r * ph;
          arr[k * 3 + 1] = 0.5 + ph * 3.2;
          arr[k * 3 + 2] = Math.sin(e.a + t * 0.6) * e.r * ph;
        }
        world.embers.geometry.attributes.position.needsUpdate = true;
      }

      // Santuario activo
      if (world.active >= 0 && stations[world.active]) {
        const s = stations[world.active];
        const idx = world.active;
        const baseY = 4.72 + Math.sin(t * 1.55) * 0.16;
        s.letter.position.y = baseY;
        s.halo.position.y = baseY;
        s.ringPivot.position.y = baseY;
        s.letter.quaternion.copy(camera.quaternion);
        s.halo.scale.setScalar(6.4 + Math.sin(t * 2.3) * 0.35);
        s.ringA.rotation.y = t * 0.9;
        s.ringB.rotation.y = -t * 0.62;
        s.shards.forEach((m, k) => {
          const a = t * (0.8 + k * 0.13) + k * (TAU / 4);
          const rad = 2.15 + k * 0.12;
          m.position.set(Math.cos(a) * rad, baseY + Math.sin(t * 1.9 + k * 1.7) * 0.55 + (k - 1.5) * 0.22, Math.sin(a) * rad);
          m.rotation.y = t * 2.2 + k;
          m.rotation.x = t * 1.3;
        });
        world.targetLight.intensity = 38 + Math.sin(t * 3.1) * 6;
        // Partículas orbitales
        const arr = world.orbPts.geometry.attributes.position.array;
        const cx = LET[idx].x, cz = LET[idx].z, cy = siteY[idx];
        for (let k = 0; k < world.orbData.length; k++) {
          const o = world.orbData[k];
          const ph = (t * o.sp * 0.32 + o.ph) % 1;
          const a = o.a + t * o.sp * 0.55;
          const rad = o.r * (0.8 + 0.2 * Math.sin(t * 1.2 + k));
          arr[k * 3] = cx + Math.cos(a) * rad;
          arr[k * 3 + 1] = cy + o.y0 + ph * 5.2;
          arr[k * 3 + 2] = cz + Math.sin(a) * rad;
        }
        world.orbPts.geometry.attributes.position.needsUpdate = true;
      }
      // Runas selladas mirando a cámara
      for (let i = 0; i < stations.length; i++) {
        const s = stations[i];
        if (s.rune.visible) s.rune.quaternion.copy(camera.quaternion);
      }

      // Estallido de recogida
      const b = world.burst;
      if (b.life > 0) {
        b.life -= dt;
        const lifeRatio = Math.max(b.life / b.max, 0);
        for (let i = 0; i < b.count; i++) {
          b.vel[i * 3 + 1] -= 3.4 * dt;
          b.pos[i * 3] += b.vel[i * 3] * dt;
          b.pos[i * 3 + 1] += b.vel[i * 3 + 1] * dt;
          b.pos[i * 3 + 2] += b.vel[i * 3 + 2] * dt;
        }
        b.points.geometry.attributes.position.needsUpdate = true;
        b.points.material.opacity = Math.pow(lifeRatio, 0.8);
        b.points.material.size = 0.45 + 0.35 * lifeRatio;
        if (b.life <= 0) b.points.visible = false;
      }

      // Motas de luz
      if (world.motes) {
        const mp = world.motes;
        mp.points.position.set(playerPos.x, playerPos.y + 0.4, playerPos.z);
        const arr = mp.pos;
        for (let i = 0; i < mp.seeds.length; i++) {
          const s = mp.seeds[i];
          arr[i * 3] = s.x + Math.sin(t * s.sp + s.ph) * 1.6;
          arr[i * 3 + 1] = s.y + Math.sin(t * 0.4 + s.ph * 1.3) * 0.7;
          arr[i * 3 + 2] = s.z + Math.cos(t * s.sp * 0.8 + s.ph) * 1.6;
        }
        mp.points.geometry.attributes.position.needsUpdate = true;
      }
    };

    world.applyQuality = function (mode) {
      const nq = resolveQuality(mode);
      renderer.setPixelRatio(nq.pixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      if (world.sun) {
        if (world.sun.shadow.mapSize.x !== nq.shadow) {
          world.sun.shadow.mapSize.set(nq.shadow, nq.shadow);
          if (world.sun.shadow.map) {
            world.sun.shadow.map.dispose();
            world.sun.shadow.map = null;
          }
        }
        world.sun.shadow.camera.left = -52; world.sun.shadow.camera.right = 52;
        world.sun.shadow.camera.top = 52; world.sun.shadow.camera.bottom = -52;
        world.sun.shadow.camera.updateProjectionMatrix();
      }
      world.quality = nq;
      return nq;
    };

    await report(96, 'Encendiendo las luces…');
    world.sun.position.set(CAMP.x + sunDir.x * 110, campY + 1 + sunDir.y * 110, CAMP.z + sunDir.z * 110);
    world.sun.target.position.set(CAMP.x, campY + 1, CAMP.z);
    world.sun.target.updateMatrixWorld();
    world.setActiveLetter(-1);
    return world;
  };
})();