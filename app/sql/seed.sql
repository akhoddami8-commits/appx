-- ═══════════════════════════════════════════════════════
-- App X — Seed Reference Data
-- Run this AFTER schema.sql in the Supabase SQL Editor.
-- ═══════════════════════════════════════════════════════

-- ── Exercises (12) ──
INSERT INTO exercises (id, name, category, muscle_groups, equipment) VALUES
  ('ex1', 'Squat', 'Legs', '["Quads", "Glutes", "Hamstrings"]', 'Barbell'),
  ('ex2', 'Deadlift', 'Legs', '["Hamstrings", "Glutes", "Back"]', 'Barbell'),
  ('ex3', 'Leg Press', 'Legs', '["Quads", "Glutes"]', 'Machine'),
  ('ex4', 'Bench Press', 'Chest', '["Chest", "Triceps", "Shoulders"]', 'Barbell'),
  ('ex5', 'Overhead Press', 'Shoulders', '["Shoulders", "Triceps"]', 'Barbell'),
  ('ex6', 'Barbell Row', 'Back', '["Back", "Biceps"]', 'Barbell'),
  ('ex7', 'Pull-Up', 'Back', '["Back", "Biceps"]', 'Bodyweight'),
  ('ex8', 'Dumbbell Curl', 'Arms', '["Biceps"]', 'Dumbbell'),
  ('ex9', 'Tricep Pushdown', 'Arms', '["Triceps"]', 'Cable'),
  ('ex10', 'Leg Curl', 'Legs', '["Hamstrings"]', 'Machine'),
  ('ex11', 'Calf Raise', 'Legs', '["Calves"]', 'Machine'),
  ('ex12', 'Incline Bench', 'Chest', '["Chest", "Shoulders"]', 'Barbell')
ON CONFLICT (id) DO NOTHING;

-- ── HR Zones (5) ──
INSERT INTO hr_zones (zone, name, min_bpm, max_bpm, color) VALUES
  (1, 'Recovery', 100, 124, '#555555'),
  (2, 'Base', 124, 148, '#22C55E'),
  (3, 'Tempo', 148, 162, '#888888'),
  (4, 'Threshold', 162, 176, '#FF6B2C'),
  (5, 'Max', 176, 200, '#E5383B')
ON CONFLICT (zone) DO NOTHING;

-- ── Activities ──
-- The 176 activities are seeded from the app at runtime via the sync layer.
-- They are kept in the client-side activities.ts for now.
-- To seed them here, export them as SQL or use the Supabase JS client.
