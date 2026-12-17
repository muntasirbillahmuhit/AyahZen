/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  HardDrive,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  QURAN_RECITERS,
  formatSurahAudioNumber,
  getSurahAudioKey,
} from '../data/quranReciters';
import { ALL_SURAHS_META } from '../services/quranService';
import { quranAudioManager, useQuranAudio } from '../services/quranAudioManager';
import { useI18n } from '../i18n';

interface QuranAudioModalProps {
  initialTab?: 'reciters' | 'downloads';
  onClose: () => void;
  onSelectAndPlaySurah?: (surahNumber: number) => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${mb.toFixed(1)} MB`;
}

export const QuranAudioModal: React.FC<QuranAudioModalProps> = ({
  initialTab = 'reciters',
  onClose,
  onSelectAndPlaySurah,
}) => {
  const { t, num } = useI18n();
  const audio = useQuranAudio();

  const [activeTab, setActiveTab] = useState<'reciters' | 'downloads'>(initialTab);
  const [downloadSearch, setDownloadSearch] = useState('');
  const [downloadFilter, setDownloadFilter] = useState<'all' | 'downloaded'>('all');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const activeSummary = audio.downloadSummaries[audio.reciterId] ?? {
    count: 0,
    totalBytes: 0,
    surahNumbers: [],
  };

  const downloadedSet = useMemo(
    () => new Set(activeSummary.surahNumbers),
    [activeSummary.surahNumbers]
  );

  const hasActiveOrPausedTasksForReciter = useMemo(() => {
    return Object.values(audio.downloadTasks).some(
      (task) => task.reciterId === audio.reciterId
    );
  }, [audio.downloadTasks, audio.reciterId]);

  const hasPausedOrFailedTasks = useMemo(() => {
    return Object.values(audio.downloadTasks).some(
      (task) =>
        task.reciterId === audio.reciterId &&
        (task.status === 'paused' || task.status === 'error')
    );
  }, [audio.downloadTasks, audio.reciterId]);

  const hasRunningTasks = useMemo(() => {
    return Object.values(audio.downloadTasks).some(
      (task) =>
        task.reciterId === audio.reciterId &&
        (task.status === 'downloading' || task.status === 'queued')
    );
  }, [audio.downloadTasks, audio.reciterId]);

  const filteredSurahs = useMemo(() => {
    const q = downloadSearch.trim().toLowerCase();
    return ALL_SURAHS_META.filter((s) => {
      if (downloadFilter === 'downloaded' && !downloadedSet.has(s.number)) return false;
      if (!q) return true;
      return (
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q) ||
        String(s.number) === q ||
        formatSurahAudioNumber(s.number) === q
      );
    });
  }, [downloadSearch, downloadFilter, downloadedSet]);

  const totalDeviceAudioBytes = useMemo(() => {
    return Object.values(audio.downloadSummaries).reduce(
      (sum, entry) => sum + (entry.totalBytes || 0),
      0
    );
  }, [audio.downloadSummaries]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4 animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label={t('quran.recitersAndDownloads')}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[88dvh] theme-surface border sm:rounded-3xl rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b theme-border flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl theme-accent-soft border flex items-center justify-center shrink-0">
              <Headphones className="w-4 h-4 theme-accent-text" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-bold theme-text-primary truncate">
                {t('quran.recitersAndDownloads')}
              </h3>
              <p className="text-[11px] theme-text-muted truncate">
                {audio.reciter.name} · {formatBytes(totalDeviceAudioBytes)} saved offline
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-4 sm:px-5 pt-3 pb-2 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl theme-subtle border">
            <button
              type="button"
              onClick={() => setActiveTab('reciters')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'reciters'
                  ? 'theme-accent-bg shadow-2xs'
                  : 'theme-text-secondary hover:theme-text-primary'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t('quran.selectReciter')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('downloads')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'downloads'
                  ? 'theme-accent-bg shadow-2xs'
                  : 'theme-text-secondary hover:theme-text-primary'
              }`}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>
                {t('quran.offlineAudio')} ({num(activeSummary.count)}/{num(114)})
              </span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 pb-5 pt-1 space-y-2.5">
          {activeTab === 'reciters' ? (
            <div className="space-y-2 pt-1">
              {QURAN_RECITERS.map((reciter) => {
                const isSelected = reciter.id === audio.reciterId;
                const recSummary = audio.downloadSummaries[reciter.id];
                const recDownloadedCount = recSummary?.count ?? 0;

                return (
                  <button
                    key={reciter.id}
                    type="button"
                    onClick={() => void quranAudioManager.setReciter(reciter.id)}
                    className={`w-full min-h-[64px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                      isSelected
                        ? 'theme-accent-soft border-[var(--accent)] ring-1 ring-[var(--accent)]'
                        : 'theme-light-card hover:bg-[#fcfaf5]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-extrabold theme-light-card-text truncate">
                          {reciter.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] theme-light-card-accent font-semibold tabular-nums">
                        <span>{reciter.style}</span>
                        {recDownloadedCount > 0 && (
                          <span>
                            · {num(recDownloadedCount)}/{num(114)} offline (
                            {formatBytes(recSummary.totalBytes)})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-sm sm:text-base theme-light-card-text"
                      >
                        {reciter.arabicName}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'theme-accent-bg'
                            : 'border theme-border theme-subtle text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {/* Bulk Download & Storage Summary Card */}
              <div className="theme-light-card border rounded-2xl p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold theme-light-card-text truncate">
                      {audio.reciter.name}
                    </p>
                    <p className="text-[11px] font-semibold theme-light-card-accent tabular-nums flex items-center gap-1.5 mt-0.5">
                      <HardDrive className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {t('quran.downloadedCount', { count: num(activeSummary.count) })} ·{' '}
                        {formatBytes(activeSummary.totalBytes)}
                      </span>
                    </p>
                  </div>

                  {activeSummary.count > 0 && !hasActiveOrPausedTasksForReciter && (
                    <button
                      type="button"
                      onClick={() => void quranAudioManager.clearReciterDownloads(audio.reciterId)}
                      className="min-h-[36px] px-2.5 py-1 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('quran.clearDownloads')}</span>
                    </button>
                  )}
                </div>

                {/* Bulk Queue Progress */}
                {audio.bulkProgress && audio.bulkProgress.reciterId === audio.reciterId && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold theme-light-card-text tabular-nums">
                      <span>
                        {audio.bulkProgress.isPaused
                          ? 'Downloads paused'
                          : audio.bulkProgress.activeSurahNumber
                            ? `Downloading Surah ${formatSurahAudioNumber(
                                audio.bulkProgress.activeSurahNumber
                              )}.mp3...`
                            : 'Preparing downloads...'}
                      </span>
                      <span>
                        {num(audio.bulkProgress.completedCount)} /{' '}
                        {num(audio.bulkProgress.totalCount)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#e6dfd0] overflow-hidden">
                      <div
                        className="h-full rounded-full theme-accent-bg transition-all duration-300"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (audio.bulkProgress.completedCount /
                                Math.max(1, audio.bulkProgress.totalCount)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Bulk Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {activeSummary.count < 114 && !hasRunningTasks && !hasPausedOrFailedTasks && (
                    <button
                      type="button"
                      onClick={() => quranAudioManager.downloadAllSurahs(audio.reciterId)}
                      className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl theme-accent-bg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('quran.downloadAll')}</span>
                    </button>
                  )}

                  {hasRunningTasks && (
                    <button
                      type="button"
                      onClick={() => quranAudioManager.pauseDownload()}
                      className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl theme-accent-soft border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('quran.pauseDownloads')}</span>
                    </button>
                  )}

                  {!hasRunningTasks && hasPausedOrFailedTasks && (
                    <button
                      type="button"
                      onClick={() => quranAudioManager.resumeDownload()}
                      className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl theme-accent-bg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('quran.resumeDownloads')}</span>
                    </button>
                  )}

                  {hasActiveOrPausedTasksForReciter && (
                    <button
                      type="button"
                      onClick={() => quranAudioManager.cancelDownload()}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl theme-subtle border text-xs font-bold theme-text-secondary hover:theme-text-primary flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('quran.cancelDownloads')}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Filter + Search */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 theme-accent-text pointer-events-none" />
                  <input
                    type="text"
                    inputMode="search"
                    value={downloadSearch}
                    onChange={(e) => setDownloadSearch(e.target.value)}
                    placeholder="Filter 114 Surahs..."
                    className="w-full min-h-[40px] theme-subtle border rounded-xl pl-9 pr-8 py-1.5 text-xs theme-text-primary placeholder:theme-text-muted focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  {downloadSearch && (
                    <button
                      type="button"
                      onClick={() => setDownloadSearch('')}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center theme-text-muted cursor-pointer"
                      aria-label={t('quran.clearSearch')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center p-1 rounded-xl theme-subtle border gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDownloadFilter('all')}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      downloadFilter === 'all'
                        ? 'theme-surface theme-text-primary shadow-2xs'
                        : 'theme-text-muted'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setDownloadFilter('downloaded')}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      downloadFilter === 'downloaded'
                        ? 'theme-surface theme-text-primary shadow-2xs'
                        : 'theme-text-muted'
                    }`}
                  >
                    Offline
                  </button>
                </div>
              </div>

              {/* 114 Surah List */}
              <div className="space-y-1.5">
                {filteredSurahs.length === 0 ? (
                  <p className="text-center text-xs theme-text-muted py-6">
                    {t('quran.noSurahsFound')}
                  </p>
                ) : (
                  filteredSurahs.map((surah) => {
                    const key = getSurahAudioKey(audio.reciterId, surah.number);
                    const task = audio.downloadTasks[key];
                    const isDownloaded = downloadedSet.has(surah.number);
                    const isPlayingThis =
                      audio.isPlaying && audio.surahNumber === surah.number;

                    return (
                      <div
                        key={surah.number}
                        className="theme-light-card border rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="w-8 h-8 rounded-full theme-accent-soft border text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                            {num(surah.number)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-extrabold theme-light-card-text truncate">
                                {surah.englishName}
                              </p>
                              {isDownloaded && (
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-[#0f5e3f] shrink-0"
                                  aria-label={t('quran.downloaded')}
                                />
                              )}
                            </div>

                            {task ? (
                              <div className="mt-1 space-y-1">
                                <div className="flex items-center justify-between text-[10px] font-semibold theme-light-card-accent tabular-nums">
                                  <span>
                                    {task.status === 'downloading'
                                      ? task.totalBytes
                                        ? `${formatBytes(task.loadedBytes)} / ${formatBytes(
                                            task.totalBytes
                                          )} (${task.percent}%)`
                                        : `${formatBytes(task.loadedBytes)}...`
                                      : task.status === 'queued'
                                        ? 'Queued...'
                                        : task.status === 'paused'
                                          ? 'Paused'
                                          : task.errorMessage || 'Failed'}
                                  </span>
                                </div>
                                {task.status === 'downloading' && (
                                  <div className="h-1 w-full rounded-full bg-[#e6dfd0] overflow-hidden">
                                    <div
                                      className="h-full rounded-full theme-accent-bg transition-all duration-150"
                                      style={{ width: `${Math.max(8, task.percent)}%` }}
                                    />
                                  </div>
                                )}
                              </div>
                            ) : (
                              <p className="text-[11px] theme-light-card-muted truncate tabular-nums">
                                {formatSurahAudioNumber(surah.number)}.mp3 ·{' '}
                                {isDownloaded ? t('quran.downloaded') : surah.name}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isDownloaded ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  if (onSelectAndPlaySurah) {
                                    onSelectAndPlaySurah(surah.number);
                                  } else {
                                    quranAudioManager.togglePlayPause(surah.number);
                                  }
                                }}
                                className={`min-w-[38px] min-h-[38px] w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer border transition-colors ${
                                  isPlayingThis
                                    ? 'theme-accent-bg border-transparent'
                                    : 'theme-accent-soft'
                                }`}
                                aria-label={
                                  isPlayingThis
                                    ? t('quran.pauseRecitation')
                                    : t('quran.playRecitation')
                                }
                                title={
                                  isPlayingThis
                                    ? t('quran.pauseRecitation')
                                    : t('quran.playRecitation')
                                }
                              >
                                {isPlayingThis ? (
                                  <Pause className="w-3.5 h-3.5" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 ml-0.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void quranAudioManager.deleteDownload(
                                    surah.number,
                                    audio.reciterId
                                  )
                                }
                                className="min-w-[38px] min-h-[38px] w-9 h-9 rounded-xl theme-subtle border flex items-center justify-center text-red-600 hover:bg-red-50 cursor-pointer"
                                aria-label={t('quran.deleteDownload')}
                                title={t('quran.deleteDownload')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : task ? (
                            <>
                              {task.status === 'downloading' || task.status === 'queued' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    quranAudioManager.pauseDownload(
                                      surah.number,
                                      audio.reciterId
                                    )
                                  }
                                  className="min-w-[38px] min-h-[38px] w-9 h-9 rounded-xl theme-accent-soft border flex items-center justify-center cursor-pointer"
                                  aria-label={t('quran.pauseDownloads')}
                                  title={t('quran.pauseDownloads')}
                                >
                                  {task.status === 'downloading' ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Pause className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    quranAudioManager.resumeDownload(
                                      surah.number,
                                      audio.reciterId
                                    )
                                  }
                                  className="min-w-[38px] min-h-[38px] w-9 h-9 rounded-xl theme-accent-bg flex items-center justify-center cursor-pointer"
                                  aria-label={t('quran.resumeDownloads')}
                                  title={t('quran.resumeDownloads')}
                                >
                                  {task.status === 'error' ? (
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5 ml-0.5" />
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  quranAudioManager.cancelDownload(
                                    surah.number,
                                    audio.reciterId
                                  )
                                }
                                className="min-w-[38px] min-h-[38px] w-9 h-9 rounded-xl theme-subtle border flex items-center justify-center theme-text-muted hover:theme-text-primary cursor-pointer"
                                aria-label={t('quran.cancelDownloads')}
                                title={t('quran.cancelDownloads')}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                quranAudioManager.downloadSurah(surah.number, audio.reciterId)
                              }
                              className="min-w-[38px] min-h-[38px] w-9 h-9 rounded-xl theme-accent-soft border flex items-center justify-center cursor-pointer hover:bg-[#e5efe8]"
                              aria-label={t('quran.downloadSurah')}
                              title={t('quran.downloadSurah')}
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuranAudioModal;
