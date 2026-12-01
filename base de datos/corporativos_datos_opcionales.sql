-- ============================================================================
-- Clientes corporativos: razón social, RUC y dirección pasan a ser opcionales
-- — migración de UN SOLO USO
-- ============================================================================
-- Ejecutar UNA VEZ en el SQL Editor de Supabase (se puede repetir sin
-- problema), ANTES de desplegar la versión del CRM que la usa.
--
-- Pedido del equipo de Ventas: al registrar un cliente corporativo muchas
-- veces todavía no tienen la razón social, el RUC o la dirección; lo
-- registran con el nombre del representante o de la empresa y el celular, y
-- lo completan después editándolo.
--
-- Un dato que falta se guarda como NULL (no como texto vacío): el RUC sigue
-- siendo ÚNICO cuando existe — dos empresas no pueden tener el mismo RUC —,
-- pero varias sin RUC todavía no chocan entre sí (Postgres no compara NULLs
-- en un índice único).

alter table clientes_corporativos alter column razon_social drop not null;
alter table clientes_corporativos alter column ruc drop not null;
alter table clientes_corporativos alter column direccion drop not null;
