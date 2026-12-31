# 05 · Herramientas utilizadas

Catálogo completo del entorno, versiones, rutas y comandos empleados para
desarrollar, modelar, probar, empaquetar y versionar este proyecto.

## Entorno base
| Herramienta | Versión | Ruta / Uso |
| --- | --- | --- |
| Node.js | v26.13.1 | `node` / `node serve.js`, scripts de generación y pruebas |
| PowerShell | 5.1 | Scripts `tools/*.ps1`, `android-app/build-apk.ps1` |
| Google Chrome | instalado en `C:\Program Files\Google\Chrome\Application\chrome.exe` | Navegador de pruebas y PWA |
| Playwright Core | en `C:\Users\Juan Gabriel Soto\AppData\Local\Temp\opencode\av-tools\node_modules\playwright-core` | Suites automatizadas de navegador |
| Sharp | en `...\av-tools\node_modules\sharp` | Rasterizado de SVG → PNG de iconos |
| WAMP64 | `C:\wamp64\www\animacion` | Directorio de trabajo del proyecto |

## Gráficos y web
| Herramienta | Versión | Uso |
| --- | --- | --- |
| Three.js | `vendor/three.min.js` (r150-compatible) | Render 3D, luces, sombras, `InstancedMesh`, Web Audio del juego aparte |
| Cinzel & Nunito Sans | `assets/fonts/*.woff2` | Tipografías de interfaz y letras 3D |
| Bob (`Bndrwe/bob`) | 1.4 (`C:\Users\Juan Gabriel Soto\Downloads\bob-windows-x86_64.exe`) | **Motor de modelado 3D**: se usó para generar los GLB del proyecto de fases (`forest-survival-abc`, cancelado y eliminado a petición). No forma parte del build actual. |
| PWA (Service Worker + Manifest) | `sw.js`, `manifest.webmanifest` | Instalación web y caché offline |

## Compilación Android (APK)
| Herramienta | Versión | Ruta |
| --- | --- | --- |
| JDK / JRE Temurin | 21.0.10 LTS | `C:\Users\Juan Gabriel Soto\.antigravity\extensions\redhat.java-1.54.0-win32-x64\jre\21.0.10-win32-x86_64\bin` (`javac.exe`, `java.exe`) |
| Android SDK Platform | android-35 | `C:\AndroidSdk\platforms\android-35\android.jar` |
| Android SDK Build-Tools | 35.0.0 | `C:\AndroidSdk\build-tools\35.0.0` (`aapt2.exe`, `aapt.exe`, `d8.bat`, `zipalign.exe`, `apksigner.bat`, `dexdump.exe`) |
| Debug keystore | `androiddebugkey` | `C:\Users\Juan Gabriel Soto\.android\debug.keystore` (clave `android`) |
| 7-Zip | instalado | `C:\Program Files\7-Zip\7z.exe` (añade `classes.dex` al APK) |

## Comandos de referencia
```powershell
# Servidor local
node serve.js                              # http://localhost:8099/index.html

# Iconos
node tools/generate-icons.js

# APK
powershell -NoProfile -File tools\build-apk.ps1

# Pruebas automatizadas
powershell -NoProfile -File tools\run-tests.ps1

# Publicar nueva versión (SemVer) + recompilar APK
powershell -NoProfile -File tools\release.ps1 -Bump minor -Note "Descripción del cambio"
```

## Notas
- El proyecto no usa bundler ni dependencias npm en runtime: todo se sirve como archivos estáticos,
  lo que permite que el mismo código funcione en el servidor local, la PWA y el WebView del APK.
- `forest-survival-abc/` (FASE 1–7) y sus scripts de Bob fueron **eliminados**; este catálogo
  conserva el registro histórico de la herramienta Bob por si se reutiliza en el futuro.
