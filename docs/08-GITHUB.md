# 08 · Subir el proyecto a GitHub

Guía paso a paso para publicar **Abecedario Salvaje** (versión actual `1.2.0`)
desde `C:\wamp64\www\animacion`.

## 1. Crear el repositorio en GitHub
1. Entra en https://github.com → **New repository**.
2. Nombre: `abecedario-salvaje` (o el que prefieras).
3. Describe: *Juego 3D de mundo abierto para aprender las 27 letras del español (Android PWA + APK)*.
4. Elige **Public** o **Private** y **no marques** «Add a README / .gitignore / license» (ya existen en local).
5. Pulsa **Create repository** y copia la URL HTTPS que muestra (`https://github.com/<tu-usuario>/abecedario-salvaje.git`).

## 2. Inicializar Git y hacer el primer envío
Abre PowerShell en `C:\wamp64\www\animacion` y ejecuta:

```powershell
cd C:\wamp64\www\animacion
git init
git add .
git status                       # comprueba qué se va a subir
git commit -m "v1.2.0: Expedición del Valle Ampliado (mundo, supervivencia, fauna, clima, APK y documentación)"
git branch -M main
git remote add origin https://github.com/<tu-usuario>/abecedario-salvaje.git
git push -u origin main
```

> TuGit ya tiene configurado `user.name = juan5440` y
> `user.email = juansoto1.4.94@gmail.com`. Si GitHub te pide credenciales,
> usa un **Personal Access Token** (GitHub → Settings → Developer settings →
> Personal access tokens → *Fine-grained tokens* con permiso `Contents: Read & Write`)
> en lugar de la contraseña de la cuenta.

## 3. Etiquetar la versión y publicar el APK
```powershell
git tag -a v1.2.0 -m "Versión 1.2.0 - Expedición del Valle Ampliado"
git push origin v1.2.0
```

En la página del repo → **Releases** → **Draft a new release**:
- Choose a tag: `v1.2.0` → Release title: `v1.2.0 · Expedición del Valle Ampliado`.
- Arrastra `AbecedarioSalvaje.apk` a **Attach binaries** (así los móviles descargan
  el instalador sin tener que clonar el código).
- Pega el resumen de `CHANGELOG.md` y pulsa **Publish release**.

## 4. El botón «Descargar APK» de la portada
`.gitignore` excluye `AbecedarioSalvaje.apk` para no versionar binarios. Tienes dos opciones:

**Opción A (recomendada): descarga desde el Release**
1. En la Release publicada, copia la URL directa del asset, por ejemplo:
   `https://github.com/<tu-usuario>/abecedario-salvaje/releases/download/v1.2.0/AbecedarioSalvaje.apk`
2. Cámbiala en `index.html` en el enlace `id="btn-download-apk"` (`href="..."`).
3. `git add index.html; git commit -m "Enlace de descarga a Release v1.2.0"; git push`

**Opción B: servir el APK desde GitHub Pages**
1. Comenta la línea `AbecedarioSalvaje.apk` en `.gitignore` y haz commit del APK.
2. Activa **Settings → Pages → Build and deployment → Deploy from a branch → main / root**.
3. El botón `href="./AbecedarioSalvaje.apk"` funcionará tal cual en la URL de Pages.

> **Ya publicado:** `v1.2.0` con `AbecedarioSalvaje.apk` en https://github.com/juan5440/abecedario-salvaje/releases/tag/v1.2.0 y el botón de descarga apuntando al asset.
> Para futuras versiones puedes automatizar la Release con `powershell -NoProfile -File tools\publish-release.ps1`.

## 5. Publicar mejoras futuras (flujo recomendado)
```powershell
# 1) Haces los cambios y generas la nueva versión (actualiza VERSION, CHANGELOG y APK)
powershell -NoProfile -File tools\release.ps1 -Bump minor -Note "Descripción de la mejora"

# 2) Pruebas
powershell -NoProfile -File tools\run-tests.ps1

# 3) Commit, etiqueta y push
git add .
git commit -m "v1.2.1: descripción breve"
git tag -a v1.2.1 -m "v1.2.1"
git push origin main --tags
```
Después creas una nueva **Release** con el APK actualizado. Recuerda incrementar
`VERSION` en `sw.js` si cambiaron archivos web, para que los usuarios de la PWA
reciban la actualización offline.

## 6. Comandos útiles
```powershell
git status                       # estado de cambios
git log --oneline --graph        # historial
git diff                         # diferencias sin confirmar
git remote -v                    # repositorios remotos
git pull origin main             # traer cambios remotos
```
