-- ============================================================================
-- Cumpleaños: filtro por región (departamento) — migración de UN SOLO USO
-- ============================================================================
-- Ejecutar UNA VEZ en el SQL Editor de Supabase (se puede repetir sin
-- problema), ANTES de desplegar la versión del CRM que la usa.
--
-- Qué hace: el módulo Cumpleaños (y todo lo que cuenta cumpleaños: tarjetas
-- del Panel Principal, saludo automático, Estrategias) solo considera a los
-- clientes de las regiones elegidas para cada negocio. Por defecto, solo la
-- región Ayacucho — el negocio no saluda a un cliente que vive en Cusco o
-- Lima. Un cliente SIN región registrada se cuenta como Ayacucho.
--
-- Una fila por negocio. Si un negocio no tiene fila, el CRM usa el valor por
-- defecto (solo Ayacucho). Ventas (su negocio) y Gerencial (cualquiera) lo
-- cambian desde Configuración.
--   todas = true          → todos los clientes, sin importar la región.
--   todas = false         → solo los de `departamentos` (al menos uno).

create table if not exists filtro_region_cumpleanos (
  negocio_id text primary key references negocios(id),
  todas boolean not null default false,
  departamentos text[] not null default array['Ayacucho'],
  actualizado_en timestamptz not null default now(),
  constraint filtro_region_cumpleanos_no_vacio check (todas or cardinality(departamentos) > 0)
);

alter table filtro_region_cumpleanos enable row level security;
drop policy if exists "permitir todo (prototipo)" on filtro_region_cumpleanos;
create policy "permitir todo (prototipo)" on filtro_region_cumpleanos
  for all using (true) with check (true);

-- Tiempo real: que un cambio hecho por Ventas se vea al toque en otra sesión.
do $$
begin
  alter publication supabase_realtime add table filtro_region_cumpleanos;
exception when duplicate_object then null;
end $$;
