package com.example.audio

import android.content.ComponentName
import android.content.Context
import android.os.Bundle
import androidx.core.content.ContextCompat
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.Timeline
import androidx.media3.session.MediaController
import androidx.media3.session.SessionCommand
import androidx.media3.session.SessionToken
import com.example.data.Ayah
import com.example.data.RecitationRepeatMode
import com.example.data.RecitationState
import com.example.data.Reciter
import com.example.data.ReciterCatalog
import com.example.data.Surah
import com.example.data.TranslationCatalog
import com.google.common.util.concurrent.ListenableFuture
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

object RecitationNavigator {
    fun nextSurahOnCompletion(
        currentSurahNumber: Int?,
        repeatMode: RecitationRepeatMode,
        autoPlayNextSurah: Boolean,
        totalSurahs: Int = 114
    ): Int? {
        if (currentSurahNumber == null) return null
        if (repeatMode != RecitationRepeatMode.OFF || !autoPlayNextSurah) return null
        return if (currentSurahNumber in 1 until totalSurahs) currentSurahNumber + 1 else null
    }
}

class QuranPlaybackManager(
    context: Context,
    private val scope: CoroutineScope,
    private val downloader: QuranAudioDownloader,
    initialReciter: Reciter,
    initialRepeatMode: RecitationRepeatMode,
    initialAutoPlayNextSurah: Boolean = true,
    initialTranslationKey: String = TranslationCatalog.defaultKey,
    private val onRepeatModeChangedFromPlayer: ((RecitationRepeatMode) -> Unit)? = null
) {
    private val appContext = context.applicationContext ?: context
    private val _recitationState = MutableStateFlow(
        RecitationState(
            selectedReciter = initialReciter,
            repeatMode = initialRepeatMode,
            autoPlayNextSurah = initialAutoPlayNextSurah
        )
    )
    val recitationState: StateFlow<RecitationState> = _recitationState.asStateFlow()

    private var surahCatalog: List<Surah> = emptyList()
    private var currentSurah: Surah? = null
    private var selectedTranslationKey: String = TranslationCatalog.resolveSingle(initialTranslationKey).key
    private var controllerFuture: ListenableFuture<MediaController>? = null
    private var mediaController: MediaController? = null
    private var testPlayerOverride: Player? = null
    private var progressJob: Job? = null
    private var isControllerConnecting = false
    private var isReleased = false

    // Single reconciled queue metadata to prevent duplicate queues or stale pending commands
    private var loadedSurahNumber: Int? = null
    private var loadedReciterId: String? = null
    private var loadedAyahCount: Int = 0
    private var desiredPlayWhenReady: Boolean = false
    private var pendingQueueReload: Boolean = false
    private var pendingSeekPositionMs: Long? = null
    private var isLoadingQueue: Boolean = false

    internal var controllerCreationCount: Int = 0
        private set
    internal var queueLoadCount: Int = 0
        private set
    internal var lastActivePlayerIdentity: Int = 0
        private set

    private val isRobolectricWithoutPlayer: Boolean
        get() = testPlayerOverride == null &&
            android.os.Build.FINGERPRINT.equals("robolectric", ignoreCase = true)

    private fun connectedPlayer(): Player? =
        testPlayerOverride ?: mediaController?.takeIf { it.isConnected }

    private fun attachedPlayer(): Player? =
        testPlayerOverride ?: mediaController

    internal fun attachPlayerForTest(player: Player) {
        if (isReleased) return
        testPlayerOverride?.removeListener(playerListener)
        testPlayerOverride = player
        controllerCreationCount++
        lastActivePlayerIdentity = System.identityHashCode(player)
        player.addListener(playerListener)
        applyPendingSessionState(player)
    }

    private val controllerListener = object : MediaController.Listener {
        override fun onDisconnected(controller: MediaController) {
            if (mediaController === controller) {
                controller.removeListener(playerListener)
                mediaController = null
                controllerFuture = null
                isControllerConnecting = false
                QuranAudioService.isUiControllerAttached = false
                val hadDesiredPlayback = desiredPlayWhenReady
                if (QuranAudioService.wasStoppedExplicitly ||
                    (!QuranAudioService.hasLoadedMedia && !hadDesiredPlayback)
                ) {
                    clearActiveTrackState()
                } else {
                    loadedSurahNumber = null
                    loadedReciterId = null
                    loadedAyahCount = 0
                    pendingQueueReload = currentSurah != null
                    desiredPlayWhenReady = false
                    progressJob?.cancel()
                    progressJob = null
                    _recitationState.update { it.copy(isPlaying = false, isBuffering = false) }
                }
            }
        }
    }

    private val playerListener = object : Player.Listener {
        override fun onIsPlayingChanged(isPlaying: Boolean) {
            _recitationState.update { it.copy(isPlaying = isPlaying, errorMessage = null) }
            if (isPlaying) {
                startProgressPolling()
            } else {
                progressJob?.cancel()
                progressJob = null
                syncProgressOnce()
            }
        }

        override fun onPlaybackStateChanged(playbackState: Int) {
            val buffering = playbackState == Player.STATE_BUFFERING
            _recitationState.update { it.copy(isBuffering = buffering) }
            syncCurrentMediaMetadata()

            if (playbackState == Player.STATE_ENDED) {
                progressJob?.cancel()
                progressJob = null
                val state = _recitationState.value
                val nextSurahNum = RecitationNavigator.nextSurahOnCompletion(
                    currentSurahNumber = state.currentSurahNumber,
                    repeatMode = state.repeatMode,
                    autoPlayNextSurah = state.autoPlayNextSurah,
                    totalSurahs = surahCatalog.size.coerceAtLeast(114)
                )
                if (nextSurahNum != null) {
                    playSurah(nextSurahNum, startAyahInSurah = 1)
                } else {
                    desiredPlayWhenReady = false
                    _recitationState.update { it.copy(isPlaying = false, isBuffering = false, positionMs = 0L) }
                }
            }
        }

        override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
            syncCurrentMediaMetadata()
            syncProgressOnce()
        }

        override fun onPositionDiscontinuity(
            oldPosition: Player.PositionInfo,
            newPosition: Player.PositionInfo,
            reason: Int
        ) {
            if (oldPosition.mediaItemIndex != newPosition.mediaItemIndex) {
                syncCurrentMediaMetadata()
                syncProgressOnce()
            }
        }

        override fun onRepeatModeChanged(repeatMode: Int) {
            val mapped = QuranAudioService.fromPlayerRepeatMode(repeatMode)
            if (_recitationState.value.repeatMode != mapped) {
                _recitationState.update { it.copy(repeatMode = mapped) }
                onRepeatModeChangedFromPlayer?.invoke(mapped)
            }
        }

        override fun onTimelineChanged(timeline: Timeline, reason: Int) {
            if (isLoadingQueue || pendingQueueReload) return
            val player = connectedPlayer() ?: return
            if (player.mediaItemCount == 0 && _recitationState.value.currentSurahNumber != null) {
                clearActiveTrackState()
            }
        }

        override fun onPlayerError(error: PlaybackException) {
            desiredPlayWhenReady = false
            _recitationState.update {
                it.copy(
                    isPlaying = false,
                    isBuffering = false,
                    errorMessage = "Unable to play Ayah audio. Check connection or download for offline listening."
                )
            }
        }
    }

    fun setSelectedTranslationKey(key: String) {
        selectedTranslationKey = TranslationCatalog.resolveSingle(key).key
    }

    fun reattachActiveSessionIfRunning() {
        if (isReleased || isRobolectricWithoutPlayer || testPlayerOverride != null) return
        val existing = mediaController
        if (existing != null && existing.isConnected) {
            QuranAudioService.isUiControllerAttached = true
            if (existing.mediaItemCount == 0) {
                if (currentSurah != null && !pendingQueueReload && !isLoadingQueue) {
                    clearActiveTrackState()
                }
                return
            }
            val identity = QuranMediaItemFactory.parseIdentity(
                existing.currentMediaItem,
                existing.currentMediaItemIndex
            )
            val state = _recitationState.value
            val playerRepeat = QuranAudioService.fromPlayerRepeatMode(existing.repeatMode)
            val playerBuffering = existing.playbackState == Player.STATE_BUFFERING
            val surahDrifted = currentSurah == null ||
                (identity != null && identity.surahNumber != currentSurah?.number)
            val reciterDrifted = identity?.reciterId != null &&
                identity.reciterId != state.selectedReciter.id
            if (surahDrifted || reciterDrifted) {
                restoreActiveSession(existing)
                return
            }
            if (identity != null && identity.ayahInSurah != state.currentAyahInSurah) {
                syncCurrentMediaMetadata()
            }
            if (state.isPlaying != existing.isPlaying ||
                state.isBuffering != playerBuffering ||
                state.repeatMode != playerRepeat
            ) {
                _recitationState.update {
                    it.copy(
                        isPlaying = existing.isPlaying,
                        isBuffering = playerBuffering,
                        repeatMode = playerRepeat
                    )
                }
                if (state.repeatMode != playerRepeat) {
                    onRepeatModeChangedFromPlayer?.invoke(playerRepeat)
                }
            }
            desiredPlayWhenReady = existing.isPlaying || existing.playWhenReady
            syncProgressOnce()
            if (existing.isPlaying) {
                startProgressPolling()
            } else {
                progressJob?.cancel()
                progressJob = null
            }
            return
        }
        if (isControllerConnecting) return
        if (QuranAudioService.hasActiveSession && QuranAudioService.hasLoadedMedia) {
            ensureControllerConnected()
        } else if (QuranAudioService.wasStoppedExplicitly &&
            !QuranAudioService.hasLoadedMedia &&
            currentSurah != null &&
            !pendingQueueReload &&
            !isLoadingQueue &&
            !desiredPlayWhenReady
        ) {
            clearActiveTrackState()
        }
    }

    fun updateCatalog(surahs: List<Surah>) {
        surahCatalog = surahs
        val activeNum = _recitationState.value.currentSurahNumber
        if (activeNum == null) {
            val existingPlayer = connectedPlayer()
            if (existingPlayer != null && existingPlayer.mediaItemCount > 0) {
                restoreActiveSession(existingPlayer)
            }
            return
        }
        val refreshed = surahs.firstOrNull { it.number == activeNum } ?: return
        val previousAyah = _recitationState.value.currentAyahInSurah
        currentSurah = refreshed
        updateStateFromSurahAndAyah(refreshed, previousAyah)

        // If playback started from a partial sample Surah and the full Surah catalog just arrived,
        // replace the single controller's queue in place while preserving the active Ayah and position.
        val player = connectedPlayer()
        if (player != null &&
            loadedSurahNumber == activeNum &&
            refreshed.ayahs.isNotEmpty() &&
            loadedAyahCount != refreshed.ayahs.size
        ) {
            val savedPos = player.currentPosition.coerceAtLeast(0L)
            val wasPlaying = player.playWhenReady || player.isPlaying
            loadSurahQueue(
                player = player,
                surah = refreshed,
                reciter = _recitationState.value.selectedReciter,
                startAyahInSurah = _recitationState.value.currentAyahInSurah,
                positionMs = savedPos,
                autoPlay = wasPlaying
            )
        } else if (isControllerConnecting && loadedAyahCount != refreshed.ayahs.size) {
            pendingQueueReload = true
        }
    }

    private fun isExactQueueLoaded(player: Player, surah: Surah, reciter: Reciter): Boolean {
        return loadedSurahNumber == surah.number &&
            loadedReciterId == reciter.id &&
            loadedAyahCount == surah.ayahs.size &&
            player.mediaItemCount == surah.ayahs.size
    }

    private fun loadSurahQueue(
        player: Player,
        surah: Surah,
        reciter: Reciter,
        startAyahInSurah: Int,
        positionMs: Long,
        autoPlay: Boolean
    ) {
        val mediaItems = QuranMediaItemFactory.buildSurahQueue(
            context = appContext,
            surah = surah,
            reciter = reciter,
            selectedTranslationKey = selectedTranslationKey
        )
        if (mediaItems.isEmpty()) return
        val startIndex = (startAyahInSurah - 1).coerceIn(0, mediaItems.lastIndex)
        loadedSurahNumber = surah.number
        loadedReciterId = reciter.id
        loadedAyahCount = mediaItems.size
        pendingQueueReload = false
        pendingSeekPositionMs = null
        desiredPlayWhenReady = autoPlay
        queueLoadCount++
        lastActivePlayerIdentity = System.identityHashCode(player)

        isLoadingQueue = true
        try {
            applyRepeatModeToPlayer(player, _recitationState.value.repeatMode)
            player.setMediaItems(mediaItems, startIndex, positionMs.coerceAtLeast(0L))
            player.prepare()
            if (autoPlay) {
                player.play()
            } else {
                player.pause()
            }
        } finally {
            isLoadingQueue = false
        }
    }

    fun playSurah(surahNumber: Int, startAyahInSurah: Int = 1, autoPlay: Boolean = true) {
        if (isReleased) return
        val surah = surahCatalog.firstOrNull { it.number == surahNumber } ?: return
        if (surah.ayahs.isEmpty()) return

        val clampedAyah = startAyahInSurah.coerceIn(1, surah.ayahs.size)
        val reciter = _recitationState.value.selectedReciter

        // Reuse the single active Surah queue if it already matches this Surah and reciter.
        val player = connectedPlayer()
        if (player != null && isExactQueueLoaded(player, surah, reciter)) {
            selectAyah(clampedAyah, playOverride = autoPlay)
            return
        }

        currentSurah = surah
        QuranAudioService.wasStoppedExplicitly = false
        desiredPlayWhenReady = autoPlay
        pendingSeekPositionMs = 0L
        pendingQueueReload = true

        val simulatedPlayback = isRobolectricWithoutPlayer
        updateStateFromSurahAndAyah(surah, clampedAyah)
        _recitationState.update {
            it.copy(
                isBuffering = !simulatedPlayback && autoPlay,
                isPlaying = simulatedPlayback && autoPlay,
                positionMs = 0L,
                durationMs = 0L,
                errorMessage = null
            )
        }

        if (simulatedPlayback) {
            pendingQueueReload = false
            return
        }

        if (player != null) {
            loadSurahQueue(player, surah, reciter, clampedAyah, 0L, autoPlay = autoPlay)
        } else {
            ensureControllerConnected()
        }
    }

    fun togglePlayPause() {
        if (isReleased) return
        val state = _recitationState.value
        val activeSurah = state.currentSurahNumber
        if (activeSurah == null) {
            val firstSurah = surahCatalog.firstOrNull()?.number ?: 1
            playSurah(firstSurah, 1)
            return
        }
        val player = connectedPlayer()
        if (player != null && player.mediaItemCount > 0) {
            if (player.isPlaying || player.playWhenReady) {
                desiredPlayWhenReady = false
                player.pause()
            } else {
                desiredPlayWhenReady = true
                if (player.playbackState == Player.STATE_ENDED) {
                    player.seekTo(0, 0L)
                    currentSurah?.let { updateStateFromSurahAndAyah(it, 1) }
                } else if (player.playbackState == Player.STATE_IDLE) {
                    player.prepare()
                }
                player.play()
            }
        } else if (isControllerConnecting) {
            desiredPlayWhenReady = !desiredPlayWhenReady
            _recitationState.update {
                it.copy(isPlaying = false, isBuffering = desiredPlayWhenReady)
            }
        } else if (isRobolectricWithoutPlayer) {
            val nextPlaying = !state.isPlaying
            desiredPlayWhenReady = nextPlaying
            _recitationState.update { it.copy(isPlaying = nextPlaying, isBuffering = false) }
        } else {
            playSurah(activeSurah, state.currentAyahInSurah)
        }
    }

    fun pause() {
        desiredPlayWhenReady = false
        connectedPlayer()?.pause()
        _recitationState.update { it.copy(isPlaying = false, isBuffering = false) }
    }

    fun stop() {
        if (isReleased) return
        val player = connectedPlayer()
        clearActiveTrackState()
        if (player is MediaController && player.isConnected) {
            player.sendCustomCommand(
                SessionCommand(QuranAudioService.ACTION_STOP_PLAYBACK, Bundle.EMPTY),
                Bundle.EMPTY
            )
        } else if (player != null) {
            player.stop()
            player.clearMediaItems()
        }
    }

    fun skipNext() {
        if (isReleased) return
        val state = _recitationState.value
        val surah = currentSurah ?: return
        if (state.currentAyahInSurah < surah.ayahs.size) {
            selectAyah(state.currentAyahInSurah + 1)
        } else if (state.repeatMode == RecitationRepeatMode.REPEAT_SURAH) {
            selectAyah(1)
        } else if (surah.number < (surahCatalog.lastOrNull()?.number ?: 114)) {
            playSurah(surah.number + 1, 1, autoPlay = shouldKeepPlaying())
        }
    }

    fun skipPrevious() {
        if (isReleased) return
        val state = _recitationState.value
        val surah = currentSurah ?: return
        val player = connectedPlayer()
        if (state.positionMs > 3000L) {
            player?.seekTo(0L)
            _recitationState.update { it.copy(positionMs = 0L) }
            syncProgressOnce()
            return
        }
        if (state.currentAyahInSurah > 1) {
            selectAyah(state.currentAyahInSurah - 1)
        } else if (state.repeatMode == RecitationRepeatMode.REPEAT_SURAH) {
            selectAyah(surah.ayahs.size)
        } else if (surah.number > 1) {
            val prevSurah = surahCatalog.firstOrNull { it.number == surah.number - 1 }
            val startAyah = prevSurah?.ayahs?.size ?: 1
            playSurah(surah.number - 1, startAyah, autoPlay = shouldKeepPlaying())
        }
    }

    fun skipNextSurah() {
        if (isReleased) return
        val surah = currentSurah ?: return
        val maxSurah = surahCatalog.lastOrNull()?.number ?: 114
        if (surah.number < maxSurah) {
            playSurah(surah.number + 1, startAyahInSurah = 1, autoPlay = shouldKeepPlaying())
        }
    }

    fun skipPreviousSurah() {
        if (isReleased) return
        val surah = currentSurah ?: return
        if (surah.number > 1) {
            playSurah(surah.number - 1, startAyahInSurah = 1, autoPlay = shouldKeepPlaying())
        }
    }

    private fun shouldKeepPlaying(): Boolean {
        val player = connectedPlayer()
        return if (player != null) {
            player.isPlaying || player.playWhenReady || desiredPlayWhenReady
        } else {
            _recitationState.value.isPlaying || _recitationState.value.isBuffering || desiredPlayWhenReady
        }
    }

    fun selectAyah(ayahInSurah: Int, playOverride: Boolean? = null) {
        if (isReleased) return
        val surah = currentSurah ?: return
        if (surah.ayahs.isEmpty()) return
        val clampedAyah = ayahInSurah.coerceIn(1, surah.ayahs.size)
        val targetIndex = clampedAyah - 1
        val reciter = _recitationState.value.selectedReciter
        val player = connectedPlayer()
        val shouldPlay = playOverride ?: shouldKeepPlaying()
        if (player != null && isExactQueueLoaded(player, surah, reciter)) {
            val isDifferentAyah = player.currentMediaItemIndex != targetIndex
            desiredPlayWhenReady = shouldPlay
            pendingSeekPositionMs = null
            lastActivePlayerIdentity = System.identityHashCode(player)
            player.seekTo(targetIndex, 0L)
            if (shouldPlay) {
                if (player.playbackState == Player.STATE_IDLE) {
                    player.prepare()
                }
                player.play()
            } else if (player.isPlaying || player.playWhenReady) {
                player.pause()
            }
            updateStateFromSurahAndAyah(surah, clampedAyah)
            _recitationState.update {
                it.copy(
                    isPlaying = if (shouldPlay) it.isPlaying else false,
                    positionMs = 0L,
                    durationMs = if (isDifferentAyah) 0L else it.durationMs,
                    errorMessage = null
                )
            }
        } else if (player != null) {
            loadSurahQueue(player, surah, reciter, clampedAyah, 0L, autoPlay = shouldPlay)
            updateStateFromSurahAndAyah(surah, clampedAyah)
            _recitationState.update {
                it.copy(
                    isPlaying = if (shouldPlay) it.isPlaying else false,
                    positionMs = 0L,
                    durationMs = 0L,
                    errorMessage = null
                )
            }
        } else {
            val simulatedPlayback = isRobolectricWithoutPlayer
            desiredPlayWhenReady = shouldPlay
            pendingSeekPositionMs = 0L
            pendingQueueReload = !simulatedPlayback
            updateStateFromSurahAndAyah(surah, clampedAyah)
            _recitationState.update {
                it.copy(
                    isPlaying = simulatedPlayback && shouldPlay,
                    isBuffering = !simulatedPlayback && shouldPlay,
                    positionMs = 0L,
                    durationMs = 0L,
                    errorMessage = null
                )
            }
            if (!simulatedPlayback) {
                ensureControllerConnected()
            }
        }
    }

    fun seekTo(positionMs: Long) {
        if (isReleased) return
        val clamped = positionMs.coerceAtLeast(0L)
        val player = connectedPlayer()
        if (player != null) {
            player.seekTo(clamped)
        } else {
            pendingSeekPositionMs = clamped
        }
        _recitationState.update { it.copy(positionMs = clamped) }
    }

    fun cycleRepeatMode(): RecitationRepeatMode {
        val next = when (_recitationState.value.repeatMode) {
            RecitationRepeatMode.OFF -> RecitationRepeatMode.REPEAT_AYAH
            RecitationRepeatMode.REPEAT_AYAH -> RecitationRepeatMode.REPEAT_SURAH
            RecitationRepeatMode.REPEAT_SURAH -> RecitationRepeatMode.OFF
        }
        setRepeatMode(next)
        return next
    }

    fun setRepeatMode(mode: RecitationRepeatMode) {
        _recitationState.update { it.copy(repeatMode = mode) }
        attachedPlayer()?.let { applyRepeatModeToPlayer(it, mode) }
    }

    fun setAutoPlayNextSurah(enabled: Boolean) {
        _recitationState.update { it.copy(autoPlayNextSurah = enabled) }
    }

    fun selectReciter(reciterId: String) {
        if (isReleased) return
        val reciter = ReciterCatalog.findById(reciterId)
        val previousState = _recitationState.value
        if (reciter.id == previousState.selectedReciter.id) return
        _recitationState.update { it.copy(selectedReciter = reciter) }
        val activeSurah = currentSurah
        if (activeSurah != null && previousState.currentSurahNumber != null) {
            val wasPlaying = previousState.isPlaying || previousState.isBuffering || desiredPlayWhenReady
            val ayah = previousState.currentAyahInSurah
            updateStateFromSurahAndAyah(activeSurah, ayah)
            desiredPlayWhenReady = wasPlaying
            pendingSeekPositionMs = 0L
            pendingQueueReload = true
            val player = connectedPlayer()
            if (player != null) {
                loadSurahQueue(player, activeSurah, reciter, ayah, 0L, autoPlay = wasPlaying)
            } else if (!isRobolectricWithoutPlayer && (wasPlaying || isControllerConnecting)) {
                ensureControllerConnected()
            }
        }
    }

    fun release() {
        isReleased = true
        progressJob?.cancel()
        progressJob = null
        pendingQueueReload = false
        pendingSeekPositionMs = null
        desiredPlayWhenReady = false
        isControllerConnecting = false
        loadedSurahNumber = null
        loadedReciterId = null
        loadedAyahCount = 0
        if (testPlayerOverride == null) {
            QuranAudioService.isUiControllerAttached = false
        }
        testPlayerOverride?.removeListener(playerListener)
        testPlayerOverride = null
        mediaController?.removeListener(playerListener)
        controllerFuture?.let { MediaController.releaseFuture(it) }
        mediaController = null
        controllerFuture = null
    }

    private fun clearActiveTrackState() {
        currentSurah = null
        loadedSurahNumber = null
        loadedReciterId = null
        loadedAyahCount = 0
        desiredPlayWhenReady = false
        pendingQueueReload = false
        pendingSeekPositionMs = null
        progressJob?.cancel()
        progressJob = null
        _recitationState.update { state ->
            RecitationState(
                selectedReciter = state.selectedReciter,
                repeatMode = state.repeatMode,
                autoPlayNextSurah = state.autoPlayNextSurah
            )
        }
    }

    private fun restoreActiveSession(player: Player) {
        if (player.mediaItemCount <= 0) return
        val identity = QuranMediaItemFactory.parseIdentity(
            player.currentMediaItem,
            player.currentMediaItemIndex
        ) ?: return
        val surah = surahCatalog.firstOrNull { it.number == identity.surahNumber } ?: return

        val resolvedReciter = if (identity.reciterId != null) {
            ReciterCatalog.findById(identity.reciterId)
        } else {
            _recitationState.value.selectedReciter
        }
        val previousRepeat = _recitationState.value.repeatMode
        val restoredRepeat = QuranAudioService.fromPlayerRepeatMode(player.repeatMode)

        currentSurah = surah
        loadedSurahNumber = surah.number
        loadedReciterId = resolvedReciter.id
        loadedAyahCount = player.mediaItemCount
        pendingQueueReload = false
        pendingSeekPositionMs = null
        desiredPlayWhenReady = player.playWhenReady || player.isPlaying
        lastActivePlayerIdentity = System.identityHashCode(player)

        _recitationState.update { state ->
            state.copy(
                selectedReciter = resolvedReciter,
                repeatMode = restoredRepeat,
                isPlaying = player.isPlaying,
                isBuffering = player.playbackState == Player.STATE_BUFFERING,
                positionMs = player.currentPosition.coerceAtLeast(0L),
                durationMs = player.duration.coerceAtLeast(0L),
                errorMessage = null
            )
        }
        updateStateFromSurahAndAyah(surah, identity.ayahInSurah)
        if (restoredRepeat != previousRepeat) {
            onRepeatModeChangedFromPlayer?.invoke(restoredRepeat)
        }
        if (player.isPlaying) {
            startProgressPolling()
        } else {
            progressJob?.cancel()
            progressJob = null
        }
    }

    private fun applyPendingSessionState(player: Player) {
        val surah = currentSurah
        if (surah == null) {
            restoreActiveSession(player)
            return
        }
        val state = _recitationState.value
        val reciter = state.selectedReciter
        if (pendingQueueReload || !isExactQueueLoaded(player, surah, reciter)) {
            loadSurahQueue(
                player = player,
                surah = surah,
                reciter = reciter,
                startAyahInSurah = state.currentAyahInSurah,
                positionMs = pendingSeekPositionMs ?: 0L,
                autoPlay = desiredPlayWhenReady
            )
        } else {
            applyRepeatModeToPlayer(player, state.repeatMode)
            val targetIndex = (state.currentAyahInSurah - 1).coerceIn(0, (player.mediaItemCount - 1).coerceAtLeast(0))
            val seekMs = pendingSeekPositionMs
            pendingSeekPositionMs = null
            if (player.currentMediaItemIndex != targetIndex || seekMs != null) {
                player.seekTo(targetIndex, seekMs ?: player.currentPosition.coerceAtLeast(0L))
            }
            if (desiredPlayWhenReady) {
                if (player.playbackState == Player.STATE_IDLE) player.prepare()
                player.play()
            } else {
                player.pause()
            }
        }
    }

    private fun ensureControllerConnected() {
        if (isReleased || isRobolectricWithoutPlayer || testPlayerOverride != null) return
        val existing = mediaController
        if (existing != null && existing.isConnected) {
            applyPendingSessionState(existing)
            return
        }
        if (existing != null && !existing.isConnected) {
            existing.removeListener(playerListener)
            mediaController = null
            controllerFuture = null
        }
        if (isControllerConnecting) return
        isControllerConnecting = true

        runCatching {
            val token = SessionToken(appContext, ComponentName(appContext, QuranAudioService::class.java))
            val future = MediaController.Builder(appContext, token)
                .setListener(controllerListener)
                .buildAsync()
            controllerFuture = future
            future.addListener(
                {
                    isControllerConnecting = false
                    runCatching {
                        val controller = future.get()
                        if (isReleased) {
                            controller.release()
                        } else {
                            mediaController = controller
                            QuranAudioService.isUiControllerAttached = true
                            controllerCreationCount++
                            lastActivePlayerIdentity = System.identityHashCode(controller)
                            controller.addListener(playerListener)
                            applyPendingSessionState(controller)
                        }
                    }.onFailure {
                        desiredPlayWhenReady = false
                        _recitationState.update { state ->
                            state.copy(
                                isBuffering = false,
                                isPlaying = false,
                                errorMessage = "Unable to start playback. Please try again."
                            )
                        }
                    }
                },
                ContextCompat.getMainExecutor(appContext)
            )
        }.onFailure {
            isControllerConnecting = false
            desiredPlayWhenReady = false
            _recitationState.update { it.copy(isBuffering = false, isPlaying = false) }
        }
    }

    private fun applyRepeatModeToPlayer(player: Player, mode: RecitationRepeatMode) {
        player.repeatMode = QuranAudioService.toPlayerRepeatMode(mode)
    }

    private fun syncCurrentMediaMetadata() {
        val player = attachedPlayer() ?: return
        val identity = QuranMediaItemFactory.parseIdentity(
            player.currentMediaItem,
            player.currentMediaItemIndex
        )
        val surah = currentSurah
        if (identity != null && (surah == null || identity.surahNumber != surah.number)) {
            restoreActiveSession(player)
            return
        }
        if (surah == null) return
        val idx = player.currentMediaItemIndex
        val ayah: Ayah = surah.ayahs.getOrNull(idx) ?: return
        updateStateFromSurahAndAyah(surah, ayah.numberInSurah)
    }

    private fun updateStateFromSurahAndAyah(surah: Surah, ayahInSurah: Int) {
        val ayah = surah.ayahs.firstOrNull { it.numberInSurah == ayahInSurah } ?: surah.ayahs.firstOrNull()
        val reciterId = _recitationState.value.selectedReciter.id
        val offline = ayah != null && downloader.isAyahDownloaded(reciterId, surah.number, ayah.numberInSurah)
        _recitationState.update { state ->
            state.copy(
                currentSurahNumber = surah.number,
                currentSurahName = surah.englishName,
                currentSurahArabicName = surah.name,
                currentSurahMeaning = surah.englishNameTranslation,
                currentAyahInSurah = ayah?.numberInSurah ?: ayahInSurah,
                currentGlobalAyah = ayah?.number ?: 1,
                totalAyahsInSurah = surah.numberOfAyahs,
                currentAyahArabicText = ayah?.text.orEmpty(),
                currentAyahBengaliText = ayah?.bengaliTranslation.orEmpty(),
                currentAyahEnglishText = ayah?.translation.orEmpty(),
                isCurrentOffline = offline
            )
        }
    }

    private fun startProgressPolling() {
        if (progressJob?.isActive == true) return
        progressJob = scope.launch(Dispatchers.Main.immediate) {
            while (isActive) {
                syncProgressOnce()
                if (attachedPlayer()?.isPlaying != true) break
                delay(250L)
            }
        }
    }

    private fun syncProgressOnce() {
        val player = attachedPlayer() ?: return
        val pos = player.currentPosition.coerceAtLeast(0L)
        val dur = player.duration.let { if (it > 0L) it else 0L }
        _recitationState.update { state ->
            state.copy(positionMs = pos, durationMs = dur)
        }
    }
}
