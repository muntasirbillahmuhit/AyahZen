package com.example.data

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.asin
import kotlin.math.atan
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.math.tan

data class CalculationMethodSpec(
    val displayName: String,
    val fajrAngle: Double,
    val ishaAngle: Double,
    val ishaMinutesAfterMaghrib: Double? = null,
    val ishaRamadanMinutes: Double? = null,
    val maghribAngle: Double? = null,
    val jafariMidnight: Boolean = false,
    val region: String
) {
    val summary: String
        get() {
            val ishaPart = if (ishaMinutesAfterMaghrib != null) {
                val base = "${ishaMinutesAfterMaghrib.roundToInt()} min"
                if (ishaRamadanMinutes != null) {
                    "$base (${ishaRamadanMinutes.roundToInt()} min Ramadan)"
                } else {
                    "$base after Maghrib"
                }
            } else {
                "${formatAngle(ishaAngle)}°"
            }
            val maghribPart = if (maghribAngle != null) " • Maghrib ${formatAngle(maghribAngle)}°" else ""
            return "Fajr ${formatAngle(fajrAngle)}° • Isha $ishaPart$maghribPart"
        }

    private fun formatAngle(value: Double): String {
        return if (value % 1.0 == 0.0) value.roundToInt().toString()
        else String.format(Locale.US, "%.1f", value)
    }
}

object PrayerCalculator {
    private const val KAABA_LAT = 21.422487
    private const val KAABA_LNG = 39.826206
    private const val DEG_TO_RAD = PI / 180.0
    private const val RAD_TO_DEG = 180.0 / PI
    private const val HIGH_LAT_THRESHOLD = 48.0
    private const val IMSAK_OFFSET_HOURS = 10.0 / 60.0

    private val METHOD_MWL = CalculationMethodSpec(
        displayName = "Muslim World League",
        fajrAngle = 18.0,
        ishaAngle = 17.0,
        region = "Europe, Far East, parts of US"
    )
    private val METHOD_ISNA = CalculationMethodSpec(
        displayName = "ISNA",
        fajrAngle = 15.0,
        ishaAngle = 15.0,
        region = "North America"
    )
    private val METHOD_EGYPT = CalculationMethodSpec(
        displayName = "Egypt",
        fajrAngle = 19.5,
        ishaAngle = 17.5,
        region = "Africa, Levant, Malaysia"
    )
    private val METHOD_KARACHI = CalculationMethodSpec(
        displayName = "Karachi",
        fajrAngle = 18.0,
        ishaAngle = 18.0,
        region = "South Asia"
    )
    private val METHOD_UMM_AL_QURA = CalculationMethodSpec(
        displayName = "Umm al-Qura",
        fajrAngle = 18.5,
        ishaAngle = 0.0,
        ishaMinutesAfterMaghrib = 90.0,
        ishaRamadanMinutes = 120.0,
        region = "Saudi Arabia"
    )
    private val METHOD_DUBAI = CalculationMethodSpec(
        displayName = "Dubai",
        fajrAngle = 18.2,
        ishaAngle = 18.2,
        region = "United Arab Emirates"
    )
    private val METHOD_KUWAIT = CalculationMethodSpec(
        displayName = "Kuwait",
        fajrAngle = 18.0,
        ishaAngle = 17.5,
        region = "Kuwait"
    )
    private val METHOD_QATAR = CalculationMethodSpec(
        displayName = "Qatar",
        fajrAngle = 18.0,
        ishaAngle = 0.0,
        ishaMinutesAfterMaghrib = 90.0,
        region = "Qatar"
    )
    private val METHOD_GULF = CalculationMethodSpec(
        displayName = "Gulf",
        fajrAngle = 19.5,
        ishaAngle = 0.0,
        ishaMinutesAfterMaghrib = 90.0,
        region = "Gulf Region"
    )
    private val METHOD_MUIS = CalculationMethodSpec(
        displayName = "MUIS (Singapore)",
        fajrAngle = 20.0,
        ishaAngle = 18.0,
        region = "Singapore & SE Asia"
    )
    private val METHOD_TURKEY = CalculationMethodSpec(
        displayName = "Turkey (Diyanet)",
        fajrAngle = 18.0,
        ishaAngle = 17.0,
        region = "Turkey"
    )
    private val METHOD_TEHRAN = CalculationMethodSpec(
        displayName = "Tehran",
        fajrAngle = 17.7,
        ishaAngle = 14.0,
        maghribAngle = 4.5,
        jafariMidnight = true,
        region = "Iran"
    )

