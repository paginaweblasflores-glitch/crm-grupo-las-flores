-- ============================================================================
-- CRM Grupo Las Flores — esquema de base de datos (Supabase / PostgreSQL)
-- ============================================================================
-- Refleja los tipos de src/lib/types.ts. Cubre todo el sistema salvo
-- Mensajería (el chat de WhatsApp sigue simulado a propósito — es el
-- simulacro de la futura API de WhatsApp Business, no data que deba vivir
-- acá todavía).
--
-- Cómo ejecutar: pega este archivo completo en Supabase → SQL Editor → Run.
-- Después corre seed.sql (aparte) para cargar los datos de prueba.
--
-- Seguridad: cada tabla (salvo usuario_credenciales, ver más abajo) tiene
-- RLS (Row Level Security) activado con una política abierta ("permitir
-- todo") para que la app pueda leer/escribir directo con la llave "anon"
-- sin backend propio. La única tabla realmente sensible — las contraseñas —
-- quedó aparte en usuario_credenciales, totalmente cerrada incluso a esa
-- llave pública (ver más abajo y src/app/api/auth, src/app/api/usuarios).
-- El resto (clientes, campañas, festividades, etc.) sigue con la política
-- abierta: cualquiera con la llave "anon" (visible en el propio código de
-- la página, por diseño de Supabase) puede leer/escribir esas tablas sin
-- pasar por el login del CRM. Es un riesgo real, no solo teórico, y sigue
-- pendiente de una limitación de fondo (Supabase Auth + políticas RLS por
-- rol, o mover cada lectura/escritura detrás de una ruta de servidor) antes
-- de que esto deje de ser "nadie fuera del equipo conoce la URL" como única
-- defensa.
-- ============================================================================

-- --- Negocios (las 3 sedes del grupo) ---------------------------------------
-- "todas" (vista consolidada de Dirección/Gerencial) es un valor de UI, no
-- una fila real acá.
create table negocios (
  id text primary key,                    -- 'las-flores' | 'umaru' | 'mamina'
  nombre text not null,
  tipo text not null check (tipo in ('restaurante', 'hotel', 'restobar')),
  operando boolean not null default true,
  color_acento text not null,
  descripcion_estado text
);

-- --- Usuarios (cuentas del sistema) -----------------------------------------
-- Cuentas de ÁREA/CARGO, no de persona (excepto Gerente General, que además
-- guarda nombre_real). NO lleva contraseña — ese dato vive aparte, ya como
-- hash, en usuario_credenciales (ver más abajo), una tabla separada y
-- cerrada incluso a la llave pública. Login real vía Supabase Auth queda
-- como mejora futura; por ahora la autenticación es propia (ver
-- src/app/api/auth), contra este par de tablas.
create table usuarios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  nombre_real text,
  cargo text not null,
  rol_tipo text not null check (rol_tipo in ('direccion', 'gerencial', 'ventas', 'administracion')),
  rol_label text not null,
  iniciales text not null,
  usuario text not null unique,           -- usuario de acceso (login)
  negocio_id text not null references negocios(id),
  creado_por uuid references usuarios(id),
  creado_en timestamptz not null default now()
);

-- Contraseñas — tabla aparte a propósito, para poder cerrarla del todo (ni
-- siquiera la llave pública "anon" puede leerla o escribirla, y no está en
-- la publicación de tiempo real) sin afectar en nada a "usuarios", que sí
-- sigue siendo de lectura pública (nombre, cargo, rol — nada sensible) y
-- sigue transmitiendo cambios en vivo normalmente.
create table usuario_credenciales (
  usuario_id uuid primary key references usuarios(id) on delete cascade,
  contrasena_hash text not null,
  actualizada_en timestamptz not null default now()
);
alter table usuario_credenciales enable row level security;
-- Sin ninguna policy "permitir": sin políticas, RLS deniega todo por
-- defecto. Se refuerza revocando además cualquier permiso de tabla a los
-- roles públicos — solo la llave de servicio (que nunca llega al
-- navegador) puede tocar esta tabla.
revoke all on usuario_credenciales from anon, authenticated;

