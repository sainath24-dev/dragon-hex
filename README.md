# DRAGONHEX ESPORTS — Free Fire Esports Platform

Full-stack Free Fire & Free Fire MAX esports website featuring tournament & scrim management, direct squad registration (no payment gateway), squad rosters, real-time FFWS auto-updating points tables, live Garena Match Stats desk (`/desk` & `/match-explorer`), transparent OBS Studio overlays, LiveKit Cloud voice chat, admin controls, SEO schema, and India compliance documentation.

## Quick Start (Local Mode — Zero External Keys Needed)

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:3000**

On first boot, the app creates a clean empty database (`data/runtime-db.json`) with **one** initial `SUPER_ADMIN` account (`admin@rudrax.gg`) and writes its auto-generated password to `data/.dev-credentials.local` (gitignored, mode `0600`). No mock squads, tournaments, or scrims are seeded.

## Scripts
- `npm run dev` — Start dev server bound to `127.0.0.1:3000`
- `npm run build` — Production Next.js build
- `npm run lint` — TypeScript strict check (`tsc --noEmit`)
- `npm run test:scoring` — Verify FFWS scoring matrix, Booyah/kill tiebreakers & rank deltas

## Documentation
- [Licensing, PROG Act 2025/2026 & Garena IP Compliance](docs/LICENSING_AND_COMPLIANCE.md)
- [Production Deployment (Vercel + Supabase + LiveKit), OBS & SEO Guide](docs/DEPLOYMENT_AND_SEO.md)
- [Production PostgreSQL Schema + RLS](supabase/schema.sql)

## Rebranding
Edit [`src/lib/site-config.ts`](src/lib/site-config.ts) to update brand name, tagline, domain, email, social handles, legal entity, GSTIN, and OGAI registration number.
