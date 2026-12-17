package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.LocationHelper
import com.example.data.PrayerScheduleDayState
import com.example.data.PrayerTimeSource
import com.example.data.UserSettings
import com.example.ui.designsystem.AyahZenDialog
import com.example.ui.designsystem.AyahZenIcons
import com.example.ui.designsystem.DotMatrixBadge
import com.example.ui.designsystem.DotMatrixDivider
import com.example.ui.theme.AyahZenThemeTokens
import com.example.ui.theme.AyahZenTypography
import java.util.Locale

@Composable
internal fun prayerSourceLabel(source: PrayerTimeSource): String {
    return when (source) {
        PrayerTimeSource.API_LIVE -> stringResource(R.string.prayer_source_api_live)
        PrayerTimeSource.API_CACHED -> stringResource(R.string.prayer_source_api_cached)
        PrayerTimeSource.LOCAL_ASTRONOMICAL -> stringResource(R.string.prayer_source_local)
    }
}

@Composable
internal fun DailyPrayerScheduleDialog(
    scheduleDay: PrayerScheduleDayState,
    settings: UserSettings,
    nextPrayerName: String,
    currentPrayerName: String,
    onSelectDayOffset: (Int) -> Unit,
    onRefresh: () -> Unit,
    onOpenLocationSettings: () -> Unit,
    onOpenTracker: () -> Unit,
    onDismiss: () -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    val prayerTimes = scheduleDay.prayerTimes
    val activeMethod = prayerTimes.calculationMethod.ifBlank { settings.calculationMethod }
    val activeTz = prayerTimes.timezone
    val isToday = scheduleDay.dayOffset == 0
    val relativeLabel = when (scheduleDay.dayOffset) {
        0 -> stringResource(R.string.prayer_schedule_today)
        1 -> stringResource(R.string.prayer_schedule_tomorrow)
        -1 -> stringResource(R.string.prayer_schedule_yesterday)
        else -> {
            val signed = if (scheduleDay.dayOffset > 0) "+${scheduleDay.dayOffset}D" else "${scheduleDay.dayOffset}D"
            "$signed • ${stringResource(R.string.prayer_schedule_jump_today).uppercase(Locale.US)}"
        }
    }

    AyahZenDialog(
        title = stringResource(R.string.prayer_schedule_title),
        subtitle = "$activeMethod • ${settings.madhab}",
        onDismissRequest = onDismiss,
        confirmText = stringResource(R.string.prayer_schedule_open_tracker),
        onConfirm = onOpenTracker
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 440.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            // Day switcher bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant)
                    .border(1.dp, tokens.borderSubtle, RoundedCornerShape(12.dp))
                    .padding(horizontal = 2.dp, vertical = 2.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = { onSelectDayOffset((scheduleDay.dayOffset - 1).coerceAtLeast(-30)) },
                    enabled = scheduleDay.dayOffset > -30,
                    modifier = Modifier.testTag("schedule_prev_day_button")
                ) {
                    Icon(
                        imageVector = AyahZenIcons.ChevronLeft,
                        contentDescription = stringResource(R.string.prayer_schedule_prev_day),
                        tint = MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.size(20.dp)
                    )
                }
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .defaultMinSize(minHeight = 48.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .clickable(enabled = !isToday) { onSelectDayOffset(0) }
                        .padding(horizontal = 4.dp, vertical = 4.dp)
                        .testTag("schedule_date_header"),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Text(
                        text = relativeLabel,
                        style = AyahZenTypography.dotLabel.copy(fontSize = 9.sp),
                        color = if (isToday) tokens.signalRed else tokens.textMuted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = prayerTimes.date,
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.SemiBold),
                        color = MaterialTheme.colorScheme.onSurface,
                        textAlign = TextAlign.Center,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = scheduleDay.hijriDate.formatted,
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.textMuted,
                        textAlign = TextAlign.Center,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                IconButton(
                    onClick = { onSelectDayOffset((scheduleDay.dayOffset + 1).coerceAtMost(30)) },
                    enabled = scheduleDay.dayOffset < 30,
                    modifier = Modifier.testTag("schedule_next_day_button")
                ) {
                    Icon(
                        imageVector = AyahZenIcons.ChevronRight,
                        contentDescription = stringResource(R.string.prayer_schedule_next_day),
                        tint = MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.size(20.dp)
                    )
                }
            }

            // Location, timezone & refresh control
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "${prayerTimes.location} • $activeTz (${LocationHelper.formatUtcOffset(activeTz)})",
                        style = AyahZenTypography.monoTabular.copy(fontSize = 11.sp),
                        color = tokens.textMuted,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (settings.hasCoordinates) {
                        Text(
                            text = String.format(Locale.US, "%.4f°, %.4f°", settings.latitude, settings.longitude),
                            style = AyahZenTypography.monoTabular.copy(fontSize = 10.sp),
                            color = tokens.textMuted,
                            maxLines = 1
                        )
                    }
                }
                if (settings.hasCoordinates) {
                    IconButton(
                        onClick = onRefresh,
                        enabled = !scheduleDay.isLoading,
                        modifier = Modifier.testTag("schedule_refresh_button")
                    ) {
                        if (scheduleDay.isLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                strokeWidth = 2.dp,
                                color = tokens.signalRed
                            )
                        } else {
                            Icon(
                                imageVector = AyahZenIcons.Refresh,
                                contentDescription = stringResource(R.string.prayer_refresh_desc),
                                tint = MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }

            // Source & high-latitude badges
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(modifier = Modifier.testTag("schedule_source_badge")) {
                    DotMatrixBadge(
                        text = prayerSourceLabel(prayerTimes.source),
                        accentRed = prayerTimes.source == PrayerTimeSource.API_LIVE
                    )
                }
                if (prayerTimes.isHighLatitudeAdjusted) {
                    DotMatrixBadge(text = "HIGH-LAT: ${settings.highLatitudeRule.label}")
                }
            }

            if (!prayerTimes.isLocationAvailable) {
                Text(
                    text = stringResource(R.string.prayer_schedule_estimated_hint),
                    style = MaterialTheme.typography.labelSmall,
                    color = tokens.signalRed
                )
            }
            if (!scheduleDay.statusNote.isNullOrBlank()) {
                Text(
                    text = scheduleDay.statusNote,
                    style = MaterialTheme.typography.labelSmall,
                    color = tokens.textMuted
                )
            }

            // Core 6 times
            val allTimes = listOf(
                "Fajr" to prayerTimes.fajr,
                "Sunrise" to prayerTimes.sunrise,
                "Dhuhr" to prayerTimes.dhuhr,
                "Asr" to prayerTimes.asr,
                "Maghrib" to prayerTimes.maghrib,
                "Isha" to prayerTimes.isha
            )
            allTimes.forEach { (name, time) ->
                val isNext = isToday && nextPrayerName.equals(name, ignoreCase = true)
                val isCurrent = isToday && !isNext && currentPrayerName.equals(name, ignoreCase = true)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(
                            if (isNext) tokens.signalRedContainer
                            else MaterialTheme.colorScheme.surfaceVariant
                        )
                        .then(
                            if (isCurrent) {
                                Modifier.border(1.dp, tokens.borderStrong, RoundedCornerShape(10.dp))
                            } else {
                                Modifier
                            }
                        )
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        if (isNext || isCurrent) {
                            Box(
                                modifier = Modifier
                                    .size(6.dp)
                                    .clip(CircleShape)
                                    .background(
                                        if (isNext) tokens.signalRed
                                        else MaterialTheme.colorScheme.onSurface
                                    )
                            )
                        }
                        Text(
                            text = name.uppercase(Locale.US),
                            style = MaterialTheme.typography.labelLarge,
                            color = if (isNext) tokens.signalRed else MaterialTheme.colorScheme.onSurface
                        )
                        if (isNext) {
                            Text(
                                text = stringResource(R.string.prayer_next_label),
                                style = AyahZenTypography.dotLabel.copy(fontSize = 9.sp),
                                color = tokens.signalRed
                            )
                        } else if (isCurrent) {
                            Text(
                                text = stringResource(R.string.prayer_now_label),
                                style = AyahZenTypography.dotLabel.copy(fontSize = 9.sp),
                                color = tokens.textMuted
                            )
                        }
                    }
                    Text(
                        text = time,
                        style = AyahZenTypography.monoTabular,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
            }

            // Extended fasting and night markers
            val extraTimes = listOf(
                "Imsak" to prayerTimes.imsak,
                "First Third of Night" to prayerTimes.firstThird,
                "Islamic Midnight" to prayerTimes.midnight,
                "Last Third of Night" to prayerTimes.lastThird
            ).filter { it.second.isNotBlank() }
            if (extraTimes.isNotEmpty()) {
                Spacer(modifier = Modifier.height(2.dp))
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(2.dp))
                extraTimes.forEach { (label, time) ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 6.dp, vertical = 4.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = label.uppercase(Locale.US),
                            style = MaterialTheme.typography.labelSmall,
                            color = tokens.textMuted
                        )
                        Text(
                            text = time,
                            style = AyahZenTypography.monoTabular.copy(fontSize = 13.sp),
                            color = tokens.textMuted
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(2.dp))
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .defaultMinSize(minHeight = 48.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .border(1.dp, tokens.borderSubtle, RoundedCornerShape(10.dp))
                    .clickable(onClick = onOpenLocationSettings)
                    .padding(horizontal = 12.dp)
                    .testTag("schedule_location_settings_button"),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = AyahZenIcons.Tune,
                    contentDescription = null,
                    tint = tokens.textMuted,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = stringResource(R.string.prayer_schedule_location_action),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }
        }
    }
}
