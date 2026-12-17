package com.example.data

import android.content.Context
import com.google.gson.annotations.SerializedName
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import retrofit2.http.GET
import retrofit2.http.Path
import java.io.InputStreamReader
import java.util.concurrent.ConcurrentHashMap

private interface AlQuranCloudApi {
    @GET("v1/surah/{number}/en.transliteration")
    suspend fun getSurahTransliteration(@Path("number") surahNumber: Int): AlQuranSurahResponse
}

private data class AlQuranSurahResponse(
    val code: Int = 0,
    val data: AlQuranSurahData? = null
)

private data class AlQuranSurahData(
    val number: Int = 0,
    val ayahs: List<AlQuranAyahDto> = emptyList()
)

private data class AlQuranAyahDto(
    val numberInSurah: Int = 0,
    val text: String = ""
)

private data class BundledQuranPayload(
    @SerializedName("surahs") val surahs: List<BundledSurahDto> = emptyList()
)

private data class BundledSurahDto(
    @SerializedName("n") val n: Int,
    @SerializedName("ar") val ar: String,
    @SerializedName("en") val en: String,
    @SerializedName("tr") val tr: String,
    @SerializedName("rev") val rev: String,
    @SerializedName("cnt") val cnt: Int,
    @SerializedName("ayahs") val ayahs: List<BundledAyahDto>
)

private data class BundledAyahDto(
    @SerializedName("g") val g: Int,
    @SerializedName("i") val i: Int,
    @SerializedName("j") val j: Int,
    @SerializedName("a") val a: String,
    @SerializedName("bn") val bn: String,
    @SerializedName("en") val en: String
)

class QuranRepository(context: Context) {
    private val appContext = context.applicationContext ?: context
    private val translitCache = ConcurrentHashMap<Int, Map<Int, String>>()

    companion object {
        @Volatile
        private var cachedFullSurahs: List<Surah>? = null
        private val cacheLock = Any()
    }

    private val api: AlQuranCloudApi by lazy {
        NetworkClient.createRetrofit("https://api.alquran.cloud/")
            .create(AlQuranCloudApi::class.java)
    }

    fun loadAllSurahsSync(): List<Surah> {
        cachedFullSurahs?.let { return it }
        synchronized(cacheLock) {
            cachedFullSurahs?.let { return it }
            val sampleBySurah = IslamicData.sampleSurahs.associateBy { it.number }
            val loaded = runCatching {
                appContext.assets.open("quran_full.json").use { raw ->
                    InputStreamReader(raw, Charsets.UTF_8).use { reader ->
                        val payload: BundledQuranPayload? =
                            NetworkClient.gson.fromJson(reader, BundledQuranPayload::class.java)
                        payload?.surahs.orEmpty().map { dto ->
                            val curatedAyahs = sampleBySurah[dto.n]?.ayahs?.associateBy { it.numberInSurah }.orEmpty()
                            Surah(
                                number = dto.n,
                                name = dto.ar,
                                englishName = dto.en,
                                englishNameTranslation = dto.tr,
                                numberOfAyahs = dto.cnt,
                                revelationType = dto.rev,
                                ayahs = dto.ayahs.map { a ->
                                    val curated = curatedAyahs[a.i]
                                    Ayah(
                                        number = a.g,
                                        text = a.a,
                                        numberInSurah = a.i,
                                        juz = a.j,
                                        translation = a.en,
                                        transliteration = curated?.transliteration,
                                        tafsir = curated?.tafsir,
                                        bengaliTranslation = a.bn
                                    )
                                }
                            )
                        }
                    }
                }
            }.getOrNull()

            if (!loaded.isNullOrEmpty()) {
                cachedFullSurahs = loaded
                return loaded
            }
            return IslamicData.sampleSurahs
        }
    }

    suspend fun loadAllSurahs(): List<Surah> {
        cachedFullSurahs?.let { return it }
        return withContext(Dispatchers.IO) {
            loadAllSurahsSync()
        }
    }

    suspend fun fetchTransliterationForSurah(surahNumber: Int): Map<Int, String> {
        translitCache[surahNumber]?.let { return it }
        return withContext(Dispatchers.IO) {
            try {
                val resp = api.getSurahTransliteration(surahNumber)
                if (resp.code != 200) return@withContext emptyMap()
                val map = resp.data?.ayahs?.associate { it.numberInSurah to it.text }.orEmpty()
                if (map.isNotEmpty()) {
                    translitCache[surahNumber] = map
                }
                map
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                emptyMap()
            }
        }
    }
}
