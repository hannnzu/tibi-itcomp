import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Website Pendampingan Pengobatan TB — Deteksi Risiko Putus Berobat",
  description:
    "Website pendampingan pengobatan TB dengan deteksi dini risiko putus berobat yang transparan, triase efek samping, antrean tindak lanjut PMO/petugas closed-loop, dan mode diskret aman-stigma.",
  keywords: [
    "pendampingan pengobatan TB",
    "tuberkulosis",
    "kepatuhan pengobatan",
    "PMO",
    "teknologi kesehatan",
    "IT Competition 2026",
  ],
  openGraph: {
    title: "Website Pendampingan Pengobatan TB — Deteksi Risiko dan Tindak Lanjut",
    description:
      "Pendampingan pengobatan TB yang mengubah sinyal risiko pasien menjadi tindak lanjut PMO/petugas yang tercatat sampai selesai.",
    type: "website",
    locale: "id_ID",
    images: [
      {
        url: "/og.svg",
        width: 1200,
        height: 630,
        alt: "Website pendampingan pengobatan TB — deteksi risiko putus berobat dan tindak lanjut closed-loop",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Website Pendampingan Pengobatan TB — Deteksi Risiko Putus Berobat",
    description:
      "Check-in pasien, risiko transparan, triase efek samping, dan antrean tindak lanjut PMO/petugas.",
    images: ["/og.svg"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
