import type { Metadata } from "next";
import DemoClient from "@/components/DemoClient";
import RoleHeader from "@/components/RoleHeader";

export const metadata: Metadata = {
  title: "Tibi Petugas",
  description: "Antrean prioritas risiko, detail, dan riwayat.",
};

export default function PetugasPage() {
  return (
    <>
      <RoleHeader roleLabel="Petugas" description="Antrean prioritas risiko, detail, dan riwayat" />
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <DemoClient role="petugas" />
      </main>
    </>
  );
}
