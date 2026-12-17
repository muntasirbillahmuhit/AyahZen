/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Calendar,
  ChevronRight,
  Flame,
  BookOpen,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Check,
  Volume2,
  Clock,
  Compass,
  LayoutGrid,
  Play,
  Pause,
  Loader2,
  Wrench,
} from 'lucide-react';
import {
  PrayerTimeData,
  UserSettings,
  PrayerTrackerState,
  TabType,
  LastReadProgress,
  HeaderDateMode,
} from '../types';
import {
  formatCountdownToTime,
  getNextPrayer,
  getWallClockInTimeZone,
} from '../utils/prayerTimes';
import { calculatePrayerStreak } from '../utils/prayerStreak';
import { gregorianToHijri } from '../utils/hijri';
import { useI18n } from '../i18n';
import { safeStorage, safeVibrate } from '../utils/storage';
import { loadScriptFonts, prefetchTabChunk } from '../utils/fontLoader';
import {
  MorningMosqueBackdrop,
  NextPrayerMosqueArt,
  RehalQuranArt,
} from './CelestialArt';
import { quranAudioManager, useQuranAudio } from '../services/quranAudioManager';

interface HomeTabProps {
  prayerTimes: PrayerTimeData;
  settings: UserSettings;
  setActiveTab: (tab: TabType) => void;
  onOpenLastReadSurah?: (surahNum: number) => void;
  prayerTracker: PrayerTrackerState;
  toggleTracker: (prayer: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', targetDateStr?: string) => void;
  currentDateStr?: string;
  headerDateMode?: HeaderDateMode;
  onToggleHeaderDateMode?: () => void;
}

function formatTime12h(timeStr?: string): string {
  if (!timeStr) return '';
  const trimmed = timeStr.trim();
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    const h = match12[1].padStart(2, '0');
    return `${h}:${match12[2]} ${match12[3].toUpperCase()}`;
  }
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})/);
  if (!match24) return trimmed;
  const rawHour = parseInt(match24[1], 10);
  const mins = parseInt(match24[2], 10);
  if (!Number.isFinite(rawHour) || !Number.isFinite(mins)) return trimmed;
  const h = ((rawHour % 24) + 24) % 24;
  const isPM = h >= 12;
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${String(displayH).padStart(2, '0')}:${String(Math.max(0, Math.min(59, mins))).padStart(2, '0')} ${isPM ? 'PM' : 'AM'}`;
}

const CountdownClock = React.memo<{
  targetTimeStr: string;
  timeZone?: string;
  onPrayerBoundaryCheck?: () => void;
}>(({ targetTimeStr, timeZone, onPrayerBoundaryCheck }) => {
  const [countdown, setCountdown] = useState(() =>
    formatCountdownToTime(targetTimeStr, new Date(), timeZone)
  );

  useEffect(() => {
    const sync = () => {
      const next = formatCountdownToTime(targetTimeStr, new Date(), timeZone);
      setCountdown(next);
      if (next === '00:00:00' && onPrayerBoundaryCheck) {
        onPrayerBoundaryCheck();
      }
    };
    sync();
    const timer = setInterval(sync, 1000);
    return () => clearInterval(timer);
  }, [targetTimeStr, timeZone, onPrayerBoundaryCheck]);

  return (
    <div className="text-[36px] sm:text-[42px] font-extrabold text-[#111E18] tracking-tight leading-none tabular-nums mt-0.5">
      {countdown}
    </div>
  );
});

CountdownClock.displayName = 'CountdownClock';

const MosqueOutlineIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2.5c.7 1.3 1.3 2.1 2.2 2.9 1.6 1.3 2.8 2.8 2.8 4.9V12h1.5V8.8l1-.8 1 .8V12H22v9.5H2V12h1.5V8.8l1-.8 1 .8V12H7v-1.7c0-2.1 1.2-3.6 2.8-4.9.9-.8 1.5-1.6 2.2-2.9Zm-2 17h4v-3.5a2 2 0 1 0-4 0v3.5Zm-4.5 0H7v-3a1 1 0 0 0-2 0v3h.5Zm11.5 0h1.5v-3a1 1 0 0 0-2 0v3H17Z" />
  </svg>
);

const RubElHizbIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="5"
      y="5"
      width="14"
      height="14"
      rx="1.5"
      stroke="#0A5A38"
      strokeWidth="1.7"
    />
    <rect
      x="5"
      y="5"
      width="14"
      height="14"
      rx="1.5"
      transform="rotate(45 12 12)"
      stroke="#0A5A38"
      strokeWidth="1.7"
    />
    <path
      d="M12 8.2l1.1 2.4 2.6.3-1.9 1.8.5 2.5-2.3-1.3-2.3 1.3.5-2.5-1.9-1.8 2.6-.3L12 8.2Z"
      fill="#F3C94C"
      stroke="#0A5A38"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
  </svg>
);

const TasbihBeadsIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="4.2" r="1.2" fill="currentColor" />
    <circle cx="15.8" cy="5.3" r="1.2" fill="currentColor" />
    <circle cx="18.2" cy="8.4" r="1.2" fill="currentColor" />
    <circle cx="18.2" cy="12.2" r="1.2" fill="currentColor" />
    <circle cx="15.8" cy="15.3" r="1.2" fill="currentColor" />
    <circle cx="8.2" cy="5.3" r="1.2" fill="currentColor" />
    <circle cx="5.8" cy="8.4" r="1.2" fill="currentColor" />
    <circle cx="5.8" cy="12.2" r="1.2" fill="currentColor" />
    <circle cx="8.2" cy="15.3" r="1.2" fill="currentColor" />
    <circle cx="12" cy="17.2" r="1.5" fill="currentColor" />
    <path d="M12 18.7v3.2" strokeLinecap="round" />
  </svg>
);

export const HomeTab: React.FC<HomeTabProps> = ({
  prayerTimes,
  settings,
  setActiveTab,
  onOpenLastReadSurah,
  prayerTracker,
  toggleTracker,
  currentDateStr,
  headerDateMode: headerDateModeProp,
  onToggleHeaderDateMode,
}) => {
  const { t, num } = useI18n();
  const audioState = useQuranAudio();
  const todayDateStr = currentDateStr || new Date().toDateString();
  const [localDateMode, setLocalDateMode] = useState<HeaderDateMode>('gregorian');
  const dateMode = headerDateModeProp ?? localDateMode;

  const handleToggleDateMode = () => {
    if (onToggleHeaderDateMode) {
      onToggleHeaderDateMode();
    } else {
      setLocalDateMode((prev) => (prev === 'gregorian' ? 'hijri' : 'gregorian'));
    }
  };

  useEffect(() => {
    loadScriptFonts();
  }, []);

  const [lastRead] = useState<LastReadProgress | null>(() => {
    const raw = safeStorage.getJSON<LastReadProgress | null>('ayahpulse_last_read', null);
    if (
      raw &&
      typeof raw === 'object' &&
      typeof raw.surahNum === 'number' &&
      raw.surahNum >= 1 &&
      raw.surahNum <= 114
    ) {
      return raw;
    }
    return null;
  });

  const [nextPrayerInfo, setNextPrayerInfo] = useState(() => getNextPrayer(prayerTimes));

  const syncNextPrayer = React.useCallback(() => {
    const computed = getNextPrayer(prayerTimes);
    setNextPrayerInfo((prev) =>
      prev.name === computed.name && prev.time === computed.time ? prev : computed
    );
  }, [prayerTimes]);

  useEffect(() => {
    syncNextPrayer();
    const boundaryTimer = setInterval(syncNextPrayer, 15000);
    return () => clearInterval(boundaryTimer);
  }, [syncNextPrayer]);

  const nextPrayerDisplayName = nextPrayerInfo.name || 'Asr';
  const nextPrayerKey = nextPrayerDisplayName.toLowerCase() as keyof PrayerTimeData;
  const nextPrayerTimeStr =
    (prayerTimes && typeof prayerTimes[nextPrayerKey] === 'string'
      ? prayerTimes[nextPrayerKey]
      : null) ||
    nextPrayerInfo.time ||
    '03:35 PM';

  const cityWallDate = useMemo(() => {
    const wall = getWallClockInTimeZone(new Date(), prayerTimes.timezone);
    return new Date(wall.year, wall.month - 1, wall.day, 12, 0, 0);
  }, [prayerTimes.timezone, todayDateStr]);

  const formattedDateFull = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(cityWallDate);
  }, [cityWallDate]);

  const hijriDate = useMemo(
    () => gregorianToHijri(cityWallDate),
    [cityWallDate]
  );

  const activeHeroDateText =
    dateMode === 'hijri' ? num(hijriDate.formattedShort) : formattedDateFull;
  const pairedHeroDateText =
    dateMode === 'hijri' ? formattedDateFull : num(hijriDate.formattedShort);

  const streakSummary = useMemo(() => {
    return calculatePrayerStreak(prayerTracker, new Date(todayDateStr));
  }, [prayerTracker, todayDateStr]);

  const todayLog = prayerTracker[todayDateStr];

  const prayerList = useMemo(
    () => [
      {
        key: 'fajr' as const,
        name: t('prayer.fajr'),
        time: formatTime12h(prayerTimes.fajr || '05:05'),
        icon: <Sunrise className="w-[18px] h-[18px]" strokeWidth={2} />,
      },
      {
        key: 'dhuhr' as const,
        name: t('prayer.dhuhr'),
        time: formatTime12h(prayerTimes.dhuhr || '11:48'),
        icon: <Sun className="w-[18px] h-[18px]" strokeWidth={2} />,
      },
      {
        key: 'asr' as const,
        name: t('prayer.asr'),
        time: formatTime12h(prayerTimes.asr || '15:35'),
        icon: <Sun className="w-[18px] h-[18px]" strokeWidth={2} />,
      },
      {
        key: 'maghrib' as const,
        name: t('prayer.maghrib'),
        time: formatTime12h(prayerTimes.maghrib || '17:11'),
        icon: <Sunset className="w-[18px] h-[18px]" strokeWidth={2} />,
      },
      {
        key: 'isha' as const,
        name: t('prayer.isha'),
        time: formatTime12h(prayerTimes.isha || '18:26'),
        icon: <Moon className="w-[18px] h-[18px]" strokeWidth={2} />,
      },
    ],
    [prayerTimes, t]
  );

  const continueSurahNum = lastRead?.surahNum || 2;
  const continueSurahName = lastRead ? `Surah ${lastRead.englishName}` : 'Surah Al-Baqarah';
  const continueAyahNum = lastRead?.ayahNum || 1;
  const continueTotalAyahs = lastRead?.totalAyahs || 286;
  const continueProgressPct =
    lastRead && continueTotalAyahs > 0
      ? Math.min(100, Math.max(8, Math.round((continueAyahNum / continueTotalAyahs) * 100)))
      : 32;

  const isContinueSurahActive = audioState.surahNumber === continueSurahNum;
  const isContinuePlaying = isContinueSurahActive && audioState.isPlaying;
  const isContinueBuffering = isContinueSurahActive && audioState.isBuffering;

  const handleToggleContinueAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isContinueSurahActive && (audioState.isPlaying || audioState.isBuffering)) {
      quranAudioManager.pause();
      return;
    }
    if (isContinueSurahActive && !audioState.isPlaying) {
      void quranAudioManager.playSurah(continueSurahNum);
      return;
    }
    void quranAudioManager.playSurah(continueSurahNum, { resumePositionSec: 0 });
  };

  return (
    <div className="relative flex-1 w-full flex flex-col bg-[#E6EEF5] overflow-hidden animate-fadeIn">
      {/* Luminous Dawn Mosque Sky Backdrop */}
      <MorningMosqueBackdrop className="absolute inset-x-0 top-0 w-full h-[calc(360px+env(safe-area-inset-top,0px))] sm:h-[calc(400px+env(safe-area-inset-top,0px))] object-cover" />

      <div className="relative z-10 w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-safe-top pb-5 sm:pb-7 space-y-3">
        {/* Top Header matching Uploaded Design */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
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
                {settings.userName.trim()
                  ? `Assalamu Alaikum, ${settings.userName.trim()}`
                  : 'Quran · Hadith · Tools'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onMouseEnter={() => prefetchTabChunk('quran')}
            onClick={() => setActiveTab('quran')}
            className="w-11 h-11 rounded-2xl bg-white/68 hover:bg-white/90 backdrop-blur-md border border-white/85 text-[#111E18] flex items-center justify-center cursor-pointer shadow-[0_4px_14px_rgba(14,55,40,0.07)] transition-colors shrink-0"
            title={t('home.searchQuran')}
            aria-label={t('home.searchQuran')}
          >
            <Search className="w-5 h-5" strokeWidth={2} />
          </button>
        </header>

        {/* Main Content Grid (single mobile stack matching screenshot, clean 2-col on lg+) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* Left Column: Next Prayer Frosted Hero + 5 Daily Prayers */}
          <div className="lg:col-span-7 space-y-3">
            {/* Next Prayer Frosted Glass Hero Card */}
            <section
              aria-label="Prayer Times"
              className="relative overflow-hidden rounded-[24px] p-4 sm:p-5 bg-white/56 backdrop-blur-xl border border-white/80 shadow-[0_10px_28px_rgba(14,55,40,0.08)]"
            >
              <NextPrayerMosqueArt className="absolute right-0 bottom-0 w-48 sm:w-56 h-28 sm:h-32 opacity-95" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#13221B]">
                    <MosqueOutlineIcon className="w-[18px] h-[18px] text-[#0A5A38] shrink-0" />
                    <span className="text-[15px] font-semibold tracking-tight">
                      {t('home.nextPrayer')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleDateMode}
                    aria-pressed={dateMode === 'hijri'}
                    title={`${
                      dateMode === 'hijri' ? 'Hijri' : 'Gregorian'
                    } primary · ${pairedHeroDateText} · Tap to switch`}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#13221B] hover:text-[#0A5A38] cursor-pointer tabular-nums transition-colors"
                  >
                    {dateMode === 'hijri' ? (
                      <Moon className="w-4 h-4 text-[#0A5A38] shrink-0" strokeWidth={2} />
                    ) : (
                      <Calendar className="w-4 h-4 text-[#0A5A38] shrink-0" strokeWidth={2} />
                    )}
                    <span>{activeHeroDateText}</span>
                  </button>
                </div>

                <h2 className="text-[28px] sm:text-[32px] font-bold text-[#111E18] leading-tight mt-2">
                  {nextPrayerDisplayName}
                </h2>

                <CountdownClock
                  targetTimeStr={nextPrayerTimeStr}
                  timeZone={prayerTimes.timezone}
                  onPrayerBoundaryCheck={syncNextPrayer}
                />

                <div className="mt-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DAF1DC]/92 border border-[#C0E4C3] px-3 py-1 text-[12.5px] font-semibold text-[#0F2A1D] tabular-nums shadow-2xs">
                    <Volume2 className="w-3.5 h-3.5 text-[#0A5A38] shrink-0" strokeWidth={2.2} />
                    <span>Adhan · {nextPrayerTimeStr}</span>
                  </span>
                </div>
              </div>
            </section>

            {/* 5 Daily Prayers Strip */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
              {prayerList.map((p) => {
                const isNext = p.key === nextPrayerKey;
                const isLogged = Boolean(todayLog?.[p.key]);

                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      safeVibrate(30);
                      toggleTracker(p.key, todayDateStr);
                    }}
                    title={`${p.name} · ${p.time}${isLogged ? ' (Logged)' : ''}`}
                    className={`relative min-h-[78px] rounded-[18px] px-1 py-2.5 flex flex-col items-center justify-center text-center transition-all duration-150 cursor-pointer select-none ${
                      isNext
                        ? 'bg-gradient-to-b from-[#177A4A] via-[#0B5A36] to-[#064126] text-white border border-[#96C75E]/80 shadow-[0_6px_18px_rgba(9,74,45,0.28)] ring-1 ring-[#B3DC7B]/55'
                        : 'bg-white/74 hover:bg-white/90 backdrop-blur-md border border-white/90 text-[#13221B] shadow-[0_4px_12px_rgba(14,55,40,0.05)]'
                    }`}
                  >
                    {isLogged && (
                      <span
                        aria-label="Logged"
                        className={`absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                          isNext
                            ? 'bg-amber-300/25 text-amber-200'
                            : 'bg-[#D7F0DF] text-[#0A5A38]'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}

                    <div className={`mb-1 ${isNext ? 'text-[#F9D648]' : 'text-[#0A5A38]'}`}>
                      {p.icon}
                    </div>
                    <span
                      className={`text-[12px] font-semibold truncate w-full leading-tight ${
                        isNext ? 'text-white' : 'text-[#13221B]'
                      }`}
                    >
                      {p.name}
                    </span>
                    <span
                      className={`text-[10.5px] sm:text-[11px] font-medium mt-0.5 truncate w-full tabular-nums ${
                        isNext ? 'text-white/95' : 'text-[#2C3E34]'
                      }`}
                    >
                      {p.time}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Daily Streak + Read Quran, Continue Reading, Tools */}
          <div className="lg:col-span-5 space-y-3">
            {/* 2-Column Row: Daily Streak & Read Quran */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onMouseEnter={() => prefetchTabChunk('tracker')}
                onClick={() => setActiveTab('tracker')}
                className="rounded-[20px] bg-white/78 hover:bg-white/92 backdrop-blur-md border border-white/90 px-3 py-3 flex items-center justify-between gap-2 text-left cursor-pointer shadow-[0_4px_14px_rgba(14,55,40,0.05)] transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#FDEBD3] flex items-center justify-center shrink-0">
                    <Flame className="w-5 h-5 fill-[#FBBF24] text-[#EA580C]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-[#1D2C24] truncate leading-tight">
                      Daily Streak
                    </p>
                    <p className="text-[15px] sm:text-[16px] font-extrabold text-[#0A4F32] leading-tight mt-0.5 tabular-nums">
                      {num(streakSummary.currentStreak)} {t('tracker.days')}
                    </p>
                    <p className="text-[11px] text-[#3F5147] truncate leading-tight mt-0.5">
                      {streakSummary.todayComplete ? 'All 5 logged!' : 'Keep going!'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#3F5147] shrink-0" />
              </button>

              <button
                type="button"
                onMouseEnter={() => prefetchTabChunk('quran')}
                onClick={() => setActiveTab('quran')}
                className="rounded-[20px] bg-white/78 hover:bg-white/92 backdrop-blur-md border border-white/90 px-3 py-3 flex items-center justify-between gap-2 text-left cursor-pointer shadow-[0_4px_14px_rgba(14,55,40,0.05)] transition"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#D7F0DF] flex items-center justify-center shrink-0">
                    <RubElHizbIcon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[#13221B] truncate leading-tight">
                      Read Quran
                    </p>
                    <p className="text-[11px] text-[#3F5147] truncate leading-tight mt-1">
                      Tap to continue
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#3F5147] shrink-0" />
              </button>
            </div>

            {/* Continue Reading Quran Card with Rehal Artwork + Progress + Audio Play */}
            <div
              role="button"
              tabIndex={0}
              onMouseEnter={() => prefetchTabChunk('quran')}
              onClick={() => {
                if (onOpenLastReadSurah) {
                  onOpenLastReadSurah(continueSurahNum);
                } else {
                  setActiveTab('quran');
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (onOpenLastReadSurah) {
                    onOpenLastReadSurah(continueSurahNum);
                  } else {
                    setActiveTab('quran');
                  }
                }
              }}
              className="w-full text-left rounded-[22px] bg-white/78 hover:bg-white/90 backdrop-blur-md border border-white/90 p-2.5 sm:p-3 flex items-center gap-3 cursor-pointer shadow-[0_6px_22px_rgba(14,55,40,0.06)] transition"
            >
              <div className="w-[108px] sm:w-[122px] h-[94px] sm:h-[104px] rounded-[16px] overflow-hidden shrink-0 shadow-2xs">
                <RehalQuranArt />
              </div>

              <div className="min-w-0 flex-1 py-0.5">
                <div className="flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-semibold text-[#1B2B23]">
                  <BookOpen className="w-4 h-4 text-[#0A5A38] shrink-0" strokeWidth={2} />
                  <span className="truncate">Continue Reading</span>
                </div>

                <p className="text-[16px] sm:text-[18px] font-bold text-[#13221B] truncate leading-snug mt-1">
                  {continueSurahName}
                </p>

                <p className="text-[12px] sm:text-[12.5px] text-[#3F5147] tabular-nums leading-tight mt-0.5">
                  Ayah {num(continueAyahNum)} of {num(continueTotalAyahs)}
                </p>

                <div className="h-2 w-full rounded-full bg-[#DCE4E0] overflow-hidden mt-2.5">
                  <div
                    className="h-full rounded-full bg-[#106B43] transition-all duration-300"
                    style={{ width: `${continueProgressPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleContinueAudio}
                title={isContinuePlaying ? `Pause ${continueSurahName}` : `Play ${continueSurahName}`}
                aria-label={
                  isContinuePlaying ? `Pause ${continueSurahName}` : `Play ${continueSurahName}`
                }
                className="w-11 h-11 rounded-full bg-white/92 hover:bg-white border border-white text-[#0A4D31] flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(14,55,40,0.1)] cursor-pointer transition-transform active:scale-95"
              >
                {isContinueBuffering ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : isContinuePlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>
            </div>

            {/* Tools Quick Access Card */}
            <section
              aria-label="Tools"
              className="rounded-[22px] bg-white/78 backdrop-blur-md border border-white/90 p-3.5 sm:p-4 shadow-[0_6px_22px_rgba(14,55,40,0.06)]"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#0A5A38] shrink-0" strokeWidth={2.2} />
                  <h2 className="text-[15px] font-bold text-[#13221B]">Tools</h2>
                </div>
                <button
                  type="button"
                  onMouseEnter={() => prefetchTabChunk('tools')}
                  onClick={() => setActiveTab('tools')}
                  className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[#1D2C24] hover:text-[#0A5A38] cursor-pointer transition-colors"
                >
                  <span>See All</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-4 divide-x divide-[#D3DED7]">
                <button
                  type="button"
                  onMouseEnter={() => prefetchTabChunk('tracker')}
                  onClick={() => setActiveTab('tracker')}
                  className="px-1 py-1.5 flex flex-col items-center justify-start gap-1.5 text-center cursor-pointer hover:bg-white/50 rounded-l-xl transition-colors"
                >
                  <Clock className="w-6 h-6 text-[#0A5A38]" strokeWidth={1.85} />
                  <span className="text-[11.5px] font-medium text-[#13221B] leading-tight">
                    Prayer
                    <br />
                    Times
                  </span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => prefetchTabChunk('qibla')}
                  onClick={() => setActiveTab('qibla')}
                  className="px-1 py-1.5 flex flex-col items-center justify-start gap-1.5 text-center cursor-pointer hover:bg-white/50 transition-colors"
                >
                  <Compass className="w-6 h-6 text-[#0A5A38]" strokeWidth={1.85} />
                  <span className="text-[11.5px] font-medium text-[#13221B] leading-tight">
                    Qibla
                  </span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => prefetchTabChunk('tasbeeh')}
                  onClick={() => setActiveTab('tasbeeh')}
                  className="px-1 py-1.5 flex flex-col items-center justify-start gap-1.5 text-center cursor-pointer hover:bg-white/50 transition-colors"
                >
                  <TasbihBeadsIcon className="w-6 h-6 text-[#0A5A38]" />
                  <span className="text-[11.5px] font-medium text-[#13221B] leading-tight">
                    Tasbih
                  </span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => prefetchTabChunk('tools')}
                  onClick={() => setActiveTab('tools')}
                  className="px-1 py-1.5 flex flex-col items-center justify-start gap-1.5 text-center cursor-pointer hover:bg-white/50 rounded-r-xl transition-colors"
                >
                  <LayoutGrid className="w-6 h-6 text-[#0A5A38]" strokeWidth={1.85} />
                  <span className="text-[11.5px] font-medium text-[#13221B] leading-tight">
                    More
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
