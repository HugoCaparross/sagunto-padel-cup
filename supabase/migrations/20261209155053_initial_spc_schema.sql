-- Proposed local-only first schema. Do not deploy before owner review.
-- Pending capacity policy is represented but cannot be used for registration.

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  auth_epoch integer not null default 0 check (auth_epoch >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (length(trim(first_name)) > 0),
  last_name text not null check (length(trim(last_name)) > 0),
  public_profile boolean not null default false,
  development_record boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index players_name_idx on public.players (lower(last_name), lower(first_name));
create index players_active_idx on public.players (created_at desc) where archived_at is null;

create table public.player_contacts (
  player_id uuid primary key references public.players(id) on delete restrict,
  email text,
  phone text,
  updated_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);

create table public.legal_documents (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('terms', 'regulations', 'privacy')),
  version text not null check (length(trim(version)) > 0),
  content_sha256 text not null check (content_sha256 ~ '^[0-9a-f]{64}$'),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (kind, version)
);

create table public.player_consents (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete restrict,
  consent_type text not null check (consent_type in ('image_publication')),
  granted boolean not null,
  document_id uuid references public.legal_documents(id) on delete restrict,
  recorded_at timestamptz not null default now(),
  recorded_by uuid references public.profiles(user_id) on delete restrict,
  unique (player_id, consent_type, recorded_at)
);
create index player_consents_player_idx on public.player_consents (player_id, recorded_at desc);

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) > 0),
  description text,
  status text not null default 'draft' check (status in ('draft', 'registration_open', 'registration_closed', 'in_progress', 'completed', 'cancelled', 'archived')),
  max_pairs integer not null check (max_pairs > 0),
  registration_closes_at timestamptz,
  official_end_date date,
  minimum_rest_minutes integer check (minimum_rest_minutes is null or minimum_rest_minutes >= 0),
  published_at timestamptz,
  archived_at timestamptz,
  development_record boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'registration_open' or (registration_closes_at is not null and published_at is not null))
);
create index tournaments_status_date_idx on public.tournaments (status, official_end_date desc);

create table public.tournament_categories (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  category_code text not null check (category_code in ('1', '2', '3', '4')),
  max_pairs integer not null check (max_pairs > 0),
  capacity_mode text check (capacity_mode is null or capacity_mode in ('shared', 'separate')),
  exceptional_three_pair_approved_at timestamptz,
  exceptional_three_pair_approved_by uuid references public.profiles(user_id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'open', 'closed', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tournament_id, category_code),
  unique (id, tournament_id),
  check ((exceptional_three_pair_approved_at is null) = (exceptional_three_pair_approved_by is null))
);
create index tournament_categories_tournament_idx on public.tournament_categories (tournament_id, category_code);

create table public.tournament_modalities (
  id uuid primary key default gen_random_uuid(),
  tournament_category_id uuid not null references public.tournament_categories(id) on delete restrict,
  code text not null check (code in ('masculina', 'mixta')),
  max_pairs integer check (max_pairs is null or max_pairs > 0),
  created_at timestamptz not null default now(),
  unique (tournament_category_id, code),
  unique (id, tournament_category_id)
);

create table public.player_acceptances (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete restrict,
  legal_document_id uuid not null references public.legal_documents(id) on delete restrict,
  accepted_at timestamptz not null default now(),
  unique (player_id, legal_document_id)
);

create table public.event_pairs (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  player_low_id uuid not null references public.players(id) on delete restrict,
  player_high_id uuid not null references public.players(id) on delete restrict,
  development_record boolean not null default false,
  created_at timestamptz not null default now(),
  check (player_low_id < player_high_id),
  unique (tournament_id, player_low_id, player_high_id),
  unique (id, tournament_id)
);
create index event_pairs_tournament_idx on public.event_pairs (tournament_id);
create index event_pairs_low_player_idx on public.event_pairs (tournament_id, player_low_id);
create index event_pairs_high_player_idx on public.event_pairs (tournament_id, player_high_id);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  event_pair_id uuid not null,
  tournament_category_id uuid not null,
  tournament_modality_id uuid not null,
  status text not null default 'registered' check (status in ('registered', 'withdrawn', 'cancelled')),
  registered_at timestamptz not null default now(),
  development_record boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_pair_id),
  foreign key (event_pair_id, tournament_id) references public.event_pairs(id, tournament_id) on delete restrict,
  foreign key (tournament_category_id, tournament_id) references public.tournament_categories(id, tournament_id) on delete restrict,
  foreign key (tournament_modality_id, tournament_category_id) references public.tournament_modalities(id, tournament_category_id) on delete restrict
);
create index registrations_tournament_category_idx on public.registrations (tournament_id, tournament_category_id, status, registered_at);
create index registrations_tournament_modality_idx on public.registrations (tournament_id, tournament_modality_id, status, registered_at);

create table public.registration_acceptances (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete restrict,
  player_id uuid not null references public.players(id) on delete restrict,
  legal_document_id uuid not null references public.legal_documents(id) on delete restrict,
  accepted_at timestamptz not null,
  unique (registration_id, player_id, legal_document_id)
);
create index registration_acceptances_registration_idx on public.registration_acceptances (registration_id);

create table public.registration_events (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete restrict,
  event_type text not null check (event_type in ('created', 'category_changed', 'cancelled', 'withdrawn', 'corrected')),
  previous_values jsonb,
  new_values jsonb not null,
  reason text,
  actor_user_id uuid references public.profiles(user_id) on delete restrict,
  occurred_at timestamptz not null default now()
);

create table public.sport_format_versions (
  id uuid primary key default gen_random_uuid(),
  version integer not null unique check (version > 0),
  phase_code text not null check (phase_code in ('groups', 'elimination', 'final')),
  definition jsonb not null,
  checksum_sha256 text not null check (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(user_id) on delete restrict
);

create table public.draws (
  id uuid primary key default gen_random_uuid(),
  tournament_category_id uuid not null references public.tournament_categories(id) on delete restrict,
  code text not null check (code in ('oro', 'plata', 'bronce')),
  status text not null default 'draft' check (status in ('draft', 'published', 'closed', 'cancelled')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tournament_category_id, code)
);

create table public.phases (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid not null references public.draws(id) on delete restrict,
  format_version_id uuid references public.sport_format_versions(id) on delete restrict,
  phase_code text not null check (phase_code in ('groups', 'elimination', 'final')),
  sequence integer not null check (sequence > 0),
  created_at timestamptz not null default now(),
  unique (draw_id, sequence)
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.phases(id) on delete restrict,
  label text not null check (length(trim(label)) > 0),
  position integer not null check (position > 0),
  unique (phase_id, label),
  unique (phase_id, position)
);

create table public.group_pairs (
  group_id uuid not null references public.groups(id) on delete restrict,
  event_pair_id uuid not null references public.event_pairs(id) on delete restrict,
  position integer not null check (position > 0),
  primary key (group_id, event_pair_id),
  unique (group_id, position)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.phases(id) on delete restrict,
  group_id uuid references public.groups(id) on delete restrict,
  round_code text,
  match_number integer check (match_number is null or match_number > 0),
  status text not null default 'programado' check (status in ('programado', 'en_juego', 'finalizado', 'cancelado')),
  closure_type text check (closure_type is null or closure_type in ('normal', 'wo', 'lesion')),
  winner_event_pair_id uuid references public.event_pairs(id) on delete restrict,
  closure_reason text,
  closed_at timestamptz,
  development_record boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'finalizado') = (closure_type is not null)),
  check (status <> 'cancelado' or closure_type is null),
  check (closure_type not in ('wo', 'lesion') or closure_reason is not null)
);
create index matches_phase_idx on public.matches (phase_id, round_code, match_number);

