import type { Metadata } from "next";
import Link from "next/link";
import LoginClient from "@/components/LoginClient";
import TibiIcon from "@/components/TibiIcon";

export const metadata: Metadata = {
  title: "Masuk Contoh Tibi",
  description: "Pilih peran Pasien, PMO (Pengawas Minum Obat), atau Petugas dan masuk dengan akun contoh Tibi.",
};

export default function LoginPage() {
  return (
    <>
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-h-12 items-center gap-2.5" aria-label="Tibi, kembali ke beranda">
            <TibiIcon className="h-9 w-9 shrink-0" />
            <span className="leading-tight">
              <strong className="block text-lg font-bold text-ink">Tibi</strong>
              <small className="block text-xs text-ink-muted">Pendampingan Pengobatan TB</small>
            </span>
          </Link>
          <Link
            href="/"
            className="flex min-h-12 items-center rounded-control px-4 text-sm font-semibold text-ink-secondary transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold leading-tight tracking-[-0.02em] text-ink sm:text-4xl">
            Pilih peran untuk mencoba contohnya
          </h1>
          <p className="mt-3 text-base text-ink-secondary">
            Setiap peran masuk dengan akun contohnya sendiri lalu diarahkan ke
            halamannya. Pasien mengisi laporan harian, sedangkan PMO (Pengawas Minum Obat)
            dan petugas menindaklanjuti pasien yang paling membutuhkan bantuan lebih dulu.
          </p>
        </div>
        <div className="mt-8">
          <LoginClient />
        </div>
      </main>
    </>
  );
}
