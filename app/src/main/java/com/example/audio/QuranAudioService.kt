package com.example.audio

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.annotation.OptIn
import androidx.core.app.NotificationCompat
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.CommandButton
import androidx.media3.session.DefaultMediaNotificationProvider
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import androidx.media3.session.SessionCommand
import androidx.media3.session.SessionResult
import com.example.MainActivity
import com.example.R
import com.example.data.PreferencesRepository
import com.example.data.QuranRepository
import com.example.data.RecitationRepeatMode
import com.example.data.ReciterCatalog
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import com.google.common.util.concurrent.SettableFuture
import java.util.concurrent.Executors

class QuranAudioService : MediaSessionService() {

    private var mediaSession: MediaSession? = null
    private var player: ExoPlayer? = null
    private var sessionStateListener: Player.Listener? = null

    private val ioExecutor = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())
    private val prefsRepo by lazy { PreferencesRepository(this) }
    private val quranRepo by lazy { QuranRepository(this) }

    @Volatile
    private var isDestroyed = false

    @Volatile
    private var pendingAutoNextSurah: Int? = null

    private val sessionCallback = object : MediaSession.Callback {
        @OptIn(UnstableApi::class)
        override fun onConnect(
            session: MediaSession,
            controller: MediaSession.ControllerInfo
        ): MediaSession.ConnectionResult {
            val sessionCommands = MediaSession.ConnectionResult.DEFAULT_SESSION_COMMANDS
                .buildUpon()
                .add(SessionCommand(ACTION_CYCLE_REPEAT, Bundle.EMPTY))
                .add(SessionCommand(ACTION_STOP_PLAYBACK, Bundle.EMPTY))
                .build()
            return MediaSession.ConnectionResult.AcceptedResultBuilder(session)
                .setAvailableSessionCommands(sessionCommands)
                .setCustomLayout(buildCustomLayout(this@QuranAudioService, session.player.repeatMode))
                .build()
        }

        override fun onCustomCommand(
            session: MediaSession,
            controller: MediaSession.ControllerInfo,
            customCommand: SessionCommand,
            args: Bundle
        ): ListenableFuture<SessionResult> {
            return when (customCommand.customAction) {
                ACTION_CYCLE_REPEAT -> {
                    val nextMode = nextRepeatMode(session.player.repeatMode)
                    session.player.repeatMode = nextMode
                    prefsRepo.saveRecitationRepeatMode(fromPlayerRepeatMode(nextMode))
                    session.setCustomLayout(buildCustomLayout(this@QuranAudioService, nextMode))
                    Futures.immediateFuture(SessionResult(SessionResult.RESULT_SUCCESS))
                }
                ACTION_STOP_PLAYBACK -> {
                    stopAndClearPlayback(session.player)
                    Futures.immediateFuture(SessionResult(SessionResult.RESULT_SUCCESS))
                }
                else -> super.onCustomCommand(session, controller, customCommand, args)
            }
        }

        @OptIn(UnstableApi::class)
        override fun onPlaybackResumption(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo
        ): ListenableFuture<MediaSession.MediaItemsWithStartPosition> {
            val future = SettableFuture.create<MediaSession.MediaItemsWithStartPosition>()
            val submitted = runCatching {
                ioExecutor.execute {
                    if (isDestroyed) {
                        future.setException(IllegalStateException("Playback session closed"))
                        return@execute
                    }
                    runCatching {
                        val bookmark = prefsRepo.loadPlaybackBookmark()
                            ?: throw UnsupportedOperationException("No saved recitation")
                        val surahs = quranRepo.loadAllSurahsSync()
                        val surah = surahs.firstOrNull { it.number == bookmark.surahNumber }
                            ?.takeIf { it.ayahs.isNotEmpty() }
                            ?: throw UnsupportedOperationException("Saved Surah unavailable")
                        val reciter = ReciterCatalog.findById(bookmark.reciterId)
                        val settings = prefsRepo.loadSettings()
                        val items = QuranMediaItemFactory.buildSurahQueue(
                            context = applicationContext,
                            surah = surah,
                            reciter = reciter,
                            selectedTranslationKey = settings.selectedTranslationKey
                        )
                        if (items.isEmpty()) {
                            throw UnsupportedOperationException("Saved Surah queue empty")
                        }
                        val startIndex = (bookmark.ayahInSurah - 1).coerceIn(0, items.lastIndex)
                        val restoredRepeatMode = toPlayerRepeatMode(settings.recitationRepeatMode)
                        mainHandler.post {
                            if (!isDestroyed) {
                                wasStoppedExplicitly = false
                                mediaSession.player.repeatMode = restoredRepeatMode
                                mediaSession.setCustomLayout(
                                    buildCustomLayout(this@QuranAudioService, restoredRepeatMode)
                                )
                            }
                        }
                        MediaSession.MediaItemsWithStartPosition(
                            items,
                            startIndex,
                            bookmark.positionMs.coerceAtLeast(0L)
                        )
                    }.onSuccess { result ->
                        future.set(result)
                    }.onFailure { error ->
                        future.setException(error)
                    }
                }
            }.isSuccess
            if (!submitted) {
                future.setException(IllegalStateException("Playback resumption unavailable"))
            }
            return future
        }
    }

    @OptIn(UnstableApi::class)
    override fun onCreate() {
        super.onCreate()
        isDestroyed = false
        ensurePlaybackNotificationChannel()

        val audioAttributes = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_SPEECH)
            .build()

        val initialRepeatMode = toPlayerRepeatMode(prefsRepo.loadSettings().recitationRepeatMode)
        val exoPlayer = ExoPlayer.Builder(this)
            .setAudioAttributes(audioAttributes, true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .setSeekBackIncrementMs(SEEK_INCREMENT_MS)
            .setSeekForwardIncrementMs(SEEK_INCREMENT_MS)
            .setPauseAtEndOfMediaItems(false)
            .build()
        exoPlayer.repeatMode = initialRepeatMode

        val stateListener = object : Player.Listener {
            override fun onEvents(player: Player, events: Player.Events) {
                val loaded = player.mediaItemCount > 0
                hasLoadedMedia = loaded
                if (loaded) {
                    wasStoppedExplicitly = false
                }
            }

            override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
                pendingAutoNextSurah = null
                persistBookmark(exoPlayer)
            }

            override fun onIsPlayingChanged(isPlaying: Boolean) {
                if (isPlaying) {
                    pendingAutoNextSurah = null
                    wasStoppedExplicitly = false
                }
                persistBookmark(exoPlayer)
            }

            override fun onRepeatModeChanged(repeatMode: Int) {
                mediaSession?.setCustomLayout(buildCustomLayout(this@QuranAudioService, repeatMode))
            }

            override fun onPlaybackStateChanged(playbackState: Int) {
                if (playbackState == Player.STATE_ENDED) {
                    persistBookmark(exoPlayer)
                    maybeAdvanceToNextSurahInBackground(exoPlayer)
                }
            }
        }
        exoPlayer.addListener(stateListener)
        sessionStateListener = stateListener

        val openAppIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(EXTRA_OPEN_PLAYER, true)
        }
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        player = exoPlayer
        mediaSession = MediaSession.Builder(this, exoPlayer)
            .setSessionActivity(pendingIntent)
            .setCallback(sessionCallback)
            .setCustomLayout(buildCustomLayout(this, initialRepeatMode))
            .build()
        hasActiveSession = true
        hasLoadedMedia = exoPlayer.mediaItemCount > 0

        val notificationProvider = DefaultMediaNotificationProvider.Builder(this)
            .setChannelId(RECITATION_CHANNEL_ID)
            .setChannelName(R.string.notification_channel_recitation_name)
            .setNotificationId(RECITATION_NOTIFICATION_ID)
            .build()
        notificationProvider.setSmallIcon(R.drawable.ic_notification_recitation)
        setMediaNotificationProvider(notificationProvider)
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? {
        return mediaSession
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        val activePlayer = mediaSession?.player
        persistBookmark(activePlayer)
        if (shouldStopOnTaskRemoved(activePlayer)) {
            stopAndClearPlayback(activePlayer)
        }
    }

    override fun onDestroy() {
        isDestroyed = true
        pendingAutoNextSurah = null
        persistBookmark(mediaSession?.player)
        hasActiveSession = false
        hasLoadedMedia = false
        isUiControllerAttached = false
        sessionStateListener?.let { listener ->
            player?.removeListener(listener)
        }
        sessionStateListener = null
        mediaSession?.run {
            player.stop()
            player.release()
            release()
        }
        mediaSession = null
        player = null
        mainHandler.removeCallbacksAndMessages(null)
        ioExecutor.shutdownNow()
        super.onDestroy()
    }

    private fun stopAndClearPlayback(activePlayer: Player?) {
        persistBookmark(activePlayer)
        pendingAutoNextSurah = null
        wasStoppedExplicitly = true
        hasLoadedMedia = false
        activePlayer?.stop()
        activePlayer?.clearMediaItems()
        stopSelf()
    }

    private fun persistBookmark(activePlayer: Player?) {
        if (activePlayer == null || activePlayer.mediaItemCount == 0) return
        val identity = QuranMediaItemFactory.parseIdentity(
            activePlayer.currentMediaItem,
            activePlayer.currentMediaItemIndex
        ) ?: return
        val reciterId = identity.reciterId ?: prefsRepo.loadSettings().selectedReciterId
        val positionMs = if (activePlayer.playbackState == Player.STATE_ENDED) {
            0L
        } else {
            activePlayer.currentPosition.coerceAtLeast(0L)
        }
        prefsRepo.savePlaybackBookmark(
            surahNumber = identity.surahNumber,
            ayahInSurah = identity.ayahInSurah,
            reciterId = reciterId,
            positionMs = positionMs
        )
    }

    private fun maybeAdvanceToNextSurahInBackground(activePlayer: ExoPlayer) {
        if (isDestroyed || isUiControllerAttached || activePlayer.repeatMode != Player.REPEAT_MODE_OFF) {
            return
        }
        val identity = QuranMediaItemFactory.parseIdentity(
            activePlayer.currentMediaItem,
            activePlayer.currentMediaItemIndex
        ) ?: return
        val settings = prefsRepo.loadSettings()
        val nextSurahNum = RecitationNavigator.nextSurahOnCompletion(
            currentSurahNumber = identity.surahNumber,
            repeatMode = RecitationRepeatMode.OFF,
            autoPlayNextSurah = settings.autoPlayNextSurah
        ) ?: return
        if (pendingAutoNextSurah == nextSurahNum) return
        pendingAutoNextSurah = nextSurahNum

        val reciterId = identity.reciterId ?: settings.selectedReciterId
        val submitted = runCatching {
            ioExecutor.execute {
                val items = runCatching {
                    val nextSurah = quranRepo.loadAllSurahsSync()
                        .firstOrNull { it.number == nextSurahNum }
                        ?: return@runCatching emptyList()
                    val reciter = ReciterCatalog.findById(reciterId)
                    QuranMediaItemFactory.buildSurahQueue(
                        context = applicationContext,
                        surah = nextSurah,
                        reciter = reciter,
                        selectedTranslationKey = settings.selectedTranslationKey
                    )
                }.getOrDefault(emptyList())

                mainHandler.post {
                    if (pendingAutoNextSurah == nextSurahNum) {
                        pendingAutoNextSurah = null
                    }
                    if (isDestroyed || isUiControllerAttached || items.isEmpty()) return@post
                    val currentPlayer = player ?: return@post
                    if (currentPlayer !== activePlayer ||
                        currentPlayer.playbackState != Player.STATE_ENDED ||
                        currentPlayer.repeatMode != Player.REPEAT_MODE_OFF
                    ) {
                        return@post
                    }
                    wasStoppedExplicitly = false
                    currentPlayer.setMediaItems(items, 0, 0L)
                    currentPlayer.prepare()
                    currentPlayer.play()
                }
            }
        }.isSuccess
        if (!submitted && pendingAutoNextSurah == nextSurahNum) {
            pendingAutoNextSurah = null
        }
    }

    private fun ensurePlaybackNotificationChannel() {
        val manager = getSystemService(NotificationManager::class.java) ?: return
        if (manager.getNotificationChannel(RECITATION_CHANNEL_ID) == null) {
            val channel = NotificationChannel(
                RECITATION_CHANNEL_ID,
                getString(R.string.notification_channel_recitation_name),
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = getString(R.string.notification_channel_recitation_desc)
                setShowBadge(false)
                lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            }
            manager.createNotificationChannel(channel)
        }
    }

    companion object {
        const val RECITATION_CHANNEL_ID = "sabrzen_quran_recitation"
        const val RECITATION_NOTIFICATION_ID = 2001
        const val EXTRA_OPEN_PLAYER = "com.example.audio.EXTRA_OPEN_PLAYER"
        const val ACTION_CYCLE_REPEAT = "com.example.audio.CYCLE_REPEAT"
        const val ACTION_STOP_PLAYBACK = "com.example.audio.STOP_PLAYBACK"
        private const val SEEK_INCREMENT_MS = 5_000L

        @Volatile
        var hasActiveSession: Boolean = false
            private set

        @Volatile
        var hasLoadedMedia: Boolean = false
            private set

        @Volatile
        internal var isUiControllerAttached: Boolean = false

        @Volatile
        internal var wasStoppedExplicitly: Boolean = false

        internal fun shouldStopOnTaskRemoved(activePlayer: Player?): Boolean {
            return activePlayer == null ||
                !activePlayer.playWhenReady ||
                activePlayer.mediaItemCount == 0 ||
                activePlayer.playbackState == Player.STATE_ENDED
        }

        internal fun nextRepeatMode(current: Int): Int {
            return when (current) {
                Player.REPEAT_MODE_OFF -> Player.REPEAT_MODE_ONE
                Player.REPEAT_MODE_ONE -> Player.REPEAT_MODE_ALL
                else -> Player.REPEAT_MODE_OFF
            }
        }

        internal fun toPlayerRepeatMode(mode: RecitationRepeatMode): Int {
            return when (mode) {
                RecitationRepeatMode.OFF -> Player.REPEAT_MODE_OFF
                RecitationRepeatMode.REPEAT_AYAH -> Player.REPEAT_MODE_ONE
                RecitationRepeatMode.REPEAT_SURAH -> Player.REPEAT_MODE_ALL
            }
        }

        internal fun fromPlayerRepeatMode(repeatMode: Int): RecitationRepeatMode {
            return when (repeatMode) {
                Player.REPEAT_MODE_ONE -> RecitationRepeatMode.REPEAT_AYAH
                Player.REPEAT_MODE_ALL -> RecitationRepeatMode.REPEAT_SURAH
                else -> RecitationRepeatMode.OFF
            }
        }

        internal fun buildCustomLayout(context: Context, repeatMode: Int): List<CommandButton> {
            val (repeatIcon, repeatLabelRes) = when (repeatMode) {
                Player.REPEAT_MODE_ONE -> R.drawable.ic_media_repeat_one to R.string.recitation_action_repeat_ayah
                Player.REPEAT_MODE_ALL -> R.drawable.ic_media_repeat_all to R.string.recitation_action_repeat_surah
                else -> R.drawable.ic_media_repeat_off to R.string.recitation_action_repeat_off
            }
            val repeatButton = CommandButton.Builder()
                .setDisplayName(context.getString(repeatLabelRes))
                .setIconResId(repeatIcon)
                .setSessionCommand(SessionCommand(ACTION_CYCLE_REPEAT, Bundle.EMPTY))
                .build()
            val stopButton = CommandButton.Builder()
                .setDisplayName(context.getString(R.string.recitation_action_stop))
                .setIconResId(R.drawable.ic_media_stop)
                .setSessionCommand(SessionCommand(ACTION_STOP_PLAYBACK, Bundle.EMPTY))
                .build()
            return listOf(repeatButton, stopButton)
        }
    }
}
