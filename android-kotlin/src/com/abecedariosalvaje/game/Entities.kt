package com.abecedariosalvaje.game

import android.graphics.Color
import kotlin.math.sin

// ============================================================
// Datos de las 27 letras del abecedario español
// ============================================================
data class LetterData(
    val letter: String,
    val word: String,
    val upper: String,
    val color: Int
)

val LETTERS: List<LetterData> = listOf(
    LetterData("A", "Abeja", "ABEJA", Color.rgb(230, 180, 40)),
    LetterData("B", "Bosque", "BOSQUE", Color.rgb(60, 160, 80)),
    LetterData("C", "Conejo", "CONEJO", Color.rgb(200, 160, 120)),
    LetterData("D", "Dorado", "DORADO", Color.rgb(240, 200, 60)),
    LetterData("E", "Estrella", "ESTRELLA", Color.rgb(120, 160, 240)),
    LetterData("F", "Fogata", "FOGATA", Color.rgb(240, 100, 50)),
    LetterData("G", "Gato", "GATO", Color.rgb(180, 140, 90)),
    LetterData("H", "Hierba", "HIERBA", Color.rgb(80, 190, 80)),
    LetterData("I", "Isla", "ISLA", Color.rgb(70, 180, 200)),
    LetterData("J", "Jaguar", "JAGUAR", Color.rgb(200, 160, 60)),
    LetterData("K", "Kayak", "KAYAK", Color.rgb(100, 140, 200)),
    LetterData("L", "Luna", "LUNA", Color.rgb(200, 200, 230)),
    LetterData("M", "Montaña", "MONTAÑA", Color.rgb(140, 120, 100)),
    LetterData("N", "Nido", "NIDO", Color.rgb(160, 120, 80)),
    LetterData("Ñ", "Ñandú", "ÑANDÚ", Color.rgb(180, 100, 60)),
    LetterData("O", "Oso", "OSO", Color.rgb(140, 90, 60)),
    LetterData("P", "Paloma", "PALOMA", Color.rgb(200, 200, 210)),
    LetterData("Q", "Quebrada", "QUEBRADA", Color.rgb(90, 150, 180)),
    LetterData("R", "Río", "RÍO", Color.rgb(70, 160, 220)),
    LetterData("S", "Sol", "SOL", Color.rgb(250, 210, 60)),
    LetterData("T", "Tigre", "TIGRE", Color.rgb(220, 150, 50)),
    LetterData("U", "Urraca", "URRACA", Color.rgb(100, 100, 140)),
    LetterData("V", "Venado", "VENADO", Color.rgb(170, 130, 90)),
    LetterData("W", "Wapiti", "WAPITI", Color.rgb(150, 110, 70)),
    LetterData("X", "Xilofón", "XILOFÓN", Color.rgb(160, 160, 180)),
    LetterData("Y", "Yerba", "YERBA", Color.rgb(100, 180, 100)),
    LetterData("Z", "Zorro", "ZORRO", Color.rgb(220, 130, 60))
)

// ============================================================
// Santuario de letra
// ============================================================
class LetterShrine(
    val data: LetterData,
    var x: Float,
    var z: Float
) {
    var discovered = false
    var pulseT = 0f

    fun update(dt: Float) { pulseT += dt }

    fun radius(): Float = 55f
}

// ============================================================
// Recursos coleccionables
// ============================================================
enum class ResType(val label: String, val emoji: String, val color: Int) {
    HERB("Hierba medicinal", "🌿", Color.rgb(100, 210, 100)),
    WOOD("Leña seca", "🪵", Color.rgb(140, 100, 60)),
    WATER("Manantial", "💧", Color.rgb(100, 190, 230)),
    FRUIT("Frutos del bosque", "🍎", Color.rgb(230, 100, 60))
}

class Resource(
    val type: ResType,
    var x: Float,
    var z: Float
) {
    var available = true
    var respawnTimer = 0f
    fun update(dt: Float) {
        if (!available) {
            respawnTimer -= dt
            if (respawnTimer <= 0f) available = true
        }
    }
    fun radius(): Float = 40f
}

// ============================================================
// Animales
// ============================================================
enum class AnimalKind(
    val label: String,
    val dangerous: Boolean,
    val speed: Float,
    val damage: Float,
    val color: Int,
    val detectRange: Float
) {
    RABBIT("Conejo", false, 120f, 0f, Color.rgb(190, 170, 140), 200f),
    DEER("Venado", false, 100f, 0f, Color.rgb(170, 120, 70), 250f),
    SQUIRREL("Ardilla", false, 130f, 0f, Color.rgb(160, 100, 50), 180f),
    WOLF("Lobo", true, 85f, 12f, Color.rgb(110, 115, 120), 320f),
    BOAR("Jabalí", true, 70f, 16f, Color.rgb(75, 56, 43), 280f),
    SNAKE("Serpiente", true, 60f, 9f, Color.rgb(75, 122, 54), 240f)
}

class Animal(
    val kind: AnimalKind,
    var x: Float,
    var z: Float
) {
    var yaw = 0f
    var state = "wander" // wander | chase | flee | stunned
    var timer = 1f + (Math.random() * 4).toFloat()
    var cooldown = 0f
    var phase = (Math.random() * Math.PI * 2).toFloat()
    var stunTimer = 0f

    fun update(dt: Float) {
        timer -= dt
        cooldown = (cooldown - dt).coerceAtLeast(0f)
        stunTimer = (stunTimer - dt).coerceAtLeast(0f)
    }
    fun radius(): Float = 35f
}

// ============================================================
// Estadísticas de supervivencia
// ============================================================
class Survival {
    var health = 100f
    var energy = 100f
    var hunger = 100f
    var thirst = 100f
    var level = 1
    var xp = 0f

    fun update(dt: Float, moving: Boolean, sprinting: Boolean) {
        // Energía
        if (moving && sprinting && energy > 0) energy = (energy - 8.5f * dt).coerceAtLeast(0f)
        else if (moving) energy = (energy - 1.2f * dt).coerceAtLeast(0f)
        else energy = (energy + 15f * dt).coerceAtMost(100f)

        // Hambre y sed
        val rate = 1f + (level - 1) * 0.04f
        hunger = (hunger - 0.22f * rate * dt).coerceAtLeast(0f)
        thirst = (thirst - 0.32f * rate * dt).coerceAtLeast(0f)

        // Daño por hambre/sed
        if (hunger <= 0 || thirst <= 0) {
            health = (health - 2.2f * dt).coerceAtLeast(0f)
        } else if (hunger > 65 && thirst > 65 && health < 100) {
            health = (health + 0.35f * dt).coerceAtMost(100f)
        }
    }

    fun xpNeeded(): Int = 100 + (level - 1) * 45

    fun addXp(amount: Int): Boolean {
        xp += amount
        var leveled = false
        while (xp >= xpNeeded()) {
            xp -= xpNeeded()
            level++
            health = 100f; energy = 100f
            leveled = true
        }
        return leveled
    }

    fun takeDamage(amount: Float): Boolean {
        health = (health - amount).coerceAtLeast(0f)
        return health <= 0
    }
}

// ============================================================
// Inventario
// ============================================================
class Inventory {
    val items = mutableMapOf(
        "herb" to 0,
        "wood" to 0,
        "water" to 1,
        "fruit" to 1
    )

    fun add(type: String, n: Int = 1) {
        items[type] = (items[type] ?: 0) + n
    }

    fun remove(type: String, n: Int = 1): Boolean {
        val cur = items[type] ?: 0
        if (cur < n) return false
        items[type] = cur - n
        return true
    }

    fun count(type: String): Int = items[type] ?: 0
}
