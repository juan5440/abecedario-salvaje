# Compila el APK instalable de Abecedario Salvaje para móviles y tabletas Android.
# Uso: powershell -NoProfile -File android-app\build-apk.ps1
$ErrorActionPreference = 'Stop'
$JDK = 'C:\Users\Juan Gabriel Soto\.antigravity\extensions\redhat.java-1.54.0-win32-x64\jre\21.0.10-win32-x86_64\bin'
$env:JAVA_HOME = Split-Path $JDK
$env:PATH = "$JDK;$env:PATH"
$SDK = 'C:\AndroidSdk'
$BT = Join-Path $SDK 'build-tools\35.0.0'
$ANDROID_JAR = Join-Path $SDK 'platforms\android-35\android.jar'
$SEVENZIP = 'C:\Program Files\7-Zip\7z.exe'
$KEYSTORE = 'C:\Users\Juan Gabriel Soto\.android\debug.keystore'

$work = $PSScriptRoot
$root = Split-Path -Parent $work
$version = (Get-Content -LiteralPath (Join-Path $root 'VERSION') -Raw).Trim()
$vp = $version.Split('.')
$versionCode = ([int]$vp[0] * 100000) + ([int]$vp[1] * 1000) + [int]$vp[2]
$build = Join-Path $work 'build'
$assets = Join-Path $work 'assets'
$obj = Join-Path $build 'obj'
$dex = Join-Path $build 'dex'
$gen = Join-Path $build 'gen'

foreach ($dir in @($build, $obj, $dex, $gen)) {
  if (Test-Path $dir) { Remove-Item -LiteralPath $dir -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
}
if (Test-Path $assets) { Remove-Item -LiteralPath $assets -Recurse -Force }
New-Item -ItemType Directory -Force -Path $assets | Out-Null

Write-Host '1/7 Copiando el juego a assets...'
foreach ($item in @('index.html','css','js','vendor','manifest.webmanifest','sw.js','assets')) {
  Copy-Item -LiteralPath (Join-Path $root $item) -Destination (Join-Path $assets $item) -Recurse -Force
}

Write-Host '2/7 Compilando MainActivity.java...'
$src = Join-Path $work 'src\com\abecedariosalvaje\game\MainActivity.java'
& (Join-Path $JDK 'javac.exe') -source 8 -target 8 -cp $ANDROID_JAR -d $obj $src
if ($LASTEXITCODE -ne 0) { throw 'javac falló' }

Write-Host '3/7 Generando classes.dex...'
& (Join-Path $BT 'd8.bat') --min-api 24 --output $dex (Join-Path $obj 'com\abecedariosalvaje\game\MainActivity.class')
if ($LASTEXITCODE -ne 0) { throw 'd8 falló' }

Write-Host '4/7 Compilando recursos...'
$compiled = Join-Path $build 'compiled.zip'
& (Join-Path $BT 'aapt2.exe') compile --dir (Join-Path $work 'res') -o $compiled
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile falló' }

Write-Host '5/7 Enlazando manifiesto, recursos y assets...'
$baseApk = Join-Path $build 'base.apk'
& (Join-Path $BT 'aapt2.exe') link -I $ANDROID_JAR --manifest (Join-Path $work 'AndroidManifest.xml') `
  --auto-add-overlay -R $compiled -A $assets --java $gen --min-sdk-version 24 --target-sdk-version 35 `
  --version-code $versionCode --version-name $version -o $baseApk
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link falló' }

Write-Host '6/7 Añadiendo DEX, alineando y firmando...'
$classes = Join-Path $build 'classes.dex'
Copy-Item -LiteralPath (Join-Path $dex 'classes.dex') -Destination $classes -Force
& $SEVENZIP a -tzip $baseApk $classes -y | Out-Null
if ($LASTEXITCODE -ne 0) { throw '7z falló' }
$aligned = Join-Path $build 'aligned.apk'
& (Join-Path $BT 'zipalign.exe') -f 4 $baseApk $aligned
if ($LASTEXITCODE -ne 0) { throw 'zipalign falló' }
$out = Join-Path $root 'AbecedarioSalvaje.apk'
& (Join-Path $BT 'apksigner.bat') sign --ks $KEYSTORE --ks-key-alias androiddebugkey `
  --ks-pass pass:android --key-pass pass:android --out $out $aligned
if ($LASTEXITCODE -ne 0) { throw 'apksigner falló' }

Write-Host '7/7 Verificando APK...'
& (Join-Path $BT 'apksigner.bat') verify --print-certs $out
if ($LASTEXITCODE -ne 0) { throw 'verificación falló' }
& (Join-Path $BT 'aapt.exe') dump badging $out | Select-String -Pattern 'package:|application-label:|sdkVersion:|supports-screens|launchable-activity'
Write-Host "APK listo: $out"
