package com.abecedariosalvaje.game

import kotlin.math.*
import kotlin.random.Random

// ============================================================
// Motor del juego: estado, mundo, físicas, IA
// ============================================================
class GameEngine {

    // ---- Mundo ----
    val WORLD_SIZE = 5000f     // tamaño total del mundo en px
    val WALK_LIMIT = WORLD_SIZE / 2f - 40f

    // ---- Jugador ----
    var playerX = 0f; var playerZ = 0f
    var playerYaw = 0f
    var playerFacing = 0f // dirección de ataque

    // ---- Entidades ----
    val shrines = mutableListOf<LetterShrine>()
    val resources = mutableListOf<Resource>()
    val animals = mutableListOf<Animal>()

    // ---- Sistemas ----
    val survival = Survival()
    val inventory = Inventory()

    // ---- Tiempo / clima ----
    var worldTime = 7.5f       // hora del día (0..24)
    val DAY_LENGTH = 1200f     // 20 min reales = 1 día completo
    var isNight: Boolean = false

    // ---- Acciones ----
    var jumpY = 0f; var jumpVel = 0f
    var dodgeTimer = 0f; var invuln = 0f
    var attackTimer = 0f; var attackCd = 0f
    var hurtTimer = 0f

    // ---- Mochila / fogata ----
    var fireX = 0f; var fireZ = 0f; var fireTimer = 0f
    var torchLit = false; var torchFuel = 0f

    // ---- Progreso ----
    var lettersFound = 0
    var totalPoints = 0
    val missionsDone = mutableSetOf<String>()

    // ---- Popup de letra actual ----
    var activeLetter: LetterShrine? = null
    var popupTimer = 0f

    // ---- Notificaciones ----
    var toastText = ""
    var toastTimer = 0f

    // ---- Estado ----
    var isPlaying = false
    var isPaused = false
    var gameOver = false

    private val rng = Random(7331)

    // ============================================================
    // Inicialización
    // ============================================================
    fun init() {
        shrines.clear(); resources.clear(); animals.clear()
        playerX = 0f; playerZ = 0f
        worldTime = 7.5f
        lettersFound = 0; totalPoints = 0
        survival.health = 100f; survival.energy = 100f
        survival.hunger = 100f; survival.thirst = 100f
        survival.level = 1; survival.xp = 0f
        inventory.items["herb"] = 0
        inventory.items["wood"] = 3   // 3 leña inicial
        inventory.items["water"] = 1
        inventory.items["fruit"] = 1
        fireTimer = 0f; torchLit = false; torchFuel = 0f
        gameOver = false
        isPlaying = true

        generateShrines()
        generateResources()
        generateAnimals()
    }

    private fun generateShrines() {
        for ((i, ld) in LETTERS.withIndex()) {
            val angle = (i.toFloat() / LETTERS.size) * PI * 2f
            val dist = 400f + (i % 5) * 180f + rng.nextFloat() * 200f
            val x = (cos(angle) * dist).toFloat().coerceIn(-WALK_LIMIT, WALK_LIMIT)
            val z = (sin(angle) * dist).toFloat().coerceIn(-WALK_LIMIT, WALK_LIMIT)
            shrines.add(LetterShrine(ld, x, z))
        }
    }

    private fun generateResources() {
        val types = listOf(
            ResType.HERB to 120,
            ResType.WOOD to 150,
            ResType.WATER to 50,
            ResType.FRUIT to 100
        )
        for ((type, count) in types) {
            var placed = 0
            var guard = 0
            while (placed < count && guard++ < 8000) {
                val x = (rng.nextFloat() * 2f - 1f) * WALK_LIMIT
                val z = (rng.nextFloat() * 2f - 1f) * WALK_LIMIT
                // No poner cerca del centro (campamento)
                if (abs(x) < 80 && abs(z) < 80) continue
                // Separación mínima entre recursos
                var tooClose = false
                for (r in resources) {
                    if (hypot(r.x - x, r.z - z) < 55f) { tooClose = true; break }
                }
                if (tooClose) continue
                resources.add(Resource(type, x, z))
                placed++
            }
        }
    }

