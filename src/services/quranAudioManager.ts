/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useSyncExternalStore } from 'react';
import {
  DEFAULT_RECITER_ID,
  QuranReciter,
  getQuranicAudioUrl,
  getReciterById,
  getSurahAudioKey,
} from '../data/quranReciters';
import { ALL_SURAHS_META } from './quranService';
import {
  ReciterDownloadSummary,
  deleteAllDownloadsForReciter,
  deleteDownloadedSurah,
  getAllDownloadSummaries,
  getDownloadedSurahBlob,
  saveDownloadedSurahBlob,
} from './quranAudioStorage';
import { safeStorage } from '../utils/storage';

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;
export const PLAYBACK_SPEEDS: readonly PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

export type SurahDownloadStatus = 'queued' | 'downloading' | 'paused' | 'error';

export interface SurahDownloadTask {
  key: string;
  reciterId: string;
  surahNumber: number;
  status: SurahDownloadStatus;
  loadedBytes: number;
  totalBytes: number | null;
  percent: number;
  errorMessage?: string;
}

export interface BulkDownloadProgress {
  reciterId: string;
  isBulk: boolean;
  isPaused: boolean;
  totalCount: number;
  completedCount: number;
  failedCount: number;
  activeSurahNumber: number | null;
}

export interface QuranAudioSnapshot {
  reciterId: string;
  reciter: QuranReciter;
  surahNumber: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isBarVisible: boolean;
  isOfflineSource: boolean;
  currentTime: number;
  duration: number;
  playbackRate: PlaybackSpeed;
  repeatSurah: boolean;
  continuousPlay: boolean;
  errorMessage: string | null;
  downloadSummaries: Record<string, ReciterDownloadSummary>;
  downloadTasks: Record<string, SurahDownloadTask>;
  bulkProgress: BulkDownloadProgress | null;
}

interface PersistedAudioState {
  reciterId: string;
  surahNumber: number;
  currentTime: number;
  playbackRate: PlaybackSpeed;
  repeatSurah: boolean;
  continuousPlay: boolean;
  updatedAt: number;
}

const AUDIO_PREFS_STORAGE_KEY = 'ayahpulse_quranic_audio_state_v1';

export interface NativeMediaBridgePayload {
  surahNumber: number;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTimeSec: number;
  durationSec: number;
  playbackRate: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface NativeMediaBridge {
  syncState?: (payloadJson: string) => void;
  clear?: () => void;
}

export interface NativeMediaInboundEvent {
  type: 'play' | 'pause' | 'toggle' | 'next' | 'previous' | 'seek' | 'stop' | 'open_player';
  seekSeconds?: number;
}

declare global {
  interface Window {
    AyahPulseNativeMedia?: NativeMediaBridge;
    ayahPulseOnNativeMediaEvent?: (event: NativeMediaInboundEvent) => void;
  }
}

function resolveArtworkUrl(path: string): string {
  if (typeof window === 'undefined' || !window.location?.origin) return path;
  try {
    return new URL(path, window.location.origin).href;
  } catch {
    return path;
  }
}

function isValidPlaybackSpeed(val: unknown): val is PlaybackSpeed {
  return val === 0.75 || val === 1 || val === 1.25 || val === 1.5;
}

function clampSurah(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(114, Math.trunc(n)));
}

function loadPersistedState(): PersistedAudioState {
  const saved = safeStorage.getJSON<Partial<PersistedAudioState> | null>(
    AUDIO_PREFS_STORAGE_KEY,
    null
  );
  const reciter = getReciterById(saved?.reciterId);
  const surahNumber =
    typeof saved?.surahNumber === 'number' ? clampSurah(saved.surahNumber) : 1;
  const currentTime =
    typeof saved?.currentTime === 'number' &&
    Number.isFinite(saved.currentTime) &&
    saved.currentTime >= 0
      ? saved.currentTime
      : 0;
  const playbackRate = isValidPlaybackSpeed(saved?.playbackRate) ? saved.playbackRate : 1;
  const repeatSurah = Boolean(saved?.repeatSurah);
  const continuousPlay =
    typeof saved?.continuousPlay === 'boolean' ? saved.continuousPlay : true;

  return {
    reciterId: reciter.id || DEFAULT_RECITER_ID,
    surahNumber,
    currentTime,
    playbackRate,
    repeatSurah,
    continuousPlay,
    updatedAt: typeof saved?.updatedAt === 'number' ? saved.updatedAt : Date.now(),
  };
}

class QuranAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private loadedKey: string | null = null;
  private pendingSeekSeconds: number | null = null;
  private lastPersistedWriteAt = 0;
  private lastTimeEmitAt = 0;
  private resumeWhenOnline = false;
  private playRequestSeq = 0;

  private state: QuranAudioSnapshot;
  private listeners = new Set<() => void>();
  private surahSyncListeners = new Set<(surahNumber: number) => void>();

  // Download Queue State
  private downloadQueue: Array<{ key: string; reciterId: string; surahNumber: number }> = [];
  private activeDownloadKey: string | null = null;
  private activeDownloadController: AbortController | null = null;
  private lastDownloadProgressEmitAt = 0;
  private bulkMeta: {
    reciterId: string;
    isBulk: boolean;
    isPaused: boolean;
    targetKeys: Set<string>;
    completedKeys: Set<string>;
    failedKeys: Set<string>;
  } | null = null;

  constructor() {
    const persisted = loadPersistedState();
    const reciter = getReciterById(persisted.reciterId);
    this.pendingSeekSeconds = persisted.currentTime > 0 ? persisted.currentTime : null;

    this.state = {
      reciterId: reciter.id,
      reciter,
      surahNumber: persisted.surahNumber,
      isPlaying: false,
      isBuffering: false,
      isBarVisible: persisted.currentTime > 0,
      isOfflineSource: false,
      currentTime: persisted.currentTime,
      duration: 0,
      playbackRate: persisted.playbackRate,
      repeatSurah: persisted.repeatSurah,
      continuousPlay: persisted.continuousPlay,
      errorMessage: null,
      downloadSummaries: {},
      downloadTasks: {},
      bulkProgress: null,
    };

    if (typeof window !== 'undefined') {
      void this.refreshDownloadSummaries();
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('pagehide', this.handlePageHide);
      window.addEventListener('pageshow', this.handleAppForegroundSync);
      window.addEventListener('focus', this.handleAppForegroundSync);
      window.addEventListener('beforeunload', this.handlePageHide);
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      document.addEventListener('freeze', this.handlePageHide);
      document.addEventListener('play', this.handleDocumentMediaPlay, true);
      window.ayahPulseOnNativeMediaEvent = this.handleNativeMediaEvent;
    }
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): QuranAudioSnapshot => this.state;

  public subscribeSurahChange(listener: (surahNumber: number) => void): () => void {
    this.surahSyncListeners.add(listener);
    return () => {
      this.surahSyncListeners.delete(listener);
    };
  }

  private emit(patch?: Partial<QuranAudioSnapshot>) {
    if (patch) {
      this.state = { ...this.state, ...patch };
    } else {
      this.state = { ...this.state };
    }
    for (const listener of this.listeners) {
      listener();
    }
  }

  private notifySurahSync(surahNumber: number) {
    for (const listener of this.surahSyncListeners) {
      try {
        listener(surahNumber);
      } catch (err) {
        console.debug('Surah sync listener error:', err);
      }
    }
  }

  private persistPrefs(force = false) {
    const now = Date.now();
    if (!force && now - this.lastPersistedWriteAt < 1400) return;
    this.lastPersistedWriteAt = now;

    const payload: PersistedAudioState = {
      reciterId: this.state.reciterId,
      surahNumber: this.state.surahNumber,
      currentTime: Number.isFinite(this.state.currentTime) ? this.state.currentTime : 0,
      playbackRate: this.state.playbackRate,
      repeatSurah: this.state.repeatSurah,
      continuousPlay: this.state.continuousPlay,
      updatedAt: now,
    };
    safeStorage.setJSON(AUDIO_PREFS_STORAGE_KEY, payload);
  }

  private handlePageHide = () => {
    this.persistPrefs(true);
    this.syncNativeMediaBridge();
  };

  private handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      this.persistPrefs(true);
      this.syncNativeMediaBridge();
    } else if (document.visibilityState === 'visible') {
      this.handleAppForegroundSync();
    }
  };

  private handleAppForegroundSync = () => {
    const audio = this.audio;
    if (audio && this.loadedKey) {
      const ct = Number.isFinite(audio.currentTime) ? audio.currentTime : this.state.currentTime;
      const dur = Number.isFinite(audio.duration) ? audio.duration : this.state.duration;
      const playing = !audio.paused && !audio.ended;
      this.emit({
        currentTime: ct,
        duration: dur,
        isPlaying: playing,
        isBuffering: false,
      });
    }
    this.syncMediaSession();
    this.updateMediaSessionPosition();
  };

  private handleNativeMediaEvent = (event: NativeMediaInboundEvent) => {
    if (!event || typeof event.type !== 'string') return;
    switch (event.type) {
      case 'play':
        void this.playSurah(this.state.surahNumber);
        break;
      case 'pause':
        this.pause();
        break;
      case 'toggle':
        this.togglePlayPause();
        break;
      case 'next':
        void this.nextSurah(true);
        break;
      case 'previous':
        void this.prevSurah(true);
        break;
      case 'seek':
        if (typeof event.seekSeconds === 'number') {
          this.seekTo(event.seekSeconds);
        }
        break;
      case 'stop':
        this.closePlayer();
        break;
      case 'open_player':
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('ayahpulse:open-quran-audio', {
              detail: { surahNumber: this.state.surahNumber },
            })
          );
        }
        break;
    }
  };

  private handleDocumentMediaPlay = (event: Event) => {
    const target = event.target;
    if (target instanceof HTMLMediaElement && target !== this.audio && this.audio && !this.audio.paused) {
      this.pause();
    }
  };

  private handleOnline = () => {
    if (this.resumeWhenOnline) {
      this.resumeWhenOnline = false;
      void this.playSurah(this.state.surahNumber, {
        resumePositionSec: this.state.currentTime,
      });
    }
  };

  private revokeObjectUrl() {
    if (this.activeObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeObjectUrl);
      } catch (err) {
        console.debug('ObjectURL revoke skipped:', err);
      }
      this.activeObjectUrl = null;
    }
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (this.audio) return this.audio;

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.setAttribute('playsinline', 'true');
    audio.playbackRate = this.state.playbackRate;

    audio.addEventListener('loadedmetadata', () => {
      if (this.audio !== audio) return;
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (
        this.pendingSeekSeconds !== null &&
        dur > 0 &&
        this.pendingSeekSeconds > 0 &&
        this.pendingSeekSeconds < dur - 0.5
      ) {
        try {
          audio.currentTime = this.pendingSeekSeconds;
        } catch (err) {
          console.debug('Pending seek deferred until ready:', err);
        }
      }
      this.pendingSeekSeconds = null;
      this.emit({
        duration: dur,
        currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      });
      this.updateMediaSessionPosition();
    });

    audio.addEventListener('timeupdate', () => {
      if (this.audio !== audio) return;
      const now = Date.now();
      const ct = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      const dur = Number.isFinite(audio.duration) ? audio.duration : this.state.duration;
      if (now - this.lastTimeEmitAt >= 250 || Math.abs(ct - this.state.currentTime) >= 1) {
        this.lastTimeEmitAt = now;
        this.emit({ currentTime: ct, duration: dur });
        this.updateMediaSessionPosition();
      } else {
        this.state.currentTime = ct;
        this.state.duration = dur;
      }
      this.persistPrefs(false);
    });

    audio.addEventListener('waiting', () => {
      if (this.audio !== audio) return;
      if (!audio.paused) {
        this.emit({ isBuffering: true });
      }
    });

    audio.addEventListener('stalled', () => {
      if (this.audio !== audio) return;
      if (!audio.paused && !this.state.isOfflineSource) {
        this.emit({ isBuffering: true });
      }
    });

    audio.addEventListener('canplay', () => {
      if (this.audio !== audio) return;
      if (this.state.isBuffering) {
        this.emit({ isBuffering: false });
      }
    });

    audio.addEventListener('playing', () => {
      if (this.audio !== audio) return;
      this.resumeWhenOnline = false;
      this.emit({
        isPlaying: true,
        isBuffering: false,
        isBarVisible: true,
        errorMessage: null,
      });
      this.syncMediaSession();
      this.updateMediaSessionPosition();
    });

    audio.addEventListener('pause', () => {
      if (this.audio !== audio) return;
      this.emit({
        isPlaying: false,
        isBuffering: false,
        currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : this.state.currentTime,
      });
      this.persistPrefs(true);
      this.syncMediaSession();
      this.updateMediaSessionPosition();
    });

    audio.addEventListener('ended', () => {
      if (this.audio !== audio) return;
      this.handleTrackEnded();
    });

    audio.addEventListener('error', () => {
      if (this.audio !== audio) return;
      // Ignore error fired when clearing src
      if (!audio.getAttribute('src')) return;
      const isOfflineNow = typeof navigator !== 'undefined' && !navigator.onLine;
      if (isOfflineNow && !this.state.isOfflineSource) {
        this.resumeWhenOnline = true;
      }
      this.emit({
        isPlaying: false,
        isBuffering: false,
        errorMessage: isOfflineNow
          ? 'This Surah is not downloaded for offline playback. Connect to the internet or download it while online.'
          : 'Unable to play this Surah recitation right now. Please try again.',
      });
      this.syncMediaSession();
    });

    this.audio = audio;
    return audio;
  }

  private handleTrackEnded() {
    if (this.state.repeatSurah) {
      const audio = this.audio;
      if (audio) {
        audio.currentTime = 0;
        this.emit({ currentTime: 0, errorMessage: null });
        this.persistPrefs(true);
        audio.play().catch((err) => {
          console.debug('Repeat Surah playback restart failed:', err);
        });
      }
      return;
    }

    if (this.state.continuousPlay && this.state.surahNumber < 114) {
      const next = this.state.surahNumber + 1;
      this.notifySurahSync(next);
      void this.playSurah(next, { resumePositionSec: 0 });
      return;
    }

    this.emit({ isPlaying: false, isBuffering: false, currentTime: 0 });
    this.persistPrefs(true);
    this.syncMediaSession();
  }

  private enforceSingleAudioFocus() {
    if (typeof document === 'undefined') return;
    const mediaEls = document.querySelectorAll('audio, video');
    mediaEls.forEach((el) => {
      if (el !== this.audio && el instanceof HTMLMediaElement && !el.paused) {
        try {
          el.pause();
        } catch (err) {
          console.debug('Could not pause secondary media element:', err);
        }
      }
    });
  }

  public async playSurah(
    surahNumber: number,
    options?: { resumePositionSec?: number; reciterId?: string }
  ): Promise<void> {
    const audio = this.ensureAudio();
    if (!audio) return;

    const targetSurah = clampSurah(surahNumber);
    const targetReciter = getReciterById(options?.reciterId ?? this.state.reciterId);
    const targetKey = getSurahAudioKey(targetReciter.id, targetSurah);
    const seq = ++this.playRequestSeq;

    const isSameLoaded =
      this.loadedKey === targetKey && Boolean(audio.getAttribute('src')) && !audio.error;

    if (isSameLoaded && options?.resumePositionSec === undefined) {
      this.enforceSingleAudioFocus();
      this.emit({
        isBarVisible: true,
        isBuffering: true,
        errorMessage: null,
      });
      try {
        audio.playbackRate = this.state.playbackRate;
        await audio.play();
      } catch {
        if (this.playRequestSeq === seq) {
          this.emit({
            isPlaying: false,
            isBuffering: false,
            errorMessage: 'Playback could not start. Tap Play to retry.',
          });
        }
      }
      return;
    }

    const startTime =
      typeof options?.resumePositionSec === 'number'
        ? Math.max(0, options.resumePositionSec)
        : targetSurah === this.state.surahNumber &&
            targetReciter.id === this.state.reciterId
          ? this.state.currentTime
          : 0;

    this.emit({
      reciterId: targetReciter.id,
      reciter: targetReciter,
      surahNumber: targetSurah,
      isBarVisible: true,
      isBuffering: true,
      isPlaying: false,
      errorMessage: null,
      currentTime: startTime,
      duration: isSameLoaded ? this.state.duration : 0,
    });
    this.persistPrefs(true);

    // Pause any other audio elements in page
    this.enforceSingleAudioFocus();

    // Check IndexedDB offline downloaded blob first
    const offlineBlob = await getDownloadedSurahBlob(targetReciter.id, targetSurah);
    if (this.playRequestSeq !== seq) return;

    if (!offlineBlob && typeof navigator !== 'undefined' && !navigator.onLine) {
      this.resumeWhenOnline = true;
      this.emit({
        isPlaying: false,
        isBuffering: false,
        isOfflineSource: false,
        errorMessage:
          'You are offline and this Surah is not downloaded yet. Download Surahs while online for offline listening.',
      });
      return;
    }

    audio.pause();
    this.revokeObjectUrl();

    let sourceUrl: string;
    let isOfflineSource = false;
    if (offlineBlob) {
      this.activeObjectUrl = URL.createObjectURL(offlineBlob);
      sourceUrl = this.activeObjectUrl;
      isOfflineSource = true;
    } else {
      sourceUrl = getQuranicAudioUrl(targetReciter.folder, targetSurah);
    }

    this.loadedKey = targetKey;
    this.pendingSeekSeconds = startTime > 0 ? startTime : null;
    audio.src = sourceUrl;
    audio.playbackRate = this.state.playbackRate;
    audio.load();

    this.emit({ isOfflineSource });
    this.syncMediaSession();

    try {
      await audio.play();
    } catch {
      if (this.playRequestSeq !== seq) return;
      const isOfflineNow = typeof navigator !== 'undefined' && !navigator.onLine;
      if (isOfflineNow && !isOfflineSource) {
        this.resumeWhenOnline = true;
      }
      this.emit({
        isPlaying: false,
        isBuffering: false,
        errorMessage: isOfflineNow && !isOfflineSource
          ? 'You are offline and this Surah is not downloaded yet.'
          : 'Unable to stream this Surah audio right now. Tap Retry to try again.',
      });
    }
  }

  public pause(): void {
    const audio = this.audio;
    this.playRequestSeq += 1;
    this.resumeWhenOnline = false;
    if (audio && !audio.paused) {
      audio.pause();
    } else {
      this.emit({ isPlaying: false, isBuffering: false });
    }
  }

  public togglePlayPause(surahNumberIfIdle?: number): void {
    const targetSurah =
      surahNumberIfIdle !== undefined ? clampSurah(surahNumberIfIdle) : this.state.surahNumber;
    const isDifferentSurah = targetSurah !== this.state.surahNumber;

    if (this.state.isPlaying && !isDifferentSurah) {
      this.pause();
    } else {
      void this.playSurah(targetSurah);
    }
  }

  public syncViewedSurah(surahNumber: number): void {
    const safeSurah = clampSurah(surahNumber);
    // Keep audio playing in background if actively playing a different surah,
    // or update selected surah if player is idle & closed.
    if (!this.state.isPlaying && !this.state.isBarVisible && this.state.surahNumber !== safeSurah) {
      this.loadedKey = null;
      this.pendingSeekSeconds = null;
      this.emit({
        surahNumber: safeSurah,
        currentTime: 0,
        duration: 0,
        isOfflineSource: this.isSurahDownloaded(safeSurah, this.state.reciterId),
        errorMessage: null,
      });
    }
  }

  public async nextSurah(syncReader = true): Promise<void> {
    if (this.state.surahNumber >= 114) return;
    const next = this.state.surahNumber + 1;
    if (syncReader) this.notifySurahSync(next);
    await this.playSurah(next, { resumePositionSec: 0 });
  }

  public async prevSurah(syncReader = true): Promise<void> {
    if (this.state.surahNumber <= 1) return;
    const prev = this.state.surahNumber - 1;
    if (syncReader) this.notifySurahSync(prev);
    await this.playSurah(prev, { resumePositionSec: 0 });
  }

  public seekTo(seconds: number): void {
    const safeSec = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const dur = this.state.duration > 0 ? this.state.duration : Infinity;
    const clamped = Math.min(dur, safeSec);
    if (this.audio && this.loadedKey === getSurahAudioKey(this.state.reciterId, this.state.surahNumber)) {
      try {
        this.audio.currentTime = clamped;
      } catch (err) {
        console.debug('Audio seek deferred:', err);
      }
    } else {
      this.pendingSeekSeconds = clamped;
    }
    this.emit({ currentTime: clamped });
    this.persistPrefs(true);
    this.updateMediaSessionPosition();
  }

  public seekByPercent(percent: number): void {
    const safePct = Math.max(0, Math.min(100, percent));
    const dur = this.audio?.duration && Number.isFinite(this.audio.duration)
      ? this.audio.duration
      : this.state.duration;
    if (!dur || dur <= 0) return;
    this.seekTo((safePct / 100) * dur);
  }

  public skipBy(deltaSeconds: number): void {
    this.seekTo(this.state.currentTime + deltaSeconds);
  }

  public setPlaybackRate(rate: PlaybackSpeed): void {
    const nextRate = isValidPlaybackSpeed(rate) ? rate : 1;
    if (this.audio) {
      this.audio.playbackRate = nextRate;
    }
    this.emit({ playbackRate: nextRate });
    this.persistPrefs(true);
    this.updateMediaSessionPosition();
  }

  public cyclePlaybackRate(): PlaybackSpeed {
    const idx = PLAYBACK_SPEEDS.indexOf(this.state.playbackRate);
    const next = PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    this.setPlaybackRate(next);
    return next;
  }

  public toggleRepeatSurah(): void {
    this.emit({ repeatSurah: !this.state.repeatSurah });
    this.persistPrefs(true);
  }

  public toggleContinuousPlay(): void {
    this.emit({ continuousPlay: !this.state.continuousPlay });
    this.persistPrefs(true);
  }

  public async setReciter(reciterId: string): Promise<void> {
    const nextReciter = getReciterById(reciterId);
    if (nextReciter.id === this.state.reciterId) return;

    const wasPlaying = this.state.isPlaying;
    const savedPos = this.state.currentTime;
    const currentSurah = this.state.surahNumber;

    this.loadedKey = null;
    if (this.audio) {
      this.audio.pause();
    }
    this.revokeObjectUrl();

    this.emit({
      reciterId: nextReciter.id,
      reciter: nextReciter,
      isPlaying: false,
      isBuffering: false,
      errorMessage: null,
      isOfflineSource: this.isSurahDownloaded(currentSurah, nextReciter.id),
    });
    this.persistPrefs(true);
    this.syncMediaSession();

    if (wasPlaying) {
      await this.playSurah(currentSurah, {
        reciterId: nextReciter.id,
        resumePositionSec: savedPos,
      });
    }
  }

  public retry(): void {
    void this.playSurah(this.state.surahNumber, {
      resumePositionSec: this.state.currentTime,
    });
  }

  public closePlayer(): void {
    this.playRequestSeq += 1;
    this.resumeWhenOnline = false;
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
      } catch (err) {
        console.debug('Audio source cleanup skipped:', err);
      }
    }
    this.revokeObjectUrl();
    this.loadedKey = null;
    this.pendingSeekSeconds = null;
    this.emit({
      isPlaying: false,
      isBuffering: false,
      isBarVisible: false,
      errorMessage: null,
    });
    this.persistPrefs(true);
    this.syncMediaSession();
  }

  public showPlayerBar(): void {
    this.emit({ isBarVisible: true });
  }

  // ==================== MediaSession Lock-Screen Controls ====================

  private syncNativeMediaBridge() {
    if (typeof window === 'undefined') return;
    const bridge = window.AyahPulseNativeMedia;
    if (!bridge) return;

    try {
      if (!this.state.isBarVisible && !this.state.isPlaying) {
        bridge.clear?.();
        return;
      }

      const surahMeta = ALL_SURAHS_META[this.state.surahNumber - 1] || ALL_SURAHS_META[0];
      const payload: NativeMediaBridgePayload = {
        surahNumber: this.state.surahNumber,
        title: `${surahMeta.number}. ${surahMeta.englishName} (${surahMeta.name})`,
        artist: this.state.reciter.name,
        album: 'AyahPulse',
        artworkUrl: resolveArtworkUrl('/pwa-512x512.png'),
        isPlaying: this.state.isPlaying,
        isBuffering: this.state.isBuffering,
        currentTimeSec: Number.isFinite(this.state.currentTime) ? this.state.currentTime : 0,
        durationSec: Number.isFinite(this.state.duration) ? this.state.duration : 0,
        playbackRate: this.state.playbackRate,
        hasPrevious: this.state.surahNumber > 1,
        hasNext: this.state.surahNumber < 114,
      };
      bridge.syncState?.(JSON.stringify(payload));
    } catch (err) {
      console.debug('Native media bridge sync skipped:', err);
    }
  }

  private syncMediaSession() {
    this.syncNativeMediaBridge();

    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      if (!this.state.isBarVisible && !this.state.isPlaying) {
        ms.playbackState = 'none';
        ms.metadata = null;
        return;
      }

      const surahMeta = ALL_SURAHS_META[this.state.surahNumber - 1] || ALL_SURAHS_META[0];
      const MediaMetadataCtor = (window as unknown as { MediaMetadata?: typeof MediaMetadata })
        .MediaMetadata;

      if (typeof MediaMetadataCtor === 'function') {
        ms.metadata = new MediaMetadataCtor({
          title: `${surahMeta.number}. ${surahMeta.englishName} (${surahMeta.name})`,
          artist: this.state.reciter.name,
          album: 'AyahPulse · Quran',
          artwork: [
            { src: resolveArtworkUrl('/pwa-192x192.png'), sizes: '192x192', type: 'image/png' },
            { src: resolveArtworkUrl('/pwa-512x512.png'), sizes: '512x512', type: 'image/png' },
          ],
        });
      }

      ms.playbackState = this.state.isPlaying ? 'playing' : 'paused';

      ms.setActionHandler('play', () => {
        void this.playSurah(this.state.surahNumber);
      });
      ms.setActionHandler('pause', () => {
        this.pause();
      });
      ms.setActionHandler('stop', () => {
        this.closePlayer();
      });
      ms.setActionHandler('seekbackward', (details) => {
        this.skipBy(-(details.seekOffset || 10));
      });
      ms.setActionHandler('seekforward', (details) => {
        this.skipBy(details.seekOffset || 10);
      });
      ms.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          this.seekTo(details.seekTime);
        }
      });
      ms.setActionHandler(
        'previoustrack',
        this.state.surahNumber > 1 ? () => void this.prevSurah(true) : null
      );
      ms.setActionHandler(
        'nexttrack',
        this.state.surahNumber < 114 ? () => void this.nextSurah(true) : null
      );
    } catch (err) {
      console.debug('MediaSession setup skipped:', err);
    }
  }

  private updateMediaSessionPosition() {
    this.syncNativeMediaBridge();

    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const ms = navigator.mediaSession;
      if (typeof ms.setPositionState === 'function' && this.state.duration > 0) {
        ms.setPositionState({
          duration: this.state.duration,
          playbackRate: this.state.playbackRate,
          position: Math.min(this.state.duration, Math.max(0, this.state.currentTime)),
        });
      }
    } catch (err) {
      console.debug('MediaSession position update skipped:', err);
    }
  }

  // ==================== Download & Offline Manager ====================

  public async refreshDownloadSummaries(): Promise<void> {
    const summaries = await getAllDownloadSummaries();
    this.emit({ downloadSummaries: summaries });
  }

  public isSurahDownloaded(surahNumber: number, reciterId?: string): boolean {
    const rId = reciterId || this.state.reciterId;
    const summary = this.state.downloadSummaries[rId];
    return Boolean(summary && summary.surahNumbers.includes(clampSurah(surahNumber)));
  }

  public getDownloadedCount(reciterId?: string): number {
    const rId = reciterId || this.state.reciterId;
    return this.state.downloadSummaries[rId]?.count ?? 0;
  }

  private buildBulkProgressSnapshot(): BulkDownloadProgress | null {
    if (!this.bulkMeta) return null;
    return {
      reciterId: this.bulkMeta.reciterId,
      isBulk: this.bulkMeta.isBulk,
      isPaused: this.bulkMeta.isPaused,
      totalCount: this.bulkMeta.targetKeys.size,
      completedCount: this.bulkMeta.completedKeys.size,
      failedCount: this.bulkMeta.failedKeys.size,
      activeSurahNumber: this.activeDownloadKey
        ? Number(this.activeDownloadKey.split(':')[1] || 0) || null
        : null,
    };
  }

  public downloadSurah(surahNumber: number, reciterId?: string): void {
    const safeSurah = clampSurah(surahNumber);
    const reciter = getReciterById(reciterId || this.state.reciterId);
    const key = getSurahAudioKey(reciter.id, safeSurah);

    // Prevent duplicate download if already stored or active/queued
    if (this.isSurahDownloaded(safeSurah, reciter.id)) return;
    const existingTask = this.state.downloadTasks[key];
    if (
      existingTask &&
      (existingTask.status === 'downloading' || existingTask.status === 'queued')
    ) {
      return;
    }

    const nextTasks = {
      ...this.state.downloadTasks,
      [key]: {
        key,
        reciterId: reciter.id,
        surahNumber: safeSurah,
        status: 'queued' as const,
        loadedBytes: 0,
        totalBytes: null,
        percent: 0,
      },
    };

    if (!this.downloadQueue.some((q) => q.key === key)) {
      this.downloadQueue.push({ key, reciterId: reciter.id, surahNumber: safeSurah });
    }

    this.emit({ downloadTasks: nextTasks });
    void this.processDownloadQueue();
  }

  public downloadAllSurahs(reciterId?: string): void {
    const reciter = getReciterById(reciterId || this.state.reciterId);
    const downloadedSet = new Set(this.state.downloadSummaries[reciter.id]?.surahNumbers ?? []);

    const nextTasks = { ...this.state.downloadTasks };
    const targetKeys = new Set<string>();
    const completedKeys = new Set<string>();

    for (let s = 1; s <= 114; s++) {
      const key = getSurahAudioKey(reciter.id, s);
      targetKeys.add(key);
      if (downloadedSet.has(s)) {
        completedKeys.add(key);
        continue;
      }
      const existing = nextTasks[key];
      if (!existing || existing.status === 'paused' || existing.status === 'error') {
        nextTasks[key] = {
          key,
          reciterId: reciter.id,
          surahNumber: s,
          status: 'queued',
          loadedBytes: 0,
          totalBytes: null,
          percent: 0,
        };
      }
      if (!this.downloadQueue.some((q) => q.key === key) && this.activeDownloadKey !== key) {
        this.downloadQueue.push({ key, reciterId: reciter.id, surahNumber: s });
      }
    }

    if (completedKeys.size === 114) {
      return;
    }

    this.bulkMeta = {
      reciterId: reciter.id,
      isBulk: true,
      isPaused: false,
      targetKeys,
      completedKeys,
      failedKeys: new Set<string>(),
    };

    this.emit({
      downloadTasks: nextTasks,
      bulkProgress: this.buildBulkProgressSnapshot(),
    });
    void this.processDownloadQueue();
  }

  public pauseDownload(surahNumber?: number, reciterId?: string): void {
    if (surahNumber !== undefined) {
      const reciter = getReciterById(reciterId || this.state.reciterId);
      const key = getSurahAudioKey(reciter.id, clampSurah(surahNumber));
      this.downloadQueue = this.downloadQueue.filter((item) => item.key !== key);

      const nextTasks = { ...this.state.downloadTasks };
      if (nextTasks[key]) {
        nextTasks[key] = { ...nextTasks[key], status: 'paused' };
      }

      if (this.activeDownloadKey === key && this.activeDownloadController) {
        this.activeDownloadController.abort('paused');
      }
      this.emit({ downloadTasks: nextTasks, bulkProgress: this.buildBulkProgressSnapshot() });
      return;
    }

    // Pause entire active/queued download batch
    if (this.bulkMeta) {
      this.bulkMeta.isPaused = true;
    }
    const nextTasks = { ...this.state.downloadTasks };
    for (const [key, task] of Object.entries(nextTasks)) {
      if (task.status === 'queued' || task.status === 'downloading') {
        nextTasks[key] = { ...task, status: 'paused' };
      }
    }
    this.downloadQueue = [];
    if (this.activeDownloadController) {
      this.activeDownloadController.abort('paused');
    }
    this.emit({
      downloadTasks: nextTasks,
      bulkProgress: this.buildBulkProgressSnapshot(),
    });
  }

  public resumeDownload(surahNumber?: number, reciterId?: string): void {
    const nextTasks = { ...this.state.downloadTasks };

    if (surahNumber !== undefined) {
      const reciter = getReciterById(reciterId || this.state.reciterId);
      const safeSurah = clampSurah(surahNumber);
      const key = getSurahAudioKey(reciter.id, safeSurah);
      nextTasks[key] = {
        key,
        reciterId: reciter.id,
        surahNumber: safeSurah,
        status: 'queued',
        loadedBytes: 0,
        totalBytes: nextTasks[key]?.totalBytes ?? null,
        percent: 0,
      };
      if (!this.downloadQueue.some((q) => q.key === key) && this.activeDownloadKey !== key) {
        this.downloadQueue.push({ key, reciterId: reciter.id, surahNumber: safeSurah });
      }
      this.emit({ downloadTasks: nextTasks });
      void this.processDownloadQueue();
      return;
    }

    if (this.bulkMeta) {
      this.bulkMeta.isPaused = false;
    }
    const pausedOrErrored = Object.values(nextTasks)
      .filter((t) => t.status === 'paused' || t.status === 'error')
      .sort((a, b) => a.surahNumber - b.surahNumber);

    for (const task of pausedOrErrored) {
      nextTasks[task.key] = {
        ...task,
        status: 'queued',
        loadedBytes: 0,
        percent: 0,
        errorMessage: undefined,
      };
      if (
        !this.downloadQueue.some((q) => q.key === task.key) &&
        this.activeDownloadKey !== task.key
      ) {
        this.downloadQueue.push({
          key: task.key,
          reciterId: task.reciterId,
          surahNumber: task.surahNumber,
        });
      }
    }

    this.emit({
      downloadTasks: nextTasks,
      bulkProgress: this.buildBulkProgressSnapshot(),
    });
    void this.processDownloadQueue();
  }

  public cancelDownload(surahNumber?: number, reciterId?: string): void {
    const nextTasks = { ...this.state.downloadTasks };

    if (surahNumber !== undefined) {
      const reciter = getReciterById(reciterId || this.state.reciterId);
      const key = getSurahAudioKey(reciter.id, clampSurah(surahNumber));
      this.downloadQueue = this.downloadQueue.filter((item) => item.key !== key);
      delete nextTasks[key];
      if (this.activeDownloadKey === key && this.activeDownloadController) {
        this.activeDownloadController.abort('cancelled');
      }
      this.emit({ downloadTasks: nextTasks, bulkProgress: this.buildBulkProgressSnapshot() });
      return;
    }

    // Cancel all queued & active downloads
    this.downloadQueue = [];
    this.bulkMeta = null;
    for (const key of Object.keys(nextTasks)) {
      delete nextTasks[key];
    }
    if (this.activeDownloadController) {
      this.activeDownloadController.abort('cancelled');
    }
    this.emit({ downloadTasks: nextTasks, bulkProgress: null });
  }

  public async deleteDownload(surahNumber: number, reciterId?: string): Promise<void> {
    const reciter = getReciterById(reciterId || this.state.reciterId);
    const safeSurah = clampSurah(surahNumber);
    await deleteDownloadedSurah(reciter.id, safeSurah);
    await this.refreshDownloadSummaries();

    if (
      this.state.reciterId === reciter.id &&
      this.state.surahNumber === safeSurah &&
      this.state.isOfflineSource &&
      !this.state.isPlaying
    ) {
      if (this.audio) {
        try {
          this.audio.removeAttribute('src');
          this.audio.load();
        } catch (err) {
          console.debug('Audio reset after offline delete failed:', err);
        }
      }
      this.revokeObjectUrl();
      this.loadedKey = null;
      this.pendingSeekSeconds = null;
      this.emit({ isOfflineSource: false, currentTime: 0, duration: 0 });
    }
  }

  public async clearReciterDownloads(reciterId?: string): Promise<void> {
    const reciter = getReciterById(reciterId || this.state.reciterId);
    this.cancelDownload();
    await deleteAllDownloadsForReciter(reciter.id);
    await this.refreshDownloadSummaries();
    if (this.state.reciterId === reciter.id && this.state.isOfflineSource && !this.state.isPlaying) {
      if (this.audio) {
        try {
          this.audio.removeAttribute('src');
          this.audio.load();
        } catch (err) {
          console.debug('Audio reset after clearing offline downloads failed:', err);
        }
      }
      this.revokeObjectUrl();
      this.loadedKey = null;
      this.pendingSeekSeconds = null;
      this.emit({ isOfflineSource: false, currentTime: 0, duration: 0 });
    }
  }

  private async processDownloadQueue(): Promise<void> {
    if (this.activeDownloadKey !== null) return;

    while (this.downloadQueue.length > 0) {
      if (this.bulkMeta?.isPaused) break;

      const item = this.downloadQueue.shift();
      if (!item) break;

      if (this.isSurahDownloaded(item.surahNumber, item.reciterId)) {
        const nextTasks = { ...this.state.downloadTasks };
        delete nextTasks[item.key];
        this.bulkMeta?.completedKeys.add(item.key);
        this.emit({
          downloadTasks: nextTasks,
          bulkProgress: this.buildBulkProgressSnapshot(),
        });
        continue;
      }

      this.activeDownloadKey = item.key;
      const controller = new AbortController();
      this.activeDownloadController = controller;
      const reciter = getReciterById(item.reciterId);
      const url = getQuranicAudioUrl(reciter.folder, item.surahNumber);

      this.emit({
        downloadTasks: {
          ...this.state.downloadTasks,
          [item.key]: {
            key: item.key,
            reciterId: item.reciterId,
            surahNumber: item.surahNumber,
            status: 'downloading',
            loadedBytes: 0,
            totalBytes: null,
            percent: 0,
          },
        },
        bulkProgress: this.buildBulkProgressSnapshot(),
      });

      try {
        const response = await fetch(url, { signal: controller.signal, mode: 'cors' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const contentLenHeader = response.headers.get('content-length');
        const totalBytes = contentLenHeader ? Number(contentLenHeader) || null : null;

        let blob: Blob;
        if (response.body) {
          const reader = response.body.getReader();
          const chunks: Uint8Array[] = [];
          let loadedBytes = 0;

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              loadedBytes += value.byteLength;
              const now = Date.now();
              if (now - this.lastDownloadProgressEmitAt >= 120) {
                this.lastDownloadProgressEmitAt = now;
                const percent = totalBytes
                  ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
                  : 0;
                this.emit({
                  downloadTasks: {
                    ...this.state.downloadTasks,
                    [item.key]: {
                      key: item.key,
                      reciterId: item.reciterId,
                      surahNumber: item.surahNumber,
                      status: 'downloading',
                      loadedBytes,
                      totalBytes,
                      percent,
                    },
                  },
                });
              }
            }
          }
          blob = new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
        } else {
          blob = await response.blob();
        }

        const saved = await saveDownloadedSurahBlob(
          item.reciterId,
          reciter.folder,
          item.surahNumber,
          blob
        );
        if (!saved) {
          throw new Error('Device storage full or unavailable.');
        }

        await this.refreshDownloadSummaries();
        const nextTasks = { ...this.state.downloadTasks };
        delete nextTasks[item.key];
        this.bulkMeta?.completedKeys.add(item.key);
        this.bulkMeta?.failedKeys.delete(item.key);

        const patch: Partial<QuranAudioSnapshot> = {
          downloadTasks: nextTasks,
          bulkProgress: this.buildBulkProgressSnapshot(),
        };
        if (
          this.state.reciterId === item.reciterId &&
          this.state.surahNumber === item.surahNumber
        ) {
          patch.isOfflineSource = true;
        }
        this.emit(patch);
      } catch (err) {
        const reason = controller.signal.reason;
        const isAbort =
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === 'AbortError');

        if (isAbort && reason === 'paused') {
          this.emit({
            downloadTasks: {
              ...this.state.downloadTasks,
              [item.key]: {
                key: item.key,
                reciterId: item.reciterId,
                surahNumber: item.surahNumber,
                status: 'paused',
                loadedBytes: 0,
                totalBytes: this.state.downloadTasks[item.key]?.totalBytes ?? null,
                percent: 0,
              },
            },
            bulkProgress: this.buildBulkProgressSnapshot(),
          });
        } else if (isAbort && reason === 'cancelled') {
          const nextTasks = { ...this.state.downloadTasks };
          delete nextTasks[item.key];
          this.emit({
            downloadTasks: nextTasks,
            bulkProgress: this.buildBulkProgressSnapshot(),
          });
        } else {
          this.bulkMeta?.failedKeys.add(item.key);
          this.emit({
            downloadTasks: {
              ...this.state.downloadTasks,
              [item.key]: {
                key: item.key,
                reciterId: item.reciterId,
                surahNumber: item.surahNumber,
                status: 'error',
                loadedBytes: 0,
                totalBytes: null,
                percent: 0,
                errorMessage: 'Download interrupted. Check connection and resume.',
              },
            },
            bulkProgress: this.buildBulkProgressSnapshot(),
          });
        }
      } finally {
        this.activeDownloadKey = null;
        this.activeDownloadController = null;
      }
    }

    if (
      this.bulkMeta &&
      this.downloadQueue.length === 0 &&
      !this.bulkMeta.isPaused &&
      this.activeDownloadKey === null
    ) {
      if (this.bulkMeta.failedKeys.size === 0) {
        this.bulkMeta = null;
        this.emit({ bulkProgress: null });
      }
    }
  }
}

export const quranAudioManager = new QuranAudioEngine();

export function useQuranAudio(): QuranAudioSnapshot {
  return useSyncExternalStore(
    quranAudioManager.subscribe,
    quranAudioManager.getSnapshot,
    quranAudioManager.getSnapshot
  );
}
