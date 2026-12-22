// Capa de acceso a Supabase — convierte entre las filas snake_case de
// Postgres y los tipos camelCase de la app (src/lib/types.ts), y agrupa
// todas las consultas/escrituras en un solo lugar. Reemplaza los antiguos
// mock/*.ts (datos de mentira generados en TypeScript) — ver
// "base de datos/schema.sql" para el esquema real.
"use client";

import { supabase } from "./supabase";
import {
  Negocio, NegocioId, Usuario, UsuarioNuevo, UsuarioPatch, ClienteIndividual, ClienteCorporativo,
  Campana, Festividad, SeguimientoCumple, Mensaje, FiltroRegionCumple,
} from "./types";

// Normaliza un nombre de persona a "Cada Palabra Capitalizada" sin importar
// cómo lo haya tecleado quien registró al cliente (todo minúscula, todo
// mayúscula, mezclado) — así la tabla de Clientes, la Ficha 360°, los
// mensajes de WhatsApp, etc. se ven siempre uniformes, sin tener que tocar
// cada pantalla que muestra un nombre por separado. Se aplica acá (al leer
// de Supabase), no al guardar, para que también deje parejos los datos que
// ya existían con distinta capitalización antes de este cambio.
function capitalizar(texto: string): string {
  return texto
    .trim()
    .toLocaleLowerCase("es-PE")
    .split(/\s+/)
    .map((palabra) => (palabra ? palabra.charAt(0).toLocaleUpperCase("es-PE") + palabra.slice(1) : palabra))
    .join(" ");
}

// Mismo criterio que capitalizar(), pero para razón social — una empresa sí
// puede traer una sigla legal al final (S.A.C., E.I.R.L., etc.) que debe
// quedar en mayúscula fija, no "Capitalizada" como una palabra cualquiera
// (capitalizar() sola dejaría "S.A.C." como "S.a.c.").
const SIGLAS_LEGALES = ["S.A.C.", "S.A.A.", "E.I.R.L.", "S.R.L.", "S.C.R.L.", "S.A."];

function capitalizarRazonSocial(texto: string): string {
  let out = capitalizar(texto);
  for (const sigla of SIGLAS_LEGALES) {
    out = out.replace(new RegExp(sigla.replace(/\./g, "\\."), "gi"), sigla);
  }
  return out;
}

// ============================================================================
// Mappers — fila de Supabase (snake_case) → tipo de la app (camelCase)
// ============================================================================

function mapNegocio(r: Record<string, unknown>): Negocio {
  return {
    id: r.id as NegocioId,
    nombre: r.nombre as string,
    tipo: r.tipo as Negocio["tipo"],
    operando: r.operando as boolean,
    colorAcento: r.color_acento as string,
    descripcionEstado: r.descripcion_estado as string,
  };
}

// OJO: nunca mapea contraseña — esa columna ya no existe en "usuarios" (ver
// usuario_credenciales en base de datos/schema.sql). Crear/editar una
// cuenta ahora pasa por las rutas de servidor de más abajo, no por acá.
export function mapUsuario(r: Record<string, unknown>): Usuario {
  return {
    id: r.id as string,
    nombre: r.nombre as string,
    nombreReal: (r.nombre_real as string) ?? undefined,
    cargo: r.cargo as string,
    rolTipo: r.rol_tipo as Usuario["rolTipo"],
    rolLabel: r.rol_label as string,
    iniciales: r.iniciales as string,
    usuario: r.usuario as string,
    negocioId: r.negocio_id as NegocioId,
    creadoPor: (r.creado_por as string) ?? undefined,
  };
}

export function mapClienteIndividual(r: Record<string, unknown>): ClienteIndividual {
  return {
    id: r.id as string,
    negocioId: r.negocio_id as NegocioId,
    numero: r.numero as number,
    fechaRegistro: r.fecha_registro as string,
    creadoEn: (r.creado_en as string) ?? undefined,
    nombres: capitalizar(r.nombres as string),
    apellidos: capitalizar(r.apellidos as string),
    fechaNacimiento: (r.fecha_nacimiento as string | null) ?? "", // opcional (NULL en la base)
    celular: r.celular as string,
    departamento: r.departamento as string,
    provincia: r.provincia as string,
    distrito: r.distrito as string,
    origen: r.origen as ClienteIndividual["origen"],
    sorteoSlug: (r.sorteo_slug as string) ?? undefined,
    sorteoNombre: (r.sorteo_nombre as string) ?? undefined,
    registradoPor: (r.registrado_por as string) ?? undefined,
    tipoDocumento: (r.tipo_documento as ClienteIndividual["tipoDocumento"]) ?? undefined,
    numeroDocumento: (r.numero_documento as string) ?? undefined,
    email: (r.email as string) ?? undefined,
    genero: (r.genero as ClienteIndividual["genero"]) ?? undefined,
    aceptaComunicaciones: (r.acepta_comunicaciones as boolean) ?? undefined,
  };
}

