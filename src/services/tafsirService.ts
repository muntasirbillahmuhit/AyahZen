/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { safeStorage } from '../utils/storage';

export interface TafsirBlock {
  type: 'heading' | 'arabic' | 'paragraph';
  text: string;
}

const MAX_CACHED_TAFSIRS = 15;
const TAFSIR_CACHE_PREFIX = 'ayahpulse_tafsir_bn_';
const TAFSIR_LRU_KEY = 'ayahpulse_tafsir_bn_lru';
const memoryCache = new Map<string, TafsirBlock[]>();
const inFlightTafsir = new Map<string, Promise<TafsirBlock[]>>();

function getCacheKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function isPredominantlyArabic(text: string): boolean {
  const arabicChars = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) || []).length;
  const nonArabicLetters = (text.match(/[A-Za-z\u0980-\u09FF]/g) || []).length;
  return arabicChars >= 6 && arabicChars > nonArabicLetters;
}

function parseTafsirHtml(rawText: string): TafsirBlock[] {
  if (!rawText || typeof rawText !== 'string') return [];

  // Strip non-content script/style blocks, then normalize block boundaries into structured tokens
  const tokenized = rawText
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/<h[1-6][^>]*>/gi, '\n[[HEAD]]')
    .replace(/<\/h[1-6]>/gi, '[[/HEAD]]\n')
    .replace(/<\/?(?:p|div|section|article|li|blockquote|br|hr)\b[^>]*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, ' ');

  const lines = tokenized
    .split('\n')
    .map((line) => decodeHtmlEntities(line).replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0 && line !== '[[HEAD]][[/HEAD]]');

  const blocks: TafsirBlock[] = [];

  for (const line of lines) {
    if (line.startsWith('[[HEAD]]')) {
      const cleanHeading = line.replace(/\[\[\/?HEAD\]\]/g, '').trim();
      if (cleanHeading) {
        blocks.push({ type: 'heading', text: cleanHeading });
      }
      continue;
    }

    const cleanLine = line.replace(/\[\[\/?HEAD\]\]/g, '').trim();
    if (!cleanLine) continue;

    blocks.push({
      type: isPredominantlyArabic(cleanLine) ? 'arabic' : 'paragraph',
      text: cleanLine
    });
  }

  return blocks;
}

