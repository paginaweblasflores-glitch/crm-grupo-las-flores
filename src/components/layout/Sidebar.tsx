"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Building2, Check, ChevronsUpDown, Globe, LogOut } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { puedeVer, accesoA, puedeCambiarNegocio } from "@/lib/permissions";
import { NegocioId } from "@/lib/types";
import { NAV_ITEMS } from "./nav-items";

// Menú lateral: marca arriba, selector de negocio debajo, módulos al medio y
// la cuenta abajo (con cerrar sesión). El selector y el perfil vivían antes
// en la barra superior de cada página; aquí quedan siempre a mano y la
// página usa todo el ancho para su contenido.
export function Sidebar() {
  const pathname = usePathname();
  const { usuario, negocio } = useApp();

  if (!usuario) return null;

  const items = NAV_ITEMS.filter((item) => {
    if (!puedeVer(usuario.rolTipo, item.modulo)) return false;
    if (item.soloUmaru && negocio.id !== "umaru") return false;
    if (item.soloLasFlores && negocio.id !== "las-flores") return false;
    if (negocio.id === "todas" && !item.disponibleEnTodas) return false;
    return true;
  });

  return (
    <aside className="no-imprimir w-64 shrink-0 bg-[var(--color-sidebar)] text-white flex flex-col h-screen sticky top-0">
      <div className="flex items-center gap-3 px-5 pt-5 pb-4">
        <Image src="/logo.png" alt="Grupo Las Flores" width={36} height={36} className="w-9 h-9 shrink-0 rounded-full object-cover" priority />
        <div className="min-w-0">
          <p className="font-semibold text-sm leading-tight">CRM Consorcio Las Flores</p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45 mt-0.5">Prototipo interno</p>
        </div>
      </div>

      <div className="px-3 pb-3">
        <SelectorNegocio />
      </div>

      <nav
        className="flex-1 overflow-y-auto py-2 px-3 space-y-0.5"
        style={{
          // Sombra de scroll: avisa que hay más ítems arriba/abajo cuando el
          // menú no entra completo (ej. rol Gerencial con 12 módulos en una
          // ventana chica) — sin esto un módulo al final de la lista puede
          // parecer que no existe, solo porque quedó bajo el borde visible.
          backgroundImage:
            "linear-gradient(var(--color-sidebar) 30%, rgba(0,0,0,0)), " +
            "linear-gradient(rgba(0,0,0,0), var(--color-sidebar) 70%) 0 100%, " +
            "linear-gradient(180deg, rgba(0,0,0,0.35), rgba(0,0,0,0)), " +
            "linear-gradient(0deg, rgba(0,0,0,0.35), rgba(0,0,0,0)) 0 100%",
          backgroundRepeat: "no-repeat",
          backgroundSize: "100% 28px, 100% 28px, 100% 10px, 100% 10px",
          backgroundAttachment: "local, local, scroll, scroll",
        }}
      >
        {items.map((item, i) => {
          const activo = pathname === item.href || pathname.startsWith(item.href + "/");
          const nivel = accesoA(usuario.rolTipo, item.modulo);
          const Icon = item.icon;
          const label = nivel === "resumen" && item.labelResumen ? item.labelResumen : item.label;
          const nuevoGrupo = i > 0 && item.grupo !== items[i - 1]?.grupo;
          return (
            <div key={item.href}>
              {nuevoGrupo && (
                <p className="px-3 mt-4 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-white/35">
                  {item.grupo}
                </p>
              )}
              <Link
                href={item.href}
                className={clsx(
                  "flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors min-w-0",
                  activo
                    ? "bg-[var(--color-terracota)] text-white"
                    : "text-white/70 hover:bg-[var(--color-sidebar-hover)] hover:text-white"
                )}
              >
                <Icon size={17} strokeWidth={2} className="shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            </div>
          );
        })}
      </nav>

      <PerfilUsuario />
    </aside>
  );
}