-- --- Clientes individuales ---------------------------------------------------
create table clientes_individuales (
  id uuid primary key default gen_random_uuid(),
  negocio_id text not null references negocios(id),
  numero integer not null,
  fecha_registro date not null default current_date,
  nombres text not null,
  apellidos text not null,
  fecha_nacimiento date,                  -- opcional (pedido de Marketing): sin fecha no entra en Cumpleaños
  -- El celular solo NO es único a propósito: dos clientes distintos pueden
  -- compartir un mismo celular de verdad (un teléfono familiar/de la casa) —
  -- pasó con datos reales. Lo que identifica a "el mismo cliente" es celular +
  -- fecha de nacimiento JUNTOS, dentro del mismo negocio (Las Flores y Umaru
  -- son negocios separados: la misma persona puede ser cliente de los dos).
  -- La app lo valida en el formulario (ver clientes/page.tsx y
  -- NuevoClienteForm.tsx) y la base lo garantiza con el índice único
  -- idx_clientes_individuales_negocio_celular_nacimiento (más abajo), que
  -- también cubre a las integraciones automáticas (web, sorteos).
  celular text not null,
  -- Procedencia en cascada Departamento → Provincia → Distrito. Sin campo de
  -- país: el negocio solo atiende clientes de Perú (decisión de Mijael).
  -- Solo departamento es obligatorio de verdad; el resto queda en '' cuando
  -- no aplica (cliente fuera de Ayacucho/Huamanga).
  departamento text not null default '',
  provincia text not null default '',
  distrito text not null default '',
  -- 'crm' = registrado desde el formulario (presencial). 'web' = llegó por la
  -- web pública del negocio (POST /api/clientes/webhook). 'sorteo' = llegó
  -- por el sistema de sorteos (POST /api/clientes/webhook-sorteo) — en ese
  -- caso lleva además de qué sorteo vino (sorteo_slug / sorteo_nombre).
  origen text not null default 'crm' check (origen in ('crm', 'web', 'sorteo')),
  sorteo_slug text,
  sorteo_nombre text,
  constraint clientes_individuales_sorteo_coherente check ((origen = 'sorteo') = (sorteo_slug is not null)),
  registrado_por uuid references usuarios(id),
  tipo_documento text check (tipo_documento in ('DNI', 'Carné de extranjería', 'Pasaporte')),
  numero_documento text,
  email text,
  genero text check (genero in ('Femenino', 'Masculino')),
  acepta_comunicaciones boolean not null default true,
  creado_en timestamptz not null default now()
);
create index idx_clientes_individuales_negocio on clientes_individuales(negocio_id);
create index idx_clientes_individuales_sorteo on clientes_individuales(sorteo_slug) where sorteo_slug is not null;
-- NULLS NOT DISTINCT: "sin fecha" cuenta como un valor más (mismo celular y ambos sin fecha = repetido).
create unique index idx_clientes_individuales_negocio_celular_nacimiento on clientes_individuales(negocio_id, celular, fecha_nacimiento) nulls not distinct;

-- --- Clientes corporativos ----------------------------------------------------
create table clientes_corporativos (
  id uuid primary key default gen_random_uuid(),
  negocio_id text not null references negocios(id),
  numero integer not null,
  fecha_registro date not null default current_date,
  -- Razón social, RUC y dirección son opcionales: Ventas registra con el
  -- nombre del representante o empresa + celular y los completa después.
  -- El RUC sigue siendo único cuando existe (varios NULL no chocan).
  razon_social text,
  ruc text unique,
  direccion text,
  celular text not null unique,           -- del representante: es a quien Ventas contacta
  fecha_aniversario date,
  nombre_representante text not null,
  cargo_representante text not null default 'Gerente General',
  departamento text not null default '',
  provincia text not null default '',
  distrito text not null default '',
  registrado_por uuid references usuarios(id),
  acepta_comunicaciones boolean not null default true,
  creado_en timestamptz not null default now()
);
create index idx_clientes_corporativos_negocio on clientes_corporativos(negocio_id);

-- --- Días festivos y fechas comerciales ---------------------------------------
create table festividades (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  mes_dia text not null check (mes_dia ~ '^\d{2}-\d{2}$'),  -- 'MM-DD', se repite cada año
  tipo text not null check (tipo in ('religioso', 'civico', 'comercial')),
  -- alcanza_todas = true → todas las sedes. false → solo las de negocio_ids.
  alcanza_todas boolean not null default true,
  negocio_ids text[],
  descripcion text
);

