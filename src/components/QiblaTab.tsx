/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ArrowLeft, Compass, CheckCircle2, Vibrate, VibrateOff, Navigation, Loader2 } from 'lucide-react';
import { calculateQiblaDirection, calculateDistanceToKaaba } from '../utils/prayerCalculator';
import { UserSettings, TabType } from '../types';
import { useI18n } from '../i18n';
import { safeStorage, safeVibrate } from '../utils/storage';

const QIBLA_HAPTICS_KEY = 'ayahpulse_qibla_haptics';
const ALIGNMENT_ENTER_DEG = 5;
const ALIGNMENT_EXIT_DEG = 8;
const HAPTIC_COOLDOWN_MS = 800;
const QIBLA_LOCK_PATTERN = [40, 45, 70];

const COMPASS_TICKS = (
  <div className="absolute inset-0 rounded-full pointer-events-none">
    {Array.from({ length: 36 }).map((_, i) => {
      const deg = i * 10;
      const isMajor = deg % 30 === 0;
      const isCardinal = deg % 90 === 0;
      return (
        <div
          key={i}
          className="absolute w-full h-full flex justify-center"
          style={{ transform: `rotate(${deg}deg)` }}
        >
          <span
            className={`block rounded-full ${
              isCardinal
                ? 'w-1 h-4 bg-[var(--accent)]'
                : isMajor
                ? 'w-0.5 h-3 bg-[#786e58]'
                : 'w-0.5 h-2 bg-[#c8b893]/75'
            } mt-1`}
          />
        </div>
      );
    })}
  </div>
);

interface QiblaTabProps {
  settings: UserSettings;
  setActiveTab?: (tab: TabType) => void;
  onRequestLocation?: () => Promise<{ latitude: number; longitude: number; name: string } | void>;
}

const shortestAngleDelta = (target: number, current: number): number =>
  ((((target - current) % 360) + 540) % 360) - 180;

