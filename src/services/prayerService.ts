/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrayerTimeData } from '../types';
import {
  getPrayerTimes as calculateLocalPrayerTimes,
  resolveTimeZoneForLocation,
} from '../utils/prayerCalculator';
import { getHijriDate } from '../utils/hijri';
import { getWallClockInTimeZone } from '../utils/prayerTimes';
import { safeStorage } from '../utils/storage';

import { scheduleIdleTask } from '../utils/fontLoader';

// Method ID mapping for Aladhan API
const ALADHAN_METHODS: Record<string, number> = {
  MWL: 3,        // Muslim World League
  ISNA: 2,       // Islamic Society of North America
  Egypt: 5,      // Egyptian General Authority of Survey
  UmmAlQura: 4,  // Umm al-Qura University, Makkah
  Karachi: 1,    // University of Islamic Sciences, Karachi
  Tehran: 7,     // Institute of Geophysics, University of Tehran
  Gulf: 8        // Gulf Region
};

const CLEANUP_STAMP_KEY = 'ayahpulse_prayer_cleanup_ts';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Clean legacy & expired caches older than 7 days (throttled to once every 24h)
function cleanOldPrayerCaches(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const lastCleanup = Number(safeStorage.getItem(CLEANUP_STAMP_KEY) || 0);
    const now = Date.now();
    if (lastCleanup && now - lastCleanup < ONE_DAY_MS) return;
    safeStorage.setItem(CLEANUP_STAMP_KEY, String(now));

    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (
        key &&
        (key.startsWith('ayahpulse_timings_v2_') ||
          key.startsWith('ayahpulse_timings_') ||
          key.startsWith('ayahpulse_notified_'))
      ) {
        if (key.startsWith('ayahpulse_timings_') && !key.startsWith('ayahpulse_timings_v2_')) {
          keysToRemove.push(key);
          continue;
        }
        const val = window.localStorage.getItem(key);
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (parsed._savedAt && now - parsed._savedAt > SEVEN_DAYS_MS) {
              keysToRemove.push(key);
            }
          } catch {
            const num = parseInt(val, 10);
            if (!isNaN(num) && now - num > SEVEN_DAYS_MS) {
              keysToRemove.push(key);
            }
          }
        }
      }
    }
    keysToRemove.forEach((k) => safeStorage.removeItem(k));
  } catch (err) {
    console.debug('Skipped prayer cache cleanup:', err);
  }
}

