"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import SupabaseAuth from "@/components/SupabaseAuth";
import { ROLES, ROLE_STORAGE_KEY, type DemoRole } from "@/lib/roles";

export default function LoginClient() {
  const router = useRouter();
  const [savedRole] = useState<DemoRole | null>(() => {
    if (typeof window === "undefined") return null;
    const saved = window.localStorage.getItem(ROLE_STORAGE_KEY);
    return saved === "pasien" || saved === "pmo" || saved === "petugas"
      ? saved
      : null;
  });

  function enterAs(role: DemoRole, href: string) {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    window.sessionStorage.setItem(ROLE_STORAGE_KEY, role);
    router.push(href);
  }

  const saved = ROLES.find((role) => role.id === savedRole);

  return (
    <div className="space-y-4">
      {saved ? (
        <p className="rounded-card border border-accent bg-accent-subtle px-4 py-3 text-sm text-ink-secondary">
          Peran terakhir yang dipilih adalah <strong className="text-ink">{saved.label}</strong>.{" "}
          <Link href={saved.href} className="font-semibold text-accent hover:text-accent-hover">
            Lanjutkan sebagai {saved.label}
          </Link>
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {ROLES.map((role) => (
          <article
            key={role.id}
            className="flex flex-col rounded-panel border border-border-subtle bg-surface p-6"
          >
            <h2 className="text-xl font-bold text-ink">{role.label}</h2>
            <p className="mt-2 flex-1 text-sm text-ink-secondary">{role.description}</p>
            <button
              type="button"
              onClick={() => enterAs(role.id, role.href)}
              className="mt-5 flex min-h-12 w-full items-center justify-center rounded-control bg-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover active:scale-[0.98] motion-reduce:transition-none"
            >
              {role.buttonLabel}
            </button>
          </article>
        ))}
      </div>

      <p className="rounded-card border border-warning bg-warning-bg px-4 py-3 text-sm text-ink-secondary">
        <strong className="text-ink">Login demo tanpa akun.</strong> Satu klik langsung
        masuk tanpa kata sandi untuk keperluan demonstrasi. Ini bukan autentikasi dan
        tidak melindungi data. Keamanan data database tetap diatur Row Level Security
        Supabase saat masuk dengan akun demo di bawah.
      </p>

      <SupabaseAuth onSessionChange={() => undefined} />
    </div>
  );
}
