import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { ROLES, type DemoRole } from "@/lib/roles";

/**
 * Sesi akun demo Supabase. Login peran memakai akun demo sungguhan yang
 * email dan kata sandinya ditampilkan terbuka di halaman login untuk juri.
 * Akun ini hanya boleh menyentuh data contoh; keamanan data dijaga RLS.
 */

export interface CurrentProfile {
  userId: string;
  email: string;
  role: DemoRole;
  displayName: string;
}

export { isSupabaseConfigured };

export async function signInDemoAccount(
  role: DemoRole,
): Promise<{ ok: boolean; message: string }> {
  const supabase = getSupabaseClient();
  const account = ROLES.find((item) => item.id === role);
  if (!supabase || !account) {
    return { ok: false, message: "Contoh ini belum terhubung untuk menyimpan laporan. Coba lagi nanti atau hubungi tim Tibi." };
  }
  const { error } = await supabase.auth.signInWithPassword({
    email: account.demoEmail,
    password: account.demoPassword,
  });
  if (error) {
    return {
      ok: false,
      message:
        "Gagal masuk dengan akun contoh. Periksa koneksi internet Anda, lalu coba lagi.",
    };
  }
  return { ok: true, message: "" };
}

export async function signOutDemoAccount(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) await supabase.auth.signOut();
}

/** Profil pengguna yang sedang masuk, atau null bila belum masuk. */
export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .maybeSingle<{ role: DemoRole; display_name: string }>();
  if (!data) return null;
  return {
    userId: user.id,
    email: user.email ?? "",
    role: data.role,
    displayName: data.display_name,
  };
}
