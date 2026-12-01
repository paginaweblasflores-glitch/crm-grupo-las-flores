// Módulo Reportes — el cálculo, separado de la pantalla y del PDF para que
// los dos muestren EXACTAMENTE los mismos números.
//
// Cada sección responde una pregunta concreta del negocio:
//   ¿Cuántos clientes nuevos captamos?            → nuevos / comparación
//   ¿De dónde vienen (por qué canal llegaron)?    → canales / sorteos
//   ¿Cuándo se registraron?                       → serie
//   ¿Dónde viven?                                 → ubicación
//   ¿Quién los registró?                          → asesores (solo Gerencia)
//   ¿Se les puede contactar?                      → contactabilidad
//   ¿Quiénes son?                                 → detalle
//
// Fechas: todo se compara como texto 'AAAA-MM-DD' (fechaRegistro es solo
// día, sin hora). Nunca new Date("AAAA-MM-DD"): eso lo interpreta en UTC y en
// Lima corre la fecha un día hacia atrás.

import { ClienteIndividual, ClienteCorporativo, NegocioId, Usuario, nombreCorporativo } from "./types";
import { BASE_DATE } from "./mock/seed";
import { clientesIndividualesPorNegocio, corporativosPorNegocio } from "./mock/clientes";
import { NEGOCIOS_SEDES } from "./mock/negocios";

export const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre",
];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];

// ---------------------------------------------------------------- fechas ---
function dosDigitos(n: number): string {
  return String(n).padStart(2, "0");
}
export function isoDeFecha(d: Date): string {
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
}
function partes(iso: string): [number, number, number] {
  const [a, m, d] = iso.split("-").map(Number);
  return [a, m, d];
}
function ultimoDiaDelMes(anio: number, mes: number): number {
  return new Date(anio, mes, 0).getDate(); // mes 1-12: día 0 del mes siguiente
}
function sumarDias(iso: string, dias: number): string {
  const [a, m, d] = partes(iso);
  return isoDeFecha(new Date(a, m - 1, d + dias));
}
function diasEntre(desde: string, hasta: string): number {
  const [a1, m1, d1] = partes(desde);
  const [a2, m2, d2] = partes(hasta);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86400000) + 1;
}
export function fechaLarga(iso: string): string {
  const [a, m, d] = partes(iso);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}
export function fechaCorta(iso: string): string {
  const [a, m, d] = partes(iso);
  return `${dosDigitos(d)}/${dosDigitos(m)}/${a}`;
}
function rangoLegible(desde: string, hasta: string): string {
  if (desde === hasta) return fechaLarga(desde);
  const [a1, m1, d1] = partes(desde);
  const [a2, m2, d2] = partes(hasta);
  if (a1 === a2 && m1 === m2) return `${d1} al ${d2} de ${MESES[m1 - 1]} de ${a1}`;
  if (a1 === a2) return `${d1} de ${MESES[m1 - 1]} al ${d2} de ${MESES[m2 - 1]} de ${a1}`;
  return `${fechaLarga(desde)} al ${fechaLarga(hasta)}`;
}

// --------------------------------------------------------------- periodo ---
export type ModoPeriodo = "mes" | "anio" | "rango";

export interface PeriodoElegido {
  modo: ModoPeriodo;
  anio: number;
  mes: number; // 1-12 (modo "mes")
  desde: string; // modo "rango"
  hasta: string; // modo "rango"
}

export interface RangoReporte {
  desde: string;
  hasta: string;
  desdeAnterior: string;
  hastaAnterior: string;
  titulo: string; // "Diciembre de 2026", "2026", "1 al 15 de noviembre de 2026"
  detalle: string; // el rango exacto en palabras
  comparadoCon: string; // contra qué se compara, en palabras
  frase: string; // para redactar: "en noviembre de 2026", "en lo que va de diciembre de 2026 (al 1 de diciembre)"
  enCurso: boolean; // el periodo todavía no termina (se corta en hoy)
  agrupar: "dia" | "mes";
  error?: string;
}

export function periodoPorDefecto(): PeriodoElegido {
  const hoy = isoDeFecha(BASE_DATE);
  return {
    modo: "mes",
    anio: BASE_DATE.getFullYear(),
    mes: BASE_DATE.getMonth() + 1,
    desde: `${hoy.slice(0, 8)}01`,
    hasta: hoy,
  };
}