export function mapClienteCorporativo(r: Record<string, unknown>): ClienteCorporativo {
  return {
    id: r.id as string,
    negocioId: r.negocio_id as NegocioId,
    numero: r.numero as number,
    fechaRegistro: r.fecha_registro as string,
    creadoEn: (r.creado_en as string) ?? undefined,
    // Opcionales (pueden venir NULL) — en la app, "sin dato" es texto vacío.
    razonSocial: capitalizarRazonSocial((r.razon_social as string | null) ?? ""),
    ruc: (r.ruc as string | null) ?? "",
    direccion: (r.direccion as string | null) ?? "",
    celular: r.celular as string,
    fechaAniversario: (r.fecha_aniversario as string) ?? "",
    // Puede ser una persona o una empresa: respeta S.A.C., E.I.R.L., etc.
    nombreRepresentante: capitalizarRazonSocial(r.nombre_representante as string),
    cargoRepresentante: r.cargo_representante as string,
    departamento: r.departamento as string,
    provincia: r.provincia as string,
    distrito: r.distrito as string,
    registradoPor: (r.registrado_por as string) ?? undefined,
    aceptaComunicaciones: (r.acepta_comunicaciones as boolean) ?? undefined,
  };
}

export function mapCampana(r: Record<string, unknown>): Campana {
  return {
    id: r.id as string,
    negocios: r.alcanza_todas ? "todas" : ((r.negocio_ids as NegocioId[]) ?? []),
    nombre: r.nombre as string,
    publico: r.publico as Campana["publico"],
    mensaje: r.mensaje as string,
    estado: r.estado as Campana["estado"],
    creadaEn: r.creada_en as string,
    aprobadaEn: (r.aprobada_en as string) ?? undefined,
    clientesObjetivo: (r.clientes_objetivo as string[]) ?? undefined,
    contactados: (r.contactados as string[]) ?? [],
    registradoPor: (r.registrado_por as string) ?? undefined,
    festividadId: (r.festividad_id as string) ?? undefined,
  };
}

export function mapFestividad(r: Record<string, unknown>): Festividad {
  return {
    id: r.id as string,
    nombre: r.nombre as string,
    mesDia: r.mes_dia as string,
    tipo: r.tipo as Festividad["tipo"],
    alcance: r.alcanza_todas ? "todas" : ((r.negocio_ids as NegocioId[]) ?? []),
    descripcion: (r.descripcion as string) ?? undefined,
  };
}

export function mapSeguimiento(r: Record<string, unknown>): SeguimientoCumple {
  return {
    id: r.id as string,
    negocioId: r.negocio_id as NegocioId,
    clienteId: r.cliente_id as string,
    clienteTipo: r.cliente_tipo as SeguimientoCumple["clienteTipo"],
    nombre: r.nombre as string,
    fechaCumple: r.fecha_cumple as string,
    celular: r.celular as string,
    saludoEnviado: r.saludo_enviado as boolean,
    saludoEnviadoEn: (r.saludo_enviado_en as string) ?? undefined,
    reservacion: r.reservacion as SeguimientoCumple["reservacion"],
    mensajePersonalizado: (r.mensaje_personalizado as string) ?? undefined,
    horaPersonalizada: (r.hora_personalizada as string) ?? undefined,
  };
}

export function mapMensaje(r: Record<string, unknown>): Mensaje {
  return {
    id: r.id as string,
    negocioId: r.negocio_id as NegocioId,
    clienteId: r.cliente_id as string,
    clienteTipo: r.cliente_tipo as Mensaje["clienteTipo"],
    de: r.de as Mensaje["de"],
    texto: r.texto as string,
    origen: r.origen as Mensaje["origen"],
    origenId: (r.origen_id as string) ?? undefined,
    hora: r.creado_en as string,
  };
}

