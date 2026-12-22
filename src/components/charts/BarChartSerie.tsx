"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { EJE, ESTILO_TOOLTIP } from "@/lib/colores";

interface Serie {
  key: string;
  nombre: string;
  color: string;
}

// Gráfico de barras genérico y reutilizable — una o más series, sobre
// cualquier eje X (día, mes, lo que sea). Reemplaza tener un componente de
// gráfico distinto por cada módulo.
export function BarChartSerie({
  data, series, xKey = "mes", altura = 220, todasLasEtiquetas = false,
}: {
  data: Record<string, string | number>[]; series: Serie[]; xKey?: string; altura?: number;
  // Con muchos puntos (ej. 30 días), Recharts por defecto "salta" etiquetas
  // del eje X para que no se encimen — la barra sigue ahí, pero su etiqueta
  // desaparece sin avisar, lo cual confunde ("¿por qué esta barra no dice
  // qué día es?"). `todasLasEtiquetas` fuerza a mostrarlas TODAS, rotadas,
  // en vez de dejar que Recharts decida cuáles ocultar.
  todasLasEtiquetas?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={altura + (todasLasEtiquetas ? 24 : 0)}>
      <BarChart data={data} barGap={4} margin={{ top: 4, right: 4, bottom: todasLasEtiquetas ? 24 : 0, left: 4 }}>
        <CartesianGrid vertical={false} stroke={EJE.cuadricula} strokeDasharray="3 4" />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 12, fill: EJE.texto }}
          axisLine={{ stroke: EJE.base }}
          tickLine={false}
          interval={todasLasEtiquetas ? 0 : undefined}
          angle={todasLasEtiquetas ? -45 : undefined}
          textAnchor={todasLasEtiquetas ? "end" : undefined}
          height={todasLasEtiquetas ? 45 : undefined}
        />
        <YAxis tick={{ fontSize: 12, fill: EJE.texto }} axisLine={false} tickLine={false} width="auto" allowDecimals={false} />
        <Tooltip cursor={{ fill: "rgba(140,58,37,0.07)" }} contentStyle={ESTILO_TOOLTIP} />
        {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.nombre} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={30} isAnimationActive={false} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
