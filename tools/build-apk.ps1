# Atajo para recompilar el APK desde tools/
$ErrorActionPreference = 'Stop'
& (Join-Path (Split-Path -Parent $PSScriptRoot) 'android-app\build-apk.ps1')
