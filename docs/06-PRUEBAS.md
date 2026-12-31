# 06 · Pruebas y verificación

Las pruebas se ejecutan con **Playwright Core + Chrome headless** contra
`http://localhost:8099/index.html` (servidor `node serve.js`), con capturas en
`C:\Users\Juan Gabriel Soto\AppData\Local\Temp\opencode\av-tools\shots`.

## Ejecutar todas
```powershell
node serve.js                                     # en otra terminal
powershell -NoProfile -File tools\run-tests.ps1
```

## Suites
| Archivo | Qué verifica |
| --- | --- |
| `test-av-lesson.js` | Explicación obligatoria: botón bloqueado, Escape/Enter/Espacio/fondo no salen, habilitación al terminar |
| `test-av-stageD.js` | Ciclo 10 min día / 10 min noche, lluvia ~1 min con transición suave, conteo de árboles y recursos |
| `test-av-stageC.js` | Luna y luz lunar, antorcha, fogata que ahuyenta depredadores, lluvia y dormir en campamento |
| `test-av-stageA.js` | Mundo 1800×1800, letras ≥156 m, santuarios accesibles, montañas bloqueadas, agua del río |
| `test-av-stageB.js` | Machete al atacar, botón Agachar, botón Correr con consumo de energía |
| `test-av-stage23.js` | Supervivencia, salto/agachar/esquivar/ataque, recolección, mochila, misiones y formar palabras |
| `test-av-stage4.js` | 30 animales, 48 obstáculos, huida, persecución, esquiva, repulsión y daño |
| `test-av-stage5.js` | 27 letras, nivel, modo Maestro, palabras y reto contrarreloj |
| `test-play1.js` | Smoke test original: carga del menú, inicio, caminata y consola limpia |

## Resultado de la última verificación
Todas las suites en verde, **0 errores ni advertencias en consola** (salvo el aviso
informativo de Three.js deprecated build en el smoke test, filtrado por diseño).
El APK pasó `apksigner verify --print-certs` y `aapt dump badging`:
`com.abecedariosalvaje.game`, versionCode `102000`, versionName `1.2.0`,
API 24–35 y `supports-screens: small, normal, large, xlarge`.
