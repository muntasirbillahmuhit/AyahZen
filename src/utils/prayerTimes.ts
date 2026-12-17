/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrayerTimeData } from '../types';

export interface WallClockParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  totalSeconds: number;
  dateStr: string;
}

export function getWallClockInTimeZone(
  date: Date = new Date(),
  timeZone?: string
): WallClockParts {
  const safeDate = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();

  if (timeZone && typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });
      const parts = formatter.formatToParts(safeDate);
      const map: Record<string, number> = {};
      for (const p of parts) {
        if (p.type !== 'literal') {
          map[p.type] = parseInt(p.value, 10);
        }
      }
      const year = Number.isFinite(map.year) ? map.year : safeDate.getFullYear();
      const month = Number.isFinite(map.month) ? map.month : safeDate.getMonth() + 1;
      const day = Number.isFinite(map.day) ? map.day : safeDate.getDate();
      const rawHour = Number.isFinite(map.hour) ? map.hour : safeDate.getHours();
      const hour = rawHour === 24 ? 0 : rawHour;
      const minute = Number.isFinite(map.minute) ? map.minute : safeDate.getMinutes();
      const second = Number.isFinite(map.second) ? map.second : safeDate.getSeconds();
      const localCalDate = new Date(year, month - 1, day);

      return {
        year,
        month,
        day,
        hour,
        minute,
        second,
        totalSeconds: hour * 3600 + minute * 60 + second,
        dateStr: localCalDate.toDateString(),
      };
    } catch (err) {
      console.debug('Timezone wall-clock lookup failed, falling back to local clock:', timeZone, err);
    }
  }

  const hour = safeDate.getHours();
  const minute = safeDate.getMinutes();
  const second = safeDate.getSeconds();
  return {
    year: safeDate.getFullYear(),
    month: safeDate.getMonth() + 1,
    day: safeDate.getDate(),
    hour,
    minute,
    second,
    totalSeconds: hour * 3600 + minute * 60 + second,
    dateStr: safeDate.toDateString(),
  };
}

export function parsePrayerTimeToSeconds(timeStr?: string): number | null {
  if (!timeStr || typeof timeStr !== 'string') return null;

  const upper = timeStr.trim().toUpperCase();
  const timeMatch = upper.match(/(\d{1,2}):(\d{2})/);
  if (!timeMatch) return null;

  let hours = parseInt(timeMatch[1], 10);
  const rawMinutes = parseInt(timeMatch[2], 10);
  if (!Number.isFinite(hours) || !Number.isFinite(rawMinutes)) return null;

  const isPM = upper.includes('PM');
  const isAM = upper.includes('AM');

  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;

  const safeHours = ((hours % 24) + 24) % 24;
  const safeMinutes = Math.max(0, Math.min(59, rawMinutes));
  return safeHours * 3600 + safeMinutes * 60;
}

export function parsePrayerTimeToDate(timeStr?: string, baseDate: Date = new Date()): Date {
  const d = baseDate instanceof Date && !isNaN(baseDate.getTime()) ? new Date(baseDate) : new Date();
  const secs = parsePrayerTimeToSeconds(timeStr);
  if (secs === null) return d;

  const hours = Math.floor(secs / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

export function formatCountdownToTime(
  targetTimeStr: string,
  now: Date = new Date(),
  timeZone?: string
): string {
  const targetSecs = parsePrayerTimeToSeconds(targetTimeStr);
  if (targetSecs === null) return '00:00:00';

  const wall = getWallClockInTimeZone(now, timeZone);
  let diffSecs = targetSecs - wall.totalSeconds;
  if (diffSecs < 0) {
    diffSecs += 86400;
  }
  const safeDiff = Math.max(0, Math.min(86399, Math.floor(diffSecs)));
  const hrs = Math.floor(safeDiff / 3600);
  const mins = Math.floor((safeDiff % 3600) / 60);
  const secs = safeDiff % 60;
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function hasPrayerTimePassedToday(
  prayerTimeStr?: string,
  now: Date = new Date(),
  timeZone?: string
): boolean {
  const targetSecs = parsePrayerTimeToSeconds(prayerTimeStr);
  if (targetSecs === null) return true;
  const wall = getWallClockInTimeZone(now, timeZone);
  return wall.totalSeconds >= targetSecs;
}

export function getNextPrayer(
  prayerTimes?: PrayerTimeData,
  now: Date = new Date()
): { name: string; countdown: string; time: string } {
  const wall = getWallClockInTimeZone(now, prayerTimes?.timezone);
  const prayers = [
    { name: 'Fajr', time: prayerTimes?.fajr || '05:00 AM' },
    { name: 'Dhuhr', time: prayerTimes?.dhuhr || '12:30 PM' },
    { name: 'Asr', time: prayerTimes?.asr || '03:45 PM' },
    { name: 'Maghrib', time: prayerTimes?.maghrib || '06:15 PM' },
    { name: 'Isha', time: prayerTimes?.isha || '07:45 PM' },
  ];

  let nextPrayer = prayers[0];
  let minDiffSecs = Infinity;

  for (const p of prayers) {
    const targetSecs = parsePrayerTimeToSeconds(p.time);
    if (targetSecs === null) continue;

    let diff = targetSecs - wall.totalSeconds;
    if (diff <= 0) {
      diff += 86400;
    }
    if (Number.isFinite(diff) && diff < minDiffSecs) {
      minDiffSecs = diff;
      nextPrayer = p;
    }
  }

  const safeDiff = Number.isFinite(minDiffSecs) && minDiffSecs >= 0 ? Math.floor(minDiffSecs) : 0;
  const hours = Math.floor(safeDiff / 3600);
  const minutes = Math.floor((safeDiff % 3600) / 60);
  const seconds = safeDiff % 60;

  const countdown = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return {
    name: nextPrayer.name,
    time: nextPrayer.time,
    countdown,
  };
}