export const QiblaTab: React.FC<QiblaTabProps> = ({ settings, setActiveTab, onRequestLocation }) => {
  const [unwrappedHeading, setUnwrappedHeading] = useState<number>(80);
  const [hasSensor, setHasSensor] = useState(false);
  const [hasLiveHeading, setHasLiveHeading] = useState(false);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [isUpdatingGps, setIsUpdatingGps] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string | null>(null);
  const hapticsSupported = useMemo(
    () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function',
    []
  );
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => {
    const stored = safeStorage.getItem(QIBLA_HAPTICS_KEY);
    return stored === null ? true : stored === 'true';
  });
  const { t, num } = useI18n();

  const heading = ((unwrappedHeading % 360) + 360) % 360;

  const updateHeading = (nextHeading: number) => {
    if (!Number.isFinite(nextHeading)) return;
    setUnwrappedHeading((prev) => {
      const prevNorm = ((prev % 360) + 360) % 360;
      const delta = shortestAngleDelta(nextHeading, prevNorm);
      return prev + delta;
    });
  };

  const qiblaAngle = useMemo(
    () => calculateQiblaDirection(settings.latitude, settings.longitude),
    [settings.latitude, settings.longitude]
  );
  const distanceToKaaba = useMemo(
    () => calculateDistanceToKaaba(settings.latitude, settings.longitude),
    [settings.latitude, settings.longitude]
  );

  const dialRotation = -unwrappedHeading;
  const needleRotation = qiblaAngle - unwrappedHeading;

  const shortestDiff = shortestAngleDelta(heading, qiblaAngle);
  const absDiff = Math.abs(shortestDiff);
  const isAligned = absDiff <= ALIGNMENT_ENTER_DEG;
  const hasAbsoluteRef = useRef(false);
  const alignmentArmedRef = useRef(true);
  const lastVibratedAtRef = useRef(0);

  // Edge-triggered haptic confirmation with hysteresis and cooldown to prevent sensor-jitter buzz spam
  useEffect(() => {
    if (!hasLiveHeading) return;

    if (absDiff > ALIGNMENT_EXIT_DEG) {
      alignmentArmedRef.current = true;
      return;
    }

    if (isAligned && alignmentArmedRef.current) {
      alignmentArmedRef.current = false;
      if (hapticsEnabled && hapticsSupported) {
        const now = Date.now();
        if (now - lastVibratedAtRef.current >= HAPTIC_COOLDOWN_MS) {
          lastVibratedAtRef.current = now;
          safeVibrate(QIBLA_LOCK_PATTERN);
        }
      }
    }
  }, [absDiff, isAligned, hasLiveHeading, hapticsEnabled, hapticsSupported]);

  // Cancel any active vibration when disabling haptics or leaving the Qibla screen
  useEffect(() => {
    if (!hapticsEnabled) {
      safeVibrate(0);
    }
  }, [hapticsEnabled]);

  useEffect(() => {
    return () => {
      safeVibrate(0);
    };
  }, []);

  const toggleHaptics = () => {
    setHapticsEnabled((prev) => {
      const next = !prev;
      safeStorage.setItem(QIBLA_HAPTICS_KEY, String(next));
      if (next) {
        safeVibrate(25);
      } else {
        safeVibrate(0);
      }
      return next;
    });
  };

  useEffect(() => {
    type OrientationEventWithCompass = DeviceOrientationEvent & {
      webkitCompassHeading?: number;
      absolute?: boolean;
    };
    type OrientationCtorWithPermission = typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    const orientationCtor =
      typeof window !== 'undefined'
        ? (window as Window & { DeviceOrientationEvent?: OrientationCtorWithPermission })
            .DeviceOrientationEvent
        : undefined;

    if (orientationCtor && typeof orientationCtor.requestPermission === 'function') {
      setNeedsPermission(true);
    }

    const extractHeading = (event: OrientationEventWithCompass): number | null => {
      if (typeof event.webkitCompassHeading === 'number') {
        return ((event.webkitCompassHeading % 360) + 360) % 360;
      }
      if (event.alpha !== null && typeof event.alpha === 'number') {
        return (((360 - event.alpha) % 360) + 360) % 360;
      }
      return null;
    };

    let rafId: number | null = null;
    let latestHeading: number | null = null;
    let lastCommittedHeading = -999;
    let sensorMarked = false;

    const commitHeadingUpdate = () => {
      rafId = null;
      if (latestHeading === null) return;
      const diff = Math.abs(shortestAngleDelta(latestHeading, lastCommittedHeading));
      if (!sensorMarked || diff >= 0.5) {
        lastCommittedHeading = latestHeading;
        updateHeading(latestHeading);
      }
      if (!sensorMarked) {
        sensorMarked = true;
        setHasSensor(true);
        setHasLiveHeading(true);
        setNeedsPermission(false);
      }
    };

    const scheduleHeadingUpdate = (compassHeading: number) => {
      latestHeading = compassHeading;
      if (rafId === null && typeof window !== 'undefined') {
        rafId = window.requestAnimationFrame(commitHeadingUpdate);
      }
    };

    const handleAbsoluteOrientation = (event: Event) => {
      const compassHeading = extractHeading(event as OrientationEventWithCompass);
      if (compassHeading !== null && !isNaN(compassHeading)) {
        hasAbsoluteRef.current = true;
        scheduleHeadingUpdate(compassHeading);
      }
    };

    const handleRelativeOrientation = (event: OrientationEventWithCompass) => {
      if (
        hasAbsoluteRef.current &&
        !event.absolute &&
        typeof event.webkitCompassHeading !== 'number'
      ) {
        return;
      }
      const compassHeading = extractHeading(event);
      if (compassHeading !== null && !isNaN(compassHeading)) {
        scheduleHeadingUpdate(compassHeading);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
      window.addEventListener('deviceorientation', handleRelativeOrientation, true);
    }

    return () => {
      if (rafId !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(rafId);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
        window.removeEventListener('deviceorientation', handleRelativeOrientation, true);
      }
    };
  }, []);

  const requestPermission = async () => {
    type OrientationCtorWithPermission = typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    const orientationCtor = (
      window as Window & { DeviceOrientationEvent?: OrientationCtorWithPermission }
    ).DeviceOrientationEvent;
    if (orientationCtor && typeof orientationCtor.requestPermission === 'function') {
      try {
        const response = await orientationCtor.requestPermission();
        if (response === 'granted') {
          setNeedsPermission(false);
        }
      } catch (err) {
        console.warn('Orientation permission error:', err);
      }
    }
  };

  const getFullCardinalName = (angle: number): string => {
    const normalized = (angle + 360) % 360;
    if (normalized >= 337.5 || normalized < 22.5) return t('qibla.dirNorth');
    if (normalized >= 22.5 && normalized < 67.5) return t('qibla.dirNorthEast');
    if (normalized >= 67.5 && normalized < 112.5) return t('qibla.dirEast');
    if (normalized >= 112.5 && normalized < 157.5) return t('qibla.dirSouthEast');
    if (normalized >= 157.5 && normalized < 202.5) return t('qibla.dirSouth');
    if (normalized >= 202.5 && normalized < 247.5) return t('qibla.dirSouthWest');
    if (normalized >= 247.5 && normalized < 292.5) return t('qibla.dirWest');
    return t('qibla.dirNorthWest');
  };

  const currentDirectionName = getFullCardinalName(heading);
  const roundedAngle = ((Math.round(heading) % 360) + 360) % 360;

  return (
    <div className="flex-1 pb-4 sm:pb-6 pt-safe-top px-4 sm:px-6 space-y-5 animate-fadeIn flex flex-col items-center theme-canvas">
      {/* Header with Unboxed Telemetry */}
      <div className="w-full flex items-center justify-between gap-2 pb-3 border-b theme-border">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab ? setActiveTab('home') : window.history.back()}
            className="lg:hidden min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl theme-surface-interactive border flex items-center justify-center cursor-pointer shrink-0"
            title={t('qibla.backHome')}
            aria-label={t('qibla.backHome')}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold theme-text-primary tracking-tight truncate">
            {t('qibla.title')}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-xs font-bold theme-accent-text tabular-nums">
            {t('qibla.angle', { angle: num(Math.round(qiblaAngle)) })}
            <span className="hidden sm:inline theme-text-muted font-semibold">
              {' '}· {num(distanceToKaaba.toLocaleString())} {t('qibla.km')}
            </span>
          </div>
          {hapticsSupported && (
            <button
              type="button"
              onClick={toggleHaptics}
              aria-pressed={hapticsEnabled}
              aria-label={t('qibla.toggleHaptics')}
              title={hapticsEnabled ? t('qibla.hapticsOn') : t('qibla.hapticsOff')}
              className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer transition ${
                hapticsEnabled
                  ? 'theme-accent-soft theme-accent-text border-[var(--accent)]/30'
                  : 'theme-surface-interactive theme-text-muted'
              }`}
            >
              {hapticsEnabled ? <Vibrate className="w-4 h-4" /> : <VibrateOff className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* iOS Compass Permission Request */}
      {needsPermission && (
        <button
          type="button"
          onClick={requestPermission}
          className="min-h-[44px] w-full max-w-xs py-2.5 px-4 theme-accent-bg font-bold text-xs rounded-xl shadow-xs cursor-pointer transition flex items-center justify-center space-x-1.5"
        >
          <Compass className="w-4 h-4" />
          <span>{t('qibla.enableSensor')}</span>
        </button>
      )}

      {/* Direction & Degree Readout */}
      <div className="text-center my-2 space-y-1">
        <div className={`text-2xl sm:text-3xl font-extrabold tracking-tight transition-colors duration-150 ${isAligned ? 'theme-accent-text' : 'theme-text-secondary'}`}>
          {isAligned ? t('qibla.facingQibla') : currentDirectionName}
        </div>
        <div className="text-5xl sm:text-6xl font-black theme-text-primary tracking-tight tabular-nums">
          {num(roundedAngle)}°
        </div>
        {isAligned && (
          <div className="flex items-center justify-center space-x-1.5 theme-accent-text font-bold text-xs mt-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t('qibla.alignedKaaba')}</span>
          </div>
        )}
      </div>

      {/* Circular Architectural Compass Dial */}
      <div className="relative w-72 h-72 sm:w-80 sm:h-80 my-2 flex items-center justify-center select-none">
        {/* Top Device Heading Index Notch */}
        <div
          className={`absolute -top-2 z-20 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[9px] transition-colors duration-200 pointer-events-none ${
            isAligned ? 'border-t-[var(--accent)]' : 'border-t-[#786e58]'
          }`}
          aria-hidden="true"
        />

        <div
          className={`relative w-full h-full rounded-full border-2 transition-transform duration-200 ease-out will-change-transform motion-reduce:transition-none theme-surface shadow-sm flex items-center justify-center ${
            isAligned ? 'border-[var(--accent)] ring-4 ring-[var(--accent-soft)]' : 'theme-border'
          }`}
          style={{ transform: `rotate(${dialRotation}deg)` }}
        >
          {/* Ticks */}
          {COMPASS_TICKS}

          {/* Qibla Kaaba Bearing Indicator */}
          <div
            className="absolute w-full h-full flex justify-center pointer-events-none"
            style={{ transform: `rotate(${qiblaAngle}deg)` }}
          >
            <div className="flex flex-col items-center mt-0.5">
              <span className="text-base select-none drop-shadow">🕋</span>
              <span className="w-1.5 h-3 bg-amber-500 rounded-full mt-0.5 shadow-2xs" />
            </div>
          </div>

          {/* Cardinals */}
          <span className="absolute top-3.5 text-rose-500 font-extrabold text-sm tracking-widest">N</span>
          <span className="absolute right-4 theme-text-primary font-extrabold text-sm tracking-widest">E</span>
          <span className="absolute bottom-3.5 theme-text-primary font-extrabold text-sm tracking-widest">S</span>
          <span className="absolute left-4 theme-text-primary font-extrabold text-sm tracking-widest">W</span>
        </div>

        {/* Smoothly Animated Qibla Compass Needle */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className="relative w-6 h-44 flex flex-col items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none"
            style={{ transform: `rotate(${needleRotation}deg)` }}
          >
            <div
              className={`w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-b-[56px] drop-shadow-sm transition-colors duration-200 ${
                isAligned ? 'border-b-[var(--accent)]' : 'border-b-rose-600'
              }`}
            />
            <div className="w-5 h-5 rounded-full theme-accent-bg border-2 border-white shadow-md z-10 my-[-6px]" />
            <div className="w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[56px] border-t-[#c8b893] drop-shadow-sm" />
          </div>
        </div>
      </div>

      {/* Manual Simulation / Calibration Slider */}
      {!hasSensor && !needsPermission && (
        <div className="w-full max-w-xs theme-surface border rounded-2xl p-3.5 shadow-2xs space-y-2">
          <div className="flex justify-between text-xs theme-text-secondary font-semibold tabular-nums">
            <span>{t('qibla.manualRotation')}</span>
            <span className="theme-text-primary font-bold">{num(roundedAngle)}°</span>
          </div>
          <input
            type="range"
            min="0"
            max="359"
            value={roundedAngle}
            onChange={(e) => {
              setHasLiveHeading(true);
              updateHeading(Number(e.target.value));
            }}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>
      )}

      {/* Footer Info */}
      <div className="text-center mt-auto pb-4 space-y-1.5">
        <p className="text-xs theme-accent-text font-semibold tabular-nums">
          {t('qibla.distanceFrom', { dist: num(distanceToKaaba.toLocaleString()), loc: settings.location })}
        </p>
        {onRequestLocation && (
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              disabled={isUpdatingGps}
              onClick={async () => {
                if (isUpdatingGps) return;
                setIsUpdatingGps(true);
                setGpsStatusMsg(null);
                try {
                  const res = await onRequestLocation();
                  if (res && res.name) {
                    setGpsStatusMsg(t('settings.gpsDetected', { loc: res.name }));
                  }
                } catch (err: unknown) {
                  const message = err instanceof Error ? err.message : '';
                  setGpsStatusMsg(message || t('settings.gpsFailed'));
                } finally {
                  setIsUpdatingGps(false);
                }
              }}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-bold theme-accent-text hover:underline cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {isUpdatingGps ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Navigation className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t('settings.useGps')}</span>
            </button>
            {gpsStatusMsg && (
              <p className="text-[11px] theme-text-muted max-w-xs">{gpsStatusMsg}</p>
            )}
          </div>
        )}
        <p className="text-xs theme-text-muted">
          {t('qibla.magneticWarning')}
        </p>
      </div>
    </div>
  );
};
