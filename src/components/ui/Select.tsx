"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import { Check, ChevronDown } from "lucide-react";

// Desplegable propio del CRM — reemplaza al <select> nativo en todo el
// sistema. La lista que abre un <select> nativo la dibuja el navegador/SO
// (borde cuadrado, colores del sistema) y no se puede estilizar; esta sí:
// esquinas redondeadas, sombra, opción elegida con check.
//
// La lista se dibuja en un portal (document.body) con posición fija, así
// ninguna tarjeta o tabla con overflow oculto la recorta, y se abre hacia
// arriba si abajo no hay espacio (ej. el paginador al pie de la página).
//
// Teclado (patrón listbox de WAI-ARIA): flechas/Inicio/Fin para moverse,
// Enter/Espacio para elegir, Esc para cerrar, y escribir letras salta a la
// primera opción que empieza así.

export interface OpcionSelect<T extends string | number> {
  value: T;
  label: string;
  disabled?: boolean;
}

type Tamano = "sm" | "md" | "lg";

interface SelectProps<T extends string | number> {
  value: T | "";
  onChange: (value: T) => void;
  opciones: readonly OpcionSelect<T>[];
  placeholder?: string;
  tamano?: Tamano;
  className?: string;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  // Lo que se lee en la lista si no hay ninguna opción (ej. todavía cargando).
  mensajeVacio?: string;
}

const ESTILO_DISPARADOR: Record<Tamano, string> = {
  sm: "rounded-lg border border-[var(--color-gris-claro)]/60 pl-2.5 pr-2 py-1 text-xs font-semibold gap-1.5",
  md: "w-full rounded-lg border border-[rgb(184_175_166/0.5)] px-3 py-2 text-sm gap-2",
  lg: "w-full rounded-xl border border-[var(--color-gris-claro)] px-3.5 py-3 text-sm font-medium gap-2 shadow-sm",
};

const ALTO_MAXIMO_LISTA = 264; // px — coincide con max-h-[264px]

