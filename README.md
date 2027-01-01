# Abecedario Salvaje · La expedición de las 27 letras

Juego 3D de mundo abierto, supervivencia y aprendizaje del abecedario español
(A–Z + Ñ) para **teléfonos y tabletas Android** y navegador (PWA offline).

**Versión actual:** `1.3.0` · *Kotlin nativo para Android* · 31/12/2026 · [![Licencia: Apache-2.0-NC](https://img.shields.io/badge/License-Apache--2.0--NC-blue.svg)](LICENSE)

---

## Inicio rápido
- **APK en el dispositivo:** copia [`AbecedarioSalvajeKotlin.apk`](AbecedarioSalvajeKotlin.apk) (**Kotlin nativo, recomendado para móviles y tabletas**) o [`AbecedarioSalvaje.apk`](AbecedarioSalvaje.apk) (WebView, solo teléfonos) al dispositivo, permite «Instalar aplicaciones desconocidas» y abre *Abecedario Salvaje*. Funcionan sin internet.
- **Desde la web (PWA):** `node serve.js` → `http://localhost:8099/index.html` → menú ⋮ de Chrome → *Instalar aplicación*.
- **Descarga desde la portada:** botón «Descargar APK (móvil/tableta)» junto a «Documentación».

## Qué incluye
- **Valle 3D de 1800×1800 m**: relieve, río navegable solo por 3 puentes, montañas infranqueables, 2200 árboles y 417 recursos interactivos.
- **27 santuarios** separados ≥156 m, cada uno con letra 3D, haz dorado, lección obligatoria, voz y dato curioso.
- **Supervivencia**: vida, energía, hambre, sed, inventario, fabricación y fogata del campamento.
- **Acciones**: caminar, correr, saltar, agacharse, esquivar, atacar con machete, recoger y defenderte.
- **Fauna viva**: 30 animales (16 presas que huyen, 14 depredadores que persiguen y atacan, más peligrosos de noche) y 48 obstáculos naturales.
- **Día/noche y clima**: 10 min de día + 10 min de noche, luna visible, lluvia breve (~1 min) con transiciones suaves, antorcha, fogata que ahuyenta animales y campamento para dormir.
- **Progresión**: 6 misiones, XP, niveles, rangos, minijuegos de letras y **modo Maestro del Abecedario** al completar 27/27 (formar palabras por letra esquivando peligros).

## Documentación
| Guía | Contenido |
| --- | --- |
| [01 · Controles](docs/01-CONTROLES.md) | Teclado, táctil, botones y atajos |
| [02 · Jugabilidad](docs/02-JUGABILIDAD.md) | Sistemas, reglas y progresión detallados |
| [03 · Arquitectura](docs/03-ARQUITECTURA.md) | Estructura de archivos y flujo de datos |
| [04 · Instalación](docs/04-INSTALACION.md) | APK, PWA, servidor, compilación y firma |
| [05 · Herramientas](docs/05-HERRAMIENTAS.md) | Programas, versiones, rutas y comandos |
| [06 · Pruebas](docs/06-PRUEBAS.md) | Suites de Playwright y verificación |
| [07 · Versionado](docs/07-VERSIONADO.md) | SemVer, `release.ps1` y checklist de publicación |
| [08 · Subir a GitHub](docs/08-GITHUB.md) | Paso a paso: repo, commit, etiqueta `v1.2.0` y Release del APK |
| [Registro de cambios](CHANGELOG.md) | Historial de versiones |

## Herramientas de desarrollo
`tools/generate-icons.js` · `tools/build-apk.ps1` · `tools/release.ps1` · `tools/run-tests.ps1` · `android-kotlin/build-apk.ps1` (APK Kotlin nativo) — ver [tools/README.md](tools/README.md).

## Licencia
Este proyecto se distribuye bajo **Apache License 2.0 + término adicional no comercial**  
([LICENSE](LICENSE) y [NOTICE](NOTICE), amparado en la Sección 7 de Apache 2.0):

- **Permitido:** uso personal, educativo, docente, divulgativo, de investigación y distribución sin fines comerciales, modificar y compartir conservando el aviso de copyright, LICENSE y NOTICE.
- **Prohibido:** venta, monetización, publicidad, suscripciones o cualquier explotación comercial sin autorización escrita del titular (Copyright © 2026 Juan Gabriel Soto / juan5440).
- Apache 2.0 por sí sola **sí permite** uso comercial; la restricción adicional se añade explícitamente para este proyecto, por lo que **no es la licencia Apache 2.0 estándar** (identificador: `Apache-2.0-NC`).

Código, geometría, texturas, audio e iconos propios generados proceduralmente.
Componentes de terceros conservan sus licencias: **Three.js** (`vendor/three.min.js`, MIT) y **Cinzel / Nunito Sans** (`assets/fonts/`, SIL Open Font License 1.1).

**[![Licencia: Apache-2.0 + No Comercial](https://img.shields.io/badge/License-Apache--2.0--NC-orange.svg)](LICENSE)**
