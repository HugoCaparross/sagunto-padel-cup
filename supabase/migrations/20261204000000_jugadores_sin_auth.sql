-- Identidad deportiva independiente de Supabase Auth.
--
-- Migración aditiva: no elimina perfiles, usuarios ni modifica todavía
-- las claves foráneas existentes. Permite desplegar y verificar el nuevo
-- modelo antes de cambiar los servicios de inscripción y ranking.

create sequence if not exists public.jugadores_codigo_seq;

create table if not exists public.jugadores (
  id uuid primary key,

  nombre text not null default '',
  apellidos text not null default '',

  correo text,
  telefono text,

  codigo_jugador text not null unique
    default (
      'SPC-' ||
      lpad(
        nextval('public.jugadores_codigo_seq')::text,
        6,
        '0'
      )
    ),

  activo boolean not null default true,

  fusionado_en uuid null
    references public.jugadores(id)
    on delete restrict,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint jugadores_no_autofusion
    check (
      fusionado_en is null
      or fusionado_en <> id
    )
);

comment on table public.jugadores is
  'Identidad deportiva permanente. No depende de auth.users ni requiere cuenta de jugador.';

comment on column public.jugadores.id is
  'Conserva el UUID de perfiles para permitir migrar relaciones históricas sin cambiar identificadores.';

comment on column public.jugadores.fusionado_en is
  'Jugador canónico al que se redirige este registro cuando se resuelven duplicados.';


-- Índices de búsqueda normalizada.
-- No se impone unicidad por correo o teléfono:
-- dos jugadores pueden compartir datos de contacto.

create index if not exists jugadores_nombre_apellidos_idx
  on public.jugadores (
    lower(nombre),
    lower(apellidos)
  );

create index if not exists jugadores_correo_normalizado_idx
  on public.jugadores (
    lower(trim(correo))
  )
  where correo is not null
    and trim(correo) <> '';

create index if not exists jugadores_telefono_idx
  on public.jugadores (telefono)
  where telefono is not null
    and trim(telefono) <> '';

create index if not exists jugadores_fusionado_en_idx
  on public.jugadores (fusionado_en)
  where fusionado_en is not null;


-- Actualiza updated_at en cambios posteriores.

create or replace function public.actualizar_jugadores_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();

  return new;
end;
$$;

drop trigger if exists jugadores_actualizar_updated_at
  on public.jugadores;

create trigger jugadores_actualizar_updated_at
  before update on public.jugadores
  for each row
  execute function public.actualizar_jugadores_updated_at();


-- Copia los jugadores existentes conservando su UUID.
--
-- El nombre se conserva íntegro en nombre porque el modelo anterior
-- no separaba nombre y apellidos.
--
-- Los datos de contacto se recuperan de Auth cuando están disponibles.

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

  coalesce(
    nullif(trim(p.nombre), ''),
    'Jugador'
  ),

  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'apellidos'), ''),
    ''
  ),

  nullif(
    lower(trim(u.email)),
    ''
  ),

  nullif(
    trim(
      coalesce(
        u.phone,
        u.raw_user_meta_data ->> 'telefono'
      )
    ),
    ''
  ),

  true,

  coalesce(
    p.created_at,
    now()
  )

from public.perfiles p

left join auth.users u
  on u.id = p.id

where p.rol = 'jugador'

on conflict (id) do update set

  correo = coalesce(
    public.jugadores.correo,
    excluded.correo
  ),

  telefono = coalesce(
    public.jugadores.telefono,
    excluded.telefono
  ),

  apellidos = case
    when public.jugadores.apellidos = ''
      then excluded.apellidos
    else public.jugadores.apellidos
  end;


-- La tabla contiene datos personales:
-- RLS activado y sin lectura pública.
--
-- Las operaciones se realizarán desde servicios de servidor autorizados.

alter table public.jugadores
  enable row level security;

revoke all on public.jugadores
  from anon, authenticated;

grant select, insert, update, delete
  on public.jugadores
  to service_role;


-- La secuencia solo se utiliza desde operaciones de servidor.

revoke all on sequence public.jugadores_codigo_seq
  from public, anon, authenticated;

grant usage, select
  on sequence public.jugadores_codigo_seq
  to service_role;