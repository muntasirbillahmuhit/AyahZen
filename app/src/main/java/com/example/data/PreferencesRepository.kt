package com.example.data

import android.content.Context
import android.content.SharedPreferences
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class PreferencesRepository(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("ayahzen_prefs", Context.MODE_PRIVATE)

    fun loadSettings(): UserSettings {
        val themeStr = prefs.getString("theme_mode", ThemeMode.DARK.name) ?: ThemeMode.DARK.name
        val themeMode = runCatching { ThemeMode.valueOf(themeStr) }.getOrDefault(ThemeMode.DARK)

        val highLatStr = prefs.getString("high_lat_rule", HighLatitudeRule.SEVENTH_OF_NIGHT.name)
            ?: HighLatitudeRule.SEVENTH_OF_NIGHT.name
        val highLatRule = runCatching { HighLatitudeRule.valueOf(highLatStr) }
            .getOrDefault(HighLatitudeRule.SEVENTH_OF_NIGHT)

        val scriptStr = prefs.getString("quran_script", QuranScriptStyle.UTHMANI.name)
            ?: QuranScriptStyle.UTHMANI.name
        val quranScript = runCatching { QuranScriptStyle.valueOf(scriptStr) }
            .getOrDefault(QuranScriptStyle.UTHMANI)

        val dateFmtStr = prefs.getString("date_format", DateFormatOption.DUAL.name)
            ?: DateFormatOption.DUAL.name
        val dateFormat = runCatching { DateFormatOption.valueOf(dateFmtStr) }
            .getOrDefault(DateFormatOption.DUAL)

        val locationSourceStr = prefs.getString("location_source", null)
        val locationSource = locationSourceStr?.let {
            runCatching { LocationSource.valueOf(it) }.getOrDefault(LocationSource.AUTO_GPS)
        } ?: LocationSource.AUTO_GPS

        val hasCoordinates = if (locationSourceStr != null) {
            prefs.getBoolean("has_coordinates", false)
        } else {
            false
        }

        val savedLocation = if (hasCoordinates) {
            prefs.getString("location", "") ?: ""
        } else {
            ""
        }

        val savedLat = if (hasCoordinates) {
            java.lang.Double.longBitsToDouble(
                prefs.getLong("lat_bits", java.lang.Double.doubleToRawLongBits(0.0))
            )
        } else {
            0.0
        }

        val savedLng = if (hasCoordinates) {
            java.lang.Double.longBitsToDouble(
                prefs.getLong("lng_bits", java.lang.Double.doubleToRawLongBits(0.0))
            )
        } else {
            0.0
        }

        val savedTimezone = if (locationSource == LocationSource.MANUAL && hasCoordinates) {
            prefs.getString("timezone", "") ?: ""
        } else {
            ""
        }

        val reciterId = prefs.getString("selected_reciter_id", "ar.alafasy") ?: "ar.alafasy"
        val repeatModeStr = prefs.getString("recitation_repeat_mode", RecitationRepeatMode.OFF.name)
            ?: RecitationRepeatMode.OFF.name
        val repeatMode = runCatching { RecitationRepeatMode.valueOf(repeatModeStr) }
            .getOrDefault(RecitationRepeatMode.OFF)
        val tafsirSourceId = prefs.getInt("selected_tafsir_source_id", 169)
        val explicitTranslationKey = prefs.getString("selected_translation_key", null)
            ?.takeIf { it in TranslationCatalog.validKeys }
        val legacyLangKey = when (prefs.getString("translation_lang", null)) {
            "Bengali (Muhiuddin)" -> "muhiuddin"
            "English (Clear Quran)" -> "clear_quran"
            "English (Sahih)" -> "sahih"
            else -> null
        }
        val legacyTranslationKeys = prefs.getStringSet("selected_translation_keys", null)
            ?.filterTo(linkedSetOf()) { it in TranslationCatalog.validKeys }
        val resolvedTranslationKey = explicitTranslationKey
            ?: legacyLangKey
            ?: legacyTranslationKeys?.firstOrNull { it == TranslationCatalog.defaultKey }
            ?: legacyTranslationKeys?.let { set ->
                TranslationCatalog.editions.firstOrNull { it.key in set }?.key
            }
            ?: TranslationCatalog.defaultKey
        val resolvedEdition = TranslationCatalog.resolveSingle(resolvedTranslationKey)

        return UserSettings(
            userName = prefs.getString("user_name", "Traveler") ?: "Traveler",
            location = savedLocation,
            latitude = savedLat,
            longitude = savedLng,
            hasCoordinates = hasCoordinates,
            locationSource = locationSource,
            timezone = savedTimezone,
            calculationMethod = prefs.getString("calc_method", "Muslim World League")
                ?: "Muslim World League",
            madhab = prefs.getString("madhab", "Hanafi") ?: "Hanafi",
            highLatitudeRule = highLatRule,
            fontSize = prefs.getInt("font_size", 22),
            themeMode = themeMode,
            quranScript = quranScript,
            translationLanguage = TranslationCatalog.displayLabel(resolvedEdition),
            showTranslation = prefs.getBoolean("show_translation", true),
            showTransliteration = prefs.getBoolean("show_translit", true),
            showTajweed = prefs.getBoolean("show_tajweed", true),
            keepScreenOnReading = prefs.getBoolean("keep_screen_on", true),
            prayerAlertsEnabled = prefs.getBoolean("prayer_alerts", true),
            adhanAlertStyle = prefs.getString("adhan_style", "Chime & Vibrate") ?: "Chime & Vibrate",
            dailyQuranReminder = prefs.getBoolean("daily_quran_reminder", true),
            dailyHadithReminder = prefs.getBoolean("daily_hadith_reminder", false),
            islamicEventAlerts = prefs.getBoolean("islamic_event_alerts", true),
            reminderLeadMinutes = prefs.getInt("reminder_lead_mins", 0),
            appLanguage = prefs.getString("app_language", "English") ?: "English",
            arabicLabelsEnabled = prefs.getBoolean("arabic_labels", false),
            dateFormat = dateFormat,
            use24HourFormat = prefs.getBoolean("use_24h", false),
            onboardingCompleted = prefs.getBoolean("onboarding_done", false),
            selectedReciterId = reciterId,
            recitationRepeatMode = repeatMode,
            autoPlayNextSurah = prefs.getBoolean("auto_play_next_surah", true),
            selectedTafsirSourceId = tafsirSourceId,
            selectedTranslationKey = resolvedEdition.key,
            selectedTranslationKeys = setOf(resolvedEdition.key)
        )
    }

    fun saveSettings(settings: UserSettings) {
        val resolvedEdition = TranslationCatalog.resolveSingle(settings.selectedTranslationKey)
        prefs.edit()
            .putString("user_name", settings.userName)
            .putString("location", settings.location)
            .putLong("lat_bits", java.lang.Double.doubleToRawLongBits(settings.latitude))
            .putLong("lng_bits", java.lang.Double.doubleToRawLongBits(settings.longitude))
            .putBoolean("has_coordinates", settings.hasCoordinates)
            .putString("location_source", settings.locationSource.name)
            .putString("timezone", settings.timezone)
            .putString("calc_method", settings.calculationMethod)
            .putString("madhab", settings.madhab)
            .putString("high_lat_rule", settings.highLatitudeRule.name)
            .putInt("font_size", settings.fontSize)
            .putString("theme_mode", settings.themeMode.name)
            .putString("quran_script", settings.quranScript.name)
            .putString("translation_lang", TranslationCatalog.displayLabel(resolvedEdition))
            .putBoolean("show_translation", settings.showTranslation)
            .putBoolean("show_translit", settings.showTransliteration)
            .putBoolean("show_tajweed", settings.showTajweed)
            .putBoolean("keep_screen_on", settings.keepScreenOnReading)
            .putBoolean("prayer_alerts", settings.prayerAlertsEnabled)
            .putString("adhan_style", settings.adhanAlertStyle)
            .putBoolean("daily_quran_reminder", settings.dailyQuranReminder)
            .putBoolean("daily_hadith_reminder", settings.dailyHadithReminder)
            .putBoolean("islamic_event_alerts", settings.islamicEventAlerts)
            .putInt("reminder_lead_mins", settings.reminderLeadMinutes)
            .putString("app_language", settings.appLanguage)
            .putBoolean("arabic_labels", settings.arabicLabelsEnabled)
            .putString("date_format", settings.dateFormat.name)
            .putBoolean("use_24h", settings.use24HourFormat)
            .putBoolean("onboarding_done", settings.onboardingCompleted)
            .putString("selected_reciter_id", settings.selectedReciterId)
            .putString("recitation_repeat_mode", settings.recitationRepeatMode.name)
            .putBoolean("auto_play_next_surah", settings.autoPlayNextSurah)
            .putInt("selected_tafsir_source_id", settings.selectedTafsirSourceId)
            .putString("selected_translation_key", resolvedEdition.key)
            .putStringSet("selected_translation_keys", hashSetOf(resolvedEdition.key))
            .apply()
    }

    fun clearAllData() {
        prefs.edit().clear().apply()
    }

    fun loadPrayerTrackerForToday(): Map<String, Boolean> {
        val todayKey = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
        val savedDay = prefs.getString("tracker_date", "")
        val prayers = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")
        if (savedDay != todayKey) {
            return prayers.associateWith { false }
        }
        return prayers.associateWith { prayer ->
            prefs.getBoolean("tracker_$prayer", false)
        }
    }

    fun savePrayerTracker(checked: Map<String, Boolean>, streak: Int) {
        val todayKey = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
        val editor = prefs.edit().putString("tracker_date", todayKey).putInt("tracker_streak", streak)
        checked.forEach { (prayer, value) ->
            editor.putBoolean("tracker_$prayer", value)
        }
        editor.apply()
    }

    fun loadStreak(): Int = prefs.getInt("tracker_streak", 1)

    fun loadTasbeehCount(): Int = prefs.getInt("tasbeeh_count", 0)
    fun loadTasbeehTarget(): Int = prefs.getInt("tasbeeh_target", 33)
    fun loadTasbeehPhraseIndex(): Int = prefs.getInt("tasbeeh_phrase", 0)
    fun loadTasbeehLifetime(): Int = prefs.getInt("tasbeeh_lifetime", 0)

    fun saveTasbeeh(count: Int, target: Int, phraseIndex: Int, lifetime: Int) {
        prefs.edit()
            .putInt("tasbeeh_count", count)
            .putInt("tasbeeh_target", target)
            .putInt("tasbeeh_phrase", phraseIndex)
            .putInt("tasbeeh_lifetime", lifetime)
            .apply()
    }

    fun loadBookmarks(): Set<String> =
        prefs.getStringSet("quran_bookmarks", emptySet())?.toSet() ?: emptySet()

    fun saveBookmarks(bookmarks: Set<String>) {
        prefs.edit().putStringSet("quran_bookmarks", bookmarks).apply()
    }
}
