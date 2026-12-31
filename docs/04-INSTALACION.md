# 04 · Instalación y distribución

## APK Android (móviles y tabletas)
Archivo listo: [`AbecedarioSalvaje.apk`](../AbecedarioSalvaje.apk) · `com.abecedariosalvaje.game` ·
Android 7.0+ (API 24–35) · firmado con `debug.keystore` · funciona sin conexión.

1. Copia el APK al dispositivo (USB, WhatsApp, correo o descárgalo desde la portada del juego).
2. Ábrelo y acepta **«Instalar aplicaciones desconocidas»**.
3. Pulsa **Instalar** y abre **Abecedario Salvaje**.

> Para distribuir en Google Play, sustituye `$KEYSTORE` en `android-app/build-apk.ps1`
> por un keystore propio de lanzamiento y usa `apksigner` con esa clave.

### Recompilar el APK tras cambios
```powershell
powershell -NoProfile -File tools\build-apk.ps1
```
El script lee `VERSION`, copia el juego a `android-app/assets/`, compila Java → DEX,
enlaza recursos con `aapt2`, añade `classes.dex`, alinea, firma y verifica.

## PWA (navegador / instalación web)
```powershell
node serve.js            # http://localhost:8099/index.html
```
En Chrome/Android: menú ⋮ → **«Instalar aplicación»** o «Añadir a pantalla de inicio».
`manifest.webmanifest` (`display: standalone`, `orientation: any`, iconos 192/512 y
maskable 512) y `sw.js` (caché del shell completo) permiten jugar offline.

## Iconos
Fuentes SVG en `assets/icons/icon.source.svg`, `icon-maskable.source.svg` y
`download.source.svg`; PNG generados con `node tools/generate-icons.js`:
`icon-512.png`, `icon-192.png`, `apple-touch-icon.png`, `icon-maskable-512.png`,
`favicon-32.png`, `download-24.png`, `download-48.png`, `download-96.png`,
`download-badge-192.png`. Los iconos de launcher del APK se copian por densidad
en `android-app/res/mipmap-*/ic_launcher.png`.

## Solución de problemas
| Síntoma | Solución |
| --- | --- |
| Android bloquea la instalación | Activar «Instalar apps desconocidas» para el explorador/gestor de archivos |
| «Error al analizar el paquete» | Comprobar Android ≥ 7.0 y que el APK no esté corrupto (`apksigner verify`) |
| El juego no guarda | Verificar que no se usa modo incógnito; en APK se requiere `domStorageEnabled` (ya activado) |
| Sin sonido | Comprobar permisos de audio y el interruptor de sonido en Pausa |
| Rendimiento bajo en móvil | Ajustar calidad a Media/Baja en Pausa |
