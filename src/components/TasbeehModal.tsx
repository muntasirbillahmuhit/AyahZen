/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ArrowLeft, X, RotateCcw, Volume2, VolumeX, CheckCircle2 } from 'lucide-react';
import { useI18n } from '../i18n';
import { safeStorage, safeVibrate } from '../utils/storage';

interface TasbeehModalProps {
  isOpen?: boolean;
  isModal?: boolean;
  onClose: () => void;
}

interface DhikrItem {
  id: string;
  name: string;
  arabic: string;
  transliteration: string;
  target: number;
  virtue: string;
}

const DHIKR_LIST: DhikrItem[] = [
  {
    id: "subhanallah",
    name: "SubhanAllah",
    arabic: "سُبْحَانَ ٱللَّٰهِ",
    transliteration: "SubhanAllah",
    target: 33,
    virtue: "Glory be to Allah. Planted for you is a tree in Paradise."
  },
  {
    id: "alhamdulillah",
    name: "Alhamdulillah",
    arabic: "ٱلْحَمْدُ لِلَّٰهِ",
    transliteration: "Alhamdulillah",
    target: 33,
    virtue: "All praise is for Allah. Fills the scales with good deeds."
  },
  {
    id: "allahuakbar",
    name: "Allahu Akbar",
    arabic: "ٱللَّٰهُ أَكْبَرُ",
    transliteration: "Allahu Akbar",
    target: 34,
    virtue: "Allah is the Greatest. Completes the 100 after Salah."
  },
  {
    id: "astaghfirullah",
    name: "Astaghfirullah",
    arabic: "أَسْتَغْفِرُ ٱللَّٰهَ وَأَتُوبُ إِلَيْهِ",
    transliteration: "Astaghfirullaha wa atoobu ilayh",
    target: 100,
    virtue: "Seeking forgiveness brings peace, rain, wealth, and strength."
  },
  {
    id: "tahlil",
    name: "La ilaha illallah",
    arabic: "لَا إِلَٰهَ إِلَّا ٱللَّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ",
    transliteration: "La ilaha illallahu wahdahu la shareeka lah",
    target: 100,
    virtue: "The best remembrance and key to Jannah."
  },
  {
    id: "subhanallah-bihamdihi",
    name: "SubhanAllahi wa biHamdihi",
    arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    transliteration: "SubhanAllahi wa bihamdihi, SubhanAllahil-'Azeem",
    target: 100,
    virtue: "Two phrases beloved to the Most Merciful, heavy on the Scales."
  },
  {
    id: "salawat",
    name: "Salawat on the Prophet",
    arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ",
    transliteration: "Allahumma salli 'ala Muhammadin wa 'ala aali Muhammad",
    target: 100,
    virtue: "Whoever sends blessings upon me once, Allah sends blessings upon him ten times."
  },
  {
    id: "hawqala",
    name: "La Hawla wa la Quwwata",
    arabic: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    transliteration: "La hawla wa la quwwata illa billah",
    target: 100,
    virtue: "A treasure from beneath the Throne of Allah."
  }
];

let sharedAudioCtx: AudioContext | null = null;
function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtxClass =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtxClass) {
      sharedAudioCtx = new AudioCtxClass();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch((err) => {
      console.debug('AudioContext resume deferred:', err);
    });
  }
  return sharedAudioCtx;
}

