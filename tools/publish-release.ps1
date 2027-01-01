# Publica una Release en GitHub con los APK adjuntos usando las credenciales guardadas por Git.
# Uso: powershell -NoProfile -File tools\publish-release.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content -LiteralPath (Join-Path $root 'VERSION') -Raw).Trim()
$tag = "v$version"
$repo = 'juan5440/abecedario-salvaje'
$versionName = 'Kotlin nativo para Android'

# Textos de la Release (con acentos; se envian como UTF-8 al final del script)
$textBody = "Instaladores Android de Abecedario Salvaje $version.`n`n" +
  "- **AbecedarioSalvajeKotlin.apk** — Kotlin nativo sin WebView: recomendado para móviles y tabletas.`n" +
  "- **AbecedarioSalvaje.apk** — versión WebView clásica (solo teléfonos).`n`n" +
  "Ver CHANGELOG.md para el detalle completo de mejoras."
$releaseName = "$tag - $versionName"

# APKs candidatos: Kotlin (nativo, recomendado para tabletas) y WebView (clasico)
$apkList = @(
  'AbecedarioSalvajeKotlin.apk',
  'AbecedarioSalvaje.apk'
) | Where-Object { Test-Path -LiteralPath (Join-Path $root $_) }
if (-not $apkList) { throw 'No hay ningun APK compilado en la raiz del proyecto.' }

$credText = "protocol=https`nhost=github.com`n`n" | git credential fill 2>$null
$pass = $null
foreach ($line in $credText -split "`n") { if ($line -like 'password=*') { $pass = $line.Substring(9) } }
if (-not $pass) { throw 'No hay credenciales de GitHub guardadas; ejecuta git push antes o configura un PAT.' }
$headers = @{ Authorization = "Bearer $pass"; 'User-Agent' = 'abecedario-salvaje-release' }

$release = $null
try {
  $release = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/releases/tags/$tag" -Headers $headers
  Write-Host "Release existente: $tag"
} catch {
  $payload = @{
    tag_name = $tag
    name = $releaseName
    body = $textBody
    draft = $false
    prerelease = $false
  } | ConvertTo-Json
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
  $release = Invoke-RestMethod -Method Post -Uri "https://api.github.com/repos/$repo/releases" `
    -Headers $headers -ContentType 'application/json; charset=utf-8' -Body $bytes
  Write-Host "Release creada: $tag"
}

foreach ($name in $apkList) {
  $existing = $release.assets | Where-Object { $_.name -eq $name }
  if ($existing) {
    Write-Host "El APK $name ya estaba adjunto a la Release."
  } else {
    $fileBytes = [System.IO.File]::ReadAllBytes((Join-Path $root $name))
    $uploadUrl = "https://uploads.github.com/repos/$repo/releases/$($release.id)/assets?name=$name"
    $asset = Invoke-RestMethod -Method Post -Uri $uploadUrl -Headers $headers `
      -ContentType 'application/vnd.android.package-archive' -Body $fileBytes
    Write-Host "APK subido ($name): $($asset.browser_download_url)"
  }
}
Write-Host "Release: $($release.html_url)"
