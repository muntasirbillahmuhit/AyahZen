/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useDeferredValue, useRef } from 'react';
import { Search, Bookmark, BookOpen, Share2, Check, RefreshCw, Loader2 } from 'lucide-react';
import { AUTHENTIC_HADITHS, ONLINE_HADITH_ENDPOINTS, fetchOnlineHadiths } from '../data/hadithData';
import { Hadith } from '../types';
import { useI18n } from '../i18n';
import { safeStorage, safeCopyToClipboard } from '../utils/storage';
import { loadScriptFonts } from '../utils/fontLoader';

const normalizeForSearch = (s: string) => {
  return (s || '')
    .normalize('NFKC')
    .replace(/\u09AF\u09BC/g, '\u09DF') // normalize decomposed য় to য়
    .replace(/\u09A1\u09BC/g, '\u09DC') // normalize ড় to ড়
    .replace(/\u09A2\u09BC/g, '\u09DD') // normalize ঢ় to ঢ়
    .replace(/নিয়্যাত/g, 'নিয়ত')
    .toLowerCase();
};

export const HadithTab: React.FC = () => {
  const { t, num } = useI18n();
  const [selectedCollection, setSelectedCollection] = useState<'all' | 'bukhari' | 'muslim' | 'riyadh' | 'abudawud' | 'tirmidhi' | 'nawawi40'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    const raw = safeStorage.getJSON<unknown>('ayahpulse_hadith_bookmarks', ['bukhari-1', 'bukhari-8', 'muslim-8']);
    if (!Array.isArray(raw)) return ['bukhari-1', 'bukhari-8', 'muslim-8'];
    return raw.filter((id): id is string => typeof id === 'string');
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hadithsList, setHadithsList] = useState<Hadith[]>(AUTHENTIC_HADITHS);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadFeedback, setLoadFeedback] = useState<string | null>(null);
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const isFirstBookmarksMountRef = useRef(true);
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
    if (isFirstBookmarksMountRef.current) {
      isFirstBookmarksMountRef.current = false;
      return;
    }
    safeStorage.setJSON('ayahpulse_hadith_bookmarks', bookmarkedIds);
  }, [bookmarkedIds]);

  const toggleBookmark = (id: string) => {
    setBookmarkedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleCopy = (hadith: Hadith) => {
    const bodyText = hadith.bengali || hadith.english || '';
    const sections = [
      `${hadith.collectionName} - ${hadith.bookReference}`,
      hadith.chapter,
      hadith.arabic,
      bodyText,
      hadith.explanation || ''
    ].filter((s) => Boolean(s && s.trim().length > 0));

    safeCopyToClipboard(sections.join('\n\n'));
    setCopiedId(hadith.id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setCopiedId(null);
    }, 2000);
  };

  const handleLoadOnlineMore = async () => {
    if (selectedCollection === 'all' || !ONLINE_HADITH_ENDPOINTS[selectedCollection]) return;
    setIsLoadingMore(true);
    setLoadFeedback(null);
    try {
      const more = await fetchOnlineHadiths(selectedCollection, 12);
      if (!isMountedRef.current) return;
      const existingIds = new Set(hadithsList.map(h => h.id));
      const newItems = more.filter(m => !existingIds.has(m.id));
      if (newItems.length > 0) {
        setHadithsList(prev => [...prev, ...newItems]);
      } else {
        setLoadFeedback(t('hadith.noMoreOnline'));
      }
    } catch {
      if (isMountedRef.current) {
        setLoadFeedback(t('hadith.offlineError'));
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoadingMore(false);
      }
    }
  };

  const bookmarkedSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  const filteredHadiths = useMemo(() => {
    const rawQuery = deferredSearchQuery.trim();
    const query = rawQuery ? normalizeForSearch(rawQuery) : '';

    return hadithsList.filter(h => {
      const matchesCollection = selectedCollection === 'all' || h.collection === selectedCollection;
      if (!matchesCollection) return false;
      if (showBookmarksOnly && !bookmarkedSet.has(h.id)) return false;
      if (!rawQuery) return true;

      const hadithText = normalizeForSearch(h.bengali || h.english || '');
      const explanationText = normalizeForSearch(h.explanation || '');
      const chapterText = normalizeForSearch(h.chapter);
      const narratorText = normalizeForSearch(h.narrator);
      const collectionText = h.collectionName.toLowerCase();
      const refText = h.bookReference.toLowerCase();
      const arabicText = h.arabic;

      return (
        hadithText.includes(query) ||
        explanationText.includes(query) ||
        chapterText.includes(query) ||
        narratorText.includes(query) ||
        collectionText.includes(query) ||
        refText.includes(query) ||
        arabicText.includes(rawQuery) ||
        h.hadithNumber.includes(query)
      );
    });
  }, [hadithsList, selectedCollection, deferredSearchQuery, showBookmarksOnly, bookmarkedSet]);

  const collectionLabels: Record<string, string> = {
    all: 'All',
    bukhari: t('hadith.bukhari'),
    muslim: t('hadith.muslim'),
    nawawi40: t('hadith.nawawi40'),
    riyadh: t('hadith.riyadh'),
    abudawud: t('hadith.abudawud'),
    tirmidhi: t('hadith.tirmidhi')
  };

  return (
    <div className="flex-1 pb-4 sm:pb-6 pt-safe-top px-3 sm:px-6 space-y-4 animate-fadeIn">
      {/* Header matching Celestial Hadith Screen */}
      <div className="flex items-center justify-between gap-2 pb-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl theme-accent-soft border flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold theme-text-primary tracking-tight text-balance truncate">
            {t('hadith.title')}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen((prev) => !prev)}
            className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              isSearchOpen || searchQuery ? 'theme-accent-bg border-transparent' : 'theme-surface-interactive theme-text-primary'
            }`}
            aria-label="Search Hadiths"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowBookmarksOnly(prev => !prev)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors duration-150 cursor-pointer border flex items-center gap-1.5 tabular-nums ${
              showBookmarksOnly ? 'theme-accent-bg border-transparent shadow-xs' : 'theme-surface-interactive theme-text-primary'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${showBookmarksOnly ? 'fill-current' : ''}`} />
            <span>{t('hadith.saved', { count: num(bookmarkedIds.length) })}</span>
          </button>
        </div>
      </div>

      {/* Collection Filter Row */}
      <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none select-none">
        {(
          [
            { key: 'all' },
            { key: 'bukhari' },
            { key: 'muslim' },
            { key: 'nawawi40' },
            { key: 'riyadh' },
            { key: 'abudawud' },
            { key: 'tirmidhi' },
          ] as const
        ).map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              setSelectedCollection(c.key);
              setShowBookmarksOnly(false);
              setLoadFeedback(null);
            }}
            className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors duration-150 cursor-pointer border ${
              selectedCollection === c.key && !showBookmarksOnly
                ? 'theme-accent-bg border-transparent shadow-xs'
                : 'theme-surface-interactive theme-text-secondary'
            }`}
          >
            {collectionLabels[c.key]}
          </button>
        ))}
      </div>

      {/* Collapsible Search Bar */}
      {(isSearchOpen || searchQuery.trim().length > 0) && (
        <div className="relative animate-fadeIn">
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 theme-accent-text pointer-events-none" />
          <input
            type="text"
            placeholder={t('hadith.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-[44px] theme-surface border rounded-2xl pl-10 pr-4 py-2.5 text-sm theme-text-primary placeholder:theme-text-muted focus:outline-none focus:ring-2 focus:ring-[var(--accent)] shadow-2xs"
          />
        </div>
      )}

      {/* Hadiths Grid */}
      {filteredHadiths.length === 0 ? (
        <div className="text-center py-12 theme-surface border rounded-2xl p-6">
          <BookOpen className="w-10 h-10 theme-accent-text mx-auto mb-2.5 opacity-60" />
          <h4 className="text-sm font-bold theme-text-primary">{t('hadith.noHadithsFound')}</h4>
          <p className="text-xs theme-text-muted mt-1 max-w-sm mx-auto">
            {showBookmarksOnly
              ? t('hadith.noSavedHadiths')
              : t('hadith.tryDifferentSearch')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
          {filteredHadiths.map(hadith => {
            const isBookmarked = bookmarkedSet.has(hadith.id);
            const hasArabic = Boolean(hadith.arabic && hadith.arabic.trim().length > 0);
            const hadithBodyBn = hadith.bengali || hadith.english || '';
            const isExpanded = expandedId === hadith.id;
            return (
              <article
                key={hadith.id}
                className="cv-card-auto theme-light-card border rounded-2xl p-4 sm:p-5 shadow-md flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b theme-border">
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-extrabold theme-light-card-text truncate block">
                      {hadith.collectionName}{' '}
                      <span className="theme-light-card-muted font-bold tabular-nums">
                        #{num(hadith.hadithNumber)}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(hadith)}
                      className="min-w-[40px] min-h-[40px] w-10 h-10 theme-accent-soft hover:bg-[#e5efe8] rounded-xl border flex items-center justify-center transition-colors duration-150 cursor-pointer"
                      title={t('hadith.copy')}
                      aria-label={t('hadith.copy')}
                    >
                      {copiedId === hadith.id ? <Check className="w-4 h-4 theme-accent-text" /> : <Share2 className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(hadith.id)}
                      className={`min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl border flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                        isBookmarked
                          ? 'theme-accent-bg border-transparent'
                          : 'theme-accent-soft theme-light-card-muted hover:theme-accent-text'
                      }`}
                      title={isBookmarked ? t('hadith.removeBookmark') : t('hadith.addBookmark')}
                      aria-label={isBookmarked ? t('hadith.removeBookmark') : t('hadith.addBookmark')}
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                {hasArabic && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="text-center font-arabic text-xl sm:text-2xl leading-[2.05] theme-light-card-text font-normal my-2 select-text"
                  >
                    {hadith.arabic}
                  </p>
                )}

                <p
                  dir="ltr"
                  lang="bn"
                  className="font-bengali text-[13.5px] sm:text-[15px] theme-light-card-text leading-[1.75] mb-2 select-text"
                >
                  {hadithBodyBn}
                </p>

                <p className="text-xs font-bold theme-light-card-accent mb-3 truncate">
                  ({hadith.bookReference})
                </p>

                {isExpanded && (
                  <div className="space-y-2 mb-3 pt-2 border-t theme-border animate-fadeIn">
                    <p dir="ltr" lang="bn" className="font-bengali text-xs font-bold theme-light-card-accent">
                      {hadith.chapter}
                    </p>
                    {hadith.explanation && (
                      <p
                        dir="ltr"
                        lang="bn"
                        className="font-bengali text-xs sm:text-[13px] theme-light-card-muted leading-[1.7] bg-[#faf6ec] border border-[#e5decb] rounded-xl px-3 py-2 select-text"
                      >
                        <strong className="theme-light-card-text font-semibold">তাৎপর্য ও শিক্ষা: </strong>
                        {hadith.explanation}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2 text-xs theme-light-card-muted font-medium">
                      <span className="truncate">
                        {hadith.narrator ? (
                          <>
                            {t('hadith.narrator')}{' '}
                            <strong lang="bn" className="font-bengali theme-light-card-text">
                              {hadith.narrator}
                            </strong>
                          </>
                        ) : (
                          hadith.collectionName
                        )}
                      </span>
                      <span lang="bn" className="font-bengali theme-light-card-accent font-bold shrink-0">
                        {hadith.grade}
                      </span>
                    </div>
                  </div>
                )}

                <div className="pt-1 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : hadith.id)}
                    className="min-h-[38px] px-5 py-1.5 rounded-full theme-accent-bg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>{isExpanded ? 'Show Less' : 'Read More ›'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Online Fetch Skeleton Cards */}
      {isLoadingMore && (
        <div
          className="grid grid-cols-1 lg:grid-cols-2 gap-3.5"
          aria-busy="true"
          aria-label={t('hadith.fetchingMore')}
        >
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="theme-light-card border rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b theme-border">
                <div className="h-4 w-40 rounded-md skeleton-shimmer" />
                <div className="flex items-center gap-1.5">
                  <div className="w-10 h-10 rounded-xl skeleton-shimmer" />
                  <div className="w-10 h-10 rounded-xl skeleton-shimmer" />
                </div>
              </div>
              <div className="space-y-2 py-1 flex flex-col items-center">
                <div className="h-5 w-11/12 rounded-lg skeleton-shimmer" />
                <div className="h-5 w-3/4 rounded-lg skeleton-shimmer" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-full rounded-md skeleton-shimmer" />
                <div className="h-3.5 w-11/12 rounded-md skeleton-shimmer" />
                <div className="h-3.5 w-2/3 rounded-md skeleton-shimmer" />
              </div>
              <div className="pt-1 flex justify-center">
                <div className="h-9 w-28 rounded-full skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Online Load More (English UI) */}
      {selectedCollection !== 'all' && Boolean(ONLINE_HADITH_ENDPOINTS[selectedCollection]) && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleLoadOnlineMore}
            disabled={isLoadingMore}
            className="min-h-[44px] w-full py-2.5 px-4 theme-surface-interactive border theme-accent-text text-xs font-bold rounded-2xl flex items-center justify-center space-x-2 cursor-pointer shadow-2xs disabled:opacity-50"
          >
            {isLoadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>{isLoadingMore ? t('hadith.fetchingMore') : t('hadith.loadMore')}</span>
          </button>
          {loadFeedback && (
            <p className="text-center text-xs theme-text-muted font-medium px-2">
              {loadFeedback}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
