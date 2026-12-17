package com.example.data

import com.google.gson.annotations.SerializedName
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import retrofit2.http.GET
import retrofit2.http.Path
import retrofit2.http.Query
import java.util.concurrent.ConcurrentHashMap

object TafsirFormatter {
    private val BR_REGEX = Regex("(?i)<br\\s*/?>")
    private val CLOSE_P_REGEX = Regex("(?i)</p>")
    private val CLOSE_HEADING_REGEX = Regex("(?i)</h[1-6]>")
    private val SUP_REGEX = Regex("<sup[^>]*>.*?</sup>", RegexOption.DOT_MATCHES_ALL)
    private val TAG_REGEX = Regex("<[^>]*>")
    private val MULTI_NEWLINE_REGEX = Regex("\\n{3,}")

    fun cleanHtml(raw: String): String {
        if (raw.isBlank()) return ""
        return raw
            .replace(BR_REGEX, "\n")
            .replace(CLOSE_P_REGEX, "\n\n")
            .replace(CLOSE_HEADING_REGEX, "\n\n")
            .replace(SUP_REGEX, "")
            .replace(TAG_REGEX, "")
            .replace("&quot;", "\"")
            .replace("&#39;", "'")
            .replace("&apos;", "'")
            .replace("&amp;", "&")
            .replace("&nbsp;", " ")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace(MULTI_NEWLINE_REGEX, "\n\n")
            .trim()
    }
}

private interface QuranComApi {
    @GET("api/v4/tafsirs/{tafsirId}/by_ayah/{verseKey}")
    suspend fun getTafsir(
        @Path("tafsirId") tafsirId: Int,
        @Path("verseKey") verseKey: String
    ): QuranComTafsirResponse

    @GET("api/v4/verses/by_key/{verseKey}")
    suspend fun getVerseTranslations(
        @Path("verseKey") verseKey: String,
        @Query("translations") translations: String = "161,213,20,85,84"
    ): QuranComVerseResponse
}

private interface AlQuranCloudTafsirApi {
    @GET("v1/ayah/{verseKey}/{edition}")
    suspend fun getAyahTafsir(
        @Path("verseKey") verseKey: String,
        @Path("edition") edition: String
    ): AlQuranCloudTafsirResponse

    @GET("v1/ayah/{verseKey}/editions/{editions}")
    suspend fun getAyahEditions(
        @Path("verseKey") verseKey: String,
        @Path("editions") editions: String
    ): AlQuranCloudMultiAyahResponse
}

private data class QuranComTafsirResponse(
    @SerializedName("tafsir") val tafsir: QuranComTafsirDto? = null
)

private data class QuranComTafsirDto(
    @SerializedName("resource_name") val resourceName: String? = null,
    @SerializedName("text") val text: String? = null
)

private data class QuranComVerseResponse(
    @SerializedName("verse") val verse: QuranComVerseDto? = null
)

private data class QuranComVerseDto(
    @SerializedName("translations") val translations: List<QuranComTranslationDto> = emptyList()
)

private data class QuranComTranslationDto(
    @SerializedName("resource_id") val resourceId: Int = 0,
    @SerializedName("text") val text: String = ""
)

private data class AlQuranCloudTafsirResponse(
    @SerializedName("code") val code: Int = 0,
    @SerializedName("status") val status: String = "",
    @SerializedName("data") val data: AlQuranCloudTafsirAyahData? = null
)

private data class AlQuranCloudTafsirAyahData(
    @SerializedName("text") val text: String? = null
)

private data class AlQuranCloudMultiAyahResponse(
    @SerializedName("code") val code: Int = 0,
    @SerializedName("data") val data: List<AlQuranCloudAyahEditionData> = emptyList()
)

private data class AlQuranCloudAyahEditionData(
    @SerializedName("text") val text: String? = null,
    @SerializedName("edition") val edition: AlQuranCloudEditionMeta? = null
)

private data class AlQuranCloudEditionMeta(
    @SerializedName("identifier") val identifier: String? = null
)

class TafsirRepository {
    private val tafsirCache = ConcurrentHashMap<String, String>()
    private val unavailableCache = ConcurrentHashMap.newKeySet<String>()
    private val translationsCache = ConcurrentHashMap<String, ConcurrentHashMap<String, AyahTranslationItem>>()

