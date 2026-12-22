"use client";

// PDF del módulo Reportes, armado como documento de verdad con jsPDF: texto,
// tablas y gráficos de barras DIBUJADOS (no una captura de pantalla). Así
// los números se leen nítidos a cualquier zoom, se pueden copiar/buscar, y
// ninguna tabla o gráfico queda cortado por la mitad entre dos páginas.
// Los datos salen del mismo objeto Reporte que muestra la pantalla
// (lib/reportes.ts), así que el PDF y la pantalla dicen exactamente lo mismo.

import jsPDF from "jspdf";
import { marcaDocumento, imagenComoPNG, fechaDocumento, hexARgb } from "./documentos";
import { Reporte, Fila, fechaCorta, textoPorcentaje } from "./reportes";
import { COLOR_CANAL, COLOR_TIPO } from "./colores";

const MARGEN = 16;
const ALTO_PIE = 12;
const GRIS = { r: 58, g: 51, b: 46 };
const GRIS_MEDIO = { r: 107, g: 98, b: 89 };
const LINEA = { r: 228, g: 220, b: 208 };
const CREMA = { r: 247, g: 239, b: 227 };
const COLORES_CANAL: Record<string, string> = COLOR_CANAL;

export interface OpcionesPDF {
  generadoPor: string;
  incluirAsesores: boolean; // solo Gerencia
  incluirDetalle: boolean; // lista de clientes nuevos
}

const num = (n: number) => n.toLocaleString("es-PE");
const pct = (n: number) => `${n.toLocaleString("es-PE", { maximumFractionDigits: 1 })} %`;

