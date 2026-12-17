package com.example.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.example.BuildConfig
import com.example.data.*
import com.example.ui.designsystem.*
import com.example.ui.theme.AyahZenThemeTokens
import com.example.ui.theme.AyahZenTypography
import java.util.Locale
import java.util.TimeZone

enum class SettingsCategory(
    val id: String,
    val indexLabel: String,
    val title: String,
    val description: String,
    val icon: ImageVector
) {
    APPEARANCE(
        id = "appearance",
        indexLabel = "01",
        title = "Appearance",
        description = "Theme mode & greeting display",
        icon = AyahZenIcons.Palette
    ),
    LOCATION_PRAYER(
        id = "location",
        indexLabel = "02",
        title = "Location & Prayer Calculation",
        description = "GPS detection, manual entry, method & madhab",
        icon = AyahZenIcons.Location
    ),
    QURAN(
        id = "quran",
        indexLabel = "03",
        title = "Quran Preferences",
        description = "Script style, Arabic size, translation & tajweed",
        icon = AyahZenIcons.Quran
    ),
    NOTIFICATIONS(
        id = "notifications",
        indexLabel = "04",
        title = "Notifications & Alerts",
        description = "Prayer notifications, adhan style & reminders",
        icon = AyahZenIcons.Notification
    ),
    LANGUAGE_REGION(
        id = "language",
        indexLabel = "05",
        title = "Language & Region",
        description = "App language, Arabic labels, date & time format",
        icon = AyahZenIcons.Language
    ),
    ABOUT(
        id = "about",
        indexLabel = "06",
        title = "About AyahZen",
        description = "Version, developer info, terms & onboarding",
        icon = AyahZenIcons.Info
    )
}

@Composable
internal fun CategoryIntroHeader(category: SettingsCategory) {
    val tokens = AyahZenThemeTokens.colors
    AyahZenCard(
        cornerRadius = 18.dp,
        contentPadding = PaddingValues(16.dp)
    ) {
        Text(
            text = "MODULE // ${category.indexLabel}",
            style = AyahZenTypography.dotLabel,
            color = tokens.signalRed
        )
        Spacer(modifier = Modifier.height(12.dp))
        HorizontalDivider(thickness = 1.dp, color = tokens.borderSubtle)
        Spacer(modifier = Modifier.height(12.dp))
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(46.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(tokens.signalRedContainer)
                    .border(1.dp, tokens.signalRed.copy(alpha = 0.45f), RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = category.icon,
                    contentDescription = null,
                    tint = tokens.signalRed,
                    modifier = Modifier.size(22.dp)
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = category.title,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = category.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = tokens.textMuted
                )
            }
        }
    }
}

@Composable
internal fun AppearanceCategoryContent(
    settings: UserSettings,
    onUpdateSettings: (UserSettings) -> Unit
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("settings_detail_appearance"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { CategoryIntroHeader(SettingsCategory.APPEARANCE) }

        item {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SectionMicroLabel("THEME MODE")
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    ThemeMode.entries.forEach { mode ->
                        val label = if (mode == ThemeMode.SYSTEM) "SYSTEM DEFAULT" else "${mode.label.uppercase()} MODE"
                        SettingsPillButton(
                            label = label,
                            selected = settings.themeMode == mode,
                            onClick = { onUpdateSettings(settings.copy(themeMode = mode)) },
                            modifier = Modifier
                                .weight(1f)
                                .testTag("theme_option_${mode.name.lowercase()}")
                        )
                    }
                }
            }
        }

        item {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SectionMicroLabel("APP DISPLAY PREFERENCES")
                Spacer(modifier = Modifier.height(10.dp))
                SettingsInlineInputRow(
                    label = "GREETING NAME",
                    value = settings.userName,
                    onValueChange = { onUpdateSettings(settings.copy(userName = it)) },
                    placeholder = "Traveler",
                    testTag = "settings_name_input"
                )
            }
        }
    }
}