// "Este mes" se corta en HOY y se compara con los mismos días del mes
// anterior (1 al 1 de diciembre vs 1 al 1 de noviembre) — comparar un mes a
// medias contra un mes completo haría parecer que siempre se capta menos.
export function rangoReporte(p: PeriodoElegido): RangoReporte {
  const hoy = isoDeFecha(BASE_DATE);

  if (p.modo === "mes") {
    const desde = `${p.anio}-${dosDigitos(p.mes)}-01`;
    const fin = `${p.anio}-${dosDigitos(p.mes)}-${dosDigitos(ultimoDiaDelMes(p.anio, p.mes))}`;
    const enCurso = desde <= hoy && hoy < fin;
    const hasta = enCurso ? hoy : fin;
    const [aAnt, mAnt] = p.mes === 1 ? [p.anio - 1, 12] : [p.anio, p.mes - 1];
    const ultimoAnt = ultimoDiaDelMes(aAnt, mAnt);
    const diaCorte = enCurso ? Math.min(partes(hoy)[2], ultimoAnt) : ultimoAnt;
    const desdeAnterior = `${aAnt}-${dosDigitos(mAnt)}-01`;
    const hastaAnterior = `${aAnt}-${dosDigitos(mAnt)}-${dosDigitos(diaCorte)}`;
    const nombreMes = MESES[p.mes - 1];
    return {
      desde, hasta, desdeAnterior, hastaAnterior, enCurso, agrupar: "dia",
      titulo: `${nombreMes[0].toUpperCase()}${nombreMes.slice(1)} de ${p.anio}`,
      frase: enCurso
        ? `en lo que va de ${nombreMes} de ${p.anio} (${partes(hasta)[2] === 1 ? `solo el 1 de ${nombreMes}` : `del 1 al ${partes(hasta)[2]} de ${nombreMes}`})`
        : `en ${nombreMes} de ${p.anio}`,
      detalle: enCurso ? `${rangoLegible(desde, hasta)} (mes en curso)` : rangoLegible(desde, hasta),
      comparadoCon: enCurso
        ? `los mismos días de ${MESES[mAnt - 1]} (${rangoLegible(desdeAnterior, hastaAnterior)})`
        : `${MESES[mAnt - 1]} de ${aAnt}`,
    };
  }

  if (p.modo === "anio") {
    const desde = `${p.anio}-01-01`;
    const fin = `${p.anio}-12-31`;
    const enCurso = desde <= hoy && hoy < fin;
    const hasta = enCurso ? hoy : fin;
    const desdeAnterior = `${p.anio - 1}-01-01`;
    const hastaAnterior = enCurso ? `${p.anio - 1}${hoy.slice(4)}` : `${p.anio - 1}-12-31`;
    return {
      desde, hasta, desdeAnterior, hastaAnterior, enCurso, agrupar: "mes",
      titulo: String(p.anio),
      frase: enCurso ? `en lo que va de ${p.anio} (al ${fechaLarga(hasta).replace(` de ${p.anio}`, "")})` : `en ${p.anio}`,
      detalle: enCurso ? `${rangoLegible(desde, hasta)} (año en curso)` : rangoLegible(desde, hasta),
      comparadoCon: enCurso ? `el mismo periodo de ${p.anio - 1} (${rangoLegible(desdeAnterior, hastaAnterior)})` : String(p.anio - 1),
    };
  }

  // rango libre: se compara con el mismo número de días justo antes
  let error: string | undefined;
  if (!p.desde || !p.hasta) error = "Elige la fecha de inicio y la de fin.";
  else if (p.desde > p.hasta) error = "La fecha de inicio no puede ser posterior a la de fin.";
  const desde = p.desde || p.hasta || hoy;
  const hasta = p.hasta && p.desde && p.desde <= p.hasta ? p.hasta : desde;
  const dias = diasEntre(desde, hasta);
  const hastaAnterior = sumarDias(desde, -1);
  const desdeAnterior = sumarDias(desde, -dias);
  return {
    desde, hasta, desdeAnterior, hastaAnterior, enCurso: false,
    agrupar: dias > 62 ? "mes" : "dia",
    titulo: rangoLegible(desde, hasta),
    frase: desde === hasta ? `el ${fechaLarga(desde)}` : `del ${rangoLegible(desde, hasta).replace(" al ", " al ")}`,
    detalle: `${rangoLegible(desde, hasta)} (${dias} ${dias === 1 ? "día" : "días"})`,
    comparadoCon: `los ${dias} ${dias === 1 ? "día" : "días"} anteriores (${rangoLegible(desdeAnterior, hastaAnterior)})`,
    error,
  };
}

