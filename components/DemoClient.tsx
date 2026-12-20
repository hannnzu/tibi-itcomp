"use client";

import dynamic from "next/dynamic";

const TbSupportDemo = dynamic(() => import("./TbSupportDemo"), {
  ssr: false,
  loading: () => (
    <div className="demo-shell" role="status" aria-live="polite">
      <p className="empty-state">Memuat demo interaktif pendampingan pengobatan TB...</p>
    </div>
  ),
});

export default function DemoClient() {
  return <TbSupportDemo />;
}
