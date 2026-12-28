package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val NeonColorScheme = darkColorScheme(
    primary = NeonCyan,
    onPrimary = VoidAbyss,
    primaryContainer = NeonBlueBg,
    onPrimaryContainer = NeonCyanSoft,
    secondary = NeonViolet,
    onSecondary = NeonText,
    secondaryContainer = NeonPurpleBg,
    onSecondaryContainer = NeonVioletSoft,
    tertiary = NeonLime,
    onTertiary = VoidAbyss,
    background = VoidAbyss,
    onBackground = NeonText,
    surface = PanelSolid,
    onSurface = NeonText,
    surfaceVariant = PanelDark,
    onSurfaceVariant = NeonCyanMuted,
    error = NeonRed,
    onError = NeonText,
    outline = NeonCyan
)

private val NeonShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(12.dp),
    large = RoundedCornerShape(16.dp)
)

@Composable
fun NeonRaceTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = NeonColorScheme,
        typography = NeonTypography,
        shapes = NeonShapes,
        content = content
    )
}
