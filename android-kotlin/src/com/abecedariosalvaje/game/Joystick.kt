package com.abecedariosalvaje.game

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.view.MotionEvent
import kotlin.math.hypot

/**
 * Joystick virtual táctil para mover al personaje.
 * Zona de movimiento a la izquierda + botones de acción a la derecha.
 */
class Joystick {

    // Joystick de movimiento (izquierda)
    var baseX = 0f; var baseY = 0f
    var knobX = 0f; var knobY = 0f
    private var active = false
    private var touchId = -1
    val radius = 130f
    val knobRadius = 55f

    // Eje normalizado (-1..1)
    var axisX = 0f; var axisY = 0f

    // Botones de acción (derecha)
    var btnInteract = RectF()
    var btnAttack = RectF()
    var btnSprint = RectF()
    private var interactPressed = false
    private var attackPressed = false
    private var sprintPressed = false

    // Eventos de un solo disparo (consumidos por el game loop)
    var interactJustPressed = false
    var attackJustPressed = false

    fun layout(w: Int, h: Int) {
        // Joystick abajo-izquierda
        baseX = 170f
        baseY = h - 170f
        knobX = baseX
        knobY = baseY

        // Botones abajo-derecha
        val bx = w - 160f
        val by = h - 170f
        btnInteract = RectF(bx - 65f, by - 65f, bx + 65f, by + 65f)
        btnAttack = RectF(bx - 200f, by - 65f, bx - 70f, by + 65f)
        btnSprint = RectF(bx - 65f, by - 210f, bx + 65f, by - 80f)
    }

    fun onTouch(e: MotionEvent): Boolean {
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> {
                val idx = e.actionIndex
                val id = e.getPointerId(idx)
                val x = e.getX(idx); val y = e.getY(idx)

                // ¿Tocó el joystick?
                if (!active && hypot(x - baseX, y - baseY) < radius * 1.8f) {
                    active = true; touchId = id
                    updateKnob(x, y)
                    return true
                }
                // ¿Tocó algún botón?
                if (btnInteract.contains(x, y)) { interactPressed = true; interactJustPressed = true; return true }
                if (btnAttack.contains(x, y)) { attackPressed = true; attackJustPressed = true; return true }
                if (btnSprint.contains(x, y)) { sprintPressed = true; return true }
            }
            MotionEvent.ACTION_MOVE -> {
                if (active) {
                    val idx = e.findPointerIndex(touchId)
                    if (idx >= 0) updateKnob(e.getX(idx), e.getY(idx))
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP, MotionEvent.ACTION_CANCEL -> {
                val id = e.getPointerId(e.actionIndex)
                if (id == touchId) {
                    active = false; touchId = -1
                    axisX = 0f; axisY = 0f
                    knobX = baseX; knobY = baseY
                }
                // Detectar soltar botones
                val idx = e.actionIndex
                val x = e.getX(idx); val y = e.getY(idx)
                if (btnInteract.contains(x, y)) interactPressed = false
                if (btnAttack.contains(x, y)) attackPressed = false
                if (btnSprint.contains(x, y)) sprintPressed = false
                // Si se soltó en zona de joystick, reset
                if (!active) { axisX = 0f; axisY = 0f; knobX = baseX; knobY = baseY }
            }
        }
        return false
    }

    private fun updateKnob(x: Float, y: Float) {
        var dx = x - baseX; var dy = y - baseY
        val dist = hypot(dx, dy)
        if (dist > radius) { dx = dx / dist * radius; dy = dy / dist * radius }
        knobX = baseX + dx; knobY = baseY + dy
        axisX = dx / radius; axisY = dy / radius
    }

    fun consumeInteract(): Boolean { val v = interactJustPressed; interactJustPressed = false; return v }
    fun consumeAttack(): Boolean { val v = attackJustPressed; attackJustPressed = false; return v }
    fun isSprinting(): Boolean = sprintPressed

    fun draw(canvas: Canvas, paint: Paint) {
        // Sombra joystick
        paint.color = Color.argb(60, 0, 0, 0)
        paint.style = Paint.Style.FILL
        canvas.drawCircle(baseX, baseY + 4f, radius, paint)
        // Base joystick
        paint.color = Color.argb(70, 255, 255, 255)
        canvas.drawCircle(baseX, baseY, radius, paint)
        paint.color = Color.argb(120, 255, 255, 255)
        paint.style = Paint.Style.STROKE; paint.strokeWidth = 3f
        canvas.drawCircle(baseX, baseY, radius, paint)
        paint.style = Paint.Style.FILL
        // Knob
        paint.color = Color.argb(180, 255, 255, 255)
        canvas.drawCircle(knobX, knobY, knobRadius, paint)

        // Botón Interactuar
        paint.color = if (interactPressed) Color.argb(160, 100, 220, 120) else Color.argb(80, 100, 220, 120)
        canvas.drawRoundRect(btnInteract, 20f, 20f, paint)
        paint.color = Color.WHITE; paint.textAlign = Paint.Align.CENTER
        paint.textSize = 28f
        canvas.drawText("E", btnInteract.centerX(), btnInteract.centerY() + 10f, paint)

        // Botón Atacar
        paint.color = if (attackPressed) Color.argb(160, 230, 80, 80) else Color.argb(80, 230, 80, 80)
        canvas.drawRoundRect(btnAttack, 20f, 20f, paint)
        paint.color = Color.WHITE; paint.textSize = 28f
        canvas.drawText("F", btnAttack.centerX(), btnAttack.centerY() + 10f, paint)

        // Botón Correr
        paint.color = if (sprintPressed) Color.argb(160, 230, 200, 80) else Color.argb(80, 230, 200, 80)
        canvas.drawRoundRect(btnSprint, 20f, 20f, paint)
        paint.color = Color.WHITE; paint.textSize = 24f
        canvas.drawText("RUN", btnSprint.centerX(), btnSprint.centerY() + 8f, paint)
    }
}
