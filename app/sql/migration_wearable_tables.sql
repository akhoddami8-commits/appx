-- Migration: Add wearable OAuth & sync tables
-- Run this in Supabase SQL Editor to add the new tables.

CREATE TABLE IF NOT EXISTS device_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  provider_user_id TEXT,
  scopes TEXT[] NOT NULL DEFAULT '{}',
  connected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_synced_at TIMESTAMPTZ,
  UNIQUE(user_id, provider)
);

CREATE TABLE IF NOT EXISTS wearable_syncs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  sync_type TEXT NOT NULL,
  date TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}',
  provider_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, provider, sync_type, date)
);

ALTER TABLE device_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE wearable_syncs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dc_own" ON device_connections FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "ws_own" ON wearable_syncs FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_dc_user ON device_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_ws_user_date ON wearable_syncs(user_id, provider, date);
