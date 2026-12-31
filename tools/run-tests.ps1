# Ejecuta todas las suites de pruebas de Playwright contra http://localhost:8099/index.html
$ErrorActionPreference = 'Stop'
$tests = 'C:\Users\Juan Gabriel Soto\AppData\Local\Temp\opencode\av-tools'
$names = @('test-av-docs.js','test-av-lesson.js','test-av-stageD.js','test-av-stageC.js','test-av-stageA.js','test-av-stageB.js','test-av-stage23.js','test-av-stage4.js','test-av-stage5.js','test-play1.js')
foreach ($n in $names) {
  Write-Host "== $n =="
  & node (Join-Path $tests $n)
  if ($LASTEXITCODE -ne 0) { throw "Fallo en $n" }
}
Write-Host 'TODAS LAS PRUEBAS OK'