    private val HIJRI_MONTHS = listOf(
        Triple("Muharram", "المُحَرَّم", true),
        Triple("Safar", "صَفَر", false),
        Triple("Rabi' al-Awwal", "رَبِيع الأَوَّل", false),
        Triple("Rabi' al-Thani", "رَبِيع الآخِر", false),
        Triple("Jumada al-Ula", "جُمَادَى الأُولَى", false),
        Triple("Jumada al-Akhirah", "جُمَادَى الآخِرَة", false),
        Triple("Rajab", "رَجَب", true),
        Triple("Sha'ban", "شَعْبَان", false),
        Triple("Ramadan", "رَمَضَان", false),
        Triple("Shawwal", "شَوَّال", false),
        Triple("Dhu al-Qi'dah", "ذُو القَعْدَة", true),
        Triple("Dhu al-Hijjah", "ذُو الحِجَّة", true)
    )

    fun resolveCalculationMethod(name: String): CalculationMethodSpec {
        val key = name.lowercase(Locale.US).replace(Regex("[^a-z0-9]"), "")
        return when {
            key == "isna" || key.contains("northamerica") -> METHOD_ISNA
            key.contains("egypt") -> METHOD_EGYPT
            key.contains("karachi") || key.contains("pakistan") -> METHOD_KARACHI
            key.contains("ummalqura") || key.contains("makkah") || key.contains("mecca") -> METHOD_UMM_AL_QURA
            key.contains("dubai") || key == "uae" -> METHOD_DUBAI
            key.contains("kuwait") -> METHOD_KUWAIT
            key.contains("qatar") -> METHOD_QATAR
            key.contains("gulf") -> METHOD_GULF
            key.contains("muis") || key.contains("singapore") -> METHOD_MUIS
            key.contains("turkey") || key.contains("diyanet") -> METHOD_TURKEY
            key.contains("tehran") || key.contains("iran") -> METHOD_TEHRAN
            else -> METHOD_MWL
        }
    }

    fun calculateQiblaDirection(lat: Double, lng: Double): Double {
        val safeLat = lat.coerceIn(-90.0, 90.0)
        val safeLng = lng.coerceIn(-180.0, 180.0)
        if (abs(safeLat - KAABA_LAT) < 1e-6 && abs(safeLng - KAABA_LNG) < 1e-6) {
            return 0.0
        }
        val phi1 = safeLat * DEG_TO_RAD
        val phi2 = KAABA_LAT * DEG_TO_RAD
        val deltaLambda = (KAABA_LNG - safeLng) * DEG_TO_RAD

        val y = sin(deltaLambda) * cos(phi2)
        val x = cos(phi1) * sin(phi2) - sin(phi1) * cos(phi2) * cos(deltaLambda)
        val theta = atan2(y, x) * RAD_TO_DEG
        val normalized = (theta + 360.0) % 360.0
        return if (normalized.isFinite()) normalized else 0.0
    }

    fun calculateDistanceToKaaba(lat: Double, lng: Double): Int {
        val safeLat = lat.coerceIn(-90.0, 90.0)
        val safeLng = lng.coerceIn(-180.0, 180.0)
        if (abs(safeLat - KAABA_LAT) < 1e-6 && abs(safeLng - KAABA_LNG) < 1e-6) {
            return 0
        }
        val earthRadiusKm = 6371.0088
        val dLat = (KAABA_LAT - safeLat) * DEG_TO_RAD
        val dLng = (KAABA_LNG - safeLng) * DEG_TO_RAD
        val rawA = sin(dLat / 2) * sin(dLat / 2) +
            cos(safeLat * DEG_TO_RAD) * cos(KAABA_LAT * DEG_TO_RAD) *
            sin(dLng / 2) * sin(dLng / 2)
        val a = rawA.coerceIn(0.0, 1.0)
        val c = 2.0 * atan2(sqrt(a), sqrt(1.0 - a))
        return (earthRadiusKm * c).roundToInt()
    }

    fun getCompassCardinal(degrees: Double): String {
        val normalized = ((degrees % 360.0) + 360.0) % 360.0
        val dirs = listOf("N", "NE", "E", "SE", "S", "SW", "W", "NW")
        val idx = ((normalized + 22.5) / 45.0).toInt() % 8
        return dirs[idx]
    }

