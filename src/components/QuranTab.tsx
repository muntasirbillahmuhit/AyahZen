/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  useDeferredValue,
  Suspense,
} from 'react';
import {
  Search,
  BookOpen,
  Bookmark,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  Sliders,
  Play,
  Pause,
  X,
  Loader2,
  Copy,
  Check,
  RefreshCw,
  Minus,
  Plus,
  SkipBack,
  SkipForward,
  LayoutList,
  Rows3,
  CornerDownRight,
  Share2,
  Type,
  Languages,
  Headphones,
  Download,
  CheckCircle2,
  Repeat,
  ListOrdered,
  Gauge,
} from 'lucide-react';
import {
  ALL_SURAHS_META,
  fetchCompleteSurah,
  getCachedSurahSnapshot,
  getCachedSurahNumbers,
} from '../services/quranService';
import {
  Surah,
  SurahMeta,
  Ayah,
  LastReadProgress,
  QuranReadingPrefs,
} from '../types';
import { useI18n } from '../i18n';
import { safeStorage, safeCopyToClipboard } from '../utils/storage';
import { loadScriptFonts } from '../utils/fontLoader';
import { ErrorBoundary } from './ErrorBoundary';
import {
  MorningMosqueBackdrop,
  RehalOpenQuranHeroArt,
  SurahBannerArch,
} from './CelestialArt';
import { quranAudioManager, useQuranAudio } from '../services/quranAudioManager';
import { getSurahAudioKey } from '../data/quranReciters';
import { QuranAudioModal } from './QuranAudioModal';

const LazyTafsirModal = React.lazy(() => import('./TafsirModal'));

interface QuranTabProps {
  fontSize: number;
  setFontSize: (size: number) => void;
  initialSurahNumber?: number | null;
  onConsumedInitialSurah?: () => void;
  onBack?: () => void;
}

const LAST_READ_KEY = 'ayahpulse_last_read';
const BOOKMARKS_KEY = 'ayahpulse_quran_bookmarks';
const READING_PREFS_KEY = 'ayahpulse_quran_prefs';
const READING_PROGRESS_KEY = 'ayahpulse_quran_progress';

const DEFAULT_PREFS: QuranReadingPrefs = {
  showTranslation: true,
  showTransliteration: true,
  layoutMode: 'cards',
};

