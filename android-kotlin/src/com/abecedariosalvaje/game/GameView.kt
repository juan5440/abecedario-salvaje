package com.abecedariosalvaje.game

import android.content.Context
import android.graphics.*
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.SurfaceView
import kotlin.math.*

/**
 * Vista principal: bucle de juego, renderizado 2D top-down y entrada táctil.
 */
class GameView(context: Context) : SurfaceView(context), SurfaceHolder.Callback, Runnable {

    private var thread: Thread? = null
    @Volatile private var running = false

    private val engine = GameEngine()
    private val joystick = Joystick()

    // ---- Pinturas ----
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val rectPaint = Paint()

    // ---- Cámara ----
    private var camX = 0f; private var camZ = 0f

    // ---- Menú ----
    private enum class Screen { MENU, GAME, INVENTORY, PAUSE, GAMEOVER }
    private var screen = Screen.MENU

    // ---- Menú botones ----
    private var btnStart = RectF()
    private var btnInventory = RectF()
    private var btnPause = RectF()
    private var btnResume = RectF()
    private var btnRestart = RectF()
    private var btnMenu = RectF()
    private var btnCampfire = RectF()
    private var btnTorch = RectF()

    // ---- Popup letra ----
    private var popupRect = RectF()

    init {
        holder.addCallback(this)
        isFocusable = true
    }

