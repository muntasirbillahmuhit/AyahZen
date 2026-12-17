/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { isConstrainedConnection } from '../utils/fontLoader';
import { safeStorage } from '../utils/storage';

const CRITICAL_CACHE_NAME = 'ayahpulse-critical-v2';
const WARM_STATUS_KEY = 'ayahpulse_critical_warmed_v2';
const CONCURRENCY_LIMIT = 2;
const FETCH_TIMEOUT_MS = 8000;

const CRITICAL_URLS = [
  'https://api.alquran.cloud/v1/surah/1/editions/quran-uthmani,bn.bengali,en.transliteration',
  'https://api.alquran.cloud/v1/surah/36/editions/quran-uthmani,bn.bengali,en.transliteration',
  'https://api.alquran.cloud/v1/surah/67/editions/quran-uthmani,bn.bengali,en.transliteration',
  'https://api.alquran.cloud/v1/surah/112/editions/quran-uthmani,bn.bengali,en.transliteration',
];

// Cache API utility for offline storage of critical Quranic text (Arabic + Bengali)
export async function cacheCriticalIslamicData(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  if (isConstrainedConnection()) return;
  if (safeStorage.getItem(WARM_STATUS_KEY) === '1') return;

  try {
    await caches.delete('ayahpulse-critical-v1').catch((err) => {
      console.debug('Legacy cache deletion skipped:', err);
    });
    const cache = await caches.open(CRITICAL_CACHE_NAME);

    let nextIndex = 0;
    let cachedCount = 0;

    const worker = async () => {
      while (nextIndex < CRITICAL_URLS.length) {
        if (isConstrainedConnection()) return;
        const url = CRITICAL_URLS[nextIndex++];
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timerId = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;

        try {
          const existing = await cache.match(url);
          if (existing) {
            cachedCount++;
            continue;
          }
          const response = await fetch(url, { signal: controller?.signal });
          if (response && response.status === 200) {
            await cache.put(url, response);
            cachedCount++;
          }
        } catch {
          // Ignore individual network failures during background warming
        } finally {
          if (timerId !== null) clearTimeout(timerId);
        }
      }
    };

    const workers = Array.from({ length: Math.min(CONCURRENCY_LIMIT, CRITICAL_URLS.length) }, () =>
      worker()
    );
    await Promise.allSettled(workers);

    if (cachedCount >= CRITICAL_URLS.length) {
      safeStorage.setItem(WARM_STATUS_KEY, '1');
    }
  } catch (err) {
    console.warn('Failed to pre-cache critical Quran data:', err);
  }
}
