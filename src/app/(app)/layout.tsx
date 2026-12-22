"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, WifiOff } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { useData } from "@/lib/data-context";
import { Sidebar } from "@/components/layout/Sidebar";
import { EsqueletoApp, EsqueletoPagina } from "@/components/layout/Esqueleto";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { usuario, listo } = useApp();
  const { listo: datosListos, error, recargar } = useData();
  const router = useRouter();

  useEffect(() => {
    if (listo && !usuario) router.replace("/login");
  }, [listo, usuario, router]);

  if (!listo || !usuario) return <EsqueletoApp />;

  // El menú se ve y responde desde el primer momento; cada página se monta
  // recién cuando los datos están completos (así nunca muestra cifras a medias).
  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        {datosListos ? (
          children
        ) : error ? (
          <div className="p-8">
            <div role="alert" className="max-w-md mx-auto mt-16 rounded-2xl border border-borde bg-white p-6 text-center shadow-sm">
              <WifiOff size={24} className="mx-auto mb-3 text-[var(--color-rojo)]" />
              <p className="font-bold text-[var(--color-gris)]">No se pudieron cargar los datos</p>
              <p className="text-sm text-[var(--color-gris-medio)] mt-1">Revisa tu conexión a internet y vuelve a intentar.</p>
              <button
                type="button"
                onClick={recargar}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--color-terracota)] px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[var(--color-terracota-oscuro)] transition-colors cursor-pointer"
              >
                <RefreshCw size={15} /> Reintentar
              </button>
            </div>
          </div>
        ) : (
          <EsqueletoPagina />
        )}
      </div>
    </div>
  );
}
