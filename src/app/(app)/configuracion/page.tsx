"use client";

import { useEffect, useState } from "react";
import { Lock, Check, X, Plug, Sparkles } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { accesoA } from "@/lib/permissions";
import { Topbar } from "@/components/layout/Topbar";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge, type Tono } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { CampoContrasena } from "@/components/ui/CampoContrasena";
import { useConfigWhatsAppAPI, useConfigIA } from "@/lib/store";
import { Errores } from "@/lib/validacion";
import { Usuario, UsuarioPatch } from "@/lib/types";
import { NEGOCIOS_SEDES, getNegocio } from "@/lib/mock/negocios";
import { FiltroRegionCumpleanos } from "@/components/configuracion/FiltroRegionCumpleanos";

// Completo para Gerencial (ver permissions.ts). Ventas entra con nivel
// "resumen": solo ve la región de Cumpleaños de su propio negocio.
// Dirección y Ventas no administran su propia cuenta acá; las cuentas de Ventas las controla
// Gerencial desde Usuarios. Antes cada API vivía escondida dentro del
// módulo que la usa (WhatsApp en Campañas, IA en Estrategias); ahora ambas
// viven acá, un solo lugar para "mi cuenta y las conexiones del sistema"
// — esos módulos solo muestran el estado (conectado o no).
export default function ConfiguracionPage() {
  const { usuario, editarUsuario } = useApp();
  if (!usuario) return null;
  const nivel = accesoA(usuario.rolTipo, "configuracion");

  if (nivel === "no") {
    return (
      <>
        <Topbar titulo="Configuración" descripcion="Grupo Las Flores" />
        <main className="flex-1 p-8">
          <Card>
            <EmptyState
              icon={<Lock size={22} />}
              title="Este módulo no está disponible para tu rol"
              description="Solo Gerencial administra su cuenta y las integraciones — tu contraseña la maneja Gerencial desde Usuarios."
            />
          </Card>
        </main>
      </>
    );
  }

  // Ventas: solo la región de Cumpleaños de su propio negocio.
  if (nivel === "resumen") {
    const propio = getNegocio(usuario.negocioId);
    return (
      <>
        <Topbar titulo="Configuración" descripcion={propio?.nombre ?? "Tu negocio"} />
        <main className="flex-1 p-8 animate-fade-in space-y-6">
          <FiltroRegionCumpleanos negocioId={usuario.negocioId} negocioNombre={propio?.nombre ?? usuario.negocioId} />
        </main>
      </>
    );
  }

  return (
    <>
      <Topbar titulo="Configuración" descripcion="Tu cuenta y las integraciones del sistema" />
      <main className="flex-1 p-8 animate-fade-in space-y-6">
        <MiPerfil usuario={usuario} editarUsuario={editarUsuario} />

        <div>
          <h2 className="text-sm font-semibold text-[var(--color-gris)]">Cumpleaños</h2>
          <p className="text-xs text-[var(--color-gris-medio)] mt-0.5">
            De qué región son los clientes que aparecen en Cumpleaños — cada negocio por separado.
          </p>
        </div>
        {NEGOCIOS_SEDES.map((n) => (
          <FiltroRegionCumpleanos key={n.id} negocioId={n.id} negocioNombre={n.nombre} />
        ))}

        <div>
          <h2 className="text-sm font-semibold text-[var(--color-gris)]">Integraciones</h2>
          <p className="text-xs text-[var(--color-gris-medio)] mt-0.5">
            Credenciales del negocio — no dependen de una cuenta en particular.
          </p>
        </div>
        <IntegracionWhatsApp />
        <IntegracionIA />
      </main>
    </>
  );
}