// Convert "05:12" (24h) to "05:12 AM" or "15:20" to "03:20 PM"
function format24To12(time24: string): string {
  if (!time24) return "";
  const clean = time24.split(' ')[0]; // remove any timezone suffix like (EST)
  const [hStr, mStr] = clean.split(':');
  const rawHour = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(rawHour) || isNaN(m)) return time24;
  const h = ((rawHour % 24) + 24) % 24;
  const safeM = Math.max(0, Math.min(59, m));
  const isPM = h >= 12;
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${String(displayH).padStart(2, '0')}:${String(safeM).padStart(2, '0')} ${isPM ? 'PM' : 'AM'}`;
}

const memoryTimingsCache = new Map<string, PrayerTimeData>();
const inFlightTimings = new Map<string, Promise<PrayerTimeData>>();
let hasScheduledCleanup = false;

export async function fetchLivePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  methodName: string = 'MWL',
  madhab: 'shafi' | 'hanafi' = 'shafi',
  preferredTimeZone?: string
): Promise<PrayerTimeData> {
  const safeDate = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
  const safeLat = Number.isFinite(lat) ? Math.max(-90, Math.min(90, lat)) : 21.4225;
  const safeLng = Number.isFinite(lng) ? Math.max(-180, Math.min(180, lng)) : 39.8262;
  const resolvedTz = resolveTimeZoneForLocation(safeLat, safeLng, undefined, preferredTimeZone);
  const wallClock = getWallClockInTimeZone(safeDate, resolvedTz);

  if (!hasScheduledCleanup) {
    hasScheduledCleanup = true;
    scheduleIdleTask(cleanOldPrayerCaches, 4000);
  }

  const dd = String(wallClock.day).padStart(2, '0');
  const mm = String(wallClock.month).padStart(2, '0');
  const yyyy = String(wallClock.year);
  const cacheKey = `ayahpulse_timings_v2_${yyyy}-${mm}-${dd}_${safeLat.toFixed(3)}_${safeLng.toFixed(3)}_${methodName}_${madhab}`;

  const inMem = memoryTimingsCache.get(cacheKey);
  if (inMem) {
    return inMem;
  }

  const cached = safeStorage.getJSON<PrayerTimeData | null>(cacheKey, null);
  if (
    cached &&
    typeof cached === 'object' &&
    !Array.isArray(cached) &&
    typeof cached.fajr === 'string' && cached.fajr.length > 0 &&
    typeof cached.dhuhr === 'string' && cached.dhuhr.length > 0 &&
    typeof cached.asr === 'string' && cached.asr.length > 0 &&
    typeof cached.maghrib === 'string' && cached.maghrib.length > 0 &&
    typeof cached.isha === 'string' && cached.isha.length > 0
  ) {
    memoryTimingsCache.set(cacheKey, cached);
    return cached;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return calculateLocalPrayerTimes(safeDate, safeLat, safeLng, methodName, madhab, resolvedTz);
  }

  const pending = inFlightTimings.get(cacheKey);
  if (pending) {
    return pending;
  }

  const methodId = ALADHAN_METHODS[methodName] ?? 3;
  const school = madhab === 'hanafi' ? 1 : 0;

  const requestPromise = (async (): Promise<PrayerTimeData> => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 5000) : null;

    try {
      const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${safeLat}&longitude=${safeLng}&method=${methodId}&school=${school}`;
      const res = await fetch(url, { signal: controller?.signal });
      if (res.ok) {
        const json = await res.json();
        if (json?.code === 200 && json?.data?.timings) {
          const t = json.data.timings;
          if (t.Fajr && t.Dhuhr && t.Asr && t.Maghrib && t.Isha) {
            const hijri = json.data.date?.hijri;
            const hijriFormatted = hijri
              ? `${hijri.day} ${hijri.month?.en || ''} ${hijri.year} AH`
              : undefined;

            const timezone = json.data.meta?.timezone || resolvedTz;
            const cityCalDate = new Date(wallClock.year, wallClock.month - 1, wallClock.day, 12, 0, 0);

            const result: PrayerTimeData = {
              fajr: format24To12(t.Fajr),
              sunrise: format24To12(t.Sunrise),
              dhuhr: format24To12(t.Dhuhr),
              asr: format24To12(t.Asr),
              maghrib: format24To12(t.Maghrib),
              isha: format24To12(t.Isha),
              imsak: format24To12(t.Imsak),
              midnight: format24To12(t.Midnight),
              date: cityCalDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
              hijriDate: hijriFormatted || getHijriDate(cityCalDate),
              timezone
            };

            memoryTimingsCache.set(cacheKey, result);
            safeStorage.setJSON(cacheKey, { ...result, _savedAt: Date.now() });
            return result;
          }
        }
      }
    } catch (err) {
      console.warn("Aladhan API request failed, falling back to astronomical calculation:", err);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      inFlightTimings.delete(cacheKey);
    }

    return calculateLocalPrayerTimes(safeDate, safeLat, safeLng, methodName, madhab, resolvedTz);
  })();

  inFlightTimings.set(cacheKey, requestPromise);
  return requestPromise;
}

export type LocationPermissionState = 'granted' | 'prompt' | 'denied' | 'unsupported';

export type LocationErrorCode =
  | 'PERMISSION_DENIED'
  | 'POSITION_UNAVAILABLE'
  | 'TIMEOUT'
  | 'UNSUPPORTED'
  | 'INSECURE_CONTEXT';

export class LocationAccessError extends Error {
  code: LocationErrorCode;

  constructor(code: LocationErrorCode, message: string) {
    super(message);
    this.name = 'LocationAccessError';
    this.code = code;
  }
}

