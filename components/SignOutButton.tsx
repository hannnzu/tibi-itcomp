"use client";

import { useRouter } from "next/navigation";
import { signOutDemoAccount } from "@/lib/data/session";

export default function SignOutButton() {
  const router = useRouter();
  async function signOut() {
    await signOutDemoAccount();
    router.push("/login");
  }
  return (
    <button
      type="button"
      onClick={signOut}
      className="flex min-h-12 items-center rounded-control border border-border-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-surface-subtle motion-reduce:transition-none"
    >
      Keluar Akun
    </button>
  );
}
