/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  BookOpen,
  Briefcase,
  LayoutGrid,
  Heart,
  Play,
  Calendar,
  Compass,
  Check,
  ChevronRight,
} from 'lucide-react';
import { TabType } from '../types';
import { prefetchTabChunk } from '../utils/fontLoader';

interface ToolsTabProps {
  setActiveTab: (tab: TabType) => void;
}

interface ToolRowItem {
  id: TabType;
  title: string;
  subtitle: string;
  circleClass: string;
  icon: React.ReactNode;
}

interface ToolSectionGroup {
  id: string;
  title: string;
  headerBadgeClass: string;
  headerIcon: React.ReactNode;
  items: ToolRowItem[];
}

const TasbeehBarsIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <rect x="4.5" y="10" width="3.6" height="9" rx="1.8" />
    <rect x="10.2" y="6" width="3.6" height="13" rx="1.8" />
    <circle cx="17.8" cy="7.2" r="2.1" />
    <rect x="16.3" y="9.6" width="3" height="9.4" rx="1.5" />
  </svg>
);

const CalculatorFilledIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M7 2.5h10a2.5 2.5 0 0 1 2.5 2.5v14a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 19V5A2.5 2.5 0 0 1 7 2.5Zm1 3.2v3h8v-3H8Zm0 5.3v2h2.2v-2H8Zm3.4 0v2h2.2v-2h-2.2Zm3.4 0v2H17v-2h-2.2ZM8 14.5v2h2.2v-2H8Zm3.4 0v2h2.2v-2h-2.2Zm3.4 0v2H17v-2h-2.2Z" />
  </svg>
);

