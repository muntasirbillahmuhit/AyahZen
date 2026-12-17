/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowLeft, RefreshCw, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { Ayah, Surah } from '../types';
import { useI18n } from '../i18n';
import {
  TafsirBlock,
  getCachedTafsirBlocks,
  fetchTafsirBlocks
} from '../services/tafsirService';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface TafsirModalProps {
  ayah: Ayah;
  surah: Surah;
  cleanArabicText: string;
  onClose: () => void;
}

export const TafsirModal: React.FC<TafsirModalProps> = ({
  ayah,
  surah,
  cleanArabicText,
  onClose
}) => {
  const { t, num } = useI18n();
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  const cachedInitial = getCachedTafsirBlocks(surah.number, ayah.numberInSurah);
  const [blocks, setBlocks] = useState<TafsirBlock[] | null>(cachedInitial);
  const [isLoading, setIsLoading] = useState<boolean>(() => cachedInitial === null);
  const [hasError, setHasError] = useState<boolean>(false);
  const [retryTick, setRetryTick] = useState<number>(0);
  const [showVerseRef, setShowVerseRef] = useState<boolean>(true);

  // Reset scroll position synchronously before paint whenever opening or switching Ayah
  useIsomorphicLayoutEffect(() => {
    const mainEl = scrollBodyRef.current?.closest('main') || document.querySelector('main');
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'auto' });
      mainEl.scrollTop = 0;
    }
    setShowVerseRef(true);
  }, [surah.number, ayah.numberInSurah]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const cached = getCachedTafsirBlocks(surah.number, ayah.numberInSurah);
    if (cached && retryTick === 0) {
      setBlocks(cached);
      setIsLoading(false);
      setHasError(false);
      return;
    }

    let isCancelled = false;

    setBlocks(null);
    setHasError(false);
    setIsLoading(true);

    fetchTafsirBlocks(surah.number, ayah.numberInSurah, ayah.tafsir)
      .then((fetchedBlocks) => {
        if (isCancelled) return;
        setBlocks(fetchedBlocks);
        setHasError(false);
      })
      .catch(() => {
        if (isCancelled) return;
        setHasError(true);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [surah.number, ayah.numberInSurah, ayah.tafsir, retryTick]);

  return (
    <div
      ref={scrollBodyRef}
      className="flex-1 pb-4 sm:pb-6 pt-0 px-3 sm:px-6 space-y-4 animate-fadeIn max-w-3xl mx-auto w-full"
    >
      {/* Sticky Surah / Ayah Heading */}
      <div className="sticky top-0 z-30 -mx-3 sm:-mx-6 px-3 sm:px-6 pt-safe-compact pb-2.5 border-b theme-border theme-nav backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl theme-surface-interactive border cursor-pointer shrink-0 transition-colors"
            aria-label={t('quran.closeTafsir')}
            title={t('quran.closeTafsir')}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs theme-text-muted min-w-0">
              <span className="font-semibold truncate">{surah.englishName}</span>
              <span aria-hidden="true">·</span>
              <span dir="rtl" lang="ar" className="font-arabic text-sm theme-text-arabic shrink-0">
                {surah.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">{num(surah.number)}:{num(ayah.numberInSurah)}</span>
            </div>
            <h2
              id="tafsir-modal-title"
              className="font-display font-bold text-lg sm:text-xl theme-text-primary truncate mt-0.5"
            >
              {t('quran.tafsirTitle', { num: num(ayah.numberInSurah) })}
            </h2>
          </div>
        </div>
      </div>

      {/* Main Tafsir Reading Body */}
      <div className="text-xs sm:text-sm theme-text-secondary space-y-4">
          {/* Ayah & Bengali Translation Reference Card */}
          <div className="theme-surface border rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowVerseRef((prev) => !prev)}
              aria-expanded={showVerseRef}
              className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:opacity-90 transition-opacity"
            >
              <span className="text-xs font-bold theme-accent-text truncate">
                {showVerseRef ? t('quran.hideVerse') : t('quran.showVerse')}
              </span>
              {showVerseRef ? (
                <ChevronUp className="w-4 h-4 theme-accent-text shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 theme-accent-text shrink-0" />
              )}
            </button>

            {showVerseRef && (
              <div className="px-4 pb-3.5 pt-2.5 border-t theme-border space-y-3">
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-xl sm:text-2xl theme-text-arabic font-normal text-right leading-[2.05] select-text"
                >
                  {cleanArabicText}
                </p>
                <div className="pt-2.5 border-t theme-border">
                  <p className="font-semibold theme-text-muted text-[11px] mb-1">
                    {t('quran.translationLabel')}
                  </p>
                  <p
                    dir="ltr"
                    lang="bn"
                    className="font-bengali theme-text-primary text-[14px] sm:text-[15px] leading-[1.85] select-text"
                  >
                    {ayah.translation}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Commentary Section */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b theme-border">
              <p className="font-bold theme-accent-text text-xs sm:text-sm">
                {t('quran.commentaryLabel')}
              </p>
              <span className="text-[11px] theme-text-muted">
                {t('quran.tafsirSource')}
              </span>
            </div>

            {/* Dedicated Tafsir Loading Skeleton */}
            {isLoading && (
              <div
                className="py-2 space-y-4"
                aria-busy="true"
                aria-live="polite"
                aria-label={t('quran.loadingTafsir')}
              >
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold theme-accent-text">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{t('quran.loadingTafsir')}</span>
                </div>
                <div className="space-y-2.5">
                  <div className="h-4 w-2/5 rounded-lg skeleton-shimmer" />
                  <div className="h-3.5 w-full rounded-lg skeleton-shimmer" />
                  <div className="h-3.5 w-11/12 rounded-lg skeleton-shimmer" />
                  <div className="h-3.5 w-4/5 rounded-lg skeleton-shimmer" />
                </div>
                <div className="space-y-2.5 pt-2">
                  <div className="h-14 w-full rounded-xl skeleton-shimmer" />
                  <div className="h-3.5 w-full rounded-lg skeleton-shimmer" />
                  <div className="h-3.5 w-5/6 rounded-lg skeleton-shimmer" />
                </div>
              </div>
            )}

            {/* Offline / Failure Retry State */}
            {!isLoading && hasError && (
              <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
                <span className="font-medium leading-relaxed">
                  {t('quran.tafsirOffline')}
                </span>
                <button
                  type="button"
                  onClick={() => setRetryTick((n) => n + 1)}
                  className="min-h-[44px] px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl cursor-pointer shrink-0 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t('quran.retry')}</span>
                </button>
              </div>
            )}

            {/* Structured Tafsir Commentary Blocks (Bengali + Preserved Arabic Quotes) */}
            {!isLoading && !hasError && blocks && blocks.length > 0 && (
              <div className="space-y-3.5 select-text">
                {blocks.map((block, idx) => {
                  if (block.type === 'heading') {
                    return (
                      <h4
                        key={idx}
                        dir="ltr"
                        lang="bn"
                        className="font-bengali font-bold text-[14px] sm:text-[15.5px] theme-text-primary pt-2 first:pt-0 leading-[1.6]"
                      >
                        {block.text}
                      </h4>
                    );
                  }
                  if (block.type === 'arabic') {
                    return (
                      <p
                        key={idx}
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-lg sm:text-xl theme-text-arabic text-right leading-[2.0] px-3.5 py-2.5 theme-subtle border rounded-xl"
                      >
                        {block.text}
                      </p>
                    );
                  }
                  return (
                    <p
                      key={idx}
                      dir="ltr"
                      lang="bn"
                      className="font-bengali leading-[1.85] theme-text-secondary text-[14px] sm:text-[15px]"
                    >
                      {block.text}
                    </p>
                  );
                })}
              </div>
            )}

            {!isLoading && !hasError && (!blocks || blocks.length === 0) && (
              <p className="text-xs sm:text-sm theme-text-muted leading-relaxed py-2">
                {t('quran.noCommentary')}
              </p>
            )}
          </div>
        {/* Bottom Return Action */}
        <div className="pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full py-2.5 theme-accent-bg font-bold rounded-xl text-xs cursor-pointer shadow-xs transition-colors"
          >
            {t('quran.closeTafsir')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TafsirModal;