create table public.match_sides (
  match_id uuid not null references public.matches(id) on delete restrict,
  side_code text not null check (side_code in ('a', 'b')),
  event_pair_id uuid not null references public.event_pairs(id) on delete restrict,
  primary key (match_id, side_code),
  unique (match_id, event_pair_id)
);
create index match_sides_pair_idx on public.match_sides (event_pair_id, match_id);

create table public.match_sets (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete restrict,
  set_number integer not null check (set_number > 0),
  games_a integer not null check (games_a >= 0),
  games_b integer not null check (games_b >= 0),
  tiebreak_a integer,
  tiebreak_b integer,
  unique (match_id, set_number),
  check ((tiebreak_a is null) = (tiebreak_b is null)),
  check (tiebreak_a is null or (tiebreak_a >= 0 and tiebreak_b >= 0))
);

create table public.match_participants (
  match_id uuid not null references public.matches(id) on delete restrict,
  player_id uuid not null references public.players(id) on delete restrict,
  event_pair_id uuid not null references public.event_pairs(id) on delete restrict,
  participation_status text not null check (participation_status in ('played', 'did_not_play', 'substitute_pending')),
  created_at timestamptz not null default now(),
  primary key (match_id, player_id)
);
create index match_participants_player_idx on public.match_participants (player_id, match_id);

create table public.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete restrict,
  event_type text not null check (event_type in ('result_entered', 'walkover', 'injury', 'correction', 'reopened', 'cancelled')),
  payload jsonb not null,
  reason text,
  actor_user_id uuid references public.profiles(user_id) on delete restrict,
  occurred_at timestamptz not null default now()
);
create index match_events_match_idx on public.match_events (match_id, occurred_at desc);

create table public.tournament_courts (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tournament_id, name),
  unique (id, tournament_id)
);

create table public.court_availability (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.tournament_courts(id) on delete restrict,
  available_from timestamptz not null,
  available_until timestamptz not null,
  check (available_from < available_until)
);
create index court_availability_range_idx on public.court_availability (court_id, available_from, available_until);

create table public.tournament_turns (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  ordinal integer not null check (ordinal > 0),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  check (starts_at < ends_at),
  unique (tournament_id, ordinal),
  unique (id, tournament_id)
);
create index tournament_turns_order_idx on public.tournament_turns (tournament_id, ordinal, starts_at);

create table public.match_schedule (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  match_id uuid not null unique references public.matches(id) on delete restrict,
  turn_id uuid not null,
  court_id uuid not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  check (starts_at < ends_at),
  foreign key (turn_id, tournament_id) references public.tournament_turns(id, tournament_id) on delete restrict,
  foreign key (court_id, tournament_id) references public.tournament_courts(id, tournament_id) on delete restrict
);
create index match_schedule_turn_idx on public.match_schedule (turn_id, starts_at);
create index match_schedule_court_range_idx on public.match_schedule (court_id, starts_at, ends_at);

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  address text,
  website_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  development_record boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  website_url text,
  logo_path text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  development_record boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tournament_clubs (
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  club_id uuid not null references public.clubs(id) on delete restrict,
  relation_type text not null check (relation_type in ('host', 'venue')),
  primary key (tournament_id, club_id, relation_type)
);

create table public.tournament_sponsors (
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  sponsor_id uuid not null references public.sponsors(id) on delete restrict,
  primary key (tournament_id, sponsor_id)
);

create table public.point_scales (
  id uuid primary key default gen_random_uuid(),
  version integer not null unique check (version > 0),
  status text not null check (status in ('draft', 'approved', 'retired')),
  source_sha256 text check (source_sha256 is null or source_sha256 ~ '^[0-9a-f]{64}$'),
  approved_at timestamptz,
  approved_by uuid references public.profiles(user_id) on delete restrict,
  created_at timestamptz not null default now(),
  check ((status = 'approved') = (approved_at is not null and approved_by is not null))
);

create table public.point_scale_rows (
  id uuid primary key default gen_random_uuid(),
  scale_id uuid not null references public.point_scales(id) on delete restrict,
  category_code text not null check (category_code in ('1', '2', '3', '4')),
  draw_code text not null check (draw_code in ('oro', 'plata', 'bronce')),
  position integer not null check (position > 0),
  points_per_player integer not null check (points_per_player >= 0),
  unique (scale_id, category_code, draw_code, position)
);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  source_sha256 text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
  source_version text,
  status text not null check (status in ('staged', 'validated', 'blocked', 'committed', 'failed')),
  validator_version text not null,
  created_by uuid references public.profiles(user_id) on delete restrict,
  created_at timestamptz not null default now(),
  committed_at timestamptz,
  unique (source_sha256)
);

create table public.historical_match_sources (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.import_batches(id) on delete restrict,
  source_record_id text not null,
  original_payload jsonb not null,
  source_test text,
  source_category text,
  source_phase text,
  source_format text,
  unique (batch_id, source_record_id)
);

create table public.historical_award_sources (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.import_batches(id) on delete restrict,
  source_record_id text not null,
  original_payload jsonb not null,
  source_test text,
  source_category text,
  source_pair_key text,
  source_player_1_label text,
  source_player_2_label text,
  original_points integer not null,
  unique (batch_id, source_record_id)
);

create table public.identity_candidates (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('historical_match', 'historical_award')),
  source_record_id uuid not null,
  candidate_key text not null,
  source_name text not null,
  status text not null default 'unresolved' check (status in ('unresolved', 'resolved', 'rejected')),
  created_at timestamptz not null default now(),
  unique (source_type, source_record_id, source_name)
);
create index identity_candidates_unresolved_idx on public.identity_candidates (candidate_key) where status = 'unresolved';

create table public.identity_resolutions (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null unique references public.identity_candidates(id) on delete restrict,
  player_id uuid references public.players(id) on delete restrict,
  resolution text not null check (resolution in ('same_person', 'different_person', 'unresolved')),
  evidence text not null check (length(trim(evidence)) > 0),
  resolved_by uuid not null references public.profiles(user_id) on delete restrict,
  resolved_at timestamptz not null default now(),
  check ((resolution = 'same_person') = (player_id is not null))
);

create table public.point_awards (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete restrict,
  event_pair_id uuid not null references public.event_pairs(id) on delete restrict,
  scale_row_id uuid references public.point_scale_rows(id) on delete restrict,
  source_award_id uuid unique references public.historical_award_sources(id) on delete restrict,
  position integer not null check (position > 0),
  award_date date not null,
  points_per_player integer not null check (points_per_player >= 0),
  status text not null check (status in ('draft', 'approved', 'reversed')),
  created_at timestamptz not null default now(),
  check (scale_row_id is not null or source_award_id is not null)
);
create index point_awards_pair_date_idx on public.point_awards (event_pair_id, award_date desc);

create table public.point_recipients (
  point_award_id uuid not null references public.point_awards(id) on delete restrict,
  player_id uuid not null references public.players(id) on delete restrict,
  points integer not null check (points >= 0),
  effective_date date not null,
  primary key (point_award_id, player_id)
);
create index point_recipients_player_date_idx on public.point_recipients (player_id, effective_date desc);

create table public.pair_point_contributions (
  point_award_id uuid primary key references public.point_awards(id) on delete restrict,
  event_pair_id uuid not null references public.event_pairs(id) on delete restrict,
  points integer not null check (points >= 0),
  effective_date date not null
);
create index pair_point_contributions_pair_date_idx on public.pair_point_contributions (event_pair_id, effective_date desc);

