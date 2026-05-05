# TryMogMe

TryMogMe is an original face-arena web app built with Next.js and Supabase. It keeps the same broad product category as Omoggle while shipping its own brand, theme, flows, and implementation.

## What ships

- Editorial landing page with a stronger visual system and global 18+ gate
- Guest-first identity flow backed by Supabase
- Solo scan lab using MediaPipe face landmarks in the browser
- Ranked queue and private room creation/join flows
- Match persistence, Elo updates, and a real leaderboard
- Browser-to-browser WebRTC signaling through Next.js API routes + Supabase storage
- Claim page prepared for Google OAuth
- Privacy, privacy choices, terms, and takedown pages

## Stack

- Next.js 16 App Router
- React 19
- Tailwind CSS 4
- Supabase hosted project + SQL migrations
- MediaPipe Tasks Vision

## Local setup

1. Install dependencies.

```bash
npm install
```

2. Copy the example env file if you are setting up a fresh environment.

```bash
cp .env.example .env.local
```

3. Start the app.

```bash
npm run dev
```

4. Open `http://localhost:3000`.

## Supabase

This repo includes a migration in `supabase/migrations/202605051150_init_trymogme.sql`.

Useful commands:

```bash
npm run supabase:push
npx supabase db pull
```

The current workspace is already linked to a hosted Supabase project. For a fresh clone, link your own project before pushing migrations.

## Google sign-in

The claim page is wired for Google OAuth, but Google auth is intentionally gated behind `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH`.

To activate it:

1. Create a Google OAuth client.
2. Add the provider credentials in Supabase Auth.
3. Add the callback URL for your deployed domain and local dev URL.
4. Set `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true` in `.env.local`.

## Verification notes

The following checks were run in this workspace:

- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Local API probe for guest creation, scan save, private room join, match creation, and leaderboard writes

## Product notes

- Face metrics are calculated locally in the browser and stored as summary values for gameplay.
- Guest progress can be claimed later into a permanent profile.
- The live duel path uses WebRTC with Google STUN and a polling-based signaling layer.
- If you want fully hardened production media connectivity, add TURN or move the media layer to LiveKit or a similar managed SFU.
