/* ============================================================
   ABECEDARIO SALVAJE · Datos del juego
   Letras del español (27, incluida la Ñ), vocabulario, datos
   curiosos y ubicaciones de los santuarios en el valle.
   ============================================================ */
(function () {
  'use strict';
  const AV = (window.AV = window.AV || {});

  AV.LETTERS = [
    {
      letter: 'A', lower: 'a', name: 'a', word: 'Árbol', upper: 'ÁRBOL', emoji: '🌳',
      fact: 'Los árboles nos dan sombra, oxígeno y hogar para muchos animales.',
      site: 'Prado del Alba', x: -378, z: 555
    },
    {
      letter: 'B', lower: 'b', name: 'be', word: 'Búho', upper: 'BÚHO', emoji: '🦉',
      fact: 'El búho tiene ojos muy grandes y vuela en silencio por la noche.',
      site: 'Linde del Bosque', x: -588, z: 672
    },
    {
      letter: 'C', lower: 'c', name: 'ce', word: 'Colibrí', upper: 'COLIBRÍ', emoji: '🐦',
      fact: 'El colibrí bate sus alas tan rápido que puede quedarse quieto en el aire.',
      site: 'Mirador del Oeste', x: -739, z: 453
    },
    {
      letter: 'D', lower: 'd', name: 'de', word: 'Delfín', upper: 'DELFÍN', emoji: '🐬',
      fact: 'Los delfines son mamíferos muy inteligentes y se comunican con silbidos.',
      site: 'Robledal Antiguo', x: -597, z: 345
    },
    {
      letter: 'E', lower: 'e', name: 'e', word: 'Elefante', upper: 'ELEFANTE', emoji: '🐘',
      fact: 'El elefante es el animal terrestre más grande y usa su trompa como una mano.',
      site: 'Prado Esmeralda', x: -261, z: 399
    },
    {
      letter: 'F', lower: 'f', name: 'efe', word: 'Flor', upper: 'FLOR', emoji: '🌺',
      fact: 'Las flores atraen a las abejas y mariposas, y perfuman todo el valle.',
      site: 'Puente del Sur', x: 243, z: 609
    },
    {
      letter: 'G', lower: 'g', name: 'ge', word: 'Gato', upper: 'GATO', emoji: '🐈',
      fact: 'El gato camina en silencio y tiene un oído tan fino que oye tus pasos.',
      site: 'Colinas Doradas', x: 567, z: 663
    },
    {
      letter: 'H', lower: 'h', name: 'hache', word: 'Hoja', upper: 'HOJA', emoji: '🍃',
      fact: 'La H no tiene sonido en español, pero se escribe en Hoja. ¡Es muda!',
      site: 'Balcón del Valle', x: 731, z: 446
    },
    {
      letter: 'I', lower: 'i', name: 'i', word: 'Iguana', upper: 'IGUANA', emoji: '🦎',
      fact: 'La iguana es un reptil que disfruta tomando el sol sobre las rocas.',
      site: 'Cañada de las Flores', x: 546, z: 261
    },
    {
      letter: 'J', lower: 'j', name: 'jota', word: 'Jaguar', upper: 'JAGUAR', emoji: '🐆',
      fact: 'El jaguar es el felino más grande de América y un excelente nadador.',
      site: 'Bosque de las Luces', x: 252, z: 369
    },
    {
      letter: 'K', lower: 'k', name: 'ka', word: 'Koala', upper: 'KOALA', emoji: '🐨',
      fact: 'El koala duerme hasta veinte horas al día y se alimenta de hojas de eucalipto.',
      site: 'Senda de los Pinos', x: -189, z: 231
    },
    {
      letter: 'L', lower: 'l', name: 'ele', word: 'Luna', upper: 'LUNA', emoji: '🌙',
      fact: 'La Luna gira alrededor de la Tierra e ilumina nuestras noches.',
      site: 'Claro de Luna', x: -471, z: 177
    },
    {
      letter: 'M', lower: 'm', name: 'eme', word: 'Mariposa', upper: 'MARIPOSA', emoji: '🦋',
      fact: 'La mariposa empieza su vida como oruga y después estrena unas alas llenas de color.',
      site: 'Risco del Águila', x: -723, z: 219
    },
    {
      letter: 'N', lower: 'n', name: 'ene', word: 'Nube', upper: 'NUBE', emoji: '☁️',
      fact: 'Las nubes están hechas de diminutas gotas de agua que flotan en el aire.',
      site: 'Fuente Fría', x: -693, z: -126
    },
    {
      letter: 'Ñ', lower: 'ñ', name: 'eñe', word: 'Ñandú', upper: 'ÑANDÚ', emoji: '🪶',
      fact: 'El ñandú es un ave sudamericana que corre muy rápido y no puede volar.',
      site: 'Cueva del Eco', x: -462, z: -273
    },
    {
      letter: 'O', lower: 'o', name: 'o', word: 'Oso', upper: 'OSO', emoji: '🐻',
      fact: 'El oso tiene un olfato extraordinario y adora la miel y los frutos del bosque.',
      site: 'Puente del Norte', x: 117, z: -495
    },
    {
      letter: 'P', lower: 'p', name: 'pe', word: 'Pez', upper: 'PEZ', emoji: '🐟',
      fact: 'Los peces respiran bajo el agua a través de sus branquias.',
      site: 'Valle Alto', x: 336, z: -651
    },
    {
      letter: 'Q', lower: 'q', name: 'cu', word: 'Quetzal', upper: 'QUETZAL', emoji: '🦜',
      fact: 'El quetzal es un ave sagrada de América con plumas verdes muy brillantes.',
      site: 'Cumbre de los Susurros', x: 588, z: -621
    },
    {
      letter: 'R', lower: 'r', name: 'erre', word: 'Río', upper: 'RÍO', emoji: '🏞️',
      fact: 'El río lleva agua dulce desde las montañas y da vida a todo el valle.',
      site: 'Atalaya del Este', x: 723, z: -387
    },
    {
      letter: 'S', lower: 's', name: 'ese', word: 'Sol', upper: 'SOL', emoji: '☀️',
      fact: 'El Sol es nuestra estrella y nos regala luz y calor todos los días.',
      site: 'Jardín de Niebla', x: 471, z: -243
    },
    {
      letter: 'T', lower: 't', name: 'te', word: 'Tortuga', upper: 'TORTUGA', emoji: '🐢',
      fact: 'La tortuga lleva su caparazón a todas partes y puede vivir muchísimos años.',
      site: 'Arroyo de las Tortugas', x: 450, z: -450
    },
    {
      letter: 'U', lower: 'u', name: 'u', word: 'Uva', upper: 'UVA', emoji: '🍇',
      fact: 'Las uvas crecen en racimos y se convierten en pasas o en mosto.',
      site: 'Ladera del Sol', x: 567, z: -51
    },
    {
      letter: 'V', lower: 'v', name: 'uve', word: 'Volcán', upper: 'VOLCÁN', emoji: '🌋',
      fact: 'Un volcán es una montaña que puede expulsar lava y ceniza.',
      site: 'Encrucijada', x: 345, z: 42
    },
    {
      letter: 'W', lower: 'w', name: 'uve doble', word: 'Wafle', upper: 'WAFLE', emoji: '🧇',
      fact: 'El wafle es una galleta crujiente con cuadraditos. Su nombre empieza con la letra W.',
      site: 'Arboleda Alta', x: 201, z: 101
    },
    {
      letter: 'X', lower: 'x', name: 'equis', word: 'Xilófono', upper: 'XILÓFONO', emoji: '🎵',
      fact: 'El xilófono suena cuando golpeamos sus láminas de madera con baquetas.',
      site: 'Rincón de los Helechos', x: -168, z: 17
    },
    {
      letter: 'Y', lower: 'y', name: 'ye', word: 'Yate', upper: 'YATE', emoji: '🛥️',
      fact: 'El yate es una embarcación elegante que navega con el viento o con un motor.',
      site: 'Pozo de Luz', x: -387, z: 17
    },
    {
      letter: 'Z', lower: 'z', name: 'zeta', word: 'Zorro', upper: 'ZORRO', emoji: '🦊',
      fact: 'El zorro es astuto y curioso, y tiene una cola muy peluda que lo abriga.',
      site: 'Vuelta del Sendero', x: -555, z: -42
    }
  ];

  // Campamento base del explorador.
  AV.CAMP = { x: -209, z: 540 };

  // Puentes sobre el río (el eje X se calcula a partir del cauce).
  AV.BRIDGE_Z = [468, 59, -390];
  AV.BRIDGE_HALF = 45;

  AV.WORLD = {
    size: 1800,
    half: 900,
    waterY: 1.0,
    bridgeY: 3.12,
    walkLimit: 820,
    shrineFlatR: 7,
    shrineBlendR: 14,
    campFlatR: 11,
    campBlendR: 20
  };

  // ---------- Utilidades matemáticas ----------
  AV.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  AV.lerp = (a, b, t) => a + (b - a) * t;
  AV.smoothstep = (a, b, x) => {
    const t = AV.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  AV.dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
  AV.angleDelta = (a, b) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  AV.lerpAngle = (a, b, t) => a + AV.angleDelta(a, b) * t;
  AV.escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  // Generador pseudoaleatorio determinista (mismo mundo en cada partida).
  AV.mulberry32 = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  AV.QUIZ_GROUPS = 5; // un reto del Búho cada 5 letras (hasta 25)
})();