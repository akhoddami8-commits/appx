# ai-proxy Edge Function

Proxies AI requests to Anthropic or Groq. API keys are stored as Supabase secrets and never exposed to the frontend.

## Setup

### 1. Set secrets in Supabase

In Supabase Dashboard: **Project Settings → Edge Functions → Secrets**, add:

- `ANTHROPIC_API_KEY` — Your Anthropic API key (optional; takes priority if set)
- `GROQ_API_KEY` — Your Groq API key (optional; used if Anthropic not set)

At least one must be set for AI to work.

### 2. Deploy the function

```bash
supabase functions deploy ai-proxy
```

### 3. Create the rate limit table

Run the schema migration that adds `ai_rate_limits` (in `app/sql/schema.sql`), or manually:

```sql
CREATE TABLE IF NOT EXISTS ai_rate_limits (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hour_bucket TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, hour_bucket)
);
```

## Rate limiting

- **20 requests per user per hour**
- Enforced in the edge function before calling the AI provider

## Remove keys from frontend

**IMPORTANT**: Remove these from your `.env`, Vercel env vars, and any frontend config:

- ~~`VITE_ANTHROPIC_API_KEY`~~
- ~~`VITE_GROQ_API_KEY`~~

The frontend now calls `supabase.functions.invoke('ai-proxy', { body: ... })` and never sees the keys.
