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
    "Tibi membantu pasien TB (tuberkulosis) melaporkan dosis obat, keluhan setelah minum obat, dan hambatan pengobatan. Laporan yang membutuhkan bantuan menjadi tugas bagi PMO (Pengawas Minum Obat) atau petugas dan dicatat sampai selesai.",
  keywords: ["pendampingan pengobatan TB", "tuberkulosis", "kepatuhan pengobatan", "PMO", "teknologi kesehatan", "IT Competition 2026"],
  openGraph: {
    title: "Tibi: Pendampingan Pengobatan TB",
    description: "Kenali lebih awal pasien yang kesulitan melanjutkan pengobatan, memilah keluhan yang perlu segera ditangani, dan mencatat bantuan pendamping atau petugas sampai selesai.",
    type: "website",
    locale: "id_ID",
    images: [{ url: "/og.svg", width: 1200, height: 630, alt: "Tibi, pendampingan pengobatan TB" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tibi: Pendampingan Pengobatan TB",
    description: "Laporan harian pasien, alasan kebutuhan bantuan yang ditampilkan jelas, keluhan yang perlu segera ditangani, dan daftar bantuan pendamping atau petugas.",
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