create table public.ranking_runs (
  id uuid primary key default gen_random_uuid(),
  calculated_at timestamptz not null default now(),
  as_of_date date not null,
  window_months integer not null check (window_months = 12),
  source_scale_versions integer[] not null,
  initiated_by uuid references public.profiles(user_id) on delete restrict,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.ranking_rows (
  ranking_run_id uuid not null references public.ranking_runs(id) on delete restrict,
  player_id uuid not null references public.players(id) on delete restrict,
  points integer not null check (points >= 0),
  primary key (ranking_run_id, player_id)
);
create index ranking_rows_player_idx on public.ranking_rows (player_id, ranking_run_id);

create table public.admin_memberships (
  user_id uuid primary key references public.profiles(user_id) on delete restrict,
  role text not null check (role in ('owner', 'organizer', 'results_operator', 'viewer')),
  status text not null check (status in ('active', 'suspended', 'revoked')),
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  granted_by uuid references public.profiles(user_id) on delete restrict,
  grant_reason text not null check (length(trim(grant_reason)) > 0),
  revoked_at timestamptz,
  revoked_by uuid references public.profiles(user_id) on delete restrict,
  revoke_reason text,
  updated_at timestamptz not null default now(),
  check (valid_until is null or valid_until > valid_from),
  check ((status = 'revoked') = (revoked_at is not null)),
  check ((status = 'revoked') = (revoke_reason is not null))
);
create index admin_memberships_active_idx on public.admin_memberships (role, valid_from, valid_until) where status = 'active';

create table public.bootstrap_state (
  singleton boolean primary key default true check (singleton),
  completed_at timestamptz not null,
  first_owner_id uuid not null references public.profiles(user_id) on delete restrict,
  operation_id uuid not null unique,
  local_development boolean not null default false
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_user_id uuid references public.profiles(user_id) on delete restrict,
  occurred_at timestamptz not null default now(),
  operation text not null,
  resource_type text not null,
  resource_id text not null,
  before_values jsonb,
  after_values jsonb,
  reason text,
  request_id text,
  outcome text not null default 'success' check (outcome in ('success', 'denied', 'failure'))
);
create index audit_events_resource_idx on public.audit_events (resource_type, resource_id, occurred_at desc);
create index audit_events_actor_idx on public.audit_events (actor_user_id, occurred_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array['profiles','players','tournaments','tournament_categories','registrations','draws','matches','clubs','sponsors','admin_memberships'] loop
    execute format('create trigger %I_touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()', table_name, table_name);
  end loop;
end $$;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
begin
  insert into public.profiles(user_id, display_name) values (new.id, nullif(new.raw_user_meta_data->>'display_name',''));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_auth_user();

create or replace function public.current_spc_role()
returns text language sql stable security definer set search_path = pg_catalog, public, pg_temp as $$
  select m.role
  from public.admin_memberships m
  where m.user_id = auth.uid()
    and m.status = 'active'
    and m.valid_from <= now()
    and (m.valid_until is null or m.valid_until > now())
  limit 1
$$;

create or replace function public.has_spc_permission(p_resource text, p_action text)
returns boolean language sql stable security definer set search_path = pg_catalog, public, pg_temp as $$
  select case public.current_spc_role()
    when 'owner' then p_resource in ('dashboard','users','memberships','tournaments','categories','players','player_contacts','registrations','pairs','draws','matches','schedule','results','points','ranking','clubs','sponsors','audit','history','settings')
      and p_action in ('read','create','update','archive','publish','open','close','correct','approve','export')
    when 'organizer' then
      (p_resource in ('dashboard','tournaments','categories','players','player_contacts','registrations','pairs','draws','matches','schedule','results','clubs','sponsors') and p_action in ('read','create','update','archive','publish','open','close'))
      or (p_resource in ('audit','history') and p_action = 'read')
    when 'results_operator' then
      (p_resource in ('dashboard','tournaments','categories','players','pairs','draws','matches','schedule','results') and p_action = 'read')
      or (p_resource in ('matches','results') and p_action in ('create','update'))
      or (p_resource = 'audit' and p_action = 'read')
    when 'viewer' then p_resource in ('dashboard','tournaments','categories','players','pairs','draws','matches','schedule','results','clubs','sponsors') and p_action = 'read'
    else false
  end
$$;

create or replace function public.prevent_audit_mutation()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  raise exception 'audit_events is append-only';
end;
$$;
create trigger audit_events_no_update before update or delete on public.audit_events for each row execute function public.prevent_audit_mutation();

create or replace function public.capture_audit_event()
returns trigger language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare
  old_row jsonb;
  new_row jsonb;
  target_id text;
  action text;
  reason_value text := nullif(current_setting('app.audit_reason', true), '');
  request_id_value text;
begin
  if tg_op = 'INSERT' then
    new_row := to_jsonb(new);
    target_id := coalesce(new_row->>'id', new_row->>'user_id', new_row->>'slug', new_row->>'code', new_row->>'match_id', new_row->>'event_pair_id', new_row->>'player_id', new_row->>'tournament_id');
    action := 'create';
  elsif tg_op = 'UPDATE' then
    old_row := to_jsonb(old);
    new_row := to_jsonb(new);
    target_id := coalesce(new_row->>'id', new_row->>'user_id', new_row->>'slug', new_row->>'code', new_row->>'match_id', new_row->>'event_pair_id', new_row->>'player_id', new_row->>'tournament_id');
    action := case when tg_table_name = 'tournaments' and new_row->>'status' = 'registration_open' then 'open_registrations' else 'update' end;
    if tg_table_name in ('registrations','registration_acceptances','registration_events','draws','group_pairs','matches','match_sides','match_participants','match_sets','match_events','match_schedule','tournament_turns','point_awards','point_recipients','pair_point_contributions','ranking_runs','ranking_rows','admin_memberships') and reason_value is null then
      raise exception 'A reason is required for this sensitive change';
    end if;
  else
    old_row := to_jsonb(old);
    target_id := coalesce(old_row->>'id', old_row->>'user_id', old_row->>'slug', old_row->>'code', old_row->>'match_id', old_row->>'event_pair_id', old_row->>'player_id', old_row->>'tournament_id');
    action := 'archive';
    if tg_table_name in ('registrations','registration_acceptances','registration_events','draws','group_pairs','matches','match_sides','match_participants','match_sets','match_events','match_schedule','tournament_turns','point_awards','point_recipients','pair_point_contributions','ranking_runs','ranking_rows','admin_memberships') and reason_value is null then
      raise exception 'A reason is required for this sensitive change';
    end if;
  end if;
  if tg_table_name = 'player_contacts' then
    old_row := case when old_row is null then null else jsonb_build_object('player_id', old_row->'player_id', 'email_changed', true, 'phone_changed', true) end;
    new_row := case when new_row is null then null else jsonb_build_object('player_id', new_row->'player_id', 'email_changed', true, 'phone_changed', true) end;
  end if;
  begin
    request_id_value := nullif(current_setting('request.headers', true), '')::jsonb->>'x-request-id';
  exception when others then
    request_id_value := null;
  end;
  insert into public.audit_events(actor_user_id, operation, resource_type, resource_id, before_values, after_values, reason, request_id)
  values (auth.uid(), action, tg_table_name, coalesce(target_id, 'unknown'), old_row, new_row, reason_value, request_id_value);
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array['players','player_contacts','legal_documents','player_consents','player_acceptances','tournaments','tournament_categories','tournament_modalities','event_pairs','registrations','registration_acceptances','registration_events','sport_format_versions','draws','phases','groups','group_pairs','matches','match_sides','match_sets','match_participants','match_events','tournament_courts','court_availability','tournament_turns','match_schedule','clubs','sponsors','tournament_clubs','tournament_sponsors','point_scales','point_scale_rows','import_batches','historical_match_sources','historical_award_sources','identity_candidates','identity_resolutions','point_awards','point_recipients','pair_point_contributions','ranking_runs','ranking_rows','admin_memberships'] loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.capture_audit_event()', table_name, table_name);
  end loop;
end $$;

create or replace function public.guard_event_pair_membership()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  perform 1 from public.tournaments where id = new.tournament_id for update;
  if exists (select 1 from public.players p where p.id in (new.player_low_id,new.player_high_id) and p.archived_at is not null) then
    raise exception 'Archived players cannot be added to a pair';
  end if;
  if tg_op='UPDATE' and new.tournament_id is distinct from old.tournament_id then
    raise exception 'A pair cannot be moved to another tournament';
  end if;
  if tg_op='UPDATE' and row(new.player_low_id,new.player_high_id) is distinct from row(old.player_low_id,old.player_high_id)
    and (exists (select 1 from public.registrations r where r.event_pair_id=old.id)
      or exists (select 1 from public.group_pairs gp where gp.event_pair_id=old.id)
      or exists (select 1 from public.match_sides ms where ms.event_pair_id=old.id)
      or exists (select 1 from public.point_awards pa where pa.event_pair_id=old.id)) then
    raise exception 'A pair referenced by competition history cannot change members';
  end if;
  if exists (
    select 1 from public.event_pairs p
    where p.tournament_id = new.tournament_id and p.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and (p.player_low_id in (new.player_low_id, new.player_high_id) or p.player_high_id in (new.player_low_id, new.player_high_id))
  ) then raise exception 'A player may belong to only one pair per tournament'; end if;
  return new;
end;
$$;
create trigger event_pairs_unique_players before insert or update on public.event_pairs for each row execute function public.guard_event_pair_membership();

create or replace function public.guard_player_archive()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
begin
  if new.archived_at is distinct from old.archived_at then
    if new.archived_at is not null then
      if not public.has_spc_permission('players','archive') then raise exception 'Archiving a player requires permission'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Archiving a player requires a reason'; end if;
      if exists (select 1 from public.event_pairs p where p.player_low_id=new.id or p.player_high_id=new.id)
        or exists (select 1 from public.match_participants mp where mp.player_id=new.id)
        or exists (select 1 from public.point_recipients pr where pr.player_id=new.id)
      then raise exception 'A player referenced by competition history cannot be archived'; end if;
    else
      if not public.has_spc_permission('players','correct') then raise exception 'Restoring a player requires correct permission'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Restoring a player requires a reason'; end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger players_archive_guard before update of archived_at on public.players for each row execute function public.guard_player_archive();

create or replace function public.guard_player_contact_change()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
begin
  if tg_op='UPDATE' and row(new.email,new.phone) is distinct from row(old.email,old.phone) then
    if not public.has_spc_permission('player_contacts','update') then raise exception 'Contact update requires permission'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Changing player contact requires a reason'; end if;
  end if;
  return new;
end;
$$;
create trigger player_contacts_change_guard before update on public.player_contacts for each row execute function public.guard_player_contact_change();

create or replace function public.guard_registration_acceptance()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
begin
  if not exists (
    select 1 from public.registrations r join public.event_pairs p on p.id=r.event_pair_id and p.tournament_id=r.tournament_id
    where r.id=new.registration_id and new.player_id in (p.player_low_id,p.player_high_id)
  ) then raise exception 'Acceptance player must belong to the registered pair'; end if;
  return new;
end;
$$;
create trigger registration_acceptance_pair_guard before insert or update on public.registration_acceptances for each row execute function public.guard_registration_acceptance();

create or replace function public.guard_group_pair_integrity()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
declare v_tournament_id uuid; v_category_id uuid; draw_status text;
begin
  select c.tournament_id,c.id,d.status into v_tournament_id,v_category_id,draw_status
    from public.groups g join public.phases p on p.id=g.phase_id join public.draws d on d.id=p.draw_id
    join public.tournament_categories c on c.id=d.tournament_category_id where g.id=new.group_id;
  if not found or not exists (
    select 1 from public.registrations r where r.event_pair_id=new.event_pair_id
      and r.tournament_id=v_tournament_id and r.tournament_category_id=v_category_id and r.status='registered'
  ) then raise exception 'Group pair must be registered in its draw category'; end if;
  if draw_status='published' then
    if not public.has_spc_permission('draws','correct') then raise exception 'Correct permission required to change a published draw'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Changing a published draw requires a reason'; end if;
  end if;
  return new;
end;
$$;
create trigger group_pairs_integrity before insert or update on public.group_pairs for each row execute function public.guard_group_pair_integrity();

create or replace function public.guard_match_integrity()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
declare v_tournament_id uuid;
begin
  select c.tournament_id into v_tournament_id from public.phases p join public.draws d on d.id=p.draw_id
    join public.tournament_categories c on c.id=d.tournament_category_id where p.id=new.phase_id;
  if not found then raise exception 'Match phase has no tournament'; end if;
  if new.group_id is not null and not exists (select 1 from public.groups g where g.id=new.group_id and g.phase_id=new.phase_id) then
    raise exception 'Match group must belong to its phase';
  end if;
  if exists (
    select 1 from public.match_sides s join public.event_pairs p on p.id=s.event_pair_id
    where s.match_id=new.id and p.tournament_id<>v_tournament_id
  ) then raise exception 'Match side belongs to another tournament'; end if;
  if exists (select 1 from public.match_schedule s where s.match_id=new.id and s.tournament_id<>v_tournament_id) then
    raise exception 'Match schedule belongs to another tournament';
  end if;
  return new;
end;
$$;
create trigger matches_integrity before insert or update on public.matches for each row execute function public.guard_match_integrity();

create or replace function public.guard_category_capacities()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare tournament_cap integer; other_categories integer; modality_total integer; modality_count integer;
begin
  if tg_op='UPDATE' and new.capacity_mode is distinct from old.capacity_mode then
    raise exception 'Modal capacity allocation is pending owner approval';
  end if;
  select max_pairs into tournament_cap from public.tournaments where id = new.tournament_id for update;
  if not found then raise exception 'Tournament does not exist'; end if;
  select coalesce(sum(c.max_pairs), 0) into other_categories from public.tournament_categories c
    where c.tournament_id = new.tournament_id and c.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
  if other_categories + new.max_pairs > tournament_cap then raise exception 'Category capacity total exceeds tournament capacity'; end if;
  if new.capacity_mode = 'separate' then
    select count(*), coalesce(sum(m.max_pairs),0), count(*) filter (where m.max_pairs is null)
      into modality_count, modality_total, other_categories
      from public.tournament_modalities m where m.tournament_category_id = new.id;
    if modality_count = 0 or other_categories > 0 then raise exception 'Separate capacity requires a cap for each enabled modality'; end if;
    if modality_total > new.max_pairs then raise exception 'Modality capacity total exceeds category capacity'; end if;
  elsif new.capacity_mode = 'shared' and exists (
    select 1 from public.tournament_modalities m where m.tournament_category_id = new.id and m.max_pairs is not null
  ) then
    raise exception 'Shared capacity cannot store modality-specific caps';
  end if;
  return new;
end;
$$;
create trigger tournament_categories_capacity before insert or update of max_pairs, capacity_mode on public.tournament_categories for each row execute function public.guard_category_capacities();

create or replace function public.guard_modality_capacity()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare allocation_mode text; category_cap integer; modality_total integer;
begin
  select capacity_mode, max_pairs into allocation_mode, category_cap
    from public.tournament_categories where id = new.tournament_category_id for update;
  if allocation_mode is null and new.max_pairs is not null then
    raise exception 'Modality capacity is pending owner approval';
  end if;
  if allocation_mode = 'shared' and new.max_pairs is not null then
    raise exception 'Shared capacity cannot store modality-specific caps';
  end if;
  if allocation_mode = 'separate' then
    if new.max_pairs is null then raise exception 'Separate capacity requires a cap for each enabled modality'; end if;
    select coalesce(sum(m.max_pairs),0) into modality_total from public.tournament_modalities m
      where m.tournament_category_id = new.tournament_category_id and m.id <> coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid);
    if modality_total + new.max_pairs > category_cap then raise exception 'Modality capacity total exceeds category capacity'; end if;
  end if;
  return new;
end;
$$;
create trigger tournament_modalities_capacity before insert or update of max_pairs, tournament_category_id on public.tournament_modalities for each row execute function public.guard_modality_capacity();

create or replace function public.guard_registration_capacity()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare event_status text; event_cap integer; close_at timestamptz; category_cap integer; capacity_mode text; modality_cap integer; category_used integer; modality_used integer; event_used integer;
begin
  select t.status, t.max_pairs, t.registration_closes_at, c.max_pairs, c.capacity_mode, m.max_pairs
    into event_status, event_cap, close_at, category_cap, capacity_mode, modality_cap
  from public.tournaments t
  join public.tournament_categories c on c.id = new.tournament_category_id and c.tournament_id = t.id
  join public.tournament_modalities m on m.id = new.tournament_modality_id and m.tournament_category_id = c.id
  where t.id = new.tournament_id for update of t, c;
  if not found then raise exception 'Tournament/category/modality mismatch'; end if;
  if event_status <> 'registration_open' then raise exception 'Tournament registrations are not open'; end if;
  if close_at is null or now() >= close_at then raise exception 'Registration close time is missing or has passed'; end if;
  if capacity_mode is null then raise exception 'Modal capacity allocation requires owner approval'; end if;
  select count(*) into category_used from public.registrations r where r.tournament_id = new.tournament_id and r.tournament_category_id = new.tournament_category_id and r.status = 'registered' and r.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
  select count(*) into modality_used from public.registrations r where r.tournament_id = new.tournament_id and r.tournament_modality_id = new.tournament_modality_id and r.status = 'registered' and r.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
  select count(*) into event_used from public.registrations r where r.tournament_id = new.tournament_id and r.status = 'registered' and r.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
  if category_used + 1 > category_cap then raise exception 'Category capacity reached'; end if;
  if capacity_mode = 'separate' and (modality_cap is null or modality_used + 1 > modality_cap) then raise exception 'Modality capacity missing or reached'; end if;
  if event_used + 1 > event_cap then raise exception 'Tournament capacity reached'; end if;
  return new;
end;
$$;
create trigger registrations_capacity before insert or update of status, tournament_id, tournament_category_id, tournament_modality_id on public.registrations for each row when (new.status = 'registered') execute function public.guard_registration_capacity();

create or replace function public.guard_match_closure()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare set_count integer;
begin
  if tg_op = 'UPDATE' and old.status = 'finalizado' and row(new.*) is distinct from row(old.*) then
    if not public.has_spc_permission('results','correct') then raise exception 'Result correction requires permission'; end if;
    if nullif(current_setting('app.audit_reason', true), '') is null then raise exception 'A reason is required to correct a closed result'; end if;
  end if;
  if new.status = 'cancelado' and (tg_op = 'INSERT' or old.status is distinct from new.status)
    and not public.has_spc_permission('matches','close') then raise exception 'Cancelling a match requires close permission'; end if;
  if new.status = 'cancelado' and (tg_op = 'INSERT' or old.status is distinct from new.status)
    and nullif(current_setting('app.audit_reason', true), '') is null then raise exception 'Cancelling a match requires a reason'; end if;
  if new.status = 'finalizado' then
    if tg_op = 'UPDATE' and old.status = 'finalizado' then
      -- Closed-row edits were authorized above as corrections.
      null;
    elsif not public.has_spc_permission('results','close') then
      raise exception 'Closing a result requires permission';
    end if;
    if nullif(current_setting('app.audit_reason', true), '') is null then raise exception 'A reason is required to close a result'; end if;
    select count(*) into set_count from public.match_sets where match_id = new.id;
    if new.closure_type = 'normal' and set_count = 0 then raise exception 'A normal result requires sets'; end if;
    if new.closure_type in ('wo','lesion') and set_count > 0 then raise exception 'WO and injury closures cannot invent sport scores'; end if;
    if (select count(*) from public.match_sides where match_id = new.id) <> 2 then raise exception 'A closed match requires exactly two sides'; end if;
    if new.winner_event_pair_id is not null and not exists (select 1 from public.match_sides where match_id = new.id and event_pair_id = new.winner_event_pair_id) then
      raise exception 'Winner must be one of the match sides';
    end if;
  end if;
  return new;
end;
$$;
create trigger matches_closure before insert or update on public.matches for each row execute function public.guard_match_closure();

create or replace function public.guard_match_score()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare closure text; target_match uuid; old_closure text;
begin
  target_match := case when tg_op = 'DELETE' then old.match_id else new.match_id end;
  select closure_type,status into closure,old_closure from public.matches where id = target_match for update;
  if closure in ('wo','lesion') then raise exception 'WO and injury matches cannot have fabricated set scores'; end if;
  if old_closure = 'finalizado' then
    if not public.has_spc_permission('results','correct') then raise exception 'Correct permission required to change a closed result'; end if;
    if nullif(current_setting('app.audit_reason', true), '') is null then raise exception 'A reason is required to correct a closed result'; end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
create trigger match_sets_closure before insert or update or delete on public.match_sets for each row execute function public.guard_match_score();

create or replace function public.guard_schedule_conflicts()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare turn_start timestamptz; turn_end timestamptz;
begin
  -- Serialize all schedule writes and side reassignment checks per tournament.
  perform 1 from public.tournaments where id = new.tournament_id for update;
  select starts_at, ends_at into turn_start, turn_end from public.tournament_turns where id = new.turn_id and tournament_id = new.tournament_id;
  if not found then raise exception 'Schedule turn does not belong to tournament'; end if;
  if new.starts_at < turn_start or new.ends_at > turn_end then raise exception 'Schedule must fit inside its turn'; end if;
  if exists (
    select 1 from public.match_schedule s where s.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and s.court_id = new.court_id and s.starts_at < new.ends_at and s.ends_at > new.starts_at
  ) then raise exception 'Court schedule overlaps'; end if;
  if exists (
    select 1 from public.match_schedule s
    join public.match_sides a on a.match_id = s.match_id
    join public.match_sides b on b.match_id = new.match_id and b.event_pair_id = a.event_pair_id
    where s.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and s.starts_at < new.ends_at and s.ends_at > new.starts_at
  ) then raise exception 'Pair schedule overlaps'; end if;
  if tg_op='UPDATE' and old.status='published' and row(new.*) is distinct from row(old.*) then
    if not public.has_spc_permission('schedule','correct') then raise exception 'Correct permission required to change a published schedule'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Changing a published schedule requires a reason'; end if;
  end if;
  if new.status = 'published' then
    if not public.has_spc_permission('schedule','publish') then raise exception 'Publishing a schedule requires permission'; end if;
    if tg_op='INSERT' and nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Publishing a schedule requires a reason'; end if;
    if tg_op='UPDATE' and old.status is distinct from new.status and nullif(current_setting('app.audit_reason',true),'') is null then
      raise exception 'Publishing a schedule requires a reason';
    end if;
    if (select count(*) from public.match_sides where match_id = new.match_id) <> 2 then raise exception 'A published schedule requires two match sides'; end if;
    if not exists (select 1 from public.court_availability a where a.court_id = new.court_id and a.available_from <= new.starts_at and a.available_until >= new.ends_at) then
      raise exception 'Published schedule is outside court availability';
    end if;
  end if;
  return new;
end;
$$;
create trigger match_schedule_no_conflicts before insert or update on public.match_schedule for each row execute function public.guard_schedule_conflicts();

create or replace function public.guard_match_side_integrity()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
declare target_match uuid; target_tournament uuid; pair_tournament uuid; match_status text; draw_status text;
begin
  target_match := case when tg_op = 'DELETE' then old.match_id else new.match_id end;
  select c.tournament_id,m.status,d.status into target_tournament,match_status,draw_status
    from public.matches m join public.phases p on p.id=m.phase_id
    join public.draws d on d.id=p.draw_id join public.tournament_categories c on c.id=d.tournament_category_id
    where m.id=target_match;
  if not found then raise exception 'Match has no tournament'; end if;
  perform 1 from public.tournaments where id=target_tournament for update;
  if match_status='finalizado' and (tg_op='INSERT' or tg_op='DELETE' or old is distinct from new) then
    if not public.has_spc_permission('results','correct') then raise exception 'Correct permission required to change sides of a closed match'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'A reason is required to correct a closed match'; end if;
  end if;
  if draw_status='published' then
    if not public.has_spc_permission('matches','correct') then raise exception 'Correct permission required to change sides in a published draw'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Changing sides in a published draw requires a reason'; end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;

  select tournament_id into pair_tournament from public.event_pairs where id=new.event_pair_id;
  if pair_tournament is distinct from target_tournament then raise exception 'Match sides and match must belong to the same tournament'; end if;
  if not exists (
    select 1 from public.registrations r
      join public.matches m on m.id=target_match
      join public.phases p on p.id=m.phase_id join public.draws d on d.id=p.draw_id
    where r.event_pair_id=new.event_pair_id and r.tournament_id=target_tournament and r.tournament_category_id=d.tournament_category_id and r.status='registered'
  ) then raise exception 'A match side must be a registered pair in its draw category'; end if;

  if tg_op = 'UPDATE' and old.event_pair_id is distinct from new.event_pair_id
     and exists (select 1 from public.match_participants mp where mp.match_id=target_match and mp.event_pair_id=old.event_pair_id) then
    raise exception 'Cannot replace a side while it has recorded participants';
  end if;
  if exists (
    select 1 from public.match_schedule own
    join public.match_schedule other on other.tournament_id=own.tournament_id and other.match_id<>own.match_id
      and other.starts_at < own.ends_at and other.ends_at > own.starts_at
    join public.match_sides os on os.match_id=other.match_id and os.event_pair_id=new.event_pair_id
    where own.match_id=target_match
  ) then raise exception 'Pair schedule overlaps'; end if;
  return new;
end;
$$;
create trigger match_sides_integrity before insert or update or delete on public.match_sides for each row execute function public.guard_match_side_integrity();

create or replace function public.guard_match_participant_integrity()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
declare target_tournament uuid; pair_low uuid; pair_high uuid; match_status text; draw_status text;
begin
  select c.tournament_id,m.status,d.status into target_tournament,match_status,draw_status
    from public.matches m join public.phases p on p.id=m.phase_id
    join public.draws d on d.id=p.draw_id join public.tournament_categories c on c.id=d.tournament_category_id
    where m.id=new.match_id;
  if not found then raise exception 'Match has no tournament'; end if;
  perform 1 from public.tournaments where id=target_tournament for update;
  if match_status='finalizado' then
    if not public.has_spc_permission('results','correct') then raise exception 'Correct permission required to change closed-match participants'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'A reason is required to correct closed-match participants'; end if;
  end if;
  if draw_status='published' then
    if not public.has_spc_permission('matches','correct') then raise exception 'Correct permission required to change participants in a published draw'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Changing participants in a published draw requires a reason'; end if;
  end if;
  select player_low_id,player_high_id into pair_low,pair_high from public.event_pairs
    where id=new.event_pair_id and tournament_id=target_tournament;
  if not found then raise exception 'Participant pair belongs to another tournament'; end if;
  if new.player_id not in (pair_low,pair_high) then raise exception 'Participant must be a member of the assigned pair'; end if;
  if not exists (select 1 from public.match_sides where match_id=new.match_id and event_pair_id=new.event_pair_id) then
    raise exception 'Participant pair must be assigned to the match';
  end if;
  return new;
end;
$$;
create trigger match_participants_integrity before insert or update on public.match_participants for each row execute function public.guard_match_participant_integrity();

create or replace function public.guard_turn_order()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
begin
  if tg_op = 'UPDATE' and old.tournament_id is distinct from new.tournament_id then
    perform 1 from public.tournaments where id in (old.tournament_id,new.tournament_id) order by id for update;
  else
    perform 1 from public.tournaments where id=new.tournament_id for update;
  end if;
  if exists (
    select 1 from public.tournament_turns prior where prior.tournament_id=new.tournament_id
      and prior.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid)
      and prior.ordinal<new.ordinal and prior.ends_at>new.starts_at
  ) or exists (
    select 1 from public.tournament_turns later where later.tournament_id=new.tournament_id
      and later.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid)
      and later.ordinal>new.ordinal and later.starts_at<new.ends_at
  ) then raise exception 'Turns must follow chronological ordinal order without overlap'; end if;
  if tg_op='UPDATE' and new.status='published' and old.status is distinct from new.status then
    if not public.has_spc_permission('schedule','publish') then raise exception 'Publishing a turn requires permission'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Publishing a turn requires a reason'; end if;
    if not exists (select 1 from public.match_schedule s where s.turn_id=new.id and s.status='published') then
      raise exception 'A published turn must contain at least one published schedule';
    end if;
  end if;
  if tg_op='INSERT' and new.status='published' then raise exception 'Create turns as drafts before publishing'; end if;
  if tg_op='UPDATE' and old.status='published' and new.status='draft' then
    if not public.has_spc_permission('schedule','correct') then raise exception 'Correct permission required to unpublish a turn'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'A reason is required to unpublish a turn'; end if;
  end if;
  if tg_op='UPDATE' and old.status='published' and new.status='published'
    and row(new.ordinal,new.starts_at,new.ends_at) is distinct from row(old.ordinal,old.starts_at,old.ends_at) then
    if not public.has_spc_permission('schedule','correct') then raise exception 'Correct permission required to change a published turn'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Changing a published turn requires a reason'; end if;
  end if;
  if exists (select 1 from public.match_schedule s where s.turn_id=new.id and (s.starts_at<new.starts_at or s.ends_at>new.ends_at)) then
    raise exception 'Turn interval cannot exclude an assigned match schedule';
  end if;
  return new;
