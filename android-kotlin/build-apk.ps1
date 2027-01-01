# Compila el APK de Abecedario Salvaje (versión Kotlin nativa para Android).
# Requiere: JDK, Android SDK build-tools y la caché de Gradle con los jars de Kotlin 2.0.21
# (kotlin-compiler-embeddable, kotlin-stdlib, kotlin-script-runtime, kotlinx-coroutines-core-jvm).
# Uso: powershell -NoProfile -File android-kotlin\build-apk.ps1
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$proj = Join-Path $root 'android-kotlin'

# ---- Herramientas ----
$JDK = 'C:\Users\Juan Gabriel Soto\.antigravity\extensions\redhat.java-1.54.0-win32-x64\jre\21.0.10-win32-x86_64\bin'
$env:JAVA_HOME = Split-Path $JDK
$env:PATH = "$JDK;$env:PATH"
$SDK = 'C:\AndroidSdk'
$BT = Join-Path $SDK 'build-tools\35.0.0'
$ANDROID_JAR = Join-Path $SDK 'platforms\android-35\android.jar'
$KEYSTORE = 'C:\Users\Juan Gabriel Soto\.android\debug.keystore'

# ---- Kotlin compiler (desde la caché local de Gradle; sin descargas) ----
$KC_EMBED      = Join-Path $env:TEMP 'kotlin-compiler-embeddable.jar'
$KOTLIN_STDLIB = Join-Path $env:TEMP 'kotlin-stdlib.jar'
$KSCRIPT_RT    = Join-Path $env:TEMP 'kotlin-script-runtime.jar'
$KX_COROUTINES = Join-Path $env:TEMP 'kotlinx-coroutines-core-jvm.jar'
$TROVE4J       = Join-Path $env:TEMP 'trove4j.jar'
$JB_ANNOT      = Join-Path $env:TEMP 'jetbrains-annotations.jar'
$GCACHE        = 'C:\Users\Juan Gabriel Soto\.gradle\caches\modules-2\files-2.1'

function Copy-FromGradleCache([string]$Pattern, [string]$Dest) {
    if (Test-Path $Dest) { return $true }
    $hit = Get-ChildItem $GCACHE -Recurse -Filter $Pattern -File -ErrorAction SilentlyContinue |
        Sort-Object Length -Descending | Select-Object -First 1
    if ($hit) { Copy-Item $hit.FullName $Dest -Force; return $true }
    return $false
}

if (-not (Copy-FromGradleCache 'kotlin-compiler-embeddable-2.0.21.jar' $KC_EMBED)) {
    throw "kotlin-compiler-embeddable-2.0.21.jar no encontrado (ni en TEMP ni en la cache de Gradle)."
}
if (-not (Copy-FromGradleCache 'kotlin-stdlib-2.0.21.jar' $KOTLIN_STDLIB)) {
    throw "kotlin-stdlib-2.0.21.jar no encontrado (ni en TEMP ni en la cache de Gradle)."
}
[void](Copy-FromGradleCache 'kotlin-script-runtime-2.0.21.jar' $KSCRIPT_RT)
[void](Copy-FromGradleCache 'kotlinx-coroutines-core-jvm-1.9.0.jar' $KX_COROUTINES)
[void](Copy-FromGradleCache 'trove4j-1.0.20200330.jar' $TROVE4J)
[void](Copy-FromGradleCache 'annotations-13.0.jar' $JB_ANNOT)

# Classpath JVM del compilador (embeddable necesita stdlib, script-runtime, coroutines,
# trove4j y las anotaciones de JetBrains para emitir @NotNull/@Nullable)
$KC_CP = @($KC_EMBED, $KOTLIN_STDLIB, $KSCRIPT_RT, $KX_COROUTINES, $TROVE4J, $JB_ANNOT) | Where-Object { Test-Path $_ }
$KC_CP_STR = $KC_CP -join ';'
Write-Host ("0/8 Compilador Kotlin listo (classpath: {0} jars)" -f $KC_CP.Count)