function getValidatedTafsirLru(): string[] {
  const raw = safeStorage.getJSON<unknown>(TAFSIR_LRU_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((k): k is string => typeof k === 'string' && k.length > 0);
}

function saveTafsirToCache(key: string, blocks: TafsirBlock[]): void {
  if (blocks.length === 0) return;
  memoryCache.set(key, blocks);

  try {
    // Cap individual localStorage item at 120 KB so multi-paragraph Bengali Tafsir persists offline safely
    const serialized = JSON.stringify(blocks);
    if (serialized.length > 120000) return;

    try {
      safeStorage.setItem(`${TAFSIR_CACHE_PREFIX}${key}`, serialized);
    } catch {
      const lru = getValidatedTafsirLru();
      const evicted = lru.splice(-4);
      evicted.forEach((k) => safeStorage.removeItem(`${TAFSIR_CACHE_PREFIX}${k}`));
      safeStorage.setJSON(TAFSIR_LRU_KEY, lru);
      safeStorage.setItem(`${TAFSIR_CACHE_PREFIX}${key}`, serialized);
    }

    let lru = getValidatedTafsirLru();
    lru = [key, ...lru.filter((k) => k !== key)];
    while (lru.length > MAX_CACHED_TAFSIRS) {
      const evicted = lru.pop();
      if (evicted) safeStorage.removeItem(`${TAFSIR_CACHE_PREFIX}${evicted}`);
    }
    safeStorage.setJSON(TAFSIR_LRU_KEY, lru);
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getCachedTafsirBlocks(surahNumber: number, ayahNumber: number): TafsirBlock[] | null {
  const key = getCacheKey(surahNumber, ayahNumber);
  const inMem = memoryCache.get(key);
  if (inMem && inMem.length > 0) return inMem;

  const stored = safeStorage.getJSON<unknown>(`${TAFSIR_CACHE_PREFIX}${key}`, null);
  if (
    Array.isArray(stored) &&
    stored.length > 0 &&
    stored.every(
      (b): b is TafsirBlock =>
        Boolean(b) &&
        typeof b === 'object' &&
        typeof (b as TafsirBlock).text === 'string' &&
        ((b as TafsirBlock).type === 'heading' ||
          (b as TafsirBlock).type === 'arabic' ||
          (b as TafsirBlock).type === 'paragraph')
    )
  ) {
    memoryCache.set(key, stored);
    return stored;
  }
  return null;
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number): Promise<unknown> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const res = await fetch(url, { signal: controller?.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as unknown;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function extractTafsirText(payload: unknown, nestedKey: boolean): string | null {
  if (!payload || typeof payload !== 'object') return null;
  if (nestedKey) {
    const tafsir = (payload as { tafsir?: unknown }).tafsir;
    if (!tafsir || typeof tafsir !== 'object') return null;
    const text = (tafsir as { text?: unknown }).text;
    return typeof text === 'string' && text.trim().length > 0 ? text : null;
  }
  const text = (payload as { text?: unknown }).text;
  return typeof text === 'string' && text.trim().length > 0 ? text : null;
}

export async function fetchTafsirBlocks(
  surahNumber: number,
  ayahNumber: number,
  localFallbackText?: string
): Promise<TafsirBlock[]> {
  const key = getCacheKey(surahNumber, ayahNumber);
  const cached = getCachedTafsirBlocks(surahNumber, ayahNumber);
  if (cached) return cached;

  const existing = inFlightTafsir.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<TafsirBlock[]> => {
    try {
      // If device is offline, immediately return local fallback without network timeout delay
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (localFallbackText && localFallbackText.trim().length > 0) {
          return [{ type: 'paragraph', text: localFallbackText.trim() }];
        }
        throw new Error('Tafsir unavailable offline');
      }

      // Race Primary (Quran.com v4 Ibn Kathir Bengali id=164) and CDN Mirror (jsDelivr) in parallel
      try {
        const blocks = await Promise.any([
          fetchJsonWithTimeout(
            `https://api.quran.com/api/v4/tafsirs/164/by_ayah/${surahNumber}:${ayahNumber}`,
            5000
          ).then((primary) => {
            const rawText = extractTafsirText(primary, true);
            if (rawText) {
              const parsed = parseTafsirHtml(rawText);
              if (parsed.length > 0) return parsed;
            }
            throw new Error('Empty primary tafsir');
          }),
          fetchJsonWithTimeout(
            `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/bn-tafseer-ibn-e-kaseer/${surahNumber}/${ayahNumber}.json`,
            4500
          ).then((fallback) => {
            const rawText = extractTafsirText(fallback, false);
            if (rawText) {
              const parsed = parseTafsirHtml(rawText);
              if (parsed.length > 0) return parsed;
            }
            throw new Error('Empty CDN tafsir');
          }),
        ]);

        saveTafsirToCache(key, blocks);
        return blocks;
      } catch (err) {
        console.debug('Primary Ibn Kathir tafsir sources unavailable, falling back:', err);
      }

      // Tertiary Verified Bengali Fallback: Quran.com API v4 — Tafsir Abu Bakr Zakaria (id=166)
      try {
        const tertiary = await fetchJsonWithTimeout(
          `https://api.quran.com/api/v4/tafsirs/166/by_ayah/${surahNumber}:${ayahNumber}`,
          4500
        );
        const rawText = extractTafsirText(tertiary, true);
        if (rawText) {
          const blocks = parseTafsirHtml(rawText);
          if (blocks.length > 0) {
            saveTafsirToCache(key, blocks);
            return blocks;
          }
        }
      } catch (err) {
        console.debug('Tertiary Bengali tafsir fallback unavailable:', err);
      }

      // Offline partial ayah commentary fallback (Bengali)
      if (localFallbackText && localFallbackText.trim().length > 0) {
        return [{ type: 'paragraph', text: localFallbackText.trim() }];
      }

      throw new Error('Tafsir unavailable');
    } finally {
      inFlightTafsir.delete(key);
    }
  })();

  inFlightTafsir.set(key, promise);
  return promise;
}
