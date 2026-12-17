/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  Clock,
  Sun,
  Type,
  User,
  Check,
  Heart,
  Navigation,
  X,
  Loader2,
  Minus,
  Plus,
  Search,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import { UserSettings, TabType } from '../types';
import { CITIES_LIST } from '../data/islamicData';
import {
  detectDeviceLocation,
  getLocationPermissionState,
  subscribeLocationPermission,
  LocationAccessError,
  LocationPermissionState,
} from '../services/prayerService';
import { useI18n, TKey } from '../i18n';
import { PWAInstallButton } from './PWAInstallButton';
import { loadScriptFonts } from '../utils/fontLoader';
import { quranAudioManager, useQuranAudio } from '../services/quranAudioManager';
import { SETTINGS_RECITER_IDS, getReciterById } from '../data/quranReciters';

interface SettingsTabProps {
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
  setActiveTab?: (tab: TabType) => void;
}

type CategoryId = 'profile' | 'quran' | 'reciter' | 'calculation' | 'asr';

const SpeakingReciterIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="9" cy="8.5" r="3" />
    <path d="M3.5 18.5c0-2.6 2.5-4.3 5.5-4.3s5.5 1.7 5.5 4.3" />
    <path d="M15.8 7.6a3.4 3.4 0 0 1 0 4.6" />
    <path d="M18.6 5.4a6.4 6.4 0 0 1 0 9" />
  </svg>
);

const calculationMethodKeys: Record<string, TKey> = {
  MWL: 'settings.method.mwl',
  ISNA: 'settings.method.isna',
  Egypt: 'settings.method.egypt',
  Karachi: 'settings.method.karachi',
  UmmAlQura: 'settings.method.ummalqura',
  Tehran: 'settings.method.tehran',
  Gulf: 'settings.method.gulf',
};

interface CategoryRowProps {
  id: CategoryId;
  title: string;
  value: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: (id: CategoryId) => void;
  children: React.ReactNode;
}

