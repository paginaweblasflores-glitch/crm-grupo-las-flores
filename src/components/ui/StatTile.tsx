import { ReactNode } from "react";
import clsx from "clsx";

// Indicador: barra superior del color de su concepto, ícono, cifra y contexto.
// `destacado` = la cifra que responde la pantalla: franja terracota oscura con
// texto blanco. Solo UNA por bloque, para que el ojo vaya directo a ella.
export function StatTile({
  label,
  value,
  icon,
  trend,
  trendUp,
  tono = "terracota",
  destacado = false,
}: {
  label: string;
  value: string | number;
  icon?: ReactNode;
  trend?: string;
  trendUp?: boolean;
  tono?: "terracota" | "verde" | "azul" | "naranja";
  destacado?: boolean;
}) {
  const estilo = {
    terracota: { chip: "bg-[var(--color-terracota)]/12 text-[var(--color-terracota)]", barra: "bg-[var(--color-terracota)]" },
    verde: { chip: "bg-[var(--color-verde-claro)] text-[var(--color-verde)]", barra: "bg-[var(--color-verde)]" },
    azul: { chip: "bg-[var(--color-azul-claro)] text-[var(--color-azul)]", barra: "bg-[var(--color-azul)]" },
    naranja: { chip: "bg-[var(--color-naranja-claro)]/40 text-[var(--color-terracota-oscuro)]", barra: "bg-[#c4761f]" },
  }[tono];

  return (
    <div
      className={clsx(
        "relative overflow-hidden rounded-2xl border p-5",
        destacado
          ? "border-[var(--color-terracota-oscuro)] bg-[var(--color-terracota-oscuro)] text-white shadow-md"
          : "border-borde bg-white shadow-sm"
      )}
    >
      <span aria-hidden className={clsx("absolute inset-x-0 top-0 h-1", destacado ? "bg-[var(--color-naranja)]" : estilo.barra)} />
      {icon && <div className={clsx("rounded-xl p-2.5 w-fit mb-3.5", destacado ? "bg-white/15 text-white" : estilo.chip)}>{icon}</div>}
      <p className={clsx("cifra text-[28px] font-bold leading-none tracking-tight", destacado ? "text-white" : "text-[var(--color-gris)]")}>{value}</p>
      <p className={clsx("text-[13px] font-semibold mt-2", destacado ? "text-white/90" : "text-[var(--color-gris-medio)]")}>{label}</p>
      {trend && (
        <p
          className={clsx(
            "text-xs mt-1.5 font-medium",
            destacado
              ? trendUp === undefined ? "text-[#f0d9c8]" : trendUp ? "text-[#a8e6b8]" : "text-[#ffc2b8]"
              : trendUp === undefined ? "text-[var(--color-gris-medio)]" : trendUp ? "text-[var(--color-verde)]" : "text-[var(--color-rojo)]"
          )}
        >
          {trendUp !== undefined && (trendUp ? "↑ " : "↓ ")}{trend}
        </p>
      )}
    </div>
  );
}
