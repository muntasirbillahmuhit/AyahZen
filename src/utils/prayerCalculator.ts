/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrayerTimeData } from '../types';
import { CITIES_LIST } from '../data/islamicData';
import { getHijriDate } from './hijri';
import { getWallClockInTimeZone } from './prayerTimes';
export { getNextPrayer, parsePrayerTimeToDate } from './prayerTimes';

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function calculateQiblaDirection(lat: number, lng: number): number {
  const safeLat = Number.isFinite(lat) ? Math.max(-90, Math.min(90, lat)) : KAABA_LAT;
  const safeLng = Number.isFinite(lng) ? Math.max(-180, Math.min(180, lng)) : KAABA_LNG;

  const phi1 = safeLat * DEG_TO_RAD;
  const phi2 = KAABA_LAT * DEG_TO_RAD;
  const deltaLambda = (KAABA_LNG - safeLng) * DEG_TO_RAD;

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  const theta = Math.atan2(y, x) * RAD_TO_DEG;
  const normalized = (theta + 360) % 360;
  return Number.isFinite(normalized) ? normalized : 0;
}

export function calculateDistanceToKaaba(lat: number, lng: number): number {
  const safeLat = Number.isFinite(lat) ? Math.max(-90, Math.min(90, lat)) : KAABA_LAT;
  const safeLng = Number.isFinite(lng) ? Math.max(-180, Math.min(180, lng)) : KAABA_LNG;

  const R = 6371;
  const dLat = (KAABA_LAT - safeLat) * DEG_TO_RAD;
  const dLng = (KAABA_LNG - safeLng) * DEG_TO_RAD;
  const rawA =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(safeLat * DEG_TO_RAD) * Math.cos(KAABA_LAT * DEG_TO_RAD) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const a = Math.min(1, Math.max(0, rawA));
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const dist = Math.round(R * c);
  return Number.isFinite(dist) ? dist : 0;
}

function isValidTimeZone(tz?: string): tz is string {
  if (!tz || typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function getTimeZoneOffsetHoursForDate(date: Date, timeZone: string): number {
  try {
    const utcStr = date.toLocaleString('en-US', { timeZone: 'UTC' });
    const tzStr = date.toLocaleString('en-US', { timeZone });
    const diffHours = (new Date(tzStr).getTime() - new Date(utcStr).getTime()) / 3600000;
    if (Number.isFinite(diffHours)) {
      return diffHours;
    }
  } catch (err) {
    console.debug('Failed to compute UTC offset for timezone:', timeZone, err);
  }
  return -date.getTimezoneOffset() / 60;
}

export function resolveTimeZoneForLocation(
  lat: number,
  lng: number,
  locationName?: string,
  preferredTimeZone?: string
): string {
  if (isValidTimeZone(preferredTimeZone)) {
    return preferredTimeZone;
  }

  if (locationName) {
    const byName = CITIES_LIST.find(
      (c) => c.name.toLowerCase() === locationName.trim().toLowerCase()
    );
    if (byName && isValidTimeZone(byName.tz)) {
      return byName.tz;
    }
  }

  const safeLat = Number.isFinite(lat) ? lat : KAABA_LAT;
  const safeLng = Number.isFinite(lng) ? lng : KAABA_LNG;

  let nearestCity: (typeof CITIES_LIST)[number] | null = null;
  let nearestDistSq = Infinity;
  for (const city of CITIES_LIST) {
    const dLat = city.lat - safeLat;
    const dLng = city.lng - safeLng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < nearestDistSq) {
      nearestDistSq = distSq;
      nearestCity = city;
    }
  }

  // Within ~1.5 deg (~160 km) of a known city preset
  if (nearestCity && nearestDistSq <= 2.25 && isValidTimeZone(nearestCity.tz)) {
    return nearestCity.tz;
  }

  // If browser's own timezone matches the target longitude's solar zone, use exact device IANA TZ (preserves DST & half-hour zones)
  const deviceTz =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined;
  const approxTzHours = Math.max(-12, Math.min(14, Math.round(safeLng / 15)));
  if (isValidTimeZone(deviceTz)) {
    const deviceOffset = getTimeZoneOffsetHoursForDate(new Date(), deviceTz);
    if (Math.abs(deviceOffset - approxTzHours) <= 1.5) {
      return deviceTz;
    }
  }

  // Otherwise map to standard Etc/GMT±N fixed offset zone (note Etc/GMT sign is inverted from UTC offset)
  const etcSign = approxTzHours === 0 ? '' : approxTzHours > 0 ? `-${approxTzHours}` : `+${Math.abs(approxTzHours)}`;
  const etcZone = `Etc/GMT${etcSign}`;
  if (isValidTimeZone(etcZone)) {
    return etcZone;
  }

  return deviceTz || 'UTC';
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function fixAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

function sunPosition(jd: number): { declination: number; equationOfTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * DEG_TO_RAD) + 0.020 * Math.sin(2 * g * DEG_TO_RAD));
  const e = 23.439 - 0.00000036 * D;

  const RA =
    Math.atan2(Math.cos(e * DEG_TO_RAD) * Math.sin(L * DEG_TO_RAD), Math.cos(L * DEG_TO_RAD)) *
    RAD_TO_DEG /
    15;
  const normalizedRA = ((RA % 24) + 24) % 24;
  const eqt = q / 15 - normalizedRA;
  const adjustedEqt = eqt > 12 ? eqt - 24 : eqt < -12 ? eqt + 24 : eqt;
  const decl = Math.asin(Math.sin(e * DEG_TO_RAD) * Math.sin(L * DEG_TO_RAD)) * RAD_TO_DEG;

  return { declination: decl, equationOfTime: adjustedEqt };
}