// --------------------------------------------------------------- reporte ---
export const CANALES = {
  crm: "Presencial (registrado en el CRM)",
  web: "Página web",
  sorteo: "Sorteos",
} as const;
export type Canal = keyof typeof CANALES;

export interface Fila {
  nombre: string;
  cantidad: number;
  porcentaje: number; // 0-100, con 1 decimal
}

export interface FilaAsesor {
  nombre: string;
  negocio: string;
  individuales: number;
  corporativos: number;
  total: number;
  porcentaje: number;
}

export interface PuntoSerie {
  etiqueta: string;
  fecha: string;
  individuales: number;
  corporativos: number;
  total: number;
}

export interface FilaDetalle {
  fecha: string;
  tipo: "Individual" | "Corporativo";
  nombre: string;
  celular: string;
  canal: string;
  ubicacion: string;
  registradoPor: string;
  negocio: string;
}

export interface FilaNegocio {
  negocio: string;
  individuales: number;
  corporativos: number;
  total: number;
  anterior: number;
  variacion: number | null;
}

export interface Reporte {
  negocioId: NegocioId;
  negocioNombre: string;
  rango: RangoReporte;
  generadoEl: string;
  nuevos: { individuales: number; corporativos: number; total: number; anterior: number; variacion: number | null };
  baseAlCierre: { individuales: number; corporativos: number; total: number };
  canales: (Fila & { canal: Canal })[];
  sorteos: Fila[];
  serie: PuntoSerie[];
  departamentos: Fila[];
  distritos: Fila[];
  asesores: FilaAsesor[];
  registradosPorUsuario: { individuales: number; corporativos: number; total: number } | null;
  contactabilidad: { aceptanWhatsapp: number; conFechaNacimiento: number; conCorreo: number; individuales: number; totalNuevos: number };
  porNegocio: FilaNegocio[];
  detalle: FilaDetalle[];
  resumen: string[]; // las respuestas en una frase cada una
}

export function porcentaje(parte: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((parte / total) * 1000) / 10;
}

// Texto de un porcentaje: "12.5 %", y "< 0.1 %" cuando hay clientes pero
// el redondeo daría 0 (decir "0 %" de algo que sí existe sería impreciso).
export function textoPorcentaje(p: number, cantidad?: number): string {
  if (p === 0 && cantidad !== undefined && cantidad > 0) return "< 0.1 %";
  return `${p.toLocaleString("es-PE", { maximumFractionDigits: 1 })} %`;
}

export function variacionPorcentual(actual: number, anterior: number): number | null {
  if (anterior === 0) return actual > 0 ? null : 0;
  return Math.round(((actual - anterior) / anterior) * 1000) / 10;
}

function enRango(fecha: string, desde: string, hasta: string): boolean {
  return fecha >= desde && fecha <= hasta;
}

function filasOrdenadas(conteo: Map<string, number>, total: number, ultimos: string[] = []): Fila[] {
  return [...conteo.entries()]
    .map(([nombre, cantidad]) => ({ nombre, cantidad, porcentaje: porcentaje(cantidad, total) }))
    .sort((a, b) => {
      const aUlt = ultimos.includes(a.nombre), bUlt = ultimos.includes(b.nombre);
      if (aUlt !== bUlt) return aUlt ? 1 : -1;
      return b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, "es");
    });
}