const CategoryRow: React.FC<CategoryRowProps> = ({
  id,
  title,
  value,
  icon,
  isOpen,
  onToggle,
  children,
}) => {
  const panelId = `settings-panel-${id}`;
  const headerId = `settings-header-${id}`;

  return (
    <section
      aria-labelledby={headerId}
      className="bg-white border border-[#E6EFE9] rounded-[26px] shadow-[0_3px_14px_rgba(7,92,64,0.06)] overflow-hidden transition-all duration-150"
    >
      <button
        id={headerId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => onToggle(id)}
        className="w-full min-h-[64px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer hover:bg-[#F9FCFA] transition-colors duration-150"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#D7F7E3] text-[#065134] flex items-center justify-center shrink-0">
            {icon}
          </span>
          <span className="text-[14px] sm:text-[15px] font-semibold text-[#111E17] truncate">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 min-w-0 max-w-[44%]">
          <span className="text-xs sm:text-sm font-semibold text-[#0A623F] truncate tabular-nums">
            {value}
          </span>
          <ChevronRight
            className={`w-4.5 h-4.5 text-[#065134] shrink-0 transition-transform duration-200 ${
              isOpen ? 'rotate-90' : ''
            }`}
          />
        </div>
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={headerId}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div
          className="overflow-hidden"
          style={{ visibility: isOpen ? 'visible' : 'hidden' }}
        >
          <div className="px-4 pb-4 pt-3 border-t border-[#EDF5F0] bg-[#FCFDFC]">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  setSettings,
  setActiveTab,
}) => {
  const [openCategories, setOpenCategories] = useState<Set<CategoryId>>(
    () => new Set<CategoryId>()
  );
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [permissionState, setPermissionState] = useState<LocationPermissionState>('prompt');
  const audioState = useQuranAudio();
  const { t, num } = useI18n();

  const isMountedRef = useRef(true);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadScriptFonts();
    isMountedRef.current = true;
    void getLocationPermissionState().then((state) => {
      if (isMountedRef.current) setPermissionState(state);
    });
    const unsubscribe = subscribeLocationPermission((state) => {
      if (!isMountedRef.current) return;
      setPermissionState(state);
      if (state === 'denied') {
        setSettings((prev) =>
          prev.locationAccessEnabled ? { ...prev, locationAccessEnabled: false } : prev
        );
      }
    });
    return () => {
      isMountedRef.current = false;
      unsubscribe();
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, [setSettings]);

  useEffect(() => {
    if (!showLocationModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLocationModal(false);
        setCityQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLocationModal]);

  const toggleCategory = useCallback((id: CategoryId) => {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const showFeedback = useCallback((message: string, durationMs = 3000) => {
    if (!isMountedRef.current) return;
    setStatusFeedback(message);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setStatusFeedback(null);
    }, durationMs);
  }, []);

  const handleCityChange = (cityName: string) => {
    const selected = CITIES_LIST.find((c) => c.name === cityName);
    if (selected) {
      setSettings((prev) => ({
        ...prev,
        location: selected.name,
        latitude: selected.lat,
        longitude: selected.lng,
      }));
      showFeedback(t('settings.locationUpdated', { city: selected.name }), 3000);
    }
    setShowLocationModal(false);
    setCityQuery('');
  };

  const handleDetectGPS = async () => {
    if (isDetectingGps) return;
    setIsDetectingGps(true);
    try {
      const loc = await detectDeviceLocation();
      if (!isMountedRef.current) return;
      setPermissionState('granted');
      setSettings((prev) => ({
        ...prev,
        location: loc.name,
        latitude: loc.latitude,
        longitude: loc.longitude,
        locationAccessEnabled: true,
      }));
      showFeedback(t('settings.gpsDetected', { loc: loc.name }), 3000);
      setShowLocationModal(false);
      setCityQuery('');
    } catch (err) {
      if (!isMountedRef.current) return;
      if (err instanceof LocationAccessError && err.code === 'PERMISSION_DENIED') {
        setPermissionState('denied');
        setSettings((prev) => ({ ...prev, locationAccessEnabled: false }));
      }
      showFeedback(
        err instanceof LocationAccessError ? err.message : t('settings.gpsFailed'),
        4000
      );
    } finally {
      if (isMountedRef.current) {
        setIsDetectingGps(false);
      }
    }
  };

  const handleToggleLocationAccess = async () => {
    if (isDetectingGps || permissionState === 'unsupported') return;
    if (settings.locationAccessEnabled && permissionState !== 'denied') {
      setSettings((prev) => ({ ...prev, locationAccessEnabled: false }));
      showFeedback('Location access turned off — manual city active.', 3000);
      return;
    }
    await handleDetectGPS();
  };

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return CITIES_LIST;
    return CITIES_LIST.filter((c) => c.name.toLowerCase().includes(q));
  }, [cityQuery]);

  const displayName = settings.userName.trim() || 'Companion';
  const avatarInitial = (settings.userName.trim().charAt(0) || 'A').toUpperCase();
  const featuredReciters = useMemo(
    () => SETTINGS_RECITER_IDS.map((id) => getReciterById(id)),
    []
  );
  const isLocationAccessActive =
    Boolean(settings.locationAccessEnabled) &&
    permissionState !== 'denied' &&
    permissionState !== 'unsupported';

  return (
    <div className="flex-1 w-full flex flex-col bg-[#F5FAF6] text-[#111E17] animate-fadeIn">
      {/* Curved Emerald Mosque Hero Header */}
      <div className="w-full max-w-2xl mx-auto">
        <header className="relative w-full h-[calc(132px+env(safe-area-inset-top,0px))] sm:h-[calc(148px+env(safe-area-inset-top,0px))] lg:h-[148px] overflow-hidden select-none">
          <svg
            viewBox="0 0 430 150"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="settingsHeroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#044C2E" />
                <stop offset="55%" stopColor="#086B43" />
                <stop offset="100%" stopColor="#128956" />
              </linearGradient>
              <linearGradient id="settingsWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1CA464" />
                <stop offset="45%" stopColor="#6CE29B" />
                <stop offset="100%" stopColor="#35BD78" />
              </linearGradient>
              <radialGradient id="moonGlow" cx="67%" cy="30%" r="45%">
                <stop offset="0%" stopColor="#8DF0B8" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#044C2E" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Curved main emerald backdrop */}
            <path
              d="M0,0 L430,0 L430,118 C365,148 275,142 185,126 C95,110 28,150 0,114 Z"
              fill="url(#settingsHeroGrad)"
            />
            <rect width="430" height="150" fill="url(#moonGlow)" clipPath="none" opacity="0.7" />

            {/* Top-left subtle glossy emerald swoosh */}
            <path
              d="M0,26 C62,-6 142,36 205,0 L0,0 Z"
              fill="#6CE29B"
              opacity="0.22"
            />
            <path
              d="M0,26 C62,-4 138,34 198,0"
              fill="none"
              stroke="#8DF0B8"
              strokeWidth="2.5"
              opacity="0.6"
            />

            {/* Stars */}
            <circle cx="250" cy="24" r="1.4" fill="#FFFFFF" opacity="0.85" />
            <circle cx="272" cy="48" r="1" fill="#FFFFFF" opacity="0.65" />
            <circle cx="318" cy="22" r="1.3" fill="#FFFFFF" opacity="0.75" />
            <circle cx="360" cy="40" r="1.1" fill="#FFFFFF" opacity="0.7" />
            <circle cx="395" cy="26" r="1.4" fill="#FFFFFF" opacity="0.8" />
            <path
              d="M212,37 L213.4,40.6 L217,42 L213.4,43.4 L212,47 L210.6,43.4 L207,42 L210.6,40.6 Z"
              fill="#FFFFFF"
              opacity="0.8"
            />

            {/* Crescent Moon */}
            <path
              d="M294,14 A15,15 0 1,0 311,36 A12.5,12.5 0 1,1 294,14 Z"
              fill="#FFFFFF"
              opacity="0.96"
            />

            {/* Mosque Silhouette */}
            <g fill="#034227" opacity="0.9">
              {/* Left small minaret & dome */}
              <rect x="252" y="76" width="5" height="54" />
              <path d="M250,76 L254.5,64 L259,76 Z" />
              <path d="M222,126 C222,114 236,114 236,126 Z" />
              <path d="M258,126 C258,108 282,108 282,126 Z" />

              {/* Center grand dome & minaret */}
              <rect x="303" y="54" width="6" height="76" />
              <path d="M300,54 L306,40 L312,54 Z" />
              <path d="M312,128 C312,92 356,92 356,128 Z" />
              <rect x="333" y="83" width="2" height="12" />

              {/* Right tall minaret & domes */}
              <rect x="366" y="42" width="8" height="88" />
              <rect x="363" y="64" width="14" height="3" rx="1" />
              <rect x="363" y="84" width="14" height="3" rx="1" />
              <path d="M364,42 L370,26 L376,42 Z" />

              <path d="M376,128 C376,104 404,104 404,128 Z" />
              <rect x="406" y="70" width="5" height="58" />
              <path d="M404,70 L408.5,58 L413,70 Z" />
              <path d="M412,126 C412,113 426,113 426,126 Z" />

              {/* Base wall */}
              <rect x="215" y="122" width="215" height="16" />
            </g>

            {/* Bottom sweeping mint wave ribbon */}
            <path
              d="M0,114 C28,148 96,108 185,124 C275,140 365,146 430,116 L430,124 C365,152 275,146 185,130 C96,114 28,154 0,122 Z"
              fill="url(#settingsWaveGrad)"
            />
          </svg>

          {/* Header Controls Overlay */}
          <div className="relative z-10 h-full px-4 sm:px-6 pt-[env(safe-area-inset-top,0px)] lg:pt-0 flex items-center gap-3.5 pb-4">
            <button
              type="button"
              onClick={() => (setActiveTab ? setActiveTab('home') : window.history.back())}
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#DCF7E6] hover:bg-[#EAFDF1] text-[#054A2F] flex items-center justify-center shadow-sm cursor-pointer transition-transform active:scale-95 shrink-0"
              title={t('settings.backHome')}
              aria-label={t('settings.backHome')}
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <h1 className="text-2xl sm:text-[28px] font-bold text-white tracking-tight drop-shadow-xs">
              {t('settings.title')}
            </h1>
          </div>
        </header>

        {/* Main Settings Body */}
        <div className="px-4 sm:px-6 pt-3 pb-3 sm:pb-5 space-y-3">
          {statusFeedback && (
            <div
              role="status"
              aria-live="polite"
              className="px-3.5 py-2.5 bg-[#D7F7E3] border border-[#B2E8C7] text-[#065134] rounded-2xl text-xs flex items-center gap-2 animate-fadeIn"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span className="font-semibold truncate">{statusFeedback}</span>
            </div>
          )}

          {/* Context-Aware Install Prompt (hidden if installed or dismissed) */}
          <PWAInstallButton
            onInstallSuccess={() => {
              showFeedback(t('settings.installSuccess'), 4000);
            }}
          />

          {/* 4 Categorized Rows matching Reference Design */}
          <div className="space-y-3">
            {/* 1. Profile & Personalization */}
            <CategoryRow
              id="profile"
              title="Profile & Personalization"
              value={displayName}
              icon={<User className="w-5 h-5" />}
              isOpen={openCategories.has('profile')}
              onToggle={toggleCategory}
            >
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-gradient-to-br from-[#075C40] to-[#1CA464] text-white flex items-center justify-center font-bold text-base shrink-0 shadow-xs"
                >
                  {avatarInitial}
                </div>
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="settings-display-name"
                    className="text-[11px] font-semibold text-[#516359] block mb-1"
                  >
                    {t('settings.displayName')}
                  </label>
                  <input
                    id="settings-display-name"
                    type="text"
                    maxLength={40}
                    value={settings.userName}
                    placeholder={t('settings.guestUser')}
                    onChange={(e) => setSettings((prev) => ({ ...prev, userName: e.target.value }))}
                    className="w-full min-h-[44px] bg-[#F5FAF6] border border-[#D8E7DD] rounded-xl px-3 py-1.5 text-sm font-semibold text-[#111E17] focus:outline-none focus:ring-2 focus:ring-[#075C40]"
                  />
                </div>
              </div>
            </CategoryRow>

            {/* 2. Quran Reading */}
            <CategoryRow
              id="quran"
              title="Quran Reading"
              value={`${num(settings.fontSize)}px`}
              icon={<Type className="w-5 h-5" />}
              isOpen={openCategories.has('quran')}
              onToggle={toggleCategory}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#3C4D44]">
                    {t('settings.quranFontSize')}
                  </span>
                  <span className="text-xs font-extrabold text-[#0A623F] tabular-nums">
                    {num(settings.fontSize)}px
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={settings.fontSize <= 16}
                    onClick={() =>
                      setSettings((prev) => ({ ...prev, fontSize: Math.max(16, prev.fontSize - 2) }))
                    }
                    aria-label="Decrease Arabic font size"
                    className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#E6F7EC] border border-[#CBEAD7] text-[#065134] flex items-center justify-center cursor-pointer hover:bg-[#D7F3E1] disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <input
                    type="range"
                    min={16}
                    max={34}
                    step={2}
                    value={settings.fontSize}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        fontSize: Math.min(34, Math.max(16, Number(e.target.value) || 20)),
                      }))
                    }
                    aria-label={t('settings.quranFontSize')}
                    className="flex-1 accent-[#075C40] cursor-pointer h-2 min-w-0"
                  />

                  <button
                    type="button"
                    disabled={settings.fontSize >= 34}
                    onClick={() =>
                      setSettings((prev) => ({ ...prev, fontSize: Math.min(34, prev.fontSize + 2) }))
                    }
                    aria-label="Increase Arabic font size"
                    className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[#E6F7EC] border border-[#CBEAD7] text-[#065134] flex items-center justify-center cursor-pointer hover:bg-[#D7F3E1] disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-2xl bg-[#F5FAF6] border border-[#E1EFE6] px-3 py-2.5 text-center">
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-[#0B1812] font-normal leading-[1.9] transition-all duration-150"
                    style={{ fontSize: `${settings.fontSize}px` }}
                  >
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </p>
                </div>
              </div>
            </CategoryRow>

            {/* 3. Reciter */}
            <CategoryRow
              id="reciter"
              title="Reciter"
              value={audioState.reciter.name}
              icon={<SpeakingReciterIcon className="w-5 h-5" />}
              isOpen={openCategories.has('reciter')}
              onToggle={toggleCategory}
            >
              <div className="rounded-2xl bg-[#F4F7F9] border border-[#E6ECEF] px-3 pt-2.5 pb-2">
                <div className="w-8 h-1 rounded-full bg-[#4A5568]/60 mx-auto mb-2.5" aria-hidden="true" />
                <p className="text-[14px] font-bold text-[#1A202C] px-1 mb-2">Reciter</p>
                <div role="radiogroup" aria-label="Reciter" className="divide-y divide-[#E7EDF1]">
                  {featuredReciters.map((reciter) => {
                    const isSelected = audioState.reciterId === reciter.id;
                    return (
                      <button
                        key={reciter.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => {
                          void quranAudioManager.setReciter(reciter.id);
                          showFeedback(`Reciter set to ${reciter.name}`, 2500);
                        }}
                        className="w-full min-h-[48px] px-1.5 py-2 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/70 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'border-[#335C9B]'
                                : 'border-[#4A5568]'
                            }`}
                          >
                            {isSelected && (
                              <span className="w-2.5 h-2.5 rounded-full bg-[#335C9B]" />
                            )}
                          </span>
                          <span className="text-[14px] sm:text-[15px] font-medium text-[#1F2937] truncate">
                            {reciter.name}
                          </span>
                        </div>
                        <SpeakingReciterIcon className="w-5 h-5 text-[#4A5568] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </CategoryRow>

            {/* 4. Prayer Time Calculation (includes Calculation Method & Location Access) */}
            <CategoryRow
              id="calculation"
              title="Prayer Time Calculation"
              value={settings.calculationMethod}
              icon={<Clock className="w-5 h-5" />}
              isOpen={openCategories.has('calculation')}
              onToggle={toggleCategory}
            >
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="calc-method-select"
                    className="text-[11px] font-semibold text-[#516359] block"
                  >
                    {t('settings.calcMethod')}
                  </label>
                  <select
                    id="calc-method-select"
                    value={settings.calculationMethod}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, calculationMethod: e.target.value }))
                    }
                    className="w-full min-h-[44px] bg-[#F5FAF6] border border-[#D8E7DD] rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#111E17] focus:outline-none focus:ring-2 focus:ring-[#075C40] cursor-pointer"
                  >
                    {Object.entries(calculationMethodKeys).map(([key, labelKey]) => (
                      <option key={key} value={key}>
                        {t(labelKey)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Location Access & Coordinates */}
                <div className="pt-2.5 border-t border-[#E6EFE9] space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="w-4 h-4 text-[#075C40] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111E17]">Location Access</p>
                        <p
                          className={`text-[11px] truncate ${
                            permissionState === 'denied'
                              ? 'text-[#9E472A] font-medium'
                              : isLocationAccessActive
                              ? 'text-[#0A623F] font-medium'
                              : 'text-[#5E6E64]'
                          }`}
                        >
                          {permissionState === 'unsupported'
                            ? 'Unavailable on this browser'
                            : permissionState === 'denied'
                            ? 'Blocked in browser · Allow in site settings'
                            : isLocationAccessActive
                            ? 'Allowed · Auto-syncing device GPS'
                            : 'Off · Tap to allow device GPS'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isLocationAccessActive}
                      aria-label="Toggle automatic location access"
                      disabled={isDetectingGps || permissionState === 'unsupported'}
                      onClick={handleToggleLocationAccess}
                      className="min-w-[52px] min-h-[44px] flex items-center justify-end cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                    >
                      <span
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-150 ${
                          isLocationAccessActive ? 'bg-[#075C40]' : 'bg-[#CEDCD3]'
                        }`}
                      >
                        <span
                          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform duration-150 ${
                            isLocationAccessActive ? 'translate-x-5.5' : 'translate-x-1'
                          }`}
                        />
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#F5FAF6] border border-[#E1EFE6] rounded-xl px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#065134] truncate">
                        {settings.location}
                      </p>
                      <p className="text-[11px] text-[#5E6E64] tabular-nums">
                        {Math.abs(settings.latitude).toFixed(2)}° {settings.latitude >= 0 ? 'N' : 'S'} ·{' '}
                        {Math.abs(settings.longitude).toFixed(2)}° {settings.longitude >= 0 ? 'E' : 'W'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isDetectingGps || permissionState === 'unsupported'}
                        onClick={handleDetectGPS}
                        title={t('settings.useGps')}
                        aria-label={t('settings.useGps')}
                        className="min-h-[44px] px-3 rounded-xl bg-[#D7F7E3] border border-[#B5E9C9] text-[#065134] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#C6F2D6] disabled:opacity-60 disabled:cursor-wait whitespace-nowrap transition-colors"
                      >
                        {isDetectingGps ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Navigation className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>GPS</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLocationModal(true)}
                        className="min-h-[44px] px-3.5 rounded-xl bg-[#075C40] hover:bg-[#054A33] text-white text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
                      >
                        Change City
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </CategoryRow>

            {/* 4. Asr Prayer Settings */}
            <CategoryRow
              id="asr"
              title="Asr Prayer Settings"
              value={settings.madhab === 'hanafi' ? 'Hanafi (2x)' : "Shafi'i (1x)"}
              icon={<Sun className="w-5 h-5" />}
              isOpen={openCategories.has('asr')}
              onToggle={toggleCategory}
            >
              <div
                role="group"
                aria-label={t('settings.asrMadhab')}
                className="grid grid-cols-2 gap-1 p-1 bg-[#EBF7EF] border border-[#D0ECDA] rounded-2xl"
              >
                <button
                  type="button"
                  aria-pressed={settings.madhab === 'shafi'}
                  onClick={() => setSettings((prev) => ({ ...prev, madhab: 'shafi' }))}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                    settings.madhab === 'shafi'
                      ? 'bg-[#075C40] text-white shadow-xs'
                      : 'text-[#344A3D] hover:text-[#111E17]'
                  }`}
                >
                  {settings.madhab === 'shafi' && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>Shafi&apos;i (1x)</span>
                </button>
                <button
                  type="button"
                  aria-pressed={settings.madhab === 'hanafi'}
                  onClick={() => setSettings((prev) => ({ ...prev, madhab: 'hanafi' }))}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                    settings.madhab === 'hanafi'
                      ? 'bg-[#075C40] text-white shadow-xs'
                      : 'text-[#344A3D] hover:text-[#111E17]'
                  }`}
                >
                  {settings.madhab === 'hanafi' && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span>Hanafi (2x)</span>
                </button>
              </div>
            </CategoryRow>
          </div>

          {/* Mint Attribution Card matching Uploaded Design */}
          <footer className="mt-4 bg-[#D8F5E3] border border-[#C3ECD3] rounded-[22px] px-4 py-3.5 flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="AyahPulse"
              className="w-11 h-11 rounded-[13px] object-contain shadow-xs shrink-0"
            />
            <div className="min-w-0 leading-snug">
              <p className="text-[13px] font-semibold text-[#065134] truncate">
                AyahPulse • {t('settings.edition')}
              </p>
              <p className="text-xs font-medium text-[#1D3528] flex items-center gap-1 mt-0.5">
                <span>{t('settings.madeWith')}</span>
                <Heart className="w-3.5 h-3.5 text-rose-500 fill-current shrink-0" />
                <span>{t('settings.forUmmah')}</span>
              </p>
            </div>
          </footer>
        </div>
      </div>

      {/* City Picker Modal */}
      {showLocationModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
          onClick={() => {
            setShowLocationModal(false);
            setCityQuery('');
          }}
          className="fixed inset-0 z-50 bg-[#042A1B]/45 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#DCEADF] rounded-[22px] w-full max-w-md p-4 shadow-2xl relative max-h-[85dvh] flex flex-col overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between pb-2.5 border-b border-[#EAF3ED]">
              <h3 id="location-modal-title" className="font-bold text-lg text-[#111E17]">
                {t('settings.selectLocation')}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowLocationModal(false);
                  setCityQuery('');
                }}
                className="min-w-[44px] min-h-[44px] w-10 h-10 flex items-center justify-center rounded-full bg-[#E6F7EC] text-[#065134] hover:bg-[#D4F2DF] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="shrink-0 my-2.5 space-y-2 text-xs">
              <button
                type="button"
                disabled={isDetectingGps}
                onClick={handleDetectGPS}
                className="w-full min-h-[44px] py-2 px-3 bg-[#D7F7E3] border border-[#B5E9C9] text-[#065134] rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-wait"
              >
                {isDetectingGps ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Navigation className="w-4 h-4" />
                )}
                <span>{t('settings.useGps')}</span>
              </button>

              <div className="relative">
                <Search className="w-4 h-4 text-[#5E6E64] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Search city..."
                  className="w-full min-h-[44px] bg-[#F5FAF6] border border-[#D8E7DD] rounded-xl pl-9 pr-3 py-1.5 text-xs font-medium text-[#111E17] focus:outline-none focus:ring-2 focus:ring-[#075C40]"
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain scroll-touch space-y-1 pr-0.5 text-xs">
              {filteredCities.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleCityChange(c.name)}
                  className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl transition-colors cursor-pointer flex items-center justify-between border ${
                    settings.location === c.name
                      ? 'bg-[#075C40] text-white border-transparent font-bold'
                      : 'bg-[#F5FAF6] border-[#E4F0E8] text-[#111E17] hover:bg-[#E7F5EC]'
                  }`}
                >
                  <span>{c.name}</span>
                  {settings.location === c.name && <Check className="w-4 h-4" />}
                </button>
              ))}
              {filteredCities.length === 0 && (
                <p className="text-center py-6 text-[#5E6E64] font-medium">No matching cities</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsTab;
