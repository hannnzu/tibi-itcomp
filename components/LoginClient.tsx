"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  getCurrentProfile,
  isSupabaseConfigured,
  signInDemoAccount,
  signOutDemoAccount,
  type CurrentProfile,
} from "@/lib/data/session";
import { ROLES, ROLE_STORAGE_KEY, type DemoRole } from "@/lib/roles";

function LoginCards() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [profile, setProfile] = useState<CurrentProfile | null>(null);
  const [busyRole, setBusyRole] = useState<DemoRole | null>(null);
  const [message, setMessage] = useState(searchParams.get("pesan") ?? "");

  useEffect(() => {
    void getCurrentProfile().then(setProfile);
  }, []);

  async function enterAs(role: DemoRole, href: string) {
    setMessage("");
    if (!isSupabaseConfigured) {
      // Tanpa env Supabase, demo berjalan dengan data lokal cadangan.
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
      router.push(href);
      return;
    }
    setBusyRole(role);
    const result = await signInDemoAccount(role);
    setBusyRole(null);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    window.sessionStorage.setItem(ROLE_STORAGE_KEY, role);
    router.push(href);
  }

  async function signOut() {
    await signOutDemoAccount();
    setProfile(null);
    setMessage("Sudah keluar dari akun demo. Pilih peran untuk masuk lagi.");
  }

  const activeRole = ROLES.find((role) => role.id === profile?.role);

  return (
    <div className="space-y-4">
      {profile && activeRole ? (
        <div className="flex flex-wrap items-center gap-3 rounded-card border border-accent bg-accent-subtle px-4 py-3">
          <p className="text-sm text-ink-secondary">
            Sedang masuk sebagai{" "}
            <strong className="text-ink">
              {profile.displayName} ({profile.email})
            </strong>
            .
          </p>
          <button
            type="button"
            onClick={() => router.push(activeRole.href)}
            className="flex min-h-12 items-center rounded-control bg-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover motion-reduce:transition-none"
          >
            Lanjutkan sebagai {activeRole.label}
          </button>
          <button
            type="button"
            onClick={signOut}
            className="flex min-h-12 items-center rounded-control border border-border-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-surface-subtle motion-reduce:transition-none"
          >
            Keluar dari Akun Demo
          </button>
        </div>
      ) : null}

      {message ? (
        <p
          className="rounded-card border border-warning bg-warning-bg px-4 py-3 text-sm font-medium text-ink-secondary"
          role="status"
        >
          {message}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {ROLES.map((role) => (
          <article
            key={role.id}
            className="flex flex-col rounded-panel border border-border-subtle bg-surface p-6"
          >
            <h2 className="text-xl font-bold text-ink">{role.label}</h2>
            <p className="mt-2 text-sm text-ink-secondary">{role.description}</p>
            <div className="mt-4 flex-1 rounded-card bg-surface-subtle p-3 text-sm">
              <p className="font-semibold text-ink">Login dengan Akun Demo ini</p>
              <dl className="mt-2 space-y-1 text-ink-secondary">
                <div>
                  <dt className="inline font-medium text-ink">Email: </dt>
                  <dd className="inline break-all">{role.demoEmail}</dd>
                </div>
                <div>
                  <dt className="inline font-medium text-ink">Kata sandi: </dt>
                  <dd className="inline">{role.demoPassword}</dd>
                </div>
              </dl>
            </div>
            <button
              type="button"
              disabled={busyRole !== null}
              onClick={() => enterAs(role.id, role.href)}
              className="mt-5 flex min-h-12 w-full items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover active:scale-[0.98] motion-reduce:transition-none disabled:opacity-50"
            >
              {busyRole === role.id ? "Memeriksa Akun Demo" : role.buttonLabel}
            </button>
          </article>
        ))}
      </div>

      <p className="rounded-card border border-warning bg-warning-bg px-4 py-3 text-sm text-ink-secondary">
        <strong className="text-ink">Akun demo publik.</strong> Email dan kata
        sandi di atas memang ditampilkan untuk keperluan demonstrasi juri dan
        hanya boleh menyentuh data contoh. Data dibaca dan ditulis ke database
        Supabase, dan akses tiap peran dibatasi Row Level Security. Jangan
        pernah memakai akun demo ini untuk data pasien nyata.
      </p>
    </div>
  );
}

export default function LoginClient() {
  return (
    <Suspense
      fallback={
        <p className="rounded-panel border border-border-subtle bg-surface p-6 text-sm text-ink-secondary">
          Memuat pilihan peran demo...
        </p>
      }
    >
      <LoginCards />
    </Suspense>
  );
}