    private fun generateAnimals() {
        val species = listOf(
            AnimalKind.RABBIT to 8,
            AnimalKind.DEER to 5,
            AnimalKind.SQUIRREL to 6,
            AnimalKind.WOLF to 5,
            AnimalKind.BOAR to 4,
            AnimalKind.SNAKE to 5
        )
        for ((kind, count) in species) {
            repeat(count) {
                var guard = 0
                while (guard++ < 400) {
                    val x = (rng.nextFloat() * 2f - 1f) * WALK_LIMIT
                    val z = (rng.nextFloat() * 2f - 1f) * WALK_LIMIT
                    if (abs(x) < 120 && abs(z) < 120) continue // lejos del campamento
                    var tooClose = false
                    for (a in animals) {
                        if (hypot(a.x - x, a.z - z) < 60f) { tooClose = true; break }
                    }
                    if (tooClose) continue
                    animals.add(Animal(kind, x, z))
                    return@repeat
                }
            }
        }
    }

    // ============================================================
    // Bucle de actualización (dt en segundos)
    // ============================================================
    fun update(dt: Float, moveX: Float, moveZ: Float, sprinting: Boolean) {
        if (!isPlaying || isPaused || gameOver) return

        // ---- Tiempo del mundo ----
        worldTime += (24f / DAY_LENGTH) * dt
        if (worldTime >= 24f) worldTime -= 24f
        isNight = worldTime < 6f || worldTime > 19f

        // ---- Movimiento del jugador ----
        val speed = if (sprinting && survival.energy > 4) 220f else 140f
        val len = hypot(moveX, moveZ)
        var dx = 0f; var dz = 0f
        if (len > 0.15f) {
            dx = moveX / len; dz = moveZ / len
            playerX += dx * speed * dt
            playerZ += dz * speed * dt
            playerYaw = atan2(dx, dz)
            playerFacing = playerYaw
            // Limitar al mundo
            playerX = playerX.coerceIn(-WALK_LIMIT, WALK_LIMIT)
            playerZ = playerZ.coerceIn(-WALK_LIMIT, WALK_LIMIT)
        }
        val moving = len > 0.15f

        // ---- Física salto ----
        if (jumpVel != 0f || jumpY > 0f) {
            jumpVel -= 550f * dt
            jumpY += jumpVel * dt
            if (jumpY <= 0f) { jumpY = 0f; jumpVel = 0f }
        }

        // ---- Temporizadores ----
        dodgeTimer = (dodgeTimer - dt).coerceAtLeast(0f)
        invuln = (invuln - dt).coerceAtLeast(0f)
        attackTimer = (attackTimer - dt).coerceAtLeast(0f)
        attackCd = (attackCd - dt).coerceAtLeast(0f)
        hurtTimer = (hurtTimer - dt).coerceAtLeast(0f)

        // ---- Supervivencia ----
        survival.update(dt, moving, sprinting)
        if (survival.health <= 0) {
            gameOver = true
            toast("¡Te desmayaste! Toca para reiniciar", 5f)
        }

        // ---- Fogata ----
        if (fireTimer > 0) {
            fireTimer -= dt
            if (fireTimer <= 0) toast("La fogata se apagó", 2.5f)
        }
        if (torchLit) {
            torchFuel -= dt
            if (torchFuel <= 0) { torchLit = false; toast("Se apagó la antorcha", 2.5f) }
        }

        // ---- Recursos respawn ----
        for (r in resources) r.update(dt)

        // ---- Santuarios: pulso ----
        for (s in shrines) s.update(dt)

        // ---- IA de animales ----
        updateAnimals(dt)

        // ---- Popup de letra ----
        if (popupTimer > 0) popupTimer -= dt
        if (toastTimer > 0) toastTimer -= dt
    }