    // ============================================================
    // Ciclo de vida
    // ============================================================
    override fun surfaceCreated(holder: SurfaceHolder) {
        running = true
        thread = Thread(this, "GameLoop")
        thread?.start()
    }

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        joystick.layout(width, height)
        layoutButtons(width, height)
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        running = false
        thread?.join()
    }

    fun pause() { running = false }
    fun resume() {
        if (thread == null || !thread!!.isAlive) {
            running = true
            thread = Thread(this, "GameLoop")
            thread?.start()
        } else {
            running = true
        }
    }

    fun handleBack(): Boolean {
        when (screen) {
            Screen.GAME -> { screen = Screen.PAUSE; return true }
            Screen.INVENTORY, Screen.PAUSE -> { screen = Screen.GAME; return true }
            else -> return false
        }
    }

    // ============================================================
    // Bucle principal
    // ============================================================
    override fun run() {
        var lastTime = System.nanoTime()
        while (running) {
            val now = System.nanoTime()
            var dt = (now - lastTime) / 1_000_000_000f
            lastTime = now
            if (dt > 0.05f) dt = 0.05f // clamp

            // Actualizar lógica
            if (screen == Screen.GAME) {
                engine.update(dt, joystick.axisX, joystick.axisY, joystick.isSprinting())
                if (joystick.consumeInteract()) engine.interact()
                if (joystick.consumeAttack()) engine.attack()
                if (engine.gameOver) screen = Screen.GAMEOVER
            }

            // Renderizar
            val canvas = holder.lockCanvas() ?: continue
            try {
                render(canvas, dt)
            } finally {
                holder.unlockCanvasAndPost(canvas)
            }
        }
    }

    // ============================================================
    // Renderizado
    // ============================================================
    private fun render(canvas: Canvas, dt: Float) {
        val w = canvas.width.toFloat()
        val h = canvas.height.toFloat()

        when (screen) {
            Screen.MENU -> renderMenu(canvas, w, h)
            Screen.GAME -> renderGame(canvas, w, h, dt)
            Screen.INVENTORY -> { renderGame(canvas, w, h, 0f); renderInventory(canvas, w, h) }
            Screen.PAUSE -> { renderGame(canvas, w, h, 0f); renderPause(canvas, w, h) }
            Screen.GAMEOVER -> { renderGame(canvas, w, h, 0f); renderGameOver(canvas, w, h) }
        }
    }

    // ----------------------------------------------------------
    // Menú principal
    // ----------------------------------------------------------
    private fun renderMenu(canvas: Canvas, w: Float, h: Float) {
        // Fondo degradado
        val bg = LinearGradient(0f, 0f, 0f, h, Color.rgb(8, 30, 20), Color.rgb(4, 14, 10), Shader.TileMode.CLAMP)
        paint.shader = bg
        canvas.drawRect(0f, 0f, w, h, paint)
        paint.shader = null

        // Título
        textPaint.color = Color.rgb(230, 200, 80)
        textPaint.textAlign = Paint.Align.CENTER
        textPaint.textSize = w * 0.06f
        textPaint.typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
        canvas.drawText("ABECEDARIO", w / 2f, h * 0.28f, textPaint)
        textPaint.color = Color.rgb(100, 220, 120)
        canvas.drawText("SALVAJE", w / 2f, h * 0.28f + w * 0.07f, textPaint)

        // Subtítulo
        textPaint.typeface = Typeface.DEFAULT
        textPaint.color = Color.rgb(180, 200, 180)
        textPaint.textSize = w * 0.022f
        canvas.drawText("La expedición de las 27 letras", w / 2f, h * 0.42f, textPaint)

        // Botón Jugar
        btnStart = RectF(w / 2f - w * 0.18f, h * 0.52f, w / 2f + w * 0.18f, h * 0.60f)
        drawButton(canvas, btnStart, "Comenzar expedición", Color.rgb(60, 170, 80))

        // Versión
        textPaint.color = Color.rgb(120, 140, 120)
        textPaint.textSize = w * 0.018f
        canvas.drawText("v1.3.0 · Kotlin nativo para Android", w / 2f, h * 0.95f, textPaint)
    }

    // ----------------------------------------------------------
    // Juego (mundo)
    // ----------------------------------------------------------
    private fun renderGame(canvas: Canvas, w: Float, h: Float, dt: Float) {
        // Cámara sigue al jugador
        camX += (engine.playerX - camX) * 0.1f
        camZ += (engine.playerZ - camZ) * 0.1f

        // Color de fondo según hora del día
        val bgColor = dayNightColor()
        canvas.drawColor(bgColor)

        // --- Dibujar suelo con grid sutil ---
        drawGround(canvas, w, h)

        // Transformar mundo -> pantalla
        fun sx(wx: Float): Float = w / 2f + (wx - camX)
        fun sz(wz: Float): Float = h / 2f + (wz - camZ)

        // --- Recursos ---
        for (r in engine.resources) {
            if (!r.available) continue
            val px = sx(r.x); val pz = sz(r.z)
            if (px < -50 || px > w + 50 || pz < -50 || pz > h + 50) continue
            paint.color = r.type.color
            paint.style = Paint.Style.FILL
            canvas.drawCircle(px, pz, 14f, paint)
            // Brillo
            paint.color = Color.argb(80, 255, 255, 255)
            canvas.drawCircle(px - 3f, pz - 3f, 6f, paint)
        }

        // --- Santuarios de letras ---
        for (s in engine.shrines) {
            val px = sx(s.x); val pz = sz(s.z)
            if (px < -80 || px > w + 80 || pz < -80 || pz > h + 80) continue
            val pulse = 1f + sin(s.pulseT * 3f) * 0.1f

            // Círculo base
            paint.color = if (s.discovered) Color.argb(40, 100, 255, 100) else Color.argb(50, 255, 220, 80)
            paint.style = Paint.Style.FILL
            canvas.drawCircle(px, pz, s.radius() * pulse, paint)

            // Anillo
            paint.color = if (s.discovered) Color.rgb(100, 255, 100) else s.data.color
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = 4f
            canvas.drawCircle(px, pz, s.radius() * pulse, paint)
            paint.style = Paint.Style.FILL

            // Letra
            textPaint.color = if (s.discovered) Color.rgb(180, 255, 180) else Color.WHITE
            textPaint.textAlign = Paint.Align.CENTER
            textPaint.textSize = 36f
            textPaint.typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            canvas.drawText(s.data.letter, px, pz + 13f, textPaint)
            textPaint.typeface = Typeface.DEFAULT

            // Nombre debajo
            if (!s.discovered) {
                textPaint.color = Color.argb(200, 255, 255, 255)
                textPaint.textSize = 16f
                canvas.drawText(s.data.word, px, pz + s.radius() + 20f, textPaint)
            }
        }

        // --- Animales ---
        for (a in engine.animals) {
            val px = sx(a.x); val pz = sz(a.z)
            if (px < -50 || px > w + 50 || pz < -50 || pz > h + 50) continue

            // Sombra
            paint.color = Color.argb(50, 0, 0, 0)
            canvas.drawOval(RectF(px - 16f, pz + 8f, px + 16f, pz + 16f), paint)

            // Cuerpo
            paint.color = a.kind.color
            canvas.drawCircle(px, pz, 14f, paint)

            // Indicador peligro
            if (a.kind.dangerous) {
                paint.color = Color.argb(160, 255, 60, 60)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 2f
                canvas.drawCircle(px, pz, 18f, paint)
                paint.style = Paint.Style.FILL
            }

            // Estado (chase = rojo, flee = verde)
            when (a.state) {
                "chase" -> { paint.color = Color.argb(120, 255, 0, 0); canvas.drawCircle(px, pz - 22f, 5f, paint) }
                "flee" -> { paint.color = Color.argb(120, 0, 255, 0); canvas.drawCircle(px, pz - 22f, 5f, paint) }
            }
        }

        // --- Fogata ---
        if (engine.fireTimer > 0) {
            val fx = sx(engine.fireX); val fz = sz(engine.fireZ)
            // Luz
            paint.color = Color.argb(40, 255, 160, 50)
            canvas.drawCircle(fx, fz, 120f, paint)
            // Leñas
            paint.color = Color.rgb(90, 60, 35)
            canvas.drawCircle(fx, fz, 20f, paint)
            // Llama
            paint.color = Color.rgb(255, 170, 60)
            val flame = 18f + sin(System.nanoTime() / 100_000_000f) * 4f
            canvas.drawCircle(fx, fz - 8f, flame, paint)
            paint.color = Color.rgb(255, 230, 120)
            canvas.drawCircle(fx, fz - 8f, flame * 0.5f, paint)
        }

        // --- Jugador ---
        val px = sx(engine.playerX); val pz = sz(engine.playerZ)

        // Sombra
        paint.color = Color.argb(60, 0, 0, 0)
        canvas.drawOval(RectF(px - 14f, pz + 6f + engine.jumpY * 0.3f, px + 14f, pz + 14f + engine.jumpY * 0.3f), paint)

        // Cuerpo
        val bodyColor = if (engine.invuln > 0) Color.rgb(255, 200, 100) else Color.rgb(80, 180, 255)
        paint.color = bodyColor
        canvas.drawCircle(px, pz - engine.jumpY * 0.5f, 16f, paint)

        // Dirección (nariz)
        val nx = px + sin(engine.playerYaw) * 14f
        val nz = pz - engine.jumpY * 0.5f + cos(engine.playerYaw) * 14f
        paint.color = Color.WHITE
        canvas.drawCircle(nx, nz - engine.jumpY * 0.5f, 5f, paint)

        // Efecto de ataque
        if (engine.attackTimer > 0) {
            paint.color = Color.argb(140, 255, 255, 100)
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = 4f
            val arcRect = RectF(px - 35f, pz - 35f, px + 35f, pz + 35f)
            val startAngle = degrees(engine.playerFacing) - 40f
            canvas.drawArc(arcRect, startAngle, 80f, false, paint)
            paint.style = Paint.Style.FILL
        }

        // --- Antorcha (luz) ---
        if (engine.torchLit) {
            paint.color = Color.argb(35, 255, 200, 100)
            canvas.drawCircle(px, pz, 150f, paint)
        }

        // --- HUD ---
        renderHUD(canvas, w, h)

        // --- Popups ---
        if (engine.popupTimer > 0 && engine.activeLetter != null) {
            renderLetterPopup(canvas, w, h)
        }

        // --- Toast ---
        if (engine.toastTimer > 0) {
            renderToast(canvas, w, h)
        }

        // --- Indicador de interacción ---
        renderInteractionHint(canvas, w, h)

        // --- Botones de acción ---
        joystick.draw(canvas, paint)
        renderActionButtons(canvas, w, h)
    }

    // ----------------------------------------------------------
    // HUD
    // ----------------------------------------------------------
    private fun renderHUD(canvas: Canvas, w: Float, h: Float) {
        val barW = w * 0.18f
        val barH = 16f
        val startX = 14f; var y = 14f

        fun bar(label: String, value: Float, color: Int) {
            // Fondo
            rectPaint.color = Color.argb(120, 0, 0, 0)
            canvas.drawRoundRect(RectF(startX, y, startX + barW, y + barH), 6f, 6f, rectPaint)
            // Relleno
            rectPaint.color = color
            val fillW = barW * (value / 100f).coerceIn(0f, 1f)
            canvas.drawRoundRect(RectF(startX, y, startX + fillW, y + barH), 6f, 6f, rectPaint)
            // Texto
            textPaint.color = Color.WHITE
            textPaint.textSize = 12f
            textPaint.textAlign = Paint.Align.LEFT
            canvas.drawText("$label ${value.toInt()}", startX + 6f, y + barH - 3f, textPaint)
            y += barH + 4f
        }

        bar("❤️ Vida", engine.survival.health, Color.rgb(220, 60, 60))
        bar("⚡ Energía", engine.survival.energy, Color.rgb(240, 200, 60))
        bar("🍖 Hambre", engine.survival.hunger, Color.rgb(200, 140, 60))
        bar("💧 Sed", engine.survival.thirst, Color.rgb(60, 160, 220))

        // Nivel y XP
        val xpNeed = engine.survival.xpNeeded()
        textPaint.color = Color.rgb(230, 210, 100)
        textPaint.textSize = 15f
        textPaint.textAlign = Paint.Align.LEFT
        canvas.drawText("NIVEL ${engine.survival.level}  ·  ${engine.survival.xp.toInt()}/${xpNeed} XP", startX, y + 14f, textPaint)

        // Letras encontradas
        textPaint.color = Color.rgb(180, 230, 180)
        canvas.drawText("🔤 ${engine.lettersFound}/27 letras  ·  ⭐ ${engine.totalPoints} pts", startX, y + 34f, textPaint)

        // Hora del día
        val hour = engine.worldTime.toInt()
        val min = ((engine.worldTime - hour) * 60).toInt()
        val timeStr = String.format("%02d:%02d", hour, min)
        val timeIcon = if (engine.isNight) "🌙" else "☀️"
        textPaint.color = Color.rgb(255, 230, 150)
        textPaint.textAlign = Paint.Align.RIGHT
        textPaint.textSize = 18f
        canvas.drawText("$timeIcon $timeStr", w - 14f, 30f, textPaint)

        // Indicadores de estado
        textPaint.textSize = 14f
        var statusY = 54f
        if (engine.fireTimer > 0) {
            textPaint.color = Color.rgb(255, 170, 60)
            canvas.drawText("🔥 Fogata ${engine.fireTimer.toInt()}s", w - 14f, statusY, textPaint)
            statusY += 20f
        }
        if (engine.torchLit) {
            textPaint.color = Color.rgb(255, 210, 100)
            canvas.drawText("🕯️ Antorcha ${engine.torchFuel.toInt()}s", w - 14f, statusY, textPaint)
        }

        // Dirección a la siguiente letra
        val nearest = engine.nearestShrine()
        if (nearest != null) {
            val dist = engine.distanceToNearestShrine()
            textPaint.color = Color.argb(200, 255, 255, 255)
            textPaint.textAlign = Paint.Align.CENTER
            textPaint.textSize = 14f
            canvas.drawText("🎯 ${nearest.data.letter}: ${dist.toInt()}m", w / 2f, 24f, textPaint)
        }
    }

    // ----------------------------------------------------------
    // Popup de letra descubierta
    // ----------------------------------------------------------
    private fun renderLetterPopup(canvas: Canvas, w: Float, h: Float) {
        val s = engine.activeLetter ?: return
        val pw = w * 0.55f; val ph = h * 0.45f
        val left = (w - pw) / 2f; val top = (h - ph) / 2f
        popupRect = RectF(left, top, left + pw, top + ph)

        // Fondo
        rectPaint.color = Color.argb(230, 15, 35, 25)
        canvas.drawRoundRect(popupRect, 24f, 24f, rectPaint)
        paint.color = s.data.color
        paint.style = Paint.Style.STROKE; paint.strokeWidth = 4f
        canvas.drawRoundRect(popupRect, 24f, 24f, paint)
        paint.style = Paint.Style.FILL

        // Contenido
        textPaint.textAlign = Paint.Align.CENTER
        textPaint.typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)

        textPaint.color = s.data.color
        textPaint.textSize = pw * 0.18f
        canvas.drawText(s.data.letter, w / 2f, top + ph * 0.32f, textPaint)

        textPaint.typeface = Typeface.DEFAULT_BOLD
        textPaint.color = Color.WHITE
        textPaint.textSize = pw * 0.07f
        canvas.drawText(s.data.word.uppercase(), w / 2f, top + ph * 0.50f, textPaint)

        textPaint.typeface = Typeface.DEFAULT
        textPaint.color = Color.rgb(180, 210, 180)
        textPaint.textSize = pw * 0.04f
        canvas.drawText("La letra ${s.data.letter} de ${s.data.word}", w / 2f, top + ph * 0.64f, textPaint)
        canvas.drawText("+50 XP · +100 puntos", w / 2f, top + ph * 0.76f, textPaint)

        // Instrucción
        textPaint.color = Color.rgb(140, 180, 140)
        textPaint.textSize = pw * 0.035f
        canvas.drawText("Toca para continuar", w / 2f, top + ph * 0.90f, textPaint)
    }

    // ----------------------------------------------------------
    // Toast (notificación)
    // ----------------------------------------------------------
    private fun renderToast(canvas: Canvas, w: Float, h: Float) {
        textPaint.textAlign = Paint.Align.CENTER
        textPaint.textSize = 20f
        textPaint.typeface = Typeface.DEFAULT_BOLD

        val tw = textPaint.measureText(engine.toastText) + 40f
        val th = 44f
        val tx = (w - tw) / 2f
        val ty = h * 0.78f

        rectPaint.color = Color.argb(190, 20, 40, 30)
        canvas.drawRoundRect(RectF(tx, ty, tx + tw, ty + th), 12f, 12f, rectPaint)

        textPaint.color = Color.WHITE
        canvas.drawText(engine.toastText, w / 2f, ty + th - 14f, textPaint)
        textPaint.typeface = Typeface.DEFAULT
    }

    // ----------------------------------------------------------
    // Pista de interacción
    // ----------------------------------------------------------
    private fun renderInteractionHint(canvas: Canvas, w: Float, h: Float) {
        var hint: String? = null

        // Letra cerca
        for (s in engine.shrines) {
            if (!s.discovered && hypot(engine.playerX - s.x, engine.playerZ - s.z) < s.radius() + 30f) {
                hint = "E · Recoger letra ${s.data.letter}"; break
            }
        }
        // Recurso cerca
        if (hint == null) {
            for (r in engine.resources) {
                if (r.available && hypot(engine.playerX - r.x, engine.playerZ - r.z) < r.radius() + 25f) {
                    hint = "E · ${r.type.emoji} ${r.type.label}"; break
                }
            }
        }
        // Fogata cerca
        if (hint == null && engine.fireTimer > 0 && hypot(engine.playerX - engine.fireX, engine.playerZ - engine.fireZ) < 100f) {
            hint = "E · Descansar en fogata"
        }

        if (hint != null) {
            textPaint.textAlign = Paint.Align.CENTER
            textPaint.textSize = 22f
            textPaint.typeface = Typeface.DEFAULT_BOLD
            val tw = textPaint.measureText(hint) + 40f
            val tx = (w - tw) / 2f
            val ty = h * 0.70f
            rectPaint.color = Color.argb(170, 40, 120, 60)
            canvas.drawRoundRect(RectF(tx, ty, tx + tw, ty + 42f), 12f, 12f, rectPaint)
            textPaint.color = Color.WHITE
            canvas.drawText(hint, w / 2f, ty + 30f, textPaint)
            textPaint.typeface = Typeface.DEFAULT
        }
    }

    // ----------------------------------------------------------
    // Botones de acción (abajo derecha)
    // ----------------------------------------------------------
    private fun renderActionButtons(canvas: Canvas, w: Float, h: Float) {
        // Botón Fogata (G)
        btnCampfire = RectF(w - 340f, h - 90f, w - 230f, h - 30f)
        rectPaint.color = if (engine.fireTimer > 0) Color.argb(100, 255, 160, 50) else Color.argb(70, 255, 160, 50)
        canvas.drawRoundRect(btnCampfire, 14f, 14f, rectPaint)
        textPaint.color = Color.WHITE; textPaint.textAlign = Paint.Align.CENTER; textPaint.textSize = 16f
        canvas.drawText("🔥 Fogata", btnCampfire.centerX(), btnCampfire.centerY() + 6f, textPaint)

        // Botón Antorcha (T)
        btnTorch = RectF(w - 340f, h - 170f, w - 230f, h - 110f)
        rectPaint.color = if (engine.torchLit) Color.argb(100, 255, 210, 100) else Color.argb(70, 255, 210, 100)
        canvas.drawRoundRect(btnTorch, 14f, 14f, rectPaint)
        textPaint.color = Color.WHITE
        canvas.drawText("🕯️ Antorcha", btnTorch.centerX(), btnTorch.centerY() + 6f, textPaint)

        // Botón Mochila (I)
        btnInventory = RectF(w - 340f, h - 250f, w - 230f, h - 190f)
        rectPaint.color = Color.argb(70, 150, 150, 220)
        canvas.drawRoundRect(btnInventory, 14f, 14f, rectPaint)
        textPaint.color = Color.WHITE
        canvas.drawText("🎒 Mochila", btnInventory.centerX(), btnInventory.centerY() + 6f, textPaint)

        // Botón Pausa
        btnPause = RectF(w - 70f, 14f, w - 14f, 58f)
        rectPaint.color = Color.argb(70, 255, 255, 255)
        canvas.drawRoundRect(btnPause, 10f, 10f, rectPaint)
        textPaint.color = Color.WHITE; textPaint.textSize = 22f
        canvas.drawText("⏸", btnPause.centerX(), btnPause.centerY() + 8f, textPaint)
    }

    // ----------------------------------------------------------
    // Inventario
    // ----------------------------------------------------------
    private fun renderInventory(canvas: Canvas, w: Float, h: Float) {
        // Fondo oscuro
        rectPaint.color = Color.argb(200, 0, 0, 0)
        canvas.drawRect(0f, 0f, w, h, rectPaint)

        val pw = w * 0.5f; val ph = h * 0.7f
        val left = (w - pw) / 2f; val top = (h - ph) / 2f
        val card = RectF(left, top, left + pw, top + ph)

        rectPaint.color = Color.rgb(20, 40, 30)
        canvas.drawRoundRect(card, 20f, 20f, rectPaint)

        textPaint.textAlign = Paint.Align.CENTER
        textPaint.color = Color.rgb(230, 210, 100)
        textPaint.textSize = 28f
        textPaint.typeface = Typeface.DEFAULT_BOLD
        canvas.drawText("🎒 Mochila del explorador", w / 2f, top + 45f, textPaint)
        textPaint.typeface = Typeface.DEFAULT

        // Items
        val items = listOf(
            Triple("🌿", "Hierba", engine.inventory.count("herb")),
            Triple("🪵", "Leña", engine.inventory.count("wood")),
            Triple("💧", "Agua", engine.inventory.count("water")),
            Triple("🍎", "Fruta", engine.inventory.count("fruit"))
        )
        var iy = top + 90f
        textPaint.textAlign = Paint.Align.LEFT
        textPaint.textSize = 22f
        for ((emoji, name, count) in items) {
            textPaint.color = if (count > 0) Color.WHITE else Color.rgb(100, 100, 100)
            canvas.drawText("$emoji  $name × $count", left + 30f, iy, textPaint)
            iy += 40f
        }

        // Acciones de crafting
        iy += 20f
        textPaint.color = Color.rgb(180, 200, 180)
        textPaint.textSize = 18f
        canvas.drawText("— Fabricación —", left + 30f, iy, textPaint)
        iy += 35f

        val canFire = engine.inventory.count("wood") >= 2
        val canTorch = engine.inventory.count("wood") >= 2 && engine.inventory.count("herb") >= 1
        val canBandage = engine.inventory.count("herb") >= 2

        textPaint.textSize = 20f
        textPaint.color = if (canFire) Color.rgb(100, 220, 100) else Color.rgb(120, 120, 120)
        canvas.drawText("🔥 Fogata (2 leña) ${if (canFire) "✓" else "✗"}", left + 30f, iy, textPaint)
        iy += 35f
        textPaint.color = if (canTorch) Color.rgb(100, 220, 100) else Color.rgb(120, 120, 120)
        canvas.drawText("🕯️ Antorcha (2 leña + 1 hierba) ${if (canTorch) "✓" else "✗"}", left + 30f, iy, textPaint)
        iy += 35f
        textPaint.color = if (canBandage) Color.rgb(100, 220, 100) else Color.rgb(120, 120, 120)
        canvas.drawText("🩹 Vendaje (2 hierbas) ${if (canBandage) "✓" else "✗"}", left + 30f, iy, textPaint)

        // Cerrar
        textPaint.textAlign = Paint.Align.CENTER
        textPaint.color = Color.rgb(255, 150, 150)
        textPaint.textSize = 20f
        canvas.drawText("Toca para cerrar", w / 2f, top + ph - 25f, textPaint)
    }

    // ----------------------------------------------------------
    // Pausa
    // ----------------------------------------------------------
    private fun renderPause(canvas: Canvas, w: Float, h: Float) {
        rectPaint.color = Color.argb(180, 0, 0, 0)
        canvas.drawRect(0f, 0f, w, h, rectPaint)

        textPaint.textAlign = Paint.Align.CENTER
        textPaint.color = Color.WHITE
        textPaint.textSize = 36f
        textPaint.typeface = Typeface.DEFAULT_BOLD
        canvas.drawText("⏸ PAUSA", w / 2f, h * 0.35f, textPaint)
        textPaint.typeface = Typeface.DEFAULT

        btnResume = RectF(w / 2f - 140f, h * 0.45f, w / 2f + 140f, h * 0.53f)
        drawButton(canvas, btnResume, "Continuar", Color.rgb(60, 170, 80))

        btnRestart = RectF(w / 2f - 140f, h * 0.56f, w / 2f + 140f, h * 0.64f)
        drawButton(canvas, btnRestart, "Reiniciar", Color.rgb(200, 150, 50))

        btnMenu = RectF(w / 2f - 140f, h * 0.67f, w / 2f + 140f, h * 0.75f)
        drawButton(canvas, btnMenu, "Menú principal", Color.rgb(150, 80, 80))
    }

    // ----------------------------------------------------------
    // Game Over
    // ----------------------------------------------------------
    private fun renderGameOver(canvas: Canvas, w: Float, h: Float) {
        rectPaint.color = Color.argb(200, 40, 0, 0)
        canvas.drawRect(0f, 0f, w, h, rectPaint)

        textPaint.textAlign = Paint.Align.CENTER
        textPaint.color = Color.rgb(255, 100, 100)
        textPaint.textSize = 42f
        textPaint.typeface = Typeface.DEFAULT_BOLD
        canvas.drawText("GAME OVER", w / 2f, h * 0.35f, textPaint)
        textPaint.typeface = Typeface.DEFAULT

        textPaint.color = Color.WHITE
        textPaint.textSize = 20f
        canvas.drawText("Letras encontradas: ${engine.lettersFound}/27  ·  Nivel ${engine.survival.level}", w / 2f, h * 0.43f, textPaint)

        btnRestart = RectF(w / 2f - 140f, h * 0.52f, w / 2f + 140f, h * 0.60f)
        drawButton(canvas, btnRestart, "Reintentar", Color.rgb(60, 170, 80))

        btnMenu = RectF(w / 2f - 140f, h * 0.63f, w / 2f + 140f, h * 0.71f)
        drawButton(canvas, btnMenu, "Menú principal", Color.rgb(150, 80, 80))
    }

    // ============================================================
    // Entrada táctil
    // ============================================================
    override fun onTouchEvent(e: MotionEvent): Boolean {
        when (screen) {
            Screen.MENU -> {
                if (e.actionMasked == MotionEvent.ACTION_DOWN) {
                    val x = e.x; val y = e.y
                    if (btnStart.contains(x, y)) {
                        engine.init()
                        screen = Screen.GAME
                    }
                }
            }
            Screen.GAME -> {
                // Botones HUD primero
                if (e.actionMasked == MotionEvent.ACTION_DOWN) {
                    val x = e.x; val y = e.y
                    if (btnPause.contains(x, y)) { screen = Screen.PAUSE; return true }
                    if (btnInventory.contains(x, y)) { screen = Screen.INVENTORY; return true }
                    if (btnCampfire.contains(x, y)) { engine.craftCampfire(); return true }
                    if (btnTorch.contains(x, y)) {
                        if (engine.torchLit || engine.torchFuel > 0) engine.toggleTorch()
                        else engine.craftTorch()
                        return true
                    }
                    // Popup de letra: tocar para cerrar
                    if (engine.popupTimer > 0 && popupRect.contains(x, y)) {
                        engine.popupTimer = 0f; engine.activeLetter = null; return true
                    }
                }
                joystick.onTouch(e)
            }
            Screen.INVENTORY -> {
                if (e.actionMasked == MotionEvent.ACTION_DOWN) {
                    // Cerrar
                    screen = Screen.GAME
                    // Detectar clicks en items para usar
                    val x = e.x; val y = e.y
                    // Simplificado: cerrar al tocar
                }
            }
            Screen.PAUSE -> {
                if (e.actionMasked == MotionEvent.ACTION_DOWN) {
                    val x = e.x; val y = e.y
                    if (btnResume.contains(x, y)) screen = Screen.GAME
                    if (btnRestart.contains(x, y)) { engine.init(); screen = Screen.GAME }
                    if (btnMenu.contains(x, y)) screen = Screen.MENU
                }
            }
            Screen.GAMEOVER -> {
                if (e.actionMasked == MotionEvent.ACTION_DOWN) {
                    val x = e.x; val y = e.y
                    if (btnRestart.contains(x, y)) { engine.init(); screen = Screen.GAME }
                    if (btnMenu.contains(x, y)) screen = Screen.MENU
                }
            }
        }
        return true
    }

    // ============================================================
    // Helpers de dibujo
    // ============================================================
    private fun drawButton(canvas: Canvas, rect: RectF, label: String, color: Int) {
        rectPaint.color = color
        canvas.drawRoundRect(rect, 16f, 16f, rectPaint)
        textPaint.color = Color.WHITE
        textPaint.textAlign = Paint.Align.CENTER
        textPaint.textSize = rect.height() * 0.4f
        textPaint.typeface = Typeface.DEFAULT_BOLD
        canvas.drawText(label, rect.centerX(), rect.centerY() + textPaint.textSize * 0.35f, textPaint)
        textPaint.typeface = Typeface.DEFAULT
    }

    private fun drawGround(canvas: Canvas, w: Float, h: Float) {
        // Grid sutil para dar sensación de movimiento
        val gridSize = 120f
        paint.color = Color.argb(25, 255, 255, 255)
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = 1f

        val startX = -((camX % gridSize) + gridSize) % gridSize
        val startZ = -((camZ % gridSize) + gridSize) % gridSize

        var x = startX
        while (x < w) {
            canvas.drawLine(x, 0f, x, h, paint)
            x += gridSize
        }
        var z = startZ
        while (z < h) {
            canvas.drawLine(0f, z, w, z, paint)
            z += gridSize
        }
        paint.style = Paint.Style.FILL
    }

    private fun dayNightColor(): Int {
        val t = engine.worldTime
        return when {
            t in 6f..8f -> { // amanecer
                val f = (t - 6f) / 2f
                lerpColor(Color.rgb(40, 30, 50), Color.rgb(135, 190, 160), f)
            }
            t in 8f..17f -> { // día
                Color.rgb(135, 190, 160)
            }
            t in 17f..19f -> { // atardecer
                val f = (t - 17f) / 2f
                lerpColor(Color.rgb(135, 190, 160), Color.rgb(50, 35, 55), f)
            }
            t in 19f..21f -> { // anochecer
                val f = (t - 19f) / 2f
                lerpColor(Color.rgb(50, 35, 55), Color.rgb(10, 15, 35), f)
            }
            else -> { // noche
                Color.rgb(10, 15, 35)
            }
        }
    }

    private fun lerpColor(a: Int, b: Int, f: Float): Int {
        val af = f.coerceIn(0f, 1f)
        val ar = Color.red(a); val ag = Color.green(a); val ab = Color.blue(a)
        val br = Color.red(b); val bg = Color.green(b); val bb = Color.blue(b)
        return Color.rgb(
            (ar + (br - ar) * af).toInt(),
            (ag + (bg - ag) * af).toInt(),
            (ab + (bb - ab) * af).toInt()
        )
    }

    private fun layoutButtons(w: Int, h: Int) {
        // Ya se dibujan en render, solo inicializar joystick
        joystick.layout(w, h)
    }

    private fun degrees(rad: Float): Float = Math.toDegrees(rad.toDouble()).toFloat()
}
