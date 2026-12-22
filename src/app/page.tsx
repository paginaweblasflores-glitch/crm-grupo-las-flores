"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/app-context";
import { EsqueletoApp } from "@/components/layout/Esqueleto";

export default function RootPage() {
  const { usuario, listo } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!listo) return;
    router.replace(usuario ? "/dashboard" : "/login");
  }, [listo, usuario, router]);

  return <EsqueletoApp />;
}
