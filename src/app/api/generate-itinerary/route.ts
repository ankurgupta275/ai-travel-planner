import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

// Retry up to `maxAttempts` times on transient Gemini 503 / overload errors.
async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isTransient =
        msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('high demand');
      if (!isTransient || attempt === maxAttempts) throw err;
      // Back-off: 1 s, 2 s before the 2nd and 3rd attempts.
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  // Unreachable, but satisfies TypeScript.
  throw new Error('Max retries exceeded');
}

// Extract a human-readable message from Gemini SDK errors.
// The SDK sometimes serialises the full HTTP response body as error.message.
function geminiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(error.message);
    if (parsed?.error?.message) return parsed.error.message;
  } catch { /* not JSON — use message as-is */ }
  return error.message;
}

const BUDGET_DESCRIPTIONS: Record<string, string> = {
  budget: 'budget-friendly (hostels or budget hotels $20–50/night, street food, free attractions, under $50/day)',
  moderate: 'moderate (3-star hotels $80–150/night, local restaurants, mix of paid attractions, $50–150/day)',
  luxury: 'luxury (4–5 star hotels $200–500/night, fine dining, premium experiences, $150–500/day)',
  'ultra-luxury': 'ultra-luxury (top 5-star hotels & resorts $500+/night, Michelin dining, exclusive private experiences, $500+/day)',
};

const TRAVELER_DESCRIPTIONS: Record<string, string> = {
  solo: 'solo traveler who values flexibility and meeting locals',
  couple: 'couple on a romantic getaway looking for memorable shared experiences',
  family: 'family with young children needing kid-friendly activities and practical logistics',
  adventure: 'adventure seeker who wants thrilling outdoor activities and off-the-beaten-path experiences',
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { destination, startDate, endDate, duration, budget, travelerType } = body;

    if (!destination || !duration || !budget || !travelerType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Gemini API key not configured' }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are an expert travel planner. Create a detailed ${duration}-day travel itinerary for ${destination}.

Trip Details:
- Destination: ${destination}
- Duration: ${duration} days
- Travel Dates: ${startDate} to ${endDate}
- Budget: ${BUDGET_DESCRIPTIONS[budget] ?? budget}
- Traveler Profile: ${TRAVELER_DESCRIPTIONS[travelerType] ?? travelerType}

Return ONLY a JSON object (no markdown, no code blocks, no extra text) that matches this exact schema:

{
  "destination": "City, Country",
  "overview": "2-3 sentence compelling overview of what makes this trip special",
  "totalBudgetEstimate": "Total estimated trip cost, e.g. '$1,200 – $1,800 total'",
  "currency": "Local currency code, e.g. USD, EUR, JPY",
  "hotels": [
    {
      "name": "Exact hotel name",
      "description": "2-3 sentence description of what makes this hotel special for this trip",
      "location": {
        "name": "Full hotel address or neighbourhood",
        "lat": 0.0,
        "lng": 0.0
      },
      "pricePerNight": "$120 per night",
      "starRating": 4,
      "amenities": ["Free WiFi", "Rooftop Pool", "Gym"],
      "stayDays": "Days 1–7",
      "bookingNote": "One concise booking tip, e.g. book 2 months ahead in peak season"
    }
  ],
  "days": [
    {
      "day": 1,
      "date": "YYYY-MM-DD",
      "theme": "Engaging day title, e.g. 'Old City & Street Food Discovery'",
      "activities": [
        {
          "time": "Morning",
          "name": "Exact place or activity name",
          "type": "attraction",
          "description": "2-3 sentence engaging description of the experience",
          "location": {
            "name": "Full display name, e.g. 'Eiffel Tower, Paris'",
            "lat": 48.8584,
            "lng": 2.2945
          },
          "duration": "2 hours",
          "estimatedCost": "$25 per person",
          "tips": "One concise practical tip"
        }
      ]
    }
  ]
}

Rules you MUST follow:
1. Include exactly ${duration} days in the "days" array.
2. Each day must have 3-5 activities using times: "Morning", "Afternoon", "Evening", and optionally "Night".
3. Activity types must be one of: "attraction", "restaurant", "hotel", "activity", "shopping", "transport".
4. GPS coordinates MUST be accurate and real for every location (hotels and activities) — the map depends on them.
5. Tailor all suggestions specifically to a ${TRAVELER_DESCRIPTIONS[travelerType] ?? travelerType}.
6. Respect the ${BUDGET_DESCRIPTIONS[budget] ?? budget} budget level throughout.
7. Vary activity types across the day (don't list only attractions or only restaurants).
8. Include exactly 2–3 real, bookable hotels in the "hotels" array matching the budget level.
9. If the trip covers multiple regions requiring different base hotels, split the stay (e.g. "Days 1–3" and "Days 4–7") and add a "hotel" type activity for check-out on the last day at the first hotel and check-in on the first day at the next hotel.
10. Return ONLY valid JSON — no markdown, no code fences, no extra explanation.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7,
          // Disable thinking tokens — they count against the output budget and
          // would cause JSON truncation for longer itineraries.
          thinkingConfig: { thinkingBudget: 0 },
        },
      })
    );

    const responseText = response.text ?? '';

    // Strip any accidental markdown code fences
    let clean = responseText.trim();
    if (clean.startsWith('```')) {
      clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    }

    let itinerary;
    try {
      itinerary = JSON.parse(clean);
    } catch {
      console.error('Failed to parse Gemini response:', clean.slice(0, 500));
      return NextResponse.json(
        { error: 'Itinerary generation failed — unexpected response format. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json(itinerary);
  } catch (error: unknown) {
    console.error('Error generating itinerary:', error);
    const message = geminiErrorMessage(error, 'Failed to generate itinerary');
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
