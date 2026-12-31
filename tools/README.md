# Herramientas y scripts (`tools/`)

| Archivo | Función |
| --- | --- |
| `generate-icons.js` | Genera todos los PNG de iconos de la app y de descarga desde `assets/icons/*.source.svg` usando Sharp |
| `build-apk.ps1` | Atajo que llama a `android-app/build-apk.ps1` (lee `VERSION`, compila, alinea, firma y verifica el APK) |
| `release.ps1` | Publica una nueva versión SemVer: actualiza `VERSION`, `js/version.js`, `package.json`, `AndroidManifest.xml`, `CHANGELOG.md` y recompila el APK |
| `run-tests.ps1` | Ejecuta las 9 suites de Playwright contra `http://localhost:8099/index.html` |

Ejemplos:
```powershell
node tools\generate-icons.js
powershell -NoProfile -File tools\build-apk.ps1
powershell -NoProfile -File tools\run-tests.ps1
powershell -NoProfile -File tools\release.ps1 -Bump patch -Note "Corrección menor"
```

Catálogo detallado de programas, versiones y rutas: [`docs/05-HERRAMIENTAS.md`](../docs/05-HERRAMIENTAS.md).
Política de versiones: [`docs/07-VERSIONADO.md`](../docs/07-VERSIONADO.md).
