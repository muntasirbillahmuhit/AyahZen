/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useDeferredValue, useRef, Suspense, lazy } from 'react';
import {
  Search,
  RotateCw,
  Play,
  ExternalLink,
  AlertCircle,
  WifiOff,
  X,
  Share2,
  ArrowLeft,
  Check,
  Tv,
  Users,
} from 'lucide-react';
import { YouTubeVideo, YouTubeChannelInfo, YouTubeScholarId } from '../types';
import {
  SCHOLAR_PRESETS,
  INITIAL_VIDEOS_BY_SCHOLAR,
  fetchChannelInfo,
  fetchChannelVideos,
  formatPublishedDate,
  filterVideos,
} from '../services/youtubeService';
import { safeCopyToClipboard } from '../utils/storage';
import { loadScriptFonts } from '../utils/fontLoader';
import { ErrorBoundary } from './ErrorBoundary';

const LazyYouTubePlayerModal = lazy(() =>
  import('./YouTubePlayerModal').then((m) => ({ default: m.YouTubePlayerModal }))
);

interface YouTubeTabProps {
  onBack?: () => void;
}

type ScholarFilter = 'all' | YouTubeScholarId;

const SCHOLAR_IDS: YouTubeScholarId[] = ['ahmadullah', 'azhari'];

const CATEGORIES = [
  { id: 'all', label: 'All Topics' },
  { id: 'sunnah', label: 'Lost Sunnah' },
  { id: 'mahfil', label: 'Tafsir & Mahfil' },
  { id: 'qa', label: 'Q & A' },
  { id: 'deeds', label: 'Salah & Deeds' },
  { id: 'family', label: 'Family & Life' },
] as const;

function getScholarIdFromVideo(video: YouTubeVideo): YouTubeScholarId {
  const title = (video.channelTitle || '').toLowerCase();
  if (title.includes('azhari') || title.includes('mizanur')) {
    return 'azhari';
  }
  return 'ahmadullah';
}

