# 03 · Arquitectura

## Modelo general
Aplicación web clásica (ES5/ES6 en IIFEs, sin bundler) sobre **Three.js r150** (`vendor/three.min.js`),
empaquetada como **PWA** y como **APK WebView** para Android. Los sistemas se comunican
por un objeto global `window.AV` y `window.__AVGAME` (API de depuración).

```
index.html
├── css/styles.css          Interfaz base, HUD, modales, responsive
├── css/gameplay.css        Supervivencia, acciones y paneles ampliados
├── js/version.js           AV.VERSION (SemVer, sincronizado con VERSION)
├── js/data.js              AV.LETTERS (27), AV.CAMP, AV.WORLD, BRIDGE_Z, utilidades
├── js/audio.js             AV.AudioEngine (Web Audio procedural + voz)
├── js/player.js            AV.createExplorer (machete) y AV.createOwl
├── js/world.js             AV.buildWorld: terreno, río, puentes, bosque, santuarios
├── js/gameplay.js          AV.Gameplay: acciones, supervivencia, recursos, inventario, misiones, minijuegos
├── js/atmosphere.js        AV.Atmosphere: día/noche, luna, lluvia, transiciones suaves
├── js/wildlife.js          AV.Wildlife: 30 animales con IA y 48 obstáculos
└── js/game.js              Orquestador: estados, cámara, entrada, bucle, modales, guardado
```

## Flujo de datos
1. `init()` crea `WebGLRenderer`, cámara, `AudioEngine`, carga `AV.buildWorld(renderer, quality, onProgress)`,
   crea el explorador y el búho, e inicializa `AV.Gameplay`, `AV.Wildlife` y `AV.Atmosphere`.
2. `frame(now)` (bucle `requestAnimationFrame`): calcula `dt`, actualiza `updatePlaying()` o
   cámara del menú, llama `world.update()`, `AV.Atmosphere.update()` y `renderer.render()`.
3. `updatePlaying()` procesa entrada (WASD, joystick, Shift, C, Espacio, Q, F...),
   colisiones (`world.canStand`, `world.collidesAt`), animación del explorador,
   `AV.Gameplay.update()` (supervivencia, fuego/antorcha, fauna, misiones) y HUD.
4. `AV.Gameplay` recibe un contexto por paso con `player`, `world`, `explorer`, `audio`,
   `isPlaying`, `onModalChange`, `addPoints`, `persist`, `respawn`.

## Estados
`cargando` → `menu` → `jugando` ⇄ `modal` (lección, quiz, mapa, diario, pausa,
mochila, misiones, palabras, reto, confirmación, ceremonia final).
Las **lecciones nuevas**, el **quiz** y la **ceremonia final** no se pueden cerrar
hasta completarlos.

## Guardado
`localStorage['abecedario-salvaje-v1']` (versión de esquema `1`):
```json
{
  "version": 1, "collected": 0, "points": 0, "quizDone": 0, "quizCorrect": 0,
  "quizQuestions": 0, "time": 0, "finished": false,
  "player": { "x": 0, "z": 0, "camYaw": 0, "camPitch": 0.34 },
  "settings": { "sound": true, "voice": true, "quality": "auto" },
  "gameplay": { "health": 100, "energy": 100, "hunger": 100, "thirst": 100,
                "level": 1, "xp": 0, "inventory": {}, "stats": {},
                "missionsDone": [], "wordProgress": {} }
}
```
`sanitizeSave()` valida y acota todos los campos; se guarda cada 6 s, al pausar,
al ocultar la pestaña y al salir (`pagehide`).

## Calidad y rendimiento
`resolveQuality('auto'|'high'|'medium'|'low')` ajusta pixel ratio, tamaño de sombras,
segmentos del terreno, árboles, hierba y flores. Vegetación y detalles usan
`THREE.InstancedMesh`; los colisionadores viven en una rejilla de celdas de 6 m.

## Android (`android-app/`)
`MainActivity` es un `Activity` a pantalla completa con `WebView` cargando
`file:///android_asset/index.html` (DOM Storage activado para el guardado,
aceleración por hardware, orientación libre, `largeHeap`, soporte small→xlarge).
Ver [04 · Instalación](04-INSTALACION.md).