export function Select<T extends string | number>({
  value, onChange, opciones, placeholder = "Selecciona…", tamano = "md", className, ariaLabel, id, disabled,
  mensajeVacio = "No hay opciones",
}: SelectProps<T>) {
  const idBase = useId();
  const idLista = `${idBase}-lista`;
  const botonRef = useRef<HTMLButtonElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [resaltado, setResaltado] = useState(-1);
  const [posicion, setPosicion] = useState<{ left: number; width: number; top?: number; bottom?: number } | null>(null);
  const busqueda = useRef({ texto: "", hasta: 0 });

  const indiceElegido = opciones.findIndex((o) => o.value === value);
  const elegida = indiceElegido >= 0 ? opciones[indiceElegido] : undefined;

  const calcularPosicion = useCallback(() => {
    const r = botonRef.current?.getBoundingClientRect();
    if (!r) return;
    const abajo = window.innerHeight - r.bottom;
    const arriba = r.top;
    const necesita = Math.min(ALTO_MAXIMO_LISTA, Math.max(1, opciones.length) * 38 + 12);
    const haciaArriba = abajo < necesita + 8 && arriba > abajo;
    setPosicion(
      haciaArriba
        ? { left: r.left, width: r.width, bottom: window.innerHeight - r.top + 6 }
        : { left: r.left, width: r.width, top: r.bottom + 6 }
    );
  }, [opciones.length]);

  const abrir = useCallback(() => {
    if (disabled) return;
    calcularPosicion();
    setResaltado(indiceElegido >= 0 ? indiceElegido : opciones.findIndex((o) => !o.disabled));
    setAbierto(true);
  }, [disabled, calcularPosicion, indiceElegido, opciones]);

  const cerrar = useCallback((devolverFoco = false) => {
    setAbierto(false);
    if (devolverFoco) botonRef.current?.focus();
  }, []);

  const elegir = useCallback((i: number) => {
    const o = opciones[i];
    if (!o || o.disabled) return;
    if (o.value !== value) onChange(o.value);
    cerrar(true);
  }, [opciones, value, onChange, cerrar]);

  // Cerrar al hacer clic fuera; reubicar al hacer scroll o cambiar el tamaño.
  useEffect(() => {
    if (!abierto) return;
    function alClic(e: MouseEvent) {
      const t = e.target as Node;
      if (botonRef.current?.contains(t) || listaRef.current?.contains(t)) return;
      cerrar();
    }
    document.addEventListener("mousedown", alClic);
    window.addEventListener("resize", calcularPosicion);
    window.addEventListener("scroll", calcularPosicion, true);
    return () => {
      document.removeEventListener("mousedown", alClic);
      window.removeEventListener("resize", calcularPosicion);
      window.removeEventListener("scroll", calcularPosicion, true);
    };
  }, [abierto, cerrar, calcularPosicion]);

  // Mantener visible la opción resaltada al moverse con el teclado.
  useLayoutEffect(() => {
    if (!abierto || resaltado < 0) return;
    listaRef.current?.querySelector<HTMLElement>(`[data-indice="${resaltado}"]`)?.scrollIntoView({ block: "nearest" });
  }, [abierto, resaltado]);

  function mover(desde: number, paso: 1 | -1): number {
    let i = desde;
    for (let n = 0; n < opciones.length; n++) {
      i = (i + paso + opciones.length) % opciones.length;
      if (!opciones[i].disabled) return i;
    }
    return desde;
  }

  function buscarPorLetra(letra: string) {
    const ahora = Date.now();
    const b = busqueda.current;
    b.texto = ahora < b.hasta ? b.texto + letra.toLowerCase() : letra.toLowerCase();
    b.hasta = ahora + 600;
    const i = opciones.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(b.texto));
    if (i >= 0) {
      if (!abierto) abrir();
      setResaltado(i);
    }
  }

  function alTeclear(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (!abierto) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        abrir();
      } else if (e.key.length === 1 && /\S/.test(e.key)) {
        buscarPorLetra(e.key);
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); setResaltado((i) => mover(i, 1)); break;
      case "ArrowUp": e.preventDefault(); setResaltado((i) => mover(i, -1)); break;
      case "Home": e.preventDefault(); setResaltado(mover(-1, 1)); break;
      case "End": e.preventDefault(); setResaltado(mover(opciones.length, -1)); break;
      case "Enter":
      case " ": e.preventDefault(); elegir(resaltado); break;
      case "Escape": e.preventDefault(); cerrar(true); break;
      case "Tab": cerrar(); break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) buscarPorLetra(e.key);
    }
  }

  return (
    <>
      <button
        ref={botonRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={abierto ? idLista : undefined}
        aria-activedescendant={abierto && resaltado >= 0 ? `${idBase}-op-${resaltado}` : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={alTeclear}
        className={clsx(
          "flex items-center justify-between bg-white text-left text-[var(--color-gris)] transition-colors outline-none",
          "focus-visible:border-[var(--color-terracota)] focus-visible:ring-2 focus-visible:ring-[var(--color-terracota)]/20",
          abierto && "border-[var(--color-terracota)] ring-2 ring-[var(--color-terracota)]/20",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-[var(--color-terracota)]/50",
          ESTILO_DISPARADOR[tamano],
          className
        )}
      >
        <span className={clsx("truncate", !elegida && "text-[var(--color-gris-medio)] font-normal")}>
          {elegida ? elegida.label : placeholder}
        </span>
        <ChevronDown
          size={tamano === "sm" ? 13 : tamano === "lg" ? 18 : 16}
          className={clsx("shrink-0 text-[var(--color-gris-medio)] transition-transform duration-150", abierto && "rotate-180")}
        />
      </button>

      {abierto && posicion && typeof document !== "undefined" && createPortal(
        <ul
          ref={listaRef}
          id={idLista}
          role="listbox"
          aria-label={ariaLabel}
          style={{ position: "fixed", left: posicion.left, minWidth: posicion.width, top: posicion.top, bottom: posicion.bottom }}
          className="z-[100] max-h-[264px] max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-[var(--color-gris-claro)]/40 bg-white p-1.5 shadow-xl animate-fade-in"
        >
          {opciones.length === 0 && (
            <li role="option" aria-disabled aria-selected={false} className={clsx("px-3 py-2 text-[var(--color-gris-medio)]", tamano === "sm" ? "text-xs" : "text-sm")}>
              {mensajeVacio}
            </li>
          )}
          {opciones.map((o, i) => {
            const esElegida = i === indiceElegido;
            return (
              <li
                key={String(o.value)}
                id={`${idBase}-op-${i}`}
                data-indice={i}
                role="option"
                aria-selected={esElegida}
                aria-disabled={o.disabled || undefined}
                onMouseEnter={() => !o.disabled && setResaltado(i)}
                onMouseDown={(e) => e.preventDefault()} // el foco sigue en el botón
                onClick={() => elegir(i)}
                className={clsx(
                  "flex items-center justify-between gap-3 rounded-lg px-3 py-2 select-none",
                  tamano === "sm" ? "text-xs" : "text-sm",
                  o.disabled
                    ? "text-[var(--color-gris-claro)] cursor-not-allowed"
                    : "text-[var(--color-gris)] cursor-pointer",
                  i === resaltado && !o.disabled && "bg-[var(--color-crema)]",
                  esElegida && "font-semibold"
                )}
              >
                <span className="truncate">{o.label}</span>
                {esElegida && <Check size={tamano === "sm" ? 12 : 14} className="shrink-0 text-[var(--color-terracota)]" />}
              </li>
            );
          })}
        </ul>,
        document.body
      )}
    </>
  );
}
