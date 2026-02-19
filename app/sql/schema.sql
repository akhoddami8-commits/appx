-- ═══════════════════════════════════════════════════════
-- App X — Supabase Database Schema
-- Run this in the Supabase SQL Editor to create all tables.
-- ═══════════════════════════════════════════════════════

-- ── Reference Tables (shared, read-only) ──

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  muscle_groups JSONB NOT NULL DEFAULT '[]',
  equipment TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS hr_zones (
  zone INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  min_bpm INTEGER NOT NULL,
  max_bpm INTEGER NOT NULL,
  color TEXT NOT NULL
);

-- ── User Tables ──

CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  settings JSONB NOT NULL DEFAULT '{
    "units": "imperial",
    "restTimerDuration": 90,
    "notifications": {
      "morningCheckIn": true,
      "workoutReminders": true,
      "recoveryAlerts": true,
      "sleepReminders": true
    },
    "aiTone": "balanced"
  }',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workout_templates (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  estimated_duration INTEGER NOT NULL DEFAULT 60,
  last_performed TEXT,
  exercises JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

CREATE TABLE IF NOT EXISTS workouts (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'strength',
  status TEXT NOT NULL DEFAULT 'completed',
  started_at TEXT,
  completed_at TEXT,
  duration INTEGER,
  exercises JSONB NOT NULL DEFAULT '[]',
  strain_added REAL NOT NULL DEFAULT 0,
  calories_burned REAL NOT NULL DEFAULT 0,
  heart_rate_avg INTEGER,
  heart_rate_peak INTEGER,
  ai_summary TEXT,
  pr_achieved JSONB NOT NULL DEFAULT '[]',
  feeling INTEGER,
  notes TEXT,
  template_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

CREATE TABLE IF NOT EXISTS nutrition_days (
  date TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (date, user_id)
);

CREATE TABLE IF NOT EXISTS sleep_sessions (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

CREATE TABLE IF NOT EXISTS recovery_scores (
  date TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (date, user_id)
);

CREATE TABLE IF NOT EXISTS missions (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

CREATE TABLE IF NOT EXISTS morning_checkins (
  date TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (date, user_id)
);

CREATE TABLE IF NOT EXISTS connected_devices (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

CREATE TABLE IF NOT EXISTS perfect_day_history (
  date TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (date, user_id)
);

CREATE TABLE IF NOT EXISTS programs (
  id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (id, user_id)
);

-- ── Wearable OAuth & Sync Tables ──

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

-- AI rate limiting (used by ai-proxy Edge Function)
CREATE TABLE IF NOT EXISTS ai_rate_limits (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  hour_bucket TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, hour_bucket)
);

-- ── Community Tables ──

CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  icon_emoji TEXT NOT NULL DEFAULT '💪',
  invite_code TEXT NOT NULL UNIQUE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT '',
  wearable_device TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(group_id, user_id)
);

CREATE TABLE IF NOT EXISTS challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon_emoji TEXT NOT NULL DEFAULT '🔥',
  metric TEXT NOT NULL DEFAULT 'day_score',
  aggregation TEXT NOT NULL DEFAULT 'sum',
  start_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  end_date TIMESTAMPTZ NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS challenge_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  daily_average NUMERIC(6,2) NOT NULL DEFAULT 0,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(challenge_id, user_id)
);

CREATE TABLE IF NOT EXISTS activity_feed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  action_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS group_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  text TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'message',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Row Level Security ──

ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE hr_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE recovery_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE morning_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE connected_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfect_day_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;

-- Reference tables: everyone can read
CREATE POLICY "exercises_read" ON exercises FOR SELECT USING (true);
CREATE POLICY "activities_read" ON activities FOR SELECT USING (true);
CREATE POLICY "hr_zones_read" ON hr_zones FOR SELECT USING (true);

-- User tables: users can only access their own rows
CREATE POLICY "profiles_own" ON user_profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "templates_own" ON workout_templates FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "workouts_own" ON workouts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "nutrition_own" ON nutrition_days FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "sleep_own" ON sleep_sessions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "recovery_own" ON recovery_scores FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "missions_own" ON missions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "checkins_own" ON morning_checkins FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "devices_own" ON connected_devices FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "perfect_day_own" ON perfect_day_history FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "programs_own" ON programs FOR ALL USING (auth.uid() = user_id);

-- Wearable tables RLS
ALTER TABLE device_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE wearable_syncs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dc_own" ON device_connections FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "ws_own" ON wearable_syncs FOR ALL USING (auth.uid() = user_id);

-- Community RLS
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_messages ENABLE ROW LEVEL SECURITY;

-- Groups: members can read, anyone can read for join-by-code
CREATE POLICY "groups_select" ON groups FOR SELECT USING (
  EXISTS (SELECT 1 FROM group_members WHERE group_members.group_id = groups.id AND group_members.user_id = auth.uid())
  OR true
);
CREATE POLICY "groups_insert" ON groups FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "groups_delete" ON groups FOR DELETE USING (auth.uid() = created_by);

-- Group members: members of the group can see each other
CREATE POLICY "gm_select" ON group_members FOR SELECT USING (
  EXISTS (SELECT 1 FROM group_members gm2 WHERE gm2.group_id = group_members.group_id AND gm2.user_id = auth.uid())
);
CREATE POLICY "gm_insert" ON group_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "gm_delete" ON group_members FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "gm_update" ON group_members FOR UPDATE USING (auth.uid() = user_id);

-- Challenges: visible to group members
CREATE POLICY "challenges_select" ON challenges FOR SELECT USING (
  EXISTS (SELECT 1 FROM group_members WHERE group_members.group_id = challenges.group_id AND group_members.user_id = auth.uid())
);
CREATE POLICY "challenges_insert" ON challenges FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Challenge participants: visible to group members
CREATE POLICY "cp_select" ON challenge_participants FOR SELECT USING (
  EXISTS (SELECT 1 FROM challenges c JOIN group_members gm ON gm.group_id = c.group_id WHERE c.id = challenge_participants.challenge_id AND gm.user_id = auth.uid())
);
CREATE POLICY "cp_insert" ON challenge_participants FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "cp_update" ON challenge_participants FOR UPDATE USING (auth.uid() = user_id);

-- Activity feed: visible to group members
CREATE POLICY "feed_select" ON activity_feed FOR SELECT USING (
  EXISTS (SELECT 1 FROM group_members WHERE group_members.group_id = activity_feed.group_id AND group_members.user_id = auth.uid())
);
CREATE POLICY "feed_insert" ON activity_feed FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Messages: visible to group members
CREATE POLICY "msg_select" ON group_messages FOR SELECT USING (
  EXISTS (SELECT 1 FROM group_members WHERE group_members.group_id = group_messages.group_id AND group_members.user_id = auth.uid())
);
CREATE POLICY "msg_insert" ON group_messages FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ── Indexes ──

CREATE INDEX IF NOT EXISTS idx_workouts_user ON workouts(user_id);
CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_nutrition_user_date ON nutrition_days(user_id, date);
CREATE INDEX IF NOT EXISTS idx_sleep_user_date ON sleep_sessions(user_id, date);
CREATE INDEX IF NOT EXISTS idx_recovery_user_date ON recovery_scores(user_id, date);
CREATE INDEX IF NOT EXISTS idx_group_members_user ON group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_group_members_group ON group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_groups_invite ON groups(invite_code);
CREATE INDEX IF NOT EXISTS idx_challenges_group ON challenges(group_id);
CREATE INDEX IF NOT EXISTS idx_feed_group ON activity_feed(group_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_group ON group_messages(group_id, created_at);
CREATE INDEX IF NOT EXISTS idx_dc_user ON device_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_ws_user_date ON wearable_syncs(user_id, provider, date);
