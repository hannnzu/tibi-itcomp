import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import SmoothScroll from "@/components/SmoothScroll";
import type { ReactNode } from "react";
import "./globals.css";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tibi: Pendampingan Pengobatan TB",
  description:
    "Tibi membantu pasien TB melaporkan dosis, efek samping, dan hambatan pengobatan. Laporan berisiko menjadi antrean tindak lanjut PMO/petugas yang dicatat sampai selesai.",
  keywords: ["pendampingan pengobatan TB", "tuberkulosis", "kepatuhan pengobatan", "PMO", "teknologi kesehatan", "IT Competition 2026"],
  openGraph: {
    title: "Tibi: Pendampingan Pengobatan TB",
    description: "Deteksi dini risiko putus berobat, triase efek samping, dan tindak lanjut PMO/petugas yang tercatat sampai selesai.",
    type: "website",
    locale: "id_ID",
    images: [{ url: "/og.svg", width: 1200, height: 630, alt: "Tibi, pendampingan pengobatan TB" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tibi: Pendampingan Pengobatan TB",
    description: "Check-in pasien, risiko transparan, triase efek samping, dan antrean tindak lanjut PMO/petugas.",
    images: ["/og.svg"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
