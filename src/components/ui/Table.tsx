import { ReactNode } from "react";

// Todas las tablas viven en tarjetas sin padding (Card padding="p-0 ...") —
// el contenedor NO se estira con margen negativo (eso las sacaba por los
// costados de la tarjeta y la última columna quedaba encima del borde). Si
// la tabla es más ancha que la tarjeta, se desplaza hacia el lado DENTRO de
// ella.
// `compacta`: tablas chicas de 2-3 columnas (ej. en una tarjeta a media
// pantalla) — sin el ancho mínimo de 640px que necesitan las tablas grandes.
export function Table({ children, compacta = false }: { children: ReactNode; compacta?: boolean }) {
  return (
    <div className="overflow-x-auto px-2 pb-1">
      <table className={`w-full text-sm border-collapse ${compacta ? "" : "min-w-[640px]"}`}>{children}</table>
    </div>
  );
}

export function Thead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-[var(--color-gris-claro)]/50 text-left">{children}</tr>
    </thead>
  );
}

export function Th({ children }: { children: ReactNode }) {
  return (
    <th className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-gris-medio)] whitespace-nowrap">
      {children}
    </th>
  );
}

export function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={`py-3 px-3 text-[var(--color-gris)] ${className ?? ""}`}>{children}</td>;
}

export function Tr({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <tr
      onClick={onClick}
      className={`border-b border-[var(--color-gris-claro)]/25 last:border-0 hover:bg-[var(--color-crema)] transition-colors ${
        onClick ? "cursor-pointer" : ""
      }`}
    >
      {children}
    </tr>
  );
}