    fun gregorianToHijri(
        date: Date = Date(),
        adjustmentDays: Int = 0,
        timeZone: TimeZone = TimeZone.getDefault()
    ): HijriDateInfo {
        val cal = Calendar.getInstance(timeZone)
        cal.time = date
        if (adjustmentDays != 0) {
            cal.add(Calendar.DAY_OF_YEAR, adjustmentDays)
        }

        val day = cal.get(Calendar.DAY_OF_MONTH)
        val month = cal.get(Calendar.MONTH)
        val year = cal.get(Calendar.YEAR)

        var m = month + 1
        var y = year
        if (m < 3) {
            y -= 1
            m += 12
        }

        val a = floor(y / 100.0).toInt()
        var b = 2 - a + floor(a / 4.0).toInt()
        if (y < 1583) b = 0
        if (y == 1582 && (m > 10 || (m == 10 && day > 4))) b = -10

        val jd = floor(365.25 * (y + 4716)) + floor(30.6001 * (m + 1)) + day + b - 1524

        val iYear = 10631.0 / 30.0
        val epochAstro = 1948084.0
        val shift1 = 8.01 / 60.0

        var z = jd - epochAstro
        val cyc = floor(z / 10631.0)
        z -= 10631.0 * cyc
        val j = floor((z - shift1) / iYear)
        val iy = (30.0 * cyc + j).roundToInt()
        z -= floor(j * iYear + shift1)
        var im = floor((z + 28.5001) / 29.5).roundToInt()
        if (im == 13) im = 12
        val id = (z - floor(29.5001 * im - 29.0)).roundToInt().coerceIn(1, 30)
        val clampedMonth = im.coerceIn(1, 12)

        val dayName = SimpleDateFormat("EEEE", Locale.US).apply { this.timeZone = timeZone }.format(cal.time)
        return buildHijriDateInfo(
            day = id,
            month = clampedMonth,
            year = iy,
            dayName = dayName
        )
    }

    fun buildHijriDateInfo(
        day: Int,
        month: Int,
        year: Int,
        dayName: String = "",
        monthNameArabicOverride: String? = null
    ): HijriDateInfo {
        val clampedDay = day.coerceIn(1, 30)
        val clampedMonth = month.coerceIn(1, 12)
        val monthMeta = HIJRI_MONTHS[clampedMonth - 1]
        val arabicName = monthNameArabicOverride?.takeIf { it.isNotBlank() } ?: monthMeta.second
        val shortName = monthMeta.first.take(7)
        return HijriDateInfo(
            day = clampedDay,
            month = clampedMonth,
            year = year,
            monthName = monthMeta.first,
            monthNameArabic = arabicName,
            dayName = dayName,
            formatted = "$clampedDay ${monthMeta.first} $year AH",
            formattedShort = "$clampedDay $shortName $year AH",
            isSacred = monthMeta.third,
            isBlessed = clampedMonth == 9
        )
    }