    private fun updateAnimals(dt: Float) {
        for (a in animals) {
            a.update(dt)
            val d = hypot(playerX - a.x, playerZ - a.z)
            val detectMult = if (isNight) 1.35f else 1f
            val detect = a.kind.detectRange * detectMult

            // Fogata ahuyenta depredadores
            if (a.kind.dangerous && fireTimer > 0 && hypot(a.x - fireX, a.z - fireZ) < 250f) {
                a.state = "flee"; a.timer = 2f
            }

            when {
                a.state == "stunned" || a.state == "flee" -> {
                    // Alejarse del jugador
                    val away = atan2(a.x - playerX, a.z - playerZ)
                    moveAnimal(a, away, a.kind.speed * 0.8f, dt)
                    if (a.timer <= 0 && a.stunTimer <= 0) a.state = "wander"
                }
                a.kind.dangerous && d < detect -> {
                    a.state = "chase"
                    val ang = atan2(playerX - a.x, playerZ - a.z)
                    moveAnimal(a, ang, a.kind.speed * (if (isNight) 1.18f else 1f), dt)
                    // Ataque
                    if (d < 50f && a.cooldown <= 0 && invuln <= 0) {
                        val dmg = a.kind.damage * (if (isNight) 1.25f else 1f)
                        val dead = survival.takeDamage(dmg)
                        invuln = 0.75f; hurtTimer = 0.45f
                        toast("${a.kind.label} te atacó! -${dmg.toInt()} ❤️", 2f)
                        a.cooldown = 2.6f
                        a.state = "flee"; a.timer = 2.2f
                        if (dead) { gameOver = true; toast("¡Game Over! Toca para reiniciar", 999f) }
                    }
                }
                !a.kind.dangerous && d < detect -> {
                    a.state = "flee"
                    val away = atan2(a.x - playerX, a.z - playerZ)
                    moveAnimal(a, away, a.kind.speed, dt)
                }
                else -> {
                    a.state = "wander"
                    if (a.timer <= 0) {
                        a.yaw += (if (sin(0.7f + a.phase) > 0) 1 else -1) * 1.8f
                        a.timer = 2f + abs(sin(a.phase)) * 3f
                    }
                    moveAnimal(a, a.yaw, 40f, dt)
                }
            }
        }
    }

    private fun moveAnimal(a: Animal, angle: Float, speed: Float, dt: Float) {
        val nx = a.x + sin(angle) * speed * dt
        val nz = a.z + cos(angle) * speed * dt
        a.x = nx.coerceIn(-WALK_LIMIT, WALK_LIMIT)
        a.z = nz.coerceIn(-WALK_LIMIT, WALK_LIMIT)
        a.yaw = angle
    }

    // ============================================================
    // Acciones del jugador
    // ============================================================
    fun jump(): Boolean {
        if (jumpY > 0.01f || jumpVel != 0f) return false
        if (survival.energy < 12) { toast("Sin energía para saltar", 1.5f); return false }
        survival.energy -= 12
        jumpVel = 240f
        return true
    }

    fun dodge(): Boolean {
        if (dodgeTimer > 0) return false
        if (survival.energy < 16) { toast("Sin energía para esquivar", 1.5f); return false }
        survival.energy -= 16
        dodgeTimer = 0.38f
        invuln = 0.58f
        return true
    }

    fun attack(): Boolean {
        if (attackCd > 0) return false
        if (survival.energy < 6) return false
        survival.energy -= 6
        attackTimer = 0.36f
        attackCd = 0.56f
        // Repeler animales cercanos
        var hits = 0
        for (a in animals) {
            if (!a.kind.dangerous) continue
            val d = hypot(playerX - a.x, playerZ - a.z)
            if (d > 80f) continue
            val ang = atan2(a.x - playerX, a.z - playerZ)
            if (abs(angleDelta(playerFacing, ang)) > 1.3f) continue
            // CAMBIO: el animal huye, NO causa daño
            a.state = "flee"; a.timer = 4f
            a.cooldown = 3f
            hits++
        }
        if (hits > 0) {
            val xp = 15 * hits
            survival.addXp(xp)
            totalPoints += 10 * hits
            toast("Animal repelido! +${xp} XP", 2f)
        }
        return true
    }

    fun interact(): Boolean {
        // 1) ¿Letra cerca?
        for (s in shrines) {
            if (s.discovered) continue
            if (hypot(playerX - s.x, playerZ - s.z) < s.radius() + 30f) {
                s.discovered = true
                lettersFound++
                totalPoints += 100
                val leveled = survival.addXp(50)
                activeLetter = s
                popupTimer = 6f
                toast("¡Letra ${s.data.letter} encontrada! +50 XP", 3f)
                if (lettersFound >= 27) toast("¡ABECEDARIO COMPLETO! Eres Maestro!", 5f)
                if (leveled) toast("¡Subiste al nivel ${survival.level}!", 3f)
                return true
            }
        }
        // 2) ¿Recurso cerca?
        for (r in resources) {
            if (!r.available) continue
            if (hypot(playerX - r.x, playerZ - r.z) < r.radius() + 25f) {
                r.available = false
                r.respawnTimer = r.type.respawnTime()
                when (r.type) {
                    ResType.HERB -> { inventory.add("herb"); toast("Recogiste hierba 🌿", 2f) }
                    ResType.WOOD -> { inventory.add("wood"); toast("Recogiste leña 🪵", 2f) }
                    ResType.WATER -> { inventory.add("water"); survival.thirst = (survival.thirst + 12f).coerceAtMost(100f); toast("Bebiste agua 💧", 2f) }
                    ResType.FRUIT -> { inventory.add("fruit"); toast("Recogiste fruta 🍎", 2f) }
                }
                survival.addXp(6)
                totalPoints += 5
                return true
            }
        }
        // 3) ¿Fogata cerca?
        if (fireTimer > 0 && hypot(playerX - fireX, playerZ - fireZ) < 100f) {
            survival.health = 100f; survival.energy = 100f
            toast("Descansaste junto a la fogata", 3f)
            return true
        }
        return false
    }

