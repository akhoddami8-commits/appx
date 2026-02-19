# App X — Web App

React + TypeScript web version of the App X design. Matches the design docs (brand, HUD, screen map).

## AI / Security

AI requests go through the Supabase Edge Function `ai-proxy` so API keys are never exposed in the frontend. Set `ANTHROPIC_API_KEY` and/or `GROQ_API_KEY` in Supabase Dashboard → Edge Functions → Secrets. See `supabase/functions/ai-proxy/README.md` for setup.

**Do not** add `VITE_ANTHROPIC_API_KEY` or `VITE_GROQ_API_KEY` to `.env` or Vercel — they would be exposed in the bundle.

## Run locally

```bash
cd app
npm install
npm run ev
```

Then open **http://localhost:3000**.

## What’s included

- **Home**: Perfect Day rings (Nutrition / Recovery / Strain), stat pills, Morning Check-In, Training card, AI Insight card
- **Train**: Start workout, templates, recent workouts
- **Workout Preview**: Exercise list, recovery indicator, AI suggestion, Start Workout
- **Workout Active**: Set logging (weight/reps), completed sets, Finish Workout
- **Fuel / Social**: Placeholder screens (Phase 2)

Bottom tab nav: Home, Train, Fuel, Social. Workout screens use full-screen layout without the tab bar.
