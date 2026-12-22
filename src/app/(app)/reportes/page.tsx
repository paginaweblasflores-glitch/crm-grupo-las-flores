"use client";

import { useMemo, useState } from "react";
import { BarChart3, FileDown, Loader2, Lock, UserPlus, Users, Building2, Database, UserCheck } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { useData } from "@/lib/data-context";
import { accesoA } from "@/lib/permissions";
import { Topbar } from "@/components/layout/Topbar";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import { Table, Thead, Th, Tr, Td } from "@/components/ui/Table";
import { Paginador } from "@/components/ui/Paginador";
import { BarChartSerie } from "@/components/charts/BarChartSerie";
import {
  construirReporte, rangoReporte, periodoPorDefecto, fechaCorta, MESES, porcentaje, textoPorcentaje,
  type PeriodoElegido, type ModoPeriodo, type Fila,
} from "@/lib/reportes";
import { BASE_DATE } from "@/lib/mock/seed";
import { COLOR_CANAL, COLOR_TIPO } from "@/lib/colores";

// Módulo Reportes — Gerencia (cualquier negocio o los 3 juntos, con
// comparativo por negocio y por asesor) y Ventas (solo su negocio, con lo
// que registró cada quien). Cada bloque responde una pregunta; los números
// salen de lib/reportes.ts, el mismo cálculo que usa el PDF.

const COLORES_CANAL: Record<string, string> = COLOR_CANAL;
const num = (n: number) => n.toLocaleString("es-PE");
const pct = (n: number) => `${n.toLocaleString("es-PE", { maximumFractionDigits: 1 })} %`;

