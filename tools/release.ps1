# Publica una nueva versión de Abecedario Salvaje.
# Uso: powershell -NoProfile -File tools\release.ps1 -Bump minor -Note "Nueva mecánica"
param(
  [ValidateSet('major','minor','patch')][string]$Bump = 'patch',
  [string]$Note = 'Mejoras y correcciones.',
  [switch]$NoBuild
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$versionFile = Join-Path $root 'VERSION'
$parts = (Get-Content $versionFile -Raw).Trim().Split('.')
$major = [int]$parts[0]; $minor = [int]$parts[1]; $patch = [int]$parts[2]
switch ($Bump) {
  'major' { $major++; $minor = 0; $patch = 0 }
  'minor' { $minor++; $patch = 0 }
  'patch' { $patch++ }
}
$new = "$major.$minor.$patch"
$code = $major * 100000 + $minor * 1000 + $patch
$date = Get-Date -Format 'yyyy-MM-dd'

Write-Host "Nueva versión: $new (Android versionCode $code)"
Set-Content -LiteralPath $versionFile -Value $new -NoNewline

# js/version.js
$vjs = Join-Path $root 'js\version.js'
$s = Get-Content $vjs -Raw
$s = [regex]::Replace($s, 'major: \d+', "major: $major")
$s = [regex]::Replace($s, 'minor: \d+', "minor: $minor")
$s = [regex]::Replace($s, 'patch: \d+', "patch: $patch")
$s = [regex]::Replace($s, "string: '\d+\.\d+\.\d+'", "string: '$new'")
$s = [regex]::Replace($s, 'androidCode: \d+', "androidCode: $code")
$s = [regex]::Replace($s, "released: '\d{4}-\d{2}-\d{2}'", "released: '$date'")
Set-Content -LiteralPath $vjs -Value $s

# package.json
$pkg = Join-Path $root 'package.json'
$s = Get-Content $pkg -Raw
$s = [regex]::Replace($s, '"version": "\d+\.\d+\.\d+"', '"version": "' + $new + '"')
Set-Content -LiteralPath $pkg -Value $s

# AndroidManifest.xml (WebView)
$man = Join-Path $root 'android-app\AndroidManifest.xml'
$s = Get-Content $man -Raw
$s = [regex]::Replace($s, 'android:versionCode="\d+"', 'android:versionCode="' + $code + '"')
$s = [regex]::Replace($s, 'android:versionName="\d+\.\d+\.\d+"', 'android:versionName="' + $new + '"')
Set-Content -LiteralPath $man -Value $s

# AndroidManifest.xml (Kotlin nativo)
$manK = Join-Path $root 'android-kotlin\AndroidManifest.xml'
if (Test-Path $manK) {
  $s = Get-Content $manK -Raw
  $s = [regex]::Replace($s, 'android:versionCode="\d+"', 'android:versionCode="' + $code + '"')
  $s = [regex]::Replace($s, 'android:versionName="\d+\.\d+\.\d+"', 'android:versionName="' + $new + '"')
  Set-Content -LiteralPath $manK -Value $s
}

# CHANGELOG.md
$cl = Join-Path $root 'CHANGELOG.md'
$prev = Get-Content $cl -Raw
$nl = [Environment]::NewLine
$entry = "## [$new] - $date" + $nl + "### Cambios" + $nl + "- $Note" + $nl + $nl
$prev = $prev.Replace('## [No publicado]', $entry + '## [No publicado]')
Set-Content -LiteralPath $cl -Value $prev

if (-not $NoBuild) {
  & (Join-Path $PSScriptRoot 'build-apk.ps1')
  if ($LASTEXITCODE -ne 0) { throw 'La compilación del APK falló' }
}
Write-Host "Versión $new publicada. Archivos actualizados: VERSION, js/version.js, package.json, AndroidManifest.xml, CHANGELOG.md"