export const YouTubeTab: React.FC<YouTubeTabProps> = ({ onBack }) => {
  const [selectedScholar, setSelectedScholar] = useState<ScholarFilter>('all');
  const [channelsById, setChannelsById] = useState<Record<YouTubeScholarId, YouTubeChannelInfo>>({
    ahmadullah: SCHOLAR_PRESETS.ahmadullah.channel,
    azhari: SCHOLAR_PRESETS.azhari.channel,
  });
  const [videosByScholar, setVideosByScholar] = useState<
    Record<YouTubeScholarId, YouTubeVideo[]>
  >({
    ahmadullah: INITIAL_VIDEOS_BY_SCHOLAR.ahmadullah,
    azhari: INITIAL_VIDEOS_BY_SCHOLAR.azhari,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [selectedVideo, setSelectedVideo] = useState<YouTubeVideo | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const loadAllScholars = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    }
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const results = await Promise.allSettled([
        fetchChannelInfo('ahmadullah', forceRefresh),
        fetchChannelInfo('azhari', forceRefresh),
        fetchChannelVideos('ahmadullah', forceRefresh),
        fetchChannelVideos('azhari', forceRefresh),
      ] as const);

      if (!isMountedRef.current) return;

      const [
        ahmadullahInfo,
        azhariInfo,
        ahmadullahRes,
        azhariRes,
      ] = results;

      // Update channel information independently.
      setChannelsById((previous) => ({
        ahmadullah:
          ahmadullahInfo.status === 'fulfilled'
            ? ahmadullahInfo.value
            : previous.ahmadullah,

        azhari:
          azhariInfo.status === 'fulfilled'
            ? azhariInfo.value
            : previous.azhari,
      }));

      // Preserve existing videos if a request fails, returns empty, or falls back offline over larger live data.
      setVideosByScholar((previous) => ({
        ahmadullah:
          ahmadullahRes.status === 'fulfilled' &&
          ahmadullahRes.value.videos.length > 0 &&
          (!ahmadullahRes.value.isOffline ||
            ahmadullahRes.value.videos.length >= previous.ahmadullah.length)
            ? ahmadullahRes.value.videos
            : previous.ahmadullah,

        azhari:
          azhariRes.status === 'fulfilled' &&
          azhariRes.value.videos.length > 0 &&
          (!azhariRes.value.isOffline ||
            azhariRes.value.videos.length >= previous.azhari.length)
            ? azhariRes.value.videos
            : previous.azhari,
      }));

      const ahmadullahLiveSucceeded =
        ahmadullahRes.status === 'fulfilled' && !ahmadullahRes.value.isOffline;
      const azhariLiveSucceeded =
        azhariRes.status === 'fulfilled' && !azhariRes.value.isOffline;

      const anyVideoRequestSucceeded =
        ahmadullahLiveSucceeded || azhariLiveSucceeded;

      const anyVideoRequestFailed =
        ahmadullahRes.status === 'rejected' ||
        azhariRes.status === 'rejected';

      setIsOffline(
        anyVideoRequestFailed ||
          (ahmadullahRes.status === 'fulfilled' &&
            Boolean(ahmadullahRes.value.isOffline)) ||
          (azhariRes.status === 'fulfilled' &&
            Boolean(azhariRes.value.isOffline))
      );

      if (!anyVideoRequestSucceeded) {
        setErrorMessage(
          'Unable to refresh lectures. Showing saved lectures where available. Please check your connection and try again.'
        );
      } else {
        setErrorMessage(null);
      }
    } catch (error) {
      console.error('Lecture loading error:', error);
      if (!isMountedRef.current) return;

      setErrorMessage(
        'Unable to load lectures right now. Showing saved lectures where available.'
      );
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadScriptFonts();
    loadAllScholars(false);
  }, [loadAllScholars]);

  const activeVideos = useMemo(() => {
    if (selectedScholar === 'all') {
      const merged = [...videosByScholar.ahmadullah, ...videosByScholar.azhari];
      return merged.sort((a, b) => {
        const ta = new Date(a.publishedAt).getTime() || 0;
        const tb = new Date(b.publishedAt).getTime() || 0;
        return tb - ta;
      });
    }
    return videosByScholar[selectedScholar];
  }, [selectedScholar, videosByScholar]);

  const filteredVideos = useMemo(() => {
    return filterVideos(activeVideos, deferredSearchQuery, selectedCategory);
  }, [activeVideos, deferredSearchQuery, selectedCategory]);

  const showLoadingSkeleton = isLoading && activeVideos.length === 0;

  const showSpotlight =
    !showLoadingSkeleton &&
    selectedCategory === 'all' &&
    searchQuery.trim() === '' &&
    filteredVideos.length > 0;

  const spotlightVideo = showSpotlight ? filteredVideos[0] : null;
  const gridVideos = showSpotlight ? filteredVideos.slice(1) : filteredVideos;

  const handleShareVideo = (video: YouTubeVideo, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `https://www.youtube.com/watch?v=${video.id}`;
    safeCopyToClipboard(url);
    setCopiedId(video.id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setCopiedId((prev) => (prev === video.id ? null : prev));
      }
    }, 2000);
  };

  const handleThumbError = (id: string) => {
    setFailedThumbIds((prev) => ({ ...prev, [id]: true }));
  };

  const activeChannelMeta =
    selectedScholar === 'all' ? null : channelsById[selectedScholar];

  const azhariVideoIds = useMemo(
    () => new Set(videosByScholar.azhari.map((v) => v.id)),
    [videosByScholar.azhari]
  );
  const ahmadullahVideoIds = useMemo(
    () => new Set(videosByScholar.ahmadullah.map((v) => v.id)),
    [videosByScholar.ahmadullah]
  );

  const resolveScholarId = useCallback(
    (video: YouTubeVideo): YouTubeScholarId => {
      if (azhariVideoIds.has(video.id)) {
        return 'azhari';
      }
      if (ahmadullahVideoIds.has(video.id)) {
        return 'ahmadullah';
      }
      return getScholarIdFromVideo(video);
    },
    [azhariVideoIds, ahmadullahVideoIds]
  );

  const selectedVideoChannel = selectedVideo
    ? channelsById[resolveScholarId(selectedVideo)]
    : channelsById.ahmadullah;

  const closeVideoPage = () => {
    setSelectedVideo(null);
    const mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'auto' });
      mainEl.scrollTop = 0;
    }
  };

  if (selectedVideo) {
    return (
      <ErrorBoundary
        resetKey={selectedVideo.id}
        fallback={
          <div className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-safe-top pb-4 sm:pb-6 space-y-4 animate-fadeIn">
            <div className="flex items-center gap-2.5 pb-3 border-b theme-border">
              <button
                type="button"
                onClick={closeVideoPage}
                className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Back to lectures"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-sm font-bold theme-text-primary truncate">{selectedVideo.title}</h2>
            </div>
            <div className="theme-surface border rounded-2xl p-6 text-center space-y-4">
              <p className="text-xs sm:text-sm theme-text-muted leading-relaxed">
                Unable to load the embedded player right now. You can open this lecture directly on YouTube.
              </p>
              <div className="flex items-center justify-center gap-2">
                <a
                  href={`https://www.youtube.com/watch?v=${selectedVideo.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl theme-accent-bg text-xs font-bold cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open YouTube</span>
                </a>
                <button
                  type="button"
                  onClick={closeVideoPage}
                  className="min-h-[44px] px-4 py-2 rounded-xl theme-surface border text-xs font-semibold cursor-pointer"
                >
                  Back to Lectures
                </button>
              </div>
            </div>
          </div>
        }
      >
        <Suspense
          fallback={
            <div className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-safe-top pb-6 flex items-center justify-center min-h-[300px]">
              <div className="w-8 h-8 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
            </div>
          }
        >
          <LazyYouTubePlayerModal
            video={selectedVideo}
            channel={selectedVideoChannel}
            onClose={closeVideoPage}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-safe-top pb-4 sm:pb-6 space-y-5 font-sans">
      {/* 1. Compact Header Bar matching HomeTab aesthetics */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-1.5 rounded-2xl theme-surface border theme-border flex items-center justify-center theme-text-primary hover:theme-surface-hover transition-colors cursor-pointer shrink-0"
              aria-label="Back to Home"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold theme-text-primary tracking-tight leading-none truncate">
              Islamic Lectures
            </h1>
            <p className="text-xs font-medium theme-text-muted mt-1 leading-none truncate">
              Verified scholars · Reminders · Tafsir
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeChannelMeta && (
            <a
              href={activeChannelMeta.customUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3.5 rounded-2xl theme-surface border theme-border text-xs font-semibold theme-text-primary hover:theme-surface-hover inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              title={`Open ${activeChannelMeta.title} on YouTube`}
            >
              <span className="hidden sm:inline">Open YouTube</span>
              <span className="sm:hidden">YouTube</span>
              <ExternalLink className="w-3.5 h-3.5 theme-accent-text" />
            </a>
          )}

          <button
            type="button"
            onClick={() => loadAllScholars(true)}
            disabled={isRefreshing}
            className="min-h-[44px] min-w-[44px] px-3 rounded-2xl theme-surface border theme-border text-xs font-semibold theme-text-primary hover:theme-surface-hover inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            title="Refresh latest lectures"
            aria-label="Refresh latest lectures"
          >
            <RotateCw className={`w-4 h-4 theme-accent-text ${isRefreshing || isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      {/* 2. Scholar Directory Selector */}
      <section aria-label="Scholars" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {/* All Scholars Card */}
        <button
          type="button"
          onClick={() => setSelectedScholar('all')}
          className={`min-h-[60px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
            selectedScholar === 'all'
              ? 'theme-hero-card shadow-xs'
              : 'theme-surface theme-border hover:theme-surface-hover'
          }`}
        >
          <div className="w-10 h-10 rounded-xl theme-accent-bg flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold theme-text-primary truncate leading-tight">
              All Scholars
            </div>
            <div className="text-xs theme-text-muted mt-0.5 tabular-nums truncate">
              {videosByScholar.ahmadullah.length + videosByScholar.azhari.length} lectures
            </div>
          </div>
        </button>

        {/* Individual Scholar Cards */}
        {SCHOLAR_IDS.map((id) => {
          const preset = SCHOLAR_PRESETS[id];
          const info = channelsById[id];
          const isSelected = selectedScholar === id;
          const count = videosByScholar[id].length;

          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedScholar(id)}
              className={`min-h-[60px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                isSelected
                  ? 'theme-hero-card shadow-xs'
                  : 'theme-surface theme-border hover:theme-surface-hover'
              }`}
            >
              <div className="w-10 h-10 rounded-xl overflow-hidden theme-subtle border theme-border shrink-0 flex items-center justify-center">
                {!failedAvatars[id] ? (
                  <img
                    src={info.avatarUrl || preset.channel.avatarUrl}
                    alt={preset.shortName}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedAvatars((prev) => ({ ...prev, [id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Tv className="w-4 h-4 theme-accent-text" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold theme-text-primary truncate leading-tight">
                  {preset.shortName}
                </div>
                <div className="text-xs theme-text-muted mt-0.5 tabular-nums truncate">
                  {count} lectures
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Offline / Fallback Banner */}
      {(isOffline || errorMessage) && activeVideos.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 text-amber-950 font-medium min-w-0">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="truncate">
              {errorMessage || 'Offline mode: showing saved lectures from your device cache.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => loadAllScholars(true)}
            className="min-h-[40px] px-3.5 rounded-xl theme-accent-soft text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* 3. Featured Latest Lecture Hero Card */}
      {spotlightVideo && (
        <article
          onClick={() => setSelectedVideo(spotlightVideo)}
          className="relative overflow-hidden rounded-2xl theme-hero-card border shadow-xs grid grid-cols-1 lg:grid-cols-12 items-stretch cursor-pointer group transition-shadow hover:shadow-md"
        >
          {/* Decorative Mosque Silhouette on bottom right matching HomeTab */}
          <div className="hidden lg:block absolute right-0 bottom-0 pointer-events-none select-none w-52 h-36 opacity-15 z-0">
            <svg
              className="w-full h-full"
              viewBox="0 0 240 160"
              fill="none"
              preserveAspectRatio="xMaxYMax meet"
            >
              <path
                d="M 125 160 L 125 110 Q 125 55 160 55 Q 195 55 195 110 L 195 160 Z"
                fill="currentColor"
                className="theme-accent-text"
              />
              <rect
                x="212"
                y="60"
                width="8"
                height="100"
                fill="currentColor"
                className="theme-accent-text"
              />
              <polygon
                points="216,36 211,60 221,60"
                fill="currentColor"
                className="theme-accent-text"
              />
            </svg>
          </div>

          {/* Left 16:9 Thumbnail */}
          <div className="lg:col-span-7 relative aspect-video lg:aspect-auto lg:min-h-[290px] bg-[#082419] overflow-hidden z-10">
            {!failedThumbIds[spotlightVideo.id] ? (
              <img
                src={spotlightVideo.thumbnail}
                alt={spotlightVideo.title}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => handleThumbError(spotlightVideo.id)}
                className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0b3c29] to-[#0f5e3f] text-white">
                <Tv className="w-10 h-10 mb-2 opacity-80 text-amber-200" />
                <span className="text-xs font-medium opacity-80">
                  {spotlightVideo.channelTitle}
                </span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

            <div className="absolute inset-0 flex items-center justify-center">
              <span className="w-14 h-14 rounded-full bg-[#0f5e3f]/95 border border-amber-200/40 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-200">
                <Play className="w-6 h-6 ml-0.5 fill-current" />
              </span>
            </div>
          </div>

          {/* Right Editorial Info */}
          <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4 relative z-10">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="theme-accent-text">Latest Lecture</span>
                <span aria-hidden="true" className="theme-text-muted">·</span>
                <span className="theme-text-muted font-medium">
                  {formatPublishedDate(spotlightVideo.publishedAt)}
                </span>
              </div>

              <h2 className="font-bengali text-lg sm:text-xl font-extrabold theme-text-primary leading-snug line-clamp-3 group-hover:theme-accent-text transition-colors text-balance">
                {spotlightVideo.title}
              </h2>

              {spotlightVideo.description && (
                <p className="font-bengali text-xs sm:text-sm theme-text-secondary line-clamp-3 leading-relaxed">
                  {spotlightVideo.description}
                </p>
              )}
            </div>

            <div className="space-y-3 pt-2 border-t theme-border">
              {/* Attribution */}
              <div className="flex items-center gap-2.5">
                {(() => {
                  const sid = resolveScholarId(spotlightVideo);
                  const sInfo = channelsById[sid];
                  return (
                    <>
                      {!failedAvatars[sid] ? (
                        <img
                          src={sInfo.avatarUrl}
                          alt={sInfo.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedAvatars((prev) => ({ ...prev, [sid]: true }))
                          }
                          className="w-7 h-7 rounded-lg object-cover border theme-border shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-lg theme-subtle border theme-border flex items-center justify-center shrink-0">
                          <Tv className="w-3.5 h-3.5 theme-accent-text" />
                        </div>
                      )}
                      <span className="text-xs font-semibold theme-text-primary truncate">
                        {spotlightVideo.channelTitle || sInfo.title}
                      </span>
                    </>
                  );
                })()}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedVideo(spotlightVideo);
                  }}
                  className="min-h-[44px] flex-1 sm:flex-initial px-5 py-2 rounded-xl theme-accent-bg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Watch Lecture</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleShareVideo(spotlightVideo, e)}
                  className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl theme-surface border theme-border theme-text-secondary hover:theme-text-primary inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  aria-label="Copy lecture link"
                >
                  {copiedId === spotlightVideo.id ? (
                    <>
                      <Check className="w-4 h-4 theme-accent-text" />
                      <span className="theme-accent-text">Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      <span>Share</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </article>
      )}

      {/* 4. Search & Topic Filter Controls */}
      <section aria-label="Search and filter lectures" className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 theme-text-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                selectedScholar === 'all'
                  ? 'Search lectures from both scholars...'
                  : `Search ${SCHOLAR_PRESETS[selectedScholar].shortName}'s lectures...`
              }
              aria-label="Search lectures"
              className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-2xl theme-surface border theme-border text-sm theme-text-primary placeholder:theme-text-muted focus:outline-hidden focus:ring-2 focus:ring-[var(--accent)]/40 transition-shadow"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl theme-text-muted hover:theme-text-primary cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="hidden md:flex items-center text-xs font-medium theme-text-muted shrink-0 tabular-nums px-1">
            {filteredVideos.length} {filteredVideos.length === 1 ? 'lecture' : 'lectures'}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Lecture topics"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scroll-touch scrollbar-none"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                  active
                    ? 'theme-accent-bg border-transparent shadow-xs'
                    : 'theme-surface theme-text-secondary theme-border hover:theme-surface-hover'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Loading Skeleton */}
      {showLoadingSkeleton && (
        <div className="space-y-4" aria-busy="true" aria-label="Loading Islamic lectures">
          <div className="theme-surface rounded-3xl border theme-border overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 aspect-video skeleton-shimmer" />
            <div className="lg:col-span-5 p-6 space-y-3 flex flex-col justify-center">
              <div className="h-4 w-24 skeleton-shimmer rounded-md" />
              <div className="h-6 w-5/6 skeleton-shimmer rounded-lg" />
              <div className="h-4 w-full skeleton-shimmer rounded-md" />
              <div className="h-11 w-36 skeleton-shimmer rounded-xl mt-2" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="theme-surface rounded-2xl border theme-border overflow-hidden"
              >
                <div className="w-full aspect-video skeleton-shimmer" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 skeleton-shimmer rounded-md w-5/6" />
                  <div className="h-4 skeleton-shimmer rounded-md w-3/5" />
                  <div className="h-3 skeleton-shimmer rounded-md w-2/5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error State */}
      {!isLoading && errorMessage && activeVideos.length === 0 && (
        <div className="py-12 px-6 theme-surface rounded-3xl border theme-border text-center flex flex-col items-center justify-center space-y-3">
          <AlertCircle className="w-10 h-10 text-amber-500" />
          <h2 className="text-base font-bold theme-text-primary">Unable to Load Lectures</h2>
          <p className="text-xs sm:text-sm theme-text-muted max-w-md">{errorMessage}</p>
          <button
            type="button"
            onClick={() => loadAllScholars(true)}
            className="min-h-[44px] px-5 py-2 rounded-xl theme-accent-bg text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty Search / Filter State */}
      {!showLoadingSkeleton && filteredVideos.length === 0 && activeVideos.length > 0 && (
        <div className="py-12 px-6 theme-surface rounded-3xl border theme-border text-center flex flex-col items-center justify-center space-y-3">
          <Search className="w-8 h-8 theme-text-muted" />
          <h2 className="text-base font-bold theme-text-primary">No Matching Lectures</h2>
          <p className="text-xs sm:text-sm theme-text-muted max-w-sm">
            {searchQuery
              ? `No lectures matched "${searchQuery}". Try different keywords or reset filters.`
              : 'No lectures matched this topic filter yet.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="min-h-[44px] px-5 py-2 rounded-xl theme-accent-soft text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* 5. Recent Uploads Grid */}
      {!showLoadingSkeleton && gridVideos.length > 0 && (
        <section aria-label="Lectures list" className="space-y-3">
          <div className="flex items-center justify-between pt-1">
            <h2 className="text-sm sm:text-base font-bold theme-text-primary">
              {selectedScholar === 'all'
                ? 'Latest Across Scholars'
                : `${SCHOLAR_PRESETS[selectedScholar].shortName} Uploads`}
            </h2>
            <span className="text-xs theme-text-muted tabular-nums">
              {gridVideos.length} {gridVideos.length === 1 ? 'video' : 'videos'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gridVideos.map((video) => {
              const isCopied = copiedId === video.id;
              const scholarId = resolveScholarId(video);
              const scholarChannel = channelsById[scholarId];

              return (
                <article
                  key={`${scholarId}-${video.id}`}
                  onClick={() => setSelectedVideo(video)}
                  className="cv-card-auto group theme-surface-interactive rounded-2xl border theme-border overflow-hidden flex flex-col cursor-pointer shadow-2xs hover:shadow-md"
                >
                  {/* 16:9 Thumbnail */}
                  <div className="relative w-full aspect-video bg-[#082419] overflow-hidden">
                    {!failedThumbIds[video.id] ? (
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => handleThumbError(video.id)}
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#0b3c29] to-[#0f5e3f] text-white">
                        <Tv className="w-8 h-8 mb-1.5 opacity-80 text-amber-200" />
                        <span className="text-[11px] opacity-80 line-clamp-1">{video.title}</span>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-80 group-hover:opacity-60 transition-opacity" />

                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="w-12 h-12 rounded-full bg-[#0f5e3f]/90 border border-amber-200/40 text-white flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-[#0f5e3f] transition-transform duration-200">
                        <Play className="w-5 h-5 ml-0.5 fill-current" />
                      </span>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <h3 className="font-bengali font-bold text-sm sm:text-base theme-text-primary line-clamp-2 leading-snug group-hover:theme-accent-text transition-colors">
                        {video.title}
                      </h3>
                      {video.description && (
                        <p className="text-xs theme-text-muted font-bengali line-clamp-2 leading-relaxed">
                          {video.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t theme-border flex items-center justify-between gap-2 text-xs theme-text-muted">
                      <div className="flex items-center gap-2 min-w-0">
                        {!failedAvatars[scholarId] ? (
                          <img
                            src={scholarChannel.avatarUrl}
                            alt={scholarChannel.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedAvatars((prev) => ({ ...prev, [scholarId]: true }))
                            }
                            className="w-5 h-5 rounded-md object-cover shrink-0 border theme-border"
                          />
                        ) : (
                          <div className="w-5 h-5 rounded-md theme-subtle border theme-border flex items-center justify-center shrink-0">
                            <Tv className="w-3 h-3 theme-accent-text" />
                          </div>
                        )}
                        <span className="truncate font-medium theme-text-secondary">
                          {SCHOLAR_PRESETS[scholarId].shortName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0 whitespace-nowrap">
                          {formatPublishedDate(video.publishedAt)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleShareVideo(video, e)}
                        className="min-h-[36px] min-w-[36px] -mr-1.5 px-2 rounded-lg hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center theme-text-muted hover:theme-text-primary cursor-pointer shrink-0 transition-colors"
                        title={isCopied ? 'Copied!' : 'Copy lecture link'}
                        aria-label={isCopied ? 'Copied lecture link' : 'Copy lecture link'}
                      >
                        {isCopied ? (
                          <Check className="w-4 h-4 theme-accent-text" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
