"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/app-context";
import { useData } from "@/lib/data-context";
import { BarraCarga } from "@/components/ui/BarraCarga";

export default function RootPage() {
  const { usuario, listo } = useApp();
  const { avance } = useData();
  const router = useRouter();

  useEffect(() => {
    if (!listo) return;
    router.replace(usuario ? "/dashboard" : "/login");
  }, [listo, usuario, router]);

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <BarraCarga avance={avance} />
    </div>
  );
}
