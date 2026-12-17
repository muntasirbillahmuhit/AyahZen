/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrayerTrackerState } from '../types';

export type DailyPrayersRecord = {
  fajr: boolean;
  dhuhr: boolean;
  asr: boolean;
  maghrib: boolean;
  isha: boolean;
};

export interface DayStreakInfo {
  date: Date;
  dateStr: string;
  count: number;
  isComplete: boolean;
  isToday: boolean;
  prayers: DailyPrayersRecord;
}

export interface WeeklyTrendPoint {
  weekIndex: number;
  weekLabel: string;
  rangeLabel: string;
  completedCount: number;
  possibleCount: number;
  percentage: number;
  fullDays: number;
  isCurrentWeek: boolean;
}

export interface PrayerStreakSummary {
  currentStreak: number;
  bestStreak: number;
  todayCompletedCount: number;
  todayComplete: boolean;
  todayPrayers: DailyPrayersRecord;
  past7Days: DayStreakInfo[];
  totalPrayedLast7Days: number;
  weeklyPercentage: number;
}

const EMPTY_DAY: DailyPrayersRecord = {
  fajr: false,
  dhuhr: false,
  asr: false,
  maghrib: false,
  isha: false,
};

export function countCompletedPrayers(record?: Partial<DailyPrayersRecord>): number {
  if (!record) return 0;
  let count = 0;
  if (record.fajr) count++;
  if (record.dhuhr) count++;
  if (record.asr) count++;
  if (record.maghrib) count++;
  if (record.isha) count++;
  return count;
}

export function isAllFivePrayersLogged(record?: Partial<DailyPrayersRecord>): boolean {
  return Boolean(
    record &&
      record.fajr &&
      record.dhuhr &&
      record.asr &&
      record.maghrib &&
      record.isha
  );
}

export function calculatePrayerStreak(
  prayerTracker: PrayerTrackerState,
  referenceDate: Date = new Date()
): PrayerStreakSummary {
  const baseDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  const todayStr = baseDate.toDateString();
  const todayRecord = prayerTracker[todayStr] || EMPTY_DAY;
  const todayCompletedCount = countCompletedPrayers(todayRecord);
  const todayComplete = isAllFivePrayersLogged(todayRecord);

  // Calculate current consecutive-day streak of logging all 5 daily prayers.
  // If today is not complete yet, start checking from yesterday so an ongoing streak isn't prematurely zeroed mid-day.
  let currentStreak = 0;
  const cursor = new Date(baseDate);
  if (!todayComplete) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 3650; i++) {
    const dStr = cursor.toDateString();
    if (isAllFivePrayersLogged(prayerTracker[dStr])) {
      currentStreak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Calculate best historical streak across all recorded complete days
  const completeDayTimestamps: number[] = [];
  for (const [dateKey, record] of Object.entries(prayerTracker)) {
    if (isAllFivePrayersLogged(record)) {
      const parsed = new Date(dateKey);
      if (!isNaN(parsed.getTime())) {
        const normalized = new Date(
          parsed.getFullYear(),
          parsed.getMonth(),
          parsed.getDate()
        ).getTime();
        completeDayTimestamps.push(normalized);
      }
    }
  }

  const uniqueSortedDays = Array.from(new Set(completeDayTimestamps)).sort((a, b) => a - b);
  let bestStreak = currentStreak;
  let running = 0;

  for (let i = 0; i < uniqueSortedDays.length; i++) {
    if (i === 0) {
      running = 1;
    } else {
      const prevDate = new Date(uniqueSortedDays[i - 1]);
      prevDate.setDate(prevDate.getDate() + 1);
      if (prevDate.getTime() === uniqueSortedDays[i]) {
        running++;
      } else {
        running = 1;
      }
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
  }

  // Build past 7 days summary (oldest -> newest ending today)
  const past7Days: DayStreakInfo[] = [];
  let totalPrayedLast7Days = 0;

  for (let i = 6; i >= 0; i--) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() - i);
    const dStr = d.toDateString();
    const record = prayerTracker[dStr] || EMPTY_DAY;
    const count = countCompletedPrayers(record);
    totalPrayedLast7Days += count;

    past7Days.push({
      date: d,
      dateStr: dStr,
      count,
      isComplete: count === 5,
      isToday: i === 0,
      prayers: {
        fajr: Boolean(record.fajr),
        dhuhr: Boolean(record.dhuhr),
        asr: Boolean(record.asr),
        maghrib: Boolean(record.maghrib),
        isha: Boolean(record.isha),
      },
    });
  }

  const weeklyPercentage = Math.round((totalPrayedLast7Days / 35) * 100);

  return {
    currentStreak,
    bestStreak,
    todayCompletedCount,
    todayComplete,
    todayPrayers: {
      fajr: Boolean(todayRecord.fajr),
      dhuhr: Boolean(todayRecord.dhuhr),
      asr: Boolean(todayRecord.asr),
      maghrib: Boolean(todayRecord.maghrib),
      isha: Boolean(todayRecord.isha),
    },
    past7Days,
    totalPrayedLast7Days,
    weeklyPercentage,
  };
}

export function calculateWeeklyCompletionTrend(
  prayerTracker: PrayerTrackerState,
  weeksCount = 6,
  referenceDate: Date = new Date(),
  locale = 'en-US'
): WeeklyTrendPoint[] {
  const baseDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  const points: WeeklyTrendPoint[] = [];
  const possibleCount = 35;

  for (let w = weeksCount - 1; w >= 0; w--) {
    const endDate = new Date(baseDate);
    endDate.setDate(endDate.getDate() - w * 7);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 6);

    let completedCount = 0;
    let fullDays = 0;

    for (let d = 0; d < 7; d++) {
      const cursor = new Date(startDate);
      cursor.setDate(cursor.getDate() + d);
      const count = countCompletedPrayers(prayerTracker[cursor.toDateString()]);
      completedCount += count;
      if (count === 5) {
        fullDays++;
      }
    }

    const startShort = startDate.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
    });
    const endShort = endDate.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
    });

    const isCurrentWeek = w === 0;
    const weekLabel = isCurrentWeek
      ? locale.startsWith('bn')
        ? 'এই সপ্তাহ'
        : 'This Wk'
      : startShort;

    points.push({
      weekIndex: weeksCount - 1 - w,
      weekLabel,
      rangeLabel: `${startShort} – ${endShort}`,
      completedCount,
      possibleCount,
      percentage: Math.round((completedCount / possibleCount) * 100),
      fullDays,
      isCurrentWeek,
    });
  }

  return points;
}