    fun craftCampfire(): Boolean {
        if (inventory.count("wood") < 2) { toast("Necesitas 2 leñas para la fogata", 2.5f); return false }
        if (fireTimer > 0) { toast("Ya hay una fogata encendida", 2f); return false }
        inventory.remove("wood", 2)
        fireX = playerX; fireZ = playerZ; fireTimer = 130f
        survival.addXp(10)
        totalPoints += 10
        toast("¡Fogata encendida! 🔥 (2 min)", 3.5f)
        return true
    }

    fun craftTorch(): Boolean {
        if (inventory.count("wood") < 2 || inventory.count("herb") < 1) {
            toast("Necesitas 2 leñas + 1 hierba", 2.5f); return false
        }
        inventory.remove("wood", 2); inventory.remove("herb", 1)
        torchFuel = 150f
        toast("Antorcha lista! Toca el botón para encenderla", 3f)
        return true
    }

    fun toggleTorch(): Boolean {
        if (torchLit) { torchLit = false; toast("Antorcha apagada", 1.5f); return true }
        if (torchFuel <= 0) { toast("Sin combustible. Fabrica una antorcha", 2.5f); return false }
        torchLit = true
        toast("¡Antorcha encendida! 🔥", 2f)
        return true
    }

    fun craftBandage(): Boolean {
        if (inventory.count("herb") < 2) { toast("Necesitas 2 hierbas", 2f); return false }
        inventory.remove("herb", 2)
        survival.health = (survival.health + 45f).coerceAtMost(100f)
        toast("Fabricaste un vendaje 🩹 +45 vida", 2.5f)
        return true
    }

    fun useItem(type: String): Boolean {
        if (inventory.count(type) <= 0) return false
        when (type) {
            "herb" -> { inventory.remove("herb"); survival.health = (survival.health + 22f).coerceAtMost(100f); toast("Usaste hierba +22 ❤️", 2f) }
            "water" -> { inventory.remove("water"); survival.thirst = (survival.thirst + 38f).coerceAtMost(100f); toast("Bebiste agua +38 💧", 2f) }
            "fruit" -> { inventory.remove("fruit"); survival.hunger = (survival.hunger + 20f).coerceAtMost(100f); toast("Comiste fruta +20 🍎", 2f) }
            "wood" -> return false
        }
        return true
    }

    // ============================================================
    // Helpers
    // ============================================================
    fun toast(msg: String, dur: Float = 2.5f) {
        toastText = msg; toastTimer = dur
    }

    fun nearestShrine(): LetterShrine? {
        var best: LetterShrine? = null; var bd = Float.MAX_VALUE
        for (s in shrines) {
            if (s.discovered) continue
            val d = hypot(playerX - s.x, playerZ - s.z)
            if (d < bd) { bd = d; best = s }
        }
        return best
    }

    fun distanceToNearestShrine(): Float {
        return nearestShrine()?.let { hypot(playerX - it.x, playerZ - it.z) } ?: 0f
    }

    companion object {
        fun angleDelta(a: Float, b: Float): Float {
            var d = a - b
            while (d > PI) d -= 2 * PI.toFloat()
            while (d < -PI) d += 2 * PI.toFloat()
            return d
        }
    }
}

private fun ResType.respawnTime(): Float = when (this) {
    ResType.HERB -> 110f
    ResType.WOOD -> 100f
    ResType.WATER -> 50f
    ResType.FRUIT -> 95f
}
