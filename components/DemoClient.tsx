"use client";

import dynamic from "next/dynamic";
import type { DemoRole } from "@/lib/roles";

const TbSupportDemo = dynamic(() => import("./TbSupportDemo"), {
  ssr: false,
  loading: () => (
    <div role="status" aria-live="polite" className="rounded-panel border border-border-subtle bg-surface p-6">
      <p className="text-sm text-ink-secondary">Memuat demo interaktif pendampingan pengobatan TB...</p>
    </div>
  ),
});

export default function DemoClient({ role }: { role?: DemoRole }) {
  return <TbSupportDemo role={role} />;
}
