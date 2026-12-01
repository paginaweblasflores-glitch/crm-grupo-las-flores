// Filtro de cumpleaños por región (departamento).
//
// Regla del negocio (Joel/Mijael): el módulo Cumpleaños solo debe mostrar a
// los clientes que viven en la región Ayacucho — un cliente de Cusco o Lima
// no recibe el saludo. Cada negocio puede ampliar o cambiar esas regiones
// desde Configuración (Ventas la de su negocio, Gerencial la de cualquiera),
// o elegir "todas las regiones". Sin configuración guardada, vale solo
// Ayacucho.
//
// Un cliente SIN región registrada (departamento vacío — la mayoría de los
// importados de Restaurante Las Flores) se cuenta como Ayacucho.
//
// Este es el ÚNICO lugar que decide quién entra en cumpleaños: todo lo que
// cuenta o lista cumpleaños (página Cumpleaños, Próximos, saludo automático,
// tarjetas del Panel Principal, Estrategias, Mensajería) pasa por
// clientesParaCumpleanos().

import { ClienteIndividual, FiltroRegionCumple, NegocioId } from "./types";
import { clientesIndividualesPorNegocio } from "./mock/clientes";

export const REGION_POR_DEFECTO = "Ayacucho";

// Los 24 departamentos del Perú + la Provincia Constitucional del Callao.
export const REGIONES_PERU = [
  "Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho", "Cajamarca", "Callao",
  "Cusco", "Huancavelica", "Huánuco", "Ica", "Junín", "La Libertad", "Lambayeque",
  "Lima", "Loreto", "Madre de Dios", "Moquegua", "Pasco", "Piura", "Puno",
  "San Martín", "Tacna", "Tumbes", "Ucayali",
] as const;

export function filtroRegionDe(filtros: FiltroRegionCumple[] | undefined, negocioId: NegocioId): FiltroRegionCumple {
  return (
    filtros?.find((f) => f.negocioId === negocioId) ?? {
      negocioId,
      todas: false,
      departamentos: [REGION_POR_DEFECTO],
    }
  );
}

// "Cusco", "cusco", "CUSCO " y "Cuzco" con o sin tilde cuentan igual: los
// clientes llegan del formulario, la web y los sorteos, cada uno con su forma
// de escribir.
function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
}

export function regionDelCliente(c: Pick<ClienteIndividual, "departamento">): string {
  return c.departamento?.trim() || REGION_POR_DEFECTO;
}

export function entraEnFiltroRegion(c: Pick<ClienteIndividual, "departamento">, filtro: FiltroRegionCumple): boolean {
  if (filtro.todas) return true;
  const region = normalizar(regionDelCliente(c));
  return filtro.departamentos.some((d) => normalizar(d) === region);
}

// Los clientes individuales de un negocio que entran en cumpleaños. Con
// negocioId "todas", cada cliente se evalúa con el filtro de SU negocio.
export function clientesParaCumpleanos(
  clientesIndividuales: ClienteIndividual[],
  negocioId: NegocioId,
  filtros: FiltroRegionCumple[] | undefined
): ClienteIndividual[] {
  // Sin fecha de nacimiento (es opcional) no hay cumpleaños que saludar.
  return clientesIndividualesPorNegocio(clientesIndividuales, negocioId).filter((c) =>
    Boolean(c.fechaNacimiento) && entraEnFiltroRegion(c, filtroRegionDe(filtros, c.negocioId))
  );
}

// Texto corto para mostrar el filtro activo ("Ayacucho", "Ayacucho y Lima",
// "Todas las regiones").
export function describirFiltroRegion(filtro: FiltroRegionCumple): string {
  if (filtro.todas) return "Todas las regiones";
  const d = filtro.departamentos;
  if (d.length <= 1) return d[0] ?? REGION_POR_DEFECTO;
  return `${d.slice(0, -1).join(", ")} y ${d[d.length - 1]}`;
}
