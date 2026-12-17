/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TabType } from '../types';

type ConnectionInfo = {
  saveData?: boolean;
  effectiveType?: string;
};

export function isConstrainedConnection(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (!navigator.onLine) return true;
  const conn = (navigator as Navigator & { connection?: ConnectionInfo }).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g';
}

export function scheduleIdleTask(callback: () => void, timeoutMs = 2500): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };

  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(callback, { timeout: timeoutMs });
    return () => {
      win.cancelIdleCallback?.(id);
    };
  }

  const timerId = window.setTimeout(callback, Math.min(timeoutMs, 1200));
  return () => window.clearTimeout(timerId);
}

let scriptFontsRequested = false;

/**
 * Loads Arabic (Amiri) and Bengali (Hind Siliguri) webfonts on demand
 * without blocking initial Home screen rendering.
 */
export function loadScriptFonts(): void {
  if (scriptFontsRequested || typeof document === 'undefined') return;
  if (document.getElementById('ayahpulse-script-fonts')) {
    scriptFontsRequested = true;
    return;
  }

  scriptFontsRequested = true;
  const link = document.createElement('link');
  link.id = 'ayahpulse-script-fonts';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Hind+Siliguri:wght@400;500;600;700&display=swap';
  document.head.appendChild(link);
}

const prefetchedTabs = new Set<string>();

export function prefetchTabChunk(tab: TabType): void {
  if (tab === 'home' || prefetchedTabs.has(tab)) return;
  prefetchedTabs.add(tab);

  switch (tab) {
    case 'quran':
      loadScriptFonts();
      void import('../components/QuranTab');
      break;
    case 'qibla':
      void import('../components/QiblaTab');
      break;
    case 'hadith':
      loadScriptFonts();
      void import('../components/HadithTab');
      break;
    case 'youtube':
      loadScriptFonts();
      void import('../components/YouTubeTab');
      break;
    case 'settings':
      void import('../components/SettingsTab');
      break;
    case 'tools':
      loadScriptFonts();
      void import('../components/ToolsTab');
      break;
    case 'names':
      loadScriptFonts();
      void import('../components/NamesOfAllahTab');
      break;
    case 'calculator':
      void import('../components/IslamicCalculatorTab');
      break;
    case 'tasbeeh':
      loadScriptFonts();
      void import('../components/TasbeehModal');
      break;
    case 'calendar':
      loadScriptFonts();
      void import('../components/CalendarModal');
      break;
    case 'dua':
      loadScriptFonts();
      void import('../components/DailyDuas');
      break;
    case 'tracker':
      void import('../components/PrayerTrackerModal');
      break;
  }
}
