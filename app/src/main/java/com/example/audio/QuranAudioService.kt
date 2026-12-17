package com.example.audio

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import androidx.annotation.OptIn
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.DefaultMediaNotificationProvider
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import com.example.MainActivity
import com.example.R

class QuranAudioService : MediaSessionService() {

    private var mediaSession: MediaSession? = null
    private var player: ExoPlayer? = null
    private var sessionStateListener: Player.Listener? = null

    @OptIn(UnstableApi::class)
    override fun onCreate() {
        super.onCreate()
        ensurePlaybackNotificationChannel()

        val audioAttributes = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_SPEECH)
            .build()

        val exoPlayer = ExoPlayer.Builder(this)
            .setAudioAttributes(audioAttributes, true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build()

        val stateListener = object : Player.Listener {
            override fun onEvents(player: Player, events: Player.Events) {
                hasLoadedMedia = player.mediaItemCount > 0
            }
        }
        exoPlayer.addListener(stateListener)
        sessionStateListener = stateListener

        val openAppIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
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
            .build()
        hasActiveSession = true
        hasLoadedMedia = exoPlayer.mediaItemCount > 0

        val notificationProvider = DefaultMediaNotificationProvider.Builder(this)
            .setChannelId(RECITATION_CHANNEL_ID)
            .setChannelName(R.string.notification_channel_recitation_name)
            .build()
        notificationProvider.setSmallIcon(R.mipmap.ic_launcher)
        setMediaNotificationProvider(notificationProvider)
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? {
        return mediaSession
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        if (shouldStopOnTaskRemoved(mediaSession?.player)) {
            stopSelf()
        }
    }

    override fun onDestroy() {
        hasActiveSession = false
        hasLoadedMedia = false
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
        super.onDestroy()
    }

    private fun ensurePlaybackNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(NotificationManager::class.java) ?: return
            if (manager.getNotificationChannel(RECITATION_CHANNEL_ID) == null) {
                val channel = NotificationChannel(
                    RECITATION_CHANNEL_ID,
                    getString(R.string.notification_channel_recitation_name),
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = getString(R.string.notification_channel_recitation_desc)
                    setShowBadge(false)
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    companion object {
        const val RECITATION_CHANNEL_ID = "ayahzen_quran_recitation"

        @Volatile
        var hasActiveSession: Boolean = false
            private set

        @Volatile
        var hasLoadedMedia: Boolean = false
            private set

        internal fun shouldStopOnTaskRemoved(activePlayer: Player?): Boolean {
            return activePlayer == null ||
                !activePlayer.playWhenReady ||
                activePlayer.mediaItemCount == 0 ||
                activePlayer.playbackState == Player.STATE_ENDED
        }
    }
}
