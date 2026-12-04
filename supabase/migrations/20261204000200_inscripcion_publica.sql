-- Inscripción pública de parejas sin cuenta de jugador.
-- Requiere 20261204000000_jugadores_sin_auth.sql y
-- 20261204000100_relaciones_deportivas_jugadores.sql.

alter table public.jugadores
  add column if not exists visibilidad_publica boolean not null default false;

-- Conserva la preferencia que ya existía en perfiles para los jugadores migrados.
update public.jugadores j
set visibilidad_publica = p.visibilidad_publica
from public.perfiles p
where p.id = j.id
  and p.rol = 'jugador';

alter table public.inscripciones
  add column if not exists modalidad text not null default 'masculina';

alter table public.inscripciones
  drop constraint if exists inscripciones_modalidad_check;

alter table public.inscripciones
  add constraint inscripciones_modalidad_check
  check (modalidad in ('masculina', 'femenina', 'mixta'));

-- Solo se almacena el hash SHA-256 del token.
alter table public.inscripciones
  add column if not exists retirada_token_hash text,
  add column if not exists retirada_expira_at timestamptz,
  add column if not exists retirada_usado_at timestamptz;

alter table public.inscripciones
  drop constraint if exists inscripciones_retirada_token_hash_check;

alter table public.inscripciones
  add constraint inscripciones_retirada_token_hash_check
  check (
    retirada_token_hash is null
    or retirada_token_hash ~ '^[0-9a-f]{64}$'
  );

create unique index if not exists inscripciones_retirada_token_hash_uidx
  on public.inscripciones (retirada_token_hash)
  where retirada_token_hash is not null;

create index if not exists inscripciones_retirada_expira_idx
  on public.inscripciones (retirada_expira_at)
  where retirada_token_hash is not null
    and retirada_usado_at is null;

-- Consentimientos asociados a la participación deportiva.
create table if not exists public.consentimientos_inscripcion (
  id bigint generated always as identity primary key,
  inscripcion_id uuid not null
    references public.inscripciones(id) on delete restrict,
  jugador_id uuid not null
    references public.jugadores(id) on delete restrict,
  tipo text not null
    check (tipo in (
      'privacidad',
      'mayoria_o_tutor',
      'imagen',
      'visibilidad_publica'
    )),
  concedido boolean not null,
  documento_id uuid
    references public.documentos_legales(id) on delete set null,
  registrado_at timestamptz not null default now(),
  unique (inscripcion_id, jugador_id, tipo)
);

create index if not exists consentimientos_inscripcion_jugador_idx
  on public.consentimientos_inscripcion (jugador_id, registrado_at desc);

alter table public.consentimientos_inscripcion enable row level security;

revoke all on public.consentimientos_inscripcion
  from anon, authenticated;

grant select, insert, update, delete
  on public.consentimientos_inscripcion to service_role;

grant usage, select
  on sequence public.consentimientos_inscripcion_id_seq to service_role;


-- Reutilización conservadora de jugadores.
-- No se utiliza el correo como identificador único.
-- Se exige coincidencia de nombre, apellidos y teléfono normalizado.
-- Si existen varias coincidencias, se detiene la operación.

