'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { APIProvider } from '@vis.gl/react-google-maps';
import TravelForm from '@/components/TravelForm';
import ItineraryDisplay from '@/components/ItineraryDisplay';
import ChatPanel from '@/components/ChatPanel';
import { ChatMessage, ExtendedActivity, Itinerary, TravelFormData } from '@/types';

// Lazy-load MapView so the Google Maps bundle doesn't block initial paint
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });

// ── Loading skeleton ──────────────────────────────────────────

function LoadingState({ destination }: { destination: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-28 px-4 animate-fade-in">
      {/* Animated plane */}
      <div className="relative w-24 h-24 mb-8">
        <div className="absolute inset-0 rounded-full border-4 border-blue-100" />
        <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
        <span className="absolute inset-0 flex items-center justify-center text-4xl">✈️</span>
      </div>

      <h3 className="text-2xl font-bold text-gray-900 mb-2 text-center">
        Crafting your perfect itinerary…
      </h3>
      <p className="text-gray-500 text-center max-w-sm">
        AI is planning your trip to{' '}
        <span className="font-semibold text-blue-600">{destination}</span>.
        This usually takes 10 – 20 seconds.
      </p>

      {/* Animated dots */}
      <div className="flex gap-2 mt-6">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────

export default function Home() {
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState(1);
  const [selectedLocation, setSelectedLocation] = useState<ExtendedActivity | null>(null);
  const [pendingDestination, setPendingDestination] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const handleSubmit = async (data: TravelFormData) => {
    setIsLoading(true);
    setError(null);
    setItinerary(null);
    setSelectedLocation(null);
    setPendingDestination(data.destination);
    setChatMessages([]);
    setIsChatOpen(false);

    try {
      const res = await fetch('/api/generate-itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error ?? 'Failed to generate itinerary');
      }

      setItinerary(json);
      setActiveDay(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setItinerary(null);
    setError(null);
    setSelectedLocation(null);
    setChatMessages([]);
    setIsChatOpen(false);
  };

  const handleItineraryUpdate = (updated: Itinerary) => {
    setItinerary(updated);
    setSelectedLocation(null);
  };

  // When the user clicks a map marker, also switch to that day's tab
  const handleLocationSelect = (loc: ExtendedActivity | null) => {
    setSelectedLocation(loc);
    if (loc) setActiveDay(loc.day);
  };

  const mapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';

  return (
    <APIProvider apiKey={mapsApiKey} libraries={['places']}>
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* ── Header ──────────────────────────────────────────── */}
      <header className="bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-500 text-white flex-shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3">
          <span className="text-3xl">✈️</span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight leading-none">
              AI Travel Planner
            </h1>
            <p className="text-blue-200 text-xs font-medium mt-0.5">
              Powered by Google Gemini &amp; Google Maps
            </p>
          </div>

          {/* Chat button — only visible once an itinerary is loaded */}
          {itinerary && (
            <button
              onClick={() => setIsChatOpen((v) => !v)}
              className={[
                'ml-auto flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all',
                isChatOpen
                  ? 'bg-white text-blue-600 shadow-md'
                  : 'bg-white/20 hover:bg-white/30 text-white',
              ].join(' ')}
              aria-label="Refine My Itinerary"
            >
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span className="hidden sm:inline">Refine My Itinerary</span>
              {/* Unread badge */}
              {chatMessages.length > 0 && (
                <span className="w-5 h-5 flex items-center justify-center rounded-full bg-amber-400 text-white text-[10px] font-bold">
                  {chatMessages.length}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col">
        {/* Landing / form view */}
        {!isLoading && !itinerary && (
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-12 animate-fade-in">
            <div className="w-full max-w-2xl">
              <div className="text-center mb-8">
                <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight">
                  Plan Your Perfect Trip
                </h2>
                <p className="text-gray-500 mt-2 text-base">
                  Enter your details and AI will generate a personalised day-by-day itinerary
                  with an interactive map.
                </p>
              </div>

              <TravelForm onSubmit={handleSubmit} isLoading={isLoading} />

              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm animate-fade-in">
                  ⚠️ {error}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Loading view */}
        {isLoading && <LoadingState destination={pendingDestination} />}

        {/* Results view — split itinerary + map */}
        {itinerary && !isLoading && (
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden animate-fade-in">
            {/* Left: Itinerary panel */}
            <div className="lg:w-[45%] flex flex-col border-r border-gray-200 overflow-hidden">
              <ItineraryDisplay
                itinerary={itinerary}
                activeDay={activeDay}
                onDayChange={(day) => {
                  setActiveDay(day);
                  setSelectedLocation(null);
                }}
                selectedLocation={selectedLocation}
                onLocationSelect={handleLocationSelect}
                onReset={handleReset}
              />
            </div>

            {/* Right: Map panel */}
            <div className="lg:w-[55%] h-72 lg:h-auto">
              <MapView
                itinerary={itinerary}
                activeDay={activeDay}
                selectedLocation={selectedLocation}
                onLocationSelect={handleLocationSelect}
              />
            </div>
          </div>
        )}
      </main>

      {/* ── Floating chat window ─────────────────────────────── */}
      {itinerary && (
        <ChatPanel
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          itinerary={itinerary}
          messages={chatMessages}
          onMessagesUpdate={setChatMessages}
          onItineraryUpdate={handleItineraryUpdate}
        />
      )}
    </div>
    </APIProvider>
  );
}
