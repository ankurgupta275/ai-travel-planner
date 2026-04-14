import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isTransient =
        msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('high demand');
      if (!isTransient || attempt === maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  throw new Error('Max retries exceeded');
}

function geminiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(error.message);
    if (parsed?.error?.message) return parsed.error.message;
  } catch { /* not JSON */ }
  return error.message;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { itinerary, message } = body;

    if (!itinerary || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'Gemini API key not configured' }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are an expert travel planner. A user has an existing itinerary and wants to modify it.

Current Itinerary (JSON):
${JSON.stringify(itinerary)}

User's request: "${message}"

Modify the itinerary based on the user's request. Keep everything that doesn't need to change — only update what was asked. Ensure GPS coordinates remain accurate for every location.

Return ONLY a JSON object (no markdown, no code blocks) with this exact structure:

{
  "summary": "1-2 sentence description of exactly what you changed",
  "itinerary": {
    "destination": "City, Country",
    "overview": "2-3 sentence overview",
    "totalBudgetEstimate": "Total estimated cost",
    "currency": "Currency code",
    "hotels": [
      {
        "name": "Exact hotel name",
        "description": "2-3 sentence description",
        "location": { "name": "Address or neighbourhood", "lat": 0.0, "lng": 0.0 },
        "pricePerNight": "$XX per night",
        "starRating": 4,
        "amenities": ["Free WiFi", "Pool"],
        "stayDays": "Days 1–7",
        "bookingNote": "One booking tip"
      }
    ],
    "days": [
      {
        "day": 1,
        "date": "YYYY-MM-DD",
        "theme": "Day title",
        "activities": [
          {
            "time": "Morning",
            "name": "Place or activity name",
            "type": "attraction",
            "description": "2-3 sentence description",
            "location": { "name": "Full display name", "lat": 0.0, "lng": 0.0 },
            "duration": "X hours",
            "estimatedCost": "$XX per person",
            "tips": "One practical tip"
          }
        ]
      }
    ]
  }
}

Rules you MUST follow:
1. GPS coordinates must be accurate and real for all hotels and activities — the map depends on them.
2. Activity types must be one of: "attraction", "restaurant", "hotel", "activity", "shopping", "transport".
3. Keep the same number of days unless the user explicitly asks to add or remove days.
4. Each day must have 3-5 activities.
5. Always include 2–3 hotels in the "hotels" array; update them if the user's request affects budget or region.
6. Return ONLY valid JSON — no markdown, no code fences, no extra text.`;

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7,
          thinkingConfig: { thinkingBudget: 0 },
        },
      })
    );

    const responseText = response.text ?? '';

    let clean = responseText.trim();
    if (clean.startsWith('```')) {
      clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    }

    let result;
    try {
      result = JSON.parse(clean);
    } catch {
      console.error('Failed to parse refine response:', clean.slice(0, 500));
      return NextResponse.json(
        { error: 'Failed to refine itinerary — unexpected response format. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('Error refining itinerary:', error);
    const message = geminiErrorMessage(error, 'Failed to refine itinerary');
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
