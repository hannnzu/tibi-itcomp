import type { Metadata } from "next";
import DemoClient from "@/components/DemoClient";
import RoleHeader from "@/components/RoleHeader";

export const metadata: Metadata = {
  title: "Tibi PMO",
  description: "Antrean tindak lanjut dan catatan bantuan.",
};

export default function PMOPage() {
  return (
    <>
      <RoleHeader roleLabel="PMO" description="Antrean tindak lanjut dan catatan bantuan" />
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <DemoClient role="pmo" />
      </main>
    </>
  );
}
