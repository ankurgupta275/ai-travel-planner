'use client';

import { useEffect, useRef } from 'react';
import { ActivityType, ExtendedActivity, HotelRecommendation, Itinerary } from '@/types';

// One distinct color per day (cycles if trip > 10 days)
export const DAY_COLORS = [
  '#EF4444', // red
  '#3B82F6', // blue
  '#10B981', // emerald
  '#F59E0B', // amber
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#06B6D4', // cyan
  '#84CC16', // lime
  '#F97316', // orange
  '#6366F1', // indigo
];

const ACTIVITY_ICONS: Record<ActivityType | string, string> = {
  attraction: '🏛️',
  restaurant: '🍽️',
  hotel: '🏨',
  activity: '🎯',
  shopping: '🛍️',
  transport: '🚌',
  other: '📍',
};

// ── Hotel card ────────────────────────────────────────────────

function StarRating({ rating }: { rating: number }) {
  const clamped = Math.min(Math.max(Math.round(rating), 1), 5);
  return (
    <span className="text-amber-400 text-xs tracking-tight">
      {'★'.repeat(clamped)}
      <span className="text-gray-200">{'★'.repeat(5 - clamped)}</span>
    </span>
  );
}

function HotelCard({ hotel }: { hotel: HotelRecommendation }) {
  return (
    <div className="flex-shrink-0 w-56 bg-white rounded-xl border border-gray-200 p-3 shadow-sm hover:shadow-md hover:border-blue-200 transition-all">
      {/* Name + stars */}
      <div className="mb-1">
        <p className="font-semibold text-gray-900 text-xs leading-snug line-clamp-2">{hotel.name}</p>
        <StarRating rating={hotel.starRating} />
      </div>

      {/* Price */}
      <p className="text-blue-600 font-bold text-sm mb-1.5">{hotel.pricePerNight}</p>

      {/* Stay days badge */}
      <span className="inline-block text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full mb-2">
        {hotel.stayDays}
      </span>

      {/* Description */}
      <p className="text-gray-500 text-[11px] leading-relaxed line-clamp-2 mb-2">
        {hotel.description}
      </p>

      {/* Amenities */}
      <div className="flex flex-wrap gap-1 mb-1.5">
        {hotel.amenities.slice(0, 3).map((a) => (
          <span key={a} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
            {a}
          </span>
        ))}
      </div>

      {/* Booking note */}
      {hotel.bookingNote && (
        <p className="text-[10px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1 leading-snug">
          💡 {hotel.bookingNote}
        </p>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────

interface ItineraryDisplayProps {
  itinerary: Itinerary;
  activeDay: number;
  onDayChange: (day: number) => void;
  selectedLocation: ExtendedActivity | null;
  onLocationSelect: (loc: ExtendedActivity | null) => void;
  onReset: () => void;
}

export default function ItineraryDisplay({
  itinerary,
  activeDay,
  onDayChange,
  selectedLocation,
  onLocationSelect,
  onReset,
}: ItineraryDisplayProps) {
  const currentDay = itinerary.days.find((d) => d.day === activeDay);
  const selectedCardRef = useRef<HTMLDivElement | null>(null);

  // Scroll selected activity card into view when it changes
  useEffect(() => {
    if (selectedCardRef.current) {
      selectedCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedLocation]);

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* ── Overview Banner ─────────────────────────────────── */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-teal-600 text-white p-6 flex-shrink-0">
        <button
          onClick={onReset}
          className="flex items-center gap-1 text-blue-200 hover:text-white text-sm mb-4 transition-colors"
        >
          ← Plan another trip
        </button>
        <h2 className="text-2xl font-bold leading-tight">{itinerary.destination}</h2>
        <p className="text-blue-100 text-sm mt-2 leading-relaxed line-clamp-3">
          {itinerary.overview}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-sm font-medium">
          <span className="flex items-center gap-1">
            <span>📅</span>
            <span>{itinerary.days.length} {itinerary.days.length === 1 ? 'day' : 'days'}</span>
          </span>
          <span className="flex items-center gap-1">
            <span>💰</span>
            <span>{itinerary.totalBudgetEstimate}</span>
          </span>
        </div>
      </div>

      {/* ── Hotel Recommendations ────────────────────────────── */}
      {itinerary.hotels && itinerary.hotels.length > 0 && (
        <div className="bg-white border-b border-gray-200 px-4 pt-3 pb-3 flex-shrink-0">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
            🏨 Recommended Hotels
          </p>
          <div className="flex gap-3 overflow-x-auto scrollbar-thin pb-1 -mx-1 px-1">
            {itinerary.hotels.map((hotel, i) => (
              <HotelCard key={i} hotel={hotel} />
            ))}
          </div>
        </div>
      )}

      {/* ── Day Tabs ─────────────────────────────────────────── */}
      <div className="border-b border-gray-200 bg-white overflow-x-auto flex-shrink-0">
        <div className="flex">
          {itinerary.days.map((day) => {
            const color = DAY_COLORS[(day.day - 1) % DAY_COLORS.length];
            const isActive = activeDay === day.day;
            return (
              <button
                key={day.day}
                onClick={() => onDayChange(day.day)}
                className={`flex-shrink-0 px-5 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-gray-900 border-current'
                    : 'text-gray-400 border-transparent hover:text-gray-600'
                }`}
                style={isActive ? { borderColor: color, color: color } : {}}
              >
                Day {day.day}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Activities ───────────────────────────────────────── */}
      {currentDay && (
        <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
          {/* Day theme headline */}
          <div className="flex items-center gap-2 mb-1">
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: DAY_COLORS[(activeDay - 1) % DAY_COLORS.length] }}
            />
            <h3 className="font-bold text-gray-800 text-base leading-snug">
              {currentDay.theme}
            </h3>
          </div>

          {currentDay.activities.map((activity, idx) => {
            const extended: ExtendedActivity = {
              ...activity,
              day: activeDay,
              dayTheme: currentDay.theme,
              activityIndex: idx,
            };
            const isSelected =
              selectedLocation?.day === activeDay &&
              selectedLocation?.activityIndex === idx;
            const dayColor = DAY_COLORS[(activeDay - 1) % DAY_COLORS.length];

            return (
              <div
                key={idx}
                ref={isSelected ? selectedCardRef : null}
                onClick={() => onLocationSelect(isSelected ? null : extended)}
                className={`bg-white rounded-xl border-2 p-4 cursor-pointer transition-all ${
                  isSelected
                    ? 'shadow-md'
                    : 'border-gray-100 hover:border-gray-300 hover:shadow-sm'
                }`}
                style={isSelected ? { borderColor: dayColor } : {}}
              >
                <div className="flex items-start gap-3">
                  {/* Activity type icon with day colour */}
                  <div
                    className="w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-base shadow-sm"
                    style={{ backgroundColor: dayColor }}
                  >
                    {ACTIVITY_ICONS[activity.type] ?? '📍'}
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Name + time badge */}
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-gray-900 text-sm leading-snug">
                        {activity.name}
                      </span>
                      <span className="text-xs text-gray-500 flex-shrink-0 bg-gray-100 px-2 py-0.5 rounded-full font-medium">
                        {activity.time}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-gray-500 text-xs mt-1 leading-relaxed line-clamp-2">
                      {activity.description}
                    </p>

                    {/* Meta row */}
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-400 font-medium">
                      <span>⏱ {activity.duration}</span>
                      <span>💰 {activity.estimatedCost}</span>
                    </div>

                    {/* Tips */}
                    {activity.tips && (
                      <div className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 leading-relaxed">
                        💡 {activity.tips}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
