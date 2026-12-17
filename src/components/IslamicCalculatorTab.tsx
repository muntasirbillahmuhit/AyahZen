/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ArrowLeft, Calculator, RotateCcw, Calendar } from 'lucide-react';
import { gregorianToHijri } from '../utils/hijri';
import { TabType } from '../types';

interface IslamicCalculatorTabProps {
  onBack: () => void;
  setActiveTab?: (tab: TabType) => void;
}

export const IslamicCalculatorTab: React.FC<IslamicCalculatorTabProps> = ({
  onBack,
  setActiveTab,
}) => {
  const [cashSavings, setCashSavings] = useState<string>('');
  const [goldSilverValue, setGoldSilverValue] = useState<string>('');
  const [investments, setInvestments] = useState<string>('');
  const [debtsOwed, setDebtsOwed] = useState<string>('');
  const [nisabThreshold, setNisabThreshold] = useState<string>('850');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    return now.toISOString().split('T')[0];
  });

  const parseAmount = (val: string) => {
    const n = parseFloat(val);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const zakatStats = useMemo(() => {
    const assets =
      parseAmount(cashSavings) +
      parseAmount(goldSilverValue) +
      parseAmount(investments);
    const debts = parseAmount(debtsOwed);
    const netWealth = Math.max(0, assets - debts);
    const nisab = parseAmount(nisabThreshold);
    const isEligible = netWealth > 0 && netWealth >= nisab;
    const zakatDue = isEligible ? netWealth * 0.025 : 0;

    return {
      assets,
      debts,
      netWealth,
      nisab,
      isEligible,
      zakatDue,
    };
  }, [cashSavings, goldSilverValue, investments, debtsOwed, nisabThreshold]);

  const convertedHijri = useMemo(() => {
    const parsed = selectedDate ? new Date(`${selectedDate}T12:00:00`) : new Date();
    const safeDate = isNaN(parsed.getTime()) ? new Date() : parsed;
    return gregorianToHijri(safeDate);
  }, [selectedDate]);

  const handleReset = () => {
    setCashSavings('');
    setGoldSilverValue('');
    setInvestments('');
    setDebtsOwed('');
  };

  return (
    <div className="flex-1 pb-4 sm:pb-6 pt-safe-top px-3 sm:px-6 space-y-4 animate-fadeIn max-w-3xl mx-auto w-full">
      <div className="flex items-center justify-between gap-2 pb-2 border-b theme-border">
        <div className="flex items-center gap-3 min-w-0">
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
              Islamic Calculator
            </h1>
            <p className="text-xs theme-text-muted truncate">
              Zakat (2.5%) & Hijri Date Converter
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="min-h-[40px] px-3 py-1.5 rounded-xl theme-surface-interactive border text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Zakat Summary Banner */}
      <div className="theme-royal-banner border rounded-3xl p-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5" />
            Estimated Annual Zakat (2.5%)
          </span>
          <div className="text-3xl sm:text-4xl font-black tabular-nums text-white">
            {zakatStats.zakatDue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <p className="text-xs text-emerald-50/85 tabular-nums">
            Net Zakatable Wealth: {zakatStats.netWealth.toLocaleString()} ·{' '}
            {zakatStats.isEligible ? 'Above Nisab threshold' : 'Below Nisab threshold'}
          </p>
        </div>

        <div className="bg-white/10 border border-amber-200/25 rounded-2xl px-4 py-3 text-xs space-y-1 shrink-0">
          <p className="text-amber-100 font-semibold">Nisab Basis (Silver/Gold)</p>
          <input
            type="number"
            min="0"
            value={nisabThreshold}
            onChange={(e) => setNisabThreshold(e.target.value)}
            aria-label="Nisab threshold amount"
            className="w-32 bg-white/15 border border-white/30 rounded-lg px-2.5 py-1.5 text-white font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/60"
          />
        </div>
      </div>

      {/* Asset Inputs */}
      <div className="theme-light-card border rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="space-y-1.5 block">
          <span className="text-xs font-bold theme-light-card-text block">
            Cash & Bank Savings
          </span>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="0.00"
            value={cashSavings}
            onChange={(e) => setCashSavings(e.target.value)}
            className="w-full min-h-[44px] theme-input border rounded-xl px-3.5 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--accent)] tabular-nums"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-xs font-bold theme-light-card-text block">
            Gold & Silver Value
          </span>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="0.00"
            value={goldSilverValue}
            onChange={(e) => setGoldSilverValue(e.target.value)}
            className="w-full min-h-[44px] theme-input border rounded-xl px-3.5 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--accent)] tabular-nums"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-xs font-bold theme-light-card-text block">
            Shares, Business Stock & Investments
          </span>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="0.00"
            value={investments}
            onChange={(e) => setInvestments(e.target.value)}
            className="w-full min-h-[44px] theme-input border rounded-xl px-3.5 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--accent)] tabular-nums"
          />
        </label>

        <label className="space-y-1.5 block">
          <span className="text-xs font-bold theme-light-card-text block">
            Short-Term Debts & Liabilities (Deducted)
          </span>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="0.00"
            value={debtsOwed}
            onChange={(e) => setDebtsOwed(e.target.value)}
            className="w-full min-h-[44px] theme-input border rounded-xl px-3.5 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--accent)] tabular-nums"
          />
        </label>
      </div>

      {/* Quick Gregorian to Hijri Date Converter */}
      <div className="theme-surface border rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 theme-accent-text" />
            <h2 className="text-sm font-bold theme-text-primary">
              Gregorian to Hijri Date Converter
            </h2>
          </div>
          {setActiveTab && (
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className="text-xs font-bold theme-accent-text hover:underline cursor-pointer"
            >
              Open Full Calendar
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[44px] theme-input border rounded-xl px-3.5 py-2 text-sm font-semibold"
          />
          <div className="flex-1 theme-subtle border rounded-xl px-4 py-2.5">
            <p className="text-xs theme-text-muted">Islamic Hijri Date</p>
            <p className="text-sm font-extrabold theme-accent-text mt-0.5 tabular-nums">
              {convertedHijri.formatted}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IslamicCalculatorTab;
