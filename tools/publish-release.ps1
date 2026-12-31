# Publica una Release en GitHub con el APK adjunto usando las credenciales guardadas por Git.
# Uso: powershell -NoProfile -File tools\publish-release.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$version = (Get-Content -LiteralPath (Join-Path $root 'VERSION') -Raw).Trim()
$tag = "v$version"
$apk = Join-Path $root 'AbecedarioSalvaje.apk'
$repo = 'juan5440/abecedario-salvaje'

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
  $body = @{
    tag_name = $tag
    name = "$tag · Expedición del Valle Ampliado"
    body = "Instalador Android (móviles y tabletas) de Abecedario Salvaje $version.`n`nVer CHANGELOG.md para el detalle completo de mejoras."
    draft = $false
    prerelease = $false
  } | ConvertTo-Json
  $release = Invoke-RestMethod -Method Post -Uri "https://api.github.com/repos/$repo/releases" `
    -Headers $headers -ContentType 'application/json' -Body $body
  Write-Host "Release creada: $tag"
}

$existing = $release.assets | Where-Object { $_.name -eq 'AbecedarioSalvaje.apk' }
if ($existing) {
  Write-Host 'El APK ya estaba adjunto a la Release.'
} else {
  $bytes = [System.IO.File]::ReadAllBytes($apk)
  $uploadUrl = "https://uploads.github.com/repos/$repo/releases/$($release.id)/assets?name=AbecedarioSalvaje.apk"
  $asset = Invoke-RestMethod -Method Post -Uri $uploadUrl -Headers $headers `
    -ContentType 'application/vnd.android.package-archive' -Body $bytes
  Write-Host "APK subido: $($asset.browser_download_url)"
}
Write-Host "Release: $($release.html_url)"
