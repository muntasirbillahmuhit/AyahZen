/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Download, Loader2, PlusSquare, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWA';
import { useI18n } from '../i18n';

interface PWAInstallButtonProps {
  onInstallSuccess?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onInstallSuccess }) => {
  const {
    canInstall,
    isIOS,
    isInstalled,
    isDismissed,
    isPrompting,
    promptInstall,
    dismissInstallPrompt,
  } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    if (!showIOSModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSModal]);

  useEffect(() => {
    if (isInstalled && showIOSModal) {
      setShowIOSModal(false);
    }
  }, [isInstalled, showIOSModal]);

  if (isInstalled || isDismissed || (!canInstall && !isIOS)) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (canInstall) {
      const accepted = await promptInstall();
      if (accepted) {
        onInstallSuccess?.();
      }
      return;
    }
    if (isIOS) {
      setShowIOSModal(true);
    }
  };

  return (
    <>
      <section
        aria-label={t('settings.installApp')}
        className="theme-hero-card border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fadeIn"
      >
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl theme-accent-bg flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
          </div>
          <div className="min-w-0 space-y-0.5">
            <h3 className="font-extrabold text-sm sm:text-base theme-text-primary tracking-tight">
              {t('settings.installApp')}
            </h3>
            <p className="text-xs sm:text-sm theme-text-secondary leading-relaxed">
              {canInstall ? t('settings.installAppDesc') : t('settings.installAppIOSDesc')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isPrompting}
            onClick={handlePrimaryClick}
            className="min-h-[44px] flex-1 sm:flex-initial px-4 py-2.5 theme-accent-bg font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-xs active:scale-[0.98] transition-transform duration-150 disabled:opacity-70 disabled:cursor-wait"
          >
            {isPrompting ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : canInstall ? (
              <Download className="w-4 h-4 shrink-0" />
            ) : (
              <Share className="w-4 h-4 shrink-0" />
            )}
            <span>
              {isPrompting
                ? t('settings.installing')
                : canInstall
                ? t('settings.installButton')
                : t('settings.installIOSButton')}
            </span>
          </button>

          <button
            type="button"
            onClick={dismissInstallPrompt}
            className="min-h-[44px] px-3.5 py-2.5 theme-surface border font-semibold text-xs sm:text-sm theme-text-secondary hover:theme-text-primary rounded-xl whitespace-nowrap cursor-pointer transition-colors"
          >
            {t('settings.installNotNow')}
          </button>
        </div>
      </section>

      {showIOSModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSModal(false)}
          className="fixed inset-0 z-50 bg-[#0a1d14]/45 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="theme-modal border rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b theme-border">
              <h3 id="ios-install-title" className="font-extrabold text-base theme-text-primary">
                {t('settings.installIOSTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl theme-subtle border theme-text-muted hover:theme-text-primary cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm theme-text-secondary">
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl theme-accent-soft border flex items-center justify-center shrink-0">
                  <Share className="w-4 h-4" />
                </span>
                <p className="leading-relaxed pt-1">{t('settings.installIOSStep1')}</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-xl theme-accent-soft border flex items-center justify-center shrink-0">
                  <PlusSquare className="w-4 h-4" />
                </span>
                <p className="leading-relaxed pt-1">{t('settings.installIOSStep2')}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="min-h-[44px] w-full py-2.5 theme-accent-bg font-bold rounded-xl text-xs cursor-pointer shadow-xs"
            >
              {t('settings.done')}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useI18n();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)] border border-amber-300 bg-amber-50/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-md flex items-center gap-2 text-xs font-bold text-amber-950 pointer-events-none"
    >
      <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
      <span className="truncate">{t('settings.offlineMode')}</span>
    </div>
  );
};
