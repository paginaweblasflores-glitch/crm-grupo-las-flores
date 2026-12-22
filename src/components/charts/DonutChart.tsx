"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { PALETA, colorPorNombre, ESTILO_TOOLTIP } from "@/lib/colores";
import { porcentaje, textoPorcentaje } from "@/lib/reportes";

export function DonutChart({ data, altura = 220 }: { data: { nombre: string; valor: number }[]; altura?: number }) {
  const total = data.reduce((a, d) => a + d.valor, 0);
  if (total === 0) {
    return <p className="text-sm text-[var(--color-gris-medio)] text-center py-16">Sin datos todavía en este periodo.</p>;
  }
  return (
    <div className="relative">
    <ResponsiveContainer width="100%" height={altura}>
      <PieChart>
        <Pie data={data} dataKey="valor" nameKey="nombre" innerRadius={50} outerRadius={78} paddingAngle={2} isAnimationActive={false}>
          {data.map((d, i) => <Cell key={d.nombre} fill={colorPorNombre(d.nombre) ?? PALETA[i % PALETA.length]} stroke="white" strokeWidth={2} />)}
        </Pie>
        <Tooltip contentStyle={ESTILO_TOOLTIP} />
        <Legend
          verticalAlign="bottom"
          height={48}
          iconType="circle"
          wrapperStyle={{ fontSize: 12 }}
          formatter={(nombre: string) => {
            const valor = data.find((d) => d.nombre === nombre)?.valor ?? 0;
            return (
              <span style={{ color: "#261D17" }}>
                {nombre} · <b className="cifra">{valor.toLocaleString("es-PE")}</b> ({textoPorcentaje(porcentaje(valor, total), valor)})
              </span>
            );
          }}
        />
      </PieChart>
    </ResponsiveContainer>
    {/* Total al centro del anillo (la leyenda ocupa los 48px de abajo). */}
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center justify-center" style={{ height: altura - 48 }}>
      <span className="cifra text-xl font-bold leading-none text-[var(--color-gris)]">{total.toLocaleString("es-PE")}</span>
      <span className="text-xs text-[var(--color-gris-medio)] mt-1">clientes</span>
    </div>
    </div>
  );
}
