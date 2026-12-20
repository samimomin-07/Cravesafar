import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// CraveSafar runs in two modes:
//  - DEMO MODE: no env vars → seeded venues + localStorage stamps.
//  - LIVE MODE: VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY set in .env
//    → real Supabase auth (phone OTP) and database.
// The anon key is safe to expose in a web app: row-level security
// policies in supabase/schema.sql decide what each user can actually do.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string)
  : null;
