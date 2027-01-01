# Abecedario Salvaje · Kotlin para Android

Versión **nativa Android** del juego, escrita en **Kotlin** con renderizado 2D top-down.
No usa WebView: todo se ejecuta como app nativa con `SurfaceView` y `Canvas`.

## Requisitos de compilación

| Herramienta | Ruta esperada |
| --- | --- |
| Kotlin compiler (kotlinc) | `%TEMP%\kotlinc\bin\kotlinc.bat` |
| JDK | `C:\Users\Juan Gabriel Soto\.antigravity\...\jre\21.0.10\bin` |
| Android SDK | `C:\AndroidSdk` |
| Build tools | `C:\AndroidSdk\build-tools\35.0.0` |
| android.jar | `C:\AndroidSdk\platforms\android-35\android.jar` |
| Debug keystore | `C:\Users\Juan Gabriel Soto\.android\debug.keystore` |

### Preparar el compilador Kotlin (una sola vez)

**Opción A — kotlin-compiler-embeddable (recomendado, ~57 MB):**
```powershell
curl.exe -L -o "$env:TEMP\kotlin-compiler-embeddable.jar" ^
  https://repo1.maven.org/maven2/org/jetbrains/kotlin/kotlin-compiler-embeddable/2.0.21/kotlin-compiler-embeddable-2.0.21.jar
```

**Opción B — kotlinc completo (~80 MB):**
```powershell
curl.exe -L -o "$env:TEMP\kotlin-compiler.zip" ^
  https://github.com/JetBrains/kotlin/releases/download/v2.0.21/kotlin-compiler-2.0.21.zip
Expand-Archive "$env:TEMP\kotlin-compiler.zip" "$env:TEMP\kotlinc" -Force
```

## Compilar el APK

```powershell
powershell -NoProfile -File android-kotlin\build-apk.ps1
```

Salida: `AbecedarioSalvajeKotlin.apk` en la raíz del proyecto.

## Arquitectura

```
android-kotlin/
├── AndroidManifest.xml          # Manifest (landscape, fullscreen)
├── build-apk.ps1                # Script de compilación manual (sin Gradle)
├── res/
│   ├── layout/activity_main.xml # Contenedor FrameLayout
│   ├── values/strings.xml       # Nombre de la app
│   └── drawable/ic_launcher.xml # Icono vectorial
│   └── mipmap-hdpi/ic_launcher.png
└── src/com/abecedariosalvaje/game/
    ├── MainActivity.kt          # Activity principal (fullscreen)
    ├── GameView.kt              # SurfaceView: bucle, render 2D, entrada táctil
    ├── GameEngine.kt            # Motor: mundo, física, IA, supervivencia, crafting
    ├── Entities.kt              # Letras, recursos, animales, supervivencia, inventario
    └── Joystick.kt              # Joystick virtual + botones táctiles
```

## Mecánicas

- **27 santuarios** de letras dispersos por el mundo (5000×5000 px)
- **Supervivencia**: vida, energía, hambre y sed
- **Recursos**: hierba (120), leña (150), manantiales (50), frutas (100)
- **Fauna**: 33 animales (3 especies de presas + 3 de depredadores)
- **Ciclo día/noche** de 20 min (10 día + 10 noche) con colores dinámicos
- **Fogata** (2 leña) que ahuyenta depredadores, **antorcha** (2 leña + 1 hierba)
- **Combate**: `F` hace huir a los animales sin recibir daño
- **Joystick virtual** + botones E/F/RUN + HUD completo

## Controles táctiles

| Zona | Acción |
| --- | --- |
| Joystick izquierdo | Mover personaje |
| Botón **E** | Interactuar (letras, recursos, fogata) |
| Botón **F** | Atacar / repeler animales |
| Botón **RUN** | Correr (gasta energía) |
| Botón 🔥 | Encender/prender fogata |
| Botón 🕯️ | Antorcha (fabricar/usar) |
| Botón 🎒 | Abrir mochila |
| Botón ⏸ | Pausa |
