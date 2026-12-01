"use client";

import { useState } from "react";
import { Check, MapPin, X } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { useData } from "@/lib/data-context";
import { NegocioId } from "@/lib/types";
import { filtroRegionDe, REGIONES_PERU, REGION_POR_DEFECTO } from "@/lib/region-cumpleanos";
import { Select } from "@/components/ui/Select";

// Configuración del filtro de Cumpleaños por región, de UN negocio — Ventas
// ve solo el de su negocio; Gerencial, uno por cada negocio (ver
// configuracion/page.tsx). Qué hace el filtro: lib/region-cumpleanos.ts.
export function FiltroRegionCumpleanos({ negocioId, negocioNombre }: { negocioId: NegocioId; negocioNombre: string }) {
  const { filtrosRegion } = useData();
  const actual = filtroRegionDe(filtrosRegion, negocioId);
  // El aviso vive acá (no en el formulario) para sobrevivir al reinicio del
  // formulario que provoca el propio guardado.
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  // La key reinicia el formulario cuando el valor guardado cambia (por
  // ejemplo, otra sesión lo cambió en tiempo real) — sin efectos ni estado
  // duplicado.
  return (
    <FormularioFiltro
      key={`${actual.todas}|${actual.departamentos.join(",")}`}
      negocioId={negocioId}
      negocioNombre={negocioNombre}
      todasGuardado={actual.todas}
      departamentosGuardados={actual.departamentos}
      mensaje={mensaje}
      setMensaje={setMensaje}
    />
  );
}

type Mensaje = { tipo: "ok" | "error"; texto: string };

function FormularioFiltro({
  negocioId, negocioNombre, todasGuardado, departamentosGuardados, mensaje, setMensaje,
}: {
  negocioId: NegocioId; negocioNombre: string; todasGuardado: boolean; departamentosGuardados: string[];
  mensaje: Mensaje | null; setMensaje: (m: Mensaje | null) => void;
}) {
  const { guardarFiltroRegion } = useData();
  const [todas, setTodas] = useState(todasGuardado);
  const [departamentos, setDepartamentos] = useState<string[]>(departamentosGuardados);
  const [guardando, setGuardando] = useState(false);

  const cambio =
    todas !== todasGuardado ||
    departamentos.length !== departamentosGuardados.length ||
    departamentos.some((d, i) => d !== departamentosGuardados[i]);
  const disponibles = REGIONES_PERU.filter((r) => !departamentos.includes(r));
  const sinRegiones = !todas && departamentos.length === 0;

  function quitar(region: string) {
    setDepartamentos((ds) => ds.filter((d) => d !== region));
    setMensaje(null);
  }

  function agregar(region: string) {
    if (!region) return;
    setDepartamentos((ds) => [...ds, region]);
    setMensaje(null);
  }

  async function guardar() {
    if (sinRegiones) return;
    setGuardando(true);
    setMensaje(null);
    try {
      await guardarFiltroRegion({ negocioId, todas, departamentos });
      setMensaje({ tipo: "ok", texto: "Guardado. Cumpleaños ya usa esta región." });
    } catch (e) {
      setMensaje({ tipo: "error", texto: `No se pudo guardar: ${(e as Error).message}` });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title={`Cumpleaños por región · ${negocioNombre}`}
        subtitle="Solo los clientes de estas regiones aparecen en Cumpleaños y reciben el saludo automático. Los que no tienen región registrada cuentan como Ayacucho."
      />

      <div className="space-y-2 mb-4">
        <label className="flex items-center gap-2 text-sm text-[var(--color-gris)] cursor-pointer">
          <input
            type="radio"
            name={`modo-region-${negocioId}`}
            checked={!todas}
            onChange={() => { setTodas(false); setMensaje(null); }}
          />
          Solo los clientes de estas regiones
        </label>
        <label className="flex items-center gap-2 text-sm text-[var(--color-gris)] cursor-pointer">
          <input
            type="radio"
            name={`modo-region-${negocioId}`}
            checked={todas}
            onChange={() => { setTodas(true); setMensaje(null); }}
          />
          Todas las regiones (todos los clientes, vivan donde vivan)
        </label>
      </div>

      {!todas && (
        <div className="mb-4">
          <div className="flex flex-wrap gap-2 mb-2">
            {departamentos.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-crema)] border border-[var(--color-crema-oscuro)] px-3 py-1 text-xs font-semibold text-[var(--color-gris)]"
              >
                <MapPin size={12} className="text-[var(--color-terracota)]" />
                {d}
                <button
                  type="button"
                  onClick={() => quitar(d)}
                  aria-label={`Quitar ${d}`}
                  className="text-[var(--color-gris-medio)] hover:text-[var(--color-rojo)]"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
          {disponibles.length > 0 && (
            <div className="max-w-xs">
              <Select<string>
                value=""
                onChange={agregar}
                placeholder="+ Agregar región…"
                ariaLabel="Agregar región"
                opciones={disponibles.map((r) => ({ value: r, label: r }))}
              />
            </div>
          )}
          {sinRegiones && (
            <p className="text-[11px] text-[var(--color-rojo)] mt-1 font-medium">
              Elige al menos una región (lo normal es {REGION_POR_DEFECTO}).
            </p>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={guardar}
          disabled={!cambio || guardando || sinRegiones}
          className="flex items-center gap-1.5 bg-[var(--color-terracota)] text-white text-xs font-semibold rounded-lg px-4 py-2 hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Check size={13} /> {guardando ? "Guardando…" : "Guardar"}
        </button>
        {mensaje && (
          <span className={`text-xs font-medium ${mensaje.tipo === "ok" ? "text-[var(--color-verde)]" : "text-[var(--color-rojo)]"}`}>
            {mensaje.texto}
          </span>
        )}
      </div>
    </Card>
  );
}
