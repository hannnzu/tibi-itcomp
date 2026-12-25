export type DemoRole = "pasien" | "pmo" | "petugas";

export const ROLE_STORAGE_KEY = "tibi-demo-role";

export const ROLES: Array<{
  id: DemoRole;
  label: string;
  href: string;
  description: string;
  buttonLabel: string;
  demoEmail: string;
  demoPassword: string;
}> = [
  {
    id: "pasien",
    label: "Pasien",
    href: "/pasien",
    description:
      "Isi check-in dosis dan keluhan, lihat hasil risiko, dan gunakan mode diskret.",
    buttonLabel: "Masuk sebagai Pasien",
    demoEmail: "pasien@tibi.demo",
    demoPassword: "tibi123",
  },
  {
    id: "pmo",
    label: "PMO",
    href: "/pmo",
    description:
      "Dampingi satu pasien: lihat ringkasan kepatuhannya, catat bantuan yang diberikan, lalu tandai selesai.",
    buttonLabel: "Masuk sebagai PMO",
    demoEmail: "pmo@tibi.demo",
    demoPassword: "tibi123",
  },
  {
    id: "petugas",
    label: "Petugas",
    href: "/petugas",
    description:
      "Pantau prioritas seluruh wilayah: saring risiko dan tanda bahaya, buka detail laporan, dan tutup riwayat tindak lanjut.",
    buttonLabel: "Masuk sebagai Petugas",
    demoEmail: "petugas@tibi.demo",
    demoPassword: "tibi123",
  },
];
