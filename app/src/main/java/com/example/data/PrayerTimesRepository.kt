package com.example.data

import android.content.Context
import com.google.gson.Gson
import com.google.gson.annotations.SerializedName
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.GET
import retrofit2.http.Path
import retrofit2.http.Query
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit
import kotlin.math.abs

interface AladhanApi {
    @GET("v1/timings/{date}")
    suspend fun getTimings(
        @Path("date") dateDdMmYyyy: String,
        @Query("latitude") latitude: Double,
        @Query("longitude") longitude: Double,
        @Query("method") method: Int,
        @Query("school") school: Int,
        @Query("latitudeAdjustmentMethod") latitudeAdjustmentMethod: Int,
        @Query("midnightMode") midnightMode: Int,
        @Query("timezonestring") timezone: String? = null
    ): AladhanTimingsResponse
}

data class AladhanTimingsResponse(
    @SerializedName("code") val code: Int = 0,
    @SerializedName("status") val status: String = "",
    @SerializedName("data") val data: AladhanTimingsData? = null
)

data class AladhanTimingsData(
    @SerializedName("timings") val timings: AladhanTimingsDto? = null,
    @SerializedName("date") val date: AladhanDateDto? = null,
    @SerializedName("meta") val meta: AladhanMetaDto? = null
)

data class AladhanTimingsDto(
    @SerializedName("Fajr") val fajr: String? = null,
    @SerializedName("Sunrise") val sunrise: String? = null,
    @SerializedName("Dhuhr") val dhuhr: String? = null,
    @SerializedName("Asr") val asr: String? = null,
    @SerializedName("Maghrib") val maghrib: String? = null,
    @SerializedName("Isha") val isha: String? = null,
    @SerializedName("Imsak") val imsak: String? = null,
    @SerializedName("Midnight") val midnight: String? = null,
    @SerializedName("Firstthird") val firstThird: String? = null,
    @SerializedName("Lastthird") val lastThird: String? = null
)

data class AladhanDateDto(
    @SerializedName("hijri") val hijri: AladhanHijriDto? = null
)

data class AladhanHijriDto(
    @SerializedName("day") val day: String? = null,
    @SerializedName("year") val year: String? = null,
    @SerializedName("weekday") val weekday: AladhanLocalizedLabelDto? = null,
    @SerializedName("month") val month: AladhanHijriMonthDto? = null
)

data class AladhanHijriMonthDto(
    @SerializedName("number") val number: Int? = null,
    @SerializedName("en") val en: String? = null,
    @SerializedName("ar") val ar: String? = null
)

data class AladhanLocalizedLabelDto(
    @SerializedName("en") val en: String? = null,
    @SerializedName("ar") val ar: String? = null
)

data class AladhanMetaDto(
    @SerializedName("timezone") val timezone: String? = null,
    @SerializedName("method") val method: AladhanMethodMetaDto? = null
)

data class AladhanMethodMetaDto(
    @SerializedName("id") val id: Int? = null,
    @SerializedName("name") val name: String? = null
)

data class CachedPrayerDay(
    val dateKey: String,
    val fajr24: String,
    val sunrise24: String,
    val dhuhr24: String,
    val asr24: String,
    val maghrib24: String,
    val isha24: String,
    val imsak24: String = "",
    val firstThird24: String = "",
    val midnight24: String = "",
    val lastThird24: String = "",
    val timezone: String,
    val methodName: String,
    val hijriDay: Int? = null,
    val hijriMonth: Int? = null,
    val hijriYear: Int? = null,
    val hijriWeekdayEn: String = "",
    val hijriMonthAr: String = "",
    val fetchedAtMillis: Long,
    @Transient val isFromLiveSession: Boolean = false
)

data class PrayerQueryParams(
    val dateDdMmYyyy: String,
    val latitude: Double,
    val longitude: Double,
    val methodId: Int,
    val methodSpec: CalculationMethodSpec,
    val school: Int,
    val latitudeAdjustmentMethod: Int,
    val midnightMode: Int,
    val timezone: String,
    val cacheKey: String
)

