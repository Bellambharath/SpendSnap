package com.snap.spendsnap.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

private val DarkColorScheme = darkColorScheme(
    primary = TealAccent,
    secondary = TealLight,
    background = DarkGray900,
    surface = DarkGray800,
    onPrimary = DarkGray900,
    onBackground = TextLightPrimary,
    onSurface = TextLightPrimary,
    error = StatusError
)

private val LightColorScheme = lightColorScheme(
    primary = TealLight,
    secondary = TealDark,
    background = LightGray50,
    surface = LightGray100,
    onPrimary = TextLightPrimary,
    onBackground = TextDarkPrimary,
    onSurface = TextDarkPrimary,
    error = StatusError
)

@Composable
fun SpendSnapTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            window.statusBarColor = colorScheme.background.toArgb()
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = !darkTheme
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}
