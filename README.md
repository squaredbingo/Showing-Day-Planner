# Showing Day Planner

A mobile-first web app for Greater Toronto Area (GTA) realtors to pick the best weather windows for property showings and open houses over the next 7 days, and track team bookings when forecasts change.

- **Author:** `[Your Name]` (`[your.email@example.com]`)
- **Live URL:** `[https://your-app.vercel.app]`
- **GitHub:** `[https://github.com/your-username/showing-day-planner]`
- **Video Walkthrough:** `[https://your-video-link]`

---

## Local Setup & Commands

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Set up Supabase (free tier):**
   - Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
   - Copy `.env.example` to `.env.local` and fill in your server-only keys:
     ```env
     SUPABASE_URL=https://your-project-ref.supabase.co
     SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
     ```
   - Never expose `SUPABASE_SERVICE_ROLE_KEY` with a `NEXT_PUBLIC_` prefix. RLS is enabled with no `anon` policies so browsers cannot access tables directly.
3. **Run & verify:**
   ```bash
   npm run dev        # Start local dev server (http://localhost:3000)
   npm test           # Run Vitest unit tests
   npm run lint       # Run ESLint
   npx tsc --noEmit   # TypeScript check
   npm run build      # Production build check
   ```

---

## Weather Scoring Rules & Why

Showings run in 2-hour windows (`10-12`, `12-2`, `2-4`, `4-6`) in `America/Toronto` time. All thresholds live in [`src/lib/scoringConfig.ts`](./src/lib/scoringConfig.ts).

- **Open-Meteo alignment:** `precipitation_probability`, `rain`, `showers`, `snowfall`, and `wind_gusts_10m` describe the *preceding* hour, so a `10-12` slot reads `11:00` and `12:00`. Instant fields (`temperature_2m`, `apparent_temperature`, `weather_code`, `wind_speed_10m`, `snow_depth`, `visibility`, `cloud_cover`) read `10:00`, `11:00`, and `12:00`.
- **Penalties from 100:**
  - **Rain probability > 20%:** up to `-30` (scaled linearly to 100%)
  - **Liquid rain (`rain + showers`) in slot:** `-15` over `0.2 mm`, `-30` over `2.0 mm`
  - **Snowfall in slot:** `-20` for any snow, `-40` over `1.0 cm`
  - **Feels-like comfort:** `-1.5/°C` below `12°C` (max `-35`); `-2/°C` above `24°C` (max `-30`)
  - **Wind gusts > 30 km/h:** `-0.5` per km/h (max `-20`)
  - **After-sunset darkness:** up to `-30` proportional to minutes after sunset (GTA winter sunsets before 5 PM hurt curb appeal and listing photos)
  - **Fog (WMO 45/48 or visibility < 1000 m):** `-10`
  - **Muddy floors (rain in 3 hours before slot OR snow on the ground):** `-10`
  - **Heavy cloud (average cloud cover >= 80%):** `-5`
- **Hard caps:** Freezing rain/drizzle (`56, 57, 66, 67`) max `10`; thunderstorm (`95, 96, 99`) max `15`.
- **Labels & tie-breaking:** `Great` (80+), `Good` (65–79), `Fair` (45–64), `Poor` (<45). Ties break by earlier date, then earlier slot. Missing/null data marks a slot **unavailable** (never scored as good).

---

## Caching & Open-Meteo Call Budget

- **Single cache layer:** Pages and API routes use `force-dynamic` and `fetch(..., { cache: "no-store" })` so Next.js never caches stale forecasts; Supabase `weather_cache` (1 row per city) is the only cache.
- **1h fresh / 12h stale fallback:** Cached payloads under 1 hour serve immediately. Expired rows fetch Open-Meteo with a 5-second timeout and Zod validation. If Open-Meteo fails or returns bad data, rows up to 12 hours old are served with a *"Last updated …"* warning; older rows show a friendly error with **Retry**. If Supabase itself is down, the server queries Open-Meteo directly.
- **API call count:** With 6 GTA cities and a 1-hour TTL, worst-case steady-state traffic makes **at most `6 × 24 = 144` Open-Meteo calls/day** (well within the 10,000/day free limit).

---

## Assumptions & Skipped Items

- **Assumptions:** Saved showings also store `city` (defaulting to the selected city) so forecasts are always matched accurately; total liquid rain sums `rain + showers`; feels-like comfort uses the 3-hour slot average; fog checks WMO `45/48` or visibility `< 1000 m`; heavy cloud checks average cloud cover `>= 80%`.
- **Skipped for scope:** Team authentication/brokerage scoping, automated email/SMS alerts when a booked showing turns bad, calendar (`.ics`) export, and browser E2E (Playwright) tests.

---

## AI Usage & Mistakes Caught

- **AI usage:** Used as a pair programmer to scaffold the Next.js 16 + Tailwind v4 project, design pure Toronto time and scoring modules, write Vitest tests, and structure the Supabase schema and mobile UI.
- **Mistakes & fixes during development:**
  1. Initial `package.json` specified `vitest@^4.0.0`, which hit an npm peer-resolution crash (`edgesOut`); updated to `vitest@^5.1.2`.
  2. `create-next-app` rejected the folder name due to spaces/capitals, so configuration files were authored directly (and `eslint.config.mjs` was simplified to Next 16's native flat config).
  3. Initial `SaveShowingForm` used `useEffect` to sync selected city/slot props, which `eslint-plugin-react-hooks` flagged; fixed cleanly by lifting booking selection state to `PlannerDashboard` and resetting per-city state via `key={city.id}`.
