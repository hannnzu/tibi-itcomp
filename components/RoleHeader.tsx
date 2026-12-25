import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import TibiIcon from "@/components/TibiIcon";

export default function RoleHeader({
  roleLabel,
  description,
}: {
  roleLabel: string;
  description: string;
}) {
  return (
    <header className="border-b border-border-subtle bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <TibiIcon className="h-9 w-9 shrink-0" />
          <span className="leading-tight">
            <strong className="block text-lg font-bold text-ink">
              Tibi · {roleLabel}
            </strong>
            <small className="block text-xs text-ink-muted">{description}</small>
          </span>
        </div>
        <nav aria-label="Navigasi peran" className="flex flex-wrap gap-2">
          <Link
            href="/login"
            className="flex min-h-12 items-center rounded-control border border-border-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-surface-subtle"
          >
            Ganti Peran
          </Link>
          <Link
            href="/"
            className="flex min-h-12 items-center rounded-control px-4 text-sm font-semibold text-ink-secondary transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
          >
            Kembali ke Beranda
          </Link>
          <SignOutButton />
        </nav>
      </div>
    </header>
  );
}