end;
$$;
create trigger tournament_turn_order_insert before insert on public.tournament_turns for each row execute function public.guard_turn_order();
create trigger tournament_turn_order_update before update of tournament_id,ordinal,starts_at,ends_at,status on public.tournament_turns for each row execute function public.guard_turn_order();

create or replace function public.guard_tournament_capacity()
returns trigger language plpgsql set search_path = public, pg_temp as $$
declare category_total integer;
begin
  if new.max_pairs is distinct from old.max_pairs then
    select coalesce(sum(c.max_pairs),0) into category_total from public.tournament_categories c where c.tournament_id = new.id;
    if category_total > new.max_pairs then raise exception 'Tournament capacity is below the sum of category capacities'; end if;
  end if;
  if new.status = 'registration_open' and (new.registration_closes_at is null or new.published_at is null) then
    raise exception 'Opening registrations requires an explicit close time and a published tournament';
  end if;
  if new.status is distinct from old.status and new.status='registration_open' then
    if not public.has_spc_permission('tournaments','open') then raise exception 'Opening registrations requires permission'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Opening registrations requires a reason'; end if;
  end if;
  if new.status is distinct from old.status and new.status in ('registration_closed','completed','cancelled') then
    if not public.has_spc_permission('tournaments','close') then raise exception 'Tournament close permission required'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Closing tournament state requires a reason'; end if;
  end if;
  if new.status is distinct from old.status and new.status='archived' then
    if not public.has_spc_permission('tournaments','archive') then raise exception 'Tournament archive permission required'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Archiving a tournament requires a reason'; end if;
  end if;
  if new.published_at is distinct from old.published_at and not public.has_spc_permission('tournaments','publish') then
    raise exception 'Tournament publish permission required';
  end if;
  if new.published_at is distinct from old.published_at and nullif(current_setting('app.audit_reason',true),'') is null then
    raise exception 'Publishing a tournament requires a reason';
  end if;
  if old.published_at is not null and row(new.slug,new.name,new.description,new.max_pairs,new.registration_closes_at,new.official_end_date,new.minimum_rest_minutes)
      is distinct from row(old.slug,old.name,old.description,old.max_pairs,old.registration_closes_at,old.official_end_date,old.minimum_rest_minutes) then
    if not public.has_spc_permission('tournaments','correct') then raise exception 'Correct permission required to change a published tournament'; end if;
    if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Changing a published tournament requires a reason'; end if;
  end if;
  return new;
