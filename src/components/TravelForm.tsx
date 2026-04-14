'use client';

import { useMemo, useState } from 'react';
import { BudgetType, TravelFormData, TravelerType } from '@/types';
import DestinationAutocomplete from '@/components/DestinationAutocomplete';

const TRAVELER_OPTIONS: {
  value: TravelerType;
  label: string;
  icon: string;
  description: string;
}[] = [
  { value: 'solo', label: 'Solo', icon: '🧳', description: 'Independent adventure' },
  { value: 'couple', label: 'Couple', icon: '💑', description: 'Romantic getaway' },
  { value: 'family', label: 'Family', icon: '👨‍👩‍👧‍👦', description: 'Kids-friendly fun' },
  { value: 'adventure', label: 'Adventure', icon: '🏔️', description: 'Thrill & excitement' },
];

const BUDGET_OPTIONS: {
  value: BudgetType;
  label: string;
  icon: string;
  description: string;
}[] = [
  { value: 'budget', label: 'Budget', icon: '💰', description: 'Under $50 / day' },
  { value: 'moderate', label: 'Moderate', icon: '💳', description: '$50 – 150 / day' },
  { value: 'luxury', label: 'Luxury', icon: '💎', description: '$150 – 500 / day' },
  { value: 'ultra-luxury', label: 'Ultra-Luxury', icon: '👑', description: '$500+ / day' },
];

interface TravelFormProps {
  onSubmit: (data: TravelFormData) => void;
  isLoading: boolean;
}

export default function TravelForm({ onSubmit, isLoading }: TravelFormProps) {
  const today = new Date().toISOString().split('T')[0];

  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState<BudgetType>('moderate');
  const [travelerType, setTravelerType] = useState<TravelerType>('solo');

  const duration = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const diff = Math.round(
      (new Date(endDate).getTime() - new Date(startDate).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    return Math.max(1, diff);
  }, [startDate, endDate]);

  const isValid = !!destination.trim() && !!startDate && !!endDate && duration >= 1;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isLoading) return;
    onSubmit({ destination: destination.trim(), startDate, endDate, duration, budget, travelerType });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-8 space-y-8">
      {/* ── Destination ───────────────────────────────────────── */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">
          Where do you want to go?
        </label>
        <DestinationAutocomplete value={destination} onChange={setDestination} />
      </div>

      {/* ── Dates ─────────────────────────────────────────────── */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">
          Travel Dates
        </label>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-400 mb-1 font-medium">Start</p>
            <input
              type="date"
              value={startDate}
              min={today}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (endDate && e.target.value >= endDate) setEndDate('');
              }}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-blue-500 transition-colors"
              required
            />
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1 font-medium">End</p>
            <input
              type="date"
              value={endDate}
              min={startDate || today}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:border-blue-500 transition-colors"
              required
            />
          </div>
        </div>
        {duration >= 1 && (
          <p className="text-sm text-blue-600 font-semibold flex items-center gap-1.5 pt-1">
            <span>📅</span>
            <span>
              {duration} {duration === 1 ? 'day' : 'days'} trip
            </span>
          </p>
        )}
      </div>

      {/* ── Traveler Type ──────────────────────────────────────── */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">
          Traveler Type
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {TRAVELER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTravelerType(opt.value)}
              className={`p-4 rounded-xl border-2 text-center transition-all cursor-pointer ${
                travelerType === opt.value
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-2xl mb-1">{opt.icon}</div>
              <div
                className={`font-semibold text-sm ${
                  travelerType === opt.value ? 'text-blue-700' : 'text-gray-800'
                }`}
              >
                {opt.label}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">{opt.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* ── Budget ────────────────────────────────────────────── */}
      <div className="space-y-3">
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest">
          Budget Level
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {BUDGET_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setBudget(opt.value)}
              className={`p-4 rounded-xl border-2 text-center transition-all cursor-pointer ${
                budget === opt.value
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="text-2xl mb-1">{opt.icon}</div>
              <div
                className={`font-semibold text-sm ${
                  budget === opt.value ? 'text-blue-700' : 'text-gray-800'
                }`}
              >
                {opt.label}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">{opt.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* ── Submit ────────────────────────────────────────────── */}
      <button
        type="submit"
        disabled={!isValid || isLoading}
        className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
          isValid && !isLoading
            ? 'bg-gradient-to-r from-blue-600 to-teal-500 text-white hover:shadow-lg hover:scale-[1.02] active:scale-100'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
      >
        ✨ Generate My Itinerary
      </button>
    </form>
  );
}
