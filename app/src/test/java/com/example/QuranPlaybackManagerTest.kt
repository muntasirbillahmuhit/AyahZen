package com.example

import android.app.Application
import android.content.Context
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.test.core.app.ApplicationProvider
import com.example.audio.QuranAudioDownloader
import com.example.audio.QuranAudioService
import com.example.audio.QuranPlaybackManager
import com.example.data.Ayah
import com.example.data.AyahZenViewModel
import com.example.data.PreferencesRepository
import com.example.data.RecitationRepeatMode
import com.example.data.ReciterCatalog
import com.example.data.Surah
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.lang.reflect.Proxy
import java.time.LocalDate
import java.util.TimeZone

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class QuranPlaybackManagerTest {

    private class FakeQueuePlayer {
        val listeners = mutableListOf<Player.Listener>()
        var queue: List<MediaItem> = emptyList()
        var currentIndex: Int = 0
        var positionMs: Long = 0L
        var durationMs: Long = 4_000L
        var playbackState: Int = Player.STATE_IDLE
        var playWhenReady: Boolean = false
        var isPlaying: Boolean = false
        var repeatMode: Int = Player.REPEAT_MODE_OFF
        var setMediaItemsCalls: Int = 0
        var seekCalls: Int = 0

        val player: Player = Proxy.newProxyInstance(
            Player::class.java.classLoader,
            arrayOf(Player::class.java)
        ) { proxy, method, args ->
            when (method.name) {
                "addListener" -> {
                    val listener = args[0] as Player.Listener
                    if (!listeners.contains(listener)) listeners.add(listener)
                    Unit
                }
                "removeListener" -> {
                    listeners.remove(args[0] as Player.Listener)
                    Unit
                }
                "setMediaItems" -> {
                    @Suppress("UNCHECKED_CAST")
                    queue = (args[0] as List<MediaItem>).toList()
                    if (args.size >= 3) {
                        currentIndex = (args[1] as Int).coerceIn(0, (queue.lastIndex).coerceAtLeast(0))
                        positionMs = args[2] as Long
                    } else {
                        currentIndex = 0
                        positionMs = 0L
                    }
                    setMediaItemsCalls++
                    playbackState = Player.STATE_IDLE
                    Unit
                }
                "prepare" -> {
                    if (queue.isNotEmpty()) {
                        playbackState = Player.STATE_READY
                        notifyPlaybackState()
                    }
                    Unit
                }
                "play" -> {
                    playWhenReady = true
                    if (queue.isNotEmpty() && playbackState == Player.STATE_READY) {
                        isPlaying = true
                        notifyIsPlaying()
                    }
                    Unit
                }
                "pause" -> {
                    playWhenReady = false
                    if (isPlaying) {
                        isPlaying = false
                        notifyIsPlaying()
                    }
                    Unit
                }
                "seekTo" -> {
                    seekCalls++
                    if (args.size == 2) {
                        currentIndex = (args[0] as Int).coerceIn(0, (queue.lastIndex).coerceAtLeast(0))
                        positionMs = args[1] as Long
                    } else if (args.size == 1) {
                        positionMs = args[0] as Long
                    }
                    Unit
                }
                "setRepeatMode" -> {
                    repeatMode = args[0] as Int
                    Unit
                }
                "getRepeatMode" -> repeatMode
                "getMediaItemCount" -> queue.size
                "getCurrentMediaItem" -> queue.getOrNull(currentIndex)
                "getCurrentMediaItemIndex" -> currentIndex
                "getCurrentPosition" -> positionMs
                "getDuration" -> durationMs
                "getPlaybackState" -> playbackState
                "isPlaying" -> isPlaying
                "getPlayWhenReady" -> playWhenReady
                "equals" -> args[0] === proxy
                "hashCode" -> System.identityHashCode(proxy)
                "toString" -> "FakeQueuePlayer(size=${queue.size}, index=$currentIndex)"
                else -> when (method.returnType) {
                    java.lang.Boolean.TYPE -> false
                    java.lang.Integer.TYPE -> 0
                    java.lang.Long.TYPE -> 0L
                    java.lang.Float.TYPE -> 0f
                    java.lang.Double.TYPE -> 0.0
                    java.lang.Short.TYPE -> 0.toShort()
                    java.lang.Byte.TYPE -> 0.toByte()
                    java.lang.Character.TYPE -> '\u0000'
                    else -> null
                }
            }
        } as Player

        fun simulateTransitionTo(index: Int, nextDurationMs: Long = 4_000L) {
            currentIndex = index.coerceIn(0, (queue.lastIndex).coerceAtLeast(0))
            positionMs = 0L
            durationMs = nextDurationMs
            val item = queue.getOrNull(currentIndex)
            listeners.toList().forEach {
                it.onMediaItemTransition(item, Player.MEDIA_ITEM_TRANSITION_REASON_AUTO)
            }
        }

        fun simulateEnded() {
            isPlaying = false
            playbackState = Player.STATE_ENDED
            notifyIsPlaying()
            notifyPlaybackState()
        }

        private fun notifyIsPlaying() {
            listeners.toList().forEach { it.onIsPlayingChanged(isPlaying) }
        }

        private fun notifyPlaybackState() {
            listeners.toList().forEach { it.onPlaybackStateChanged(playbackState) }
        }
    }

    private fun sampleCatalog(): List<Surah> {
        val surah1 = Surah(
            number = 1,
            name = "الفاتحة",
            englishName = "Al-Fatihah",
            englishNameTranslation = "The Opening",
            numberOfAyahs = 7,
            revelationType = "Meccan",
            ayahs = (1..7).map { i ->
                Ayah(
                    number = i,
                    text = "Arabic 1:$i",
                    numberInSurah = i,
                    juz = 1,
                    translation = "English 1:$i",
                    bengaliTranslation = "Bangla 1:$i"
                )
            }
        )
        val surah2 = Surah(
            number = 2,
            name = "البقرة",
            englishName = "Al-Baqarah",
            englishNameTranslation = "The Cow",
            numberOfAyahs = 3,
            revelationType = "Medinan",
            ayahs = (1..3).map { i ->
                Ayah(
                    number = 7 + i,
                    text = "Arabic 2:$i",
                    numberInSurah = i,
                    juz = 1,
                    translation = "English 2:$i",
                    bengaliTranslation = "Bangla 2:$i"
                )
            }
        )
        return listOf(surah1, surah2)
    }

    @Test
    fun `single player plays surah from first to last ayah without recreating player or reloading queue`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
        val downloader = QuranAudioDownloader(app, scope)
        val defaultReciter = ReciterCatalog.reciters.first()
        val offlineFile = downloader.localAyahFile(defaultReciter.id, 1, 1)
        try {
            // Prepare a dummy offline audio file for Ayah 1:1 to verify offline URI reuse
            offlineFile.parentFile?.mkdirs()
            offlineFile.writeBytes(ByteArray(256) { 1 })

            val manager = QuranPlaybackManager(
                context = app,
                scope = scope,
                downloader = downloader,
                initialReciter = defaultReciter,
                initialRepeatMode = RecitationRepeatMode.OFF,
                initialAutoPlayNextSurah = true,
                initialTranslationKey = "sahih"
            )
            val fake = FakeQueuePlayer()
            manager.updateCatalog(sampleCatalog())
            manager.attachPlayerForTest(fake.player)

            manager.playSurah(1, 1)
            val playerIdentity = manager.lastActivePlayerIdentity
            assertEquals(1, manager.controllerCreationCount)
            assertEquals(1, manager.queueLoadCount)
            assertEquals(1, fake.setMediaItemsCalls)
            assertEquals(7, fake.queue.size)
            assertEquals("file", fake.queue[0].localConfiguration?.uri?.scheme)
            assertEquals("https", fake.queue[1].localConfiguration?.uri?.scheme)
            assertEquals("English 1:1", fake.queue[0].mediaMetadata.subtitle?.toString())
            assertEquals(1, manager.recitationState.value.currentSurahNumber)
            assertEquals(1, manager.recitationState.value.currentAyahInSurah)
            assertTrue(manager.recitationState.value.isPlaying)

            // Step through Ayahs 2..4 via skipNext on the exact same player/queue
            for (expectedAyah in 2..4) {
                manager.skipNext()
                assertEquals(expectedAyah, manager.recitationState.value.currentAyahInSurah)
                assertEquals(expectedAyah - 1, fake.currentIndex)
                assertEquals(1, manager.queueLoadCount)
                assertEquals(1, fake.setMediaItemsCalls)
                assertEquals(1, manager.controllerCreationCount)
                assertEquals(playerIdentity, manager.lastActivePlayerIdentity)
            }

            // Simulate automatic transitions for Ayahs 5..7
            for (expectedAyah in 5..7) {
                fake.simulateTransitionTo(expectedAyah - 1, nextDurationMs = 5_000L)
                assertEquals(expectedAyah, manager.recitationState.value.currentAyahInSurah)
                assertEquals(1, manager.queueLoadCount)
                assertEquals(1, fake.setMediaItemsCalls)
            }

            // Calling playSurah on the already-loaded Surah reuses the queue without reloading
            manager.playSurah(1, 3)
            assertEquals(3, manager.recitationState.value.currentAyahInSurah)
            assertEquals(1, manager.queueLoadCount)
            assertEquals(1, fake.setMediaItemsCalls)

            // Seek inside the current Ayah past 3s -> skipPrevious restarts current Ayah
            manager.seekTo(3_500L)
            assertEquals(3_500L, fake.positionMs)
            manager.skipPrevious()
            assertEquals(3, manager.recitationState.value.currentAyahInSurah)
            assertEquals(0L, manager.recitationState.value.positionMs)

            // skipPrevious near 0s steps to previous Ayah
            manager.skipPrevious()
            assertEquals(2, manager.recitationState.value.currentAyahInSurah)
            assertEquals(1, manager.queueLoadCount)

            // Stepping Ayah while paused preserves pause state
            manager.pause()
            assertFalse(manager.recitationState.value.isPlaying)
            manager.skipNext()
            assertEquals(3, manager.recitationState.value.currentAyahInSurah)
            assertFalse(manager.recitationState.value.isPlaying)
            assertFalse(fake.playWhenReady)
            assertEquals(1, manager.queueLoadCount)

            // Resume via togglePlayPause
            manager.togglePlayPause()
            assertTrue(manager.recitationState.value.isPlaying)
            assertEquals(1, manager.queueLoadCount)

            // Selecting the same reciter does not reload the queue; changing reciter reuses the same player
            manager.selectReciter(defaultReciter.id)
            assertEquals(1, manager.queueLoadCount)
            manager.selectReciter("ar.husary")
            assertEquals(2, manager.queueLoadCount)
            assertEquals(1, manager.controllerCreationCount)
            assertEquals(3, manager.recitationState.value.currentAyahInSurah)

            manager.release()
            assertEquals(0, fake.listeners.size)
        } finally {
            offlineFile.delete()
            scope.cancel()
        }
    }

    @Test
    fun `surah navigation and completion auto-next reuse single player session`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
        val downloader = QuranAudioDownloader(app, scope)
        try {
            val manager = QuranPlaybackManager(
                context = app,
                scope = scope,
                downloader = downloader,
                initialReciter = ReciterCatalog.reciters.first(),
                initialRepeatMode = RecitationRepeatMode.OFF,
                initialAutoPlayNextSurah = true,
                initialTranslationKey = "muhiuddin"
            )
            val fake = FakeQueuePlayer()
            manager.updateCatalog(sampleCatalog())
            manager.attachPlayerForTest(fake.player)

            manager.playSurah(1, 1)
            assertEquals("Bangla 1:1", fake.queue[0].mediaMetadata.subtitle?.toString())
            assertEquals(1, manager.queueLoadCount)

            // Reach last Ayah and end -> auto-advances to Surah 2 Ayah 1 on same player
            fake.simulateTransitionTo(6)
            fake.simulateEnded()
            assertEquals(2, manager.recitationState.value.currentSurahNumber)
            assertEquals(1, manager.recitationState.value.currentAyahInSurah)
            assertEquals(3, fake.queue.size)
            assertEquals(2, manager.queueLoadCount)
            assertEquals(1, manager.controllerCreationCount)

            // Move to Ayah 2 of Surah 2, then skipPreviousSurah -> starts Surah 1 from Ayah 1
            manager.skipNext()
            assertEquals(2, manager.recitationState.value.currentAyahInSurah)
            manager.skipPreviousSurah()
            assertEquals(1, manager.recitationState.value.currentSurahNumber)
            assertEquals(1, manager.recitationState.value.currentAyahInSurah)
            assertEquals(3, manager.queueLoadCount)
            assertEquals(1, manager.controllerCreationCount)

            // skipNextSurah -> starts Surah 2 from Ayah 1
            manager.skipNextSurah()
            assertEquals(2, manager.recitationState.value.currentSurahNumber)
            assertEquals(1, manager.recitationState.value.currentAyahInSurah)
            assertEquals(4, manager.queueLoadCount)
            assertEquals(1, manager.controllerCreationCount)

            // Auto-next OFF -> stops cleanly when Surah ends
            manager.setAutoPlayNextSurah(false)
            manager.skipPreviousSurah()
            fake.simulateTransitionTo(6)
            fake.simulateEnded()
            assertEquals(1, manager.recitationState.value.currentSurahNumber)
            assertFalse(manager.recitationState.value.isPlaying)
            assertEquals(0L, manager.recitationState.value.positionMs)

            manager.release()
        } finally {
            scope.cancel()
        }
    }

    @Test
    fun `reattaching to running background session restores state without resetting queue`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
        val downloader = QuranAudioDownloader(app, scope)
        try {
            val catalog = sampleCatalog()
            val fake = FakeQueuePlayer()
            val manager1 = QuranPlaybackManager(
                context = app,
                scope = scope,
                downloader = downloader,
                initialReciter = ReciterCatalog.reciters.first(),
                initialRepeatMode = RecitationRepeatMode.OFF
            )
            manager1.updateCatalog(catalog)
            manager1.attachPlayerForTest(fake.player)
            manager1.playSurah(1, 4)
            manager1.setRepeatMode(RecitationRepeatMode.REPEAT_SURAH)
            fake.positionMs = 2_200L
            fake.durationMs = 5_000L

            // While actively playing, removing the task must NOT stop QuranAudioService
            assertFalse(QuranAudioService.shouldStopOnTaskRemoved(fake.player))

            // Simulate UI/ViewModel recreation releasing its controller while background player keeps playing
            manager1.release()
            assertEquals(0, fake.listeners.size)
            assertEquals(1, fake.setMediaItemsCalls)

            val manager2 = QuranPlaybackManager(
                context = app,
                scope = scope,
                downloader = downloader,
                initialReciter = ReciterCatalog.reciters.first(),
                initialRepeatMode = RecitationRepeatMode.OFF
            )
            manager2.updateCatalog(catalog)
            manager2.attachPlayerForTest(fake.player)

            assertEquals(0, manager2.queueLoadCount)
            assertEquals(1, fake.setMediaItemsCalls)
            assertEquals(1, manager2.recitationState.value.currentSurahNumber)
            assertEquals(4, manager2.recitationState.value.currentAyahInSurah)
            assertTrue(manager2.recitationState.value.isPlaying)
            assertEquals(2_200L, manager2.recitationState.value.positionMs)
            assertEquals(5_000L, manager2.recitationState.value.durationMs)
            assertEquals(RecitationRepeatMode.REPEAT_SURAH, manager2.recitationState.value.repeatMode)

            // When paused or ended, removing the task stops QuranAudioService cleanly
            manager2.pause()
            assertTrue(QuranAudioService.shouldStopOnTaskRemoved(fake.player))
            assertTrue(QuranAudioService.shouldStopOnTaskRemoved(null))

            manager2.release()
            assertEquals(0, fake.listeners.size)
        } finally {
            scope.cancel()
        }
    }

    @Test
    fun `preferences repository migrates legacy multi-translation settings to a single source`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val rawPrefs = app.getSharedPreferences("ayahzen_prefs", Context.MODE_PRIVATE)
        val repo = PreferencesRepository(app)
        try {
            // Legacy multi-select set without explicit single key
            rawPrefs.edit()
                .clear()
                .putStringSet("selected_translation_keys", setOf("muhiuddin", "clear_quran", "ur_jalandhry"))
                .commit()
            val migratedFromSet = repo.loadSettings()
            assertEquals("muhiuddin", migratedFromSet.selectedTranslationKey)
            assertEquals(setOf("muhiuddin"), migratedFromSet.selectedTranslationKeys)

            // Legacy string label migration
            rawPrefs.edit()
                .clear()
                .putString("translation_lang", "Bengali (Muhiuddin)")
                .commit()
            val migratedFromLabel = repo.loadSettings()
            assertEquals("muhiuddin", migratedFromLabel.selectedTranslationKey)
            assertEquals(setOf("muhiuddin"), migratedFromLabel.selectedTranslationKeys)

            // Saving an explicit single source persists and normalizes both fields
            repo.saveSettings(
                migratedFromLabel.copy(
                    selectedTranslationKey = "ur_jalandhry",
                    selectedTranslationKeys = setOf("sahih", "muhiuddin", "ur_jalandhry")
                )
            )
            val reloaded = repo.loadSettings()
            assertEquals("ur_jalandhry", reloaded.selectedTranslationKey)
            assertEquals(setOf("ur_jalandhry"), reloaded.selectedTranslationKeys)
            assertTrue(reloaded.translationLanguage.contains("Urdu"))
        } finally {
            repo.clearAllData()
        }
    }

    @Test
    fun `prayer tracker resets when saved date is yesterday`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val rawPrefs = app.getSharedPreferences("ayahzen_prefs", Context.MODE_PRIVATE)
        val repo = PreferencesRepository(app)
        try {
            val yesterday = LocalDate.now(TimeZone.getDefault().toZoneId()).minusDays(1).toString()
            rawPrefs.edit()
                .clear()
                .putString("tracker_date", yesterday)
                .putBoolean("tracker_Fajr", true)
                .putBoolean("tracker_Dhuhr", true)
                .commit()

            val loaded = repo.loadPrayerTrackerForToday()
            assertEquals(5, loaded.size)
            assertTrue(loaded.values.all { !it })
        } finally {
            repo.clearAllData()
        }
    }

    @Test
    fun `completing all five prayers increments streak at most once per day`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val repo = PreferencesRepository(app)
        repo.clearAllData()
        val viewModel = AyahZenViewModel(app)
        try {
            val initialStreak = viewModel.uiState.value.streakDays
            val prayers = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")
            prayers.forEach { viewModel.togglePrayerChecked(it) }
            assertEquals(initialStreak + 1, viewModel.uiState.value.streakDays)

            // Unchecking and rechecking the fifth prayer on the same day keeps the streak unchanged
            viewModel.togglePrayerChecked("Isha")
            viewModel.togglePrayerChecked("Isha")
            assertEquals(initialStreak + 1, viewModel.uiState.value.streakDays)
        } finally {
            repo.clearAllData()
        }
    }
}
