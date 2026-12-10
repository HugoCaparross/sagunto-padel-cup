-- LOCAL DEVELOPMENT DATA ONLY. Supabase CLI loads this file during local db reset.
-- No historical Sagunto Padel Cup records, real people, secrets or production users.

create or replace function public.local_bootstrap_first_owner(
  p_user_id uuid,
  p_operation_id uuid,
  p_reason text
) returns void
language plpgsql security definer set search_path = pg_catalog, public, auth, pg_temp as $$
declare
  request_claims jsonb;
  request_headers jsonb;
  confirmed_at timestamptz;
begin
  begin request_claims := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
  exception when others then request_claims := '{}'::jsonb; end;
  begin request_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then request_headers := '{}'::jsonb; end;

  if coalesce(current_setting('request.jwt.claim.role', true), request_claims->>'role') <> 'service_role' then
    raise exception 'Local bootstrap requires the local service role';
  end if;
  if coalesce(request_headers->>'host','') not in ('127.0.0.1:54321','localhost:54321') then
    raise exception 'Local bootstrap only accepts the loopback Supabase API';
  end if;
  if p_operation_id is null or length(trim(coalesce(p_reason,''))) < 20 then
    raise exception 'A unique operation id and documented reason are required';
  end if;

  lock table public.bootstrap_state in exclusive mode;
  if exists (select 1 from public.bootstrap_state where singleton)
    or exists (select 1 from public.admin_memberships where role='owner' and status='active' and (valid_until is null or valid_until > now())) then
    raise exception 'The one-time local bootstrap has already been completed';
  end if;
  select u.email_confirmed_at into confirmed_at from auth.users u where u.id=p_user_id;
  if not found or confirmed_at is null then raise exception 'The local Auth account does not exist or is not confirmed'; end if;
  if not exists (select 1 from public.profiles where user_id=p_user_id) then raise exception 'The Auth profile was not provisioned'; end if;

  insert into public.admin_memberships(user_id,role,status,grant_reason)
  values (p_user_id,'owner','active',p_reason);
  insert into public.bootstrap_state(singleton,completed_at,first_owner_id,operation_id,local_development)
  values (true,now(),p_user_id,p_operation_id,true);
  insert into public.audit_events(actor_user_id,operation,resource_type,resource_id,after_values,reason,request_id)
  values (p_user_id,'local_bootstrap','admin_memberships',p_user_id::text,
    jsonb_build_object('role','owner','local_development',true),p_reason,p_operation_id::text);
end;
$$;
revoke all on function public.local_bootstrap_first_owner(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.local_bootstrap_first_owner(uuid,uuid,text) to service_role;

insert into public.players(id,first_name,last_name,public_profile,development_record) values
  ('60000000-0000-0000-0000-000000000001','Demo','Jugador Uno',false,true),
  ('60000000-0000-0000-0000-000000000002','Demo','Jugador Dos',false,true),
  ('60000000-0000-0000-0000-000000000003','Demo','Jugador Tres',false,true),
  ('60000000-0000-0000-0000-000000000004','Demo','Jugador Cuatro',false,true)
on conflict (id) do nothing;

insert into public.tournaments(id,slug,name,description,status,max_pairs,development_record) values
  ('61000000-0000-0000-0000-000000000001','spc-local-development','SPC · Torneo de desarrollo local','Registro ficticio aislado para validar funciones del panel. No es una prueba oficial.','draft',8,true)
on conflict (id) do nothing;

insert into public.tournament_categories(id,tournament_id,category_code,max_pairs,status) values
  ('62000000-0000-0000-0000-000000000001','61000000-0000-0000-0000-000000000001','1',4,'draft'),
  ('62000000-0000-0000-0000-000000000002','61000000-0000-0000-0000-000000000001','2',4,'draft')
on conflict (id) do nothing;

insert into public.tournament_modalities(id,tournament_category_id,code) values
  ('63000000-0000-0000-0000-000000000001','62000000-0000-0000-0000-000000000001','masculina'),
  ('63000000-0000-0000-0000-000000000002','62000000-0000-0000-0000-000000000001','mixta'),
  ('63000000-0000-0000-0000-000000000003','62000000-0000-0000-0000-000000000002','masculina'),
  ('63000000-0000-0000-0000-000000000004','62000000-0000-0000-0000-000000000002','mixta')
on conflict (id) do nothing;

insert into public.event_pairs(id,tournament_id,player_low_id,player_high_id,development_record) values
  ('64000000-0000-0000-0000-000000000001','61000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000002',true),
  ('64000000-0000-0000-0000-000000000002','61000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000003','60000000-0000-0000-0000-000000000004',true)
on conflict (id) do nothing;

insert into public.clubs(id,name,slug,description,status,development_record) values
  ('65000000-0000-0000-0000-000000000001','Club de desarrollo local','club-desarrollo-local','Registro ficticio local.','draft',true)
on conflict (id) do nothing;
insert into public.sponsors(id,name,slug,description,status,development_record) values
  ('66000000-0000-0000-0000-000000000001','Patrocinador de desarrollo local','patrocinador-desarrollo-local','Registro ficticio local.','draft',true)
on conflict (id) do nothing;
