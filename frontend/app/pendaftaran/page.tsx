"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authStorage } from "@/lib/api";

export default function PendaftaranRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const token = authStorage.getToken();
    if (token) {
      router.replace("/dashboard");
    } else {
      router.replace("/login?redirect=/dashboard");
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
      <div className="flex items-center gap-2.5 text-slate-500 text-xs font-semibold">
        <span className="w-2.5 h-2.5 rounded-full bg-[#0d3830] animate-ping" />
        <span>Mengarahkan ke Dashboard PMB...</span>
      </div>
    </div>
  );
}