export async function getLocationPermissionState(): Promise<LocationPermissionState> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return 'unsupported';
  }
  try {
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
      if (status.state === 'granted' || status.state === 'prompt' || status.state === 'denied') {
        return status.state;
      }
    }
  } catch {
    // Some browsers (e.g. Safari) may reject geolocation permission queries
  }
  return 'prompt';
}

export function subscribeLocationPermission(
  onChange: (state: LocationPermissionState) => void
): () => void {
  if (
    typeof navigator === 'undefined' ||
    !navigator.geolocation ||
    !navigator.permissions ||
    typeof navigator.permissions.query !== 'function'
  ) {
    return () => {};
  }

  let active = true;
  let permissionStatus: PermissionStatus | null = null;

  const handleChange = () => {
    if (!active || !permissionStatus) return;
    const state = permissionStatus.state;
    if (state === 'granted' || state === 'prompt' || state === 'denied') {
      onChange(state);
    }
  };

  navigator.permissions
    .query({ name: 'geolocation' as PermissionName })
    .then((status) => {
      if (!active) return;
      permissionStatus = status;
      handleChange();
      status.addEventListener?.('change', handleChange);
    })
    .catch((err) => {
      console.debug('Geolocation permission observer unavailable:', err);
    });

  return () => {
    active = false;
    if (permissionStatus) {
      permissionStatus.removeEventListener?.('change', handleChange);
    }
  };
}

function getCurrentPositionAsync(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function mapGeolocationError(err: unknown): LocationAccessError {
  if (err instanceof LocationAccessError) return err;
  const geoErr = err as GeolocationPositionError | undefined;
  if (geoErr && typeof geoErr.code === 'number') {
    if (geoErr.code === 1) {
      return new LocationAccessError(
        'PERMISSION_DENIED',
        'Location access was denied. Enable Location in your browser or site settings.'
      );
    }
    if (geoErr.code === 2) {
      return new LocationAccessError(
        'POSITION_UNAVAILABLE',
        'Current location is unavailable right now. Please try again or pick a city.'
      );
    }
    if (geoErr.code === 3) {
      return new LocationAccessError(
        'TIMEOUT',
        'Location request timed out. Please try again or pick a city.'
      );
    }
  }
  return new LocationAccessError(
    'POSITION_UNAVAILABLE',
    'Could not detect device location.'
  );
}

// Request actual GPS coordinates from device (with coarse fallback) and reverse geocode location name
export async function detectDeviceLocation(): Promise<{ latitude: number; longitude: number; name: string }> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new LocationAccessError(
      'UNSUPPORTED',
      'Location access is not supported by your browser.'
    );
  }

  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    throw new LocationAccessError(
      'INSECURE_CONTEXT',
      'Location access requires a secure (HTTPS) connection.'
    );
  }

  let position: GeolocationPosition;
  try {
    position = await getCurrentPositionAsync({
      timeout: 10000,
      enableHighAccuracy: true,
      maximumAge: 60000,
    });
  } catch (err) {
    const mapped = mapGeolocationError(err);
    if (mapped.code === 'PERMISSION_DENIED') {
      throw mapped;
    }
    // Retry once with lower-accuracy network/cached coordinates for indoor devices
    try {
      position = await getCurrentPositionAsync({
        timeout: 8000,
        enableHighAccuracy: false,
        maximumAge: 600000,
      });
    } catch (retryErr) {
      throw mapGeolocationError(retryErr);
    }
  }

  const lat = position.coords.latitude;
  const lng = position.coords.longitude;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new LocationAccessError(
      'POSITION_UNAVAILABLE',
      'Invalid geolocation coordinates received.'
    );
  }

  let detectedName = `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 6000) : null;

  try {
    const geoRes = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
      { signal: controller?.signal }
    );
    if (geoRes.ok) {
      const data = await geoRes.json();
      const city = data.city || data.locality || data.principalSubdivision;
      const country = data.countryName;
      if (city && country) {
        detectedName = `${city}, ${country}`;
      } else if (country) {
        detectedName = country;
      }
    }
  } catch {
    // fallback to coordinate string if reverse geocode fails
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  return { latitude: lat, longitude: lng, name: detectedName };
}
