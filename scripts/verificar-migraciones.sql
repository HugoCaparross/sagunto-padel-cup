-- Verificación de migraciones de Sagunto Padel Cup.
-- SOLO LECTURA: se ejecuta dentro de una transacción de solo lectura que termina en ROLLBACK.
-- No modifica datos ni esquema. Ejecutar en el SQL Editor de Supabase (proyecto de producción).
--
-- Un archivo de migración en el repositorio NO prueba que esté aplicado: se comprueba el
-- historial de migraciones y, además, la existencia real de cada objeto que la migración crea.

begin transaction read only;

-- ---------------------------------------------------------------
-- A. Historial de migraciones (lo registra Supabase CLI / db push).
--    Si la tabla no existe, las migraciones se aplicaron a mano: usar solo la sección B.
-- ---------------------------------------------------------------
select
  case when to_regclass('supabase_migrations.schema_migrations') is null
       then 'NO existe supabase_migrations.schema_migrations: usar sección B'
       else 'Tabla de historial presente' end as estado_historial;

select version, name
from supabase_migrations.schema_migrations
where version >= '20261125000000'
order by version;
-- Esperado: 20261125000000, 20261201000000, 20261202000000 (si se aplicaron por CLI).
-- Recuento total esperado si todo está aplicado: 25 (una por archivo de supabase/migrations).

-- ---------------------------------------------------------------
-- B. Objetos creados por cada migración pendiente.
-- ---------------------------------------------------------------

-- B1. 20261125000000_slug_perfiles
select 'B1 perfiles.slug existe' as comprobacion,
       exists (
         select 1 from information_schema.columns
         where table_schema = 'public' and table_name = 'perfiles' and column_name = 'slug'
       ) as resultado;

select 'B1 indice perfiles_slug_key existe' as comprobacion,
       exists (
         select 1 from pg_indexes
         where schemaname = 'public' and tablename = 'perfiles' and indexname = 'perfiles_slug_key'
       ) as resultado;

select 'B1 perfiles sin slug (debe ser 0)' as comprobacion,
       count(*) as resultado
from public.perfiles
where slug is null;

-- B2. 20261201000000_inscripciones_fechas
select 'B2 pruebas.inscripciones_abren_at y _cierran_at' as comprobacion,
       count(*) as columnas_encontradas
from information_schema.columns
where table_schema = 'public' and table_name = 'pruebas'
  and column_name in ('inscripciones_abren_at', 'inscripciones_cierran_at');
-- Esperado: 2

-- B3. 20261202000000_contactos_patrocinio
select 'B3 restriccion contactos_tipo_check incluye patrocinio' as comprobacion,
       pg_get_constraintdef(oid) as definicion
from pg_constraint
where conrelid = 'public.contactos'::regclass and conname = 'contactos_tipo_check';
-- Esperado: CHECK ((tipo = ANY (ARRAY['consulta', 'sugerencia', 'patrocinio'])))

-- ---------------------------------------------------------------
-- C. Pruebas existentes con fechas en junio, julio o agosto (solo lista; no se corrigen).
--    Son datos históricos: decidir caso por caso antes de cualquier cambio.
-- ---------------------------------------------------------------
select id, slug, nombre, fecha_inicio, fecha_fin
from public.pruebas
where extract(month from fecha_inicio) in (6, 7, 8)
   or extract(month from fecha_fin) in (6, 7, 8)
order by fecha_inicio;
-- Esperado: 0 filas. Si aparecen, no modificar: revisar con el organizador.

rollback;