function formatHoursToTime(hours: number): string {
  if (!Number.isFinite(hours)) return '12:00 PM';
  const normalized = ((hours % 24) + 24) % 24;
  const totalMinutes = Math.round(normalized * 60) % (24 * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const isPM = h >= 12;
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${String(displayH).padStart(2, '0')}:${String(m).padStart(2, '0')} ${isPM ? 'PM' : 'AM'}`;
}

export function getPrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  method: string = 'MWL',
  madhab: 'shafi' | 'hanafi' = 'shafi',
  preferredTimeZone?: string
): PrayerTimeData {
  const safeDate = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
  const safeLat = Number.isFinite(lat) ? Math.max(-89.9, Math.min(89.9, lat)) : KAABA_LAT;
  const safeLng = Number.isFinite(lng) ? Math.max(-180, Math.min(180, lng)) : KAABA_LNG;

  let fajrAngle = 18;
  let ishaAngle = 17;
  let ishaIsFixedMinutes = false;

  switch (method) {
    case 'ISNA':
      fajrAngle = 15;
      ishaAngle = 15;
      break;
    case 'Egypt':
      fajrAngle = 19.5;
      ishaAngle = 17.5;
      break;
    case 'Karachi':
      fajrAngle = 18;
      ishaAngle = 18;
      break;
    case 'UmmAlQura':
      fajrAngle = 18.5;
      ishaAngle = 90;
      ishaIsFixedMinutes = true;
      break;
    case 'Tehran':
      fajrAngle = 17.7;
      ishaAngle = 14;
      break;
    case 'Gulf':
      fajrAngle = 18.5;
      ishaAngle = 90;
      ishaIsFixedMinutes = true;
      break;
    case 'MWL':
    default:
      fajrAngle = 18;
      ishaAngle = 17;
      break;
  }

  const resolvedTimeZone = resolveTimeZoneForLocation(safeLat, safeLng, undefined, preferredTimeZone);
  const wallClock = getWallClockInTimeZone(safeDate, resolvedTimeZone);
  const timezoneOffsetHours = getTimeZoneOffsetHoursForDate(safeDate, resolvedTimeZone);

  const jd = julianDate(wallClock.year, wallClock.month, wallClock.day) - safeLng / (15 * 24);
  const { declination, equationOfTime } = sunPosition(jd + 0.5);

  const latRad = safeLat * DEG_TO_RAD;
  const declRad = declination * DEG_TO_RAD;

  const solarNoon = 12 + timezoneOffsetHours - safeLng / 15 - equationOfTime;

  const hourAngleHours = (angleDeg: number): number | null => {
    const angleRad = angleDeg * DEG_TO_RAD;
    const denom = Math.cos(latRad) * Math.cos(declRad);
    if (Math.abs(denom) < 1e-9) return null;
    const cosH = (Math.sin(angleRad) - Math.sin(latRad) * Math.sin(declRad)) / denom;
    if (!Number.isFinite(cosH) || cosH > 1 || cosH < -1) return null;
    return (Math.acos(cosH) * RAD_TO_DEG) / 15;
  };

  const sunRiseSetH = hourAngleHours(-0.833) ?? 6;
  const sunriseHours = solarNoon - sunRiseSetH;
  const sunsetHours = solarNoon + sunRiseSetH;

  const isHighLatitude = Math.abs(safeLat) > 48;

  // Fajr
  const fajrH = hourAngleHours(-fajrAngle);
  let fajrHours: number;
  if (fajrH !== null && !isHighLatitude) {
    fajrHours = solarNoon - fajrH;
  } else {
    const nightLength = 24 - sunsetHours + sunriseHours;
    fajrHours = sunriseHours - nightLength / 7;
  }

  // Asr (Shafi'i 1x, Hanafi 2x)
  const shadowFactor = madhab === 'hanafi' ? 2 : 1;
  const asrAngleDeg =
    Math.atan(1 / (shadowFactor + Math.tan(Math.abs(latRad - declRad)))) * RAD_TO_DEG;
  const asrH = hourAngleHours(asrAngleDeg) ?? 3.5;
  const asrHours = solarNoon + asrH;

  // Maghrib equals sunset per Aladhan / standard tables
  const maghribHours = sunsetHours;

  // Isha
  let ishaHours: number;
  if (ishaIsFixedMinutes) {
    ishaHours = maghribHours + ishaAngle / 60;
  } else {
    const ishaH = hourAngleHours(-ishaAngle);
    if (ishaH !== null && !isHighLatitude) {
      ishaHours = solarNoon + ishaH;
    } else {
      const nightLength = 24 - sunsetHours + sunriseHours;
      ishaHours = sunsetHours + nightLength / 7;
    }
  }

  const cityCalendarDate = new Date(wallClock.year, wallClock.month - 1, wallClock.day, 12, 0, 0);
  const hijriDate = getHijriDate(cityCalendarDate);

  return {
    fajr: formatHoursToTime(fajrHours),
    sunrise: formatHoursToTime(sunriseHours),
    dhuhr: formatHoursToTime(solarNoon),
    asr: formatHoursToTime(asrHours),
    maghrib: formatHoursToTime(maghribHours),
    isha: formatHoursToTime(ishaHours),
    date: cityCalendarDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    hijriDate,
    timezone: resolvedTimeZone,
  };
}
