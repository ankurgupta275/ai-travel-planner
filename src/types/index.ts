export type TravelerType = 'solo' | 'couple' | 'family' | 'adventure';
export type BudgetType = 'budget' | 'moderate' | 'luxury' | 'ultra-luxury';
export type ActivityType =
  | 'attraction'
  | 'restaurant'
  | 'hotel'
  | 'activity'
  | 'shopping'
  | 'transport'
  | 'other';

export interface Location {
  name: string;
  lat: number;
  lng: number;
}

export interface Activity {
  time: string;
  name: string;
  type: ActivityType;
  description: string;
  location: Location;
  duration: string;
  estimatedCost: string;
  tips?: string;
}

export interface DayPlan {
  day: number;
  date: string;
  theme: string;
  activities: Activity[];
}

export interface Itinerary {
  destination: string;
  overview: string;
  totalBudgetEstimate: string;
  currency: string;
  hotels?: HotelRecommendation[];
  days: DayPlan[];
}

export interface TravelFormData {
  destination: string;
  startDate: string;
  endDate: string;
  duration: number;
  budget: BudgetType;
  travelerType: TravelerType;
}

// Activity enriched with day context, used for map/itinerary cross-linking
export interface ExtendedActivity extends Activity {
  day: number;
  dayTheme: string;
  activityIndex: number;
}

export interface HotelRecommendation {
  name: string;
  description: string;
  location: Location;
  pricePerNight: string;
  starRating: number; // 1–5
  amenities: string[];
  stayDays: string; // e.g. "Days 1–7" or "Days 1–3"
  bookingNote?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
