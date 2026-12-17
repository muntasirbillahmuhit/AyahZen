package com.example.audio

import android.content.ContentResolver
import android.content.Context
import android.net.Uri
import android.os.Bundle
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import com.example.R
import com.example.data.Reciter
import com.example.data.Surah
import com.example.data.TranslationCatalog

internal data class ParsedMediaItemIdentity(
    val surahNumber: Int,
    val ayahInSurah: Int,
    val reciterId: String?
)

internal object QuranMediaItemFactory {
    const val EXTRA_SURAH_NUMBER = "surahNumber"
    const val EXTRA_AYAH_IN_SURAH = "ayahInSurah"
    const val EXTRA_GLOBAL_AYAH = "globalAyah"

    fun buildSurahQueue(
        context: Context,
        surah: Surah,
        reciter: Reciter,
        selectedTranslationKey: String
    ): List<MediaItem> {
        val appContext = context.applicationContext ?: context
        val isBangla = TranslationCatalog.resolveSingle(selectedTranslationKey).language == "bn"
        val artworkUri = buildArtworkUri(appContext)

        return surah.ayahs.map { ayah ->
            val localFile = QuranAudioDownloader.localAyahFile(
                appContext,
                reciter.id,
                surah.number,
                ayah.numberInSurah
            )
            val uri = if (localFile.exists() && localFile.length() > QuranAudioDownloader.MIN_AUDIO_BYTES) {
                Uri.fromFile(localFile)
            } else {
                Uri.parse(reciter.audioUrl(surah.number, ayah.numberInSurah, ayah.number))
            }
            val extras = Bundle().apply {
                putInt(EXTRA_SURAH_NUMBER, surah.number)
                putInt(EXTRA_AYAH_IN_SURAH, ayah.numberInSurah)
                putInt(EXTRA_GLOBAL_AYAH, ayah.number)
            }
            val subtitle = if (isBangla) {
                ayah.bengaliTranslation.ifBlank { ayah.translation }
            } else {
                ayah.translation.ifBlank { ayah.bengaliTranslation }
            }
            val title = "${surah.englishName} • Ayah ${ayah.numberInSurah}/${surah.numberOfAyahs}"
            val metadata = MediaMetadata.Builder()
                .setTitle(title)
                .setDisplayTitle(title)
                .setArtist(reciter.name)
                .setAlbumTitle("${surah.name} — ${surah.englishNameTranslation}")
                .setSubtitle(subtitle)
                .setArtworkUri(artworkUri)
                .setTrackNumber(ayah.numberInSurah)
                .setTotalTrackCount(surah.numberOfAyahs)
                .setIsBrowsable(false)
                .setIsPlayable(true)
                .setMediaType(MediaMetadata.MEDIA_TYPE_AUDIO_BOOK_CHAPTER)
                .setExtras(extras)
                .build()

            MediaItem.Builder()
                .setMediaId("${reciter.id}:${surah.number}:${ayah.numberInSurah}")
                .setUri(uri)
                .setMediaMetadata(metadata)
                .build()
        }
    }

    fun parseIdentity(item: MediaItem?, fallbackIndex: Int = 0): ParsedMediaItemIdentity? {
        if (item == null) return null
        val extras = item.mediaMetadata.extras
        val idParts = item.mediaId.split(":")
        val surahNum = extras?.getInt(EXTRA_SURAH_NUMBER, 0)?.takeIf { it > 0 }
            ?: idParts.getOrNull(1)?.toIntOrNull()
            ?: return null
        val ayahNum = extras?.getInt(EXTRA_AYAH_IN_SURAH, 0)?.takeIf { it > 0 }
            ?: idParts.getOrNull(2)?.toIntOrNull()
            ?: (fallbackIndex + 1).coerceAtLeast(1)
        val reciterId = idParts.firstOrNull()?.takeIf { it.isNotBlank() && idParts.size >= 3 }
        return ParsedMediaItemIdentity(
            surahNumber = surahNum,
            ayahInSurah = ayahNum,
            reciterId = reciterId
        )
    }

    private fun buildArtworkUri(context: Context): Uri? {
        return runCatching {
            val res = context.resources
            val resId = R.drawable.ic_ayahzen_logo_clean
            Uri.Builder()
                .scheme(ContentResolver.SCHEME_ANDROID_RESOURCE)
                .authority(context.packageName)
                .appendPath(res.getResourceTypeName(resId))
                .appendPath(res.getResourceEntryName(resId))
                .build()
        }.getOrNull()
    }
}