end;
$$;
create trigger tournaments_capacity before update on public.tournaments for each row execute function public.guard_tournament_capacity();

create or replace function public.guard_publication_status()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_table_name = 'clubs' or tg_table_name = 'sponsors' then
    if new.status = 'published' and old.status is distinct from new.status and not public.has_spc_permission(tg_table_name,'publish') then
      raise exception 'Publishing requires permission';
    end if;
    if new.status in ('published','archived') and old.status is distinct from new.status
       and nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Publishing or archiving requires a reason'; end if;
    if new.status='archived' and old.status is distinct from new.status and not public.has_spc_permission(tg_table_name,'archive') then
      raise exception 'Archiving requires permission';
    end if;
    if old.status='published' and new.status='draft' then
      if not public.has_spc_permission(tg_table_name,'correct') then raise exception 'Correct permission required to unpublish'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Unpublishing requires a reason'; end if;
    end if;
    if old.status='published' and new.status='published' and row(new.name,new.slug,new.description,new.website_url) is distinct from row(old.name,old.slug,old.description,old.website_url) then
      if not public.has_spc_permission(tg_table_name,'correct') then raise exception 'Correct permission required to edit published catalog data'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Editing published catalog data requires a reason'; end if;
    end if;
  elsif tg_table_name = 'tournament_categories' then
    if new.status = 'open' and old.status is distinct from new.status then
      if new.capacity_mode is null then raise exception 'Modal capacity allocation requires owner approval'; end if;
      if not public.has_spc_permission('categories','publish') then raise exception 'Publishing category requires permission'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Publishing a category requires a reason'; end if;
    end if;
    if new.status in ('closed','cancelled','completed') and old.status is distinct from new.status then
      if not public.has_spc_permission('categories','close') then raise exception 'Closing a category requires permission'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Closing a category requires a reason'; end if;
    end if;
    if old.status in ('open','closed','completed') and new.max_pairs is distinct from old.max_pairs then
      if not public.has_spc_permission('categories','correct') then raise exception 'Correct permission required to change a published category capacity'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Changing a published category requires a reason'; end if;
    end if;
  elsif tg_table_name = 'draws' then
    if new.status = 'published' and old.status is distinct from new.status and not public.has_spc_permission('draws','publish') then
      raise exception 'Publishing draw requires permission';
    end if;
    if new.status='published' and old.status is distinct from new.status then
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Publishing a draw requires a reason'; end if;
    end if;
    if new.status in ('closed','cancelled') and old.status is distinct from new.status then
      if not public.has_spc_permission('draws','close') then raise exception 'Closing a draw requires permission'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Closing a draw requires a reason'; end if;
    end if;
    if old.status='published' and new.status='published' and row(new.code,new.tournament_category_id) is distinct from row(old.code,old.tournament_category_id) then
      if not public.has_spc_permission('draws','correct') then raise exception 'Correct permission required to edit a published draw'; end if;
      if nullif(current_setting('app.audit_reason',true),'') is null then raise exception 'Editing a published draw requires a reason'; end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger clubs_publish_guard before update on public.clubs for each row execute function public.guard_publication_status();
