package com.example.audio

import android.content.Context
import com.example.data.Reciter
import com.example.data.Surah
import com.example.data.SurahDownloadState
import com.example.data.SurahDownloadStatus
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.util.concurrent.TimeUnit

class QuranAudioDownloader(
    private val context: Context,
    private val scope: CoroutineScope
) {
    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()

    private val activeJobs = mutableMapOf<String, Job>()

    private val _downloadStates = MutableStateFlow<Map<Int, SurahDownloadState>>(emptyMap())
    val downloadStates: StateFlow<Map<Int, SurahDownloadState>> = _downloadStates.asStateFlow()

    fun localAyahFile(reciterId: String, surahNumber: Int, ayahInSurah: Int): File {
        val dir = File(context.filesDir, "quran_audio/$reciterId/$surahNumber")
        return File(dir, "$ayahInSurah.mp3")
    }

    fun isAyahDownloaded(reciterId: String, surahNumber: Int, ayahInSurah: Int): Boolean {
        val file = localAyahFile(reciterId, surahNumber, ayahInSurah)
        return file.exists() && file.length() > 128L
    }

    fun isSurahFullyDownloaded(reciterId: String, surah: Surah): Boolean {
        if (surah.ayahs.isEmpty()) return false
        val dir = File(context.filesDir, "quran_audio/$reciterId/${surah.number}")
        if (!dir.exists()) return false
        return surah.ayahs.all { ayah ->
            val file = File(dir, "${ayah.numberInSurah}.mp3")
            file.exists() && file.length() > 128L
        }
    }

    fun refreshStatesForReciter(reciterId: String, surahs: List<Surah>) {
        scope.launch(Dispatchers.IO) {
            val next = mutableMapOf<Int, SurahDownloadState>()
            val existing = _downloadStates.value
            for (surah in surahs) {
                val activeJob = activeJobs[jobKey(reciterId, surah.number)]
                if (activeJob != null && activeJob.isActive) {
                    existing[surah.number]?.let { next[surah.number] = it }
                    continue
                }
                val dir = File(context.filesDir, "quran_audio/$reciterId/${surah.number}")
                val count = if (dir.exists()) {
                    surah.ayahs.count { ayah ->
                        val f = File(dir, "${ayah.numberInSurah}.mp3")
                        f.exists() && f.length() > 128L
                    }
                } else 0
                val status = when {
                    surah.ayahs.isNotEmpty() && count == surah.ayahs.size -> SurahDownloadStatus.DOWNLOADED
                    else -> SurahDownloadStatus.NOT_DOWNLOADED
                }
                next[surah.number] = SurahDownloadState(
                    surahNumber = surah.number,
                    reciterId = reciterId,
                    status = status,
                    downloadedAyahs = count,
                    totalAyahs = surah.numberOfAyahs
                )
            }
            _downloadStates.value = next
        }
    }

    fun downloadSurah(reciter: Reciter, surah: Surah) {
        val key = jobKey(reciter.id, surah.number)
        if (activeJobs[key]?.isActive == true) return

        val dir = File(context.filesDir, "quran_audio/${reciter.id}/${surah.number}")
        if (!dir.exists()) dir.mkdirs()

        val job = scope.launch(Dispatchers.IO) {
            val total = surah.ayahs.size
            var completed = surah.ayahs.count { isAyahDownloaded(reciter.id, surah.number, it.numberInSurah) }
            updateState(
                SurahDownloadState(
                    surahNumber = surah.number,
                    reciterId = reciter.id,
                    status = SurahDownloadStatus.DOWNLOADING,
                    downloadedAyahs = completed,
                    totalAyahs = total
                )
            )
            try {
                for (ayah in surah.ayahs) {
                    val target = localAyahFile(reciter.id, surah.number, ayah.numberInSurah)
                    if (target.exists() && target.length() > 128L) continue

                    val url = reciter.audioUrl(surah.number, ayah.numberInSurah, ayah.number)
                    val request = Request.Builder().url(url).build()
                    val tmpFile = File(dir, "${ayah.numberInSurah}.mp3.tmp")
                    httpClient.newCall(request).execute().use { response ->
                        if (!response.isSuccessful) {
                            throw IllegalStateException("HTTP ${response.code}")
                        }
                        val body = response.body ?: throw IllegalStateException("Empty audio body")
                        tmpFile.outputStream().use { out ->
                            body.byteStream().copyTo(out)
                        }
                    }
                    if (!tmpFile.renameTo(target)) {
                        tmpFile.copyTo(target, overwrite = true)
                        tmpFile.delete()
                    }
                    completed++
                    updateState(
                        SurahDownloadState(
                            surahNumber = surah.number,
                            reciterId = reciter.id,
                            status = SurahDownloadStatus.DOWNLOADING,
                            downloadedAyahs = completed,
                            totalAyahs = total
                        )
                    )
                }
                updateState(
                    SurahDownloadState(
                        surahNumber = surah.number,
                        reciterId = reciter.id,
                        status = SurahDownloadStatus.DOWNLOADED,
                        downloadedAyahs = total,
                        totalAyahs = total
                    )
                )
            } catch (ce: CancellationException) {
                throw ce
            } catch (_: Throwable) {
                updateState(
                    SurahDownloadState(
                        surahNumber = surah.number,
                        reciterId = reciter.id,
                        status = SurahDownloadStatus.ERROR,
                        downloadedAyahs = completed,
                        totalAyahs = total
                    )
                )
            } finally {
                activeJobs.remove(key)
            }
        }
        activeJobs[key] = job
    }

    fun cancelDownload(reciterId: String, surahNumber: Int, totalAyahs: Int) {
        val key = jobKey(reciterId, surahNumber)
        activeJobs[key]?.cancel()
        activeJobs.remove(key)
        updateState(
            SurahDownloadState(
                surahNumber = surahNumber,
                reciterId = reciterId,
                status = SurahDownloadStatus.NOT_DOWNLOADED,
                downloadedAyahs = 0,
                totalAyahs = totalAyahs
            )
        )
    }

    fun deleteDownloadedSurah(reciterId: String, surahNumber: Int, totalAyahs: Int) {
        cancelDownload(reciterId, surahNumber, totalAyahs)
        scope.launch(Dispatchers.IO) {
            val dir = File(context.filesDir, "quran_audio/$reciterId/$surahNumber")
            if (dir.exists()) {
                dir.deleteRecursively()
            }
            updateState(
                SurahDownloadState(
                    surahNumber = surahNumber,
                    reciterId = reciterId,
                    status = SurahDownloadStatus.NOT_DOWNLOADED,
                    downloadedAyahs = 0,
                    totalAyahs = totalAyahs
                )
            )
        }
    }

    private fun updateState(state: SurahDownloadState) {
        _downloadStates.update { current ->
            current + (state.surahNumber to state)
        }
    }

    private fun jobKey(reciterId: String, surahNumber: Int): String = "$reciterId:$surahNumber"
}