-- --- Campañas (mensajes masivos por WhatsApp) ---------------------------------
create table campanas (
  id uuid primary key default gen_random_uuid(),
  alcanza_todas boolean not null default false,
  negocio_ids text[],                     -- sedes a las que llega, si no es "todas"
  nombre text not null,
  publico text not null check (publico in ('todos', 'natural', 'corporativo')),
  mensaje text not null,
  estado text not null default 'borrador' check (estado in ('borrador', 'aprobada')),
  creada_en date not null default current_date,
  aprobada_en date,
  clientes_objetivo uuid[],               -- congelado al aprobar
  contactados uuid[] not null default '{}',
  registrado_por uuid references usuarios(id),
  festividad_id uuid references festividades(id),
  creado_en timestamptz not null default now()
);

-- --- Seguimiento de cumpleaños -------------------------------------------------
-- cliente_id es polimórfico (individual o corporativo, ver cliente_tipo) —
-- por eso no lleva foreign key directa; la app resuelve contra la tabla que
-- corresponda según cliente_tipo.
create table seguimiento_cumpleanos (
  id uuid primary key default gen_random_uuid(),
  negocio_id text not null references negocios(id),
  cliente_id uuid not null,
  cliente_tipo text not null default 'individual' check (cliente_tipo in ('individual', 'corporativo')),
  nombre text not null,
  fecha_cumple date not null,
  celular text not null,
  -- Estado lo marca el sistema solo (AutoEnvioCumpleanos), nunca a mano.
  saludo_enviado boolean not null default false,
  -- Hora real (con hora) en que se mandó el saludo — la usa el chat de
  -- Mensajería para mostrar el mensaje con su hora verdadera, en vez de
  -- fabricar una fecha relativa inventada.
  saludo_enviado_en timestamptz,
  -- Reservación la actualiza Ventas a mano después de hablar con el cliente.
  reservacion text not null default 'pendiente' check (reservacion in ('si', 'no', 'pendiente')),
  -- Personalización del saludo para ESTE cliente — si son null, se usa la
  -- plantilla/hora general del negocio (config_saludo_cumpleanos).
  mensaje_personalizado text,
  hora_personalizada text,
  creado_en timestamptz not null default now()
);
create index idx_seguimiento_negocio on seguimiento_cumpleanos(negocio_id);
create index idx_seguimiento_cliente on seguimiento_cumpleanos(cliente_id);

-- --- Aprobación mensual del envío automático de cumpleaños --------------------
-- Se reinicia sola cada mes calendario (la llave es negocio + año + mes) —
-- aprobar agosto no aprueba septiembre. Sin esta aprobación, el saludo
-- automático no se manda aunque hoy sea el cumpleaños de alguien.
create table aprobacion_cumpleanos_mes (
  negocio_id text not null references negocios(id),
  anio integer not null,
  mes integer not null check (mes between 1 and 12),
  aprobado boolean not null default false,
  aprobado_en timestamptz,
  primary key (negocio_id, anio, mes)
);

-- --- Configuración general del saludo automático de cumpleaños ----------------
-- Plantilla + hora que se aplican a todos los clientes de un negocio, salvo
-- que un cliente tenga su propia personalización (ver seguimiento_cumpleanos).
create table config_saludo_cumpleanos (
  negocio_id text primary key references negocios(id),
  mensaje text not null,
  hora text not null default '09:00'      -- 'HH:mm'
);

-- --- Cumpleaños: filtro por región (departamento) -------------------------------
-- Solo los clientes de estas regiones entran en Cumpleaños (lista, saludo
-- automático, conteos). Sin fila para un negocio, el CRM usa solo
-- 'Ayacucho'. Un cliente sin región registrada cuenta como Ayacucho.
-- Lo cambian Ventas (su negocio) y Gerencial desde Configuración.
create table filtro_region_cumpleanos (
  negocio_id text primary key references negocios(id),
  todas boolean not null default false,
  departamentos text[] not null default array['Ayacucho'],
  actualizado_en timestamptz not null default now(),
  constraint filtro_region_cumpleanos_no_vacio check (todas or cardinality(departamentos) > 0)
);

