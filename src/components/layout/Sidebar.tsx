"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Building2, Check, ChevronDown, ChevronsUpDown, Globe, LogOut } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { puedeVer, accesoA, puedeCambiarNegocio } from "@/lib/permissions";
import { NegocioId } from "@/lib/types";
import { NAV_ITEMS, GRUPOS_NAV, type NavItem, type GrupoNav } from "./nav-items";
import { RolTipo } from "@/lib/types";

type BloqueGrupo = { tipo: "grupo"; grupo: GrupoNav; items: NavItem[] };
type Bloque = { tipo: "item"; item: NavItem } | BloqueGrupo;

function estaActivo(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(href + "/");
}

function etiqueta(item: NavItem, rolTipo: RolTipo): string {
  return accesoA(rolTipo, item.modulo) === "resumen" && item.labelResumen ? item.labelResumen : item.label;
}

function ItemMenu({ item, rolTipo, pathname }: { item: NavItem; rolTipo: RolTipo; pathname: string }) {
  const Icon = item.icon;
  const activo = estaActivo(item.href, pathname);
  return (
    <Link
      href={item.href}
      aria-current={activo ? "page" : undefined}
      className={clsx(
        "flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors min-w-0",
        activo
          ? "bg-[var(--color-terracota)] text-white shadow-md ring-1 ring-inset ring-white/15"
          : "text-white/75 hover:bg-[var(--color-sidebar-hover)] hover:text-white"
      )}
    >
      <Icon size={17} strokeWidth={2} className="shrink-0" />
      <span className="truncate">{etiqueta(item, rolTipo)}</span>
    </Link>
  );
}

// Grupo desplegable (ej. Fidelización): el ítem padre abre/cierra la lista;
// los submódulos cuelgan de una línea guía, como en el sistema de Logística.
// Arranca abierto si estás dentro de uno de sus módulos.
function GrupoMenu({ grupo, items, rolTipo, pathname }: { grupo: GrupoNav; items: NavItem[]; rolTipo: RolTipo; pathname: string }) {
  const contieneActivo = items.some((i) => estaActivo(i.href, pathname));
  const [abiertoManual, setAbiertoManual] = useState<boolean | null>(null);
  const abierto = abiertoManual ?? contieneActivo;
  const Icon = GRUPOS_NAV[grupo].icon;
  const idLista = `menu-grupo-${grupo}`;

  return (
    <div>
      <button
        type="button"
        onClick={() => setAbiertoManual(!abierto)}
        aria-expanded={abierto}
        aria-controls={idLista}
        className={clsx(
          "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors min-w-0 cursor-pointer",
          contieneActivo ? "text-white" : "text-white/70 hover:text-white",
          "hover:bg-[var(--color-sidebar-hover)]"
        )}
      >
        <Icon size={17} strokeWidth={2} className="shrink-0" />
        <span className="flex-1 truncate text-left">{grupo}</span>
        <ChevronDown size={15} className={clsx("shrink-0 text-white/50 transition-transform duration-150", abierto && "rotate-180")} />
      </button>
      {abierto && (
        <ul id={idLista} className="ml-[21px] mt-0.5 mb-1 border-l border-white/15 pl-2 space-y-0.5">
          {items.map((item) => {
            const activo = estaActivo(item.href, pathname);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={activo ? "page" : undefined}
                  className={clsx(
                    "relative block px-3 py-1.5 rounded-lg text-[13px] transition-colors truncate",
                    activo
                      ? "bg-[var(--color-terracota)] text-white font-semibold shadow-md ring-1 ring-inset ring-white/15"
                      : "text-white/70 hover:text-white hover:bg-[var(--color-sidebar-hover)]"
                  )}
                >
                  {etiqueta(item, rolTipo)}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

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

  // Ítems sueltos y grupos, en el orden de NAV_ITEMS: un grupo aparece donde
  // está su primer módulo visible, y no aparece si no le queda ninguno (ej.
  // Dirección, o "Todas las sucursales").
  const bloques: Bloque[] = [];
  for (const item of items) {
    if (!item.grupo) {
      bloques.push({ tipo: "item", item });
      continue;
    }
    const existente = bloques.find((b): b is BloqueGrupo => b.tipo === "grupo" && b.grupo === item.grupo);
    if (existente) existente.items.push(item);
    else bloques.push({ tipo: "grupo", grupo: item.grupo, items: [item] });
  }

  return (
    <aside className="no-imprimir w-56 shrink-0 bg-[var(--color-sidebar)] text-white flex flex-col h-screen sticky top-0 shadow-[4px_0_18px_-8px_rgb(45_26_14/0.45)] z-10">
      <div className="flex items-center gap-3 px-5 pt-5 pb-4">
        <Image src="/logo.png" alt="Grupo Las Flores" width={36} height={36} className="w-9 h-9 shrink-0 rounded-full object-cover" priority />
        <div className="min-w-0">
          <p className="font-semibold text-sm leading-tight">CRM Consorcio Las Flores</p>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45 mt-0.5">Prototipo interno</p>
        </div>
      </div>

      <div className="px-3 pb-3">
        <SelectorNegocio />
      </div>

      <nav
        className="sin-barra-scroll flex-1 overflow-y-auto py-2 px-3 space-y-0.5"
        style={{
          // Sombra de scroll (la barra está oculta): avisa que hay más ítems
          // arriba/abajo cuando el menú no entra completo en una ventana chica.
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
        {bloques.map((b) =>
          b.tipo === "item" ? (
            <ItemMenu key={b.item.href} item={b.item} rolTipo={usuario.rolTipo} pathname={pathname} />
          ) : (
            <GrupoMenu key={b.grupo} grupo={b.grupo} items={b.items} rolTipo={usuario.rolTipo} pathname={pathname} />
          )
        )}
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
          <span className="block text-[11px] font-bold uppercase tracking-wider text-white/45">Negocio</span>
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
          className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl border border-borde shadow-xl py-1.5 z-30 animate-fade-in"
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
              {n.id === "todas" && <div className="my-1 border-b border-borde" />}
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
      <div className="flex items-center gap-2 px-1">
        <div className="w-9 h-9 rounded-full bg-[var(--color-terracota)] text-white flex items-center justify-center text-xs font-bold shrink-0">
          {usuario.iniciales}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight truncate" title={nombreMostrado}>{nombreMostrado}</p>
          <p className="text-xs text-white/50 truncate">{usuario.rolLabel}</p>
        </div>
        <button
          type="button"
          onClick={cerrarSesion}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
          className="shrink-0 rounded-lg p-1.5 text-white/55 hover:text-white hover:bg-[var(--color-sidebar-hover)] transition-colors cursor-pointer"
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}
