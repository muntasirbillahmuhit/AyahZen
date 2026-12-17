/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, X, Calendar as CalendarIcon, Moon } from 'lucide-react';
import { getIslamicEvents } from '../data/islamicData';
import { getHijriDate, HIJRI_MONTHS_INFO } from '../utils/hijri';
import { useI18n } from '../i18n';
import { loadScriptFonts } from '../utils/fontLoader';

interface CalendarModalProps {
  isOpen?: boolean;
  isModal?: boolean;
  onClose: () => void;
}

export const CalendarModal: React.FC<CalendarModalProps> = ({
  isOpen = true,
  isModal = false,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'events' | 'months'>('events');
  const { t, num } = useI18n();

  useEffect(() => {
    if (isOpen) {
      loadScriptFonts();
    }
  }, [isOpen]);

  const today = new Date();
  const todayDateStr = today.toDateString();
  const liveHijriDate = useMemo(() => (isOpen ? getHijriDate(new Date(todayDateStr)) : ''), [isOpen, todayDateStr]);

  const sortedEvents = useMemo(() => {
    if (!isOpen) return [];
    const baseToday = new Date(todayDateStr);
    const todayStart = new Date(baseToday.getFullYear(), baseToday.getMonth(), baseToday.getDate()).getTime();
    const getDays = (gregorianDateStr: string): number | null => {
      try {
        const eventDate = new Date(gregorianDateStr);
        if (isNaN(eventDate.getTime())) return null;
        const eventStart = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate()).getTime();
        return Math.round((eventStart - todayStart) / (1000 * 60 * 60 * 24));
      } catch {
        return null;
      }
    };

    return [...getIslamicEvents(baseToday)]
      .map((event) => ({ event, daysUntil: getDays(event.gregorianDate) }))
      .sort((a, b) => {
        const daysA = a.daysUntil ?? 999;
        const daysB = b.daysUntil ?? 999;
        const isPastA = daysA < 0;
        const isPastB = daysB < 0;
        if (isPastA !== isPastB) return isPastA ? 1 : -1;
        if (isPastA && isPastB) return daysB - daysA;
        return daysA - daysB;
      });
  }, [isOpen, todayDateStr]);

  if (!isOpen) return null;

  const headerContent = (
    <div className="shrink-0 flex items-center justify-between gap-2 pb-3 border-b theme-border">
      <div className="flex items-center gap-2.5 min-w-0">
        {!isModal && (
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
        <div className="flex items-center space-x-2 theme-accent-text min-w-0">
          <Moon className="w-5 h-5 shrink-0" />
          <h2 className="font-display text-xl sm:text-2xl font-bold theme-text-primary truncate">{t('calendar.title')}</h2>
        </div>
      </div>
      {isModal && (
        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center theme-text-muted hover:theme-text-primary rounded-xl theme-subtle border cursor-pointer shrink-0"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      )}
    </div>
  );

  const bodyContent = (
    <>
      {/* Live Today Card */}
      <div className="shrink-0 my-3 theme-hero-card border rounded-2xl p-4 sm:p-5 flex items-center justify-between">
        <div className="min-w-0 pr-2">
          <span className="text-xs font-semibold theme-accent-text block truncate">
            {t('calendar.todayUmmAlQura')}
          </span>
          <h4 className="text-lg sm:text-xl font-extrabold mt-0.5 theme-text-primary tabular-nums">
            {num(liveHijriDate)}
          </h4>
          <p className="text-xs theme-text-secondary mt-0.5 tabular-nums">
            {num(today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))}
          </p>
        </div>
        <div className="w-11 h-11 rounded-xl theme-surface border flex items-center justify-center shrink-0">
          <CalendarIcon className="w-5 h-5 theme-accent-text" />
        </div>
      </div>

      {/* Segmented Tab Control */}
      <div className="shrink-0 grid grid-cols-2 gap-1.5 theme-subtle border p-1 rounded-2xl mb-3 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`min-h-[40px] py-2 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'events' ? 'theme-surface theme-accent-text shadow-2xs' : 'theme-text-secondary hover:theme-text-primary'
          }`}
        >
          {t('calendar.tabEvents')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('months')}
          className={`min-h-[40px] py-2 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'months' ? 'theme-surface theme-accent-text shadow-2xs' : 'theme-text-secondary hover:theme-text-primary'
          }`}
        >
          {t('calendar.tabMonths')}
        </button>
      </div>

      {/* Events View */}
      {activeTab === 'events' && (
        <div className={isModal ? 'flex-1 min-h-0 overflow-y-auto overscroll-y-contain scroll-touch space-y-2.5 pr-1' : 'space-y-2.5'}>
          <div className={!isModal ? 'grid grid-cols-1 md:grid-cols-2 gap-2.5' : 'space-y-2.5'}>
            {sortedEvents.map(({ event, daysUntil }, idx) => (
              <div
                key={idx}
                className="theme-surface border rounded-2xl p-3.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5 tabular-nums">
                  <span className="text-xs font-extrabold theme-accent-text">
                    {num(event.date)}
                  </span>
                  <div className="flex items-center space-x-1.5 text-xs shrink-0">
                    <span className="theme-text-muted font-medium">{num(event.gregorianDate)}</span>
                    {daysUntil !== null && (
                      <span className={`font-bold ${
                        daysUntil < 0
                          ? 'theme-text-muted'
                          : daysUntil === 0
                          ? 'theme-accent-text'
                          : daysUntil < 30
                          ? 'text-amber-700'
                          : 'theme-accent-text'
                      }`}>
                        · {daysUntil < 0 ? t('calendar.past') : daysUntil === 0 ? t('calendar.today') : t('calendar.inDays', { days: num(daysUntil) })}
                      </span>
                    )}
                  </div>
                </div>
                <h5 className="font-extrabold theme-text-primary text-xs sm:text-sm">{event.title}</h5>
                <p className="text-xs theme-text-secondary mt-0.5 leading-relaxed">{event.description}</p>
              </div>
            ))}
          </div>
          <div className="p-3 theme-subtle rounded-xl border text-[11px] theme-text-muted text-center mt-2">
            {t('calendar.note')}
          </div>
        </div>
      )}

      {/* 12 Hijri Months Reference */}
      {activeTab === 'months' && (
        <div className={isModal ? 'flex-1 min-h-0 overflow-y-auto overscroll-y-contain scroll-touch space-y-2.5 pr-1' : 'space-y-2.5'}>
          <div className="p-3 theme-accent-soft rounded-xl border text-xs leading-relaxed">
            {t('calendar.sacredMonthsNote')}
          </div>
          <div className={`grid ${isModal ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'} gap-2.5`}>
            {HIJRI_MONTHS_INFO.map(m => (
              <div
                key={m.number}
                className={`p-3 rounded-xl border text-xs flex flex-col justify-between ${
                  m.blessed
                    ? 'bg-amber-50 border-amber-200 theme-text-primary font-bold'
                    : m.sacred
                    ? 'theme-accent-soft'
                    : 'theme-surface theme-text-primary'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] theme-text-muted font-bold tabular-nums">{num(m.number)}</span>
                  <span className="font-arabic font-bold text-sm theme-text-arabic">{m.arabic}</span>
                </div>
                <div className="mt-1.5">
                  <span className="font-extrabold block truncate">{m.name}</span>
                  {m.sacred && (
                    <span className="text-[11px] font-semibold theme-accent-text">
                      {t('calendar.sacred')}
                    </span>
                  )}
                  {m.blessed && (
                    <span className="text-[11px] font-semibold text-amber-700">
                      {t('calendar.fasting')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0a1d14]/45 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain animate-fadeIn">
        <div className="theme-modal border rounded-2xl w-full max-w-md p-5 shadow-2xl relative max-h-[90dvh] flex flex-col overflow-hidden">
          {headerContent}
          {bodyContent}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-safe-top pb-4 sm:pb-6 animate-fadeIn">
      {headerContent}
      {bodyContent}
    </div>
  );
};

export default CalendarModal;