create trigger sponsors_publish_guard before update on public.sponsors for each row execute function public.guard_publication_status();
create trigger categories_publish_guard before update on public.tournament_categories for each row execute function public.guard_publication_status();
create trigger draws_publish_guard before update on public.draws for each row execute function public.guard_publication_status();

create or replace function public.guard_draft_only_insert()
returns trigger language plpgsql set search_path = pg_catalog, public, pg_temp as $$
declare row_data jsonb := pg_catalog.to_jsonb(new);
begin
  if tg_table_name='tournaments' and (row_data->>'status' is distinct from 'draft' or row_data->>'published_at' is not null or row_data->>'archived_at' is not null) then
    raise exception 'Tournaments must be created as unpublished drafts';
  elsif tg_table_name='tournament_categories' and (row_data->>'status' is distinct from 'draft' or row_data->>'capacity_mode' is not null) then
    raise exception 'Categories must be created as drafts with modality allocation pending';
  elsif tg_table_name in ('clubs','sponsors') and row_data->>'status' is distinct from 'draft' then
    raise exception 'Catalog records must be created as drafts';
  elsif tg_table_name='draws' and (row_data->>'status' is distinct from 'draft' or row_data->>'published_at' is not null) then
    raise exception 'Draws must be created as drafts';
  end if;
  return new;