    private val okHttpClient: OkHttpClient by lazy {
        NetworkClient.okHttpClient.newBuilder()
            .addInterceptor { chain ->
                val request = chain.request().newBuilder()
                    .header("User-Agent", "AyahZen-Android/1.0 (Linux; Android)")
                    .header("Accept", "application/json")
                    .build()
                chain.proceed(request)
            }
            .build()
    }

    private val quranComApi: QuranComApi by lazy {
        NetworkClient.createRetrofit("https://api.quran.com/", okHttpClient)
            .create(QuranComApi::class.java)
    }

    private val alQuranCloudApi: AlQuranCloudTafsirApi by lazy {
        NetworkClient.createRetrofit("https://api.alquran.cloud/", okHttpClient)
            .create(AlQuranCloudTafsirApi::class.java)
    }

    fun getCachedTafsir(surahNumber: Int, ayahInSurah: Int, source: TafsirSource): String? {
        val cacheKey = "${source.id}:$surahNumber:$ayahInSurah"
        return tafsirCache[cacheKey]
    }

    fun isTafsirMarkedUnavailable(surahNumber: Int, ayahInSurah: Int, source: TafsirSource): Boolean {
        val cacheKey = "${source.id}:$surahNumber:$ayahInSurah"
        return unavailableCache.contains(cacheKey)
    }

    suspend fun getTafsir(
        surahNumber: Int,
        ayahInSurah: Int,
        source: TafsirSource
    ): AyahTafsirState = withContext(Dispatchers.IO) {
        val cacheKey = "${source.id}:$surahNumber:$ayahInSurah"
        val cached = tafsirCache[cacheKey]
        if (cached != null) {
            return@withContext AyahTafsirState(
                surahNumber = surahNumber,
                ayahNumberInSurah = ayahInSurah,
                selectedSource = source,
                tafsirText = cached,
                isLoading = false,
                isOffline = false,
                isUnavailable = false
            )
        }

        if (unavailableCache.contains(cacheKey)) {
            return@withContext AyahTafsirState(
                surahNumber = surahNumber,
                ayahNumberInSurah = ayahInSurah,
                selectedSource = source,
                tafsirText = "",
                isLoading = false,
                isOffline = false,
                isUnavailable = true
            )
        }

        try {
            val rawText: String? = if (source.provider == "alquran_cloud") {
                val slug = source.slug.ifBlank { "ar.jalalayn" }
                val resp = alQuranCloudApi.getAyahTafsir("$surahNumber:$ayahInSurah", slug)
                if (resp.code != 200 && resp.code != 404) {
                    throw IllegalStateException("Unexpected API status: ${resp.code}")
                }
                if (resp.code == 200) resp.data?.text else null
            } else {
                val resp = quranComApi.getTafsir(source.id, "$surahNumber:$ayahInSurah")
                resp.tafsir?.text
            }

            if (!rawText.isNullOrBlank()) {
                val cleaned = TafsirFormatter.cleanHtml(rawText)
                if (cleaned.isNotBlank()) {
                    tafsirCache[cacheKey] = cleaned
                    return@withContext AyahTafsirState(
                        surahNumber = surahNumber,
                        ayahNumberInSurah = ayahInSurah,
                        selectedSource = source,
                        tafsirText = cleaned,
                        isLoading = false,
                        isOffline = false,
                        isUnavailable = false
                    )
                }
            }

            unavailableCache.add(cacheKey)
            return@withContext AyahTafsirState(
                surahNumber = surahNumber,
                ayahNumberInSurah = ayahInSurah,
                selectedSource = source,
                tafsirText = "",
                isLoading = false,
                isOffline = false,
                isUnavailable = true
            )
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            // Transient or network error; allow retry instead of marking unavailable.
        }

        return@withContext AyahTafsirState(
            surahNumber = surahNumber,
            ayahNumberInSurah = ayahInSurah,
            selectedSource = source,
            tafsirText = "",
            isLoading = false,
            isOffline = true,
            isUnavailable = true
        )
    }

    private fun TranslationEdition.toItem(text: String): AyahTranslationItem =
        AyahTranslationItem(
            key = key,
            author = author,
            language = language,
            text = text,
            languageName = languageName,
            isRtl = isRtl
        )

