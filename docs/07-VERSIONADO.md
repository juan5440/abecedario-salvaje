# 07 · Versionado y publicación de mejoras

El proyecto sigue **Versionado Semántico (SemVer 2.0.0)**: `MAJOR.MINOR.PATCH`.

| Tipo | Cuándo | Ejemplo |
| --- | --- | --- |
| `MAJOR` | Cambios incompatibles en guardado, estructura o controles esenciales | `1.2.0 → 2.0.0` |
| `MINOR` | Nuevas mecánicas, zonas, especies, modos o soporte de dispositivos | `1.2.0 → 1.3.0` |
| `PATCH` | Correcciones, ajustes de balance, textos o rendimiento | `1.2.0 → 1.2.1` |

## Fuentes de verdad
- `VERSION` — número actual en texto plano (`1.2.0`).
- `js/version.js` — `AV.VERSION` expone `major`, `minor`, `patch`, `string`, `androidCode`,
  `released`, `channel`, `name`; se muestra en la portada y la pantalla de carga.
- `package.json` → `"version"`.
- `android-app/AndroidManifest.xml` → `android:versionName` y `android:versionCode`.
- `android-app/build-apk.ps1` → lee `VERSION` y calcula automáticamente
  `versionCode = major*100000 + minor*1000 + patch` (monótono y creciente).
- `sw.js` → `VERSION` de caché (`abecedario-salvaje-v1.2.0`); **incrementarlo**
  cuando cambien archivos del shell para forzar la actualización offline.
- `CHANGELOG.md` — historial de cada versión, con sección `## [No publicado]`.

## Publicar una versión nueva
```powershell
powershell -NoProfile -File tools\release.ps1 -Bump minor -Note "Añadido: nuevo bioma y retos"
```
El script:
1. Incrementa `VERSION` según `-Bump` (`major` | `minor` | `patch`, por defecto `patch`).
2. Actualiza `js/version.js`, `package.json`, `AndroidManifest.xml` (versionCode/versionName)
   y añade la entrada fechada a `CHANGELOG.md`.
3. Recompila, firma y verifica `AbecedarioSalvaje.apk` (salvo `-NoBuild`).

Opciones: `-NoBuild` para solo actualizar archivos de versión.

## Checklist antes de liberar
- [ ] Probar con `powershell -NoProfile -File tools\run-tests.ps1` (todas las suites verdes).
- [ ] Si cambió el esquema de `localStorage`, migrar `sanitizeSave()` y subir `MAJOR`.
- [ ] Si cambiaron archivos web, subir `VERSION` en `sw.js` para renovar la caché PWA.
- [ ] Registrar la entrada en `CHANGELOG.md` (Añadido / Cambiado / Corregido).
- [ ] Ejecutar `tools\release.ps1` y comprobar `apksigner verify` + `aapt dump badging`.
- [ ] Si se usa control de versiones: `git tag vX.Y.Z` sobre el commit de la versión.
- [ ] Copiar `AbecedarioSalvaje.apk` al dispositivo / canal de distribución.

## Historial rápido
- **1.0.0** — PWA inicial: valle 3D, 27 letras, lecciones, búho, diario, mapa, audio, guardado.
- **1.1.0** — Ampliación de jugabilidad (PWA).
- **1.2.0** — Mundo 1800×1800, supervivencia, fauna, día/noche/lluvia, fuego/antorcha,
  explicación obligatoria, APK instalable, iconos de descarga, documentación y versionado.