end;
$$;
create trigger tournaments_draft_insert before insert on public.tournaments for each row execute function public.guard_draft_only_insert();
create trigger categories_draft_insert before insert on public.tournament_categories for each row execute function public.guard_draft_only_insert();
create trigger clubs_draft_insert before insert on public.clubs for each row execute function public.guard_draft_only_insert();
create trigger sponsors_draft_insert before insert on public.sponsors for each row execute function public.guard_draft_only_insert();
create trigger draws_draft_insert before insert on public.draws for each row execute function public.guard_draft_only_insert();

create or replace view public.public_player_directory with (security_invoker = true) as
  select id, first_name, last_name from public.players where public_profile and archived_at is null;

-- Local-only account provisioning is deliberately not in a migration. See scripts/local-admin-bootstrap.mjs.

alter table public.profiles enable row level security;
alter table public.players enable row level security;
alter table public.player_contacts enable row level security;
alter table public.legal_documents enable row level security;
alter table public.player_consents enable row level security;
alter table public.player_acceptances enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_categories enable row level security;
alter table public.tournament_modalities enable row level security;
alter table public.event_pairs enable row level security;
alter table public.registrations enable row level security;
alter table public.registration_acceptances enable row level security;
alter table public.registration_events enable row level security;
alter table public.sport_format_versions enable row level security;
alter table public.draws enable row level security;
alter table public.phases enable row level security;
alter table public.groups enable row level security;
alter table public.group_pairs enable row level security;
alter table public.matches enable row level security;
alter table public.match_sides enable row level security;
alter table public.match_sets enable row level security;
alter table public.match_participants enable row level security;
alter table public.match_events enable row level security;
alter table public.tournament_courts enable row level security;
alter table public.court_availability enable row level security;
alter table public.tournament_turns enable row level security;
alter table public.match_schedule enable row level security;
alter table public.clubs enable row level security;
alter table public.sponsors enable row level security;
alter table public.tournament_clubs enable row level security;
alter table public.tournament_sponsors enable row level security;
alter table public.point_scales enable row level security;
alter table public.point_scale_rows enable row level security;
alter table public.import_batches enable row level security;
alter table public.historical_match_sources enable row level security;
alter table public.historical_award_sources enable row level security;
alter table public.identity_candidates enable row level security;
alter table public.identity_resolutions enable row level security;
alter table public.point_awards enable row level security;
alter table public.point_recipients enable row level security;
alter table public.pair_point_contributions enable row level security;
alter table public.ranking_runs enable row level security;
alter table public.ranking_rows enable row level security;
alter table public.admin_memberships enable row level security;
alter table public.bootstrap_state enable row level security;
alter table public.audit_events enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.tournaments, public.tournament_categories, public.tournament_modalities, public.clubs, public.sponsors, public.legal_documents to anon, authenticated;
grant select (id, first_name, last_name, public_profile, archived_at) on public.players to anon;
grant select on public.public_player_directory to anon, authenticated;
grant execute on function public.current_spc_role() to authenticated;
grant execute on function public.has_spc_permission(text,text) to authenticated;
revoke all on function public.current_spc_role() from public;
revoke all on function public.current_spc_role() from anon;
revoke all on function public.has_spc_permission(text,text) from public, anon;
grant execute on function public.has_spc_permission(text,text) to authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.capture_audit_event() from public, anon, authenticated;

