'use client';

import { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';

interface DestinationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
}

export default function DestinationAutocomplete({ value, onChange }: DestinationAutocompleteProps) {
  const placesLib = useMapsLibrary('places');
  const [service, setService] = useState<google.maps.places.AutocompleteService | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Instantiate the service once the Places library is loaded
  useEffect(() => {
    if (placesLib) setService(new placesLib.AutocompleteService());
  }, [placesLib]);

  const fetchSuggestions = (text: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!text.trim() || !service) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      service.getPlacePredictions(
        { input: text, types: ['(cities)'] },
        (predictions, status) => {
          if (
            status === google.maps.places.PlacesServiceStatus.OK &&
            predictions &&
            predictions.length > 0
          ) {
            setSuggestions(predictions.slice(0, 6));
            setIsOpen(true);
          } else {
            setSuggestions([]);
            setIsOpen(false);
          }
        }
      );
    }, 280);
  };

  const handleChange = (text: string) => {
    onChange(text);
    fetchSuggestions(text);
  };

  const handleSelect = (prediction: google.maps.places.AutocompletePrediction) => {
    onChange(prediction.description);
    setSuggestions([]);
    setIsOpen(false);
  };

  const handleBlur = () => {
    // Delay so mousedown on a suggestion fires before the list closes
    setTimeout(() => setIsOpen(false), 180);
  };

  return (
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl pointer-events-none select-none">
        🌍
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => suggestions.length > 0 && setIsOpen(true)}
        onBlur={handleBlur}
        placeholder="e.g. Tokyo, Paris, Bali..."
        autoComplete="off"
        required
        className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors text-base"
      />

      {isOpen && suggestions.length > 0 && (
        <ul className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
          {suggestions.map((s) => (
            <li key={s.place_id}>
              <button
                type="button"
                onMouseDown={() => handleSelect(s)}
                className="w-full text-left px-4 py-3 hover:bg-blue-50 flex items-center gap-3 border-b border-gray-100 last:border-0 transition-colors"
              >
                <span className="text-gray-400 flex-shrink-0 text-base">📍</span>
                <div className="min-w-0">
                  <span className="font-semibold text-sm text-gray-900">
                    {s.structured_formatting.main_text}
                  </span>
                  {s.structured_formatting.secondary_text && (
                    <span className="text-xs text-gray-400 ml-1.5 truncate">
                      {s.structured_formatting.secondary_text}
                    </span>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
