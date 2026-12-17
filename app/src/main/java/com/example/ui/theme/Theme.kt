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
    primary = SabrZenColors.OffWhite,
    onPrimary = SabrZenColors.PureBlack,
    primaryContainer = SabrZenColors.ElevatedCharcoal,
    onPrimaryContainer = SabrZenColors.OffWhite,
    secondary = SabrZenColors.SignalRed,
    onSecondary = SabrZenColors.PureWhite,
    secondaryContainer = SabrZenColors.SignalRedSoftDark,
    onSecondaryContainer = SabrZenColors.OffWhite,
    tertiary = SabrZenColors.ConcreteGray,
    onTertiary = SabrZenColors.PureBlack,
    background = SabrZenColors.PureBlack,
    onBackground = SabrZenColors.OffWhite,
    surface = SabrZenColors.DeepCharcoal,
    onSurface = SabrZenColors.OffWhite,
    surfaceVariant = SabrZenColors.ElevatedCharcoal,
    onSurfaceVariant = SabrZenColors.ConcreteGray,
    outline = SabrZenColors.SubtleDarkBorder,
    outlineVariant = SabrZenColors.StrongDarkBorder,
    error = SabrZenColors.SignalRed,
    onError = SabrZenColors.PureWhite
)

private val LightColorScheme = lightColorScheme(
    primary = SabrZenColors.PureBlack,
    onPrimary = SabrZenColors.OffWhite,
    primaryContainer = SabrZenColors.LightSurfaceVariant,
    onPrimaryContainer = SabrZenColors.PureBlack,
    secondary = SabrZenColors.SignalRed,
    onSecondary = SabrZenColors.PureWhite,
    secondaryContainer = SabrZenColors.SignalRedSoftLight,
    onSecondaryContainer = SabrZenColors.PureBlack,
    tertiary = SabrZenColors.MutedGrayLight,
    onTertiary = SabrZenColors.PureWhite,
    background = SabrZenColors.OffWhite,
    onBackground = SabrZenColors.PureBlack,
    surface = SabrZenColors.PureWhite,
    onSurface = SabrZenColors.PureBlack,
    surfaceVariant = SabrZenColors.LightSurfaceVariant,
    onSurfaceVariant = SabrZenColors.MutedGrayLight,
    outline = SabrZenColors.SubtleLightBorder,
    outlineVariant = SabrZenColors.StrongLightBorder,
    error = SabrZenColors.SignalRed,
    onError = SabrZenColors.PureWhite
)

private val DarkExtendedColors = SabrZenExtendedColors(
    signalRed = SabrZenColors.SignalRed,
    signalRedContainer = SabrZenColors.SignalRedSoftDark,
    borderSubtle = SabrZenColors.SubtleDarkBorder,
    borderStrong = SabrZenColors.StrongDarkBorder,
    dotGrid = SabrZenColors.ConcreteGray.copy(alpha = 0.24f),
    textMuted = SabrZenColors.ConcreteGray,
    surfaceElevated = SabrZenColors.ElevatedCharcoal,
    isDark = true
)

private val LightExtendedColors = SabrZenExtendedColors(
    signalRed = SabrZenColors.SignalRed,
    signalRedContainer = SabrZenColors.SignalRedSoftLight,
    borderSubtle = SabrZenColors.SubtleLightBorder,
    borderStrong = SabrZenColors.StrongLightBorder,
    dotGrid = SabrZenColors.MutedGrayLight.copy(alpha = 0.20f),
    textMuted = SabrZenColors.MutedGrayLight,
    surfaceElevated = SabrZenColors.LightSurfaceVariant,
    isDark = false
)

val LocalSabrZenColors = staticCompositionLocalOf { DarkExtendedColors }

val SabrZenShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(18.dp),
    extraLarge = RoundedCornerShape(24.dp)
)

object SabrZenThemeTokens {
    val colors: SabrZenExtendedColors
        @Composable
        @ReadOnlyComposable
        get() = LocalSabrZenColors.current
}

@Composable
fun SabrZenTheme(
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
    val typography = SabrZenTypography.materialTypography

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

    CompositionLocalProvider(LocalSabrZenColors provides extendedColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = typography,
            shapes = SabrZenShapes,
            content = content
        )
    }
}

internal tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}
