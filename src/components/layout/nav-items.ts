import {
  LayoutDashboard, Users, Gift, Megaphone,
  MessageCircle, UserCog, Sparkles, PartyPopper, Settings, HeartHandshake, BarChart3,
} from "lucide-react";
import { ModuloId } from "@/lib/permissions";

// Menú lateral: módulos sueltos + grupos desplegables (como el sistema de
// Logística). Un grupo agrupa módulos de un mismo tema bajo un solo ítem que
// se abre y se cierra; los módulos sueltos van directo. El orden de
// NAV_ITEMS es el orden en pantalla (un grupo aparece donde está su primer
// módulo).
export type GrupoNav = "Fidelización";

export const GRUPOS_NAV: Record<GrupoNav, { icon: typeof LayoutDashboard }> = {
  // Todo lo que sirve para mantener al cliente volviendo: el saludo de
  // cumpleaños, el chat, las campañas y el calendario de fechas para armarlas.
  Fidelización: { icon: HeartHandshake },
};

export interface NavItem {
  href: string;
  label: string;
  modulo: ModuloId;
  icon: typeof LayoutDashboard;
  grupo?: GrupoNav; // sin grupo = módulo suelto en el menú
  soloUmaru?: boolean;
  soloLasFlores?: boolean;
  // Casi todos los módulos son operativos — necesitan un negocio específico
  // para tener sentido (registrar un cliente, crear una reserva, todo cuelga
  // de un negocioId real). "Todas las sucursales" es una vista consolidada
  // de solo lectura, así que por default un módulo NO está disponible ahí —
  // hay que marcarlo true explícitamente si de verdad tiene sentido verlo
  // con los 3 negocios juntos (hoy Panel Principal y Configuración — esta
  // última ni siquiera depende de un negocio, es la cuenta de quien entró).
  disponibleEnTodas?: boolean;
  // Para el módulo "dashboard": qué mostrar cuando el rol solo ve resumen
  // (Dirección) — su panel se llama distinto al de Gerencial/Ventas.
  labelResumen?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Panel Principal", modulo: "dashboard", icon: LayoutDashboard, labelResumen: "Panel Ejecutivo", disponibleEnTodas: true },
  { href: "/clientes", label: "Clientes", modulo: "clientes", icon: Users },
  { href: "/cumpleanos", label: "Cumpleaños", modulo: "cumpleanos", icon: Gift, grupo: "Fidelización" },
  { href: "/mensajeria", label: "Mensajería", modulo: "mensajeria", icon: MessageCircle, grupo: "Fidelización" },
  { href: "/campanas", label: "Campañas", modulo: "campanas", icon: Megaphone, grupo: "Fidelización" },
  { href: "/dias-festivos", label: "Días Festivos", modulo: "diasFestivos", icon: PartyPopper, grupo: "Fidelización" },
  { href: "/reportes", label: "Reportes", modulo: "reportes", icon: BarChart3, disponibleEnTodas: true },
  { href: "/estrategias", label: "Estrategias", modulo: "estrategias", icon: Sparkles },
  { href: "/usuarios", label: "Usuarios", modulo: "usuarios", icon: UserCog },
  { href: "/configuracion", label: "Configuración", modulo: "configuracion", icon: Settings, disponibleEnTodas: true },
];
