/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __ayahpulseDeferredPrompt?: BeforeInstallPromptEvent | null;
    __ayahpulseInstalled?: boolean;
  }
}

interface PWASnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isDismissed: boolean;
  isPrompting: boolean;
}

const DISMISS_STORAGE_KEY = 'ayahpulse_install_dismissed';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    Boolean(window.__ayahpulseInstalled) ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAppleMobile =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isAppleMobile && !(window as unknown as { MSStream?: unknown }).MSStream;
}

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

const SERVER_SNAPSHOT: PWASnapshot = {
  deferredPrompt: null,
  isInstalled: false,
  isIOS: false,
  isDismissed: false,
  isPrompting: false,
};

let currentSnapshot: PWASnapshot =
  typeof window === 'undefined'
    ? SERVER_SNAPSHOT
    : {
        deferredPrompt: window.__ayahpulseDeferredPrompt ?? null,
        isInstalled: detectStandalone(),
        isIOS: detectIOS(),
        isDismissed: readDismissed(),
        isPrompting: false,
      };

const listeners = new Set<() => void>();
let listenersInitialized = false;

function updateSnapshot(patch: Partial<PWASnapshot>) {
  currentSnapshot = { ...currentSnapshot, ...patch };
  listeners.forEach((listener) => listener());
}

function ensurePWAListeners() {
  if (typeof window === 'undefined' || listenersInitialized) return;
  listenersInitialized = true;

  // Pick up any prompt event captured in index.html before module execution
  if (window.__ayahpulseDeferredPrompt && !currentSnapshot.deferredPrompt) {
    currentSnapshot = {
      ...currentSnapshot,
      deferredPrompt: window.__ayahpulseDeferredPrompt,
      isInstalled: false,
    };
  }
  if (window.__ayahpulseInstalled && !currentSnapshot.isInstalled) {
    currentSnapshot = {
      ...currentSnapshot,
      deferredPrompt: null,
      isInstalled: true,
    };
  }

  const handleBeforeInstall = (e: Event) => {
    e.preventDefault();
    const promptEvent = e as BeforeInstallPromptEvent;
    window.__ayahpulseDeferredPrompt = promptEvent;
    window.__ayahpulseInstalled = false;
    try {
      window.sessionStorage.removeItem(DISMISS_STORAGE_KEY);
    } catch (err) {
      console.debug('sessionStorage removeItem skipped:', err);
    }
    updateSnapshot({
      deferredPrompt: promptEvent,
      isInstalled: false,
      isDismissed: false,
    });
  };

  const handleAppInstalled = () => {
    window.__ayahpulseDeferredPrompt = null;
    window.__ayahpulseInstalled = true;
    updateSnapshot({
      deferredPrompt: null,
      isInstalled: true,
      isPrompting: false,
    });
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstall);
  window.addEventListener('appinstalled', handleAppInstalled);

  const standaloneMq = window.matchMedia('(display-mode: standalone)');
  const handleDisplayModeChange = (event: MediaQueryListEvent) => {
    if (event.matches) {
      window.__ayahpulseDeferredPrompt = null;
      window.__ayahpulseInstalled = true;
      updateSnapshot({
        deferredPrompt: null,
        isInstalled: true,
        isPrompting: false,
      });
    }
  };

  if (typeof standaloneMq.addEventListener === 'function') {
    standaloneMq.addEventListener('change', handleDisplayModeChange);
  }
}

// Register immediately at module load so lazy-loaded tabs never miss early beforeinstallprompt events
ensurePWAListeners();

function subscribe(listener: () => void): () => void {
  ensurePWAListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): PWASnapshot {
  return currentSnapshot;
}

function getServerSnapshot(): PWASnapshot {
  return SERVER_SNAPSHOT;
}

export function usePWAInstall() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    const promptEvent = currentSnapshot.deferredPrompt || window.__ayahpulseDeferredPrompt;
    if (!promptEvent || currentSnapshot.isPrompting) return false;

    updateSnapshot({ isPrompting: true });
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      window.__ayahpulseDeferredPrompt = null;

      if (outcome === 'accepted') {
        window.__ayahpulseInstalled = true;
        updateSnapshot({
          deferredPrompt: null,
          isInstalled: true,
          isPrompting: false,
        });
        return true;
      }

      updateSnapshot({
        deferredPrompt: null,
        isPrompting: false,
      });
      return false;
    } catch {
      window.__ayahpulseDeferredPrompt = null;
      updateSnapshot({
        deferredPrompt: null,
        isPrompting: false,
      });
      return false;
    }
  }, []);

  const dismissInstallPrompt = useCallback(() => {
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch (err) {
      console.debug('sessionStorage setItem skipped:', err);
    }
    updateSnapshot({ isDismissed: true });
  }, []);

  return {
    canInstall: !snapshot.isInstalled && Boolean(snapshot.deferredPrompt),
    isIOS: !snapshot.isInstalled && snapshot.isIOS,
    isInstalled: snapshot.isInstalled,
    isDismissed: snapshot.isDismissed,
    isPrompting: snapshot.isPrompting,
    promptInstall,
    dismissInstallPrompt,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator === 'undefined') return true;
    return navigator.onLine;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return isOnline;
}