create policy profiles_self_read on public.profiles for select to authenticated using (user_id = auth.uid() or public.has_spc_permission('users','read'));
create policy memberships_self_read on public.admin_memberships for select to authenticated using (user_id = auth.uid() or public.has_spc_permission('memberships','read'));
create policy audit_read on public.audit_events for select to authenticated using (public.has_spc_permission('audit','read'));

create policy tournaments_public_read on public.tournaments for select to anon, authenticated
  using (published_at is not null and archived_at is null and status in ('registration_open','registration_closed','in_progress','completed'));
create policy players_public_read on public.players for select to anon, authenticated
  using (public_profile and archived_at is null);
create policy legal_documents_public_read on public.legal_documents for select to anon, authenticated
  using (published_at is not null);
create policy categories_public_read on public.tournament_categories for select to anon, authenticated
  using (status in ('open','closed','completed') and exists (
    select 1 from public.tournaments t where t.id=tournament_id and t.published_at is not null and t.archived_at is null
      and t.status in ('registration_open','registration_closed','in_progress','completed')
  ));
create policy modalities_public_read on public.tournament_modalities for select to anon, authenticated
  using (exists (
    select 1
    from public.tournament_categories c
    join public.tournaments t on t.id=c.tournament_id
    where c.id=tournament_category_id
      and c.status in ('open','closed','completed')
      and t.published_at is not null
      and t.archived_at is null
      and t.status in ('registration_open','registration_closed','in_progress','completed')
  ));
create policy clubs_public_read on public.clubs for select to anon, authenticated using (status='published');
create policy sponsors_public_read on public.sponsors for select to anon, authenticated using (status='published');

create or replace function public.create_admin_player(
  p_first_name text,
  p_last_name text,
  p_email text,
  p_phone text
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare player_id uuid;
begin
  if not public.has_spc_permission('players','create') then raise exception 'Permission denied'; end if;
  if length(trim(coalesce(p_first_name,''))) = 0 or length(trim(coalesce(p_last_name,''))) = 0 then
    raise exception 'First and last names are required';
  end if;
  if nullif(trim(coalesce(p_email,'')),'') is null and nullif(trim(coalesce(p_phone,'')),'') is null then
    raise exception 'At least one contact method is required';
  end if;
  insert into public.players(first_name,last_name,development_record)
  values (trim(p_first_name),trim(p_last_name),false) returning id into player_id;
  insert into public.player_contacts(player_id,email,phone)
  values (player_id,nullif(trim(coalesce(p_email,'')),''),nullif(trim(coalesce(p_phone,'')),''));
  return player_id;
end;
$$;
revoke all on function public.create_admin_player(text,text,text,text) from public, anon;
grant execute on function public.create_admin_player(text,text,text,text) to authenticated;

create or replace function public.create_admin_category(
  p_tournament_id uuid,
  p_category_code text,
  p_max_pairs integer
) returns uuid
language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare category_id uuid;
begin
  if not public.has_spc_permission('categories','create') then raise exception 'Permission denied'; end if;
  if p_category_code not in ('1','2','3','4') then raise exception 'Unsupported category'; end if;
  if p_max_pairs is null or p_max_pairs < 1 then raise exception 'Category capacity must be positive'; end if;
  insert into public.tournament_categories(tournament_id,category_code,max_pairs,capacity_mode,status)
    values (p_tournament_id,p_category_code,p_max_pairs,null,'draft') returning id into category_id;
  insert into public.tournament_modalities(tournament_category_id,code,max_pairs)
    values (category_id,'masculina',null),(category_id,'mixta',null);
  return category_id;
end;
$$;
revoke all on function public.create_admin_category(uuid,text,integer) from public, anon;
grant execute on function public.create_admin_category(uuid,text,integer) to authenticated;

create or replace function public.archive_admin_record(p_resource text,p_id uuid,p_reason text)
returns boolean
language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare changed_rows integer;
begin
  if p_resource not in ('players','tournaments','clubs','sponsors') then raise exception 'Unsupported archive resource'; end if;
  if not public.has_spc_permission(p_resource,'archive') then raise exception 'Permission denied'; end if;
  if length(trim(coalesce(p_reason,''))) < 5 then raise exception 'An archive reason is required'; end if;
  perform pg_catalog.set_config('app.audit_reason',trim(p_reason),true);
  case p_resource
    when 'players' then
      update public.players set archived_at=pg_catalog.now() where id=p_id and archived_at is null;
    when 'tournaments' then
      update public.tournaments set status='archived',archived_at=pg_catalog.now() where id=p_id and status='draft' and archived_at is null;
    when 'clubs' then
      update public.clubs set status='archived' where id=p_id and status='draft';
    when 'sponsors' then
      update public.sponsors set status='archived' where id=p_id and status='draft';
  end case;
  get diagnostics changed_rows=row_count;
  return changed_rows=1;
end;
$$;
revoke all on function public.archive_admin_record(text,uuid,text) from public,anon;
grant execute on function public.archive_admin_record(text,uuid,text) to authenticated;

do $$
declare
  table_name text;
  resource_name text;
  policy_spec record;
begin
  for policy_spec in
    select * from (values
      ('players','players'), ('player_contacts','player_contacts'), ('legal_documents','settings'),
      ('player_consents','player_contacts'), ('player_acceptances','registrations'),
      ('tournaments','tournaments'), ('tournament_categories','categories'), ('tournament_modalities','categories'),
      ('event_pairs','pairs'), ('registrations','registrations'), ('registration_acceptances','registrations'), ('registration_events','registrations'),
      ('sport_format_versions','settings'), ('draws','draws'), ('phases','draws'), ('groups','draws'), ('group_pairs','draws'),
      ('matches','matches'), ('match_sides','matches'), ('match_sets','results'), ('match_participants','matches'), ('match_events','results'),
      ('tournament_courts','schedule'), ('court_availability','schedule'), ('tournament_turns','schedule'), ('match_schedule','schedule'),
      ('clubs','clubs'), ('tournament_clubs','clubs'), ('sponsors','sponsors'), ('tournament_sponsors','sponsors'),
      ('point_scales','points'), ('point_scale_rows','points'), ('point_awards','points'), ('point_recipients','points'), ('pair_point_contributions','points'),
      ('ranking_runs','ranking'), ('ranking_rows','ranking'), ('import_batches','history'), ('historical_match_sources','history'),
      ('historical_award_sources','history'), ('identity_candidates','history'), ('identity_resolutions','history')
    ) as mapping(table_name, resource_name)
  loop
    table_name := policy_spec.table_name;
    resource_name := policy_spec.resource_name;
    execute format('create policy %I on public.%I for select to authenticated using (public.has_spc_permission(%L, %L))', table_name || '_admin_read', table_name, resource_name, 'read');
    if table_name in ('tournaments','event_pairs','clubs','sponsors') then
      execute format('create policy %I on public.%I for insert to authenticated with check (public.has_spc_permission(%L, %L))', table_name || '_admin_create', table_name, resource_name, 'create');
    end if;
    if table_name in ('tournaments','tournament_categories','clubs','sponsors') then
      execute format('create policy %I on public.%I for update to authenticated using (public.has_spc_permission(%L, %L)) with check (public.has_spc_permission(%L, %L))', table_name || '_admin_update', table_name, resource_name, 'update', resource_name, 'update');
    end if;
  end loop;
end $$;

-- No DELETE policy is created. Historical records and audit rows are retained.
revoke insert, update, delete, truncate on public.audit_events from anon, authenticated;
revoke insert, update, delete, truncate on public.admin_memberships, public.bootstrap_state from anon, authenticated;
