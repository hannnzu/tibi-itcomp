import type { Metadata } from "next";
import DemoClient from "@/components/DemoClient";
import RoleHeader from "@/components/RoleHeader";

export const metadata: Metadata = {
  title: "Tibi Pasien",
  description: "Check-in, hasil risiko, dan mode diskret.",
};

export default function PasienPage() {
  return (
    <>
      <RoleHeader role="pasien" roleLabel="Pasien" description="Check-in, hasil risiko, dan mode diskret" />
      <main className="animate-fade mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <DemoClient role="pasien" />
      </main>
    </>
  );
}
