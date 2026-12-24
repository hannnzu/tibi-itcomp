"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";

/**
 * Panel masuk akun demo Supabase. Hanya tampil bila environment variable
 * Supabase terisi; tanpa itu aplikasi berjalan sebagai demo localStorage
 * dan panel ini tidak dirender sama sekali.
 */
export default function SupabaseAuth({
  onSessionChange,
}: {
  onSessionChange: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user.email ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUserEmail(session?.user.email ?? null);
        onSessionChange();
      },
    );
    return () => listener.subscription.unsubscribe();
  }, [onSessionChange]);

  if (!isSupabaseConfigured) return null;

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (error) {
      setMessage(
        "Gagal masuk. Periksa email dan kata sandi akun demo, lalu coba lagi.",
      );
      return;
    }
    setPassword("");
    setMessage("Berhasil masuk. Antrean dibaca dari database Supabase.");
  }

  async function signOut() {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setMessage("Sudah keluar. Demo kembali memakai data lokal di browser ini.");
  }

  const inputClass =
    "min-h-12 w-full rounded-control border border-border-strong bg-surface px-3 text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2";
  const buttonClass =
    "flex min-h-12 items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover motion-reduce:transition-none disabled:opacity-50";

  return (
    <section
      className="rounded-card border border-border-subtle bg-surface p-4"
      aria-label="Akun demo Supabase"
    >
      <h3 className="text-base font-semibold text-ink">Akun Demo Supabase</h3>
      {userEmail ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-ink-secondary">
            Masuk sebagai <strong className="text-ink">{userEmail}</strong>.
            Check-in baru ditulis ke database dan antrean dibaca dari sana.
          </p>
          <button type="button" className={buttonClass} onClick={signOut}>
            Keluar dari Akun Demo
          </button>
        </div>
      ) : (
        <form
          className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={signIn}
        >
          <div>
            <label
              className="mb-1 block text-sm font-semibold text-ink"
              htmlFor="supabase-email"
            >
              Email akun demo
            </label>
            <input
              id="supabase-email"
              type="email"
              autoComplete="username"
              className={inputClass}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div>
            <label
              className="mb-1 block text-sm font-semibold text-ink"
              htmlFor="supabase-password"
            >
              Kata sandi
            </label>
            <input
              id="supabase-password"
              type="password"
              autoComplete="current-password"
              className={inputClass}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          <button type="submit" className={buttonClass} disabled={busy}>
            {busy ? "Memeriksa Akun" : "Masuk Akun Demo"}
          </button>
        </form>
      )}
      {message ? (
        <p className="mt-3 text-sm font-medium text-ink-secondary" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}