// --- Selector de negocio ------------------------------------------------------
// Solo Gerencial cambia de negocio. Ventas ve el suyo, fijo. Dirección y
// Administración ven los 3 consolidados — su `negocioId` de cuenta no
// significa nada para esos roles, así que se muestra "Consorcio Las Flores".
function SelectorNegocio() {
  const { usuario, negocio, negociosDisponibles, cambiarNegocio } = useApp();
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false);
    }
    function onTecla(e: KeyboardEvent) {
      if (e.key === "Escape") setAbierto(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onTecla);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onTecla);
    };
  }, [abierto]);

  if (!usuario) return null;
  const puedeElegir = negociosDisponibles.length > 1 && puedeCambiarNegocio(usuario.rolTipo);
  const esConsolidado = usuario.rolTipo === "direccion" || usuario.rolTipo === "administracion";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => puedeElegir && setAbierto((v) => !v)}
        aria-haspopup={puedeElegir ? "listbox" : undefined}
        aria-expanded={puedeElegir ? abierto : undefined}
        className={clsx(
          "w-full flex items-center gap-2 rounded-xl border border-[var(--color-sidebar-border)] bg-white/[0.04] px-3 py-2.5 text-left transition-colors",
          puedeElegir ? "hover:bg-white/[0.08] cursor-pointer" : "cursor-default"
        )}
      >
        <span className="flex-1 min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-white/45">Negocio</span>
          <span className="flex items-start gap-2 mt-1">
            {esConsolidado ? (
              <Building2 size={14} className="mt-0.5 shrink-0 text-[var(--color-naranja-claro)]" />
            ) : negocio.id === "todas" ? (
              <Globe size={14} className="mt-0.5 shrink-0 text-[var(--color-naranja-claro)]" />
            ) : (
              <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: negocio.colorAcento }} />
            )}
            <span className="text-sm font-semibold leading-snug text-white">
              {esConsolidado ? "Consorcio Las Flores" : negocio.nombre}
            </span>
          </span>
        </span>
        {puedeElegir && <ChevronsUpDown size={15} className="shrink-0 text-white/50" />}
      </button>

      {abierto && puedeElegir && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl border border-[var(--color-gris-claro)]/40 shadow-xl py-1.5 z-30 animate-fade-in"
        >
          {negociosDisponibles.map((n) => (
            <div key={n.id}>
              <button
                type="button"
                role="option"
                aria-selected={n.id === negocio.id}
                onClick={() => {
                  cambiarNegocio(n.id as NegocioId);
                  setAbierto(false);
                }}
                className={clsx(
                  "w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                  n.id === negocio.id
                    ? "bg-[var(--color-crema)] font-semibold text-[var(--color-gris)]"
                    : "text-[var(--color-gris)] hover:bg-[var(--color-crema)]"
                )}
              >
                {n.id === "todas" ? (
                  <Globe size={14} className="shrink-0 text-[var(--color-gris-medio)]" />
                ) : (
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: n.colorAcento }} />
                )}
                <span className="flex-1 leading-snug">{n.nombre}</span>
                {n.id === negocio.id && <Check size={15} className="shrink-0 text-[var(--color-terracota)]" />}
              </button>
              {n.id === "todas" && <div className="my-1 border-b border-[var(--color-gris-claro)]/40" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- Cuenta (abajo) -------------------------------------------------------------
function PerfilUsuario() {
  const { usuario, cerrarSesion } = useApp();
  if (!usuario) return null;
  // Solo Gerente General guarda nombreReal — su perfil muestra su nombre
  // real; el resto de cuentas se ve por el nombre del cargo.
  const nombreMostrado = usuario.nombreReal ?? usuario.nombre;

  return (
    <div className="border-t border-[var(--color-sidebar-border)] px-3 py-3">
      <div className="flex items-center gap-2.5 px-2">
        <div className="w-9 h-9 rounded-full bg-[var(--color-terracota)] text-white flex items-center justify-center text-xs font-bold shrink-0">
          {usuario.iniciales}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight truncate" title={nombreMostrado}>{nombreMostrado}</p>
          <p className="text-[11px] text-white/50 truncate">{usuario.rolLabel}</p>
        </div>
        <button
          type="button"
          onClick={cerrarSesion}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          className="shrink-0 rounded-lg p-2 text-white/55 hover:text-white hover:bg-[var(--color-sidebar-hover)] transition-colors cursor-pointer"
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}
