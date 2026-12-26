"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

/**
 * Lazy-scroll halus (Lenis, lerp 0,075 seperti portofolio user) untuk
 * landing dan halaman peran, plus reveal tipis saat seksi masuk viewport.
 * Nonaktif penuh bila pengguna meminta prefers-reduced-motion. Anchor
 * dalam halaman diarahkan lewat Lenis agar tidak melompat, dan elemen
 * formulir tidak disentuh sehingga keyboard tetap normal.
 */
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    document.documentElement.classList.add("js");

    const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
    let observer: IntersectionObserver | null = null;
    if (reduced.matches) {
      revealEls.forEach((el) => el.classList.add("is-revealed"));
    } else if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              observer?.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );
      revealEls.forEach((el) => observer?.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-revealed"));
    }

    if (reduced.matches) {
      return () => observer?.disconnect();
    }

    const lenis = new Lenis({ lerp: 0.075, smoothWheel: true });
    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    const onAnchorClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>(
        'a[href^="#"]',
      );
      if (!anchor) return;
      const id = anchor.getAttribute("href")?.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: -72 });
      window.history.replaceState(null, "", `#${id}`);
    };
    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      cancelAnimationFrame(frame);
      lenis.destroy();
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
