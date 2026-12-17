/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { BookOpen, LayoutGrid, Settings as SettingsIcon, Moon, Calendar, ArrowLeftRight, ChevronRight } from 'lucide-react';
import { useI18n } from '../i18n';
import { TabType, HeaderDateMode } from '../types';
import { gregorianToHijri } from '../utils/hijri';
import { prefetchTabChunk } from '../utils/fontLoader';

interface NavigationProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  variant?: 'bottom' | 'top';
  currentDateStr?: string;
  headerDateMode?: HeaderDateMode;
  onToggleHeaderDateMode?: () => void;
}

const TOOL_SUB_TABS = new Set<TabType>([
  'tools',
  'hadith',
  'tasbeeh',
  'calendar',
  'dua',
  'qibla',
  'tracker',
  'youtube',
  'names',
  'calculator',
]);

const HomeNavIcon: React.FC<{ active: boolean; className?: string }> = ({
  active,
  className = 'w-5 h-5',
}) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={active ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={active ? '1.8' : '1.9'}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20v-9.5Z" />
    <path
      d="M9.5 21.5v-6a2.5 2.5 0 0 1 5 0v6"
      fill={active ? 'var(--bg-nav)' : 'none'}
      stroke={active ? 'var(--bg-nav)' : 'currentColor'}
    />
  </svg>
);

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  variant = 'bottom',
  currentDateStr: currentDateStrProp,
  headerDateMode: headerDateModeProp,
  onToggleHeaderDateMode,
}) => {
  const { t, num, lang } = useI18n();
  const [localDateMode, setLocalDateMode] = useState<HeaderDateMode>('gregorian');
  const dateMode = headerDateModeProp ?? localDateMode;
  const handleToggleDateMode = () => {
    if (onToggleHeaderDateMode) {
      onToggleHeaderDateMode();
    } else {
      setLocalDateMode((prev) => (prev === 'gregorian' ? 'hijri' : 'gregorian'));
    }
  };
  const currentDateStr = currentDateStrProp || new Date().toDateString();

  const hijriDate = useMemo(() => gregorianToHijri(new Date(currentDateStr)), [currentDateStr]);

  const gregorianFormatted = useMemo(() => {
    return new Date(currentDateStr).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }, [currentDateStr, lang]);

  if (variant === 'top') {
    const desktopTabs: Array<{ id: TabType; label: string }> = [
      { id: 'home', label: t('nav.home') },
      { id: 'quran', label: t('nav.quran') },
      { id: 'tools', label: t('nav.tools') },
      { id: 'hadith', label: t('nav.hadith') },
      { id: 'youtube', label: t('nav.youtube') },
      { id: 'settings', label: t('nav.settings') },
    ];

    return (
      <header className="hidden lg:block w-full shrink-0 border-b theme-border theme-nav backdrop-blur-md z-40">
        <div className="max-w-6xl mx-auto px-6 h-15 flex items-center justify-between gap-8">
          {/* Zone 1: App Icon + Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 cursor-pointer shrink-0 select-none whitespace-nowrap"
          >
            <img
              src="/pwa-192x192.png"
              alt="AyahPulse"
              className="w-8 h-8 rounded-[10px] object-contain shadow-xs shrink-0"
            />
            <span className="font-display text-xl font-bold tracking-tight theme-text-primary">
              Ayah<span className="theme-accent-text">Pulse</span>
            </span>
          </button>

          {/* Zone 2: Clean single-line Navigation Links */}
          <nav aria-label="Primary Navigation" className="flex items-center gap-1">
            {desktopTabs.map((tab) => {
              const isActive =
                activeTab === tab.id ||
                (tab.id === 'tools' &&
                  TOOL_SUB_TABS.has(activeTab) &&
                  activeTab !== 'hadith' &&
                  activeTab !== 'youtube');
              return (
                <button
                  key={tab.id}
                  type="button"
                  onMouseEnter={() => prefetchTabChunk(tab.id)}
                  onTouchStart={() => prefetchTabChunk(tab.id)}
                  onFocus={() => prefetchTabChunk(tab.id)}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                    isActive
                      ? 'theme-accent-text bg-[var(--accent-soft)]'
                      : 'theme-text-secondary hover:theme-text-primary hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Interactive Gregorian / Hijri Date Toggle + Calendar Action */}
          <div
            className={`flex items-center rounded-xl border overflow-hidden shrink-0 transition-colors ${
              activeTab === 'calendar'
                ? 'theme-accent-soft'
                : 'theme-border theme-surface-interactive'
            }`}
          >
            <button
              type="button"
              onClick={handleToggleDateMode}
              aria-pressed={dateMode === 'hijri'}
              title={
                dateMode === 'hijri'
                  ? 'Showing Hijri primary · Click for Gregorian'
                  : 'Showing Gregorian primary · Click for Hijri'
              }
              aria-label={`Header date: ${
                dateMode === 'hijri' ? hijriDate.formatted : gregorianFormatted
              }. Context: ${
                dateMode === 'hijri' ? gregorianFormatted : hijriDate.formattedShort
              }. Click to toggle Gregorian and Hijri dates.`}
              className="min-h-[40px] px-3 py-1.5 flex items-center gap-2 text-xs font-semibold cursor-pointer whitespace-nowrap tabular-nums hover:bg-[var(--bg-subtle)] transition-colors"
            >
              {dateMode === 'hijri' ? (
                <Moon className="w-3.5 h-3.5 theme-accent-text shrink-0" />
              ) : (
                <Calendar className="w-3.5 h-3.5 text-[#b57c26] shrink-0" />
              )}
              <span className="theme-text-primary font-bold">
                {dateMode === 'hijri' ? num(hijriDate.formattedShort) : gregorianFormatted}
              </span>
              <span aria-hidden="true" className="theme-text-muted">·</span>
              <span className="theme-text-muted font-medium">
                {dateMode === 'hijri' ? gregorianFormatted : num(hijriDate.formattedShort)}
              </span>
              <ArrowLeftRight className="w-3 h-3 theme-text-muted shrink-0 ml-0.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onMouseEnter={() => prefetchTabChunk('calendar')}
              onTouchStart={() => prefetchTabChunk('calendar')}
              onFocus={() => prefetchTabChunk('calendar')}
              onClick={() => setActiveTab('calendar')}
              className="min-h-[40px] px-2.5 border-l theme-border flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              title="Open Islamic Calendar"
              aria-label="Open Islamic Calendar"
            >
              <ChevronRight className="w-3.5 h-3.5 theme-text-muted" />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Mobile Bottom Navigation matching mockup: Home | Quran | Tools | Settings
  const mobileTabs: Array<{
    id: TabType;
    label: string;
    isActiveCheck: boolean;
    icon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: 'home',
      label: t('nav.home'),
      isActiveCheck: activeTab === 'home',
      icon: (active) => <HomeNavIcon active={active} className="w-5 h-5" />,
    },
    {
      id: 'quran',
      label: t('nav.quran'),
      isActiveCheck: activeTab === 'quran',
      icon: (active) => (
        <BookOpen className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
      ),
    },
    {
      id: 'tools',
      label: t('nav.tools'),
      isActiveCheck: TOOL_SUB_TABS.has(activeTab),
      icon: (active) => (
        <LayoutGrid
          className={`w-5 h-5 ${active ? 'fill-current/15' : ''}`}
          strokeWidth={active ? 2.4 : 1.9}
        />
      ),
    },
    {
      id: 'settings',
      label: t('nav.settings'),
      isActiveCheck: activeTab === 'settings',
      icon: (active) => (
        <SettingsIcon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
      ),
    },
  ];

  const bottomSurfaceBg =
    activeTab === 'home' || activeTab === 'quran'
      ? 'bg-[#E6EEF5]'
      : activeTab === 'tools'
        ? 'bg-[#edf7f0]'
        : activeTab === 'settings'
          ? 'bg-[#F5FAF6]'
          : 'theme-canvas';

  return (
    <div
      className={`lg:hidden w-full pb-safe pt-1 px-3.5 z-40 shrink-0 flex justify-center ${bottomSurfaceBg}`}
    >
      <nav
        aria-label="Bottom Navigation"
        className="w-full max-w-md grid grid-cols-4 items-center rounded-full bg-white/92 backdrop-blur-xl border border-white/95 shadow-[0_8px_28px_rgba(14,55,40,0.1)] p-1.5 gap-1"
      >
        {mobileTabs.map((tab) => {
          const isActive = tab.isActiveCheck;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              onTouchStart={() => prefetchTabChunk(tab.id)}
              onFocus={() => prefetchTabChunk(tab.id)}
              className="w-full min-w-0 flex items-center justify-center cursor-pointer select-none"
            >
              <div
                className={`w-full min-h-[48px] py-1 px-1.5 rounded-full flex flex-col items-center justify-center transition-all duration-150 ${
                  isActive
                    ? 'bg-[#D7EFE0] text-[#074A2E] shadow-2xs font-bold'
                    : 'text-[#33463B] hover:text-[#074A2E] font-medium'
                }`}
              >
                {tab.icon(isActive)}
                <span
                  className="text-[11px] mt-0.5 leading-none whitespace-nowrap truncate max-w-full"
                >
                  {tab.label}
                </span>
              </div>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