export const ToolsTab: React.FC<ToolsTabProps> = ({ setActiveTab }) => {
  const sections = useMemo<ToolSectionGroup[]>(
    () => [
      {
        id: 'knowledge',
        title: 'Knowledge & Reflection',
        headerBadgeClass: 'bg-gradient-to-br from-[#0e7a46] to-[#065730] text-white',
        headerIcon: <BookOpen className="w-4 h-4 stroke-[2.2]" />,
        items: [
          {
            id: 'dua',
            title: 'Dua Collection',
            subtitle: 'Authentic duas from Quran & Sunnah',
            circleClass: 'bg-gradient-to-br from-[#faebd0] to-[#f2dfb8] text-[#8d6114]',
            icon: <Heart className="w-5 h-5 stroke-[2.1]" />,
          },
          {
            id: 'hadith',
            title: 'Hadith Library',
            subtitle: 'Sahih collections, search & bookmarks',
            circleClass: 'bg-gradient-to-br from-[#d7f5e3] to-[#b8edd0] text-[#056839]',
            icon: <BookOpen className="w-5 h-5 stroke-[2.1]" />,
          },
          {
            id: 'names',
            title: '99 Names of Allah',
            subtitle: 'Asma-ul-Husna with meanings',
            circleClass: 'bg-gradient-to-br from-[#e3f7d1] to-[#c7efad] text-[#0b6926]',
            icon: (
              <span className="font-arabic text-xl font-bold leading-none select-none">
                الله
              </span>
            ),
          },
          {
            id: 'youtube',
            title: 'Scholar Lectures',
            subtitle: 'Verified video Tafsir & reminders',
            circleClass: 'bg-gradient-to-br from-[#d8edff] to-[#add8ff] text-[#0b68d4]',
            icon: <Play className="w-5 h-5 fill-current ml-0.5" />,
          },
        ],
      },
      {
        id: 'utilities',
        title: 'Utilities',
        headerBadgeClass: 'bg-gradient-to-br from-[#0e7a46] to-[#065730] text-white',
        headerIcon: <Briefcase className="w-4 h-4 fill-current" />,
        items: [
          {
            id: 'calculator',
            title: 'Islamic Calculator',
            subtitle: 'Zakat estimator & Hijri date converter',
            circleClass: 'bg-gradient-to-br from-[#cef8d6] to-[#a5efc0] text-[#0a732d]',
            icon: <CalculatorFilledIcon className="w-5 h-5" />,
          },
          {
            id: 'calendar',
            title: 'Hijri Calendar',
            subtitle: 'Islamic dates & major events',
            circleClass: 'bg-gradient-to-br from-[#e3ddff] to-[#ccc1ff] text-[#4c24d6]',
            icon: <Calendar className="w-5 h-5 stroke-[2.2]" />,
          },
        ],
      },
      {
        id: 'more',
        title: 'More Tools',
        headerBadgeClass: 'bg-white text-[#08693a] border border-[#cde6d6]',
        headerIcon: <LayoutGrid className="w-4 h-4 stroke-[2.2]" />,
        items: [
          {
            id: 'qibla',
            title: 'Qibla Finder',
            subtitle: 'Live compass & Kaaba distance',
            circleClass: 'bg-gradient-to-br from-[#cef8e0] to-[#a0eec6] text-[#076c37]',
            icon: <Compass className="w-5 h-5 stroke-[2.2]" />,
          },
          {
            id: 'tasbeeh',
            title: 'Digital Tasbeeh',
            subtitle: 'Dhikr counter with targets & haptics',
            circleClass: 'bg-gradient-to-br from-[#e5dfff] to-[#cec2ff] text-[#4a22d4]',
            icon: <TasbeehBarsIcon className="w-5 h-5" />,
          },
          {
            id: 'tracker',
            title: 'Salah Tracker',
            subtitle: 'Daily 5-prayer log & 7-day streak',
            circleClass:
              'bg-gradient-to-br from-[#23b95d] to-[#066d32] text-white shadow-xs',
            icon: <Check className="w-6 h-6 stroke-[3]" />,
          },
        ],
      },
    ],
    []
  );

  return (
    <div className="flex-1 w-full px-3.5 sm:px-6 pt-safe-top pb-3 sm:pb-5 space-y-5 animate-fadeIn bg-gradient-to-b from-[#eff8f2] via-[#f7fbf8] to-[#edf7f0]">
      <div className="max-w-2xl mx-auto space-y-5">
        {sections.map((section) => (
          <section key={section.id} className="space-y-2.5">
            {/* Pill Section Header + Horizontal Emerald Line */}
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-2.5 bg-white/95 rounded-full pl-1.5 pr-4 py-1 shadow-[0_2px_8px_rgba(10,74,42,0.06)] border border-[#e3efe7] shrink-0">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${section.headerBadgeClass}`}
                >
                  {section.headerIcon}
                </span>
                <h2 className="text-[15px] font-extrabold text-[#12261c] tracking-tight">
                  {section.title}
                </h2>
              </div>
              <div
                aria-hidden="true"
                className="h-[1.5px] flex-1 bg-[#2a8654]/65 rounded-full"
              />
            </div>

            {/* Tool Cards */}
            <div className="space-y-2.5">
              {section.items.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onMouseEnter={() => prefetchTabChunk(tool.id)}
                  onTouchStart={() => prefetchTabChunk(tool.id)}
                  onFocus={() => prefetchTabChunk(tool.id)}
                  onClick={() => setActiveTab(tool.id)}
                  className="w-full text-left bg-white hover:bg-[#fcfffd] border border-[#e2efe6] hover:border-[#bfe0cb] rounded-[22px] px-3.5 py-3 shadow-[0_3px_12px_rgba(12,74,45,0.05)] flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-all min-h-[72px]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${tool.circleClass}`}
                    >
                      {tool.icon}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-bold text-[#10261b] leading-snug truncate">
                        {tool.title}
                      </h3>
                      <p className="text-[12.5px] font-medium text-[#546e61] leading-snug truncate mt-0.5">
                        {tool.subtitle}
                      </p>
                    </div>
                  </div>

                  <span className="w-8 h-8 rounded-full bg-[#e3f7eb] text-[#0b5c37] flex items-center justify-center shrink-0">
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export default ToolsTab;