    fun getPrayerTimes(
        settings: UserSettings,
        date: Date = Date(),
        elevationMeters: Double = 0.0
    ): PrayerTimeData {
        val tz = resolveTimeZone(settings)
        val cal = Calendar.getInstance(tz).apply { time = date }

        val year = cal.get(Calendar.YEAR)
        val month = cal.get(Calendar.MONTH) + 1
        val day = cal.get(Calendar.DAY_OF_MONTH)

        // Evaluate timezone offset at local noon so DST transitions at 2 AM do not shift the whole day
        val noonCal = Calendar.getInstance(tz).apply {
            clear()
            set(year, month - 1, day, 12, 0, 0)
        }
        val tzOffsetHours = tz.getOffset(noonCal.timeInMillis) / 3_600_000.0

        val safeLat = if (settings.hasCoordinates) {
            settings.latitude.coerceIn(-89.9, 89.9)
        } else {
            0.0
        }
        val safeLng = if (settings.hasCoordinates) {
            settings.longitude.coerceIn(-180.0, 180.0)
        } else {
            (tzOffsetHours * 15.0).coerceIn(-180.0, 180.0)
        }

        val hijri = gregorianToHijri(date, timeZone = tz)
        val spec = resolveCalculationMethod(settings.calculationMethod)
        val ishaFixedMinutes = spec.ishaMinutesAfterMaghrib?.let { base ->
            if (hijri.month == 9 && spec.ishaRamadanMinutes != null) spec.ishaRamadanMinutes else base
        }

        val latRad = safeLat * DEG_TO_RAD
        val riseSetDepression = 0.833 + 0.0347 * sqrt(elevationMeters.coerceAtLeast(0.0))
        val shadowFactor = if (settings.madhab.equals("Hanafi", ignoreCase = true)) 2.0 else 1.0
        val jDate = julianDate(year, month, day) - safeLng / (15.0 * 24.0)

        fun midDay(dayFraction: Double): Double {
            val (_, eqt) = sunPosition(jDate + dayFraction)
            return fixHour(12.0 - eqt)
        }

        fun sunAngleTime(depressionDeg: Double, dayFraction: Double, ccw: Boolean): Double? {
            val (decl, eqt) = sunPosition(jDate + dayFraction)
            val declRad = decl * DEG_TO_RAD
            val denom = cos(latRad) * cos(declRad)
            if (abs(denom) < 1e-9) return null
            val cosH = (-sin(depressionDeg * DEG_TO_RAD) - sin(latRad) * sin(declRad)) / denom
            if (!cosH.isFinite() || cosH > 1.0 || cosH < -1.0) return null
            val t = (acos(cosH) * RAD_TO_DEG) / 15.0
            val noon = fixHour(12.0 - eqt)
            return if (ccw) noon - t else noon + t
        }

        fun asrTime(factor: Double, dayFraction: Double): Double? {
            val (decl, _) = sunPosition(jDate + dayFraction)
            val declRad = decl * DEG_TO_RAD
            val altitudeDeg = atan(1.0 / (factor + tan(abs(latRad - declRad)))) * RAD_TO_DEG
            return sunAngleTime(-altitudeDeg, dayFraction, ccw = false)
        }

        // Standard 2-iteration per-prayer refinement (PrayTimes / USNO algorithm)
        var fajrFrac = 5.0 / 24.0
        var sunriseFrac = 6.0 / 24.0
        var dhuhrFrac = 12.0 / 24.0
        var asrFrac = 13.0 / 24.0
        var sunsetFrac = 18.0 / 24.0
        var maghribFrac = 18.0 / 24.0
        var ishaFrac = 18.0 / 24.0

        var rawFajr: Double? = null
        var rawSunrise: Double? = null
        var rawDhuhr = 12.0
        var rawAsr: Double? = null
        var rawSunset: Double? = null
        var rawMaghrib: Double? = null
        var rawIsha: Double? = null

        repeat(2) {
            rawFajr = sunAngleTime(spec.fajrAngle, fajrFrac, ccw = true)
            rawSunrise = sunAngleTime(riseSetDepression, sunriseFrac, ccw = true)
            rawDhuhr = midDay(dhuhrFrac)
            rawAsr = asrTime(shadowFactor, asrFrac)
            rawSunset = sunAngleTime(riseSetDepression, sunsetFrac, ccw = false)
            rawMaghrib = if (spec.maghribAngle != null) {
                sunAngleTime(spec.maghribAngle, maghribFrac, ccw = false)
            } else {
                rawSunset
            }
            rawIsha = if (ishaFixedMinutes != null) {
                null
            } else {
                sunAngleTime(spec.ishaAngle, ishaFrac, ccw = false)
            }

            fajrFrac = (rawFajr ?: 5.0) / 24.0
            sunriseFrac = (rawSunrise ?: 6.0) / 24.0
            dhuhrFrac = rawDhuhr / 24.0
            asrFrac = (rawAsr ?: 15.5) / 24.0
            sunsetFrac = (rawSunset ?: 18.0) / 24.0
            maghribFrac = (rawMaghrib ?: 18.0) / 24.0
            ishaFrac = (rawIsha ?: 19.5) / 24.0
        }

        val zoneShift = tzOffsetHours - safeLng / 15.0
        val dhuhrHours = rawDhuhr + zoneShift
        val sunriseHours = (rawSunrise ?: (rawDhuhr - 6.0)) + zoneShift
        val sunsetHours = (rawSunset ?: (rawDhuhr + 6.0)) + zoneShift
        val asrHours = (rawAsr ?: (rawDhuhr + 3.5)) + zoneShift

        val nightTime = fixHour(sunriseHours - sunsetHours)
        val isHighLat = abs(safeLat) >= HIGH_LAT_THRESHOLD
        var highLatAdjusted = false

        fun adjustTwilight(
            rawSolarTime: Double?,
            baseCivilTime: Double,
            angle: Double,
            ccw: Boolean
        ): Double {
            val portionFraction = when (settings.highLatitudeRule) {
                HighLatitudeRule.ANGLE_BASED -> angle / 60.0
                HighLatitudeRule.MIDNIGHT -> 0.5
                HighLatitudeRule.SEVENTH_OF_NIGHT -> 1.0 / 7.0
            }
            val portion = portionFraction * nightTime
            if (rawSolarTime == null) {
                highLatAdjusted = true
                return if (ccw) baseCivilTime - portion else baseCivilTime + portion
            }
            val civilTime = rawSolarTime + zoneShift
            if (isHighLat) {
                val diff = if (ccw) fixHour(baseCivilTime - civilTime) else fixHour(civilTime - baseCivilTime)
                if (diff > portion) {
                    highLatAdjusted = true
                    return if (ccw) baseCivilTime - portion else baseCivilTime + portion
                }
            }
            return civilTime
        }

        val fajrHours = adjustTwilight(rawFajr, sunriseHours, spec.fajrAngle, ccw = true)
        val maghribHours = if (spec.maghribAngle != null) {
            adjustTwilight(rawMaghrib, sunsetHours, spec.maghribAngle, ccw = false)
        } else {
            sunsetHours
        }
        val ishaHours = if (ishaFixedMinutes != null) {
            maghribHours + ishaFixedMinutes / 60.0
        } else {
            adjustTwilight(rawIsha, sunsetHours, spec.ishaAngle, ccw = false)
        }

        val imsakHours = fajrHours - IMSAK_OFFSET_HOURS
        val firstThirdHours = sunsetHours + nightTime * (1.0 / 3.0)
        val midnightHours = if (spec.jafariMidnight) {
            sunsetHours + fixHour(fajrHours - sunsetHours) / 2.0
        } else {
            sunsetHours + nightTime / 2.0
        }
        val lastThirdHours = sunsetHours + nightTime * (2.0 / 3.0)

        val dateFormat = SimpleDateFormat("EEE, MMM d, yyyy", Locale.US).apply {
            timeZone = tz
        }
        val use24h = settings.use24HourFormat
        val displayLocation = settings.location.ifBlank { "Location Not Set" }

        return PrayerTimeData(
            fajr = formatHoursToTime(fajrHours, use24h),
            sunrise = formatHoursToTime(sunriseHours, use24h),
            dhuhr = formatHoursToTime(dhuhrHours, use24h),
            asr = formatHoursToTime(asrHours, use24h),
            maghrib = formatHoursToTime(maghribHours, use24h),
            isha = formatHoursToTime(ishaHours, use24h),
            date = dateFormat.format(date),
            hijriDate = hijri.formatted,
            location = displayLocation,
            timezone = tz.id,
            isLocationAvailable = settings.hasCoordinates,
            imsak = formatHoursToTime(imsakHours, use24h),
            firstThird = formatHoursToTime(firstThirdHours, use24h),
            midnight = formatHoursToTime(midnightHours, use24h),
            lastThird = formatHoursToTime(lastThirdHours, use24h),
            calculationMethod = spec.displayName,
            isHighLatitudeAdjusted = highLatAdjusted,
            source = PrayerTimeSource.LOCAL_ASTRONOMICAL
        )
    }