const stripTashkeel = (s: string) =>
  s.replace(/[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/gu, '');

const normalizeArabicSearch = (s: string) =>
  stripTashkeel(s)
    .replace(/[ٱإأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();

const BN_DIGIT_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const normalizeDigits = (s: string) =>
  s.replace(/[০-৯]/g, (d) => BN_DIGIT_MAP[d] ?? d);

const getCleanAyahText = (text: string, surahNum: number, ayahNumInSurah: number) => {
  if (surahNum !== 1 && surahNum !== 9 && ayahNumInSurah === 1) {
    const words = text.trim().split(/\s+/);
    if (words.length >= 4) {
      const first4 = words.slice(0, 4).map(stripTashkeel).join(' ');
      const norm = first4.replace(/[ٱإأآ]/g, 'ا');
      if (norm === 'بسم الله الرحمن الرحيم' || norm === 'بسم لله الرحمن الرحيم') {
        const remaining = words.slice(4).join(' ').trim();
        if (remaining.length > 0) return remaining;
      }
    }
  }
  return text;
};

const formatSeconds = (sec: number) => {
  const safeSec = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const m = Math.floor(safeSec / 60);
  const s = Math.floor(safeSec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

function loadInitialLastRead(): LastReadProgress {
  const fallbackMeta = ALL_SURAHS_META[0];
  const saved = safeStorage.getJSON<Partial<LastReadProgress> | null>(LAST_READ_KEY, null);
  if (saved && typeof saved.surahNum === 'number' && saved.surahNum >= 1 && saved.surahNum <= 114) {
    const meta = ALL_SURAHS_META[saved.surahNum - 1] || fallbackMeta;
    const ayahNum =
      typeof saved.ayahNum === 'number' && saved.ayahNum >= 1 && saved.ayahNum <= meta.numberOfAyahs
        ? saved.ayahNum
        : 1;
    return {
      surahNum: meta.number,
      surahName: saved.surahName || meta.name,
      englishName: saved.englishName || meta.englishName,
      englishNameTranslation: saved.englishNameTranslation || meta.englishNameTranslation,
      ayahNum,
      totalAyahs: meta.numberOfAyahs,
      updatedAt: saved.updatedAt,
    };
  }
  return {
    surahNum: fallbackMeta.number,
    surahName: fallbackMeta.name,
    englishName: fallbackMeta.englishName,
    englishNameTranslation: fallbackMeta.englishNameTranslation,
    ayahNum: 1,
    totalAyahs: fallbackMeta.numberOfAyahs,
  };
}

interface AyahCardProps {
  ayah: Ayah;
  surahNumber: number;
  fontSize: number;
  showTranslation: boolean;
  showTransliteration: boolean;
  layoutMode: 'cards' | 'compact';
  isCopied: boolean;
  juzLabel: string;
  copyAyahLabel: string;
  copiedLabel: string;
  tafsirLabel: string;
  ayahNumFormatted: string;
  jumpToAyahLabel?: string;
  onJumpToAyah?: (ayahNumberInSurah: number) => void;
  onCopyAyah: (ayah: Ayah) => void;
  onOpenTafsir: (ayah: Ayah) => void;
}

const AyahCard = React.memo<AyahCardProps>(({
  ayah,
  surahNumber,
  fontSize,
  showTranslation,
  showTransliteration,
  layoutMode,
  isCopied,
  juzLabel,
  copyAyahLabel,
  copiedLabel,
  tafsirLabel,
  ayahNumFormatted,
  jumpToAyahLabel,
  onJumpToAyah,
  onCopyAyah,
  onOpenTafsir,
}) => {
  const cleanArabic = getCleanAyahText(ayah.text, surahNumber, ayah.numberInSurah);
  const arabicLineHeight = Math.round(fontSize * 2.15);
  const isCompact = layoutMode === 'compact';

  return (
    <article
      id={`ayah-${ayah.numberInSurah}`}
      data-ayah-num={ayah.numberInSurah}
      className={
        isCompact
          ? 'quran-ayah-compact py-4 sm:py-5 border-b theme-border transition-colors duration-150'
          : 'quran-ayah-card theme-light-card border rounded-3xl p-4 sm:p-5 shadow-xs transition-colors duration-150'
      }
    >
      <div
        className={`flex items-center justify-between gap-2 mb-3 pb-2.5 border-b ${
          isCompact ? 'theme-border' : 'border-[#ebe4d2]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-full text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0 ${
              isCompact
                ? 'theme-accent-soft border'
                : 'theme-accent-bg shadow-xs'
            }`}
          >
            {ayahNumFormatted}
          </span>
          <span
            className={`text-xs font-semibold tabular-nums truncate ${
              isCompact ? 'theme-text-muted' : 'theme-light-card-muted'
            }`}
          >
            {juzLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onCopyAyah(ayah)}
            className={`min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
              isCompact
                ? 'theme-subtle theme-text-secondary hover:theme-accent-text'
                : 'theme-accent-soft hover:bg-[#e5efe8]'
            }`}
            title={isCopied ? copiedLabel : copyAyahLabel}
            aria-label={isCopied ? copiedLabel : copyAyahLabel}
          >
            {isCopied ? <Check className="w-4 h-4 theme-accent-text" /> : <Copy className="w-4 h-4" />}
          </button>

          {onJumpToAyah && jumpToAyahLabel && (
            <button
              type="button"
              onClick={() => onJumpToAyah(ayah.numberInSurah)}
              className="min-h-[40px] text-xs font-bold px-3 py-1.5 theme-accent-bg rounded-xl hover:opacity-90 cursor-pointer whitespace-nowrap flex items-center gap-1 transition-opacity duration-150"
            >
              <CornerDownRight className="w-3.5 h-3.5 shrink-0" />
              <span>{jumpToAyahLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenTafsir(ayah)}
            className={`min-h-[40px] text-xs font-bold px-3.5 py-1.5 rounded-xl border hover:opacity-90 cursor-pointer whitespace-nowrap transition-opacity duration-150 ${
              isCompact
                ? 'theme-subtle theme-accent-text'
                : 'theme-accent-bg border-transparent'
            }`}
          >
            {tafsirLabel}
          </button>
        </div>
      </div>

      <p
        dir="rtl"
        lang="ar"
        className={`text-center sm:text-right font-arabic my-3 font-normal select-text py-1 ${
          isCompact ? 'theme-text-arabic' : 'theme-light-card-text'
        }`}
        style={{ fontSize: `${fontSize}px`, lineHeight: `${arabicLineHeight}px` }}
      >
        {cleanArabic}
      </p>

      {showTransliteration && ayah.transliteration && (
        <div
          className={
            isCompact
              ? 'mb-2'
              : 'rounded-2xl bg-[#faf6ec] border border-[#e5decb] px-3.5 py-2.5 mb-2.5'
          }
        >
          {!isCompact && (
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8f5e16] mb-1">
              Transliteration
            </span>
          )}
          <p
            dir="ltr"
            className={`text-xs sm:text-[13.5px] italic select-text leading-relaxed ${
              isCompact ? 'theme-accent-text' : 'theme-light-card-accent font-medium'
            }`}
          >
            {ayah.transliteration}
          </p>
        </div>
      )}

      {showTranslation && (
        <div
          className={
            isCompact
              ? 'mt-1'
              : 'rounded-2xl bg-[#f5f7f3] border border-[#dce4dc] px-3.5 py-2.5 mt-1'
          }
        >
          {!isCompact && (
            <span
              dir="ltr"
              lang="bn"
              className="block text-[11px] font-bold text-[#0f5e3f] mb-1 font-bengali"
            >
              বাংলা অনুবাদ
            </span>
          )}
          <p
            dir="ltr"
            lang="bn"
            className={`font-bengali text-[14px] sm:text-[15.5px] leading-[1.85] select-text ${
              isCompact ? 'theme-text-secondary' : 'theme-light-card-text font-medium'
            }`}
          >
            {ayah.translation}
          </p>
        </div>
      )}
    </article>
  );
});

AyahCard.displayName = 'AyahCard';

interface SurahAudioBarProps {
  onOpenAudioModal: (tab: 'reciters' | 'downloads') => void;
  onJumpToSurah?: (surahNumber: number) => void;
  num: (v: string | number) => string;
  alwaysShow?: boolean;
  variant?: 'frosted' | 'reader';
}

const SurahAudioBar: React.FC<SurahAudioBarProps> = ({
  onOpenAudioModal,
  onJumpToSurah,
  num,
  alwaysShow = false,
  variant = 'reader',
}) => {
  const { t } = useI18n();
  const audio = useQuranAudio();

  if (!alwaysShow && !audio.isBarVisible) return null;

  const activeSurahMeta = ALL_SURAHS_META[audio.surahNumber - 1] || ALL_SURAHS_META[0];
  const progress =
    audio.duration > 0
      ? Math.min(100, Math.max(0, (audio.currentTime / audio.duration) * 100))
      : 0;
  const isDownloaded = quranAudioManager.isSurahDownloaded(audio.surahNumber, audio.reciterId);
  const task = audio.downloadTasks[getSurahAudioKey(audio.reciterId, audio.surahNumber)];
  const isDownloading = task?.status === 'downloading' || task?.status === 'queued';
  const isFrosted = variant === 'frosted';

  return (
    <div
      className={
        isFrosted
          ? 'rounded-[22px] bg-white/68 backdrop-blur-xl border border-white/88 p-3.5 sm:p-4 shadow-[0_8px_24px_rgba(14,55,40,0.07)] space-y-2.5 animate-fadeIn'
          : 'rounded-2xl theme-hero-card border theme-text-primary p-3 sm:p-3.5 shadow-sm space-y-2.5 animate-fadeIn'
      }
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => quranAudioManager.togglePlayPause(audio.surahNumber)}
            className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors shadow-sm ${
              isFrosted
                ? 'bg-[#0A5A38] hover:bg-[#084A2E] text-white'
                : 'theme-accent-bg'
            }`}
            aria-label={audio.isPlaying ? t('quran.pauseRecitation') : t('quran.playRecitation')}
            title={audio.isPlaying ? t('quran.pauseRecitation') : t('quran.playRecitation')}
          >
            {audio.isBuffering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : audio.isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0">
            <button
              type="button"
              onClick={() => onJumpToSurah?.(activeSurahMeta.number)}
              className={`text-left text-xs font-extrabold theme-text-primary truncate block max-w-full ${
                onJumpToSurah ? 'hover:underline cursor-pointer' : 'cursor-default'
              }`}
            >
              {num(activeSurahMeta.number)}. {activeSurahMeta.englishName} ({activeSurahMeta.name})
            </button>
            <button
              type="button"
              onClick={() => onOpenAudioModal('reciters')}
              className="text-[11px] theme-accent-text font-semibold truncate flex items-center gap-1.5 hover:underline cursor-pointer mt-0.5"
            >
              <span className="truncate">
                {audio.isBuffering ? t('quran.audioBuffering') : audio.reciter.name}
              </span>
              <span className={isFrosted ? 'text-[#4D6257]' : 'theme-text-muted'}>·</span>
              <span className={`shrink-0 ${isFrosted ? 'text-[#4D6257]' : 'theme-text-muted'}`}>
                {isDownloaded || audio.isOfflineSource
                  ? t('quran.playingOffline')
                  : 'QuranicAudio'}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => void quranAudioManager.prevSurah(true)}
            disabled={audio.surahNumber <= 1}
            className={`min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-35 transition-colors ${
              isFrosted
                ? 'bg-white/82 hover:bg-white border-white text-[#13221B] shadow-2xs'
                : 'theme-surface hover:bg-[var(--bg-subtle)] theme-border theme-text-primary'
            }`}
            aria-label={t('quran.prevSurah')}
            title={t('quran.prevSurah')}
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => void quranAudioManager.nextSurah(true)}
            disabled={audio.surahNumber >= 114}
            className={`min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-35 transition-colors ${
              isFrosted
                ? 'bg-white/82 hover:bg-white border-white text-[#13221B] shadow-2xs'
                : 'theme-surface hover:bg-[var(--bg-subtle)] theme-border theme-text-primary'
            }`}
            aria-label={t('quran.nextSurah')}
            title={t('quran.nextSurah')}
          >
            <SkipForward className="w-4 h-4" />
          </button>
          {audio.isBarVisible ? (
            <button
              type="button"
              onClick={() => quranAudioManager.closePlayer()}
              className={`min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                isFrosted
                  ? 'bg-white/82 hover:bg-white border-white text-[#13221B] shadow-2xs'
                  : 'theme-surface hover:bg-[var(--bg-subtle)] theme-border theme-text-muted hover:theme-text-primary'
              }`}
              aria-label={t('quran.stopRecitation')}
              title={t('quran.stopRecitation')}
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onJumpToSurah?.(activeSurahMeta.number)}
              className={`min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                isFrosted
                  ? 'bg-white/82 hover:bg-white border-white text-[#13221B] shadow-2xs'
                  : 'theme-surface hover:bg-[var(--bg-subtle)] theme-border theme-text-muted hover:theme-text-primary'
              }`}
              aria-label={`Open Surah ${activeSurahMeta.englishName}`}
              title={`Open Surah ${activeSurahMeta.englishName}`}
            >
              <BookOpen className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Seek Slider */}
      <div
        className={`flex items-center gap-2.5 text-[11.5px] font-medium tabular-nums ${
          isFrosted ? 'text-[#1D2C24]' : 'theme-text-secondary'
        }`}
      >
        <span className="min-w-[36px]">{num(formatSeconds(audio.currentTime))}</span>
        <input
          type="range"
          min="0"
          max="100"
          step="0.2"
          value={progress}
          aria-label={t('quran.audioSeek')}
          onChange={(e) => {
            quranAudioManager.seekByPercent(Number(e.target.value));
          }}
          className={`flex-1 cursor-pointer h-1.5 ${
            isFrosted ? 'accent-[#0A5A38]' : 'accent-[var(--accent)]'
          }`}
        />
        <span className="min-w-[40px] text-right">{num(formatSeconds(audio.duration))}</span>
      </div>

      {/* Compact Player Controls Row (Speed / Repeat / Auto Next / Reciter / Download) */}
      <div
        className={`flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar pt-1 ${
          isFrosted ? '' : 'border-t theme-border'
        }`}
      >
        <button
          type="button"
          onClick={() => quranAudioManager.cyclePlaybackRate()}
          className={`min-h-[34px] px-2.5 rounded-full border text-[11.5px] font-semibold tabular-nums flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            isFrosted
              ? 'bg-white/88 hover:bg-white border-white text-[#13221B] shadow-2xs'
              : 'theme-surface theme-border hover:bg-[var(--bg-subtle)]'
          }`}
          title={t('quran.playbackSpeed')}
          aria-label={t('quran.playbackSpeed')}
        >
          <Gauge
            className={`w-3.5 h-3.5 shrink-0 ${isFrosted ? 'text-[#0A5A38]' : 'theme-accent-text'}`}
          />
          <span>{audio.playbackRate}x</span>
        </button>

        <button
          type="button"
          onClick={() => quranAudioManager.toggleRepeatSurah()}
          aria-pressed={audio.repeatSurah}
          className={`min-h-[34px] px-2.5 rounded-full border text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            audio.repeatSurah
              ? isFrosted
                ? 'bg-[#0A5A38] text-white border-transparent shadow-xs'
                : 'theme-accent-bg border-transparent'
              : isFrosted
              ? 'bg-white/88 hover:bg-white border-white text-[#13221B] shadow-2xs'
              : 'theme-surface theme-border theme-text-secondary hover:theme-text-primary'
          }`}
          title={t('quran.repeatSurah')}
        >
          <Repeat className="w-3.5 h-3.5 shrink-0" />
          <span>Repeat</span>
        </button>

        <button
          type="button"
          onClick={() => quranAudioManager.toggleContinuousPlay()}
          aria-pressed={audio.continuousPlay}
          className={`min-h-[34px] px-2.5 rounded-full border text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            audio.continuousPlay
              ? isFrosted
                ? 'bg-[#0A5A38] text-white border-transparent shadow-xs'
                : 'theme-accent-bg border-transparent'
              : isFrosted
              ? 'bg-white/88 hover:bg-white border-white text-[#13221B] shadow-2xs'
              : 'theme-surface theme-border theme-text-secondary hover:theme-text-primary'
          }`}
          title={t('quran.continuousPlay')}
        >
          <ListOrdered className="w-3.5 h-3.5 shrink-0" />
          <span>Auto Next</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenAudioModal('reciters')}
          className={`min-h-[34px] px-2.5 rounded-full border text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            isFrosted
              ? 'bg-white/88 hover:bg-white border-white text-[#13221B] shadow-2xs'
              : 'theme-surface theme-border hover:bg-[var(--bg-subtle)]'
          }`}
          title={t('quran.selectReciter')}
        >
          <Headphones
            className={`w-3.5 h-3.5 shrink-0 ${isFrosted ? 'text-[#0A5A38]' : 'theme-accent-text'}`}
          />
          <span>Reciter</span>
        </button>

        {isDownloaded ? (
          <button
            type="button"
            onClick={() => onOpenAudioModal('downloads')}
            className={`min-h-[34px] min-w-[34px] px-2 rounded-full border text-[11.5px] font-semibold flex items-center justify-center gap-1 cursor-pointer shrink-0 transition-colors ${
              isFrosted
                ? 'bg-[#D7F0DF] border-[#B6E2C5] text-[#0A5A38]'
                : 'theme-accent-soft'
            }`}
            title={t('quran.downloaded')}
            aria-label={t('quran.downloaded')}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          </button>
        ) : isDownloading ? (
          <button
            type="button"
            onClick={() => onOpenAudioModal('downloads')}
            className={`min-h-[34px] px-2.5 rounded-full border text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer tabular-nums shrink-0 ${
              isFrosted
                ? 'bg-[#D7F0DF] border-[#B6E2C5] text-[#0A5A38]'
                : 'theme-accent-soft'
            }`}
            title="Download progress"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{task?.percent ? `${task.percent}%` : '...'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => quranAudioManager.downloadSurah(audio.surahNumber, audio.reciterId)}
            className={`min-h-[34px] min-w-[34px] w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
              isFrosted
                ? 'bg-white/88 hover:bg-white border-white text-[#0A5A38] shadow-2xs'
                : 'theme-surface theme-border hover:bg-[var(--bg-subtle)]'
            }`}
            title={t('quran.downloadSurah')}
            aria-label={t('quran.downloadSurah')}
          >
            <Download className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
};

interface SurahLoadingSkeletonProps {
  meta: SurahMeta;
  onBack: () => void;
  backLabel: string;
  loadingTitle: string;
  loadingDesc: string;
  ayahsLabel: string;
  revelationLabel: string;
}

const SurahLoadingSkeleton: React.FC<SurahLoadingSkeletonProps> = ({
  meta,
  onBack,
  backLabel,
  loadingTitle,
  loadingDesc,
  ayahsLabel,
  revelationLabel,
}) => (
  <div
    className="flex-1 pb-4 sm:pb-6 pt-safe-compact px-3 sm:px-6 space-y-4 animate-fadeIn max-w-4xl mx-auto w-full"
    aria-busy="true"
    aria-live="polite"
  >
    <div className="flex items-center gap-3 py-2.5 border-b theme-border">
      <button
        type="button"
        onClick={onBack}
        className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center shrink-0 cursor-pointer"
        aria-label={backLabel}
        title={backLabel}
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-extrabold theme-text-primary truncate">
            {meta.englishName}
          </h2>
          <span dir="rtl" lang="ar" className="font-arabic text-base theme-text-arabic shrink-0">
            {meta.name}
          </span>
        </div>
        <p className="text-xs theme-text-muted truncate tabular-nums">
          {meta.englishNameTranslation} · {revelationLabel} · {ayahsLabel}
        </p>
      </div>
    </div>

    <div className="theme-surface border rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-3">
        <Loader2 className="w-5 h-5 theme-accent-text animate-spin shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold theme-text-primary truncate">{loadingTitle}</p>
          <p className="text-xs theme-text-muted mt-0.5 leading-relaxed">{loadingDesc}</p>
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full skeleton-shimmer" />
    </div>

    <div className="theme-surface border rounded-2xl p-4 flex flex-col items-center gap-2">
      <div className="h-7 w-48 sm:w-64 rounded-lg skeleton-shimmer" />
      <div className="h-3 w-56 sm:w-72 rounded-md skeleton-shimmer" />
    </div>

    <div className="space-y-3.5">
      {[1, 2, 3, 4].map((idx) => (
        <div key={idx} className="theme-surface border rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b theme-border">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full skeleton-shimmer" />
              <div className="w-16 h-3.5 rounded-md skeleton-shimmer" />
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-10 h-10 rounded-xl skeleton-shimmer" />
              <div className="w-10 h-10 rounded-xl skeleton-shimmer" />
              <div className="w-16 h-10 rounded-xl skeleton-shimmer" />
            </div>
          </div>
          <div className="space-y-2 pt-1 flex flex-col items-end">
            <div className="h-6 w-11/12 rounded-lg skeleton-shimmer" />
            <div className="h-6 w-3/4 rounded-lg skeleton-shimmer" />
          </div>
          <div className="space-y-2 pt-1">
            <div className="h-3.5 w-4/5 rounded-md skeleton-shimmer" />
            <div className="h-4 w-full rounded-md skeleton-shimmer" />
            <div className="h-4 w-5/6 rounded-md skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const QuranTab: React.FC<QuranTabProps> = ({
  fontSize,
  setFontSize,
  initialSurahNumber,
  onConsumedInitialSurah,
  onBack,
}) => {
  const { t, num } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [surahFilter, setSurahFilter] = useState<'all' | 'Meccan' | 'Medinan' | 'bookmarked'>('all');
  const catalogSearchInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [loadingSurahMeta, setLoadingSurahMeta] = useState<SurahMeta | null>(null);
  const [surahLoadErrorMeta, setSurahLoadErrorMeta] = useState<SurahMeta | null>(null);
  const [isLoadingSurah, setIsLoadingSurah] = useState(false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isReaderSearchOpen, setIsReaderSearchOpen] = useState(false);
  const [readerSearchQuery, setReaderSearchQuery] = useState('');
  const deferredReaderSearch = useDeferredValue(readerSearchQuery);
  const [readingPrefs, setReadingPrefs] = useState<QuranReadingPrefs>(() => {
    const saved = safeStorage.getJSON<Partial<QuranReadingPrefs> | null>(READING_PREFS_KEY, null);
    return {
      showTranslation: saved?.showTranslation ?? DEFAULT_PREFS.showTranslation,
      showTransliteration: saved?.showTransliteration ?? DEFAULT_PREFS.showTransliteration,
      layoutMode: saved?.layoutMode === 'compact' ? 'compact' : 'cards',
    };
  });

  const [lastRead, setLastRead] = useState<LastReadProgress>(loadInitialLastRead);
  const [surahProgressMap, setSurahProgressMap] = useState<Record<number, number>>(() => {
    const raw = safeStorage.getJSON<unknown>(READING_PROGRESS_KEY, {});
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const sanitized: Record<number, number> = {};
    for (const [k, v] of Object.entries(raw)) {
      const surahNum = Number(k);
      if (
        Number.isInteger(surahNum) &&
        surahNum >= 1 &&
        surahNum <= 114 &&
        typeof v === 'number' &&
        Number.isInteger(v) &&
        v >= 1
      ) {
        sanitized[surahNum] = v;
      }
    }
    return sanitized;
  });
  const [cachedSurahNumbers, setCachedSurahNumbers] = useState<number[]>(() =>
    getCachedSurahNumbers()
  );

  const [audioModalTab, setAudioModalTab] = useState<'reciters' | 'downloads' | null>(null);
  const [activeTafsirAyah, setActiveTafsirAyah] = useState<Ayah | null>(null);
  const [copiedAyahNumber, setCopiedAyahNumber] = useState<number | null>(null);

  const audioState = useQuranAudio();

  const [bookmarks, setBookmarks] = useState<number[]>(() => {
    const raw = safeStorage.getJSON<unknown>(BOOKMARKS_KEY, [1, 36, 67, 112]);
    if (!Array.isArray(raw)) return [1, 36, 67, 112];
    return raw.filter(
      (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 114
    );
  });

  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const surahRequestIdRef = useRef<number>(0);
  const selectedSurahRef = useRef<Surah | null>(null);
  selectedSurahRef.current = selectedSurah;
  const readerRootRef = useRef<HTMLDivElement | null>(null);
  const stickyHeaderRef = useRef<HTMLDivElement | null>(null);
  const swipeStateRef = useRef<{
    x: number;
    y: number;
    time: number;
    blocked: boolean;
    verticalLocked: boolean;
  } | null>(null);
  const [swipeHint, setSwipeHint] = useState<'prev' | 'next' | null>(null);
  const isFirstBookmarksMountRef = useRef(true);
  const isFirstReadingPrefsMountRef = useRef(true);
  const isFirstProgressMapMountRef = useRef(true);

  useEffect(() => {
    loadScriptFonts();
  }, []);

  useEffect(() => {
    if (isFirstBookmarksMountRef.current) {
      isFirstBookmarksMountRef.current = false;
      return;
    }
    safeStorage.setJSON(BOOKMARKS_KEY, bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    if (isFirstReadingPrefsMountRef.current) {
      isFirstReadingPrefsMountRef.current = false;
      return;
    }
    safeStorage.setJSON(READING_PREFS_KEY, readingPrefs);
  }, [readingPrefs]);

  useEffect(() => {
    if (isFirstProgressMapMountRef.current) {
      isFirstProgressMapMountRef.current = false;
      return;
    }
    safeStorage.setJSON(READING_PROGRESS_KEY, surahProgressMap);
  }, [surahProgressMap]);

  useEffect(() => {
    return () => {
      surahRequestIdRef.current += 1;
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (progressFlushTimerRef.current) clearTimeout(progressFlushTimerRef.current);
    };
  }, []);

  const persistReadingProgress = useCallback(
    (surah: Pick<Surah, 'number' | 'name' | 'englishName' | 'englishNameTranslation' | 'numberOfAyahs'>, ayahNum: number) => {
      const safeAyah = Math.max(1, Math.min(surah.numberOfAyahs || 1, ayahNum));
      const payload: LastReadProgress = {
        surahNum: surah.number,
        surahName: surah.name,
        englishName: surah.englishName,
        englishNameTranslation: surah.englishNameTranslation,
        ayahNum: safeAyah,
        totalAyahs: surah.numberOfAyahs,
        updatedAt: Date.now(),
      };
      safeStorage.setJSON(LAST_READ_KEY, payload);
      setLastRead(payload);
      setSurahProgressMap((prev) => {
        if (prev[surah.number] === safeAyah) return prev;
        return { ...prev, [surah.number]: safeAyah };
      });
    },
    []
  );

  const scrollToTargetAyah = useCallback((targetAyahNum: number, behavior: ScrollBehavior = 'smooth') => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }

    const tryScroll = (attemptsLeft: number) => {
      const scrollRoot = readerRootRef.current?.closest('main');
      const el = readerRootRef.current?.querySelector(`#ayah-${targetAyahNum}`) as HTMLElement | null;

      if (el && scrollRoot) {
        const rootRect = scrollRoot.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const headerHeight = stickyHeaderRef.current?.offsetHeight ?? 84;
        const stickyHeaderOffset = headerHeight + 12;
        const targetTop = Math.max(
          0,
          scrollRoot.scrollTop + (elRect.top - rootRect.top) - stickyHeaderOffset
        );
        scrollRoot.scrollTo({ top: targetTop, behavior });
      } else if (attemptsLeft > 0) {
        scrollTimerRef.current = setTimeout(() => tryScroll(attemptsLeft - 1), 90);
      }
    };

    requestAnimationFrame(() => {
      scrollTimerRef.current = setTimeout(() => tryScroll(6), 60);
    });
  }, []);

  const handleSelectSurah = useCallback(
    async (surahNumber: number, targetAyahNum?: number) => {
      const safeNum = Math.max(1, Math.min(114, surahNumber));
      const requestId = ++surahRequestIdRef.current;

      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }

      quranAudioManager.syncViewedSurah(safeNum);
      setSurahLoadErrorMeta(null);
      setActiveTafsirAyah(null);
      setIsSettingsOpen(false);
      setIsReaderSearchOpen(false);
      setReaderSearchQuery('');

      const snapshot = getCachedSurahSnapshot(safeNum);
      if (snapshot) {
        setSelectedSurah(snapshot);
        setLoadingSurahMeta(null);
        setIsLoadingSurah(false);
        const startAyah =
          targetAyahNum && targetAyahNum >= 1 && targetAyahNum <= snapshot.numberOfAyahs
            ? targetAyahNum
            : 1;
        persistReadingProgress(snapshot, startAyah);
        void import('./TafsirModal').catch((err) => {
          console.debug('TafsirModal prefetch skipped:', err);
        });

        if (startAyah > 1) {
          scrollToTargetAyah(startAyah, 'smooth');
        } else {
          requestAnimationFrame(() => {
            const mainEl = readerRootRef.current?.closest('main');
            if (mainEl) {
              mainEl.scrollTo({ top: 0, behavior: 'auto' });
              mainEl.scrollTop = 0;
            }
          });
        }
        return;
      }

      const targetMeta = ALL_SURAHS_META[safeNum - 1] || ALL_SURAHS_META[0];
      setSelectedSurah(null);
      setLoadingSurahMeta(targetMeta);
      setIsLoadingSurah(true);

      requestAnimationFrame(() => {
        const mainEl = document.querySelector('main');
        if (mainEl) {
          mainEl.scrollTo({ top: 0, behavior: 'auto' });
          mainEl.scrollTop = 0;
        }
      });

      try {
        const fullSurah = await fetchCompleteSurah(safeNum);
        if (surahRequestIdRef.current !== requestId) {
          return;
        }

        setSelectedSurah(fullSurah);
        setCachedSurahNumbers(getCachedSurahNumbers());
        void import('./TafsirModal').catch((err) => {
          console.debug('TafsirModal prefetch skipped:', err);
        });

        const startAyah =
          targetAyahNum && targetAyahNum >= 1 && targetAyahNum <= fullSurah.numberOfAyahs
            ? targetAyahNum
            : 1;
        persistReadingProgress(fullSurah, startAyah);

        if (startAyah > 1) {
          scrollToTargetAyah(startAyah, 'smooth');
        } else {
          requestAnimationFrame(() => {
            const mainEl = readerRootRef.current?.closest('main');
            if (mainEl) {
              mainEl.scrollTo({ top: 0, behavior: 'auto' });
              mainEl.scrollTop = 0;
            }
          });
        }
      } catch (err) {
        console.warn('Failed to load surah:', err);
        if (surahRequestIdRef.current === requestId) {
          setSurahLoadErrorMeta(targetMeta);
        }
      } finally {
        if (surahRequestIdRef.current === requestId) {
          setIsLoadingSurah(false);
          setLoadingSurahMeta(null);
        }
      }
    },
    [persistReadingProgress, scrollToTargetAyah]
  );

  useEffect(() => {
    return quranAudioManager.subscribeSurahChange((newSurahNum) => {
      if (selectedSurahRef.current && selectedSurahRef.current.number !== newSurahNum) {
        void handleSelectSurah(newSurahNum);
      }
    });
  }, [handleSelectSurah]);

  useEffect(() => {
    if (initialSurahNumber && initialSurahNumber >= 1 && initialSurahNumber <= 114) {
      handleSelectSurah(initialSurahNumber);
      onConsumedInitialSurah?.();
    }
  }, [initialSurahNumber, handleSelectSurah, onConsumedInitialSurah]);

  const handleBackToList = useCallback(() => {
    surahRequestIdRef.current += 1;
    const mainEl = readerRootRef.current?.closest('main') || document.querySelector('main');
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }
    setSurahLoadErrorMeta(null);
    setActiveTafsirAyah(null);
    setIsSettingsOpen(false);
    setIsReaderSearchOpen(false);
    setReaderSearchQuery('');
    setIsLoadingSurah(false);
    setLoadingSurahMeta(null);
    setSelectedSurah(null);
    setCachedSurahNumbers(getCachedSurahNumbers());
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'auto' });
      mainEl.scrollTop = 0;
    }
  }, []);

  useEffect(() => {
    const handleReset = () => {
      handleBackToList();
    };
    window.addEventListener('ayahpulse:reset-quran-view', handleReset);
    return () => {
      window.removeEventListener('ayahpulse:reset-quran-view', handleReset);
    };
  }, [handleBackToList]);

  // Passive IntersectionObserver reading-progress tracker (does not re-render AyahCards on scroll)
  const isFilteringAyahs = Boolean(selectedSurah && deferredReaderSearch.trim());

  useEffect(() => {
    if (!selectedSurah || isFilteringAyahs || typeof IntersectionObserver === 'undefined') return;
    const rootEl = readerRootRef.current;
    const scrollRoot = rootEl?.closest('main') || null;
    if (!rootEl) return;

    let latestObservedAyah =
      lastRead.surahNum === selectedSurah.number ? lastRead.ayahNum : 1;

    const observer = new IntersectionObserver(
      (entries) => {
        let topMostVisible: number | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const numAttr = Number((entry.target as HTMLElement).dataset.ayahNum);
            if (Number.isFinite(numAttr) && numAttr >= 1) {
              if (topMostVisible === null || numAttr < topMostVisible) {
                topMostVisible = numAttr;
              }
            }
          }
        }
        if (topMostVisible !== null && topMostVisible !== latestObservedAyah) {
          latestObservedAyah = topMostVisible;
          if (progressFlushTimerRef.current) clearTimeout(progressFlushTimerRef.current);
          progressFlushTimerRef.current = setTimeout(() => {
            persistReadingProgress(selectedSurah, latestObservedAyah);
          }, 900);
        }
      },
      {
        root: scrollRoot,
        rootMargin: '-18% 0px -60% 0px',
        threshold: 0.1,
      }
    );

    const nodes = rootEl.querySelectorAll<HTMLElement>('article[data-ayah-num]');
    nodes.forEach((node) => observer.observe(node));

    return () => {
      observer.disconnect();
      if (progressFlushTimerRef.current) {
        clearTimeout(progressFlushTimerRef.current);
        progressFlushTimerRef.current = null;
      }
    };
  }, [selectedSurah, isFilteringAyahs, persistReadingProgress]);

  const handleToggleSurahPlay = useCallback(() => {
    if (!selectedSurah) return;
    quranAudioManager.togglePlayPause(selectedSurah.number);
  }, [selectedSurah]);

  const toggleBookmark = useCallback((surahNumber: number) => {
    setBookmarks((prev) =>
      prev.includes(surahNumber) ? prev.filter((n) => n !== surahNumber) : [...prev, surahNumber]
    );
  }, []);

  const handleCopyAyah = useCallback(
    (ayah: Ayah) => {
      const textToCopy = `${ayah.text}\n\n${ayah.translation}\n(Surah ${selectedSurah?.englishName} - Ayah ${ayah.numberInSurah})`;
      safeCopyToClipboard(textToCopy);
      setCopiedAyahNumber(ayah.number);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedAyahNumber(null), 2000);
    },
    [selectedSurah?.englishName]
  );

  const handleOpenTafsir = useCallback(
    (ayah: Ayah) => {
      if (selectedSurah) {
        persistReadingProgress(selectedSurah, ayah.numberInSurah);
      }
      setActiveTafsirAyah(ayah);
    },
    [selectedSurah, persistReadingProgress]
  );

  const handleReaderTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (
        !selectedSurah ||
        activeTafsirAyah ||
        isLoadingSurah ||
        isSettingsOpen ||
        isReaderSearchOpen ||
        e.touches.length !== 1
      ) {
        swipeStateRef.current = null;
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, input, select, textarea, a')) {
        swipeStateRef.current = null;
        return;
      }
      const touch = e.touches[0];
      swipeStateRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
        blocked: false,
        verticalLocked: false,
      };
    },
    [selectedSurah, activeTafsirAyah, isLoadingSurah, isSettingsOpen, isReaderSearchOpen]
  );

  const handleReaderTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const start = swipeStateRef.current;
      if (!start || start.blocked || start.verticalLocked || !selectedSurah || e.touches.length !== 1) {
        return;
      }
      const touch = e.touches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absY > 18 && absY > absX) {
        start.verticalLocked = true;
        setSwipeHint(null);
        return;
      }

      if (absX >= 52 && absX > absY * 1.6) {
        if (dx < 0 && selectedSurah.number < 114) {
          setSwipeHint('next');
        } else if (dx > 0 && selectedSurah.number > 1) {
          setSwipeHint('prev');
        } else {
          setSwipeHint(null);
        }
      } else {
        setSwipeHint(null);
      }
    },
    [selectedSurah]
  );

  const handleReaderTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const start = swipeStateRef.current;
      swipeStateRef.current = null;
      setSwipeHint(null);

      if (
        !start ||
        start.blocked ||
        start.verticalLocked ||
        !selectedSurah ||
        activeTafsirAyah ||
        isLoadingSurah ||
        isSettingsOpen ||
        isReaderSearchOpen
      ) {
        return;
      }
      if (Date.now() - start.time > 750) return;

      const selectedText =
        typeof window !== 'undefined' ? window.getSelection()?.toString()?.trim() : '';
      if (selectedText) return;

      const touch = e.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absX >= 68 && absX > absY * 1.6) {
        if (dx < 0 && selectedSurah.number < 114) {
          void handleSelectSurah(selectedSurah.number + 1);
        } else if (dx > 0 && selectedSurah.number > 1) {
          void handleSelectSurah(selectedSurah.number - 1);
        }
      }
    },
    [selectedSurah, activeTafsirAyah, isLoadingSurah, isSettingsOpen, isReaderSearchOpen, handleSelectSurah]
  );

  const handleReaderTouchCancel = useCallback(() => {
    swipeStateRef.current = null;
    setSwipeHint(null);
  }, []);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const cachedSet = useMemo(() => new Set(cachedSurahNumbers), [cachedSurahNumbers]);

  const filteredSurahs = useMemo(() => {
    const rawQuery = deferredSearch.trim();
    if (!rawQuery) {
      if (surahFilter === 'Meccan') return ALL_SURAHS_META.filter((s) => s.revelationType === 'Meccan');
      if (surahFilter === 'Medinan') return ALL_SURAHS_META.filter((s) => s.revelationType === 'Medinan');
      if (surahFilter === 'bookmarked') return ALL_SURAHS_META.filter((s) => bookmarkSet.has(s.number));
      return ALL_SURAHS_META;
    }

    const cleanQuery = rawQuery.replace(/^(surah|sura|surat)\s+/i, '').trim();
    const queryToMatch = cleanQuery || rawQuery;
    const lowerQuery = queryToMatch.toLowerCase();
    const arabicQuery = normalizeArabicSearch(queryToMatch);
    const numQuery = normalizeDigits(queryToMatch).replace(/\D/g, '');

    return ALL_SURAHS_META.filter((s) => {
      if (surahFilter === 'Meccan' && s.revelationType !== 'Meccan') return false;
      if (surahFilter === 'Medinan' && s.revelationType !== 'Medinan') return false;
      if (surahFilter === 'bookmarked' && !bookmarkSet.has(s.number)) return false;

      return (
        s.englishName.toLowerCase().includes(lowerQuery) ||
        s.englishNameTranslation.toLowerCase().includes(lowerQuery) ||
        s.name.includes(queryToMatch) ||
        normalizeArabicSearch(s.name).includes(arabicQuery) ||
        (numQuery.length > 0 && s.number.toString() === numQuery)
      );
    });
  }, [deferredSearch, surahFilter, bookmarkSet]);

  const displayedAyahs = useMemo(() => {
    if (!selectedSurah) return [];
    const rawQuery = deferredReaderSearch.trim();
    if (!rawQuery) return selectedSurah.ayahs;

    const lowerQuery = rawQuery.toLowerCase();
    const arabicQuery = normalizeArabicSearch(rawQuery);
    const numQuery = normalizeDigits(rawQuery).replace(/\D/g, '');

    return selectedSurah.ayahs.filter((ayah) => {
      const cleanArabic = getCleanAyahText(ayah.text, selectedSurah.number, ayah.numberInSurah);
      return (
        (numQuery.length > 0 && ayah.numberInSurah.toString() === numQuery) ||
        normalizeArabicSearch(cleanArabic).includes(arabicQuery) ||
        normalizeArabicSearch(ayah.text).includes(arabicQuery) ||
        ayah.translation.toLowerCase().includes(lowerQuery) ||
        Boolean(ayah.transliteration && ayah.transliteration.toLowerCase().includes(lowerQuery))
      );
    });
  }, [selectedSurah, deferredReaderSearch]);

  const handleJumpToAyahFromSearch = useCallback(
    (ayahNumberInSurah: number) => {
      setReaderSearchQuery('');
      setIsReaderSearchOpen(false);
      scrollToTargetAyah(ayahNumberInSurah, 'smooth');
    },
    [scrollToTargetAyah]
  );

  const surahsReadCount = useMemo(
    () => Object.keys(surahProgressMap).length,
    [surahProgressMap]
  );

  const lastReadMeta = useMemo(
    () => ALL_SURAHS_META[lastRead.surahNum - 1] || ALL_SURAHS_META[0],
    [lastRead.surahNum]
  );

  // SURAH LOADING VIEW
  if (isLoadingSurah && loadingSurahMeta && !selectedSurah) {
    const revLabel =
      loadingSurahMeta.revelationType === 'Meccan' ? t('quran.meccan') : t('quran.medinan');
    return (
      <SurahLoadingSkeleton
        meta={loadingSurahMeta}
        onBack={handleBackToList}
        backLabel={t('quran.backToList')}
        loadingTitle={t('quran.loadingSurahTitle', { surah: loadingSurahMeta.englishName })}
        loadingDesc={t('quran.loadingSurahDesc')}
        ayahsLabel={t('quran.ayahsCount', { count: num(loadingSurahMeta.numberOfAyahs) })}
        revelationLabel={revLabel}
      />
    );
  }

  // DEDICATED TAFSIR PAGE VIEW
  if (selectedSurah && activeTafsirAyah) {
    const closeTafsirPage = () => {
      const targetAyahNum = activeTafsirAyah.numberInSurah;
      setActiveTafsirAyah(null);
      if (targetAyahNum > 1) {
        scrollToTargetAyah(targetAyahNum, 'auto');
      }
    };

    return (
      <ErrorBoundary
        resetKey={activeTafsirAyah.number}
        fallback={
          <div className="flex-1 pb-4 sm:pb-6 pt-safe-top px-4 sm:px-6 max-w-2xl mx-auto w-full space-y-4 animate-fadeIn">
            <div className="flex items-center gap-2.5 pb-3 border-b theme-border">
              <button
                type="button"
                onClick={closeTafsirPage}
                className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl theme-surface-interactive border cursor-pointer"
                aria-label={t('quran.closeTafsir')}
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="font-bold text-base theme-text-primary truncate">
                {t('quran.tafsirTitle', { num: num(activeTafsirAyah.numberInSurah) })}
              </h2>
            </div>
            <div className="theme-surface border rounded-2xl p-6 text-center space-y-4">
              <p className="text-xs sm:text-sm theme-text-muted leading-relaxed">
                {t('quran.tafsirOffline')}
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTafsirAyah({ ...activeTafsirAyah })}
                  className="min-h-[44px] px-4 py-2 theme-accent-bg font-bold rounded-xl text-xs cursor-pointer"
                >
                  {t('quran.retry')}
                </button>
                <button
                  type="button"
                  onClick={closeTafsirPage}
                  className="min-h-[44px] px-4 py-2 theme-surface border font-semibold rounded-xl text-xs cursor-pointer"
                >
                  {t('quran.closeTafsir')}
                </button>
              </div>
            </div>
          </div>
        }
      >
        <Suspense
          fallback={
            <div className="flex-1 pb-4 sm:pb-6 pt-safe-top px-4 sm:px-6 max-w-3xl mx-auto w-full space-y-4 animate-fadeIn">
              <div className="flex items-center gap-2.5 pb-3 border-b theme-border">
                <button
                  type="button"
                  onClick={closeTafsirPage}
                  className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl theme-surface-interactive border cursor-pointer"
                  aria-label={t('quran.closeTafsir')}
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <p className="text-xs font-semibold theme-text-muted truncate">
                    {selectedSurah.englishName} · {selectedSurah.name}
                  </p>
                  <h2 className="font-bold text-sm sm:text-base theme-text-primary truncate">
                    {t('quran.tafsirTitle', { num: num(activeTafsirAyah.numberInSurah) })}
                  </h2>
                </div>
              </div>
              <div
                aria-busy="true"
                aria-label={t('quran.loadingTafsir')}
                className="space-y-4"
              >
                <div className="theme-surface border rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col items-end gap-2">
                    <div className="h-6 w-11/12 rounded-lg skeleton-shimmer" />
                    <div className="h-6 w-2/3 rounded-lg skeleton-shimmer" />
                  </div>
                  <div className="h-4 w-5/6 rounded-md skeleton-shimmer" />
                </div>

                <div className="theme-surface border rounded-2xl p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold theme-accent-text">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>{t('quran.loadingTafsir')}</span>
                  </div>
                  <div className="space-y-2.5">
                    <div className="h-4 w-2/5 rounded-lg skeleton-shimmer" />
                    <div className="h-3.5 w-full rounded-lg skeleton-shimmer" />
                    <div className="h-3.5 w-11/12 rounded-lg skeleton-shimmer" />
                    <div className="h-3.5 w-4/5 rounded-lg skeleton-shimmer" />
                  </div>
                  <div className="h-14 w-full rounded-xl skeleton-shimmer" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-full rounded-lg skeleton-shimmer" />
                    <div className="h-3.5 w-5/6 rounded-lg skeleton-shimmer" />
                  </div>
                </div>
              </div>
            </div>
          }
        >
          <LazyTafsirModal
            ayah={activeTafsirAyah}
            surah={selectedSurah}
            cleanArabicText={getCleanAyahText(
              activeTafsirAyah.text,
              selectedSurah.number,
              activeTafsirAyah.numberInSurah
            )}
            onClose={closeTafsirPage}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  // READER VIEW
  if (selectedSurah) {
    const isBookmarked = bookmarkSet.has(selectedSurah.number);
    const revelationLabel =
      selectedSurah.revelationType === 'Meccan' ? t('quran.meccan') : t('quran.medinan');
    const prevMeta = selectedSurah.number > 1 ? ALL_SURAHS_META[selectedSurah.number - 2] : null;
    const nextMeta = selectedSurah.number < 114 ? ALL_SURAHS_META[selectedSurah.number] : null;
    const currentReaderAyah =
      lastRead.surahNum === selectedSurah.number
        ? Math.min(selectedSurah.numberOfAyahs, Math.max(1, lastRead.ayahNum))
        : 1;

    return (
      <div
        ref={readerRootRef}
        onTouchStart={handleReaderTouchStart}
        onTouchMove={handleReaderTouchMove}
        onTouchEnd={handleReaderTouchEnd}
        onTouchCancel={handleReaderTouchCancel}
        style={{ touchAction: 'pan-y' }}
        className="flex-1 pb-4 sm:pb-6 pt-0 px-3 sm:px-6 space-y-4 animate-fadeIn max-w-4xl mx-auto w-full relative"
      >
        {/* Horizontal Swipe Direction Hint */}
        {swipeHint && (swipeHint === 'next' ? nextMeta : prevMeta) && (
          <div
            aria-live="polite"
            className={`fixed top-1/2 -translate-y-1/2 z-40 pointer-events-none theme-accent-bg px-3.5 py-2 rounded-2xl shadow-lg flex items-center gap-1.5 text-xs font-bold ${
              swipeHint === 'next' ? 'right-3' : 'left-3'
            }`}
          >
            {swipeHint === 'prev' && <ChevronLeft className="w-4 h-4 shrink-0" />}
            <span>{swipeHint === 'next' ? nextMeta!.englishName : prevMeta!.englishName}</span>
            {swipeHint === 'next' && <ChevronRight className="w-4 h-4 shrink-0" />}
          </div>
        )}

        {/* Compact Sticky Reader Header */}
        <div
          ref={stickyHeaderRef}
          className="border-b theme-border sticky top-0 theme-nav backdrop-blur-md z-30 -mx-3 sm:-mx-6 px-3 sm:px-6 pt-safe-compact pb-2.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={handleBackToList}
                className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center shrink-0 cursor-pointer"
                title={t('quran.backToList')}
                aria-label={t('quran.backToList')}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="font-display text-lg sm:text-xl font-bold theme-text-primary truncate leading-tight">
                    {selectedSurah.englishName}
                  </h2>
                  <span
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-sm sm:text-base theme-text-arabic font-normal shrink-0"
                  >
                    {selectedSurah.name}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs theme-text-muted truncate tabular-nums">
                  {selectedSurah.englishNameTranslation} · {revelationLabel} ·{' '}
                  {t('quran.readingAyah', {
                    current: num(currentReaderAyah),
                    total: num(selectedSurah.numberOfAyahs),
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsReaderSearchOpen((prev) => {
                    const next = !prev;
                    if (next) setIsSettingsOpen(false);
                    return next;
                  });
                }}
                aria-expanded={isReaderSearchOpen}
                className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                  isReaderSearchOpen || readerSearchQuery.trim()
                    ? 'theme-accent-soft'
                    : 'theme-surface-interactive theme-text-secondary'
                }`}
                title={t('quran.searchAyahs')}
                aria-label={t('quran.searchAyahs')}
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsSettingsOpen((prev) => {
                    const next = !prev;
                    if (next) setIsReaderSearchOpen(false);
                    return next;
                  });
                }}
                aria-expanded={isSettingsOpen}
                className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                  isSettingsOpen
                    ? 'theme-accent-soft'
                    : 'theme-surface-interactive theme-text-secondary'
                }`}
                title={t('quran.readingSettings')}
                aria-label={t('quran.readingSettings')}
              >
                <Sliders className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setAudioModalTab('reciters')}
                className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border theme-surface-interactive theme-text-secondary flex items-center justify-center transition-colors duration-150 cursor-pointer"
                title={t('quran.recitersAndDownloads')}
                aria-label={t('quran.recitersAndDownloads')}
              >
                <Headphones className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => toggleBookmark(selectedSurah.number)}
                className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                  isBookmarked ? 'theme-accent-soft' : 'theme-surface-interactive theme-text-muted'
                }`}
                title={isBookmarked ? t('quran.bookmarked') : t('quran.bookmarkSurah')}
                aria-label={isBookmarked ? t('quran.bookmarked') : t('quran.bookmarkSurah')}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>

              {(() => {
                const isThisSurahActive = audioState.surahNumber === selectedSurah.number;
                const isThisPlaying = isThisSurahActive && audioState.isPlaying;
                const isThisBuffering = isThisSurahActive && audioState.isBuffering;
                return (
                  <button
                    type="button"
                    onClick={handleToggleSurahPlay}
                    className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                      isThisPlaying
                        ? 'theme-accent-bg border-transparent'
                        : 'theme-surface-interactive theme-text-primary'
                    }`}
                    title={isThisPlaying ? t('quran.pauseRecitation') : t('quran.playRecitation')}
                    aria-label={
                      isThisPlaying ? t('quran.pauseRecitation') : t('quran.playRecitation')
                    }
                  >
                    {isThisBuffering ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isThisPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </button>
                );
              })()}
            </div>
          </div>

          {/* Collapsible In-Surah Ayah Search Panel */}
          {isReaderSearchOpen && (
            <div className="theme-surface border rounded-2xl p-2.5 sm:p-3 space-y-2 shadow-sm animate-fadeIn">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 theme-accent-text pointer-events-none" />
                <input
                  type="text"
                  inputMode="search"
                  placeholder={t('quran.searchAyahPlaceholder')}
                  aria-label={t('quran.searchAyahs')}
                  value={readerSearchQuery}
                  onChange={(e) => setReaderSearchQuery(e.target.value)}
                  className="w-full min-h-[44px] theme-subtle border rounded-xl pl-10 pr-11 py-2 text-sm theme-text-primary placeholder:theme-text-muted focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
                {readerSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setReaderSearchQuery('')}
                    aria-label={t('quran.clearSearch')}
                    title={t('quran.clearSearch')}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center theme-text-muted hover:theme-text-primary rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {deferredReaderSearch.trim() && (
                <div className="flex justify-end px-1">
                  <span className="text-xs font-semibold theme-accent-text tabular-nums">
                    {t('quran.matchesCount', { count: num(displayedAyahs.length) })}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Collapsible Compact Reading Settings Panel */}
          {isSettingsOpen && (
            <div className="theme-surface border rounded-2xl p-3 sm:p-3.5 space-y-3 shadow-sm animate-fadeIn">
              {/* Arabic Font Size */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold theme-text-secondary">
                  {t('quran.arabicSize')}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFontSize(Math.max(16, fontSize - 2))}
                    disabled={fontSize <= 16}
                    className="min-w-[40px] min-h-[40px] rounded-xl theme-subtle border flex items-center justify-center cursor-pointer disabled:opacity-35"
                    title={t('quran.decreaseFont')}
                    aria-label={t('quran.decreaseFont')}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold theme-text-primary tabular-nums min-w-[42px] text-center">
                    {num(fontSize)}px
                  </span>
                  <button
                    type="button"
                    onClick={() => setFontSize(Math.min(34, fontSize + 2))}
                    disabled={fontSize >= 34}
                    className="min-w-[40px] min-h-[40px] rounded-xl theme-subtle border flex items-center justify-center cursor-pointer disabled:opacity-35"
                    title={t('quran.increaseFont')}
                    aria-label={t('quran.increaseFont')}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Visibility Toggles & Layout Preference */}
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t theme-border">
                <button
                  type="button"
                  role="switch"
                  aria-checked={readingPrefs.showTranslation}
                  onClick={() =>
                    setReadingPrefs((prev) => ({
                      ...prev,
                      showTranslation: !prev.showTranslation,
                    }))
                  }
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    readingPrefs.showTranslation
                      ? 'theme-accent-soft'
                      : 'theme-subtle theme-text-muted'
                  }`}
                >
                  <span className="truncate">{t('quran.bengaliTranslation')}</span>
                  {readingPrefs.showTranslation && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={readingPrefs.showTransliteration}
                  onClick={() =>
                    setReadingPrefs((prev) => ({
                      ...prev,
                      showTransliteration: !prev.showTransliteration,
                    }))
                  }
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    readingPrefs.showTransliteration
                      ? 'theme-accent-soft'
                      : 'theme-subtle theme-text-muted'
                  }`}
                >
                  <span className="truncate">{t('quran.transliteration')}</span>
                  {readingPrefs.showTransliteration && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>

                <div className="xs:col-span-2 sm:col-span-1 flex items-center p-1 rounded-xl theme-subtle border gap-1">
                  <button
                    type="button"
                    onClick={() => setReadingPrefs((prev) => ({ ...prev, layoutMode: 'cards' }))}
                    className={`flex-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      readingPrefs.layoutMode === 'cards'
                        ? 'theme-surface theme-text-primary shadow-2xs'
                        : 'theme-text-muted'
                    }`}
                  >
                    <LayoutList className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('quran.layoutCards')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadingPrefs((prev) => ({ ...prev, layoutMode: 'compact' }))}
                    className={`flex-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      readingPrefs.layoutMode === 'compact'
                        ? 'theme-surface theme-text-primary shadow-2xs'
                        : 'theme-text-muted'
                    }`}
                  >
                    <Rows3 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('quran.layoutCompact')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* QuranicAudio Singleton Surah Player */}
        <SurahAudioBar
          onOpenAudioModal={(tab) => setAudioModalTab(tab)}
          onJumpToSurah={(surahNum) => {
            if (surahNum !== selectedSurah.number) {
              void handleSelectSurah(surahNum);
            }
          }}
          num={num}
        />

        {/* Audio Playback Error Banner */}
        {audioState.errorMessage && (
          <div className="bg-amber-50 border border-amber-300 text-amber-950 px-4 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs">
            <span className="font-medium flex-1">{audioState.errorMessage}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => quranAudioManager.retry()}
                className="min-h-[40px] px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('quran.retryAudio')}</span>
              </button>
              <button
                type="button"
                onClick={() => quranAudioManager.closePlayer()}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Offline Partial Surah Warning Banner */}
        {selectedSurah.isPartial && (
          <div className="bg-amber-50 border border-amber-300 text-amber-950 px-4 py-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="font-medium leading-relaxed">{t('quran.offlinePartial')}</span>
            <button
              type="button"
              onClick={() => void handleSelectSurah(selectedSurah.number)}
              className="min-h-[40px] px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('quran.retry')}</span>
            </button>
          </div>
        )}

        {/* Ornate Surah Banner Arch */}
        {!isFilteringAyahs && (
          <SurahBannerArch
            arabicName={selectedSurah.name}
            englishName={selectedSurah.englishName}
            subtitle={`${selectedSurah.englishNameTranslation} · ${revelationLabel} · ${t('quran.ayahsCount', {
              count: num(selectedSurah.numberOfAyahs),
            })}`}
          />
        )}

        {/* Bismillah Header (omitted for Al-Fatihah 1, At-Tawbah 9, and active Ayah search results) */}
        {!isFilteringAyahs && selectedSurah.number !== 1 && selectedSurah.number !== 9 && (
          <div className="text-center py-5 px-4 theme-light-card rounded-3xl border border-[#d6c69e] shadow-xs">
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic text-2xl sm:text-3xl theme-light-card-text font-normal leading-[2.1] py-1"
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
            {readingPrefs.showTranslation && (
              <span
                dir="ltr"
                lang="bn"
                className="font-bengali text-xs sm:text-sm theme-light-card-accent font-semibold mt-1.5 block leading-[1.75]"
              >
                {t('quran.bismillahMeaning')}
              </span>
            )}
          </div>
        )}

        {/* Ayahs List */}
        {displayedAyahs.length === 0 ? (
          <div className="text-center py-10 theme-surface border rounded-2xl p-6 space-y-3">
            <Search className="w-8 h-8 theme-accent-text mx-auto opacity-60" />
            <p className="text-sm font-bold theme-text-primary">{t('quran.noAyahsMatch')}</p>
            <button
              type="button"
              onClick={() => setReaderSearchQuery('')}
              className="min-h-[40px] px-4 py-2 rounded-xl theme-accent-soft border text-xs font-bold cursor-pointer"
            >
              {t('quran.clearSearch')}
            </button>
          </div>
        ) : (
          <div
            className={
              readingPrefs.layoutMode === 'compact'
                ? 'theme-surface border rounded-2xl px-4 sm:px-6 divide-y-0'
                : 'space-y-3.5'
            }
          >
            {displayedAyahs.map((ayah) => (
              <AyahCard
                key={ayah.number}
                ayah={ayah}
                surahNumber={selectedSurah.number}
                fontSize={fontSize}
                showTranslation={readingPrefs.showTranslation}
                showTransliteration={readingPrefs.showTransliteration}
                layoutMode={readingPrefs.layoutMode}
                isCopied={copiedAyahNumber === ayah.number}
                juzLabel={t('quran.juzNum', { num: num(ayah.juz) })}
                copyAyahLabel={t('quran.copyAyah')}
                copiedLabel={t('quran.copiedAyah')}
                tafsirLabel={t('quran.tafsir')}
                ayahNumFormatted={num(ayah.numberInSurah)}
                jumpToAyahLabel={isFilteringAyahs ? t('quran.jumpToAyah') : undefined}
                onJumpToAyah={isFilteringAyahs ? handleJumpToAyahFromSearch : undefined}
                onCopyAyah={handleCopyAyah}
                onOpenTafsir={handleOpenTafsir}
              />
            ))}
          </div>
        )}

        {/* Previous / Next Surah Footer Navigation */}
        <div className="pt-2 flex items-center justify-between gap-2.5">
          {prevMeta ? (
            <button
              type="button"
              onClick={() => void handleSelectSurah(prevMeta.number)}
              className="flex-1 min-h-[52px] px-3.5 py-2.5 theme-surface-interactive border rounded-2xl flex items-center gap-2 text-left cursor-pointer min-w-0"
            >
              <ChevronLeft className="w-4 h-4 theme-accent-text shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] font-semibold theme-text-muted">
                  {t('quran.prevSurah')}
                </span>
                <span className="block text-xs sm:text-sm font-bold theme-text-primary truncate tabular-nums">
                  {num(prevMeta.number)}. {prevMeta.englishName}
                </span>
              </div>
            </button>
          ) : (
            <div className="flex-1" />
          )}

          {nextMeta ? (
            <button
              type="button"
              onClick={() => void handleSelectSurah(nextMeta.number)}
              className="flex-1 min-h-[52px] px-3.5 py-2.5 theme-surface-interactive border rounded-2xl flex items-center justify-end gap-2 text-right cursor-pointer min-w-0"
            >
              <div className="min-w-0">
                <span className="block text-[11px] font-semibold theme-text-muted">
                  {t('quran.nextSurah')}
                </span>
                <span className="block text-xs sm:text-sm font-bold theme-text-primary truncate tabular-nums">
                  {num(nextMeta.number)}. {nextMeta.englishName}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 theme-accent-text shrink-0" />
            </button>
          ) : (
            <div className="flex-1" />
          )}
        </div>

        {/* Sticky Reader Quick Action Bar (Font / Translation / Share / Bookmark) */}
        <div className="sticky bottom-2 z-20 rounded-2xl theme-nav backdrop-blur-md border theme-border px-2 py-1.5 shadow-lg grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => {
              setIsSettingsOpen((prev) => !prev);
              setIsReaderSearchOpen(false);
              const mainEl = readerRootRef.current?.closest('main');
              if (mainEl) mainEl.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
              isSettingsOpen ? 'theme-accent-soft' : 'theme-text-secondary hover:theme-text-primary'
            }`}
          >
            <Type className="w-4 h-4" />
            <span>Font</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setReadingPrefs((prev) => ({
                ...prev,
                showTranslation: !prev.showTranslation,
              }))
            }
            className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
              readingPrefs.showTranslation
                ? 'theme-accent-text'
                : 'theme-text-muted hover:theme-text-primary'
            }`}
          >
            <Languages className="w-4 h-4" />
            <span>Translation</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const targetAyah =
                selectedSurah.ayahs.find((a) => a.numberInSurah === currentReaderAyah) ||
                selectedSurah.ayahs[0];
              if (!targetAyah) return;
              const shareText = `${targetAyah.text}\n\n${targetAyah.translation}\n— Surah ${selectedSurah.englishName} (${selectedSurah.number}:${targetAyah.numberInSurah})`;
              if (typeof navigator !== 'undefined' && navigator.share) {
                navigator
                  .share({
                    title: `Surah ${selectedSurah.englishName} · Ayah ${targetAyah.numberInSurah}`,
                    text: shareText,
                  })
                  .catch(() => safeCopyToClipboard(shareText));
              } else {
                handleCopyAyah(targetAyah);
              }
            }}
            className="min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold theme-text-secondary hover:theme-text-primary cursor-pointer transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>{copiedAyahNumber !== null ? 'Copied' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleBookmark(selectedSurah.number)}
            className={`min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
              isBookmarked ? 'theme-accent-text' : 'theme-text-secondary hover:theme-text-primary'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            <span>Bookmark</span>
          </button>
        </div>

        {audioModalTab && (
          <QuranAudioModal
            initialTab={audioModalTab}
            onClose={() => setAudioModalTab(null)}
            onSelectAndPlaySurah={(surahNum) => {
              setAudioModalTab(null);
              void handleSelectSurah(surahNum);
              void quranAudioManager.playSurah(surahNum, { resumePositionSec: 0 });
            }}
          />
        )}
      </div>
    );
  }

  // QURAN HOME / CATALOG VIEW
  return (
    <div className="relative flex-1 w-full flex flex-col bg-[#E6EEF5] overflow-hidden animate-fadeIn">
      {/* Luminous Morning Mosque Sky Backdrop */}
      <MorningMosqueBackdrop className="absolute inset-x-0 top-0 w-full h-[calc(350px+env(safe-area-inset-top,0px))] sm:h-[calc(390px+env(safe-area-inset-top,0px))] object-cover" />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-safe-top pb-6 sm:pb-8 space-y-3">
        {surahLoadErrorMeta && (
          <div
            role="alert"
            className="bg-amber-50/95 backdrop-blur-md border border-amber-300 text-amber-950 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-xs shadow-sm"
          >
            <span className="font-medium flex-1">
              Unable to open Surah {surahLoadErrorMeta.englishName} right now. Please check your connection and try again.
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleSelectSurah(surahLoadErrorMeta.number)}
                className="min-h-[40px] px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('quran.retry')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSurahLoadErrorMeta(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Top Header matching Uploaded Design */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onBack?.()}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
          >
            <div className="w-11 h-11 rounded-[14px] overflow-hidden bg-white/88 border border-white/95 shadow-[0_4px_14px_rgba(14,55,40,0.12)] shrink-0">
              <img
                src="/pwa-192x192.png"
                alt="AyahPulse"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-[22px] sm:text-2xl font-bold tracking-tight text-[#111E18] leading-none truncate">
                AyahPulse
              </h1>
              <p className="text-[12px] text-[#354B40] font-medium mt-1 leading-none truncate">
                Quran · Hadith · Tools
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              catalogSearchInputRef.current?.focus();
              catalogSearchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="w-11 h-11 rounded-2xl bg-white/68 hover:bg-white/90 backdrop-blur-md border border-white/85 text-[#111E18] flex items-center justify-center cursor-pointer shadow-[0_4px_14px_rgba(14,55,40,0.07)] transition-colors shrink-0"
            aria-label={t('quran.searchSurah')}
            title={t('quran.searchSurah')}
          >
            <Search className="w-5 h-5 text-[#084B2E]" strokeWidth={2} />
          </button>
        </header>

        {/* Al-Quran Frosted Glass Hero Card with Open Rehal Quran */}
        <button
          type="button"
          onClick={() => void handleSelectSurah(lastReadMeta.number, lastRead.ayahNum)}
          className="w-full text-left rounded-[24px] px-4 py-3.5 sm:px-5 sm:py-4 bg-white/56 hover:bg-white/68 backdrop-blur-xl border border-white/82 shadow-[0_10px_28px_rgba(14,55,40,0.08)] flex items-center justify-between gap-3 cursor-pointer transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <BookOpen className="w-8 h-8 text-[#0A5A38] shrink-0" strokeWidth={1.85} />
            <div className="min-w-0">
              <h2 className="font-display text-[24px] sm:text-[28px] font-bold text-[#111E18] tracking-tight leading-none truncate">
                {t('quran.title')}
              </h2>
              <p className="text-[12.5px] font-medium text-[#2C4236] mt-1 tabular-nums truncate">
                {num(surahsReadCount)} / {num(114)} {surahsReadCount === 1 ? 'Surah' : 'Surahs'} started
              </p>
            </div>
          </div>

          <RehalOpenQuranHeroArt className="w-28 sm:w-36 h-20 sm:h-24 -my-3 shrink-0" />
        </button>

        {/* Always-visible Quick Surah Search Bar (Name or Number) */}
        <div className="relative w-full space-y-1.5">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[#0A5A38] pointer-events-none" />
            <input
              ref={catalogSearchInputRef}
              type="text"
              inputMode="search"
              placeholder="Search Surah by name or number (e.g. 18, Kahf, البقرة)..."
              aria-label={t('quran.searchSurah')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[46px] bg-white/88 hover:bg-white/95 focus:bg-white backdrop-blur-md border border-white/95 rounded-2xl pl-10.5 pr-11 py-2.5 text-sm text-[#111E18] placeholder:text-[#4D6257] focus:outline-none focus:ring-2 focus:ring-[#0A5A38] shadow-[0_3px_12px_rgba(14,55,40,0.06)] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  catalogSearchInputRef.current?.focus();
                }}
                aria-label={t('quran.clearSearch')}
                title={t('quran.clearSearch')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#4D6257] hover:text-[#111E18] rounded-xl cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {searchQuery.trim() && (
            <div className="flex items-center justify-between px-2 pt-0.5 text-[11.5px] font-semibold text-[#2D4538]">
              <span>
                {filteredSurahs.length === 1
                  ? '1 Surah found'
                  : `${filteredSurahs.length} Surahs found`}
              </span>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[#0A5A38] hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {audioState.errorMessage && (
          <div className="bg-amber-50/95 backdrop-blur-md border border-amber-300 text-amber-950 px-4 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs">
            <span className="font-medium flex-1">{audioState.errorMessage}</span>
            <button
              type="button"
              onClick={() => quranAudioManager.retry()}
              className="min-h-[36px] px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('quran.retryAudio')}</span>
            </button>
          </div>
        )}

        {/* Filter Pill Row: All Surahs | Makki | Madani | Bookmarked */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
          {[
            { id: 'all' as const, label: 'All Surahs' },
            { id: 'Meccan' as const, label: 'Makki' },
            { id: 'Medinan' as const, label: 'Madani' },
            { id: 'bookmarked' as const, label: 'Bookmarked' },
          ].map((pill) => {
            const isActive = surahFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setSurahFilter(pill.id)}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
                  isActive
                    ? 'bg-[#0A5A38] text-white border-transparent shadow-[0_4px_12px_rgba(10,90,56,0.22)]'
                    : 'bg-white/82 hover:bg-white border-white/95 text-[#13221B] shadow-[0_3px_10px_rgba(14,55,40,0.05)]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Surahs List / Grid */}
        {filteredSurahs.length === 0 ? (
          <div className="text-center py-12 bg-white/80 backdrop-blur-md border border-white/95 rounded-[22px] p-6 space-y-3 shadow-xs">
            <img
              src="/pwa-192x192.png"
              alt="AyahPulse"
              className="w-12 h-12 rounded-[14px] object-contain mx-auto shadow-xs"
            />
            <div>
              <h4 className="text-sm font-bold text-[#111E18]">{t('quran.noSurahsFound')}</h4>
              <p className="text-xs text-[#4D6257] mt-1 max-w-sm mx-auto">
                {t('quran.tryDifferentSearch')}
              </p>
            </div>
            {(searchQuery.trim() || surahFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSurahFilter('all');
                }}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[#0A5A38] text-white text-xs font-bold cursor-pointer"
              >
                {t('quran.clearSearch')}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredSurahs.map((surah) => {
              const isBookmarked = bookmarkSet.has(surah.number);
              const isLastRead = lastRead.surahNum === surah.number;
              const isCached = cachedSet.has(surah.number);
              const isAudioDownloaded = quranAudioManager.isSurahDownloaded(
                surah.number,
                audioState.reciterId
              );
              const revLabel =
                surah.revelationType === 'Meccan' ? t('quran.meccan') : t('quran.medinan');

              return (
                <div
                  key={surah.number}
                  className={`rounded-[20px] bg-white/80 hover:bg-white/95 backdrop-blur-md border border-white/95 flex items-stretch justify-between shadow-[0_4px_14px_rgba(14,55,40,0.05)] overflow-hidden transition-all duration-150 ${
                    isLastRead ? 'ring-1.5 ring-[#0A5A38]/45' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      void handleSelectSurah(
                        surah.number,
                        isLastRead && lastRead.ayahNum > 1 ? lastRead.ayahNum : undefined
                      )
                    }
                    className="flex-1 min-w-0 min-h-[70px] px-3.5 py-2.5 pr-1.5 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#0A5A38] text-white flex items-center justify-center font-bold text-[13px] shrink-0 tabular-nums shadow-xs">
                        {num(surah.number)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-[15px] text-[#111E18] truncate">
                            {surah.englishName}
                          </h3>
                          {isAudioDownloaded && (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#0A5A38] shrink-0"
                              aria-label={t('quran.downloaded')}
                            />
                          )}
                        </div>
                        <p className="text-[11.5px] font-medium text-[#0A5A38] truncate mt-0.5 tabular-nums">
                          {surah.englishNameTranslation} · {revLabel} ·{' '}
                          {t('quran.ayahsCount', { count: num(surah.numberOfAyahs) })}
                          {isCached ? ` · ${t('quran.cachedOffline')}` : ''}
                        </p>
                      </div>
                    </div>

                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-[17px] sm:text-[18px] text-[#111E18] font-normal shrink-0"
                    >
                      {surah.name}
                    </span>
                  </button>

                  <div className="flex items-center gap-0.5 pr-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(surah.number)}
                      className={`min-w-[34px] min-h-[40px] w-8.5 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors duration-150 ${
                        isBookmarked
                          ? 'text-[#0A5A38]'
                          : 'text-[#314A3E] hover:text-[#0A5A38]'
                      }`}
                      title={
                        isBookmarked ? t('hadith.removeBookmark') : t('quran.bookmarkSurah')
                      }
                      aria-label={
                        isBookmarked ? t('hadith.removeBookmark') : t('quran.bookmarkSurah')
                      }
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                    <ChevronRight className="w-4 h-4 text-[#314A3E] pointer-events-none" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuranTab;
