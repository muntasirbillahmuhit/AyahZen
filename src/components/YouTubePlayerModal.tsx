/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  ExternalLink,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Tv,
} from 'lucide-react';
import { YouTubeVideo, YouTubeChannelInfo } from '../types';
import { formatPublishedDate } from '../services/youtubeService';

interface YouTubePlayerEvent<T = number> {
  target: YouTubePlayerInstance;
  data: T;
}

interface YouTubePlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted?: () => boolean;
  destroy: () => void;
}

interface YouTubePlayerOptions {
  videoId: string;
  width: string;
  height: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady?: (event: YouTubePlayerEvent<void>) => void;
    onStateChange?: (event: YouTubePlayerEvent<number>) => void;
    onError?: (event: YouTubePlayerEvent<number>) => void;
  };
}

interface YouTubeIframeAPI {
  Player: new (elementId: string, options: YouTubePlayerOptions) => YouTubePlayerInstance;
}

declare global {
  interface Window {
    YT?: YouTubeIframeAPI;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YouTubePlayerModalProps {
  video: YouTubeVideo | null;
  channel: YouTubeChannelInfo;
  onClose: () => void;
}

export const YouTubePlayerModal: React.FC<YouTubePlayerModalProps> = ({
  video,
  channel,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const channelTitleRef = useRef<string>(channel.title);
  const [isApiReady, setIsApiReady] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFullDesc, setShowFullDesc] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);

  channelTitleRef.current = channel.title;

  useEffect(() => {
    setImgError(false);
  }, [channel.avatarUrl]);

  // 1. Load YouTube IFrame Player API script if not loaded yet
  useEffect(() => {
    let isMounted = true;
    if (window.YT && window.YT.Player) {
      setIsApiReady(true);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsLoading(false);
      setErrorMsg('You are offline. Connect to the internet to stream this lecture.');
      return;
    }

    const markFailed = () => {
      if (!isMounted) return;
      if (window.YT && window.YT.Player) {
        setIsApiReady(true);
        return;
      }
      const failedTag = document.getElementById('youtube-iframe-api');
      if (failedTag && !window.YT?.Player) {
        failedTag.remove();
      }
      setIsLoading(false);
      setErrorMsg('Unable to load YouTube player. Please tap below to watch directly on YouTube.');
    };

    const existingScript = document.getElementById('youtube-iframe-api') as HTMLScriptElement | null;
    let createdScript: HTMLScriptElement | null = null;
    const handleScriptError = () => markFailed();

    if (!existingScript) {
      const tag = document.createElement('script');
      tag.id = 'youtube-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.addEventListener('error', handleScriptError);
      createdScript = tag;
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag?.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }
    } else {
      existingScript.addEventListener('error', handleScriptError);
    }

    const previousReady = window.onYouTubeIframeAPIReady;
    const readyTimeout = window.setTimeout(markFailed, 9000);

    const readyHandler = () => {
      window.clearTimeout(readyTimeout);
      if (previousReady) {
        try {
          previousReady();
        } catch (err) {
          console.debug('Previous YouTube API ready handler failed:', err);
        }
      }
      if (isMounted) {
        setIsApiReady(true);
      }
    };

    window.onYouTubeIframeAPIReady = readyHandler;

    return () => {
      isMounted = false;
      window.clearTimeout(readyTimeout);
      if (window.onYouTubeIframeAPIReady === readyHandler) {
        window.onYouTubeIframeAPIReady = previousReady;
      }
      createdScript?.removeEventListener('error', handleScriptError);
      existingScript?.removeEventListener('error', handleScriptError);
    };
  }, []);

  // 2. Initialize YouTube Player once API is ready and video is available
  useEffect(() => {
    if (!video || !isApiReady) return;

    setIsLoading(true);
    setErrorMsg(null);

    // Destroy existing player if any
    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch (err) {
        console.debug('YouTube player cleanup failed:', err);
      }
      playerRef.current = null;
    }

    const playerElementId = `yt-player-element-${video.id}`;
    let isCancelled = false;

    try {
      const YT = window.YT;
      if (!YT?.Player) {
        setErrorMsg('YouTube player is not ready yet. Please try again.');
        setIsLoading(false);
        return;
      }

      playerRef.current = new YT.Player(playerElementId, {
        videoId: video.id,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: YouTubePlayerEvent<void>) => {
            if (isCancelled) return;
            setIsLoading(false);
            try {
              event.target.playVideo();
              setIsMuted(event.target.isMuted?.() || false);
            } catch (err) {
              console.debug('YouTube autoplay start deferred:', err);
            }
          },
          onStateChange: (event: YouTubePlayerEvent<number>) => {
            if (isCancelled) return;
            // YT.PlayerState: -1: unstarted, 0: ended, 1: playing, 2: paused, 3: buffering, 5: cued
            if (event.data === 1) {
              setIsPlaying(true);
              setIsLoading(false);
            } else if (event.data === 2) {
              setIsPlaying(false);
            } else if (event.data === 3) {
              setIsLoading(true);
            } else if (event.data === 0) {
              setIsPlaying(false);
            }
          },
          onError: (event: YouTubePlayerEvent<number>) => {
            if (isCancelled) return;
            setIsLoading(false);
            // Error codes:
            // 2: Invalid parameter
            // 5: HTML5 player error
            // 100: Video not found / removed
            // 101 / 150: Embedding disabled by owner
            if (event.data === 101 || event.data === 150) {
              setErrorMsg(
                `This video is restricted from playing in embedded mode by YouTube. You can watch it directly on ${channelTitleRef.current}.`
              );
            } else if (event.data === 100) {
              setErrorMsg('This video is private or has been removed.');
            } else {
              setErrorMsg('Unable to play video in embedded mode. Please tap below to watch on YouTube.');
            }
          },
        },
      });
    } catch (err) {
      console.error('[YouTube Player] Initialization failed:', err);
      setErrorMsg('Failed to initialize video player. You can watch directly on YouTube.');
      setIsLoading(false);
    }

    return () => {
      isCancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch (err) {
          console.debug('YouTube player destroy on unmount failed:', err);
        }
        playerRef.current = null;
      }
    };
  }, [video, isApiReady]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Controls Handlers
  const handleTogglePlay = useCallback(() => {
    if (!playerRef.current) return;
    try {
      if (isPlaying) {
        playerRef.current.pauseVideo();
      } else {
        playerRef.current.playVideo();
      }
    } catch (err) {
      console.debug('YouTube toggle play failed:', err);
    }
  }, [isPlaying]);

  const handleToggleMute = useCallback(() => {
    if (!playerRef.current) return;
    try {
      if (isMuted) {
        playerRef.current.unMute();
        setIsMuted(false);
      } else {
        playerRef.current.mute();
        setIsMuted(true);
      }
    } catch (err) {
      console.debug('YouTube toggle mute failed:', err);
    }
  }, [isMuted]);

  const handleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        containerRef.current.requestFullscreen().catch((err) => {
          console.debug('Fullscreen request failed:', err);
        });
      } else {
        document.exitFullscreen().catch((err) => {
          console.debug('Exit fullscreen failed:', err);
        });
      }
    } catch (err) {
      console.debug('Fullscreen toggle failed:', err);
    }
  }, []);

  useEffect(() => {
    const mainEl = containerRef.current?.closest('main') || document.querySelector('main');
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'auto' });
      mainEl.scrollTop = 0;
    }
  }, [video?.id]);

  if (!video) return null;

  const youtubeDirectUrl = `https://www.youtube.com/watch?v=${video.id}`;

  return (
    <div
      ref={containerRef}
      className="w-full max-w-4xl mx-auto px-3 sm:px-6 pt-2 sm:pt-4 pb-12 space-y-4 animate-fadeIn"
    >
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b theme-border">
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Back to lectures"
            title="Back to lectures"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {!imgError && channel.avatarUrl ? (
            <img
              src={channel.avatarUrl}
              alt={channel.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-9 h-9 rounded-xl object-cover shrink-0 border theme-border"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl theme-subtle border theme-border flex items-center justify-center shrink-0">
              <Tv className="w-4 h-4 theme-accent-text" />
            </div>
          )}
          <div className="min-w-0">
            <span className="text-xs sm:text-sm font-bold theme-text-primary truncate block leading-tight">
              {channel.title}
            </span>
            <span className="text-[11px] theme-text-muted leading-none block mt-0.5">
              {channel.handle}
            </span>
          </div>
        </div>

        <a
          href={youtubeDirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl theme-surface-interactive border theme-border theme-text-primary transition-colors whitespace-nowrap shrink-0"
          title="Watch directly on YouTube"
        >
          <ExternalLink className="w-3.5 h-3.5 theme-accent-text" />
          <span className="hidden xs:inline">Open YouTube</span>
        </a>
      </div>

      {/* Player Card */}
      <div className="theme-surface rounded-2xl border theme-border shadow-xs overflow-hidden">

        {/* Video Player Container (16:9 Aspect Ratio) */}
        <div className="shrink-0 relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden">
          <div
            id={`yt-player-element-${video.id}`}
            className="w-full h-full object-cover"
          />

          {isLoading && !errorMsg && (
            <div
              className="absolute inset-0 skeleton-shimmer-dark flex flex-col items-center justify-center z-10 pointer-events-none px-6"
              aria-busy="true"
              aria-label="Loading lecture stream"
            >
              <div className="w-12 h-12 rounded-full bg-white/10 border border-amber-200/30 backdrop-blur-xs flex items-center justify-center mb-2.5">
                <Loader2 className="w-6 h-6 text-amber-300 animate-spin" />
              </div>
              <span className="text-xs font-semibold text-white/90">
                Loading lecture stream...
              </span>
              <div className="w-40 h-1.5 rounded-full bg-white/15 mt-3 overflow-hidden">
                <div className="w-full h-full skeleton-shimmer-dark" />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/90 z-20">
              <AlertCircle className="w-10 h-10 text-amber-400 mb-3" />
              <p className="text-sm text-white/90 max-w-md font-medium mb-4">
                {errorMsg}
              </p>
              <a
                href={youtubeDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl theme-accent-bg text-sm font-semibold shadow-md transition-all cursor-pointer"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Watch on {channel.title}</span>
              </a>
            </div>
          )}
        </div>

        {/* Playback Controls Toolbar */}
        <div className="shrink-0 px-4 py-2.5 flex items-center justify-between gap-3 theme-subtle border-b theme-border text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={isLoading || Boolean(errorMsg)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl theme-surface border theme-border font-semibold cursor-pointer hover:border-[var(--accent-strong)] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 theme-accent-text fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 theme-accent-text fill-current" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              disabled={isLoading || Boolean(errorMsg)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl theme-surface border theme-border cursor-pointer hover:border-[var(--accent-strong)] transition-colors disabled:opacity-50"
              title={isMuted ? 'Unmute' : 'Mute'}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-amber-500" />
              ) : (
                <Volume2 className="w-4 h-4 theme-text-primary" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs theme-text-muted font-medium">
              {formatPublishedDate(video.publishedAt)}
            </span>

            <button
              type="button"
              onClick={handleFullscreen}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl theme-surface border theme-border cursor-pointer hover:border-[var(--accent-strong)] transition-colors whitespace-nowrap shrink-0"
              title="Toggle Fullscreen"
              aria-label="Toggle Fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-xs font-semibold">Fullscreen</span>
            </button>
          </div>
        </div>

        {/* Video Information & Description */}
        <div className="p-4 sm:p-6 space-y-3">
          <h2
            id="video-player-title"
            className="text-base sm:text-lg font-bold font-bengali theme-text-primary leading-snug text-balance"
          >
            {video.title}
          </h2>

          <div className="flex flex-wrap items-center gap-2 pb-3 border-b theme-border text-xs theme-text-muted font-medium">
            <span className="theme-accent-text font-semibold">
              {video.channelTitle || channel.title}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatPublishedDate(video.publishedAt)}</span>
          </div>

          {video.description && (
            <div className="pt-1">
              <p
                className={`text-xs sm:text-sm theme-text-secondary leading-relaxed font-bengali whitespace-pre-line ${
                  !showFullDesc ? 'line-clamp-3' : ''
                }`}
              >
                {video.description}
              </p>
              {video.description.length > 150 && (
                <button
                  type="button"
                  onClick={() => setShowFullDesc((prev) => !prev)}
                  className="mt-2 min-h-[40px] inline-flex items-center gap-1 text-xs font-semibold theme-accent-text cursor-pointer hover:underline"
                >
                  {showFullDesc ? (
                    <>
                      <span>Show less</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Read full description</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
