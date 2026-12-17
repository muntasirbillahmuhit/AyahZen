/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ArrowLeft, Search, Copy, Check, X } from 'lucide-react';
import { ASMA_UL_HUSNA } from '../data/asmaUlHusna';
import { safeCopyToClipboard } from '../utils/storage';
import { loadScriptFonts } from '../utils/fontLoader';
import { useI18n } from '../i18n';

interface NamesOfAllahTabProps {
  onBack: () => void;
}

export const NamesOfAllahTab: React.FC<NamesOfAllahTabProps> = ({ onBack }) => {
  const { num } = useI18n();
  const [query, setQuery] = useState('');
  const [copiedNum, setCopiedNum] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadScriptFonts();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const filteredNames = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ASMA_UL_HUSNA;
    return ASMA_UL_HUSNA.filter(
      (n) =>
        n.transliteration.toLowerCase().includes(q) ||
        n.meaning.toLowerCase().includes(q) ||
        n.arabic.includes(query.trim()) ||
        String(n.number) === q
    );
  }, [query]);

  const handleCopy = (item: (typeof ASMA_UL_HUSNA)[number]) => {
    void safeCopyToClipboard(`${item.number}. ${item.arabic} (${item.transliteration}) — ${item.meaning}`);
    setCopiedNum(item.number);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopiedNum(null), 1800);
  };

  return (
    <div className="flex-1 pb-4 sm:pb-6 pt-safe-top px-3 sm:px-6 space-y-4 animate-fadeIn max-w-5xl mx-auto w-full">
      <div className="flex items-center gap-3 pb-2 border-b theme-border">
        <button
          type="button"
          onClick={onBack}
          className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center cursor-pointer shrink-0"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold theme-text-primary tracking-tight truncate">
            99 Names of Allah
          </h1>
          <p className="text-xs theme-text-muted truncate">
            Asma-ul-Husna · Arabic, Transliteration & Meaning
          </p>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 theme-accent-text pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, meaning, Arabic, or number..."
          className="w-full min-h-[44px] theme-surface border rounded-2xl pl-10 pr-10 py-2.5 text-sm theme-text-primary placeholder:theme-text-muted focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center theme-text-muted cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
        {filteredNames.map((item) => (
          <div
            key={item.number}
            className="theme-light-card border rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full theme-accent-bg text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                {num(item.number)}
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold theme-light-card-text truncate">
                  {item.transliteration}
                </h2>
                <p className="text-xs theme-light-card-muted truncate mt-0.5">
                  {item.meaning}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic text-xl sm:text-2xl theme-light-card-accent font-normal"
              >
                {item.arabic}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(item)}
                aria-label={`Copy ${item.transliteration}`}
                className="min-w-[36px] min-h-[36px] w-9 h-9 rounded-xl theme-accent-soft border hover:bg-[#e5efe8] flex items-center justify-center cursor-pointer transition-colors"
              >
                {copiedNum === item.number ? (
                  <Check className="w-3.5 h-3.5 theme-accent-text" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NamesOfAllahTab;