    fun getNextPrayer(
        prayerTimes: PrayerTimeData,
        now: Date = Date(),
        tomorrowFajr: String? = null
    ): NextPrayerInfo {
        val tz = if (prayerTimes.timezone.isNotBlank()) {
            TimeZone.getTimeZone(prayerTimes.timezone)
        } else {
            TimeZone.getDefault()
        }
        val cal = Calendar.getInstance(tz).apply { time = now }
        val nowSeconds = cal.get(Calendar.HOUR_OF_DAY) * 3600 +
            cal.get(Calendar.MINUTE) * 60 +
            cal.get(Calendar.SECOND)

        val prayers = listOf(
            "Fajr" to prayerTimes.fajr,
            "Dhuhr" to prayerTimes.dhuhr,
            "Asr" to prayerTimes.asr,
            "Maghrib" to prayerTimes.maghrib,
            "Isha" to prayerTimes.isha
        )

        var nextName = prayers.first().first
        var nextTime = prayers.first().second
        var minDiff = Int.MAX_VALUE
        var prevSeconds = parseTimeToSeconds(prayers.last().second) ?: 0
        var wrappedToTomorrow = false

        for (i in prayers.indices) {
            val (name, timeStr) = prayers[i]
            val targetSecs = parseTimeToSeconds(timeStr) ?: continue
            var diff = targetSecs - nowSeconds
            val wrapped = diff <= 0
            if (wrapped) diff += 86400
            if (diff < minDiff) {
                minDiff = diff
                nextName = name
                nextTime = timeStr
                wrappedToTomorrow = wrapped
                val prevIdx = if (i == 0) prayers.lastIndex else i - 1
                prevSeconds = parseTimeToSeconds(prayers[prevIdx].second) ?: 0
            }
        }

        if (wrappedToTomorrow && nextName == "Fajr" && !tomorrowFajr.isNullOrBlank()) {
            val tomorrowSecs = parseTimeToSeconds(tomorrowFajr)
            if (tomorrowSecs != null) {
                nextTime = tomorrowFajr
                val targetCal = Calendar.getInstance(tz).apply {
                    time = now
                    add(Calendar.DAY_OF_YEAR, 1)
                    set(Calendar.HOUR_OF_DAY, tomorrowSecs / 3600)
                    set(Calendar.MINUTE, (tomorrowSecs % 3600) / 60)
                    set(Calendar.SECOND, 0)
                    set(Calendar.MILLISECOND, 0)
                }
                val exactDiff = ((targetCal.timeInMillis - now.time) / 1000L).toInt()
                if (exactDiff in 1..100_000) {
                    minDiff = exactDiff
                }
            }
        }

        val safeDiff = if (minDiff == Int.MAX_VALUE) 0 else minDiff.coerceIn(0, 99_999)
        val targetSecsForProgress = parseTimeToSeconds(nextTime) ?: 0
        var totalSpan = targetSecsForProgress - prevSeconds
        if (totalSpan <= 0) totalSpan += 86400
        val elapsed = (totalSpan - safeDiff).coerceAtLeast(0)
        val fraction = if (totalSpan > 0) (elapsed.toFloat() / totalSpan.toFloat()).coerceIn(0f, 1f) else 0f

        val hrs = safeDiff / 3600
        val mins = (safeDiff % 3600) / 60
        val secs = safeDiff % 60
        val countdown = String.format(Locale.US, "%02d:%02d:%02d", hrs, mins, secs)

        return NextPrayerInfo(
            name = nextName,
            time = nextTime,
            countdown = countdown,
            progressFraction = fraction
        )
    }