-- --- Mensajería real (chat de Mensajería) --------------------------------------
-- Reemplaza el chat que antes se guardaba solo en localStorage del
-- navegador — cada mensaje (saludo de cumpleaños, campaña, o escrito a mano
-- en Mensajería) es ahora una fila real, la misma para cualquier
-- dispositivo/sesión que la vea. cliente_id es polimórfico, igual que
-- seguimiento_cumpleanos (sin foreign key directa).
create table mensajes (
  id uuid primary key default gen_random_uuid(),
  negocio_id text not null references negocios(id),
  cliente_id uuid not null,
  cliente_tipo text not null default 'individual' check (cliente_tipo in ('individual', 'corporativo')),
  de text not null check (de in ('negocio', 'cliente')),
  texto text not null,
  -- De dónde vino — solo para trazabilidad/depuración, nunca se muestra al
  -- cliente. origen_id es el id del seguimiento o la campaña que lo generó
  -- (null si "manual", escrito a mano desde Mensajería).
  origen text not null check (origen in ('cumpleanos', 'campana', 'manual')),
  origen_id uuid,
  creado_en timestamptz not null default now()
);
create index idx_mensajes_cliente on mensajes(cliente_id, creado_en desc);
create index idx_mensajes_negocio on mensajes(negocio_id, creado_en desc);
-- Evita mandar el mismo saludo/campaña dos veces al mismo cliente si dos
-- sesiones disparan el mismo envío casi al mismo tiempo.
create unique index idx_mensajes_origen_unico on mensajes(cliente_id, origen, origen_id) where origen_id is not null;

-- ============================================================================
-- Row Level Security — abierto para el prototipo (ver nota de seguridad arriba)
-- ============================================================================
alter table negocios enable row level security;
alter table usuarios enable row level security;
alter table clientes_individuales enable row level security;
alter table clientes_corporativos enable row level security;
alter table festividades enable row level security;
alter table campanas enable row level security;
alter table seguimiento_cumpleanos enable row level security;
alter table aprobacion_cumpleanos_mes enable row level security;
alter table config_saludo_cumpleanos enable row level security;
alter table filtro_region_cumpleanos enable row level security;
alter table mensajes enable row level security;

create policy "permitir todo (prototipo)" on negocios for all using (true) with check (true);
-- usuarios: SOLO lectura para la llave pública (nombre, cargo, rol —
-- ninguna contraseña, esa ya vive aparte en usuario_credenciales, sin
-- ninguna policy). Crear/editar/eliminar una cuenta ahora pasa siempre por
-- el servidor (src/app/api/usuarios, con la llave de servicio), que además
-- valida que quien lo pide sea Gerencial — si la llave anon también
-- pudiera escribir acá, cualquiera con esa llave podría crear una cuenta o
-- cambiarle el rol a una existente sin pasar por esa validación.
create policy "lectura publica" on usuarios for select using (true);
create policy "permitir todo (prototipo)" on clientes_individuales for all using (true) with check (true);
create policy "permitir todo (prototipo)" on clientes_corporativos for all using (true) with check (true);
create policy "permitir todo (prototipo)" on festividades for all using (true) with check (true);
create policy "permitir todo (prototipo)" on campanas for all using (true) with check (true);
create policy "permitir todo (prototipo)" on seguimiento_cumpleanos for all using (true) with check (true);
create policy "permitir todo (prototipo)" on aprobacion_cumpleanos_mes for all using (true) with check (true);
create policy "permitir todo (prototipo)" on config_saludo_cumpleanos for all using (true) with check (true);
create policy "permitir todo (prototipo)" on filtro_region_cumpleanos for all using (true) with check (true);
create policy "permitir todo (prototipo)" on mensajes for all using (true) with check (true);

-- ============================================================================
-- Tiempo real (Supabase Realtime) — sin esto, un cambio hecho en una sesión
-- (ej. Ventas Uno registra un cliente) no se refleja en las demás sesiones
-- abiertas (ej. Gerente General) hasta que alguien recarga la página a mano.
-- Con esto, cada mutación (crear/editar/eliminar) se transmite al toque a
-- toda pestaña/sesión que tenga el CRM abierto — ver suscribirCambios() en
-- src/lib/db.ts, que es quien recibe estos eventos del lado de la app.
-- ============================================================================
alter publication supabase_realtime add table usuarios;
alter publication supabase_realtime add table clientes_individuales;
alter publication supabase_realtime add table clientes_corporativos;
alter publication supabase_realtime add table campanas;
alter publication supabase_realtime add table festividades;
alter publication supabase_realtime add table seguimiento_cumpleanos;
alter publication supabase_realtime add table config_saludo_cumpleanos;
alter publication supabase_realtime add table filtro_region_cumpleanos;
alter publication supabase_realtime add table aprobacion_cumpleanos_mes;
alter publication supabase_realtime add table mensajes;
