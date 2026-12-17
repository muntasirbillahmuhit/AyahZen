package com.example.ui.designsystem

import androidx.compose.foundation.Canvas
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Book
import androidx.compose.material.icons.outlined.Bookmark
import androidx.compose.material.icons.outlined.BookmarkBorder
import androidx.compose.material.icons.outlined.Calculate
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.DownloadDone
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.FormatSize
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.Headphones
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.KeyboardArrowUp
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.LocationOn
import androidx.compose.material.icons.outlined.MenuBook
import androidx.compose.material.icons.outlined.MyLocation
import androidx.compose.material.icons.outlined.NotificationsNone
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Pause
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Policy
import androidx.compose.material.icons.outlined.RecordVoiceOver
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Repeat
import androidx.compose.material.icons.outlined.RepeatOne
import androidx.compose.material.icons.outlined.RestartAlt
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material.icons.outlined.SkipNext
import androidx.compose.material.icons.outlined.SkipPrevious
import androidx.compose.material.icons.outlined.Timer
import androidx.compose.material.icons.outlined.Translate
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.unit.dp
import com.example.ui.theme.AyahZenThemeTokens

object AyahZenIcons {
    val Home = Icons.Outlined.Home
    val Quran = Icons.Outlined.Book
    val Qibla = Icons.Outlined.Explore
    val Tools = Icons.Outlined.GridView
    val Settings = Icons.Outlined.Settings
    val Back = Icons.AutoMirrored.Outlined.ArrowBack
    val ChevronLeft = Icons.AutoMirrored.Outlined.KeyboardArrowLeft
    val ChevronRight = Icons.AutoMirrored.Outlined.KeyboardArrowRight
    val Search = Icons.Outlined.Search
    val Location = Icons.Outlined.LocationOn
    val Gps = Icons.Outlined.MyLocation
    val Hadith = Icons.Outlined.MenuBook
    val Dua = Icons.Outlined.FavoriteBorder
    val Names = Icons.Outlined.AutoAwesome
    val Tasbeeh = Icons.Outlined.Timer
    val Tracker = Icons.Outlined.CheckCircle
    val Zakat = Icons.Outlined.Calculate
    val Check = Icons.Outlined.Check
    val Close = Icons.Outlined.Close
    val Refresh = Icons.Outlined.Refresh
    val BookmarkFilled = Icons.Outlined.Bookmark
    val BookmarkOutline = Icons.Outlined.BookmarkBorder
    val Clock = Icons.Outlined.Schedule
    val Notification = Icons.Outlined.NotificationsNone
    val Tune = Icons.Outlined.Tune
    val Dark = Icons.Outlined.DarkMode
    val Light = Icons.Outlined.LightMode
    val Palette = Icons.Outlined.Palette
    val Language = Icons.Outlined.Language
    val Translate = Icons.Outlined.Translate
    val Shield = Icons.Outlined.Shield
    val Info = Icons.Outlined.Info
    val FormatSize = Icons.Outlined.FormatSize
    val Policy = Icons.Outlined.Policy
    val Description = Icons.Outlined.Description
    val Restart = Icons.Outlined.RestartAlt
    val Delete = Icons.Outlined.DeleteOutline
    val Play = Icons.Outlined.PlayArrow
    val Pause = Icons.Outlined.Pause
    val SkipNext = Icons.Outlined.SkipNext
    val SkipPrevious = Icons.Outlined.SkipPrevious
    val Repeat = Icons.Outlined.Repeat
    val RepeatOne = Icons.Outlined.RepeatOne
    val Download = Icons.Outlined.Download
    val DownloadDone = Icons.Outlined.DownloadDone
    val Reciter = Icons.Outlined.RecordVoiceOver
    val Headphones = Icons.Outlined.Headphones
    val Equalizer = Icons.Outlined.GraphicEq
    val ChevronDown = Icons.Outlined.KeyboardArrowDown
    val ChevronUp = Icons.Outlined.KeyboardArrowUp
}

/**
 * Geometric Nothing OS-inspired AyahZen emblem:
 * Dual interlocking Rub el Hizb squares, precision crescent arc, and Signal Red focal dot.
 */
@Composable
fun AyahZenLogoMark(
    modifier: Modifier = Modifier,
    lineColor: Color = MaterialTheme.colorScheme.onBackground,
    accentColor: Color = AyahZenThemeTokens.colors.signalRed,
    strokeWidthDp: Float = 2f
) {
    Canvas(modifier = modifier) {
        val strokePx = strokeWidthDp.dp.toPx()
        val dim = size.minDimension
        val squareSide = dim * 0.62f
        val topLeft = Offset((size.width - squareSide) / 2f, (size.height - squareSide) / 2f)
        val center = Offset(size.width / 2f, size.height / 2f)

        // First square
        drawRect(
            color = lineColor,
            topLeft = topLeft,
            size = Size(squareSide, squareSide),
            style = Stroke(width = strokePx)
        )
        // Rotated 45-degree second square (Rub el Hizb octagram)
        rotate(45f, pivot = center) {
            drawRect(
                color = lineColor,
                topLeft = topLeft,
                size = Size(squareSide, squareSide),
                style = Stroke(width = strokePx)
            )
        }
        // Inner crescent arc
        val arcDiameter = dim * 0.34f
        drawArc(
            color = lineColor,
            startAngle = 25f,
            sweepAngle = 240f,
            useCenter = false,
            topLeft = Offset(center.x - arcDiameter / 2f, center.y - arcDiameter / 2f),
            size = Size(arcDiameter, arcDiameter),
            style = Stroke(width = strokePx, cap = StrokeCap.Round)
        )
        // Signal Red dot pulse in center
        drawCircle(
            color = accentColor,
            radius = dim * 0.055f,
            center = center
        )
    }
}