object AladhanMapper {
    private val TIME_REGEX = Regex("(\\d{1,2}):(\\d{2})")
    private const val HIGH_LAT_THRESHOLD = 48.0

    fun methodIdFor(calculationMethod: String): Int {
        val spec = PrayerCalculator.resolveCalculationMethod(calculationMethod)
        return when (spec.displayName) {
            "Karachi" -> 1
            "ISNA" -> 2
            "Muslim World League" -> 3
            "Umm al-Qura" -> 4
            "Egypt" -> 5
            "Tehran" -> 7
            "Gulf" -> 8
            "Kuwait" -> 9
            "Qatar" -> 10
            "MUIS (Singapore)" -> 11
            "Turkey (Diyanet)" -> 13
            "Dubai" -> 16
            else -> 3
        }
    }

    fun schoolFor(madhab: String): Int {
        return if (madhab.equals("Hanafi", ignoreCase = true)) 1 else 0
    }

    fun latitudeAdjustmentFor(rule: HighLatitudeRule): Int {
        return when (rule) {
            HighLatitudeRule.MIDNIGHT -> 1
            HighLatitudeRule.SEVENTH_OF_NIGHT -> 2
            HighLatitudeRule.ANGLE_BASED -> 3
        }
    }

    fun midnightModeFor(calculationMethod: String): Int {
        val spec = PrayerCalculator.resolveCalculationMethod(calculationMethod)
        return if (spec.jafariMidnight) 1 else 0
    }

    fun formatDatePath(date: Date, timeZone: TimeZone): String {
        return SimpleDateFormat("dd-MM-yyyy", Locale.US)
            .apply { this.timeZone = timeZone }
            .format(date)
    }

    fun extractHHmm(raw: String?): String? {
        if (raw.isNullOrBlank()) return null
        val match = TIME_REGEX.find(raw.trim()) ?: return null
        val hour = match.groupValues[1].toIntOrNull() ?: return null
        val minute = match.groupValues[2].toIntOrNull() ?: return null
        if (hour !in 0..23 || minute !in 0..59) return null
        return String.format(Locale.US, "%02d:%02d", hour, minute)
    }

    fun cacheKey(
        dateDdMmYyyy: String,
        latitude: Double,
        longitude: Double,
        methodId: Int,
        school: Int,
        latitudeAdjustmentMethod: Int,
        midnightMode: Int,
        timezone: String
    ): String {
        val roundedLat = String.format(Locale.US, "%.3f", latitude.coerceIn(-89.9, 89.9))
        val roundedLng = String.format(Locale.US, "%.3f", longitude.coerceIn(-180.0, 180.0))
        val canonicalTz = LocationHelper.normalizeTimeZoneId(timezone.trim())
        return "$dateDdMmYyyy|$roundedLat,$roundedLng|m$methodId|s$school|la$latitudeAdjustmentMethod|mm$midnightMode|$canonicalTz"
    }

    fun buildQueryParams(settings: UserSettings, date: Date): PrayerQueryParams {
        val tzId = LocationHelper.normalizeTimeZoneId(
            settings.timezone.ifBlank { TimeZone.getDefault().id }
        )
        val tz = TimeZone.getTimeZone(tzId)
        val dateStr = formatDatePath(date, tz)
        val spec = PrayerCalculator.resolveCalculationMethod(settings.calculationMethod)
        val methodId = methodIdFor(settings.calculationMethod)
        val school = schoolFor(settings.madhab)
        val latAdj = latitudeAdjustmentFor(settings.highLatitudeRule)
        val midnightMode = midnightModeFor(settings.calculationMethod)
        val key = cacheKey(
            dateDdMmYyyy = dateStr,
            latitude = settings.latitude,
            longitude = settings.longitude,
            methodId = methodId,
            school = school,
            latitudeAdjustmentMethod = latAdj,
            midnightMode = midnightMode,
            timezone = tzId
        )
        return PrayerQueryParams(
            dateDdMmYyyy = dateStr,
            latitude = settings.latitude.coerceIn(-89.9, 89.9),
            longitude = settings.longitude.coerceIn(-180.0, 180.0),
            methodId = methodId,
            methodSpec = spec,
            school = school,
            latitudeAdjustmentMethod = latAdj,
            midnightMode = midnightMode,
            timezone = tzId,
            cacheKey = key
        )
    }

