// Colores de datos: el color sigue a la COSA, no a su posición en la lista, y
// es el mismo en tarjetas, gráficos, reportes y PDF. Validados contra
// daltonismo (deuteranopia/protanopia) y con 3:1 o más sobre blanco.

export const COLOR_TIPO = {
  individuales: "#8C3A25", // terracota (marca)
  corporativos: "#C4761F", // ámbar
} as const;

export const COLOR_CANAL = {
  crm: "#8C3A25", // presencial
  web: "#2F6690", // azul
  sorteo: "#1F9184", // verde azulado
} as const;

// Por el nombre visible del canal (ORIGEN_LABEL en metrics.ts).
export function colorPorNombre(nombre: string): string | undefined {
  const n = nombre.toLowerCase();
  if (n.includes("web")) return COLOR_CANAL.web;
  if (n.includes("sorteo")) return COLOR_CANAL.sorteo;
  if (n.includes("crm") || n.includes("presencial")) return COLOR_CANAL.crm;
  return undefined;
}

export const PALETA = ["#8C3A25", "#C4761F", "#2F6690", "#1F9184", "#7B4B6B", "#8A7A6A"];

export const EJE = { texto: "#5F5147", cuadricula: "#E6DAC8", base: "#C9B8A2" };

export const ESTILO_TOOLTIP = {
  borderRadius: 12,
  border: "1px solid #E0D3C0",
  fontSize: 13,
  color: "#261D17",
  boxShadow: "0 12px 30px -10px rgba(45,26,14,0.3)",
};
