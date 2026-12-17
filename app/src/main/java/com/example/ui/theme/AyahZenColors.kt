package com.example.ui.theme

import androidx.compose.ui.graphics.Color

object AyahZenColors {
    // Core Brand Palette
    val PureBlack = Color(0xFF000000)
    val DeepCharcoal = Color(0xFF121212)
    val ElevatedCharcoal = Color(0xFF1A1A1A)
    val SubtleDarkBorder = Color(0xFF282828)
    val StrongDarkBorder = Color(0xFF3E3E3E)

    val OffWhite = Color(0xFFF5F5F0)
    val PureWhite = Color(0xFFFFFFFF)
    val LightSurfaceVariant = Color(0xFFEBEBE4)
    val SubtleLightBorder = Color(0xFFD6D6CE)
    val StrongLightBorder = Color(0xFFB5B5AC)

    val ConcreteGray = Color(0xFFA1A1A1)
    val MutedGrayLight = Color(0xFF646460)
    val SignalRed = Color(0xFFE53935)
    val SignalRedSoftDark = Color(0xFF2B1211)
    val SignalRedSoftLight = Color(0xFFFCE8E8)
}

data class AyahZenExtendedColors(
    val signalRed: Color,
    val signalRedContainer: Color,
    val borderSubtle: Color,
    val borderStrong: Color,
    val dotGrid: Color,
    val textMuted: Color,
    val surfaceElevated: Color,
    val isDark: Boolean
)