    fun toCachedDay(
        response: AladhanTimingsResponse,
        dateKey: String,
        fallbackSpec: CalculationMethodSpec,
        fallbackTimezone: String,
        nowMillis: Long,
        isFromLiveSession: Boolean = true
    ): CachedPrayerDay? {
        if (response.code != 200) return null
        val data = response.data ?: return null
        val t = data.timings ?: return null

        val fajr = extractHHmm(t.fajr) ?: return null
        val sunrise = extractHHmm(t.sunrise) ?: return null
        val dhuhr = extractHHmm(t.dhuhr) ?: return null
        val asr = extractHHmm(t.asr) ?: return null
        val maghrib = extractHHmm(t.maghrib) ?: return null
        val isha = extractHHmm(t.isha) ?: return null

        val rawTz = data.meta?.timezone?.trim().orEmpty()
        val resolvedTz = LocationHelper.normalizeTimeZoneId(
            rawTz.ifBlank { fallbackTimezone }
        )
        val hijri = data.date?.hijri
        val hijriDay = hijri?.day?.trim()?.toIntOrNull()?.takeIf { it in 1..30 }
        val hijriMonth = hijri?.month?.number?.takeIf { it in 1..12 }
        val hijriYear = hijri?.year?.trim()?.toIntOrNull()?.takeIf { it in 1300..1600 }

        return CachedPrayerDay(
            dateKey = dateKey,
            fajr24 = fajr,
            sunrise24 = sunrise,
            dhuhr24 = dhuhr,
            asr24 = asr,
            maghrib24 = maghrib,
            isha24 = isha,
            imsak24 = extractHHmm(t.imsak).orEmpty(),
            firstThird24 = extractHHmm(t.firstThird).orEmpty(),
            midnight24 = extractHHmm(t.midnight).orEmpty(),
            lastThird24 = extractHHmm(t.lastThird).orEmpty(),
            timezone = resolvedTz,
            methodName = fallbackSpec.displayName,
            hijriDay = hijriDay,
            hijriMonth = hijriMonth,
            hijriYear = hijriYear,
            hijriWeekdayEn = hijri?.weekday?.en?.trim().orEmpty(),
            hijriMonthAr = hijri?.month?.ar?.trim().orEmpty(),
            fetchedAtMillis = nowMillis,
            isFromLiveSession = isFromLiveSession
        )
    }

    fun toHijriDateInfo(cached: CachedPrayerDay, fallbackDate: Date, timeZone: TimeZone): HijriDateInfo? {
        val day = cached.hijriDay ?: return null
        val month = cached.hijriMonth ?: return null
        val year = cached.hijriYear ?: return null
        val dayName = cached.hijriWeekdayEn.ifBlank {
            SimpleDateFormat("EEEE", Locale.US).apply { this.timeZone = timeZone }.format(fallbackDate)
        }
        return PrayerCalculator.buildHijriDateInfo(
            day = day,
            month = month,
            year = year,
            dayName = dayName,
            monthNameArabicOverride = cached.hijriMonthAr.ifBlank { null }
        )
    }

