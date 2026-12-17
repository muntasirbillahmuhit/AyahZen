/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useDeferredValue, useRef } from 'react';
import { ArrowLeft, Heart, Search, Copy, Check, X, BookOpen } from 'lucide-react';
import { COMPREHENSIVE_DUAS } from '../data/duaData';
import { Dua } from '../types';
import { useI18n, TKey } from '../i18n';
import { safeStorage, safeVibrate, safeCopyToClipboard } from '../utils/storage';
import { loadScriptFonts } from '../utils/fontLoader';

export interface DailyDuasProps {
  onClose?: () => void;
  isModal?: boolean;
  initialCategory?: string;
}

export const DailyDuas: React.FC<DailyDuasProps> = ({
  onClose,
  isModal = false,
  initialCategory = 'All'
}) => {
  const { t, num } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [favorites, setFavorites] = useState<string[]>(() => {
    const fallback = ['dua-sayyid-istighfar', 'dua-bismillah-protection', 'dua-waking-up'];
    const raw = safeStorage.getJSON<unknown>('ayahpulse_favorite_duas', fallback);
    if (!Array.isArray(raw)) return fallback;
    return raw.filter((id): id is string => typeof id === 'string');
  });
  const isFirstFavoritesMountRef = useRef(true);
  const isMountedRef = useRef(true);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadScriptFonts();
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isFirstFavoritesMountRef.current) {
      isFirstFavoritesMountRef.current = false;
      return;
    }
    safeStorage.setJSON('ayahpulse_favorite_duas', favorites);
  }, [favorites]);

  const toggleFavorite = (duaId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    safeVibrate(35);

    setFavorites((prev) =>
      prev.includes(duaId) ? prev.filter((id) => id !== duaId) : [...prev, duaId]
    );
  };

  const handleCopy = (dua: Dua, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const textToCopy = `${dua.title}\n\n${dua.arabic}\n\n${dua.transliteration}\n\n"${dua.translation}"\n\nReference: ${dua.reference}`;
    safeCopyToClipboard(textToCopy);
    setCopiedId(dua.id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setCopiedId(null);
    }, 2000);
  };

  const categoryOptions: Array<{ key: string; labelKey: TKey }> = [
    { key: 'All', labelKey: 'dua.catAll' },
    { key: 'Daily', labelKey: 'dua.catDaily' },
    { key: 'Morning/Evening', labelKey: 'dua.catMorningEvening' },
    { key: 'Protection', labelKey: 'dua.catProtection' },
    { key: 'Food', labelKey: 'dua.catFood' },
    { key: 'Distress', labelKey: 'dua.catDistress' },
    { key: 'Forgiveness', labelKey: 'dua.catForgiveness' },
    { key: 'Rizq', labelKey: 'dua.catRizq' },
    { key: 'Patience', labelKey: 'dua.catPatience' },
    { key: 'Travel', labelKey: 'dua.catTravel' },
    { key: 'Ramadan', labelKey: 'dua.catRamadan' },
  ];

  const categoryLabelMap: Record<string, TKey> = {
    'All': 'dua.catAll',
    'Morning/Evening': 'dua.catMorningEvening',
    'Daily': 'dua.catDaily',
    'Protection': 'dua.catProtection',
    'Food': 'dua.catFood',
    'Distress': 'dua.catDistress',
    'Forgiveness': 'dua.catForgiveness',
    'Rizq': 'dua.catRizq',
    'Patience': 'dua.catPatience',
    'Travel': 'dua.catTravel',
    'Ramadan': 'dua.catRamadan',
  };

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const filteredDuas = useMemo(() => {
    const query = deferredSearchQuery.toLowerCase().trim();
    return COMPREHENSIVE_DUAS.filter((d) => {
      if (activeTab === 'favorites' && !favoriteSet.has(d.id)) {
        return false;
      }

      const matchesCategory = selectedCategory === 'All' || d.category === selectedCategory;
      if (!matchesCategory) return false;

      if (!query) return true;
      return (
        d.title.toLowerCase().includes(query) ||
        d.translation.toLowerCase().includes(query) ||
        d.transliteration.toLowerCase().includes(query) ||
        d.arabic.includes(query) ||
        d.category.toLowerCase().includes(query)
      );
    });
  }, [activeTab, favoriteSet, selectedCategory, deferredSearchQuery]);

  const content = (
    <div className="flex flex-col flex-1 min-h-0 w-full">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b theme-border shrink-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          {!isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Back"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="w-10 h-10 rounded-xl theme-accent-soft border flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold theme-text-primary tracking-tight leading-tight truncate text-balance">
              {t('dua.dailyTitle')}
            </h2>
            <p className="text-xs theme-text-muted font-medium truncate mt-0.5">
              {t('dua.subtitle')}
            </p>
          </div>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center theme-text-muted hover:theme-text-primary rounded-xl theme-subtle border transition-colors duration-150 cursor-pointer shrink-0 ml-2 active:scale-95"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Primary Segmented Control: All Duas vs Favorites */}
      <div className="grid grid-cols-2 gap-1.5 theme-subtle p-1 rounded-2xl my-3 text-xs font-bold shrink-0 border">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`min-h-[44px] py-2 px-3 rounded-xl transition-colors duration-150 flex items-center justify-center space-x-1.5 cursor-pointer tabular-nums ${
            activeTab === 'all'
              ? 'theme-surface theme-accent-text shadow-xs'
              : 'theme-text-secondary hover:theme-text-primary'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="truncate">{t('dua.tabAll', { count: num(COMPREHENSIVE_DUAS.length) })}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('favorites')}
          className={`min-h-[44px] py-2 px-3 rounded-xl transition-colors duration-150 flex items-center justify-center space-x-1.5 cursor-pointer tabular-nums ${
            activeTab === 'favorites'
              ? 'theme-surface text-rose-500 shadow-xs'
              : 'theme-text-secondary hover:theme-text-primary'
          }`}
        >
          <Heart className={`w-4 h-4 shrink-0 ${favorites.length > 0 ? 'text-rose-500 fill-rose-500' : 'theme-text-muted'}`} />
          <span className="truncate">{t('dua.tabFavorites', { count: num(favorites.length) })}</span>
        </button>
      </div>

      {/* Search Input Bar */}
      <div className="relative mb-2.5 shrink-0">
        <Search className="absolute left-3.5 top-3.5 w-4 h-4 theme-accent-text pointer-events-none" />
        <input
          type="text"
          placeholder={t('dua.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full min-h-[44px] theme-surface border rounded-2xl pl-10 pr-11 py-2.5 text-xs sm:text-sm theme-text-primary placeholder:theme-text-muted focus:outline-none focus:ring-2 focus:ring-[var(--accent)] shadow-2xs"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="w-11 h-11 min-w-[44px] min-h-[44px] absolute right-0 top-0 theme-text-muted hover:theme-text-primary flex items-center justify-center rounded-xl cursor-pointer"
            title="Clear search"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Filter Bar */}
      <div className="flex space-x-1.5 overflow-x-auto pb-2 scrollbar-none select-none shrink-0 overscroll-contain">
        {categoryOptions.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setSelectedCategory(cat.key)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-150 cursor-pointer border flex items-center justify-center ${
              selectedCategory === cat.key
                ? 'theme-accent-bg border-transparent shadow-xs'
                : 'theme-surface-interactive theme-text-secondary'
            }`}
          >
            {t(cat.labelKey)}
          </button>
        ))}
      </div>

      {/* Duas List / Grid */}
      <div className={isModal ? 'flex-1 min-h-0 overflow-y-auto pr-1 pt-1 overscroll-y-contain scroll-touch' : 'pt-1'}>
        {filteredDuas.length === 0 ? (
          <div className="text-center py-12 theme-surface rounded-3xl border p-6 animate-fadeIn">
            {activeTab === 'favorites' ? (
              <>
                <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-2.5 border border-rose-200">
                  <Heart className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-extrabold theme-text-primary">
                  {t('dua.tabFavorites', { count: num(0) })}
                </h3>
                <p className="text-xs theme-text-muted mt-1 max-w-xs mx-auto leading-relaxed">
                  {t('dua.noFavorites')}
                </p>
                <button
                  type="button"
                  onClick={() => { setActiveTab('all'); setSelectedCategory('All'); }}
                  className="min-h-[44px] mt-4 px-4 py-2.5 theme-accent-bg font-bold text-xs rounded-xl shadow-xs cursor-pointer transition-transform duration-150 active:scale-95 inline-flex items-center justify-center"
                >
                  {t('dua.tabAll', { count: num(COMPREHENSIVE_DUAS.length) })}
                </button>
              </>
            ) : (
              <>
                <BookOpen className="w-10 h-10 theme-accent-text mx-auto mb-2 opacity-60" />
                <h3 className="text-sm font-bold theme-text-primary">{t('dua.noDuasFound')}</h3>
                <p className="text-xs theme-text-muted mt-1">
                  {searchQuery ? `"${searchQuery}"` : ''}
                </p>
                {selectedCategory !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('All')}
                    className="min-h-[44px] mt-3 px-4 py-2 theme-subtle theme-text-primary text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    {t('dua.catAll')}
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className={`grid grid-cols-1 ${!isModal ? 'lg:grid-cols-2' : ''} gap-3.5`}>
            {filteredDuas.map((dua) => {
              const isFav = favoriteSet.has(dua.id);
              const isCopied = copiedId === dua.id;
              const categoryLabel = categoryLabelMap[dua.category] ? t(categoryLabelMap[dua.category]) : dua.category;

              return (
                <article
                  key={dua.id}
                  className={`cv-card-auto theme-surface border rounded-2xl p-4 sm:p-5 transition-colors duration-150 relative ${
                    isFav ? 'ring-1 ring-[var(--accent)]/35' : ''
                  }`}
                >
                  {/* Card Top: Unboxed Category Label & Actions */}
                  <div className="flex items-center justify-between gap-2 mb-2.5 pb-2.5 border-b theme-border">
                    <span className="text-xs font-semibold theme-accent-text truncate">
                      {categoryLabel}
                    </span>

                    <div className="flex items-center space-x-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleCopy(dua, e)}
                        className={`min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl border transition-colors duration-150 cursor-pointer active:scale-95 ${
                          isCopied
                            ? 'theme-accent-bg border-transparent'
                            : 'theme-subtle theme-text-secondary hover:theme-accent-text'
                        }`}
                        title={isCopied ? t('dua.copied') : t('dua.copy')}
                        aria-label={t('dua.copy')}
                      >
                        {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(dua.id, e)}
                        className={`min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl border transition-colors duration-150 cursor-pointer active:scale-95 ${
                          isFav
                            ? 'bg-rose-50 text-rose-600 border-rose-200'
                            : 'theme-subtle theme-text-muted hover:text-rose-500'
                        }`}
                        title={isFav ? t('dua.unfavorite') : t('dua.favorite')}
                        aria-label={isFav ? t('dua.unfavorite') : t('dua.favorite')}
                      >
                        <Heart
                          className={`w-4 h-4 transition-transform duration-150 ${
                            isFav ? 'fill-current text-rose-500 scale-110' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <h4 className="font-extrabold text-xs sm:text-sm theme-text-primary leading-snug mb-2">
                    {dua.title}
                  </h4>

                  <p
                    className="text-right font-arabic text-xl sm:text-2xl leading-loose theme-text-arabic font-bold my-2 select-text tracking-normal"
                    dir="rtl"
                  >
                    {dua.arabic}
                  </p>

                  <p className="text-xs sm:text-[13px] theme-accent-text font-semibold italic mb-1.5 select-text leading-relaxed">
                    {dua.transliteration}
                  </p>

                  <p className="text-xs sm:text-[13px] theme-text-secondary leading-relaxed select-text">
                    "{dua.translation}"
                  </p>

                  {dua.virtue && (
                    <div className="mt-3 p-3 theme-subtle border rounded-xl text-xs theme-text-secondary leading-relaxed">
                      <strong className="font-semibold theme-accent-text">{t('dua.virtue')}</strong>{' '}
                      {dua.virtue}
                    </div>
                  )}

                  <div className="mt-3 pt-2.5 border-t theme-border flex items-center justify-between text-[11px] theme-text-muted font-medium">
                    <span className="truncate">
                      {t('dua.reference')} <strong className="theme-text-primary">{dua.reference}</strong>
                    </span>
                    {isFav && (
                      <span className="text-[11px] text-rose-500 font-semibold flex items-center space-x-1 shrink-0 ml-2">
                        <Heart className="w-3 h-3 fill-current inline" />
                        <span>{t('dua.tabFavorites', { count: '' }).replace(/[()]/g, '').trim()}</span>
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0a1d14]/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overscroll-contain animate-fadeIn">
        <div className="theme-modal border rounded-2xl w-full max-w-lg p-4 sm:p-5 shadow-2xl relative max-h-[92dvh] flex flex-col overflow-hidden">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-safe-top pb-4 sm:pb-6 animate-fadeIn flex flex-col">
      {content}
    </div>
  );
};
