import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const migrationUrl = new URL("../supabase/migrations/20261209155053_initial_spc_schema.sql", import.meta.url);

async function createDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (
      id uuid primary key,
      email text,
      raw_user_meta_data jsonb not null default '{}'::jsonb
    );
    create function auth.uid() returns uuid language sql stable as $$
      select coalesce(
        nullif(current_setting('request.jwt.claim.sub', true), '')::uuid,
        (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid
      )
    $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `);
  const migration = await readFile(migrationUrl, "utf8");
  await db.exec(migration);
  return db;
}

test("Supabase migration applies to PostgreSQL and enforces core integrity", async () => {
  const db = await createDatabase();
  try {
    const tables = await db.query(`
      select count(*)::int as count from information_schema.tables
      where table_schema='public' and table_type='BASE TABLE'
    `);
    assert(tables.rows[0].count >= 40);

    const playerOne = "00000000-0000-0000-0000-000000000001";
    const playerTwo = "00000000-0000-0000-0000-000000000002";
    const tournament = "10000000-0000-0000-0000-000000000001";
    const category = "20000000-0000-0000-0000-000000000001";
    const modality = "30000000-0000-0000-0000-000000000001";
    const pair = "40000000-0000-0000-0000-000000000001";

    await db.query("insert into public.players(id,first_name,last_name,development_record) values ($1,'Test','One',true),($2,'Test','Two',true)", [playerOne, playerTwo]);
    await db.query(`insert into public.tournaments(id,slug,name,max_pairs,status,registration_closes_at,published_at,development_record)
      values ($1,'local-test','Local test only',4,'registration_open',now()+interval '1 day',now(),true)`, [tournament]);
    await db.query(`insert into public.tournament_categories(id,tournament_id,category_code,max_pairs,status)
      values ($1,$2,'1',4,'open')`, [category, tournament]);
    await db.query(`insert into public.tournament_modalities(id,tournament_category_id,code)
      values ($1,$2,'masculina')`, [modality, category]);
    await db.query(`insert into public.event_pairs(id,tournament_id,player_low_id,player_high_id,development_record)
      values ($1,$2,$3,$4,true)`, [pair, tournament, playerOne, playerTwo]);

    await assert.rejects(
      db.query(`insert into public.registrations(tournament_id,event_pair_id,tournament_category_id,tournament_modality_id,development_record)
        values ($1,$2,$3,$4,true)`, [tournament, pair, category, modality]),
      /Modal capacity allocation requires owner approval/,
    );
    await assert.rejects(
      db.query(`insert into public.event_pairs(tournament_id,player_low_id,player_high_id)
        values ($1,$2,'00000000-0000-0000-0000-000000000003')`, [tournament, playerOne]),
      /only one pair per tournament/,
    );

    const audit = await db.query("select count(*)::int as count from public.audit_events where resource_type in ('players','tournaments','tournament_categories','tournament_modalities','event_pairs')");
    assert(audit.rows[0].count >= 5, "insert trigger writes audit events");
    await assert.rejects(db.exec("update public.audit_events set operation='tampered'"), /append-only/);
  } finally {
    await db.close();
  }
});

test("migration defaults to deny and keeps private player contacts out of public access", async () => {
  const db = await createDatabase();
  try {
    await db.query(`insert into public.players(first_name,last_name,public_profile) values ('Private','Player',false),('Public','Player',true)`);
    const privateId = await db.query("select id from public.players where first_name='Private'");
    await db.query("insert into public.player_contacts(player_id,email) values ($1,'private-address@example.invalid')", [privateId.rows[0].id]);
    const contactAudit = await db.query("select before_values,after_values from public.audit_events where resource_type='player_contacts'");
    assert.equal(JSON.stringify(contactAudit.rows).includes('private-address@example.invalid'), false, 'audit omits contact values');

    await db.exec("set role anon");
    await assert.rejects(db.query("select * from public.players"), /permission denied|row-level security/i);
    await assert.rejects(db.query("select * from public.player_contacts"), /permission denied|row-level security/i);
    const publicPlayers = await db.query("select first_name, last_name from public.public_player_directory");
    assert.deepEqual(publicPlayers.rows, [{ first_name: "Public", last_name: "Player" }]);
  } finally {
    await db.close();
  }
});

test("public modality policy requires a published non-archived tournament", async () => {
  const db = await createDatabase();
  try {
    const publicTournament = "12000000-0000-0000-0000-000000000001";
    const draftTournament = "12000000-0000-0000-0000-000000000002";
    const archivedTournament = "12000000-0000-0000-0000-000000000003";
    const publicCategory = "22000000-0000-0000-0000-000000000011";
    const privateCategory = "22000000-0000-0000-0000-000000000012";
    const archivedCategory = "22000000-0000-0000-0000-000000000013";
    const owner="13000000-0000-0000-0000-000000000001";
    await db.query("insert into auth.users(id,email,raw_user_meta_data) values ($1,'public-policy-owner@spc.invalid','{}')",[owner]);
    await db.query("insert into public.admin_memberships(user_id,role,status,grant_reason) values ($1,'owner','active','Public RLS test')",[owner]);
    await db.query(`insert into public.tournaments(id,slug,name,max_pairs,status,published_at,archived_at)
      values ($1,'public-event','Public event',4,'draft',null,null),($2,'draft-event','Draft event',4,'draft',null,null),($3,'archived-event','Archived event',4,'draft',null,null)`, [publicTournament,draftTournament,archivedTournament]);
    await db.query(`insert into public.tournament_categories(id,tournament_id,category_code,max_pairs,status)
      values ($1,$4,'1',4,'draft'),($2,$5,'1',4,'draft'),($3,$6,'1',4,'draft')`, [publicCategory,privateCategory,archivedCategory,publicTournament,draftTournament,archivedTournament]);
    await db.query(`insert into public.tournament_modalities(tournament_category_id,code)
      values ($1,'masculina'),($2,'masculina'),($3,'masculina')`, [publicCategory,privateCategory,archivedCategory]);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
    await db.exec("set role authenticated");
    await db.query("select set_config('app.audit_reason','Publish fixture for policy test',false)");
    await db.query("update public.tournaments set status='registration_closed',published_at=now() where id=$1",[publicTournament]);
    await db.query("update public.tournaments set status='registration_closed',published_at=now() where id=$1",[archivedTournament]);
    const categoryUpdates = await db.query("update public.tournament_categories set status='completed' where id in ($1,$2) returning id,status",[publicCategory,archivedCategory]);
    assert.equal(categoryUpdates.rows.length,2,'owner may close both fixture categories for public policy testing');
    await db.query("select set_config('app.audit_reason','Archive fixture for policy test',false)");
    await db.query("update public.tournaments set status='archived',archived_at=now() where id=$1",[archivedTournament]);
    await db.exec("reset role");
    const confirmedPublicState = await db.query("select c.status as category_status,t.status as tournament_status,t.published_at,t.archived_at from public.tournament_categories c join public.tournaments t on t.id=c.tournament_id where c.id=$1",[publicCategory]);
    assert.deepEqual(confirmedPublicState.rows,[{category_status:'completed',tournament_status:'registration_closed',published_at:confirmedPublicState.rows[0]?.published_at,archived_at:null}]);
    await db.exec("set role anon");
    const visible = await db.query("select count(*)::int as count from public.tournament_modalities");
    assert.equal(visible.rows[0].count, 1);
  } finally {
    await db.close();
  }
});

test("pending modality quota policy cannot be selected through a direct table write", async () => {
  const db = await createDatabase();
  try {
    const tournament = "11000000-0000-0000-0000-000000000001";
    const separateCategory = "22000000-0000-0000-0000-000000000001";
    await db.query("insert into public.tournaments(id,slug,name,max_pairs) values ($1,'capacity-test','Capacity test',8)", [tournament]);
    await db.query("insert into public.tournament_categories(id,tournament_id,category_code,max_pairs) values ($1,$2,'1',4)", [separateCategory, tournament]);
    await db.query("insert into public.tournament_modalities(tournament_category_id,code) values ($1,'masculina')", [separateCategory]);
    await assert.rejects(
      db.query("update public.tournament_categories set capacity_mode='separate' where id=$1", [separateCategory]),
      /pending owner approval/,
    );
    await assert.rejects(
      db.query("insert into public.tournament_modalities(tournament_category_id,code,max_pairs) values ($1,'mixta',2)", [separateCategory]),
      /pending owner approval/,
    );
  } finally {
    await db.close();
  }
});

test("schedule triggers reject draft conflicts and protect turn order and completeness", async () => {
  const db = await createDatabase();
  try {
    const tournament = "71000000-0000-0000-0000-000000000001";
    const category = "72000000-0000-0000-0000-000000000001";
    const modality = "73000000-0000-0000-0000-000000000001";
    const players = [1,2,3,4,5,6].map(n => `74000000-0000-0000-0000-${String(n).padStart(12,'0')}`);
    const pairs = [1,2,3].map(n => `75000000-0000-0000-0000-${String(n).padStart(12,'0')}`);
    const draw = "76000000-0000-0000-0000-000000000001";
    const phase = "77000000-0000-0000-0000-000000000001";
    const matches = [1,2,3,4].map(n => `78000000-0000-0000-0000-${String(n).padStart(12,'0')}`);
    const courtOne = "79000000-0000-0000-0000-000000000001";
    const courtTwo = "79000000-0000-0000-0000-000000000002";
    const turnOne = "7a000000-0000-0000-0000-000000000001";
    const turnTwo = "7a000000-0000-0000-0000-000000000002";
    const owner = "7b000000-0000-0000-0000-000000000001";
    await db.query("insert into auth.users(id,email,raw_user_meta_data) values ($1,'schedule-owner@spc.invalid','{}')", [owner]);
    await db.query("insert into public.admin_memberships(user_id,role,status,grant_reason) values ($1,'owner','active','SQL schedule test')", [owner]);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owner]);
    await db.query("insert into public.tournaments(id,slug,name,max_pairs) values ($1,'schedule-test','Schedule test',8)", [tournament]);
    await db.exec("alter table public.tournaments disable trigger tournaments_capacity");
    await db.query("update public.tournaments set status='registration_open',published_at=now(),registration_closes_at=now()+interval '1 day' where id=$1",[tournament]);
    await db.exec("alter table public.tournaments enable trigger tournaments_capacity");
    await db.query("insert into public.tournament_categories(id,tournament_id,category_code,max_pairs) values ($1,$2,'1',8)", [category,tournament]);
    await db.query("insert into public.tournament_modalities(id,tournament_category_id,code) values ($1,$2,'masculina')", [modality,category]);
    for (let i=0;i<players.length;i++) await db.query("insert into public.players(id,first_name,last_name) values ($1,$2,'Test')", [players[i],`Player${i+1}`]);
    for (let i=0;i<pairs.length;i++) await db.query("insert into public.event_pairs(id,tournament_id,player_low_id,player_high_id) values ($1,$2,$3,$4)", [pairs[i],tournament,players[i*2],players[i*2+1]]);
    await db.exec("alter table public.registrations disable trigger registrations_capacity");
    for (const pair of pairs) await db.query("insert into public.registrations(tournament_id,event_pair_id,tournament_category_id,tournament_modality_id) values ($1,$2,$3,$4)", [tournament,pair,category,modality]);
    await db.exec("alter table public.registrations enable trigger registrations_capacity");
    await db.query("insert into public.draws(id,tournament_category_id,code) values ($1,$2,'oro')", [draw,category]);
    await db.query("insert into public.phases(id,draw_id,phase_code,sequence) values ($1,$2,'groups',1)", [phase,draw]);
    for (const match of matches) await db.query("insert into public.matches(id,phase_id) values ($1,$2)", [match,phase]);
    await db.query("insert into public.match_sides(match_id,side_code,event_pair_id) values ($1,'a',$3),($1,'b',$4),($2,'a',$3),($2,'b',$5),($6,'a',$4),($6,'b',$5),($7,'a',$3)", [matches[0],matches[1],pairs[0],pairs[1],pairs[2],matches[2],matches[3]]);
    await db.query("insert into public.tournament_courts(id,tournament_id,name) values ($1,$3,'Court 1'),($2,$3,'Court 2')", [courtOne,courtTwo,tournament]);
    await db.query("insert into public.court_availability(court_id,available_from,available_until) values ($1,'2030-01-01 09:00+00','2030-01-01 11:00+00'),($2,'2030-01-01 09:00+00','2030-01-01 11:00+00')", [courtOne,courtTwo]);
    await db.query("insert into public.tournament_turns(id,tournament_id,ordinal,starts_at,ends_at) values ($1,$3,1,'2030-01-01 09:00+00','2030-01-01 10:00+00'),($2,$3,2,'2030-01-01 10:00+00','2030-01-01 11:00+00')", [turnOne,turnTwo,tournament]);
    await assert.rejects(db.query("update public.tournament_turns set starts_at='2030-01-01 09:50+00' where id=$1",[turnTwo]), /chronological ordinal order/);
    await db.query("insert into public.match_schedule(tournament_id,match_id,turn_id,court_id,starts_at,ends_at) values ($1,$2,$3,$4,'2030-01-01 09:00+00','2030-01-01 09:30+00')", [tournament,matches[0],turnOne,courtOne]);
    await assert.rejects(db.query("insert into public.match_schedule(tournament_id,match_id,turn_id,court_id,starts_at,ends_at) values ($1,$2,$3,$4,'2030-01-01 09:20+00','2030-01-01 09:40+00')", [tournament,matches[1],turnOne,courtOne]), /Court schedule overlaps/);
    await assert.rejects(db.query("insert into public.match_schedule(tournament_id,match_id,turn_id,court_id,starts_at,ends_at) values ($1,$2,$3,$4,'2030-01-01 09:20+00','2030-01-01 09:40+00')", [tournament,matches[1],turnOne,courtTwo]), /Pair schedule overlaps/);
    await db.query("insert into public.match_schedule(tournament_id,match_id,turn_id,court_id,starts_at,ends_at) values ($1,$2,$3,$4,'2030-01-01 09:40+00','2030-01-01 09:55+00')", [tournament,matches[3],turnOne,courtTwo]);
    await db.query("select set_config('app.audit_reason','Local SQL schedule test',false)");
    await assert.rejects(db.query("update public.tournament_turns set status='published' where id=$1",[turnTwo]), /at least one published schedule/);
    await assert.rejects(db.query("update public.match_schedule set status='published' where match_id=$1",[matches[3]]), /two match sides/);
    await db.query("update public.match_schedule set status='published' where match_id=$1",[matches[0]]);
    await db.query("update public.tournament_turns set status='published' where id=$1",[turnOne]);
  } finally {
    await db.close();
  }
});

test("RLS distinguishes an unprivileged user from a locally assigned owner", async () => {
  const db = await createDatabase();
  try {
    const viewerId = "50000000-0000-0000-0000-000000000001";
    const ownerId = "50000000-0000-0000-0000-000000000002";
    await db.query(`insert into auth.users(id,email,raw_user_meta_data) values
      ($1,'viewer@spc.invalid','{}'::jsonb),($2,'owner@spc.invalid','{}'::jsonb)`, [viewerId, ownerId]);
    await db.query(`insert into public.admin_memberships(user_id,role,status,grant_reason)
      values ($1,'viewer','active','Local RLS test'),($2,'owner','active','Local RLS test')`, [viewerId, ownerId]);

    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [viewerId]);
    await db.exec("set role authenticated");
    const ownMembership = await db.query("select role from public.admin_memberships");
    assert.deepEqual(ownMembership.rows, [{ role: "viewer" }]);
    await assert.rejects(
      db.query("insert into public.players(first_name,last_name) values ('Denied','User')"),
      /row-level security/i,
    );
    await db.exec("reset role");

    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [ownerId]);
    await db.exec("set role authenticated");
    await assert.rejects(db.query("insert into public.players(first_name,last_name) values ('Direct','Insert')"), /row-level security/i);
    await db.query("insert into public.tournaments(id,slug,name,max_pairs) values ('60000000-0000-0000-0000-000000000001','owner-test','Owner test',8)");
    await db.query("select public.create_admin_category('60000000-0000-0000-0000-000000000001','1',4)");
    const category = await db.query("select id,capacity_mode from public.tournament_categories where tournament_id='60000000-0000-0000-0000-000000000001'");
    const modalities = await db.query("select count(*)::int as count from public.tournament_modalities where tournament_category_id=$1", [category.rows[0].id]);
    assert.equal(category.rows[0].capacity_mode, null, 'category quota decision remains unresolved');
    assert.equal(modalities.rows[0].count, 2, 'the controlled operation creates the two configured modalities');
    const createdPlayer = await db.query("select public.create_admin_player('Atomic','Player','atomic@example.invalid',null) as id");
    await db.exec("reset role");
    await assert.rejects(db.query("update public.players set archived_at=now() where id=$1",[createdPlayer.rows[0].id]), /requires a reason/);
    await db.exec("set role authenticated");
    const archived = await db.query("select public.archive_admin_record('players',$1,'Duplicate record review') as archived",[createdPlayer.rows[0].id]);
    assert.equal(archived.rows[0].archived, true);
    const contactAudit = await db.query("select before_values,after_values from public.audit_events where actor_user_id=$1 and resource_type='player_contacts'", [ownerId]);
    assert.equal(JSON.stringify(contactAudit.rows).includes('atomic@example.invalid'), false, 'player contacts are redacted from audit payloads');
    const audit = await db.query("select count(*)::int as count from public.audit_events where actor_user_id=$1 and resource_type='players'", [ownerId]);
    assert.equal(audit.rows[0].count, 2);
    const archiveAudit = await db.query("select reason from public.audit_events where actor_user_id=$1 and resource_type='players' and operation='update' order by occurred_at desc limit 1", [ownerId]);
    assert.equal(archiveAudit.rows[0].reason,'Duplicate record review');
  } finally {
    await db.close();
  }
});
