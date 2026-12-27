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
      "Isi laporan harian tentang dosis dan keluhan, lihat seberapa cepat Anda perlu dibantu, dan gunakan mode privasi.",
    buttonLabel: "Masuk sebagai Pasien",
    demoEmail: "pasien@tibi.demo",
    demoPassword: "tibi123",
  },
  {
    id: "pmo",
    label: "PMO",
    href: "/pmo",
    description:
      "PMO (Pengawas Minum Obat) mendampingi satu pasien: lihat ringkasan minum obatnya, catat bantuan yang diberikan, lalu tandai selesai.",
    buttonLabel: "Masuk sebagai PMO",
    demoEmail: "pmo@tibi.demo",
    demoPassword: "tibi123",
  },
  {
    id: "petugas",
    label: "Petugas",
    href: "/petugas",
    description:
      "Lihat pasien di wilayah Anda yang perlu dibantu lebih dulu, saring tanda bahaya, buka isi laporan, dan catat bantuan sampai selesai.",
    buttonLabel: "Masuk sebagai Petugas",
    demoEmail: "petugas@tibi.demo",
    demoPassword: "tibi123",
  },
];

/** Warna peran yang konsisten di kartu login, header, dan badge. */
export const ROLE_STYLES: Record<
  DemoRole,
  { badge: string; button: string; cardHover: string; accentText: string; subtleBg: string; border: string }
> = {
  pasien: {
    badge: "bg-role-pasien-subtle text-role-pasien-hover",
    button: "bg-role-pasien hover:bg-role-pasien-hover",
    cardHover: "hover:border-role-pasien",
    accentText: "text-role-pasien-hover",
    subtleBg: "bg-role-pasien-subtle",
    border: "border-role-pasien",
  },
  pmo: {
    badge: "bg-role-pmo-subtle text-role-pmo-hover",
    button: "bg-role-pmo hover:bg-role-pmo-hover",
    cardHover: "hover:border-role-pmo",
    accentText: "text-role-pmo-hover",
    subtleBg: "bg-role-pmo-subtle",
    border: "border-role-pmo",
  },
  petugas: {
    badge: "bg-role-petugas-subtle text-role-petugas-hover",
    button: "bg-role-petugas hover:bg-role-petugas-hover",
    cardHover: "hover:border-role-petugas",
    accentText: "text-role-petugas-hover",
    subtleBg: "bg-role-petugas-subtle",
    border: "border-role-petugas",
  },
};
