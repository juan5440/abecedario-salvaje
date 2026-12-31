# Instalador Android · Abecedario Salvaje

`AbecedarioSalvaje.apk` (en la raíz del proyecto) es un APK **firmado y verificado**
que incluye el juego completo para **teléfonos y tabletas Android 7.0+ (API 24)**
y funciona **sin conexión** (todos los archivos van dentro del APK).

## Características de adaptación
- Soporta pantallas `small`, `normal`, `large` y `xlarge` (móviles y tabletas) con densidad automática.
- Orientación libre (`unspecified`): se adapta a vertical y horizontal al girar el dispositivo.
- Pantalla completa inmersiva con área segura, joystick y botones táctiles, y diseño responsive.
- Aceleración por hardware y `largeHeap` para el mundo 3D; guardado local (DOM Storage) y audio Web.
- Icono adaptativo por densidad (mdpi → xxxhdpi).

## Instalar en el dispositivo
1. Copia `AbecedarioSalvaje.apk` al teléfono o tableta (USB, WhatsApp, correo…).
2. Ábrelo y permitir **«Instalar aplicaciones desconocidas»** cuando Android lo pida.
3. Pulsa **Instalar** y abre **Abecedario Salvaje**.

> El APK está firmado con el keystore de depuración de Android (`debug.keystore`),
> válido para instalar directamente. Para publicarlo en Google Play, reemplaza el
> keystore en `build-apk.ps1` por uno propio de lanzamiento.

## Recompilar tras cambios en el juego
```powershell
powershell -NoProfile -File android-app\build-apk.ps1
```
El script copia `index.html`, `css/`, `js/`, `vendor/`, `assets/`, `manifest.webmanifest`
y `sw.js` a `android-app/assets/`, compila `MainActivity.java`, genera `classes.dex`,
enlaza recursos con `aapt2`, alinea con `zipalign`, firma con `apksigner` y verifica
el resultado en `../AbecedarioSalvaje.apk`.

## Alternativa PWA (sin APK)
Desde Chrome en Android: abre `http://<tu-ip>:8099/index.html` → menú ⋮ →
**«Instalar aplicación» / «Añadir a pantalla de inicio»**. El `manifest.webmanifest`
y el `service worker` permiten jugar también offline.
