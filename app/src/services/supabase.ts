import { createClient, SupabaseClient } from '@supabase/supabase-js'

/* ═══════════════════════════════════════════════════════
   Supabase Client
   Initializes once and exports for use across the app.
   Returns null if env vars are missing (app works offline).
   ═══════════════════════════════════════════════════════ */

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const isConfigured =
  supabaseUrl &&
  supabaseKey &&
  supabaseUrl !== 'https://your-project.supabase.co' &&
  supabaseKey !== 'your-anon-key-here'

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(supabaseUrl!, supabaseKey!)
  : null

export function isSupabaseAvailable(): boolean {
  return supabase !== null
}
