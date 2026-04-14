'use client';

import { useEffect, useRef, useState } from 'react';
import { ChatMessage, Itinerary } from '@/types';

const SUGGESTIONS = [
  'Make this teen-friendly',
  'Add more adventure activities',
  'Include a romantic dinner on day 2',
  'Swap hotels for budget options',
];

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  itinerary: Itinerary;
  messages: ChatMessage[];
  onMessagesUpdate: (messages: ChatMessage[]) => void;
  onItineraryUpdate: (itinerary: Itinerary) => void;
}

export default function ChatPanel({
  isOpen,
  onClose,
  itinerary,
  messages,
  onMessagesUpdate,
  onItineraryUpdate,
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to latest message whenever messages or loading state changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Focus the input whenever the panel opens
  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  const handleSend = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || isLoading) return;

    setInput('');
    const next: ChatMessage[] = [...messages, { role: 'user', content: msg }];
    onMessagesUpdate(next);
    setIsLoading(true);

    try {
      const res = await fetch('/api/refine-itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itinerary, message: msg }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to refine itinerary');

      onItineraryUpdate(json.itinerary);
      onMessagesUpdate([
        ...next,
        { role: 'assistant', content: json.summary ?? 'Done! Your itinerary has been updated.' },
      ]);
    } catch (err) {
      onMessagesUpdate([
        ...next,
        {
          role: 'assistant',
          content:
            err instanceof Error
              ? `Sorry, something went wrong: ${err.message}`
              : "Sorry, I couldn't update the itinerary. Please try again.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop — tap outside to close on mobile */}
      <div
        className="fixed inset-0 z-40 sm:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Floating window */}
      <div
        className={[
          // Mobile: anchored to bottom, full-width
          'fixed bottom-0 inset-x-0 h-[70vh]',
          'rounded-t-2xl sm:rounded-2xl',
          // Desktop: floating bottom-right
          'sm:bottom-6 sm:right-6 sm:inset-x-auto sm:w-[400px] sm:h-[540px]',
          // Common
          'bg-white flex flex-col z-50 shadow-2xl border border-gray-100',
          'animate-slide-up',
        ].join(' ')}
        role="dialog"
        aria-label="Refine My Itinerary chat"
      >
        {/* ── Header ────────────────────────────────────────── */}
        <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-500 text-white rounded-t-2xl flex-shrink-0">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <span className="font-bold flex-1 text-sm tracking-wide">Refine My Itinerary</span>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/35 transition-colors text-sm font-medium"
            aria-label="Close chat"
          >
            ✕
          </button>
        </div>

        {/* ── Messages ──────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 scrollbar-thin">
          {messages.length === 0 ? (
            /* Empty state with suggestion chips */
            <div className="flex flex-col items-center text-center pt-4 pb-2">
              <span className="text-4xl mb-2">✨</span>
              <p className="text-gray-700 font-semibold text-sm">How can I improve your trip?</p>
              <p className="text-gray-400 text-xs mt-1 mb-4">
                Ask me anything — I&apos;ll update the itinerary and map instantly.
              </p>
              <div className="w-full space-y-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSend(s)}
                    className="w-full text-left text-xs bg-gray-50 hover:bg-blue-50 hover:text-blue-600 border border-gray-200 hover:border-blue-200 rounded-xl px-3 py-2.5 transition-colors font-medium"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`max-w-[82%] px-3 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-500 text-white rounded-tr-sm'
                      : 'bg-gray-100 text-gray-800 rounded-tl-sm'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))
          )}

          {/* Typing indicator */}
          {isLoading && (
            <div className="flex gap-2">
              <div className="bg-gray-100 px-3 py-2.5 rounded-2xl rounded-tl-sm flex items-center gap-1">
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ── Input bar ─────────────────────────────────────── */}
        <div className="flex items-center gap-2 px-4 py-3 border-t border-gray-100 flex-shrink-0">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="e.g. Add a sunset cruise on day 3…"
            disabled={isLoading}
            className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent placeholder-gray-400 disabled:opacity-60"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Send"
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
