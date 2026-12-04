-- Migra las relaciones deportivas desde perfiles (identidad de acceso)
-- hacia jugadores (identidad deportiva independiente de Auth).
--
-- Conserva los UUID existentes y los registros históricos. Las referencias
-- administrativas (auditoria.usuario_id, noticias.autor_id, contactos.perfil_id,
-- propuestas_categoria.resuelta_por y consentimientos.perfil_id) permanecen
-- vinculadas a perfiles porque representan acciones/cuentas de organización
-- o consentimientos históricos del modelo anterior.

-- 1. Completar jugadores con cualquier perfil referenciado por datos deportivos.
-- Esto cubre históricos aunque el rol del perfil no sea 'jugador'.
insert into public.jugadores (
  id,
  nombre,
  apellidos,
  correo,
  telefono,
  activo,
  created_at
)
select
  p.id,
  coalesce(nullif(trim(p.nombre), ''), 'Jugador'),
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'apellidos'), ''), ''),
  nullif(lower(trim(u.email)), ''),
  nullif(trim(coalesce(u.phone, u.raw_user_meta_data ->> 'telefono')), ''),
  true,
  coalesce(p.created_at, now())
from public.perfiles p
left join auth.users u on u.id = p.id
where p.id in (
  select jugador_1 from public.inscripciones
  union
  select jugador_2 from public.inscripciones where jugador_2 is not null
  union
  select jugador_id from public.puntos_prueba where jugador_id is not null
  union
  select jugador_id from public.propuestas_categoria
  union
  select jugador_id from public.categorias_temporada
)
on conflict (id) do nothing;

-- 2. Abortar antes de tocar claves foráneas si hay referencias sin identidad
-- deportiva. Así la migración no pierde ni altera datos existentes.
do $$
declare
  v_faltantes text;
begin
  select string_agg(x.id::text, ', ')
    into v_faltantes
  from (
    select jugador_1 as id from public.inscripciones
    union
    select jugador_2 as id from public.inscripciones where jugador_2 is not null
    union
    select jugador_id as id from public.puntos_prueba where jugador_id is not null
    union
    select jugador_id as id from public.propuestas_categoria
    union
    select jugador_id as id from public.categorias_temporada
  ) x
  left join public.jugadores j on j.id = x.id
  where j.id is null;

  if v_faltantes is not null then
    raise exception
      'No se puede migrar: hay UUID deportivos sin correspondencia en public.jugadores: %',
      v_faltantes;
  end if;
end;
$$;

-- 3. Eliminar únicamente las FK que conectan las columnas deportivas
-- indicadas con perfiles. Los nombres se descubren desde pg_constraint:
-- no se presupone que Supabase haya conservado nombres concretos.
do $$
declare
  r record;
begin
  for r in
    select
      c.conrelid::regclass as tabla,
      c.conname as nombre_constraint
    from pg_constraint c
    join pg_attribute a
      on a.attrelid = c.conrelid
     and a.attnum = any(c.conkey)
    where c.contype = 'f'
      and c.confrelid = 'public.perfiles'::regclass
      and (
        (c.conrelid = 'public.inscripciones'::regclass and a.attname in ('jugador_1', 'jugador_2'))
        or (c.conrelid = 'public.puntos_prueba'::regclass and a.attname = 'jugador_id')
        or (c.conrelid = 'public.propuestas_categoria'::regclass and a.attname = 'jugador_id')
        or (c.conrelid = 'public.categorias_temporada'::regclass and a.attname = 'jugador_id')
      )
  loop
    execute format(
      'alter table %s drop constraint %I',
      r.tabla,
      r.nombre_constraint
    );
  end loop;
end;
$$;

-- 4. Crear las nuevas relaciones con ON DELETE RESTRICT para proteger
-- históricos deportivos. La baja lógica se gestiona con jugadores.activo.
alter table public.inscripciones
  add constraint inscripciones_jugador_1_jugadores_fkey
    foreign key (jugador_1) references public.jugadores(id)
    on delete restrict not valid,
  add constraint inscripciones_jugador_2_jugadores_fkey
    foreign key (jugador_2) references public.jugadores(id)
    on delete restrict not valid;

alter table public.puntos_prueba
  add constraint puntos_prueba_jugador_jugadores_fkey
    foreign key (jugador_id) references public.jugadores(id)
    on delete restrict not valid;

alter table public.propuestas_categoria
  add constraint propuestas_categoria_jugador_jugadores_fkey
    foreign key (jugador_id) references public.jugadores(id)
    on delete restrict not valid;

alter table public.categorias_temporada
  add constraint categorias_temporada_jugador_jugadores_fkey
    foreign key (jugador_id) references public.jugadores(id)
    on delete restrict not valid;

alter table public.inscripciones
  validate constraint inscripciones_jugador_1_jugadores_fkey;
alter table public.inscripciones
  validate constraint inscripciones_jugador_2_jugadores_fkey;
alter table public.puntos_prueba
  validate constraint puntos_prueba_jugador_jugadores_fkey;
alter table public.propuestas_categoria
  validate constraint propuestas_categoria_jugador_jugadores_fkey;
alter table public.categorias_temporada
  validate constraint categorias_temporada_jugador_jugadores_fkey;

-- Índices útiles para consultas de temporada y ranking sobre el nuevo modelo.
create index if not exists puntos_prueba_jugador_fecha_idx
  on public.puntos_prueba (jugador_id, fecha desc);

create index if not exists inscripciones_jugadores_prueba_idx
  on public.inscripciones (prueba_id, jugador_1, jugador_2)
  where estado <> 'retirada';