function titulo(texto: string): string {
  const t = texto.trim().toLowerCase();
  return t.replace(/(^|[\s(/-])(\p{L})/gu, (_, sep: string, l: string) => sep + l.toUpperCase());
}

const SIN_REGION = "Sin región registrada";
const SIN_DISTRITO = "Sin distrito registrado";

function departamentoDe(c: { departamento?: string }): string {
  return c.departamento?.trim() ? titulo(c.departamento) : SIN_REGION;
}
function distritoDe(c: { distrito?: string; provincia?: string }): string {
  if (!c.distrito?.trim()) return SIN_DISTRITO;
  return titulo(c.distrito);
}
function ubicacionDe(c: { departamento?: string; provincia?: string; distrito?: string }): string {
  const piezas = [c.distrito, c.provincia, c.departamento].map((x) => x?.trim()).filter(Boolean) as string[];
  const unicas = piezas.filter((p, i) => piezas.findIndex((q) => q.toLowerCase() === p.toLowerCase()) === i);
  return unicas.length ? unicas.map(titulo).join(", ") : "—";
}

function nombreNegocio(id: NegocioId): string {
  return NEGOCIOS_SEDES.find((n) => n.id === id)?.nombre ?? id;
}

export function construirReporte(opts: {
  clientesIndividuales: ClienteIndividual[];
  clientesCorporativos: ClienteCorporativo[];
  usuarios: Usuario[];
  negocioId: NegocioId;
  rango: RangoReporte;
  usuarioActualId?: string; // para "registrados por ti" (Ventas)
}): Reporte {
  const { negocioId, rango, usuarios } = opts;
  const { desde, hasta, desdeAnterior, hastaAnterior } = rango;
  const todosInd = clientesIndividualesPorNegocio(opts.clientesIndividuales, negocioId);
  const todosCorp = corporativosPorNegocio(opts.clientesCorporativos, negocioId);

  const ind = todosInd.filter((c) => enRango(c.fechaRegistro, desde, hasta));
  const corp = todosCorp.filter((c) => enRango(c.fechaRegistro, desde, hasta));
  const anterior =
    todosInd.filter((c) => enRango(c.fechaRegistro, desdeAnterior, hastaAnterior)).length +
    todosCorp.filter((c) => enRango(c.fechaRegistro, desdeAnterior, hastaAnterior)).length;
  const total = ind.length + corp.length;

  // ¿Por qué canal? Los corporativos siempre se registran a mano en el CRM.
  const porCanal: Record<Canal, number> = { crm: corp.length, web: 0, sorteo: 0 };
  ind.forEach((c) => { porCanal[c.origen] = (porCanal[c.origen] ?? 0) + 1; });
  const canales = (Object.keys(CANALES) as Canal[]).map((canal) => ({
    canal, nombre: CANALES[canal], cantidad: porCanal[canal], porcentaje: porcentaje(porCanal[canal], total),
  }));

  const conteoSorteos = new Map<string, number>();
  ind.filter((c) => c.origen === "sorteo").forEach((c) => {
    const n = c.sorteoNombre ?? c.sorteoSlug ?? "Sorteo";
    conteoSorteos.set(n, (conteoSorteos.get(n) ?? 0) + 1);
  });
  const sorteos = filasOrdenadas(conteoSorteos, porCanal.sorteo);

  // ¿Cuándo? Un punto por día (mes o rango corto) o por mes (año o rango largo).
  const serie: PuntoSerie[] = [];
  if (rango.agrupar === "dia") {
    for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
      const [, m, d] = partes(f);
      serie.push({ etiqueta: `${d} ${MESES_CORTOS[m - 1]}`, fecha: f, individuales: 0, corporativos: 0, total: 0 });
    }
  } else {
    let [a, m] = partes(desde);
    const [aFin, mFin] = partes(hasta);
    while (a < aFin || (a === aFin && m <= mFin)) {
      serie.push({ etiqueta: `${MESES_CORTOS[m - 1]} ${a}`, fecha: `${a}-${dosDigitos(m)}`, individuales: 0, corporativos: 0, total: 0 });
      m += 1;
      if (m > 12) { m = 1; a += 1; }
    }
  }
  const claveSerie = (fecha: string) => (rango.agrupar === "dia" ? fecha : fecha.slice(0, 7));
  const indiceSerie = new Map(serie.map((p, i) => [p.fecha, i]));
  ind.forEach((c) => { const i = indiceSerie.get(claveSerie(c.fechaRegistro)); if (i !== undefined) { serie[i].individuales++; serie[i].total++; } });
  corp.forEach((c) => { const i = indiceSerie.get(claveSerie(c.fechaRegistro)); if (i !== undefined) { serie[i].corporativos++; serie[i].total++; } });

  // ¿Dónde viven?
  const conteoDep = new Map<string, number>();
  const conteoDist = new Map<string, number>();
  [...ind, ...corp].forEach((c) => {
    const dep = departamentoDe(c);
    conteoDep.set(dep, (conteoDep.get(dep) ?? 0) + 1);
    const dist = distritoDe(c);
    conteoDist.set(dist, (conteoDist.get(dist) ?? 0) + 1);
  });
  const departamentos = filasOrdenadas(conteoDep, total, [SIN_REGION]);
  const distritos = filasOrdenadas(conteoDist, total, [SIN_DISTRITO]);

  // ¿Quién los registró? (registradoPor = id del usuario)
  const nombreUsuario = new Map(usuarios.map((u) => [u.id, u]));
  const porAsesor = new Map<string, FilaAsesor>();
  const sumar = (clave: string, nombre: string, negocio: string, tipo: "individuales" | "corporativos") => {
    const fila = porAsesor.get(clave) ?? { nombre, negocio, individuales: 0, corporativos: 0, total: 0, porcentaje: 0 };
    fila[tipo] += 1;
    fila.total += 1;
    porAsesor.set(clave, fila);
  };
  ind.forEach((c) => {
    const u = c.registradoPor ? nombreUsuario.get(c.registradoPor) : undefined;
    if (u) sumar(u.id, u.nombreReal ?? u.nombre, nombreNegocio(u.negocioId), "individuales");
    else if (c.origen === "web") sumar("_web", "Automático — página web", nombreNegocio(c.negocioId), "individuales");
    else if (c.origen === "sorteo") sumar("_sorteo", "Automático — sorteos", nombreNegocio(c.negocioId), "individuales");
    else sumar("_sin", "Sin asesor registrado (importados)", nombreNegocio(c.negocioId), "individuales");
  });
  corp.forEach((c) => {
    const u = c.registradoPor ? nombreUsuario.get(c.registradoPor) : undefined;
    if (u) sumar(u.id, u.nombreReal ?? u.nombre, nombreNegocio(u.negocioId), "corporativos");
    else sumar("_sin", "Sin asesor registrado (importados)", nombreNegocio(c.negocioId), "corporativos");
  });
  // Primero los asesores (de más a menos); al final los registros
  // automáticos o sin asesor (claves que empiezan con "_").
  const asesores = [...porAsesor.entries()]
    .sort(([claveA, a], [claveB, b]) => {
      const aAuto = claveA.startsWith("_"), bAuto = claveB.startsWith("_");
      if (aAuto !== bAuto) return aAuto ? 1 : -1;
      return b.total - a.total;
    })
    .map(([, f]) => ({ ...f, porcentaje: porcentaje(f.total, total) }));

  const registradosPorUsuario = opts.usuarioActualId
    ? (() => {
        const i = ind.filter((c) => c.registradoPor === opts.usuarioActualId).length;
        const c = corp.filter((x) => x.registradoPor === opts.usuarioActualId).length;
        return { individuales: i, corporativos: c, total: i + c };
      })()
    : null;

  // ¿Se les puede contactar?
  const contactabilidad = {
    aceptanWhatsapp: ind.filter((c) => c.aceptaComunicaciones === true).length + corp.filter((c) => c.aceptaComunicaciones === true).length,
    conFechaNacimiento: ind.filter((c) => Boolean(c.fechaNacimiento)).length,
    conCorreo: ind.filter((c) => Boolean(c.email?.trim())).length,
    individuales: ind.length,
    totalNuevos: total,
  };

  // Comparativo por negocio (vista consolidada de Gerencia)
  const porNegocio: FilaNegocio[] = negocioId === "todas"
    ? NEGOCIOS_SEDES.map((n) => {
        const i = ind.filter((c) => c.negocioId === n.id).length;
        const c = corp.filter((x) => x.negocioId === n.id).length;
        const ant =
          todosInd.filter((x) => x.negocioId === n.id && enRango(x.fechaRegistro, desdeAnterior, hastaAnterior)).length +
          todosCorp.filter((x) => x.negocioId === n.id && enRango(x.fechaRegistro, desdeAnterior, hastaAnterior)).length;
        return { negocio: n.nombre, individuales: i, corporativos: c, total: i + c, anterior: ant, variacion: variacionPorcentual(i + c, ant) };
      })
    : [];

  // ¿Quiénes son? Más reciente primero.
  const nombreRegistro = (id?: string, origen?: string) => {
    const u = id ? nombreUsuario.get(id) : undefined;
    if (u) return u.nombreReal ?? u.nombre;
    if (origen === "web") return "Automático (web)";
    if (origen === "sorteo") return "Automático (sorteo)";
    return "—";
  };
  const conOrden: { fila: FilaDetalle; orden: string }[] = [
    ...ind.map((c) => ({ orden: c.creadoEn ?? c.fechaRegistro, fila: {
      fecha: c.fechaRegistro,
      tipo: "Individual" as const,
      nombre: `${c.nombres} ${c.apellidos}`.trim(),
      celular: c.celular,
      canal: c.origen === "sorteo" && c.sorteoNombre ? `Sorteo · ${c.sorteoNombre}` : CANALES[c.origen],
      ubicacion: ubicacionDe(c),
      registradoPor: nombreRegistro(c.registradoPor, c.origen),
      negocio: nombreNegocio(c.negocioId),
    } })),
    ...corp.map((c) => ({ orden: c.creadoEn ?? c.fechaRegistro, fila: {
      fecha: c.fechaRegistro,
      tipo: "Corporativo" as const,
      nombre: nombreCorporativo(c),
      celular: c.celular,
      canal: CANALES.crm,
      ubicacion: ubicacionDe(c),
      registradoPor: nombreRegistro(c.registradoPor),
      negocio: nombreNegocio(c.negocioId),
    } })),
  ];
  const detalle: FilaDetalle[] = conOrden
    .sort((a, b) => (a.fila.fecha === b.fila.fecha ? b.orden.localeCompare(a.orden) : b.fila.fecha.localeCompare(a.fila.fecha)))
    .map((x) => x.fila);

  const baseInd = todosInd.filter((c) => c.fechaRegistro <= hasta).length;
  const baseCorp = todosCorp.filter((c) => c.fechaRegistro <= hasta).length;
  const variacion = variacionPorcentual(total, anterior);
  const negocioNombre = negocioId === "todas" ? "Consorcio Las Flores (los 3 negocios)" : nombreNegocio(negocioId);

  // Las respuestas, en una frase cada una (pantalla y PDF).
  const resumen: string[] = [];
  const plural = (n: number, s: string, p: string) => `${n.toLocaleString("es-PE")} ${n === 1 ? s : p}`;
  resumen.push(
    `${negocioNombre} captó ${plural(total, "cliente nuevo", "clientes nuevos")} ${rango.frase}: ` +
      `${plural(ind.length, "individual", "individuales")} y ${plural(corp.length, "corporativo", "corporativos")}.`
  );
  if (anterior > 0 || total > 0) {
    const comp = variacion === null
      ? `En ${rango.comparadoCon} no se captó ningún cliente nuevo, así que no hay porcentaje de comparación.`
      : variacion === 0
        ? `Es la misma cantidad que en ${rango.comparadoCon}: ${anterior.toLocaleString("es-PE")}.`
        : `En ${rango.comparadoCon} se captaron ${anterior.toLocaleString("es-PE")}: ${variacion > 0 ? "un aumento" : "una caída"} de ${Math.abs(variacion).toLocaleString("es-PE")} %.`;
    resumen.push(comp);
  }
  if (total > 0) {
    const principal = [...canales].sort((a, b) => b.cantidad - a.cantidad)[0];
    resumen.push(`El canal que más clientes trajo fue «${principal.nombre}»: ${plural(principal.cantidad, "cliente", "clientes")} (${principal.porcentaje.toLocaleString("es-PE")} %).`);
    const topDist = distritos.find((d) => d.nombre !== SIN_DISTRITO);
    if (topDist) resumen.push(`El distrito con más clientes nuevos es ${topDist.nombre}: ${plural(topDist.cantidad, "cliente", "clientes")} (${topDist.porcentaje.toLocaleString("es-PE")} %).`);
    resumen.push(`${plural(contactabilidad.aceptanWhatsapp, "cliente nuevo acepta", "clientes nuevos aceptan")} recibir saludos y promociones por WhatsApp (${porcentaje(contactabilidad.aceptanWhatsapp, total).toLocaleString("es-PE")} %).`);
  }

  return {
    negocioId, negocioNombre, rango,
    generadoEl: new Date().toISOString(),
    nuevos: { individuales: ind.length, corporativos: corp.length, total, anterior, variacion },
    baseAlCierre: { individuales: baseInd, corporativos: baseCorp, total: baseInd + baseCorp },
    canales, sorteos, serie, departamentos, distritos, asesores, registradosPorUsuario,
    contactabilidad, porNegocio, detalle, resumen,
  };
}
