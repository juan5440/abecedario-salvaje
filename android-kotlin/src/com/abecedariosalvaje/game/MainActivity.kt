package com.abecedariosalvaje.game

import android.app.Activity
import android.os.Bundle
import android.view.WindowManager

/**
 * Abecedario Salvaje · Kotlin para Android
 * Juego 2D top-down de supervivencia y aprendizaje de las 27 letras.
 */
class MainActivity : Activity() {

    private lateinit var gameView: GameView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Pantalla completa y siempre encendida
        window.setFlags(
            WindowManager.LayoutParams.FLAG_FULLSCREEN or
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
            WindowManager.LayoutParams.FLAG_FULLSCREEN or
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        )

        gameView = GameView(this)
        setContentView(gameView)
    }

    override fun onPause() {
        super.onPause()
        gameView.pause()
    }

    override fun onResume() {
        super.onResume()
        gameView.resume()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // No hacer nada: el botón atrás no cierra el juego
        // (se gestiona dentro del juego)
        if (!gameView.handleBack()) {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }
}
