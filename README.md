# AI Travel Planner ✈️

An AI-powered travel itinerary generator built as a learning project to explore **vibe coding** — the practice of building real, working apps primarily through natural-language prompting with AI assistance.

## 🚀 Try It Live

**[https://ai-travel-planner-umber.vercel.app](https://ai-travel-planner-umber.vercel.app)**

Just open the link, enter a destination and travel dates, choose your budget and traveler type, and let AI generate your itinerary instantly.

## What It Does

Enter a destination, travel dates, budget level, and traveler type, and the app produces a complete, personalised day-by-day itinerary — rendered alongside an interactive map.

**Key capabilities:**

- **AI itinerary generation** — Uses Google Gemini 2.5 Flash to produce structured, multi-day trip plans with real place names, GPS coordinates, time slots, estimated costs, and practical tips
- **Interactive map** — Every activity and hotel is plotted on a Google Map with clickable markers; selecting a marker jumps to the matching day in the itinerary panel
- **Hotel recommendations** — 2–3 real, bookable hotels per trip matched to the chosen budget (Budget / Moderate / Luxury / Ultra-Luxury)
- **Traveler profiles** — Plans are tailored to Solo, Couple, Family, or Adventure traveler types
- **Conversational refinement** — A floating chat panel (powered by a separate Gemini API call) lets you ask follow-up questions or tweak the itinerary after generation
- **Google Places autocomplete** — Destination input uses the Places API for smart city/country suggestions
- **Responsive UI** — Split-panel layout (itinerary left, map right) collapses gracefully on mobile

## What I Learnt

This project was built to get hands-on with:

- **Next.js 15 App Router** — file-based routing, `page.tsx` / `layout.tsx` conventions, and the difference between Server Components and Client Components (`'use client'`)
- **Next.js API Routes** — building serverless backend endpoints under `src/app/api/` that run on the server and keep API keys secret
- **React fundamentals** — component composition, `useState` / `useMemo` hooks, prop drilling vs. lifting state up, and lazy-loading components with `dynamic()`
- **Google AI Studio (Gemini API)** — prompt engineering for structured JSON output, using `responseMimeType: 'application/json'`, and handling transient errors with retry logic
- **Google Maps APIs** — embedding an interactive map with `@vis.gl/react-google-maps`, rendering `AdvancedMarker` pins, and wiring up the Places Autocomplete widget
- **TypeScript** — typing API responses, component props, and shared domain models in `src/types/`
- **Tailwind CSS** — utility-first styling, responsive grid layouts, and simple animations without writing a single CSS file

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| AI | Google Gemini 2.5 Flash (via `@google/genai`) |
| Maps | Google Maps JS API + Places API (via `@vis.gl/react-google-maps`) |
| Styling | Tailwind CSS |
| Deployment | Vercel-ready |

## Local Development

To run this project locally:

```bash
git clone https://github.com/ankurgupta275/ai-travel-planner.git
cd ai-travel-planner
npm install
cp .env.example .env.local
```

Then fill in `.env.local` with your API keys:

| Variable | Where to get it |
|---|---|
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) — enable **Maps JavaScript API** and **Places API** |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Use `DEMO_MAP_ID` for local dev |

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── generate-itinerary/route.ts   # Gemini: initial itinerary generation
│   │   └── refine-itinerary/route.ts     # Gemini: conversational refinement
│   ├── page.tsx                          # Main page — state, layout, routing
│   └── layout.tsx                        # Root layout
├── components/
│   ├── TravelForm.tsx                    # Input form (destination, dates, budget, type)
│   ├── DestinationAutocomplete.tsx       # Google Places autocomplete input
│   ├── ItineraryDisplay.tsx              # Day-by-day itinerary panel
│   ├── MapView.tsx                       # Interactive Google Map with markers
│   └── ChatPanel.tsx                     # Floating chat for itinerary refinement
└── types/
    └── index.ts                          # Shared TypeScript types
```