create or replace function public.obtener_o_crear_jugador_inscripcion(
  p_nombre text,
  p_apellidos text,
  p_correo text,
  p_telefono text,
  p_visibilidad_publica boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
  v_id uuid;
  v_telefono text;
  v_nombre text;
  v_apellidos text;
begin
  v_nombre := lower(regexp_replace(trim(coalesce(p_nombre, '')), '\s+', ' ', 'g'));
  v_apellidos := lower(regexp_replace(trim(coalesce(p_apellidos, '')), '\s+', ' ', 'g'));
  v_telefono := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');

  if v_nombre = '' or v_apellidos = '' or length(v_telefono) < 9 then
    raise exception 'Completa el nombre, los apellidos y un teléfono válido';
  end if;

  select array_agg(j.id order by j.created_at asc)
    into v_ids
  from public.jugadores j
  where lower(regexp_replace(trim(j.nombre), '\s+', ' ', 'g')) = v_nombre
    and lower(regexp_replace(trim(j.apellidos), '\s+', ' ', 'g')) = v_apellidos
    and regexp_replace(coalesce(j.telefono, ''), '[^0-9]', '', 'g') = v_telefono
    and j.fusionado_en is null;

  if coalesce(cardinality(v_ids), 0) > 1 then
    raise exception
      'No hemos podido identificar de forma inequívoca a uno de los jugadores. Contacta con la organización.';
  end if;

  if coalesce(cardinality(v_ids), 0) = 1 then
    v_id := v_ids[1];

    update public.jugadores
      set correo = coalesce(
        nullif(lower(trim(p_correo)), ''),
        public.jugadores.correo
      ),
      activo = true,
      visibilidad_publica = coalesce(p_visibilidad_publica, false)
    where id = v_id;

    return v_id;
  end if;

  insert into public.jugadores (
    id,
    nombre,
    apellidos,
    correo,
    telefono,
    activo,
    visibilidad_publica
  )
  values (
    gen_random_uuid(),
    trim(p_nombre),
    trim(p_apellidos),
    nullif(lower(trim(p_correo)), ''),
    trim(p_telefono),
    true,
    coalesce(p_visibilidad_publica, false)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.obtener_o_crear_jugador_inscripcion(
  text, text, text, text, boolean
) from public, anon, authenticated;


-- Alta transaccional de una pareja completa.
create or replace function public.crear_inscripcion_publica(
  p_prueba_id uuid,
  p_categoria text,
  p_modalidad text,
  p_jugador_1_nombre text,
  p_jugador_1_apellidos text,
  p_jugador_1_correo text,
  p_jugador_1_telefono text,
  p_jugador_1_privacidad boolean,
  p_jugador_1_mayoria boolean,
  p_jugador_1_imagen boolean,
  p_jugador_1_visibilidad boolean,
  p_jugador_2_nombre text,
  p_jugador_2_apellidos text,
  p_jugador_2_correo text,
  p_jugador_2_telefono text,
  p_jugador_2_privacidad boolean,
  p_jugador_2_mayoria boolean,
  p_jugador_2_imagen boolean,
  p_jugador_2_visibilidad boolean,
  p_retirada_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prueba record;
  v_jugador_1 uuid;
  v_jugador_2 uuid;
  v_inscripcion_id uuid;
  v_estado text;
  v_expira timestamptz;
  v_documento_privacidad uuid;
begin
  if p_prueba_id is null
    or p_categoria not in ('primera', 'segunda', 'tercera', 'cuarta')
    or p_modalidad not in ('masculina', 'femenina', 'mixta')
    or p_retirada_token_hash !~ '^[0-9a-f]{64}$'
  then
    raise exception 'Los datos de inscripción no son válidos';
  end if;

  if p_jugador_1_privacidad is distinct from true
    or p_jugador_2_privacidad is distinct from true
    or p_jugador_1_mayoria is distinct from true
    or p_jugador_2_mayoria is distinct from true
  then
    raise exception 'Ambos jugadores deben aceptar la información de privacidad y confirmar mayoría de edad o autorización de su tutor';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_prueba_id::text));

  select
    p.id,
    p.estado,
    p.temporada_id,
    p.fecha_inicio,
    p.hora_inicio,
    p.inscripciones_abren_at,
    p.inscripciones_cierran_at
  into v_prueba
  from public.pruebas p
  where p.id = p_prueba_id
  for update;

  if not found then
    raise exception 'Prueba no encontrada';
  end if;

  if v_prueba.estado <> 'abierta' then
    raise exception 'Las inscripciones de esta prueba no están abiertas';
  end if;

  if v_prueba.inscripciones_abren_at is not null
    and now() < v_prueba.inscripciones_abren_at
  then
    raise exception 'El plazo de inscripción todavía no ha comenzado';
  end if;

  if v_prueba.inscripciones_cierran_at is not null
    and now() > v_prueba.inscripciones_cierran_at
  then
    raise exception 'El plazo de inscripción ha terminado';
  end if;

  if not exists (
    select 1
    from public.prueba_categorias pc
    where pc.prueba_id = p_prueba_id
      and pc.categoria = p_categoria
  ) then
    raise exception 'La categoría seleccionada no está disponible en esta prueba';
  end if;

  v_jugador_1 := public.obtener_o_crear_jugador_inscripcion(
    p_jugador_1_nombre,
    p_jugador_1_apellidos,
    p_jugador_1_correo,
    p_jugador_1_telefono,
    p_jugador_1_visibilidad
  );

  v_jugador_2 := public.obtener_o_crear_jugador_inscripcion(
    p_jugador_2_nombre,
    p_jugador_2_apellidos,
    p_jugador_2_correo,
    p_jugador_2_telefono,
    p_jugador_2_visibilidad
  );

  if v_jugador_1 = v_jugador_2 then
    raise exception 'La pareja debe estar formada por dos jugadores diferentes';
  end if;

  if exists (
    select 1
    from public.categorias_temporada ct
    where ct.temporada_id = v_prueba.temporada_id
      and ct.jugador_id in (v_jugador_1, v_jugador_2)
      and ct.categoria <> p_categoria
  ) then
    raise exception 'Uno de los jugadores tiene asignada otra categoría para esta temporada. Contacta con la organización.';
  end if;

  v_expira := (v_prueba.fecha_inicio + v_prueba.hora_inicio)
    at time zone 'Europe/Madrid';

  if v_expira <= now() then
    raise exception 'La prueba ya ha comenzado y no admite nuevas inscripciones';
  end if;

  select dl.id
    into v_documento_privacidad
  from public.documentos_legales dl
  where dl.tipo = 'privacidad'
    and dl.vigente = true
  order by dl.version desc
  limit 1;

  insert into public.inscripciones (
    prueba_id,
    categoria,
    modalidad,
    jugador_1,
    jugador_2,
    estado,
    retirada_token_hash,
    retirada_expira_at
  )
  values (
    p_prueba_id,
    p_categoria,
    p_modalidad,
    v_jugador_1,
    v_jugador_2,
    'pendiente',
    p_retirada_token_hash,
    v_expira
  )
  returning id, estado into v_inscripcion_id, v_estado;

  insert into public.consentimientos_inscripcion (
    inscripcion_id, jugador_id, tipo, concedido, documento_id
  )
  values
    (v_inscripcion_id, v_jugador_1, 'privacidad', true, v_documento_privacidad),
    (v_inscripcion_id, v_jugador_1, 'mayoria_o_tutor', true, null),
    (v_inscripcion_id, v_jugador_1, 'imagen', p_jugador_1_imagen, null),
    (v_inscripcion_id, v_jugador_1, 'visibilidad_publica', p_jugador_1_visibilidad, null),
    (v_inscripcion_id, v_jugador_2, 'privacidad', true, v_documento_privacidad),
    (v_inscripcion_id, v_jugador_2, 'mayoria_o_tutor', true, null),
    (v_inscripcion_id, v_jugador_2, 'imagen', p_jugador_2_imagen, null),
    (v_inscripcion_id, v_jugador_2, 'visibilidad_publica', p_jugador_2_visibilidad, null);

  return jsonb_build_object(
    'inscripcion_id', v_inscripcion_id,
    'estado', v_estado
  );
end;
$$;


-- Retirada mediante token de un solo uso.
create or replace function public.retirar_inscripcion_publica(
  p_retirada_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inscripcion record;
  v_inicio timestamptz;
  v_promovida uuid;
begin
  if p_retirada_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'El enlace de retirada no es válido';
  end if;

  select
    i.id,
    i.prueba_id,
    i.categoria,
    i.estado,
    i.retirada_expira_at,
    p.fecha_inicio,
    p.hora_inicio
  into v_inscripcion
  from public.inscripciones i
  join public.pruebas p on p.id = i.prueba_id
  where i.retirada_token_hash = p_retirada_token_hash
    and i.retirada_usado_at is null
  for update of i;

  if not found then
    raise exception 'El enlace ya se ha utilizado o no es válido';
  end if;

  v_inicio := (v_inscripcion.fecha_inicio + v_inscripcion.hora_inicio)
    at time zone 'Europe/Madrid';

  if now() >= v_inicio
    or v_inscripcion.retirada_expira_at is null
    or now() >= v_inscripcion.retirada_expira_at
  then
    raise exception 'El plazo para retirar esta inscripción ha terminado';
  end if;

  if v_inscripcion.estado = 'retirada' then
    raise exception 'Esta inscripción ya está retirada';
  end if;

  update public.inscripciones
  set estado = 'retirada',
      retirada_usado_at = now()
  where id = v_inscripcion.id;

  if v_inscripcion.estado in ('pendiente', 'confirmada', 'pagada_en_prueba') then
    select i.id
      into v_promovida
    from public.inscripciones i
    where i.prueba_id = v_inscripcion.prueba_id
      and i.categoria = v_inscripcion.categoria
      and i.estado = 'lista_espera'
    order by i.created_at asc
    limit 1
    for update;

    if v_promovida is not null then
      update public.inscripciones
      set estado = 'pendiente'
      where id = v_promovida;
    end if;
  end if;

  return jsonb_build_object(
    'retirada', true,
    'inscripcion_promovida', v_promovida
  );
end;
$$;

revoke all on function public.crear_inscripcion_publica(
  uuid, text, text,
  text, text, text, text, boolean, boolean, boolean, boolean,
  text, text, text, text, boolean, boolean, boolean, boolean,
  text
) from public, anon, authenticated;

grant execute on function public.crear_inscripcion_publica(
  uuid, text, text,
  text, text, text, text, boolean, boolean, boolean, boolean,
  text, text, text, text, boolean, boolean, boolean, boolean,
  text
) to service_role;

revoke all on function public.retirar_inscripcion_publica(text)
  from public, anon, authenticated;

grant execute on function public.retirar_inscripcion_publica(text)
  to service_role;

revoke insert, update, delete on public.inscripciones from anon;
revoke all on public.jugadores from anon, authenticated;