    private fun seedBundledTranslations(
        surahNumber: Int,
        ayahInSurah: Int,
        bundledAyah: Ayah?
    ): ConcurrentHashMap<String, AyahTranslationItem> {
        val verseCache = translationsCache.computeIfAbsent("$surahNumber:$ayahInSurah") {
            ConcurrentHashMap()
        }
        val defaultBn = bundledAyah?.bengaliTranslation?.trim().orEmpty()
        if (defaultBn.isNotBlank() && !verseCache.containsKey("muhiuddin")) {
            TranslationCatalog.findByKey("muhiuddin")?.let { edition ->
                verseCache["muhiuddin"] = edition.toItem(defaultBn)
            }
        }
        val defaultEn = bundledAyah?.translation?.trim().orEmpty()
        if (defaultEn.isNotBlank() && !verseCache.containsKey("sahih")) {
            TranslationCatalog.findByKey("sahih")?.let { edition ->
                verseCache["sahih"] = edition.toItem(defaultEn)
            }
        }
        return verseCache
    }

    fun getBundledAndCachedTranslations(
        surahNumber: Int,
        ayahInSurah: Int,
        bundledAyah: Ayah?,
        selectedEditions: List<TranslationEdition>
    ): List<AyahTranslationItem> {
        val verseCache = seedBundledTranslations(surahNumber, ayahInSurah, bundledAyah)
        return selectedEditions.mapNotNull { verseCache[it.key] }
    }

    suspend fun getTranslations(
        surahNumber: Int,
        ayahInSurah: Int,
        bundledAyah: Ayah?,
        selectedEditions: List<TranslationEdition> = listOf(TranslationCatalog.resolveSingle(null))
    ): Pair<List<AyahTranslationItem>, Set<String>> = withContext(Dispatchers.IO) {
        val verseKey = "$surahNumber:$ayahInSurah"
        val verseCache = seedBundledTranslations(surahNumber, ayahInSurah, bundledAyah)

        val missing = selectedEditions.filter { !verseCache.containsKey(it.key) }
        if (missing.isNotEmpty()) {
            val byResourceId = missing.mapNotNull { edition ->
                edition.resourceId?.let { id -> id to edition }
            }.toMap()
            if (byResourceId.isNotEmpty()) {
                val idsParam = byResourceId.keys.joinToString(",")
                try {
                    val resp = quranComApi.getVerseTranslations(verseKey, idsParam)
                    resp.verse?.translations?.forEach { dto ->
                        val edition = byResourceId[dto.resourceId] ?: return@forEach
                        val clean = TafsirFormatter.cleanHtml(dto.text)
                        if (clean.isNotBlank()) {
                            verseCache[edition.key] = edition.toItem(clean)
                        }
                    }
                } catch (e: CancellationException) {
                    throw e
                } catch (_: Exception) {
                    // Leave uncached so a later attempt can succeed when online.
                }
            }

            val bySlug = missing.mapNotNull { edition ->
                val slug = edition.alQuranSlug?.takeIf { edition.resourceId == null && it.isNotBlank() }
                slug?.let { it to edition }
            }.toMap()
            if (bySlug.size == 1) {
                val (slug, edition) = bySlug.entries.first()
                try {
                    val resp = alQuranCloudApi.getAyahTafsir(verseKey, slug)
                    if (resp.code == 200) {
                        val clean = TafsirFormatter.cleanHtml(resp.data?.text.orEmpty())
                        if (clean.isNotBlank()) {
                            verseCache[edition.key] = edition.toItem(clean)
                        }
                    }
                } catch (e: CancellationException) {
                    throw e
                } catch (_: Exception) {
                    // Leave uncached so a later attempt can succeed when online.
                }
            } else if (bySlug.size > 1) {
                val slugsParam = bySlug.keys.joinToString(",")
                try {
                    val resp = alQuranCloudApi.getAyahEditions(verseKey, slugsParam)
                    if (resp.code == 200) {
                        resp.data.forEach { entry ->
                            val identifier = entry.edition?.identifier ?: return@forEach
                            val edition = bySlug[identifier] ?: return@forEach
                            val clean = TafsirFormatter.cleanHtml(entry.text.orEmpty())
                            if (clean.isNotBlank()) {
                                verseCache[edition.key] = edition.toItem(clean)
                            }
                        }
                    }
                } catch (e: CancellationException) {
                    throw e
                } catch (_: Exception) {
                    // Leave uncached so a later attempt can succeed when online.
                }
            }
        }

        val orderedItems = selectedEditions.mapNotNull { verseCache[it.key] }
        val unavailableKeys = selectedEditions
            .filter { !verseCache.containsKey(it.key) }
            .mapTo(linkedSetOf()) { it.key }
        Pair(orderedItems, unavailableKeys)
    }
}
