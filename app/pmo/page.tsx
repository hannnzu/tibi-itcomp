import type { Metadata } from "next";
import DemoClient from "@/components/DemoClient";
import RoleHeader from "@/components/RoleHeader";

export const metadata: Metadata = {
  title: "Tibi PMO",
  description: "Ringkasan pasien dampingan, tugas, dan catatan bantuan.",
};

export default function PMOPage() {
  return (
    <>
      <RoleHeader role="pmo" roleLabel="PMO" description="PMO (Pengawas Minum Obat): pasien dampingan Anda dan catatan bantuan" />
      <main className="animate-fade mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <DemoClient role="pmo" />
      </main>
    </>
  );
}