    fun hasPrayerPassed(timeStr: String, timezoneId: String, now: Date = Date()): Boolean {
        val targetSecs = parseTimeToSeconds(timeStr) ?: return false
        val tz = if (timezoneId.isNotBlank()) TimeZone.getTimeZone(timezoneId) else TimeZone.getDefault()
        val cal = Calendar.getInstance(tz).apply { time = now }
        val nowSeconds = cal.get(Calendar.HOUR_OF_DAY) * 3600 +
            cal.get(Calendar.MINUTE) * 60 +
            cal.get(Calendar.SECOND)
        return nowSeconds >= targetSecs
    }

    fun getCurrentPrayerName(
        prayerTimes: PrayerTimeData,
        now: Date = Date()
    ): String {
        val tz = if (prayerTimes.timezone.isNotBlank()) {
            TimeZone.getTimeZone(prayerTimes.timezone)
        } else {
            TimeZone.getDefault()
        }
        val cal = Calendar.getInstance(tz).apply { time = now }
        val nowSeconds = cal.get(Calendar.HOUR_OF_DAY) * 3600 +
            cal.get(Calendar.MINUTE) * 60 +
            cal.get(Calendar.SECOND)

        val fajr = parseTimeToSeconds(prayerTimes.fajr) ?: return ""
        val sunrise = parseTimeToSeconds(prayerTimes.sunrise) ?: return ""
        val dhuhr = parseTimeToSeconds(prayerTimes.dhuhr) ?: return ""
        val asr = parseTimeToSeconds(prayerTimes.asr) ?: return ""
        val maghrib = parseTimeToSeconds(prayerTimes.maghrib) ?: return ""
        val isha = parseTimeToSeconds(prayerTimes.isha) ?: return ""

        return when {
            nowSeconds in fajr until sunrise -> "Fajr"
            nowSeconds in sunrise until dhuhr -> ""
            nowSeconds in dhuhr until asr -> "Dhuhr"
            nowSeconds in asr until maghrib -> "Asr"
            nowSeconds in maghrib until isha -> "Maghrib"
            else -> "Isha"
        }
    }