export const TasbeehModal: React.FC<TasbeehModalProps> = ({
  isOpen = true,
  isModal = false,
  onClose,
}) => {
  const [selectedDhikrIndex, setSelectedDhikrIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [totalCount, setTotalCount] = useState<number>(() => {
    const saved = safeStorage.getItem('ayahpulse_total_dhikr');
    const parsed = saved ? parseInt(saved, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [completedRounds, setCompletedRounds] = useState(0);
  const { t, num } = useI18n();

  useEffect(() => {
    safeStorage.setItem('ayahpulse_total_dhikr', totalCount.toString());
  }, [totalCount]);

  if (!isOpen) return null;

  const currentDhikr = DHIKR_LIST[selectedDhikrIndex] ?? DHIKR_LIST[0];
  const progressPercent = Math.min(100, (count / (currentDhikr.target || 1)) * 100);

  const playClickChime = () => {
    if (!soundEnabled) return;
    try {
      const ctx = getSharedAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (err) {
      console.debug('Tasbeeh chime skipped:', err);
    }
  };

  const handleIncrement = () => {
    playClickChime();

    const nextCount = count + 1;
    const isTargetMet = nextCount >= currentDhikr.target;

    if (isTargetMet) {
      safeVibrate([60, 40, 60]);
      setCompletedRounds(r => r + 1);
      setCount(0);
    } else {
      safeVibrate(35);
      setCount(nextCount);
    }

    setTotalCount(prev => prev + 1);
  };

  const handleReset = () => {
    setCount(0);
    setCompletedRounds(0);
  };

  const innerContent = (
    <>
      {/* Top Controls */}
      <div className="w-full flex items-center justify-between gap-2 pb-3 border-b theme-border">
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
          <h3 className="font-display font-bold text-xl sm:text-2xl theme-text-primary truncate">{t('tasbeeh.title')}</h3>
        </div>
        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl theme-text-secondary hover:theme-accent-text theme-subtle border cursor-pointer"
            title={soundEnabled ? t('tasbeeh.muteSound') : t('tasbeeh.enableSound')}
            aria-label={soundEnabled ? t('tasbeeh.muteSound') : t('tasbeeh.enableSound')}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 theme-text-muted" />}
          </button>
          {isModal && (
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-xl theme-subtle border theme-text-muted hover:theme-text-primary cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Dhikr Selector */}
      <select
        value={selectedDhikrIndex}
        onChange={(e) => {
          const idx = Number(e.target.value);
          const safeIdx = Number.isInteger(idx) && idx >= 0 && idx < DHIKR_LIST.length ? idx : 0;
          setSelectedDhikrIndex(safeIdx);
          setCount(0);
        }}
        className="w-full min-h-[44px] theme-input border rounded-xl px-3 py-2 text-xs font-bold my-3 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] cursor-pointer"
      >
        {DHIKR_LIST.map((d, idx) => (
          <option key={d.id} value={idx}>
            {d.name} ({t('tasbeeh.target')}: {num(d.target)})
          </option>
        ))}
      </select>

      {/* Dhikr Arabic Banner */}
      <div className="text-center w-full px-2">
        <p className="font-arabic text-xl sm:text-2xl theme-text-arabic font-bold leading-relaxed">
          {currentDhikr.arabic}
        </p>
        <p className="text-xs theme-accent-text font-semibold italic mt-0.5">{currentDhikr.transliteration}</p>
      </div>

      {/* Big Counter Button with Circular Progress Ring */}
      <div className="my-4 relative flex items-center justify-center">
        <svg className="w-48 h-48 transform -rotate-90 pointer-events-none">
          <circle
            cx="96"
            cy="96"
            r="86"
            stroke="var(--border-subtle)"
            strokeWidth="8"
            fill="transparent"
          />
          <circle
            cx="96"
            cy="96"
            r="86"
            stroke="var(--accent)"
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={2 * Math.PI * 86}
            strokeDashoffset={2 * Math.PI * 86 * (1 - progressPercent / 100)}
            strokeLinecap="round"
            className="transition-all duration-150 ease-out"
          />
        </svg>

        <button
          type="button"
          onClick={handleIncrement}
          className="absolute w-38 h-38 rounded-full theme-accent-bg flex flex-col items-center justify-center shadow-lg active:scale-95 transition-transform duration-150 cursor-pointer select-none group"
        >
          <span className="text-5xl font-black tracking-tight leading-none tabular-nums">
            {num(count)}
          </span>
          <span className="text-xs font-semibold opacity-90 mt-1.5">
            {t('tasbeeh.tapToCount')}
          </span>
        </button>
      </div>

      {completedRounds > 0 && (
        <div className="flex items-center space-x-1.5 theme-accent-text text-xs font-bold mb-2 tabular-nums">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t('tasbeeh.targetReached', { rounds: num(completedRounds) })}</span>
        </div>
      )}

      {/* Controls and Counters */}
      <div className="flex items-center justify-between w-full text-xs theme-text-secondary px-3 py-2 theme-subtle border rounded-xl mb-3 tabular-nums">
        <span>{t('tasbeeh.targetWithColon')} <strong className="theme-text-primary">{num(currentDhikr.target)}</strong></span>
        <span>{t('tasbeeh.lifetime')} <strong className="theme-text-primary">{num(totalCount)}</strong></span>
        <button
          type="button"
          onClick={handleReset}
          className="min-h-[36px] flex items-center space-x-1 theme-surface theme-text-primary px-2.5 py-1 rounded-lg border theme-border cursor-pointer shadow-2xs"
        >
          <RotateCcw className="w-3 h-3 theme-accent-text" />
          <span className="font-bold">{t('tasbeeh.reset')}</span>
        </button>
      </div>

      {/* Virtue Banner */}
      <div className="w-full theme-subtle border rounded-2xl p-3 text-center text-xs">
        <p className="font-bold theme-accent-text text-[11px] mb-0.5">{t('tasbeeh.virtue')}</p>
        <p className="text-xs theme-text-secondary">{currentDhikr.virtue}</p>
      </div>
    </>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0a1d14]/45 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain animate-fadeIn">
        <div className="theme-modal border rounded-2xl w-full max-w-sm p-5 shadow-2xl relative max-h-[92dvh] overflow-y-auto overscroll-y-contain scroll-touch flex flex-col items-center">
          {innerContent}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full max-w-lg mx-auto px-4 sm:px-6 pt-safe-top pb-4 sm:pb-6 animate-fadeIn flex flex-col items-center">
      <div className="w-full theme-surface border rounded-2xl p-4 sm:p-6 shadow-2xs flex flex-col items-center">
        {innerContent}
      </div>
    </div>
  );
};

export default TasbeehModal;
