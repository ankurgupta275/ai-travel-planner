'use client';

import { useEffect } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map,
  useMap,
} from '@vis.gl/react-google-maps';
import { DAY_COLORS } from './ItineraryDisplay';
import { ExtendedActivity, Itinerary } from '@/types';

// ── Types ──────────────────────────────────────────────────────

interface MapViewProps {
  itinerary: Itinerary;
  activeDay: number;
  selectedLocation: ExtendedActivity | null;
  onLocationSelect: (loc: ExtendedActivity | null) => void;
}

// ── Inner component — rendered inside <Map>, so useMap() works ─

function MapContent({ itinerary, activeDay, selectedLocation, onLocationSelect }: MapViewProps) {
  const map = useMap();

  // Build the list of locations for the active day
  const dayActivities: ExtendedActivity[] = (
    itinerary.days.find((d) => d.day === activeDay)?.activities ?? []
  )
    .map((activity, activityIndex) => ({
      ...activity,
      day: activeDay,
      dayTheme: itinerary.days.find((d) => d.day === activeDay)?.theme ?? '',
      activityIndex,
    }))
    .filter((a) => a.location.lat !== 0 && a.location.lng !== 0);

  // Fit map bounds to the current day's locations whenever activeDay changes
  useEffect(() => {
    if (!map || dayActivities.length === 0) return;

    const bounds = new google.maps.LatLngBounds();
    dayActivities.forEach((a) => bounds.extend({ lat: a.location.lat, lng: a.location.lng }));

    if (!bounds.isEmpty()) {
      // Single pin: just pan+zoom instead of fitting a degenerate bounds
      if (dayActivities.length === 1) {
        map.panTo({ lat: dayActivities[0].location.lat, lng: dayActivities[0].location.lng });
        map.setZoom(14);
      } else {
        map.fitBounds(bounds, 80);
      }
    }
  }, [map, activeDay]); // eslint-disable-line react-hooks/exhaustive-deps

  const dayColor = DAY_COLORS[(activeDay - 1) % DAY_COLORS.length];

  return (
    <>
      {dayActivities.map((activity) => {
        const isSelected =
          selectedLocation?.day === activeDay &&
          selectedLocation?.activityIndex === activity.activityIndex;

        return (
          <AdvancedMarker
            key={`${activity.day}-${activity.activityIndex}`}
            position={{ lat: activity.location.lat, lng: activity.location.lng }}
            onClick={() => onLocationSelect(isSelected ? null : activity)}
          >
            {/* Custom circular pin */}
            <div
              style={{
                backgroundColor: dayColor,
                transform: isSelected ? 'scale(1.3)' : 'scale(1)',
                transition: 'transform 0.15s ease',
                boxShadow: isSelected
                  ? `0 0 0 3px white, 0 0 0 5px ${dayColor}`
                  : '0 2px 8px rgba(0,0,0,0.3)',
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold border-2 border-white cursor-pointer"
            >
              {activity.activityIndex + 1}
            </div>
          </AdvancedMarker>
        );
      })}

      {/* InfoWindow for the selected activity */}
      {selectedLocation && selectedLocation.day === activeDay && (
        <InfoWindow
          position={{
            lat: selectedLocation.location.lat,
            lng: selectedLocation.location.lng,
          }}
          onCloseClick={() => onLocationSelect(null)}
        >
          <div className="p-3 max-w-[240px]">
            <p className="font-bold text-gray-900 text-sm leading-tight">
              {selectedLocation.name}
            </p>
            <p
              className="text-xs font-semibold mt-1"
              style={{ color: DAY_COLORS[(selectedLocation.day - 1) % DAY_COLORS.length] }}
            >
              {selectedLocation.time} · {selectedLocation.duration}
            </p>
            <p className="text-gray-600 text-xs mt-1 leading-relaxed line-clamp-3">
              {selectedLocation.description}
            </p>
            <p className="text-green-600 text-xs font-semibold mt-2">
              💰 {selectedLocation.estimatedCost}
            </p>
            {selectedLocation.tips && (
              <p className="text-amber-600 text-xs mt-1 bg-amber-50 rounded px-2 py-1">
                💡 {selectedLocation.tips}
              </p>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

// ── Public component ───────────────────────────────────────────

export default function MapView(props: MapViewProps) {
  const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? 'DEMO_MAP_ID';

  // Derive a sensible default center from the first activity
  const firstActivity = props.itinerary.days[0]?.activities[0];
  const defaultCenter = firstActivity
    ? { lat: firstActivity.location.lat, lng: firstActivity.location.lng }
    : { lat: 20, lng: 0 };

  return (
    <div className="w-full h-full relative">
      <Map
        mapId={mapId}
        style={{ width: '100%', height: '100%' }}
        defaultCenter={defaultCenter}
        defaultZoom={10}
        gestureHandling="greedy"
        disableDefaultUI={false}
      >
        <MapContent {...props} />
      </Map>
    </div>
  );
}