    fun format24HourTime(raw: String, use24Hour: Boolean): String? {
        val match = Regex("(\\d{1,2}):(\\d{2})").find(raw.trim()) ?: return null
        val h = match.groupValues[1].toIntOrNull() ?: return null
        val m = match.groupValues[2].toIntOrNull() ?: return null
        if (h !in 0..23 || m !in 0..59) return null
        if (use24Hour) {
            return String.format(Locale.US, "%02d:%02d", h, m)
        }
        val isPm = h >= 12
        val displayH = if (h % 12 == 0) 12 else h % 12
        return String.format(Locale.US, "%02d:%02d %s", displayH, m, if (isPm) "PM" else "AM")
    }

    fun parseTimeToSeconds(timeStr: String): Int? {
        val clean = timeStr.trim().uppercase(Locale.US)
        val match = Regex("(\\d{1,2}):(\\d{2})").find(clean) ?: return null
        var hours = match.groupValues[1].toIntOrNull() ?: return null
        val mins = match.groupValues[2].toIntOrNull() ?: return null
        if (clean.contains("PM") && hours < 12) hours += 12
        if (clean.contains("AM") && hours == 12) hours = 0
        hours = ((hours % 24) + 24) % 24
        return hours * 3600 + mins.coerceIn(0, 59) * 60
    }

    private fun resolveTimeZone(settings: UserSettings): TimeZone {
        if (settings.timezone.isNotBlank()) {
            return TimeZone.getTimeZone(settings.timezone)
        }
        return TimeZone.getDefault()
    }

    private fun julianDate(year: Int, month: Int, day: Int): Double {
        var y = year
        var m = month
        if (m <= 2) {
            y -= 1
            m += 12
        }
        val a = floor(y / 100.0)
        val b = 2.0 - a + floor(a / 4.0)
        return floor(365.25 * (y + 4716)) + floor(30.6001 * (m + 1)) + day + b - 1524.5
    }

    private fun fixAngle(angle: Double): Double = ((angle % 360.0) + 360.0) % 360.0

    private fun fixHour(hour: Double): Double = ((hour % 24.0) + 24.0) % 24.0

    private fun sunPosition(jd: Double): Pair<Double, Double> {
        val d = jd - 2451545.0
        val g = fixAngle(357.529 + 0.98560028 * d)
        val q = fixAngle(280.459 + 0.98564736 * d)
        val l = fixAngle(q + 1.915 * sin(g * DEG_TO_RAD) + 0.020 * sin(2 * g * DEG_TO_RAD))
        val e = 23.439 - 0.00000036 * d

        val ra = atan2(cos(e * DEG_TO_RAD) * sin(l * DEG_TO_RAD), cos(l * DEG_TO_RAD)) * RAD_TO_DEG / 15.0
        val normalizedRa = fixHour(ra)
        val eqt = q / 15.0 - normalizedRa
        val adjustedEqt = when {
            eqt > 12.0 -> eqt - 24.0
            eqt < -12.0 -> eqt + 24.0
            else -> eqt
        }
        val decl = asin(sin(e * DEG_TO_RAD) * sin(l * DEG_TO_RAD)) * RAD_TO_DEG
        return decl to adjustedEqt
    }

    private fun formatHoursToTime(hours: Double, use24Hour: Boolean = false): String {
        if (!hours.isFinite()) return if (use24Hour) "12:00" else "12:00 PM"
        val normalized = fixHour(hours)
        val totalMinutes = (normalized * 60.0).roundToInt() % (24 * 60)
        val h = totalMinutes / 60
        val m = totalMinutes % 60
        if (use24Hour) {
            return String.format(Locale.US, "%02d:%02d", h, m)
        }
        val isPm = h >= 12
        val displayH = if (h % 12 == 0) 12 else h % 12
        return String.format(Locale.US, "%02d:%02d %s", displayH, m, if (isPm) "PM" else "AM")
    }
}