@Composable
internal fun LocationPrayerCategoryContent(
    settings: UserSettings,
    onUpdateSettings: (UserSettings) -> Unit,
    onGpsLocationReceived: ((GeoLocationResult) -> Unit)? = null
) {
    val context = LocalContext.current
    val tokens = AyahZenThemeTokens.colors
    var showManualLocationDialog by remember { mutableStateOf(false) }
    var showMethodPicker by remember { mutableStateOf(false) }
    var isFetchingGps by remember { mutableStateOf(false) }
    var gpsStatusMessage by remember { mutableStateOf<String?>(null) }

    val latestSettings by rememberUpdatedState(settings)
    val latestOnGps by rememberUpdatedState(onGpsLocationReceived)

    fun syncGps() {
        isFetchingGps = true
        gpsStatusMessage = "Acquiring GPS fix..."
        LocationHelper.fetchDeviceLocation(context) { result ->
            isFetchingGps = false
            if (result != null) {
                val callback = latestOnGps
                if (callback != null) {
                    callback(result)
                } else {
                    onUpdateSettings(
                        latestSettings.copy(
                            location = result.label,
                            latitude = result.latitude,
                            longitude = result.longitude,
                            hasCoordinates = true,
                            locationSource = LocationSource.AUTO_GPS,
                            timezone = TimeZone.getDefault().id
                        )
                    )
                }
                val accuracyNote = if (result.accuracyMeters > 0f) {
                    " (±${result.accuracyMeters.toInt()}m)"
                } else ""
                gpsStatusMessage = "GPS synchronized: ${result.label}$accuracyNote"
            } else {
                gpsStatusMessage = "No GPS fix available — use manual location entry"
            }
        }
    }

    val locationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { permissions ->
        val granted = permissions[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            permissions[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (granted) syncGps() else gpsStatusMessage = "GPS unavailable — enter your location manually"
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("settings_detail_location"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item(key = "location_intro") { CategoryIntroHeader(SettingsCategory.LOCATION_PRAYER) }

        item(key = "location_gps_card") {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    SectionMicroLabel("PRIMARY GPS & LOCATION")
                    if (settings.hasCoordinates) {
                        DotMatrixBadge(
                            text = if (settings.locationSource == LocationSource.AUTO_GPS) "AUTO GPS" else "MANUAL"
                        )
                    }
                }
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = if (settings.hasCoordinates) settings.location else "Location Not Set",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(2.dp))
                val activeTz = settings.timezone.ifBlank { TimeZone.getDefault().id }
                val activeOffset = LocationHelper.formatUtcOffset(activeTz)
                Text(
                    text = if (settings.hasCoordinates) {
                        String.format(
                            Locale.US,
                            "%.4f°, %.4f° • %s (%s)",
                            settings.latitude,
                            settings.longitude,
                            activeTz,
                            activeOffset
                        )
                    } else {
                        "Device timezone: $activeTz ($activeOffset) • Tap Use GPS or Manual Entry"
                    },
                    style = AyahZenTypography.monoTabular.copy(fontSize = 12.sp),
                    color = tokens.textMuted
                )

                if (!gpsStatusMessage.isNullOrBlank()) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = gpsStatusMessage!!,
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.signalRed
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    AyahZenButton(
                        text = if (isFetchingGps) "Locating..." else "Use GPS",
                        onClick = {
                            if (LocationHelper.hasLocationPermission(context)) {
                                syncGps()
                            } else {
                                locationPermissionLauncher.launch(
                                    arrayOf(
                                        Manifest.permission.ACCESS_FINE_LOCATION,
                                        Manifest.permission.ACCESS_COARSE_LOCATION
                                    )
                                )
                            }
                        },
                        style = AyahZenButtonStyle.ACCENT_RED,
                        leadingIcon = AyahZenIcons.Gps,
                        enabled = !isFetchingGps,
                        modifier = Modifier.weight(1f),
                        testTag = "settings_gps_button"
                    )
                    AyahZenButton(
                        text = "Manual Entry",
                        onClick = { showManualLocationDialog = true },
                        style = AyahZenButtonStyle.OUTLINED,
                        leadingIcon = AyahZenIcons.Location,
                        modifier = Modifier.weight(1f),
                        testTag = "settings_manual_location_button"
                    )
                }
            }
        }

        item {
            val methodSpec = PrayerCalculator.resolveCalculationMethod(settings.calculationMethod)
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SettingsActionRow(
                    label = "PRAYER CALCULATION METHOD",
                    value = methodSpec.displayName,
                    onClick = { showMethodPicker = true }
                )
                Text(
                    text = "${methodSpec.summary} • ${methodSpec.region}",
                    style = MaterialTheme.typography.bodySmall,
                    color = tokens.textMuted
                )

                Spacer(modifier = Modifier.height(10.dp))
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(12.dp))

                SectionMicroLabel("ASR MADHAB (JURISTIC SCHOOL)")
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    listOf("Shafi'i", "Hanafi").forEach { option ->
                        SettingsPillButton(
                            label = option.uppercase(),
                            selected = settings.madhab.equals(option, ignoreCase = true),
                            onClick = { onUpdateSettings(settings.copy(madhab = option)) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(12.dp))

                SectionMicroLabel("HIGH LATITUDE ADJUSTMENT")
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Applies automatically above 48° latitude when twilight is absent or exceeds the selected night portion.",
                    style = MaterialTheme.typography.bodySmall,
                    color = tokens.textMuted
                )
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    HighLatitudeRule.entries.forEach { rule ->
                        SettingsPillButton(
                            label = rule.label.uppercase(),
                            selected = settings.highLatitudeRule == rule,
                            onClick = { onUpdateSettings(settings.copy(highLatitudeRule = rule)) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "Synced with the Aladhan API using your coordinates, method, madhab, and high-latitude rule. Falls back to offline astronomical calculation when disconnected.",
                    style = MaterialTheme.typography.bodySmall,
                    color = tokens.textMuted
                )
            }
        }
    }

    if (showManualLocationDialog) {
        var placeName by remember { mutableStateOf(settings.location) }
        var latText by remember {
            mutableStateOf(
                if (settings.hasCoordinates) String.format(Locale.US, "%.4f", settings.latitude) else ""
            )
        }
        var lngText by remember {
            mutableStateOf(
                if (settings.hasCoordinates) String.format(Locale.US, "%.4f", settings.longitude) else ""
            )
        }
        var selectedTimezone by remember {
            mutableStateOf(settings.timezone.ifBlank { TimeZone.getDefault().id })
        }
        var showTimezonePicker by remember { mutableStateOf(false) }
        var isLookingUp by remember { mutableStateOf(false) }
        var validationError by remember { mutableStateOf<String?>(null) }

        fun filterSignedDecimal(raw: String): String {
            val cleaned = raw.filter { it.isDigit() || it == '.' || it == '-' || it == '+' }
            val result = StringBuilder()
            var hasDot = false
            for (ch in cleaned) {
                when {
                    (ch == '-' || ch == '+') && result.isEmpty() -> result.append(ch)
                    ch == '.' && !hasDot -> {
                        hasDot = true
                        result.append(ch)
                    }
                    ch.isDigit() -> result.append(ch)
                }
            }
            return result.toString()
        }

        AyahZenDialog(
            title = "Manual Location",
            subtitle = "ENTER PLACE OR COORDINATES",
            onDismissRequest = { showManualLocationDialog = false },
            confirmText = "Save",
            onConfirm = {
                val parsedLat = latText.trim().toDoubleOrNull()
                val parsedLng = lngText.trim().toDoubleOrNull()
                when {
                    placeName.isBlank() -> {
                        validationError = "Enter a location name"
                    }
                    parsedLat == null || parsedLat !in -90.0..90.0 -> {
                        validationError = "Latitude must be between -90 and 90"
                    }
                    parsedLng == null || parsedLng !in -180.0..180.0 -> {
                        validationError = "Longitude must be between -180 and 180"
                    }
                    else -> {
                        val safeTz = selectedTimezone.ifBlank { TimeZone.getDefault().id }
                        onUpdateSettings(
                            latestSettings.copy(
                                location = placeName.trim(),
                                latitude = parsedLat,
                                longitude = parsedLng,
                                hasCoordinates = true,
                                locationSource = LocationSource.MANUAL,
                                timezone = safeTz
                            )
                        )
                        gpsStatusMessage = "Manual location saved (${placeName.trim()})"
                        showManualLocationDialog = false
                    }
                }
            }
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 390.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                AyahZenTextField(
                    value = placeName,
                    onValueChange = {
                        placeName = it
                        validationError = null
                    },
                    label = "Location Name",
                    placeholder = "e.g., Dhaka, Bangladesh",
                    leadingIcon = AyahZenIcons.Location,
                    testTag = "manual_location_name_input"
                )
                AyahZenButton(
                    text = if (isLookingUp) "Looking up..." else "Lookup Coordinates",
                    onClick = {
                        isLookingUp = true
                        validationError = null
                        LocationHelper.resolveManualLocation(context, placeName) { geo ->
                            isLookingUp = false
                            if (geo != null) {
                                placeName = geo.label
                                latText = String.format(Locale.US, "%.4f", geo.latitude)
                                lngText = String.format(Locale.US, "%.4f", geo.longitude)
                                selectedTimezone = LocationHelper.suggestTimeZone(
                                    longitude = geo.longitude,
                                    countryCode = geo.countryCode,
                                    preferredId = selectedTimezone
                                )
                            } else {
                                validationError = "Place not found — enter latitude & longitude below"
                            }
                        }
                    },
                    style = AyahZenButtonStyle.OUTLINED,
                    leadingIcon = AyahZenIcons.Search,
                    enabled = !isLookingUp && placeName.isNotBlank(),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    AyahZenTextField(
                        value = latText,
                        onValueChange = {
                            latText = filterSignedDecimal(it)
                            validationError = null
                        },
                        label = "Latitude",
                        placeholder = "-90 to 90",
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text),
                        modifier = Modifier.weight(1f),
                        testTag = "manual_location_lat_input"
                    )
                    AyahZenTextField(
                        value = lngText,
                        onValueChange = {
                            lngText = filterSignedDecimal(it)
                            validationError = null
                        },
                        label = "Longitude",
                        placeholder = "-180 to 180",
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text),
                        modifier = Modifier.weight(1f),
                        testTag = "manual_location_lng_input"
                    )
                }

                // Timezone selector row (preserves accurate local prayer times for any region)
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        SectionMicroLabel("TIMEZONE")
                        val parsedLng = lngText.trim().toDoubleOrNull()
                        if (parsedLng != null && parsedLng in -180.0..180.0) {
                            Box(
                                modifier = Modifier
                                    .defaultMinSize(minHeight = 48.dp)
                                    .clip(RoundedCornerShape(8.dp))
                                    .clickable {
                                        selectedTimezone = LocationHelper.suggestTimeZone(
                                            longitude = parsedLng,
                                            countryCode = null,
                                            preferredId = ""
                                        )
                                    }
                                    .padding(horizontal = 6.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "MATCH LONGITUDE",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = tokens.signalRed
                                )
                            }
                        }
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .defaultMinSize(minHeight = 48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(MaterialTheme.colorScheme.surfaceVariant)
                            .border(1.dp, tokens.borderSubtle, RoundedCornerShape(12.dp))
                            .clickable { showTimezonePicker = true }
                            .padding(horizontal = 12.dp, vertical = 10.dp)
                            .testTag("manual_location_timezone_button"),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Icon(
                                imageVector = AyahZenIcons.Clock,
                                contentDescription = "Timezone",
                                tint = tokens.textMuted,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = "$selectedTimezone (${LocationHelper.formatUtcOffset(selectedTimezone)})",
                                style = AyahZenTypography.monoTabular.copy(fontSize = 12.sp),
                                color = MaterialTheme.colorScheme.onSurface,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Icon(
                            imageVector = AyahZenIcons.ChevronRight,
                            contentDescription = "Choose timezone",
                            tint = tokens.textMuted,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                if (!validationError.isNullOrBlank()) {
                    Text(
                        text = validationError!!,
                        style = MaterialTheme.typography.labelSmall,
                        color = tokens.signalRed
                    )
                }
            }
        }

        if (showTimezonePicker) {
            var tzQuery by remember { mutableStateOf("") }
            val allZones = remember {
                LocationHelper.getSelectableTimeZones().map { id ->
                    id to LocationHelper.formatUtcOffset(id)
                }
            }
            val filteredZones = remember(tzQuery, allZones) {
                val q = tzQuery.trim()
                if (q.isEmpty()) allZones
                else allZones.filter { (id, offset) ->
                    id.contains(q, ignoreCase = true) ||
                        id.replace('_', ' ').contains(q, ignoreCase = true) ||
                        offset.contains(q, ignoreCase = true)
                }
            }

            AyahZenDialog(
                title = "Select Timezone",
                subtitle = "IANA REGION & UTC OFFSET",
                onDismissRequest = { showTimezonePicker = false }
            ) {
                AyahZenTextField(
                    value = tzQuery,
                    onValueChange = { tzQuery = it },
                    placeholder = "Search city, region, or UTC...",
                    leadingIcon = AyahZenIcons.Search,
                    testTag = "timezone_search_input"
                )
                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(260.dp)
                        .testTag("timezone_picker_list"),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    items(filteredZones, key = { it.first }) { (zoneId, offsetLabel) ->
                        val isSelected = selectedTimezone == zoneId
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .defaultMinSize(minHeight = 48.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    if (isSelected) tokens.signalRedContainer
                                    else MaterialTheme.colorScheme.surfaceVariant
                                )
                                .clickable {
                                    selectedTimezone = zoneId
                                    showTimezonePicker = false
                                }
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = zoneId.replace('_', ' '),
                                style = MaterialTheme.typography.bodyMedium,
                                color = if (isSelected) tokens.signalRed else MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.weight(1f),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = offsetLabel,
                                style = AyahZenTypography.monoTabular.copy(fontSize = 11.sp),
                                color = if (isSelected) tokens.signalRed else tokens.textMuted
                            )
                        }
                    }
                }
            }
        }
    }

    if (showMethodPicker) {
        val currentSpec = PrayerCalculator.resolveCalculationMethod(settings.calculationMethod)
        AyahZenDialog(
            title = "Calculation Method",
            subtitle = "FAJR & ISHA ANGLES",
            onDismissRequest = { showMethodPicker = false }
        ) {
            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 360.dp)
                    .testTag("calculation_method_picker_list"),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                items(IslamicData.calculationMethods, key = { it }) { method ->
                    val spec = PrayerCalculator.resolveCalculationMethod(method)
                    val isSelected = currentSpec.displayName == spec.displayName
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .defaultMinSize(minHeight = 52.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(
                                if (isSelected) tokens.signalRedContainer
                                else MaterialTheme.colorScheme.surfaceVariant
                            )
                            .clickable {
                                onUpdateSettings(settings.copy(calculationMethod = method))
                                showMethodPicker = false
                            }
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = spec.displayName,
                                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                                color = if (isSelected) tokens.signalRed else MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = "${spec.summary} • ${spec.region}",
                                style = MaterialTheme.typography.labelSmall,
                                color = tokens.textMuted,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        if (isSelected) {
                            Spacer(modifier = Modifier.width(8.dp))
                            Icon(
                                imageVector = AyahZenIcons.Check,
                                contentDescription = "Selected",
                                tint = tokens.signalRed,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
internal fun QuranCategoryContent(
    settings: UserSettings,
    onUpdateSettings: (UserSettings) -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    var showTranslationPicker by remember { mutableStateOf(false) }
    val selectedEdition = remember(settings.selectedTranslationKey) {
        TranslationCatalog.resolveSingle(settings.selectedTranslationKey)
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("settings_detail_quran"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { CategoryIntroHeader(SettingsCategory.QURAN) }

        item {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SectionMicroLabel("QURAN SCRIPT SELECTION")
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    QuranScriptStyle.entries.forEach { style ->
                        SettingsPillButton(
                            label = style.label.uppercase(),
                            selected = settings.quranScript == style,
                            onClick = { onUpdateSettings(settings.copy(quranScript = style)) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(12.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    SectionMicroLabel("ARABIC FONT SIZE")
                    DotMatrixBadge(text = "${settings.fontSize} SP", accentRed = true)
                }
                Slider(
                    value = settings.fontSize.toFloat(),
                    onValueChange = { value ->
                        onUpdateSettings(settings.copy(fontSize = (value / 2f).toInt() * 2))
                    },
                    valueRange = 18f..34f,
                    steps = 7,
                    colors = SliderDefaults.colors(
                        thumbColor = tokens.signalRed,
                        activeTrackColor = tokens.signalRed,
                        inactiveTrackColor = tokens.borderSubtle
                    )
                )

                val sampleText = if (settings.quranScript == QuranScriptStyle.SIMPLE) {
                    "بسم الله الرحمن الرحيم"
                } else {
                    "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"
                }
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                        .padding(12.dp)
                ) {
                    Text(
                        text = sampleText,
                        style = MaterialTheme.typography.headlineSmall.copy(
                            fontSize = settings.fontSize.sp,
                            lineHeight = (settings.fontSize * 1.55f).sp
                        ),
                        color = MaterialTheme.colorScheme.onSurface,
                        textAlign = TextAlign.End,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        item {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SettingsActionRow(
                    label = "TRANSLATION SOURCE",
                    value = selectedEdition.author,
                    subtitle = "${selectedEdition.languageName} • ${if (selectedEdition.isBundled) "Offline ready" else "Online"} • Player & reader",
                    onClick = { showTranslationPicker = true },
                    modifier = Modifier.testTag("settings_translation_source_button")
                )
                DotMatrixDivider()
                SettingsSwitchRow(
                    title = "Show Translation",
                    subtitle = "Display verse translation beneath Arabic text",
                    checked = settings.showTranslation,
                    onCheckedChange = { onUpdateSettings(settings.copy(showTranslation = it)) }
                )
                DotMatrixDivider()
                SettingsSwitchRow(
                    title = "Transliteration",
                    subtitle = "Latin pronunciation guide for each Ayah",
                    checked = settings.showTransliteration,
                    onCheckedChange = { onUpdateSettings(settings.copy(showTransliteration = it)) }
                )
                DotMatrixDivider()
                SettingsSwitchRow(
                    title = "Tajweed Display",
                    subtitle = "Highlight elongation & pause marks in accent color",
                    checked = settings.showTajweed,
                    onCheckedChange = { onUpdateSettings(settings.copy(showTajweed = it)) }
                )
                DotMatrixDivider()
                SettingsSwitchRow(
                    title = "Keep Screen On",
                    subtitle = "Prevent sleep while reading inside a Surah",
                    checked = settings.keepScreenOnReading,
                    onCheckedChange = { onUpdateSettings(settings.copy(keepScreenOnReading = it)) }
                )
                DotMatrixDivider()
                SettingsSwitchRow(
                    title = "Auto-Play Next Surah",
                    subtitle = "Automatically start the next Surah when recitation completes",
                    checked = settings.autoPlayNextSurah,
                    onCheckedChange = { onUpdateSettings(settings.copy(autoPlayNextSurah = it)) }
                )
            }
        }
    }

    if (showTranslationPicker) {
        TranslatorPickerDialog(
            editions = TranslationCatalog.editions,
            selectedKey = selectedEdition.key,
            onSelectEdition = { key ->
                val edition = TranslationCatalog.resolveSingle(key)
                onUpdateSettings(
                    settings.copy(
                        selectedTranslationKey = edition.key,
                        selectedTranslationKeys = setOf(edition.key),
                        translationLanguage = TranslationCatalog.displayLabel(edition)
                    )
                )
                showTranslationPicker = false
            },
            onDismiss = { showTranslationPicker = false }
        )
    }
}

@Composable
internal fun NotificationsCategoryContent(
    settings: UserSettings,
    onUpdateSettings: (UserSettings) -> Unit
) {
    val context = LocalContext.current
    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { }

    fun ensureBackgroundNotificationAccess() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("settings_detail_notifications"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { CategoryIntroHeader(SettingsCategory.NOTIFICATIONS) }

        item {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SettingsSwitchRow(
                    title = "Prayer Time Notifications",
                    subtitle = "Background alerts at each of the 5 daily prayers",
                    checked = settings.prayerAlertsEnabled,
                    onCheckedChange = { enabled ->
                        if (enabled) ensureBackgroundNotificationAccess()
                        onUpdateSettings(settings.copy(prayerAlertsEnabled = enabled))
                    }
                )
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(10.dp))
                SectionMicroLabel("ADHAN ALERTS")
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    listOf("Chime & Vibrate", "Vibrate Only", "Silent").forEach { style ->
                        SettingsPillButton(
                            label = style.uppercase(),
                            selected = settings.adhanAlertStyle == style,
                            onClick = { onUpdateSettings(settings.copy(adhanAlertStyle = style)) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        }

        item {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SectionMicroLabel("SPIRITUAL REMINDERS")
                Spacer(modifier = Modifier.height(6.dp))
                SettingsSwitchRow(
                    title = "Daily Quran Reminder",
                    subtitle = "Gentle prompt for daily recitation",
                    checked = settings.dailyQuranReminder,
                    onCheckedChange = { enabled ->
                        if (enabled) ensureBackgroundNotificationAccess()
                        onUpdateSettings(settings.copy(dailyQuranReminder = enabled))
                    }
                )
                DotMatrixDivider()
                SettingsSwitchRow(
                    title = "Daily Hadith Reminder",
                    subtitle = "Morning Prophetic tradition highlight",
                    checked = settings.dailyHadithReminder,
                    onCheckedChange = { enabled ->
                        if (enabled) ensureBackgroundNotificationAccess()
                        onUpdateSettings(settings.copy(dailyHadithReminder = enabled))
                    }
                )
                DotMatrixDivider()
                SettingsSwitchRow(
                    title = "Islamic Event Notifications",
                    subtitle = "Alerts for sacred months & key Hijri dates",
                    checked = settings.islamicEventAlerts,
                    onCheckedChange = { enabled ->
                        if (enabled) ensureBackgroundNotificationAccess()
                        onUpdateSettings(settings.copy(islamicEventAlerts = enabled))
                    }
                )
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(10.dp))
                SectionMicroLabel("NOTIFICATION LEAD TIME")
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    listOf(0 to "ON TIME", 10 to "10M PRIOR", 15 to "15M PRIOR", 30 to "30M PRIOR").forEach { (mins, label) ->
                        SettingsPillButton(
                            label = label,
                            selected = settings.reminderLeadMinutes == mins,
                            onClick = { onUpdateSettings(settings.copy(reminderLeadMinutes = mins)) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        }
    }
}

@Composable
internal fun LanguageRegionCategoryContent(
    settings: UserSettings,
    onUpdateSettings: (UserSettings) -> Unit
) {
    var showTranslationPicker by remember { mutableStateOf(false) }
    val selectedEdition = remember(settings.selectedTranslationKey) {
        TranslationCatalog.resolveSingle(settings.selectedTranslationKey)
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("settings_detail_language"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { CategoryIntroHeader(SettingsCategory.LANGUAGE_REGION) }

        item {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SectionMicroLabel("APP LANGUAGE")
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    listOf("English", "Bilingual (EN/AR)").forEach { lang ->
                        SettingsPillButton(
                            label = lang.uppercase(),
                            selected = settings.appLanguage == lang,
                            onClick = { onUpdateSettings(settings.copy(appLanguage = lang)) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
                Spacer(modifier = Modifier.height(10.dp))
                DotMatrixDivider()
                SettingsSwitchRow(
                    title = "Arabic Script Labels",
                    subtitle = "Show Arabic prayer & greeting headers on Home",
                    checked = settings.arabicLabelsEnabled,
                    onCheckedChange = { onUpdateSettings(settings.copy(arabicLabelsEnabled = it)) }
                )
                DotMatrixDivider()
                SettingsActionRow(
                    label = "TRANSLATION SOURCE",
                    value = selectedEdition.author,
                    subtitle = "${selectedEdition.languageName} • ${if (selectedEdition.isBundled) "Offline ready" else "Online"}",
                    onClick = { showTranslationPicker = true },
                    modifier = Modifier.testTag("settings_language_translation_source_button")
                )
            }
        }

        item {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SectionMicroLabel("DATE FORMAT")
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    DateFormatOption.entries.forEach { option ->
                        SettingsPillButton(
                            label = option.label.uppercase(),
                            selected = settings.dateFormat == option,
                            onClick = { onUpdateSettings(settings.copy(dateFormat = option)) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(12.dp))

                SectionMicroLabel("TIME FORMAT")
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SettingsPillButton(
                        label = "12-HOUR (AM/PM)",
                        selected = !settings.use24HourFormat,
                        onClick = { onUpdateSettings(settings.copy(use24HourFormat = false)) },
                        modifier = Modifier.weight(1f)
                    )
                    SettingsPillButton(
                        label = "24-HOUR (HH:MM)",
                        selected = settings.use24HourFormat,
                        onClick = { onUpdateSettings(settings.copy(use24HourFormat = true)) },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }

    if (showTranslationPicker) {
        TranslatorPickerDialog(
            editions = TranslationCatalog.editions,
            selectedKey = selectedEdition.key,
            onSelectEdition = { key ->
                val edition = TranslationCatalog.resolveSingle(key)
                onUpdateSettings(
                    settings.copy(
                        selectedTranslationKey = edition.key,
                        selectedTranslationKeys = setOf(edition.key),
                        translationLanguage = TranslationCatalog.displayLabel(edition)
                    )
                )
                showTranslationPicker = false
            },
            onDismiss = { showTranslationPicker = false }
        )
    }
}

@Composable
internal fun AboutCategoryContent(
    onReplayOnboarding: () -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    var showTermsDialog by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .testTag("settings_detail_about"),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item(key = "about_intro") { CategoryIntroHeader(SettingsCategory.ABOUT) }

        item(key = "about_info") {
            AyahZenCard(
                cornerRadius = 16.dp,
                contentPadding = PaddingValues(16.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    AyahZenLogoMark(modifier = Modifier.size(44.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "AyahZen",
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = "Find Peace. Live Islam.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = tokens.signalRed
                        )
                    }
                    DotMatrixBadge(
                        text = "v${BuildConfig.VERSION_NAME}",
                        accentRed = false
                    )
                }
                Spacer(modifier = Modifier.height(12.dp))
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(12.dp))
                AboutMetaRow("APP VERSION", "${BuildConfig.VERSION_NAME} (Build ${BuildConfig.VERSION_CODE})")
                Spacer(modifier = Modifier.height(8.dp))
                AboutMetaRow("DEVELOPER", "AyahZen Studio")
                Spacer(modifier = Modifier.height(8.dp))
                AboutMetaRow("ARCHITECTURE", "Kotlin • Jetpack Compose • Offline-First")
            }
        }

        item(key = "about_actions") {
            AyahZenCard(cornerRadius = 16.dp, contentPadding = PaddingValues(16.dp)) {
                SettingsActionRow(
                    label = "TERMS & CONDITIONS",
                    value = "View",
                    onClick = { showTermsDialog = true }
                )
                DotMatrixDivider()
                Spacer(modifier = Modifier.height(10.dp))
                AyahZenButton(
                    text = "Replay Onboarding",
                    onClick = onReplayOnboarding,
                    style = AyahZenButtonStyle.OUTLINED,
                    leadingIcon = AyahZenIcons.Restart,
                    modifier = Modifier.fillMaxWidth(),
                    testTag = "replay_onboarding_button"
                )
            }
        }
    }

    if (showTermsDialog) {
        AyahZenDialog(
            title = "Terms & Conditions",
            subtitle = "AYAHZEN // USAGE NOTICE",
            onDismissRequest = { showTermsDialog = false }
        ) {
            Text(
                text = "Prayer times and Qibla bearings are computed astronomically using established calculation conventions. Users should verify local mosque schedules and calibrate device magnetometer sensors by moving the phone in a figure-8 motion when needed.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
        }
    }
}


@Composable
private fun AboutMetaRow(label: String, value: String) {
    val tokens = AyahZenThemeTokens.colors
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = AyahZenTypography.dotLabel,
            color = tokens.textMuted
        )
        Text(
            text = value,
            style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.Medium),
            color = MaterialTheme.colorScheme.onSurface
        )
    }
}

@Composable
private fun SectionMicroLabel(text: String) {
    Text(
        text = text,
        style = AyahZenTypography.dotLabel,
        color = AyahZenThemeTokens.colors.textMuted
    )
}

@Composable
private fun SettingsPillButton(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val tokens = AyahZenThemeTokens.colors
    Box(
        modifier = modifier
            .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(
                if (selected) MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.surfaceVariant
            )
            .border(
                1.dp,
                if (selected) MaterialTheme.colorScheme.primary else tokens.borderSubtle,
                RoundedCornerShape(12.dp)
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 8.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
            color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun SettingsActionRow(
    label: String,
    value: String,
    onClick: () -> Unit,
    subtitle: String? = null,
    modifier: Modifier = Modifier
) {
    val tokens = AyahZenThemeTokens.colors
    Row(
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 52.dp)
            .clip(RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                text = label,
                style = AyahZenTypography.dotLabel,
                color = tokens.textMuted
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.labelSmall,
                    color = tokens.textMuted,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
            modifier = Modifier.padding(start = 8.dp).widthIn(max = 200.dp)
        ) {
            Text(
                text = value,
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f, fill = false)
            )
            Icon(
                imageVector = AyahZenIcons.ChevronRight,
                contentDescription = "Open selector",
                tint = tokens.textMuted,
                modifier = Modifier.size(18.dp)
            )
        }
    }
}

@Composable
private fun SettingsSwitchRow(
    title: String,
    subtitle: String? = null,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    val tokens = AyahZenThemeTokens.colors
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 56.dp)
            .padding(vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                color = MaterialTheme.colorScheme.onSurface
            )
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = tokens.textMuted
                )
            }
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = MaterialTheme.colorScheme.onPrimary,
                checkedTrackColor = tokens.signalRed,
                uncheckedThumbColor = tokens.textMuted,
                uncheckedTrackColor = MaterialTheme.colorScheme.surfaceVariant
            )
        )
    }
}

@Composable
private fun SettingsInlineInputRow(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    placeholder: String,
    testTag: String
) {
    val tokens = AyahZenThemeTokens.colors
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 48.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(
            text = label,
            style = AyahZenTypography.dotLabel,
            color = tokens.textMuted,
            modifier = Modifier.padding(end = 12.dp)
        )
        Box(
            modifier = Modifier
                .weight(1f)
                .clip(RoundedCornerShape(10.dp))
                .background(MaterialTheme.colorScheme.surfaceVariant)
                .border(1.dp, tokens.borderSubtle, RoundedCornerShape(10.dp))
                .padding(horizontal = 12.dp, vertical = 10.dp),
            contentAlignment = Alignment.CenterEnd
        ) {
            if (value.isEmpty()) {
                Text(
                    text = placeholder,
                    style = MaterialTheme.typography.bodyMedium,
                    color = tokens.textMuted
                )
            }
            BasicTextField(
                value = value,
                onValueChange = onValueChange,
                singleLine = true,
                textStyle = MaterialTheme.typography.bodyMedium.copy(
                    color = MaterialTheme.colorScheme.onSurface
                ),
                cursorBrush = SolidColor(tokens.signalRed),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag(testTag)
            )
        }
    }
}
