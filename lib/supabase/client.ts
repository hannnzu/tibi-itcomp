import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Klien Supabase untuk browser.
 *
 * Hanya anon public key yang boleh ada di sini. Keamanan data dijaga oleh
 * Row Level Security di database (lihat supabase/schema.sql), bukan oleh
 * kerahasiaan anon key. Service role key TIDAK BOLEH masuk kode browser.
 *
 * Bila environment variable kosong, `supabase` bernilai null dan aplikasi
 * berjalan penuh dengan localStorage seperti mode demo lomba.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return cachedClient;
}
