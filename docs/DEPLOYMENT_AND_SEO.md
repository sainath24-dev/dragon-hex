# Deployment, Live Broadcast, Voice & SEO Launch Guide

## 1. Architecture Overview
- **App / Frontend / API:** Next.js 15 App Router deployed on **Vercel** (Mumbai `bom1` region recommended for Indian latency)
- **Database & Realtime:** **Supabase** (PostgreSQL + RLS + `supabase_realtime`)
- **Voice Chat:** **LiveKit Cloud** (server-minted short-lived JWT room tokens)
- **Live Streaming:** YouTube Live / HLS `.m3u8` embed + built-in **OBS Studio Browser-Source Overlay**

> Local mode (`DATA_BACKEND=local`) runs completely self-contained with atomic file persistence (`data/runtime-db.json`) and Server-Sent Events (SSE). When deploying to serverless Vercel, switch to `DATA_BACKEND=supabase` because serverless filesystems are ephemeral and SSE connections should sync across instances via Supabase Realtime / Redis pub-sub.

## 2. Step-by-Step Production Deployment (Vercel + Supabase)
1. **Create Supabase project** (Region: `South Asia (Mumbai)`).
2. Open Supabase SQL Editor and execute [`supabase/schema.sql`](../supabase/schema.sql).
3. **Create LiveKit Cloud project** and copy `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`.
4. **Deploy to Vercel:** Push repo to GitHub → Import in Vercel → Set all variables from `.env.example`:
   - `NEXT_PUBLIC_APP_URL=https://yourdomain.com`
   - `SESSION_SECRET=<32+ byte random hex>`
   - `DATA_BACKEND=supabase`
5. Attach custom domain & verify automatic TLS/HTTPS (`__Host-` Secure cookies activate automatically when `NEXT_PUBLIC_APP_URL` starts with `https://`).

## 3. Running Live Broadcasts with OBS Studio
1. Open `/admin` → **Live & Scoring** tab.
2. Paste your **YouTube Live URL** (or HLS `.m3u8` URL) and click **GO LIVE NOW**.
3. Copy your overlay URL: `https://yourdomain.com/live/<tournament-slug>/overlay`.
4. In **OBS Studio**: Sources → `+` → **Browser** → Paste URL → Width `1920`, Height `1080` → Check *Shutdown source when not visible* = off.
5. After each match finishes, enter Placement (`1–12`) & Kills inside the Admin Scoring Desk and click **Publish Match & Push Live**. Both the public watch page and OBS overlay animate live standings + the **Booyah!** banner immediately!

## 4. Technical SEO & Launch Checklist
Already wired into the codebase:
- Dynamic SSR `generateMetadata` per tournament and live broadcast page
- `SportsOrganization` JSON-LD on root layout + `SportsEvent` JSON-LD on every `/tournaments/[slug]`
- Auto-generated `/sitemap.xml` (dynamic tournament URLs included!) and `/robots.txt` (blocking `/admin`, `/dashboard`, `/api/`, and `/live/*/overlay` from indexing)
- OpenGraph & Twitter Cards using cinematic 16:9 arena media

Post-launch actions:
1. Submit `https://yourdomain.com/sitemap.xml` to **Google Search Console** & **Bing Webmaster Tools**.
2. Update `src/lib/site-config.ts` with your real brand name, domain, legal entity, GSTIN, OGAI registration number, YouTube, Discord, and Instagram URLs.
3. Add **Google Analytics 4** or **Plausible** (and update `Content-Security-Policy` in `src/middleware.ts` to allow only that analytics origin).
4. Set up **Upstash Redis** rate limiting to replace the in-memory limiter (`src/lib/rate-limit.ts`) for multi-instance serverless traffic spikes.
