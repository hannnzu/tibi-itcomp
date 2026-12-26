import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import TibiIcon from "@/components/TibiIcon";
import { ROLE_STYLES, type DemoRole } from "@/lib/roles";

export default function RoleHeader({
  role,
  roleLabel,
  description,
}: {
  role: DemoRole;
  roleLabel: string;
  description: string;
}) {
  const style = ROLE_STYLES[role];
  return (
    <header className="animate-fade border-b border-border-subtle bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <TibiIcon className="h-9 w-9 shrink-0" />
          <span className="leading-tight">
            <strong className="flex flex-wrap items-center gap-2 text-lg font-bold text-ink">
              Tibi
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}>
                {roleLabel}
              </span>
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