export async function descargarReportePDF(reporte: Reporte, opciones: OpcionesPDF): Promise<void> {
  const marca = marcaDocumento(reporte.negocioId);
  const logo = await imagenComoPNG(marca.logoUrl).catch(() => null);
  const color = hexARgb(marca.color);

  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const ancho = doc.internal.pageSize.getWidth();
  const alto = doc.internal.pageSize.getHeight();
  const util = ancho - MARGEN * 2;
  const limiteInferior = alto - ALTO_PIE - 6;
  let y = 0;

  const fill = (c: { r: number; g: number; b: number }) => doc.setFillColor(c.r, c.g, c.b);
  const draw = (c: { r: number; g: number; b: number }) => doc.setDrawColor(c.r, c.g, c.b);
  const texto = (c: { r: number; g: number; b: number }) => doc.setTextColor(c.r, c.g, c.b);
  const fuente = (estilo: "normal" | "bold", tam: number) => { doc.setFont("helvetica", estilo); doc.setFontSize(tam); };

  // Recorta un texto con "…" para que entre en un ancho dado.
  function ajustar(t: string, anchoMax: number): string {
    if (doc.getTextWidth(t) <= anchoMax) return t;
    let s = t;
    while (s.length > 1 && doc.getTextWidth(`${s}…`) > anchoMax) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
  }

  // ------------------------------------------------------------ páginas ---
  function encabezadoPrincipal() {
    let x = MARGEN;
    if (logo) {
      const h = 16;
      const w = Math.min((logo.width / logo.height) * h, 40);
      doc.addImage(logo.dataUrl, "PNG", MARGEN, MARGEN - 2, w, h);
      x = MARGEN + w + 6;
    }
    fuente("bold", 17); texto(color);
    doc.text(marca.nombre, x, MARGEN + 4);
    fuente("normal", 11); texto(GRIS);
    doc.text("Reporte de clientes nuevos y su procedencia", x, MARGEN + 10.5);
    fuente("normal", 9); texto(GRIS_MEDIO);
    doc.text(`Periodo: ${reporte.rango.detalle}`, x, MARGEN + 15.5);
    draw(color); doc.setLineWidth(0.7);
    doc.line(MARGEN, MARGEN + 20, ancho - MARGEN, MARGEN + 20);
    y = MARGEN + 28;
  }

  function encabezadoContinuacion() {
    fuente("bold", 9); texto(color);
    doc.text(marca.nombre, MARGEN, MARGEN);
    fuente("normal", 8.5); texto(GRIS_MEDIO);
    doc.text(`Reporte de clientes · ${reporte.rango.titulo}`, ancho - MARGEN, MARGEN, { align: "right" });
    draw(LINEA); doc.setLineWidth(0.3);
    doc.line(MARGEN, MARGEN + 3, ancho - MARGEN, MARGEN + 3);
    y = MARGEN + 10;
  }

  function nuevaPagina() {
    doc.addPage();
    encabezadoContinuacion();
  }

  // Si lo que sigue no entra en lo que queda de página, pasa a la siguiente.
  function asegurar(alturaNecesaria: number) {
    if (y + alturaNecesaria > limiteInferior) nuevaPagina();
  }

  function seccion(titulo: string, subtitulo?: string, alturaMinimaContenido = 20) {
    asegurar(14 + alturaMinimaContenido);
    y += 3;
    fill(color); doc.rect(MARGEN, y - 4, 1.4, 5.6, "F");
    fuente("bold", 12); texto(GRIS);
    doc.text(titulo, MARGEN + 4, y);
    y += 5;
    if (subtitulo) {
      fuente("normal", 8.5); texto(GRIS_MEDIO);
      const lineas = doc.splitTextToSize(subtitulo, util - 4);
      doc.text(lineas, MARGEN + 4, y);
      y += lineas.length * 3.8;
    }
    y += 3;
  }

  // ------------------------------------------------------------ bloques ---
  function vinetas(items: string[]) {
    fuente("normal", 9.5); texto(GRIS);
    items.forEach((it) => {
      const lineas = doc.splitTextToSize(it, util - 8);
      asegurar(lineas.length * 4.6 + 1);
      fill(color); doc.circle(MARGEN + 2, y - 1.2, 0.8, "F");
      doc.text(lineas, MARGEN + 6, y);
      y += lineas.length * 4.6 + 1.6;
    });
  }

  function tarjetas(items: { etiqueta: string; valor: string; nota?: string }[]) {
    const gap = 4;
    const w = (util - gap * (items.length - 1)) / items.length;
    const h = 22;
    asegurar(h + 4);
    items.forEach((it, i) => {
      const x = MARGEN + i * (w + gap);
      fill({ r: 255, g: 255, b: 255 }); draw(LINEA); doc.setLineWidth(0.3);
      doc.roundedRect(x, y, w, h, 2.5, 2.5, "FD");
      fuente("bold", 16); texto(GRIS);
      doc.text(it.valor, x + 4, y + 9);
      fuente("normal", 8); texto(GRIS_MEDIO);
      doc.text(ajustar(it.etiqueta, w - 8), x + 4, y + 14.5);
      if (it.nota) {
        fuente("normal", 7.2);
        doc.text(ajustar(it.nota, w - 8), x + 4, y + 19);
      }
    });
    y += h + 5;
  }

  // Barras horizontales: etiqueta | barra proporcional | "N (x %)".
  function barras(filas: Fila[], colorDe: (f: Fila, i: number) => string = () => marca.color) {
    if (filas.length === 0) {
      fuente("normal", 9); texto(GRIS_MEDIO);
      asegurar(6); doc.text("Sin datos en este periodo.", MARGEN + 4, y); y += 6;
      return;
    }
    const anchoEtiqueta = 62;
    const anchoValor = 30;
    const anchoBarra = util - anchoEtiqueta - anchoValor - 4;
    const max = Math.max(...filas.map((f) => f.cantidad), 1);
    filas.forEach((f, i) => {
      asegurar(7.5);
      fuente("normal", 8.8); texto(GRIS);
      doc.text(ajustar(f.nombre, anchoEtiqueta - 3), MARGEN, y + 3.2);
      fill(CREMA); doc.roundedRect(MARGEN + anchoEtiqueta, y, anchoBarra, 4.6, 1.2, 1.2, "F");
      const largo = (f.cantidad / max) * anchoBarra;
      if (largo > 0) { fill(hexARgb(colorDe(f, i))); doc.roundedRect(MARGEN + anchoEtiqueta, y, Math.max(largo, 1.5), 4.6, 1.2, 1.2, "F"); }
      fuente("bold", 8.8); texto(GRIS);
      doc.text(`${num(f.cantidad)}  (${textoPorcentaje(f.porcentaje, f.cantidad)})`, ancho - MARGEN, y + 3.4, { align: "right" });
      y += 7.2;
    });
    y += 2;
  }

  // Tabla con encabezado repetido en cada página y filas cebreadas. Con
  // `multilinea`, cada celda usa hasta 2 líneas (la fila crece) en vez de
  // cortarse con "…" — para la lista de clientes, donde los textos son largos.
  function tabla(
    columnas: { titulo: string; ancho: number; derecha?: boolean }[],
    filas: string[][],
    pie?: string[],
    opcionesTabla: { multilinea?: boolean; tamFuente?: number } = {}
  ) {
    const altoFila = 6.2;
    const tam = opcionesTabla.tamFuente ?? 8;
    const interlineado = tam * 0.42;
    const totalAncho = columnas.reduce((a, c) => a + c.ancho, 0);
    const escala = util / totalAncho;
    const cols = columnas.map((c) => ({ ...c, ancho: c.ancho * escala }));

    function encabezado() {
      fill(color); doc.rect(MARGEN, y, util, altoFila, "F");
      fuente("bold", 7.8); doc.setTextColor(255, 255, 255);
      let x = MARGEN;
      cols.forEach((c) => {
        const t = ajustar(c.titulo.toUpperCase(), c.ancho - 3);
        doc.text(t, c.derecha ? x + c.ancho - 1.8 : x + 1.8, y + 4.2, c.derecha ? { align: "right" } : undefined);
        x += c.ancho;
      });
      y += altoFila;
    }

    function fila(valores: string[], i: number, negrita = false) {
      fuente(negrita ? "bold" : "normal", tam);
      // Líneas de cada celda (máx. 2 en modo multilínea; la 2.ª se recorta).
      const lineas = cols.map((c, j) => {
        const v = valores[j] ?? "";
        if (!opcionesTabla.multilinea) return [ajustar(v, c.ancho - 3.6)];
        const partes = doc.splitTextToSize(v, c.ancho - 3.6) as string[];
        return partes.length <= 2 ? partes : [partes[0], ajustar(partes.slice(1).join(" "), c.ancho - 3.6)];
      });
      const maxLineas = Math.max(...lineas.map((l) => l.length), 1);
      const alto = opcionesTabla.multilinea ? Math.max(altoFila, maxLineas * interlineado + 3.4) : altoFila;
      if (y + alto > limiteInferior) { nuevaPagina(); encabezado(); fuente(negrita ? "bold" : "normal", tam); }
      // Recién después del posible salto de página (y ya es la de la página nueva).
      const yTexto = opcionesTabla.multilinea ? y + 2.2 + interlineado : y + 4.2;
      if (negrita) { fill(CREMA); doc.rect(MARGEN, y, util, alto, "F"); }
      else if (i % 2 === 1) { fill({ r: 251, g: 248, b: 243 }); doc.rect(MARGEN, y, util, alto, "F"); }
      texto(GRIS);
      let x = MARGEN;
      cols.forEach((c, j) => {
        doc.text(lineas[j], c.derecha ? x + c.ancho - 1.8 : x + 1.8, yTexto, c.derecha ? { align: "right" } : undefined);
        x += c.ancho;
      });
      draw(LINEA); doc.setLineWidth(0.15);
      doc.line(MARGEN, y + alto, MARGEN + util, y + alto);
      y += alto;
    }

    asegurar(altoFila * Math.min(filas.length + 1, 4) + 2);
    encabezado();
    filas.forEach((f, i) => fila(f, i));
    if (pie) fila(pie, 0, true);
    y += 4;
  }

  // Columnas verticales por día o por mes (con el valor encima de cada barra).
  function graficoSerie() {
    const puntos = reporte.serie;
    const altoGrafico = 46;
    asegurar(altoGrafico + 14);
    // Tope del eje redondo (5, 10, 20, 25, 50, 100…) dividido en 4 partes.
    const maxDato = Math.max(...puntos.map((p) => p.total), 1);
    const pasoBruto = maxDato / 4;
    const magnitud = Math.pow(10, Math.floor(Math.log10(pasoBruto)));
    const pasoEje = [1, 2, 2.5, 5, 10].map((f) => f * magnitud).find((v) => v >= pasoBruto) ?? 10 * magnitud;
    const max = Math.max(Math.ceil(pasoEje) * 4, 4);
    const x0 = MARGEN + 8;
    const anchoArea = util - 8;
    const base = y + altoGrafico;
    // líneas guía
    fuente("normal", 6.8); texto(GRIS_MEDIO);
    for (let k = 0; k <= 4; k++) {
      const valor = (max * k) / 4;
      const yy = base - (altoGrafico * k) / 4;
      draw(LINEA); doc.setLineWidth(0.15);
      doc.line(x0, yy, x0 + anchoArea, yy);
      doc.text(num(valor), x0 - 1.5, yy + 1, { align: "right" });
    }
    const paso = anchoArea / puntos.length;
    const anchoBarra = Math.min(paso * 0.62, 9);
    const cadaCuanto = Math.ceil(puntos.length / 16); // máximo ~16 etiquetas en el eje
    puntos.forEach((p, i) => {
      const cx = x0 + paso * i + paso / 2;
      const hInd = (p.individuales / max) * altoGrafico;
      const hCorp = (p.corporativos / max) * altoGrafico;
      if (hInd > 0) { fill(color); doc.rect(cx - anchoBarra / 2, base - hInd, anchoBarra, hInd, "F"); }
      if (hCorp > 0) { fill(hexARgb(COLOR_TIPO.corporativos)); doc.rect(cx - anchoBarra / 2, base - hInd - hCorp, anchoBarra, hCorp, "F"); }
      if (p.total > 0 && puntos.length <= 31) {
        fuente("bold", 6.2); texto(GRIS);
        doc.text(num(p.total), cx, base - hInd - hCorp - 1, { align: "center" });
      }
      if (i % cadaCuanto === 0) {
        fuente("normal", 6.4); texto(GRIS_MEDIO);
        doc.text(p.etiqueta, cx, base + 4, { align: "center" });
      }
    });
    // leyenda
    y = base + 9;
    fuente("normal", 7.5); texto(GRIS_MEDIO);
    fill(color); doc.rect(MARGEN, y - 2.3, 3, 3, "F");
    doc.text("Individuales", MARGEN + 4.5, y);
    fill(hexARgb(COLOR_TIPO.corporativos)); doc.rect(MARGEN + 28, y - 2.3, 3, 3, "F");
    doc.text("Corporativos", MARGEN + 32.5, y);
    y += 6;
  }

  // ------------------------------------------------------------ contenido ---
  encabezadoPrincipal();
  const r = reporte;

  seccion("Resumen: las respuestas en pocas líneas");
  vinetas(r.resumen);
  y += 2;

  const variacionTexto = r.nuevos.variacion === null
    ? "Sin clientes en el periodo anterior"
    : `${r.nuevos.variacion > 0 ? "+" : ""}${pct(r.nuevos.variacion)} vs. anterior (${num(r.nuevos.anterior)})`;
  tarjetas([
    { etiqueta: "Clientes nuevos", valor: num(r.nuevos.total), nota: variacionTexto },
    { etiqueta: "Individuales nuevos", valor: num(r.nuevos.individuales) },
    { etiqueta: "Corporativos nuevos", valor: num(r.nuevos.corporativos) },
    { etiqueta: "Base total al cierre", valor: num(r.baseAlCierre.total), nota: `al ${fechaCorta(r.rango.hasta)}` },
  ]);
  if (r.registradosPorUsuario) {
    tarjetas([
      { etiqueta: `Registrados por ${opciones.generadoPor}`, valor: num(r.registradosPorUsuario.total), nota: `${num(r.registradosPorUsuario.individuales)} individuales · ${num(r.registradosPorUsuario.corporativos)} corporativos` },
    ]);
  }

  if (r.porNegocio.length > 0) {
    seccion("¿Cuántos captó cada negocio?", `Comparado con ${r.rango.comparadoCon}.`);
    tabla(
      [{ titulo: "Negocio", ancho: 58 }, { titulo: "Individ.", ancho: 22, derecha: true }, { titulo: "Corp.", ancho: 20, derecha: true },
        { titulo: "Total", ancho: 22, derecha: true }, { titulo: "Anterior", ancho: 24, derecha: true }, { titulo: "Variación", ancho: 30, derecha: true }],
      r.porNegocio.map((n) => [n.negocio, num(n.individuales), num(n.corporativos), num(n.total), num(n.anterior),
        n.variacion === null ? "—" : `${n.variacion > 0 ? "+" : ""}${pct(n.variacion)}`]),
      ["Total", num(r.nuevos.individuales), num(r.nuevos.corporativos), num(r.nuevos.total), num(r.nuevos.anterior),
        r.nuevos.variacion === null ? "—" : `${r.nuevos.variacion > 0 ? "+" : ""}${pct(r.nuevos.variacion)}`]
    );
  }

  seccion("¿De dónde vienen los clientes nuevos?", "Por qué canal llegó cada cliente. Los corporativos siempre se registran en el CRM (presencial).");
  barras(r.canales, (f) => COLORES_CANAL[(f as Fila & { canal: string }).canal] ?? marca.color);
  tabla(
    [{ titulo: "Canal", ancho: 110 }, { titulo: "Clientes", ancho: 30, derecha: true }, { titulo: "% del total", ancho: 38, derecha: true }],
    r.canales.map((c) => [c.nombre, num(c.cantidad), textoPorcentaje(c.porcentaje, c.cantidad)]),
    ["Total", num(r.nuevos.total), r.nuevos.total ? "100 %" : "0 %"]
  );
  if (r.sorteos.length > 0) {
    seccion("¿Qué sorteo trajo más clientes?", "Solo clientes nuevos para el negocio: quien ya era cliente no se cuenta de nuevo.");
    tabla(
      [{ titulo: "Sorteo", ancho: 110 }, { titulo: "Clientes", ancho: 30, derecha: true }, { titulo: "% de sorteos", ancho: 38, derecha: true }],
      r.sorteos.map((s) => [s.nombre, num(s.cantidad), textoPorcentaje(s.porcentaje, s.cantidad)])
    );
  }

  seccion("¿Cuándo se registraron?", r.rango.agrupar === "dia" ? "Clientes nuevos por día." : "Clientes nuevos por mes.", 60);
  graficoSerie();

  seccion("¿Dónde viven?", "Región (departamento) y distrito de cada cliente nuevo, según lo registrado.");
  barras(r.departamentos);
  tabla(
    [{ titulo: "Distrito", ancho: 110 }, { titulo: "Clientes", ancho: 30, derecha: true }, { titulo: "% del total", ancho: 38, derecha: true }],
    r.distritos.map((d) => [d.nombre, num(d.cantidad), textoPorcentaje(d.porcentaje, d.cantidad)]),
    ["Total", num(r.nuevos.total), r.nuevos.total ? "100 %" : "0 %"]
  );

  if (opciones.incluirAsesores) {
    seccion("¿Quién los registró?", "Clientes nuevos por asesor. Los de la página web y sorteos llegan solos al CRM.");
    tabla(
      [{ titulo: "Registrado por", ancho: 62 }, { titulo: "Negocio", ancho: 40 }, { titulo: "Individ.", ancho: 18, derecha: true },
        { titulo: "Corp.", ancho: 16, derecha: true }, { titulo: "Total", ancho: 18, derecha: true }, { titulo: "%", ancho: 18, derecha: true }],
      r.asesores.map((a) => [a.nombre, a.negocio, num(a.individuales), num(a.corporativos), num(a.total), textoPorcentaje(a.porcentaje, a.total)]),
      ["Total", "", num(r.nuevos.individuales), num(r.nuevos.corporativos), num(r.nuevos.total), r.nuevos.total ? "100 %" : "0 %"]
    );
  }

  const c = r.contactabilidad;
  seccion("¿Se les puede contactar?", "Datos útiles para saludos y campañas de los clientes nuevos.");
  tabla(
    [{ titulo: "Dato", ancho: 110 }, { titulo: "Clientes", ancho: 30, derecha: true }, { titulo: "%", ancho: 38, derecha: true }],
    [
      ["Aceptan saludos y promociones por WhatsApp", `${num(c.aceptanWhatsapp)} de ${num(c.totalNuevos)}`, pct(c.totalNuevos ? Math.round((c.aceptanWhatsapp / c.totalNuevos) * 1000) / 10 : 0)],
      ["Individuales con fecha de nacimiento (reciben saludo)", `${num(c.conFechaNacimiento)} de ${num(c.individuales)}`, pct(c.individuales ? Math.round((c.conFechaNacimiento / c.individuales) * 1000) / 10 : 0)],
      ["Individuales con correo electrónico", `${num(c.conCorreo)} de ${num(c.individuales)}`, pct(c.individuales ? Math.round((c.conCorreo / c.individuales) * 1000) / 10 : 0)],
    ]
  );

  if (opciones.incluirDetalle) {
    seccion(`Lista de clientes nuevos (${num(r.detalle.length)})`, "Del más reciente al más antiguo.");
    const conNegocio = r.negocioId === "todas";
    const columnas = [
      { titulo: "Fecha", ancho: 19 }, { titulo: "Cliente", ancho: conNegocio ? 36 : 44 }, { titulo: "Celular", ancho: 17 },
      { titulo: "Canal", ancho: conNegocio ? 30 : 35 }, { titulo: "Ubicación", ancho: conNegocio ? 27 : 33 },
      ...(conNegocio ? [{ titulo: "Negocio", ancho: 24 }] : []),
      { titulo: "Registró", ancho: 25 },
    ];
    tabla(
      columnas,
      r.detalle.map((d) => [
        fechaCorta(d.fecha), d.tipo === "Corporativo" ? `${d.nombre} (corp.)` : d.nombre, d.celular, d.canal, d.ubicacion,
        ...(conNegocio ? [d.negocio] : []), d.registradoPor,
      ]),
      undefined,
      { multilinea: true, tamFuente: 7.3 }
    );
  }

  // ------------------------------------------------------------ pies ---
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    const yPie = alto - ALTO_PIE + 4;
    draw(LINEA); doc.setLineWidth(0.3);
    doc.line(MARGEN, yPie - 4, ancho - MARGEN, yPie - 4);
    fuente("normal", 7.8); texto(GRIS_MEDIO);
    doc.text(`CRM Consorcio Las Flores · Generado el ${fechaDocumento()} por ${opciones.generadoPor}`, MARGEN, yPie);
    doc.text(`Página ${i} de ${total}`, ancho - MARGEN, yPie, { align: "right" });
  }

  const slug = r.negocioId === "todas" ? "consorcio" : r.negocioId;
  doc.save(`reporte-clientes-${slug}-${r.rango.desde}_al_${r.rango.hasta}.pdf`);
}
