export type DemoRole = "pasien" | "pmo" | "petugas";

export const ROLE_STORAGE_KEY = "tibi-demo-role";

export const ROLES: Array<{
  id: DemoRole;
  label: string;
  href: string;
  description: string;
  buttonLabel: string;
}> = [
  {
    id: "pasien",
    label: "Pasien",
    href: "/pasien",
    description:
      "Isi check-in dosis dan keluhan, lihat hasil risiko, dan gunakan mode diskret.",
    buttonLabel: "Masuk sebagai Pasien",
  },
  {
    id: "pmo",
    label: "PMO",
    href: "/pmo",
    description:
      "Lihat antrean tindak lanjut, catat bantuan yang diberikan, lalu tandai tugas selesai.",
    buttonLabel: "Masuk sebagai PMO",
  },
  {
    id: "petugas",
    label: "Petugas",
    href: "/petugas",
    description:
      "Prioritaskan antrean berdasarkan risiko, buka detail laporan, dan pantau riwayat tindak lanjut.",
    buttonLabel: "Masuk sebagai Petugas",
  },
];
