-- ============================================================================
-- Clientes individuales: la fecha de nacimiento pasa a ser opcional
-- — migración de UN SOLO USO
-- ============================================================================
-- Ejecutar UNA VEZ en el SQL Editor de Supabase (se puede repetir sin
-- problema), ANTES de desplegar la versión del CRM que la usa.
--
-- Pedido de Marketing: a veces el cliente no quiere o no recuerda dar su
-- fecha de nacimiento; se registra igual y se completa después editándolo.
-- Un cliente SIN fecha no entra en Cumpleaños (no hay cuándo saludarlo).
--
-- Duplicados: la regla sigue siendo "mismo negocio + mismo celular + misma
-- fecha de nacimiento". Con NULLS NOT DISTINCT, "sin fecha" cuenta como un
-- valor más: dos clientes del mismo negocio con el mismo celular y ambos sin
-- fecha se consideran el mismo (bloqueado), igual que si tuvieran la misma
-- fecha. Sin esto, Postgres trataría cada NULL como distinto y dejaría pasar
-- repetidos sin fecha.

alter table clientes_individuales alter column fecha_nacimiento drop not null;

drop index if exists idx_clientes_individuales_negocio_celular_nacimiento;
create unique index idx_clientes_individuales_negocio_celular_nacimiento
  on clientes_individuales(negocio_id, celular, fecha_nacimiento) nulls not distinct;
