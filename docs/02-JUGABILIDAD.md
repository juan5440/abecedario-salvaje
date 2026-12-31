# 02 · Jugabilidad

## Objetivo principal
Recorrer el valle y encontrar las **27 letras** (A–Z + Ñ) en sus santuarios.
Al acercarte a la letra activa aparece el haz dorado y el indicador de distancia.
Pulsando `E` se abre la **lección obligatoria**: no se puede cerrar con Escape,
Enter, Espacio ni tocando fuera hasta que termina la explicación y se habilita
«Lo aprendí · Continuar →».

Cada letra muestra la mayúscula/minúscula, su nombre, una palabra, un dato curioso
y pronunciación por voz; otorga **100 puntos** y **50 XP** y registra la letra en el diario.
Cada 5 letras el **Búho sabio** plantea un cuestionario de repaso.

## Mundo
- Superficie **1800×1800 m** (`walkLimit` 820), relieve procedural con llanuras,
  colinas y montañas; **las pendientes >0.55 no se pueden atravesar**.
- Río serpentino con 3 puentes (`BRIDGE_Z = [468, 59, -390]`); el agua del río
  bloquea el paso salvo por los puentes, pero permite **recoger agua (`E`)** en la orilla.
- **27 santuarios** con nombres únicos, separados **≥156 m** entre sí.
- **2200 árboles** (calidad alta), hierba, flores y **48 obstáculos** con colisión
  (troncos caídos, peñascos, matorrales espinosos).
- **417 recursos** interactivos con reaparición: 80 frutos, 90 bayas, 95 hierbas,
  110 leñas, 42 manantiales.

## Supervivencia e inventario
| Stat | Comportamiento |
| --- | --- |
| Vida | Baja por ataques animales o hambre/sed a 0; se recupera con hierbas, vendajes, fogata y sueño |
| Energía | Correr, saltar y esquivar consumen; se regenera de pie y al descansar |
| Hambre | Descenso gradual; frutas y bayas la restauran |
| Sed | Descenso gradual; agua del río, manantiales y bayas la restauran |

**Objetos** (`I`): fruta 🍎, bayas 🫐, agua 💧, hierba 🌿, leña 🪵, vendaje 🩹, antorcha 🕯️.
**Fabricación**: 2 hierbas → vendaje; 2 leña + 1 hierba → antorcha.

## Ciclo día/noche y clima
- **10 minutos de día + 10 minutos de noche** (1200 s de ciclo).
- Sol y luna visibles, luz solar/hemisférica/lunar, color de cielo y niebla dinámicos.
- **Lluvia corta (~1 min)** cada ~7 minutos, con entrada/salida gradual (~10 s) de
  oscuridad, niebla y gotas.
- Indicador de hora y clima en el HUD (`☀ 07:30`, `🌙 00:00`, `🌧️`).

## Fuego y campamento
- **Antorcha (`T`)**: 150 s de luz cálida siguiendo al explorador; se apaga al agotarse.
- **Fogata (`G`)**: 2 leña, arde 130 s, ilumina y **ahuyenta a los depredadores en 19 m**.
- **Dormir (`H`)**: junto a la fogata o al campamento, de noche o bajo lluvia, monta
  una tienda, avanza al amanecer, detiene la lluvia y restaura stats.

## Fauna (`js/wildlife.js`)
30 animales procedurales: **16 presas** (5 venados, 6 conejos, 5 ardillas) que huyen
al acercarte; **14 depredadores** (5 lobos, 4 jabalíes, 5 serpientes) con estados
`wander / chase / flee / stunned`, detección por distancia y visibilidad, persecución
y ataque. De noche: **+35 % detección, +18 % velocidad, +25 % daño**.
Esquivar (`Q`) cerca de un depredador cuenta una evasión (+XP); atacar (`F`) frente a
él lo repele.

## Misiones, niveles y modo Maestro
6 misiones con XP, puntos y recompensas: *Recolector del valle*, *Paso ligero*,
*Cinco santuarios*, *Esquivo en el bosque*, *Resistencia* y *Maestro de palabras*.
La XP acumulada sube de **nivel** (restaura vida y energía, aumenta la amenaza de la fauna)
y otorga rangos: *Aprendiz del Valle*, *Explorador de Palabras*, *Guardabosques de Letras*,
*Maestro del Abecedario* y *Leyenda del Valle*.

Minijuegos: **formar palabras** con fichas y **reto contrarreloj de letras** (5 aciertos).
Al llegar a **27/27** se desbloquea el botón **📖 Maestro**: formar una palabra con cada
letra del abecedario mientras se esquivan animales peligrosos y se gestiona la supervivencia;
el progreso `wordProgress` se guarda en la partida.