    fun toPrayerTimeData(
        cached: CachedPrayerDay,
        settings: UserSettings,
        date: Date,
        displayTimezoneOverride: String? = null
    ): Pair<PrayerTimeData, HijriDateInfo>? {
        val use24h = settings.use24HourFormat
        val fajr = PrayerCalculator.format24HourTime(cached.fajr24, use24h) ?: return null
        val sunrise = PrayerCalculator.format24HourTime(cached.sunrise24, use24h) ?: return null
        val dhuhr = PrayerCalculator.format24HourTime(cached.dhuhr24, use24h) ?: return null
        val asr = PrayerCalculator.format24HourTime(cached.asr24, use24h) ?: return null
        val maghrib = PrayerCalculator.format24HourTime(cached.maghrib24, use24h) ?: return null
        val isha = PrayerCalculator.format24HourTime(cached.isha24, use24h) ?: return null

        val tzId = displayTimezoneOverride?.takeIf { it.isNotBlank() }
            ?: cached.timezone.ifBlank { settings.timezone.ifBlank { TimeZone.getDefault().id } }
        val tz = TimeZone.getTimeZone(tzId)
        val dateText = SimpleDateFormat("EEE, MMM d, yyyy", Locale.US)
            .apply { this.timeZone = tz }
            .format(date)
        val hijri = toHijriDateInfo(cached, date, tz)
            ?: PrayerCalculator.gregorianToHijri(date, timeZone = tz)
        val displayLocation = settings.location.ifBlank { "Location Not Set" }
        val spec = PrayerCalculator.resolveCalculationMethod(settings.calculationMethod)
        val source = if (cached.isFromLiveSession) {
            PrayerTimeSource.API_LIVE
        } else {
            PrayerTimeSource.API_CACHED
        }

        val data = PrayerTimeData(
            fajr = fajr,
            sunrise = sunrise,
            dhuhr = dhuhr,
            asr = asr,
            maghrib = maghrib,
            isha = isha,
            date = dateText,
            hijriDate = hijri.formatted,
            location = displayLocation,
            timezone = tzId,
            isLocationAvailable = settings.hasCoordinates,
            imsak = PrayerCalculator.format24HourTime(cached.imsak24, use24h).orEmpty(),
            firstThird = PrayerCalculator.format24HourTime(cached.firstThird24, use24h).orEmpty(),
            midnight = PrayerCalculator.format24HourTime(cached.midnight24, use24h).orEmpty(),
            lastThird = PrayerCalculator.format24HourTime(cached.lastThird24, use24h).orEmpty(),
            calculationMethod = cached.methodName.ifBlank { spec.displayName },
            isHighLatitudeAdjusted = abs(settings.latitude) >= HIGH_LAT_THRESHOLD,
            source = source,
            lastSyncedAtMillis = cached.fetchedAtMillis
        )
        return data to hijri
    }
}

