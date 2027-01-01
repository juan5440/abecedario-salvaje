# Registro de cambios · Abecedario Salvaje

Todas las versiones siguen [Versionado Semántico](docs/07-VERSIONADO.md) (`MAJOR.MINOR.PATCH`).
El número actual está en `VERSION` y en `js/version.js`.

## [1.3.0] - 2026-12-31 · *Kotlin nativo para Android*
### Añadido
- **Recreación completa del juego en Kotlin nativo** (`android-kotlin/`): sin WebView, renderizado 2D top-down con SurfaceView + Canvas.
- **Joystick virtual táctil** + botones E (interactuar), F (atacar) y RUN (correr).
- **Mundo 5000×5000 px** con 27 santuarios de letras, 420 recursos (120 hierba, 150 leña, 50 agua, 100 fruta) y 33 animales (6 especies).
- **Supervivencia completa**: vida, energía, hambre, sed, niveles XP, fabricación (fogata, antorcha, vendaje).
- **Ciclo día/noche de 20 min** con transiciones de color dinámicas.
- **Animales huyen al atacar** sin causar daño al jugador (mecánica v1.2.1).
- **HUD completo**: barras de estado, nivel/XP, letras encontradas, hora, indicadores de fogata/antorcha.
- **Build script manual** (`build-apk.ps1`): kotlinc → d8 → aapt2 → zipalign → apksigner (sin Gradle).
- **App idéntica en tabletas**: soporte supports-screens completo, orientación landscape, pantalla completa.

## [1.2.1] - 2026-12-31
### Cambios
- Más recursos, animales que huyen al atacar y ajustes de inventario

## [No publicado]
- Cambio de licencia a **Apache License 2.0 + término adicional no comercial** (`LICENSE`, `NOTICE`): uso personal/educativo permitido, uso comercial prohibido.
- Plantilla para próximas mejoras.

## [1.2.0] — 2026-12-31 · *Expedición del Valle Ampliado*
### Añadido
- **Instalador Android** (`AbecedarioSalvaje.apk`): APK firmado y verificado para móviles y tabletas (API 24–35), offline, orientación libre, aceleración por hardware y `largeHeap`; proyectable con `android-app/build-apk.ps1`.
- **Iconos de descarga** (`assets/icons/download*.png`, `download.source.svg`) y botón «Descargar APK» + «Documentación» en el menú principal.
- **Documentación completa**: `README.md`, `docs/01`–`docs/07`, `CHANGELOG.md` y catálogo de herramientas.
- **Sistema de versionado**: `VERSION`, `js/version.js`, versión visible en portada/carga y `tools/release.ps1` para publicar nuevas versiones.
- **Explicación obligatoria de letras**: al descubrir una letra no se puede salir hasta terminar la explicación (bloqueo de Escape/Enter/Espacio/fondo y botón deshabilitado con cuenta atrás).
- **Ciclo día/noche de 10 min + 10 min**, **lluvia de ~1 min** cada ~7 min con transiciones suaves, **luna visible** y luz lunar.
- **Antorcha (T)** fabricable (2 leña + 1 hierba), **fogata (G)** que ahuyenta animales, y **campamento para dormir (H)** durante la noche o la lluvia.
- **Machete** al atacar (`F`), botones de agacharse y correr corregidos, **montañas infranqueables**, **recolección de agua del río (`E`)**.
- **Mundo 1800×1800 m**, letras a ≥156 m entre sí, 2200 árboles y 417 recursos (80 frutos, 90 bayas, 95 hierbas, 110 leñas, 42 manantiales).
- Supervivencia (vida/energía/hambre/sed), inventario y fabricación, 30 animales con IA (presas y 14 depredadores, más peligrosos de noche), 48 obstáculos, 6 misiones, niveles/rangos, minijuegos de letras y **modo Maestro del Abecedario** tras 27/27.

### Corregido
- Superposición de `#action-buttons` sobre `#actions` que bloqueaba «Correr» y «Agachar».
- El estado de teclado sobrescribía el estado del botón de agacharse.
- Santuario de la T compartía ubicación con la S (ahora «Arroyo de las Tortugas»).
- `AV.Gameplay.state` / `G.ctx.scene`: accesos internos corregidos en fauna, clima y fuego.

## [1.1.0] — 2026-12-30 · *Jugabilidad ampliada (PWA)*
### Añadido
- Mundo 1200×1200, recursos interactivos, inventario, guardianes de fauna, misiones y modo Maestro (versión intermedia de desarrollo).

## [1.0.0] — 2026-12-27 · *Entrega inicial*
### Añadido
- Valle 3D procedural con río, puentes y campamento; 27 letras A–Z + Ñ con santuarios, lecciones, pronunciación, retos del búho, diario, mapa, minimapa, audio procedural, guardado local, controles táctiles y PWA instalable.
