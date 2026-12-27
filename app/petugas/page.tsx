import type { Metadata } from "next";
import DemoClient from "@/components/DemoClient";
import RoleHeader from "@/components/RoleHeader";

export const metadata: Metadata = {
  title: "Tibi Petugas",
  description: "Pasien yang perlu dibantu lebih dulu, tanda bahaya, isi laporan, dan riwayat bantuan.",
};

export default function PetugasPage() {
  return (
    <>
      <RoleHeader role="petugas" roleLabel="Petugas" description="Pasien yang perlu dibantu lebih dulu dan tanda bahaya" />
      <main className="animate-fade mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <DemoClient role="petugas" />
      </main>
    </>
  );
}
