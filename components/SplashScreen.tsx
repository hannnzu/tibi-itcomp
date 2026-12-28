"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import TibiIcon from "@/components/TibiIcon";

const SESSION_KEY = "tibi-splash-seen";

function subscribe() {
  return () => {};
}
function seenSnapshot() {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}
function serverSnapshot() {
  return false;
}

export default function SplashScreen() {
  const seen = useSyncExternalStore(subscribe, seenSnapshot, serverSnapshot);
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const timers = useRef<number[]>([]);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Penyimpanan sesi dapat tidak tersedia; splash tetap ditutup.
    }
    setLeaving(true);
    timers.current.push(window.setTimeout(() => setVisible(false), 350));
  }, []);

  useEffect(() => {
    if (seen) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timers.current.push(window.setTimeout(dismiss, reduced ? 700 : 2300));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener("keydown", onKey);
    };
  }, [dismiss, seen]);

  if (seen || !visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Selamat datang di Tibi"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-canvas px-6 transition-opacity duration-300 ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`}
      onClick={dismiss}
    >
      <div className="animate-splash-content flex max-w-md flex-col items-center text-center">
        <TibiIcon className="animate-splash-logo h-24 w-24 sm:h-28 sm:w-28" />
        <p className="mt-5 text-4xl font-bold tracking-[-0.03em] text-ink">Tibi</p>
        <p className="mt-3 text-base leading-relaxed text-ink-secondary">
          Pendampingan pengobatan TB (tuberkulosis): laporan harian pasien menjadi daftar bantuan PMO dan petugas yang dicatat sampai selesai.
        </p>
        <div aria-hidden="true" className="mt-7 h-1.5 w-40 overflow-hidden rounded-full bg-surface-subtle">
          <div className="animate-splash-progress h-full rounded-full bg-role-pasien-bright" />
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            dismiss();
          }}
          className="mt-7 min-h-12 rounded-control px-5 text-sm font-semibold text-accent transition-colors hover:bg-accent-subtle"
        >
          Lewati
        </button>
      </div>
    </div>
  );
}