export interface ConfigSaludoRow {
  negocioId: NegocioId;
  mensaje: string;
  hora: string;
}

export async function dbGuardarFiltroRegion(f: FiltroRegionCumple): Promise<void> {
  const { error } = await supabase.from("filtro_region_cumpleanos").upsert({
    negocio_id: f.negocioId, todas: f.todas, departamentos: f.departamentos,
    actualizado_en: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export function mapFiltroRegion(r: Record<string, unknown>): FiltroRegionCumple {
  return {
    negocioId: r.negocio_id as NegocioId,
    todas: r.todas as boolean,
    departamentos: (r.departamentos as string[]) ?? [],
  };
}

export interface AprobacionMesRow {
  negocioId: NegocioId;
  anio: number;
  mes: number;
  aprobado: boolean;
  // Momento real en que Gerencial aprobó — AutoEnvioCumpleanos lo usa para
  // saber si la aprobación llegó antes o después de la hora programada de
  // HOY (ver cumpleanos/page.tsx): si llega después, el saludo de hoy se
  // pierde igual que los días anteriores, no se manda "tarde" al aprobar.
  aprobadoEn?: string;
}

// ============================================================================
// Carga inicial — un solo viaje de ida y vuelta por tabla, todo en paralelo.
// ============================================================================
export interface DatosApp {
  negocios: Negocio[];
  usuarios: Usuario[];
  clientesIndividuales: ClienteIndividual[];
  clientesCorporativos: ClienteCorporativo[];
  campanas: Campana[];
  festividades: Festividad[];
  seguimientos: SeguimientoCumple[];
  configsSaludo: ConfigSaludoRow[];
  aprobaciones: AprobacionMesRow[];
  mensajes: Mensaje[];
  filtrosRegion: FiltroRegionCumple[];
}

// PostgREST (el API de Supabase) nunca devuelve más de 1000 filas por pedido,
// así se pida select("*") sin límite: es un tope del servidor. Las tablas
// grandes se piden en bloques de 1000, TODOS A LA VEZ (antes iban uno tras
// otro: ~7 s con 9 500 clientes). Para saber cuántos pedir de entrada se
// recuerda en este navegador cuántas filas había la última vez (solo el
// número); el primer bloque trae el total real y se completa si creció.
//
// El orden SIEMPRE termina en una columna que no se repite (id o la llave):
// sin eso, con muchas filas de la misma fecha (los clientes importados),
// Postgres podía devolver una fila en dos bloques y saltarse otra — la app
// mostraba clientes repetidos y le faltaban otros.
const TAMANO_PAGINA = 1000;
const BLOQUES_A_LA_VEZ = 12;

function filasLaUltimaVez(tabla: string): number {
  if (typeof window === "undefined") return 0;
  return Number(window.localStorage.getItem(`crm-filas-${tabla}`)) || 0;
}
function recordarFilas(tabla: string, total: number) {
  if (typeof window !== "undefined" && total > TAMANO_PAGINA) window.localStorage.setItem(`crm-filas-${tabla}`, String(total));
}

type Orden = { columna: string; ascendente?: boolean }[];

async function traerBloque(tabla: string, orden: Orden, desde: number, conTotal = false) {
  let consulta = supabase.from(tabla).select("*", conTotal ? { count: "exact" } : undefined);
  for (const o of orden) consulta = consulta.order(o.columna, { ascending: o.ascendente ?? true });
  const { data, error, count } = await consulta.range(desde, desde + TAMANO_PAGINA - 1);
  if (error) throw new Error(`Supabase (${tabla}): ${error.message}`);
  return { filas: (data ?? []) as Record<string, unknown>[], total: count ?? 0 };
}

// `alAvanzar` recibe qué parte de los bloques ya llegó (0 a 1), para la barra
// de carga. Sin saber aún cuántos son (primera vez), no informa nada.
async function traerTodasLasFilas(
  tabla: string,
  orden: Orden,
  alAvanzar?: (parte: number) => void
): Promise<Record<string, unknown>[]> {
  const recordadas = filasLaUltimaVez(tabla);
  const previstos = Math.min(BLOQUES_A_LA_VEZ, Math.max(1, Math.ceil(recordadas / TAMANO_PAGINA)));
  let esperados = recordadas ? previstos : 0;
  let llegados = 0;
  const pedir = async (desde: number, conTotal = false) => {
    const bloque = await traerBloque(tabla, orden, desde, conTotal);
    llegados += 1;
    if (conTotal) esperados = Math.max(previstos, Math.ceil(bloque.total / TAMANO_PAGINA), 1);
    if (esperados) alAvanzar?.(Math.min(1, llegados / esperados));
    return bloque;
  };
  const primeros = await Promise.all(
    Array.from({ length: previstos }, (_, i) => pedir(i * TAMANO_PAGINA, i === 0))
  );
  const total = primeros[0].total;
  recordarFilas(tabla, total);
  const bloques = primeros.map((b) => b.filas);
  if (bloques[0].length < TAMANO_PAGINA) return bloques[0];

  const inicios: number[] = [];
  for (let d = bloques.length * TAMANO_PAGINA; d < total; d += TAMANO_PAGINA) inicios.push(d);
  for (let i = 0; i < inicios.length; i += BLOQUES_A_LA_VEZ) {
    const tanda = await Promise.all(inicios.slice(i, i + BLOQUES_A_LA_VEZ).map((d) => pedir(d)));
    bloques.push(...tanda.map((t) => t.filas));
  }
  // Si mientras se cargaba entraron filas nuevas, puede quedar un bloque más.
  while (bloques[bloques.length - 1].length === TAMANO_PAGINA) {
    bloques.push((await traerBloque(tabla, orden, bloques.length * TAMANO_PAGINA)).filas);
  }

  const filas = bloques.flat();
  // Un alta durante la carga corre las posiciones y puede repetir una fila en
  // el borde de dos bloques: se deja una sola.
  if (filas.length === 0 || filas[0].id === undefined) return filas;
  const vistas = new Set<unknown>();
  return filas.filter((f) => (vistas.has(f.id) ? false : (vistas.add(f.id), true)));
}

const POR_ID: Orden = [{ columna: "id" }];
const RECIENTES_PRIMERO: Orden = [{ columna: "creado_en", ascendente: false }, { columna: "id" }];

// Lo único que necesita la pantalla de ingreso (y para reconocer la sesión):
// los datos de clientes NO se descargan hasta que alguien inicia sesión.
export async function cargarUsuarios(): Promise<Usuario[]> {
  return (await traerTodasLasFilas("usuarios", RECIENTES_PRIMERO)).map(mapUsuario);
}

// `alAvanzar` (0 a 1) alimenta la barra de carga: los clientes son casi todo
// el peso (85 %), el resto de tablas son livianas y se reparten el 15 %.
export async function cargarTodo(alAvanzar?: (avance: number) => void): Promise<DatosApp> {
  let ligeras = 0;
  let clientes = 0;
  const informar = () => alAvanzar?.(0.15 * (ligeras / 10) + 0.85 * clientes);
  const ligera = async (tabla: string, orden: Orden) => {
    const filas = await traerTodasLasFilas(tabla, orden);
    ligeras += 1;
    informar();
    return filas;
  };
  const [
    negocios, usuarios, individuales, corporativos, campanas,
    festividades, seguimientos, configsSaludo, aprobaciones, mensajes, filtrosRegion,
  ] = await Promise.all([
    ligera("negocios", POR_ID),
    // El más reciente primero — el resto de la app (Clientes, Panel
    // Gerencial, ranking de asesores, etc.) confía en el orden que ya trae
    // este arreglo, no vuelve a ordenar por su cuenta. Sin esto, un cliente
    // recién registrado aparecía al final de la lista en vez de arriba,
    // porque Postgres no garantiza ningún orden si no se pide uno explícito.
    ligera("usuarios", RECIENTES_PRIMERO),
    traerTodasLasFilas("clientes_individuales", RECIENTES_PRIMERO, (parte) => { clientes = parte; informar(); }),
    ligera("clientes_corporativos", RECIENTES_PRIMERO),
    ligera("campanas", RECIENTES_PRIMERO),
    ligera("festividades", POR_ID),
    ligera("seguimiento_cumpleanos", RECIENTES_PRIMERO),
    ligera("config_saludo_cumpleanos", [{ columna: "negocio_id" }]),
    ligera("aprobacion_cumpleanos_mes", [{ columna: "negocio_id" }, { columna: "anio" }, { columna: "mes" }]),
    // Orden ascendente (más viejo primero) — así una conversación se lee de
    // corrido de arriba hacia abajo, igual que en WhatsApp/Telegram.
    ligera("mensajes", [{ columna: "creado_en" }, { columna: "id" }]),
    ligera("filtro_region_cumpleanos", [{ columna: "negocio_id" }]),
  ]);

  return {
    negocios: negocios.map(mapNegocio),
    usuarios: usuarios.map(mapUsuario),
    clientesIndividuales: individuales.map(mapClienteIndividual),
    clientesCorporativos: corporativos.map(mapClienteCorporativo),
    campanas: campanas.map(mapCampana),
    festividades: festividades.map(mapFestividad),
    seguimientos: seguimientos.map(mapSeguimiento),
    configsSaludo: configsSaludo.map((r) => ({
      negocioId: r.negocio_id as NegocioId, mensaje: r.mensaje as string, hora: r.hora as string,
    })),
    aprobaciones: aprobaciones.map((r) => ({
      negocioId: r.negocio_id as NegocioId, anio: r.anio as number, mes: r.mes as number, aprobado: r.aprobado as boolean,
      aprobadoEn: (r.aprobado_en as string) ?? undefined,
    })),
    mensajes: mensajes.map(mapMensaje),
    filtrosRegion: filtrosRegion.map(mapFiltroRegion),
  };
}

// ============================================================================
// Usuarios — a diferencia de todo lo demás en este archivo, estas 3 NO le
// hablan a Supabase directo: la llave pública ya no tiene permiso de
// escritura sobre "usuarios" (ver schema.sql) y jamás tuvo ni tendrá acceso
// a usuario_credenciales. Pasan por rutas de servidor (src/app/api/usuarios),
// que sí pueden — con la llave de servicio — y que además verifican que
// quien lo pide sea Gerencial antes de hacer nada.
// ============================================================================
async function parsearORespuestaDeError(res: Response): Promise<never> {
  const cuerpo = await res.json().catch(() => null);
  throw new Error((cuerpo && typeof cuerpo === "object" && "error" in cuerpo ? String(cuerpo.error) : null) ?? "No se pudo completar la operación.");
}

export async function dbCrearUsuario(u: UsuarioNuevo): Promise<Usuario> {
  const res = await fetch("/api/usuarios", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(u),
  });
  if (!res.ok) return parsearORespuestaDeError(res);
  return res.json();
}

export async function dbActualizarUsuario(id: string, patch: UsuarioPatch): Promise<void> {
  const res = await fetch(`/api/usuarios/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) return parsearORespuestaDeError(res);
}

export async function dbEliminarUsuario(id: string): Promise<void> {
  const res = await fetch(`/api/usuarios/${id}`, { method: "DELETE" });
  if (!res.ok) return parsearORespuestaDeError(res);
}

// ============================================================================
// Clientes individuales / corporativos
// ============================================================================
export async function dbCrearClienteIndividual(c: ClienteIndividual): Promise<ClienteIndividual> {
  const { data, error } = await supabase.from("clientes_individuales").insert({
    negocio_id: c.negocioId, numero: c.numero, fecha_registro: c.fechaRegistro, nombres: c.nombres,
    apellidos: c.apellidos, fecha_nacimiento: c.fechaNacimiento || null, celular: c.celular,
    departamento: c.departamento, provincia: c.provincia, distrito: c.distrito, origen: c.origen,
    registrado_por: c.registradoPor ?? null, tipo_documento: c.tipoDocumento ?? null,
    numero_documento: c.numeroDocumento ?? null, email: c.email ?? null, genero: c.genero ?? null,
    acepta_comunicaciones: c.aceptaComunicaciones ?? true,
  }).select().single();
  if (error) throw new Error(error.message);
  return mapClienteIndividual(data);
}

export async function dbCrearClienteCorporativo(c: ClienteCorporativo): Promise<ClienteCorporativo> {
  const { data, error } = await supabase.from("clientes_corporativos").insert({
    // Vacío → NULL: así varios corporativos sin RUC todavía no chocan con el
    // RUC único (ver corporativos_datos_opcionales.sql).
    negocio_id: c.negocioId, numero: c.numero, fecha_registro: c.fechaRegistro, razon_social: c.razonSocial || null,
    ruc: c.ruc || null, direccion: c.direccion || null, celular: c.celular, fecha_aniversario: c.fechaAniversario || null,
    nombre_representante: c.nombreRepresentante, cargo_representante: c.cargoRepresentante,
    departamento: c.departamento, provincia: c.provincia, distrito: c.distrito,
    registrado_por: c.registradoPor ?? null, acepta_comunicaciones: c.aceptaComunicaciones ?? true,
  }).select().single();
  if (error) throw new Error(error.message);
  return mapClienteCorporativo(data);
}

export async function dbActualizarClienteIndividual(id: string, patch: Partial<ClienteIndividual>): Promise<void> {
  const row: Record<string, unknown> = {};
  if (patch.nombres !== undefined) row.nombres = patch.nombres;
  if (patch.apellidos !== undefined) row.apellidos = patch.apellidos;
  if (patch.fechaNacimiento !== undefined) row.fecha_nacimiento = patch.fechaNacimiento || null;
  if (patch.celular !== undefined) row.celular = patch.celular;
  if (patch.departamento !== undefined) row.departamento = patch.departamento;
  if (patch.provincia !== undefined) row.provincia = patch.provincia;
  if (patch.distrito !== undefined) row.distrito = patch.distrito;
  if (patch.tipoDocumento !== undefined) row.tipo_documento = patch.tipoDocumento;
  if (patch.numeroDocumento !== undefined) row.numero_documento = patch.numeroDocumento;
  if (patch.email !== undefined) row.email = patch.email;
  if (patch.genero !== undefined) row.genero = patch.genero;
  if (patch.aceptaComunicaciones !== undefined) row.acepta_comunicaciones = patch.aceptaComunicaciones;
  const { error } = await supabase.from("clientes_individuales").update(row).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbEliminarClienteIndividual(id: string): Promise<void> {
  const { error } = await supabase.from("clientes_individuales").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbActualizarClienteCorporativo(id: string, patch: Partial<ClienteCorporativo>): Promise<void> {
  const row: Record<string, unknown> = {};
  if (patch.razonSocial !== undefined) row.razon_social = patch.razonSocial || null;
  if (patch.ruc !== undefined) row.ruc = patch.ruc || null;
  if (patch.direccion !== undefined) row.direccion = patch.direccion || null;
  if (patch.celular !== undefined) row.celular = patch.celular;
  if (patch.fechaAniversario !== undefined) row.fecha_aniversario = patch.fechaAniversario || null;
  if (patch.nombreRepresentante !== undefined) row.nombre_representante = patch.nombreRepresentante;
  if (patch.cargoRepresentante !== undefined) row.cargo_representante = patch.cargoRepresentante;
  if (patch.departamento !== undefined) row.departamento = patch.departamento;
  if (patch.provincia !== undefined) row.provincia = patch.provincia;
  if (patch.distrito !== undefined) row.distrito = patch.distrito;
  if (patch.aceptaComunicaciones !== undefined) row.acepta_comunicaciones = patch.aceptaComunicaciones;
  const { error } = await supabase.from("clientes_corporativos").update(row).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbEliminarClienteCorporativo(id: string): Promise<void> {
  const { error } = await supabase.from("clientes_corporativos").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================================
// Campañas
// ============================================================================
export async function dbCrearCampana(c: Campana): Promise<Campana> {
  const { data, error } = await supabase.from("campanas").insert({
    alcanza_todas: c.negocios === "todas", negocio_ids: c.negocios === "todas" ? null : c.negocios,
    nombre: c.nombre, publico: c.publico, mensaje: c.mensaje, estado: c.estado, creada_en: c.creadaEn,
    aprobada_en: c.aprobadaEn ?? null, clientes_objetivo: c.clientesObjetivo ?? null,
    contactados: c.contactados, registrado_por: c.registradoPor ?? null, festividad_id: c.festividadId ?? null,
  }).select().single();
  if (error) throw new Error(error.message);
  return mapCampana(data);
}

export async function dbActualizarCampana(id: string, patch: Partial<Campana>): Promise<void> {
  const row: Record<string, unknown> = {};
  if (patch.negocios !== undefined) {
    row.alcanza_todas = patch.negocios === "todas";
    row.negocio_ids = patch.negocios === "todas" ? null : patch.negocios;
  }
  if (patch.nombre !== undefined) row.nombre = patch.nombre;
  if (patch.publico !== undefined) row.publico = patch.publico;
  if (patch.mensaje !== undefined) row.mensaje = patch.mensaje;
  if (patch.estado !== undefined) row.estado = patch.estado;
  if (patch.aprobadaEn !== undefined) row.aprobada_en = patch.aprobadaEn;
  if (patch.clientesObjetivo !== undefined) row.clientes_objetivo = patch.clientesObjetivo;
  if (patch.contactados !== undefined) row.contactados = patch.contactados;
  const { error } = await supabase.from("campanas").update(row).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbEliminarCampana(id: string): Promise<void> {
  const { error } = await supabase.from("campanas").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================================
// Días festivos
// ============================================================================
export async function dbCrearFestividad(f: Festividad): Promise<Festividad> {
  const { data, error } = await supabase.from("festividades").insert({
    nombre: f.nombre, mes_dia: f.mesDia, tipo: f.tipo, alcanza_todas: f.alcance === "todas",
    negocio_ids: f.alcance === "todas" ? null : f.alcance, descripcion: f.descripcion ?? null,
  }).select().single();
  if (error) throw new Error(error.message);
  return mapFestividad(data);
}

export async function dbActualizarFestividad(id: string, patch: Partial<Festividad>): Promise<void> {
  const row: Record<string, unknown> = {};
  if (patch.nombre !== undefined) row.nombre = patch.nombre;
  if (patch.mesDia !== undefined) row.mes_dia = patch.mesDia;
  if (patch.tipo !== undefined) row.tipo = patch.tipo;
  if (patch.alcance !== undefined) {
    row.alcanza_todas = patch.alcance === "todas";
    row.negocio_ids = patch.alcance === "todas" ? null : patch.alcance;
  }
  if (patch.descripcion !== undefined) row.descripcion = patch.descripcion;
  const { error } = await supabase.from("festividades").update(row).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbEliminarFestividad(id: string): Promise<void> {
  const { error } = await supabase.from("festividades").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================================
// Seguimiento de cumpleaños
// ============================================================================
export async function dbCrearSeguimiento(s: SeguimientoCumple): Promise<SeguimientoCumple> {
  const { data, error } = await supabase.from("seguimiento_cumpleanos").insert({
    negocio_id: s.negocioId, cliente_id: s.clienteId, cliente_tipo: s.clienteTipo, nombre: s.nombre,
    fecha_cumple: s.fechaCumple, celular: s.celular, saludo_enviado: s.saludoEnviado,
    // Si se crea ya con el saludo marcado como enviado (caso normal: viene
    // de guardarSeguimiento() cuando AutoEnvioCumpleanos manda el saludo a un
    // cliente que todavía no tenía fila propia), se sella la hora real acá
    // mismo — así el chat siempre tiene una hora verdadera, nunca inventada.
    saludo_enviado_en: s.saludoEnviado ? (s.saludoEnviadoEn ?? new Date().toISOString()) : null,
    reservacion: s.reservacion, mensaje_personalizado: s.mensajePersonalizado ?? null,
    hora_personalizada: s.horaPersonalizada ?? null,
  }).select().single();
  if (error) throw new Error(error.message);
  return mapSeguimiento(data);
}

export async function dbActualizarSeguimiento(id: string, patch: Partial<SeguimientoCumple>): Promise<void> {
  const row: Record<string, unknown> = {};
  if (patch.saludoEnviado !== undefined) {
    row.saludo_enviado = patch.saludoEnviado;
    // Misma idea que arriba: en cuanto se marca enviado, se sella la hora
    // real de verdad — no se toca si ya se había sellado antes (evita que
    // una actualización posterior sin relación pise la hora original).
    if (patch.saludoEnviado) row.saludo_enviado_en = patch.saludoEnviadoEn ?? new Date().toISOString();
  }
  if (patch.reservacion !== undefined) row.reservacion = patch.reservacion;
  if (patch.mensajePersonalizado !== undefined) row.mensaje_personalizado = patch.mensajePersonalizado;
  if (patch.horaPersonalizada !== undefined) row.hora_personalizada = patch.horaPersonalizada;
  const { error } = await supabase.from("seguimiento_cumpleanos").update(row).eq("id", id);
  if (error) throw new Error(error.message);
}

// ============================================================================
// Mensajería
// ============================================================================
// El índice único de la tabla (cliente_id, origen, origen_id) evita que el
// mismo saludo de cumpleaños o mensaje de campaña se duplique si dos
// sesiones lo disparan casi al mismo tiempo — Postgres devuelve un error de
// "unique_violation" (23505) en ese caso, que acá se trata como éxito
// silencioso (ya existe, no hay nada más que hacer), no como una falla real.
export async function dbCrearMensaje(m: {
  negocioId: NegocioId;
  clienteId: string;
  clienteTipo: Mensaje["clienteTipo"];
  de: Mensaje["de"];
  texto: string;
  origen: Mensaje["origen"];
  origenId?: string;
  hora?: string;
}): Promise<Mensaje | null> {
  const { data, error } = await supabase.from("mensajes").insert({
    negocio_id: m.negocioId, cliente_id: m.clienteId, cliente_tipo: m.clienteTipo,
    de: m.de, texto: m.texto, origen: m.origen, origen_id: m.origenId ?? null,
    creado_en: m.hora ?? new Date().toISOString(),
  }).select().single();
  if (error) {
    if (error.code === "23505") return null;
    throw new Error(error.message);
  }
  return mapMensaje(data);
}

// ============================================================================
// Configuración del saludo automático + aprobación mensual
// ============================================================================
export async function dbGuardarConfigSaludo(negocioId: NegocioId, mensaje: string, hora: string): Promise<void> {
  const { error } = await supabase.from("config_saludo_cumpleanos")
    .upsert({ negocio_id: negocioId, mensaje, hora });
  if (error) throw new Error(error.message);
}

// `aprobadoEn` lo calcula quien llama (data-context), una sola vez, para
// que el mismo instante quede tanto en la fila de Supabase como en el
// estado local optimista — sin eso, dos relojes (el de acá y el de la
// actualización local) podrían diferir por unos milisegundos.
export async function dbAprobarMes(negocioId: NegocioId, anio: number, mes: number, aprobadoEn: string): Promise<void> {
  const { error } = await supabase.from("aprobacion_cumpleanos_mes")
    .upsert({ negocio_id: negocioId, anio, mes, aprobado: true, aprobado_en: aprobadoEn });
  if (error) throw new Error(error.message);
}

// ============================================================================
// Tiempo real (Supabase Realtime) — el "cerebro" central: cuando alguien crea,
// edita o borra algo en una pestaña/sesión, esto avisa a TODAS las demás
// pestañas/sesiones abiertas al toque, sin que nadie tenga que recargar la
// página. Sin esto, cada sesión solo ve la foto del momento en que abrió el
// CRM (ver cargarTodo arriba) — exactamente el bug que reportó Mijael: un
// cliente nuevo de Ventas Uno no aparecía en la sesión de Gerente General
// hasta recargar.
//
// Requiere que las tablas estén agregadas a la publicación `supabase_realtime`
// en Postgres (ver "base de datos/schema.sql" y "habilitar_realtime.sql") —
// sin eso, Supabase no manda ningún evento aunque el código de acá esté bien.
export const TABLAS_TIEMPO_REAL = [
  "usuarios",
  "clientes_individuales",
  "clientes_corporativos",
  "campanas",
  "festividades",
  "seguimiento_cumpleanos",
  "config_saludo_cumpleanos",
  "aprobacion_cumpleanos_mes",
  "mensajes",
  "filtro_region_cumpleanos",
] as const;

export type TablaTiempoReal = (typeof TABLAS_TIEMPO_REAL)[number];
export type TipoCambio = "INSERT" | "UPDATE" | "DELETE";

export interface CambioRealtime {
  tabla: TablaTiempoReal;
  tipo: TipoCambio;
  nueva: Record<string, unknown> | null; // fila nueva (INSERT/UPDATE)
  vieja: Record<string, unknown> | null; // fila vieja (UPDATE/DELETE) — solo trae las columnas de la llave primaria
}

// Un solo canal para las 10 tablas — devuelve la función para cerrarlo
// (llamarla al desmontar el DataProvider).
export function suscribirCambios(onCambio: (c: CambioRealtime) => void): () => void {
  let canal = supabase.channel("crm-cambios");
  for (const tabla of TABLAS_TIEMPO_REAL) {
    canal = canal.on(
      "postgres_changes",
      { event: "*", schema: "public", table: tabla },
      (payload) => {
        onCambio({
          tabla,
          tipo: payload.eventType as TipoCambio,
          nueva: (payload.new as Record<string, unknown>) ?? null,
          vieja: (payload.old as Record<string, unknown>) ?? null,
        });
      }
    );
  }
  canal.subscribe();
  return () => { supabase.removeChannel(canal); };
}
