"use client";

import { ReactNode } from "react";
import { useApp } from "@/lib/app-context";

// Encabezado de cada página: título, descripción y las acciones propias de
// esa página (ej. "Exportar PDF"). El selector de negocio y la cuenta viven
// en el menú lateral (Sidebar.tsx), así la página usa todo el ancho.
export function Topbar({ titulo, descripcion, accion }: { titulo: string; descripcion?: string; accion?: ReactNode }) {
  const { usuario } = useApp();
  if (!usuario) return null;

  return (
    <header className="shrink-0 flex items-center justify-between gap-4 flex-wrap px-8 pt-7 pb-1">
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold tracking-tight text-[var(--color-gris)] leading-tight">{titulo}</h1>
        {descripcion && <p className="text-sm text-[var(--color-gris-medio)] mt-1">{descripcion}</p>}
      </div>
      {accion && <div className="flex items-center gap-3 no-imprimir">{accion}</div>}
    </header>
  );
}