function MiPerfil({
  usuario, editarUsuario,
}: {
  usuario: Usuario;
  editarUsuario: (id: string, patch: UsuarioPatch) => void;
}) {
  const [editando, setEditando] = useState(false);
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [guardado, setGuardado] = useState(false);

  function validar(): Errores {
    const err: Errores = {};
    if (!nueva) err.nueva = "La contraseña es obligatoria.";
    else if (nueva.length < 6) err.nueva = "Debe tener al menos 6 caracteres.";
    if (nueva !== confirmar) err.confirmar = "Las contraseñas no coinciden.";
    return err;
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    const err = validar();
    setErrores(err);
    if (Object.keys(err).length > 0) return;
    editarUsuario(usuario.id, { contrasena: nueva });
    setNueva("");
    setConfirmar("");
    setErrores({});
    setEditando(false);
    setGuardado(true);
    setTimeout(() => setGuardado(false), 3000);
  }

  return (
    <Card>
      <CardHeader title="Mi Perfil" subtitle="Tus datos de acceso a este sistema" />
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-full bg-[var(--color-terracota)] text-white flex items-center justify-center font-bold shrink-0">
          {usuario.iniciales}
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-sm text-[var(--color-gris)] truncate">{usuario.nombreReal ?? usuario.nombre}</p>
          <p className="text-xs text-[var(--color-gris-medio)]">{usuario.cargo} · usuario: {usuario.usuario}</p>
        </div>
      </div>

      {!editando ? (
        <div className="flex items-center gap-3">
          <button
            onClick={() => setEditando(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-terracota)] hover:underline"
          >
            <Lock size={13} /> Cambiar contraseña
          </button>
          {guardado && <span className="text-xs font-medium text-[var(--color-verde)]">Contraseña actualizada.</span>}
        </div>
      ) : (
        <form onSubmit={guardar} className="space-y-3 max-w-sm">
          <div>
            <label className="block text-xs font-semibold text-[var(--color-gris-medio)] mb-1">Nueva contraseña</label>
            <CampoContrasena value={nueva} onChange={setNueva} placeholder="Mínimo 6 caracteres" />
            {errores.nueva && <p className="text-[11px] text-[var(--color-rojo)] mt-1 font-medium">{errores.nueva}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--color-gris-medio)] mb-1">Confirmar contraseña</label>
            <CampoContrasena value={confirmar} onChange={setConfirmar} />
            {errores.confirmar && <p className="text-[11px] text-[var(--color-rojo)] mt-1 font-medium">{errores.confirmar}</p>}
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex items-center gap-1.5 bg-[var(--color-terracota)] text-white text-xs font-semibold rounded-lg px-4 py-2 hover:opacity-90 transition-opacity">
              <Check size={13} /> Guardar
            </button>
            <button
              type="button"
              onClick={() => { setEditando(false); setNueva(""); setConfirmar(""); setErrores({}); }}
              className="text-xs font-semibold text-[var(--color-gris-medio)] rounded-lg px-3 py-2 hover:bg-[var(--color-crema)] transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}

function IntegracionWhatsApp() {
  const { config, guardar, desconectar, listo } = useConfigWhatsAppAPI();
  const [editando, setEditando] = useState(false);
  const [numeroTelefono, setNumeroTelefono] = useState(config?.numeroTelefono ?? "");
  const [phoneNumberId, setPhoneNumberId] = useState(config?.phoneNumberId ?? "");
  const [accessToken, setAccessToken] = useState("");

  if (!listo) return null;

  return (
    <Card>
      <div className="flex items-start justify-between flex-wrap gap-3">
        <CardHeader
          title="WhatsApp Business API"
          subtitle={
            config
              ? `Conectado — ${config.numeroTelefono} (el envío en Campañas sigue simulado hasta terminar la integración)`
              : "Sin conectar — el envío masivo en Campañas se simula"
          }
        />
        <Badge tono={config ? "verde" : "gris" as Tono}>{config ? "Conectado" : "Sin conectar"}</Badge>
      </div>

      {!editando ? (
        <button
          onClick={() => { setNumeroTelefono(config?.numeroTelefono ?? ""); setPhoneNumberId(config?.phoneNumberId ?? ""); setEditando(true); }}
          className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-terracota)] hover:underline"
        >
          <Plug size={13} /> {config ? "Editar conexión" : "Conectar"}
        </button>
      ) : (
        <div className="space-y-3 max-w-sm">
          <p className="text-[11px] text-[var(--color-gris-medio)]">
            Prototipo: las credenciales se guardan solo en este navegador y el envío sigue siendo simulado —
            conectar la Cloud API real de Meta necesita un backend, es un paso pendiente junto con Supabase.
          </p>
          <div>
            <label className="block text-xs font-semibold text-[var(--color-gris-medio)] mb-1">Número de WhatsApp Business</label>
            <input value={numeroTelefono} onChange={(e) => setNumeroTelefono(e.target.value)} placeholder="+51 999 999 999" className="input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--color-gris-medio)] mb-1">Phone Number ID</label>
            <input value={phoneNumberId} onChange={(e) => setPhoneNumberId(e.target.value)} placeholder="Ej. 109…" className="input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--color-gris-medio)] mb-1">Token de acceso</label>
            <CampoContrasena value={accessToken} onChange={setAccessToken} placeholder={config ? "•••••••••••••••• (ya guardado)" : "EAAG…"} />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                if (!numeroTelefono.trim() || !phoneNumberId.trim() || !accessToken.trim()) return;
                guardar({ numeroTelefono: numeroTelefono.trim(), phoneNumberId: phoneNumberId.trim(), accessToken: accessToken.trim() });
                setAccessToken("");
                setEditando(false);
              }}
              className="flex items-center gap-1.5 bg-[var(--color-terracota)] text-white text-xs font-semibold rounded-lg px-4 py-2 hover:opacity-90 transition-opacity"
            >
              <Check size={13} /> Guardar
            </button>
            {config && (
              <button
                onClick={() => { desconectar(); setEditando(false); }}
                className="text-xs font-semibold text-[var(--color-gris-medio)] rounded-lg px-3 py-2 hover:bg-[var(--color-crema)] transition-colors"
              >
                Desconectar
              </button>
            )}
            <button
              onClick={() => setEditando(false)}
              className="flex items-center gap-1 text-xs font-semibold text-[var(--color-gris-medio)] rounded-lg px-3 py-2 hover:bg-[var(--color-crema)] transition-colors"
            >
              <X size={13} /> Cancelar
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

function IntegracionIA() {
  const { config, guardar, desconectar, listo } = useConfigIA();
  const [editando, setEditando] = useState(false);
  const [apiKey, setApiKey] = useState("");
  // Estado real del servidor (GEMINI_API_KEY) — la clave en sí nunca viaja
  // al navegador, solo un true/false de si el servidor tiene una configurada.
  const [conectadoServidor, setConectadoServidor] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/estrategias")
      .then((r) => r.json())
      .then((d) => setConectadoServidor(Boolean(d?.conectado)))
      .catch(() => setConectadoServidor(false));
  }, []);

  if (!listo) return null;

  const conectado = Boolean(config) || conectadoServidor === true;
  const subtitulo = config
    ? "Conectado — con tu propia clave de Gemini guardada en este navegador"
    : conectadoServidor === true
      ? "Conectado — con la clave de Gemini configurada por Sistemas"
      : conectadoServidor === null
        ? "Revisando conexión…"
        : "Sin conectar — las respuestas en Estrategias usan un respaldo simulado con tus datos";

  return (
    <Card>
      <div className="flex items-start justify-between flex-wrap gap-3">
        <CardHeader title="Google Gemini (Estrategias)" subtitle={subtitulo} />
        <Badge tono={conectado ? "verde" : "gris" as Tono}>{conectado ? "Conectado" : "Sin conectar"}</Badge>
      </div>

      {!editando ? (
        <button
          onClick={() => setEditando(true)}
          className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-terracota)] hover:underline"
        >
          <Sparkles size={13} /> {config ? "Editar mi clave" : "Usar mi propia clave"}
        </button>
      ) : (
        <div className="space-y-3 max-w-sm">
          <p className="text-[11px] text-[var(--color-gris-medio)]">
            Opcional: si el negocio ya tiene una clave de Gemini configurada por Sistemas, no hace falta que
            pongas nada acá. Solo llena esto si quieres usar TU PROPIA clave de Gemini (tu propia cuota/facturación
            en Google AI Studio) en vez de la del sistema — se guarda solo en este navegador.
          </p>
          <div>
            <label className="block text-xs font-semibold text-[var(--color-gris-medio)] mb-1">Tu clave de Gemini</label>
            <CampoContrasena value={apiKey} onChange={setApiKey} placeholder={config ? "•••••••••••••••• (ya guardada)" : "AIzaSy… o AQ…"} />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                if (!apiKey.trim()) return;
                guardar({ apiKey: apiKey.trim() });
                setApiKey("");
                setEditando(false);
              }}
              className="flex items-center gap-1.5 bg-[var(--color-terracota)] text-white text-xs font-semibold rounded-lg px-4 py-2 hover:opacity-90 transition-opacity"
            >
              <Check size={13} /> Guardar
            </button>
            {config && (
              <button
                onClick={() => { desconectar(); setEditando(false); }}
                className="text-xs font-semibold text-[var(--color-gris-medio)] rounded-lg px-3 py-2 hover:bg-[var(--color-crema)] transition-colors"
              >
                Quitar mi clave
              </button>
            )}
            <button
              onClick={() => setEditando(false)}
              className="flex items-center gap-1 text-xs font-semibold text-[var(--color-gris-medio)] rounded-lg px-3 py-2 hover:bg-[var(--color-crema)] transition-colors"
            >
              <X size={13} /> Cancelar
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