export default function ReportesPage() {
  const { usuario, negocio } = useApp();
  const { clientesIndividuales, clientesCorporativos, usuarios, listo } = useData();
  const [periodo, setPeriodo] = useState<PeriodoElegido>(periodoPorDefecto);
  const [incluirDetalle, setIncluirDetalle] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [errorPDF, setErrorPDF] = useState<string | null>(null);

  const esGerencia = usuario?.rolTipo === "gerencial";
  const rango = useMemo(() => rangoReporte(periodo), [periodo]);
  const reporte = useMemo(
    () =>
      construirReporte({
        clientesIndividuales, clientesCorporativos, usuarios, negocioId: negocio.id, rango,
        usuarioActualId: usuario && !esGerencia ? usuario.id : undefined,
      }),
    [clientesIndividuales, clientesCorporativos, usuarios, negocio.id, rango, usuario, esGerencia]
  );

  // Años con datos: desde el primer registro hasta el año actual.
  const anios = useMemo(() => {
    const primero = [...clientesIndividuales, ...clientesCorporativos].reduce(
      (min, c) => (c.fechaRegistro && c.fechaRegistro < min ? c.fechaRegistro : min),
      `${BASE_DATE.getFullYear()}-12-31`
    );
    const desde = Number(primero.slice(0, 4));
    const lista: number[] = [];
    for (let a = BASE_DATE.getFullYear(); a >= desde; a--) lista.push(a);
    return lista;
  }, [clientesIndividuales, clientesCorporativos]);

  if (!usuario || !listo) return null;

  if (accesoA(usuario.rolTipo, "reportes") === "no") {
    return (
      <>
        <Topbar titulo="Reportes" descripcion="Clientes nuevos y su procedencia" />
        <main className="flex-1 p-8">
          <Card>
            <EmptyState icon={<Lock size={22} />} title="Este módulo no está disponible para tu rol" description="Los reportes son de Gerencia y Ventas." />
          </Card>
        </main>
      </>
    );
  }

  async function descargar() {
    if (generando || rango.error) return;
    setGenerando(true);
    setErrorPDF(null);
    try {
      const { descargarReportePDF } = await import("@/lib/reporte-pdf");
      await descargarReportePDF(reporte, {
        generadoPor: usuario!.nombreReal ?? usuario!.nombre,
        incluirAsesores: esGerencia,
        incluirDetalle,
      });
    } catch (e) {
      setErrorPDF(`No se pudo generar el PDF: ${(e as Error).message}`);
    } finally {
      setGenerando(false);
    }
  }

  const r = reporte;
  const variacionTexto = r.nuevos.variacion === null
    ? "Sin clientes en el periodo anterior para comparar"
    : r.nuevos.variacion === 0
      ? "Igual que el periodo anterior"
      : `${pct(Math.abs(r.nuevos.variacion))} vs. periodo anterior (${num(r.nuevos.anterior)})`;

  return (
    <>
      <Topbar
        titulo="Reportes"
        descripcion={`${r.negocioNombre} · clientes nuevos y de dónde vienen`}
        accion={
          <button
            onClick={() => void descargar()}
            disabled={generando || Boolean(rango.error)}
            className="flex items-center gap-1.5 bg-[var(--color-terracota)] text-white text-xs font-semibold rounded-lg px-4 py-2.5 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generando ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}
            {generando ? "Generando PDF…" : "Descargar PDF"}
          </button>
        }
      />
      <main className="flex-1 p-8 animate-fade-in space-y-6">
        <SelectorPeriodo periodo={periodo} setPeriodo={setPeriodo} anios={anios} />
        <div className="flex items-center justify-between flex-wrap gap-3 -mt-2">
          <p className="text-sm text-[var(--color-gris-medio)]">
            {rango.error ? (
              <span className="text-[var(--color-rojo)] font-medium">{rango.error}</span>
            ) : (
              <>Periodo: <span className="font-semibold text-[var(--color-gris)]">{rango.detalle}</span> · comparado con {rango.comparadoCon}</>
            )}
          </p>
          <label className="flex items-center gap-2 text-xs text-[var(--color-gris-medio)] cursor-pointer">
            <input type="checkbox" checked={incluirDetalle} onChange={(e) => setIncluirDetalle(e.target.checked)} className="rounded" />
            Incluir la lista de clientes en el PDF
          </label>
        </div>
        {errorPDF && <p className="text-xs font-medium text-[var(--color-rojo)]">{errorPDF}</p>}

        {/* --- Resumen ------------------------------------------------------ */}
        <Card>
          <CardHeader title="Resumen" subtitle="Las respuestas principales del periodo, en pocas líneas" />
          <ul className="space-y-2">
            {r.resumen.map((frase) => (
              <li key={frase} className="flex gap-2.5 text-sm text-[var(--color-gris)] leading-relaxed">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--color-terracota)] shrink-0" />
                {frase}
              </li>
            ))}
          </ul>
        </Card>

        <section aria-label="¿Cuántos clientes nuevos captamos?">
          <h2 className="text-sm font-semibold text-[var(--color-gris)] mb-3">¿Cuántos clientes nuevos captamos?</h2>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <StatTile destacado
              label="Clientes nuevos"
              value={num(r.nuevos.total)}
              icon={<UserPlus size={18} />}
              tono="terracota"
              trend={variacionTexto}
              trendUp={r.nuevos.variacion === null || r.nuevos.variacion === 0 ? undefined : r.nuevos.variacion > 0}
            />
            <StatTile label="Individuales nuevos" value={num(r.nuevos.individuales)} icon={<Users size={18} />} tono="naranja" />
            <StatTile label="Corporativos nuevos" value={num(r.nuevos.corporativos)} icon={<Building2 size={18} />} tono="naranja" />
            <StatTile
              label={`Base total al ${fechaCorta(r.rango.hasta)}`}
              value={num(r.baseAlCierre.total)}
              icon={<Database size={18} />}
              tono="azul"
              trend={`${num(r.baseAlCierre.individuales)} individuales · ${num(r.baseAlCierre.corporativos)} corporativos`}
            />
          </div>
          {r.registradosPorUsuario && (
            <div className="mt-4 rounded-2xl border border-borde bg-white p-4 flex items-center gap-3 shadow-sm">
              <div className="rounded-xl p-2.5 bg-[var(--color-verde-claro)] text-[var(--color-verde)]"><UserCheck size={18} /></div>
              <p className="text-sm text-[var(--color-gris)]">
                Registrados por ti en este periodo: <span className="font-bold">{num(r.registradosPorUsuario.total)}</span>
                <span className="text-[var(--color-gris-medio)]">
                  {" "}de {num(r.nuevos.total)} ({pct(porcentaje(r.registradosPorUsuario.total, r.nuevos.total))}) · {num(r.registradosPorUsuario.individuales)} individuales y {num(r.registradosPorUsuario.corporativos)} corporativos
                </span>
              </p>
            </div>
          )}
        </section>

        {r.porNegocio.length > 0 && (
          <Card padding="p-0 pt-5">
            <div className="px-5"><CardHeader title="¿Cuántos captó cada negocio?" subtitle={`Comparado con ${rango.comparadoCon}`} /></div>
            <Table>
              <Thead>
                <Th>Negocio</Th><Th>Individuales</Th><Th>Corporativos</Th><Th>Total</Th><Th>Periodo anterior</Th><Th>Variación</Th>
              </Thead>
              <tbody>
                {r.porNegocio.map((n) => (
                  <Tr key={n.negocio}>
                    <Td className="font-medium">{n.negocio}</Td>
                    <Td className="tabular-nums">{num(n.individuales)}</Td>
                    <Td className="tabular-nums">{num(n.corporativos)}</Td>
                    <Td className="tabular-nums font-semibold">{num(n.total)}</Td>
                    <Td className="tabular-nums">{num(n.anterior)}</Td>
                    <Td className="tabular-nums">{n.variacion === null ? "—" : `${n.variacion > 0 ? "+" : ""}${pct(n.variacion)}`}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </Card>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="¿De dónde vienen los clientes nuevos?" subtitle="Por qué canal llegó cada cliente — los corporativos siempre se registran en el CRM" />
            <Barras filas={r.canales} total={r.nuevos.total} colorDe={(f) => COLORES_CANAL[(f as Fila & { canal: string }).canal]} />
            {r.sorteos.length > 0 && (
              <div className="mt-5 pt-4 border-t border-borde">
                <p className="text-xs font-semibold text-[var(--color-gris)] mb-2">Detalle por sorteo</p>
                <Barras filas={r.sorteos} total={r.canales.find((c) => c.canal === "sorteo")?.cantidad ?? 0} colorDe={() => COLORES_CANAL.sorteo} etiquetaTotal="de los clientes de sorteos" />
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="¿Dónde viven?" subtitle="Región (departamento) de cada cliente nuevo, según lo registrado" />
            <Barras filas={r.departamentos} total={r.nuevos.total} />
          </Card>
        </div>

        <Card>
          <CardHeader
            title="¿Cuándo se registraron?"
            subtitle={`${r.rango.agrupar === "dia" ? "Clientes nuevos por día" : "Clientes nuevos por mes"} · ${rango.detalle}`}
          />
          {r.nuevos.total === 0 ? (
            <p className="text-sm text-[var(--color-gris-medio)] py-8 text-center">No hubo clientes nuevos en este periodo.</p>
          ) : (
            <BarChartSerie
              data={r.serie.map((p) => ({ etiqueta: p.etiqueta, individuales: p.individuales, corporativos: p.corporativos }))}
              xKey="etiqueta"
              series={[
                { key: "individuales", nombre: "Individuales", color: COLOR_TIPO.individuales },
                { key: "corporativos", nombre: "Corporativos", color: COLOR_TIPO.corporativos },
              ]}
              todasLasEtiquetas={r.serie.length <= 31}
            />
          )}
        </Card>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Card padding="p-0 pt-5">
            <div className="px-5"><CardHeader title="¿En qué distritos?" subtitle="Distrito de cada cliente nuevo" /></div>
            <TablaFilas columna="Distrito" filas={r.distritos} total={r.nuevos.total} />
          </Card>

          <Card padding="p-0 pt-5">
            <div className="px-5"><CardHeader title="¿Se les puede contactar?" subtitle="Datos útiles para saludos y campañas" /></div>
            <Table compacta>
              <Thead><Th>Dato</Th><Th>Clientes</Th><Th>%</Th></Thead>
              <tbody>
                <FilaDato texto="Aceptan saludos y promociones por WhatsApp" parte={r.contactabilidad.aceptanWhatsapp} de={r.contactabilidad.totalNuevos} />
                <FilaDato texto="Individuales con fecha de nacimiento (reciben saludo)" parte={r.contactabilidad.conFechaNacimiento} de={r.contactabilidad.individuales} />
                <FilaDato texto="Individuales con correo electrónico" parte={r.contactabilidad.conCorreo} de={r.contactabilidad.individuales} />
              </tbody>
            </Table>
          </Card>
        </div>

        {esGerencia && (
          <Card padding="p-0 pt-5">
            <div className="px-5"><CardHeader title="¿Quién los registró?" subtitle="Clientes nuevos por asesor — los de la página web y sorteos llegan solos al CRM" /></div>
            <Table>
              <Thead><Th>Registrado por</Th><Th>Negocio</Th><Th>Individuales</Th><Th>Corporativos</Th><Th>Total</Th><Th>%</Th></Thead>
              <tbody>
                {r.asesores.length === 0 ? (
                  <Tr><Td className="text-[var(--color-gris-medio)]">Sin clientes nuevos en este periodo.</Td><Td>{""}</Td><Td>{""}</Td><Td>{""}</Td><Td>{""}</Td><Td>{""}</Td></Tr>
                ) : r.asesores.map((a) => (
                  <Tr key={`${a.nombre}-${a.negocio}`}>
                    <Td className="font-medium">{a.nombre}</Td>
                    <Td>{a.negocio}</Td>
                    <Td className="tabular-nums">{num(a.individuales)}</Td>
                    <Td className="tabular-nums">{num(a.corporativos)}</Td>
                    <Td className="tabular-nums font-semibold">{num(a.total)}</Td>
                    <Td className="tabular-nums whitespace-nowrap">{textoPorcentaje(a.porcentaje, a.total)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </Card>
        )}

        <ListaDetalle reporte={r} />
      </main>
    </>
  );
}

// --- Selector de periodo ------------------------------------------------------
function SelectorPeriodo({
  periodo, setPeriodo, anios,
}: {
  periodo: PeriodoElegido; setPeriodo: (p: PeriodoElegido) => void; anios: number[];
}) {
  const modos: { valor: ModoPeriodo; etiqueta: string }[] = [
    { valor: "mes", etiqueta: "Por mes" },
    { valor: "anio", etiqueta: "Por año" },
    { valor: "rango", etiqueta: "Entre fechas" },
  ];
  return (
    <Card>
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-1 segmentado rounded-xl p-1">
          {modos.map((m) => (
            <button
              key={m.valor}
              onClick={() => setPeriodo({ ...periodo, modo: m.valor })}
              aria-pressed={periodo.modo === m.valor}
              className={`text-xs font-semibold rounded-lg px-3.5 py-2 transition-colors ${
                periodo.modo === m.valor ? "bg-white text-[var(--color-terracota)] shadow-sm" : "text-[var(--color-gris-medio)] hover:text-[var(--color-gris)]"
              }`}
            >
              {m.etiqueta}
            </button>
          ))}
        </div>

        {periodo.modo === "mes" && (
          <div className="flex items-center gap-2">
            <div className="w-40">
              <Select<number>
                value={periodo.mes}
                onChange={(mes) => setPeriodo({ ...periodo, mes })}
                ariaLabel="Mes"
                opciones={MESES.map((m, i) => ({ value: i + 1, label: m[0].toUpperCase() + m.slice(1) }))}
              />
            </div>
            <div className="w-28">
              <Select<number> value={periodo.anio} onChange={(anio) => setPeriodo({ ...periodo, anio })} ariaLabel="Año" opciones={anios.map((a) => ({ value: a, label: String(a) }))} />
            </div>
          </div>
        )}
        {periodo.modo === "anio" && (
          <div className="w-28">
            <Select<number> value={periodo.anio} onChange={(anio) => setPeriodo({ ...periodo, anio })} ariaLabel="Año" opciones={anios.map((a) => ({ value: a, label: String(a) }))} />
          </div>
        )}
        {periodo.modo === "rango" && (
          <div className="flex items-center gap-2 text-xs text-[var(--color-gris-medio)]">
            Desde
            <input type="date" value={periodo.desde} max={periodo.hasta || undefined} onChange={(e) => setPeriodo({ ...periodo, desde: e.target.value })} className="input w-40" aria-label="Desde" />
            hasta
            <input type="date" value={periodo.hasta} min={periodo.desde || undefined} onChange={(e) => setPeriodo({ ...periodo, hasta: e.target.value })} className="input w-40" aria-label="Hasta" />
          </div>
        )}
      </div>
    </Card>
  );
}

// --- Piezas ------------------------------------------------------------------------
function Barras({
  filas, total, colorDe = () => "#8C3A25", etiquetaTotal = "del total",
}: {
  filas: Fila[]; total: number; colorDe?: (f: Fila) => string; etiquetaTotal?: string;
}) {
  if (filas.length === 0 || total === 0) {
    return <p className="text-sm text-[var(--color-gris-medio)] py-6 text-center">Sin datos en este periodo.</p>;
  }
  const max = Math.max(...filas.map((f) => f.cantidad), 1);
  return (
    <ul className="space-y-3">
      {filas.map((f) => (
        <li key={f.nombre}>
          <div className="flex items-baseline justify-between gap-3 mb-1">
            <span className="text-sm text-[var(--color-gris)] truncate">{f.nombre}</span>
            <span className="text-sm font-semibold text-[var(--color-gris)] tabular-nums whitespace-nowrap">
              {num(f.cantidad)} <span className="font-normal text-[var(--color-gris-medio)]">· {textoPorcentaje(f.porcentaje, f.cantidad)} {etiquetaTotal}</span>
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--color-crema)] overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${(f.cantidad / max) * 100}%`, backgroundColor: colorDe(f) }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function TablaFilas({ columna, filas, total }: { columna: string; filas: Fila[]; total: number }) {
  return (
    <Table compacta>
      <Thead><Th>{columna}</Th><Th>Clientes</Th><Th>% del total</Th></Thead>
      <tbody>
        {filas.length === 0 ? (
          <Tr><Td className="text-[var(--color-gris-medio)]">Sin datos en este periodo.</Td><Td>{""}</Td><Td>{""}</Td></Tr>
        ) : (
          <>
            {filas.map((f) => (
              <Tr key={f.nombre}>
                <Td>{f.nombre}</Td>
                <Td className="tabular-nums">{num(f.cantidad)}</Td>
                <Td className="tabular-nums whitespace-nowrap">{textoPorcentaje(f.porcentaje, f.cantidad)}</Td>
              </Tr>
            ))}
            <Tr>
              <Td className="font-semibold">Total</Td>
              <Td className="tabular-nums font-semibold">{num(total)}</Td>
              <Td className="tabular-nums font-semibold whitespace-nowrap">100 %</Td>
            </Tr>
          </>
        )}
      </tbody>
    </Table>
  );
}

function FilaDato({ texto, parte, de }: { texto: string; parte: number; de: number }) {
  return (
    <Tr>
      <Td>{texto}</Td>
      <Td className="tabular-nums whitespace-nowrap">{num(parte)} de {num(de)}</Td>
      <Td className="tabular-nums whitespace-nowrap">{textoPorcentaje(porcentaje(parte, de), parte)}</Td>
    </Tr>
  );
}

function ListaDetalle({ reporte }: { reporte: ReturnType<typeof construirReporte> }) {
  const [porPagina, setPorPagina] = useState(10);
  const [pagina, setPagina] = useState(1);
  const filas = reporte.detalle;
  const totalPaginas = Math.max(1, Math.ceil(filas.length / porPagina));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const visibles = filas.slice((paginaSegura - 1) * porPagina, paginaSegura * porPagina);
  const conNegocio = reporte.negocioId === "todas";

  return (
    <Card padding="p-0 pt-5">
      <div className="px-5">
        <CardHeader title={`¿Quiénes son? — ${num(filas.length)} clientes nuevos`} subtitle="Del más reciente al más antiguo" />
      </div>
      {filas.length === 0 ? (
        <div className="px-5 pb-5"><EmptyState icon={<BarChart3 size={22} />} title="Sin clientes nuevos" description="No hubo registros en este periodo." /></div>
      ) : (
        <>
          <Table>
            <Thead>
              <Th>Fecha</Th><Th>Cliente</Th><Th>Tipo</Th><Th>Celular</Th><Th>Canal</Th><Th>Ubicación</Th>
              {conNegocio && <Th>Negocio</Th>}
              <Th>Registró</Th>
            </Thead>
            <tbody>
              {visibles.map((d, i) => (
                <Tr key={`${d.fecha}-${d.celular}-${i}`}>
                  <Td className="tabular-nums whitespace-nowrap">{fechaCorta(d.fecha)}</Td>
                  <Td className="font-medium">{d.nombre}</Td>
                  <Td>{d.tipo}</Td>
                  <Td className="tabular-nums">{d.celular}</Td>
                  <Td>{d.canal}</Td>
                  <Td>{d.ubicacion}</Td>
                  {conNegocio && <Td>{d.negocio}</Td>}
                  <Td>{d.registradoPor}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
          <div className="px-5 pb-3">
            <Paginador
              pagina={paginaSegura}
              totalPaginas={totalPaginas}
              onCambiar={setPagina}
              total={filas.length}
              porPagina={porPagina}
              onCambiarPorPagina={(n) => { setPorPagina(n); setPagina(1); }}
            />
          </div>
        </>
      )}
    </Card>
  );
}
