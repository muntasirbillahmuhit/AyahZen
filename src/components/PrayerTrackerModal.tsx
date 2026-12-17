/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useId } from 'react';
import {
  ArrowLeft,
  X,
  Award,
  CheckCircle2,
  Circle,
  Flame,
  Calendar,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { PrayerTrackerState } from '../types';
import { useI18n, TKey } from '../i18n';
import {
  calculatePrayerStreak,
  calculateWeeklyCompletionTrend,
  countCompletedPrayers,
} from '../utils/prayerStreak';

interface PrayerTrackerModalProps {
  isOpen?: boolean;
  isModal?: boolean;
  onClose: () => void;
  prayerTracker: PrayerTrackerState;
  toggleTracker: (prayer: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', dateStr?: string) => void;
  currentDateStr?: string;
}

const PRAYERS: Array<{
  key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  labelKey: TKey;
  icon: string;
}> = [
  { key: 'fajr', labelKey: 'prayer.fajr', icon: '🌅' },
  { key: 'dhuhr', labelKey: 'prayer.dhuhr', icon: '☀️' },
  { key: 'asr', labelKey: 'prayer.asr', icon: '⛅' },
  { key: 'maghrib', labelKey: 'prayer.maghrib', icon: '🌇' },
  { key: 'isha', labelKey: 'prayer.isha', icon: '🌙' },
];

interface TrendChartDatum {
  label: string;
  value: number;
  rangeLabel?: string;
  fullDateLabel?: string;
  completedCount?: number;
  possibleCount?: number;
  percentage: number;
  fullDays?: number;
  count?: number;
}

interface TooltipPayloadEntry {
  payload?: TrendChartDatum;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  mode: '6weeks' | '7days';
  num: (val: string | number) => string;
  isBn: boolean;
}

const WeeklyTrendTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  mode,
  num,
  isBn,
}) => {
  if (!active || !payload || !payload.length || !payload[0].payload) {
    return null;
  }

  const data = payload[0].payload;

  if (mode === '6weeks') {
    return (
      <div className="theme-modal border rounded-xl px-3 py-2 shadow-lg text-xs tabular-nums">
        <p className="font-bold theme-text-primary mb-1">{data.rangeLabel}</p>
        <div className="space-y-0.5 theme-text-secondary">
          <p>
            <span className="font-extrabold theme-accent-text">{num(data.percentage ?? 0)}%</span>{' '}
            {isBn ? 'সম্পন্ন' : 'completed'}
          </p>
          <p className="theme-text-muted">
            {num(data.completedCount ?? 0)}/{num(data.possibleCount ?? 35)}{' '}
            {isBn ? 'ওয়াক্ত' : 'prayers'} · {num(data.fullDays ?? 0)}/{num(7)}{' '}
            {isBn ? 'পূর্ণ দিন' : 'full days'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="theme-modal border rounded-xl px-3 py-2 shadow-lg text-xs tabular-nums">
      <p className="font-bold theme-text-primary mb-1">{data.fullDateLabel}</p>
      <p className="theme-text-secondary">
        <span className="font-extrabold theme-accent-text">
          {num(data.count ?? 0)}/{num(5)}
        </span>{' '}
        {isBn ? 'ওয়াক্ত আদায়' : 'prayers logged'} ({num(data.percentage ?? 0)}%)
      </p>
    </div>
  );
};

export const PrayerTrackerModal: React.FC<PrayerTrackerModalProps> = ({
  isOpen = true,
  isModal = false,
  onClose,
  prayerTracker,
  toggleTracker,
  currentDateStr,
}) => {
  const todayAnchor = useMemo(
    () => (currentDateStr ? new Date(currentDateStr) : new Date()),
    [currentDateStr]
  );
  const todayAnchorStr = todayAnchor.toDateString();
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    currentDateStr ? new Date(currentDateStr) : new Date()
  );
  const [trendRange, setTrendRange] = useState<'6weeks' | '7days'>('6weeks');
  const gradientId = useId();
  const { t, num, lang } = useI18n();
  const isBn = lang === 'bn';
  const locale = isBn ? 'bn-BD' : 'en-US';

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const streakSummary = useMemo(
    () => (isOpen ? calculatePrayerStreak(prayerTracker, todayAnchor) : null),
    [isOpen, prayerTracker, todayAnchor]
  );

  const weeklyTrend = useMemo(
    () => (isOpen ? calculateWeeklyCompletionTrend(prayerTracker, 6, todayAnchor, locale) : []),
    [isOpen, prayerTracker, todayAnchor, locale]
  );

  const past7Days = useMemo(() => {
    if (!streakSummary) return [];
    return streakSummary.past7Days.map(item => ({
      ...item,
      dayLabel: item.date.toLocaleDateString(locale, { weekday: 'narrow' }),
      shortDayLabel: item.date.toLocaleDateString(locale, { weekday: 'short' }),
      fullDateLabel: item.date.toLocaleDateString(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
      percentage: Math.round((item.count / 5) * 100),
    }));
  }, [streakSummary, locale]);

  if (!isOpen || !streakSummary) return null;

  const selectedDateStr = selectedDate.toDateString();
  const isToday = selectedDateStr === todayAnchorStr;

  const currentDayPrayers = prayerTracker[selectedDateStr] || {
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  };

  const completedToday = countCompletedPrayers(currentDayPrayers);
  const streakDays = streakSummary.currentStreak;
  const bestStreakDays = streakSummary.bestStreak;
  const totalPrayedLast7Days = streakSummary.totalPrayedLast7Days;
  const weeklyPercentage = streakSummary.weeklyPercentage;

  const sixWeekAverage = weeklyTrend.length
    ? Math.round(weeklyTrend.reduce((sum, pt) => sum + pt.percentage, 0) / weeklyTrend.length)
    : 0;
  const hasAnyTrendHistory = weeklyTrend.some(pt => pt.completedCount > 0);
  const currentTrendDelta =
    weeklyTrend.length >= 2
      ? weeklyTrend[weeklyTrend.length - 1].percentage - weeklyTrend[weeklyTrend.length - 2].percentage
      : 0;

  const handlePrevDay = () => {
    setSelectedDate(prev => {
      const d = new Date(prev);
      d.setDate(d.getDate() - 1);
      return d;
    });
  };

  const handleNextDay = () => {
    setSelectedDate(prev => {
      const d = new Date(prev);
      d.setDate(d.getDate() + 1);
      if (d > todayAnchor) return prev;
      return d;
    });
  };

  const headerContent = (
    <div className="shrink-0 flex items-center justify-between gap-2 pb-3 border-b theme-border">
      <div className="flex items-center gap-2.5 min-w-0">
        {!isModal && (
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Back"
            title="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center space-x-2 theme-accent-text min-w-0">
          <Award className="w-5 h-5 shrink-0" />
          <h2 className="font-display font-bold text-xl sm:text-2xl theme-text-primary truncate">{t('tracker.title')}</h2>
        </div>
      </div>
      {isModal && (
        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl theme-subtle border theme-text-muted hover:theme-text-primary cursor-pointer shrink-0"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      )}
    </div>
  );

  const chartData: TrendChartDatum[] =
    trendRange === '6weeks'
      ? weeklyTrend.map(item => ({
          label: item.weekLabel,
          value: item.percentage,
          rangeLabel: item.rangeLabel,
          completedCount: item.completedCount,
          possibleCount: item.possibleCount,
          percentage: item.percentage,
          fullDays: item.fullDays,
        }))
      : past7Days.map(item => ({
          label: item.shortDayLabel,
          value: item.count,
          fullDateLabel: item.fullDateLabel,
          percentage: item.percentage,
          count: item.count,
        }));

  const bodyContent = (
    <div className={isModal ? 'flex-1 min-h-0 overflow-y-auto overscroll-y-contain scroll-touch pr-0.5' : ''}>
      {/* Weekly Stats Bar */}
      <div className="grid grid-cols-3 gap-2 my-3 tabular-nums">
        <div className="theme-accent-soft border rounded-2xl p-2.5 sm:p-3 text-center">
          <span className="text-[11px] font-semibold block">{t('tracker.completed')}</span>
          <p className="text-lg font-extrabold theme-text-primary mt-0.5">{num(completedToday)}/{num(5)}</p>
          <span className="text-[11px] theme-text-muted">{isToday ? t('tracker.today') : t('tracker.selectedDay')}</span>
        </div>
        <div className="theme-accent-soft border rounded-2xl p-2.5 sm:p-3 text-center">
          <div className="flex items-center justify-center space-x-1">
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-current" />
            <span className="text-[11px] font-semibold">{t('tracker.streak')}</span>
          </div>
          <p className="text-lg font-extrabold theme-text-primary mt-0.5">
            {num(streakDays)} <span className="text-xs font-medium">{t('tracker.days')}</span>
          </p>
          <span className="text-[11px] theme-text-muted">{t('tracker.consistent')}</span>
        </div>
        <div className="theme-accent-soft border rounded-2xl p-2.5 sm:p-3 text-center">
          <span className="text-[11px] font-semibold block">{t('tracker.sevenDayRate')}</span>
          <p className="text-lg font-extrabold theme-text-primary mt-0.5">{num(weeklyPercentage)}%</p>
          <span className="text-[11px] theme-text-muted">{num(totalPrayedLast7Days)}/{num(35)} {t('tracker.total')}</span>
        </div>
      </div>

      {/* Weekly Completion Trend Graph (Recharts) */}
      <section
        aria-label={isBn ? 'সাপ্তাহিক নামাজের ধারাবাহিকতা' : 'Weekly Completion Trend'}
        className="theme-surface border rounded-2xl p-3.5 sm:p-4 mb-3 min-w-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 theme-accent-text shrink-0" />
              <h3 className="font-display font-bold text-base sm:text-lg theme-text-primary truncate">
                {isBn ? 'সাপ্তাহিক নামাজের ধারাবাহিকতা' : 'Weekly Completion Trend'}
              </h3>
            </div>
            <p className="text-xs theme-text-muted tabular-nums mt-0.5">
              {isBn ? 'সেরা স্ট্রিক' : 'Best streak'}: {num(bestStreakDays)}
              {isBn ? ' দিন' : 'd'} · {isBn ? '৬ সপ্তাহের গড়' : '6-wk avg'}: {num(sixWeekAverage)}%
              {hasAnyTrendHistory && currentTrendDelta !== 0 && (
                <>
                  {' · '}
                  <span className={currentTrendDelta > 0 ? 'theme-accent-text font-semibold' : 'text-[#9e472a] font-semibold'}>
                    {currentTrendDelta > 0 ? `+${num(currentTrendDelta)}%` : `${num(currentTrendDelta)}%`}{' '}
                    {isBn ? 'গত সপ্তাহের তুলনায়' : 'vs last wk'}
                  </span>
                </>
              )}
            </p>
          </div>

          <div
            role="group"
            aria-label={isBn ? 'ট্রেন্ড সময়সীমা' : 'Trend timeframe'}
            className="inline-flex items-center theme-subtle border rounded-xl p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => setTrendRange('6weeks')}
              aria-pressed={trendRange === '6weeks'}
              className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                trendRange === '6weeks'
                  ? 'theme-accent-bg shadow-xs'
                  : 'theme-text-secondary hover:theme-text-primary'
              }`}
            >
              {isBn ? '৬ সপ্তাহ' : '6 Weeks'}
            </button>
            <button
              type="button"
              onClick={() => setTrendRange('7days')}
              aria-pressed={trendRange === '7days'}
              className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                trendRange === '7days'
                  ? 'theme-accent-bg shadow-xs'
                  : 'theme-text-secondary hover:theme-text-primary'
              }`}
            >
              {isBn ? '৭ দিন' : '7 Days'}
            </button>
          </div>
        </div>

        <div className="w-full h-44 sm:h-52 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f5e3f" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#0f5e3f" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#e5decb" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                tick={{ fill: '#69786f', fontSize: 11, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                dy={6}
                interval={0}
              />
              <YAxis
                domain={trendRange === '6weeks' ? [0, 100] : [0, 5]}
                ticks={trendRange === '6weeks' ? [0, 25, 50, 75, 100] : [0, 1, 2, 3, 4, 5]}
                tickFormatter={(value: number) =>
                  trendRange === '6weeks' ? `${num(value)}%` : `${num(value)}`
                }
                tick={{ fill: '#69786f', fontSize: 11, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
                width={42}
              />
              <Tooltip
                content={<WeeklyTrendTooltip mode={trendRange} num={num} isBn={isBn} />}
                cursor={{ stroke: '#b57c26', strokeWidth: 1.5, strokeDasharray: '4 4' }}
              />
              {trendRange === '6weeks' && sixWeekAverage > 0 && (
                <ReferenceLine
                  y={sixWeekAverage}
                  stroke="#b57c26"
                  strokeDasharray="4 4"
                  strokeOpacity={0.75}
                />
              )}
              <Area
                type="monotone"
                dataKey="value"
                stroke="#0f5e3f"
                strokeWidth={2.5}
                fillOpacity={1}
                fill={`url(#${gradientId})`}
                dot={{ r: 3.5, fill: '#f8f5ee', stroke: '#0f5e3f', strokeWidth: 2 }}
                activeDot={{ r: 5.5, fill: '#b57c26', stroke: '#ffffff', strokeWidth: 2 }}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={450}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {!hasAnyTrendHistory && (
          <p className="text-xs theme-text-muted mt-2 text-center">
            {isBn
              ? 'নিচে দৈনিক নামাজ রেকর্ড করুন, এখানে আপনার সাপ্তাহিক ধারাবাহিকতার গ্রাফ তৈরি হবে।'
              : 'Log daily prayers below to watch your weekly consistency trend climb.'}
          </p>
        )}
      </section>

      {/* Past 7 Days Selector */}
      <div className="theme-subtle border rounded-2xl p-3 mb-3 tabular-nums">
        <span className="text-xs font-semibold theme-text-muted block mb-2">{t('tracker.past7DaysHistory')}</span>
        <div className="grid grid-cols-7 gap-1">
          {past7Days.map((item, idx) => {
            const isSelected = item.dateStr === selectedDateStr;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedDate(item.date)}
                className={`min-h-[44px] flex flex-col items-center justify-center p-1 rounded-xl transition-colors cursor-pointer ${
                  isSelected ? 'theme-accent-bg shadow-xs' : 'hover:bg-[var(--bg-subtle)] theme-text-secondary'
                }`}
              >
                <span className="text-[10px] font-bold">{item.dayLabel}</span>
                <span className={`text-xs font-extrabold mt-0.5 ${isSelected ? '' : item.count === 5 ? 'theme-accent-text' : ''}`}>
                  {num(item.count)}/{num(5)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Date Selector Navigation */}
      <div className="flex items-center justify-between theme-surface border rounded-xl px-2 py-1 mb-3 tabular-nums">
        <button
          type="button"
          onClick={handlePrevDay}
          className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)] theme-text-secondary cursor-pointer"
          title={t('tracker.prevDay')}
          aria-label={t('tracker.prevDay')}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center space-x-1.5 text-xs font-bold theme-text-primary">
          <Calendar className="w-3.5 h-3.5 theme-accent-text" />
          <span>
            {isBn
              ? num(selectedDate.toLocaleDateString('bn-BD', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }))
              : selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          {isToday && (
            <span className="text-[11px] font-bold theme-accent-text">· {t('tracker.today')}</span>
          )}
        </div>
        <button
          type="button"
          onClick={handleNextDay}
          disabled={isToday}
          className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)] theme-text-secondary disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          title={t('tracker.nextDay')}
          aria-label={t('tracker.nextDay')}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* 5 Prayers Checklist */}
      <div className="space-y-2">
        {PRAYERS.map(p => {
          const isDone = currentDayPrayers[p.key];
          const prayerName = t(p.labelKey);
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => toggleTracker(p.key, selectedDateStr)}
              className={`min-h-[56px] w-full flex items-center justify-between p-3 sm:p-3.5 rounded-2xl border transition-colors duration-150 cursor-pointer text-left ${
                isDone
                  ? 'theme-accent-soft'
                  : 'theme-surface-interactive theme-text-primary'
              }`}
            >
              <div className="flex items-center space-x-3">
                <span className="text-xl leading-none">{p.icon}</span>
                <div>
                  <h4 className="font-extrabold text-sm">{t('tracker.prayerPrayer', { prayer: prayerName })}</h4>
                  <span className="text-xs theme-text-muted">
                    {isDone ? t('tracker.recordedPrayed') : t('tracker.tapToMark')}
                  </span>
                </div>
              </div>

              <div className={`p-1.5 rounded-full transition-colors ${isDone ? 'theme-accent-text' : 'theme-text-muted opacity-50'}`}>
                {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0a1d14]/45 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain animate-fadeIn">
        <div className="theme-modal border rounded-2xl w-full max-w-lg p-5 shadow-2xl relative max-h-[92dvh] flex flex-col overflow-hidden">
          {headerContent}
          {bodyContent}
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 min-h-[44px] w-full mt-3 py-2.5 theme-accent-bg font-bold rounded-xl text-xs cursor-pointer shadow-xs"
          >
            {t('tracker.saveAndClose')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-safe-top pb-4 sm:pb-6 animate-fadeIn">
      {headerContent}
      {bodyContent}
    </div>
  );
};

export default PrayerTrackerModal;
