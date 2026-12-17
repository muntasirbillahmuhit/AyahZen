package com.example.ui.theme

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat
import com.example.data.ThemeMode

private val DarkColorScheme = darkColorScheme(
    primary = AyahZenColors.OffWhite,
    onPrimary = AyahZenColors.PureBlack,
    primaryContainer = AyahZenColors.ElevatedCharcoal,
    onPrimaryContainer = AyahZenColors.OffWhite,
    secondary = AyahZenColors.SignalRed,
    onSecondary = AyahZenColors.PureWhite,
    secondaryContainer = AyahZenColors.SignalRedSoftDark,
    onSecondaryContainer = AyahZenColors.OffWhite,
    tertiary = AyahZenColors.ConcreteGray,
    onTertiary = AyahZenColors.PureBlack,
    background = AyahZenColors.PureBlack,
    onBackground = AyahZenColors.OffWhite,
    surface = AyahZenColors.DeepCharcoal,
    onSurface = AyahZenColors.OffWhite,
    surfaceVariant = AyahZenColors.ElevatedCharcoal,
    onSurfaceVariant = AyahZenColors.ConcreteGray,
    outline = AyahZenColors.SubtleDarkBorder,
    outlineVariant = AyahZenColors.StrongDarkBorder,
    error = AyahZenColors.SignalRed,
    onError = AyahZenColors.PureWhite
)

private val LightColorScheme = lightColorScheme(
    primary = AyahZenColors.PureBlack,
    onPrimary = AyahZenColors.OffWhite,
    primaryContainer = AyahZenColors.LightSurfaceVariant,
    onPrimaryContainer = AyahZenColors.PureBlack,
    secondary = AyahZenColors.SignalRed,
    onSecondary = AyahZenColors.PureWhite,
    secondaryContainer = AyahZenColors.SignalRedSoftLight,
    onSecondaryContainer = AyahZenColors.PureBlack,
    tertiary = AyahZenColors.MutedGrayLight,
    onTertiary = AyahZenColors.PureWhite,
    background = AyahZenColors.OffWhite,
    onBackground = AyahZenColors.PureBlack,
    surface = AyahZenColors.PureWhite,
    onSurface = AyahZenColors.PureBlack,
    surfaceVariant = AyahZenColors.LightSurfaceVariant,
    onSurfaceVariant = AyahZenColors.MutedGrayLight,
    outline = AyahZenColors.SubtleLightBorder,
    outlineVariant = AyahZenColors.StrongLightBorder,
    error = AyahZenColors.SignalRed,
    onError = AyahZenColors.PureWhite
)

private val DarkExtendedColors = AyahZenExtendedColors(
    signalRed = AyahZenColors.SignalRed,
    signalRedContainer = AyahZenColors.SignalRedSoftDark,
    borderSubtle = AyahZenColors.SubtleDarkBorder,
    borderStrong = AyahZenColors.StrongDarkBorder,
    dotGrid = AyahZenColors.ConcreteGray.copy(alpha = 0.24f),
    textMuted = AyahZenColors.ConcreteGray,
    surfaceElevated = AyahZenColors.ElevatedCharcoal,
    isDark = true
)

private val LightExtendedColors = AyahZenExtendedColors(
    signalRed = AyahZenColors.SignalRed,
    signalRedContainer = AyahZenColors.SignalRedSoftLight,
    borderSubtle = AyahZenColors.SubtleLightBorder,
    borderStrong = AyahZenColors.StrongLightBorder,
    dotGrid = AyahZenColors.MutedGrayLight.copy(alpha = 0.20f),
    textMuted = AyahZenColors.MutedGrayLight,
    surfaceElevated = AyahZenColors.LightSurfaceVariant,
    isDark = false
)

val LocalAyahZenColors = staticCompositionLocalOf { DarkExtendedColors }

val AyahZenShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(18.dp),
    extraLarge = RoundedCornerShape(24.dp)
)

object AyahZenThemeTokens {
    val colors: AyahZenExtendedColors
        @Composable
        @ReadOnlyComposable
        get() = LocalAyahZenColors.current
}

@Composable
fun AyahZenTheme(
    themeMode: ThemeMode = ThemeMode.DARK,
    content: @Composable () -> Unit
) {
    val isDark = when (themeMode) {
        ThemeMode.DARK -> true
        ThemeMode.LIGHT -> false
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
    }

    val colorScheme = if (isDark) DarkColorScheme else LightColorScheme
    val extendedColors = if (isDark) DarkExtendedColors else LightExtendedColors
    val typography = AyahZenTypography.materialTypography

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = view.context.findActivity()?.window
            if (window != null) {
                window.statusBarColor = android.graphics.Color.TRANSPARENT
                window.navigationBarColor = android.graphics.Color.TRANSPARENT
                val controller = WindowCompat.getInsetsController(window, view)
                controller.isAppearanceLightStatusBars = !isDark
                controller.isAppearanceLightNavigationBars = !isDark
            }
        }
    }

    CompositionLocalProvider(LocalAyahZenColors provides extendedColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = typography,
            shapes = AyahZenShapes,
            content = content
        )
    }
}

internal tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