class PrayerTimesRepository(
    context: Context,
    private val api: AladhanApi = defaultApi
) {
    private val appContext = context.applicationContext ?: context
    private val prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val gson = Gson()
    private val memoryCache = ConcurrentHashMap<String, CachedPrayerDay>()
    private val diskLock = Any()

    init {
        loadCacheFromDisk()
    }

    fun getCachedDay(cacheKey: String): CachedPrayerDay? = memoryCache[cacheKey]

    fun getCachedDay(settings: UserSettings, date: Date): CachedPrayerDay? {
        if (!settings.hasCoordinates) return null
        val params = AladhanMapper.buildQueryParams(settings, date)
        return memoryCache[params.cacheKey]
    }

    fun putCachedDayForTestOrSync(cacheKey: String, day: CachedPrayerDay) {
        saveDay(cacheKey, day)
    }

    suspend fun fetchTimings(
        settings: UserSettings,
        date: Date,
        forceRefresh: Boolean = false,
        nowMillis: Long = System.currentTimeMillis()
    ): Result<CachedPrayerDay> {
        if (!settings.hasCoordinates) {
            return Result.failure(IllegalStateException("Coordinates required to query prayer times API"))
        }
        val params = AladhanMapper.buildQueryParams(settings, date)
        val existing = memoryCache[params.cacheKey]
        val isFresh = existing != null && (nowMillis - existing.fetchedAtMillis) in 0 until CACHE_FRESH_MS
        if (!forceRefresh && isFresh) {
            return Result.success(existing!!)
        }

        return withContext(Dispatchers.IO) {
            try {
                val response = api.getTimings(
                    dateDdMmYyyy = params.dateDdMmYyyy,
                    latitude = params.latitude,
                    longitude = params.longitude,
                    method = params.methodId,
                    school = params.school,
                    latitudeAdjustmentMethod = params.latitudeAdjustmentMethod,
                    midnightMode = params.midnightMode,
                    timezone = params.timezone.takeIf { it.isNotBlank() }
                )
                val parsed = AladhanMapper.toCachedDay(
                    response = response,
                    dateKey = params.dateDdMmYyyy,
                    fallbackSpec = params.methodSpec,
                    fallbackTimezone = params.timezone,
                    nowMillis = nowMillis,
                    isFromLiveSession = true
                ) ?: return@withContext Result.failure(IllegalStateException("Invalid response from Aladhan API"))

                saveDay(params.cacheKey, parsed)
                Result.success(parsed)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Result.failure(e)
            }
        }
    }

    fun clearCache() {
        memoryCache.clear()
        synchronized(diskLock) {
            prefs.edit().remove(KEY_CACHE_JSON).apply()
        }
    }

    private fun loadCacheFromDisk() {
        synchronized(diskLock) {
            val raw = prefs.getString(KEY_CACHE_JSON, null) ?: return
            runCatching {
                val type = object : TypeToken<Map<String, CachedPrayerDay>>() {}.type
                val parsed: Map<String, CachedPrayerDay>? = gson.fromJson(raw, type)
                parsed?.forEach { (key, value) ->
                    if (isValidCachedDay(value)) {
                        memoryCache[key] = value.copy(isFromLiveSession = false)
                    }
                }
            }
        }
    }

    private fun saveDay(cacheKey: String, day: CachedPrayerDay) {
        synchronized(diskLock) {
            memoryCache[cacheKey] = day
            val snapshot = memoryCache.entries
                .sortedByDescending { it.value.fetchedAtMillis }
                .take(MAX_PERSISTED_ENTRIES)
                .associate { it.key to it.value }
            memoryCache.keys.retainAll(snapshot.keys)
            runCatching {
                prefs.edit().putString(KEY_CACHE_JSON, gson.toJson(snapshot)).apply()
            }
        }
    }

    private fun isValidCachedDay(day: CachedPrayerDay): Boolean {
        return AladhanMapper.extractHHmm(day.fajr24) != null &&
            AladhanMapper.extractHHmm(day.sunrise24) != null &&
            AladhanMapper.extractHHmm(day.dhuhr24) != null &&
            AladhanMapper.extractHHmm(day.asr24) != null &&
            AladhanMapper.extractHHmm(day.maghrib24) != null &&
            AladhanMapper.extractHHmm(day.isha24) != null
    }

    companion object {
        private const val BASE_URL = "https://api.aladhan.com/"
        private const val PREFS_NAME = "ayahzen_prayer_cache"
        private const val KEY_CACHE_JSON = "cached_days_v1"
        private const val MAX_PERSISTED_ENTRIES = 14
        private const val CACHE_FRESH_MS = 6L * 60L * 60L * 1000L

        private val defaultApi: AladhanApi by lazy {
            val client = OkHttpClient.Builder()
                .connectTimeout(10, TimeUnit.SECONDS)
                .readTimeout(12, TimeUnit.SECONDS)
                .addInterceptor { chain ->
                    val request = chain.request().newBuilder()
                        .header("User-Agent", "AyahZen-Android/1.0")
                        .build()
                    chain.proceed(request)
                }
                .build()
            Retrofit.Builder()
                .baseUrl(BASE_URL)
                .client(client)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
                .create(AladhanApi::class.java)
        }
    }
}