# ---- Directorios de trabajo ----
$work = Join-Path $proj 'build'
$obj  = Join-Path $work 'obj'
$dex  = Join-Path $work 'dex'
$res  = Join-Path $work 'res'
$gen  = Join-Path $work 'gen'
$assets = Join-Path $work 'assets'
Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $obj,$dex,$res,$gen,$assets | Out-Null

Write-Host '1/8 Copiando recursos...'
Copy-Item -Recurse -Force (Join-Path $proj 'res\*') $res

Write-Host '2/8 Compilando Kotlin...'
$srcDir = Join-Path $proj 'src'
$ktFiles = Get-ChildItem -Recurse -Filter '*.kt' $srcDir | ForEach-Object { $_.FullName }
& "$JDK\java.exe" -Xmx2g -cp $KC_CP_STR org.jetbrains.kotlin.cli.jvm.K2JVMCompiler `
    -nowarn -no-stdlib -classpath "$ANDROID_JAR;$KOTLIN_STDLIB" -d $obj @ktFiles
if ($LASTEXITCODE -ne 0) { throw 'kotlinc fallo' }

Write-Host '3/8 Generando classes.dex...'
$dexInputs = @(Get-ChildItem -Recurse -Filter '*.class' $obj | ForEach-Object { $_.FullName }) + @($KOTLIN_STDLIB)
& (Join-Path $BT 'd8.bat') --release --lib $ANDROID_JAR --min-api 24 --output $dex $dexInputs
if ($LASTEXITCODE -ne 0) { throw 'd8 fallo' }

Write-Host '4/8 Compilando recursos...'
$compiled = Join-Path $work 'compiled_res'
$compiledZip = "$compiled.zip"
New-Item -ItemType Directory -Force -Path $compiled | Out-Null
& (Join-Path $BT 'aapt2.exe') compile --dir $res -o $compiledZip
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile fallo' }

Write-Host '5/8 Enlazando manifiesto...'
$manifest = Join-Path $proj 'AndroidManifest.xml'
$baseApk = Join-Path $work 'base.apk'
& (Join-Path $BT 'aapt2.exe') link -I $ANDROID_JAR --manifest $manifest `
    --auto-add-overlay -R $compiledZip -o $baseApk `
    --java $gen --min-sdk-version 24 --target-sdk-version 35
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link fallo' }

Write-Host '6/8 Insertando DEX y assets...'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($baseApk, 'Update')
try {
    $entryName = 'classes.dex'
    $existing = $zip.Entries | Where-Object { $_.FullName -eq $entryName }
    if ($existing) { $existing.Delete() }
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $dex 'classes.dex'), $entryName) | Out-Null
} finally { $zip.Dispose() }

Write-Host '7/8 Alineando y firmando...'
$aligned = Join-Path $work 'aligned.apk'
& (Join-Path $BT 'zipalign.exe') -f 4 $baseApk $aligned
if ($LASTEXITCODE -ne 0) { throw 'zipalign fallo' }

$signed = Join-Path $root 'AbecedarioSalvajeKotlin.apk'
& (Join-Path $BT 'apksigner.bat') sign --ks $KEYSTORE --ks-pass pass:android --key-pass pass:android --out $signed $aligned
if ($LASTEXITCODE -ne 0) { throw 'apksigner fallo' }

Write-Host '8/8 Verificando APK...'
& (Join-Path $BT 'apksigner.bat') verify --print-certs $signed
if ($LASTEXITCODE -ne 0) { throw 'verificacion fallo' }

# Badging
Write-Host ''
& (Join-Path $BT 'aapt.exe') dump badging $signed | Select-String -Pattern 'package|sdkVersion|targetSdk|supports-screens|application-label|launchable'

Write-Host ''
Write-Host "APK Kotlin listo: $signed"
