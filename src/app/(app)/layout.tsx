"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, WifiOff } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { useData } from "@/lib/data-context";
import { Sidebar } from "@/components/layout/Sidebar";
import { BarraCarga } from "@/components/ui/BarraCarga";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { usuario, listo } = useApp();
  const { listo: datosListos, error, recargar, avance } = useData();
  const router = useRouter();

  useEffect(() => {
    if (listo && !usuario) router.replace("/login");
  }, [listo, usuario, router]);

  // Al recargar la página: el menú y la barra de arriba; el contenido aparece
  // de una vez cuando está completo (sin cifras a medias).
  if (!listo || !usuario) {
    return (
      <div className="min-h-screen bg-[var(--background)]">
        <BarraCarga avance={avance} />
      </div>
    );
  }
  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        {datosListos ? (
          children
        ) : !error ? (
          <BarraCarga avance={avance} />
        ) : (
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
        )}
      </div>
    </div>
  );
}
